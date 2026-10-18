import { createFlightRenderer } from "./flight-renderer.js";
const host=document.querySelector('[data-model]'), track=document.querySelector('#flight-track');
history.scrollRestoration='manual';
window.scrollTo({top:0,behavior:'auto'});
const slider=document.querySelector('#separate'), output=document.querySelector('#progress');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
// 前 84% 保留原飞行时序，最后一段单独展示卫星间分离。
const FLIGHT_END=.84;
const smooth=(a,b,p)=>{const t=Math.max(0,Math.min(1,(p-a)/(b-a)));return t*t*(3-2*t);};
const clamp=p=>Math.max(0,Math.min(1,p));
const phases=[
  {at:0,title:'静候点火。',text:'火箭停在发射台上，发动机关闭。向下滚动，塔架先小角度撤开，随后点火。',note:'发动机未点火',caption:'发射台 · 塔架绕底部铰点向后撤离'},
  {at:.055,title:'点火，建立推力。',text:'尾焰先从发动机喷口向下延伸，抵达导流结构后向两侧传播，再卷起地面水汽。箭体此时保持静止。',note:'点火 · 喷流从喷口向下传播',caption:'喷口 → 导流结构 → 两侧排焰与水汽'},
  {at:.16,title:'离开发射台。',text:'推力建立后，火箭缓缓升起。发射台与塔架向下远离，紧束的低空尾焰逐渐拉长。',note:'起飞 · 低空尾焰',caption:'低空 · 明亮焰芯与较窄的喷流'},
  {at:.34,title:'尾焰开始膨胀。',text:'随着环境压力降低，尾焰向外扩张；羽流更宽、更稀薄，近喷口仍能看到明亮的核心。',note:'高空上升 · 羽流逐渐展宽',caption:'稀薄大气 · 形状展宽、外缘变淡'},
  {at:.56,title:'一级关机。',text:'一级发动机关闭，推力尾焰收束消失。黑色级间段仍与一级连接，等待级间分离。',note:'一级关机 · 短暂滑行',caption:'关机 · 不保留持续燃烧的一级尾焰'},
  {at:.60,title:'一级留在身后。',text:'一级连同黑色级间段向后离开。二级真空发动机从级间段内显露，分离拉开距离后才开始工作。',note:'级间分离 · 二级发动机显露',caption:'黑色级间段属于一级总成'},
  {at:.70,title:'抛开整流罩。',text:'二级继续工作，两瓣整流罩向两侧旋开。内部的星链卫星保持密集堆叠，太阳翼仍折叠收纳。',note:'二级工作 · 整流罩抛离',caption:'二级真空尾焰 · 更宽、更稀薄的膨胀羽流'},
  {at:.87,title:'二级关机滑行。',text:'完成这一段推进后，二级发动机关机。整流罩已离开，载荷仍与适配器相连。',note:'二级关机 · 准备释放载荷',caption:'太阳翼保持折叠 · 载荷等待释放'},
  {at:.92,title:'星链离开二级。',text:'卫星堆叠释放后逐渐远离，锥形适配器与夹持座留在二级。太阳翼保持折叠，卫星仍保留完整外形。',note:'星箭分离 · 适配器留在二级',caption:'星链堆叠外观示意 · 非某次任务的实际数量'}
];
const buttons=[...document.querySelectorAll('[data-progress]')];
let flightRenderer=null, refs=null, target=0, current=0, range=1, frame=0, last=0, phaseIndex=-1, light=false;
function measure(){range=Math.max(1,track.offsetHeight-innerHeight);target=clamp(scrollY/range);wake();}
function seek(p){window.scrollTo({top:clamp(p)*range,behavior:'auto'});target=clamp(p);wake();}
function wake(){if(!frame)frame=requestAnimationFrame(tick);}
function set(node,attr,value){node.setAttribute(attr,value);}
function draw(p,time){
  if(!refs)return;
  const timeline=p;
  p=clamp(timeline/FLIGHT_END);
  flightRenderer.render(timeline,time,reduced.matches);
  refs.stars.style.opacity=String(smooth(.38,.64,p));
  refs.horizon.style.opacity=String(smooth(.40,.62,p));
  const earthDistance=smooth(.44,.98,p);
  refs.horizon.style.transformOrigin='50% 0';
  refs.horizon.style.transform=`translateY(${18+27*earthDistance}%) scale(${1-.42*earthDistance})`;
  refs.engineDetail.hidden=p<.60||p>=.70;refs.payloadDetail.hidden=p<.70;
  const dark=smooth(.30,.63,p), start=light?[169,198,224]:[31,58,86], space=light?[31,49,76]:[10,19,33];
  host.parentElement.style.setProperty('--sky',`rgb(${start.map((v,i)=>Math.round(v+(space[i]-v)*dark)).join(',')})`);
  const canvas=light?[233,240,247]:[11,20,33];
  host.parentElement.style.backgroundColor=`rgb(${canvas.map((v,i)=>Math.round(v+(space[i]-v)*dark)).join(',')})`;
  const spreading=timeline>=.86;
  const index=spreading?phases.length:phases.findLastIndex(phase=>p>=phase.at);
  if(index!==phaseIndex){
    phaseIndex=index;const phase=spreading?{title:'共同释放，逐渐分散。',text:'堆叠解除约束后共同释放，各颗卫星借助相对运动逐渐拉开间距。上层向上方展开，下层在下方展开；太阳翼保持折叠。',note:'成批释放 · 相对运动逐渐展开',caption:'被动分散示意 · 时间与间距经过压缩'}:phases[index];
    document.querySelector('#phase-title').textContent=phase.title;document.querySelector('#phase-description').textContent=phase.text;
    document.querySelector('#status').textContent=phase.note;document.querySelector('#scene-caption').textContent=phase.caption;
    const active=spreading?7:[0,.055,.16,.34,.60,.70,.92].findLastIndex(v=>p>=v);
    buttons.forEach((button,i)=>{if(i===active)button.setAttribute('aria-current','step');else button.removeAttribute('aria-current');});
  }
  slider.value=String(timeline*100);output.value=`${Math.round(timeline*100)}%`;
}
function tick(time){
  frame=0;const dt=Math.min(50,time-(last||time));last=time;
  current=reduced.matches?target:current+(target-current)*(1-Math.exp(-dt/65));
  if(Math.abs(target-current)<.00008)current=target;
  draw(current,time);
  // 只在滚动追随或发动机工作时继续绘制；静止待发与滑行阶段不空转。
  const flight=current/FLIGHT_END;
  if(Math.abs(target-current)>.00008||(!reduced.matches&&((flight>.055&&flight<.58)||(flight>.68&&flight<.90))))wake();
}
fetch(host.dataset.model).then(response=>{if(!response.ok)throw new Error('model');return response.text();}).then(source=>{
  const parsed=new DOMParser().parseFromString(source,'image/svg+xml');
  if(parsed.querySelector('parsererror'))throw new Error('svg');
  const svg=document.importNode(parsed.documentElement,true);svg.setAttribute('viewBox','-100 -110 520 1250');host.replaceChildren(svg);
  flightRenderer=createFlightRenderer(svg);
  refs=flightRenderer.refs;
  refs.stars=document.querySelector('.stars');refs.horizon=document.querySelector('.horizon');
  refs.engineDetail=document.querySelector('.vacuum-detail');refs.payloadDetail=document.querySelector('.payload-detail');
  measure();seek(0);draw(0,0);
}).catch(()=>{document.querySelector('#status').textContent='模型载入失败，请刷新重试。';});
window.addEventListener('scroll',()=>{target=clamp(scrollY/range);wake();},{passive:true});
window.addEventListener('resize',measure,{passive:true});
slider.addEventListener('input',()=>seek(Number(slider.value)/100));
for(const button of buttons)button.addEventListener('click',()=>seek(Number(button.dataset.progress)/100));
document.querySelector('#reset').addEventListener('click',()=>seek(0));
document.querySelector('#theme').addEventListener('click',event=>{light=!light;document.documentElement.classList.toggle('light',light);event.currentTarget.textContent=light?'切换深色':'切换浅色';event.currentTarget.setAttribute('aria-pressed',String(light));wake();});
reduced.addEventListener('change',()=>wake());
