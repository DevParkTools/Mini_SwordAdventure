const T=16,COLS=16,ROWS=14,W=256,H=224;
const R=Math.round;
const cv=document.getElementById('c');
const dctx=cv.getContext('2d');
const bcv=document.createElement('canvas');
bcv.width=W*4;
bcv.height=H*4;
const ctx=bcv.getContext('2d');
ctx.scale(4,4);
const artImg=new Image(),titleImg=new Image(),artWhite=document.createElement('canvas');
const PSPR=[0,1,2,3].map(d=>['p'+d+'_0','p'+d+'_1','p'+d+'_2']),PTIRED=['ptired0','ptired1','ptired2','ptired3'];
const BAT=['bat0','bat1'],SLIME=['slime0','slime1'],KN=['k0','k1'],KB=['K0','K1'];
const BOSS=[['boss00','boss10'],['boss01','boss11']],BOMB=['bomb0','bomb1'],BOOM=['boom0','boom1','boom2','boom3'],FLAME=['flame0','flame1','flame2','flame3'];
const ICONS=['s_gem','s_bomb','s_key','s_potion','s_h_full','s_h_empty','s_h_half'];
const ITEMS={sword:'i_sword',sword2:'i_sword2',bomb:'i_bomb',bombs:'i_bomb',bow:'i_bow',key:'i_key',gems:'i_gem',potion:'i_potion'};
const TALL={3:'o3',8:'o8',9:'o9',10:'o10',11:'o11',12:'o12',20:'o20',21:'o21',22:'o22',23:'o23',30:'o30',32:'o32',34:'o34',35:'o35'};
function spr(g,n,x,y,white){
const q=ART[n];
if(q)g.drawImage(white?artWhite:artImg,q[0]*4,q[1]*4,q[2]*4,q[3]*4,x,y,q[2],q[3]);
}
function sprSize(n,x,y,s){
const q=ART[n];
ctx.drawImage(artImg,q[0]*4,q[1]*4,q[2]*4,q[3]*4,x,y,s,s);
}
function sprRot(n,x,y,an){
const q=ART[n],w=q[2],h=q[3];
ctx.save();
ctx.translate(x,y);
ctx.rotate(an);
ctx.drawImage(artImg,q[0]*4,q[1]*4,q[2]*4,q[3]*4,-w/2,-h/2,w,h);
ctx.restore();
}
const mv=document.getElementById('mv');
const mh=document.getElementById('mh');
const bFS=document.getElementById('bFS');
const stage=document.getElementById('stage');
const wrap=document.getElementById('wrap');
const msgEl=document.getElementById('msg');
const toastEl=document.getElementById('toast');
const gearEl=document.getElementById('gear');
const settingsEl=document.getElementById('settings');
const endEl=document.getElementById('end');
const endText=document.getElementById('endText');
const bRestart=document.getElementById('bRestart');
const bGrid=document.getElementById('bGrid');
const bSnd=document.getElementById('bSnd');
const bBgm=document.getElementById('bBgm');
const actsEl=document.getElementById('acts');
const bWipe=document.getElementById('bWipe');
let armedW=false;
const volEl=document.getElementById('vol');
const volVal=document.getElementById('volVal');
const bClose=document.getElementById('bClose');
const DX=[0,1,0,-1],DY=[-1,0,1,0],EDGE=['up','right','down','left'];
const CH={'.':0,'#':1,'g':2,'t':3,'w':4,'p':5,',':5,'d':6,'b':7,'B':24,'c':8,'o':9,'u':11,'x':12,'_':13,'%':14,'s':15,'G':16,'L':18,'T':20,'i':21,'n':22,'k':23,'S':19,'R':25,'W':26,'Y':27,'Z':28,'f':29,'C':30,'q':31,'F':32,'r':33,'h':34,'j':35};
const SOLID=new Uint8Array([0,1,0,1,1,0,0,1,1,1,1,1,1,0,1,0,1,0,1,1,1,1,1,1,1,1,1,1,1,0,1,1,1,0,0,1]);
const OBJ=new Uint8Array(36);
[7,8,9,10,11,12,20,21,22,23,24,30,32,34,35].forEach(i=>{OBJ[i]=1});
const BASEC=[];
BASEC[0]='#c9a66b';BASEC[1]='#5b4636';BASEC[2]='#4caf50';BASEC[3]='#4caf50';BASEC[4]='#1976d2';BASEC[5]='#d7b377';BASEC[6]='#2b1b12';BASEC[13]='#3c3f58';BASEC[14]='#1f2133';BASEC[25]='#4a5070';BASEC[26]='#e6d5ae';BASEC[27]='#2e86ab';BASEC[28]='#7a5a3a';BASEC[29]='#e8dcc0';BASEC[31]='#1f2133';BASEC[33]='#8e2b3a';
let SC=1,DPR=1;
const opt={grid:false,snd:true,bgm:true,vol:70};
try{
const g0=localStorage.getItem('zs_grid'),s0=localStorage.getItem('zs_snd');
if(g0!==null)opt.grid=g0==='1';
if(s0!==null)opt.snd=s0==='1';
const b0=localStorage.getItem('zs_bgm');
if(b0!==null)opt.bgm=b0==='1';
const v0=parseInt(localStorage.getItem('zs_vol'),10);
if(v0>=0&&v0<=100)opt.vol=v0;
}catch(e){}
function saveOpt(){
try{localStorage.setItem('zs_grid',opt.grid?'1':'0');localStorage.setItem('zs_snd',opt.snd?'1':'0');localStorage.setItem('zs_bgm',opt.bgm?'1':'0');localStorage.setItem('zs_vol',String(opt.vol))}catch(e){}
}
const COARSE=!!(window.matchMedia&&window.matchMedia('(pointer:coarse)').matches);
function fit(){
DPR=window.devicePixelRatio||1;
const aw=stage.clientWidth,ah=stage.clientHeight;
let s=Math.min(aw*DPR/W,ah*DPR/H);
s=Math.max(1,s);
const pw=Math.max(1,Math.floor(W*s)),ph=Math.max(1,Math.floor(H*s));
cv.width=pw;
cv.height=ph;
const cw=pw/DPR,ch=ph/DPR;
wrap.style.width=cw+'px';
wrap.style.height=ch+'px';
wrap.style.left=(Math.max(0,Math.floor((aw-cw)*DPR/2))/DPR)+'px';
wrap.style.top=(Math.max(0,Math.floor((ah-ch)*DPR/2))/DPR)+'px';
wrap.style.setProperty('--u',(pw/W/DPR)+'px');
}
