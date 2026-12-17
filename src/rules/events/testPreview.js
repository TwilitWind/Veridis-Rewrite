/**
 * 子规则「匹配测试」的替换后预览：与命中高亮同框双视图。
 * 从 shared.js 拆出，避免该文件超过 600 行上限。
 *
 * 替换值走真实处理器 resolveProcessorReplacement（含 regex 的 $1/\n 展开），
 * 随机项按「命中序号 + seed」对替换项数取模固定，避免每次输入乱跳；
 * 点「换一组」只改 seed 再重绘。多命中时只渲染不重叠的匹配（与命中视图的合并口径一致）。
 */
import { resolveProcessorReplacement } from '../engine/patterns.js';
import { getSingleRuleReplacementValues } from '../view.js';

let regexTestView = 'match';
let replacementSeed = 0;
let lastState = { sample: '', matches: [], mode: 'simple' };

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

function buildReplacementText(sample, matches, mode, replacements) {
    if (!matches.length) return { html: '', replacedCount: 0, hasNoReplacement: false };
    if (!replacements.length) return { html: '', replacedCount: 0, hasNoReplacement: true };

    const drawable = matches.filter((m) => m.end > m.start).sort((a, b) => a.start - b.start || b.end - a.end);
    const merged = [];
    for (const match of drawable) {
        const last = merged[merged.length - 1];
        if (last && match.start <= last.end) last.end = Math.max(last.end, match.end);
        else merged.push({ ...match });
    }

    const kind = mode === 'regex' ? 'regex' : 'simple';
    let html = '';
    let cursor = 0;
    let replacedCount = 0;
    for (const match of merged) {
        html += escapeHtml(sample.slice(cursor, match.start));
        const original = sample.slice(match.start, match.end);
        const chosen = replacements[(replacedCount + replacementSeed) % replacements.length];
        // args 与 String.replace 回调参数同构（捕获组 + offset + input），由测试匹配处留存；
        // 合并区间可能吞掉后续命中，保留首个命中的捕获组用于 $1 展开。
        const args = Array.isArray(match.args) ? match.args : [];
        // 随机宏与替换项共用「命中序号 + seed」的确定性随机，避免每敲一个字宏值就乱跳；
        // 「换一组」改 seed 时宏值一起换，和替换项步调一致。
        const macroRandom = (() => {
            let call = 0;
            return () => ((replacedCount + replacementSeed + call++) * 0.6180339887) % 1;
        })();
        const replacement = String(resolveProcessorReplacement(
            { kind, replacements: [chosen] }, original, args, { random: macroRandom },
        ) ?? '');
        html += '<del class="blai-regex-replace-del">' + escapeHtml(original) + '</del>'
            + '<ins class="blai-regex-replace-ins">' + escapeHtml(replacement) + '</ins>';
        replacedCount += 1;
        cursor = match.end;
    }
    html += escapeHtml(sample.slice(cursor));
    if (html.endsWith('\n')) html += ' ';
    return { html, replacedCount, hasNoReplacement: false };
}

/** 应用当前视图：命中高亮显示原输入框，替换后显示只读结果层；无命中时隐藏切换。 */
function applyView() {
    const $panel = $('#blai-regex-test-panel');
    const $tabs = $('#blai-regex-test-tabs');
    const $inputWrap = $('#blai-regex-test-input-wrap');
    const $result = $('#blai-regex-test-result');
    if (!$panel.length || $panel.prop('hidden')) return;
    const hasResult = lastState.matches.some((m) => m.end > m.start);
    $tabs.prop('hidden', !hasResult);
    const showReplace = regexTestView === 'replace' && hasResult;
    $inputWrap.prop('hidden', showReplace);
    $result.prop('hidden', !showReplace);
    $tabs.find('[data-test-view]').each(function () {
        const active = this.dataset.testView === (showReplace ? 'replace' : 'match');
        $(this).toggleClass('is-active', active).attr('aria-pressed', String(active));
    });
    // 「换一组」只在有多个替换项、且确实有命中时有意义。
    const repCount = getSingleRuleReplacementValues(lastState.mode).length;
    $('#blai-regex-test-reroll').prop('hidden', !showReplace || repCount < 2);
}

function render() {
    const $result = $('#blai-regex-test-result');
    if (!$result.length) return;
    const { sample, matches, mode } = lastState;
    const built = buildReplacementText(sample, matches, mode, getSingleRuleReplacementValues(mode));
    if (built.hasNoReplacement) {
        $result.html('<span class="blai-regex-replace-hint">有命中但未填写替换内容——实际改写会删除这些命中项</span>');
    } else if (built.replacedCount) {
        $result.html(built.html);
    } else {
        $result.html('<span class="blai-regex-replace-hint">暂无替换预览</span>');
    }
    applyView();
}

/** 命中结果更新后调用：保存状态、重算替换预览并应用当前视图。 */
export function updateTestReplacement(sample, matches, mode) {
    lastState = { sample, matches, mode };
    render();
}

/** 清空测试区时重置视图与 seed。 */
export function resetTestReplacement() {
    lastState = { sample: '', matches: [], mode: 'simple' };
    regexTestView = 'match';
    replacementSeed = 0;
    applyView();
}

export function setTestReplacementView(view) {
    regexTestView = view === 'replace' ? 'replace' : 'match';
    applyView();
}

export function rerollTestReplacement() {
    replacementSeed += 1;
    render();
}
