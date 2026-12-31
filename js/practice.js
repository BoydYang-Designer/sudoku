// 技巧練習：9 個技巧各有 10 題完整題目，隨機抽題再隨機轉方向、換顏色，從空盤面解到完，操作和關卡相同
// 每題一定要用到該技巧，也不需要更難的。不扣命、提示不限次數；解完 RULES.learn 題就算學會
let lesson=0,quiz=null,practice=null,lessonLook=[],lessonDone=false,lessonFrom='practice',coach=false,lessonTip='';
const solvedCount=t=>Object.keys(Store.data.drills[t]||{}).length,learned=t=>solvedCount(t)>=RULES.learn;
// from 是按「返回」要回去的畫面。上次練到一半的題目會接著練
function openLesson(tech,from){flush();const i=LESSONS.findIndex(x=>x.tech===tech);show('lesson');lessonFrom=from;const d=Store.data.drafts[tech];
if(d&&LESSONS[i].boards[d.j]&&d.m<8)startLesson(i,d.j,d);else startLesson(i,nextQuiz(i))}
// 隨機抽題，避開最近出過的 5 題；還沒學會時不抽解完過的，每解完一題都算進度
const recent={},any=a=>a[Math.random()*a.length|0];
function nextQuiz(i){const{tech,boards}=LESSONS[i],D=Store.data.drills[tech]||{},used=recent[tech]||[];if(!solvedCount(tech)&&!used.length)return 0;
const left=boards.map((_,k)=>k).filter(k=>learned(tech)||!D[k]),fresh=left.filter(k=>!used.includes(k));return any(fresh.length?fresh:left)}
function drawLessons(){const next=LESSONS.findIndex(x=>!learned(x.tech));
$('lessons').replaceChildren(...LESSONS.map((x,i)=>{const b=document.createElement('button'),t=document.createElement('span'),n=document.createElement('span'),s=document.createElement('small');
t.textContent=x.tech;n.textContent=x.title;s.textContent=`${learned(x.tech)?'✓ 學會了':LEVEL_NAMES[LEVELS[(TECHS[x.tech]?.[1]||1)-1]]}${learned(x.tech)?'':`　${solvedCount(x.tech)} / ${RULES.learn}`}`;if(i===next)b.className='now';
b.append(t,n,s);b.onclick=()=>openLesson(x.tech,'practice');return b}))}

const lessonSay=t=>$('lesson-msg').textContent=lessonTip=words(t,theme.chapters[0]),lessonName=g=>lessonLook[g][6];
// T1 只是排除，要配合 T2 才能放棋子
const capOf=x=>Math.max(+x.tech[1],2);
function startLesson(i,j,draft){flush();lesson=i;const x=LESSONS[i],m=draft?draft.m:Math.random()*8|0,look=draft?draft.look:1+(Math.random()*9999|0),rows=turnBoard(x.boards[j],m),regions=rows.map(r=>[...r].map(Number)),n=rows.length,key=rows.join('');
quiz={j,m,look,key,regions,solution:solveWith(regions,capOf(x))};lessonLook=dress(look,n,theme.chapters[0],regions);lessonDone=false;
let cells=draft?.key===key&&draft.cells.length===n*n?[...draft.cells].map((v,k)=>v==='2'&&quiz.solution[k/n|0]!==k%n?'0':v).join(''):'';
recent[x.tech]=[...(recent[x.tech]||[]),j].slice(-5);coach=!solvedCount(x.tech);
$('lesson-title').textContent=`${x.tech} ${x.title}`;$('lesson-idea').textContent=words(x.idea,theme.chapters[0]);lessonButtons();
// T1 練的就是自己排除，不自動打叉
practice=createBoard($('lesson-board'),quiz,lessonLook,onLesson,cells,{auto:()=>x.tech!=='T1'&&Store.data.settings.auto});
lessonSay(cells?'已接續上次的盤面。':`把整題解完。${x.tech==='T1'?'先找只有一格的區域，那格一定有棋子。':`一定會用到 ${x.tech}，卡住就按提示。`}`);if(!cells)coachNow()}
function lessonButtons(){for(const id of['undo','hint','reset'])$('lesson-'+id).hidden=lessonDone;$('lesson-next').hidden=!lessonDone;$('lesson-other').hidden=!lessonDone||!learned(LESSONS[lesson].tech);
$('lesson-other').textContent=lesson<LESSONS.length-1?`去練 ${LESSONS[lesson+1].tech}`:'全部技巧'}
function saveLesson(){const D=Store.data.drafts,t=LESSONS[lesson].tech,cells=practice.dump();if(!lessonDone&&/[^0]/.test(cells)){const{j,m,look,key}=quiz;D[t]={j,m,look,key,cells}}else delete D[t];Store.save()}

// 下一步提示，只用到這一課的技巧為止。T1 課多一種：棋子影響到、但還沒打叉的格子
function lessonNext(){const x=LESSONS[lesson],{regions:reg,solution}=quiz,n=reg.length,h=findHint(reg,practice.state,solution,lessonName,capOf(x));if(x.tech!=='T1'||h?.fix)return h;
const L=createLogic(reg),at=i=>practice.state[i/n|0][i%n],rc=i=>[i/n|0,i%n];
for(const p of L.all.filter(i=>at(i)===2)){const kill=L.all.filter(i=>!at(i)&&L.hits(p,i));
if(kill.length)return{tech:'T1',place:[],kill:kill.map(rc),focus:[],zone:[rc(p)],id:'T1-'+p,who:'棋子',text:`技巧 T1「${x.title}」：同橫排、同直排、同一區和周圍 8 格都不能再放，斜線的 ${kill.length} 格都可以打叉。`}}
return h}
const ours=h=>h.tech===LESSONS[lesson].tech;
const peekText=h=>`${ours(h)?`⭐ 就是這一步，要用 ${h.tech}「${techName(h.tech)}」！`:`這一步用比較簡單的 ${h.tech}「${techName(h.tech)}」：`}看藍框的${h.who}。`;
// 第一次學：走到要用這個技巧的那一步，主動框出要看的地方，每題只框一次
function coachNow(){if(!coach||practice.hint())return false;const h=lessonNext();if(!h||h.fix||!ours(h))return false;coach=false;practice.draw({...h,peek:true});lessonSay(peekText(h)+'想不到就按提示，會標出答案。');return true}
// 第一次按只說技巧和要看哪裡，再按才標出答案
function lessonHint(){if(lessonDone)return;const h=lessonNext(),cur=practice.hint(),full=x=>lessonSay(x.text+(x.kill?.length&&x.tech!=='T1'?'斜線的格子可以打叉。':''));
if(!h)return lessonSay('這題找不到下一步提示');if(h.fix){practice.draw(h);return lessonSay(h.text)}
if(cur&&!cur.fix){practice.draw({...cur,peek:false});return full(cur)}
if(ours(h))coach=false;practice.draw({...h,peek:true});lessonSay(peekText(h)+'想不到再按一次，會標出答案。')}
// 放錯的原因：和已放好的棋子衝突，或放了會讓某區、某排沒地方放
function whyWrong(r,c){const{regions:reg,solution}=quiz,n=reg.length,L=createLogic(reg),i=r*n+c,at=k=>practice.state[k/n|0][k%n],pieces=L.all.filter(k=>at(k)===2);
for(const p of pieces)if(L.hits(p,i))return`這格和已經放好的棋子${(p/n|0)===r?'同一橫排':p%n===c?'同一直排':L.keys[0](p)===L.keys[0](i)?'同一區':'相鄰'}，不能再放。`;
pieces.forEach(L.place);L.all.forEach(k=>{if(at(k)===1&&solution[k/n|0]!==k%n)L.open[k]=false});L.place(i);
for(const t of[0,1,2])for(const k of L.left(t))if(!L.cells(t,k).length)return`棋子不在這格。放這裡的話，${t?`第 ${k+1} ${t===1?'橫排':'直排'}`:`「${lessonName(k)}」`}就沒有地方可以放了。`;
return'棋子不在這格，放下去後面會卡住。先別猜，找確定的那一步，或按提示。'}
function onLesson(what,win,right,r,c){const x=LESSONS[lesson];Sound.play(win?'win':{place:'place',error:'error'}[what]||'mark');
if(win){saveJob=null;lessonDone=true;const before=learned(x.tech);(Store.data.drills[x.tech]??={})[quiz.j]=1;const now=learned(x.tech);saveLesson();lessonButtons();
return lessonSay(`🎉 整題解完了！${now&&!before?`${x.tech}「${x.title}」學會了，想練可以再練。`:now?'':`再解完 ${RULES.learn-solvedCount(x.tech)} 題就學會。`}`)}
later(saveLesson);if(what==='error')return $('lesson-msg').textContent=words(whyWrong(r,c),theme.chapters[0]);
if(practice.hint())return $('lesson-msg').textContent=lessonTip;if(!coachNow())lessonSay('')}
$('lesson-undo').onclick=()=>{if(lessonDone)return;practice.undo();lessonSay('');saveLesson()};
$('lesson-reset').onclick=()=>{practice.reset();lessonSay('');saveLesson()};
$('lesson-hint').onclick=lessonHint;
$('lesson-new').onclick=$('lesson-next').onclick=()=>{saveJob=null;delete Store.data.drafts[LESSONS[lesson].tech];Store.save();startLesson(lesson,nextQuiz(lesson))};
$('lesson-other').onclick=()=>lesson<LESSONS.length-1?openLesson(LESSONS[lesson+1].tech,lessonFrom):show('practice');
$('lesson-back').onclick=()=>lessonFrom==='game'?play(level):show(lessonFrom);
$('to-practice').onclick=()=>show('practice');$('practice-back').onclick=()=>show('theme');
