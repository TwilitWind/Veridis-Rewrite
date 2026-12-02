/** 按需的差异文档呈现与共享的深度净化文本原语；不涉及消息状态。 */
import { splitTextRangeIntoSentences } from '../text/sentences.js';
import { collectVariableUpdateRanges } from '../text/variableUpdates.js';

export function escapeHtml(value = '') {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function pushDiffOperation(operations, type, text = '') {
    if (!text) return;
    const last = operations[operations.length - 1];
    // 为相关规则选择保留删除/插入顺序中的替换项。
    if (type === 'delete' && last?.type === 'insert') {
        operations.pop();
        pushDiffOperation(operations, 'delete', text);
        pushDiffOperation(operations, 'insert', last.text);
        return;
    }
    if (last && last.type === type) last.text += text;
    else operations.push({ type, text });
}

// 线性空间的 Myers 二分。两条前沿都只跟随完全相等的码点；
// 没有尺寸/截止时间中断，因此不会把未检查的中间段变成编辑。
function findMiddleSplit(left, right, a, b, c, d) {
    const m = b - a;
    const n = d - c;
    const maxDepth = Math.ceil((m + n) / 2);
    const offset = maxDepth + 1;
    const forward = new Int32Array(2 * maxDepth + 3).fill(-1);
    const reverse = new Int32Array(2 * maxDepth + 3).fill(-1);
    forward[offset + 1] = reverse[offset + 1] = 0;
    const delta = m - n;
    const odd = delta % 2 !== 0;
    let forwardStart = 0;
    let forwardEnd = 0;
    let reverseStart = 0;
    let reverseEnd = 0;
    for (let depth = 0; depth < maxDepth; depth++) {
        for (let k = -depth + forwardStart; k <= depth - forwardEnd; k += 2) {
            const slot = offset + k;
            let x = k === -depth || (k !== depth && forward[slot - 1] < forward[slot + 1])
                ? forward[slot + 1] : forward[slot - 1] + 1;
            let y = x - k;
            while (x < m && y < n && left[a + x] === right[c + y]) { x++; y++; }
            forward[slot] = x;
            if (x > m) forwardEnd += 2;
            else if (y > n) forwardStart += 2;
            else if (odd) {
                const other = offset + delta - k;
                if (other >= 0 && other < reverse.length && reverse[other] !== -1
                    && x >= m - reverse[other]) return [a + x, c + y];
            }
        }
        for (let k = -depth + reverseStart; k <= depth - reverseEnd; k += 2) {
            const slot = offset + k;
            let x = k === -depth || (k !== depth && reverse[slot - 1] < reverse[slot + 1])
                ? reverse[slot + 1] : reverse[slot - 1] + 1;
            let y = x - k;
            while (x < m && y < n && left[b - x - 1] === right[d - y - 1]) { x++; y++; }
            reverse[slot] = x;
            if (x > m) reverseEnd += 2;
            else if (y > n) reverseStart += 2;
            else if (!odd) {
                const other = offset + delta - k;
                if (other >= 0 && other < forward.length && forward[other] !== -1
                    && forward[other] >= m - x) {
                    const forwardX = forward[other];
                    return [a + forwardX, c + forwardX - (delta - k)];
                }
            }
        }
    }
    // 穷尽所有深度即可证明该区间内不存在相等项。
    return null;
}

/** 与深度净化共用的精确、确定性成对差异；不涉及归属或状态。 */
export function getTextDiffOperations(oldStr, newStr) {
    const left = Array.from(String(oldStr ?? ''));
    const right = Array.from(String(newStr ?? ''));
    const operations = [];
    // 使用显式工作栈，避免对抗性输入触发调用栈上限。
    const pending = [{ a: 0, b: left.length, c: 0, d: right.length }];
    while (pending.length) {
        const task = pending.pop();
        if (task.type) {
            pushDiffOperation(operations, task.type, task.text);
            continue;
        }
        let { a, b, c, d } = task;
        const start = a;
        while (a < b && c < d && left[a] === right[c]) { a++; c++; }
        pushDiffOperation(operations, 'equal', left.slice(start, a).join(''));
        const end = b;
        while (a < b && c < d && left[b - 1] === right[d - 1]) { b--; d--; }
        if (b < end) pending.push({ type: 'equal', text: left.slice(b, end).join('') });
        if (a === b || c === d) {
            pushDiffOperation(operations, 'delete', left.slice(a, b).join(''));
            pushDiffOperation(operations, 'insert', right.slice(c, d).join(''));
            continue;
        }
        const split = findMiddleSplit(left, right, a, b, c, d);
        if (split) {
            const [x, y] = split;
            pending.push({ a: x, b, c: y, d });
            pending.push({ a, b: x, c, d: y });
        } else {
            pushDiffOperation(operations, 'delete', left.slice(a, b).join(''));
            pushDiffOperation(operations, 'insert', right.slice(c, d).join(''));
        }
    }
    return operations;
}

/** 删改标记的唯一 HTML 契约：contentHtml 由调用方按自己的转义规则准备好。 */
export function renderDiffChangeTag(type, contentHtml, section, extraAttrs = []) {
    const isDelete = type === 'delete';
    const tag = isDelete ? 'del' : 'ins';
    const attrs = [
        'class="blai-diff-change"',
        `data-blai-diff-type="${isDelete ? 'delete' : 'insert'}"`,
    ];
    if (['ai', 'program', 'manual'].includes(section)) attrs.push(`data-blai-diff-section="${section}"`);
    return `<${tag} ${[...attrs, ...extraAttrs].join(' ')}>${contentHtml}</${tag}>`;
}

function renderDiffOperation(operation, section) {
    if (!operation || !operation.text) return '';
    if (operation.type === 'delete' || operation.type === 'insert') {
        const extraAttrs = [];
        ['oldStart', 'oldEnd', 'newStart', 'newEnd'].forEach((key) => {
            if (Number.isFinite(Number(operation[key]))) extraAttrs.push(`data-blai-${key.replace(/[A-Z]/g, m => `-${m.toLowerCase()}`)}="${Number(operation[key])}"`);
        });
        return renderDiffChangeTag(operation.type, escapeHtml(operation.text), section, extraAttrs);
    }
    return escapeHtml(operation.text);
}

function renderDiffOperations(operations = []) {
    return operations.map(operation => renderDiffOperation(operation, operation.section)).join('');
}

/**
 * 把「相同文本先保留、再删除一份」的对齐改成「先删旧份、保留新份」。
 * old="极其极其" → new="极其" 的 Myer 对齐默认落在 equal("极其") + delete("极其")，
 * 视觉上像把保留项复制一份再划掉右边那份；把被删的那份挪到前面，
 * 才符合「旧份被删、用户留下的那份保留」的阅读顺序。
 */
function alignRepeatedDeletionLeft(operations) {
    const normalized = [];
    for (const operation of operations) {
        const previous = normalized[normalized.length - 1];
        if (operation.type === 'delete' && previous?.type === 'equal'
            && operation.text.length > 0 && previous.text.endsWith(operation.text)) {
            previous.text = previous.text.slice(0, -operation.text.length);
            if (!previous.text) normalized.pop();
            normalized.push(operation);
            normalized.push({ type: 'equal', text: operation.text });
            continue;
        }
        normalized.push(operation);
    }
    return normalized;
}

function projectDifferenceText(value) {
    const source = String(value ?? '');
    const spans = [];
    const parts = [];
    let sourceStart = 0;
    let offset = 0;
    for (const range of [...collectVariableUpdateRanges(source), { start: source.length, end: source.length }]) {
        if (sourceStart < range.start) {
            const text = source.slice(sourceStart, range.start);
            spans.push({ sourceStart, start: offset, end: offset + text.length });
            parts.push(text);
            offset += text.length;
        }
        sourceStart = range.end;
    }
    return { text: parts.join(''), spans, sourceLength: source.length };
}

function getDifferencePairOperations(pair) {
    const oldProjection = projectDifferenceText(pair.oldText);
    const newProjection = projectDifferenceText(pair.newText);
    const sides = [
        { projection: oldProjection, prefix: 'old', skip: 'insert', index: 0, offset: 0 },
        { projection: newProjection, prefix: 'new', skip: 'delete', index: 0, offset: 0 },
    ];
    const runs = [];
    for (const operation of alignRepeatedDeletionLeft(getTextDiffOperations(oldProjection.text, newProjection.text))) {
        let cursor = 0;
        while (cursor < operation.text.length) {
            let length = operation.text.length - cursor;
            const coordinates = {};
            for (const side of sides) {
                const { spans, sourceLength } = side.projection;
                while (side.index < spans.length && spans[side.index].end <= side.offset) side.index++;
                const span = spans[side.index];
                coordinates[`${side.prefix}Start`] = span
                    ? span.sourceStart + side.offset - span.start : sourceLength;
                if (operation.type !== side.skip) length = Math.min(length, span.end - side.offset);
            }
            for (const side of sides) {
                const consumed = operation.type === side.skip ? 0 : length;
                coordinates[`${side.prefix}End`] = coordinates[`${side.prefix}Start`] + consumed;
                side.offset += consumed;
            }
            // 在两侧每个被省略的块处切分，保持每段原始偏移连续。
            runs.push({ ...operation, text: operation.text.slice(cursor, cursor + length), ...coordinates });
            cursor += length;
        }
    }
    return runs;
}

function sliceDisplayRun(run, start, end) {
    return {
        ...run,
        text: run.text.slice(start, end),
        oldStart: run.oldStart + (run.type === 'insert' ? 0 : start),
        oldEnd: run.oldStart + (run.type === 'insert' ? 0 : end),
        newStart: run.newStart + (run.type === 'delete' ? 0 : start),
        newEnd: run.newStart + (run.type === 'delete' ? 0 : end),
    };
}

function getSnippetPairOperations(pair, operations) {
    // 先对齐完整阶段，再选择正文。变化的作用域边界
    // 不应把两个阶段都保留的散文变成插入/删除。
    if (!pair.oldRanges?.length && !pair.newRanges?.length) {
        return operations;
    }
    const sides = [
        { ranges: pair.oldRanges || [], index: 0, start: 'oldStart', end: 'oldEnd', skip: 'insert' },
        { ranges: pair.newRanges || [], index: 0, start: 'newStart', end: 'newEnd', skip: 'delete' },
    ];
    const selected = [];
    for (const operation of operations) {
        const intervals = [];
        for (const side of sides) {
            if (operation.type === side.skip) continue;
            const start = operation[side.start];
            const end = operation[side.end];
            while (side.index < side.ranges.length && side.ranges[side.index].end <= start) side.index++;
            for (let i = side.index; i < side.ranges.length && side.ranges[i].start < end; i++) {
                const range = side.ranges[i];
                const from = Math.max(start, range.start);
                const to = Math.min(end, range.end);
                if (from < to) intervals.push({ start: from - start, end: to - start });
            }
        }
        // 相等的上下文可能被任一侧选中；每个区间只输出一次。
        // 这只合并同一操作内的坐标，绝不合并重复文本。
        intervals.sort((a, b) => a.start - b.start || a.end - b.end);
        let current = null;
        for (const interval of intervals) {
            if (current && interval.start <= current.end) {
                current.end = Math.max(current.end, interval.end);
            } else {
                if (current) selected.push(sliceDisplayRun(operation, current.start, current.end));
                current = interval;
            }
        }
        if (current) selected.push(sliceDisplayRun(operation, current.start, current.end));
    }
    return selected;
}

/** 现有的整段/片段渲染器，现在消费各自独立记录的配对。 */
export function renderDiffDocument(pairs, mode) {
    const blocks = [];
    for (const pair of pairs) {
        const operations = getDifferencePairOperations(pair);
        const hasChange = operations.some(operation => operation.type !== 'equal');
        const runs = (mode === 'full'
            ? operations
            : getSnippetPairOperations(pair, operations))
            .map(operation => ({ ...operation, section: pair.section }));
        if (mode === 'full') {
            // 无变化的 pair（典型：当前正文与程序结果一致时的手改对比）
            // 不能整段输出，否则全文模式会把同一段正文再显示一遍。
            if (!hasChange) continue;
            // 按换行拆成独立段落块，段落间距（flex gap）才能作用到段落之间。
            // 旧实现每个 pair 只出一个 div、换行靠 white-space:pre-wrap，
            // 导致整段文本只有一个子块，三档段距设置完全看不出变化。
            blocks.push(...renderFullTextDiffBlocks(
                operations,
                (operation) => renderDiffOperation(operation, pair.section),
                {},
                pair.section,
            ));
            continue;
        }
        // 句子边界只提供局部上下文；被省略的换行间隔
        // 会作为整体还原，因此纯空白变更绝不会被丢弃。
        const displayText = runs.map(run => run.text).join('');
        let units = [];
        let cursor = 0;
        for (const range of splitTextRangeIntoSentences(displayText, { start: 0, end: displayText.length })) {
            if (cursor < range.start) units.push({ start: cursor, end: range.start });
            units.push(range);
            cursor = range.end;
        }
        if (cursor < displayText.length) units.push({ start: cursor, end: displayText.length });
        // 段末残句（如 "。*极其" 的星号闭合后追加的文本）不能单独成一条：
        // 它没有句末标点，且与上一句同属一个段落，合回去才不会把手改项挤成独立行。
        const mergedUnits = [];
        for (const unit of units) {
            const previous = mergedUnits[mergedUnits.length - 1];
            const text = displayText.slice(unit.start, unit.end).trimEnd();
            const gap = previous ? displayText.slice(previous.end, unit.start) : '';
            if (previous && text && !/[。！？!?…]$/u.test(text)
                && !/[\r\n]/.test(text) && !/[\r\n]/.test(gap)) {
                previous.end = unit.end;
            } else {
                mergedUnits.push({ start: unit.start, end: unit.end });
            }
        }
        units = mergedUnits;
        let runIndex = 0;
        let runStart = 0;
        for (const unit of units) {
            const parts = [];
            while (runIndex < runs.length && runStart < unit.end) {
                const run = runs[runIndex];
                const runEnd = runStart + run.text.length;
                if (runEnd > unit.start) {
                    parts.push(sliceDisplayRun(run, Math.max(0, unit.start - runStart), Math.min(run.text.length, unit.end - runStart)));
                }
                if (runEnd > unit.end) break;
                runStart = runEnd;
                runIndex++;
            }
            if (parts.some(part => part.type !== 'equal')) {
                blocks.push(`<div class="blai-diff-snippet" data-diff-section="${pair.section}">${renderDiffOperations(parts)}</div>`);
            }
        }
    }
    return blocks;
}

export function renderFullTextDiffBlocks(operations = [], renderOperation = renderDiffOperation, classNames = {}, section = '') {
    const normalClassName = classNames.normal || 'blai-diff-full-normal';
    const modifiedClassName = classNames.modified || 'blai-diff-full-modified';
    // 来源标记：透视弹窗按 section 筛选/隐藏整块；深度清理不传 section，不产生该属性。
    const sectionAttr = section ? ` data-diff-section="${section}"` : '';
    const blocks = [];
    let currentParts = [];
    let currentHasChange = false;

    const flushBlock = () => {
        const html = currentParts.join('').trim();
        if (!html) {
            currentParts = [];
            currentHasChange = false;
            return;
        }

        const className = currentHasChange ? modifiedClassName : normalClassName;
        blocks.push(`<div class="${className}"${sectionAttr}>${html}</div>`);
        currentParts = [];
        currentHasChange = false;
    };

    for (const operation of operations) {
        if (!operation || (!operation.text && operation.forceRender !== true)) continue;
        if (operation.atomic === true) {
            currentParts.push(renderOperation(operation));
            if (operation.type !== 'equal') currentHasChange = true;
            continue;
        }
        const pieces = String(operation.text).split(/(\r?\n)/);
        for (const piece of pieces) {
            if (!piece) continue;
            if (/^\r?\n$/.test(piece)) {
                if (operation.type !== 'equal' && currentParts.length > 0) {
                    currentParts.push(renderOperation({ ...operation, text: piece }));
                    currentHasChange = true;
                }
                flushBlock();
                continue;
            }
            currentParts.push(renderOperation({ ...operation, text: piece }));
            if (operation.type !== 'equal') currentHasChange = true;
        }
    }

    flushBlock();
    return blocks.join('');
}
