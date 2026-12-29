function getDir(){
if(Duel.on&&qStun>0)return -1;
if(lastDir>=0&&held[lastDir])return lastDir;
for(let i=0;i<4;i++)if(held[i])return i;
return -1;
}
function updatePlayer(dt){
if(P.inv>0)P.inv-=dt;
if(lockCd>0)lockCd-=dt;
if(P.att>0){
P.att-=dt;
if(P.att>.1)swordHit();
}
if(P.moving){
P.mt+=dt/P.step;
if(P.mt>=1){P.mt=1;P.moving=false;P.anim^=1}
P.x=(P.fx+(P.tx-P.fx)*P.mt)*T;
P.y=(P.fy+(P.ty-P.fy)*P.mt)*T;
if(!P.moving){arrive();if(mode!=='play')return}
}
if(!P.moving){
if(!Duel.on){
if(actB)interact();
else if(actC)placeBomb();
else if(actD)usePotion();
}
if(mode!=='play')return;
collectPickups();
}
if(actA&&flags.sword&&P.att<=0)swordAttack();
if(actE&&hasBow)fireArrow();
if(mode!=='play')return;
if(!P.moving){
const d=getDir();
if(d>=0){
P.bump=null;
tryMove(d);
if(mode!=='play')return;
if(P.bump){P.pushT+=dt;if(P.pushT>=.25){doPush(P.bump,d);P.pushT=0}}
else P.pushT=0;
}else P.pushT=0;
}
}
const INTRO=['(...이른 새벽, 동궁전이 발칵 뒤집혔다.)','"세자 저하가... 이불 속에 베개만 넣어 두고 사라지셨사옵니다!"','비번이던 김 내관은 이불 속에서 눈을 번쩍 떴다.','(전하께서 아시기 전에 찾아야 한다. 안 그러면 내 목이 가출한다!)',COARSE?'(탁자 위의 쪽지와 방 안의 상자를 살펴보자. 오른쪽 버튼: 조사 · 공격 · 폭죽 · 약. 톱니바퀴는 설정)':'(탁자 위의 쪽지와 방 안의 상자를 살펴보자. X 조사 · Z 공격 · C 폭죽 · V 탕약 · Esc 설정)'];
function wake(){flags.asleep=false;P.dir=2}
function updateLow(dt){
if(S.hp>0&&S.hp<4){
lowT-=dt;
if(lowT<=0){lowT+=LOWP;beep(988,.07);lowT2=.16}
if(lowT2>0){lowT2-=dt;if(lowT2<=0)beep(740,.07)}
}else{lowT=0;lowT2=0}
}
function beatK(p){
if(p<.15)return Math.sin(p/.15*Math.PI);
if(p>=.2&&p<.35)return Math.sin((p-.2)/.15*Math.PI)*.7;
return 0;
}
function update(dt){
if(toastT>0){toastT-=dt;if(toastT<=0)toastEl.style.display='none'}
if(mode==='paused')return;
if(Duel.on){
if(shk>0){shk-=dt*14;if(shk<0)shk=0}
updateParts(dt);
updateMusic();
if(Duel.live)updatePlayer(dt);
stepDuel(dt);
return;
}
if(mode==='title'){
titleT+=dt;
if(Duel.menu){tapStart=false;return}
if(titleT>.5&&(actA||actB||actC||actD||actE||tapStart))startFromTitle();
return;
}
if(shk>0){shk-=dt*14;if(shk<0)shk=0}
updateParts(dt);
updateMusic();
if(mode==='intro'){introT-=dt;if(introT<=0)say(introLines||INTRO,wake);return}
if(mode==='end'){if(actB)location.reload();return}
if(mode==='slide'){
sl.t+=dt/.5;
if(sl.t>=1){enterRoom(sl.to,sl.tx,sl.ty,P.dir);mode='play';afterEnter()}
return;
}
if(mode==='fade'){
fd.t+=dt/.18;
if(fd.ph===0){
if(fd.t>=1){enterRoom(rooms[fd.e.to],fd.e.tx,fd.e.ty,fd.e.dir);fd.ph=1;fd.t=0}
}else if(fd.t>=1){
mode='play';
afterEnter();
}
return;
}
if(mode==='over'){overT-=dt;if(overT<=0)respawn();return}
if(mode==='cine'){
cine.t-=dt;cine.rt-=dt;
if(cine.rt<=0){cine.rt=.12;burst(cine.x+(Math.random()-.5)*24,cine.y+(Math.random()-.5)*16,4,cine.col,70);beep(60+Math.random()*50,.08,'sawtooth',0,.02)}
if(shk<1.6)shk=1.6;
if(cine.t<=0)mode='play';
return;
}
if(mode==='item'){
ig.t+=dt;
if(ig.t>=2.1&&!ig.sayd){
ig.sayd=true;
const cb=ig.cb;
say(ig.lns,()=>{ig=null;if(cb)cb();saveRun()});
}
return;
}
if(mode==='bdie'){
B.dt-=dt;B.rx-=dt;
if(B.rx<=0){
B.rx=.07;
burst(B.tx*T+2+Math.random()*12,B.ty*T+2+Math.random()*12,6,Math.random()<.5?'#e040fb':'#ffffff',90);
beep(90+Math.random()*120,.06,'sawtooth');
}
if(shk<2)shk=2;
if(B.dt<=0)endBossDie();
return;
}
if(mode==='dialog'){
if(actA||actB){if(typeDone)nextLine();else finishType()}
else updateType(dt);
return;
}
if(mode==='menu'){
if(tapUp){menuIdx=(menuIdx+menuItems.length-1)%menuItems.length;renderMenu()}
if(tapDown){menuIdx=(menuIdx+1)%menuItems.length;renderMenu()}
if(actA||actB){
const it=menuItems[menuIdx];
if(it.fn)it.fn();else closeMenu();
}
return;
}
if(hs>0){hs-=dt;return}
tPlay+=dt;
updateLow(dt);
updatePlayer(dt);if(mode!=='play')return;
updateEnemies(dt);if(mode!=='play')return;
updateBlocks(dt);
updateBombs(dt);if(mode!=='play')return;
updateBoss(dt);
updateOrbs(dt);if(mode!=='play')return;
updateArrows(dt);if(mode!=='play')return;
updateFx(dt);
}
