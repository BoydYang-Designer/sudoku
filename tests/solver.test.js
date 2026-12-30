// 出題器與解題器測試。雙擊 tests/index.html，或執行 node tests/solver.test.js
if(typeof require==='function'){const fs=require('fs'),path=require('path'),vm=require('vm');
for(const f of ['solver.js','generator.js'])vm.runInThisContext(fs.readFileSync(path.join(__dirname,'../js',f),'utf8'))}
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
TESTS.push(['T2～T9 都有實際測到',()=>{for(const {regions:reg,solution:sol} of T9_CASES){const L=createLogic(reg);let s;while(L.left(0).length){s=nextStep(L);check(s,'T9 題解不完');checkStep(reg,sol,L,s);seen[s.tech]=(seen[s.tech]||0)+1;applyStep(L,s)}}
for(const t in TECHS)check(seen[t],t+' 沒測到');return Object.entries(seen).sort().map(([k,v])=>k+' '+v+' 次').join('、')}]);
function runTest([name,fn]){try{return{ok:true,text:`通過｜${name}｜${fn()}`}}catch(e){return{ok:false,text:`失敗｜${name}｜${e.message}`}}}
if(typeof require==='function'){const only=process.argv[2];let bad=0;for(const t of TESTS){if(only&&!t[0].startsWith(only))continue;const r=runTest(t);console.log(r.text);bad+=!r.ok}process.exitCode=bad?1:0}
