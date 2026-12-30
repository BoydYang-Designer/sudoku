// 出題器與解題器測試。雙擊 tests/index.html，或執行 node tests/solver.test.js
if(typeof require==='function'){globalThis.window=globalThis;const fs=require('fs'),path=require('path'),vm=require('vm');
for(const f of ['js/solver.js','js/generator.js','js/storage.js','data/themes.js','data/puzzles.js','data/lessons.js','data/rules.js'])vm.runInThisContext(fs.readFileSync(path.join(__dirname,'..',f),'utf8'))}
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
// 用另一套寫法核對每一步推理是否符合該技巧的定義
function checkStep(reg,sol,L,s){const n=reg.length,R=i=>i/n|0,C=i=>i%n,G=i=>reg[R(i)][C(i)],line=([t,k])=>i=>(t===1?R(i):C(i))===k;
const open=L.all.filter(i=>L.open[i]),same=(a,b)=>a.length===b.length&&a.every(x=>b.includes(x)),inA=i=>s.areas.includes(G(i)),inB=i=>s.lines.some(l=>line(l)(i));
if(s.place!=null){check(sol[R(s.place)]===C(s.place),s.tech+' 放錯格');check(open.filter(s.tech==='T2'?inA:inB).length===1,s.tech+' 不是唯一格');return}
check(s.kill.every(i=>L.open[i]&&sol[R(i)]!==C(i)),s.tech+' 排除了正解');
if(s.tech==='T6'){check(same(s.focus,open.filter(s.areas.length?inA:inB)),'T6 依據不完整');
check(s.kill.every(i=>s.focus.every(j=>R(i)===R(j)||C(i)===C(j)||G(i)===G(j)||Math.max(Math.abs(R(i)-R(j)),Math.abs(C(i)-C(j)))===1)),'T6 沒有全部衝突');return}
const k={T4:1,T5:1,T7:2,T8:2}[s.tech]||s.areas.length,byArea=s.tech==='T4'||s.tech==='T7'||s.form==='areas';
check(s.areas.length===k&&s.lines.length===k&&(s.tech!=='T9'||k>2),s.tech+' 數量不符');
if(byArea){check(same(s.focus,open.filter(inA))&&s.focus.every(inB),s.tech+' 條件不成立');check(same(s.kill,open.filter(i=>inB(i)&&!inA(i))),s.tech+' 排除範圍不符')}
else{check(same(s.focus,open.filter(inB))&&s.focus.every(inA),s.tech+' 條件不成立');check(same(s.kill,open.filter(i=>inA(i)&&!inB(i))),s.tech+' 排除範圍不符')}}
const seen={};
const TESTS=[];
for(const [n,lv,count] of [[5,'easy',60],[5,'medium',60],[5,'hard',60],[6,'easy',40],[6,'medium',40],[6,'hard',40],[7,'easy',8],[7,'medium',20],[7,'hard',8],[8,'medium',10]])
TESTS.push([`${n}×${n} ${lv}：${count} 題唯一解、難度正確、每步推理成立、照提示可解完`,()=>{let max=0;const t0=Date.now();
for(let q=0;q<count;q++){const t=Date.now(),{regions:reg,solution:sol}=generateLevel(n,lv);max=Math.max(max,Date.now()-t);
check(countSolutions(reg)===1,'解不唯一');
const L=createLogic(reg);let top=0,s;while(L.left(0).length){s=nextStep(L);check(s,'解不完');checkStep(reg,sol,L,s);seen[s.tech]=(seen[s.tech]||0)+1;top=Math.max(top,TECHS[s.tech][1]);applyStep(L,s)}
check(LEVELS[top-1]===lv,'難度不符');
// 只用較低等級必須解不完，才算真的需要這個等級
if(top>1){const M=createLogic(reg);while(M.left(0).length&&(s=nextStep(M,top-1)))applyStep(M,s);check(M.left(0).length>0,'難度高估')}
// 隨機先放一些正確的叉與棋子，再一路照提示做
const st=reg.map((r,a)=>r.map((_,c)=>sol[a]===c?(Math.random()<.2?2:0):(Math.random()<.2?1:0)));
for(let k=0;st.some((r,a)=>r[sol[a]]!==2);k++){const h=findHint(reg,st,sol);check(h&&h.tech&&k<200,'提示中斷');h.place.forEach(([a,c])=>st[a][c]=2);h.kill.forEach(([a,c])=>{check(st[a][c]===0,'提示了已處理的格子');st[a][c]=1})}
check(findHint(reg,st,sol)===null,'解完後仍有提示');
// 叉錯與放錯都要指出來
const a=q%n,b=(sol[a]+1)%n,e=()=>reg.map(r=>r.map(()=>0));let w=e();w[a][sol[a]]=1;let h=findHint(reg,w,sol);check(h.fix?.length===1&&h.fix[0][0]===a&&h.fix[0][1]===sol[a],'沒指出叉錯');
w=e();w[a][b]=2;h=findHint(reg,w,sol);check(h.fix?.length===1&&h.fix[0][1]===b,'沒指出放錯')}
return `共 ${Date.now()-t0} 毫秒，單題出題最慢 ${max} 毫秒`}]);
// T9 在隨機題中很少見，固定放兩題確保每次都測到
const T9_CASES=[{regions:[[2,2,1,1,0,0],[2,2,1,1,1,1],[2,2,1,4,1,1],[2,3,3,4,4,4],[2,5,5,4,4,4],[5,5,5,4,4,4]],solution:[5,3,0,2,4,1]},{regions:[[0,0,1,1,1,1],[0,1,1,1,1,1],[0,2,2,3,1,4],[3,3,3,3,3,4],[3,3,4,4,4,4],[5,5,5,4,4,4]],solution:[0,4,1,3,5,2]}];
TESTS.push(['T2～T9 都有實際測到',()=>{const fromLessons=LESSONS.flatMap(x=>x.boards).map(b=>{const regions=b.regions.map(r=>[...r].map(Number)),L=createLogic(regions),solution=[];let s;while((s=nextStep(L))){if(s.place!=null)solution[s.place/L.n|0]=s.place%L.n;applyStep(L,s)}return{regions,solution}});
for(const {regions:reg,solution:sol} of [...T9_CASES,...fromLessons]){const L=createLogic(reg);let s;while(L.left(0).length){s=nextStep(L);check(s,'T9 題解不完');checkStep(reg,sol,L,s);seen[s.tech]=(seen[s.tech]||0)+1;applyStep(L,s)}}
for(const t in TECHS)check(seen[t],t+' 沒測到');return Object.entries(seen).sort().map(([k,v])=>k+' '+v+' 次').join('、')}]);
// 題庫：每一關都重新驗證，包含 Python 產生的題目
for(const [key,t] of Object.entries(THEMES))TESTS.push([`題庫 ${t.title}：唯一解、難度、區域相連、難度不倒退`,()=>{const list=PUZZLES[key]||[],rank={easy:0,medium:1,hard:2};check(list.length>=60,'少於 60 關');
check(t.chapters.length&&t.chapters.every((c,i)=>!i||c.to>t.chapters[i-1].to),'章節順序不對');
list.forEach((p,i)=>{const at=`第 ${i+1} 關`,n=p.size,reg=p.regions.map(r=>[...r].map(Number));check(reg.length===n&&reg.every(r=>r.length===n)&&new Set(reg.flat()).size===n,at+' 尺寸不對');
check(countSolutions(reg)===1,at+' 解不唯一');check(gradePuzzle(reg)===p.level,at+' 難度不符');check(analyze(reg).steps.map(s=>s.tech).sort().at(-1)===p.tech,at+' 最高技巧不符');check(RULES.fast[p.size+p.level]>0,at+' 沒有目標時間');
check(new Set(p.solution).size===n&&new Set(p.solution.map((c,r)=>reg[r][c])).size===n&&p.solution.every((c,r)=>!r||Math.abs(c-p.solution[r-1])>1),at+' 解答不合規則');
for(let g=0;g<n;g++){const cells=[];reg.forEach((r,a)=>r.forEach((x,c)=>x===g&&cells.push(a*n+c)));const seenCells=new Set([cells[0]]);for(const q of seenCells)for(const x of cells)if(Math.abs((q/n|0)-(x/n|0))+Math.abs(q%n-x%n)===1)seenCells.add(x);check(seenCells.size===cells.length,at+' 區域斷開')}
const prev=list[i-1];if(i&&i<60)check(n>prev.size||(n===prev.size&&rank[p.level]>=rank[prev.level]),at+' 難度倒退')});return `${list.length} 關`}]);
TESTS.push(['題庫沒有重複的題目（旋轉、鏡射後也算）',()=>{const key=p=>[0,1,2,3,4,5,6,7].map(m=>{const names={};let k=0;return turnBoard({regions:p.regions,cells:p.regions},m).regions.join('/').replace(/\d/g,x=>names[x]??=k++)}).sort()[0];const all=Object.values(PUZZLES).flat().map(key);check(new Set(all).size===all.length,'有重複');return `共 ${all.length} 關`}]);
TESTS.push(['進度：過關推進、重玩不倒退、匯入取較好的紀錄、清除',()=>{const keep=Store.data,save=Store.save;Store.save=()=>{};try{Store.data={wins:0,best:{},themes:{},last:'',drills:{}};
Store.clear('police',1,50);Store.clear('police',2,40);check(Store.clear('police',1,70)===50,'最佳時間錯');check(Store.theme('police').cleared===2&&Store.data.wins===2,'重玩影響進度');check(Store.theme('market').cleared===0,'主題沒有分開');
Store.merge({wins:1,best:{easy5:9},themes:{police:{cleared:1,best:{2:30}},market:{cleared:5,best:{},saves:{6:{key:'x',cells:'0120',sec:3},7:{key:'x',cells:'<b>',sec:3}}}}});
check(Store.theme('police').cleared===2&&Store.theme('police').best[2]===30&&Store.theme('market').cleared===5,'匯入合併錯');check(Store.theme('market').saves[6]&&!Store.theme('market').saves[7],'壞的盤面沒擋下');
Store.data.last='market';Store.wipe();check(Store.theme('police').cleared===0&&!Store.theme('market').saves[6]&&Store.data.wins===0&&Store.data.last==='market','清除紀錄不完整');
let bad=false;try{Store.merge({})}catch(e){bad=true}check(bad,'錯誤格式沒擋下');Store.merge({wins:9,best:{easy5:3}});check(Store.data.wins===9,'舊紀錄檔不能匯入');Store.merge({best:{},lessons:{T1:1},drills:{T2:{4:1}},themes:{police:{cleared:3,best:{},badges:{2:{hit:1,bad:1}},saves:{4:{key:'k',cells:'01',sec:5}}}}});
const old=Store.theme('police').saves[4];check(Store.data.drills.T1[2]&&Store.data.drills.T2[4],'舊的練習紀錄沒接上');check(old.lives===RULES.lives&&old.hints===RULES.hints&&old.crossed,'舊盤面沒補滿命');
check(JSON.stringify(Store.theme('police').badges[2])==='{"hit":1}','獎章合併錯');Store.clear('police',2,9,['fast']);check(Store.theme('police').badges[2].hit&&Store.theme('police').badges[2].fast,'重玩補獎章錯');
const got=r=>BADGES.filter(b=>b.ok({lives:3,hints:3,crossed:false,sec:10,target:45,...r})).map(b=>b.id).join();check(got({})==='hit,safe,brain,fast'&&got({crossed:true})==='safe,brain,fast'&&got({lives:2,hints:2,sec:46})==='','獎章條件錯');return '正常'}finally{Store.data=keep;Store.save=save}}]);
TESTS.push(['技巧練習：每題都真的需要所教的技巧',()=>{check(LESSONS.map(x=>x.tech).join()==='T1,T2,T3,T4,T5,T6,T7,T8,T9','技巧不齊');let c=0;
for(const x of LESSONS)for(const q of x.boards){c++;const reg=q.regions.map(r=>[...r].map(Number)),n=reg.length,cells=[...q.cells.join('')].map(Number),L=createLogic(reg),at=x.tech+' 練習題';
check(countSolutions(reg)===1,at+'解不唯一');const sol=[];(function go(r){if(r===n)return true;for(let k=0;k<n;k++)if(!sol.includes(k)&&(!r||Math.abs(k-sol[r-1])>1)&&!sol.some((a,b)=>reg[b][a]===reg[r][k])){sol.push(k);if(go(r+1))return true;sol.pop()}return false})(0);
cells.forEach((v,i)=>check(v===0||(v===2)===(sol[i/n|0]===i%n),at+'盤面有錯叉或錯放'));
if(x.tech==='T1'){check(cells.filter(v=>v===2).length===1&&!cells.includes(1),at+'盤面不對');continue}
cells.forEach((v,i)=>{if(v===2)L.place(i)});cells.forEach((v,i)=>{if(v===1)L.open[i]=false});const s=nextStep(L);check(s?.tech===x.tech,at+'不需要這個技巧');checkStep(reg,sol,L,s)}return c+' 題'}]);
TESTS.push(['技巧練習：轉方向後技巧、唯一解與答案仍正確',()=>{let c=0;for(const x of LESSONS)for(const q of x.boards){const ok=turnsOf(x.tech,q);check(ok.includes(0),x.tech+' 原題不能用');
for(const m of ok){c++;const p=turnBoard(q,m),a=lessonAnswer(x.tech,p),reg=a.reg,n=reg.length;check(countSolutions(reg)===1,'解不唯一');if(x.tech==='T1')continue;
const L=createLogic(reg),cells=[...p.cells.join('')].map(Number),sol=[];cells.forEach((v,i)=>{if(v===2)L.place(i)});cells.forEach((v,i)=>{if(v===1)L.open[i]=false});
(function go(r){if(r===n)return true;for(let k=0;k<n;k++)if(!sol.includes(k)&&(!r||Math.abs(k-sol[r-1])>1)&&!sol.some((s,b)=>reg[b][s]===reg[r][k])){sol.push(k);if(go(r+1))return true;sol.pop()}return false})(0);
checkStep(reg,sol,L,nextStep(L));check(a.also.every(i=>sol[i/n|0]===i%n),'其他答案不對')}}return `90 題共 ${c} 種變化`}]);
function runTest([name,fn]){try{return{ok:true,text:`通過｜${name}｜${fn()}`}}catch(e){return{ok:false,text:`失敗｜${name}｜${e.message}`}}}
if(typeof require==='function'){const only=process.argv[2];let bad=0;for(const t of TESTS){if(only&&!t[0].startsWith(only))continue;const r=runTest(t);console.log(r.text);bad+=!r.ok}process.exitCode=bad?1:0}
