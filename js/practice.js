// 技巧練習：9 個技巧各有 10 題題庫，隨機抽題再隨機轉方向、換顏色。第一次學先出標出依據的引導題；答對 RULES.learn 題就算學會
let lesson=0,quiz=0,lessonStep=null,practice=null,lessonFrom='practice';
const solvedCount=t=>Object.keys(Store.data.drills[t]||{}).length,learned=t=>solvedCount(t)>=RULES.learn;
// from 是按「返回」要回去的畫面
function openLesson(tech,from){const i=LESSONS.findIndex(x=>x.tech===tech);show('lesson');lessonFrom=from;startLesson(i,nextQuiz(i))}
// 隨機抽題，避開最近出過的 5 題；還沒學會時不抽答對過的，每答對一題都算進度
const recent={},any=a=>a[Math.random()*a.length|0];
function nextQuiz(i){const{tech,boards}=LESSONS[i],D=Store.data.drills[tech]||{};if(!solvedCount(tech))return 0;
const used=recent[tech]||[],left=boards.map((_,k)=>k).filter(k=>learned(tech)||!D[k]),fresh=left.filter(k=>!used.includes(k));return any(fresh.length?fresh:left)}
function drawLessons(){const next=LESSONS.findIndex(x=>!learned(x.tech));
$('lessons').replaceChildren(...LESSONS.map((x,i)=>{const b=document.createElement('button'),t=document.createElement('span'),n=document.createElement('span'),s=document.createElement('small');
t.textContent=x.tech;n.textContent=x.title;s.textContent=`${learned(x.tech)?'✓ 學會了':LEVEL_NAMES[LEVELS[(TECHS[x.tech]?.[1]||1)-1]]}${learned(x.tech)?'':`　${solvedCount(x.tech)} / ${RULES.learn}`}`;if(i===next)b.className='now';
b.append(t,n,s);b.onclick=()=>openLesson(x.tech,'practice');return b}))}
function startLesson(i,j){lesson=i;quiz=j;const x=LESSONS[i],guide=!solvedCount(x.tech),base=x.boards[j],q=turnBoard(base,guide?0:any(turnsOf(x.tech,base))),s=lessonStep=lessonAnswer(x.tech,q),n=s.reg.length;
const look=dress(1+(Math.random()*9999|0),n,theme.chapters[0]),put1=s.place!=null,todo=new Set(put1?[s.place]:s.kill),rc=k=>[k/n|0,k%n],name=g=>look[g][6];
const e=x.tech==='T1'?{who:'已經放好的棋子',why:'同橫排、同直排、同區和周圍 8 格都不能再放。'}:explain(s,name),ask=put1?'在那一格快速點兩下，放上棋子。':`可以打叉的有 ${todo.size} 格，各點一下。`,given=q.cells.join('');
const basis={zone:s.zone,focus:put1?[]:s.focus.map(rc)};let hint=guide?basis:null;recent[x.tech]=[...(recent[x.tech]||[]),j].slice(-5);
$('lesson-title').textContent=`${x.tech} ${x.title}`;$('lesson-idea').textContent=words(x.idea,theme.chapters[0]);$('lesson-next').hidden=true;$('lesson-other').hidden=!learned(x.tech);$('lesson-other').textContent=i<LESSONS.length-1?`去練 ${LESSONS[i+1].tech}`:'全部技巧';$('lesson-show').hidden=guide;
const say=t=>$('lesson-msg').textContent=words(t,theme.chapters[0]),head=guide?'引導題｜':'';
say(head+(put1&&!guide?ask:`看${!guide||!s.zone?'':'藍框的'}${e.who}，${ask}`));
practice=createBoard($('lesson-board'),{regions:s.reg},look,()=>{},q.cells.join(''),{tap(r,c,dragging,twice){const k=r*n+c;let v=practice.state[r][c];if(!todo.size||twice&&!put1)return;
// 要放棋子的題目：點一下只是自己做記號，點兩下才算作答
if(put1&&!twice&&given[k]==='0'){if(dragging&&v)return;practice.state[r][c]=v?0:1;practice.draw(hint);return Sound.play('mark')}
if(put1&&given[k]==='0'){v=practice.state[r][c]=0;practice.draw(hint)}
if(put1&&!todo.has(k)&&s.also.includes(k)&&!v){todo.clear();todo.add(k)}
if(!todo.has(k)){if(dragging||v===1&&!put1)return;Sound.play('error');say(v?'這格已經處理好了，看看其他格子。':!put1&&s.focus.includes(k)?'這格是推理依據，棋子可能就在這裡，不能打叉。'
:x.tech==='T1'?'這格沒有被擋到。看棋子的同橫排、同直排、同區和周圍 8 格。':put1?`這格還不能確定。找找看哪${x.tech==='T2'?'個區域':'一排'}只剩一格能放。`:`這格還不能確定。先看${e.who}能放的格子在哪裡。`);return}
todo.delete(k);if(!todo.size)hint=null;practice.state[r][c]=put1?2:1;practice.draw(hint);if(todo.size)Sound.play('mark');
if(todo.size)return say(`${head}對！還有 ${todo.size} 格。`);
const before=learned(x.tech);(Store.data.drills[x.tech]??={})[j]=1;Store.save();const now=learned(x.tech),left=RULES.learn-solvedCount(x.tech);Sound.play(now&&!before?'win':put1?'place':'mark');
say(`答對了！${e.why.replace('標示的格子','這些格子')}${now&&!before?'🎉 這個技巧學會了，想練可以再練。':now?'':`再答對 ${left} 題就學會。`}`);
$('lesson-show').hidden=true;$('lesson-next').hidden=false;$('lesson-other').hidden=!now}});
$('lesson-show').onclick=()=>{hint=basis;practice.draw(hint);say(put1?`看藍框的${e.who}。`:s.zone?`藍框是${e.who}，裡面有圓點的是能放的格子。`:`框起來的是${e.who}。`)};
practice.draw(hint)}
$('lesson-next').onclick=()=>startLesson(lesson,nextQuiz(lesson));
$('lesson-other').onclick=()=>lesson<LESSONS.length-1?startLesson(lesson+1,nextQuiz(lesson+1)):show('practice');
$('lesson-back').onclick=()=>lessonFrom==='game'?play(level):show(lessonFrom);
$('to-practice').onclick=()=>show('practice');$('practice-back').onclick=()=>show('theme');
