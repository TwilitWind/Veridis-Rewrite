/** 规则事件：sort。实现从原 events.js 拆出，对外仍从 events.js 的 bindRuleEvents 进入。 */
import { renderTagsPreserveBatchSelection } from './events-00-shared.js';
import { extensionName } from '../../settings/defaults.js';
import { getAppContext } from '../../host/appContext.js';
import { markRulesDataDirty, markRulesUiDirty, rulesUiState } from '.././state.js';
import { closeMenuPopover, getPortalMenu, openMenuPopover } from '../../ui/popover.js';
import { showToast } from '../../ui/notifications.js';
import { renderTags } from '.././view.js';

const HOME_GROUP_FILTER_LABELS = { all: '全部', enabled: '已启用', disabled: '未启用' };

export function bindRuleSortEvents() {
    const { extension_settings, saveSettingsDebounced } = getAppContext();

    // 原有全局反序保持不变，排序模式是另一条独立入口。
    $(document).off('click', '#blai-rule-sort-toggle').on('click', '#blai-rule-sort-toggle', function(e) {
        e.preventDefault();
        const rules = extension_settings[extensionName].rules || [];
        rules.reverse();
        markRulesDataDirty();
        saveSettingsDebounced();
        renderTagsPreserveBatchSelection();
    });

    // ---------------- 首页分组筛选：只改展示集合 ----------------
    function closeGroupFilterMenu() {
        const menu = document.getElementById('blai-home-group-filter-menu');
        if (menu) {
            closeMenuPopover(menu);
            menu.setAttribute('hidden', '');
        }
        $('#blai-home-group-filter').attr('aria-expanded', 'false');
    }

    function syncGroupFilterUi() {
        const filter = rulesUiState.homeGroupFilter || 'all';
        $('#blai-home-group-filter .blai-home-group-filter-label')
            .text(HOME_GROUP_FILTER_LABELS[filter] || HOME_GROUP_FILTER_LABELS.all);
        $('#blai-home-group-filter').toggleClass('blai-active', filter !== 'all');
        $('#blai-home-group-filter-menu .blai-home-group-filter-item').each(function syncItem() {
            const active = String($(this).attr('data-group-filter') || '') === filter;
            $(this).attr('aria-selected', String(active));
        });
    }

    function applyGroupFilter(next) {
        const filter = HOME_GROUP_FILTER_LABELS[next] ? next : 'all';
        if ((rulesUiState.homeGroupFilter || 'all') === filter) return;
        rulesUiState.homeGroupFilter = filter;
        syncGroupFilterUi();
        markRulesUiDirty(true);
        renderTags();
    }

    $(document).off('click', '#blai-home-group-filter').on('click', '#blai-home-group-filter', function(e) {
        e.preventDefault();
        e.stopPropagation();
        const menu = getPortalMenu(this, '.blai-home-group-filter-wrap', '.blai-home-group-filter-menu');
        if (!menu) return;
        const isOpen = !menu.hasAttribute('hidden');
        closeGroupFilterMenu();
        if (isOpen) return;
        menu.removeAttribute('hidden');
        $(this).attr('aria-expanded', 'true');
        openMenuPopover(this, menu);
    });

    $(document).off('click', '.blai-home-group-filter-item').on('click', '.blai-home-group-filter-item', function(e) {
        e.preventDefault();
        e.stopPropagation();
        closeGroupFilterMenu();
        applyGroupFilter(String($(this).attr('data-group-filter') || 'all'));
    });

    $(document).off('click', '#blai-home-filter-reset').on('click', '#blai-home-filter-reset', () => applyGroupFilter('all'));

    // ---------------- 分组排序模式：完成才落盘，取消还原 ----------------
    function syncSortModeUi() {
        $('#blai-purifier-popup').toggleClass('blai-is-sort-mode', rulesUiState.isSortMode === true);
    }

    function exitSortMode() {
        rulesUiState.isSortMode = false;
        rulesUiState.sortModeSnapshot = null;
        syncSortModeUi();
        markRulesUiDirty(true);
        renderTags();
    }

    $(document).off('click', '#blai-home-sort-toggle').on('click', '#blai-home-sort-toggle', (e) => {
        e.preventDefault();
        const rules = extension_settings[extensionName].rules || [];
        if (rules.length < 2) {
            showToast('至少需要两个分组才能排序。');
            return;
        }
        closeGroupFilterMenu();
        rulesUiState.sortModeSnapshot = rules.slice();
        rulesUiState.isSortMode = true;
        // 排序看完整顺序，序号才连续；退出后保留用户的筛选习惯。
        if ((rulesUiState.homeGroupFilter || 'all') !== 'all') {
            rulesUiState.homeGroupFilter = 'all';
            syncGroupFilterUi();
        }
        // 排序与批量勾选互斥，拖动时不会被勾选状态干扰。
        $('#blai-purifier-popup').removeClass('blai-is-batch-mode');
        $('#blai-batch-toggle').removeClass('blai-active').attr('aria-expanded', 'false');
        rulesUiState.batchSelectedRuleIds = [];
        syncSortModeUi();
        markRulesUiDirty(true);
        renderTags();
        showToast('已进入排序模式：拖动卡片，或用「更多」里的置顶 / 上移 / 下移 / 置底。');
    });

    $(document).off('click', '#blai-home-sort-done').on('click', '#blai-home-sort-done', (e) => {
        e.preventDefault();
        if (!rulesUiState.isSortMode) return;
        markRulesDataDirty();
        saveSettingsDebounced();
        exitSortMode();
        showToast('分组顺序已保存', undefined, 'success');
    });

    $(document).off('click', '#blai-home-sort-cancel').on('click', '#blai-home-sort-cancel', (e) => {
        e.preventDefault();
        if (!rulesUiState.isSortMode) return;
        const snapshot = rulesUiState.sortModeSnapshot;
        const rules = extension_settings[extensionName].rules || [];
        if (Array.isArray(snapshot)) rules.splice(0, rules.length, ...snapshot);
        exitSortMode();
        showToast('已恢复原顺序');
    });

    // ---------------- 拖拽排序：桌面用拖拽，触屏用快捷动作 ----------------
    // 用 document 捕获阶段的原生监听：拖拽事件的目标常是卡片内部的子元素，
    // 走 jQuery 委托时 dragover / drop 会在途中丢失，捕获阶段从卡片反查最稳。
    let dragSourceIndex = -1;
    const clearDropMarks = () => $('.blai-home-card').removeClass('is-dragging is-drop-before is-drop-after');
    const sortableCardOf = (event) => event.target instanceof Element
        ? event.target.closest('.blai-home-card.blai-is-sortable')
        : null;
    // 浏览器默认的拖拽幽灵是半透明快照，和卡片列表叠在一起很难看清要插到哪里。
    // 用 1px 透明图替掉，位置只靠源卡片的虚线占位与目标卡片的插入条表达。
    const transparentDragImage = new Image();
    transparentDragImage.src = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';

    function onDragStart(event) {
        const card = sortableCardOf(event);
        if (!card || !rulesUiState.isSortMode) return;
        dragSourceIndex = Number(card.getAttribute('data-index'));
        if (event.dataTransfer) {
            event.dataTransfer.effectAllowed = 'move';
            event.dataTransfer.setData('text/plain', String(dragSourceIndex));
            event.dataTransfer.setDragImage(transparentDragImage, 0, 0);
        }
        card.classList.add('is-dragging');
    }

    function onDragOver(event) {
        const card = sortableCardOf(event);
        if (!card || !rulesUiState.isSortMode || dragSourceIndex < 0) return;
        event.preventDefault();
        const rect = card.getBoundingClientRect();
        const after = event.clientX > rect.left + rect.width / 2;
        // 先清掉上一张卡片的指示，避免连续拖动时多处同时亮着。
        $('.blai-home-card').removeClass('is-drop-before is-drop-after');
        card.classList.add(after ? 'is-drop-after' : 'is-drop-before');
    }

    function onDragLeave(event) {
        const card = sortableCardOf(event);
        if (card) card.classList.remove('is-drop-before', 'is-drop-after');
    }

    function onDrop(event) {
        const card = sortableCardOf(event);
        if (!card || !rulesUiState.isSortMode || dragSourceIndex < 0) return;
        event.preventDefault();
        const rules = extension_settings[extensionName].rules || [];
        const source = dragSourceIndex;
        const target = Number(card.getAttribute('data-index'));
        const rect = card.getBoundingClientRect();
        const after = event.clientX > rect.left + rect.width / 2;
        dragSourceIndex = -1;
        clearDropMarks();
        if (source < 0 || source >= rules.length || target < 0 || target >= rules.length) return;
        let insertAt = after ? target + 1 : target;
        const [moved] = rules.splice(source, 1);
        if (source < insertAt) insertAt -= 1;
        rules.splice(insertAt, 0, moved);
        markRulesUiDirty(true);
        renderTags();
    }

    function onDragEnd() {
        dragSourceIndex = -1;
        clearDropMarks();
    }

    [['dragstart', onDragStart], ['dragover', onDragOver], ['dragleave', onDragLeave], ['drop', onDrop], ['dragend', onDragEnd]]
        .forEach(([type, handler]) => {
            document.removeEventListener(type, handler, true);
            document.addEventListener(type, handler, true);
        });

    syncGroupFilterUi();
    syncSortModeUi();
}
