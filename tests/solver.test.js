// 執行：node tests/solver.test.js
const fs=require('fs'),path=require('path');
eval(['solver.js','generator.js'].map(f=>fs.readFileSync(path.join(__dirname,'../js',f),'utf8')).join('\n')+`
for(const n of [5,6,7,8]){const t=Date.now();for(let i=0;i<20;i++){const p=generate(n);if(countSolutions(p.regions)!==1)throw Error('解不唯一')}console.log(n+'x'+n,'平均',(Date.now()-t)/20,'ms')}`);
