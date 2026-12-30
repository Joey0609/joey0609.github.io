# 项目内容

在此目录中为每个项目添加一个 Markdown 文件。项目列表发布在 `/project/`。例如，`sample.md` 对应 `/project/sample/`；子目录会生成嵌套 slug。

支持以下 frontmatter：

```yaml
title: 项目名称
published: 2025-01-01
updated: 2025-02-01 # optional
draft: false # optional, defaults to false
description: 项目简介 # optional
image: ./cover.png # optional, 图片路径相对于当前 Markdown 文件
showCover: true # optional, defaults to true
lang: zh_CN # optional
slug: custom-path # optional, overrides the file-derived slug
projectLinks: # optional, icon links shown beside the project date
  - label: GitHub 仓库
    url: https://github.com/owner/repository
    icon: github # github or website
projectStats: # optional, fixed value or JSON endpoint
  - label: 访问量
    sourceUrl: https://example.com/visits.json
    valuePath: value # nested JSON path, defaults to value
featured: # 可选；首页按 order 从小到大取前三个。未填写的项目仍会自动进入项目列表。
  order: 1
  title: 首页短标题 # 省略时使用 title
  brief: 轮播短句 # 省略时使用 description 或正文首段
  label: 项目类型
  icon: globe # globe / rocket / adjust
  stars: 0 # 可选的离线星数；有 GitHub 仓库链接时在浏览器中刷新
```

正文使用与文章相同的 Markdown 功能和编译流程。项目与文章分别索引，不支持标签或分类字段。`page` 和以 `page/` 开头的 slug 为分页保留，不能用于项目。
