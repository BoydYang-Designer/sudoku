// 圖庫工具：admin.html 的「圖庫」分頁和 prompt.html 共用。圖片清單、尺寸和 Prompt 內容來自 data/themes.js 的 imageSlots()，加主題或章節會自動出現
{const box=document.getElementById('gallery'),E=(t,x)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;return e},B=(x,fn)=>{const b=E('button',x);b.onclick=()=>fn(b);return b};
const USES={piece:'盤面棋子',crowd:'街道人潮',bg:'背景',scene:'封面與彈窗',icon:'桌面圖示',target:'章節人物與工具',mark:'打叉'};
box.innerHTML=`<p><b>補圖步驟</b></p><ol><li>在清單點一張圖，按「複製 Prompt」，拿去繪圖工具畫。標 ⭐ 的先畫，畫風滿意再畫其他張。</li><li>用「加入圖片」選畫好的圖。工具會自動去背、裁切、縮到正確尺寸。</li><li>看下面的「實際大小預覽」，縮小後還看得清楚才算合格。</li><li>按「存進遊戲資料夾」，或下載後自己放進清單上的位置，檔名要完全一樣。</li><li>重新整理遊戲就會看到。補一張就生效一張，沒補的維持現在的樣子。</li><li>要讓手機也看到，在 GitHub Desktop Commit 再 Push。</li></ol>
<p id="g-tot" role="status"></p><p><select id="g-th" aria-label="主題"></select> <select id="g-use" aria-label="種類"></select> <label><input type="checkbox" id="g-only">只看缺圖</label></p><div class="wrap" style="max-height:420px;overflow:auto"><table id="g-tbl"></table></div>
<h3>Prompt：<span id="g-name"></span></h3>
<p>畫風 <input id="g-sty" list="g-list" size="60" value="cute hand-drawn mobile game art, thick dark brown outline, flat colors with simple soft shading" aria-label="畫風"><datalist id="g-list"><option value="cute hand-drawn mobile game art, thick dark brown outline, flat colors with simple soft shading"><option value="cute flat vector, thick outline"><option value="soft watercolor picture book"><option value="handmade clay miniature"><option value="detailed 32-bit pixel art"><option value="retro screen-print poster"></datalist></p>
<p><input id="g-more" size="40" placeholder="其他細節（建議用英文）" aria-label="其他細節"> <select id="g-tool" aria-label="繪圖工具"><option value="">一般對話式繪圖工具</option><option value="mj">Midjourney</option></select></p>
<textarea id="g-out" style="height:170px" aria-label="產生的 prompt"></textarea><p><button id="g-cp">複製 Prompt</button> <button id="g-all">產生清單上全部的 Prompt</button></p><p>同一套圖請固定一種畫風。⭐ 滿意後，之後每張都附上同類的 ⭐ 當參考圖，並加一句 same art style as the reference image，風格會更一致。</p>
<h3>圖片：<span id="g-name2"></span></h3><p>加入圖片 <input type="file" id="g-up" accept="image/*" multiple> <label><input type="checkbox" id="g-bg" checked>自動去背</label></p><p>檔名和清單相同時（例如 chicken.png），會自動分到那一張，可以一次選很多張。</p><div id="g-cands"></div>
<div id="g-see"></div>
<p><button id="g-dir">選遊戲資料夾</button> <button id="g-put">存進遊戲資料夾</button> <button id="g-puta">全部存進去</button> <button id="g-png">下載這張圖</button> <button id="g-del">刪除套用中的圖</button></p><p id="g-msg" role="status"></p>
<details><summary>備份與一次匯出</summary><p>候選圖只存在這台電腦的瀏覽器，請定期備份。</p><p><button id="g-bak">備份圖庫</button> 還原 <input type="file" id="g-res" accept=".json"></p><p>不想一張一張放的話，可以匯出 images.js，覆蓋 data/images.js。它會優先於資料夾裡的圖。背景圖很大，不會放進去，請另外存進資料夾。</p><p><button id="g-exp">匯出 images.js</button></p></details>`;
const g=id=>document.getElementById('g-'+id),say=m=>g('msg').textContent=m,found={},every=Object.keys(THEMES).flatMap(imageSlots);let lib={},db,slot,root;
for(const[k,t]of Object.entries(THEMES))g('th').add(new Option(t.title,k));
const kindOf=x=>x.kind||x.use,has=x=>window.IMAGES?.[x.id]||found[x.id],state=x=>window.IMAGES?.[x.id]?'已有（images.js）':found[x.id]?'已有（資料夾）':lib[x.id]?.list.length?'圖庫有圖，還沒放進資料夾':'缺圖';
const now=()=>every.find(x=>x.id===slot),copy=(text,b)=>{const t=E('textarea',text);document.body.append(t);t.select();let ok=false;try{ok=document.execCommand('copy')}catch(e){}t.remove();if(ok){const o=b.textContent;b.textContent='已複製';setTimeout(()=>b.textContent=o,900)}else window.prompt('請手動複製',text)};
const down=(name,href)=>{const a=E('a');a.href=href;a.download=name;a.click()},file=(name,text)=>down(name,URL.createObjectURL(new Blob([text])));
const save=()=>{if(!db)return say('這個瀏覽器無法自動保存，離開前請備份');db.transaction('s','readwrite').objectStore('s').put(lib,'lib')};

// ---------- Prompt ----------
const KEY='Background: one flat solid pure magenta color #FF00FF filling the whole canvas, no gradient, no floor, no cast shadow, no glow. Do not use magenta or hot pink in the artwork.';
const ASK={
piece:x=>`Game piece for a Taiwanese night market puzzle game: one food stall with its owner. ${x.en}. Straight front view. Chibi owner, waist up, standing behind a small simple cart. The food or game prop is oversized and is the first thing you notice, the face is large and friendly. It will be shown at only 44 pixels, so use a few big clear shapes and no tiny details. The sign board is blank. Whole stall visible, centered, fills about 90% of the frame. ${KEY}`,
crowd:x=>`Pedestrians for a Taiwanese night market street game tile: ${x.en}. Straight front view, full bodies, all standing on the same level, chibi proportions with large heads. Casual clothes in soft muted colors, calmer than the food stalls. It will be shown at only ${x.crowd==='big'||x.crowd==='mid'?40:32} pixels, so use simple big shapes and faces with only dots for eyes. People only: no street, no stall, no cart, no lamps. The group is centered, stays close together and fills about 90% of the frame. ${KEY}`,
bg:x=>`Vertical phone game background, no main character: ${x.en}. Night scene, warm lights, deep purple and dark blue shadows. Composition: the interesting details are in the top 20% and the bottom 20% of the picture. The middle 60% will be covered by a game board, so keep it dark, calm, blurry and low contrast. Only tiny distant people. All signs and banners are blank.`,
scene:x=>`Picture for a pop-up window in a cute Taiwanese night market game: ${x.en}. Simple composition with one clear focus, readable at 96 pixels. Signs are blank. Centered, fills about 90% of the frame. ${KEY}`,
icon:x=>`Mobile app icon: ${x.en}. One big simple shape, readable at 60 pixels, dark purple night background that fills the whole square to every edge. Do not draw rounded corners or a frame.`};
const ask=x=>{const more=g('more').value.trim(),size=x.kind==='bg'?'9:16':'1:1',body=x.kind?ASK[x.kind](x):`Simple game icon of ${x.en}. Single object centered, the whole object visible, readable at small size, plain white background.`;
return`${body} Style: ${g('sty').value}.${more?' '+more+'.':''}`+(g('tool').value==='mj'?` --ar ${size} --no text, letters, numbers, watermark, logo`:` ${x.kind==='bg'?'Vertical 9:16, at least 1080x1920 pixels':'Square 1:1'}. No text, no letters, no numbers, no logos, no watermark.`)};
const text=()=>g('out').value=ask(now());

// ---------- 清單 ----------
const shownList=()=>imageSlots(g('th').value).filter(x=>(!g('use').value||kindOf(x)===g('use').value)&&(!g('only').checked||!has(x)));
function drawUses(){const l=imageSlots(g('th').value);g('use').replaceChildren(new Option('全部種類',''),...[...new Set(l.map(kindOf))].map(u=>new Option(USES[u],u)))}
function draw(){const all=imageSlots(g('th').value),list=shownList(),miss=all.filter(x=>!has(x));if(!all.some(x=>x.id===slot))slot=all[0].id;
g('tot').textContent=`${THEMES[g('th').value].title}共 ${all.length} 張，還缺 ${miss.length} 張${miss.length?'：'+[...new Set(miss.map(kindOf))].map(u=>`${USES[u]} ${miss.filter(x=>kindOf(x)===u).length}`).join('、'):''}。全部主題共 ${every.length} 張，還缺 ${every.filter(x=>!has(x)).length} 張。`;
const tr=(...c)=>{const r=E('tr');for(const x of c){const d=E('td');d.append(x);r.append(d)}return r};
g('tbl').replaceChildren(tr('圖片','用在哪裡','成品尺寸','狀態','放的位置與檔名',''),...list.map(x=>{const b=B((x.first?'⭐ ':'')+x.n,()=>{slot=x.id;draw()});b.setAttribute('aria-pressed',x.id===slot);return tr(b,x.note,`${x.w}×${x.h} ${x.ext.toUpperCase()}`,state(x),x.dir+'/'+x.f,B('複製檔名',b=>copy(x.f,b)))}));
g('name').textContent=g('name2').textContent=`${now().n}（${now().f}，${now().w}×${now().h}）`;const e=lib[slot];
g('cands').replaceChildren(...(e?.list||[]).map((u,i)=>{const b=B('',()=>{e.use=i;save();draw()}),m=E('img');m.src=u;m.width=m.height=90;m.style.objectFit='contain';m.alt='候選 '+(i+1);b.append(m,i===e.use?'套用中':'套用');b.setAttribute('aria-pressed',i===e.use);return b}));
for(const i of['png','del','put'])g(i).disabled=!e?.list.length;g('put').hidden=g('puta').hidden=g('dir').hidden=!window.showDirectoryPicker;preview();text()}

// ---------- 實際大小預覽：棋子和人潮放在 9 種區域顏色上，背景放在手機畫面後面 ----------
const STREET={small:'ew',corner:'es',cross:'nesw',end:'e',single:'',mid:'esw',big:'nesw'},CORNER={mid:'12',big:'0123'};
function preview(){const x=now(),u=lib[slot]?.list[lib[slot].use]||window.IMAGES?.[slot]||(found[slot]?`../${x.dir}/${x.f}`:''),see=g('see');see.replaceChildren();if(!u||!['piece','crowd','bg','scene'].includes(x.kind))return;
const row=E('div');row.style.cssText='display:flex;flex-wrap:wrap;gap:4px;align-items:end';see.append(E('p','實際大小預覽（手機上看到的大小）'),row);
if(x.kind==='bg'){const p=E('div');p.style.cssText=`position:relative;width:195px;height:422px;border-radius:14px;overflow:hidden;background:linear-gradient(#160c2b80,#160c2b80),url("${u}") center/cover`;const b=E('div');b.style.cssText='position:absolute;left:6px;top:95px;width:183px;height:183px;box-sizing:border-box;border:3px solid #d7342f;border-radius:6px;background:conic-gradient(#ffa53d 25%,#82bdff 0 50%,#9ad152 0 75%,#ffc6de 0)';const t=E('div','提示文字會出現在這裡');t.style.cssText='position:absolute;top:290px;width:100%;text-align:center;color:#fff4dc;font-size:9px;text-shadow:0 1px 2px #000';p.append(b,t);row.append(p);return}
if(x.kind==='scene'){const m=E('img');m.src=u;m.width=m.height=96;row.append(m);return}
for(const c of C){const d=E('div');d.style.cssText=`width:44px;height:44px;background:${c}`;const put=(img,size)=>{d.style.backgroundImage=img;d.style.backgroundSize=size;d.style.backgroundPosition='center';d.style.backgroundRepeat='no-repeat'};
if(x.crowd){const s=CROWDS[x.crowd].size;put(`url("${u}"),${streetImage(STREET[x.crowd],CORNER[x.crowd]||'')}`,`${s}% ${s}%,100% 100%`)}else put(`url("${u}")`,'contain');row.append(d)}}

// ---------- 圖片處理 ----------
// 去背：看四個角落的顏色。白底只從四邊往內清，圖案裡的白色不受影響；洋紅這類鮮豔的底連縫隙一起清，邊緣順便去掉染色。回傳說明文字
function cutout(c){const x=c.getContext('2d'),w=c.width,h=c.height,d=x.getImageData(0,0,w,h),p=d.data,at=(a,b)=>{const i=(b*w+a)*4;return[p[i],p[i+1],p[i+2],p[i+3]]},corners=[at(2,2),at(w-3,2),at(2,h-3),at(w-3,h-3)];
if(corners.filter(k=>k[3]<20).length>2)return'原圖已經是透明背景';const solid=corners.filter(k=>k[3]>=20),key=[0,1,2].map(i=>[...solid].map(k=>k[i]).sort((a,b)=>a-b)[solid.length>>1]);
const far=(r,g,b)=>Math.hypot(r-key[0],g-key[1],b-key[2]);if(solid.some(k=>far(...k)>70))return'背景不是單一顏色，沒有去背，請重畫或自己去背';
const vivid=Math.max(...key)-Math.min(...key)>90,near=vivid?95:42,out=new Uint8Array(w*h),dist=i=>far(p[i*4],p[i*4+1],p[i*4+2]),isKey=i=>p[i*4+3]<20||dist(i)<near;
if(vivid)for(let i=0;i<w*h;i++)out[i]=isKey(i)?1:0;else{const todo=[],add=i=>{if(!out[i]&&isKey(i)){out[i]=1;todo.push(i)}};for(let i=0;i<w;i++){add(i);add((h-1)*w+i)}for(let i=0;i<h;i++){add(i*w);add(i*w+w-1)}
while(todo.length){const i=todo.pop();if(i%w)add(i-1);if(i%w<w-1)add(i+1);if(i>=w)add(i-w);if(i<w*(h-1))add(i+w)}}
for(let i=0;i<w*h;i++){if(out[i]){p[i*4+3]=0;continue}if(!vivid)continue;const a=i%w,b=i/w|0;let edge=false;for(let v=-2;v<=2&&!edge;v++)for(let u=-2;u<=2;u++){const q=a+u,r=b+v;if(q>=0&&r>=0&&q<w&&r<h&&out[r*w+q]){edge=true;break}}
if(edge){const k=Math.min(1,Math.max(.05,(dist(i)-near*.6)/150));for(let j=0;j<3;j++)p[i*4+j]=Math.max(0,Math.min(255,(p[i*4+j]-(1-k)*key[j])/k));p[i*4+3]*=k}}
x.putImageData(d,0,0);return'已去背'}
// 透明圖留下有內容的範圍
function bounds(c){const w=c.width,h=c.height,p=c.getContext('2d').getImageData(0,0,w,h).data;let l=w,t=h,r=-1,b=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(p[(y*w+x)*4+3]>24){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}return r<0?null:[l,t,r-l+1,b-t+1]}
const canvas=(w,h)=>{const c=E('canvas');c.width=w;c.height=h;c.getContext('2d',{willReadFrequently:true}).imageSmoothingQuality='high';return c};
async function shape(f,x){const m=await createImageBitmap(f),full=x.kind==='bg'||x.kind==='icon',o=canvas(x.w,x.h),notes=[];
if(full){const k=Math.max(x.w/m.width,x.h/m.height);o.getContext('2d').drawImage(m,(x.w-m.width*k)/2,(x.h-m.height*k)/2,m.width*k,m.height*k);if(k>1.4)notes.push('原圖太小，放大後會糊');if(x.kind==='bg'&&m.width>m.height)notes.push('這張是橫的，左右被裁掉很多，建議重畫成直式');return[x.ext==='jpg'?o.toDataURL('image/jpeg',.82):o.toDataURL('image/png'),notes]}
const k=Math.min(1,1024/Math.max(m.width,m.height)),c=canvas(Math.round(m.width*k),Math.round(m.height*k));c.getContext('2d').drawImage(m,0,0,c.width,c.height);if(g('bg').checked)notes.push(cutout(c));
const b=bounds(c);if(!b)throw Error('整張都被去掉了，請取消「自動去背」再試');const s=Math.min(x.w/b[2],x.h/b[3])*.96;o.getContext('2d').drawImage(c,...b,(x.w-b[2]*s)/2,(x.h-b[3]*s)/2,b[2]*s,b[3]*s);if(s>1.4)notes.push('原圖太小，放大後會糊');return[o.toDataURL('image/png'),notes]}
const named=f=>{const base=f.name.replace(/\.\w+$/,'').replace(/ ?\(\d+\)$/,'').toLowerCase();return imageSlots(g('th').value).find(x=>x.f.replace(/\.\w+$/,'')===base)};
g('up').onchange=async e=>{const id=slot,log=[];for(const f of e.target.files){const x=named(f)||every.find(x=>x.id===id);try{const[u,notes]=await shape(f,x),v=lib[x.id]??={list:[],use:0};v.use=v.list.push(u)-1;slot=x.id;log.push(`${x.n}：${['已加入',...notes].join('，')}`)}catch(err){log.push(`${f.name}：無法使用${err.message?.startsWith('整張')?'，'+err.message:'，檔案讀不出來'}`)}}
e.target.value='';say(log.join('。')+'。');if(db)save();draw()};

// ---------- 存檔 ----------
const bytes=async u=>(await fetch(u)).blob();
async function pick(){try{const d=await window.showDirectoryPicker({mode:'readwrite'});try{await d.getFileHandle('index.html');await(await d.getDirectoryHandle('data')).getFileHandle('themes.js')}catch(e){say('這不是遊戲資料夾，請選裡面有 index.html 的「益智數獨」資料夾');return false}root=d;g('dir').textContent='遊戲資料夾：'+d.name;return true}catch(e){return false}}
async function store(list){if(!root&&!await pick())return;try{for(const x of list){let d=root;for(const p of x.dir.split('/'))d=await d.getDirectoryHandle(p,{create:true});const w=await(await d.getFileHandle(x.f,{create:true})).createWritable();await w.write(await bytes(lib[x.id].list[lib[x.id].use]));await w.close();found[x.id]=true}
draw();say(`已存好 ${list.length} 張：${list.map(x=>x.dir+'/'+x.f).join('、')}。重新整理遊戲就會看到`)}catch(e){say('存檔失敗，請改用「下載這張圖」')}}
g('dir').onclick=pick;g('put').onclick=()=>store([now()]);
g('puta').onclick=()=>{const l=imageSlots(g('th').value).filter(x=>lib[x.id]?.list.length);l.length?store(l):say('這個主題的圖庫還沒有圖')};
g('png').onclick=()=>{const x=now(),e=lib[slot];down(x.f,e.list[e.use]);say(`請把 ${x.f} 放進 ${x.dir}/。瀏覽器如果改成 ${x.f.replace('.',' (1).')}，請改回 ${x.f}`)};
g('del').onclick=()=>{const x=lib[slot];x.list.splice(x.use,1);x.use=0;if(!x.list.length)delete lib[slot];save();draw()};
g('exp').onclick=()=>{const o={...window.IMAGES};for(const x of every){const e=lib[x.id];if(e?.list.length&&x.kind!=='bg')o[x.id]=e.list[e.use]}for(const k in o)if(!every.some(x=>x.id===k))delete o[k];file('images.js','window.IMAGES='+JSON.stringify(o));say('請用下載的 images.js 覆蓋 data/images.js')};
g('bak').onclick=()=>file('image-library.json',JSON.stringify(lib));
g('res').onchange=async e=>{try{const d=JSON.parse(await e.target.files[0].text());if(!Object.values(d).every(v=>Array.isArray(v.list)&&v.list.every(u=>String(u).startsWith('data:image/'))))throw 0;lib=d;save();draw();say('已還原')}catch(x){say('備份檔格式不符')}e.target.value=''};
g('th').onchange=()=>{drawUses();draw()};g('use').onchange=g('only').onchange=()=>{const l=shownList();if(l.length&&!l.some(x=>x.id===slot))slot=l[0].id;draw()};for(const i of['sty','more','tool'])g(i).oninput=text;g('cp').onclick=()=>copy(g('out').value,g('cp'));
g('all').onclick=()=>g('out').value=shownList().map(x=>`【${x.n} ${x.f}】\n${ask(x)}`).join('\n\n');
for(const x of every){const m=new Image();m.onload=()=>{found[x.id]=true;draw()};m.src=`../${x.dir}/${x.f}`}drawUses();draw();
try{const q=indexedDB.open('img-lib',1);q.onupgradeneeded=()=>q.result.createObjectStore('s');q.onsuccess=()=>{db=q.result;const r=db.transaction('s').objectStore('s').get('lib');r.onsuccess=()=>{lib=r.result||lib;draw()}}}catch(e){}}
