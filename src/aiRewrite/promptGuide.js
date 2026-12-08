/**
 * 全局提示词的格式说明与宏快速填入。
 * 说明弹窗只读，不放插入按钮；插入入口只有提示词卡片 / 全屏弹窗头部的「宏」按钮。
 */
import { openMenuPopover, closeMenuPopover, focusOnFinePointer } from '../ui/popover.js';

const RECOMMENDED_TEMPLATE = `只改写 <rewrite_target> 内的文本。按 rules 引用执行对应规则；保持原意、人物关系、人设、叙事视角、文风与已有标点，不改写标签外文本。

{{rewriteRulesJson}}

{{annotatedSource}}

输出一个 JSON 对象：键为全部 rewrite_target 的 id，值为直接替换对应目标的完整结果；删除目标时返回空字符串。不要输出解释、分析、代码块或 Markdown。`;

const INSERT_TEXTS = {
    rulesMacro: '{{rewriteRulesJson}}',
    sourceMacro: '{{annotatedSource}}',
    recommendedTemplate: RECOMMENDED_TEMPLATE,
};

const MACRO_TOGGLE_SELECTOR = '#blai-ai-macro-inline, #blai-ai-macro-modal';

export function bindAiPromptGuideAndMacros() {
    const $menu = $('#blai-ai-macro-menu');
    const $guide = $('#blai-ai-prompt-guide-modal');
    let activeTextarea = null;
    let activeSelection = null;
    let guideOpener = null;
    let macroToggle = null;

    const textareaFor = (opener) => (opener?.id === 'blai-ai-macro-modal'
        ? document.getElementById('blai-ai-prompt-expanded')
        : document.getElementById('blai-ai-prompt'));

    // 点击按钮会把焦点从 textarea 抢走，selectionStart 可能丢失；
    // 在 mousedown 阶段先记下选区，插入时再按这个位置还原。
    const captureSelection = (toggle) => {
        const textarea = textareaFor(toggle);
        activeTextarea = textarea;
        if (!textarea || !Number.isInteger(textarea.selectionStart)) {
            activeSelection = null;
            return;
        }
        activeSelection = {
            start: textarea.selectionStart,
            end: Number.isInteger(textarea.selectionEnd) ? textarea.selectionEnd : textarea.selectionStart,
        };
    };

    const closeMacroMenu = () => {
        if (!$menu.length || !$menu[0] || $menu[0].hasAttribute('hidden')) return;
        closeMenuPopover($menu[0]);
        $menu[0].setAttribute('hidden', '');
        if (macroToggle) macroToggle.setAttribute('aria-expanded', 'false');
        macroToggle = null;
        activeSelection = null;
    };

    const openMacroMenu = (toggle) => {
        if (!toggle || !$menu.length) return;
        if (!$menu[0].hasAttribute('hidden')) {
            closeMacroMenu();
            return;
        }
        captureSelection(toggle);
        macroToggle = toggle;
        toggle.setAttribute('aria-expanded', 'true');
        // hidden 交给 openMenuPopover 在 portal 之后解除，防止菜单在按钮网格里占位。
        openMenuPopover(toggle, $menu[0]);
    };

    const openGuide = (opener) => {
        if (!$guide.length) return;
        guideOpener = opener || null;
        $guide.addClass('blai-is-open').attr('aria-hidden', 'false');
        window.setTimeout(() => focusOnFinePointer($('#blai-ai-prompt-guide-close')), 0);
    };

    const closeGuide = () => {
        if (!$guide.hasClass('blai-is-open')) return;
        $guide.removeClass('blai-is-open').attr('aria-hidden', 'true');
        if (guideOpener && document.contains(guideOpener)) guideOpener.focus();
        guideOpener = null;
    };

    const insertIntoActiveTextarea = (key) => {
        const text = INSERT_TEXTS[key];
        const textarea = activeTextarea;
        if (!text || !textarea || typeof textarea.setRangeText !== 'function') return;
        const fallback = Number.isInteger(textarea.selectionStart) ? textarea.selectionStart : textarea.value.length;
        const start = activeSelection?.start ?? fallback;
        const end = activeSelection?.end ?? start;
        const before = textarea.value.slice(0, start);
        const after = textarea.value.slice(end);
        let payload = text;
        if (before && !/\s$/u.test(before)) payload = `\n${payload}`;
        if (after && !/^\s/u.test(after)) payload = `${payload}\n`;
        textarea.focus();
        textarea.setSelectionRange(start, end);
        textarea.setRangeText(payload, start, end, 'end');
        activeSelection = null;
        $(textarea).trigger('input');
    };

    const codePreview = document.getElementById('blai-ai-guide-template-code');
    if (codePreview) codePreview.textContent = RECOMMENDED_TEMPLATE;

    $(document)
        .off('mousedown.blaiAiMacroCapture', MACRO_TOGGLE_SELECTOR)
        .on('mousedown.blaiAiMacroCapture', MACRO_TOGGLE_SELECTOR, function () {
            captureSelection(this);
        });

    $(document)
        .off('click.blaiAiPromptGuide', '#blai-ai-prompt-guide, #blai-ai-prompt-modal-guide')
        .on('click.blaiAiPromptGuide', '#blai-ai-prompt-guide, #blai-ai-prompt-modal-guide', function (event) {
            event.preventDefault();
            event.stopPropagation();
            closeMacroMenu();
            openGuide(this);
        });

    $(document)
        .off('click.blaiAiMacro', MACRO_TOGGLE_SELECTOR)
        .on('click.blaiAiMacro', MACRO_TOGGLE_SELECTOR, function (event) {
            event.preventDefault();
            event.stopPropagation();
            openMacroMenu(this);
        });

    $(document)
        .off('click.blaiAiMacroInsert', '.blai-ai-macro-menu [data-ai-insert]')
        .on('click.blaiAiMacroInsert', '.blai-ai-macro-menu [data-ai-insert]', function (event) {
            event.preventDefault();
            event.stopPropagation();
            insertIntoActiveTextarea(String(this.dataset.aiInsert || ''));
            closeMacroMenu();
        });

    $(document)
        .off('click.blaiAiMacroGuide', '.blai-ai-macro-menu [data-ai-open-guide]')
        .on('click.blaiAiMacroGuide', '.blai-ai-macro-menu [data-ai-open-guide]', function (event) {
            event.preventDefault();
            event.stopPropagation();
            const opener = macroToggle;
            closeMacroMenu();
            openGuide(opener);
        });

    $(document)
        .off('click.blaiAiPromptExpand', '#blai-ai-prompt-expand')
        .on('click.blaiAiPromptExpand', '#blai-ai-prompt-expand', closeMacroMenu);

    $(document)
        .off('click.blaiAiGuideClose', '#blai-ai-prompt-guide-close, #blai-ai-prompt-guide-done')
        .on('click.blaiAiGuideClose', '#blai-ai-prompt-guide-close, #blai-ai-prompt-guide-done', function (event) {
            event.preventDefault();
            closeGuide();
        });

    $(document)
        .off('click.blaiAiGuideBackdrop', '#blai-ai-prompt-guide-modal')
        .on('click.blaiAiGuideBackdrop', '#blai-ai-prompt-guide-modal', function (event) {
            if (event.target === this) closeGuide();
        });

    $(document)
        .off('keydown.blaiAiPromptGuide')
        .on('keydown.blaiAiPromptGuide', function (event) {
            if (event.key !== 'Escape') return;
            if ($guide.hasClass('blai-is-open')) {
                event.preventDefault();
                event.stopPropagation();
                closeGuide();
                return;
            }
            if (!$menu[0]?.hasAttribute('hidden')) closeMacroMenu();
        });
}
