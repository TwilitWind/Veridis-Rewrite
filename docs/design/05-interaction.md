# 交互 / 反馈

> 仅开发协作，不随插件发布。

## 控件

- 复选框统一 `input[type=checkbox].blai-check-native` 自绘，几何配色只从 `--blai-checkbox-*` 取，`::before{content:none}` 去原生第二勾；滚动条（含 portal）用 `--blai-scrollbar-*`（原生特异性压不过、尺寸变 0.9em、双勾叠加；portal 露紫滚动条）。
- 复选框按首行文字中线：`inline-flex + vertical-align:middle + height:1em` 再叠 `-0.125em`（middle 比字形中线低约 0.125em）。
- 复用宿主条目只补宿主真缺的，不写死它的动态值；魔法棒条目不自写 gap，跟随原生 `.flexGap5`。
- 同排小状态与操作按钮用同字号、胶囊圆角；空态提示只留虚线框不要底色且左缘对齐输入框。
- 需收窄的对话框底栏按钮靠右、按内容收窄不铺满，几何以编辑规则弹窗为准；内边距走 `--blai-dialog-*` 双端令牌，手机再收一档；编辑规则 / 子规则底栏与深度清理动作条不在此列（全宽大按钮显空）。

## 交互态分层

- 状态令牌入口是 `styles/tokens/01-palette.css` 的 `--blai-state-*`：组件层只引用语义令牌，不在组件里写 `color-mix()`。
- 悬停（仅桌面 `@media (hover: hover)`）：轻按钮统一 `--blai-state-hover-bg` + `--blai-state-hover-ink`（中性微底 / 正文色）；不缩放、不换强调色。危险项用 `--blai-state-danger-hover-bg` 保留危险色文字。
- 按下（双端）：轻按钮统一 `--blai-state-active-bg`（比悬停再深一档）；选中项用 `--blai-state-selected-active-bg`；主按钮用 `--blai-state-primary-active-bg`，危险按钮用 `--blai-state-danger-active-bg` / `--blai-state-danger-solid-active-bg`，全部同色加深，不缩放。active 规则不放在 hover 查询里。
- 选中 / 展开（持续态）：用 `--blai-state-selected-bg` / `--blai-state-selected-ink`（底层仍读 `--blai-focus-fill` / `--blai-focus-ink`）。选中规则写在 hover 之后，鼠标停在激活项上也不会被中性 hover 抹掉。
- 键盘焦点：独立按钮用 `--blai-ring-focus` 外描边，不放在 hover 查询里；连接配置右侧外置图标按钮改用 `--blai-state-selected-bg`，但 hover 不得再借这个强调色块。
- 禁用：降透明度 + `pointer-events:none` + `aria-disabled`；手机端没有 hover，只保留按下 / 选中 / 焦点 / 禁用。
- 主按钮与危险按钮保留自己的语义色：hover 只压暗一档，按下再压暗一档；不为它们另造中性 hover 块。

## 焦点 / 高亮

- 焦点 / 选中的强调色统一走 `--blai-border-highlight`（= 当前主题 `--accent-color`）：带边框控件把边框与内描边染成同一色，不叠 outline / 外阴影；焦点环统一走 `--blai-ring-focus`（1px，画在边框外侧），只让描边变粗绝不挤占内容区，静态不画框（宿主原生 `textarea:focus` 会画自己的主题色边框，插件用 `border: 0 !important` 压掉，避免叠成两种颜色并挤压文字）。
- 只有连接配置右侧外置 UI 图标按钮的键盘焦点用 `--blai-focus-fill` 铺满自身方块，不画描边；通用按钮 outline 明确排除 `.blai-ai-icon-button`、`.blai-ai-embedded-button`、`.blai-native-select-trigger`、`.blai-preset-menu-item`（描边会被右侧图标截断成半截高亮框）。

## 改写反馈

- 光标联动高亮只在真实点击 / 按键触发，不在打开 / 重绘时按默认光标触发（打开时光标停在开头符号，自动高亮误导）。
- 规则定位精确到实际改写的那一条，找不到明确显示「找不到」（一页带分数的猜测能力差）。
- 分批改写失败时已成功批写回、失败批保留原文，toast 报「已应用 X 批，Y 批未完成」；重试只重试未完成批（全有或全无会丢掉已成功结果）。
- 重新净化后正文变化不弹提示，只有未产生改写时提示「规则未命中或结果相同」（变化可直接看到，成功提示打断阅读）。
- 重复文本删除对齐到左侧旧份：`equal("极其") + delete("极其")` 归一为 `delete("极其") + equal("极其")`（默认 Myer 对齐会让保留项在前，读起来像把内容复制一份再在右边划掉）。
- 片段模式把无句末标点且与前句同段的残句并回前句，不单独占一条（段末手改被拆成独立行，用户认不出它属于原段落）。

## 标签行与分端

- 页内标签行高亮背景一律直角：手机点击态、桌面悬停 / 点击态都不圆角；选中指示条压住顶栏最下沿，不停在上方。指标只在标签整行等分时使用，标签中心按 2 项 25/75%、4 项 12.5/37.5/62.5/87.5% 分布。
- 首页顶栏文字按钮、AI 生成 / 附加参数整行入口、工具页绑定行的高亮底共用一组几何 token：`--blai-highlight-radius`（8px 圆角）、`--blai-hit-pad-x`（左右 10px）、`--blai-hit-pad-y`（上下 4px），`--blai-highlight-inset-x` 是横向的别名；底色四边都不贴文案，不再逐控件写 padding / 圆角补丁。按下 90ms 进场、松手 200ms 平滑淡出，不用瞬时抽走。绑定行不是三选一，不做常驻选中，只有悬停 / 按下 / 键盘焦点；底栏是五页互斥，但当前项与桌面一致只用强调色文字与图标，不铺常驻背景胶囊、不设点击态高亮底。手机顶栏是一条上下文栏：预设在左，新建 / 搜索 / 全部 / 更多四个动作贴最右，同一行排布。
- 手机页内标签与桌面覆盖层行为互斥：净化两标签每次回「标签范围」、不记忆；日志「提交反馈」在手机是第 4 个标签（互斥高亮、内容保留），桌面仍是覆盖层开关。分端由 `matchMedia('(max-width: 600px)')` 隔离。

## 页面 / 弹窗切换

- 不做转场：切页、弹窗、菜单一律即时显示；portal 菜单定位元素不叠 transform；`.active` 当帧唯一，快速连点只保留最后一次目标（整页 crossfade 会闪，手机端掉帧与菜单跳动）。
- AI 改写快捷入口置顶到酒馆助手脚本树首位，不绑定具体按钮、不另起一行（脚本树按注册顺序渲染，没有 z-index；绑定具体按钮会随按钮改名或隐藏失效）。
- 悬浮球收起→展开记住上次页面与滚动位置，会话只留内存，刷新浏览器清零；工具栏常规入口仍回首页。
