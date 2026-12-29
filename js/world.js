function ov(ax,ay,aw,ah,bx,by,bw,bh){return ax<bx+bw&&ax+aw>bx&&ay<by+bh&&ay+ah>by}
function inB(tx,ty){return tx>=0&&ty>=0&&tx<COLS&&ty<ROWS}
function npcAt(tx,ty){
const n=cur.npcs;
for(let i=0;i<n.length;i++)if(n[i].tx===tx&&n[i].ty===ty)return n[i];
return null;
}
function blockAt(tx,ty){
const b=cur.blocks;
for(let i=0;i<b.length;i++)if(b[i].tx===tx&&b[i].ty===ty)return b[i];
return null;
}
function enemyAt(tx,ty,self){
const en=cur.enemies;
for(let i=0;i<en.length;i++){
const e=en[i];
if(e===self||!e.alive)continue;
if((e.tx===tx&&e.ty===ty)||(e.moving&&e.fx===tx&&e.fy===ty))return e;
}
return null;
}
function playerOcc(tx,ty){return(P.tx===tx&&P.ty===ty)||(P.moving&&P.fx===tx&&P.fy===ty)}
function bossOcc(tx,ty){return B.active&&B.vis&&B.tx===tx&&B.ty===ty}
function free(tx,ty){
if(!inB(tx,ty))return false;
const id=cur.tiles[ty*COLS+tx];
return !SOLID[id]&&id!==6&&!npcAt(tx,ty)&&!blockAt(tx,ty);
}
function setTile(tx,ty,id){cur.tiles[ty*COLS+tx]=id;cur.dirty=true}
function addCoins(v){S.coins=Math.min(999,S.coins+v)}
let bombCap=20;
function burst(x,y,n,c,sp){
let k=0;
for(let i=0;i<PARTS.length&&k<n;i++){
const p=PARTS[i];
if(p.on)continue;
const a=Math.random()*6.2832,v=sp*(.4+Math.random()*.8);
p.on=true;p.x=x;p.y=y;p.vx=Math.cos(a)*v;p.vy=Math.sin(a)*v-sp*.25;p.t=.3+Math.random()*.35;p.m=p.t;p.c=c;p.s=Math.random()<.4?3:2;
k++;
}
}
function updateParts(dt){
for(let i=0;i<PARTS.length;i++){
const p=PARTS[i];
if(!p.on)continue;
p.t-=dt;
if(p.t<=0){p.on=false;continue}
p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=140*dt;
}
}
function addPickup(tx,ty,type,v){cur.pickups.push({tx:tx,ty:ty,type:type,v:v})}
function collectPickups(){
const p=cur.pickups;
for(let i=p.length-1;i>=0;i--){
const q=p[i];
if(q.tx===P.tx&&q.ty===P.ty){
if(q.type==='coin'){addCoins(q.v);toast('+'+q.v+'냥');beep(990,.08)}
else{S.hp=Math.min(S.max,S.hp+q.v);toast('체력 회복');beep(780,.1)}
burst(q.tx*T+8,q.ty*T+8,5,q.type==='coin'?'#ffd54f':'#ff8a80',50);
p[i]=p[p.length-1];
p.pop();
}
}
}
function dropFrom(tx,ty,big){
const r=Math.random();
if(big){addPickup(tx,ty,'heart',4);if(tx+1<COLS&&free(tx+1,ty))addPickup(tx+1,ty,'coin',10);return}
if(r<.3)addPickup(tx,ty,'heart',2);
else if(r<.6)addPickup(tx,ty,'coin',3);
}
function breakTile(tx,ty,id){
setTile(tx,ty,cur.fl);
beep(300,.08,'triangle');
burst(tx*T+8,ty*T+8,id===34?7:9,id===9?'#bf8a58':'#66bb6a',id===34?55:70);
if(id===34){
const r=Math.random();
if(r<.1)addPickup(tx,ty,'heart',2);
else if(r<.35)addPickup(tx,ty,'coin',1+((Math.random()*3)|0));
}else if(id===9)addPickup(tx,ty,'coin',5);
else{
const r=Math.random();
if(r<.45)addPickup(tx,ty,'coin',2);
else if(r<.6)addPickup(tx,ty,'heart',2);
}
}
function setPlayerTile(tx,ty){
P.tx=tx;P.ty=ty;P.fx=tx;P.fy=ty;P.mt=1;P.moving=false;P.x=tx*T;P.y=ty*T;P.pushT=0;
}
function startMove(nx,ny,step){
P.fx=P.tx;P.fy=P.ty;P.tx=nx;P.ty=ny;P.mt=0;P.moving=true;P.step=step;
}
function clearSpawn(){
const en=cur.enemies;
for(let i=0;i<en.length;i++){
const e=en[i];
if(!e.alive||Math.abs(e.tx-P.tx)+Math.abs(e.ty-P.ty)>1)continue;
let done=false;
for(let r=2;r<9&&!done;r++)for(let dy=-r;dy<=r&&!done;dy++)for(let dx=-r;dx<=r&&!done;dx++){
if(Math.abs(dx)+Math.abs(dy)!==r)continue;
const nx=P.tx+dx,ny=P.ty+dy;
if(free(nx,ny)&&!enemyAt(nx,ny,e)){e.tx=nx;e.ty=ny;e.fx=nx;e.fy=ny;e.x=nx*T;e.y=ny*T;done=true}
}
}
}
function enterRoom(r,tx,ty,dir){
cur=r;
bombs.length=0;
fxs.length=0;
for(let i=0;i<ORBS.length;i++)ORBS[i].on=false;
for(let i=0;i<ARR.length;i++)ARR[i].on=false;
for(let i=0;i<PARTS.length;i++)PARTS[i].on=false;
setPlayerTile(tx,ty);
P.dir=dir;P.att=0;
const en=r.enemies;
for(let i=0;i<en.length;i++){
const e=en[i];
e.moving=false;e.mt=1;e.fx=e.tx;e.fy=e.ty;e.x=e.tx*T;e.y=e.ty*T;e.stun=.8;e.atk=0;e.cd=.6;
}
if(r.blocks.length&&!r.solved){
for(let i=0;i<r.blocks.length;i++){
const b=r.blocks[i];
b.tx=b.sx;b.ty=b.sy;b.fx=b.sx;b.fy=b.sy;b.mt=1;b.moving=false;b.x=b.sx*T;b.y=b.sy*T;
}
}
clearSpawn();
}
function curKey(){
for(const k in rooms)if(rooms[k]===cur)return k;
return 'house';
}
function saveRun(){
if(flags.asleep||flags.bossDead||flags.bossFight||B.active||cur===rooms.boss||mode==='end')return;
try{
const rs={};
for(const k in rooms){
const r=rooms[k];
rs[k]={t:Array.from(r.tiles),s:r.solved?1:0,c:r.cleared?1:0,n:r.seen?1:0,e:r.enemies.map(e=>e.alive?1:0),b:r.blocks.map(b=>[b.tx,b.ty])};
}
localStorage.setItem('zs_run',JSON.stringify({S:S,flags:flags,tp:tPlay,bc:bombCap,room:curKey(),tx:P.tx,ty:P.ty,rs:rs}));
}catch(e){}
}
function loadRun(){
try{
const raw=localStorage.getItem('zs_run');
if(!raw)return false;
const o=JSON.parse(raw);
if(!o||!rooms[o.room]||!o.S||!o.flags)return false;
Object.assign(S,o.S);
Object.assign(flags,o.flags);
S.arrows=Math.max(S.arrows|0,save.arrows);
tPlay=o.tp||0;bombCap=o.bc||20;
for(const k in o.rs){
const r=rooms[k],d=o.rs[k];
if(!r||!d)continue;
if(d.t&&d.t.length===r.tiles.length)for(let i=0;i<d.t.length;i++)r.tiles[i]=d.t[i];
r.dirty=true;r.solved=!!d.s;r.cleared=!!d.c;r.seen=!!d.n;
for(let i=0;i<r.enemies.length;i++)r.enemies[i].alive=!!(d.e&&d.e[i]);
if(r.solved&&d.b)for(let i=0;i<r.blocks.length&&i<d.b.length;i++){
const b=r.blocks[i];
b.tx=d.b[i][0];b.ty=d.b[i][1];b.sx=b.tx;b.sy=b.ty;b.fx=b.tx;b.fy=b.ty;b.x=b.tx*T;b.y=b.ty*T;b.mt=1;b.moving=false;
}
}
flags.asleep=false;
S.hp=Math.max(S.hp,Math.min(S.max,6));
enterRoom(rooms[o.room],o.tx,o.ty,2);
mode='play';
titleToast='이어서 시작합니다';
return true;
}catch(e){return false}
}
function afterEnter(){
saveRun();
if(cur===rooms.boss&&!flags.bossDead&&!flags.bossFight){startBoss();return}
if(cur.hint&&!cur.seen){cur.seen=true;say(cur.hint)}
}
function startSlide(d,tx,ty,r){
sl.d=d;sl.t=0;sl.from=cur;sl.to=r;sl.px=P.x;sl.py=P.y;sl.tx=tx;sl.ty=ty;mode='slide';
}
function edgeMove(d,nx,ny){
const name=cur.edges[EDGE[d]];
if(!name)return;
const tx=(nx+COLS)%COLS,ty=(ny+ROWS)%ROWS,r=rooms[name];
if(SOLID[r.tiles[ty*COLS+tx]])return;
startSlide(d,tx,ty,r);
}
function openTiles(from,col,secret){
col=col||'#ffd54f';
const t=cur.tiles;
let sx=0,sy=0,n=0;
for(let i=0;i<t.length;i++)if(t[i]===from){t[i]=17;const x=i%COLS,y=(i/COLS)|0;sx+=x*T+8;sy+=y*T+8;n++;burst(x*T+8,y*T+8,14,col,90)}
if(!n)return;
cur.dirty=true;
cine.x=sx/n;cine.y=sy/n;cine.t=cine.m=secret?1.6:1.1;cine.rt=0;cine.col=col;
held.fill(0);
mode='cine';
jingle(secret?JG_SECRET:JG_OPEN);
beep(70,.5,'sawtooth',0,.03);
}
function unlock(){
if(S.keys>0){
S.keys--;
toast('열쇠로 문을 열었다');
openTiles(18,'#ffca28',false);
}else if(lockCd<=0){
toast('잠겨 있다. 열쇠가 필요하다');
lockCd=1.2;
}
}
function tryMove(d){
P.dir=d;
const nx=P.tx+DX[d],ny=P.ty+DY[d];
if(!inB(nx,ny)){edgeMove(d,nx,ny);return}
const id=cur.tiles[ny*COLS+nx];
if(id===18){unlock();return}
if(SOLID[id]||npcAt(nx,ny))return;
const b=blockAt(nx,ny);
if(b){if(!b.moving)P.bump=b;return}
if(enemyAt(nx,ny,null)||bossOcc(nx,ny))return;
startMove(nx,ny,Duel.on?duelStep():S.hp<4?.19:.15);
}
function doPush(b,d){
const nx=b.tx+DX[d],ny=b.ty+DY[d];
if(!free(nx,ny)||enemyAt(nx,ny,null)||bossOcc(nx,ny))return;
if(cur.tiles[ny*COLS+nx]===16)return;
b.fx=b.tx;b.fy=b.ty;b.tx=nx;b.ty=ny;b.mt=0;b.moving=true;
startMove(P.tx+DX[d],P.ty+DY[d],.15);
beep(140,.12,'triangle');
}
function checkSwitches(){
if(cur.solved)return;
const t=cur.tiles;
let n=0;
for(let i=0;i<t.length;i++)if(t[i]===15){n++;if(!blockAt(i%COLS,(i/COLS)|0))return}
if(!n)return;
cur.solved=true;
if(cur===rooms.d1)flags.gate=true;
toast('비밀을 풀었다! 문살이 올라간다');
openTiles(16,'#b39ddb',true);
}
function checkShutters(){
if(!cur.shut||cur.cleared)return;
const en=cur.enemies;
for(let i=0;i<en.length;i++)if(en[i].alive)return;
cur.cleared=true;
toast('문살이 열렸다!');
openTiles(19,'#ef5350',false);
}
function checkExit(){
const ex=cur.exits;
for(let i=0;i<ex.length;i++){
const e=ex[i];
if(e.x!==P.tx||e.y!==P.ty)continue;
if(e.need&&!flags[e.need]){
say(['(밖은 위험하다. 방 안의 상자를 먼저 살펴보자.)']);
setPlayerTile(P.tx,P.ty-1);
return;
}
if(e.lock==='boss'&&flags.bossFight&&!flags.bossDead){
toast('문이 굳게 닫혀 있다!');
setPlayerTile(P.tx,P.ty-1);
return;
}
fd.t=0;fd.ph=0;fd.e=e;mode='fade';
return;
}
}
function arrive(){
collectPickups();
if(cur.tiles[P.ty*COLS+P.tx]===6)checkExit();
}
function giveItem(k,lns,cb){
ig={k:k,t:0,lns:lns,cb:cb||null,sayd:false};
mode='item';
held.fill(0);
P.dir=2;P.att=0;
jingle(k==='key'||k==='bomb'?JG_SMALL:JG_BIG);
}
function refreshBow(){actsEl.classList.toggle('bow',hasBow)}
function openChest(tx,ty){
setTile(tx,ty,10);
const c=cur.chest;
if(c==='sword'){
flags.sword=true;
giveItem('sword',['낡은 검을 손에 넣었다!',(COARSE?'공격 버튼으로':'공격 버튼(Z)으로')+' 휘두를 수 있다. 걸으면서도 벨 수 있고, 장독과 풀도 벨 수 있다.','(세자 저하를 모시러 별궁으로 가야 한다...)']);
}else if(c==='key'){
S.keys++;
giveItem('key',['작은 열쇠를 손에 넣었다!','안뜰 북쪽의 잠긴 문을 열 수 있을 것 같다.']);
}else if(c==='heart'){
S.max+=2;S.hp=S.max;
giveItem('heart',['산삼 조각을 손에 넣었다!','최대 체력이 늘어나고 체력이 모두 회복되었다.']);
}else if(c==='gems'){
addCoins(50);
giveItem('gems',['엽전 50냥을 찾았다!','화살로 등롱을 맞혀 비밀 방을 열었다. 잘했다!']);
}else if(c==='rich'){
const g=cur.gem||100;
addCoins(g);
giveItem('gems',['낡은 보물 상자다! 엽전 '+g+'냥을 손에 넣었다.','주인 없는 보물을 찾아냈다. 탐험한 보람이 있다!']);
}else if(c==='potion'){
S.potions=Math.min(9,S.potions+2);
giveItem('potion',['탕약 2개를 손에 넣었다!','V 키나 탕약 버튼으로 체력을 모두 회복할 수 있다.']);
}else if(c==='sword2'){
flags.sword2=true;
giveItem('sword2',['사당의 검을 손에 넣었다!','검의 위력이 두 배가 되었다! 칼날이 금빛으로 빛난다.']);
}else if(c==='bombs'){
bombCap=30;S.bombs=Math.min(bombCap,S.bombs+10);
giveItem('bombs',['폭죽 주머니를 손에 넣었다!','폭죽 10개를 얻었다. 이제 폭죽을 30개까지 들 수 있다.']);
}
}
