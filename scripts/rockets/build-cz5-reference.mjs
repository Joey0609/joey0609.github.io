import fs from 'node:fs/promises';

// 以用户正视参考图的轮廓和遮挡为准；各活动部件保留独立图层。
const gradient = (id, stops) => `<linearGradient id="cz5-${id}">${stops.map(([offset,color])=>`<stop offset="${offset}" stop-color="${color}"/>`).join('')}</linearGradient>`;
const white = [[0,'#858787'],[.12,'#b0b2b2'],[.36,'#dadada'],[.56,'#d4d4d4'],[.82,'#b9bbbb'],[1,'#929595']];
const ribs = (x,y,w,h,opacity=.65) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#cz5-ribs)" opacity="${opacity}"/>`;
const bell = (x,y,w,h) => `<path d="M${x-w*.29} ${y}h${w*.58}c0 ${h*.36} ${w*.12} ${h*.7} ${w*.21} ${h}q${-w*.5} ${h*.18} ${-w} 0c${w*.09} ${-h*.3} ${w*.21} ${-h*.64} ${w*.21} ${-h}Z" fill="url(#cz5-nozzle)" stroke="#646969" stroke-width=".5"/><ellipse cx="${x}" cy="${y+h}" rx="${w*.5}" ry="${h*.08}" fill="#343939"/>`;
const checker = (x) => Array.from({length:29},(_,i)=>{const y=568+i*8;return y>675&&y<708?'':`<rect x="${x+(i%2)*2.2}" y="${y}" width="2.2" height="8" fill="#a92323"/>`;}).join('');
const booster = (n,right=false,far=false) => {
  const part = `<path d="M87 553C89 538 103 513 116 486Q122 478 129 485C135 500 138 529 138 553V829H87Z" fill="url(#cz5-white)" stroke="#949997" stroke-width=".7"/>
  <path d="M87 553h51M88 561h49M88 716h49M88 746h49M88 827h49" stroke="#979d9a" stroke-opacity=".38" stroke-width=".6"/>
  <path d="M91 557v243" stroke="#f3f3ec" stroke-opacity=".4" stroke-width="1"/>
  ${checker(92)}<g transform="translate(93 689) rotate(90)"><text transform="${right?'scale(1 -1)':''}" font-family="Arial,sans-serif" font-size="7" fill="#515756" letter-spacing=".8">CZ-5</text></g>
  <rect x="87" y="800" width="51" height="16" fill="#727775"/><path d="M87 817h51v65H87Z" fill="url(#cz5-white)" stroke="#939895" stroke-width=".6"/>
  ${ribs(89,846,47,35,.6)}
  <path d="M88 825L68 857V884H97V849Z" fill="#a4a7a4" stroke="#8d918f" stroke-width=".6"/><path d="M88 825L68 857V872L88 861Z" fill="#858a88"/><path d="M68 872L88 861V884H68Z" fill="#bfc1bc"/>
  <path d="M131 824h8v15h-8z" fill="#d3d4ce" stroke="#969d98" stroke-width=".6"/><path d="M130 829h8" stroke="#f0f0e8"/>
  <path d="M126 550h10v8h-10" fill="#c2c5bf" stroke="#9a9f99" stroke-width=".5"/>
  ${bell(101,882,19,13)}${bell(125,882,17,12)}`;
  // 背面两枚在合拢时位于芯级投影以内，不再露出多余的头锥和喷口。
  return `<g id="cz5-booster-${n}" data-layer="booster" data-separate-x="${right?38:-38}" data-separate-y="16"><g transform="${far?`translate(${right?78:62} 0) scale(.55 1)` : right?'translate(320 0) scale(-1 1)':''}">${part}</g></g>`;
};
const star=(x,y,r)=>Array.from({length:10},(_,i)=>{const a=(i*36-90)*Math.PI/180;return `${x+Math.cos(a)*r*(i%2?.4:1)},${y+Math.sin(a)*r*(i%2?.4:1)}`;}).join(' ');
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="1000" viewBox="0 0 320 1000" role="img" aria-labelledby="cz5-title cz5-desc">
<title id="cz5-title">长征五号：参考图修订版分层模型</title><desc id="cz5-desc">对照用户正视参考图重绘，含四枚可独立分离的助推器、整流罩、芯级及发动机。背面结构按正视遮挡处理；非工程图。</desc>
<defs>
${gradient('white',white)}
${gradient('fairing',[[0,'#878a8a'],[.16,'#b5b7b7'],[.42,'#dbdbdb'],[.63,'#cfcfcf'],[1,'#969b9b']])}
${gradient('nozzle',[[0,'#282e2d'],[.33,'#858985'],[.52,'#676d69'],[.8,'#363c39'],[1,'#222927']])}
${gradient('copper',[[0,'#5e3426'],[.3,'#935237'],[.6,'#9b593b'],[1,'#633727']])}
<linearGradient id="cz5-plume-gradient" x2="0" y2="1"><stop stop-color="#fff6b1"/><stop offset=".45" stop-color="#ffb84c"/><stop offset="1" stop-color="#ec662e" stop-opacity="0"/></linearGradient>
<pattern id="cz5-ribs" width="2.15" height="8" patternUnits="userSpaceOnUse"><path d="M.3 0v8" stroke="#747c76" stroke-opacity=".52" stroke-width=".55"/><path d="M1 0v8" stroke="#f4f4e9" stroke-opacity=".65" stroke-width=".55"/></pattern>
</defs><g id="cz5-vehicle">
${booster(2,false,true)}${booster(4,true,true)}
<g id="cz5-core-stage" data-layer="core-stage">
 <path d="M122 247h76v586h-76Z" fill="url(#cz5-white)" stroke="#969c98" stroke-width=".6"/>
 ${ribs(123,293,74,123)}${ribs(123,505,74,30)}${ribs(123,821,74,10)}
 <path d="M122 356h76M122 416h76M122 505h76M122 535h76M122 821h76" stroke="#8d9690" stroke-width=".6" stroke-opacity=".8"/>
 <path d="M122 293h76" stroke="#9a956f" stroke-width="1.2"/>
 <path d="M166 416v414" stroke="#858e87" stroke-opacity=".5" stroke-width="1.7"/><path d="M167 418v411" stroke="#e0e2d9" stroke-opacity=".6" stroke-width=".6"/>
 <path d="M130 256v42M135 289v13M155 285v12M158 288v12" stroke="#858c86" stroke-width="3"/><path d="M130 256v42M135 289v13M155 285v12" stroke="#d9dcd2" stroke-width="1.7"/>
 <g fill="#c3c8bd" stroke="#92998f" stroke-width=".5"><rect x="119" y="289" width="9" height="6" rx="1"/><rect x="194" y="289" width="8" height="6" rx="1"/><rect x="122" y="514" width="5" height="10" rx="1"/><rect x="184" y="515" width="9" height="12" rx="1"/><rect x="148" y="525" width="6" height="14" rx="1"/><rect x="153" y="523" width="11" height="10" rx="1"/></g>
 <circle cx="160" cy="420" r="2.3" fill="#727c72"/><circle cx="160.3" cy="419.5" r="1.1" fill="#303b32"/>
 <path d="M122 833h76v40h-76Z" fill="url(#cz5-copper)"/><path d="M121 832h78M121 874h78" stroke="#bec2b6" stroke-width="3"/>
</g>
<g id="cz5-upper-stage" data-layer="upper-stage" data-separate-y="-16">
 <rect x="122" y="213" width="76" height="38" fill="url(#cz5-white)"/>${ribs(123,214,74,35,.65)}
 <path d="M122 232h76" stroke="#8d8a65" stroke-width="1.4"/><path d="M122 234h76M122 248h76" stroke="#9a9f94" stroke-width=".7"/>
 <path d="M122 250h76v43h-76Z" fill="url(#cz5-white)"/><path d="M122 250h76" stroke="#8b9387"/>
 <path d="M122 250l-2 6h5M196 249l4 7h-5" fill="#b5bcb0" stroke="#8d9688" stroke-width=".6"/>
 <circle cx="160" cy="268" r="11.8" fill="#cbd0c6" stroke="#455d75" stroke-width=".65"/><circle cx="160" cy="268" r="10" fill="none" stroke="#586e7c" stroke-width=".4"/>
 <path d="M151 276L160 257l9 19-9-4Z" fill="#557990" stroke="#35586e" stroke-width=".6"/><path d="M160 258v14" stroke="#c4d3d4" stroke-width=".8"/><text x="160" y="278" text-anchor="middle" font-family="Arial,sans-serif" font-size="3" fill="#4b6b7b">CASC</text>
</g>
<g id="cz5-fairing" data-layer="fairing" data-separate-y="-32">
 <path d="M160 50C154 50 150 57 144 69C132 95 121 120 121 141V213h78v-72c0-21-11-46-23-72-6-12-10-19-16-19Z" fill="url(#cz5-fairing)" stroke="#939b91" stroke-width=".65"/>
 <path d="M156 54c-14 26-28 64-28 86v71" fill="none" stroke="#f3f3e7" stroke-opacity=".23" stroke-width="1.2"/>
 <path d="M122 141h76" stroke="#aeb5a7" stroke-opacity=".42" stroke-width=".5"/>
 <circle cx="122" cy="141" r="2.4" fill="#b1b8aa" stroke="#929b8c" stroke-width=".55"/>
 <g transform="translate(138 156)"><rect width="44" height="29" fill="#b51620"/><polygon points="${star(7.5,7,3.5)}" fill="#d9bf2a"/>${[[15,3.5],[18,7],[18,11],[15,14.5]].map(([x,y])=>`<polygon points="${star(x,y,1.35)}" fill="#d9bf2a"/>`).join('')}</g>
 <text x="160" y="200" text-anchor="middle" font-family="Arial,sans-serif" font-size="11.5" fill="#3b4240">CHN</text>
</g>
<g id="cz5-markings" data-layer="markings">
 <g fill="#294565" font-family="'Microsoft YaHei','Noto Sans CJK SC',sans-serif" font-weight="500" text-anchor="middle">${['中','国','航','天'].map((t,i)=>`<text x="160" y="322" transform="translate(0 ${i*26})" font-size="22">${t}</text>`).join('')}</g>
 <g transform="translate(147 434)"><path d="M21 0C9-1 1 8 1 17c0 11 14 14 20 6 4-6-2-12-8-8l3-9h9V2H15Z" fill="#b82d23"/><path d="M19 7h5M19 10h6M20 13h6M21 16h5M21 19h4M20 22h4" stroke="#b82d23" stroke-width="1.2"/></g>
 <text x="160" y="469" text-anchor="middle" font-family="Arial,sans-serif" font-size="6" fill="#737970" letter-spacing=".35">LONG MARCH</text>
</g>
<g id="cz5-engines" data-layer="engines">${bell(160,877,23,21)}</g>
${booster(1)}${booster(3,true)}
<g id="cz5-plume" data-layer="plume" opacity="0"><path d="M149 899h22l-11 89Z M92 897h18l-9 70Z M116 896h18l-9 71Z M186 896h18l-9 71Z M210 897h18l-9 70Z" fill="url(#cz5-plume-gradient)"/></g>
</g></svg>`;
await fs.writeFile(new URL('../../public/rockets/cz-5.svg',import.meta.url),svg);
console.log('长征五号已按参考比例、遮挡及柔和灰白材质重绘。');
