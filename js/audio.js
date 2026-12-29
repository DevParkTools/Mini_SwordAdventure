const LOWP=.8;
let ac=null,outG=null;
function ensureAudio(){
if(ac)return;
const AC=window.AudioContext||window.webkitAudioContext;
if(AC){ac=new AC();outG=ac.createGain();outG.gain.value=opt.vol/100;outG.connect(ac.destination)}
}
function beep(f,d,ty,w,v){
if(!ac||!opt.snd)return;
const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime+(w||0);
o.type=ty||'square';
o.frequency.value=f;
g.gain.setValueAtTime(v||.04,n);
g.gain.exponentialRampToValueAtTime(.0001,n+d);
o.connect(g);
g.connect(outG);
o.start(n);
o.stop(n+d+.02);
}
const JG_BIG=[[523,.1,0],[659,.1,.11],[784,.1,.22],[1047,.35,.33],[784,.1,.78],[880,.1,.89],[1047,.1,1.0],[1319,.6,1.11]];
const JG_SMALL=[[784,.08,0],[988,.08,.09],[1319,.3,.18]];
function jingle(a,v){for(let i=0;i<a.length;i++)beep(a[i][0],a[i][1],'triangle',a[i][2],v||.04)}
const JG_SECRET=[[523,.09,0],[659,.09,.09],[784,.09,.18],[1047,.09,.27],[784,.09,.4],[1047,.09,.49],[1319,.09,.58],[1568,.4,.67]];
const JG_OPEN=[[392,.12,0],[523,.12,.12],[659,.12,.24],[784,.3,.36]];
const MS=[];
(function(){
const n=m=>440*Math.pow(2,(m-69)/12);
function mk(step,mel,chords,cl,mw,mg,bg,pat){return{step:step,mel:mel,ch:chords,cl:cl,mw:mw,mg:mg,bg:bg,pat:pat}}
const o=0;
MS.out=mk(.3,[69,o,72,o,76,o,72,o,74,o,71,o,67,o,o,o,69,o,72,o,77,o,76,o,74,72,71,o,69,o,o,o],[45,41,48,43],8,'triangle',.03,.035,[0,o,7,o,0,o,7,o]);
MS.in=mk(.38,[72,o,o,76,o,o,79,o,76,o,o,74,o,o,72,o,o,o,69,o,72,o,o,76,o,o,74,o,o,o,o,o],[48,45,41,43],8,'triangle',.022,.028,[0,o,o,7,o,o,12,o]);
MS.dun=mk(.42,[57,o,o,o,60,o,o,o,59,o,o,o,55,o,o,o,57,o,o,o,64,o,o,o,63,o,o,o,59,o,o,o],[33,33,36,31],8,'sawtooth',.012,.03,[0,o,o,o,o,o,7,o]);
MS.boss=mk(.17,[69,72,76,72,69,72,77,72,68,71,76,71,68,71,75,71,67,71,74,71,67,71,74,71,69,72,76,81,80,76,72,68],[45,44,43,45],8,'square',.014,.032,[0,0,12,0,0,0,12,0]);
MS.n=n;
})();
let mCur=null,mStep=0,mNext=0;
function tone(f,at,d,ty,v){
const o=ac.createOscillator(),g=ac.createGain();
o.type=ty;o.frequency.value=f;
g.gain.setValueAtTime(v,at);
g.gain.exponentialRampToValueAtTime(.0001,at+d);
o.connect(g);g.connect(outG);
o.start(at);o.stop(at+d+.02);
}
function musicKey(){
if(mode==='item'||mode==='over'||mode==='bdie'||mode==='end'||mode==='paused'||mode==='intro')return null;
if(B.active)return 'boss';
return cur.kind;
}
function updateMusic(){
if(!ac||!opt.snd||!opt.bgm)return;
const k=musicKey();
if(k===null){mCur=null;return}
const now=ac.currentTime;
if(k!==mCur){mCur=k;mStep=0;mNext=now+.1}
if(mNext<now-.3)mNext=now+.05;
const m=MS[k];
while(mNext<now+.25){
const i=mStep%m.mel.length,ci=((mStep/ (m.cl))|0)%m.ch.length;
const mm=m.mel[i];
if(mm)tone(MS.n(mm),mNext,m.step*1.8,m.mw,m.mg);
const bp=m.pat[mStep%m.cl];
if(bp!==0||(mStep%m.cl)===0){if(bp!==undefined)tone(MS.n(m.ch[ci]+bp),mNext,m.step*1.6,'triangle',m.bg)}
mNext+=m.step;mStep++;
}
}
