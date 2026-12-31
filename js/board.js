// 有圖片就顯示圖片，找不到檔案改用文字符號
const missing=new Set;
// 符號可以是文字，也可以是 data: 開頭的內建小圖
function glyph(t){if(!/^data:/.test(t))return t;const m=new Image();m.alt='';m.draggable=false;m.src=t;m.style.cssText='width:86%;height:86%;object-fit:contain;pointer-events:none';return m}
// src 可以是一個網址，或依優先順序排好的幾個；都沒有就用文字符號
function put(b,src,text,alt){b.textContent='';const list=[].concat(src).filter(x=>x&&!missing.has(x));if(!list.length){b.append(glyph(text));return}
const m=new Image();m.alt=alt;m.draggable=false;m.style.cssText='width:100%;height:100%;object-fit:contain;pointer-events:none';
m.onerror=()=>{missing.add(list.shift());if(list.length)m.src=list[0];else m.replaceWith(glyph(text))};m.src=list[0];b.appendChild(m)}
// 夜市街：to 是相連的方向（n 上 e 右 s 下 w 左，照這個順序）；big 是整個角落都是街的方向（斜對面和兩旁都有），用來合併成大街
// 沒相連的一側畫一條淡淡的街邊，中間不畫線，所以並排的街會變成一整片。街面半透明，才看得出區域顏色
const CROWD=[[[34,36],[64,58]],[[62,34],[36,62]],[[50,30],[32,60],[68,64]],[[30,46],[66,40]]],SHIRTS=['#e4572e','#2e86de','#f3a712','#8e44ad','#16a085','#d6336c'];
// 街道和人潮分成兩張圖，組合少、可重複使用，換圖才快
// color 有值時下面有地面圖：不畫路面，街道以外疊區域顏色，街道上只淡淡染色
// FLOOR 是空地和攤位格子的區域顏色濃度，FLOOR_STREET 是街道上的濃度，差距越大街道越明顯
const FLOOR=.62,FLOOR_STREET=.2;
// 放上攤主後，那一區再疊一層打亮的顏色（混入暖白光）：LIT 是空地的濃度，LIT_STREET 是街道上的濃度，GLOW 是混入多少光
const LIT=.62,LIT_STREET=.68,GLOW=.22,GLOW_STREET=.46; // 街道混入的光比較多，看起來是同色但較淺的路
const glow=(color,GLOW)=>'#'+[1,3,5].map((i,k)=>Math.round(parseInt(color.slice(i,i+2),16)*(1-GLOW)+[255,246,205][k]*GLOW).toString(16).padStart(2,'0')).join('');
function streetImage(to,big,color,a=FLOOR,inside=FLOOR_STREET,street=color){const m=11,q=12,on=x=>to.includes(x),fill=[],edge=[];
// 從右上角開始順時針走四個角。turn 把右上角的座標轉到該角
const turn=[(x,y)=>[x,y],(x,y)=>[100-y,x],(x,y)=>[100-x,100-y],(x,y)=>[y,100-x]];
['ne','es','sw','nw'].forEach((corner,i)=>{const P=(x,y)=>turn[i](x,y).join(' '),a=on('nesw'[i]),b=on('nesw'[(i+1)%4]),z=100-m;
if(a&&b&&big.includes(i))fill.push(P(100,0));else if(a&&b){const d=`Q${P(z,m)} ${P(100,m)}`;fill.push(P(z,0)+d);edge.push(`M${P(z,0)}${d}`)}
else if(a)fill.push(P(z,0));else if(b)fill.push(P(100,m));else{const d=`Q${P(z,m)} ${P(z,m+q)}`;fill.push(P(z-q,m)+d);edge.push(`M${P(z-q,m)}${d}`)}
if(!a){const left=on('nesw'[(i+3)%4]);edge.push(`M${P(left?0:m+q,m)}L${P(b?100:z-q,m)}`)}});
const line=edge.join('');
const shape=`M${fill.join('L')}Z`;
return svgUrl(`${color?`<path d="M0 0H100V100H0Z${shape}" fill="${color}" fill-rule="evenodd" opacity="${a}"/><path d="${shape}" fill="${street}" opacity="${inside}"/>`:`<path d="${shape}" fill="#33284a" opacity=".36"/>`}<path d="${line}" fill="none" stroke="#fff6e0" stroke-width="2.500" opacity=".5"/>`)}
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
// 人物的固定站位（格子的比例座標）：每格 1～3 人，大街也一樣，大人牽小孩算 2 人。人數和站位只看格子位置，加減街道時不會移動
// 同一格不出現同一個人。朝向：八個方向平均分配；直的街沒有人橫著走，橫的街沒有人直著走，這些人改朝街道的方向；轉角、路口、大街八個方向都有
const rnd=(a,b,c)=>{let x=Math.imul(a+1,73856093)^Math.imul(b+1,19349663)^Math.imul(c+1,83492791);x=Math.imul(x^x>>>13,1274126177);return((x^x>>>16)>>>0)/4294967296};
const TURN={ns:{E:'S',W:'N'},ew:{S:'E',N:'W'}},DIRS=Object.keys(MIRROR);
// host(r,c) 回答那一格的區域裡攤主在哪一格。有攤主時，區內的人都換成朝向攤主的，像在圍觀；站位和人數不變
const RING=['E','SE','S','SW','W','NW','N','NE'],turn8=(a,b)=>{const d=Math.abs(RING.indexOf(a)-RING.indexOf(b));return Math.min(d,8-d)};
const SPOTS=[[[.5,.5]],[[.31,.4],[.69,.62]],[[.3,.32],[.7,.44],[.42,.72]]];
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
const PERSON=.44,FADE=.6,FADE_LIT=.95;
function spriteSheet(img,cell){const s=Math.max(1,Math.round(cell*PERSON)),c=document.createElement('canvas'),t=c.getContext('2d'),q=img.naturalWidth/SHEET;c.width=s*SHEET*2;c.height=s*SHEET;t.imageSmoothingQuality='high';
for(let r=0;r<SHEET;r++)for(let k=0;k<SHEET*2;k++){t.save();t.translate(k*s,r*s);if(k>=SHEET){t.translate(s,0);t.scale(-1,1)}t.drawImage(img,k%SHEET*q,r*q,q,q,0,0,s,s);t.restore()}return{c,s,pairs:PAIRS[img.src.match(/people-(\d)/)?.[1]]}}
// old 是上次畫的人。只清掉並重畫有變的那一塊，回傳這次的名單
function drawPeople(canvas,sheet,on,n,cell,old,host=()=>null){const t=canvas.getContext('2d'),{c,s,pairs}=sheet,now=standing(on,n,pairs,host);for(const p of now){p.l=Math.round(p.x*cell-s/2);p.t=Math.round(p.y*cell-s/2);p.k=p.who;p.lit=!!host(p.y|0,p.x|0);p.id=[p.l,p.t,p.k,p.flip,p.lit].join()}
let box=[0,0,canvas.width,canvas.height];if(old){const a=new Set(old.map(p=>p.id)),b=new Set(now.map(p=>p.id)),diff=[...old.filter(p=>!b.has(p.id)),...now.filter(p=>!a.has(p.id))];if(!diff.length)return now;
const l=Math.min(...diff.map(p=>p.l)),u=Math.min(...diff.map(p=>p.t));box=[l,u,Math.max(...diff.map(p=>p.l))+s-l,Math.max(...diff.map(p=>p.t))+s-u]}
const[x,y,w,h]=box;t.save();t.beginPath();t.rect(x,y,w,h);t.clip();t.clearRect(x,y,w,h);
for(const p of now)if(p.l<x+w&&p.l+s>x&&p.t<y+h&&p.t+s>y){t.globalAlpha=p.lit?FADE_LIT:FADE;t.drawImage(c,(p.k%SHEET+(p.flip?SHEET:0))*s,(p.k/SHEET|0)*s,s,s,p.l,p.t,s,s)}t.restore();return now}
// 選這一章的道路圖，載入後再載人物圖。沒有就找最接近的一章；都沒有時由程式畫。people：undefined 還在載入（先只顯示道路）、null 沒有圖
let roadUrl='',people,artWant=-1;
function loadStreets(ch){if(ch<0||ch===artWant)return;artWant=ch;people=undefined;const again=()=>{for(const e of document.querySelectorAll('.board'))e.redraw?.()};
const first=(name,ext,done)=>{const todo=ROADS.map((_,i)=>i).sort((a,b)=>Math.abs(a-ch)-Math.abs(b-ch)||a-b).map(i=>pic(`market/${name}-${i+1}`,ext));
(function next(){const url=todo.shift();if(!url)return done('',null);if(missing.has(url))return next();const m=new Image();m.onload=()=>artWant===ch&&done(url,m);m.onerror=()=>{missing.add(url);next()};m.src=url})()};
first('road','jpg',(url,m)=>{roadUrl=url;loadStreets.keep=m;again();first('people','png',(_,p)=>{people=p;again()})})}
const cached=(key,make)=>markCache[key]??=make();
// 進夜市前先把所有組合載入，玩的時候才不用臨時產生
let streetsReady=null;function warmStreets(){if(streetsReady)return;streetsReady=[];const todo=[];
for(let m=0;m<16;m++){const to=[...'nesw'].filter((_,i)=>m>>i&1).join(''),can=[0,1,2,3].filter(i=>m>>i&1&&m>>(i+1)%4&1);
for(let b=0;b<1<<can.length;b++){const big=can.filter((_,i)=>b>>i&1).join('');todo.push(()=>cached('street'+to+big,()=>streetImage(to,big)))}}
for(let k=0;k<6;k++)todo.push(()=>cached('crowd'+k,()=>crowdImage(k)));
(function next(){for(const f of todo.splice(0,4)){const m=new Image();m.src=f().slice(5,-2);streetsReady.push(m)}if(todo.length)setTimeout(next,30)})()}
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
function createBoard(el,puzzle,stalls,onChange,saved,opt={}){const reg=puzzle.regions,n=reg.length;
const state=reg.map((r,a)=>r.map((_,c)=>saved?[0,1,2,1][saved[a*n+c]]:0)),auto=new Set,history=[];
if(saved)[...saved].forEach((v,i)=>v==='3'&&auto.add(i));let locked=false,fresh=null,miss=false; // locked：過關後鎖住，按重來才解開
// hint：提示物件，zone 要看的整區或整排、fix 要改正、place 可放、kill 可打叉、focus 推理依據；peek 表示只框出 zone，還不標答案
// 提示會留在盤面上，直到那一步做完
let shown=null;const at=v=>([r,c])=>state[r][c]===v,isDone=h=>(h.place||[]).every(at(2))&&(h.kill||[]).every(at(1))&&(h.fix||[]).every(at(0));
// 格子只建立一次，之後每次只改有變的格子；整盤重建在手機上會卡
if(stalls[0][8]==='street')warmStreets();const seen=[];let beat=0;el.innerHTML='';el.style.backgroundImage='';el.style.setProperty('--n',n);el.style.gridTemplateColumns=`repeat(${n},1fr)`;
const cells=reg.flatMap((row,r)=>row.map((g,c)=>{const b=document.createElement('button');b.dataset.r=r;b.dataset.c=c;b.style.backgroundColor=stalls[g][2];
b.onclick=e=>{if(e.detail===0)cycle(r,c,e.timeStamp)};/* 僅鍵盤 */el.appendChild(b);return b}));
// 叉要畫成什麼：[種類, 圖案, 參數]
function markArt(r,c,flow){const kind=stalls[0][8];if(flow){const f=flow[r*n+c];return['step',f.join(),f]}if(kind==='grass')return['grass',(r*2+c)%3];
if(kind==='street'){const[to,big]=joins((a,d)=>state[a]?.[d]===1,r,c),k=(r*3+c*2+(r*c>>1))%6;return['street',[to,big,k,roadUrl.slice(-40),people===null].join(),[to,big,k]]}return['x','']}
// 地面圖鋪在整個盤面下面，格子只疊半透明的區域顏色，點按時不用重畫地面
let floorUrl='';const ground=g=>floorUrl?tint(stalls[g][2]):stalls[g][2];
function layFloor(){const url=stalls[0][8]==='street'?roadUrl:'';if(url===floorUrl)return;floorUrl=url;el.style.backgroundImage=url?`url("${url}")`:'';el.style.backgroundSize=ROAD_CELLS/n*100+'%';cells.forEach((b,i)=>b.style.backgroundColor=ground(reg[i/n|0][i%n]))}
function drawArt(b,g,v,art){b.textContent='';b.style.backgroundImage='';b.style.backgroundColor=ground(g);delete b.dataset.step;delete b.dataset.street;
if(v===2)return put(b,stalls[g][3],stalls[g][4]||stalls[g][1],'');if(v!==1)return;const[kind,k,f]=art;
if(kind==='x'){const m=document.createElement('span'),who=stalls[g][7];m.className=who?'who':'x';put(m,stalls[g][5],who||'✕','');return b.appendChild(m)}
if(kind==='step')b.dataset.step=f[0];if(kind==='street')b.dataset.street=f[0]+'/'+f[1];
if(kind==='street'){if(roadUrl){b.style.backgroundColor='transparent';b.style.backgroundImage=cached('cover'+f[0]+f[1]+stalls[g][2],()=>streetImage(f[0],f[1],stalls[g][2]))}else b.style.backgroundImage=cached('street'+f[0]+f[1],()=>streetImage(f[0],f[1]));
// 沒有人物圖才用程式畫的小人，疊在最上層
if(people===null){b.style.backgroundImage=cached('crowd'+f[2],()=>crowdImage(f[2]))+','+b.style.backgroundImage}return}
b.style.backgroundImage=cached(kind+k,()=>kind==='step'?stepImage(f):grassImage(k))}
// 夜市：放上攤主的區域會亮起來。litFresh 是這次玩的時候才亮的區域，從攤位往外依序點燈一次；重新進關時直接是亮的
let litBefore=null;const litFresh=new Set;
function litNow(pieces){const lit={};if(stalls[0][8]!=='street')return lit;for(const[r,c]of pieces)lit[reg[r][c]]=[r,c];
for(const g of new Set(reg.flat()))if(!lit[g])litFresh.delete(g);else if(litBefore&&!litBefore[g])litFresh.add(g);litBefore=lit;return lit}
function drawLight(b,g,v,art,from,r,c){if(!from){b.style.removeProperty('--lit');b.style.removeProperty('--far');return}
const color=glow(stalls[g][2],GLOW),f=art?.[2];b.style.setProperty('--far',Math.round(Math.hypot(r-from[0],c-from[1])*60)+'ms');
// 整區共用一圈以攤位為中心的暖光，每格畫出自己的那一塊
const lamp=`radial-gradient(ellipse 280% 280% at ${(from[1]-c+.5)*100}% ${(from[0]-r+.5)*100}%,#fff1b84a,#fff1b800),`;
b.style.setProperty('--lit',lamp+(v===1&&f?cached('lit'+f[0]+f[1]+color,()=>streetImage(f[0],f[1],color,LIT,LIT_STREET,glow(stalls[g][2],GLOW_STREET))):`linear-gradient(${tint(color,LIT)},${tint(color,LIT)})`))}
function draw(hint){layFloor();shown=hint||null;const zone=new Set((hint?.zone||[]).map(([r,c])=>r*n+c)),tag={},s=[];
if(!hint?.peek)for(const k of ['focus','kill','place','fix'])for(const[r,c]of hint?.[k]||[])tag[r*n+c]=(tag[r*n+c]||'')+' h-'+k;
const flow=stalls[0][8]==='steps'?stepFlow(state):null;state.forEach((row,r)=>row.forEach((v,c)=>v===2&&s.push([r,c])));const lit=litNow(s);if(fresh)beat^=1;
reg.forEach((row,r)=>row.forEach((g,c)=>{const i=r*n+c,b=cells[i],v=state[r][c],old=seen[i],art=v===1?markArt(r,c,flow):null;let cls='cell',frame='';
if(r&&reg[r-1][c]!==g)cls+=' t';if(c&&reg[r][c-1]!==g)cls+=' l';
if(v===2&&s.some(([a,d])=>(a!==r||d!==c)&&(a===r||d===c||reg[a][d]===g||(Math.abs(a-r)<2&&Math.abs(d-c)<2))))cls+=' bad';
cls+=tag[i]||'';if(v)cls+=v===2?' piece':' mark';if(art&&art[0]!=='x')cls+=' drawn';
// b 讓同一格連續動作時動畫能重播
if(fresh===r+','+c)cls+=(miss?' miss':' pop')+(beat?' b':'');
if(lit[g])cls+=' lit'+(litFresh.has(g)?' spark':'');
if(zone.has(i))frame=[['5px','#0a47ff'],['7px','#fff']].flatMap(([w,k])=>[[-1,0,'0 W'],[1,0,'0 -W'],[0,-1,'W 0'],[0,1,'-W 0']].filter(([a,d])=>{const y=r+a,x=c+d;return y<0||x<0||y>=n||x>=n||!zone.has(y*n+x)}).map(x=>`inset ${x[2].replace('W',w)} 0 ${k}`)).join();
const look=v+(art?art[0]+art[1]:''),light=lit[g]?look:'';
if((old?.light||'')!==light)drawLight(b,g,v,art,lit[g],r,c);
if(old?.cls!==cls)b.className=cls;
if(old?.look!==look)drawArt(b,g,v,art);
if(old?.look!==look||old.on!==zone.has(i)||old.frame!==frame){b.querySelector('.zone')?.remove();if(zone.has(i)){const t=document.createElement('span');t.className='zone';t.style.boxShadow=frame;b.appendChild(t)}}
if(old?.v!==v)b.setAttribute('aria-label',`第 ${r+1} 橫排第 ${c+1} 直排 ${stalls[g][6]}${['','，已打叉','，已放置'][v]}`);
seen[i]={cls,look,light,v,frame,on:zone.has(i)}}));drawCrowd()}
// 人物畫在蓋住整個盤面的一張畫布上，街道有變才重畫
let crowd=null,crowdKey='',sheet=null,crowdNow=null,wide=0; // wide 是盤面寬度，由 ResizeObserver 更新；每次點按都去問瀏覽器會變慢
function drawCrowd(){if(stalls[0][8]!=='street')return;const px=Math.round(wide*Math.min(3,window.devicePixelRatio||1)),key=people&&px?px+people.src.slice(-60)+state.map(r=>r.map(v=>v===1?1:0).join('')).join()+Object.keys(litBefore):'';
if(key===crowdKey)return;crowdKey=key;if(!key){if(crowd)crowd.hidden=true;crowdNow=null;return}
if(!crowd){crowd=document.createElement('canvas');crowd.className='crowd';crowd.setAttribute('aria-hidden','true');el.appendChild(crowd)}crowd.hidden=false;
if(crowd.width!==px||sheet?.from!==people){crowd.width=crowd.height=px;sheet={...spriteSheet(people,px/n),from:people};crowdNow=null}
crowdNow=drawPeople(crowd,sheet,(r,c)=>state[r]?.[c]===1,n,px/n,crowdNow,(r,c)=>litBefore[reg[r][c]])}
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
draw();el.redraw=()=>draw(shown);createBoard.watch?.disconnect();if(stalls[0][8]==='street')(createBoard.watch=new ResizeObserver(()=>{wide=el.clientWidth;drawCrowd()})).observe(el);return{state,draw,hint:()=>shown,dump:()=>state.flat().map((v,i)=>v===1&&auto.has(i)?3:v).join(''),
undo(){if(locked)return;lastTap={};const h=history.pop();if(h){h[0].forEach((row,r)=>row.forEach((v,c)=>state[r][c]=v));auto.clear();h[1].forEach(i=>auto.add(i));draw()}},
lock(){locked=true},reset(){locked=false;history.length=0;auto.clear();state.forEach(r=>r.fill(0));draw()}}}
