import fs from "node:fs/promises";
import { parseDocument, DomUtils } from "htmlparser2";
import { vacuumEngine, seaEngines, flightDefs, firstPlume, secondPlume, groundScene } from './falcon-flight-parts.mjs';
import { satelliteDefs, satelliteStack, payloadAdapter } from './starlink-payload.mjs';

// 只取用户提供的矢量几何；其缺失的渐变在此补全，不使用外链或位图。
const input = new URL("./references/falcon-9-user-fragment.xml", import.meta.url);
const target = new URL("../../public/rockets/falcon-9.svg", import.meta.url);
const document = parseDocument(await fs.readFile(input, "utf8"), { xmlMode: true });
const source = DomUtils.findOne(node => node.type === "tag" && node.name === "g", document.children);
if (!source) throw new Error("Missing Falcon 9 source group");
function sanitize(node) {
  if (!node.children) return;
  node.children = node.children.filter(child => !["script", "foreignObject", "image", "iframe", "animate", "set"].includes(child.name));
  for (const child of node.children) {
    for (const [name, value] of Object.entries(child.attribs || {})) {
      if (/^on/i.test(name) || (/href$/i.test(name) && !value.startsWith("#")) || /javascript:|expression\(|https?:/i.test(value) && name !== "xmlns" && !name.startsWith("xmlns:")) delete child.attribs[name];
    }
    sanitize(child);
  }
}
sanitize(source);
const nodes = source.children.filter(node => node.type === "tag");
const byId = new Map(nodes.map(node => [node.attribs.id, node]));
function markup(ids, part) {
  return ids.map(id => {
    const node = byId.get(id);
    if (!node) throw new Error(`Missing source part ${id}`);
    return DomUtils.getOuterHTML(node, { xmlMode: true })
      .replace(/id="([^"]+)"/g, (_, id) => `id="f9-${part}-${id}"`)
      .replace(/url\(#([^)]+)\)/g, (_, id) => `url(#f9-ref-${id})`)
      .replace(/stroke:#000000/g, "stroke:#63717e;stroke-opacity:.72")
      .replace(/stroke-width:0\.40000001/g, "stroke-width:0.22");
  }).join("");
}
const white = [[0,"#71808c"],[.1,"#b8c4cd"],[.3,"#f8fafb"],[.46,"#fff"],[.65,"#e4ebef"],[.86,"#aebbc5"],[1,"#52616f"]];
const black = [[0,"#0c1016"],[.24,"#2e3741"],[.43,"#3f4852"],[.68,"#202833"],[1,"#080e15"]];
const left = [[0,"#687782"],[.25,"#c1cbd2"],[.7,"#f6f9fa"],[1,"#fff"]];
const right = [[0,"#596774"],[.25,"#8b9aa5"],[.7,"#d2dce3"],[1,"#fff"]];
const lower = [[0,"#52616c"],[.4,"#b8c4cc"],[.7,"#dbe3e8"],[1,"#4a5b68"]];
const scheme = {42113:white,42115:black,42117:black,42119:black,42129:left,42131:lower,42133:white,42135:right,42137:lower,42139:white};
const gradients = Object.entries(scheme).map(([number,stops])=>`<linearGradient id="f9-ref-linearGradient${number}" x1="0" y1="0" x2="1" y2="0">${stops.map(([offset,color])=>`<stop offset="${offset}" stop-color="${color}"/>`).join("")}</linearGradient>`).join("");
const transform = "translate(160 50) scale(2.2351019) translate(-736.722906 -643.809082)";
const bodyWrap=(content, clip)=>`<g transform="${transform}"><g${clip?` clip-path="url(#f9-${clip})"`:""}>${content}</g></g>`;
const g=(id,layer,body,extra="")=>`<g id="f9-${id}" data-layer="${layer}" ${extra}>${body}</g>`;
const fairing = side=>g(`fairing-${side}`,`fairing-${side}`,bodyWrap(markup(["g41955"],`fairing-${side}`),`clip-fairing-${side}`),`data-separate-x="${side==="left"?-32:32}" data-separate-y="-10"`);
const edgeIds = ["path41755","path41771"];
const coreIds=["rect41673","rect41677",...edgeIds,"g41805","g41869","path41873","path41875","path41783"];
const ribbing=Array.from({length:12},(_,i)=>`<path d="M727.7 ${763+i*2.4}h17.9" stroke="#5b6772" stroke-width=".15" opacity=".25"/>`).join("");
// 原素材 path41871 是伸出右侧轮廓的实心黑色线槽；改成贴合箭体的细浅线。
const sheath='<path d="M178 399v407" fill="none" stroke="#8798a7" stroke-width=".55" opacity=".3"/>';
const core=g("core-stage","core-stage",bodyWrap(markup(coreIds,"core"),"clip-core")+sheath);
const upper=g("upper-stage","upper-stage",bodyWrap(markup(["rect41673",...edgeIds],"upper"),"clip-upper"));
const interstage=g("interstage","interstage",bodyWrap(markup(["rect41675","path41705"],"interstage")+ribbing));
const engines=g("engines","engines",seaEngines);
// 二级真空发动机藏在一级的级间段内，级间分离后才显露。
const vacuum=g('vacuum-engine','vacuum-engine',vacuumEngine);
// 星链扁平卫星的密集堆叠示意，太阳翼保持折叠，不设定具体任务数量。
const payload=g('payload','payload',satelliteStack);
// 适配器、支撑锥及夹持座全部属于二级，不随卫星堆叠一起释放。
const adapter=g('payload-adapter','payload-adapter',payloadAdapter);
const plume=firstPlume;
const defs=`<defs>${gradients}${flightDefs}${satelliteDefs}
<linearGradient id="f9-vacuum-metal"><stop stop-color="#303947"/><stop offset=".3" stop-color="#9da5ad"/><stop offset=".52" stop-color="#65717d"/><stop offset="1" stop-color="#26303e"/></linearGradient>
<linearGradient id="f9-satellite-metal"><stop stop-color="#626d80"/><stop offset=".32" stop-color="#d9dde2"/><stop offset=".65" stop-color="#bac2ce"/><stop offset="1" stop-color="#667486"/></linearGradient>
<clipPath id="f9-clip-core" clipPathUnits="userSpaceOnUse"><rect x="700" y="795.26427" width="80" height="215"/></clipPath>
<clipPath id="f9-clip-upper" clipPathUnits="userSpaceOnUse"><rect x="700" y="711.91779" width="80" height="47.64648"/></clipPath>
<clipPath id="f9-clip-fairing-left" clipPathUnits="userSpaceOnUse"><rect x="680" y="600" width="56.722906" height="160"/></clipPath>
<clipPath id="f9-clip-fairing-right" clipPathUnits="userSpaceOnUse"><rect x="736.722906" y="600" width="60" height="160"/></clipPath>
</defs>`;
const stage2=g('stage-2','stage-2',secondPlume+vacuum+upper+adapter+payload+fairing('left')+fairing('right'));
const stage1=g('stage-1','stage-1',core+interstage+engines);
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="1000" viewBox="0 0 320 1000" role="img" aria-labelledby="f9-title f9-desc"><title id="f9-title">Falcon 9 · 点火、起飞与级间分离</title><desc id="f9-desc">黑色级间段随一级运动，二级包含单台收敛扩张喷管发动机，整流罩内为折叠式星链卫星堆叠。带独立发射场、导流排焰及高空膨胀尾焰图层。数量、距离和尾焰为演示简化，不对应具体任务。非工程图。</desc>${defs}${groundScene}${plume}${g("vehicle","vehicle",stage2+stage1)}</svg>\n`;
await fs.writeFile(target,svg);
await fs.writeFile(new URL('../../public/rockets/starlink-satellite.svg',import.meta.url),`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="320" viewBox="-4 -11 48 20" role="img" aria-labelledby="sl-title"><title id="sl-title">星链卫星折叠发射状态：外观细节示意</title><defs>${satelliteDefs}</defs><use href="#f9-satellite-unit"/></svg>`);
console.log("Rebuilt Falcon 9 from the supplied vector reference; all ten gradients restored.");
