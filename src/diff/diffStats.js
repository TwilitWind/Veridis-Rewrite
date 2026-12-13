/**
 * 透视弹窗工具行的计数口径：当前差异里的改写项数 + 手改数。
 * 不写 DOM，不持久化；由 core.js 负责回显。
 */
import { getMessageDiffMeta, isMessageDiffReverted } from './messageMeta.js';
import { getManualEditSessionCount } from './manualEditSessions.js';
import { stripNonBody } from '../text/nonBody.js';

/** 手改检测的唯一谓词：插件产出与当前正文的差异（排除变量更新块与原生思维链），撤回态不算手改。 */
export function hasManualEdit(msg, meta) {
    if (!msg || !meta || isMessageDiffReverted(msg)) return false;
    return stripNonBody(meta.programMes ?? '') !== stripNonBody(msg.mes ?? '');
}

/**
 * 手改计数：连续一段手改算 1 次，与按了几次回车无关。
 * 会话记录在编辑关闭后写入；旧消息没有记录时兜底算 1 次，绝不按差异段数膨胀。
 */
function countManualEdits(msg, meta) {
    if (!hasManualEdit(msg, meta)) return 0;
    const baseline = stripNonBody(meta.programMes ?? '');
    const current = stripNonBody(msg.mes ?? '');
    return getManualEditSessionCount(msg, baseline, current) ?? 1;
}

/**
 * @param {object} msg 当前消息。
 * @param {Element|null} contentEl 已渲染的差异内容区。
 * @returns {{program:number, ai:number, manual:number}}
 */
export function collectDiffStats(msg, contentEl) {
    const seen = new Set();
    let program = 0;
    let ai = 0;
    contentEl?.querySelectorAll('[data-blai-revert-item]').forEach((node) => {
        const id = node.getAttribute('data-blai-revert-item');
        if (!id || seen.has(id)) return;
        seen.add(id);
        const section = node.getAttribute('data-blai-diff-section');
        if (section === 'program') program++;
        else if (section === 'ai') ai++;
    });
    return { program, ai, manual: countManualEdits(msg, getMessageDiffMeta(msg)) };
}
