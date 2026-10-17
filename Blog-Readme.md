# 🍥 Fuwari

# 你需要包含：https://minimal-light-theme.yliu.me/ 的内容
# 你需要参考：http://fineday.vip/ 的内容

本仓库源自 Astro 静态博客模板，目前站点由 React + TypeScript + React Router 静态预渲染构建。原模板与参考链接保留供后续维护者了解设计来源。

[**🖥️在线预览**](https://joey0609.github.io)

![Preview Image](https://raw.githubusercontent.com/saicaca/resource/main/fuwari/home.png)

> React 迁移与旧代码清理已完成，本地类型检查、生产构建和静态检查通过。验证范围与记录见 `docs/migration/REACT_UI_CHECKS.md`；本 README 不表示最新代码已部署到线上。连续 SVG 开场属于下一阶段。

## ✨ 功能与迁移状态

博客的目标功能包括响应式文章列表与分页、亮色/暗色模式、主题色、横幅配置、文章搜索、文内目录、文章归档、RSS 和站点地图。评论功能目前未实现。

当前构建入口使用 React 静态预渲染，仓库使用单一 `tsconfig.json`。`dev` 与 `dev:react` 均通过 `scripts/dev.mjs` 启动；`astro` 与 `verify:migration` 命令已移除，保留 `verify:static`。临时迁移 fixtures 和验证站已清理。滚动驱动开场尚未实现。

## 👀 环境要求

- Node.js 22.22 或更高版本（GitHub Actions 使用 Node 22）
- pnpm 9（仓库锁文件使用 pnpm 9.14.4）

从仓库根目录安装依赖：

```sh
pnpm install
```

## 🚀 本地开发

```sh
pnpm dev
```

`pnpm dev` 与 `pnpm dev:react` 都通过 `scripts/dev.mjs` 启动：先以开发模式编译内容，再启动 React Router 开发服务器。内容、图片、插件和站点配置变更会触发内容重建。

## 📝 配置与文章写作

站点标题、语言、主题色、横幅、目录深度、站点地址和导航等配置位于 `src/config.ts`；相关配置类型位于 `src/types/config.ts`。

使用现有脚本创建 Markdown 文章：

```sh
pnpm new-post 007_My_Post/My_Post
```

脚本会在 `src/content/posts/` 下创建 `.md` 文件及 Frontmatter 模板。将图片放在文章目录内，并通过相对路径引用；保存后开发服务器会重新编译内容。当前内容构建与生产文章清单面向 Markdown `.md`，不要把脚本接受 `.mdx` 扩展名当作 MDX 功能已启用。

Frontmatter 示例：

```yaml
---
title: My First Blog Post
published: 2026-10-17
description: A short description of this post.
image: ./cover.jpg
showCover: true
tags: [Foo, Bar]
category: Tutorial
draft: false
lang: en
---

Write the article in Markdown here.
```

`draft: true` 的文章不应进入生产文章、搜索和订阅输出；生产过滤行为仍以内容构建结果及验收记录为准。网站语言和文章语言使用项目当前支持的语言代码。

## 🧪 验证与生产预览

常用命令如下，均从项目根目录运行：

| 命令 | 用途 |
|:--|:--|
| `pnpm check` | 运行当前默认 TypeScript 检查脚本 |
| `pnpm check:react` | 检查 React 配置下的 TypeScript |
| `pnpm build` | 编译内容、预渲染 React 页面、生成静态配套文件并构建 Pagefind 索引 |
| `pnpm build:react` | React 构建的显式命令，与当前 `pnpm build` 的构建链路一致 |
| `pnpm verify:static` | 检查静态路由与资源等构建产物 |
| `pnpm preview` | 在本地以静态文件语义预览生产构建 |
| `pnpm preview:react` | 生产静态预览的显式命令，与 `pnpm preview` 一致 |
| `pnpm format` | Biome 格式化 `src` 源码 |
| `pnpm lint` | Biome 检查并自动修复 `src` 中可修复的问题 |

生产预览前先运行 `pnpm build`，然后运行 `pnpm preview`。预览默认地址为 `http://127.0.0.1:4173/`，可通过 `PORT` 环境变量更改端口。预览服务器直接读取构建好的目录，不使用 SPA fallback 掩盖缺失的静态路由。

React Router 的预渲染路由来自生成的内容索引；静态站点文件和 Pagefind 索引也在构建阶段生成。构建输出目录为 `build/client/`，其中包含各页面 HTML、`404.html`、RSS、robots、sitemap、搜索索引及本地静态资源。静态验证只覆盖脚本所检查的产物，不能代替浏览器中的交互与性能验收。

## 🚀 GitHub Pages

GitHub Actions 在 `main` 的 push、针对 `main` 的 pull request 和手动触发时运行检查与构建。工作流将 `build/client/` 上传为 Pages artifact；只有非 pull request 且 ref 为 `main` 时才执行部署步骤。要确认某次部署结果，请查看 GitHub Actions 对应工作流运行及 Pages 状态；本 README 更新没有验证最新线上版本。

## 📚 原模板与旧命令说明

原模板提供了以下建站方式，可用于创建独立 Fuwari 项目：

```sh
npm create fuwari@latest
# 或
pnpm create fuwari@latest
```

若从本仓库模板生成新仓库或 fork，请按上文使用 React 运行与构建命令。过去 README 中的 Astro CLI、Astro Check、`dist/` 输出目录和额外安装 Sharp 的步骤属于旧 Astro 工作流，不适用于当前 React Pages 构建。

## 项目内容与界面语言

- 顶部导航依次提供 About、Projects、Blogs 和 GitHub（随界面语言翻译）。默认首页 `/` 显示 About，原文章列表位于 `/blogs/`；原 `/about/` 地址保留，归档仍可通过分类、标签和原 URL 访问。
- 在 `src/content/projects/` 添加 Markdown 项目，内容格式见该目录的 README。项目独立显示在 `/project/`，不会进入首页文章列表、归档或 RSS；搜索和站点地图包含公开项目。
- 项目列表与详情隐藏左侧个人资料、分类和标签栏，不提供标签或分类筛选。
- 界面仅支持简体中文（默认）、繁体中文、英文。右上角的语言选择会保存到本地；文章和项目正文保留各自原文。默认语言在 `src/config.ts` 设置，翻译在 `src/i18n/languages/`。
