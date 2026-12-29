function drinkFountain(){
if(S.hp>=S.max){toast('맑고 시원한 물이다.');return}
S.hp=S.max;
burst(P.x+8,P.y+4,14,'#81d4fa',60);
toast('체력이 모두 회복되었다');
jingle(JG_SMALL);
}
function interact(){
const tx=P.tx+DX[P.dir],ty=P.ty+DY[P.dir];
if(!inB(tx,ty))return;
const n=npcAt(tx,ty);
if(n){talk(n.id);return}
const id=cur.tiles[ty*COLS+tx];
if(id===8)openChest(tx,ty);
else if(id===30){const n2=npcAt(tx+DX[P.dir],ty+DY[P.dir]);if(n2)talk(n2.id)}
else if(id===32)drinkFountain();
else if(id===22){const s=cur.signs[tx+','+ty];if(s)say(s)}
else if(id===20)say(['김 내관 보아라.','나는 간다. 숙제가 너무 많다. 찾지 마라.','엿은 두고 간다. 반은 먹었다.','— 세자가']);
else if(id===7||id===24)toast('이미 푹 잤다');
}
function placeBomb(){
if(S.bombs<=0){toast('폭죽이 없다');return}
if(bombs.length>=2)return;
let tx=P.tx+DX[P.dir],ty=P.ty+DY[P.dir];
if(!free(tx,ty)||cur.tiles[ty*COLS+tx]===17){tx=P.tx;ty=P.ty}
bombs.push({tx:tx,ty:ty,t:1.3});
S.bombs--;
beep(200,.08,'triangle');
}
function usePotion(){
if(S.potions<=0){toast('탕약이 없다');return}
if(S.hp>=S.max){toast('체력이 가득 찼다');return}
S.potions--;
S.hp=S.max;
burst(P.x+8,P.y+6,12,'#ef9a9a',60);
toast('체력이 모두 회복되었다');
beep(880,.2);
}
function damageEnemy(e,dmg,sx,sy){
e.hp-=dmg;e.hit=.25;
if(e.type==='K'){e.stun=Math.min(e.stun,.1)}else{e.stun=.4;e.atk=0;e.cd=.6}
beep(240,.08,'sawtooth');
if(hs<.04)hs=.04;
const dead=e.hp<=0;
burst(e.x+8,e.y+8,dead?16:6,e.type==='b'?'#bdbdbd':e.type==='s'?'#b39ddb':e.type==='K'?'#ef5350':'#ffcc80',dead?95:60);
if(dead){
e.alive=false;
dropFrom(e.tx,e.ty,e.type==='K');
if(e.type==='K'){shk=4;hs=.14;toast('호위무사를 쓰러뜨렸다!')}
checkShutters();
return;
}
if(!e.moving&&e.type!=='K'){
const dx=e.x+8-sx,dy=e.y+8-sy;
const d=Math.abs(dx)>=Math.abs(dy)?(dx>0?1:3):(dy>0?2:0);
const nx=e.tx+DX[d],ny=e.ty+DY[d];
if(free(nx,ny)&&!enemyAt(nx,ny,e)&&!playerOcc(nx,ny)&&!bossOcc(nx,ny)){e.fx=e.tx;e.fy=e.ty;e.tx=nx;e.ty=ny;e.mt=0;e.moving=true;e.step=.1}
}
}
function fireArrow(){
if(arrCd>0)return;
if(S.arrows<=0){toast('화살이 없다');arrCd=.4;return}
for(let i=0;i<ARR.length;i++){
const a=ARR[i];
if(a.on)continue;
const d=P.dir;
a.on=true;a.d=d;a.x=P.x+8+DX[d]*6;a.y=P.y+8+DY[d]*6;a.vx=DX[d]*190;a.vy=DY[d]*190;
S.arrows--;arrCd=.32;
beep(900,.05,'triangle');
return;
}
}
function crystalHit(){
burst(cur.tiles.indexOf(35)%COLS*T+8,((cur.tiles.indexOf(35)/COLS)|0)*T+8,12,'#4fc3f7',80);
if(cur.solved){beep(880,.08);return}
cur.solved=true;
toast('등롱이 빛났다! 문살이 올라간다');
openTiles(16,'#4fc3f7',true);
}
function updateArrows(dt){
if(arrCd>0)arrCd-=dt;
for(let i=0;i<ARR.length;i++){
const a=ARR[i];
if(!a.on)continue;
a.x+=a.vx*dt;a.y+=a.vy*dt;
const tx=Math.floor(a.x/T),ty=Math.floor(a.y/T);
if(!inB(tx,ty)){a.on=false;continue}
const id=cur.tiles[ty*COLS+tx];
if(id===34)breakTile(tx,ty,34);
else if(id===35){a.on=false;crystalHit();continue}
else if(id===9||id===11){a.on=false;breakTile(tx,ty,id);continue}
if(SOLID[id]||id===6||blockAt(tx,ty)){a.on=false;burst(a.x,a.y,4,'#cfd8dc',45);beep(260,.04,'square');continue}
for(let k=0;k<ORBS.length;k++){
const o=ORBS[k];
if(o.on&&ov(a.x-2,a.y-2,4,4,o.x,o.y,6,6)){o.on=false;a.on=false;burst(o.x+3,o.y+3,6,'#f8bbd0',60);beep(660,.05);break}
}
if(!a.on)continue;
const en=cur.enemies;
let hit=false;
for(let k=0;k<en.length;k++){
const e=en[k];
if(e.alive&&e.hit<=0&&ov(a.x-2,a.y-2,4,4,e.x+2,e.y+2,12,12)){damageEnemy(e,1,a.x-DX[a.d]*8,a.y-DY[a.d]*8);hit=true;break}
}
if(!hit&&B.active&&B.vis&&B.hit<=0&&ov(a.x-2,a.y-2,4,4,B.tx*T+2,B.ty*T+2,12,12)){hit=true;hitBoss(1)}
if(hit)a.on=false;
if(mode!=='play')return;
}
}
function swordHit(){
const d=P.ad,x=P.x,y=P.y;
const rx=d===1?x+14:d===3?x-12:x+1,ry=d===0?y-12:d===2?y+14:y+1;
for(let k=0;k<2;k++){
const tx=Math.floor((x+8+DX[d]*(k?6:14))/T),ty=Math.floor((y+8+DY[d]*(k?6:14))/T);
if(inB(tx,ty)){
const id=cur.tiles[ty*COLS+tx];
if(id===9||id===11||id===34)breakTile(tx,ty,id);
}
}
const en=cur.enemies;
for(let i=0;i<en.length;i++){
const e=en[i];
if(e.alive&&e.hit<=0&&ov(rx,ry,14,14,e.x+2,e.y+2,12,12))damageEnemy(e,flags.sword2?2:1,x+8,y+8);
}
if(B.active&&B.vis&&B.hit<=0&&ov(rx,ry,14,14,B.tx*T+2,B.ty*T+2,12,12))hitBoss(flags.sword2?2:1);
for(let i=0;i<ORBS.length;i++){
const o=ORBS[i];
if(o.on&&ov(rx,ry,14,14,o.x,o.y,6,6)){o.on=false;beep(660,.05);burst(o.x+3,o.y+3,5,'#f8bbd0',60)}
}
}
function swordAttack(){
P.att=.24;
P.ad=P.dir;
beep(520,.06,'triangle');
swordHit();
}
function hurt(sx,sy,dmg){
if(P.inv>0||mode!=='play')return;
S.hp-=dmg||1;
P.inv=1.2;
beep(120,.22,'sawtooth');
if(shk<2.5)shk=2.5;
if(hs<.05)hs=.05;
burst(P.x+8,P.y+8,8,'#ff5252',75);
if(S.hp<=0){S.hp=0;die();return}
if(!P.moving){
const dx=P.x+8-sx,dy=P.y+8-sy;
const d=Math.abs(dx)>=Math.abs(dy)?(dx>0?1:3):(dy>0?2:0);
const nx=P.tx+DX[d],ny=P.ty+DY[d];
if(free(nx,ny)&&!enemyAt(nx,ny,null)&&!bossOcc(nx,ny))startMove(nx,ny,.09);
}
}
function die(){
mode='over';
overT=2.4;
deaths++;
held.fill(0);
showMsg('쓰러졌다...');
}
function respawn(){
S.hp=S.max;
P.inv=0;P.att=0;
B.active=false;B.vis=false;B.dying=false;
flags.bossFight=false;
ig=null;
const en=rooms.boss.enemies;
for(let i=0;i<en.length;i++)en[i].alive=false;
hideMsg();
enterRoom(rooms.house,4,3,2);
flags.asleep=true;
introLines=['(...눈을 떠 보니 집 이불 위였다.)','(쓰러진 나를 마을 사람들이 옮겨 준 모양이다. 갓은 삐뚤어졌다.)','(다시 별궁으로 가자. 저하는 안 기다리시겠지만!)'];
introT=1.8;introMax=1.8;
mode='intro';
}
function startBoss(){
flags.bossFight=true;
const lns=flags.bossSeen?['훈장 대감: 또 왔느냐, 내관!']:['누각 꼭대기, 문살 안에서 세자 저하가 딱지를 접고 있다.','세자: 김 내관! 숙제 가져온 거 아니지? 저 영감 좀 막아 줘!','훈장 대감: 저하께서는 천자문 천 번을 쓰시기 전엔 한 걸음도 못 나가십니다!'];
flags.bossSeen=true;
say(lns,()=>{
B.active=true;B.dying=false;B.vis=true;B.hp=B.max;B.tx=7;B.ty=3;B.state=BS_WAIT;B.t=1.2;B.hit=0;B.flash=0;B.sum=false;
});
}
function hitBoss(dmg){
if(!B.vis||B.hit>0||B.dying)return;
B.hp-=dmg;
B.hit=.5;B.flash=.35;
beep(200,.14,'sawtooth');
hs=.1;
shk=4;
burst(B.tx*T+8,B.ty*T+8,18,'#e040fb',110);
burst(B.tx*T+8,B.ty*T+8,10,'#ffffff',140);
if(B.hp<=0){bossDie();return}
if(B.hp<=6&&!B.sum){
B.sum=true;
cur.enemies.push(makeEnemy('s',2,3));
cur.enemies.push(makeEnemy('s',13,3));
toast('훈장 대감이 화나서 요강을 던졌다!');
}
B.state=BS_HIT;B.t=.32;
}
function bossDie(){
B.active=false;B.dying=true;B.dt=2;B.rx=0;
flags.bossDead=true;
flags.bossFight=false;
for(let i=0;i<ORBS.length;i++)ORBS[i].on=false;
const en=cur.enemies;
for(let i=0;i<en.length;i++)en[i].alive=false;
const t=cur.tiles;
for(let i=0;i<t.length;i++)if(t[i]===16)t[i]=17;
cur.dirty=true;
held.fill(0);
mode='bdie';
beep(100,.6,'sawtooth');
}
function endBossDie(){
B.dying=false;B.vis=false;
burst(B.tx*T+8,B.ty*T+8,40,'#e040fb',160);
burst(B.tx*T+8,B.ty*T+8,24,'#ffffff',180);
shk=6;
beep(70,.7,'sawtooth');
mode='play';
say(['훈장 대감: 내 숙제가... 전부 흩어지다니...','(훈장 대감은 허리를 삐끗해 의원에게 실려 갔다. 문살이 스르르 열렸다.)','세자: 고맙다, 김 내관. 역시 넌 내 편이야.','김 내관: 저하, 숙제는 가는 길에 하시지요. 제가 먹을 갈겠사옵니다.','두 사람은 전하가 깨시기 전에 뛰기 시작했다. 동쪽 하늘이 밝아 온다.'],finishGame);
}
function finishGame(){
flags.dawn=true;
save.clears++;
saveGame();
try{localStorage.removeItem('zs_run')}catch(e){}
mode='end';
gearEl.style.display='none';
const m=Math.floor(tPlay/60),s=Math.floor(tPlay%60);
const bowMsg=hasBow?'':save.clears===1?'\n\n★ 이제 장터에서 활을 살 수 있다! ★\n(150냥 · 다음 플레이에서 만나요)':'\n\n장터에서 활을 살 수 있다 (150냥)';
endText.textContent='조용한 아침이 밝았다\n\n세자 저하는 무사히 돌아왔고\n숙제는 김 내관이 왼손으로 대신 썼다.\n다음 날, 베개만 있는 이불이 또 발견되었다.\n\n— 끝 —\n\n플레이 시간 '+m+'분 '+s+'초\n소지금 '+S.coins+'냥은 저장되었다'+bowMsg;
endEl.style.display='flex';
}
function teleportBoss(){
for(let k=0;k<30;k++){
const tx=2+((Math.random()*12)|0),ty=2+((Math.random()*8)|0);
if(SOLID[cur.tiles[ty*COLS+tx]])continue;
if(Math.abs(tx-P.tx)+Math.abs(ty-P.ty)<4)continue;
if(enemyAt(tx,ty,null)||blockAt(tx,ty))continue;
B.tx=tx;B.ty=ty;
return;
}
B.tx=7;B.ty=3;
}
function spawnOrb(x,y,d){
for(let i=0;i<ORBS.length;i++){
const o=ORBS[i];
if(!o.on){o.on=true;o.x=x;o.y=y;o.vx=DX[d]*72;o.vy=DY[d]*72;return}
}
}
function fireOrbs(){
const cx=B.tx*T+5,cy=B.ty*T+5,dx=P.tx-B.tx,dy=P.ty-B.ty;
const d=Math.abs(dx)>=Math.abs(dy)?(dx>0?1:3):(dy>0?2:0);
B.aim=d;
spawnOrb(cx,cy,d);
if(B.hp<=6){spawnOrb(cx,cy,(d+1)&3);spawnOrb(cx,cy,(d+3)&3)}
beep(400,.15,'sawtooth');
}
function updateBoss(dt){
if(!B.active)return;
if(B.hit>0)B.hit-=dt;
if(B.flash>0)B.flash-=dt;
B.t-=dt;
if(B.t>0)return;
if(B.state===BS_WAIT){B.state=BS_CAST;B.t=.7}
else if(B.state===BS_CAST){fireOrbs();B.state=BS_VULN;B.t=1.8}
else if(B.state===BS_VULN){B.state=BS_TELE;B.t=.5;B.vis=false;burst(B.tx*T+8,B.ty*T+8,10,'#7e57c2',70)}
else if(B.state===BS_HIT){B.state=BS_TELE;B.t=.5;B.vis=false;burst(B.tx*T+8,B.ty*T+8,12,'#7e57c2',80)}
else{teleportBoss();B.vis=true;B.state=BS_WAIT;B.t=.8;burst(B.tx*T+8,B.ty*T+8,10,'#7e57c2',70)}
}
function updateOrbs(dt){
for(let i=0;i<ORBS.length;i++){
const o=ORBS[i];
if(!o.on)continue;
o.x+=o.vx*dt;
o.y+=o.vy*dt;
const tx=Math.floor((o.x+3)/T),ty=Math.floor((o.y+3)/T);
if(!inB(tx,ty)||SOLID[cur.tiles[ty*COLS+tx]]){o.on=false;continue}
if(P.inv<=0&&ov(P.x+3,P.y+3,10,10,o.x,o.y,6,6)){o.on=false;hurt(o.x,o.y);if(mode!=='play')return}
}
}
function updateBlocks(dt){
const bl=cur.blocks;
for(let i=0;i<bl.length;i++){
const b=bl[i];
if(!b.moving)continue;
b.mt+=dt/.15;
if(b.mt>=1){
b.mt=1;b.moving=false;
checkSwitches();
}
b.x=(b.fx+(b.tx-b.fx)*b.mt)*T;
b.y=(b.fy+(b.ty-b.fy)*b.mt)*T;
}
}
function explode(bm){
fxs.push({tx:bm.tx,ty:bm.ty,t:.35});
beep(80,.4,'sawtooth');
shk=3;
burst(bm.tx*T+8,bm.ty*T+8,26,'#ffb300',120);
burst(bm.tx*T+8,bm.ty*T+8,12,'#ffffff',90);
for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
const tx=bm.tx+dx,ty=bm.ty+dy;
if(!inB(tx,ty))continue;
const id=cur.tiles[ty*COLS+tx];
if(id===12){setTile(tx,ty,6);toast('바위가 부서졌다!');shk=5}
else if(id===9||id===11||id===34)breakTile(tx,ty,id);
}
const en=cur.enemies;
for(let i=0;i<en.length;i++){
const e=en[i];
if(e.alive&&Math.abs(e.tx-bm.tx)<=1&&Math.abs(e.ty-bm.ty)<=1)damageEnemy(e,2,bm.tx*T+8,bm.ty*T+8);
}
if(B.active&&B.vis&&Math.abs(B.tx-bm.tx)<=1&&Math.abs(B.ty-bm.ty)<=1)hitBoss(2);
if(Math.abs(P.tx-bm.tx)<=1&&Math.abs(P.ty-bm.ty)<=1)hurt(bm.tx*T+8,bm.ty*T+8+(P.ty===bm.ty&&P.tx===bm.tx?-1:0),2);
}
function updateBombs(dt){
for(let i=bombs.length-1;i>=0;i--){
const bm=bombs[i];
bm.t-=dt;
if(bm.t<=0){
bombs.splice(i,1);
explode(bm);
if(mode!=='play')return;
}
}
}
function updateFx(dt){
for(let i=fxs.length-1;i>=0;i--){
fxs[i].t-=dt;
if(fxs[i].t<=0)fxs.splice(i,1);
}
}
function aiStep(e){
const dx=P.tx-e.tx,dy=P.ty-e.ty;
const rng=e.type==='K'?20:e.type==='k'?7:6,pr=e.type==='K'?.95:e.type==='k'?.75:.6;
let d;
if(Math.abs(dx)+Math.abs(dy)<=rng&&Math.random()<pr)d=Math.abs(dx)>Math.abs(dy)?(dx>0?1:3):(dy>0?2:0);
else d=(Math.random()*4)|0;
const nx=e.tx+DX[d],ny=e.ty+DY[d];
if(free(nx,ny)&&!enemyAt(nx,ny,e)&&!bossOcc(nx,ny)&&!playerOcc(nx,ny)){
e.fx=e.tx;e.fy=e.ty;e.tx=nx;e.ty=ny;e.mt=0;e.moving=true;
e.step=e.type==='b'?.2:e.type==='k'?.42:e.type==='K'?.34:.38;
e.c=e.type==='b'?.05+Math.random()*.2:e.type==='k'?.3+Math.random()*.4:e.type==='K'?.2+Math.random()*.3:.4+Math.random()*.6;
}else e.c=.2;
}
function updateEnemies(dt){
const en=cur.enemies;
for(let i=0;i<en.length;i++){
const e=en[i];
if(!e.alive)continue;
if(e.hit>0)e.hit-=dt;
if(e.cd>0)e.cd-=dt;
if(e.moving){
e.mt+=dt/e.step;
if(e.mt>=1){e.mt=1;e.moving=false}
e.x=(e.fx+(e.tx-e.fx)*e.mt)*T;
e.y=(e.fy+(e.ty-e.fy)*e.mt)*T;
}else if(e.stun>0)e.stun-=dt;
else if(e.atk>0){
e.atk-=dt;
if(!e.dealt&&e.atk<=e.aT*.4){
e.dealt=true;
const ax=e.tx+DX[e.ad],ay=e.ty+DY[e.ad],L=e.type==='K'?2:1;
if(P.inv<=0&&ov(P.x+3,P.y+3,10,10,Math.min(ax,ax+DX[e.ad]*(L-1))*T+2,Math.min(ay,ay+DY[e.ad]*(L-1))*T+2,12+(DX[e.ad]?(L-1)*T:0),12+(DY[e.ad]?(L-1)*T:0))){
hurt(e.x+8,e.y+8,e.type==='K'?2:1);
if(mode!=='play')return;
}
}
if(e.atk<=0){e.atk=0;e.cd=(e.type==='K'?.5:.8)+Math.random()*.4}
}else{
const dx=P.tx-e.tx,dy=P.ty-e.ty,md=Math.abs(dx)+Math.abs(dy);
const reach=md===1||(e.type==='K'&&md===2&&(dx===0||dy===0));
if(e.cd<=0&&reach){
e.ad=dy<0?0:dy>0?2:dx>0?1:3;
e.aT=e.type==='K'?.6:e.type==='b'?.38:.5;
e.atk=e.aT;
e.dealt=false;
beep(e.type==='K'?200:330,.05,'square');
}else{
e.c-=dt;
if(e.c<=0)aiStep(e);
}
}
}
}
