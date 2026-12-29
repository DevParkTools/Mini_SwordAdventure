function openSettings(){
if(mode==='paused'||mode==='end'||Duel.on||Duel.menu)return;
prevMode=mode;
mode='paused';
held.fill(0);
armed=false;armedW=false;
labels();
settingsEl.style.display='flex';
}
function closeSettings(){
settingsEl.style.display='none';
armed=false;armedW=false;
if(mode==='paused')mode=prevMode;
}
gearEl.addEventListener('click',openSettings);
bClose.addEventListener('click',closeSettings);
bGrid.addEventListener('click',()=>{opt.grid=!opt.grid;saveOpt();labels()});
bSnd.addEventListener('click',()=>{opt.snd=!opt.snd;saveOpt();labels()});
volEl.addEventListener('input',()=>{opt.vol=+volEl.value;volVal.textContent=opt.vol+'%';if(outG)outG.gain.value=opt.vol/100;saveOpt()});
volEl.addEventListener('change',()=>{ensureAudio();beep(660,.1)});
bBgm.addEventListener('click',()=>{opt.bgm=!opt.bgm;mCur=null;saveOpt();labels()});
const canFS=!!(document.documentElement&&document.documentElement.requestFullscreen);
function toggleFS(){
if(document.fullscreenElement){document.exitFullscreen()}
else{
const p=document.documentElement.requestFullscreen();
if(p&&p.catch)p.catch(()=>{});
}
}
if(canFS){
bFS.addEventListener('click',toggleFS);
document.addEventListener('fullscreenchange',labels);
}else bFS.style.display='none';
const bRot=document.getElementById('bRot');
if(DPRotate.can)bRot.addEventListener('click',DPRotate.toggle);
else bRot.style.display='none';
bRestart.addEventListener('click',()=>{
if(armed){try{localStorage.removeItem('zs_run')}catch(e){}location.reload();return}
armed=true;armedW=false;
labels();
});
bWipe.addEventListener('click',()=>{
if(armedW){try{localStorage.removeItem('zs_run');localStorage.removeItem('zs_save')}catch(e){}location.reload();return}
armedW=true;armed=false;
labels();
});
document.getElementById('endBtn').addEventListener('click',()=>{location.reload()});
const KM={ArrowUp:0,KeyW:0,ArrowRight:1,KeyD:1,ArrowDown:2,KeyS:2,ArrowLeft:3,KeyA:3};
addEventListener('keydown',e=>{
ensureAudio();
if(e.code==='Escape'){
if(mode==='paused')closeSettings();else openSettings();
e.preventDefault();
return;
}
const k=KM[e.code];
if(k!==undefined){
held[k]=1;lastDir=k;
if(!e.repeat){if(k===0)tapUp=true;else if(k===2)tapDown=true}
e.preventDefault();
return;
}
if(e.repeat)return;
if(e.code==='KeyZ'||e.code==='Space'){actA=true;e.preventDefault()}
else if(e.code==='KeyX'||e.code==='Enter'){actB=true;e.preventDefault()}
else if(e.code==='KeyC'){actC=true}
else if(e.code==='KeyV'){actD=true}
else if(e.code==='KeyB'){actE=true}
else if(e.code==='KeyF'&&canFS)toggleFS();
});
addEventListener('keyup',e=>{
const k=KM[e.code];
if(k!==undefined)held[k]=0;
});
addEventListener('blur',()=>{held.fill(0)});
addEventListener('pointerdown',ensureAudio);
addEventListener('pointerdown',()=>{if(mode==='title')tapStart=true});
addEventListener('contextmenu',e=>{e.preventDefault()});
const dp=document.getElementById('dpad');
let dpDown=false;
function dpSet(e){
const r=dp.getBoundingClientRect();
const dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2);
held.fill(0);
if(Math.abs(dx)+Math.abs(dy)<r.width*.1)return;
const i=Math.abs(dx)>Math.abs(dy)?(dx>0?1:3):(dy>0?2:0);
held[i]=1;
if(lastDir!==i){
lastDir=i;
if(i===0)tapUp=true;else if(i===2)tapDown=true;
}
}
dp.addEventListener('pointerdown',e=>{e.preventDefault();dpDown=true;dp.setPointerCapture(e.pointerId);dpSet(e)});
dp.addEventListener('pointermove',e=>{if(dpDown)dpSet(e)});
['pointerup','pointercancel'].forEach(n=>dp.addEventListener(n,()=>{dpDown=false;held.fill(0);lastDir=-1}));
document.querySelectorAll('#acts button').forEach(b=>{
const k=b.dataset.k;
b.addEventListener('pointerdown',e=>{
e.preventDefault();
b.classList.add('on');
if(k==='a')actA=true;else if(k==='b')actB=true;else if(k==='c')actC=true;else if(k==='e')actE=true;else actD=true;
});
['pointerup','pointercancel','pointerleave'].forEach(n=>b.addEventListener(n,()=>b.classList.remove('on')));
});
wrap.addEventListener('pointerdown',()=>{if(mode==='dialog'||mode==='menu')actB=true});
fit();
if(window.ResizeObserver)new ResizeObserver(fit).observe(stage);
addEventListener('resize',fit);
addEventListener('load',fit);
