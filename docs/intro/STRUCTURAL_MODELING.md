# 露台、服务塔与导流槽结构细化

本次保留全建模方案和原有连续滚动路线，细化承托、塔架与导流槽。未提交、推送或部署。

## 实物参考

阅读并查看了 NASA 的施工说明与实物照片：

- [Launch Pad 39B Flame Trench Nears Completion](https://www.nasa.gov/humans-in-space/launch-pad-39b-flame-trench-nears-completion/)
- [槽内正视实物照片，NASA / Kim Shiflett](https://www.nasa.gov/wp-content/uploads/2018/05/pad_39b_flame_deflector_horizontal.jpg)
- [导流板局部实物照片，NASA / Kim Shiflett](https://www.nasa.gov/wp-content/uploads/2018/05/pad_39b_flame_deflector_vertical.jpg)
- [NASA 39B 图解，第六页含槽内照片](https://www.nasa.gov/wp-content/uploads/2020/06/draw_pad39b_v2_1.pdf)

参考的结构关系是：地面以下的槽体、耐热衬墙、把竖直排焰转向侧面的导流面，以及喷水消声管路。采用的是场景化单向排焰结构，保留倾斜导流面的圆滑趾部过渡；没有宣称复刻 LC-39B、文昌或某型号的工程尺寸。

## 模型变化

### 工作室与露台

- 在原木板下新增三道纵梁、十九道搁栅、九组砌石基础、基础帽石、斜撑和连接件。
- 地形在建筑底部适当退让，防止穿过室内地板；承托岩台为封闭网格，向外展开并接回原山体/水边。
- 岩面加入分层凹凸和嵌入的岩块，移除悬在崖面外的装饰线条，前缘增加错缝砌石与压顶。
- 木板、梁、基础、岩体使用同一固定世界位置，镜头移动时不会另行贴一张支撑背景。

### 固定服务塔与撤离支架

- 四根有腹板和翼缘的钢立柱，十二层桁架分格、斜撑、节点板和连接螺栓。
- 七层开放格栅平台、双道栏杆、踢脚构件和六段折返楼梯，楼梯包含独立踏步、梯梁和扶手。
- 背部升降井、导轨、层门、视窗和机柜，侧面管线、管夹、弯头、分支管路与服务平台。
- 固定服务塔保持落地；独立的脐带支架在箭体另一侧撤离，最大转角仍为二十度，避免整座服务楼随火箭倾倒。

### 导流槽

- 几何截面从喷口下方的窄喉部逐渐向出口外扩，包含底板、倾斜内壁、厚墙顶与外侧扶壁。
- 导流面使用连续曲面，连接陡直受焰段和圆滑趾部；有真实侧边厚度、背部加强肋、分块钢板和螺栓。
- 衬墙使用细分错缝耐火砖面，槽底有伸缩缝、混凝土面板和排焰区色差；不以两条矩形墙替代整个槽体。
- 顶部供水主管、横向支管、喷口、边缘警示块和检修区域均为模型。
- 为避免粗地形跨过槽口，在场区替换为局部精细地形网格；开挖面始终退在衬墙后面。
- 统一抬高填土地基并自然接回半岛，确保衬砌槽底高于球面海水，出口由土体承托；没有重新加入发射平台长支腿。

## 文件

- `src/features/home3d/world/StudioFoundation.tsx`：露台梁系、基础和岩台。
- `src/features/home3d/world/LaunchTower.tsx`：固定服务塔、楼梯与独立脐带支架。
- `src/features/home3d/world/FlameTrench.tsx`：槽体、导流板、衬层和供水管路。
- `src/features/home3d/world/siteLayout.ts`：共享导流槽截面。
- `src/features/home3d/world/engineering.tsx`：型钢、梁、栏杆、多边形实体和曲面工具。
- `world/geography.ts` 与 `world/Landscape.tsx`：地基、开挖、岸线及局部精细网格。

局部检查画面来自同一套实际 Three.js 模型；检查机位使用独立照明以看清结构，不属于正式滚动路线，也不是额外生成的效果图。


## 本次验证与模型截图

- `pnpm check`、`pnpm verify:home3d`、`pnpm build`、`pnpm verify:static` 通过。
- 原有相机/火箭/卫星连续性与正反向进度一致性继续通过；新增建筑地板不穿地、导流槽全长保持高于海面、岸线仅在槽口允许下挖的断言。
- 生产页面检查室内、露台、海湾、发射场、点火和轨道阶段，并反向返回；未发现页面 JS 异常。
- 1440/390/320px 生产画面正反向返回露台的 Canvas 像素一致（排除站点浮层按钮动画）；无横向溢出。
- 生产静态服务验证跳过焦点、About canonical/搜索、其他页面不载入三维，以及场景包失败回退。
- 场景包约 262 KiB gzip。新增结构采用合批，未测量真实手机 GPU 帧率，本轮不宣称完成性能分档。

截图均由实际模型渲染：

- [结构细节总览](evidence/home3d-structural-detail-sheet.jpg)
- [露台岩体、基础与梁系](evidence/studio-structural-support.png)
- [服务塔结构近景](evidence/launch-tower-structural-detail.png)
- [导流槽俯视](evidence/flame-trench-structural-overview.png)
- [导流槽内部](evidence/flame-trench-interior.png)
- [正式页面里的发射场](evidence/launch-site-structural-in-scene.png)
