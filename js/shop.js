const SHOP=[
{t:'폭죽 5개 — 40냥',fn:()=>{
if(S.coins<40){toast('엽전이 부족하다');return}
if(S.bombs>=bombCap){toast('더 들 수 없다');return}
S.coins-=40;
S.bombs=Math.min(bombCap,S.bombs+5);
beep(700,.1);
if(!flags.bought){
flags.bought=true;
hideMsg();
giveItem('bomb',['폭죽을 손에 넣었다!',(COARSE?'폭죽 버튼으로':'C 키로')+' 앞에 설치하면 잠시 뒤 폭발한다. 금이 간 바위를 부술 수 있다.','(폭발에 휘말리면 나도 다친다. 설치하고 곧바로 물러나자.)']);
}else{toast('폭죽 +5');renderMenu()}
}},
{t:'탕약 — 25냥',fn:()=>{
if(S.coins<25){toast('엽전이 부족하다');return}
if(S.potions>=9){toast('더 들 수 없다');return}
S.coins-=25;
S.potions++;
toast('탕약 +1');
beep(700,.1);
renderMenu();
}},
{t:'나가기',fn:null}
];
const INN=[
{t:'쉬어 간다 — 10냥',fn:()=>{
if(S.hp>=S.max){toast('이미 쌩쌩하다');return}
if(S.coins<10){toast('엽전이 부족하다');return}
S.coins-=10;
S.hp=S.max;
jingle(JG_SMALL);
toast('푹 쉬고 체력이 모두 회복되었다');
saveRun();
renderMenu();
}},
{t:'나가기',fn:null}
];
function buildWitch(){
const a=[];
if(!flags.witch)a.push({t:'용한 부적 — 80냥',fn:()=>{
if(S.coins<80){toast('엽전이 부족하다');return}
S.coins-=80;
flags.witch=true;
S.max=Math.min(40,S.max+2);S.hp=S.max;
menuItems=buildWitch();menuIdx=0;
hideMsg();
giveItem('heart',['용한 부적을 마셨다!','최대 체력이 하트 한 칸 늘어나고 체력이 모두 회복되었다.']);
}});
a.push({t:'나가기',fn:null});
return a;
}
const SHOP_BOW={t:'활 — 150냥',fn:()=>{
if(S.coins<150){toast('엽전이 부족하다');return}
S.coins-=150;
hasBow=true;S.arrows=Math.min(30,S.arrows+10);
refreshBow();saveGame();
menuItems=buildShop();menuIdx=0;
hideMsg();
giveItem('bow',['활을 손에 넣었다!','화살 10개도 함께 받았다. '+(COARSE?'활 버튼으로':'B 키로')+' 쏜다.','화살은 이 장터에서 더 살 수 있다. 활로 먼 적도 맞힐 수 있다.']);
}};
const SHOP_ARROW={t:'화살 10개 — 20냥',fn:()=>{
if(S.coins<20){toast('엽전이 부족하다');return}
if(S.arrows>=30){toast('더 들 수 없다');return}
S.coins-=20;
S.arrows=Math.min(30,S.arrows+10);
saveGame();
toast('화살 +10');
beep(700,.1);
renderMenu();
}};
function buildShop(){
const a=[SHOP[0],SHOP[1]];
if(save.clears>0&&!hasBow)a.push(SHOP_BOW);
if(hasBow)a.push(SHOP_ARROW);
a.push(SHOP[2]);
return a;
}
function renderMenu(){
let s='가진 돈: '+S.coins+'\n';
for(let i=0;i<menuItems.length;i++)s+=(i===menuIdx?'▶ ':'    ')+menuItems[i].t+'\n';
showMsg(s);
}
function openInn(){menuItems=INN;menuIdx=0;mode='menu';renderMenu()}
function openWitch(){menuItems=buildWitch();menuIdx=0;mode='menu';renderMenu()}
function openShop(){menuItems=buildShop();menuIdx=0;mode='menu';renderMenu()}
function closeMenu(){hideMsg();mode='play'}
