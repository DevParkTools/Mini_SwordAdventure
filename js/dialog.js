function placeMsg(){
if(P.ty>=9)msgEl.classList.add('top');else msgEl.classList.remove('top');
}
function showMsg(s){
mv.textContent=s;
mh.textContent='';
typeDone=true;
msgEl.classList.remove('done');
placeMsg();
msgEl.style.display='block';
}
function typeLine(s){
typeS=s;typeI=0;typeN=0;typeDone=false;
mv.textContent='';
mh.textContent=s;
msgEl.classList.remove('done');
placeMsg();
msgEl.style.display='block';
}
function finishType(){
typeI=typeS.length;typeN=typeS.length;typeDone=true;
mv.textContent=typeS;
mh.textContent='';
msgEl.classList.add('done');
}
function updateType(dt){
if(typeDone)return;
typeI+=dt*40;
const n=Math.min(typeS.length,typeI|0);
if(n>=typeS.length){finishType();return}
if(n!==typeN){
typeN=n;
mv.textContent=typeS.slice(0,n);
mh.textContent=typeS.slice(n);
if((n&3)===0)beep(540,.015);
}
}
function hideMsg(){
msgEl.style.display='none';
msgEl.classList.remove('top');
msgEl.classList.remove('done');
}
function toast(s){toastEl.textContent=s;toastEl.style.display='block';toastT=1.8}
function say(arr,cb){lines=arr;li=0;after=cb||null;mode='dialog';typeLine(arr[0])}
function nextLine(){
li++;
if(li>=lines.length){
hideMsg();
mode='play';
const f=after;
after=null;
if(f)f();
}else{typeLine(lines[li]);beep(660,.04)}
}
function talk(id){
if(id==='grandpa'){
if(!flags.sword)say(['김 내관! 맨손으로 어딜... 먼저 집 안 상자의 검부터 챙겨 오게.']);
else if(!flags.met){
say(['김 내관, 들었는가. 세자 저하가 숙제를 안 하고 가출하셨다네.','별궁에 숨으셨는데, 숙제 스승 훈장 대감이 먼저 쫓아가 버렸어.','포졸들도 천자문을 백 번씩 쓰다가 눈이 벌게졌다네. 말이 안 통해.','정문은 잠겼네. 하지만 서쪽 담 아래에 저하의 단골 개구멍이 있지. 큰 바위로 막혀 있지만...','장터에서 폭죽을 사서 바위를 부수게. 5개에 40냥일세.','약소하지만 보태게. 나머지는 장독을 깨고 풀을 베고, 요강도 잡아서 모으게.'],()=>{
flags.met=true;
addCoins(15);
toast('+15 냥');
beep(990,.1);
});
}
else if(!flags.bought)say(['폭죽은 마을 장터에서 판단다. 5개에 40냥이야.','장독을 깨고 풀을 베고, 들판의 요강도 잡으면 엽전이 모일 걸세.']);
else if(!flags.gate)say(['별궁은 들판 동쪽, 숲을 지나면 나온단다.','별궁 서쪽 벽의 금 간 바위를 폭죽으로 부수거라.','안쪽에는 블록을 발판 위에 올리는 장치가 있다더구나.']);
else if(!flags.bossDead)say(['조심하게, 김 내관.','세자 저하를 부탁하네. 숙제도 부탁하네.']);
else say(['해냈군, 김 내관...','전하께는 산책 다녀오신 걸로 하세.']);
}else if(id==='kid'){
if(!flags.bought)say(['장독을 부수면 엽전이 나온대!','풀숲도 칼로 베어 봐. 가끔 하트도 나와.']);
else if(hasBow)say(['들판 오른쪽 위에 반짝이는 등롱이 있어!','저건 칼로는 안 되고, 활로 맞혀야 할 것 같아.']);
else say(['들판 북쪽 바위 뒤에 비밀 동굴이 있다던데...','폭죽으로 부수면 되려나?']);
}else if(id==='girl'){
say(['장터 아저씨는 무뚝뚝해 보여도 좋은 사람이야.','그리고 숲 한가운데 약수의 물을 마시면 기운이 난대!']);
}else if(id==='traveler'){
if(!flags.gate)say(['별궁 포졸들이 이상해요. 하늘 천 땅 지만 중얼거려요.','궁문은 닫혔고, 궁담 한쪽에 금이 간 큰 바위가 있던데...']);
else say(['별궁 안쪽엔 문살로 막힌 방이 있대요. 방 안의 적을 모두 쓰러뜨리면 열린다던데요.','열쇠는 동쪽 방 어딘가에 있다고 들었어요.']);
}else if(id==='hermit'){
if(!flags.hermit)say(['허허, 이 새벽에 내시가 숲을 지나는군.','저 약수를 조사하면 지친 몸이 모두 회복된단다. 다치면 언제든 오너라.','북동쪽 바위 안쪽에는 오래된 동굴이 있지. 폭죽이 있다면 가 보거라.','별궁 안에는 호위무사가 지키는 방이 있다. 호위무사는 팔을 뒤로 뺐다가 내려치니, 그때 거리를 벌려라.'],()=>{flags.hermit=true});
else say(['약수를 잘 이용하거라.','몸이 상하면 다시 오렴. 행운을 빈다.']);
}else if(id==='farmer'){
say(['어서 오게, 젊은이! 돌쇠네 밭에 온 걸 환영하네.','저 오른쪽 위 바위 뒤에 오래된 동굴이 있다네. 폭죽이 필요하지.','헛간에서 장독도 깨 보게. 엽전이 나올지도 모르니.']);
}else if(id==='farmer2'){
say(['헛간 장독에는 엽전이 들어 있단다. 마음껏 깨도 좋아.','옛날엔 이 농장 옆 호수에 물고기가 가득했는데...']);
}else if(id==='fisher'){
say(['호수 한가운데로 뻗은 길 끝에 낡은 상자가 있지.','먼 옛날 어부가 숨긴 보물이라더군. 가 보게나.','호수 건너편으로 가면 옛 서원 터가 나온단다.']);
}else if(id==='scholar'){
say(['이곳은 옛 왕조의 유적이라네.','약수의 물은 지친 몸을 낫게 하지. 마음껏 쓰게.','별궁 남쪽 묘지 구석에 금 간 바위가 있다네. 그 아래는 옛 굴이지.','가장 깊은 곳에는 호위무사가 지키는 보물이 잠들어 있다고 하네.','그리고 유적 구석의 풀숲 너머에도 오래된 상자가...']);
}else if(id==='gardener'){
say(['이 과수원의 배는 정말 맛있지.','오른쪽 위 구석 상자 속에는 약이 들어 있다네.']);
}else if(id==='shepherd'){
say(['언덕 위쪽 바위 하나에 금이 가 있지.','폭죽으로 부수면 작은 동굴이 나온단다.']);
}else if(id==='monk'){
say(['이곳은 숲속 사당이라네. 안쪽에는 낡은 검이 잠들어 있지.','사당 문은 열쇠로만 열린다네.','열쇠는 별궁 안뜰과 동쪽 별관에서 찾을 수 있다더군.']);
}else if(id==='sailor'){
say(['해변 한가운데 바다로 뻗은 길 끝에 상자가 보이지?','옆 항구 마을에는 주막과 장터가 있어.']);
}else if(id==='sailor2'){
say(['항구에 어서 오게. 주막에서 쉬면 체력이 가득 찬다네.','협곡 너머 늪에는 용한 무당이 산다는 소문이야.']);
}else if(id==='child2'){
say(['협곡 위쪽 바위 뒤에서 이상한 소리가 났어!','갓이 날아다니는 소리 같았는데... 무서워.']);
}else if(id==='miner'){
say(['이 협곡 바위 뒤 동굴에는 날아다니는 갓이 산다네.','그래도 안쪽에 산삼 조각이 있다던데...']);
}else if(id==='witch'){
say(flags.witch?['히히, 용한 부적은 효과가 좋았지?','또 오렴.']:['히히히... 늪까지 찾아오다니 대단하구나.','내 용한 부적을 마시면 하트가 한 칸 늘어난단다.','딱 하나뿐이야. 80냥에 어때?'],openWitch);
}else if(id==='innkeeper'){
say(['어서 오세요! 쉬어 가시겠어요? 10냥입니다.'],openInn);
}else if(id==='trader'){
say(['어서 오세요! 항구 장터입니다.'],openShop);
}else if(id==='merchant'){
say(save.clears>0&&!hasBow?['어서 오게, 총각! 폭죽과 약이 있지.','...자네, 저하를 찾아낸 그 내관이군! 특별히 활도 들여놨다네.']:['어서 오게, 총각! 폭죽과 약이 있지.'],openShop);
}
}
