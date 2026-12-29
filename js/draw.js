function shadow(x,y,w){
ctx.fillStyle='rgba(0,0,0,.3)';
ctx.fillRect(x+((16-w)>>1),y+13,w,3);
}
function drawNpc(x,y,n){
shadow(x,y,12);
spr(ctx,n,x-4,y-6);
}
function drawEnemy(e,ox,oy){
let x=R(e.x+ox),y=R(e.y+oy);
if(e.atk>0){
const off=e.atk>e.aT*.4?-3:(e.type==='K'?15:7);
x+=DX[e.ad]*off;y+=DY[e.ad]*off;
}
const w=e.hit>0;
const f=((gt*(e.type==='b'?14:5)+e.x*.1)|0)&1;
shadow(e.x+ox,e.y+oy,e.type==='b'?8:12);
if(e.type==='b')spr(ctx,BAT[f],x-4,y-6,w);
else if(e.type==='k')spr(ctx,KN[e.moving?(((e.mt*2)|0)&1):0],x-4,y-6,w);
else if(e.type==='K')spr(ctx,KB[e.moving?(((e.mt*2)|0)&1):0],x-8,y-13,w);
else spr(ctx,SLIME[f],x-4,y-6,w);
if(e.atk>0&&e.atk>e.aT*.4){
ctx.fillStyle='#ff1744';ctx.fillRect(x+7,y-7,2,5);ctx.fillRect(x+7,y-1,2,2);
}
if(e.type==='K'&&e.hp<e.max){
ctx.fillStyle='#000';ctx.fillRect(x,y-6,16,4);
ctx.fillStyle='#b71c1c';ctx.fillRect(x+1,y-5,14,2);
ctx.fillStyle='#ef5350';ctx.fillRect(x+1,y-5,(14*e.hp/e.max)|0,2);
}
}
function drawEntities(r,ox,oy,ents){
if(r===rooms.house&&flags.asleep){
const bx=ox+2*T,by=oy+2*T;
spr(ctx,'sleep',bx,by);
const zy=((gt*3)|0)%3;
ctx.drawImage(atlas,GL_Z*7,0,7,9,bx+32,by-4-zy*3,7,9);
}
const bl=r.blocks;
for(let i=0;i<bl.length;i++){
const b=bl[i],bx=R(ox+b.x),by=R(oy+b.y);
shadow(bx,by,15);
spr(ctx,'block',bx-4,by-6);
}
const pk=r.pickups;
for(let i=0;i<pk.length;i++){
const q=pk[i],bob=((Math.sin(gt*6+i)*1.5)|0),px=ox+q.tx*T,py=oy+q.ty*T+bob;
ctx.fillStyle='rgba(0,0,0,.25)';ctx.fillRect(px+4,oy+q.ty*T+13,8,2);
if(q.type==='coin')sprSize('s_gem',px+2,py+1,12);
else sprSize('s_h_full',px+2,py+2,12);
}
const n=r.npcs;
for(let i=0;i<n.length;i++)drawNpc(ox+n[i].tx*T,oy+n[i].ty*T,n[i].s);
if(ents!==false){
const en=r.enemies;
for(let i=0;i<en.length;i++)if(en[i].alive)drawEnemy(en[i],ox,oy);
}
}
function drawItemIcon(k,cx,cy){
sprSize(ITEMS[k]||'h_full',cx-12,cy-12,24);
}
function drawPlayer(x,y){
if(mode==='over'){drawFallen(x,y);return}
if(P.inv>0&&((gt*20)|0)%2===0&&mode==='play')return;
const posing=ig!==null;
const d=posing?2:P.att>0?P.ad:P.dir,a=P.moving?(((P.mt*2)|0)^P.anim):0;
const tired=S.hp>0&&S.hp<4&&!posing,hy=tired?1+(((gt*5)|0)&1):0,by=tired?1:0;
shadow(x,y,12);
spr(ctx,posing?'ppose':tired&&!P.moving?PTIRED[d]:PSPR[d][P.moving?(a?1:2):0],x-4,y-6+hy-by);
if(tired){ctx.fillStyle='#81d4fa';ctx.fillRect(x+13,y+2+(((gt*6)|0)%3)*2,1,2)}
if(!(P.att>0))bladeRib.clear();
if(P.att>0&&!posing){
const cx=x+8,cy=y+9,base=P.ad===0?-1.5708:P.ad===1?0:P.ad===2?1.5708:3.1416;
const q=1-P.att/.24,an=base+(q*2-1)*1.15;
if(DPFx.ok){
bladeRib.push(cx+Math.cos(an)*12,cy+Math.sin(an)*12);
bladeRib.draw(ctx,7,flags.sword2?'#ffe082':'#ffffff',.8);
}else for(let k=3;k>=1;k--){
const a2=an-(q*2-1>=0?1:-1)*.22*k,rr=11;
ctx.fillStyle='rgba(255,255,255,'+(.5-k*.12)+')';
ctx.fillRect(R(cx+Math.cos(a2)*rr),R(cy+Math.sin(a2)*rr),2,2);
ctx.fillRect(R(cx+Math.cos(a2)*(rr-3)),R(cy+Math.sin(a2)*(rr-3)),2,2);
}
sprRot(flags.sword2?'blade2':'blade',cx,cy,an);
}
if(posing){
const k=Math.min(1,ig.t/.5),iy=y-4-k*9,ix=x+8;
for(let i=0;i<8;i++){
const an=gt*2.2+i*.785,rr=11+((gt*8+i)|0)%3*2;
ctx.fillStyle=i&1?'#fff59d':'#ffffff';
ctx.fillRect(R(ix+Math.cos(an)*rr),R(iy+Math.sin(an)*rr),2,2);
}
drawItemIcon(ig.k,ix,R(iy));
}
}
function drawFallen(x,y){
const t=2.4-overT;
shadow(x,y,14);
spr(ctx,'pfall',x-4,y-6);
for(let i=0;i<3;i++){
const an=t*5+i*2.09;
ctx.fillStyle='#ffee58';
ctx.fillRect(R(x+13+Math.cos(an)*6),R(y+3+Math.sin(an)*2),2,2);
}
}
function drawCursor(){
const x=(P.tx+DX[P.dir])*T,y=(P.ty+DY[P.dir])*T;
if(x<0||y<0||x>=W||y>=H)return;
ctx.fillStyle='rgba(255,235,59,.85)';
ctx.fillRect(x,y,4,1);ctx.fillRect(x,y,1,4);
ctx.fillRect(x+12,y,4,1);ctx.fillRect(x+15,y,1,4);
ctx.fillRect(x,y+15,4,1);ctx.fillRect(x,y+12,1,4);
ctx.fillRect(x+12,y+15,4,1);ctx.fillRect(x+15,y+12,1,4);
}
function drawBoss(){
if(!(B.active||B.dying)||!B.vis)return;
const fl=B.flash>0||B.dying;
const jx=fl?((Math.random()*5)|0)-2:0,jy=fl?((Math.random()*3)|0)-1:0;
const x=B.tx*T+jx,y=B.ty*T+Math.round(Math.sin(gt*4)*1.5)+jy;
if(B.state===BS_CAST&&B.active){
ctx.fillStyle='rgba(255,23,68,.25)';
const cx=x+5,cy=y+5;
if(B.aim===0)ctx.fillRect(cx,0,6,cy);
else if(B.aim===2)ctx.fillRect(cx,cy,6,H-cy);
else if(B.aim===1)ctx.fillRect(cx,cy,W-cx,6);
else ctx.fillRect(0,cy,cx,6);
}
shadow(B.tx*T,B.ty*T+4,14);
const w=fl&&(((gt*30)|0)&1)===0;
spr(ctx,BOSS[B.hp<=6?1:0][((gt*6)|0)&1],x-8,y-12,w);
}
function drawBossBar(){
if(!B.active&&!B.dying)return;
const w=120,x=(W-w)>>1,y=H-12;
ctx.fillStyle='#000';ctx.fillRect(x-2,y-2,w+4,8);
ctx.fillStyle='#4a1030';ctx.fillRect(x,y,w,4);
const fw=Math.max(0,(w*B.hp/B.max)|0);
ctx.fillStyle='#e040fb';ctx.fillRect(x,y,fw,4);
ctx.fillStyle='#f8bbd0';ctx.fillRect(x,y,fw,1);
if(B.flash>0){ctx.fillStyle='#fff';ctx.fillRect(x,y,fw,4)}
}
function drawArrows(){
for(let i=0;i<ARR.length;i++){
const a=ARR[i];
if(!a.on)continue;
sprRot('arrow',R(a.x),R(a.y),(a.d-1)*1.5708);
}
}
function drawOrbs(){
for(let i=0;i<ORBS.length;i++){
const o=ORBS[i];
if(!o.on)continue;
spr(ctx,'orb',R(o.x)-5,R(o.y)-5);
}
}
function drawBombs(){
for(let i=0;i<bombs.length;i++){
const bm=bombs[i],x=bm.tx*T,y=bm.ty*T,hot=bm.t<.5&&((gt*16)|0)%2===0;
shadow(x,y,10);
spr(ctx,BOMB[hot?1:0],x-4,y-6);
}
for(let i=0;i<fxs.length;i++){
const f=fxs[i],k=1-f.t/.35;
spr(ctx,BOOM[Math.max(0,Math.min(3,(k*4)|0))],f.tx*T-16,f.ty*T-16);
}
}
function drawParts(){
for(let i=0;i<PARTS.length;i++){
const p=PARTS[i];
if(!p.on)continue;
ctx.globalAlpha=Math.min(1,p.t/p.m*1.6);
ctx.fillStyle=p.c;
ctx.fillRect(R(p.x),R(p.y),p.s,p.s);
}
ctx.globalAlpha=1;
}
function drawNum(n,d,x,y){
for(let i=d-1;i>=0;i--){
const k=n%10;
n=(n-k)/10;
ctx.drawImage(atlas,k*7,0,7,9,x+i*6,y,7,9);
}
}
function drawIcon(i,x,y){sprSize(ICONS[i],x,y,12)}
function drawHud(){
ctx.fillStyle='rgba(0,0,0,.55)';
ctx.fillRect(2,2,hasBow?130:108,15);
drawIcon(0,4,3);drawNum(S.coins,3,17,5);
drawIcon(1,38,3);drawNum(S.bombs,2,51,5);
drawIcon(2,66,3);drawNum(S.keys,1,78,5);
drawIcon(3,88,3);drawNum(S.potions,1,100,5);
if(hasBow){
sprSize('s_bow',108,3,12);
drawNum(S.arrows,2,122,5);
}
ctx.fillStyle='rgba(0,0,0,.55)';
ctx.fillRect(144,2,88,23);
ctx.drawImage(atlas,GL_L*7,0,7,9,176,3,7,9);
ctx.drawImage(atlas,GL_I*7,0,7,9,182,3,7,9);
ctx.drawImage(atlas,GL_F*7,0,7,9,188,3,7,9);
ctx.drawImage(atlas,GL_E*7,0,7,9,194,3,7,9);
const n=S.max>>1,low=S.hp>0&&S.hp<4,last=low?((S.hp+1)>>1)-1:-1;
for(let i=0;i<n;i++){
if(i===last)continue;
const u=S.hp-i*2;
drawIcon(u>=2?4:u===1?6:5,146+i*10,12);
}
if(last>=0){
const u=S.hp-last*2,ic=u>=2?4:6,k=beatK(lowT>0?1-lowT/LOWP:0),sz=12+2*Math.round(k*2),o=(sz-12)>>1;
sprSize(ICONS[ic],146+last*10-o,12-o,sz);
}
drawBossBar();
}
function covered(r,tx,ty){
const b=r.blocks;
for(let i=0;i<b.length;i++)if(b[i].tx===tx&&b[i].ty===ty)return true;
return false;
}
const flowW=new DPFx.Water('#ffffff',.55,.5),bladeRib=new DPFx.Ribbon(12);
function drawFlow(r,ox,oy){
const a=r.an;
if(!r.wp){
r.wp=new Path2D();r.wn=0;
for(let i=0;i<a.length;i+=3)if(a[i+2]===4){r.wp.rect(a[i],a[i+1],T,T);r.wn++}
}
if(!r.wn)return;
ctx.save();ctx.translate(ox,oy);
ctx.fillStyle=flowW.pattern(ctx,gt);
ctx.fill(r.wp);
ctx.restore();
}
function drawAnim(r,ox,oy){
const a=r.an;
if(DPFx.ok)drawFlow(r,ox,oy);
for(let i=0;i<a.length;i+=3){
const x=a[i]+ox,y=a[i+1]+oy,id=a[i+2];
if(x<-T||y<-T||x>W||y>H)continue;
if(id===4){
if(DPFx.ok)continue;
const ph=((gt*3+a[i]*.37+a[i+1]*.21)|0)&3;
ctx.fillStyle='rgba(255,255,255,.7)';
if(ph===0)ctx.fillRect(x+3,y+5,3,1);
else if(ph===1)ctx.fillRect(x+9,y+10,3,1);
else if(ph===2)ctx.fillRect(x+11,y+3,2,1);
}else if(id===31){
const f=((gt*12+a[i])|0)&3;
ctx.fillStyle='rgba(255,170,60,.10)';
ctx.beginPath();ctx.arc(x+8,y+7,18,0,6.2832);ctx.fill();
spr(ctx,FLAME[f],x,y-2);
}else if(id===32){
const f=((gt*8)|0)&3;
ctx.fillStyle='#e1f5fe';ctx.fillRect(x+7,y+2+f,2,2);ctx.fillRect(x+5+f,y+6,1,1);ctx.fillRect(x+10-f,y+7,1,1);
}else if(id===35&&!r.solved){
if(((gt*4+a[i]*.1)|0)&1){ctx.fillStyle='#ffffff';ctx.fillRect(x+7,y+4,2,2);ctx.fillRect(x+3,y+7,1,1);ctx.fillRect(x+12,y+3,1,1)}
}else if(id===15&&!r.solved&&!covered(r,a[i]/T,a[i+1]/T)){
if(Math.sin(gt*5)>0){
ctx.fillStyle='#e8eaf6';
ctx.fillRect(x+1,y+1,4,1);ctx.fillRect(x+1,y+1,1,4);
ctx.fillRect(x+11,y+1,4,1);ctx.fillRect(x+14,y+1,1,4);
ctx.fillRect(x+1,y+14,4,1);ctx.fillRect(x+1,y+11,1,4);
ctx.fillRect(x+11,y+14,4,1);ctx.fillRect(x+14,y+11,1,4);
}
}
}
}
function drawRoom(r,ox,oy,ents){
ox=R(ox);oy=R(oy);
ctx.drawImage(roomCache(r),ox,oy,W,H);
drawAnim(r,ox,oy);
drawEntities(r,ox,oy,ents);
if(opt.grid)ctx.drawImage(gridCv,ox,oy,W,H);
}
function drawLabels(r,ox,oy){
const L=r.labels;
if(!L.length)return;
const s=cv.width/W;
dctx.font='bold '+(7*s)+'px sans-serif';
dctx.textAlign='center';
dctx.textBaseline='middle';
for(let i=0;i<L.length;i++){
const l=L[i],w=(l.t.length*8+6)*s,cx=(l.x+ox)*s,cy=(l.y+oy)*s;
dctx.fillStyle='rgba(0,0,0,.6)';
dctx.fillRect(cx-w/2-s,cy-5.5*s,w+2*s,11*s);
dctx.fillStyle=l.c;
dctx.fillRect(cx-w/2,cy-4.5*s,w,9*s);
dctx.fillStyle='rgba(255,255,255,.35)';
dctx.fillRect(cx-w/2,cy-4.5*s,w,s);
dctx.fillStyle='#fff';
dctx.fillText(l.t,cx,cy+.5*s);
}
}
function buildTitleStars(){
let sd=7;
titleStars=[];
for(let i=0;i<48;i++){
sd=(sd*1103515245+12345)&0x7fffffff;const x=sd%W;
sd=(sd*1103515245+12345)&0x7fffffff;const y=sd%96;
sd=(sd*1103515245+12345)&0x7fffffff;const ph=(sd%628)/100;
titleStars.push([x,y,ph,i%9===0?1:0]);
}
}
function drawTitle(){
if(!titleStars)buildTitleStars();
const t=titleT;
ctx.drawImage(titleImg,0,0,W,H);
for(let i=0;i<14;i++){
const x=(i*47+t*(14+i%4*5))%272-8,y=(i*31+t*(9+i%3*4))%150+4;
ctx.fillStyle=i&1?'#ff9ab4':'#ffc4d2';
ctx.beginPath();ctx.ellipse(x,y,2.2,1.2,t*1.5+i,0,6.2832);ctx.fill();
}
dctx.imageSmoothingEnabled=true;
dctx.drawImage(bcv,0,0,cv.width,cv.height);
const s=cv.width/W;
dctx.textAlign='center';
dctx.textBaseline='middle';
dctx.lineJoin='round';
const by=Math.sin(t*1.6)*1.5;
dctx.font='900 '+(30*s)+'px "Black Han Sans","Noto Sans KR","Malgun Gothic",sans-serif';
dctx.strokeStyle='#23202e';
dctx.lineWidth=7*s;
dctx.strokeText('세자 저하가',100*s,(27+by)*s);
dctx.fillStyle='#fff';
dctx.fillText('세자 저하가',100*s,(27+by)*s);
dctx.font='900 '+(38*s)+'px "Black Han Sans","Noto Sans KR","Malgun Gothic",sans-serif';
dctx.lineWidth=8*s;
dctx.strokeText('가출하셨다',108*s,(62+by)*s);
dctx.fillStyle='#e5443c';
dctx.fillText('가출하셨다',108*s,(62+by)*s);
dctx.font='900 '+(11*s)+'px "Noto Sans KR","Malgun Gothic",sans-serif';
dctx.fillStyle='#23202e';
dctx.fillRect(84*s,197*s,88*s,21*s);
dctx.fillStyle='#ffd23c';
dctx.fillRect(86*s,199*s,84*s,17*s);
dctx.fillStyle='#23202e';
dctx.fillText(titleBack==='intro'?'찾으러 가기':'이어서 찾기',128*s,208*s);
if(t<.6){dctx.fillStyle='rgba(0,0,0,'+(1-t/.6)+')';dctx.fillRect(0,0,cv.width,cv.height)}
}
function startFromTitle(){
tapStart=false;
mode=titleBack;
document.body.classList.remove('title');
if(titleBack==='intro')introT=introMax;
beep(659,.08);beep(988,.14,'sine',.08);
if(titleToast)toast(titleToast);
}
function render(){
if(mode==='title'){drawTitle();return}
ctx.fillStyle='#000';
ctx.fillRect(0,0,W,H);
let sx=0,sy=0;
if(shk>0){sx=((Math.random()*2-1)*shk)|0;sy=((Math.random()*2-1)*shk)|0}
ctx.save();
ctx.translate(sx,sy);
if(mode==='slide'){
const d=sl.d,t=sl.t,cx=DX[d]*W*t,cy=DY[d]*H*t;
drawRoom(sl.from,-cx,-cy);
drawRoom(sl.to,DX[d]*W-cx,DY[d]*H-cy,false);
drawPlayer(R(sl.px+(sl.tx*T+DX[d]*W-sl.px)*t-cx),R(sl.py+(sl.ty*T+DY[d]*H-sl.py)*t-cy));
}else{
drawRoom(cur,0,0);
drawBombs();
drawBoss();
drawOrbs();
drawArrows();
if(mode==='cine'){
const k=cine.t/cine.m,r=(1-k)*70;
ctx.fillStyle='rgba(0,0,0,'+Math.min(.45,(1-k)*2)*1+')';ctx.fillRect(0,0,W,H);
ctx.strokeStyle=cine.col;ctx.lineWidth=2;ctx.globalAlpha=Math.min(1,k*2);ctx.strokeRect(R(cine.x-r/2),R(cine.y-r/2),R(r),R(r));ctx.globalAlpha=1;
ctx.fillStyle=cine.col;ctx.globalAlpha=Math.max(0,k-.6)*.8;ctx.fillRect(R(cine.x-8),0,16,H);ctx.globalAlpha=1;
}
if(ig){ctx.fillStyle='rgba(0,0,0,'+Math.min(.5,ig.t*1.2)+')';ctx.fillRect(0,0,W,H)}
if(!flags.asleep){
if(Duel.on)drawFoe();
drawPlayer(R(P.x),R(P.y));
if(Duel.on)drawPrince();
if(opt.grid&&mode==='play'&&!P.moving)drawCursor();
}
drawParts();
}
ctx.restore();
if(cur.kind==='out'&&!flags.dawn){ctx.fillStyle='rgba(20,24,90,.2)';ctx.fillRect(0,0,W,H)}
else if(cur.kind==='dun'){ctx.fillStyle='rgba(0,0,20,.18)';ctx.fillRect(0,0,W,H)}
if(B.flash>.12)DPFx.blur(ctx,(B.tx*T+8)*4,(B.ty*T+8)*4,(B.flash-.12)*.35);
if(B.flash>.22){ctx.fillStyle='rgba(255,255,255,.4)';ctx.fillRect(0,0,W,H)}
if(mode==='fade'){
ctx.fillStyle='rgba(0,0,0,'+(fd.ph===0?fd.t:1-fd.t)+')';
ctx.fillRect(0,0,W,H);
}
if(mode==='intro'){
ctx.fillStyle='rgba(0,0,0,'+Math.max(0,Math.min(1,introT/introMax))+')';
ctx.fillRect(0,0,W,H);
}
if(mode==='over'){
ctx.fillStyle='rgba(0,0,0,'+Math.max(0,Math.min(1,(2.4-overT-.6)/1.4))+')';
ctx.fillRect(0,0,W,H);
}
if(!Duel.on)drawHud();
dctx.imageSmoothingEnabled=true;
dctx.drawImage(bcv,0,0,cv.width,cv.height);
if(mode==='slide'){
const d=sl.d,t=sl.t,cx=DX[d]*W*t,cy=DY[d]*H*t;
drawLabels(sl.from,-cx,-cy);
drawLabels(sl.to,DX[d]*W-cx,DY[d]*H-cy);
}else if(mode!=='fade'&&mode!=='intro'&&mode!=='over')drawLabels(cur,0,0);
}
