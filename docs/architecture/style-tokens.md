# 词汇映射 · 样式体系

令牌分区、界面令牌落点、反馈页高亮约束与 `!important` 例外登记。构建工具细节不在随包文档重复，样式文件职责见 [change-map.md](change-map.md)「样式文件职责速查」。

## 样式体系

`styles/` 是唯一真源，五层。`styles/ORDER.json` 的 `order` 数组即层叠顺序：同特异性靠先后决胜，**调顺序会改视觉结果**，故顺序写在 JSON 而非脚本；新增分文件只改 ORDER.json。

审计入口、调试与发布流程由维护者按工作区协作约定执行，不在随包文档重复。

| 目录 | 职责 | 约束 |
| --- | --- | --- |
| `tokens/` | 调色板、五套主题、刻度 | 唯一来源，其他文件不许重定义 |
| `base/` | 重置与元素级默认值 | 只放元素级 |
| `components/` | 按钮、输入框、卡片、toast、统一对话框 | 新组件必须建独立文件 |
| `layouts/` | 覆盖层骨架、顶栏、侧栏、底部导航、响应式 | 不含业务页规则 |
| `pages/<page>/` | 单页排版 home/ai/clean/tools/feedback/diff/tour | 只写该页，禁止通用组件样式 |
| `pages/99-mobile.css` | 手机端跨页收尾：标题降档、弹窗背景、字段底色等既有差异 | 按既有 `@media` 分段压过各页桌面声明 |
| `pages/99-mobile-split.css` | 本轮双页分端布局唯一落点：日志 / 净化页容器色、页内标签、提交反馈第 4 标签 | 最后加载；每条带声明的规则都必须在 `@media (max-width: 600px)` 内，块外声明由 `mobile-layout-guard.mjs` 拦截；桌面基线由 `split-layout-baseline.json` 固定 |

三个令牌文件：`01-palette.css`（状态色、正则高亮 `--re-*`、差异来源色）、`02-themes.css`（auto/light/dark 的 `--bg-*` / `--text-*` / `--border-color` / `--accent-*`）、`03-scale.css`（`--blai-space-*` / `--blai-fs-*` 字号档 / `--blai-radius-*` / `--blai-border-*` / `--blai-size-*` 与语义层）。同类重复值先在 `03-scale.css` 找，别在各页重写字面量。

- **过渡节奏**（`03-scale.css`）：`--blai-duration-fast` 80ms（菜单、toast、开关滑块底色等微过渡）、`--blai-duration-base` 120ms（segmented 滑块）、`--blai-duration-switch-knob` 180ms / `--blai-duration-switch-track` 120ms（开关滑块位移与轨道底色）、`--blai-duration-slow` 140ms（有位移的控件过渡）、`--blai-duration-press-in` 90ms / `--blai-duration-press-out` 200ms（按压高亮：进场略快、松手淡出更慢）、`--blai-ease-out`（平滑减速不过冲）。只用于控件微交互；切页、弹窗与下拉菜单一律即时显示，不做转场（`04-motion.css` 只留说明注释，`motion.js` 时长返回 0）。
- **动效只动合成层属性**：位移一律用 `transform: translateX`（开关滑块 `--blai-switch-offset` 走轨道行程 = 轨道宽 − 滑块宽 − 左右内边距；不要用 `margin-inline-start`，后者每帧触发重排会卡顿）；高亮淡入淡出用 `background-color` / `color`，transition 写在基础态、`:active` 只以 `transition-duration: --blai-duration-press-in` 加速进场，松手才走 200ms 退场。编辑规则弹窗「程序 / AI 改写」segmented 用容器 `::before` 滑块 + `:has(.option:nth-child(2).is-active)` 平移，按钮只切文字色不铺底。所有新增 transition 都必须在 `@media (prefers-reduced-motion: reduce)` 下 `transition:none` 降级；且降级规则与定义写在同一文件末尾，避免被后合并文件同特异性覆盖。
- **高亮几何**（`03-scale.css`）：`--blai-highlight-radius`（8px 圆角）、`--blai-hit-pad-x`（左右 10px）、`--blai-hit-pad-y`（上下 4px），`--blai-highlight-inset-x` 是横向别名；顶栏文字按钮、整行入口、工具绑定行共用，底色四边不贴文案，不再逐控件写 padding / 圆角补丁。底栏导航项不铺高亮底，选中只换强调色文字 / 图标，与桌面同一套。
- **导航字号**（`03-scale.css` → `layouts/00-shell.css`）：桌面左栏 `.rail-btn` 与手机底栏 `.nav-item` 共 5 项，统一 flex column「图标在上、文案在下」。共用 `--blai-nav-icon-size`（正方形图标 width/height/font-size 同值，桌面 20px / 手机 18px，手机比桌面小一档）与 `--blai-nav-label-size`（文案取专档 `--blai-fs-nav-label`，双端固定 11px、`--blai-weight-normal`，不跟随手机 5 档放大、不加粗）。选中态只换 `--accent-ink`；新增导航项只加按钮节点，不另写字号 / 字重。
- **触控热区与视觉盒分离**（全站唯一做法，`pages/99-mobile.css` 的 `@media (pointer: coarse)`）：图标按钮的视觉盒保持紧凑——桌面 `--blai-header-button-size`（32px，中屏 36px）、手机 28px；44px 触摸热区由居中的透明 `::after`（`width/height: var(--blai-size-44)`、`pointer-events:auto`）外扩提供。高亮底只画在紧凑视觉盒上，**不要**靠放大按钮本体到 44px 再用透明边框 + `background-clip: padding-box` 裁回——那套会让同一枚图标在首页比别处大一圈，且 hover / active / selected 每态都要补裁切。需要 44px 热区的图标一律加进这条 `::after` 列表（`.blai-global-icon-button`、`.blai-home-toolbar-button`、`.blai-icon-btn` 等），新增图标按钮只加类名即可，不必再写几何补丁。首页两行图标同走手机 28px 基线，间距走全站 `--blai-topbar-icon-gap`（8px，与其他页面一致，首页不再单独压小），右边界贴 `--blai-canvas-pad`，中心逐列对齐；sticky 行高 `--blai-home-sticky-row-h` 也按 28px 算。
- **重复几何**：`--blai-focus-offset`（焦点描边间距）、`--blai-ring-inset`（1px 内描边环，颜色由使用处叠加）、`--blai-focus-ring-gutter`（2px，外扩焦点环 `--blai-ring-focus` 的容器缓冲：凡 `overflow:auto` 且直接包输入框/文本域的滚动容器都加这一圈，让框外 1px 焦点环完整落在容器内不被裁；生成 / 附加 / 提示词三个弹窗共用）、`--blai-icon-row-align` / `--blai-icon-row-line-height`（图标 + 同排文字的 flex 交叉轴对齐与行高，对勾伪元素也引用行高）、`--blai-icon-inline-shift`（无法拆成 flex 的 inline 图标/复选框唯一的 em 级基线补偿）。
- **两行顶栏间距**：`--blai-head-row-gap` 是全站唯一行距——弹窗标题与第二行控件、首页全局标题与页内顶栏、日志标题与标签行都读它；桌面 8px、手机 6px，在 `.blai-scope` 与 `@media (max-width: 600px) .blai-scope` 各定义一次（桌面值在 `.blai-scope`，手机覆盖必须写在同一选择器上，写 `:root` 会被自身类层级压制不生效）。页面文件不再写 padding-top 死值或"两段 padding 相加"，全局头在 overview / feedback 页下留白归零，间距只由页内顶栏一条 padding-top 表达。同行控件间距仍走 `--blai-modal-head-control-gap`、第二行工具行槽位走 `--blai-modal-head-toolbar-gap`；深度清理各顶栏与净化对比吸顶头只引用这些语义 token，不直接写 `--blai-space-*` 作为行距。
- **顶栏末行下方留白**：`--blai-head-bottom-gap` 是首页 / 日志页内顶栏末行到正文的唯一距离，桌面 8px / 手机 10px（手机贴边更明显，多留一档），同样在 `.blai-scope` 与其手机媒体块各定义一次。`layouts/01-responsive.css` 用 `:is()` 统一选择器把两个页内顶栏的 `padding-bottom` 指向它；首页顶栏基础层与手机层都引用而非写死值，批量行作为顶栏第三行自动跟着撑开。与 `--blai-head-row-gap` 分工：前者管顶栏到正文、后者管行与行之间，不混用。
- **UI 图标字号只有两档**：`--blai-icon-fs-follow`（通用同字号档 `1em`，基类 `.blai-ico` 默认取它，绝大多数图标不再单独声明）、`--blai-icon-fs-emphasis`（导航强调档 `hero` / 双端 18px，只给「弹窗标题返回箭头」「附加/生成参数右箭头」两类 chevron，放大一档做光学补偿）。参数右箭头自身带 32px 热区，`font-size` 与 `mask-size` 必须同时取强调档，只改 font-size 会被基类 `mask-size:contain` 撑满热区而无效。
- **层级与滚动条**：`--blai-z-*`（层级阶梯，见 [mechanics.md](mechanics.md)「层级阶梯」）。插件内滚动条默认隐藏但保留滚动：`--blai-scrollbar-mode` / `--blai-scrollbar-display` 双端压条，只有代码块与长列表在 `base/00-reset.css` 改回 `thin` / `block`；portal 浮层自身也读 `display` 变量，避免触屏时被宿主默认滚动条接管。保留可见时统一中性灰拇指（`--blai-scrollbar-thumb`），不用强调色；尺寸走 `--blai-scrollbar-size`，内缩按方向拆成 `--blai-scrollbar-inset`（滚动方向两端）与 `--blai-scrollbar-inset-edge`（侧向贴轨道），真值以 `styles/tokens/01-palette.css` 为准，不在文档写死像素。桌面只在悬停容器时显示、手机常显；圆角盒里的可见滚动条用 `clip-path: inset(0 round <容器圆角>)` 裁端角，不靠 thumb 自身圆角硬扛。

令牌挂在一组**容器选择器**而非 `:root`：`#blai-purifier-popup`、`.blai-modal-shell`、`#blai-scope-tag-editor-modal`、`#blai-rule-transfer-modal`、`#blai-diff-modal`、`#blai-rule-search-modal`、`#blai-preset-import-choice-modal`、`.blai-toast`、`#blai-loading-overlay`、`#blai-tour-layer`。弹层与 toast 不在主容器内——增删容器要同步令牌、`theme.js` 的 `data-theme` 列表与 `03-scale.css` 语义层。

### 界面令牌落点

项目偏好与术语见源码仓库 [`DESIGN.md`](../../DESIGN.md) 索引及 [`docs/design/`](../design/) 分册（不随发布包）；本节只记插件令牌与坑。

- **颜色三层**：`--bg-base`（画布）→ `--bg-surface`（卡片）→ `--blai-control-bg`（仅 AI 字段）。静态主题控件色显式 solid：light `#F6F7F9`、warm `#F2EEE5`、dark `#31353E`、dim `#3B4048`；hover/pressed 各再抬一档。auto 跟随酒馆时画布 / 正文直接读宿主变量，容器从酒馆底色往白提 12%；控件色只混少量 `--text-main`（94/6、88/12、82/18），不混强调色。
- **字段表面**：`--blai-field-bg / --blai-field-bg-hover / --blai-field-border` 决定：非 AI 页与对话框默认取容器表面 + 1px 边框，只有 AI 页与 AI 弹窗白名单把 `--blai-input-bg` 接进来并去边框；不要再在非 AI 处写 `background:transparent`。
- **结构分隔线与滚动条**：结构分隔线走 `--blai-border-soft`（低对比半透明），不与控件描边共用。滚动条默认隐藏，不再为滚动条预留宽度；尺寸走 `--blai-scrollbar-size`，内缩走 `--blai-scrollbar-inset`（滚动方向两端）与 `--blai-scrollbar-inset-edge`（侧向贴轨道），真值以 `styles/tokens/01-palette.css` 为准。portal 菜单挂 body，令牌由 `popover.js` 从锚点复制。
- **手机端高亮 / AI 连接配置**：手机端只保留聚焦 / 按下 / 选中态的强调色内描边，触摸模拟的 hover 不产生高亮；AI 连接配置的触发器与右侧图标各自成块，hover 只提亮对应控件，非 AI 只换边框高亮、不铺新底色。
- **滑动开关与坑**：轨道与滑块全用 CSS 绘制，开关按钮与同行铅笔 / 竖三点同规格（`32×32`），开启态与同行图标同色，间距走 `--blai-switch-gap`。开关只要滑块位移动画，不铺按压底色高亮：`11-feedback-states.css` 的通用按压 transition 与 active 高亮对 `[class*="switch"]` 一律排除；所有开关也不画 focus 描边——状态只由轨道底色 + 滑块位置表达，`02-controls.css` 通用按钮焦点环对 `[class*="switch"]` 排除，各页开关的 `:focus-visible` / `:focus-within` outline 规则已删。三条坑（宿主 FA 规则盖字号、checked 颜色被页面级规则压住、隐藏 checkbox 热区与可见按钮同尺寸）的写法见 `components/02-controls.css`、`pages/clean/clean-main.css` 相邻注释。盾牌图标只允许出现在酒馆页注入的人设保护按钮上，面板内人设开关不得改写其 `<i>`。
- 占位提示字走 `--blai-input-placeholder = --text-secondary`，不依赖浏览器默认中性灰：dark / dim 的冷灰字段上，默认灰只有 2.3~2.7:1 且因同时对比显黄；换成次级色后分别为 5.54:1 / 4.46:1，冷灰相（B-R 12 / 19）与容器一致。酒馆对 `.text_pole` / `textarea` 的 `::placeholder` 用 `--SmartThemeEmColor !important`，做法是只在这些控件上把该变量重定向到占位符令牌，不新增 `!important`。容器→输入背景的色温与层级保持不变：dark 画布 `#1B1D23`→容器 `#262A33`→输入 `#31353E`，dim `#262A30`→`#31363E`→`#3B4048`，B-R 均为 8~13 的冷灰，层级比 1.16~1.19。
- 交互反馈态：`styles/tokens/01-palette.css` 的 `--blai-state-*` 是组件层唯一入口，按 hover / active / selected / primary / danger / row 分类，裸 `color-mix()` 只留在令牌层。轻按钮 hover 走 `--blai-state-hover-bg / --blai-state-hover-ink`（中性微底 + 正文色，仅 `@media (hover:hover)`）；按下走 `--blai-state-active-bg`（中性再深一档），选中项走 `--blai-state-selected-active-bg`，主按钮 / 危险按钮走各自同色加深的令牌；active / 焦点 / 选中规则不包在 hover 查询里。深色主题的控件底只比容器微亮一档，且沿用本主题色相：墨夜 `#31353E`、柔灰 `#3B4048`，不再让两套深色主题共用一套深蓝灰。
- 弹窗背景按语义分层：中小对话框卡片一律 `--bg-surface`（当前主题容器色），手机端由 `pages/99-mobile.css` 的同名规则补齐；手机全屏自适应的工作区型大弹窗（编辑分组 / 编辑子规则、全局提示词、深度清理、净化对比、已撤销改写）显式用 `--bg-base`。提示词格式说明按对话框处理，卡片用容器色，内部示例代码块退回画布色保持一层明度差。不要把大弹窗的画布底带到普通对话框，也不要给对话框再叠第二种底色。
- 焦点态分两类：普通表单字段用 `--blai-ring-focus`（1px，画在边框外侧不挤占内容区；宿主 `textarea:focus` 的 1px 边框用 `border: 0 !important` 压掉）；**只有字段内的 UI 图标按钮**用 `--blai-focus-fill`（强调色 18% + 容器表面）铺满自身方块，不画内外描边。自绘下拉触发器 `.blai-native-select-trigger` 本身不做点击高亮，只在 `:focus` / `[aria-expanded="true"]` 压掉浏览器蓝框；菜单项沿用 `--blai-state-selected-bg`。通用按钮 outline 必须排除 `.blai-ai-icon-button`、`.blai-ai-embedded-button`、`.blai-native-select-trigger`、`.blai-preset-menu-item`。AI 连接配置的输入框/下拉框自身铺 `--blai-field-bg` 与 `--blai-control-radius`；下拉 caret 仍在触发器框内，右侧眼睛 / 清空 / 保存 / 刷新 / ⋮ 是框外独立圆角控件，与字段共用同色同圆角；`.blai-ai-compound-control` / `.blai-ai-key-control` 外层只负责排列，不再铺色或画焦点环。模板保留 `.blai-ai-embedded-field`，让通用焦点规则跳过，由字段自身承接焦点环。第三方主题强声明仍通过 `--ui-color-sec` 重定向到 `--blai-field-bg`（非 AI = 容器表面，AI = 控件色），复合字段内层取 `--blai-surface-none`，不直接写裸 `!important`。这样不新增 `!important`；反馈页裸标签仍用同色 inset 补可见边框。`.pages` / `.page-panel` 保持 `--blai-surface-none` 让 `--bg-base` 透上来；日间用实色，不用半透明叠灰底（发脏）。
- 自绘菜单三态统一走 `--blai-state-hover-bg`、`--blai-state-active-bg`、`--blai-state-selected-bg`（配套 ink 令牌），省略号菜单和 `.blai-native-select-menu` 与字段内图标共用同一组语义令牌。portal 菜单挂在 body 上，`popover.js` 的 `THEME_VARS` 必须同步复制这组状态令牌，否则 var 在菜单里取不到值。不要用实心 `--accent-color` + `--accent-contrast`：浅蓝底白字像浏览器原生 select 面板，跟插件菜单不是一套交互。AI 页 API 预设 / 模型由 `nativeSelectMenu.js` 包装，原生 select 只做数据锚点且 `display:none`，浏览器实测已确认。
- 图标统一构建期内联的 Lucide 线性图标（CSS mask data URI，离线可用），格式 `<i class="blai-ico blai-ico-<lucide名>" aria-hidden="true"></i>`；禁止内联 `<svg>`、CSS 拼三角/对勾、字符箭头。伪元素勾选与下拉箭头走同一组 mask token；装饰线条/圆点不算图标。新增图标先加进生成器的映射再跑构建，不手写生成的 token 文件；省略号只用竖向 `ellipsis-vertical`（⋮）。
- 图标间距分三档：顶栏 / 卡片头部纯图标组用 `--blai-topbar-icon-gap`（8px）；编辑弹窗大图标组用 `--blai-icon-action-gap`（20px）+ `--blai-icon-action-inset`；连接配置右侧独立图标按钮盒 40px（左右各 8px 内边距），与字段 gap = `--blai-field-icon-gap`（8px），字形间距与顶栏同档；只改 gap 不改按钮盒会得到假间距。
- 字号只用 5 档语义 token（`--blai-fs-*`），数字别名（`--blai-font-*`）与零散字号变量已连定义删除；双端档值与禁止整体缩放见 [`docs/design/03-text-icon.md`](../design/03-text-icon.md)「字号与字重」。次级入口图标（AI 设置行 chevron、消息对比 history）双端固定走 `--blai-fs-entry-icon`（11px），不跟随手机字号放大；mask 图标必须放在按钮内部 `<i>`，hover 底色加在外层容器，不能把 `blai-ico` 挂在按钮自身再用 `background` 简写，否则覆盖 `currentColor` 填充会让图标悬停时消失。手机页内标签标题用 `--blai-fs-body` + `--blai-weight-normal`，含选中态；标签高亮直角、指示条贴顶栏底边写在 `99-mobile-split.css`。间距语义层在 `03-scale.css` 第二块：`--blai-canvas-pad`(12)、`--blai-panel-pad`、`--blai-panel-pad-tight`(10)、`--blai-panel-gap`、`--blai-column-gap`、`--blai-head-gap`(6)、`--blai-head-pad`(8)、`--blai-row-pad`(10)、`--blai-head-row-gap`（全站两行顶栏行距：桌面 8px / 手机 6px，首页、日志、弹窗共用）、`--blai-feedback-update-gap`（反馈页版本提示与表单之间的唯一间距）。弹窗/对话框底栏按钮（含深度清理「扫描」）统一读 `--blai-modal-btn-font-size`、`--blai-modal-btn-font-weight`、`--blai-modal-btn-pad`、`--blai-modal-btn-margin`、`--blai-modal-btn-height`，页面文件不另写字号/字重/内边距/外边距。页面文件不写裸 `gap: 14px`。
- 桌面滚动区：AI / 净化 / 工具 / 日志四页的 `.pages` padding 为 0，滚动视口铺满；内容留白统一走页面根容器 padding `--blai-canvas-pad`，随内容一起滚走。首页规则卡与日志正文沿用同一 token，不要在 `.pages` 上再设固定上下 padding。
- 视口高度统一走 `--blai-viewport-h`（`100vh` 回退，支持时用 `100svh`），插件外壳与大弹窗不写 `100dvh`。宿主 viewport 用了 `interactive-widget=resizes-content`，软键盘弹出会压缩所有 `vh/svh/lvh/dvh`；手机端由 `ui/viewportLock.js` 在加载时把该变量锁成固定像素值，只在宽度变化（旋转）时重测，纯高度变化（键盘）不动——弹窗高度不缩、底栏留在视口底部，输入框由浏览器原生避让。桌面端保持 `100svh` 响应式。弹窗打开时输入框不自动聚焦，避免软键盘意外弹出。
- 两栏统一 `minmax(0, 5fr) minmax(0, 3fr)`（两端都要 `minmax(0, ...)`）与 `align-items: stretch`，不退回 `start`；断点、`box-shadow`、`grid-template-columns`、`transform` 保留字面量是刻意的。

### 反馈页与高亮的实现约束

反馈页桌面布局高度随内容增长（不用 `minmax(0,1fr)+height:100%` 锁死），否则「涉及区域」展开时详细说明框越过固定 footer 盖住隐私说明浅字；隐私说明设 `min-height` 避免换行跳动。查找区正则高亮态 `color: transparent` 与 token 颜色必须保留强声明（同属性在控件基线规则里仍有 `!important`，加特异性压不住）。

测试区命中高亮的固定做法：overlay 叠在 textarea 之下，命中时只把字段表面 `--blai-field-bg` 设为 `--blai-surface-none`（叠高亮层必需，不是字段默认底色）；**可见文字与光标始终由 textarea 自己渲染**，overlay 的文字（含 `<mark>`）一律 `color: transparent`、`mark` 不加水平 padding，只画匹配底色块。切勿反过来把 textarea 文字转透明、让 overlay 重画整段文字——那样 mark 的 padding 会把重画的字推离原生光标，光标就叠进字形里。overlay 与 textarea 必须有完全相同的边框和内边距（不要一边有边框一边又给 padding 补 1px），否则高亮块整体偏移。命中统计放测试框右上角。

**查找框（`#blai-modal-sub-target`）的语法高亮**与上面的测试区相反：textarea 文字转 `transparent`、**光标由 textarea 保留**（`caret-color`），彩色字由 `.blai-regex-highlight` 覆盖层逐 token 重画。两层字形度量必须逐项一致，否则光标（textarea 画）与字（覆盖层画）错位：`font-size` 同弹窗 13px、`line-height` 同 `.blai-regex-input-wrap .blai-textarea` 的 **1.55**（不是普通 textarea 的 1.5）、`font-weight` 一律 **normal**，各 token **只用颜色区分、禁止加粗**（西文符号如 `\A`、`(?<=` 加粗会与光标叠字）；两层都无边框（`border:0`）、padding 同用 `--blai-input-pad-area`，`word-break` 也同为 `normal`。旧写法给覆盖层补 1px padding 抵消 input 边框，宿主 DPR≠1 时边框缩成 0.51px、补偿多 0.49px，字相对光标右下错位。实测时量「光标 x − 前一字符右边缘 x」，并注入 bold 做反证。配对符号与匹配测试区底纹都用直角（`border-radius:0`），圆角会在符号两端和跨行接缝处吃掉底色。

配对高亮的触发时机：只有 `#blai-modal-sub-target` 上真实的 `click/keyup/select` 才调用 `syncRegexBracketPairHighlight()`。打开弹窗 / 切模式 / 改高亮开关 / 输入内容一律走无参 `renderRegexHighlightPreview()`，绝不读 `selectionStart` 去配对——刚 `.val()` 进去光标停在开头符号上（或旧值末尾），会被误判为「光标贴着括号」而自动加底纹。

两个规则弹窗顶栏叉号统一 `.blai-modal-close-x`，走 `.blai-icon-btn` 的 `border:none` 基线，不再需要 `!important` 例外。拆分样板见 `styles/pages/` 与各 `components/` 下的 `*-topbar.css` / `*-page.css` / `*-deep.css` / `*-processing.css` / `*-form.css` / `*-regex.css`。

### !important 例外登记

构建闸门按「相对基线的单次累计增量」设置 3 处上限：`+1~+2` 只记一行 info，不逐条 warn；达到 3 直接拦截并要求改写消除新增 `!important`。只有被拦截并确认无法用特异性 / token / `@layer` / 结构调整改写时，才在下表补一行，然后同步更新 `styles/quality-baseline.json` 的基线登记。

| 文件 | 选择器 / 属性 | 对抗对象 | 不能用 token / 特异性的原因 | 登记日期 |
| --- | --- | --- | --- | --- |
| `styles/pages/home/home-regex-highlight.css` | `.blai-regex-input-wrap .blai-textarea { border: 0 !important }` | `03-toasts.css` 给 `.blai-modal-shell .blai-textarea` 的 `border:var(--blai-border-1) solid var(--border-color) !important` | 同特异性，去掉 `!important` 就被基线压回 0.51px，与无边框高亮层差出 0.51px 偏移；token 会改到所有弹窗输入框 | 2026-12-03 |
| `styles/pages/ai/01-ai.css` | `#blai-ai-model-manage-close, .blai-ai-model-manage-delete { border: none !important; box-shadow: none !important }` | 主题对裸 `button` 的边框/阴影强声明 | 与既有叉号同类，提高特异性仍压不过；管理弹窗两个叉号必须无边框 | 2026-11-24 |
| `styles/components/01-entry.css` | `#qr--bar > .qr--buttons { width: auto !important }` | 酒馆 quick-reply 给脚本按钮组设 `width:100%` | 只改插件自身的组仍会被两侧满宽组挤到中间行；三组同属一行快捷按钮，必须统一按内容宽 | 2026-11-27 |
| `styles/base/00-reset.css` | 滚动条 `::-webkit-scrollbar-thumb` 及 `:vertical`/`:horizontal` 变体 `{ background-color: var(--blai-scrollbar-thumb) !important; box-shadow:none !important }`；track `{ background: ... !important }` | 酒馆全局 `::-webkit-scrollbar-thumb:vertical{background:var(--grey7070a)}` + `:hover` 轨道灰底；浮到 body 的下拉菜单实测被染成蓝紫 | 已排除：仅加颜色声明（被 :vertical 高特异性压过）、仅提特异性（方向伪类同分后加载者胜）、token 重定向（酒馆用固定变量非插件 token）。浏览器实测只有 `!important`+方向伪类能压住 | 2026-11-29 |
| `styles/base/00-reset.css` | 浮层自身 `.blai-feedback-area-options::-webkit-scrollbar-thumb` 等无空格选择器 + 方向变体 `{ background-color: ... !important; box-shadow:none !important }` | portal/popover 自身即滚动容器（overflow:auto），带空格的后代选择器匹配不到；酒馆 `:vertical` 把它染紫 | 已排除：带空格后代选择器（实测完全不作用于浮层自身）、提特异性（同分后加载者胜）。无空格 + `!important` + 方向伪类是浏览器实测唯一生效组合 | 2026-11-29 |
| `styles/base/00-reset.css` | `input[type=checkbox].blai-check-native` 基础态/选中态/`:focus-visible` 的 appearance、尺寸、边框、底色 `!important` | 酒馆 `input[type=checkbox]` 原生外观 + `:focus-visible` 主题色 outline | 已排除：提特异性（酒馆部分属性带 !important）、token（酒馆不读插件 token）。锁死 token 值才能真正不被主题覆盖 | 2026-11-29 |
| `styles/components/02-controls.css` | `:is(input:not([type=checkbox]):not([type=radio]), textarea, select):focus { border-color: var(--blai-border-highlight) !important }` | 酒馆对裸 `input/textarea:focus` 下 `border-color:主题色 !important`（实测反馈页 textarea 聚焦边框变紫） | 已排除：提特异性（对方也带 !important）、只设 box-shadow（实测出现强调色内环+宿主紫外框双色叠加） | 2026-11-29 |
| `styles/pages/ai/00-ai.css` | AI 设置页提示词展开框、字段内层控件的尺寸 / 底色 / 边框 `!important` | 酒馆对裸 `input/textarea/button` 的强声明；提示词展开框必须精确贴近容器，字段底色必须盖住主题注入色 | 已排除：提特异性（同分后加载者胜）、token 重定向（酒馆不读插件 token）；几何与底色锁死才能跨主题一致 | 2026-12-09 |
| `styles/pages/clean/clean-deep-shell.css` | 深度净化工作区与遮罩的 `background: var(--bg-base) !important` | 基础 `.blai-modal-shell` 的 `:not(#id)` 链特异性高于普通 ID 规则，去掉后顶栏与正文之间的空隙漏出遮罩色 | 已排除：提特异性（对方 `:not(#id)` 链更高）、token（问题在特异性不在取值） | 2026-12-09 |
| `styles/components/11-feedback-states.css` | 通用 active / 危险 active / 选中 active / 字段内 active 的 `background-color: var(--blai-state-*) !important` | 各页 hover 规则为压宿主裸 `button` 样式带 `!important`，同属性普通声明在按下的瞬间被 hover 压回 | 已排除：提特异性（hover 与 active 同元素同伪类，特异性无法分先后）、删 hover 强声明（宿主裸按钮会重新漏色）；active 必须双端可见，因此用同组强声明对齐 | 2026-12-10 |
| `styles/components/02-controls.css` | `.blai-primary-btn:active` / `.blai-plugin-dialog button.blai-danger-btn:active` 的 `background(...) !important` | 同页主按钮、危险按钮 hover 带 `!important`，按下会被悬停态覆盖 | 已排除：提特异性（同元素同伪类无法分优先级）、改 hover（宿主按钮底色会漏）；按下用同色加深令牌压住悬停态 | 2026-12-10 |
| `styles/pages/99-mobile.css` | `.blai-diff-related-mode .blai-diff-change:hover` 与 `.blai-diff-change-selected` 各保留一份 `outline/box-shadow !important` | hover 必须只在 `@media (hover:hover)` 生效，选中态要双端常驻；原合并规则在触屏会把 hover 高亮粘在已点元素上 | 已排除：合并选择器（触屏会粘滞）、只留选中态（桌面失去 hover 指向）；拆成两份强声明是唯一同时满足两端语义的写法 | 2026-12-10 |
| `styles/pages/home/home-rule-dialogs-detail.css` | `#blai-subrule-edit-modal .blai-subrule-back-btn { height/min-height: var(--blai-size-28) !important }` | 酒馆主题给 `.blai-icon-btn` 设 34px 高，把编辑子规则顶栏撑高 | 已排除：提特异性（宿主规则由主题样式后加载）、token（问题在尺寸覆盖不在取值）；补登记基线遗漏的 1 处 | 2026-12-10 |
| `styles/pages/99-mobile-split.css` | `#blai-feedback-workspace .blai-feedback-rail-toggle { border-radius: 0 !important }` | 宿主 `.text-btn` 在移动端给这枚伪标签按钮的圆角 | 浏览器实测去掉后计算值由 0px 变 6px，宿主圆角抢回；提特异性压不过宿主后加载规则，伪标签必须直角 | 2026-12-15 |
| `styles/pages/clean/clean-deep-preview.css` | `#blai-deep-clean-workspace .blai-deep-clean-preview-entry-bar h3 { font-weight: var(--blai-weight-normal) !important }` | `03-toasts.css` 的 `.blai-modal-shell h3 { font-weight: var(--blai-weight-bold) !important }` | 浏览器实测去掉后字重由 400 变 600（全局加粗抢回）；对方带 `!important`，普通声明与提特异性都压不过，条目名必须不加粗 | 2026-12-15 |
| `styles/pages/diff/02-diff-search.css` | `#blai-diff-modal .blai-diff-search-input::-webkit-search-cancel-button { display: none !important }` | webkit 内核对 `type=search` 的原生灰底叉号 | 只写 `appearance:none` 在部分 Chrome 版本仍露出原生叉号，必须叠 `display:none`；伪元素 display 计算值读不出，无法证明剥离零差异，保守保留 | 2026-12-15 |

新增条目时写明原因与已排除方案再登记这张表；不要只改 `styles/quality-baseline.json` 绕过闸门。
