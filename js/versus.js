const QTIME=120,QWIN=5,QHOME=[[1,6],[13,6]],QCOL=['#4fc3f7','#ff7043'];
const DMAP=[
"tttttttttttttttt",
"tggggggggggggggt",
"tggwwggggggwwggt",
"tggwwggttggwwggt",
"tggggggggggggggt",
"tggtgggppgggtggt",
"trrgggppppgggrrt",
"trrgggppppgggrrt",
"tggtgggppgggtggt",
"tggggggggggggggt",
"tggwwggttggwwggt",
"tggwwggggggwwggt",
"tggggggggggggggt",
"tttttttttttttttt"];
const duelRoom={fl:2,kind:'out',exits:[],edges:{},npcs:[],enemies:[],blocks:[],pickups:[],labels:[],signs:{},an:[],tiles:new Uint8Array(COLS*ROWS),dirty:true,seen:true,solved:true,cleared:true};
for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++)duelRoom.tiles[y*COLS+x]=CH[DMAP[y][x]];
const Q={x:0,y:0,px:0,py:0,tx:0,ty:0,fx:0,fy:0,mt:1,moving:false,step:.2,dir:2,ad:2,att:0,inv:0,stun:0,hitP:false,wu:0,cd:0,anim:0};
const Z={own:-1,x:0,y:0,tx:7,ty:6,fx:7,fy:6,mt:1,moving:false,step:.34,c:0,lock:0};
const qPts=[0,0],qDist=new Int16Array(COLS*ROWS),qQue=new Int16Array(COLS*ROWS);
let qMe=0,qT=0,qNet=0,qStun=0,qSwing=false,qBk=null,qRnd=Math.random,qShown=-1;
function duelBar(){
const l=Math.max(0,Math.ceil(QTIME-qT)),s=l%60;
qShown=l;
Duel.set('나 '+qPts[qMe],(Duel.ai?'AI ':'상대 ')+qPts[1-qMe],((l/60)|0)+':'+(s<10?'0':'')+s);
}
function duelStep(){return Z.own===qMe?.21:.15}
function sendPrince(ev){
if(!Duel.ai)Duel.send({z:[Z.own,Z.fx,Z.fy,Z.tx,Z.ty,Z.moving?1:0,Math.round(Z.step*100),qPts[0],qPts[1],ev|0]});
}
function placePrince(tx,ty){
Z.own=-1;Z.tx=Z.fx=tx;Z.ty=Z.fy=ty;Z.x=tx*T;Z.y=ty*T;Z.mt=1;Z.moving=false;Z.c=.4;
}
function carrier(){return Z.own===qMe?P:Q}
function dropPrince(){
const c=carrier();
placePrince(Math.max(1,Math.min(COLS-2,R(c.x/T))),Math.max(1,Math.min(ROWS-2,R(c.y/T))));
Z.lock=.55;
sendPrince(2);
}
function princeFx(ev){
if(ev===1){beep(780,.1);burst(Z.x+8,Z.y+4,8,'#ffd54f',60)}
else if(ev===2){beep(300,.12,'triangle');burst(Z.x+8,Z.y+8,8,'#fff59d',70)}
else if(ev===3||ev===4){jingle(JG_SMALL);burst(QHOME[ev-3][0]*T+16,QHOME[ev-3][1]*T+16,30,QCOL[ev-3===qMe?0:1],120);shk=3;toast(ev-3===qMe?'저하를 모셔 왔다!':'저하를 빼앗겼다!')}
}
function nearPrince(o){return Math.hypot(o.x-Z.x,o.y-Z.y)}
function stepPrince(dt){
if(Z.lock>0)Z.lock-=dt;
if(Z.moving){
Z.mt+=dt/Z.step;
if(Z.mt>=1){Z.mt=1;Z.moving=false}
Z.x=(Z.fx+(Z.tx-Z.fx)*Z.mt)*T;
Z.y=(Z.fy+(Z.ty-Z.fy)*Z.mt)*T;
}
if(Z.own>=0){const c=carrier();Z.x=c.x;Z.y=c.y}
if(!Duel.m.host||!Duel.live)return;
if(Z.own>=0){
const c=carrier(),h=QHOME[Z.own];
if(c.x>h[0]*T-6&&c.x<h[0]*T+22&&c.y>h[1]*T-6&&c.y<h[1]*T+22){
const w=Z.own;
qPts[w]++;
placePrince(7+((qRnd()*2)|0),6+((qRnd()*2)|0));
Z.lock=.8;
sendPrince(3+w);princeFx(3+w);duelBar();
if(qPts[w]>=QWIN)Duel.decide(w===qMe);
}
return;
}
if(Z.lock<=0){
const a=qStun>0?99:nearPrince(P),b=Q.stun>0?99:nearPrince(Q);
if(Math.min(a,b)<11){
Z.own=a<=b?qMe:1-qMe;Z.moving=false;Z.mt=1;
sendPrince(1);princeFx(1);
return;
}
}
if(Z.moving)return;
Z.c-=dt;
if(Z.c>0)return;
let best=-1,bs=-1;
for(let d=0;d<4;d++){
const nx=Z.tx+DX[d],ny=Z.ty+DY[d];
if(!free(nx,ny)||nx<3||nx>12)continue;
const s=Math.min(6,Math.hypot(P.x/T-nx,P.y/T-ny))+Math.min(6,Math.hypot(Q.x/T-nx,Q.y/T-ny))+qRnd()*2.5;
if(s>bs){bs=s;best=d}
}
Z.c=.12+qRnd()*.45;
if(best<0)return;
Z.fx=Z.tx;Z.fy=Z.ty;Z.tx+=DX[best];Z.ty+=DY[best];Z.mt=0;Z.moving=true;
sendPrince(0);
}
function flood(gx,gy){
qDist.fill(-1);
let h=0,t=0;
qDist[gy*COLS+gx]=0;qQue[t++]=gy*COLS+gx;
while(h<t){
const i=qQue[h++],x=i%COLS,y=(i/COLS)|0;
for(let d=0;d<4;d++){
const nx=x+DX[d],ny=y+DY[d];
if(!free(nx,ny))continue;
const j=ny*COLS+nx;
if(qDist[j]<0){qDist[j]=qDist[i]+1;qQue[t++]=j}
}
}
}
function swingHits(a,d,b){
const rx=d===1?a.x+14:d===3?a.x-12:a.x+1,ry=d===0?a.y-12:d===2?a.y+14:a.y+1;
return ov(rx,ry,14,14,b.x+2,b.y+2,12,12)||ov(a.x+4,a.y+4,8,8,b.x+2,b.y+2,12,12);
}
function takeHit(){
if(P.inv>0)return;
qStun=.75;P.inv=1.7;P.att=0;
beep(120,.22,'sawtooth');shk=3;
burst(P.x+8,P.y+8,10,'#ff5252',75);
if(Duel.m.host&&Z.own===qMe){dropPrince();princeFx(2)}
}
function hitFoe(){
beep(240,.1,'sawtooth');
burst(Q.x+8,Q.y+8,12,'#ffcc80',80);
Q.inv=1.7;Q.stun=.75;Q.att=0;Q.wu=0;
if(!Duel.ai)Duel.send({k:1});
if(Duel.m.host&&Z.own===1-qMe){dropPrince();princeFx(2)}
}
function foeAi(dt){
const lv=Duel.m.level;
if(Q.cd>0)Q.cd-=dt;
if(Q.moving){
Q.mt+=dt/Q.step;
if(Q.mt>=1){Q.mt=1;Q.moving=false;Q.anim^=1}
Q.x=(Q.fx+(Q.tx-Q.fx)*Q.mt)*T;
Q.y=(Q.fy+(Q.ty-Q.fy)*Q.mt)*T;
}
if(Q.att>.1&&!Q.hitP&&P.inv<=0&&swingHits(Q,Q.ad,P)){Q.hitP=true;takeHit()}
if(Q.stun>0||Q.moving)return;
if(Q.wu>0){
Q.wu-=dt;
if(Q.wu<=0){Q.att=.24;Q.ad=Q.dir;Q.hitP=false;Q.cd=[1.5,1,.65][lv];beep(520,.06,'triangle')}
return;
}
const mine=Z.own===1-qMe,dx=P.x-Q.x,dy=P.y-Q.y,md=Math.abs(dx)+Math.abs(dy);
if(!mine&&Q.cd<=0&&Q.att<=0&&P.inv<=0&&md<24&&(Z.own===qMe||qRnd()<[.02,.05,.1][lv])){
Q.dir=Math.abs(dx)>Math.abs(dy)?(dx>0?1:3):(dy>0?2:0);
Q.wu=[.45,.3,.19][lv];
return;
}
let gx,gy;
if(mine){const h=QHOME[1-qMe];gx=h[0]+(Q.tx>7?0:1);gy=Q.ty<=6?6:7}
else if(Z.own===qMe){gx=P.tx;gy=P.ty}
else{gx=Z.tx;gy=Z.ty}
flood(gx,gy);
let best=-1,bd=qDist[Q.ty*COLS+Q.tx];
if(bd<=0)return;
if(!mine&&qRnd()<[.14,.05,.01][lv]){Q.fx=Q.tx;Q.fy=Q.ty;Q.mt=0;Q.moving=true;Q.step=.2;return}
for(let d=0;d<4;d++){
const nx=Q.tx+DX[d],ny=Q.ty+DY[d];
if(!free(nx,ny))continue;
const v=qDist[ny*COLS+nx];
if(v>=0&&(v<bd||(v===bd-1&&best>=0&&d===Q.dir))){bd=v;best=d}
}
if(best<0)return;
Q.dir=best;Q.fx=Q.tx;Q.fy=Q.ty;Q.tx+=DX[best];Q.ty+=DY[best];Q.mt=0;Q.moving=true;
Q.step=mine?[.29,.25,.22][lv]:[.22,.18,.155][lv];
}
function stepDuel(dt){
if(Q.att>0)Q.att-=dt;
if(Q.inv>0)Q.inv-=dt;
if(Q.stun>0)Q.stun-=dt;
if(qStun>0)qStun-=dt;
if(!Duel.ai){
const k=Math.min(1,dt*18);
Q.x+=(Q.px-Q.x)*k;Q.y+=(Q.py-Q.y)*k;
if(Q.moving)Q.mt=(Q.mt+dt*5)%1;
qNet-=dt;
if(qNet<=0){qNet=.05;Duel.send({p:[R(P.x),R(P.y),P.dir,R(Math.max(0,P.att)*100),P.ad,P.moving?1:0,R(Math.max(0,P.inv)*10),R(Math.max(0,qStun)*10)]})}
}
if(!Duel.live){stepPrince(dt);return}
qT+=dt;
if(Duel.ai)foeAi(dt);
if(P.att<=0)qSwing=false;
else if(P.att>.1&&!qSwing&&Q.inv<=0&&swingHits(P,P.ad,Q)){qSwing=true;hitFoe()}
stepPrince(dt);
flags.sword=Z.own!==qMe&&qStun<=0;
if(!Duel.live)return;
if(Math.ceil(QTIME-qT)!==qShown)duelBar();
if(qT>=QTIME&&Duel.m.host)Duel.decide(qPts[0]===qPts[1]?null:qPts[qMe]>qPts[1-qMe]);
}
function ring(x,y,c){
ctx.strokeStyle=c;ctx.lineWidth=1.5;
ctx.beginPath();ctx.ellipse(x+8,y+14,9,4,0,0,6.2832);ctx.stroke();
}
function stars(x,y){
ctx.fillStyle='#ffee58';
for(let i=0;i<3;i++){const an=gt*6+i*2.09;ctx.fillRect(R(x+8+Math.cos(an)*8),R(y-5+Math.sin(an)*2),2,2)}
}
function drawFoe(){
const x=R(Q.x),y=R(Q.y);
ring(R(P.x),R(P.y),QCOL[0]);
ring(x,y,QCOL[1]);
if(Q.inv>0&&Q.stun<=0&&((gt*20)|0)%2===0)return;
const d=Q.att>0?Q.ad:Q.dir,a=((Q.mt*2)|0)^Q.anim;
shadow(x,y,12);
spr(ctx,PSPR[d][Q.moving?(a?1:2):0],x-4,y-6);
if(Q.wu>0){ctx.fillStyle='#ff1744';ctx.fillRect(x+7,y-12,2,5);ctx.fillRect(x+7,y-6,2,2)}
if(Q.att>0)sprRot('blade',x+8,y+9,(Q.ad-1)*1.5708+((1-Q.att/.24)*2-1)*1.15);
if(Q.stun>0)stars(x,y);
}
function drawPrince(){
if(qStun>0)stars(P.x,P.y);
let x=R(Z.x),y=R(Z.y);
if(Z.own>=0)y-=13;
else{shadow(x,y,12);if(Z.moving)y-=((gt*10)|0)&1}
spr(ctx,'n_princess',x-4,y-6);
if(Z.own<0){
const k=R(Math.sin(gt*7)*2);
ctx.fillStyle='#ffd23c';ctx.fillRect(x+5,y-13+k,6,2);ctx.fillRect(x+6,y-11+k,4,2);ctx.fillRect(x+7,y-9+k,2,1);
}
}
Duel.setup({
game:'Mini_SwordAdventure',title:'저하 먼저 모시기',desc:'도망 다니는 세자 저하를 붙잡아 내 집 마루로 모셔 오면 1점, 먼저 5점이면 이깁니다. 모시는 동안에는 느려지고, 맞으면 저하를 놓칩니다.',top:6,topTall:8,
theme:{accent:'#ffd23c',accentInk:'#23202e',bg:'#3b2230',ink:'#fff6e0',line:'#ffd23c'},
launcher:{text:'대전하기',css:'right:calc(env(safe-area-inset-right,0px) + 12px);top:calc(env(safe-area-inset-top,0px) + 12px)',when:()=>!DPSettings.isOpen&&mode==='title'},
prepare(m){
if(!qBk)qBk={S:Object.assign({},S),flags:Object.assign({},flags),cur:cur,tx:P.tx,ty:P.ty,dir:P.dir,bow:hasBow};
qMe=m.me;qRnd=DPMulti.makeRand(m.seed^0x51a7);
Object.assign(S,{hp:8,max:8,coins:0,bombs:0,potions:0,keys:0,arrows:0});
flags.sword=true;flags.sword2=false;flags.asleep=false;flags.dawn=true;
hasBow=false;refreshBow();
held.fill(0);lastDir=-1;
hs=0;shk=0;ig=null;overT=0;qT=0;qNet=0;qStun=0;qSwing=false;qPts[0]=qPts[1]=0;
const a=QHOME[qMe],b=QHOME[1-qMe];
enterRoom(duelRoom,a[0]+1-qMe,a[1]+1,qMe?3:1);
P.inv=0;P.anim=0;
Q.tx=Q.fx=b[0]+qMe;Q.ty=Q.fy=b[1]+1;Q.x=Q.px=Q.tx*T;Q.y=Q.py=Q.ty*T;Q.mt=1;Q.moving=false;Q.dir=Q.ad=qMe?1:3;Q.att=0;Q.inv=0;Q.stun=0;Q.wu=0;Q.cd=.5;Q.anim=0;
placePrince(7+m.seed%2,6);
Z.lock=0;
duelRoom.labels=[{x:a[0]*T+16,y:a[1]*T-7,t:'내 집',c:'#1976d2'},{x:b[0]*T+16,y:b[1]*T-7,t:Duel.ai?'AI 집':'상대 집',c:'#c62828'}];
mode='play';
document.body.classList.remove('title');
document.body.classList.add('duel');
fit();
duelBar();
},
start(){jingle(JG_SMALL)},
data(d,m){
if(Array.isArray(d.p)&&d.p.length===8&&d.p.every(Number.isFinite)){
const a=d.p;
Q.px=a[0];Q.py=a[1];
if(Math.abs(Q.px-Q.x)+Math.abs(Q.py-Q.y)>40){Q.x=Q.px;Q.y=Q.py}
Q.dir=a[2]&3;Q.ad=a[4]&3;Q.moving=!!a[5];Q.inv=Math.max(a[6]/10,Q.inv>1.4?Q.inv:0);Q.stun=a[7]/10;
if(a[3]>0&&Q.att<=0)beep(520,.06,'triangle');
Q.att=a[3]/100;
}else if(d.k===1){if(Duel.live)takeHit()}
else if(!m.host&&Array.isArray(d.z)&&d.z.length===10&&d.z.every(Number.isFinite)){
const a=d.z;
Z.own=a[0];Z.fx=a[1];Z.fy=a[2];Z.tx=a[3];Z.ty=a[4];Z.moving=!!a[5];Z.step=a[6]/100;Z.mt=Z.moving?0:1;
if(Z.own<0){Z.x=Z.fx*T;Z.y=Z.fy*T}
qPts[0]=a[7];qPts[1]=a[8];
if(a[9])princeFx(a[9]);
duelBar();
}
},
end(r){if(r.win)jingle(JG_BIG);else beep(100,.6,'sawtooth')},
exit(){
held.fill(0);lastDir=-1;
document.body.classList.remove('duel');
if(qBk){
Object.assign(S,qBk.S);Object.assign(flags,qBk.flags);
hasBow=qBk.bow;refreshBow();
enterRoom(qBk.cur,qBk.tx,qBk.ty,qBk.dir);
P.inv=0;
qBk=null;
}
toastEl.style.display='none';
titleT=0;tapStart=false;
mode='title';
document.body.classList.add('title');
fit();
}
});
DPRotate.button({css:'right:17px;top:70px',when:()=>!DPSettings.isOpen&&mode==='title'&&!Duel.on&&!Duel.menu});
