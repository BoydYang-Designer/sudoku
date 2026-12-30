// 解題器：數解、找下一步提示
function countSolutions(reg,limit=2){const n=reg.length,col=new Set,used=new Set;let found=0;
(function go(r,prev){if(found>=limit)return;if(r===n){found++;return}
for(let c=0;c<n;c++){const g=reg[r][c];if(col.has(c)||used.has(g)||(r&&Math.abs(c-prev)<2))continue;col.add(c);used.add(g);go(r+1,c);col.delete(c);used.delete(g)}})(0,-9);return found}
// 目前只有 T2、T3（唯一可放格）。T4 之後依規格在此擴充，並用來判定難度
function findHint(reg,state){const n=reg.length,all=[];for(let r=0;r<n;r++)for(let c=0;c<n;c++)all.push([r,c]);
const stalls=all.filter(([r,c])=>state[r][c]===2);
const open=([r,c])=>state[r][c]!==1&&stalls.every(([a,b])=>a!==r&&b!==c&&reg[a][b]!==reg[r][c]&&(Math.abs(a-r)>1||Math.abs(b-c)>1));
for(const [name,key] of [["攤區",([r,c])=>reg[r][c]],["行",([r])=>r],["列",([,c])=>c]])
for(let k=0;k<n;k++){const unit=all.filter(x=>key(x)===k);if(unit.some(([r,c])=>state[r][c]===2))continue;
const free=unit.filter(open);if(free.length===1)return{cell:free[0],text:`這個${name}只剩一格可以放`}}
return null}
