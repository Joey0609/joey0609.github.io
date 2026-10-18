/** 首页插画材质：沿用原模型轮廓和分级节点，只替换镜面材质。 */
export function styleRocket(root: Element) {
  const ns = "http://www.w3.org/2000/svg";
  const palettes: Record<string, string[]> = {
    "42113": ["#78899b", "#a5afba", "#c7c7bf", "#e4d6bd", "#f3ddb5"],
    "42129": ["#8c9aab", "#adb7bf", "#d3cebf", "#f1d9b2"],
    "42135": ["#8c9aab", "#adb7bf", "#d3cebf", "#f1d9b2"],
    "42131": ["#788898", "#a4adb4", "#c8c5b7", "#dbc8a9"],
    "42137": ["#788898", "#a4adb4", "#c8c5b7", "#dbc8a9"],
    "42133": ["#8c9aab", "#b6bdc1", "#ddd2bd", "#f1d9b2"],
    "42139": ["#8c9aab", "#b6bdc1", "#ddd2bd", "#f1d9b2"],
    "42115": ["#26364c", "#35465b", "#424c5a", "#555b62"],
    "42117": ["#26364c", "#35465b", "#424c5a", "#555b62"],
    "42119": ["#26364c", "#35465b", "#424c5a", "#555b62"],
  };
  for (const [id, colors] of Object.entries(palettes)) {
    const gradient = root.querySelector(`#f9-ref-linearGradient${id}`);
    if (!gradient) continue;
    // 相邻色块形成柔和的赛璐璐明暗，去掉居中的纯白高光。
    gradient.replaceChildren(...colors.flatMap((color, i) => {
      const offsets = i === 0 ? [0] : [(i - .08) / (colors.length - 1), i / (colors.length - 1)];
      return offsets.map(offset => {
        const stop = document.createElementNS(ns, "stop");
        stop.setAttribute("offset", String(offset)); stop.setAttribute("stop-color", color);
        return stop;
      });
    }));
  }
  // 基座不是场景中的另一块平台；只留下塔架和排焰结构。
  root.querySelectorAll("#f9-ground > path").forEach(node => {
    if (node.getAttribute("d")?.startsWith("M-100")) node.setAttribute("opacity", "0");
  });
  root.querySelector("#f9-launch-tower")?.setAttribute("opacity", ".72");
  // 将同一张注册到原坐标的手绘表面分到各活动节点，分离时仍独立运动。
  const defs = root.querySelector("defs");
  const pieces = [
    { id: "fairing-left", x: 0, y: 0, w: 160, h: 205.2 },
    { id: "fairing-right", x: 160, y: 0, w: 160, h: 205.2 },
    { id: "upper-stage", x: 0, y: 205.2, w: 320, h: 103.8 },
    { id: "stage-1", x: 0, y: 309, w: 320, h: 571 },
  ];
  const coveredGeometry: Element[] = [];
  for (const piece of pieces) {
    const group = root.querySelector(`#f9-${piece.id}`);
    if (!group || !defs) continue;
    coveredGeometry.push(...Array.from(group.children));
    const clip = document.createElementNS(ns, "clipPath");
    clip.id = `intro-painted-${piece.id}`;
    const rect = document.createElementNS(ns, "rect");
    for (const [key, value] of Object.entries({ x: piece.x, y: piece.y, width: piece.w, height: piece.h })) rect.setAttribute(key, String(value));
    clip.append(rect); defs.append(clip);
    const image = document.createElementNS(ns, "image");
    image.setAttribute("href", "/intro/falcon-painted.webp");
    image.setAttribute("width", "320"); image.setAttribute("height", "1000");
    image.setAttribute("preserveAspectRatio", "none");
    image.setAttribute("clip-path", `url(#${clip.id})`);
    // 原几何作为纹理尚未解码时的底色，避免加载时出现空白火箭。
    group.append(image);
  }
  // 材质解码成功后不再绘制被完全覆盖的复杂矢量；失败时仍使用原模型。
  const surface = new Image();
  surface.src = "/intro/falcon-painted.webp";
  surface.decode().then(() => coveredGeometry.forEach(node => {
    if (node.isConnected) node.setAttribute("visibility", "hidden");
  })).catch(() => { /* 原始几何保留作材质加载失败的后备。 */ });
}
