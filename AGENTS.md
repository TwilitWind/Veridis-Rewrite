# 协作规则（极简）

> 仅开发协作，不随插件发布。通用纪律（待办流转、样式拆分、改完即装机、提交闸门、9224 防护与看图方法）统一见工作区 `E:\Plugin Development\AGENTS.md`，一处定义、其余引用。本文件只记本插件特有的入口、本机路径与文档边界。

## 插件入口与启动（9224 实测必读）

- 酒馆页面重载后**插件注入约需 6~7 秒**，过早找 DOM 会拿到空节点或 0×0 几何；先等注入完成再操作。
- 打开面板的正确路径：**点酒馆魔法棒 `#extensionsMenuButton` 展开菜单 → 点列表项 `#blai-wand-btn`（文案「词汇映射」）**。
- 菜单状态会被记住：再次打开前先判断 `#extensionsMenu` 是否可见，可见就别再点魔法棒（会关掉）。菜单项可能在滚动区外，用事件派发点击更稳。
- 面板 `#blai-purifier-popup` 打开后，内部 `.rail-btn[data-page-target]` 切页；桌面端部分 rail 不可见，用事件派发 click 切首页。
- 连 9224 一律走 `safe-cdp.mjs` 的 `connectSafe()`，脚本只碰插件自身 DOM。细则见工作区 AGENTS.md「调试与看图硬规则」。

## 本机装机副本路径（工作区硬规则 6 指路到这里）

- 浏览器实际加载：`D:\Games\SillyTavern\SillyTavern\public\scripts\extensions\third-party\Veridis-Rewrite`（9224 实测 URL 是 `/scripts/extensions/third-party/Veridis-Rewrite/index.js`；只同步 `data/default-user` 不生效）。
- 用户插件目录副本：`D:\Games\SillyTavern\SillyTavern\data\default-user\extensions\Veridis-Rewrite`。
- 两处都要同步；每改一个运行时文件当次全量 `sync.mjs <源> <装机副本>`，CSS 先 build 再同步。时机 / 顺序 / 校验见工作区 AGENTS.md 硬规则 6；命令与镜像删除边界见工作区 `docs/engineering.md`。
- 本文件是协作文档，`sync.mjs` 的 `SKIP_NAME` 会跳过，装机副本里那份是旧副本属正常，别拿它的 hash 判断同步结果。

## 本机设置键（收尾核对）

- `D:\Games\SillyTavern\SillyTavern\data\default-user\settings.json` 里有两份字典缓存：`ultimate_purifier`（上游键）与 `ultimate_purifier_ai_rewrite`（本插件实际键）。9224 收尾窗口可能把后者写成 `failed`；收尾要核对后者为 `verified / 60962`。

## 随包文档边界

- 随包文档只有 `README.md`、`ARCHITECTURE.md`、`CHANGELOG.md`、`LICENSE`、`docs/architecture/*.md`；禁止写插件目录外的脚本路径、工具名、本机绝对路径、调试端口 / profile。
- 「怎么做、用什么工具」写进 `DEVELOPMENT.md`（源码文档，不随包），知识只分层不删除。`build-release.mjs` 会机械扫描随包 md，命中外部路径就按提示搬内容，不绕过闸门。
