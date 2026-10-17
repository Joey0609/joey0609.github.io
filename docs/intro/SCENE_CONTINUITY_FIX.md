# 场景连贯性修正（2026-10-17）

## 实现

- 删除运行场景中的独立海岛覆盖层，发射场仅来自原海岸图。
- 海岸、火箭与平台共用世界镜头；平台落点固定为海岸坐标 (1420, 600)。接近时不再替换地形。
- 地面仍可见时限制镜头横向边界，升空后平滑解除限制。手机使用适合纵向裁切的边界。
- 工作室前景底部、左边缘和天空顶部加入过渡遮罩；坐姿和站姿仍按用户同意的交叉淡入淡出切换。
- 首页火箭增加手绘表面，按照原 SVG 坐标分别覆盖一级、二级和整流罩左右半片；原分级和飞行节点继续驱动动作。独立火箭预览保持原材质。
- 去掉首页火箭底座的矩形横条，调整分离阶段跟拍高度，避免整流罩出画。

## 素材

使用内置 imagegen，非 CLI。最终资源：`public/intro/falcon-painted.webp`。

输入：`source/falcon-skin-reference.png`（几何注册图）与 `references/home-continuous-storyboard-v1.png`（风格参考）。生成源：`exec-8473526d-d9d7-4206-843b-679085457d99.png`。透明输出，转换为 640×2000 WebP 后接入。

生成提示词：

> Edit target image 1 only. Image 2 is STYLE reference only. Preserve exactly target canvas aspect 640x2000 and rocket exact silhouette placement: center x320, nose y100, widest fairing x262..378, shoulder y380..412, body x278..362, black band y618..778, engine bottom y1758. Leave all surrounding empty space transparent. Repaint rocket as a hand painted cinematic anime illustration matching image 2: nuanced visible painterly brushwork, warm sunset gold rim on right side, cool blue grey shadows left, ivory matte surface, delicate ink contours and little hand drawn panel lines. Remove polished metallic chrome highlights and vector/CAD look. Preserve stage geometry and markings positions. No scenery no tower no pad no flame no added elements. This will be a registered texture for an articulated animated rocket, so do not change geometry, framing or dimensions.

## 本轮检查

- `pnpm check` 通过。
- 本地开发浏览器在 1440×900 下查看远眺、倒计时、上升、分离和释放阶段。
- 390×844 查看倒计时与平台，未出现横向溢出，四个材质片均已接入。
- 本轮没有重新执行生产构建或远端部署，也未提交。

## 后续原型收拢

- 将大幅插画从 SVG 移到独立 HTML 合成层，仍共用世界镜头投影；增加岩石植被前景 `public/intro/studio-ledge.webp` 承接露台。
- 岩石素材采用内置 imagegen 透明输出，以站姿图和六格效果图为风格参考。提示要点：宽幅 2:1、仅有蓝灰山岩和海岸灌木、右侧暮光、上缘不规则、下半部连续岩壁、透明背景，无建筑人物或矩形边缘。源文件 `exec-f7b6ea87-5ff4-4d81-aa1b-85fb061d0a2d.png`，保存为 1400 像素宽 WebP。
- 独立图层后的开发浏览器整段采样：180 帧间隔，中位 16.9 ms、P95 33.5 ms、3 次超过 50 ms；仅代表当前自动化桌面环境，不能当作真机稳定 60 fps 的证明。
- 最近一次生产构建与静态校验通过：16 条路由、5 篇博客、407 个本地资源引用、Pagefind 12 页。这次结果早于最后的岩石层与旋转进度保持改动，完整最终验收仍未完成。
- 清理根目录 Home 截图、docs 下火箭调试截图和旧联系表；保留认可的六格图、用户长五参考、火箭材质注册图、运行素材、模型源文件及 `current-home-overlook.webp`。

当前原型用于留档，尚未通过最终美术和性能验收。Three.js 研究将在 main 分支进行；不把“换渲染器”视作已解决透视和美术一致性。
