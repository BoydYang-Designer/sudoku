// 出題器：先排答案，再長出攤區，直到唯一解
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
function randomSolution(n,p=[]){if(p.length===n)return p;for(const c of shuffle([...Array(n).keys()])){
if(p.includes(c)||(p.length&&Math.abs(c-p[p.length-1])<2))continue;const r=randomSolution(n,[...p,c]);if(r)return r}return null}
function generate(n){for(;;){const sol=randomSolution(n),reg=[...Array(n)].map(()=>Array(n).fill(-1));
sol.forEach((c,r)=>reg[r][c]=r);let left=n*n-n;
while(left){const edge=[];for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(reg[r][c]>=0)for(const [a,b] of [[r+1,c],[r-1,c],[r,c+1],[r,c-1]])if(reg[a]?.[b]===-1)edge.push([a,b,reg[r][c]]);
const [a,b,g]=edge[Math.random()*edge.length|0];reg[a][b]=g;left--}
if(countSolutions(reg)===1)return{regions:reg,solution:sol}}}
// 出指定難度（easy／medium／hard）的題目；需要假設推理的題目不採用
function generateLevel(n,level){for(;;){const p=generate(n);if(gradePuzzle(p.regions)===level)return p}}
const generateEasy=n=>generateLevel(n,'easy'); // tools/admin.html 目前仍使用
