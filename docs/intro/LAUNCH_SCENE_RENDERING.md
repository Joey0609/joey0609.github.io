# 推近、左侧构图与程序转弯

2026-10-18。当前优先场景渲染，按用户要求暂停卡帧与性能优化。本轮未运行新的帧率测量。

## 渲染约束

- 火箭局部比例恒为 `0.2`，取消随滚动单独变大的处理。
- 海岸、发射平台和火箭全部使用同一相机缩放。镜头推近时同时横移，火箭从远处右侧逐渐进入画面左侧；发射台没有在世界里平移。
- 近景桌面目标为左侧约三分之一处，手机采用适合竖屏的横向留白；倒计时放在右侧。
- 平台锚点注册到海岸 `(1420,610)`；火箭绕发动机坐标 `(160,878)` 俯仰。地面设施抵消总成的平移与旋转，保持在海岸原位。
- 离台后的轨迹是从 `(0,0)` 经 `(0,-560)`、`(180,-850)` 到 `(650,-900)` 的三次贝塞尔曲线。箭体姿态取曲线切线：先近似竖直，再逐渐侧向、接近水平。它是艺术化任务演示，不是实际飞行制导模型。
- 相机根据同一旋转后的火箭/二级/载荷焦点跟拍。尾焰和活动部件跟随箭体方向，背景和地球不一起旋转。

## 海面延伸素材

镜头推近并形成左侧构图后会看到原海岸图右边界之外的海面。使用仅有海面的平铺纹理延伸，叠加与原画一致的纵向色调，避免再次叠入第二个海岛。

资源：`public/intro/ocean-surface.webp`。内置 imagegen 生成，非 CLI；参考 `public/intro/coast-dusk.webp`。源文件：`exec-8e4c06f0-dabc-4b89-beea-4d9cd62332c3.png`，转换为 768×768 WebP。

提示词：

> Create a seamless tileable square hand-painted ocean surface texture for a cinematic anime coastal illustration, using the water in the reference as the exact style and color reference. Calm deep twilight blue sea, average color around #234b73, subtle soft horizontal ripples with fine brush texture and scattered restrained blue-grey reflected highlights. Very low contrast. Orthographic surface detail with no visible horizon or perspective gradient. NO land, islands, rocks, shoreline, buildings, sky, sun, stars, boats or foam. Texture fills the entire square edge to edge, opaque. Opposite edges must tile seamlessly. This will extend only the empty sea to the right of the existing coastline, avoiding a flat color area as the camera moves.

## 检查范围

查看桌面与 390px 竖屏的推近、离台、俯仰、分离和卫星释放画面，并读取几何投影检查火箭局部比例和平台落点。本轮不把前一版构建或帧率结果视为这次渲染修改的最终验收结果；继续按用户反馈打磨场景，尚未提交。


## 2026-10-18 场景边界与分离修正

- 工作室移除左边缘及底部渐隐；新增 `studio-edge-v3.webp` 实体木柱、藤蔓与岩壁，后层补轮廓，前层承托露台；家具、人物继续沿用 850 坐标注册。
- 桌前首屏桌面端相机缩放 1.35，中心高度 550；移动端 1.05，中心高度 500。初段持续拉远到 1.05。
- 程序转弯曲线终点改为同高控制点，进度 .74 到达水平，之后沿水平方向继续运动。
- 弃置一级、整流罩及二级追加世界向下位移，经逆旋转转换为局部坐标；不再重设已经远离的级段位置。载荷抵消二级新增位移，保持独立。
- 本轮只处理场景构图与分离，不调整帧率策略。浏览器查看了近景、俯瞰及 .85 载荷释放画面；未执行完整生产构建、部署或提交。
