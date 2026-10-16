# React 迁移计划与验收要求

## 迁移阶段结论（2026-10-17）

React 实现、原站功能迁移、已发现问题修复与旧代码清理已完成。最终类型检查、生产构建和静态检查通过；6篇文章、9个公共路径、RSS与7页搜索索引有效。原始文章和图片未改动。

浏览器已补验系统主题实时切换、存储异常、减少动态效果、移动搜索/图库/回顶及归档交互；隔离构建已验证固定主题色、横幅和署名。用户已确认当前基本无问题并授权收尾提交。真机硬件和线上发布不包含在上述本地验证结论内。

以下计划与基线保留为实施历史。下一阶段是连续 SVG 滚动开场；尚未推送或部署。

计划日期：2026-10-16。当前状态（2026-10-17）：旧 Astro/Svelte/Swup 页面配置与依赖已移除，临时 fixtures 和验证站已清理；仓库使用单一 `tsconfig.json`。`dev:react` 也通过 `scripts/dev.mjs` 启动；`astro` 与 `verify:migration` 命令已移除，保留 `verify:static`。Node 最低版本为 22.22，CI 使用 Node 22。该状态不代表线上已发布、功能与性能完整验收完成，或滚动驱动开场已实现。

## 1. 目标与阶段边界

将当前 Astro + Svelte 博客完整迁移到 React，并继续部署到 GitHub Pages。先保留现有内容、网址、配置能力与功能，再优化交互和性能。完成标准是功能逐项有验证证据，不能以页面能打开代替完整迁移。

计划已交付功能盘点、技术方案、实施顺序与验收标准。用户已明确回复“确认，按计划开始迁移”，实施按下述阶段推进。

本阶段首页直接显示博客，不实现开场进入动画。后续开场需由 SVG 等可实时变化的图形构成：滚动连续驱动路径、空间位置、尺度、遮罩和视差；同一视觉对象从个人介绍连续过渡到网站。静态分镜图片只作为设计参考，不能把图片切换或淡入淡出当作最终开场实现。

## 2. 迁移前检查基线（截至 2026-10-16）

- 当前技术栈：Astro 5.13.10、Svelte 5、TypeScript、Tailwind CSS 3、Stylus、pnpm 9.14.4；CI 使用 Node 22。
- 当前发布方式：`.github/workflows/deploy.yml` 在 main 的 push / PR 时检查与构建，随后发布 `dist`。实施时应顺带审查 PR 事件下的部署条件，使 PR 只校验、main 才发布。
- 当前有 14 篇 Markdown：`posts` 下 6 篇、`guide` 下 7 篇、`spec/about.md` 1 篇。6 篇文章均为非草稿；About 来自 `src/content/spec/about.md`；`guide` 是独立指南内容，没有公开页面路由，不应意外发布为文章。
- 首页使用 `src/pages/[...page].astro` 构建分页；文章详情使用 `src/pages/posts/[...slug].astro` 静态生成。
- 当前首页浏览器基线：6 篇文章，3 类分类（Develop 1、Research 2、Tutorial 3）；每页容量配置为 8。不能因当前只有一页而删掉分页能力。
- 当前实际文章网址含目录和文件名的小写 slug，例如 `/posts/006_chatgpt_game_autoplay/chatgpt_game_autoplay/`。正式迁移前从旧构建产物导出完整 URL 清单，不靠新代码猜测 slug 规则。
- 浏览器抽查：桌面 1707×769 与移动端 390×844 首页均无横向溢出；移动端模拟系统深色后 `html.dark` 生效，默认 hue 为 250。
- 第一轮浏览器查看的是旧版开发服务器，搜索显示开发占位结果。随后已在原版生产构建和静态预览中补查：`pnpm build` 成功，9 个公开 HTML 路径均返回 200，RSS 含 6 篇且 XML 可解析，Pagefind 1.4.0 索引 7 个页面、1313 词，详见 `docs/migration/ASTRO_BASELINE.md` 与 `astro-baseline.json`。
- 当前无适用的 AGENTS.md，计划开始前工作区无已跟踪修改。

## 3. 目标架构

采用 **React + TypeScript + Vite + React Router Framework Mode + 静态预渲染**。

React Router 提供路由、布局和导航；在构建时为全部公开文章、分页、归档和 About 生成独立 HTML 以及导航所需数据。部署时只发布静态产物，不依赖运行中的 Node 服务。动态 slug 必须从内容清单显式枚举；不能只开启 `prerender: true` 后默认文章也会生成。

构建链路：

```text
Markdown / Frontmatter / 站点配置 / 本地图片
                    ↓
内容校验、slug 与资源清单、Markdown 编译、图片处理
                    ↓
React 路由预渲染 → 每个公开路径的 HTML 和导航数据
                    ↓
RSS / robots / sitemap / 404 / Pagefind 索引
                    ↓
最终静态发布目录 → GitHub Pages
```

浏览器端负责主题、归档筛选、搜索、浮层、目录、图片预览与动画。Markdown、语法高亮和图片压缩留在构建阶段；文章按需加载，不能把所有文章全文打进首页脚本。

### 技术选择

| 部分 | 方案 | 原因与约束 |
| --- | --- | --- |
| 页面 | React Router Framework Mode，`ssr: false` + 全路径预渲染 | 支持完整 HTML、客户端导航和静态托管；保留正常 URL |
| 内容 | 自建小型构建层 + Frontmatter schema + unified/remark/rehype | 复用现有 Markdown 扩展，解除 `astro:content` 耦合 |
| 样式 | 先沿用 Tailwind 3、Stylus 与 CSS 变量 | 迁移阶段保持视觉和主题能力，不同时大幅升级样式系统 |
| 代码块 | Expressive Code 独立构建集成 | 保留行号、标记、折叠、语言徽标、复制等能力；先验证现有插件输出 |
| 搜索 | 保留 Pagefind，索引最终 HTML | 搜索覆盖正文和标题；不能仅搜索标题替代原功能 |
| 图片 | Sharp 构建处理 + 静态资源清单 | 替代 `astro:assets`，保留尺寸、路径解析、优化与预览原图 |
| 图库 | 保留 PhotoSwipe | 在 React effect 中初始化与清理 |
| 动画 | Motion for React + CSS；原生滚动 | 可中断弹簧、布局过渡、按需动画；滚动中不逐帧触发全树更新 |
| 全局状态 | ThemeProvider / 局部状态 / URL 查询参数 | 当前规模无需增加大型状态管理依赖 |
| 国际化 | 保留现有 i18n 数据与配置选语种方式 | 不把配置语言能力误改成新增语言切换器 |
| 发布 | pnpm、GitHub Actions、GitHub Pages | 先在本地静态目录验收，再切换发布 |

依赖版本在实施第 1 阶段检查官方支持范围后锁定，并记录 Node、pnpm、React、React Router、Vite、Motion 的兼容组合。保留 Node 22 / pnpm 9 的意图优先；若确有兼容冲突，先给出证据再调整。

### 建议目录

```text
src/
  app/                 # React root、路由、页面与错误边界
  ui/                  # 布局、文章卡片、侧栏与交互组件
  features/            # theme、search、archive、toc、lightbox
  lib/                 # 框架无关的类型、日期、URL、内容查询
  generated/           # 内容清单、编译结果，构建生成并忽略提交
  content/             # 现有文章、指南、About 与随文图片
  assets/              # 现有站点图片
  styles/              # 主题变量、文章样式、基础样式与动效 token
  i18n/                # 现有翻译与映射
  config.ts            # 保留作为用户编辑的站点配置入口
scripts/
  content/             # 内容校验、编译和资源处理
  build-static/        # RSS、sitemap、robots、404 等静态产物
docs/                  # 验收记录与迁移前后对照
```

旧 Astro 入口在迁移期间保留用于对照；完成兼容验收后移除 Astro/Svelte/Swup 运行依赖、旧组件与过时配置。最终生产网站由 React 统一承接，不留下两套页面状态系统。

## 4. 功能迁移清单

| 功能 | 当前入口 | React 必须保留的结果 |
| --- | --- | --- |
| 首页与分页 | `src/pages/[...page].astro`、`PostPage`、`Pagination` | 时间倒序、8 篇/页、摘要、封面、链接和空/首/末页行为；测试超过 8 篇的场景 |
| 文章详情 | `src/pages/posts/[...slug].astro` | 原 URL、标题、发布日期/更新日、分类标签、字数/阅读时间、封面开关、正文、许可、前后篇 |
| 内容模型 | `src/content/config.ts` | title/published/updated/draft/description/image/showCover/tags/category/lang 的校验和默认值；保留实际日期语义 |
| 草稿 | `src/utils/content-utils.ts` | 开发可见、生产不进入页面、索引、统计、RSS、sitemap；指南不可误发布 |
| 归档 | `ArchivePanel.svelte` | 按年分组、读取现有查询参数；正确处理重复 tag/category、uncategorized、无结果；增强 URL 状态与前进后退同步 |
| 分类与标签 | `Categories`、`Tags`、`url-utils.ts` | 数量、排序、中文编码、未分类、标签 More 展开收起与过滤链接 |
| About 与资料 | `about.astro`、`spec/about.md`、`Profile` | 现有正文、头像、简介、邮件/GitHub 链接与配置入口 |
| 导航 | `Navbar`、`NavMenuPanel` | 桌面/移动导航、浮层外点关闭；站外链接和本站其他 Pages 子项目正常完整跳转；增强当前页面指示 |
| 搜索 | `Search.svelte`、`Navbar.astro`、`pagefind.yml` | 生产全文搜索、标题与摘要高亮、移动/桌面入口；增强过期响应丢弃及空词/空结果/错误状态反馈 |
| 深浅与主题色 | `LightDarkSwitch`、`DisplaySettings`、`setting-utils.ts` | light/dark/auto，系统变化监听，保留 `theme`/`hue` 存储键、色相 0–360 step 5、默认 250、重置与 fixed 开关 |
| 首屏主题 | `Layout.astro` | 预渲染后在首帧前应用已存主题，避免白闪与 hydration 不匹配；存储不可用时可正常访问 |
| Markdown | `astro.config.mjs`、`src/plugins` | 表格/列表/引用/链接、HTML、数学公式、提示块、GitHub 卡片、spoiler、标题锚点与段落分节 |
| 代码块 | `src/plugins/expressive-code`、`Markdown.astro` | 语法高亮、语言徽标、行号/标记/折叠、长代码滚动、复制完整纯文本；增强为确认写入成功后反馈，并处理失败 |
| GitHub 卡片 | `rehype-component-github-card.mjs` | 卡片展示和请求成功/失败状态；改为 React 生命周期加载，不能依赖插入 HTML 后 script 自动执行 |
| 目录 | `widget/TOC.astro` | 标题层级/深度、原锚点、高亮指示、内部滚动；增强直接 hash 与图片加载改变布局后的定位稳定性 |
| 图片 | `ImageWrapper.astro`、`astro:assets` | 相对文章路径、src 内资源、public 根路径、远端/data URL；尺寸占位、懒加载和异常处理 |
| 图片预览 | `Layout.astro` PhotoSwipe | 正文/封面点击打开、缩放/滚轮、双击、关闭与焦点恢复；切页后不重复绑定 |
| 横幅与滚动 | `MainGridLayout`、`Layout`、`BackToTop` | 当前 banner 默认关闭；保留启用/位置/credit 配置、回顶、响应布局、代码与公式横向可滚动 |
| SEO | `Layout`、文章页 | title/description、lang、OG/Twitter、BlogPosting JSON-LD、favicon；在静态 HTML 中存在 |
| 订阅与爬虫 | `rss.xml.ts`、`robots.txt.ts`、sitemap 集成 | 保留 `/rss.xml`、`/robots.txt`、`/sitemap-index.xml` 及关联地图；RSS XML 清理与正文处理 |
| 国际化 | `src/i18n` | 现有 10 份语言文案、别名与英文回退，尊重站点和文章 lang |
| 写作工具 | `scripts/new-post.js`、`frontmatter.json` | 继续使用 Markdown 文件夹写作和新建文章命令；编辑器配置适配新项目路径 |
| 基础体验 | 布局/样式/控件 | 响应式、长标题和长公式不撑宽页面、键盘操作、可见焦点、明确的加载与错误状态 |

归档兼容细节：当前 tag 内为任一匹配，category 内为任一匹配；二者同时出现时跨维度相交；uncategorized 存在时还会进一步筛选无分类。不能把参数改名或简化为只能选一个筛选项。

上述标为“增强”的行为属于在保留功能后的优化目标，不能称作旧版已有保证。旧归档只在 mount 读取查询参数；搜索没有阻止过期异步结果；复制点击后立即显示成功，未等待剪贴板写入完成；导航当前页指示和图片加载后锚点稳定性也需在 React 中补齐。

生产基线新增缺陷记录：当前 Pagefind 对 `ChatGPT`、`自动玩` 和完整文章标题可命中，但 `贪吃蛇` 单独查询未命中该文章；React 版须验证并改善中英文分词/检索。6 篇文章的可见标题当前不是 `h1`，迁移时改为语义化主标题并保留视觉样式，不能以复刻 DOM 为由照搬该缺陷。

现有声明能力与真实内容都要覆盖。指南中的示例可作为临时渲染用例，但不能混入生产文章。`.mdx` 被新建脚本接受不等于当前已启用 MDX；应先记录实际支持边界，不能把未实现的功能误称为已迁移。

## 5. 动画与主题规范

### 迁移阶段的动效

- 按钮按压：轻微 scale 约 0.97，释放后弹回，反馈起始目标小于 100ms。
- 设置/搜索/移动导航浮层：从触发位置展开，位置、尺度和圆角连续变化，使用有阻尼的弹簧；点击反向时从当前状态平滑返回。
- 标签展开与归档过滤：容器高度、元素位置连续调整，避免直接跳变；长文章正文不使用整体布局弹跳。
- 页面导航：共用导航栏、侧栏和主题状态保持稳定；在语义适合时采用共享元素/布局过渡。快速导航应打断旧动画，不积累等待队列。
- 目录指示与回顶：平稳跟随，保留用户主动滚动的控制权，不把正文滚动改成惯性劫持。
- 深浅切换：颜色过渡克制，图标可有弹性反馈；主题色变化贯穿页面、按钮、链接、浮层、目录和动效，而非只有一个按钮换色。
- 保留现有代码区深色主题可读性；不要为了“浅色模式”把代码底色无条件变浅造成高亮冲突。

初始弹簧候选参数为 stiffness 380 / damping 30 / mass 0.8，作为调试起点，不作为所有组件一律套用的固定值。大面板更稳，按钮更灵敏；连续响应过程中保持当前位置和速度。不能只用 fade-in-up 重复套所有组件来满足“动画升级”。

### 性能与可访问性

- 主运动优先使用 transform，避免每帧反复读写布局；高度变化限定在少量受控容器。
- 使用 MotionValue / requestAnimationFrame 等处理连续值，不在 scroll 每一帧更新整个 React 页面。
- 观察器、媒体查询监听、滚动监听、PhotoSwipe 与定时器均有清理；切页后不重复初始化。
- `prefers-reduced-motion` 下关闭弹跳、视差和大范围运动，保留内容可达与必要反馈。
- 性能目标在记录的参考设备/浏览器上验收：60Hz 下代表性交互稳定接近 60fps，稳态帧间隔 p95 目标 ≤20.8ms，超过 50ms 的帧比例目标 <1%；不把首次资源下载、后台节流混入稳态数字。
- 先测旧版并记录环境，再测 React 版；分别记录浮层开合、归档重排、页面导航、长文滚动。若未达到目标，保留问题和记录继续优化，不能仅凭主观观感声明“无比流畅”。

### 后续开场的接口预留

全站共用主题 token 和动画规范，可预留独立 IntroExperience 模块边界，但本阶段不挂载、不增加开场资源负担。未来采用固定舞台和标准化滚动进度驱动 SVG path/轨迹/clip-path/视差，同一对象在章节之间延续；快速正反滚动可逆，主题切换不重启动画，进入站点时标识与导航位置自然衔接。主路径尽量直接跟随滚动，装饰对象才适量用弹簧跟随，避免拖沓和失控。

## 6. 实施顺序、入口与改动范围

| 阶段 | 入口和范围 | 产出与通过条件 |
| --- | --- | --- |
| P0 旧版基线 | 现有构建/页面/配置，只读检查为主 | 完整文章与 URL 清单、资源和功能基线、截图；记录旧版缺陷；不声称尚未验证的能力已正常 |
| P1 React 骨架与预渲染验证 | package/lockfile、Vite/Router/TS、`src/app`、临时验证文章 | 首页 + 一个含嵌套 slug 的文章可预渲染；静态服务器无 rewrite 时直达/刷新通过；`.data` 和静态资源均可访问 |
| P2 内容构建层 | `scripts/content`、`src/lib`、`src/generated`、现有 plugins | 内容、URL、日期、元数据、标题锚点与资源清单对齐；最复杂文章的公式/代码/图片/GitHub卡片通过；生产草稿排除 |
| P3 页面与主题 | `src/app`、`src/ui`、`src/features/theme`、styles | 首页/分页/详情/归档/About/侧栏完整；既有主题状态继承，全部主题与 hue 组合可读；banner 配置仍可用 |
| P4 交互与动效 | search/archive/toc/lightbox 和动效 token | 搜索、过滤、目录、图片、复制、菜单与弹簧交互全部验收；前进后退、快速连点与清理正确 |
| P5 静态产物与部署 | RSS/sitemap/robots/404、Pagefind、workflow、写作工具 | 全部公开路径对应静态 HTML；RSS/地图/真实搜索通过；PR 只校验，发布 main；输出目录统一 |
| P6 完整对照与清理 | 浏览器、静态预览、构建检查、旧依赖和旧入口 | 功能矩阵、截图与性能记录齐备，再删除 Astro/Svelte/Swup；React 可独立构建和部署 |
| P7 后续开场 | 独立设计与实现阶段 | 在前述完整迁移后另行开展，按连续图形与滚动规范验收 |

P1 的最小验证只用于确认工具链，不能替代 P2–P6 的完整迁移。兼容问题先在该阶段解决，避免大量页面改写后才发现静态部署不通。

## 7. 验收矩阵与证据

| 验收项 | 验证方式与必须保存的证据 |
| --- | --- |
| 全路径兼容 | 对照旧版 URL 清单，逐个检查新产物和静态服务器 HTTP 响应；文章 HTML 包含正确标题与正文；动态文章 `.data` 请求正常 |
| 深链接 | 对所有类型做直接访问/刷新/前进后退；中文查询、标题 hash、未知路径真正 404 页面；不使用开发服务器 rewrite 掩盖问题 |
| 内容一致 | 逐篇核对 6 篇正文、Frontmatter、日期、分类标签、封面、前后篇、字数与阅读时间；检查本地图片与正文附件 |
| 未来文章能力 | 临时用例覆盖第 9 篇分页、草稿、无分类、空内容、showCover=false、长标题、中文 slug/查询和相对图片；用例与生产内容隔离 |
| Markdown 扩展 | 逐项截图/DOM 检查表格、代码高亮/标记/折叠/复制、公式、提示块、spoiler、GitHub 卡片和 HTML 嵌入；复制文本与源代码对照 |
| 主题 | light/dark/auto × hue 0/60/180/250/360；刷新持久化、系统变化、重置、fixed=true、存储不可用、首屏无闪烁 |
| 搜索 | 正式构建后的 Pagefind 索引；中文/英文标题与正文关键词、无结果、加载失败、快速连续输入；点击结果进入对应文章 |
| 归档 | 重复 tag/category、跨维度组合、uncategorized、中文编码、无结果、切回前一筛选；数量与生产文章一致 |
| 页面交互 | 目录跟随和 hash、图片缩放/关闭、键盘焦点、外点关闭、回顶、标签展开、banner开/关；跨页后再重复操作 |
| 响应式 | 360/390/768/1024/1440px 截图；主题设置、长标题、代码、公式、图片及移动搜索不撑宽视口 |
| 稳定性 | 快速导航、反向开合、连续切页，检查控制台与网络；无 hydration mismatch、重复监听、悬挂图库/滚动锁 |
| 动画 | 浏览器性能记录 + 屏幕观察；记录参考环境、帧间隔、长帧、主线程任务，验证可中断和 reduced-motion |
| 静态配套 | RSS XML、sitemap-index与子图、robots、404、OG/JSON-LD、favicon、外部链接及其他 Pages 子项目 |
| 最终独立性 | pnpm 干净安装、类型/构建检查、无 Astro/Svelte 生产依赖；最终目录可直接由静态服务器托管 |

浏览器模拟移动端可证明响应布局；真实手机触摸体验没有检查前不得声称已在真机验证。性能阈值是计划目标，目前尚无迁移后测试结果。

## 8. 风险与处理方式

- **内容编译耦合**：现有插件把数据写入 `data.astro.frontmatter`，必须改成框架无关结果，并与旧字数/阅读时间和摘要对齐。
- **脚本与 hydration**：GitHub 卡片的随机 ID / 内联 script、代码复制和图库初始化都要改成确定性输出与显式生命周期；只把 HTML 塞入 React 会丢交互。
- **URL 与图片路径**：先记录旧 slug、锚点、特殊文件名和最终链接。资源新路径可以变化，但正文引用、原网页 URL 与有效附件链接必须持续可用。
- **主题重复处理**：现有 Navbar 与 Svelte 主题控件均处理点击；统一状态和监听，保留用户模式选择语义，不照搬重复绑定缺陷。
- **搜索伪验证**：开发假搜索结果只供开发提示；验收必须使用最终 HTML 生成的 Pagefind 索引。
- **首屏与包体**：图片保留尺寸、字体按需加载，搜索/图库延后加载，不向客户端打包编译器、Sharp 和全部文章全文。
- **功能与动画争用**：正文阅读、锚点和历史位置优先；弹性用于反馈，不让内容跳动和滚动滞后。
- **部署切换**：通过全部验收后再切换正式构建入口与 Pages artifact。保留可回退的 Git 提交；本计划阶段不推送或发布。

## 9. 分工与工作规则

- 主对话负责架构决策、接口设计、改动范围、代码审查、集成与最终验收；按用户指定由 gpt-6.1-sol 决策。
- gpt-6-luna 承担只读盘点、类型和数据映射、已有模式下的简单组件转换、独立文档/清单等边界明确的任务。
- 简单任务先交给 Luna；涉及路由、内容构建、主题状态、动效设计、部署切换的取舍由主对话决定。
- 并行任务按文件范围隔离，禁止两个代理同时改同一核心文件；子任务返回后主对话审查，不以代理报告替代集成验证。
- 本轮已委派两个 gpt-6-luna 只读盘点任务，分别覆盖内容管线与交互主题。

## 10. 技术依据

- [React Router：静态预渲染与无运行时服务模式](https://reactrouter.com/how-to/pre-rendering)：支持显式枚举动态路径、静态 HTML 与客户端导航数据。
- [Vite：GitHub Pages 静态部署](https://vite.dev/guide/static-deploy#github-pages)：根据实际根站点配置 base 与构建发布目录。
- [Motion：弹簧与过渡配置](https://motion.dev/docs/react-transitions)：用于定义交互弹性与可中断过渡。
- [Motion：减少动态效果偏好](https://motion.dev/docs/react-use-reduced-motion)：用于保留信息与交互时减少运动。
- [Pagefind：HTML 索引](https://pagefind.app/docs/indexing/)：基于最终静态 HTML 构建搜索。

上述文档已用于技术规划；独立代码块编译和精确版本组合仍须在 P1/P2 实际验证。本文是完整目标的执行计划，不代表迁移已完成。
