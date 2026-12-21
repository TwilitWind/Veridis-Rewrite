# 样式文件职责速查

目录名只分层，不表职责；`pages/` 下用职责名，改样式前按此表定位。下表按 `styles/ORDER.json` 的加载顺序列出。

模块职责见 [modules.md](modules.md)，「想改什么 → 改哪里」见 [change-map.md](change-map.md)，令牌分区见 [style-tokens.md](style-tokens.md)。

| 文件 | 管什么 |
|---|---|
| `components/16-menu-danger-map.css` | 菜单危险项语义映射：规则 / 子规则 / 标签 / 预设的删除类菜单项统一取 `--blai-menu-danger-ink`，各页不再散写 danger 覆写 |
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
| `pages/99-field-focus.css` | 输入框 / 文本域 / 下拉焦点色收口；必须最后加载，用 `--blai-field-border-color` 覆盖页面级透明边框强声明 |
