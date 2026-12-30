// 解題器：數解、逐步推理（T1～T9）、難度判定、提示
// 格子內部用編號 i = 橫排*n + 直排；對外一律用 [橫排, 直排]
function countSolutions(reg,limit=2){const n=reg.length,col=new Set,used=new Set;let found=0;
(function go(r,prev){if(found>=limit)return;if(r===n){found++;return}
for(let c=0;c<n;c++){const g=reg[r][c];if(col.has(c)||used.has(g)||(r&&Math.abs(c-prev)<2))continue;col.add(c);used.add(g);go(r+1,c);col.delete(c);used.delete(g)}})(0,-9);return found}

// 技巧編號 → [名稱, 等級]。等級：1 簡單、2 普通、3 困難
const TECHS={T2:['區域唯一格',1],T3:['橫直排唯一格',1],T4:['區域鎖定一排',2],T5:['一排鎖定區域',2],T6:['共同禁區',2],T7:['兩區占兩排',3],T8:['兩排含兩區',3],T9:['多區多排組合',3]};
const LEVELS=['easy','medium','hard'];

// 盤面推理狀態。T1（放置後排除同排、同區、相鄰）在 place() 裡自動完成
function createLogic(reg){const n=reg.length,all=[...Array(n*n).keys()],row=i=>i/n|0,col=i=>i%n,area=i=>reg[row(i)][col(i)];
const keys=[area,row,col],open=all.map(()=>true),done=keys.map(()=>new Set);
const hits=(i,j)=>i!==j&&(keys.some(k=>k(i)===k(j))||(Math.abs(row(i)-row(j))<2&&Math.abs(col(i)-col(j))<2));
const cells=(t,k)=>all.filter(i=>open[i]&&keys[t](i)===k),left=t=>[...Array(n).keys()].filter(k=>!done[t].has(k));
function place(i){keys.forEach((k,t)=>done[t].add(k(i)));all.forEach(j=>{if(j===i||hits(i,j))open[j]=false})}
return{n,all,keys,open,done,hits,cells,left,place}}

// 從 list 選 k 個的所有組合
function combos(list,k){const out=[];(function go(from,pick){if(pick.length===k){out.push(pick);return}
for(let i=from;i<list.length;i++)go(i+1,[...pick,list[i]])})(0,[]);return out}

// 找下一步，永遠先試簡單的技巧。
// 回傳 {tech, place 或 kill, focus 推理依據的格子, areas 相關區域, lines 相關的排 [1橫 2直, 編號]}；null 表示推不動
function nextStep(L,maxLevel=3){const{keys,open,hits,cells,left,all}=L,[area]=keys,uniq=a=>[...new Set(a)];
const kill=(tech,list,focus,areas,lines)=>{list=list.filter(i=>open[i]);return list.length?{tech,kill:list,focus,areas,lines}:null};
for(const t of [0,1,2])for(const k of left(t)){const c=cells(t,k);
if(c.length===1)return{tech:t?'T3':'T2',place:c[0],focus:c,areas:t?[]:[k],lines:t?[[t,k]]:[]}}
if(maxLevel<2)return null;let s;
for(const g of left(0)){const c=cells(0,g);for(const t of [1,2]){const ks=uniq(c.map(keys[t]));
if(ks.length===1&&(s=kill('T4',cells(t,ks[0]).filter(i=>area(i)!==g),c,[g],[[t,ks[0]]])))return s}}
for(const t of [1,2])for(const k of left(t)){const c=cells(t,k),gs=uniq(c.map(area));
if(gs.length===1&&(s=kill('T5',cells(0,gs[0]).filter(i=>keys[t](i)!==k),c,gs,[[t,k]])))return s}
for(const t of [0,1,2])for(const k of left(t)){const c=cells(t,k);
if(c.length&&(s=kill('T6',all.filter(i=>keys[t](i)!==k&&c.every(j=>hits(i,j))),c,t?[]:[k],t?[[t,k]]:[])))return s}
if(maxLevel<3)return null;
for(let k=2;k<left(0).length;k++)for(const t of [1,2]){
for(const gs of combos(left(0),k)){const c=gs.flatMap(g=>cells(0,g)),ks=uniq(c.map(keys[t]));
if(ks.length===k&&(s=kill(k===2?'T7':'T9',ks.flatMap(x=>cells(t,x)).filter(i=>!gs.includes(area(i))),c,gs,ks.map(x=>[t,x]))))return{...s,form:'areas'}}
for(const ks of combos(left(t),k)){const c=ks.flatMap(x=>cells(t,x)),gs=uniq(c.map(area));
if(gs.length===k&&(s=kill(k===2?'T8':'T9',gs.flatMap(g=>cells(0,g)).filter(i=>!ks.includes(keys[t](i))),c,gs,ks.map(x=>[t,x]))))return{...s,form:'lines'}}}
return null}
function applyStep(L,s){if(s.place!=null)L.place(s.place);else s.kill.forEach(i=>L.open[i]=false)}

// 完整試解：level 是必須用到的最高等級，解不完為 0（需要假設推理）
function analyze(reg){const L=createLogic(reg),steps=[];let level=1;
while(L.left(0).length){const s=nextStep(L);if(!s)return{level:0,steps};applyStep(L,s);steps.push(s);level=Math.max(level,TECHS[s.tech][1])}
return{level,steps}}
const gradePuzzle=reg=>LEVELS[analyze(reg).level-1]||null;

// 提示：先檢查放錯、叉錯，再找下一步。areaName 可把區域編號換成主題名稱
function findHint(reg,state,solution,areaName=g=>`第 ${g+1} 區`){const n=reg.length,rc=i=>[i/n|0,i%n],L=createLogic(reg),at=i=>state[i/n|0][i%n];
const wrong=v=>L.all.filter(i=>at(i)===v&&(solution[i/n|0]===i%n)!==(v===2));
const badPiece=wrong(2),badMark=wrong(1);
if(badPiece.length)return{tech:null,fix:badPiece.map(rc),text:'標示的格子放錯了，請先清除'};
if(badMark.length)return{tech:null,fix:badMark.map(rc),text:'標示的格子不該打叉，請先清除'};
L.all.forEach(i=>{if(at(i)===2)L.place(i)});L.all.forEach(i=>{if(at(i)===1)L.open[i]=false});
if(!L.left(0).length)return null;
const s=nextStep(L);if(!s)return null;
return{tech:s.tech,place:s.place!=null?[rc(s.place)]:[],kill:(s.kill||[]).map(rc),focus:s.focus.map(rc),
who:explain(s,areaName).who,zone:zoneOf(s,reg),id:JSON.stringify([s.tech,s.areas,s.lines]),text:`技巧 ${s.tech}「${TECHS[s.tech][0]}」：${explain(s,areaName).why}`}}
// 這一步要看的是整排（true）還是整區
const byLine=s=>s.tech==='T3'||s.tech==='T5'||s.form==='lines'||!s.areas.length;
// 要看的整區或整排的所有格子，給盤面畫框
function zoneOf(s,reg){return reg.flatMap((row,r)=>row.map((g,c)=>[r,c,g])).filter(([r,c,g])=>byLine(s)?s.lines.some(([t,i])=>(t===1?r:c)===i):s.areas.includes(g)).map(([r,c])=>[r,c])}
// 技巧練習：把題目旋轉或鏡射成 8 種方向之一（m 是 0～7，0 是原樣）
function turnBoard(q,m){const turn=g=>{g=g.map(r=>[...r]);if(m&4)g=g[0].map((_,c)=>g.map(r=>r[c]));if(m&2)g.reverse();if(m&1)g.forEach(r=>r.reverse());return g.map(r=>r.join(''))};return{regions:turn(q.regions),cells:turn(q.cells)}}
// 練習題的答案：T1 是棋子影響到的格子，其他當場推算。also 是同技巧也能放的其他格
function lessonAnswer(tech,q){const reg=q.regions.map(r=>[...r].map(Number)),cells=[...q.cells.join('')].map(Number),L=createLogic(reg);
if(tech==='T1'){const at=cells.indexOf(2);return{tech,reg,kill:L.all.filter(i=>L.hits(i,at)&&!cells[i]),focus:[at]}}
cells.forEach((v,i)=>{if(v===2)L.place(i)});cells.forEach((v,i)=>{if(v===1)L.open[i]=false});const s=nextStep(L);
const also=s.place==null?[]:(tech==='T2'?[0]:[1,2]).flatMap(t=>L.left(t).map(k=>L.cells(t,k)).filter(c=>c.length===1).map(c=>c[0]));return{reg,...s,also,zone:zoneOf(s,reg)}}
// 旋轉後先找到的技巧可能變成別種（例如 T7 變 T8），只留仍然教同一個技巧的方向
const turnsOf=(tech,q)=>[0,1,2,3,4,5,6,7].filter(m=>lessonAnswer(tech,turnBoard(q,m)).tech===tech);
// 把一步推理寫成白話。who 是要看的區域或排，why 是完整理由（提示與技巧練習共用）
function explain(s,areaName){const k=s.areas.length,A=s.areas.map(g=>`「${areaName(g)}」`).join('、'),B=s.lines.map(([t,i])=>`第 ${i+1} ${t===1?'橫排':'直排'}`).join('、');
const why={T2:()=>`${A}只剩這一格可以放。`,T3:()=>`${B}只剩這一格可以放。`,
T4:()=>`${A}能放的格子全在${B}，所以這排的其他區都不能放。`,
T5:()=>`${B}能放的格子全屬於${A}，所以這區在別排的格子都不能放。`,
T6:()=>`不管${A||B}放在哪一格，都會擋到標示的格子，所以那裡不能放。`,
multi:()=>s.form==='areas'?`${A}這 ${k} 區能放的格子只落在${B}，剛好占滿這 ${k} 排，所以這些排的其他區都不能放。`
:`${B}這 ${k} 排能放的格子只屬於${A}，剛好用掉這 ${k} 區，所以這些區在別排的格子都不能放。`};
return{who:byLine(s)?B:A,why:(why[s.tech]||why.multi)()}}
