function applyPad(){
const s=document.documentElement.style;
s.setProperty('--ps',opt.ps);
s.setProperty('--po',opt.po);
document.body.classList.toggle('lefty',opt.lefty);
fit();
}
DPQuality.onChange(fit);
DPFx.changed=()=>{for(const q of caches)q.r=null};
DPSettings.setup({
theme:{bg:'#2a1a20',text:'#fff3dc',accent:'#ffcf4a',accentText:'#2a1a20',line:'#120a0d',off:'#7a5560'},
onChange:saveOpt,
rows:[
DPFx.row,
{tab:'sound',type:'toggle',label:'소리 끄기',get:()=>!opt.snd,set:v=>{opt.snd=!v}},
{tab:'sound',type:'range',label:'소리 크기',min:0,max:100,step:5,format:v=>v+'%',get:()=>opt.vol,set:v=>{opt.vol=v;if(outG)outG.gain.value=v/100},done:()=>{ensureAudio();beep(660,.1)}},
{tab:'sound',type:'toggle',label:'배경음',get:()=>opt.bgm,set:v=>{opt.bgm=v;mCur=null}},
{tab:'screen',type:'toggle',label:'격자 표시',get:()=>opt.grid,set:v=>{opt.grid=v}},
{tab:'control',type:'range',label:'버튼 크기',when:()=>COARSE,min:.8,max:1.15,step:.05,get:()=>opt.ps,set:v=>{opt.ps=v;applyPad()}},
{tab:'control',type:'range',label:'버튼 진하기',when:()=>COARSE,min:.3,max:1,step:.05,get:()=>opt.po,set:v=>{opt.po=v;applyPad()}},
{tab:'control',type:'toggle',label:'왼손 모드',when:()=>COARSE,get:()=>opt.lefty,set:v=>{opt.lefty=v;applyPad()}},
{tab:'game',type:'button',label:'재시작',hint:'이번 도전을 처음부터 다시 합니다',text:'재시작',danger:true,run:()=>{try{localStorage.removeItem('zs_run')}catch(e){}location.reload()}},
{tab:'game',type:'button',label:'저장 데이터 삭제',text:'삭제',danger:true,run:()=>{try{localStorage.removeItem('zs_run');localStorage.removeItem('zs_save')}catch(e){}location.reload()}}
],
onClose(){if(mode==='paused')mode=prevMode}
});
applyPad();
