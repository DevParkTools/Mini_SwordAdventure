let last=performance.now();
function frame(ts){
const dt=Math.min((ts-last)/1000,.05);
last=ts;
gt+=dt;
update(dt);
render();
actA=false;actB=false;actC=false;actD=false;actE=false;tapUp=false;tapDown=false;tapStart=false;
requestAnimationFrame(frame);
}
refreshBow();
if(!loadRun())enterRoom(rooms.house,4,3,2);
titleBack=mode;
mode='title';
document.body.classList.add('title');
let artLeft=2;
function artReady(){
if(--artLeft)return;
artWhite.width=artImg.width;
artWhite.height=artImg.height;
const g=artWhite.getContext('2d');
g.drawImage(artImg,0,0);
g.globalCompositeOperation='source-in';
g.fillStyle='#fff';
g.fillRect(0,0,artWhite.width,artWhite.height);
requestAnimationFrame(frame);
}
artImg.onload=artReady;
titleImg.onload=artReady;
artImg.src=ART_SRC;
titleImg.src=TITLE_SRC;
