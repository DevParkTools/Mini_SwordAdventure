const Duel=(()=>{
let cfg=null,bar=null,elA=null,elB=null,elM=null,elX=null,tA='',tB='',tM='',armT=0,asked=false;
const api={m:null,mp:null,live:false,
get on(){return api.m!==null;},
get ai(){return api.m!==null&&api.m.mode==='ai';},
get menu(){return api.mp!==null&&api.mp.busy&&!api.mp.active;},
set(a,b,mid){
if(a!==tA){tA=a;elA.textContent=a;}
if(b!==tB){tB=b;elB.textContent=b;}
if(mid!==tM){tM=mid;elM.textContent=mid;}
},
decide(win){
const m=api.m;
if(!m||m.over||asked||!api.live)return;
asked=true;
if(m.host)m.result(win);
else m.send({_w:win});
},
send(d){if(api.m!==null&&!api.m.over)api.m.send(d);},
setup(c){
cfg=c;
bar=document.createElement('div');
bar.className='duel-bar';
bar.innerHTML='<span class="duel-a"></span><span class="duel-m"></span><span class="duel-b"></span><button type="button" class="duel-x" aria-label="대전 나가기">✕</button>';
[elA,elM,elB,elX]=bar.children;
const font=c.font||"Pretendard,'Noto Sans KR','Noto Sans CJK KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif";
bar.style.fontFamily=font;
if(c.top!==undefined)bar.style.setProperty('--duel-top',typeof c.top==='number'?c.top+'px':c.top);
if(c.topTall!==undefined)bar.style.setProperty('--duel-tall',typeof c.topTall==='number'?c.topTall+'px':c.topTall);
if(c.side)bar.classList.add('duel-side');
document.body.appendChild(bar);
for(const n of ['pointerdown','pointerup','touchstart','touchend','mousedown','mouseup','click'])elX.addEventListener(n,e=>e.stopPropagation());
elX.addEventListener('click',()=>{
const now=Date.now();
if(now-armT<2500){armT=0;api.mp.leave();}
else{armT=now;api.mp.toast('한 번 더 누르면 대전에서 나갑니다');}
elX.blur();
});
api.mp=DPMulti.setup({
game:c.game,version:c.version||1,title:c.title,desc:c.desc,rule:'custom',theme:Object.assign({font},c.theme),launcher:c.launcher,resultDelay:c.resultDelay,
onPrepare(m){
api.m=m;api.live=false;asked=false;
bar.style.display='flex';
c.prepare(m);
},
onStart(m){api.live=true;if(c.start)c.start(m);},
onData(d,m){
if(!d||typeof d!=='object')return;
if('_w' in d){if(m.host)m.result(d._w===null?null:!d._w);return;}
c.data(d,m);
},
onEnd(r,m){api.live=false;if(c.end)c.end(r,m);},
onExit(m){api.m=null;api.live=false;bar.style.display='none';c.exit(m);}
});
}
};
return api;
})();
