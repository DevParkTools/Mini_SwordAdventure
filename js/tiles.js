function fr(g,c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}
function floorName(bf,x,y){
const h=(((x>>4)*7+(y>>4)*13)&3);
if(bf===0)return h&1?'f0b':'f0a';
if(bf===2)return 'f2_'+h;
if(bf===5)return 'f5_'+(h&1);
if(bf===13)return h===2?'f13_1':'f13_0';
if(bf===29)return 'f29_'+(((x+y)>>4)&1);
return 'f'+bf;
}
function drawTile(g,id,x,y,fl){
const bf=OBJ[id]?fl:(id>=15&&id<=19)?13:id;
if(id===16||id===18||id===19){spr(g,'f'+id,x,y);return}
g.fillStyle=BASEC[bf];
g.fillRect(x,y,T,T);
spr(g,floorName(bf,x,y),x,y);
if(id===7||id===24||id===15||id===17)spr(g,'o'+id,x,y);
}
const caches=[0,1,2].map(()=>{
const c=document.createElement('canvas');
c.width=W*4;
c.height=H*4;
const g=c.getContext('2d');
g.scale(4,4);
return{c:c,g:g,r:null,used:0};
});
let cacheTick=0;
function roomCache(r){
let q=caches[0];
for(let i=0;i<caches.length;i++){
if(caches[i].r===r){q=caches[i];break}
if(caches[i].used<q.used)q=caches[i];
}
if(q.r!==r){q.r=r;r.dirty=true}
q.used=++cacheTick;
if(r.dirty)redraw(r,q.g);
return q.c;
}
function redraw(r,g){
r.an.length=0;
r.wp=null;
for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){
const id=r.tiles[y*COLS+x];
drawTile(g,id,x*T,y*T,r.fl);
if(id===4||id===31||id===32||id===15||id===35)r.an.push(x*T,y*T,id);
}
for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){
const n=TALL[r.tiles[y*COLS+x]];
if(n)spr(g,n,x*T-4,y*T-6);
}
if(DPFx.ok)bakeAO(r,g);
r.dirty=false;
}
const AOW=2.6;
function bakeAO(r,g){
const wall=(x,y)=>x<0||y<0||x>=COLS||y>=ROWS?false:SOLID[r.tiles[y*COLS+x]]===1&&r.tiles[y*COLS+x]!==4;
for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){
if(wall(x,y))continue;
const px=x*T,py=y*T;
if(wall(x,y-1))aoEdge(g,px,py,T,AOW*1.7,0,1,.34);
if(wall(x-1,y))aoEdge(g,px,py,AOW,T,1,0,.24);
if(wall(x+1,y))aoEdge(g,px+T-AOW,py,AOW,T,-1,0,.24);
if(wall(x,y+1))aoEdge(g,px,py+T-AOW*.7,T,AOW*.7,0,-1,.16);
}
}
function aoEdge(g,x,y,w,h,dx,dy,a){
const q=g.createLinearGradient(dx<0?x+w:x,dy<0?y+h:y,dx>0?x+w:x,dy>0?y+h:y);
q.addColorStop(0,'rgba(10,6,30,'+a+')');q.addColorStop(1,'rgba(10,6,30,0)');
g.fillStyle=q;g.fillRect(x,y,w,h);
}
