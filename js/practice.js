// 技巧練習：9 個技巧各 3 題，第 1 題標出依據，後兩題自己看
let lesson=0,quiz=0,practice=null;
function drawLessons(){const L=Store.data.lessons,next=LESSONS.findIndex(x=>!L[x.tech]);
$('lessons').replaceChildren(...LESSONS.map((x,i)=>{const b=document.createElement('button'),t=document.createElement('span'),n=document.createElement('span'),s=document.createElement('small');
t.textContent=x.tech;n.textContent=x.title;s.textContent=L[x.tech]?'✓ 練過了':LEVEL_NAMES[LEVELS[(TECHS[x.tech]?.[1]||1)-1]];if(i===next)b.className='now';
b.append(t,n,s);b.onclick=()=>startLesson(i,0);return b}))}
// 這一題的答案：T1 是棋子影響到的格子，其他由解題器推算
function lessonAnswer(tech,q){const reg=q.regions.map(r=>[...r].map(Number)),cells=[...q.cells.join('')].map(Number),L=createLogic(reg);
if(tech==='T1'){const at=cells.indexOf(2);return{reg,kill:L.all.filter(i=>L.hits(i,at)&&!cells[i]),focus:[at]}}
cells.forEach((v,i)=>{if(v===2)L.place(i)});cells.forEach((v,i)=>{if(v===1)L.open[i]=false});return{reg,...nextStep(L)}}
function startLesson(i,j){lesson=i;quiz=j;if($('s-lesson').hidden)show('lesson');const x=LESSONS[i],q=x.boards[j],s=lessonAnswer(x.tech,q),n=s.reg.length;
const look=dress(i*3+j+1,n,theme.chapters[0]),put1=s.place!=null,todo=new Set(put1?[s.place]:s.kill),rc=k=>[k/n|0,k%n],name=g=>look[g][1]+look[g][0];
const e=x.tech==='T1'?{who:'已經放好的棋子',why:'同橫排、同直排、同區和周圍 8 格都不能再放。'}:explain(s,name),ask=put1?'點出那一格，放上棋子。':`把可以打叉的 ${todo.size} 格點出來。`;
let hint=j===0?{focus:s.focus.map(rc)}:null;
$('lesson-title').textContent=`${x.tech} ${x.title}`;$('lesson-idea').textContent=x.idea;$('lesson-next').hidden=true;$('lesson-show').hidden=j===0;
const say=t=>$('lesson-msg').textContent=t,head=`第 ${j+1} / ${x.boards.length} 題｜`;
say(head+(put1?ask:`看${e.who}，${ask}`));
practice=createBoard($('lesson-board'),{regions:s.reg},look,()=>{},q.cells.join(''),{tap(r,c,dragging){const k=r*n+c,v=practice.state[r][c];if(!todo.size)return;
if(!todo.has(k)){if(dragging||v===1&&!put1)return;Sound.play('error');say(v?'這格已經處理好了，看看其他格子。':!put1&&s.focus.includes(k)?'這格是推理依據，棋子可能就在這裡，不能打叉。'
:x.tech==='T1'?'這格沒有被擋到。看棋子的同橫排、同直排、同區和周圍 8 格。':put1?`這格還不能確定。找找看哪${x.tech==='T2'?'個區域':'一排'}只剩一格能放。`:`這格還不能確定。先看${e.who}能放的格子在哪裡。`);return}
todo.delete(k);practice.state[r][c]=put1?2:1;practice.draw(hint);Sound.play(!todo.size&&j===x.boards.length-1?'win':put1?'place':'mark');
if(todo.size)return say(`${head}對！還有 ${todo.size} 格。`);
say('答對了！'+e.why.replace('標示的格子','這些格子'));const lastQuiz=j===x.boards.length-1;if(lastQuiz){Store.data.lessons[x.tech]=1;Store.save()}
$('lesson-show').hidden=true;$('lesson-next').hidden=false;$('lesson-next').textContent=!lastQuiz?'下一題':i<LESSONS.length-1?`下一個技巧 ${LESSONS[i+1].tech}`:'全部練完了'}});
$('lesson-show').onclick=()=>{hint={focus:s.focus.map(rc)};practice.draw(hint);say(put1?`看${e.who}。`:`框起來的是${e.who}${x.tech==='T1'?'':'能放的格子'}。`)};
practice.draw(hint)}
$('lesson-next').onclick=()=>quiz<LESSONS[lesson].boards.length-1?startLesson(lesson,quiz+1):lesson<LESSONS.length-1?startLesson(lesson+1,0):show('practice');
$('to-practice').onclick=$('lesson-back').onclick=()=>show('practice');$('practice-back').onclick=()=>show('theme');
