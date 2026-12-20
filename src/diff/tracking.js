import { getAppContext } from '../host/appContext.js';
import { streamingRuntimeState } from '../host/streamingState.js';
import { extensionName, normalizeDiffTrackedMessageLimit } from '../settings/defaults.js';

function getDiffTrackedMessageLimit() {
    const settings = getAppContext().extension_settings?.[extensionName];
    return normalizeDiffTrackedMessageLimit(settings?.diffTrackedMessageLimit);
}

// 只推导当前聊天中哪些消息属于配置的 Diff 跟踪窗口。
export function isTrackableDiffMessage(msg) {
    return !!(msg && typeof msg === 'object' && msg.is_user !== true);
}

export function isAssistantMessage(msg) {
    return isTrackableDiffMessage(msg);
}

export function getLatestAssistantMessageIndices(chat, limit = getDiffTrackedMessageLimit()) {
    if (!Array.isArray(chat) || limit <= 0) return [];
    const picked = [];
    for (let i = chat.length - 1; i >= 0 && picked.length < limit; i--) {
        if (isTrackableDiffMessage(chat[i])) picked.push(i);
    }
    return picked.reverse();
}

export function getLatestTrackableDiffIndices(limit = getDiffTrackedMessageLimit()) {
    const { chat } = getAppContext();
    return getLatestAssistantMessageIndices(chat, limit);
}

/**
 * 最新楼层是否处于「等待模型回复 / 生成失败」：此时不投影净化对比入口。
 * 只作用于最新一条可追踪消息；历史楼层维持独立行布局，不被这里影响。
 * 判定分两路：生成期间用宿主生命周期闸门；失败残留用宿主的空 / 占位文本口径。
 */
export function isLatestPendingOrFailedDiffIndex(index) {
    if (!Number.isInteger(index)) return false;
    const { chat } = getAppContext();
    const latest = getLatestAssistantMessageIndices(chat, 1);
    if (latest.length === 0 || latest[0] !== index) return false;
    if (streamingRuntimeState.isStreamingGeneration === true) return true;
    const message = Array.isArray(chat) ? chat[index] : null;
    const text = typeof message?.mes === 'string' ? message.mes.trim() : '';
    return text === '' || text === '...';
}

/**
 * 净化对比入口是否投影的唯一判定：总开关、跟踪窗口、最新楼层等待/失败态都收在这里。
 * 视图只负责把结果投影成顶部按钮 / 尾部原位 / 独立行，不再重复拼条件。
 */
export function shouldShowDiffEntry(index) {
    const { extension_settings } = getAppContext();
    if (extension_settings?.[extensionName]?.enableVisualDiff === false) return false;
    if (!getLatestTrackableDiffIndices().includes(index)) return false;
    return !isLatestPendingOrFailedDiffIndex(index);
}
