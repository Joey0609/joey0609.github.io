// Home 与独立预览共用的飞行几何；所有任务动作均按进度直接计算。
const FLIGHT_END=.84;
const smooth=(a,b,p)=>{const t=Math.max(0,Math.min(1,(p-a)/(b-a)));return t*t*(3-2*t);};
const clamp=p=>Math.max(0,Math.min(1,p));
const set=(node,attr,value)=>node.setAttribute(attr,value);
export function createFlightRenderer(svg){
  const q=id=>svg.querySelector(`#f9-${id}`);
  const refs={vehicle:q('vehicle'),first:q('stage-1'),second:q('stage-2'),left:q('fairing-left'),right:q('fairing-right'),payload:q('payload'),ground:q('ground'),arm:q('service-arm'),trench:q('trench-fire'),steam:q('pad-steam'),plume:q('plume'),envelope:q('plume-envelope'),core:q('plume-core'),veil:q('plume-veil'),shocks:q('shock-cells'),vacuumPlume:q('vacuum-plume')};
  refs.filamentGroup=q('plume-filaments');refs.filaments=[...refs.filamentGroup.querySelectorAll('path')];
  refs.flow=q('plume-flow');
  refs.vacuumEnvelope=q('vacuum-envelope');refs.vacuumStreams=q('vacuum-streams');
  refs.tower=q('launch-tower');refs.impactGlow=q('impact-glow');
  refs.groundStreams={left:q('trench-left-stream'),right:q('trench-right-stream')};
  refs.groundHazes={left:q('trench-left-haze'),right:q('trench-right-haze')};
  refs.groundGradients={left:q('ground-left'),right:q('ground-right')};
  refs.satellites=[...svg.querySelectorAll('[data-satellite]')].sort((a,b)=>Number(a.dataset.satellite)-Number(b.dataset.satellite));

return {refs,render(p,time=0,still=false){
const reduced={matches:still};
  const timeline=p;
  p=clamp(timeline/FLIGHT_END);
  const cutoff=1-smooth(.54,.58,p);
  const ascent=smooth(.16,.43,p), altitude=smooth(.32,.54,p), separation=smooth(.60,.69,p);
  const fairing=smooth(.72,.83,p), release=smooth(.92,1,p), vacuum=smooth(.68,.705,p)*(1-smooth(.87,.90,p));
  const firstFall=smooth(.65,.82,p), fairingFall=smooth(.78,.94,p);
  const secondFall=1100*smooth(.945,1,p)**2;
  const lift=-75*ascent, drop=110*separation+1120*firstFall**2, pulse=reduced.matches?1:1+.025*Math.sin(time*.019)+.012*Math.sin(time*.031);
  set(refs.vehicle,'transform',`translate(0 ${lift})`);
  // 镜头跟随仍在飞行的总成，抛弃部件向下离开视野，不在分离位置悬停。
  set(refs.first,'transform',`translate(${-35*firstFall} ${drop}) rotate(${-8*firstFall} 160 350)`);
  set(refs.second,'transform',`translate(0 ${-24*separation+secondFall})`);
  for(const [side,sign] of [['left',-1],['right',1]])set(refs[side],'transform',`translate(${sign*(63*fairing+90*fairingFall)} ${-9*fairing+1300*fairingFall**2}) rotate(${sign*(23*fairing+65*fairingFall)} 160 200)`);
  // 载荷已经脱离，抵消二级父组的下移，使卫星继续独立飞行。
  set(refs.payload,'transform',`translate(${18*release} ${-54*release-secondFall}) rotate(${5*release} 160 150)`);
  // 解除约束后共同释放，以不同相对速度渐渐分散；不设逐颗弹射计时器。
  const dispersion=smooth(.86,1,timeline), middle=(refs.satellites.length-1)/2;
  refs.satellites.forEach((satellite,i)=>{
    const offset=i-middle;
    // 共同漂移带动整组离开，展开项使上层向上、下层向下拉开间距。
    const x=140+(90+offset*14)*dispersion, y=116+i*6.2+(330+offset*63)*dispersion;
    set(satellite,'transform',`translate(${x} ${y}) rotate(${offset*1.1*dispersion} 19 0)`);
  });
  set(refs.ground,'transform',`translate(0 ${235*ascent})`);
  set(refs.ground,'opacity',1-smooth(.31,.46,p));
  set(refs.arm,'transform',`translate(${-9*smooth(.025,.05,p)} 0)`);
  const lean=2.5*smooth(.01,.045,p)+17.5*smooth(.15,.25,p);
  set(refs.tower,'transform',`rotate(${-lean} 82 884)`);
  const contact=1-smooth(.17,.29,p), front=smooth(.055,.105,p), impact=smooth(.09,.15,p);
  const spread=194*impact;
  // 直接增长排焰路径，并使前缘逐渐消散，不再用矩形裁切。
  for(const [side,sign] of [['right',1],['left',-1]]){
    const reach=Math.max(.01,spread), ripple=impact*3*Math.sin(p*31+sign);
    const stream=`M160 904C${160+sign*4} ${914+impact*11} ${160+sign*reach*.2} ${937+sign*2} ${160+sign*reach*.48} ${935+ripple}S${160+sign*reach*.8} ${927-ripple} ${160+sign*reach} ${932+ripple}`;
    set(refs.groundStreams[side],'d',stream);set(refs.groundHazes[side],'d',stream);
    set(refs.groundStreams[side],'stroke-width',28*impact);set(refs.groundHazes[side],'stroke-width',52*impact);
    set(refs.groundGradients[side],'x2',160+sign*reach);
  }
  set(refs.impactGlow,'rx',18+95*impact);set(refs.impactGlow,'ry',12+40*impact);
  set(refs.trench,'opacity',impact>0?contact*.95:0);
  set(refs.steam,'opacity',impact*(1-smooth(.25,.40,p))*.9);
  const steamX=1+.55*impact+.4*ascent, steamY=1+.7*impact;
  set(refs.steam,'transform',`translate(${160*(1-steamX)} ${935*(1-steamY)-24*impact}) scale(${steamX} ${steamY})`);
  // 环境压力下降时改变喷流几何，保留近喷口的紧束核心；不只切换透明度。
  const length=(44+175*ascent+50*altitude)*pulse*front, width=(31+95*altitude)*pulse, end=878+length;
  set(refs.plume,'transform',`translate(0 ${lift+drop})`);set(refs.plume,'opacity',front>0?cutoff:0);
  set(refs.flow,'opacity',front>0?cutoff:0);
  // 采用侧视整体观感：一束融合的明亮火焰，不单独描画九股喷流。
  const merge=878;
  // 黄色标注的外围：根部略宽于喷口组，随后才向外扩散。
  set(refs.envelope,'d',`M137 ${merge}H183C185 ${merge+length*.22} ${188+altitude*24} ${merge+length*.56} ${160+width} ${end}Q160 ${end+Math.min(20,length*.1)} ${160-width} ${end}C${132-altitude*24} ${merge+length*.56} 135 ${merge+length*.22} 137 ${merge}Z`);
  set(refs.envelope,'opacity',.55-.25*altitude);
  // 红色标注的高亮边界：根部对齐整组可见喷口（±21.4），不外鼓；
  // 仅边缘 1.5% 羽化，使可见白热宽度约为喷口组的 97%，避免再缩成中线。
  const hotHalf=21.4, hotLeft=160-hotHalf, hotRight=160+hotHalf;
  set(refs.core,'d',`M${hotLeft} ${merge}H${hotRight}C${hotRight} ${merge+length*.25} ${hotRight} ${merge+length*.55} 178 ${merge+length*.72}C176 ${merge+length*.86} 173 ${merge+length*.96} 171 ${end}Q160 ${end+length*.04} 149 ${end}C147 ${merge+length*.96} 144 ${merge+length*.86} 142 ${merge+length*.72}C${hotLeft} ${merge+length*.55} ${hotLeft} ${merge+length*.25} ${hotLeft} ${merge}Z`);
  set(refs.core,'opacity',1);
  set(refs.veil,'d',`M141 878Q${135-width*.5} 938 ${160-width*1.6} ${end+35}Q160 ${end+75} ${160+width*1.6} ${end+35}Q${185+width*.5} 938 179 878Z`);
  set(refs.veil,'opacity',altitude*.8);set(refs.shocks,'opacity',(.65-.48*altitude)*smooth(.14,.25,p));
  set(refs.filamentGroup,'opacity',altitude*.35);
  refs.filaments.forEach((path,i)=>{const fan=(i-3)/3,bend=fan*width*1.25;set(path,'d',`M${160+fan*15} 880C${160+fan*23} 929 ${160+bend*.65+Math.sin(p*21+i)*3} ${end-70} ${160+bend} ${end+22}`);});
  set(refs.vacuumPlume,'opacity',vacuum*(.92+.04*(pulse-1)));
  // 二级点火后由当前窄羽流连续膨胀成用户黄线标出的宽弧形包络。
  const expansion=smooth(.705,.86,p), blend=(a,b)=>a+(b-a)*expansion;
  set(refs.vacuumEnvelope,'d',`M143 359C${blend(128,104)} ${blend(380,359)} ${blend(90,64)} ${blend(467,402)} ${blend(60,46)} ${blend(530,425)}C${blend(60,38)} ${blend(530,500)} ${blend(60,26)} ${blend(530,530)} ${blend(60,38)} ${blend(530,560)}Q160 ${blend(590,630)} ${blend(260,282)} ${blend(530,560)}C${blend(260,294)} ${blend(530,530)} ${blend(260,282)} ${blend(530,500)} ${blend(260,274)} ${blend(530,425)}C${blend(230,256)} ${blend(467,402)} ${blend(192,216)} ${blend(380,359)} 177 359Z`);
  set(refs.vacuumStreams,'d',`M147 361Q${blend(124,98)} ${blend(405,362)} ${blend(95,54)} ${blend(485,450)}M173 361Q${blend(196,222)} ${blend(405,362)} ${blend(225,266)} ${blend(485,450)}M152 362Q${blend(143,115)} ${blend(427,379)} ${blend(124,76)} ${blend(497,499)}M168 362Q${blend(177,205)} ${blend(427,379)} ${blend(196,244)} ${blend(497,499)}`);

}};
}
