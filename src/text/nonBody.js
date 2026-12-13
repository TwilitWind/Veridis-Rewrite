/**
 * 消息正文里「非正文载荷」的统一剔除口径。
 *
 * 净化对比与手改计数都要用同一把尺子量正文，否则同一段文本在两处一个算正文、一个不算，
 * 就会出现"对比里没这段却记了手改"之类的错位。两类非正文载荷：
 *   1. UpdateVariable 变量更新块（消息数据，不是 AI 散文）——见 variableUpdates.js；
 *   2. 模型原生思维链块（<think>/<thinking>/<think-nyae> 等）——见 reasoningChains.js。
 *      这是 SillyTavern 原生机制；当宿主未解析掉变体标签时会残留在 mes 正文里，
 *      被规则删掉不代表用户手改，也不该在净化对比里冒出"删掉为空"的占位片段。
 */
import { omitVariableUpdates } from './variableUpdates.js';
import { omitReasoningChains } from './reasoningChains.js';

export function stripNonBody(value) {
    return omitReasoningChains(omitVariableUpdates(String(value ?? '')));
}
