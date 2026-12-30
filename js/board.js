// 有圖片就顯示圖片，找不到檔案改用文字符號
const missing=new Set;
// 符號可以是文字，也可以是 data: 開頭的內建小圖
function glyph(t){if(!/^data:/.test(t))return t;const m=new Image();m.alt='';m.draggable=false;m.src=t;m.style.cssText='width:86%;height:86%;object-fit:contain;pointer-events:none';return m}
function put(b,src,text,alt){b.textContent='';if(!src||missing.has(src)){b.append(glyph(text));return}const m=new Image();m.alt=alt;m.draggable=false;m.style.cssText='width:100%;height:100%;object-fit:contain;pointer-events:none';m.onerror=()=>{missing.add(src);m.replaceWith(glyph(text))};m.src=src;b.appendChild(m)}
// 盤面：狀態 0 空白、1 打叉、2 攤位
// saved：玩到一半的盤面，每格一個數字的字串，3 是自動打的叉
// 操作：點一下打叉或清掉，RULES.doubleTap 內再點同一格就放棋子；第一下立刻生效，不等第二下
// opt.tap(橫排, 直排, 是否拖曳, 是否第二下)：練習用，點格子時改呼叫它，不直接改盤面；opt.auto()：是否自動打叉
// onChange(動作, 是否過關, 是不是答案格)，動作：place 放對、error 放錯、mark 打叉、clear 清掉叉
function createBoard(el,puzzle,stalls,onChange,saved,opt={}){const reg=puzzle.regions,n=reg.length;
const state=reg.map((r,a)=>r.map((_,c)=>saved?[0,1,2,1][saved[a*n+c]]:0)),auto=new Set,history=[];
if(saved)[...saved].forEach((v,i)=>v==='3'&&auto.add(i));let locked=false,fresh=null,miss=false; // locked：過關後鎖住，按重來才解開
// hint：提示物件，zone 要看的整區或整排、fix 要改正、place 可放、kill 可打叉、focus 推理依據；peek 表示只框出 zone，還不標答案
// 提示會留在盤面上，直到那一步做完
let shown=null;const at=v=>([r,c])=>state[r][c]===v,isDone=h=>(h.place||[]).every(at(2))&&(h.kill||[]).every(at(1))&&(h.fix||[]).every(at(0));
function draw(hint){shown=hint||null;const zone=new Set((hint?.zone||[]).map(([r,c])=>r*n+c));el.innerHTML='';el.style.setProperty('--n',n);el.style.gridTemplateColumns=`repeat(${n},1fr)`;
const s=[];state.forEach((row,r)=>row.forEach((v,c)=>v===2&&s.push([r,c])));
reg.forEach((row,r)=>row.forEach((g,c)=>{const b=document.createElement('button'),v=state[r][c];b.className='cell';b.dataset.r=r;b.dataset.c=c;
if(r&&reg[r-1][c]!==g)b.classList.add('t');if(c&&reg[r][c-1]!==g)b.classList.add('l');
if(v===2&&s.some(([a,d])=>(a!==r||d!==c)&&(a===r||d===c||reg[a][d]===g||(Math.abs(a-r)<2&&Math.abs(d-c)<2))))b.classList.add('bad');
for(const k of ['focus','kill','place','fix'])if(!hint?.peek&&hint?.[k]?.some(([a,d])=>a===r&&d===c))b.classList.add('h-'+k);
if(v)b.classList.add(v===2?'piece':'mark');if(fresh===r+','+c)b.classList.add(miss?'miss':'pop');
b.style.backgroundColor=stalls[g][2];if(v===2)put(b,stalls[g][3],stalls[g][4]||stalls[g][1],'');
if(v===1){const m=document.createElement('span'),who=stalls[g][7];m.className=who?'who':'x';put(m,stalls[g][5],who||'✕','');b.appendChild(m)}
if(zone.has(r*n+c)){const t=document.createElement('span'),side=[[-1,0,'0 W'],[1,0,'0 -W'],[0,-1,'W 0'],[0,1,'-W 0']].filter(([a,d])=>{const y=r+a,x=c+d;return y<0||x<0||y>=n||x>=n||!zone.has(y*n+x)});
t.className='zone';t.style.boxShadow=[['5px','#0a47ff'],['7px','#fff']].flatMap(([w,k])=>side.map(x=>`inset ${x[2].replace('W',w)} 0 ${k}`)).join();b.appendChild(t)}
b.setAttribute('aria-label',`第 ${r+1} 橫排第 ${c+1} 直排 ${stalls[g][6]}${['','，已打叉','，已放置'][v]}`);
b.onclick=e=>{if(e.detail===0)cycle(r,c,e.timeStamp)};/* 僅鍵盤 */el.appendChild(b)}))}
const solved=()=>state.every((row,r)=>row.every((v,c)=>(v===2)===(puzzle.solution[r]===c)));
const changed=(r,c,what)=>{syncAuto();miss=what==='error';fresh=r+','+c;const win=solved();draw(shown&&!win&&!isDone(shown)?shown:null);fresh=null;if(win)locked=true;onChange(what,win,puzzle.solution?.[r]===c)};
// 自動打叉：棋子影響到的空格打叉；棋子拿掉後，只收回自動打的叉
function syncAuto(){const pieces=[];state.forEach((row,r)=>row.forEach((v,c)=>v===2&&pieces.push([r,c])));
state.forEach((row,r)=>row.forEach((v,c)=>{const i=r*n+c,hit=pieces.some(([a,d])=>a===r||d===c||reg[a][d]===reg[r][c]||(Math.abs(a-r)<2&&Math.abs(d-c)<2));
if(v!==1)auto.delete(i);if(v===1&&auto.has(i)&&!hit){auto.delete(i);row[c]=0}else if(!v&&hit&&opt.auto?.()){auto.add(i);row[c]=1}}))}
const remember=()=>history.push([state.map(r=>[...r]),[...auto]]);
let lastTap={};
function cycle(r,c,t=performance.now()){if(locked)return;const k=r*n+c,near=lastTap.k===k&&t-lastTap.t<RULES.doubleTap;if(near&&lastTap.twice)return; // 放完後多點的不算
lastTap={k,t,twice:near};if(opt.tap)return opt.tap(r,c,false,near);const v=state[r][c];
if(v===2)return; // 放上去的一定是對的，不用再動
if(auto.has(k)&&opt.auto?.())return; // 自動打的叉一定不是答案
if(near){const right=puzzle.solution[r]===c;state[r][c]=right?2:1;changed(r,c,right?'place':'error')}
else{remember();state[r][c]=v?0:1;changed(r,c,v?'clear':'mark')}}
// press：按下的格子；drag：是否正在拖曳（整段拖曳復原時一次撤回）；last：上一個位置，用來補上滑太快跳過的格子
let press=null,drag=false,last=null,finger=null;
const cellAt=(x,y)=>{const b=document.elementFromPoint(x,y)?.closest('.cell');return b&&el.contains(b)?[+b.dataset.r,+b.dataset.c]:null};
const mark=([r,c])=>{if(opt.tap)return opt.tap(r,c,true);if(locked||state[r][c]!==0)return;state[r][c]=1;changed(r,c,'mark')};
el.onpointerdown=e=>{if(e.button!==0||locked||press)return;e.preventDefault();press=cellAt(e.clientX,e.clientY);if(!press)return;drag=false;finger=e.pointerId;last=[e.clientX,e.clientY];
try{el.setPointerCapture(finger)}catch(x){}}; // 盤面會重畫，抓住整個盤面，手指才不會中途斷掉
window.onpointermove=e=>{if(!press||e.pointerId!==finger)return;const [x,y]=last,dx=e.clientX-x,dy=e.clientY-y,steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/(el.clientWidth/n/3)));last=[e.clientX,e.clientY];
for(let i=1;i<=steps;i++){const p=cellAt(x+dx*i/steps,y+dy*i/steps);if(!p)continue;
if(!drag){if(p[0]===press[0]&&p[1]===press[1])continue;drag=true;lastTap={};if(!opt.tap)remember();mark(press)}mark(p)}};
const end=()=>{press=null;drag=false};
window.onpointerup=e=>{if(!press||e.pointerId!==finger)return;const p=press,tapped=!drag;end();if(tapped)cycle(...p,e.timeStamp)};
window.onpointercancel=e=>{if(e.pointerId===finger)end()};
draw();return{state,draw,hint:()=>shown,dump:()=>state.flat().map((v,i)=>v===1&&auto.has(i)?3:v).join(''),
undo(){if(locked)return;lastTap={};const h=history.pop();if(h){h[0].forEach((row,r)=>row.forEach((v,c)=>state[r][c]=v));auto.clear();h[1].forEach(i=>auto.add(i));draw()}},
lock(){locked=true},reset(){locked=false;history.length=0;auto.clear();state.forEach(r=>r.fill(0));draw()}}}
