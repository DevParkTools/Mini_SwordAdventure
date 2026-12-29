const GLY={'0':[14,17,19,21,25,17,14],'1':[4,12,4,4,4,4,14],'2':[14,17,1,2,4,8,31],'3':[31,2,4,2,1,17,14],'4':[2,6,10,18,31,2,2],'5':[31,16,30,1,1,17,14],'6':[6,8,16,30,17,17,14],'7':[31,1,2,4,8,8,8],'8':[14,17,17,14,17,17,14],'9':[14,17,17,15,1,2,12],'L':[16,16,16,16,16,16,31],'I':[14,4,4,4,4,4,14],'F':[31,16,16,30,16,16,16],'E':[31,16,16,30,16,16,31],'Z':[31,1,2,4,8,16,31]};
const GK='0123456789LIFEZ';
const GL_L=10,GL_I=11,GL_F=12,GL_E=13,GL_Z=14;
const atlas=document.createElement('canvas');
atlas.width=GK.length*7;
atlas.height=9;
const gridCv=document.createElement('canvas');
gridCv.width=W;
gridCv.height=H;
(function(){
const a=atlas.getContext('2d');
for(let i=0;i<GK.length;i++){
const g=GLY[GK[i]];
a.fillStyle='#000';
for(let r=0;r<7;r++)for(let c=0;c<5;c++)if(g[r]&(16>>c))a.fillRect(i*7+c+1,r+1,1,1);
a.fillStyle='#fff';
for(let r=0;r<7;r++)for(let c=0;c<5;c++)if(g[r]&(16>>c))a.fillRect(i*7+c,r,1,1);
}
const gg=gridCv.getContext('2d');
for(let x=0;x<COLS;x++){
gg.fillStyle='rgba(0,0,0,.26)';gg.fillRect(x*T,0,1,H);
gg.fillStyle='rgba(255,255,255,.11)';gg.fillRect(x*T+1,0,1,H);
}
for(let y=0;y<ROWS;y++){
gg.fillStyle='rgba(0,0,0,.26)';gg.fillRect(0,y*T,W,1);
gg.fillStyle='rgba(255,255,255,.11)';gg.fillRect(0,y*T+1,W,1);
}
})();
