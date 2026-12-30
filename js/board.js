// 有圖片就顯示圖片，找不到檔案改用文字符號
const missing=new Set;
function put(b,src,text,alt){if(!src||missing.has(src)){b.textContent=text;return}const m=new Image();m.alt=alt;m.draggable=false;m.style.cssText='width:100%;height:100%;object-fit:contain;pointer-events:none';m.onerror=()=>{missing.add(src);m.replaceWith(text)};m.src=src;b.appendChild(m)}
// 盤面：狀態 0 空白、1 打叉、2 攤位
// saved：玩到一半的盤面，每格一個數字的字串，3 是自動打的叉
// opt.tap：練習用，點格子時改呼叫它，不直接改盤面；opt.auto()：是否自動打叉
function createBoard(el,puzzle,stalls,onChange,saved,opt={}){const reg=puzzle.regions,n=reg.length;
const state=reg.map((r,a)=>r.map((_,c)=>saved?[0,1,2,1][saved[a*n+c]]:0)),auto=new Set,history=[];
if(saved)[...saved].forEach((v,i)=>v==='3'&&auto.add(i));let locked=false,fresh=null; // locked：過關後鎖住，按重來才解開
const first=new Set(stalls.map((_,g)=>reg.flat().indexOf(g))); // 每區第一格標上小圖示，讓提示裡的名稱對得起來
// hint：提示物件，fix 要改正、place 可放、kill 可打叉、focus 推理依據
function draw(hint){el.innerHTML='';el.style.setProperty('--n',n);el.style.gridTemplateColumns=`repeat(${n},1fr)`;
const s=[];state.forEach((row,r)=>row.forEach((v,c)=>v===2&&s.push([r,c])));
reg.forEach((row,r)=>row.forEach((g,c)=>{const b=document.createElement('button'),v=state[r][c];b.className='cell';b.dataset.r=r;b.dataset.c=c;
if(r&&reg[r-1][c]!==g)b.classList.add('t');if(c&&reg[r][c-1]!==g)b.classList.add('l');
if(v===2&&s.some(([a,d])=>(a!==r||d!==c)&&(a===r||d===c||reg[a][d]===g||(Math.abs(a-r)<2&&Math.abs(d-c)<2))))b.classList.add('bad');
for(const k of ['focus','kill','place','fix'])if(hint?.[k]?.some(([a,d])=>a===r&&d===c))b.classList.add('h-'+k);
if(v)b.classList.add(v===2?'piece':'mark');if(fresh===r+','+c)b.classList.add('pop');
b.style.backgroundColor=stalls[g][2];if(v)put(b,v===2?stalls[g][3]:stalls[g][5],v===2?stalls[g][4]||stalls[g][1]:'✕',stalls[g][0]);if(first.has(r*n+c)){const t=document.createElement('span');t.className='tag';t.textContent=stalls[g][1];b.appendChild(t)}
b.setAttribute('aria-label',`第 ${r+1} 橫排第 ${c+1} 直排 ${stalls[g][0]}${['','，已打叉','，已放置'][v]}`);
b.onclick=e=>{if(e.detail===0)cycle(r,c)};/* 僅鍵盤 */el.appendChild(b)}))}
const conflict=(r,c)=>state.some((row,a)=>row.some((v,d)=>v===2&&(a!==r||d!==c)&&(a===r||d===c||reg[a][d]===reg[r][c]||(Math.abs(a-r)<2&&Math.abs(d-c)<2))));
const solved=()=>state.every((row,r)=>row.every((v,c)=>(v===2)===(puzzle.solution[r]===c)));
const changed=(r,c)=>{syncAuto();fresh=r+','+c;draw();fresh=null;const win=solved();if(win)locked=true;onChange(state[r][c],win,state[r][c]===2&&conflict(r,c))};
// 自動打叉：棋子影響到的空格打叉；棋子拿掉後，只收回自動打的叉
function syncAuto(){const pieces=[];state.forEach((row,r)=>row.forEach((v,c)=>v===2&&pieces.push([r,c])));
state.forEach((row,r)=>row.forEach((v,c)=>{const i=r*n+c,hit=pieces.some(([a,d])=>a===r||d===c||reg[a][d]===reg[r][c]||(Math.abs(a-r)<2&&Math.abs(d-c)<2));
if(v!==1)auto.delete(i);if(v===1&&auto.has(i)&&!hit){auto.delete(i);row[c]=0}else if(!v&&hit&&opt.auto?.()){auto.add(i);row[c]=1}}))}
const remember=()=>history.push([state.map(r=>[...r]),[...auto]]);
function cycle(r,c){if(locked)return;if(opt.tap)return opt.tap(r,c,false);remember();state[r][c]=(state[r][c]+1)%3;changed(r,c)}
// press：按下的格子；drag：是否正在拖曳（整段拖曳復原時一次撤回）；last：上一個位置，用來補上滑太快跳過的格子
let press=null,drag=false,last=null,finger=null;
const cellAt=(x,y)=>{const b=document.elementFromPoint(x,y)?.closest('.cell');return b&&el.contains(b)?[+b.dataset.r,+b.dataset.c]:null};
const mark=([r,c])=>{if(opt.tap)return opt.tap(r,c,true);if(locked||state[r][c]!==0)return;state[r][c]=1;changed(r,c)};
el.onpointerdown=e=>{if(e.button!==0||locked||press)return;e.preventDefault();press=cellAt(e.clientX,e.clientY);if(!press)return;drag=false;finger=e.pointerId;last=[e.clientX,e.clientY];
try{el.setPointerCapture(finger)}catch(x){}}; // 盤面會重畫，抓住整個盤面，手指才不會中途斷掉
window.onpointermove=e=>{if(!press||e.pointerId!==finger)return;const [x,y]=last,dx=e.clientX-x,dy=e.clientY-y,steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/(el.clientWidth/n/3)));last=[e.clientX,e.clientY];
for(let i=1;i<=steps;i++){const p=cellAt(x+dx*i/steps,y+dy*i/steps);if(!p)continue;
if(!drag){if(p[0]===press[0]&&p[1]===press[1])continue;drag=true;if(!opt.tap)remember();mark(press)}mark(p)}};
const end=()=>{press=null;drag=false};
window.onpointerup=e=>{if(!press||e.pointerId!==finger)return;const p=press,tapped=!drag;end();if(tapped)cycle(...p)};
window.onpointercancel=e=>{if(e.pointerId===finger)end()};
draw();return{state,draw,dump:()=>state.flat().map((v,i)=>v===1&&auto.has(i)?3:v).join(''),
undo(){if(locked)return;const h=history.pop();if(h){h[0].forEach((row,r)=>row.forEach((v,c)=>state[r][c]=v));auto.clear();h[1].forEach(i=>auto.add(i));draw()}},
reset(){locked=false;history.length=0;auto.clear();state.forEach(r=>r.fill(0));draw()}}}
