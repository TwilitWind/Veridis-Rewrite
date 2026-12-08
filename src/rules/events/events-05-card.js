/** 规则事件：card。实现从原 events.js 拆出，对外仍从 events.js 的 bindRuleEvents 进入。 */
import { getSelectedIndexesFromState, getBatchOperationContext, shouldBatchTransferRule, deleteRulesWithConfirm, renderTagsPreserveBatchSelection, batchMoveRules } from './events-00-shared.js';
import { extensionName } from '../../settings/defaults.js';
import { getAppContext } from '../../host/appContext.js';
import { markRulesDataDirty, markRulesUiDirty, rulesUiState } from '.././state.js';
import { getRuleActivationWarning, isRuleActivationWarningEnabled } from '.././model.js';
import { deepClone } from '../../presets/model.js';
import { showRiskInfoModal, showToast } from '../../ui/notifications.js';
import { closeMenuPopover, getPortalMenu, openMenuPopover } from '../../ui/popover.js';
import { openEditModal, openTransferModal, renderTags } from '.././view.js';

export function bindRuleCardEvents() {
    const { extension_settings, saveSettingsDebounced } = getAppContext();



    $(document).off('click', '#blai-open-new-rule-btn').on('click', '#blai-open-new-rule-btn', () => openEditModal(-1));
    $(document).off('click keydown', '.blai-rule-risk-indicator').on('click keydown', '.blai-rule-risk-indicator', function(event) {
        if (event.type === 'keydown' && event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        event.stopPropagation();

        const rules = extension_settings[extensionName].rules || [];
        const index = Number($(this).data('index'));
        if (!Number.isInteger(index) || index < 0 || index >= rules.length) return;
        const rule = rules[index];
        const warning = getRuleActivationWarning(rule);
        if (!isRuleActivationWarningEnabled(rule) || !warning) return;
        showRiskInfoModal(warning);
    });
    $(document).off('click', '.blai-rule-edit').on('click', '.blai-rule-edit', function() { openEditModal($(this).data('index')); });
    const closeRuleCardMenu = () => {
        const menu = document.getElementById('blai-rule-card-menu-active');
        if (!menu) return;
        menu.id = '';
        menu.setAttribute('hidden', '');
        closeMenuPopover(menu);
        $('.blai-home-card-menu-toggle').attr('aria-expanded', 'false');
    };

    $(document).off('click', '.blai-home-card-menu-toggle').on('click', '.blai-home-card-menu-toggle', function(event) {
        event.preventDefault();
        event.stopPropagation();
        const $toggle = $(this);
        // 菜单首次打开会被搬到 body，不能只从原卡片容器里找（第二次就找不到了）。
        const menu = getPortalMenu(this, '.blai-home-card-menu-wrap', '.blai-home-card-menu');
        if (!menu) return;
        const isOpen = !menu.hasAttribute('hidden');
        closeRuleCardMenu();
        if (isOpen) return;
        menu.removeAttribute('hidden');
        menu.id = 'blai-rule-card-menu-active';
        $toggle.attr('aria-expanded', 'true');
        openMenuPopover(this, menu);
    });

    $(document).off('click', '.blai-rule-menu-item').on('click', '.blai-rule-menu-item', async function(event) {
        event.preventDefault();
        event.stopPropagation();
        const action = String($(this).attr('data-rule-action') || '');
        const index = Number($(this).attr('data-index'));
        const rules = extension_settings[extensionName].rules || [];
        closeRuleCardMenu();
        if (!Number.isInteger(index) || index < 0 || index >= rules.length) return;

        if (action === 'up' || action === 'down' || action === 'pin-top' || action === 'pin-bottom') {
            const isSortMode = rulesUiState.isSortMode === true;
            if (!isSortMode) {
                const ctx = getBatchOperationContext(index, rules);
                if (ctx.shouldBatch) {
                    if (!batchMoveRules(rules, ctx.selectedIndexes, action)) return;
                    markRulesDataDirty();
                    saveSettingsDebounced();
                    renderTagsPreserveBatchSelection();
                    return;
                }
            }
            let moved = false;
            if (action === 'up' && index > 0) {
                [rules[index - 1], rules[index]] = [rules[index], rules[index - 1]];
                moved = true;
            } else if (action === 'down' && index < rules.length - 1) {
                [rules[index], rules[index + 1]] = [rules[index + 1], rules[index]];
                moved = true;
            } else if ((action === 'pin-top' && index > 0) || (action === 'pin-bottom' && index < rules.length - 1)) {
                const [item] = rules.splice(index, 1);
                if (action === 'pin-top') rules.unshift(item);
                else rules.push(item);
                moved = true;
            }
            if (!moved) return;
            if (isSortMode) {
                // 排序模式的改动只在点「完成」时落盘；这里只重画，不碰预设快照。
                markRulesUiDirty(true);
                renderTags();
            } else {
                markRulesDataDirty();
                saveSettingsDebounced();
                renderTagsPreserveBatchSelection();
            }
            return;
        }

        if (action === 'copy') {
            const ctx = getBatchOperationContext(index, rules);
            const indexes = (ctx.shouldBatch ? ctx.selectedIndexes : [index]).slice().sort((a, b) => a - b);
            let copiedCount = 0;
            let insertOffset = 1;
            indexes.forEach((idx) => {
                const source = rules[idx];
                if (!source) return;
                const copy = deepClone(source);
                if (copy && typeof copy === 'object') copy.name = `${String(copy.name || '未命名规则分组')} 副本`;
                // 每复制一个，源分组后面的插入点就整体后移一位；批量复制时副本紧跟各自来源。
                rules.splice(idx + insertOffset, 0, copy);
                insertOffset += 1;
                copiedCount += 1;
            });
            if (copiedCount === 0) return;
            markRulesDataDirty();
            saveSettingsDebounced();
            renderTagsPreserveBatchSelection();
            showToast(copiedCount > 1 ? `已复制 ${copiedCount} 个规则分组` : '已复制规则分组', undefined, 'success');
            return;
        }

        if (action === 'transfer') {
            if (shouldBatchTransferRule(index, rules)) openTransferModal(getSelectedIndexesFromState(rules));
            else openTransferModal(index);
            return;
        }

        if (action === 'delete') {
            await deleteRulesWithConfirm(index, rules);
        }
    });

    $(document).off('mousedown', '#blai-home-rule-grid').on('mousedown', '#blai-home-rule-grid', function(event) {
        if ($(event.target).closest('.blai-home-card-menu-wrap').length > 0) return;
        closeRuleCardMenu();
    });
}
