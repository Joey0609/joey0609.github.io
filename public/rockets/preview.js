const models=[...document.querySelectorAll('[data-model]')], slider=document.querySelector('#separate'), flame=document.querySelector('#plume'), theme=document.querySelector('#theme');
const ready=new Set();
const smooth=(a,b,p)=>{const t=Math.max(0,Math.min(1,(p-a)/(b-a)));return t*t*(3-2*t);};
function update(){
  const p=Number(slider.value)/100;
  document.querySelector('#progress').textContent=`${slider.value}%`;
  const phase=p===0?'整箭合拢':p<.38?'一级分离 · 黑色级间段随一级离开':p<.72?'整流罩抛离 · 露出星链卫星堆叠':p<1?'星箭分离 · 卫星堆叠离开二级':'载荷已释放';
  if(ready.size===models.length)document.querySelector('#status').textContent=phase;
  for(const model of models){
    if(!model.querySelector('svg'))continue;
    if(model.querySelector('#f9-stage-1')){
      // 只移动实际的总成，发动机和级间段由父级自然携带。
      const separation=smooth(.04,.36,p), fairing=smooth(.38,.7,p), release=smooth(.74,1,p);
      model.querySelector('#f9-stage-1').setAttribute('transform',`translate(0 ${88*separation})`);
      model.querySelector('#f9-stage-2').setAttribute('transform',`translate(0 ${-25*separation})`);
      for(const side of ['left','right']){
        const sign=side==='left'?-1:1;
        model.querySelector(`#f9-fairing-${side}`).setAttribute('transform',`translate(${sign*63*fairing} ${-9*fairing}) rotate(${sign*23*fairing} 160 200)`);
      }
      model.querySelector('#f9-payload').setAttribute('transform',`translate(${18*release} ${-54*release}) rotate(${5*release} 160 150)`);
      model.querySelector('#f9-plume').setAttribute('transform',`translate(0 ${88*separation})`);
    }else{
      for(const layer of model.querySelectorAll('[data-separate-x],[data-separate-y]'))layer.style.transform=`translate(${Number(layer.dataset.separateX||0)*p}px,${Number(layer.dataset.separateY||0)*p}px)`;
    }
    for(const plume of model.querySelectorAll('[data-layer="plume"]'))plume.setAttribute('opacity',flame.checked?'0.88':'0');
  }
}
for(const model of models){
  fetch(model.dataset.model).then(response=>{
    if(!response.ok)throw new Error('Model unavailable');return response.text();
  }).then(source=>{
    const parsed=new DOMParser().parseFromString(source,'image/svg+xml');
    if(parsed.querySelector('parsererror')||parsed.documentElement.localName!=='svg')throw new Error('Invalid SVG');
    model.replaceChildren(document.importNode(parsed.documentElement,true));ready.add(model);update();
  }).catch(()=>{document.querySelector('#status').textContent='有模型未能加载，请刷新重试。';});
}
slider.addEventListener('input',update);flame.addEventListener('change',update);
document.querySelector('#reset').addEventListener('click',()=>{slider.value=0;flame.checked=false;update();});
for(const button of document.querySelectorAll('[data-progress]'))button.addEventListener('click',()=>{slider.value=button.dataset.progress;update();});
function setTheme(light){document.documentElement.classList.toggle('light',light);theme.textContent=light?'切换深色':'切换浅色';theme.setAttribute('aria-pressed',String(light));}
setTheme(false);theme.addEventListener('click',()=>setTheme(!document.documentElement.classList.contains('light')));
