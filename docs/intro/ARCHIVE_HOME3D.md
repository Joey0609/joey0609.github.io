# 首页全建模方案归档

## 状态

- 归档分支：`archive/home-3d-modeled-prototype`。
- 冻结日期：2026-10-18；原因：用户决定更换首页方案。
- 源码基线：`main` / `36b2764429e53cbe5c551cc5de346df9a291cba4`。
- 二维归档：`archive/home-2d-prototype` / `d8ac1554836fb5c7c107442d731802339a6795c8`。仅选择性取回火箭素材和原始资料，未整分支合并。
- 此版本未部署到 Pages。部署工作流仅由 `main` 的推送触发；归档分支不替换线上版本。

## 本方案做了什么

同一份三维场景和一台透视相机随原生文档滚动前进、回退或直接跳转。人物、工作室、海湾城市、半岛、火箭、塔架、槽体与卫星均由网格构建；人物没有使用图片广告牌。只有坐姿与站姿交叉淡入淡出。

| 段落 | 冻结状态 |
| --- | --- |
| 工作室 | 后肩视角、桌椅、电脑、台灯、书籍、植物与暖光 |
| 露台 | 站姿人物、岩体承托、砌石基础、纵梁/搁栅/斜撑与栏杆 |
| 海湾 | 连续凹湾与半岛、沿岸街区、亮窗、灯链、道路与海面反光 |
| 发射场 | 填土地基、固定桁架服务塔、楼梯、平台、管线、独立撤离脐带支架 |
| 导流槽 | 窄喉部至外扩出口、曲面导流板、耐火衬层、扶壁、供水管路与局部地形开挖 |
| 飞行 | 起飞、两级分离、整流罩分离、十二颗卫星释放与同位置星光 |
| 站点集成 | Home/Projects/Blogs/About、About canonical 和搜索、跳过入口与降级正文 |

## 文件导航

- [实施过程与站点集成](HOME3D_IMPLEMENTATION.md)
- [露台、塔架和导流槽的结构细化](STRUCTURAL_MODELING.md)
- [原始故事路线设计](INTRO_EXPERIENCE_PLAN.md)
- `src/features/home3d/timeline.ts`：确定性时间线、相机与飞行状态。
- `src/features/home3d/world/`：人物、工作室、承托、海湾地形、服务塔、脐带支架、导流槽及合批。
- `src/features/home3d/materials/`：程序化表面材质。
- `src/app/routes/home.tsx`：首页及真实内容。
- `scripts/home3d/verify-timeline.ts`：连续性、正反向、地形、海岸、干槽底和取景断言。
- `public/rockets/`、`scripts/rockets/`、`src/features/intro/flight/`：保留的旧火箭素材与独立预览；旧 DOM/SVG 渲染器没有挂回新首页。
- `references/`：用户提供的六格故事板和长征五号参考；首页发射任务仍沿用 Falcon 9。
- `source/`：原始素材说明。

## 恢复与运行

环境：Node.js >= 22.22.0，pnpm 按项目 `packageManager` 字段。

```bash
git fetch origin archive/home-3d-modeled-prototype
git switch -c review/home-3d origin/archive/home-3d-modeled-prototype
pnpm install --frozen-lockfile
pnpm dev
```

本地开发地址以终端实际输出为准。核验与生产预览：

```bash
pnpm build
pnpm check
pnpm verify:home3d
pnpm verify:static
pnpm preview
```

`build` 会先生成忽略提交的内容索引；新检出时先完成内容生成/构建，再运行类型检查。提交保留锁文件，不包含依赖目录、浏览器二进制或构建产物。

## 最新画面

这些文件来自网站真实运行画面，旧阶段截图和结构检查机位另有标注：

- [四个关键画面总览](evidence/website-current-preview.jpg)
- [工作室](evidence/website-current-0.png)
- [露台与海湾](evidence/website-current-0.24.png)
- [发射场](evidence/website-current-0.45.png)
- [点火与起飞](evidence/website-current-0.51.png)
- [卫星释放](evidence/website-current-0.84.png)
- [最新实录：46.8 秒](evidence/website-current-scroll.mp4)
- [结构检查总览](evidence/home3d-structural-detail-sheet.jpg)

最新预览使用英文界面，以避免云端缺少中文字体造成方框。结构检查图使用便于观察的独立机位与照明，不属于正式滚动路线。一个封装损坏的旧细节版 MP4 已移出归档，当前实录及其余保留录像均通过 ffprobe 检查。

## 验证记录

归档前重新执行并通过：

- `pnpm build`、`pnpm check`、`pnpm verify:home3d`、`pnpm verify:static`。
- 静态核验：16/16 路由、5 篇博客、442 个本地资源引用、RSS 5 条、Pagefind 预期 12 页。
- 桌面/竖屏各 1001 个正反向样本一致；相机、目标、火箭与卫星在边界连续；地基、岸线、喷口下开挖、全长干槽底和露台取景有断言。

冻结前完成的浏览器检查：

- 1440/390/320px 绕完整飞行段返回露台，Canvas 正反向像素一致；没有横向溢出或页面 JS 异常。
- 生产页面跳过焦点、About canonical/搜索、其他页面不加载三维、场景包失败回退以及原火箭 URL 可访问。
- 更早阶段验证了 320/390/768/1440/1920px、三语言/深色、减少动态、无 JS、无 WebGL、context lost 与手机旋转恢复。阶段测试与当前结构细化测试的范围详见实施记录。

## 已知不足与取舍

这是一份中止继续迭代的试验快照，不能把构建通过等同于最终美术通过。

- 人物、植被、山海、城市、云层和材质的细腻度仍明显低于用户参考图；程序化模型风格没有达到目标。
- 轨道视角下山脊边界、地表接缝和地球细节仍有明显不足。
- 发射场与导流槽是实物启发的视觉建模，不是某个真实发射场的工程复刻。
- 当前场景包约 262 KiB gzip，尚未完成真实手机帧时间、LOD、阴影档位与长期资源增长验收。
- 保留此分支用于取回代码、素材、路线设计与实验经验；新方案应另行确定，不自动继承此版的美术路线。
