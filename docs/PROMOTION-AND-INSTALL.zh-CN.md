# 给 Codex 换上喜欢的样子：Prism for Codex 安装指南

> **新版提示：alpha.13 已加入历史用量持久保存、自动备份与数字缓存恢复，并保留 GPT-6.3 Astra 价格自动同步。**文中 alpha.11 截图保留原始状态；新版下载见 [alpha.13](https://github.com/dandelion-fen/prism-for-codex/releases/tag/v0.9.0-alpha.13)，自动价格说明见 [Price Sync](wiki/Price-Sync.md)。

每天都在用 Codex，工作区也可以更合自己的心意。

[![Prism 工作区全景：壁纸、用量概览、快捷栏与叠放伙伴](images/windows-live-prism-overview-20261211-preview.webp)](images/windows-live-prism-overview-20261211.png)

*作者提供的工作区实机截图，首页概览选择“全部”。图中为本机采集到的部分历史记录与参考费用；各截图拍摄时刻和筛选范围不同，数值不应视为同一时刻的完整账单。*

我做了一个 **Prism for Codex**：给 Codex Desktop 加上主题、玻璃效果、随机壁纸与历史记录，再放两只可以抚摸、拖动和叠放的像素伙伴。它也能在本地整理 Token 用量和参考费用，让外观与日常使用信息集中在一起。

**已经装好 Codex 的 Windows 用户，下载便携包、完整解压，再打开 `Prism.exe`，就能开始连接和使用。** 加载器、托盘程序、运行时和本地用量采集都已包含，不需要自己编译，也不需要另外安装 Node。

**项目地址：** [Prism for Codex](https://github.com/dandelion-fen/prism-for-codex)

**版本下载：** [0.9.0-alpha.13 Windows x64 便携版](https://github.com/dandelion-fen/prism-for-codex/releases/tag/v0.9.0-alpha.13)

**完整文档：** [项目 Wiki](https://github.com/dandelion-fen/prism-for-codex/wiki)

> 本文安装指引更新至 **0.9.0-alpha.13**，更新于 **2026 年 12 月 14 日**，配图由项目作者提供，保留原始画面。下载入口截图仍显示当时的 **alpha.10**，用量面板截图显示 **alpha.11**；截图中的用量、费用和壁纸记录数均为拍摄时的本地状态。实际安装请按本文下载 alpha.12，后续版本可到 [Releases](https://github.com/dandelion-fen/prism-for-codex/releases) 查看。

网页配图使用轻量预览，点击图片可查看未修改的原始 PNG。[English illustrated guide](wiki/Illustrated-Guide.md)。

## Prism 能带来什么？

| 功能 | 可以怎么玩、怎么用 |
| --- | --- |
| 主题与玻璃效果 | 在黑曜石、暖炭灰、日光水晶、暖雪花石之间切换，也可以跟随 Codex 当前的深浅外观；调节强调色、透明度、模糊和动态效果。 |
| 随机壁纸与历史记录 | 接入 [栗次元 Alcy](https://t.alcy.cc/) 随机壁纸；换到喜欢的图后保留本地记录，之后可以从历史中切回来。也支持选择本地图片。 |
| 像素小伙伴 | 小喵与小蟹坐在输入框上沿，可以点击抚摸、分别拖动，或把一只放到另一只头顶；还支持跟随季节的装饰，例如冬季飘雪。 |
| 本地用量与参考费用 | 查看今天、最近一段时间和历史每日 Token 用量；有对应价格的模型会显示参考费用，并提供日期与模型筛选。 |
| 对话工具 | 在当前页面已加载的用户与助手消息中搜索、导出内容，方便回看和整理。 |
| 可拖动、可收起的快捷栏 | 将快捷栏放到顺手的位置，暂时不用时收成一个入口；位置和收起状态会保存。 |
| 窗口按钮主题适配 | alpha.11 在已验证的 Windows Codex 版本中，让右上角窗口按钮随深浅主题切换，改善深色背景下图标看不清的问题。 |

## 安装前准备

准备一台 **Windows x64** 电脑，并先安装、正常打开过 **Codex Desktop**。Codex 继续使用你原有的登录或 API 配置。

Prism 当前仍是非官方的 **Alpha 预览版**。已验证的参考环境为 Windows x64、Codex 安装包版本 **26.1201.5006.0**；其他 Codex 版本的页面变化可能需要适配。本文不作为 macOS、Linux 或 Windows ARM64 的安装教程。

## 第一步：进入项目页面，下载 Windows 便携包

打开 [GitHub 项目首页](https://github.com/dandelion-fen/prism-for-codex)，点击页面上的下载链接。下图红框标出了这个入口。

[![项目首页中的下载入口，红框标出“下载 alpha.10”链接](images/install-download-entry-20261211-preview.webp)](images/install-download-entry-20261211.png)

*图 1：下载入口的位置示意。截图来自 alpha.10，本文安装版本为 alpha.12。*

也可以直接进入 **[alpha.13 发布页](https://github.com/dandelion-fen/prism-for-codex/releases/tag/v0.9.0-alpha.13)**，展开 **Assets**，选择下面这个文件：

```text
Prism-Standalone-0.9.0-alpha.13-win-x64.zip
```

这是可以解压后运行的 Windows 便携包。名称中带 **Source** 的压缩包，以及 GitHub 自动生成的 **Source code**，用于获取源码；普通安装请选择上面带 **win-x64** 的文件。

发布页同时提供同名 `.sha256` 校验文件，需要核对下载完整性时可一并保存。

## 第二步：完整解压到固定文件夹

把下载的 ZIP **完整解压**到自己准备长期使用的位置，例如：

```text
G:\codex\prism_codex
```

这只是路径示例，也可以选择其他磁盘。找到解压后实际包含 `Prism.exe` 的目录，确认它与 `app`、`runtime` 文件夹放在一起。

```text
prism_codex/
├── Prism.exe
├── Prism.exe.config
├── app/
├── runtime/
├── source/
├── START-HERE.md
└── 快速开始.md
```

上面只列出部分文件。**保留压缩包里的全部内容，不要只把 `Prism.exe` 单独拖出来，也不要直接在 ZIP 预览窗口中运行。**

如果旧版 Prism 已经启动，先使用旧窗口或托盘菜单中的 **退出 Prism**。窗口右上角的 **X 只会收进托盘**，不代表程序完全退出。

## 第三步：双击 Prism.exe

打开解压后的文件夹，双击下图红箭头指向的 **`Prism.exe`**。

[![便携版解压目录，红箭头指向需要双击运行的 Prism.exe](images/install-prism-exe-20261211-preview.webp)](images/install-prism-exe-20261211.png)

*图 2：启动入口是 Prism.exe。app、runtime 和其他随包文件需要一同保留。*

连接时，根据自己当前的情况操作：

| 当前情况 | 应该怎么做 |
| --- | --- |
| Codex 还没有启动 | 打开 `Prism.exe`，程序会尝试启动并连接 Codex。 |
| Codex 已经有可用的本地连接 | 在 Prism 中点击 **连接 Codex／重新连接**。 |
| Codex 正在运行，但 Prism 一直等待连接 | 保存工作并完整退出 Codex，再点击 Prism 中的 **连接 Codex**，让它建立可用的本地连接。 |
| 旧版 Prism 还在运行 | 先在旧版中点击 **退出 Prism**，再打开新版。 |

首次连接前有正在进行的任务或未保存的草稿时，先处理好，再退出 Codex。

## 第四步：确认安装成功

看到以下状态，就可以开始使用了：

1. Prism 控制窗口显示 **0.9.0-alpha.13**。
2. 连接状态显示 **已连接 Codex**。
3. Codex 页面出现 Prism 的调色盘、用量统计、随机壁纸等快捷入口，点击后能够打开相应面板。

如果下载了新版，窗口却仍显示旧版本，优先检查是否还有旧实例，以及桌面、开始菜单或任务栏快捷方式是否仍指向旧文件夹。

[![Prism alpha.11 控制窗口显示已连接 Codex 和自动采集](images/windows-live-prism-control-center-alpha11-20261211-preview.webp)](images/windows-live-prism-control-center-alpha11-20261211.png)

*控制窗口显示 alpha.11、已连接 Codex 和自动采集。此处“今日 Token”与前面的全部记录概览属于不同范围；“部分历史记录不完整”提示保留在原图中。*

## 装好后，建议先体验这几处

### 先认识这条快捷栏

连接成功后，常用功能集中在下面这条快捷栏里。想换主题、查看用量或换壁纸，直接从这里打开。

[![Prism 快捷栏实机截图，可见拖动手柄、外观、用量、随机壁纸、历史展开、暂停和最小化按钮](images/windows-live-prism-toolbar-20261211-preview.webp)](images/windows-live-prism-toolbar-20261211.png)

*图 3：快捷栏的左侧手柄用于拖动，最右侧减号用于收起。截图中同时保留了这两个按钮的提示文字。*

按截图从左到右，对应操作如下：

| 按钮 | 用法 |
| --- | --- |
| 六点拖动手柄 | 按住拖动，调整快捷栏位置。 |
| 调色盘 | 打开外观控制中心，调整配色、背景和其他选项。 |
| 柱状图 | 打开用量统计面板，查看日期、模型与每日明细。 |
| 随机箭头 | 直接点击，随机换一张新壁纸。 |
| 向下箭头 | 展开随机壁纸历史，选择之前的图片。 |
| 暂停符号 | 暂停视觉效果，再次点击对应的恢复按钮可恢复。 |
| 减号 | 将快捷栏收起；点击收起后保留的 Prism 图标可以展开。 |

拖动位置和收起状态会保存。想恢复默认位置，可以打开 **更多 → 快捷栏 → 恢复默认位置**。

### 换一个主题，再调一点玻璃感

点击快捷栏的调色盘按钮，打开 **外观**，选择喜欢的配色，再调节面板不透明度、玻璃模糊和强调色。

右上角窗口按钮看不清时，可以查看 **外观 → 界面配色 → 窗口按钮随主题适配**。此项默认开启，在支持的客户端中同步 Codex 的外观设置，让原生图标随主题变亮或变暗。这个设置也会影响其他 Codex 窗口；暂停效果、关闭此项、切回自动主题或正常断开 Prism 时，会恢复先前的外观模式。

### 随机换一张壁纸，喜欢的还能找回来

先打开调色盘，再切到 **背景** 页面。这里可以预览当前图片，点击 **选择图片** 使用本地壁纸，或向下找到栗次元随机背景的分类设置。

[![外观控制中心的背景页面，展示当前壁纸预览、选择图片、显示背景图片开关和随机图片分类](images/windows-live-prism-background-20261211-preview.webp)](images/windows-live-prism-background-20261211.png)

*图 4：背景设置实机截图。中间显示当前图片及尺寸，右侧是面板内置的效果示意。壁纸作品权利归各自权利人。*

**直接点击随机壁纸按钮**会请求一张新图片；把鼠标停在按钮区域，或点击旁边的展开箭头，可以打开随机记录，从中选择之前保存过的壁纸。

[![随机壁纸记录展开后的实机截图，展示当前使用标记、历史缩略图、保存数量与栗次元来源](images/windows-live-prism-history-20261211-preview.webp)](images/windows-live-prism-history-20261211.png)

*图 5：展开后直接点击缩略图即可切回旧壁纸，“当前使用”标记方便辨认。截图拍摄时保存了 29 张记录，这个数字会随自己的使用情况变化。*

新图来自 [栗次元 Alcy](https://t.alcy.cc/)，需要联网；已保存的历史图片可以从本地恢复。也可以在 **背景** 页面选择自己的本地图片。

历史最多保留 **最近 30 张、合计 64 MiB**，达到数量或容量上限时会移除最早的记录。遇到特别喜欢的图，建议另外保存原图，历史面板适合日常回看与切换。

### 和小喵、小蟹互动

打开 **外观 → 像素小伙伴**，选择显示一只还是两只，也能调节大小和季节装饰。

点击伙伴可以抚摸，单独拖动能换位置，把一只放到另一只头顶可以叠起来。拖动底座时会一起移动，拖开上层则可以拆开。冬季能看到飘雪等装饰，也可以手动选择季节或关闭。

[![小喵和小蟹并排坐在输入框上沿，带有冬季装饰](images/windows-live-prism-companions-20261211-preview.webp)](images/windows-live-prism-companions-20261211.png)

[![小喵叠放在小蟹头顶的实机效果](images/windows-live-prism-companions-stacked-20261211-preview.webp)](images/windows-live-prism-companions-stacked-20261211.png)

*并排和叠放的实机效果。截图中 Codex 的权限、项目与模型标签属于作者当时的工作区状态，并非安装 Prism 的要求。*

### 看看今天和历史用量

点击图表按钮 **Prism 用量统计**，按日期范围和模型查看汇总，也可以向下查看 **每日用量与参考费用**。

[![Prism alpha.11 用量统计实机截图，展示全部记录、全部模型、Token 汇总、缓存输入占比、已知参考费用及每日明细](images/windows-live-prism-usage-alpha11-20261211-preview.webp)](images/windows-live-prism-usage-alpha11-20261211.png)

*图 6：alpha.11 实际用量面板，筛选范围为“全部记录／全部模型”。图中是作者本机采集到的部分历史记录与已知参考费用，并非完整账单；缺少起始累计基线、未计价模型等提示均保留在原图中。*

面板可以这样看：

- **日期范围和模型**：先决定要看今天、最近一段时间还是全部记录，再按需筛选模型。
- **所选范围 Token**：查看本次筛选下的总量，以及输入、输出的分项。
- **缓存输入占比**：了解输入中缓存命中的比例；缓存输入已经包含在输入统计中，不需要重复相加。
- **已知参考费用**：查看能核对到价格的部分，缺价用量会另作提示。
- **每日用量与参考费用**：向下查看逐日 Token 和费用，方便对照不同日期的使用情况。

Prism 在启动时扫描，运行时每 **30 秒**增量扫描一次，也支持手动刷新。它只统计 Codex 已写入本机日志的用量；历史不完整或价格缺失时，会显示相应提示。**参考费用是估算，不等于官方账单、中转站扣费或账户余额。**

## 日常启动和更新

以后直接打开安装目录中的 **`Prism.exe`** 即可。想在桌面启动，可以为它创建快捷方式，程序本体和其他文件继续留在原目录。

关闭 Prism 窗口会留在托盘中，需要彻底退出时选择 **退出 Prism**。正常退出会撤销 Prism 增强，Codex 继续运行。

需要更新时，在 Prism 窗口底部或托盘菜单中点击 **检查更新**。发现新版后，确认安装才会下载、校验和替换，并自动重启 Prism 与 Codex。**确认更新前先保存草稿、完成正在执行的任务。** 更新流程会保留安装路径并备份旧版本；不要通过清除 Codex 网站数据来更新，以免丢失外观设置和壁纸历史。

## 两个常见问题

**打开后没有看到快捷栏怎么办？**

先看 Prism 是否显示 **已连接 Codex**。如果还在等待，按前文的连接表处理；已连接但入口缺失时，确认运行的是新版，并检查快捷栏是否已经收起为单个 Prism 图标。仍无法解决时，可以提供 Prism 活动记录及 Codex、Prism 版本反馈问题。

**用量为什么不是实时变化，或者历史不齐？**

统计依赖 Codex 本地已落盘的用量事件，生成中的请求可能需要稍等。首次扫描大量历史记录也可能分批补齐；缺失的日志和无法核对的数据不会被猜测补上。

## 项目与反馈

Prism 希望让长时间使用的 Codex 工作区更顺手，也更有自己的风格。喜欢换壁纸、研究主题，或者想把本地用量一起看清楚，都可以下载体验。

欢迎在 GitHub 留下 Star，也欢迎用 Issue 分享建议。反馈时带上 Prism 版本、Codex 版本和复现步骤；截图及日志片段请先去掉密钥、账户信息和私人聊天内容。

- **项目仓库：** [dandelion-fen/prism-for-codex](https://github.com/dandelion-fen/prism-for-codex)
- **下载发布版：** [Releases](https://github.com/dandelion-fen/prism-for-codex/releases)
- **详细教程：** [Wiki](https://github.com/dandelion-fen/prism-for-codex/wiki)
- **问题与建议：** [Issues](https://github.com/dandelion-fen/prism-for-codex/issues)

*Prism 为非官方开源项目，使用 GPL-3.0-only 许可证。壁纸作品权利归各自权利人；随机壁纸服务会收到获取新图的网络请求。本文十张配图由项目作者提供，原始 PNG 保持不变，网页显示轻量预览；数值和界面状态以各截图拍摄时为准。*

## 参考项目与致谢

感谢以下项目作者和贡献者，为 Prism for Codex 提供代码基础、设计参考与配套资源。

| 项目 / 资源 | 作者或贡献者 | 在本项目中的作用 |
| --- | --- | --- |
| **[Obsidian Prism](https://github.com/RMvdesi/obsidian-prism)** | **RMvdesi** 及其上游贡献者 | 主要视觉与代码基础：主题配色、玻璃材质、光学与波场、弹簧动效，以及小喵和小蟹的像素素材子集；由本项目适配到 Codex。 |
| **[Agy Powertools](https://github.com/WhiteBr1ck/agy-powertools)** | **WhiteBr1ck 和贡献者** | 改编输入框边缘流光与侧栏动画表达，并参考用量界面布局；本地用量采集和对话工具由本项目独立实现。 |
| [agy-claude-style](https://github.com/0DNANCY/agy-claude-style) | 0DNANCY | Obsidian Prism 署名记录中的底层像素与视觉基础，原有 MIT 声明继续保留。 |
| [Lucide](https://github.com/lucide-icons/lucide) / [Node.js](https://nodejs.org/) | 相应项目贡献者 | 分别提供界面图标和独立运行所需的随包运行时。 |
| [栗次元 / Alcy](https://t.alcy.cc/) | 壁纸服务及各作品权利人 | 提供用户主动请求的随机壁纸；图片作品权利归原权利人。 |

上述致谢对应具体改编、参考、组件或服务使用，不表示完整集成上游全部功能，也不表示获得原作者或 OpenAI 的官方背书。完整来源映射与许可证记录见 [详细致谢](wiki/Acknowledgements.md)、[PORTING.md](../PORTING.md)、[NOTICE](../NOTICE)、[THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md) 和 [LOCAL_NOTICES.md](../LOCAL_NOTICES.md)。也感谢提供截图、反馈问题和参与安装验证的用户。
