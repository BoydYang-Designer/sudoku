// 盤面：狀態 0 空白、1 打叉、2 攤位
function createBoard(el,puzzle,stalls,onChange){const reg=puzzle.regions,n=reg.length,state=reg.map(r=>r.map(()=>0)),history=[];
function draw(hint){el.innerHTML='';el.style.gridTemplateColumns=`repeat(${n},1fr)`;
const s=[];state.forEach((row,r)=>row.forEach((v,c)=>v===2&&s.push([r,c])));
reg.forEach((row,r)=>row.forEach((g,c)=>{const b=document.createElement('button'),v=state[r][c];b.className='cell';
if(r&&reg[r-1][c]!==g)b.classList.add('t');if(c&&reg[r][c-1]!==g)b.classList.add('l');
if(v===2&&s.some(([a,d])=>(a!==r||d!==c)&&(a===r||d===c||reg[a][d]===g||(Math.abs(a-r)<2&&Math.abs(d-c)<2))))b.classList.add('bad');
if(hint&&hint[0]===r&&hint[1]===c)b.classList.add('hint');
b.style.background=stalls[g][2];b.textContent=v===2?stalls[g][1]:v===1?'✕':'';b.setAttribute('aria-label',`${r+1}行${c+1}列 ${stalls[g][0]}`);
b.onclick=()=>{history.push([r,c,v]);state[r][c]=(v+1)%3;draw();onChange(state[r][c],solved())};el.appendChild(b)}))}
const solved=()=>state.every((row,r)=>row.every((v,c)=>(v===2)===(puzzle.solution[r]===c)));
draw();return{state,draw,undo(){const h=history.pop();if(h){state[h[0]][h[1]]=h[2];draw()}},reset(){history.length=0;state.forEach(r=>r.fill(0));draw()}}}
