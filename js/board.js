// 有圖片就顯示圖片，找不到檔案改用文字符號
const missing=new Set;
function put(b,src,text,alt){if(!src||missing.has(src)){b.textContent=text;return}const m=new Image();m.alt=alt;m.draggable=false;m.style.cssText='width:100%;height:100%;object-fit:contain;pointer-events:none';m.onerror=()=>{missing.add(src);b.textContent=text};m.src=src;b.appendChild(m)}
// 盤面：狀態 0 空白、1 打叉、2 攤位
function createBoard(el,puzzle,stalls,onChange){const reg=puzzle.regions,n=reg.length,state=reg.map(r=>r.map(()=>0)),history=[];
function draw(hint){el.innerHTML='';el.style.gridTemplateColumns=`repeat(${n},1fr)`;
const s=[];state.forEach((row,r)=>row.forEach((v,c)=>v===2&&s.push([r,c])));
reg.forEach((row,r)=>row.forEach((g,c)=>{const b=document.createElement('button'),v=state[r][c];b.className='cell';b.dataset.r=r;b.dataset.c=c;
if(r&&reg[r-1][c]!==g)b.classList.add('t');if(c&&reg[r][c-1]!==g)b.classList.add('l');
if(v===2&&s.some(([a,d])=>(a!==r||d!==c)&&(a===r||d===c||reg[a][d]===g||(Math.abs(a-r)<2&&Math.abs(d-c)<2))))b.classList.add('bad');
if(hint&&hint[0]===r&&hint[1]===c)b.classList.add('hint');
b.style.background=stalls[g][2];if(v)put(b,v===2?stalls[g][3]:stalls[g][5],v===2?stalls[g][4]||stalls[g][1]:'✕',stalls[g][0]);b.setAttribute('aria-label',`${r+1}行${c+1}列 ${stalls[g][0]}`);
b.onclick=e=>{if(e.detail===0)cycle(r,c)};/* 僅鍵盤 */el.appendChild(b)}))}
const solved=()=>state.every((row,r)=>row.every((v,c)=>(v===2)===(puzzle.solution[r]===c)));
const changed=(r,c)=>{draw();onChange(state[r][c],solved())};
function cycle(r,c){const v=state[r][c];history.push([[r,c,v]]);state[r][c]=(v+1)%3;changed(r,c)}
// press：按下的格子；drag：拖曳中累積的變更（復原時一次撤回）
let press=null,drag=null;
const cellAt=e=>{const b=document.elementFromPoint(e.clientX,e.clientY)?.closest('.cell');return b&&el.contains(b)?[+b.dataset.r,+b.dataset.c]:null};
const mark=([r,c])=>{if(state[r][c]!==0)return;drag.push([r,c,0]);state[r][c]=1;changed(r,c)};
el.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();press=cellAt(e);drag=null};
window.onpointermove=e=>{if(!press)return;const p=cellAt(e);if(!p)return;
if(!drag){if(p[0]===press[0]&&p[1]===press[1])return;drag=[];mark(press)}mark(p)};
const end=()=>{if(drag?.length)history.push(drag);press=drag=null};
window.onpointerup=()=>{if(press&&!drag)cycle(...press);end()};
window.onpointercancel=end;
draw();return{state,draw,undo(){const h=history.pop();if(h){h.forEach(([r,c,v])=>state[r][c]=v);draw()}},reset(){history.length=0;state.forEach(r=>r.fill(0));draw()}}}
