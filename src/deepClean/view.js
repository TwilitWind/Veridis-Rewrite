// 只负责深度净化的 DOM 投影；它读取会话与复核状态，但不负责生命周期流转或资源持久化。

// 聚合出口：实现见同目录分块，接口不变。
export { openDeepCleanInitialSelection, closeDeepCleanInitialSelection, showInitialSelectionError, renderDeepCleanScanProgress, renderDeepCleanScanResult } from './view/view-00-selection.js';
export { renderDeepCleanBatchProgress, renderDeepCleanLookaheadProgress, renderDeepCleanComplete } from './view/view-01-progress.js';
export { renderDeepCleanReview, renderDeepCleanApplyProgress, renderDeepCleanInitialSelection } from './view/view-02-apply.js';
export { renderDeepCleanPreview } from './view/view-03-preview.js';
