import { extensionName } from '../settings/defaults.js';
import { getAppContext } from '../host/appContext.js';
import { getMessageDomNode, resolveMessageIndexFromDomNode, isTrackableMessageDomNode } from '../dom/message.js';
import { isAssistantMessage, getLatestTrackableDiffIndices } from './tracking.js';

// 图标放在按钮内部的 <i>，外层只做容器与 hover 底色。
// 若把 blai-ico 直接挂在按钮自身，hover 的 background 简写会覆盖 mask 图标的
// 填充色 currentColor，悬停时图标会「消失」；拆成子元素后两层各自独立。
function ensureDiffIcon(button) {
    if (!button.querySelector(':scope > .blai-ico')) {
        button.insertAdjacentHTML('afterbegin', '<i class="blai-ico blai-ico-history" aria-hidden="true"></i>');
    }
}

// 只负责实时 Diff 按钮的 DOM 投影；可见性来自跟踪与设置。
function isEffectivelyVisible(element) {
    if (!element) return false;
    const style = getComputedStyle(element);
    if (style.display === 'none' || style.visibility === 'hidden') return false;
    if ((Number(style.opacity) || 0) <= 0) return false;
    const rect = element.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
}

function hasLayoutBox(element) {
    if (!element) return false;
    const rect = element.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
}

/**
 * 原生尾部行的实际锚点。
 * 横向仍让开分支计数（1/3 与 99/99 共用同一套算法），
 * 纵向改为对齐原生箭头中线，避免图标看着比箭头高/低半截。
 */
function resolveNativeBottomAnchors(swipeBlock) {
    const arrow = swipeBlock?.querySelector('.swipe_right');
    const counter = swipeBlock?.querySelector('.swipes-counter');
    // 先按原生行是否真的可见决定「同排 / 独立行」。
    if (!isEffectivelyVisible(counter) && !isEffectivelyVisible(arrow)) return null;
    // 同排时水平锚点固定用分支计数：宿主淡出计数时仍保留它的布局盒，
    // 回退到箭头会让按钮压在 1/1 上（箭头与计数并不左右对齐）。
    const horizontal = hasLayoutBox(counter) ? counter : (hasLayoutBox(arrow) ? arrow : null);
    const vertical = hasLayoutBox(arrow) ? arrow : horizontal;
    if (!horizontal || !vertical) return null;
    return { horizontal, vertical };
}

// 原生行存在时，把尾部按钮贴在该行左侧并与箭头垂直居中。
// 用绝对几何一次算准，不在旧 offset 上累加：撤销/重新净化/swipe 数量变化都会
// 反复触发重新注入，增量式会把上一次的偏移再叠一遍，图标就会上移或与 1/1 重叠。
function syncBottomDiffButtonOffset(button, anchors) {
    const apply = () => {
        if (!button.isConnected || !anchors) return;
        const b = button.getBoundingClientRect();
        const h = anchors.horizontal.getBoundingClientRect();
        const v = anchors.vertical.getBoundingClientRect();
        const hostRect = button.offsetParent?.getBoundingClientRect();
        if (!b.width || !h.width || !v.height || !hostRect) return;

        // right/bottom 是相对 offsetParent（.mes）的边距：
        // 水平让按钮右边缘停在锚点左边缘前 8px，垂直让按钮中心对齐锚点中心。
        const right = Math.max(0, hostRect.right - (h.left - 8));
        const bottom = Math.max(0, hostRect.bottom - (v.top + v.height / 2 + b.height / 2));
        button.style.setProperty('--blai-diff-swipe-offset', `${right.toFixed(1)}px`);
        button.style.setProperty('--blai-diff-bottom-offset', `${bottom.toFixed(1)}px`);
    };
    apply();
    requestAnimationFrame(apply);
}

function createBottomDiffButton(index) {
    const button = document.createElement('div');
    button.className = 'blai-diff-btn blai-diff-btn-bottom interactable';
    ensureDiffIcon(button);
    button.title = '查看净化对比（尾部触发）';
    button.setAttribute('data-index', String(index));
    button.setAttribute('tabindex', '0');
    button.setAttribute('role', 'button');
    return button;
}

export function ensureMessageDiffButton(index, messageNode) {
    if (!messageNode || !Number.isInteger(index) || index < 0) return;
    const { chat } = getAppContext();
    const msg = Array.isArray(chat) ? chat[index] : null;

    if (!isAssistantMessage(msg) || !isTrackableMessageDomNode(messageNode)) {
        messageNode.querySelectorAll?.('.blai-diff-btn').forEach(btn => btn.remove());
        return;
    }

    const nodeIndex = resolveMessageIndexFromDomNode(messageNode);
    if (nodeIndex !== index) {
        messageNode.querySelectorAll?.('.blai-diff-btn').forEach(btn => btn.remove());
        return;
    }

    const { extension_settings } = getAppContext();
    const isEnabled = extension_settings[extensionName]?.enableVisualDiff !== false;
    const isTopInExtra = extension_settings[extensionName]?.diffButtonInExtraMenu === true;
    const showBottomButton = extension_settings[extensionName]?.showBottomDiffButton !== false;
    const shouldShow = isEnabled && getLatestTrackableDiffIndices().includes(index);

    const buttonArea = messageNode.querySelector('.mes_buttons');
    if (buttonArea) {
        let existing = buttonArea.querySelector('.blai-diff-btn-top');
        const extraMenu = buttonArea.querySelector('.extraMesButtons');
        const targetContainer = (isTopInExtra && extraMenu) ? extraMenu : buttonArea;

        if (existing && existing.parentElement !== targetContainer) {
            existing.remove();
            existing = null;
        }

        if (!shouldShow) {
            if (existing) existing.remove();
        } else if (!existing) {
            const button = document.createElement('div');
            button.className = 'mes_button blai-diff-btn blai-diff-btn-top interactable';
            ensureDiffIcon(button);
            button.title = '查看净化对比';
            button.setAttribute('data-index', String(index));
            button.setAttribute('tabindex', '0');
            button.setAttribute('role', 'button');

            if (isTopInExtra && extraMenu) {
                extraMenu.appendChild(button);
            } else {
                const editBtn = buttonArea.querySelector('.mes_edit');
                if (editBtn) buttonArea.insertBefore(button, editBtn);
                else buttonArea.appendChild(button);
            }
        } else {
            existing.setAttribute('data-index', String(index));
        }
    }

    const swipeBlock = messageNode.querySelector('.swipeRightBlock');
    if (!swipeBlock) return;

    const contentBlock = messageNode.querySelector('.mes_block') || messageNode;
    const row = contentBlock.querySelector(':scope > .blai-diff-bottom-row');
    let existingBottom = row?.querySelector('.blai-diff-btn-bottom')
        || messageNode.querySelector('.blai-diff-btn-bottom');

    if (!shouldShow || !showBottomButton) {
        if (existingBottom) existingBottom.remove();
        if (row && !row.querySelector('.blai-diff-btn-bottom')) row.remove();
        return;
    }

    const anchors = resolveNativeBottomAnchors(swipeBlock);
    if (anchors) {
        // 原生行可见：按钮回到消息根节点，保持原有的绝对定位锚点，
        // 这样不会被 .mes_block 的 overflow 裁掉，也能和原生箭头同一行。
        if (existingBottom && existingBottom.parentElement !== messageNode) messageNode.appendChild(existingBottom);
        if (!existingBottom) {
            existingBottom = createBottomDiffButton(index);
            messageNode.appendChild(existingBottom);
        }
        if (row) row.remove();
        existingBottom.setAttribute('data-index', String(index));
        syncBottomDiffButtonOffset(existingBottom, anchors);
        return;
    }

    // 原生行隐藏：在正文末尾生成插件专属行，图标静态右对齐，不再浮在 HTML 上。
    let standaloneRow = row;
    if (!standaloneRow) {
        standaloneRow = document.createElement('div');
        standaloneRow.className = 'blai-diff-bottom-row blai-diff-bottom-row--standalone';
        contentBlock.appendChild(standaloneRow);
    }
    if (!existingBottom) existingBottom = createBottomDiffButton(index);
    if (existingBottom.parentElement !== standaloneRow) standaloneRow.appendChild(existingBottom);
    existingBottom.setAttribute('data-index', String(index));
    existingBottom.style.removeProperty('--blai-diff-swipe-offset');
    existingBottom.style.removeProperty('--blai-diff-bottom-offset');
}

function cleanupStrayDiffButtons(trackedSet) {
    document.querySelectorAll('.blai-diff-btn[data-index]').forEach((button) => {
        const index = Number(button.getAttribute('data-index'));
        const mesNode = button.closest('.mes');
        const nodeIndex = resolveMessageIndexFromDomNode(mesNode);
        if (!trackedSet.has(index) || nodeIndex !== index || !isTrackableMessageDomNode(mesNode)) button.remove();
    });
    document.querySelectorAll('.blai-diff-bottom-row').forEach((row) => {
        if (!row.querySelector('.blai-diff-btn-bottom')) row.remove();
    });
}

/**
 * 仅对最新 N 条可追踪消息定向注入差异按钮。
 * @param {number[]} [targetIndices=[]] 可选的定向消息索引。
 * @returns {void}
 */
export function injectDiffButtons(targetIndices = []) {
    const latest = getLatestTrackableDiffIndices();
    const latestSet = new Set(latest);

    const indices = Array.isArray(targetIndices) && targetIndices.length > 0
        ? [...new Set(targetIndices.filter(index => latestSet.has(index)))]
        : latest;

    cleanupStrayDiffButtons(latestSet);
    for (const index of indices) {
        const node = getMessageDomNode(index);
        if (node) ensureMessageDiffButton(index, node);
    }
}
