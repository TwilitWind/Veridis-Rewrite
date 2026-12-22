/**
 * 规则改写按命中事件直接生成差异 operations。
 *
 * 规则执行时已经记下「查找到的整段文本」「实际写入的替换文本」「原文坐标」：
 * 命中事件自带 matchedText / replacement / originalStart / originalEnd。程序段
 * 不需要跑字符级 diff，也不存在「公共字」——按命中区间切原文，命中处输出
 * 整段 del(查找) + 整段 ins(替换)，一处命中天然对应一个撤回项。
 *
 * 字符级 diff 只留给没有命中事件的段落：AI 改写、用户手改、旧消息、命中数超限。
 */

const num = (value, fallback = 0) => {
    const number = Number(value);
    return Number.isFinite(number) ? number : fallback;
};

/**
 * 按命中事件构造 program 段 operations。
 *
 * @param {string} originalText program 段 oldText（命中坐标的锚点）
 * @param {string} proposedText program 段 newText（只用于自洽校验）
 * @param {Array} hits 命中痕迹
 * @param {string} section 来源段名
 * @returns {Array|null} operations；命中不全或链式偏移时返回 null，由调用方回退字符级 diff
 */
export function buildOperationsFromHits(originalText, proposedText, hits, section = 'program') {
    const oldText = String(originalText ?? '');
    const newText = String(proposedText ?? '');
    if (!Array.isArray(hits) || hits.length === 0) return null;

    // 命中坐标存的是作用域段内偏移，加 scopeStart 才是原文偏移。
    // 旧痕迹没存 originalEnd，用查找词长度兜底。
    const ranges = hits.map((hit) => {
        const scopeStart = num(hit.scopeStart);
        const start = scopeStart + num(hit.start);
        const fallbackEnd = start + String(hit.matchedText ?? '').length;
        const end = hit.originalEnd === undefined || hit.originalEnd === null
            ? fallbackEnd
            : scopeStart + num(hit.originalEnd);
        return { start, end: Math.max(start, end), replacement: String(hit.replacement ?? '') };
    }).filter(range => range.start >= 0 && range.end > range.start && range.end <= oldText.length)
        .sort((a, b) => a.start - b.start || b.end - a.end);
    if (ranges.length === 0) return null;

    // 重叠/链式命中合成一段：删除线取原文整段，替换取组内最后一条（最终写入值）。
    // 相邻但不重叠的命中各自成组，保持各自的撤回项。
    const merged = [];
    for (const range of ranges) {
        const last = merged[merged.length - 1];
        if (last && range.start < last.end) {
            last.end = Math.max(last.end, range.end);
            last.replacement = range.replacement;
        } else {
            merged.push({ ...range });
        }
    }

    const operations = [];
    let oldCursor = 0;
    let newCursor = 0;
    const pushEqual = (start, end) => {
        const text = oldText.slice(start, end);
        if (!text) return;
        operations.push({
            type: 'equal', text,
            oldStart: start, oldEnd: end,
            newStart: newCursor, newEnd: newCursor + text.length,
        });
        newCursor += text.length;
    };

    for (const range of merged) {
        pushEqual(oldCursor, range.start);
        // del 的 new 侧零宽，ins 的 old 侧零宽；配对键 ins.oldStart === del.oldEnd 成立。
        operations.push({
            type: 'delete', section,
            text: oldText.slice(range.start, range.end),
            oldStart: range.start, oldEnd: range.end,
            newStart: newCursor, newEnd: newCursor,
        });
        if (range.replacement) {
            operations.push({
                type: 'insert', section,
                text: range.replacement,
                oldStart: range.end, oldEnd: range.end,
                newStart: newCursor, newEnd: newCursor + range.replacement.length,
            });
            newCursor += range.replacement.length;
        }
        oldCursor = range.end;
    }
    pushEqual(oldCursor, oldText.length);

    // 自洽校验：重建出的两侧文本必须与真实 pair 完全一致。命中不全、链式偏移、
    // 随机替换重算不一致都会在这里被挡下，回退字符级 diff，绝不把错位坐标喂给撤回。
    const rebuiltOld = operations.filter(op => op.type !== 'insert').map(op => op.text).join('');
    const rebuiltNew = operations.filter(op => op.type !== 'delete').map(op => op.text).join('');
    if (rebuiltOld !== oldText || rebuiltNew !== newText) return null;
    return operations;
}
