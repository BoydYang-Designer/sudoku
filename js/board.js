// 有圖片就顯示圖片，找不到檔案改用文字符號
const missing=new Set;
// 符號可以是文字，也可以是 data: 開頭的內建小圖
function glyph(t){if(!/^data:/.test(t))return t;const m=new Image();m.alt='';m.draggable=false;m.src=t;m.style.cssText='width:86%;height:86%;object-fit:contain;pointer-events:none';return m}
// src 可以是一個網址，或依優先順序排好的幾個；都沒有就用文字符號
function put(b,src,text,alt){b.textContent='';const list=[].concat(src).filter(x=>x&&!missing.has(x));if(!list.length){b.append(glyph(text));return}
const m=new Image();m.alt=alt;m.draggable=false;m.style.cssText='width:100%;height:100%;object-fit:contain;pointer-events:none';
m.onerror=()=>{missing.add(list.shift());if(list.length)m.src=list[0];else m.replaceWith(glyph(text))};m.src=list[0];b.appendChild(m)}
// 夜市街：to 是相連的方向（n 上 e 右 s 下 w 左，照這個順序）；big 是整個角落都是街的方向（斜對面和兩旁都有），用來合併成大街
// 夜市：地面整片都是小方磚，打叉的格子站一組人
const CROWD=[[[34,36],[64,58]],[[62,34],[36,62]],[[50,30],[32,60],[68,64]],[[30,46],[66,40]]],SHIRTS=['#e4572e','#2e86de','#f3a712','#8e44ad','#16a085','#d6336c'];
// FLOOR 是區域顏色蓋在地面圖上的濃度。放上攤主後那一區再疊一層打亮的顏色：LIT 是濃度，GLOW 是混入多少暖白光
const FLOOR=.77,LIT=.5,GLOW=.2;
const glow=(color,GLOW)=>'#'+[1,3,5].map((i,k)=>Math.round(parseInt(color.slice(i,i+2),16)*(1-GLOW)+[255,246,205][k]*GLOW).toString(16).padStart(2,'0')).join('');
// k 是人潮的樣子（0～5），每格 2～3 人
const crowdImage=k=>svgUrl(CROWD[k%4].map(([x,y],i)=>`<path d="M${x-9} ${y+17}q0-13 9-13t9 13z" fill="${SHIRTS[(k+i*2)%6]}"/><circle cx="${x}" cy="${y}" r="6.500" fill="#ffd9b3"/><path d="M${x-7} ${y}a7 7 0 0 1 14 0q-7-4-14 0z" fill="#3a2418"/>`).join('').replace(/^/,'<g opacity=".7">')+'</g>');
// 格子 (r,c) 的街道往哪些方向相連、哪幾個角落合併成大街。on(r,c) 回答那一格是不是街
const joins=(on,r,c)=>{const near=(a,d)=>on(r+a,c+d);return[[['n',-1,0],['e',0,1],['s',1,0],['w',0,-1]].filter(x=>near(x[1],x[2])).map(x=>x[0]).join(''),
[[-1,1],[1,1],[1,-1],[-1,-1]].map(([a,d],i)=>near(a,0)&&near(0,d)&&near(a,d)?i:'').join('')]};
// 區域顏色加上透明度，疊在地面圖上
const tint=(color,a=FLOOR)=>color+Math.round(a*255).toString(16).padStart(2,'0');
// 每個方向可以用哪幾格的人：[第幾格, 要不要左右翻轉]。左右方向翻轉後可以互相代替，正面和背面翻轉後看起來像另一個人
const MIRROR={S:'S',N:'N',W:'E',E:'W',SW:'SE',SE:'SW',NW:'NE',NE:'NW'},FACING={};
for(const d in MIRROR)FACING[d]=[...SHEET_DIRS.flatMap((x,i)=>x===d?[[i,false]]:[]),...SHEET_DIRS.flatMap((x,i)=>x===MIRROR[d]?[[i,true]]:[])];
// 人物的固定站位（格子的比例座標）：每格 1～3 人，大人牽小孩算 2 人。人數和站位只看格子位置，加減街道時不會移動
// 同一格不出現同一個人。朝向：八個方向平均分配；直的街沒有人橫著走，橫的街沒有人直著走，這些人改朝街道的方向；轉角、路口、大街八個方向都有
const rnd=(a,b,c)=>{let x=Math.imul(a+1,73856093)^Math.imul(b+1,19349663)^Math.imul(c+1,83492791);x=Math.imul(x^x>>>13,1274126177);return((x^x>>>16)>>>0)/4294967296};
const TURN={ns:{E:'S',W:'N'},ew:{S:'E',N:'W'}},DIRS=Object.keys(MIRROR);
// host(r,c) 回答那一格的區域裡攤主在哪一格。有攤主時，區內的人都換成朝向攤主的，像在圍觀；站位和人數不變
const RING=['E','SE','S','SW','W','NW','N','NE'],turn8=(a,b)=>{const d=Math.abs(RING.indexOf(a)-RING.indexOf(b));return Math.min(d,8-d)};
const SPOTS=[[[.5,.5]],[[.31,.4],[.69,.62]],[[.3,.32],[.7,.44],[.42,.72]]];
// 街景圖 images/market/street.webp：一張 7×15 格，每格畫的是盤面 UNIT 格寬的範圍。編號從左上往右數：
// WALK 逛街的人、FACE 面向攤位的人（u 面向上、r 面向右、d 面向下，左邊用 r 翻轉）、SHOW 街頭藝人、WATCH 圍觀的人（u 站上面、r 站右邊）、其餘是裝飾
const COLS=7,UNIT=.8,WALK=9,FACE={u:9,r:12,d:15},SHOW=[18,19],WATCH={u:20,r:21},LAMP=22,BIN=23,COVER=24,BIG=[25,26],BIKE=27,TANK=28,STOOL=29,DRAIN=30,EAT=31/* 有人坐的桌子 */,QUEUE=[32,33,35]/* 排隊的人，面向左 */,BACK=[37,38]/* 背影 */,SIDE=39,SIDE2=40/* 面向右、面向左 */,SCOOTER=[41,42],TREE=43,DOG=44,CRATE=45,BENCH=46,CART=47,SPARK=[48,49]/* 玩仙女棒 */,STROLL=[50,51,52,53,54,55]/* 邊走邊吃、拿玩具，不轉向攤位 */,YUKATA=[56,57,58,62]/* 穿浴衣的人 */,CROUCH=59,MIKOSHI=60,TAIKO=61,BANNER=[63,64],RACK=65/* 燈籠架 */,LOOKUP=[68,69]/* 抬頭看煙火 */,PINE=77,FIRE=85/* 圍著火爐 */,COATS=[75,79,80,81,84,86,87]/* 穿冬衣的路人 */,SIGN=93/* 88～95 是地方小夜市的小東西：貓、三輪車、盆栽、杯子、蔬果箱、看板、水管、拖鞋 */,PAPER=99/* 96～99 祭典：紙傘、風車架、木桶、紙燈 */,OIL=103/* 100、101 煙火：躺椅、背包；102、103 下雪：柴雪橇、提燈 */;
// 各種夜市有哪些人和擺設，不混搭。folk 是路人（寫兩次就多一倍機會），shows 是表演，props 是擺設，small 是小盤面挑幾樣，ground 是路面輪流用哪幾張，
// seats 是坐的地方（桌椅或野餐墊），spark 是玩仙女棒的小孩，guests 是站在攤位前的客人（沒寫就用一般路人），fill 是補在空地上的小東西，night 是過關後的夜色，dusk 是玩的時候把太亮的路面先壓暗多少
const WALKERS=[...Array(WALK).keys()],SCENES={
local:{folk:[...WALKERS,...QUEUE,...STROLL],shows:SHOW,seats:[EAT,BIG[0]],props:['scooter','tree','bench','cart','crate','dog'],small:3,plant:true,bike:true,fill:[88,89,90,91,92,SIGN,94,95,CRATE,CART,BIG[1],DRAIN],ground:[1,2,3]},
festival:{folk:[...YUKATA,...YUKATA,...YUKATA,52,53,54,55],shows:[MIKOSHI,TAIKO,SHOW[1]],seats:[EAT,BIG[0]],props:['rack','banner','crouch'],small:3,fill:[96,97,98,PAPER,96,97,98,PAPER,88,92,SIGN,BANNER[0],BANNER[1]],ground:[2]},
fireworks:{folk:[...WALKERS,...STROLL,...LOOKUP,...LOOKUP,...LOOKUP],shows:[SHOW[0]],seats:[66,67,73],props:['photo','elder','cooler'],small:2,spark:[...SPARK,71],dry:true,fill:[100,101,73,74,100,101,73,88,92,SIGN],ground:[4],night:'#565a6e'},
snow:{folk:[75,75,79,79,81,81,87,87,80,84,86],shows:[],seats:[],props:['snowman','pine','fire','roll','fight','pile'],small:3,fill:[102,OIL,102,OIL,78,PINE,76,DRAIN],ground:[5],night:'#8f99b0',dusk:'#dedede',guests:{u:[79,75,81],d:[86,80],r:[84,87]}}};
// 仙女棒火花在圖案裡的位置（離中心幾格）
const SPARKS={48:[[-.038,.035],[.028,.071]],49:[[-.146,-.09]],71:[[-.016,-.188],[.248,-.112]]};
const human=k=>k<LAMP||k===BIKE||k>=32&&k<=40||k>=48&&k<MIKOSHI||k===62||LOOKUP.includes(k)||k===71||COATS.includes(k);
// 每個圖案大約佔幾格寬、幾格高，過關畫面用來避免疊在一起
const SIZE='87,87 131,96 123,108 132,98 132,101 66,95 124,85 71,110 116,97 89,136 87,166 90,105 104,98 155,102 135,148 96,106 149,124 141,124 137,196 134,146 196,104 80,139 57,176 45,60 70,70 168,132 177,117 98,104 34,62 41,60 69,48 137,150 52,107 91,119 0,0 86,120 0,0 70,85 67,88 53,96 55,97 62,136 62,134 133,190 51,57 104,82 186,120 99,106 113,70 87,90 64,111 106,103 119,115 52,108 90,96 93,121 121,112 98,107 109,108 50,78 151,166 120,137 56,92 57,154 54,154 173,172 146,135 137,107 139,125 79,141 79,131 138,108 110,123 143,106 80,90 141,134 88,124 149,188 129,101 110,131 146,133 115,136 112,98 139,118 64,138 141,143 133,129 119,142 60,38 68,63 66,67 42,30 92,88 76,99 66,57 68,53 100,96 90,113 64,71 54,83 88,105 68,65 106,87 62,70'.split(' ').map(x=>x.split(',').map(v=>v/200*UNIT));
// 攤位（或藝人）在旁邊的格子，那一格的人要面向它：[橫移, 直移, 朝向, 翻轉]
const SIDES=[[-1,0,'u',false],[0,1,'r',false],[1,0,'d',false],[0,-1,'r',true]];
const faceTo=(at,r,c)=>{for(const[i,[a,d,to,flip]]of SIDES.entries())if(at(r+a,c+d))return{k:FACE[to]+(Math.floor(rnd(r+a,c+d,7)*3)+i)%3,flip,a,d}};
// 路面：ground-1 柏油、ground-2 泥土地、ground-3 空地，哪種夜市用哪幾張寫在 SCENES
const [TABLE,PLANT]=BIG;
// 拼圖：開局就把整張夜市構圖排好，只靠隨機，不看答案，所以露出來也猜不到攤位在哪
// 位置以整張圖為準，不照格子：人沿著街成群走、圍著藝人看；桌椅、花台、路燈各在一區；其餘留白只有地面
const sizeOf=k=>k===LAMP?[.24,.72]:SIZE[k],FLAT=k=>k===COVER||k===DRAIN,byDepth=(a,b)=>FLAT(b.k)-FLAT(a.k)||a.y+sizeOf(a.k)[1]/2-b.y-sizeOf(b.k)[1]/2;
function layout(n,kind='local'){const S=SCENES[kind]||SCENES.local,rand=(a,b)=>a+Math.random()*(b-a),any=m=>Math.random()*m|0,coin=(p=.5)=>Math.random()<p,small=n<7,side=coin()?1:-1,ph=rand(-.4,.4),pts=[],items=[];
for(let y=-.4;y<=n+.4;y+=.06)pts.push([n/2+side*Math.sin((y/n*1.5+ph*.3)*Math.PI*2)*n*.27,y]);
const road=(x,y)=>Math.min(...pts.map(([a,b])=>Math.hypot(a-x,b-y)));
// gap 是和別的東西至少留多少空隙；twin 是同一種人至少離多遠，免得像雙胞胎
const fits=(x,y,k,gap=0)=>{const[w,h]=sizeOf(k);return x>w/2&&y>h/2&&x<n-w/2&&y<n-h/2&&!items.some(p=>{const[i,j]=sizeOf(p.k);return Math.abs(p.x-x)<(w+i)/2+gap&&Math.abs(p.y-y)<(h+j)/2+gap-.04})};
const add=(x,y,k,o={})=>items.push({x,y,k,flip:false,...o}),put=(x,y,k,gap,o)=>fits(x,y,k,gap)&&!!add(x,y,k,o);
const walker=(x,y,gap=0)=>{for(const twin of[2,1.3]){const o=S.folk.filter(k=>!items.some(p=>p.k===k&&Math.hypot(p.x-x,p.y-y)<twin)&&fits(x,y,k,gap));if(o.length){const k=o[any(o.length)];add(x,y,k,{flip:coin(),turn:k<48&&coin(.85)});return true}}return false};
// 街頭藝人在街邊，觀眾圍成半圈。表演每次隨機挑，不會每關都一樣
const acts=S.shows===SHOW?SHOW:[...S.shows].sort(()=>Math.random()-.5),act=p=>S.shows.includes(p.k);
for(let i=0,t=0;i<Math.min(acts.length,n<7&&S.shows===SHOW||n<6?1:2)&&t<300;t++){const x=rand(1.05,n-1.05),y=rand(1.05,n-1.15),d=road(x,y);if(d<.65||d>1.2||items.some(p=>act(p)&&Math.hypot(p.x-x,p.y-y)<3.2))continue;const k=acts[i],[w,h]=sizeOf(k);if(!put(x,y,k,0,k===MIKOSHI||k===TAIKO?{flip:coin()}:{}))continue;i++;
coin()?put(x-w/2-.24,y+rand(-.1,.14),WATCH.r,-.03,{turn:true}):put(x-w/2-.16,y+rand(0,.1),SIDE,-.03,{turn:true});coin()?put(x+w/2+.24,y+rand(-.1,.14),WATCH.r,-.03,{flip:true,turn:true}):put(x+w/2+.16,y+rand(0,.1),SIDE2,-.03,{turn:true});put(x+rand(-.16,.16),y-h/2-.2,WATCH.u,-.03,{turn:true});
const m=coin(),b=y+h/2;for(const[a,d]of[[-.34,.15],[-.02,.27],[.31,.17]].slice(0,small?2:3))put(x+(m?-a:a),b+d,d>.2?BACK[1]:BACK[+(a<0)],-.06,{turn:true})}
// 桌椅區：離開街道，兩到四桌錯開排，像同一家的座位。煙火夜市換成野餐墊
const seat=S.seats.at(-1),rare=S.seats.slice(0,-1);if(S.seats.length)for(let z=0;z<(small?1:2);z++){let best=[];for(let t=0;t<120;t++){const x=rand(.35,n-.35),y=rand(.3,n-.3),m=coin()?1:-1,o=[[0,0],[.76,.12],[.14,.62],[.92,.74]].slice(0,small?3:4).map(([a,b])=>[x+a*m,y+b]).filter(([a,b])=>road(a,b)>.85&&fits(a,b,seat,.02));if(o.length>best.length)best=o}
for(const[x,y]of best){const r=rare[any(rare.length)],k=coin(rare.length>1?.75:.45)&&!items.some(p=>p.k===r&&Math.hypot(p.x-x,p.y-y)<1)?r:seat;put(x+rand(-.03,.03),y+rand(-.03,.03),k,-.07,{flip:coin()})||put(x,y,seat,-.05)}}
// 路燈：沿著街的兩側交錯，不落在路中間；旁邊偶爾有垃圾桶
let to=coin()?1:-1,bins=small?1:2;for(let y=rand(.5,.8);y<n-.3;y+=small?1.6:1.9)find:for(const e of[to,-to])for(const m of[.9,1.2,1.5,1.9]){const[a]=pts.reduce((p,q)=>Math.abs(q[1]-y)<Math.abs(p[1]-y)?q:p),x=a+e*m;if(road(x,y)<.7||!put(x,y,LAMP,.02))continue;to=-e;if(bins&&coin(.6)&&(put(x+.25,y+.24,BIN)||put(x-.25,y+.24,BIN)))bins--;break find}
// 玩仙女棒的小孩，先佔好位子
if(S.spark)for(const k of small?[S.spark[any(S.spark.length)]]:S.spark)for(let t=0;t<200;t++){const x=rand(.3,n-.3),y=rand(.3,n-.3);if(road(x,y)>.3&&put(x,y,k,.08,{flip:coin()}))break}
// 花台：靠盤面邊緣，有時兩座連在一起
if(S.plant)for(let i=0,t=0;i<(small?1:2)&&t<200;t++){const[w,h]=SIZE[PLANT],e=any(4),x=e<2?(e?n-w/2-.05:w/2+.05):rand(w/2,n-w/2),y=e>1?(e>2?n-h/2-.06:h/2+.06):rand(h/2,n-h/2);if(road(x,y)<.9||items.some(p=>p.k===PLANT&&Math.hypot(p.x-x,p.y-y)<2.5)||!put(x,y,PLANT,.03))continue;i++;if(coin())e<2?put(x,y+h+.05,PLANT,.03,{flip:true}):put(x+w+.03,y,PLANT,.03,{flip:true})}
// 不是人的東西：機車停在邊上、路樹、長椅、推車、箱子，小盤面只挑幾樣
const some=(k,a,b,m=1,o)=>{for(let t=0;t<90&&m>0;t++){const x=rand(.2,n-.2),y=rand(.25,n-.25),d=road(x,y);if(d<a||d>b||items.some(p=>p.k===k&&Math.hypot(p.x-x,p.y-y)<2.5)||!put(x,y,k,.03,o?.()))continue;m--}},flip=()=>({flip:coin()});
const kit={scooter:()=>{for(let t=0;t<120;t++){const x=rand(.3,n-.6),y=rand(.4,n-.4);if(road(x,y)>.95&&fits(x,y,SCOOTER[0],.02)&&fits(x+.3,y+.04,SCOOTER[1],.02)){add(x,y,SCOOTER[0]);add(x+.3,y+.04,SCOOTER[1]);break}}},tree:()=>some(TREE,.8,9,small?1:2),bench:()=>some(BENCH,.75,1.6),cart:()=>some(CART,.6,1.6,1,flip),crate:()=>some(CRATE,.9,9,1,flip),dog:()=>some(DOG,.4,1.5,1,flip),
// 煙火：拿相機的人、坐著搧扇子的阿公、冰桶。下雪：雪人、松樹、雪堆、火爐、玩雪的小孩
photo:()=>some(70,.5,9,small?1:2),elder:()=>some(72,.7,9,1,flip),cooler:()=>some(74,.8,9,small?1:2,flip),snowman:()=>some(76,.7,9,small?1:2,flip),pine:()=>some(PINE,.85,9,small?1:3),pile:()=>some(78,.85,9,1,flip),fire:()=>some(FIRE,.5,1.7),roll:()=>some(82,.5,9,1,flip),fight:()=>some(83,.5,9,1,flip),
// 祭典：燈籠架和成對的布旗立在街邊，還有蹲著的人
rack:()=>some(RACK,.85,9,small?1:2,flip),crouch:()=>some(CROUCH,.3,1.5,1,flip),banner:()=>{for(let m=small?1:2,t=0;m>0&&t<150;t++){const x=rand(.2,n-.5),y=rand(.35,n-.35);if(road(x,y)>.7&&!items.some(p=>p.k===BANNER[0]&&Math.hypot(p.x-x,p.y-y)<2.5)&&fits(x,y,BANNER[0],.02)&&fits(x+.3,y,BANNER[1],.02)){add(x,y,BANNER[0]);add(x+.3,y,BANNER[1]);m--}}}},extras=S.props.map(k=>[Math.random(),kit[k]]).sort((a,b)=>a[0]-b[0]);
for(const[,f]of extras.slice(0,small?S.small:9))f();
// 牽腳踏車的人走在街上
if(S.bike)for(let i=0,t=0;i<(small?1:2)&&t<80;t++){const[a,b]=pts[any(pts.length)];if(put(a+rand(-.5,.5),b,BIKE,.02,{flip:coin()}))i++}
// 逛街的人：沿街一小群一小群走，群和群之間留空
for(let want=Math.round(n*n*.3),t=0;want>0&&t<600;t++){const[a,b]=pts[any(pts.length)],x=a+rand(-.62,.62),y=b;if(!walker(x,y,.05))continue;want--;for(let m=any(3);m>0&&want>0;m--){const g=rand(0,6.3);if(walker(x+Math.cos(g)*.62,y+Math.sin(g)*.5))want--}}
// 離開街道的地方只有零星幾個人，多半在桌邊
for(let want=small?2:5,t=0;want>0&&t<200;t++){const q=items.filter(p=>S.seats.includes(p.k)),p=q[any(q.length)],near=p&&coin(.6);if(walker(near?p.x+rand(-.8,.8):rand(.3,n-.3),near?p.y+rand(-.7,.7):rand(.3,n-.3),near?0:.2))want--}
if(!S.dry)for(let want=Math.round(n/2),t=0;want>0&&t<80;t++)if(put(rand(.2,n-.2),rand(.2,n-.2),want%2?DRAIN:COVER,.04))want--
// 只有地面的格子大多補一件小東西（不加人），留一小部分空著；同一種東西離遠一點
{const bare=[];for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(!items.some(p=>(p.y|0)===r&&(p.x|0)===c))bare.push([r,c]);
for(const[r,c]of bare.sort(()=>Math.random()-.5).slice(0,Math.ceil(bare.length*.8))){const kinds=[...S.fill].sort(()=>Math.random()-.5);fill:for(const far of[2.6,1.6])for(const k of kinds)for(let t=0;t<8;t++){const x=c+rand(.18,.82),y=r+rand(.2,.8);if(![91,COVER,DRAIN].includes(k)&&road(x,y)<.4||items.some(p=>p.k===k&&Math.hypot(p.x-x,p.y-y)<far))continue;if(put(x,y,k,.02,FLAT(k)||k===BANNER[0]||k===BANNER[1]?{}:{flip:coin()}))break fill}}}
// 轉向攤位時換成哪一款（v），附近的人不重複
items.forEach((p,i)=>{p.toned=Math.random();const o=items.slice(0,i).filter(q=>Math.hypot(q.x-p.x,q.y-p.y)<1.6).map(q=>q.v),c=v=>o.filter(x=>x===v).length;p.v=[0,1,2].sort(()=>Math.random()-.5).sort((a,b)=>c(a)-c(b))[0]});
return{kind,items,pts,flip:coin(),spin:any(4)}}
// 一樣東西屬於它中心點所在的那一格，那格打叉才露出來；伸到還沒打叉的格子的部分先遮住（cutout），那格也打叉就接起來
// 旁邊放了攤位時，人會轉過去；壓到攤位的讓開一點，讓開後會疊到別人的就不露出來
function settle(state,scene){const at=(r,c)=>state[r]?.[c]===2,still=[],moved=[];
for(const o of scene.items){const r=Math.floor(o.y),c=Math.floor(o.x);if(at(r,c))continue;const f=o.turn&&faceTo(at,r,c),g=f&&f.k-f.k%3,one=f&&o.k>=32,p={...o,cell:[r,c],k:!f?o.k:!one?g+o.v:g===FACE.u?BACK[o.v&1]:g!==FACE.r?o.k:QUEUE.includes(o.k)?o.k:SIDE,face:f&&!one?g:null,flip:!f?o.flip:!one||g===FACE.r&&!QUEUE.includes(o.k)?f.flip:g===FACE.r?!f.flip:o.flip},[w,h]=sizeOf(p.k);
for(let a=r-1;a<=r+1;a++)for(let b=c-1;b<=c+1;b++){if(!at(a,b))continue;const ox=w/2+.45-Math.abs(p.x-b-.5),oy=h/2+.49-Math.abs(p.y-a-.5);if(ox<=0||oy<=0)continue;if(a===r||b!==c&&ox<oy)p.x+=ox*Math.sign(c-b);else p.y+=oy*Math.sign(r-a)}
(p.x!==o.x||p.y!==o.y||p.k!==o.k?moved:still).push(p)}
const low=p=>human(p.k)&&!SHOW.includes(p.k)&&(p.k<MIKOSHI||p.k>RACK);moved.sort((a,b)=>low(a)-low(b));const n=state.length;
const twin=(k,x,y)=>still.some(q=>q.k===k&&Math.hypot(q.x-x,q.y-y)<1.8);for(const p of moved){if(p.face!=null&&twin(p.k,p.x,p.y))p.k=[0,1,2].map(i=>p.face+i).find(k=>!twin(k,p.x,p.y))??p.k;const[w,h]=sizeOf(p.k),x=p.x,y=p.y;p.x=Math.min(n-w/2,Math.max(w/2,x));p.y=Math.min(n-h/2,Math.max(h/2,y));if(Math.abs(p.x-x)<.1&&Math.abs(p.y-y)<.1&&!still.some(q=>{const[i,j]=sizeOf(q.k);return !FLAT(q.k)&&Math.abs(q.x-p.x)<(w+i)/2-.07&&Math.abs(q.y-p.y)<(h+j)/2-.12}))still.push(p)}return still.sort(byDepth)}
const mingle=(state,scene)=>settle(state,scene).filter(p=>state[p.cell[0]][p.cell[1]]===1);
// 過關後的天空：煙火夜市放煙火，下雪夜市飄雪。拿掉這張畫布就會自己停下來；手機設定減少動態時只畫一張不動的
function sky(kind,W,n){if(kind!=='fireworks'&&kind!=='snow')return null;const c=document.createElement('canvas'),t=c.getContext('2d'),w=c.width=c.height=Math.min(W,900),cell=w/n,R=(a,b)=>a+Math.random()*(b-a);c.className='sky';c.setAttribute('aria-hidden','true');
const COLORS=['255,196,92','255,122,110','120,214,255','170,240,150','255,170,214'],LIFE=2;let shots=[],next=0,tone=Math.random()*5|0;
const flakes=kind==='snow'?[...Array(70)].map(()=>({x:R(0,1),y:R(0,1),v:R(.035,.09),r:R(.012,.034)*cell,p:R(0,6.3)})):[];
const fire=now=>{if(now>next){tone=(tone+1+(Math.random()*3|0))%5;shots.push({t0:now,x:R(.14,.86)*w,y:R(.12,.8)*w,r:R(.8,1.35)*cell,c:COLORS[tone],d:COLORS[(tone+2)%5],k:R(0,1)});next=now+R(.45,1.1)}shots=shots.filter(s=>now-s.t0<LIFE);t.globalCompositeOperation='lighter';t.lineCap='round';
for(const s of shots){const u=(now-s.t0)/LIFE,out=v=>s.r*(1-Math.exp(-4.5*v)),a=Math.pow(1-u,1.4),g=t.createRadialGradient(s.x,s.y,0,s.x,s.y,s.r*1.7);g.addColorStop(0,`rgba(${s.c},${.42*a})`);g.addColorStop(1,`rgba(${s.c},0)`);t.fillStyle=g;t.fillRect(s.x-s.r*1.7,s.y-s.r*1.7,s.r*3.4,s.r*3.4);
for(const[m,far,col]of[[26,1,s.c],[14,.55,s.d]])for(let i=0;i<m;i++){const q=(i+s.k)/m*6.283,b=out(u)*far,e=out(Math.max(0,u-.07))*far,drop=u*u*.35*cell;t.strokeStyle=`rgba(${col},${a})`;t.lineWidth=cell*.035;t.beginPath();t.moveTo(s.x+Math.cos(q)*e,s.y+Math.sin(q)*e+drop*.8);t.lineTo(s.x+Math.cos(q)*b,s.y+Math.sin(q)*b+drop);t.stroke();t.fillStyle=`rgba(255,250,230,${a})`;t.beginPath();t.arc(s.x+Math.cos(q)*b,s.y+Math.sin(q)*b+drop,cell*.022,0,7);t.fill()}}};
const fall=now=>{t.fillStyle='#ffffffd9';for(const f of flakes){t.beginPath();t.arc(((f.x+Math.sin(now*.7+f.p)*.018+1)%1)*w,((f.y+now*f.v)%1)*w,f.r,0,7);t.fill()}};
const show=now=>{t.globalCompositeOperation='source-over';t.clearRect(0,0,w,w);kind==='snow'?fall(now):fire(now)};
if(matchMedia('(prefers-reduced-motion:reduce)').matches){if(kind==='snow')fall(0);else for(const[x,y]of[[.25,.25],[.72,.42]]){next=0;fire(1);Object.assign(shots.at(-1),{x:x*w,y:y*w,t0:0});t.clearRect(0,0,w,w);next=9;fire(.5)}return c}
let last=0,seen=false;const step=ms=>{if(c.isConnected)seen=true;else if(seen)return;if(ms-last>30){last=ms;show(ms/1000)}requestAnimationFrame(step)};requestAnimationFrame(step);return c}
// 一橫排剛好一攤，所以由上到下把每攤的正面連起來，就是一條彎彎的街
const AHEAD={down:[0,1],up:[0,-1],left:[-1,.35],right:[1,.35]};
function route(state,dirs){const n=state.length,st=state.map((row,r)=>{const c=row.indexOf(2),d=dirs[r]||'down',[a,b]=AHEAD[d];return{x:c+.5,y:r+.5,d,fx:Math.min(n-.35,Math.max(.35,c+.5+a*.95)),fy:Math.min(n-.35,Math.max(.35,r+.5+b*.95))}});
const k=[[st[0].fx<n/2?-.3:n+.3,st[0].fy+.2],...st.map(s=>[s.fx,s.fy]),[st[n-1].fx<n/2?n+.3:-.3,n-.45]],pts=[];
for(let i=0;i<k.length-1;i++){const a=k[Math.max(0,i-1)],b=k[i],c=k[i+1],d=k[Math.min(k.length-1,i+2)];for(let t=0;t<1;t+=.05)pts.push([0,1].map(q=>.5*(2*b[q]+(c[q]-a[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t*t+(3*b[q]-a[q]-3*c[q]+d[q])*t*t*t)))}
return{st,pts}}
const sag=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+Math.sin(t*Math.PI)*.22];
// 過關的街景：就是 layout 排好的那一張，位置和玩的時候一模一樣；再補上瓦斯桶、塑膠椅，沒人光顧的攤位補一組客人
function streetScene(state,dirs,scene){const n=state.length,{st}=route(state,dirs),{pts}=scene,all=[],lights=[],at=(r,c)=>state[r]?.[c]===2;
const roof=st.filter((_,i)=>scene.shops?.[i]?.roof),wires=roof.slice(1).map((s,i)=>[[roof[i].x,roof[i].y-.38],[s.x,s.y-.38]]);
for(const p of settle(state,scene)){const[w,h]=sizeOf(p.k);all.push({...p,w,h});if(SHOW.includes(p.k)||[LAMP,MIKOSHI,TAIKO].includes(p.k))lights.push([p.x,p.y,1.5]);if(p.k===RACK)lights.push([p.x,p.y+.1,1.2]);if(p.k===FIRE)lights.push([p.x,p.y+.1,1.5]);if(p.k===PINE)lights.push([p.x,p.y,.9]);if(p.k===PAPER||p.k===OIL)lights.push([p.x,p.y,.8])}
for(const s of st){const[a,b]=AHEAD[s.d];lights.push([s.x+a*.7,s.y+b*.75,1.25])}
const full=[...all.map(p=>[p.x,p.y,p.w,p.h]),...st.map(s=>[s.x,s.y,.9,1])],extra=[],free=(x,y,w,h)=>x>w/2&&y>h/2&&x<n-w/2&&y<n-h/2&&!full.some(([a,b,i,j])=>Math.abs(a-x)<(w+i)/2-.02&&Math.abs(b-y)<(h+j)/2-.06)&&!!full.push([x,y,w,h]);
// 一兩攤有人排隊，過關後才出現，玩的時候看到會洩漏攤位在哪
const look=SCENES[scene.kind]||SCENES.local,guests=look.guests;let lines=guests?0:n<7?1:2;for(const s of st.filter(s=>AHEAD[s.d][0]).sort(()=>Math.random()-.5)){if(!lines)break;const e=AHEAD[s.d][0],who=[...QUEUE].sort(()=>Math.random()-.5);
for(const y of[.1,0,.2]){let x=s.x+e*.5,z=s.y+y;const row=who.map(k=>{const[w,h]=SIZE[k],p={x:x+e*w/2,y:z,k,flip:e<0,w,h};x+=e*(w-.03);z+=.09;return p});if(row.some(p=>p.x<p.w/2||p.x>n-p.w/2||p.y>n-p.h/2||full.some(([a,b,i,j])=>Math.abs(a-p.x)<(p.w+i)/2-.04&&Math.abs(b-p.y)<(p.h+j)/2-.08)))continue;for(const p of row){all.push(p);full.push([p.x,p.y,p.w,p.h])}lines--;break}}
for(const[i,s]of st.entries())for(const e of Math.random()<.5?[1,-1]:[-1,1]){if(!scene.shops?.[i]?.roof)break;const k=scene.shops[i].hot?TANK:STOOL,x=s.x+e*.56,y=s.y+.24;if(free(x,y,...SIZE[k])){extra.push({k,x,y});break}}
for(const s of st){const[a,b]=AHEAD[s.d],side=!!a,x=s.x+a*.82,y=s.y+(side?.1:b*.86);if(all.some(p=>human(p.k)&&Math.hypot(p.x-x,p.y-y)<.6))continue;const to=side?'r':b>0?'u':'d',o=[...guests?.[to]||[0,1,2].map(i=>FACE[to]+i),...!side&&b>0&&scene.kind==='festival'?[YUKATA[1],YUKATA[0]]:[]].filter(k=>!all.some(p=>p.k===k&&Math.hypot(p.x-x,p.y-y)<1.8)).sort(()=>Math.random()-.5);seek:for(const k of o)for(const j of[0,.12,-.12,.22,-.22]){const[u,v]=side?[x,y+j]:[x+j,y];if(free(u,v,...SIZE[k])){all.push({x:u,y:v,k,flip:guests?side&&a<0:a>0,w:SIZE[k][0],h:SIZE[k][1]});break seek}}}
scene.glints=all.flatMap(p=>(SPARKS[p.k]||[]).map(([a,b])=>[p.x+(p.flip?-a:a),p.y+b]));for(const[x,y]of scene.glints)lights.push([x,y,.6]);return{all,lights,pts,wires,extra}}
// 路燈的光暈，畫在燈罩的位置
function lampGlow(t,x,y,c){const h=y-.22*c,g=t.createRadialGradient(x,h,0,x,h,.55*c);g.addColorStop(0,'#fff0b8cc');g.addColorStop(.22,'#ffd27a88');g.addColorStop(.55,'#ffb04a38');g.addColorStop(1,'#ff9a3000');t.save();t.globalCompositeOperation='lighter';t.fillStyle=g;t.fillRect(x-.55*c,h-.55*c,1.1*c,1.1*c);t.restore()}
// 把路面鋪滿整個盤面，玩的時候露出來的和過關的是同一塊
function layRoad(t,W,n,scene){const road=scene.road;t.save();t.translate(W/2,W/2);t.rotate(scene.spin*Math.PI/2);if(scene.flip)t.scale(-1,1);const z=W*Math.min(1,5.5/n);for(let i=0;i*z<W;i++)for(let j=0;j*z<W;j++){t.save();t.translate(-W/2+(i+.5)*z,-W/2+(j+.5)*z);t.scale(i%2?-1:1,j%2?-1:1);t.drawImage(road,-z/2-.5,-z/2-.5,z+1,z+1);t.restore()}t.restore()}
function paint(canvas,sheet,state,ground,dirs,scene){const t=canvas.getContext('2d'),W=canvas.width,cell=W/state.length,n=state.length,{all,lights,pts,wires,extra}=streetScene(state,dirs,scene),q=cell*ROAD_CELLS;
const road=scene.road;if(road?.naturalWidth)layRoad(t,W,n,scene);else if(ground)for(let y=0;y<W;y+=q)for(let x=0;x<W;x+=q)t.drawImage(ground,x,y,q+1,q+1);else{t.fillStyle='#d4d0c8';t.fillRect(0,0,W,W)}
t.globalCompositeOperation='multiply';t.fillStyle=road?.naturalWidth?SCENES[scene.kind]?.night||'#6a616c':'#3d4472';t.fillRect(0,0,W,W);if(scene.hues){const m=document.createElement('canvas'),q=m.getContext('2d');m.width=m.height=n+2;for(let r=0;r<n+2;r++)for(let c=0;c<n+2;c++){q.fillStyle=scene.hues(Math.min(n-1,Math.max(0,r-1)),Math.min(n-1,Math.max(0,c-1)));q.fillRect(c,r,1,1)}t.imageSmoothingEnabled=true;t.imageSmoothingQuality='high';t.globalCompositeOperation='color';t.globalAlpha=HUE;t.drawImage(m,-cell,-cell,W+2*cell,W+2*cell);t.globalAlpha=1}
t.globalCompositeOperation='screen';
for(let i=0;i<pts.length;i+=4){const x=pts[i][0]*cell,y=pts[i][1]*cell,g=t.createRadialGradient(x,y,0,x,y,1.05*cell);g.addColorStop(0,'#b07a4c2c');g.addColorStop(.5,'#b07a4c1a');g.addColorStop(1,'#b07a4c00');t.fillStyle=g;t.fillRect(x-1.05*cell,y-1.05*cell,2.1*cell,2.1*cell)}
for(const[x,y,far]of lights){const g=t.createRadialGradient(x*cell,y*cell,0,x*cell,y*cell,far*cell);g.addColorStop(0,'#ffb84da0');g.addColorStop(.45,'#ff9a3340');g.addColorStop(1,'#ff902000');t.fillStyle=g;t.fillRect(0,0,W,W)}
t.globalCompositeOperation='source-over';
{const v=t.createRadialGradient(W/2,W/2,W*.45,W/2,W/2,W*.76);v.addColorStop(0,'#0a0c2400');v.addColorStop(1,'#0a0c2488');t.fillStyle=v;t.fillRect(0,0,W,W)}
const s=sheet.s,stamp=p=>t.drawImage(sheet.bright,(p.k%COLS+(p.flip?COLS:0))*s,(p.k/COLS|0)*s,s,s,Math.round(p.x*cell-s/2),Math.round(p.y*cell-s/2),s,s),dye=p=>{const c=scene.tone?.(p),q=c&&dyed(sheet,p.k,p.flip,c,false);if(q)t.drawImage(q,Math.round(p.x*cell-s/2),Math.round(p.y*cell-s/2))};
for(const p of extra)all.push({...p,w:SIZE[p.k][0],h:SIZE[p.k][1]});all.sort(byDepth);
for(const p of all){if(FLAT(p.k))continue;t.save();t.translate((p.x+.03)*cell,(p.y+p.h*.36)*cell);t.scale(1,.42);const r=p.w*.56*cell,g=t.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,'#05061c98');g.addColorStop(.55,'#05061c70');g.addColorStop(1,'#05061c00');t.fillStyle=g;t.fillRect(-r,-r,2*r,2*r);t.restore()}
for(const p of all){t.globalAlpha=FLAT(p.k)?.8:1;stamp(p);dye(p);if(p.k===LAMP)lampGlow(t,p.x*cell,p.y*cell,cell);if(p.k===PAPER||p.k===OIL)lampGlow(t,p.x*cell,(p.y+.09)*cell,cell*.42);if(p.k===RACK)for(const e of[-.17,.17])lampGlow(t,(p.x+e)*cell,(p.y+.18)*cell,cell*.8)}
// 燈串掛在上下兩攤之間
const colors=scene.kind==='festival'?['#ffb45c','#ff8a5c','#ffb45c','#ff8a5c']:['#ffd866','#ff8a5c','#8fe0c8','#ff9fbf'],u=cell/100;let k=0;for(const[a,b]of wires){t.beginPath();for(let i=0;i<=1.001;i+=.05){const[x,y]=sag(a,b,i);t.lineTo(x*cell,y*cell)}t.strokeStyle='#1c1226c0';t.lineWidth=Math.max(1,1.5*u);t.stroke();
const m=Math.max(3,Math.round(Math.hypot(a[0]-b[0],a[1]-b[1])/.36));for(let i=1;i<m;i++,k++){const[fx,fy]=sag(a,b,i/m),x=fx*cell,z=fy*cell+3*u,g=t.createRadialGradient(x,z,0,x,z,13*u);g.addColorStop(0,colors[k%4]+'bb');g.addColorStop(1,colors[k%4]+'00');t.fillStyle=g;t.fillRect(x-13*u,z-13*u,26*u,26*u);if(scene.kind==='festival'){const h=5.6*u;t.fillStyle='#2a1d18';t.fillRect(x-2.4*u,z-h-1.6*u,4.8*u,h*2+3.2*u);t.fillStyle=k%2?'#e0483a':'#fff3dc';t.beginPath();t.ellipse(x,z,5.2*u,h,0,0,7);t.fill();t.fillStyle=k%2?'#fff3dc':'#e0483a';t.beginPath();t.ellipse(x,z,1.9*u,h,0,0,7);t.fill();continue}t.fillStyle=colors[k%4];t.beginPath();t.arc(x,z,4.6*u,0,7);t.fill();t.fillStyle='#2a1d18';t.fillRect(x-1.6*u,z-7.5*u,3.2*u,4*u);t.fillStyle='#fffbe8';t.beginPath();t.arc(x,z,2.2*u,0,7);t.fill()}}}
function standing(on,n,pairs=[],host=()=>null){const all=[];
for(let r=0;r<n;r++)for(let c=0;c<n;c++){if(!on(r,c))continue;const[to]=joins(on,r,c),road=!to?'':/^[ns]+$/.test(to)?'ns':/^[ew]+$/.test(to)?'ew':'',used=[],here=[];
for(let left=1+Math.floor(rnd(r,c,60)*3),k=0;left>0;k++){let d=DIRS[Math.floor(rnd(r,c,k+80)*8)];d=TURN[road]?.[d]||d;const list=FACING[d],at=Math.floor(rnd(r,c,k+40)*list.length),size=i=>pairs.includes(i)?2:1,
[who,flip]=list.map((_,i)=>list[(at+i)%list.length]).find(v=>!used.includes(v[0])&&size(v[0])<=left)||list[at];used.push(who);left-=size(who);here.push({d,who,flip})}
const mirror=rnd(r,c,61)<.5;stall=host(r,c),busy=new Set;here.forEach((p,k)=>{const[a,b]=SPOTS[here.length-1][k],x=c+(mirror?1-a:a)+(rnd(r,c,k)-.5)*.08,y=r+b+(rnd(r,c,k+20)-.5)*.08;
if(stall){const want=RING[Math.round(Math.atan2(stall[0]+.5-y,stall[1]+.5-x)/Math.PI*4+8)%8],pair=pairs.includes(p.who),best=DIRS.flatMap(d=>FACING[d].filter(v=>pairs.includes(v[0])===pair&&!busy.has(v[0])).map(([who,flip],i)=>({d,who,flip,far:turn8(d,want)+rnd(r*9+k,c,i+100)*.9}))).sort((a,b)=>a.far-b.far)[0];if(best)p=best;busy.add(p.who)}
all.push({x,y,d:p.d,who:p.who,flip:p.flip})})}
return all.sort((a,b)=>a.y-b.y)}
// 把人物圖縮成盤面要用的大小（含左右翻轉），之後只要貼上，畫得快
// PERSON 是大小。FADE 是濃淡，人物是背景，要比攤位小、比攤位淡；區域亮起來後改用 FADE_LIT，恢復原本的顏色
// 街景圖另外存一份稍微壓暗的（CALM 是去掉多少顏色、SHADE 是壓暗多少），玩的時候用；過關才用原色
const RIM=.05/* 打叉格子的色框佔一格多寬 */,LIFT=.3/* 打叉格子的地面調亮多少，越大越淺 */,PERSON=.44,FADE=.88,FADE_LIT=1,CALM=.25,SHADE=.16;
function spriteSheet(img,cell){const street=/street\./.test(img.src),cols=street?COLS:SHEET,rows=street?15:SHEET,s=Math.max(1,Math.round(cell*(street?UNIT:PERSON))),q=img.naturalWidth/cols,make=()=>{const c=document.createElement('canvas');c.width=s*cols*2;c.height=s*rows;return c};
const c=make(),t=c.getContext('2d');t.imageSmoothingQuality='high';for(let r=0;r<rows;r++)for(let k=0;k<cols*2;k++){t.save();t.translate(k*s,r*s);if(k>=cols){t.translate(s,0);t.scale(-1,1)}t.drawImage(img,k%cols*q,r*q,q,q,0,0,s,s);t.restore()}
if(!street)return{c,s,cols,pairs:PAIRS[img.src.match(/people-(\d)/)?.[1]]};
const d=make(),x=d.getContext('2d');x.drawImage(c,0,0);x.globalCompositeOperation='saturation';x.globalAlpha=CALM;x.fillStyle='#888';x.fillRect(0,0,d.width,d.height);x.globalCompositeOperation='source-over';x.globalAlpha=SHADE;x.fillStyle='#14152a';x.fillRect(0,0,d.width,d.height);x.globalCompositeOperation='destination-in';x.globalAlpha=1;x.drawImage(c,0,0);return{c:d,bright:c,s,cols,street}}
// 分區色系：cloth.webp 是每個人上衣的位置（灰階，和 street.webp 同樣的格子），染成所在區域的顏色再疊上去。DYED 是換色的人佔幾成，HUE 是過關後地面帶多少區域色調
const DYED=.62,HUE=.22;let clothImg=null;
// 把第 k 格的衣服染成 color，存起來重複用
function dyed(sheet,k,flip,color,dark){const m=sheet.dye??=new Map,key=k+(flip?'f':'')+color+dark;if(m.has(key))return m.get(key);if(!clothImg.naturalWidth)return null;const s=sheet.s,c=document.createElement('canvas'),t=c.getContext('2d');c.width=c.height=s;t.imageSmoothingQuality='high';t.save();if(flip){t.translate(s,0);t.scale(-1,1)}t.drawImage(clothImg,k%COLS*200,(k/COLS|0)*200,200,200,0,0,s,s);t.restore();
const x=document.createElement('canvas'),y=x.getContext('2d');x.width=x.height=s;y.drawImage(c,0,0);y.globalCompositeOperation='multiply';y.fillStyle=color;y.fillRect(0,0,s,s);y.globalCompositeOperation='screen';y.fillStyle='#5c564e';y.fillRect(0,0,s,s);if(dark){y.globalCompositeOperation='source-over';y.fillStyle='#14152a';y.globalAlpha=.12;y.fillRect(0,0,s,s);y.globalAlpha=1}y.globalCompositeOperation='destination-in';y.drawImage(c,0,0);m.set(key,x);return x}
// 拼圖的形狀：只有打過叉的格子和攤位的格子露得出人和東西。打叉的格子相鄰時中間相通，靠著沒打叉的那一邊留一條格線
function cutout(open,n,cell){const p=new Path2D,b=Math.max(1,Math.round(cell*.012)),at=i=>Math.round(i*cell);for(let r=0;r<n;r++)for(let c=0;c<n;c++){if(!open(r,c))continue;const x=at(c)+(open(r,c-1)?0:b),y=at(r)+(open(r-1,c)?0:b);p.rect(x,y,at(c+1)-(open(r,c+1)?0:b)-x,at(r+1)-(open(r+1,c)?0:b)-y)}return p}
// old 是上次畫的人。只清掉並重畫有變的那一塊，回傳這次的名單。open(r,c) 回答那一格露不露得出來，沒給就不遮
function drawPeople(canvas,sheet,now,cell,old,host=()=>null,open=null){const t=canvas.getContext('2d'),{c,s,cols}=sheet;for(const p of now){p.l=Math.round(p.x*cell-s/2);p.t=Math.round(p.y*cell-s/2);p.k??=p.who;p.lit=!!host(p.y|0,p.x|0);p.id=[p.l,p.t,p.k,p.flip,p.lit].join();if(open)for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)p.id+=+open((p.y|0)+a,(p.x|0)+b)}
let box=[0,0,canvas.width,canvas.height];if(old){const a=new Set(old.map(p=>p.id)),b=new Set(now.map(p=>p.id)),diff=[...old.filter(p=>!b.has(p.id)),...now.filter(p=>!a.has(p.id))];if(!diff.length)return now;
const l=Math.min(...diff.map(p=>p.l)),u=Math.min(...diff.map(p=>p.t));box=[l,u,Math.max(...diff.map(p=>p.l))+s-l,Math.max(...diff.map(p=>p.t))+s-u]}
const[x,y,w,h]=box;t.save();t.beginPath();t.rect(x,y,w,h);t.clip();t.clearRect(x,y,w,h);if(open)t.clip(cutout(open,Math.round(canvas.width/cell),cell));
for(const p of now)if(p.l<x+w&&p.l+s>x&&p.t<y+h&&p.t+s>y){t.globalAlpha=(p.lit||sheet.street?FADE_LIT:FADE)*(p.a||1);t.drawImage(c,(p.k%cols+(p.flip?cols:0))*s,(p.k/cols|0)*s,s,s,p.l,p.t,s,s);const q=p.dye&&dyed(sheet,p.k,p.flip,p.dye,true);if(q)t.drawImage(q,p.l,p.t)}t.restore();return now}
// 先載地面圖（小方磚），再載人潮圖。沒有就用那一章的道路圖和人物圖，再沒有就找最接近的一章；都沒有時由程式畫。people：undefined 還在載入（先只顯示道路）、null 沒有圖
let roadUrl='',people,artWant=-1;
function loadStreets(ch){if(ch<0||ch===artWant)return;artWant=ch;people=undefined;const again=()=>{for(const e of document.querySelectorAll('.board'))e.redraw?.()};
const first=(best,name,ext,done)=>{const todo=[pic(...best),...ROADS.map((_,i)=>i).sort((a,b)=>Math.abs(a-ch)-Math.abs(b-ch)||a-b).map(i=>pic(`market/${name}-${i+1}`,ext))];
(function next(){const url=todo.shift();if(!url)return done('',null);if(missing.has(url))return next();const m=new Image();m.onload=()=>artWant===ch&&done(url,m);m.onerror=()=>{missing.add(url);next()};m.src=url})()};
first(['market/tile','jpg'],'road','jpg',(url,m)=>{roadUrl=url;loadStreets.keep=m;again();first(['market/street','webp'],'people','png',(_,p)=>{people=p;again()})})}
const cached=(key,make)=>markCache[key]??=make();
// 只編碼必要的字元，網址短一點，換圖時瀏覽器比較省力
const markCache={}; // 畫過的叉圖案，重複使用
const svgUrl=x=>`url("data:image/svg+xml,${`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'>${x}</svg>`.replace(/"/g,"'").replace(/[%#<>]/g,encodeURIComponent)}")`;
// 腳印的走向：每一群相連的腳印從一端走到另一端，回傳 {格子編號: [角度, 橫移, 直移]}，角度 0 朝上、順時針
function stepFlow(state){const n=state.length,D=[[0,1],[1,0],[0,-1],[-1,0]],on=i=>state[i/n|0][i%n]===1,out={},seen=new Set;
const near=i=>D.map(([a,d])=>{const r=(i/n|0)+a,c=i%n+d;return r>=0&&c>=0&&r<n&&c<n&&on(r*n+c)?{to:r*n+c,d:[a,d]}:null}).filter(Boolean),all=[...Array(n*n).keys()].filter(on);
// 先從只有一個鄰居的盡頭出發，沒有盡頭的群再從最左上開始
for(const start of [...all.filter(i=>near(i).length<2),...all]){if(seen.has(start))continue;seen.add(start);const todo=[{i:start}];
for(const x of todo){x.next=near(x.i).filter(y=>!seen.has(y.to));for(const y of x.next){seen.add(y.to);todo.push({i:y.to,from:y.d})}}
for(const{i,from,next}of todo){const go=next.length===1?next[0].d:null,a=from||go,b=go||from;if(!a){out[i]=[25,0,0];continue}
out[i]=[Math.round(Math.atan2(a[1]+b[1],-(a[0]+b[0]))*180/Math.PI),12*(b[1]-a[1]),12*(b[0]-a[0])]}}return out}
const stepImage=([deg,x,y])=>{const foot=(a,b)=>`<ellipse cx="${a}" cy="${b-6}" rx="8" ry="12"/><ellipse cx="${a}" cy="${b+13}" rx="6" ry="6"/>`;return svgUrl(`<g transform="translate(${50+x} ${50+y}) rotate(${deg})" fill="#1c2147" opacity=".42">${foot(-12,20)}${foot(12,-20)}</g>`)};
// 小草：三種長相輪流，深綠色才能和綠色區域分開
const GRASS=['M50 74Q48 55 50 38M44 74Q40 58 30 48M56 74Q60 58 70 48M40 74Q34 66 24 64M60 74Q66 66 76 64','M46 74Q46 54 40 36M54 74Q56 56 64 42M40 74Q34 62 24 56M60 74Q68 64 78 62','M50 74Q52 56 58 36M44 74Q42 56 36 44M38 74Q32 66 22 62M58 74Q66 62 74 54'];
const grassImage=k=>svgUrl(`<path d="${GRASS[k%3]}" fill="none" stroke="#1f5a2c" stroke-width="5" stroke-linecap="round" opacity=".72"/>`);
// 盤面：狀態 0 空白、1 打叉、2 攤位
// saved：玩到一半的盤面，每格一個數字的字串，3 是自動打的叉
// 操作：點一下打叉或清掉，RULES.doubleTap 內再點同一格就放棋子；第一下立刻生效，不等第二下
// opt.auto()：是否自動打叉
// onChange(動作, 是否過關, 是不是答案格, 橫排, 直排)，動作：place 放對、error 放錯、mark 打叉、clear 清掉叉
function createBoard(el,puzzle,stalls,onChange,saved,opt={}){const reg=puzzle.regions,n=reg.length,soft=stalls[0][8]==='street'/* 夜市的區域之間不畫粗框線 */;
const state=reg.map((r,a)=>r.map((_,c)=>saved?[0,1,2,1][saved[a*n+c]]:0)),auto=new Set,history=[];
if(saved)[...saved].forEach((v,i)=>v==='3'&&auto.add(i));let locked=false,fresh=null,miss=false; // locked：過關後鎖住，按重來才解開
// hint：提示物件，zone 要看的整區或整排、fix 要改正、place 可放、kill 可打叉、focus 推理依據；peek 表示只框出 zone，還不標答案
// 提示會留在盤面上，直到那一步做完
let shown=null;const at=v=>([r,c])=>state[r][c]===v,isDone=h=>(h.place||[]).every(at(2))&&(h.kill||[]).every(at(1))&&(h.fix||[]).every(at(0));
// 格子只建立一次，之後每次只改有變的格子；整盤重建在手機上會卡
const seen=[];let beat=0;el.innerHTML='';el.classList.remove('party','night');el.style.backgroundImage='';el.style.setProperty('--n',n);el.style.gridTemplateColumns=`repeat(${n},1fr)`;
const cells=reg.flatMap((row,r)=>row.map((g,c)=>{const b=document.createElement('button');b.dataset.r=r;b.dataset.c=c;b.style.backgroundColor=stalls[g][2];
b.onclick=e=>{if(e.detail===0)cycle(r,c,e.timeStamp)};/* 僅鍵盤 */el.appendChild(b);return b}));
// 叉要畫成什麼：[種類, 圖案, 參數]
function markArt(r,c,flow){const kind=stalls[0][8];if(flow){const f=flow[r*n+c];return['step',f.join(),f]}if(kind==='grass')return['grass',(r*2+c)%3];
if(kind==='street')return['street',(r*3+c*2+(r*c>>1))%6+(people===null?'x':'')];return['x','']}
// 地面圖鋪在整個盤面下面，格子只疊半透明的區域顏色，點按時不用重畫地面
let floorUrl='';const ground=g=>floorUrl&&!soft?tint(stalls[g][2]):stalls[g][2];
function layFloor(){const url=stalls[0][8]==='street'?roadUrl:'';if(url===floorUrl)return;floorUrl=url;el.style.backgroundImage=url?`url("${url}")`:'';el.style.backgroundSize=ROAD_CELLS/n*100+'%';cells.forEach((b,i)=>b.style.backgroundColor=ground(reg[i/n|0][i%n]))}
// 夜市攤位朝哪邊：不朝盤面外，靠邊剩三個方向、角落剩兩個。只看位置，和答案無關；先載好圖，放上去才不會慢半拍
for(const s of stalls)for(const[u]of Object.values(s[10]||{}))new Image().src=u;
function turnOf(g,r,c){const t=stalls[g][10],ok=Object.keys(t||{}).filter(d=>!(d==='up'&&!r||d==='down'&&r===n-1||d==='left'&&!c||d==='right'&&c===n-1));const d=ok[Math.floor(rnd(r,c,g+300)*ok.length)];return d?[...t[d],d]:null}
// 夜市攤位靠近盤面邊緣時往內移，最上排的高棚子再縮小一點，棚子、招牌和影子才不會被切到。單位是格
function standIn(b,look,r,c){if(!soft||/ low/.test(look))return;const tall=/ tall/.test(look),set=(k,v)=>b.style.setProperty(k,v);set('--dx',c?c<n-1?0:-.05:.05);set('--dy',r?r<n-1?0:-.05:tall?.12:.03);set('--k',r?1:tall?.9:.95)}
function drawArt(b,g,v,art){b.textContent='';b.style.backgroundImage='';b.style.backgroundColor=ground(g);delete b.dataset.step;
if(v===2){standIn(b,stalls[g][9]?.[1]||'',+b.dataset.r,+b.dataset.c);const a=document.createElement('span');const t=turnOf(g,+b.dataset.r,+b.dataset.c);a.className='art'+(t?.[1]?' flip':'');b.append(a);put(a,t?[t[0],stalls[g][3]]:stalls[g][3],stalls[g][4]||stalls[g][1],'');if(t)a.className+=' shade';if(stalls[g][9]&&!/ low| flat/.test(stalls[g][9][1])){const p=document.createElement('span');[p.textContent,p.className]=stalls[g][9];p.className+=' '+(t?.[2]||'');p.dataset.k=(t?.[0]||'').match(/market.([a-z]+)/)?.[1];b.append(p)}return}if(v!==1)return;const[kind,k,f]=art;
if(kind==='x'){const m=document.createElement('span'),who=stalls[g][7];m.className=who?'who':'x';put(m,stalls[g][5],who||'✕','');return b.appendChild(m)}
if(kind==='step')b.dataset.step=f[0];
// 人潮畫在盤面上的畫布；沒有圖才用程式畫的小人
if(kind==='street'){if(people===null)b.style.backgroundImage=cached('crowd'+k,()=>crowdImage(parseInt(k)));return}
b.style.backgroundImage=cached(kind+k,()=>kind==='step'?stepImage(f):grassImage(k))}
// 夜市：放上攤主的區域會亮起來。litFresh 是這次玩的時候才亮的區域，從攤位往外依序點燈一次；重新進關時直接是亮的
let litBefore=null;const litFresh=new Set;
function litNow(pieces){const lit={};if(stalls[0][8]!=='street')return lit;for(const[r,c]of pieces)lit[reg[r][c]]=[r,c];
for(const g of new Set(reg.flat()))if(!lit[g])litFresh.delete(g);else if(litBefore&&!litBefore[g])litFresh.add(g);litBefore=lit;return lit}
function drawLight(b,g,v,from,r,c){if(!from){b.style.removeProperty('--lit');b.style.removeProperty('--far');return}
const color=tint(glow(stalls[g][2],GLOW),LIT);b.style.setProperty('--far',Math.round(Math.hypot(r-from[0],c-from[1])*60)+'ms');
// 整區共用一圈以攤位為中心的暖光，每格畫出自己的那一塊
const lamp=`radial-gradient(ellipse 280% 280% at ${(from[1]-c+.5)*100}% ${(from[0]-r+.5)*100}%,#fff3d04a,#fff3d000),`;
// 攤位那一格多一圈燈光，是盤面上最亮的地方
b.style.setProperty('--lit',(v===2?'radial-gradient(circle at 50% 55%,#fff3c4c0,#ffe08a55 45%,#ffd66b00 75%),':'')+lamp+`linear-gradient(${color},${color})`)}
function draw(hint){layFloor();shown=hint||null;const zone=new Set((hint?.zone||[]).map(([r,c])=>r*n+c)),tag={},s=[];
if(!hint?.peek)for(const k of ['focus','kill','place','fix'])for(const[r,c]of hint?.[k]||[])tag[r*n+c]=(tag[r*n+c]||'')+' h-'+k;
const flow=stalls[0][8]==='steps'?stepFlow(state):null;state.forEach((row,r)=>row.forEach((v,c)=>v===2&&s.push([r,c])));const lit=litNow(s);if(fresh)beat^=1;
reg.forEach((row,r)=>row.forEach((g,c)=>{const i=r*n+c,b=cells[i],v=state[r][c],old=seen[i],art=v===1?markArt(r,c,flow):null;let cls='cell',frame='';
if(!soft&&r&&reg[r-1][c]!==g)cls+=' t';if(!soft&&c&&reg[r][c-1]!==g)cls+=' l';
if(v===2&&s.some(([a,d])=>(a!==r||d!==c)&&(a===r||d===c||reg[a][d]===g||(Math.abs(a-r)<2&&Math.abs(d-c)<2))))cls+=' bad';
cls+=tag[i]||'';if(v)cls+=v===2?' piece':' mark';if(art&&art[0]!=='x')cls+=' drawn';
// b 讓同一格連續動作時動畫能重播
if(fresh===r+','+c)cls+=(miss?' miss':' pop')+(beat?' b':'');
if(lit[g])cls+=' lit'+(litFresh.has(g)?' spark':'');
if(zone.has(i))frame=[['5px','#0a47ff'],['7px','#fff']].flatMap(([w,k])=>[[-1,0,'0 W'],[1,0,'0 -W'],[0,-1,'W 0'],[0,1,'-W 0']].filter(([a,d])=>{const y=r+a,x=c+d;return y<0||x<0||y>=n||x>=n||!zone.has(y*n+x)}).map(x=>`inset ${x[2].replace('W',w)} 0 ${k}`)).join();
const look=v+(art?art[0]+art[1]:''),light=lit[g]?v+'@'+lit[g]:'';
if((old?.light||'')!==light)drawLight(b,g,v,lit[g],r,c);
if(old?.cls!==cls)b.className=cls;
if(old?.look!==look)drawArt(b,g,v,art);
if(old?.look!==look||old.on!==zone.has(i)||old.frame!==frame){b.querySelector('.zone')?.remove();if(zone.has(i)){const t=document.createElement('span');t.className='zone';t.style.boxShadow=frame;b.appendChild(t)}}
if(old?.v!==v)b.setAttribute('aria-label',`第 ${r+1} 橫排第 ${c+1} 直排 ${stalls[g][6]}${['','，已打叉','，已放置'][v]}`);
seen[i]={cls,look,light,v,frame,on:zone.has(i)}}));drawCrowd();party()}
// 打叉的格子淡淡露出那一塊路面，所以只有地面的格子也看得出打過叉。整片路面先畫好存著，之後只貼有變的格子
// 打過叉的格子露出過關的地面，像夜裡打了那一區顏色的光，比沒打叉的暗，每格都認得出是哪一區；沿著區域邊界再留一圈細框。整張先畫好放在 slab，打叉時只貼那一格
function nightSlab(px){const c=document.createElement('canvas'),t=c.getContext('2d'),e=px/n,S=SCENES[scene.kind]||{};c.width=c.height=px;layRoad(t,px,n,scene);const wash=(mode,a,color)=>{t.globalCompositeOperation=mode;t.globalAlpha=a;t.fillStyle=color;t.fillRect(0,0,px,px);t.globalCompositeOperation='source-over';t.globalAlpha=1};
if(S.dusk)wash('multiply',1,S.dusk);wash('saturation',.75,'#888');wash('source-over',LIFT,'#fff');t.lineWidth=e*RIM*2;
for(let g=0;g<n;g++){const own=(r,c)=>reg[r]?.[c]===g,area=new Path2D,edge=new Path2D,line=(a,b,x,y)=>{edge.moveTo(a*e,b*e);edge.lineTo(x*e,y*e)};
reg.forEach((row,r)=>row.forEach((v,c)=>{if(v!==g)return;area.rect(c*e,r*e,e,e);if(!own(r-1,c))line(c,r,c+1,r);if(!own(r+1,c))line(c,r+1,c+1,r+1);if(!own(r,c-1))line(c,r,c,r+1);if(!own(r,c+1))line(c+1,r,c+1,r+1)}));
t.save();t.clip(area);wash('multiply',1,stalls[g][2]);t.globalAlpha=.8;t.strokeStyle=stalls[g][2];t.stroke(edge);t.restore()}return c}
let paving=null,slab=null,paved=[];function pave(px){if(!soft||!scene.road?.naturalWidth)return;if(!paving){paving=document.createElement('canvas');paving.className='paving';paving.setAttribute('aria-hidden','true');crowd.before(paving);el.classList.add('night')}
if(paving.width!==px||!slab){paving.width=paving.height=px;slab=nightSlab(px);paved=[]}
const t=paving.getContext('2d'),e=px/n,b=e*.012;state.forEach((row,r)=>row.forEach((v,c)=>{const i=r*n+c,on=v>0;if(on===!!paved[i])return;paved[i]=on;const x=c*e+b,y=r*e+b,w=e-2*b;on?t.drawImage(slab,x,y,w,w,x,y,w,w):t.clearRect(x-1,y-1,w+2,w+2)}))}
// 人物畫在蓋住整個盤面的一張畫布上，街道有變才重畫
const scene=layout(n,opt.scene),beds=(SCENES[opt.scene]||SCENES.local).ground,roadNo=beds[((opt.level||1)-1)%beds.length];if(soft){scene.road=new Image();scene.road.onload=()=>{crowdKey='';drawCrowd()};scene.road.src=pic('market/ground-'+roadNo,'webp')}if(soft){if(!clothImg){clothImg=new Image();clothImg.src=pic('market/cloth','webp')}if(!clothImg.complete)clothImg.addEventListener('load',()=>{crowdKey='';crowdNow=null;drawCrowd()},{once:true});const at=(x,y)=>stalls[reg[Math.min(n-1,Math.max(0,Math.floor(y)))][Math.min(n-1,Math.max(0,Math.floor(x)))]][2];scene.hues=(r,c)=>stalls[reg[r][c]][2];scene.tone=p=>{const c=at(p.x,p.y);return c==='#e9e0d0'||(p.toned??=Math.random())>DYED?null:c}}let crowd=null,crowdKey='',sheet=null,crowdNow=null,wide=0; // wide 是盤面寬度，由 ResizeObserver 更新；每次點按都去問瀏覽器會變慢
function drawCrowd(){if(stalls[0][8]!=='street')return;const px=Math.round(wide*Math.min(3,window.devicePixelRatio||1)),key=people&&px?px+people.src.slice(-60)+state.map(r=>r.join('')).join()+Object.keys(litBefore):'';
if(key===crowdKey)return;crowdKey=key;if(!key){if(crowd)crowd.hidden=true;crowdNow=null;return}
if(!crowd){crowd=document.createElement('canvas');crowd.className='crowd';crowd.setAttribute('aria-hidden','true');el.appendChild(crowd)}crowd.hidden=false;
if(crowd.width!==px||sheet?.from!==people){crowd.width=crowd.height=px;sheet={...spriteSheet(people,px/n),from:people};crowdNow=null}pave(px);
const on=(r,c)=>state[r]?.[c]===1,host=(r,c)=>litBefore[reg[r][c]];crowdNow=drawPeople(crowd,sheet,sheet.street?mingle(state,scene).map(p=>(p.dye=scene.tone?.(p),p)):standing(on,n,sheet.pairs,host),px/n,crowdNow,host,sheet.street?(r,c)=>state[r]?.[c]>0:null)}
// 過關：在人潮上面疊一張畫，慢慢浮現。重來就拿掉
let finale=null;function party(){const on=soft&&!!sheet?.street&&wide>0&&solved();el.classList.toggle('party',on);if(!on){scene.sparks?.remove();scene.sky?.remove();finale?.remove();finale=null;return}
if(finale?.width===crowd.width)return;scene.sparks?.remove();scene.sky?.remove();const old=finale;finale=document.createElement('canvas');finale.className='finale'+(old?' still':'');finale.setAttribute('aria-hidden','true');finale.width=finale.height=crowd.width;scene.shops=state.map((row,r)=>{const u=String(stalls[reg[r][row.indexOf(2)]]?.[3]);return{roof:!/balloon|goldfish|tanghulu|cottoncandy/.test(u),hot:/chicken|omelet|corn|tofu/.test(u)}});paint(finale,sheet,state,roadUrl&&loadStreets.keep,state.map((row,r)=>{const c=row.indexOf(2);return turnOf(reg[r][c],r,c)?.[2]}),scene);old?.remove();el.appendChild(finale);const box=scene.sparks=document.createElement('div');box.className='sparks';box.setAttribute('aria-hidden','true');for(const[x,y]of scene.glints){const i=document.createElement('i');i.style.cssText=`left:${x/n*100}%;top:${y/n*100}%;animation-delay:${-Math.random().toFixed(2)}s`;box.append(i)}el.appendChild(box);scene.sky=sky(scene.kind,crowd.width,n);if(scene.sky)el.appendChild(scene.sky)}
const solved=()=>state.every((row,r)=>row.every((v,c)=>(v===2)===(puzzle.solution[r]===c)));
const changed=(r,c,what)=>{syncAuto();miss=what==='error';fresh=r+','+c;const win=solved();draw(shown&&!win&&!isDone(shown)?shown:null);fresh=null;if(win)locked=true;onChange(what,win,puzzle.solution?.[r]===c,r,c)};
// 自動打叉：棋子影響到的空格打叉；棋子拿掉後，只收回自動打的叉
function syncAuto(){const pieces=[];state.forEach((row,r)=>row.forEach((v,c)=>v===2&&pieces.push([r,c])));
state.forEach((row,r)=>row.forEach((v,c)=>{const i=r*n+c,hit=pieces.some(([a,d])=>a===r||d===c||reg[a][d]===reg[r][c]||(Math.abs(a-r)<2&&Math.abs(d-c)<2));
if(v!==1)auto.delete(i);if(v===1&&auto.has(i)&&!hit){auto.delete(i);row[c]=0}else if(!v&&hit&&opt.auto?.()){auto.add(i);row[c]=1}}))}
const remember=()=>history.push([state.map(r=>[...r]),[...auto]]);
let lastTap={};
function cycle(r,c,t=performance.now()){if(locked)return;const k=r*n+c,near=lastTap.k===k&&t-lastTap.t<RULES.doubleTap;if(near&&lastTap.twice)return; // 放完後多點的不算
lastTap={k,t,twice:near};const v=state[r][c];
if(v===2)return; // 放上去的一定是對的，不用再動
if(auto.has(k)&&opt.auto?.())return; // 自動打的叉一定不是答案
if(near){const right=puzzle.solution[r]===c;state[r][c]=right?2:1;changed(r,c,right?'place':'error')}
else{remember();state[r][c]=v?0:1;changed(r,c,v?'clear':'mark')}}
// press：按下的格子；drag：是否正在拖曳（整段拖曳復原時一次撤回）；last：上一個位置，用來補上滑太快跳過的格子
let press=null,drag=false,last=null,finger=null,box=null;
// box 是按下時量好的盤面位置，拖曳中直接換算是哪一格，不用一直問瀏覽器
const measure=()=>{const b=el.getBoundingClientRect();box={x:b.left+el.clientLeft,y:b.top+el.clientTop,w:el.clientWidth,h:el.clientHeight}};
const cellAt=(x,y)=>{const c=Math.floor((x-box.x)/box.w*n),r=Math.floor((y-box.y)/box.h*n);return r>=0&&c>=0&&r<n&&c<n?[r,c]:null};
const mark=([r,c])=>{if(locked||state[r][c]!==0)return;state[r][c]=1;changed(r,c,'mark')};
el.onpointerdown=e=>{if(e.button!==0||locked||press)return;e.preventDefault();measure();press=cellAt(e.clientX,e.clientY);if(!press)return;drag=false;finger=e.pointerId;last=[e.clientX,e.clientY];
try{el.setPointerCapture(finger)}catch(x){}}; // 盤面會重畫，抓住整個盤面，手指才不會中途斷掉
window.onpointermove=e=>{if(!press||e.pointerId!==finger)return;const [x,y]=last,dx=e.clientX-x,dy=e.clientY-y,steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/(box.w/n/3)));last=[e.clientX,e.clientY];
for(let i=1;i<=steps;i++){const p=cellAt(x+dx*i/steps,y+dy*i/steps);if(!p)continue;
if(!drag){if(p[0]===press[0]&&p[1]===press[1])continue;drag=true;lastTap={};remember();mark(press)}mark(p)}};
const end=()=>{press=null;drag=false};
window.onpointerup=e=>{if(!press||e.pointerId!==finger)return;const p=press,tapped=!drag;end();if(tapped)cycle(...p,e.timeStamp)};
window.onpointercancel=e=>{if(e.pointerId===finger)end()};
draw();el.redraw=()=>draw(shown);createBoard.watch?.disconnect();if(stalls[0][8]==='street')(createBoard.watch=new ResizeObserver(()=>{wide=el.clientWidth;drawCrowd();party()})).observe(el);return{state,draw,hint:()=>shown,dump:()=>state.flat().map((v,i)=>v===1&&auto.has(i)?3:v).join(''),
undo(){if(locked)return;lastTap={};const h=history.pop();if(h){h[0].forEach((row,r)=>row.forEach((v,c)=>state[r][c]=v));auto.clear();h[1].forEach(i=>auto.add(i));draw()}},
lock(){locked=true},reset(){locked=false;history.length=0;auto.clear();state.forEach(r=>r.fill(0));draw()}}}
