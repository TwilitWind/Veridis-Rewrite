# 词汇映射 · 改动的典型落点

「想改什么 → 改哪里」速查表与样式文件职责速查。模块职责见 [modules.md](modules.md)，机制约束见 [mechanics.md](mechanics.md)。

## 改动的典型落点

| 想改什么 | 改哪里 |
| --- | --- |
| 加一个页面 | 模板 `section.page-panel` → `.rail` 与 `.bottom-nav` 各加按钮 → `ui/shell.js` 元数据 → 新建 `src/<page>/` |
| 加一条设置项 | `settings/defaults.js` + `migration.js` 的 `ensureSettingsShape` + 对应页 view/events |
| 改匹配或替换行为 | `rules/regex.js`（编译）与 `rules/engine.js`（替换） |
| 改正则报错文案 | `rules/regex.js` 的 `translateRegexError` |
| 改 AI 改写调度 | `aiRewrite/runtime.js`；写回范围在 `matching.js`；终稿合并与 `chat/cleanse.js` 一起看 |
| 改撤回算法 | 只改 `diff/revertMerge.js` |
| 改撤回所选交互 / 性能 | `diff/pickRevert.js`（编号 + 采集索引）+ `diff/events/interactions.js`（计数缓存、apply 提交）+ `bindings.js`（勾选事件） |
| 改来源筛选 / 逐条定位 | `diff/state.js`（开关 / 多选 / 导航索引，会话内不持久化）+ `diff/events/interactions.js`（`syncDiffFilterState` 隐藏未选块、`navigateDiffItems` 跳转、筛选切走清隐藏勾选）+ `bindings.js`（绑定）；块标记 `data-diff-section` 在 `compare.js`，DOM 在 `templates/purifier-diff.html` 的 `#blai-diff-filter-panel`。机制细节见 [mechanics.md](mechanics.md) |
| 改改写项计数 / 来源图例 / 说明文字 | 计数 `diff/diffStats.js` 的 `collectDiffStats`（`interactions.js` 只回显），比较投影 `diff/compare.js` 的 `projectDifferenceText`，非正文剔除统一走 `text/nonBody.js` 的 `stripNonBody`，文案与来源图例 `diff/diffCopy.js` 的 `renderSourceLegend`（生成到 `#blai-diff-sources`，深度清理顶栏复用）；来源色 `--blai-diff-source-*`。口径细节见 [mechanics.md](mechanics.md) |
| 改零命中空态文案 | `diff/emptyHint.js`（按 AI 开关与 AI 模式规则数给原因），由 `diff/events/core.js` 渲染；不要把长段说明塞回事件核心文件 |
| 改「更多操作」菜单偏好 | `diff/preferences.js` 的 `SPECS` 加一项（取值 + read/write）→ 模板按钮加 `data-blai-pref="<键>"`；键名必须与 SPECS 一致，否则点击无效 |
| 改移动规则弹窗步骤 | `rules/view/subrule-transfer.js`（步骤切换）+ `templates/purifier-modals.html` 的 `#blai-subrule-transfer-*` + `styles/pages/home/home-overview.css`（`.blai-transfer-step`） |
| 改分组排序弹窗 | 模板 `templates/purifier-modals.html` 的 `#blai-group-sort-modal`（单列清单 + 开关 + 上下移）；行渲染与开合在 `rules/view/groupSortModal.js`，草稿 / 保存 / 恢复在 `rules/events/sort.js`（`groupSortDraft` + `groupSortBaseline` 定义在 `rules/state.js`）；样式在 `pages/home/home-group-sort-modal.css` 并登记 `styles/ORDER.json`。页内排序模式（`isSortMode` / 拖拽 / 完成取消按钮）已删除，不要再挂回卡片 |
| 换图标 / 加图标 | 先改根目录 `build-icons.mjs` 的 `ICON_MAP`（FA 旧名 → Lucide 文件名）或 `EXTRA_ICONS`，跑 `npm install && node build-icons.mjs`，产物是 `styles/tokens/04-icons-*.css` + `styles/components/00-icons.css`，登记已在 `styles/ORDER.json`；模板 / JS 里用 `blai-ico blai-ico-<名>`，动态拼类也必须带基础类。生成的 token 文件不要手改。酒馆设置抽屉展开态在 `components/01-entry.css` 按宿主 `.up` / `.down` 换 mask |
| 改下拉滚动关闭行为 | `ui/popover.js` 的 scroll 捕获：portal 菜单内部滚动必须 return，外部才 `closeAllMenuPopovers` |
| 改反馈页「涉及区域」交互 | 模板 `templates/purifier-modals.html` 的 `#blai-feedback-area-modal`（常驻对话框 + `#blai-feedback-area-grid`）；`feedback/view.js` 填选项并分别同步对话框计数 / 表单摘要；`feedback/events.js` 用快照做草稿态，完成才写回、取消 / Esc / 关闭还原，清空只改草稿；样式在 `pages/feedback/feedback-workspace.css` + `99-mobile-split.css`。清空按钮走 class 选择器，勿再按 id 绑定 |
| 改首页「更多」菜单分组 | 模板 `templates/purifier-page-overview.html` 的 `#blai-home-more-menu`：不再用 `.blai-home-more-section` 小标题，预设动作自带后缀，`.blai-home-more-separator` 只在手机端显示；桌面顶栏 `#blai-home-dataset-actions` 的「新建 / 重命名」保持两字文案，不跟菜单加长 |
| 改滚动条内缩 / 圆角漏角 | `styles/tokens/01-palette.css` 的 `--blai-scrollbar-inset`（沿滚动方向）与 `--blai-scrollbar-inset-edge`（侧向）；`base/00-reset.css` 用 `border-block` / `border-inline` 按 `:vertical` / `:horizontal` 分配，不再四边同宽；portal 自身 `::-webkit-scrollbar` 必须读 `--blai-scrollbar-display`。圆角长内容容器按同一半径加 `clip-path`，不要把整页滚动条一起改成可见 |
| 改下拉外观 / 限高 | `styles/tokens/02-themes.css` 的 `--blai-dropdown-*`（pad/gap/item-radius/max-height），组件不写裸值。`ui/popover.js` 的 `positionManually` 只把 max-height 写成 `min(var(--blai-dropdown-max-height), 可用空间px)`，**不要锁成测量高度**——锁死会让亚像素误差变成假滚动条；top 仍按内容高度贴锚点。菜单项行高统一走 `--blai-dropdown-item-height`（28px），不要用 padding + 负 margin 伪造（负 margin 会撑出 2px 假溢出）。portal 到 body 的菜单必须带 `.blai-portal-menu`，否则继承不到 token |
| 改导览卡定位 | `ui/tour/steps.js` 的 `calculateTourPopoverPlacement` / `positionTourPopover` + `styles/pages/tour/00-tour.css`。导览卡不要挂 `.blai-modal-card`：通用弹窗规则的 `width:100%!important` 会把按内容限宽的气囊撑到视口宽，手机端再被 clamp 推成负 left |
| 检查界面显隐时不要伪造外壳 display | `#blai-purifier-popup.blai-app-shell` 自身是 grid 布局；调试时写 `shell.style.display='flex'` 会覆盖 grid，让 `.rail` 变成整行竖排、页面内容塌到下方，看起来像「没显示完」。需要打开界面时走真实入口，或只清掉 inline `display:none`，不要强行设 `flex` |
| 改滑动开关 | `styles/components/02-controls.css`：轨道和滑块全用 CSS 绘制，模板 / `scope/view.js` 只输出空 track；轨道 `inline-flex + align-items:center + justify-content:flex-start + padding:0 2px` 让圆点垂直居中且关闭态靠左，开启态只改 `--blai-switch-knob`（近白色，不用主题 `accent-contrast`）与 `--blai-switch-offset`（transform 行程 = 轨道宽 − 滑块宽 − 左右内边距，不是旧 margin 口径的 `calc(100% - 14px)`）；滑块位移走 `transform: translateX` 合成层动画（180ms，轨道底色 120ms）；页面级规则也必须写 `flex-start`，写 `center` 会把关闭态圆点推到中间。开关不铺按压底色：`11-feedback-states.css` 对 `[class*="switch"]` 排除通用按压 transition / 高亮。**动态开关切换必须就地更新、不走整块重建**：净化页分组开关切 `is-on` / `aria-pressed`（`scope/events.js` 的 `persistScopeTagGroups` / `persistScopeTags` 传 `skipRender:true`）、标签开关靠 checkbox 原生切 checked 并遍历 DOM 同步 COT 联动项、分组排序开关只更新草稿（`rules/events/sort.js`）；`renderScopeTagsModal` / `renderGroupSortModal` 底层是 `.html()` / `innerHTML` 整块替换，一旦用于状态切换就会销毁节点、吞掉 transition。所有开关不画 focus 描边：各页 `:focus-visible`/`:focus-within` 的 outline 规则已删，`02-controls.css` 通用按钮焦点环对 `[class*="switch"]` 排除 |
| 改分组开关（独立状态） | 分组启用存在 `settings.scopeTagGroups[].enabled`（`scope/model.js` 的 `normalizeScopeTagGroupEntry` 补字段、默认 true），与标签自身 `tag.enabled` 彼此独立。`scope/events.js` 的 `.blai-clean-group-switch` 点击只 `persistScopeTagGroups` 改该组 enabled，不碰组内 tag；`scope/view.js` 的开关态直接读 `group.enabled`，不再从组内 tag 派生（无 `is-partial`）。净化统一走 `scope/model.js` 的 `getEffectiveEnabledScopeTags(settings)`：标签自身启用且所属分组启用才生效。所有 settings 快照都要带 `scopeTagGroups`——`aiRewrite/task.js` 的 `snapshotAiRewriteTaskSettings`、`deepClean/lifecycle/selection.js` 的 `processingSemantics`、`deepClean/scan.js` 的 `scopeSettingsFromSemantics`；缺字段视为无禁用分组（兼容老快照） |
| 改 API 手动模型 | `aiRewrite/settingsEvents/core.js` 的 `syncAiModelControl` / `removeManualAiModel`（手动在前），`bindings.js` 的管理弹窗绑定，模板 `#blai-ai-model-manage-modal` |
| 改 AI 改写快捷入口位置 | `aiRewrite/composerButton.js` 的 `updateManagedComposerButtonTree`：canonical 脚本合法且已在树首才原样保留，否则 `unshift` 重排；只认树首，不绑定具体按钮 |
| 改手机端双页布局 / 页内标签 | `styles/pages/99-mobile-split.css`（唯一落点、最后加载，声明只能在 `@media (max-width: 600px)` 内）；桌面两栏与画布底由 `styles/split-layout-baseline.json` + `mobile-layout-guard.mjs` 守住。日志页四标签与手机「提交反馈」互斥在 `feedback/view.js` / `feedback/events.js`，净化两标签在 `ui/cleanMobileTabs.js`（每次回 `scope`、不记忆） |
| 改反馈页提交按钮位置 | 桌面：`feedback/view.js` 的 `.blai-feedback-form-actions` 位于右列附件区之后，`feedback-workspace.css` 靠右、与附件区 10px，底栏只留隐私说明；手机：提交反馈是第 4 个页内标签，表单作正文单栏显示且切页保留内容 |
| 给原生 select 选项加图标 | `ui/nativeSelectMenu.js` 读 `data-blai-icon`（值须匹配 `blai-ico-*`），自绘 trigger / menu 渲染 `<i class="blai-ico …">`；图标类须在 `build-icons.mjs` 映射中存在 |
| 改交互反馈态 | `styles/tokens/01-palette.css` 的 `--blai-state-*` 是唯一语义入口：hover / active / selected / primary / danger 分类，组件层不再写裸 `color-mix()`；hover 规则统一包在 `@media (hover:hover)`，active / focus / 选中不包；按下集中在 `components/11-feedback-states.css`，portal 菜单还要在 `src/ui/popover.js` 的 `THEME_VARS` 复制状态令牌。`css-frame-guard: allow` 只用于紧贴输入框 / 下拉框的组合控件，不要拿它给普通按钮的装饰性底色开后门。不铺按压底色的特例都在 `11-feedback-states.css` 用 `:not()` 排除：滑动开关 `[class*="switch"]`、分段选择器 `.blai-subrule-rewrite-option`（通用 active 与选中 active 两条都要排除，否则手机端点按会在滑块上冒出中性色块）；分段选中态只由 `home-rule-edit-modal.css` 的滑块位移表达 |
| 改删除 / 危险按钮外观 | **先分清控件形态，三类别混**：① **文字主按钮**（确认框「删除」、首页批量删除）用 `--blai-state-danger-solid-bg` / `--blai-state-danger-solid-active-bg` 实心红底、`--danger-contrast` 白字白图标、`border:0`，基础态就上色、不包进 `@media (hover:hover)`；② **纯图标按钮**（API 预设删除、手动模型移除、绑定解除、日志 / 模型返回 / 诊断清空）透明底，只把图标染 `var(--status-danger)`，hover / active 走中性反馈——同排图标都没底色时绝不能铺红底；③ **菜单删除项**（更多 / 规则 / 子规则 / 标签 / 分组 / API 预设菜单）红字透明底、与同组动作同高。**红底被覆盖是两个高频坑**：`03-toasts.css` 的 `:is(.blai-modal-shell, #blai-rule-transfer-modal) :is(.blai-secondary-btn, .blai-primary-btn)` 含 `#id` 特异性，会盖掉确认框红底，需单列 `.blai-primary-btn.blai-danger-btn` 夺回；`home-toolbar.css` 的 `.blai-home-batch-actions button` 盖掉批量删除红底，需给通用规则加 `:not(.blai-home-danger-action)`。落点：红字 `pages/home/home-toolbar.css`、`home-topbar.css`、`pages/clean/clean-tag-list.css`、`pages/ai/00-ai.css`、`pages/feedback/feedback-diagnostics.css`、`pages/tools/01-tools.css`、`pages/ai/01-ai.css`；红底 `components/02-controls.css`、`03-toasts.css`、`11-feedback-states.css`、`home/home-toolbar.css`。图标按钮的 `transparent !important` 对抗在 `03-toasts.css`，改色要同结构覆写。`css-frame-guard.mjs` 已把危险实心色 token 识别为合法语义实心底；按钮 `border` 必须为 0 |
| 改首页「更多」菜单高度 | `styles/pages/home/home-toolbar.css` 的 `.blai-home-more-menu` 单独把 `--blai-dropdown-max-height` 降到 340px 上限、去掉全局 60vh，并隐藏滚动条视觉；`src/ui/popover.js` 的 portal 可用空间限高仍保留，极端矮屏仍可滚。不要用 `overflow:visible`，短菜单高度问题优先靠解除过激上限解决 |
| 改深色控件底色 | `styles/tokens/02-themes.css` 的 dark / dim 段：墨夜 `#31353E / #3C4048 / #474B53`，柔灰 `#3B4048 / #454A51 / #4E535B`；只比容器微亮并沿用本主题色相，别再让柔灰借墨夜的深蓝灰 |
| 改首页顶栏布局 | 模板 `templates/purifier-page-overview.html` 的 `.blai-home-topbar` 两行；统计 / 状态徽章已删除，顶栏只留标题与三个图标；两行图标统一视觉盒尺寸（桌面 32px / 手机 28px）、全站间距 token `--blai-topbar-icon-gap`（8px）与 `--blai-fs-title` 字号，预设名走 `--blai-fs-body`；44px 触摸热区由 `99-mobile.css` 的透明 `::after` 外扩提供，高亮底只画在紧凑视觉盒上（不放大本体、不裁切），中心逐列对齐；标题与顶栏之间的行距走全站 `--blai-head-row-gap`（桌面 8 / 手机 6）。手机端 `pages/99-mobile-split.css` 把两行摊平成一条 sticky：左侧预设下拉，右侧新建分组 / 批量编辑 / 更多三个图标；顶栏作为 page-panel 的 grid item 需 `align-self:start` 才会按内容撑高，把批量五动作作为第三行一起包进同一块背景 / 边框（面板自身不再画底栏），居中吸顶。预设新建 / 重命名、搜索、排序收进「更多」菜单的「预设 / 分组」两组。排序 / 更多下拉在 `rules/events/sort.js` 的 `bindTopbarMenu`（portal 到 body，委托选择器按菜单 ID 写），排序是独立弹窗 `rules/view/groupSortModal.js`。样式 `pages/home/home-topbar.css`、`home-toolbar.css`。菜单坑见 [mechanics.md](mechanics.md)「下拉菜单」 |
| 改弹窗顶栏字号 | `styles/tokens/03-scale.css` 的 `--blai-fs-control`（桌面 13 / 手机 14）：顶栏所有字形统一这一档，不再用 `--blai-fs-control-icon`；两弹窗顶栏几何在 `home-breakpoints.css`，关闭叉号在 `home-rule-edit-modal.css`，按钮盒仍 28px |
| 改处理方式分段切换 | 模板 `#blai-modal-sub-rewrite-mode-segment` 是视觉层，`#blai-modal-sub-rewrite-mode` 仍是隐藏数据锚点（带 `.blai-visually-hidden`，不被自绘 select 接管）；`rules/events/ui.js` 的 `applySubruleRewriteModeUI()` 同步选中态与 AI 输入框显隐，点击绑定在 `subrule.js` |
| 改正则语法高亮配色 | `styles/tokens/01-palette.css` 与 `02-themes.css` 的 `--re-*`：保留色相、`color-mix(..., var(--text-main))` 跟主题明度；`home-regex-highlight.css` 的覆盖层必须与 textarea 同字号/行高/字重，禁止加粗 |
| 改模型行操作 | 模板 `#blai-ai-model-actions-toggle` / `#blai-ai-model-actions-menu` 复用 `.blai-preset-menu` 与 `popover.js`；菜单项保留原 `#blai-ai-model-manual-add` / `-manage` / `-fetch` 三个 id，业务绑定与禁用态不用改；绑定入口在 `aiRewrite/settingsEvents/bindings.js` |
| 改差异记录 | `diff/tracking.js`（谁被记录）+ `messageMeta.js`（存取）+ `view.js` / `compare.js`（渲染） |
| 改命中规则定位 | `rules/ruleIdentity.js`（指纹）+ `rules/engine/patterns.js`（processor 带来源）+ `replace.js`（命中回调）+ `diff/ruleHitTrace.js`（存取回查，`findHitsForChange` 文本包含失败时以原文坐标重叠兜底、半开区间避免串相邻规则；`renderHitCandidate` 用等宽淡底 code chip + 弱化箭头展示查找词→替换词）+ `diff/events/diffRelatedRules.js`（UI：`buildClickedHead` 只渲染定位片段 chip，弹窗 header 已有唯一标题，body 不再重复加次级标题） |
| 改全文改写上色 | `styles/pages/diff/00-diff.css`（`.blai-diff-modal-content ins/del` 用 `--blai-diff-stage-*`，片段/全文共用） |
| 改深度清理范围 | `inventory.js`（列什么）+ `contentItems.js`（读什么）+ `apply/`（写回什么）+ `view.js`（界面说明） |
| 改深度清理预览交互 | `deepClean/events/preview.js`（入口、筛选、逐条定位、差异勾选、取消在途请求）；主流程在 `deepClean/events.js`，执行阶段由 `startDeepCleanProcessing` 回调接回 |
| 改扫描结果指标文案 / 布局 | `deepClean/view/selection.js` 的 `renderDeepCleanScanResult`（指标名 + 口径说明 + 按钮文案）+ `styles/pages/clean/clean-deep-processing.css` + `clean-deep-responsive.css`；计数口径以 `deepClean/scan.js` 为准 |
| 改新手指引步骤 / 锚点 | `ui/tour/steps.js`（文案）与 `targets.js`（目标函数）。目标必须桌面/手机都存在且可见；手机端滚动由 `runtime.js` 的 `phoneTourScrollOwner` 处理。改完在桌面与手机双视口实测锚点与显隐 |
| 改对话框外观 | `ui/notifications.js` + `styles/components/02-controls.css` 的 `.blai-plugin-dialog-card` 段。`openPluginDialog` 的按钮绑了 `click touchend` 双通道（部分 WebView 合成 click 丢失），**touchend 分支必须 `event.preventDefault()`**：close() 经 `motion.js` 的 `fadeOutThen` 同步移除整个 modal，若不掐断浏览器随后合成的那次 click，它会落到原坐标下方的卡片 / 铅笔按钮上，误开别的分组编辑界面（手机端点删除确认后打开另一分组编辑框的根因）。触摸通道接管后本就不再需要合成 click；桌面只有 click，不受影响。全项目仅此一处 `click touchend` 双绑定 |
| 改菜单定位 | `ui/popover.js` + 对应 `*-menu` 的 CSS |
| 改说明气泡 | 模板按钮加 `data-blai-info-trigger="<面板 id>"`，面板用 `.blai-info-popover`；交互在 `ui/infoPopover.js`，样式在 `styles/components/08-info-popover.css`，几何 token 在 `tokens/03-scale.css`。文案真源是 `diff/diffCopy.js` 的 `REWRITE_HELP_ROWS`；限高走 `--blai-info-popover-max-height`（桌面 360 / 手机 300），`ui/popover.js` 对气泡改用该 token，超出滚动 |
| 改主题配色 | `styles/tokens/02-themes.css` 对应主题的令牌段 + 该主题的特殊分区规则；新主题还要扩展 `select option` 与 `data-theme` 容器列表 |
| 改弹窗尺寸 | `styles/pages/home/home-breakpoints.css` 的 `@media (min-width: 601px)` 段（四处同一把尺子） |
| 改容器内字号层级 | `styles/tokens/03-scale.css` 的 `--blai-fs-*` 五档；主标题 title、次级标题 sub、状态 / 计数 note。标题下说明文颜色统一 `--text-secondary`，字号按所依附标题层级分：容器大标题下说明用 body，二级标题（附加 / 生成参数）下说明降一档用 note。落点在 `pages/ai/00-ai.css`（含 `#blai-ai-generation-section` 的 note 覆盖）、`pages/ai/01-ai.css`（入口 small 显式 `opacity:1` 覆盖宿主 0.7）、`pages/clean/clean-main.css`、`pages/tools/00-tools.css`、`pages/feedback/feedback-*.css`；手机标签标题走 `--blai-fs-body` + `--blai-weight-normal`，其余手机端差异在 `99-mobile-split.css` |
| 改 AI 连接标题行 | `styles/pages/ai/01-ai.css` 的 `@media (max-width: 600px)` 段：开关绝对定位到最右，标题在整条栏里居中 |
| 改两行顶栏留白 | 行距唯一来源 `styles/tokens/03-scale.css` 的 `--blai-head-row-gap`（桌面 8 / 手机 6）管行与行之间；末行到正文的下方留白走同文件的 `--blai-head-bottom-gap`（桌面 8 / 手机 10）；`styles/layouts/01-responsive.css` 用 `:is()` 把首页 / 日志页顶栏 `padding-top` 指向它、全局头在这两页下留白归零；批量行作为第三行自动跟随；预设名字号在 `styles/pages/home/home-topbar.css`。其它页全局头留白不动。**顶栏自身内部留白**另走 `--blai-head-inner-gap`（双端 10px）：首页加在 `.blai-home-topbar` 的 `padding-bottom`（`01-responsive.css` 基础层 + `home-topbar.css` 手机层两处），日志页顶栏 `padding-bottom` 恒为 0——分隔线只由 header 的 `border-bottom` 画，内部留白改加在标签 `span` 的 `padding-bottom`（`feedback-workspace.css` 基线 + `feedback-diagnostics.css`/`99-mobile-split.css` 手机覆盖共三处），指示条随 span 底边走、仍压分隔线。两种留白分开：内部只改顶栏框内的呼吸感、不推动正文；外部 `head-bottom-gap` 只改顶栏到正文。切勿把日志页留白垫回 header，否则分隔线离开指示条又成双线 |
| 改弹窗 / 对话框背景 | `styles/components/02-controls.css` 的 `.blai-modal-card` 基线用 `--bg-surface`；中小对话框直接继承，手机端由 `pages/99-mobile.css` 的同名规则补齐。工作区型大弹窗各自显式 `--bg-base`（编辑分组 / 编辑子规则在 `home-breakpoints.css`，全局提示词在 `pages/ai/00-ai.css`，深度清理在 `clean-deep-shell.css`，净化对比在 `pages/diff/01-diff-polish.css`）；格式说明弹窗在 `pages/ai/02-prompt-guide.css` 按对话框用容器色、内部块用画布底 |
| 改字段底色 / 输入框边框 | `styles/tokens/02-themes.css` 的 `--blai-field-bg / --blai-field-bg-hover / --blai-field-border` 白名单：默认容器表面 + 边框，只有 AI 页与 AI 弹窗把 `--blai-input-bg` 接进来并去边框；落点在 `components/02-controls.css`、`03-toasts.css`、`06-native-select.css`、`pages/99-mobile.css`。非 AI 不写 `background:transparent`。编辑规则 / 编辑分组两个弹窗例外：`home-rule-dialogs-detail.css` 用 `:is(#id,#id) :is(.blai-input,.blai-textarea,.blai-select-box)` + `!important` 把 `03-toasts.css:113` 的边框 !important 盖回 0（底色同样 !important 保住），「程序改写 / AI 改写」滑动选择器 `.blai-subrule-rewrite-segment` 也去边框——注意它原先还在 detail.css 的空态组合选择器里被重画过一次，已拆出；首字段到顶栏留白走 `--blai-modal-first-field-gap`。查找内容框 `.blai-regex-input-wrap` 的外壳常驻边框也在 `home-regex-highlight.css` 去掉（`border:0`）──它只画在外壳、textarea 与高亮层本就都 `border:0` + 同 `--blai-input-pad-area`，删后两层一起左移 0.5px 但仍逐像素对齐，聚焦焦点环由 textarea 的 `--blai-ring-focus` 承担；该文件顶部已有 `css-frame-guard: allow .blai-regex-input-wrap` 登记 |
| 改跟随酒馆控件色 | `styles/tokens/02-themes.css` 的 auto 段：混少量 `--text-main` 决定明暗方向，浅色宿主比容器略深、深色略浅；不要再混 `--accent-color` |
| 改 AI 返回格式兼容 | `aiRewrite/response.js` 的 `collectJsonObjectCandidates` / `getAiRewriteResponseFormat`；只放宽外层包装（裸 JSON、四种代码块、混合文字中的对象），id / 数量 / 值类型语义校验不放松 |
| 改提示词格式说明 / 宏 | `aiRewrite/promptGuide.js` + `templates/purifier-page-ai.html`、`purifier-modals.html`、`purifier-prompt-guide.html`；说明弹窗只读，不提供插入按钮；宏按钮用 `mousedown` 捕获 textarea 选区再 `setRangeText`。新增模板要登记 `ui/shell.js` 的 `templateIds` 与初始化清理选择器 |
| 改编辑弹窗底距 / 替换项胶囊 | `styles/pages/home/home-breakpoints.css`：正文末尾留白只由滚动区 `padding-bottom` 提供，底栏不再叠 `padding-top`；替换项胶囊用容器色 `--bg-surface` |
| 改软键盘避让 | `ui/keyboardAvoidance.js`（唯一判定/滚动逻辑，由 `ui/shell.js` 初始化）+ `styles/pages/99-keyboard.css`：只给两个编辑弹窗正文补滚动行程，卡片总高与贴底底栏不动，继续沿用 `viewportLock.js` 锁定的 `--blai-viewport-h`；不要改成缩弹窗或顶底栏 |
| 改日志显示 / 操作 | `aiRewrite/debugView.js` 管中文文案映射，`feedback/diagnosticsFormat.js` 是诊断时间 / 标题 / 摘要表 / 可复制文本的唯一真源；页签断言写 `button[data-feedback-view]`，复制 / 导出 / 清空统一纯图标 |

## 样式文件职责速查

目录名只分层，不表职责；`pages/` 下用职责名，改样式前按此表定位。下表按 `styles/ORDER.json` 的加载顺序列出。

| 文件 | 管什么 |
|---|---|
| `pages/home/home-overview.css` | 首页规则卡、分组卡、批量操作、子规则字段（含 `[hidden]` 先例） |
| `pages/home/home-regex-highlight.css` | 正则语法高亮、标志提示、匹配测试区 |
| `pages/home/home-import-transfer.css` | 规则导入选择与转移弹窗 |
| `pages/home/home-rule-edit-modal.css` | 规则编辑弹窗：头部、字段、语法模式、测试区 |
| `pages/home/home-toolbar.css` | 首页页头、预设下拉、工具栏、批量面板 |
| `pages/home/home-preview-search.css` | 规则预览文本、分组详情、搜索框与最近搜索 |
| `pages/home/home-topbar.css` | 首页顶栏、卡片菜单、编辑弹窗筛选、手机窄屏 |
| `pages/home/home-breakpoints.css` | 首页宽屏断点；四个大弹窗尺寸统一在此 |
| `pages/clean/clean-main.css` | 净化页主列、模式卡、标签分组列表与分组开关 |
| `pages/clean/clean-scope-tags.css` | 标签（分组详情）编辑器弹窗 |
| `pages/clean/clean-tag-list.css` | 净化页标签列表、分组开关、下拉菜单 |
| `pages/clean/clean-deep-shell.css` | 深度清理外壳：遮罩、头部、内容区、选择与配置 |
| `pages/clean/clean-deep-modes.css` | 深度清理：规则预设、处理模式、执行面板、处理范围信息行 |
| `pages/clean/clean-deep-processing.css` | 深度清理：批处理进度、扫描与完成态 |
| `pages/clean/clean-deep-results.css` | 深度清理：进度、结果、完成态 |
| `pages/clean/clean-deep-responsive.css` | 深度清理响应式：900 / 600 / 920 / 700 四档媒体查询 |
| `pages/feedback/feedback-workspace.css` | 反馈页工作区、视图标签、提交表单 |
| `pages/feedback/feedback-form.css` | 反馈页表单控件：勾选框、按钮、状态与提示 |
| `pages/feedback/feedback-diagnostics.css` | 反馈页本地诊断与预览、手机窄屏顶栏 |
