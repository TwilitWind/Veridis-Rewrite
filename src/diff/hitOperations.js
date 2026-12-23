/**
 * 规则改写按命中事件生成差异 operations。
 *
 * 命中事件自带 matchedText / 原文坐标。以每条有效命中为锚点，输出整段
 * del(查找) + 整段 ins(该处实际写入的替换文本)，命中之间的间隙用字符级
 * diff 补齐：
 *   - 公共字不再留在 equal 里，「胯骨→胯部」整段删除线 + 整段强调色替换；
 *   - 替换文本取自字符级 diff 的原文→新文坐标映射，不用 hit.replacement
 *     去正文里搜（搜索会命中别处的同名词，随机替换候选也可能与实际写入不同）；
 *   - 单条命中失效只退回该处，不会拖垮整段，其余命中仍按整词显示；
 *   - 间隙与锚点拼接后严格重建两侧文本，撤回坐标始终精确。
 *
 * 字符级 diff 只留给没有命中事件的段落：AI 改写、用户手改、旧消息、命中数超限。
 */
import { getTextDiffOperations } from './textDiff.js';

const num = (value, fallback = 0) => {
    const number = Number(value);
    return Number.isFinite(number) ? number : fallback;
};

/** 由精确字符级 diff 建立原文坐标 → 新文坐标的映射。 */
function buildOldToNewMap(oldText, newText) {
    const operations = getTextDiffOperations(oldText, newText);
    return (pos) => {
        let o = 0;
        let n = 0;
        for (let i = 0; i < operations.length; i++) {
            const op = operations[i];
            const len = op.text.length;
            if (op.type === 'equal') {
                if (pos <= o + len) return n + Math.max(0, pos - o);
                o += len; n += len;
            } else if (op.type === 'delete') {
                if (pos <= o + len) {
                    if (pos < o + len) return n;
                    // 命中右端正好落在删除段末尾：把紧随其后的同位置插入算进映射，
                    // 让替换词取到完整的新文本（如「胯骨→胯部」不漏掉「部」）。
                    let mapped = n;
                    for (let k = i + 1; k < operations.length && operations[k].type === 'insert'; k++) {
                        mapped += operations[k].text.length;
                    }
                    return mapped;
                }
                o += len;
            } else {
                n += len;
            }
        }
        return n;
    };
}

/**
 * 按命中事件构造 program 段 operations。
 *
 * @param {string} originalText program 段 oldText（命中坐标的锚点）
 * @param {string} proposedText program 段 newText（只用于自洽校验）
 * @param {Array} hits 命中痕迹
 * @param {string} section 来源段名
 * @returns {Array|null} operations；无有效命中或校验失败时返回 null，由调用方回退字符级 diff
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
        return { start, end: Math.max(start, end), matchedText: String(hit.matchedText ?? '') };
    }).filter(range => range.start >= 0 && range.end > range.start && range.end <= oldText.length)
        .sort((a, b) => a.start - b.start || b.end - a.end);
    if (ranges.length === 0) return null;

    // 重叠/链式命中合成一段：删除线取原文整段，各自成组的相邻命中保持独立撤回项。
    const merged = [];
    for (const range of ranges) {
        const last = merged[merged.length - 1];
        if (last && range.start < last.end) last.end = Math.max(last.end, range.end);
        else merged.push({ ...range });
    }

    // 逐条核对原文区间：坐标轻微漂移时按查找词就近重定位；
    // 核对不上的命中不参与锚定，由间隙 diff 兜底，不影响其他命中。
    let cursor = 0;
    const anchors = [];
    for (const range of merged) {
        let { start, end } = range;
        let matchedText = oldText.slice(start, end);
        if (matchedText !== range.matchedText && range.matchedText) {
            const nearby = oldText.indexOf(range.matchedText, Math.max(0, start - 8));
            if (nearby >= cursor && nearby <= start + 8) {
                start = nearby;
                end = nearby + range.matchedText.length;
                matchedText = oldText.slice(start, end);
            }
        }
        if (!matchedText || start < cursor) continue;
        anchors.push({ start, end, matchedText });
        cursor = end;
    }
    if (anchors.length === 0) return null;

    const mapOldToNew = buildOldToNewMap(oldText, newText);
    const operations = [];
    let oldCursor = 0;
    let newCursor = 0;
    const pushGap = (oldEnd, newEnd) => {
        const gapOld = oldText.slice(oldCursor, oldEnd);
        const gapNew = newText.slice(newCursor, newEnd);
        let o = oldCursor;
        let n = newCursor;
        for (const op of getTextDiffOperations(gapOld, gapNew)) {
            const len = op.text.length;
            if (!len) continue;
            if (op.type === 'equal') {
                operations.push({ type: 'equal', text: op.text, oldStart: o, oldEnd: o + len, newStart: n, newEnd: n + len });
                o += len; n += len;
            } else if (op.type === 'delete') {
                operations.push({ type: 'delete', section, text: op.text, oldStart: o, oldEnd: o + len, newStart: n, newEnd: n });
                o += len;
            } else {
                operations.push({ type: 'insert', section, text: op.text, oldStart: o, oldEnd: o, newStart: n, newEnd: n + len });
                n += len;
            }
        }
        oldCursor = oldEnd;
        newCursor = newEnd;
    };

    for (const anchor of anchors) {
        const newStart = mapOldToNew(anchor.start);
        const newEnd = mapOldToNew(anchor.end);
        const replacement = newText.slice(newStart, newEnd);
        pushGap(anchor.start, newStart);
        // del 的 new 侧零宽，ins 的 old 侧零宽；配对键 ins.oldStart === del.oldEnd 成立。
        operations.push({
            type: 'delete', section,
            text: anchor.matchedText,
            oldStart: anchor.start, oldEnd: anchor.end,
            newStart: newCursor, newEnd: newCursor,
        });
        if (replacement) {
            operations.push({
                type: 'insert', section,
                text: replacement,
                oldStart: anchor.end, oldEnd: anchor.end,
                newStart: newCursor, newEnd: newCursor + replacement.length,
            });
        }
        oldCursor = anchor.end;
        newCursor = newEnd;
    }
    pushGap(oldText.length, newText.length);

    // 自洽校验：重建出的两侧文本必须与真实 pair 完全一致，绝不把错位坐标喂给撤回。
    const rebuiltOld = operations.filter(op => op.type !== 'insert').map(op => op.text).join('');
    const rebuiltNew = operations.filter(op => op.type !== 'delete').map(op => op.text).join('');
    if (rebuiltOld !== oldText || rebuiltNew !== newText) return null;
    return operations;
}
