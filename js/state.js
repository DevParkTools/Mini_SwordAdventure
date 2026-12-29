const S={hp:8,max:8,coins:0,bombs:0,potions:0,keys:0,arrows:0};
const save={coins:0,clears:0,bow:false,arrows:0};
try{
const raw=localStorage.getItem('zs_save');
if(raw){const o=JSON.parse(raw);save.coins=Math.max(0,Math.min(999,o.coins|0));save.clears=Math.max(0,o.clears|0);save.bow=!!o.bow;save.arrows=Math.max(0,Math.min(30,o.arrows|0))}
}catch(e){}
let hasBow=save.bow;
S.coins=save.coins;S.arrows=save.arrows;
function saveGame(){
save.coins=S.coins;save.bow=hasBow;save.arrows=S.arrows;
try{localStorage.setItem('zs_save',JSON.stringify(save))}catch(e){}
}
const ARR=[];
for(let i=0;i<6;i++)ARR.push({on:false,x:0,y:0,vx:0,vy:0,d:0});
let arrCd=0;
const flags={sword2:false,witch:false,asleep:true,sword:false,met:false,bought:false,gate:false,bossFight:false,bossSeen:false,bossDead:false,dawn:false,knight:false,hermit:false};
const P={tx:4,ty:3,fx:4,fy:3,x:64,y:48,dir:2,mt:1,moving:false,step:.15,att:0,ad:2,inv:0,pushT:0,anim:0,bump:null};
const B={active:false,dying:false,dt:0,hp:12,max:12,tx:7,ty:3,state:0,t:0,hit:0,vis:false,sum:false,aim:0,rx:0,ry:0,flash:0};
const BS_WAIT=0,BS_CAST=1,BS_VULN=2,BS_TELE=3,BS_HIT=4;
const ORBS=[];
for(let i=0;i<8;i++)ORBS.push({on:false,x:0,y:0,vx:0,vy:0});
const bombs=[],fxs=[];
const sl={d:0,t:0,from:null,to:null,px:0,py:0,tx:0,ty:0};
const fd={t:0,ph:0,e:null};
const held=[0,0,0,0];
let lastDir=-1,actA=false,actB=false,actC=false,actD=false,actE=false,tapUp=false,tapDown=false;
let cur=rooms.house,mode='intro',lines=null,li=0,after=null,overT=0,toastT=0,lockCd=0,gt=0,tPlay=0,introT=1.6,introMax=1.6,introLines=null,prevMode='play',armed=false,titleBack='intro',titleT=0,titleToast='',tapStart=false,titleStars=null;
let ig=null,hs=0,shk=0,deaths=0;
const cine={t:0,m:1,x:0,y:0,rt:0,col:'#ffd54f'};
const PARTS=[];
for(let i=0;i<64;i++)PARTS.push({on:false,x:0,y:0,vx:0,vy:0,t:0,m:1,c:'#fff',s:2});
let menuItems=null,menuIdx=0;
let typeS='',typeI=0,typeN=0,typeDone=true,lowT=0,lowT2=0;
