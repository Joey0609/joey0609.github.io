# 原站生产基线

采集日期：2026-10-16。目的：为已提交的 React 迁移计划补充原站可对照的生产证据。此文记录 Astro 原实现，**不代表 React 已开始实施或通过验收**。

## 构建与产物

在未改动业务源文件、依赖和构建配置的情况下，执行当前项目的 `pnpm build`，退出码为 0。

- Astro 5.13.10 以 static 模式生成 `dist`，构建报告为 9 个页面。
- 构建图片优化阶段处理 25 个图片任务。
- Pagefind 1.4.0 扫描 9 个 HTML，索引 7 个页面、1 个语言 en、1313 个词；0 个过滤器、0 个排序。
- `dist/pagefind/pagefind-entry.json` 确认 `languages.en.page_count` 为 7。
- 已生成 `rss.xml`、`robots.txt`、`sitemap-index.xml`、`sitemap-0.xml`。
- 自动发现未显式注册的 guide 集合、Browserslist 数据较旧为构建提示，未阻止本次构建；没有在本轮为此升级依赖。

完整文件清单、大小与内容摘要由配套 `astro-baseline.json` 记录。全站构建文件总大小不等于首屏下载量。

## 浏览器对生产静态预览的核对

主对话通过 Chrome DevTools 检查原站 `pnpm preview --host 127.0.0.1 --port 4322`。这些结果证明本地构建产物的表现，不证明线上 Pages 版本与本地完全一致，也不替代未来 React 的静态部署检查。

从 `sitemap-0.xml` 读取全部公开页面并逐个 fetch，9 个页面均返回 HTTP 200：

```text
/
/about/
/archive/
/posts/001_gm220s_passwd/gm220s_passwd/
/posts/002_ubuntu_todesk_stuck/ubuntu_todesk_stuck/
/posts/003_bilibili_mask_remove/bilibili_mask_remove/
/posts/004_realtime_footmounted_ins/real_time_foot_mounted_ins/
/posts/005_anchor_free_auto_alignment/anchor_free_auto_alignment/
/posts/006_chatgpt_game_autoplay/chatgpt_game_autoplay/
```

这些 HTML 均有 title 与 description，文章页均有 `application/ld+json` 脚本。文章可见标题不是语义化 h1；About 有 `About Me` 主标题。上述检查尚未逐字段验证 JSON-LD 内容，不能把“存在脚本”当作所有结构化数据均正确。

`/rss.xml` 返回 200、Content-Type 为 text/xml，浏览器 XML 解析无 parsererror，6 个 item 与首页文章顺序一致。`/robots.txt` 与 `/sitemap-index.xml` 均返回 200；sitemap-index 指向原域名下的 sitemap-0，子地图列出上述 9 个 URL。

## 真实 Pagefind 搜索

在生产页面中使用 `window.pagefind`（而非开发占位数据）执行搜索并读取结果数据：

| 关键词 | 结果数 | 命中 |
| --- | --- | --- |
| UWB | 2 | 005 文章、About |
| Telnet | 1 | 001 文章 |
| ChatGPT | 1 | 006 文章 |
| 自动玩 | 1 | 006 文章 |
| 贪吃蛇 | 0 | 未命中，即使对应文章标题含该词 |
| 自动玩 ChatGPT 生成图片时的贪吃蛇 | 1 | 006 文章 |
| zzqqxxvvnonexistent | 0 | 无结果 |

结论：生产索引可以加载并检索，但存在中文子词检索不足。迁移验收需要中英文关键词用例；不能仅保留旧索引配置便声称中文搜索完整兼容。原因尚未定位，本轮不改搜索实现。

## 验证边界

- 本轮没有逐个操作全部浮层、复制按钮、图库和目录；这些仍在迁移计划的逐项验收范围内。
- 第一轮开发态桌面/移动布局与系统主题抽查记录在迁移计划中，本轮未新增真机测试。
- 本轮未采集可靠的动画性能 trace，不能据此给出原站或迁移后帧率结论。
- 本轮不切换构建入口、不安装 React 依赖、不推送或部署；实施仍等待用户对迁移计划的确认。
