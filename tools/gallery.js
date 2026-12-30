// 圖庫工具：admin.html 的「圖庫」分頁和 prompt.html 共用。圖片清單來自 data/themes.js 的 imageSlots()，加主題或章節會自動出現
{const box=document.getElementById('gallery'),E=(t,x)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;return e},B=(x,fn)=>{const b=E('button',x);b.onclick=()=>fn(b);return b};
box.innerHTML=`<p><b>補圖步驟</b></p><ol><li>在清單點一張圖，按「複製 Prompt」，拿去繪圖工具畫。</li><li>用「加入圖片」選畫好的圖。工具會去掉白底、縮成 384 像素。</li><li>按「下載這張 PNG」，放進清單上寫的資料夾，檔名要完全一樣。</li><li>重新整理遊戲就會看到。補一張就生效一張，沒補的繼續用符號代替。</li><li>要讓手機也看到，在 GitHub Desktop Commit 再 Push。</li></ol>
<p id="g-tot" role="status"></p><p><select id="g-th" aria-label="主題"></select> <label><input type="checkbox" id="g-only">只看缺圖</label></p><div class="wrap"><table id="g-tbl"></table></div>
<h3>Prompt：<span id="g-name"></span></h3>
<p><input id="g-sty" list="g-list" value="cute flat vector, thick outline" aria-label="畫風"><datalist id="g-list"><option value="cute flat vector, thick outline"><option value="soft watercolor picture book"><option value="handmade clay miniature"><option value="detailed 32-bit pixel art"><option value="retro screen-print poster"></datalist>
<input id="g-more" placeholder="其他細節（建議用英文）" aria-label="其他細節"> <select id="g-tool" aria-label="繪圖工具"><option value="">一般對話式繪圖工具</option><option value="mj">Midjourney</option></select></p>
<textarea id="g-out" aria-label="產生的 prompt"></textarea><p><button id="g-cp">複製 Prompt</button> <button id="g-all">產生整個主題的 Prompt</button></p><p>同一套圖請固定一種畫風。先畫一張滿意的，之後每張都附上它當參考圖，風格會更一致。</p>
<h3>圖片：<span id="g-name2"></span></h3><p>加入圖片 <input type="file" id="g-up" accept="image/*" multiple> <label><input type="checkbox" id="g-bg" checked>去掉白底</label></p><div id="g-cands"></div>
<p><button id="g-png">下載這張 PNG</button> <button id="g-del">刪除套用中的圖</button></p>
<details><summary>備份與一次匯出</summary><p>候選圖只存在這台電腦的瀏覽器，請定期備份。</p><p><button id="g-bak">備份圖庫</button> 還原 <input type="file" id="g-res" accept=".json"></p><p>不想一張一張放的話，可以匯出 images.js，覆蓋 data/images.js。它會優先於資料夾裡的 PNG。</p><p><button id="g-exp">匯出 images.js</button></p></details><p id="g-msg" role="status"></p>`;
const g=id=>document.getElementById('g-'+id),say=m=>g('msg').textContent=m,found={},every=Object.keys(THEMES).flatMap(imageSlots);let lib={},db,slot;
for(const[k,t]of Object.entries(THEMES))g('th').add(new Option(t.title,k));
const has=x=>window.IMAGES?.[x.id]||found[x.id],state=x=>window.IMAGES?.[x.id]?'已有（images.js）':found[x.id]?'已有（資料夾）':lib[x.id]?.list.length?'圖庫有圖，還沒放進資料夾':'缺圖';
const now=()=>every.find(x=>x.id===slot),copy=(text,b)=>{const t=E('textarea',text);document.body.append(t);t.select();let ok=false;try{ok=document.execCommand('copy')}catch(e){}t.remove();if(ok){const o=b.textContent;b.textContent='已複製';setTimeout(()=>b.textContent=o,900)}else window.prompt('請手動複製',text)};
const down=(name,href)=>{const a=E('a');a.href=href;a.download=name;a.click()},file=(name,text)=>down(name,URL.createObjectURL(new Blob([text])));
const save=()=>{if(!db)return say('這個瀏覽器無法自動保存，離開前請備份');db.transaction('s','readwrite').objectStore('s').put(lib,'lib')};
const ask=x=>{const more=g('more').value.trim();return`Simple game icon of ${x.en}. Style: ${g('sty').value}.${more?' '+more+'.':''} Single object centered, the whole object visible, readable at small size, plain white background`+(g('tool').value==='mj'?' --ar 1:1 --no text, letters, watermark, logo':', square 1:1. No text, no logos, no watermark.')};
const text=()=>g('out').value=ask(now());
function draw(){const list=imageSlots(g('th').value),miss=every.filter(x=>!has(x)),count=u=>miss.filter(x=>x.use===u).length;if(!list.some(x=>x.id===slot))slot=list[0].id;
g('tot').textContent=`全部主題共 ${every.length} 張，還缺 ${miss.length} 張：棋子 ${count('piece')}、章節人物與工具 ${count('target')}${every.some(x=>x.use==='mark')?`、打叉 ${count('mark')}`:''}。棋子最常看到，建議先補。`;
const tr=(...c)=>{const r=E('tr');for(const x of c){const d=E('td');d.append(x);r.append(d)}return r};
g('tbl').replaceChildren(tr('圖片','用在哪裡','狀態','放的位置與檔名',''),...list.filter(x=>!g('only').checked||!has(x)).map(x=>{const b=B(x.n,()=>{slot=x.id;draw()});b.setAttribute('aria-pressed',x.id===slot);return tr(b,x.note,state(x),x.dir+'/'+x.f,B('複製檔名',b=>copy(x.f,b)))}));
g('name').textContent=g('name2').textContent=`${now().n}（${now().f}）`;const e=lib[slot];
g('cands').replaceChildren(...(e?.list||[]).map((u,i)=>{const b=B('',()=>{e.use=i;save();draw()}),m=E('img');m.src=u;m.width=m.height=90;m.style.objectFit='contain';m.alt='候選 '+(i+1);b.append(m,i===e.use?'套用中':'套用');b.setAttribute('aria-pressed',i===e.use);return b}));g('png').disabled=g('del').disabled=!e?.list.length;text()}
// 從四邊往內把接近白色的底變透明，圖案裡面的白色不受影響
function clearWhite(c){const x=c.getContext('2d'),w=c.width,h=c.height,d=x.getImageData(0,0,w,h),p=d.data,white=i=>p[i*4+3]>0&&Math.min(p[i*4],p[i*4+1],p[i*4+2])>232,todo=[],seen=new Uint8Array(w*h),add=i=>{if(!seen[i]){seen[i]=1;if(white(i)||!p[i*4+3])todo.push(i)}};
for(let i=0;i<w;i++){add(i);add((h-1)*w+i)}for(let i=0;i<h;i++){add(i*w);add(i*w+w-1)}
while(todo.length){const i=todo.pop();p[i*4+3]=0;if(i%w)add(i-1);if(i%w<w-1)add(i+1);if(i>=w)add(i-w);if(i<w*(h-1))add(i+w)}x.putImageData(d,0,0)}
async function shrink(f){const m=await createImageBitmap(f),k=Math.min(1,384/Math.max(m.width,m.height)),c=E('canvas');c.width=Math.round(m.width*k);c.height=Math.round(m.height*k);c.getContext('2d').drawImage(m,0,0,c.width,c.height);if(g('bg').checked)clearWhite(c);return c.toDataURL('image/png')}
g('up').onchange=async e=>{const id=slot;try{for(const f of e.target.files){const u=await shrink(f),x=lib[id]??={list:[],use:0};x.use=x.list.push(u)-1}say('已加入，按「下載這張 PNG」放進資料夾就會生效')}catch(x){say('有檔案無法讀取')}e.target.value='';save();draw()};
g('png').onclick=()=>{const x=now(),e=lib[slot];down(x.f,e.list[e.use]);say(`請把 ${x.f} 放進 ${x.dir}/。瀏覽器如果改成 ${x.f.replace('.png',' (1).png')}，請改回 ${x.f}`)};
g('del').onclick=()=>{const x=lib[slot];x.list.splice(x.use,1);x.use=0;if(!x.list.length)delete lib[slot];save();draw()};
g('exp').onclick=()=>{const o={...window.IMAGES};for(const x of every){const e=lib[x.id];if(e?.list.length)o[x.id]=e.list[e.use]}for(const k in o)if(!every.some(x=>x.id===k))delete o[k];file('images.js','window.IMAGES='+JSON.stringify(o));say('請用下載的 images.js 覆蓋 data/images.js')};
g('bak').onclick=()=>file('image-library.json',JSON.stringify(lib));
g('res').onchange=async e=>{try{const d=JSON.parse(await e.target.files[0].text());if(!Object.values(d).every(v=>Array.isArray(v.list)&&v.list.every(u=>String(u).startsWith('data:image/'))))throw 0;lib=d;save();draw();say('已還原')}catch(x){say('備份檔格式不符')}e.target.value=''};
g('th').onchange=g('only').onchange=draw;for(const i of['sty','more','tool'])g(i).oninput=text;g('cp').onclick=()=>copy(g('out').value,g('cp'));
g('all').onclick=()=>g('out').value=imageSlots(g('th').value).map(x=>`【${x.n} ${x.f}】\n${ask(x)}`).join('\n\n');
for(const x of every){const m=new Image();m.onload=()=>{found[x.id]=true;draw()};m.src=`../${x.dir}/${x.f}`}draw();
try{const q=indexedDB.open('img-lib',1);q.onupgradeneeded=()=>q.result.createObjectStore('s');q.onsuccess=()=>{db=q.result;const r=db.transaction('s').objectStore('s').get('lib');r.onsuccess=()=>{lib=r.result||lib;draw()}}}catch(e){}}
