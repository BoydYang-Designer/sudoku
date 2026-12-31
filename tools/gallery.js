// 圖庫工具：admin.html 的「圖庫」分頁和 prompt.html 共用。圖片清單、尺寸和 Prompt 內容來自 data/themes.js 的 imageSlots()，加主題或章節會自動出現
{const box=document.getElementById('gallery'),E=(t,x)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;return e},B=(x,fn)=>{const b=E('button',x);b.onclick=()=>fn(b);return b};
const USES={map:'單關路面地圖',piece:'盤面棋子',road:'道路',people:'街上的人物',bg:'背景',scene:'封面與彈窗',icon:'桌面圖示',target:'章節人物與工具',mark:'打叉'};
box.innerHTML=`<p><b>補圖步驟</b></p><ol><li>在清單找到要畫的圖，按右邊的「複製 Prompt」，拿去繪圖工具畫。標 ⭐ 的先畫，畫風滿意再畫其他張。</li><li>用「加入圖片」選畫好的圖。工具會自動去背、裁切、縮到正確尺寸，道路圖會處理到四邊接得起來，人物圖會把每個人切開排好。</li><li>看下面的「實際大小預覽」，縮小後還看得清楚才算合格。</li><li>按「存進遊戲資料夾」，或下載後自己放進清單上的位置，檔名要完全一樣。</li><li>重新整理遊戲就會看到。補一張就生效一張，沒補的維持現在的樣子。</li><li>要讓手機也看到，在 GitHub Desktop Commit 再 Push。</li></ol>
<p id="g-tot" role="status"></p><p><select id="g-th" aria-label="主題"></select> <select id="g-use" aria-label="種類"></select> <label><input type="checkbox" id="g-only">只看缺圖</label></p><div class="wrap" style="max-height:420px;overflow:auto"><table id="g-tbl"></table></div>
<h3>Prompt：<span id="g-name"></span></h3>
<p>畫風 <input id="g-sty" list="g-list" size="60" value="cute hand-drawn mobile game art, thick dark brown outline, flat colors with simple soft shading" aria-label="畫風"><datalist id="g-list"><option value="cute hand-drawn mobile game art, thick dark brown outline, flat colors with simple soft shading"><option value="cute flat vector, thick outline"><option value="soft watercolor picture book"><option value="handmade clay miniature"><option value="detailed 32-bit pixel art"><option value="retro screen-print poster"></datalist></p>
<p><input id="g-more" size="40" placeholder="其他細節（建議用英文）" aria-label="其他細節"> <select id="g-tool" aria-label="繪圖工具"><option value="">一般對話式繪圖工具</option><option value="mj">Midjourney</option></select></p>
<textarea id="g-out" style="height:170px" aria-label="產生的 prompt"></textarea><p><button id="g-cp">複製 Prompt</button> <button id="g-all">產生清單上全部的 Prompt</button></p><p>同一套圖請固定一種畫風。⭐ 滿意後，之後每張都附上同類的 ⭐ 當參考圖，並加一句 same art style as the reference image，風格會更一致。</p>
<div id="g-guide"></div><h3>圖片：<span id="g-name2"></span></h3><p>加入圖片 <input type="file" id="g-up" accept="image/*" multiple> <label><input type="checkbox" id="g-bg" checked>自動去背</label></p><p>檔名和清單相同時（例如 chicken.png），會自動分到那一張，可以一次選很多張。</p><p id="g-zoomp">路面紋理 <select id="g-zoom"><option value="1,2">縮小一半</option><option value=".75,2">縮小一些</option><option value="1,1" selected>照原圖</option><option value=".75,1">放大一些</option><option value=".5,1">放大一倍</option></select> 看預覽調整磚塊或裂縫的大小。加入圖片後也能改，會重新處理剛加入的那張。</p><div id="g-cands"></div>
<div id="g-ways"></div>
<div id="g-see"></div>
<p><button id="g-dir">選遊戲資料夾</button> <button id="g-put">存進遊戲資料夾</button> <button id="g-puta">全部存進去</button> <button id="g-png">下載這張圖</button> <button id="g-del">刪除套用中的圖</button></p><p id="g-msg" role="status"></p>
<details><summary>備份與一次匯出</summary><p>候選圖只存在這台電腦的瀏覽器，請定期備份。</p><p><button id="g-bak">備份圖庫</button> 還原 <input type="file" id="g-res" accept=".json"></p><p>不想一張一張放的話，可以匯出 images.js，覆蓋 data/images.js。它會優先於資料夾裡的圖。背景圖很大，不會放進去，請另外存進資料夾。</p><p><button id="g-exp">匯出 images.js</button></p></details>`;
const g=id=>document.getElementById('g-'+id),say=m=>g('msg').textContent=m,found={},every=Object.keys(THEMES).flatMap(imageSlots);let lib={},db,slot,root;
for(const[k,t]of Object.entries(THEMES))g('th').add(new Option(t.title,k));
const kindOf=x=>x.kind||x.use,has=x=>window.IMAGES?.[x.id]||found[x.id],state=x=>window.IMAGES?.[x.id]?'已有（images.js）':found[x.id]?(found[x.id]===true?'已有（資料夾）':'原圖，還沒處理'):lib[x.id]?.list.length?'圖庫有圖，還沒放進資料夾':'缺圖';
const now=()=>every.find(x=>x.id===slot),copy=(text,b)=>{const t=E('textarea',text);document.body.append(t);t.select();let ok=false;try{ok=document.execCommand('copy')}catch(e){}t.remove();if(ok){const o=b.textContent;b.textContent='已複製';setTimeout(()=>b.textContent=o,900)}else window.prompt('請手動複製',text)};
// 在按鈕旁浮現一小段文字，幾秒後消失
let tipBox,tipTimer;function tip(b,text){if(!tipBox){tipBox=E('div');tipBox.setAttribute('role','status');tipBox.style.cssText='position:fixed;z-index:9;max-width:calc(100vw - 16px);box-sizing:border-box;padding:6px 12px;border-radius:8px;background:#1c2147;color:#fff;pointer-events:none;transition:opacity .3s';document.body.append(tipBox)}
tipBox.textContent=text;tipBox.style.opacity=1;const r=b.getBoundingClientRect(),w=tipBox.offsetWidth,h=tipBox.offsetHeight;tipBox.style.left=Math.max(8,Math.min(r.left,document.documentElement.clientWidth-w-8))+'px';tipBox.style.top=(r.top>h+8?r.top-h-4:r.bottom+4)+'px';
clearTimeout(tipTimer);tipTimer=setTimeout(()=>tipBox.style.opacity=0,3000)}
const down=(name,href)=>{const a=E('a');a.href=href;a.download=name;a.click()},file=(name,text)=>down(name,URL.createObjectURL(new Blob([text])));
const save=()=>{if(!db)return say('這個瀏覽器無法自動保存，離開前請備份');db.transaction('s','readwrite').objectStore('s').put(lib,'lib')};

// ---------- Prompt ----------
const KEY='Background: one flat solid pure magenta color #FF00FF filling the whole canvas, no gradient, no floor, no cast shadow, no glow. Do not use magenta or hot pink in the artwork.';
const DRONE='Camera: high-angle drone view looking steeply down at about 60 degrees, orthographic, no perspective, no horizon.';
const ASK={
piece:x=>`Game piece for a Taiwanese night market puzzle game: one food stall with its owner. ${x.en}. ${DRONE} The awning covers only the back half of the stall, so the owner's head and face and the counter stay clearly visible in front of it. Exactly one person, the owner, no customers: a chibi owner with a large friendly face looking up. The food or game prop on the counter is oversized and is the first thing you notice. It will be shown at only 44 pixels, so use a few big clear shapes and no tiny details. No sign board. Whole stall visible, centered, fills about 90% of the frame. ${KEY}`,
// 整張地圖：每一格都要有路，AI 才不會把某一格畫成房子，人和攤位就沒地方站
map:x=>`Repaint the attached layout image as a finished game map: the empty walkways of a small Taiwanese night market, seen from directly above like a board game map. Keep the layout exactly the same: every road keeps its position, its width, its turns, its junctions and its exits, and the picture keeps the same square crop. Do not add, remove, move, bend or narrow any road. The picture is an invisible ${x.cells} by ${x.cells} grid of equal squares, rows counted from the top and columns from the left, and a road passes through the middle of every one of the ${x.cells*x.cells} squares. Do not draw the grid.
Colors in the layout: grey is asphalt, red-brown is brick paving, beige is stone slabs, green is the narrow strip between the roads, dark lines are low kerbs.
${x.en}.
The three kinds of paving must be easy to tell apart. The roads are completely empty and flat: only a few cracks, small puddles and one or two round drain covers. Green strips: low hedges, small potted plants and flower beds, all low and staying inside the strips, never covering a road.
EXACTLY 0 people. No stalls, no carts, no tables, no umbrellas, no houses, no roofs, no vehicles, no animals, no lamps, no marked parking spots, no empty platforms, no arrows, no painted road lines, no picture frame.
Lighting: soft warm evening light, evenly spread over the whole picture, no bright spot and no dark corner. Medium brightness, muted colors and low contrast on the roads, so that people and stalls placed on top stand out. No perspective, no horizon.`,
road:x=>`Top-down ground texture for a game: the empty pavement of a Taiwanese night market street, seen from a drone, looking steeply down. ${x.en}. Night lighting: soft warm amber glow with a little red, evenly spread over the whole picture, no bright spot and no dark corner. Medium brightness, low contrast, muted colors, so that people drawn on top stand out. Only flat ground: no people, no animals, no food, no litter, no stalls, no kerbs, no painted road lines, no lamps, no objects. No perspective. The surface fills the whole picture, continues evenly past all four edges and can repeat seamlessly.`,
// 角度和攤位相同：斜斜往下看，看得到頭頂也看得到一點身體。寫正面、大頭或表情會讓 AI 畫回平視
// 人數寫死並逐一點名；不要寫 crowd、group、busy 這類字，AI 會一直加人
people:x=>{const w=x.en.split('|'),row=(n,how)=>`Row ${n}, ${how}: `+w.slice(n*4-4,n*4).map((v,i)=>`(${n*4-3+i}) ${v}`).join(', ')+'.';return`Character sheet with EXACTLY 16 people in total: 4 rows and 4 columns, exactly 1 person in each grid space. Count: 4 + 4 + 4 + 4 = 16. Do not draw a 17th person. No extra people, no background people, no pairs, nobody holding hands, nobody overlapping. Each person is alone in the middle of an equal grid space, with empty background on all sides at least half as wide as the person. Do not draw grid lines.
${row(1,'all 4 walk straight toward the bottom of the picture, front of the body visible')}
${row(2,'all 4 walk straight toward the top of the picture, back of the head and back visible, no face')}
${row(3,'seen from the side, the first 2 walk to the left, the last 2 walk to the right')}
${row(4,'diagonal, in this order: down-left, down-right, up-left, up-right')}
${DRONE} The camera is exactly the same for all 16, only the walking direction changes. We look down on them: the top of the hair or hat is large, the shoulders are wide, the body below is short and foreshortened, the shoes are small. Heads tilt slightly down, eyes are two tiny dots partly hidden under the hair or the hat, no blank empty faces. Nobody looks up at the camera, nobody is drawn at eye level. All adults have the same scale, children are smaller. Each person is a compact shape, readable at only 20 pixels: big simple areas of color. Clothes in many different medium-bright colors (blue, red, green, yellow, orange, white, purple), not mostly brown, grey or black. ${KEY}`},
bg:x=>`Vertical phone game background, aerial night view from a drone looking steeply down: ${x.en}. We look down onto the tops of roofs, awnings and tents, with streets as glowing lines between them. No horizon and no sky. Warm lights, deep purple and dark blue shadows. Composition: the interesting details are in the top 20% and the bottom 20% of the picture. The middle 60% will be covered by a game board, so keep it dark, calm, blurry and low contrast. At most ten people in the whole picture, as tiny dots in the lit streets. All signs and banners are blank.`,
scene:x=>`Picture for a pop-up window in a cute Taiwanese night market game: ${x.en}. Simple composition with one clear focus, readable at 96 pixels. Signs are blank. Centered, fills about 90% of the frame. ${KEY}`,
icon:x=>`Mobile app icon: ${x.en}. One big simple shape, readable at 60 pixels, dark purple night background that fills the whole square to every edge. Do not draw rounded corners or a frame.`};
const ask=x=>{const more=g('more').value.trim(),size=x.kind==='bg'?'9:16':'1:1',body=x.kind?ASK[x.kind](x):`Simple game icon of ${x.en}. Single object centered, the whole object visible, readable at small size, plain white background.`;
return`${body} Style: ${g('sty').value}.${more?' '+more+'.':''}`+(g('tool').value==='mj'?` --ar ${size} --no text, letters, numbers, watermark, logo${x.kind==='road'||x.kind==='map'?', people, stalls, buildings':x.kind==='people'?', eye-level front view':''}`:` ${x.kind==='bg'?'Vertical 9:16, at least 1080x1920 pixels':'Square 1:1'}. No text, no letters, no numbers, no logos, no watermark.`)};
const text=()=>g('out').value=ask(now());

// ---------- 清單 ----------
const shownList=()=>imageSlots(g('th').value).filter(x=>(!g('use').value||kindOf(x)===g('use').value)&&(!g('only').checked||!has(x)));
function drawUses(){const l=imageSlots(g('th').value);g('use').replaceChildren(new Option('全部種類',''),...[...new Set(l.map(kindOf))].map(u=>new Option(USES[u],u)))}
function draw(){const all=imageSlots(g('th').value),list=shownList(),miss=all.filter(x=>!has(x));if(!all.some(x=>x.id===slot))slot=all[0].id;
g('tot').textContent=`${THEMES[g('th').value].title}共 ${all.length} 張，還缺 ${miss.length} 張${miss.length?'：'+[...new Set(miss.map(kindOf))].map(u=>`${USES[u]} ${miss.filter(x=>kindOf(x)===u).length}`).join('、'):''}。全部主題共 ${every.length} 張，還缺 ${every.filter(x=>!has(x)).length} 張。`;
const tr=(...c)=>{const r=E('tr');for(const x of c){const d=E('td');d.append(x);r.append(d)}return r};
g('tbl').replaceChildren(tr('狀態','圖片','','','用在哪裡','成品尺寸','放的位置與檔名'),...list.map(x=>{const b=B((x.first?'⭐ ':'')+x.n,()=>{slot=x.id;draw()});b.setAttribute('aria-pressed',x.id===slot);const p=B('複製 Prompt',()=>{slot=x.id;draw();const n=[...g('tbl').querySelectorAll('[data-ask]')].find(e=>e.dataset.ask===x.id);n.focus({preventScroll:true});copy(ask(x),n)});p.dataset.ask=x.id;
return tr(state(x),b,p,B('複製檔名',b=>{copy(x.f,b);tip(b,`放到 ${x.dir}/${x.f}`)}),x.note,`${x.w}×${x.h} ${x.ext.toUpperCase()}`,x.dir+'/'+x.f)}));
g('name').textContent=g('name2').textContent=`${now().n}（${now().f}，${now().w}×${now().h}）`;const e=lib[slot];g('zoomp').hidden=now().kind!=='road';g('guide').replaceChildren();if(now().guide){const a=E('a','下載路線參考圖'),m=E('img');a.href=m.src=now().guide;a.download=now().guide.split('/').pop();m.width=m.height=120;m.alt='路線參考圖';m.style.cssText='display:block;margin:6px 0';g('guide').append(E('p','生圖時請把這張路線參考圖一起上傳，AI 才對得準位置。'),m,a)}
g('cands').replaceChildren(...(e?.list||[]).map((u,i)=>{const b=B('',()=>{e.use=i;save();draw()}),m=E('img');m.src=u;m.width=m.height=90;m.style.objectFit='contain';m.alt='候選 '+(i+1);b.append(m,i===e.use?'套用中':'套用');b.setAttribute('aria-pressed',i===e.use);return b}));
for(const i of['png','del','put'])g(i).disabled=!e?.list.length;g('put').hidden=g('puta').hidden=g('dir').hidden=!window.showDirectoryPicker;ways();preview();text()}

// ---------- 實際大小預覽：棋子和人潮放在 9 種區域顏色上，背景放在手機畫面後面 ----------
// 街道的預覽盤面：1 是街，有直線、轉角、丁字、十字、街尾、單獨一格、兩格寬和三格寬
const DEMO=['11110001','00100100','11111100','00100111','00100111','11000111','11010000','11011110'],LAND=['00011122','00111122','03311442','33314442','33555446','75558666','77588866','77788866'];
const srcOf=x=>lib[x.id]?.list[lib[x.id].use]||window.IMAGES?.[x.id]||(found[x.id]?`../${x.dir}/${x.f}`:'');
function preview(){const x=now(),u=srcOf(x),see=g('see');see.replaceChildren();if(!u||!['map','piece','road','people','bg','scene'].includes(x.kind))return;
const row=E('div');row.style.cssText='display:flex;flex-wrap:wrap;gap:4px;align-items:end';see.append(E('p','實際大小預覽（手機上看到的大小）'),row);
if(x.kind==='bg'){const p=E('div');p.style.cssText=`position:relative;width:195px;height:422px;border-radius:14px;overflow:hidden;background:linear-gradient(#160c2b80,#160c2b80),url("${u}") center/cover`;const b=E('div');b.style.cssText='position:absolute;left:6px;top:95px;width:183px;height:183px;box-sizing:border-box;border:3px solid #d7342f;border-radius:6px;background:conic-gradient(#ffa53d 25%,#82bdff 0 50%,#9ad152 0 75%,#ffc6de 0)';const t=E('div','提示文字會出現在這裡');t.style.cssText='position:absolute;top:290px;width:100%;text-align:center;color:#fff4dc;font-size:9px;text-shadow:0 1px 2px #000';p.append(b,t);row.append(p);return}
if(x.kind==='road'||x.kind==='people'){const pair=(kind,i=x.f.match(/\d+/)[0])=>{const y=every.find(v=>v.id===`market/${kind}-${i}`);return x.kind===kind?u:srcOf(y)},road=pair('road'),crowd=pair('people'),t=E('div');t.style.cssText='position:relative;display:grid;grid-template-columns:repeat(8,44px);border:3px solid #d7342f';if(road){t.style.backgroundImage=`url("${road}")`;t.style.backgroundSize=ROAD_CELLS*44+'px'}
DEMO.forEach((l,r)=>[...l].forEach((v,c)=>{const d=E('div'),k=LAND[r][c],line=(a,b)=>LAND[r+a]?.[c+b]!==k?'2px solid #221208':'1px solid #0004';d.style.cssText=`width:44px;height:44px;box-sizing:border-box;background:${road?v==='1'?'transparent':tint(C[k]):C[k]} no-repeat border-box;border-top:${line(-1,0)};border-left:${line(0,-1)}`;
if(v==='1'){const j=joins((a,b)=>DEMO[a]?.[b]==='1',r,c);d.style.backgroundImage=streetImage(...j,...(road?[C[k]]:[]));d.style.backgroundSize='100% 100%'}t.append(d)}));row.append(t);
if(crowd){const m=new Image();m.onload=()=>{const c=E('canvas');c.width=c.height=1056;c.style.cssText='position:absolute;inset:0;width:352px;height:352px';drawPeople(c,spriteSheet(m,132),(r,q)=>DEMO[r]?.[q]==='1',8,132);t.append(c)};m.src=crowd}else see.append(E('p','還沒有同一章的人物圖，所以只看得到道路。'));return}
if(x.kind==='map'){const p=E('div'),n=x.cells;p.style.cssText=`width:350px;height:350px;border:3px solid #d7342f;background:repeating-linear-gradient(#fffc 0 2px,#0000 2px ${350/n}px),repeating-linear-gradient(90deg,#fffc 0 2px,#0000 2px ${350/n}px),url("${u}") center/100% 100%`;row.append(p);see.append(E('p','白線是切割的位置。每一格中間都要有路，差一點沒關係；有整格都是草地就要重畫。'));return}
if(x.kind==='scene'){const m=E('img');m.src=u;m.width=m.height=96;row.append(m);return}
for(const c of C){const d=E('div');d.style.cssText=`width:44px;height:44px;background:${c}`;const put=(img,size)=>{d.style.backgroundImage=img;d.style.backgroundSize=size;d.style.backgroundPosition='center';d.style.backgroundRepeat='no-repeat'};
put(`url("${u}")`,'contain');row.append(d)}}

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
// 讓圖的左右、上下能循環接續：多出來的 o 像素和另一側重疊，沿著兩邊最像的地方（通常是路面）切開，不會從人身上切過去
function wrapX(c,o){const w=c.width-o,h=c.height,s=c.getContext('2d').getImageData(0,0,c.width,h),p=s.data,W=c.width,cost=(x,y)=>{const a=(y*W+x)*4,b=a+w*4;return Math.abs(p[a]-p[b])+Math.abs(p[a+1]-p[b+1])+Math.abs(p[a+2]-p[b+2])};
const run=start=>{const best=[],from=[];for(let y=0;y<h;y++){best.push(new Float64Array(o));from.push(new Int16Array(o));for(let x=0;x<o;x++){if(!y){best[0][x]=start==null||x===start?cost(x,0):1e12;continue}let k=x;for(const q of[x-1,x+1])if(q>=0&&q<o&&best[y-1][q]<best[y-1][k])k=q;from[y][x]=k;best[y][x]=best[y-1][k]+cost(x,y)}}
let x=start;if(x==null){x=0;for(let q=1;q<o;q++)if(best[h-1][q]<best[h-1][x])x=q}const path=[];for(let y=h-1;y>=0;y--){path[y]=x;x=from[y][x]}return path};
const path=run(run()[0]),r=canvas(w,h),t=r.getContext('2d'),d=t.createImageData(w,h),q=d.data;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const a=(y*W+x)*4,i=(y*w+x)*4,k=x<o?Math.max(0,Math.min(1,(x-path[y]+2)/4)):1;for(let j=0;j<3;j++)q[i+j]=k===1?p[a+j]:p[a+j]*k+p[a+w*4+j]*(1-k);q[i+3]=255}t.putImageData(d,0,0);return r}
const turned=c=>{const r=canvas(c.height,c.width),t=r.getContext('2d');t.setTransform(0,1,1,0,0,0);t.drawImage(c,0,0);return r};
function seamless(m,size,part,times){const o=Math.round(size/8),n=size+o,c=canvas(n,n),k=Math.min(m.width,m.height)*part;c.getContext('2d').drawImage(m,(m.width-k)/2,(m.height-k)/2,k,k,0,0,n,n);const t=turned(wrapX(turned(wrapX(c,o)),o));if(times===1)return t;const r=canvas(size,size);for(let a=0;a<times;a++)for(let b=0;b<times;b++)r.getContext('2d').drawImage(t,a*size/times,b*size/times,size/times,size/times);return r}
// 人物圖：去背後把不相連的圖案一組一組切開，朝向先照所在的位置猜（和 Prompt 要求的排列相同）。回傳 [{u 圖,w,h,d 朝向}]
function splitPeople(c){const w=c.width,h=c.height,p=c.getContext('2d').getImageData(0,0,w,h).data,tag=new Int32Array(w*h),list=[];
for(let i=0;i<w*h;i++){if(tag[i]||p[i*4+3]<60)continue;const id=list.length+1,todo=[i],b={id,l:w,t:h,r:0,b:0,n:0};tag[i]=id;while(todo.length){const k=todo.pop(),a=k%w,q=k/w|0;b.n++;b.l=Math.min(b.l,a);b.r=Math.max(b.r,a);b.t=Math.min(b.t,q);b.b=Math.max(b.b,q);for(const[u,v]of[[1,0],[-1,0],[0,1],[0,-1]]){const m=a+u,z=q+v,j=z*w+m;if(m>=0&&z>=0&&m<w&&z<h&&!tag[j]&&p[j*4+3]>=60){tag[j]=id;todo.push(j)}}}list.push(b)}
const mid=l=>[...l].sort((a,b)=>a-b)[l.length>>1];let ok=list.filter(b=>b.n>w*h*.0012);const usual=mid(ok.map(side));ok=ok.filter(b=>side(b)<usual*1.9&&side(b)>usual*.4);
if(ok.length<2)throw Error('分不出一組一組的人，請確認背景是單一顏色、人和人沒有黏在一起');
const row=b=>Math.min(SHEET-1,Math.floor((b.t+b.b)/2/h*SHEET)),col=b=>Math.min(SHEET-1,Math.floor((b.l+b.r)/2/w*SHEET));
const many=ok.length;const figs=ok.sort((a,b)=>b.n-a.n).slice(0,SHEET*SHEET).sort((a,b)=>row(a)-row(b)||a.l-b.l).map(b=>{const bw=b.r-b.l+1,bh=b.b-b.t+1,one=canvas(bw,bh),d=c.getContext('2d').getImageData(b.l,b.t,bw,bh);for(let y=0;y<bh;y++)for(let a=0;a<bw;a++)if(tag[(y+b.t)*w+a+b.l]!==b.id)d.data[(y*bw+a)*4+3]=0;one.getContext('2d').putImageData(d,0,0);return{u:one.toDataURL('image/png'),w:bw,h:bh,d:SHEET_DIRS[row(b)*SHEET+col(b)]}});figs.many=many;return figs}
const side=b=>Math.max(b.w||b.r-b.l+1,b.h||b.b-b.t+1);
// 依朝向排成 SHEET×SHEET 的固定順序，遊戲才知道每一格朝哪裡。某個方向沒有人時，先用左右翻轉的，再用最接近的方向
const ROUND=['N','NE','E','SE','S','SW','W','NW'],gap=(a,b)=>{const d=Math.abs(ROUND.indexOf(a)-ROUND.indexOf(b));return Math.min(d,8-d)};
async function packPeople(figs,x){const o=canvas(x.w,x.h),t=o.getContext('2d'),q=x.w/SHEET,scale=q*.92/figs.map(side).sort((a,b)=>a-b)[Math.floor(figs.length*.8)],used={},imgs=await Promise.all(figs.map(async f=>createImageBitmap(await bytes(f.u))));
SHEET_DIRS.forEach((d,i)=>{const all=figs.flatMap((f,k)=>[{f,k,flip:false,far:gap(f.d,d)},{f,k,flip:true,far:gap(MIRROR[f.d],d)+.1}]).filter(v=>!(v.flip&&v.far<1&&MIRROR[d]===d)),best=Math.min(...all.map(v=>v.far)),pool=all.filter(v=>v.far<Math.floor(best)+1),n=v=>(used[v.k]||0)+v.far;pool.sort((a,b)=>n(a)-n(b)||a.k-b.k);
const{f,k,flip}=pool[0],s=Math.min(scale,q*.94/side(f));used[k]=(used[k]||0)+1;t.save();t.translate((i%SHEET+.5)*q,((i/SHEET|0)+.97)*q);if(flip)t.scale(-1,1);t.drawImage(imgs[k],-f.w*s/2,-f.h*s,f.w*s,f.h*s);t.restore()});return o}
// 每一組人的朝向，畫錯位置時在這裡改
const WAYS={S:'↓ 往下（正面）',SW:'↙ 往左下',W:'← 往左',NW:'↖ 往左上',N:'↑ 往上（背面）',NE:'↗ 往右上',E:'→ 往右',SE:'↘ 往右下'};
function ways(){const x=now(),e=lib[slot],figs=x.kind==='people'&&e?.figs?.[e.use],box=g('ways');box.replaceChildren();if(!figs)return;const row=E('div');row.style.cssText='display:flex;flex-wrap:wrap;gap:8px';
const lack=Object.keys(WAYS).filter(d=>!figs.some(f=>f.d===d||MIRROR[f.d]===d));box.append(E('p','每一組人的朝向：看圖裡的人往哪裡走，不對就改，改完會自動重排並存進圖庫。'),row,E('p',lack.length?'還沒有人走這些方向，會先用最接近的代替：'+lack.map(d=>WAYS[d]).join('、'):'八個方向都有人（左右方向可以互相翻轉）。'));
figs.forEach((f,i)=>{const d=E('label'),m=E('img'),s=E('select');d.style.cssText='display:flex;flex-direction:column;align-items:center;background:#c9cbd6;border-radius:8px;padding:4px';m.src=f.u;m.width=m.height=84;s.setAttribute('aria-label',`第 ${i+1} 組的朝向`);for(const[k,v]of Object.entries(WAYS))s.add(new Option(v,k));s.value=f.d;
s.onchange=async()=>{f.d=s.value;const at=e.use;e.list[at]=(await packPeople(figs,x)).toDataURL('image/png');save();draw();say('朝向已更新，記得再按一次「存進遊戲資料夾」')};d.append(m,s);row.append(d)})}
const canvas=(w,h)=>{const c=E('canvas');c.width=w;c.height=h;c.getContext('2d',{willReadFrequently:true}).imageSmoothingQuality='high';return c};
async function shape(f,x){const m=await createImageBitmap(f),full=['bg','icon','map'].includes(x.kind),o=canvas(x.w,x.h),notes=[];
if(x.kind==='road'){const[part,times]=g('zoom').value.split(',').map(Number);return[seamless(m,x.w,part,times).toDataURL('image/jpeg',.85),['四邊已處理成可接續',...(Math.min(m.width,m.height)*part<900?['原圖太小，放大後會糊']:[])]]}
if(full){const k=Math.max(x.w/m.width,x.h/m.height);o.getContext('2d').drawImage(m,(x.w-m.width*k)/2,(x.h-m.height*k)/2,m.width*k,m.height*k);if(k>1.4)notes.push('原圖太小，放大後會糊');if(x.kind==='bg'&&m.width>m.height)notes.push('這張是橫的，左右被裁掉很多，建議重畫成直式');return[x.ext==='jpg'?o.toDataURL('image/jpeg',.82):o.toDataURL('image/png'),notes]}
const k=Math.min(1,1024/Math.max(m.width,m.height)),c=canvas(Math.round(m.width*k),Math.round(m.height*k));c.getContext('2d').drawImage(m,0,0,c.width,c.height);if(g('bg').checked)notes.push(cutout(c));
if(x.kind==='people'){const figs=splitPeople(c);return[(await packPeople(figs,x)).toDataURL('image/png'),[...notes,`切出 ${figs.length} 組人${figs.many>SHEET*SHEET?`，圖裡有 ${figs.many} 組，多的沒有用到，建議重畫`:figs.length<SHEET*SHEET?`，少於 ${SHEET*SHEET} 組會重複使用`:''}，請檢查每一組的朝向`],figs]}
const b=bounds(c);if(!b)throw Error('整張都被去掉了，請取消「自動去背」再試');const s=Math.min(x.w/b[2],x.h/b[3])*.96;o.getContext('2d').drawImage(c,...b,(x.w-b[2]*s)/2,(x.h-b[3]*s)/2,b[2]*s,b[3]*s);if(s>1.4)notes.push('原圖太小，放大後會糊');return[o.toDataURL('image/png'),notes]}
const lastFile={};
g('zoom').onchange=async()=>{const x=now(),f=lastFile[x.id],e=lib[x.id];if(!f||!e?.list.length)return say('這個設定會用在下一張加入的道路圖');e.list[e.use]=(await shape(f,x))[0];save();draw();say('已重新處理')};
const named=f=>{const base=f.name.replace(/\.\w+$/,'').replace(/ ?\(\d+\)$/,'').toLowerCase();return imageSlots(g('th').value).find(x=>x.f.replace(/\.\w+$/,'')===base)};
g('up').onchange=async e=>{const id=slot,log=[];for(const f of e.target.files){const x=named(f)||every.find(x=>x.id===id);try{const[u,notes,figs]=await shape(f,x),v=lib[x.id]??={list:[],use:0};v.use=v.list.push(u)-1;if(figs)(v.figs??={})[v.use]=figs;lastFile[x.id]=f;slot=x.id;log.push(`${x.n}：${['已加入',...notes].join('，')}`)}catch(err){log.push(`${f.name}：無法使用${/^(整張|分不出)/.test(err.message)?'，'+err.message:'，檔案讀不出來'}`)}}
e.target.value='';say(log.join('。')+'。');if(db)save();draw()};

// ---------- 存檔 ----------
const bytes=async u=>(await fetch(u)).blob();
async function pick(){try{const d=await window.showDirectoryPicker({mode:'readwrite'});try{await d.getFileHandle('index.html');await(await d.getDirectoryHandle('data')).getFileHandle('themes.js')}catch(e){say('這不是遊戲資料夾，請選裡面有 index.html 的「益智數獨」資料夾');return false}root=d;g('dir').textContent='遊戲資料夾：'+d.name;return true}catch(e){return false}}
async function store(list){if(!root&&!await pick())return;try{for(const x of list){let d=root;for(const p of x.dir.split('/'))d=await d.getDirectoryHandle(p,{create:true});const w=await(await d.getFileHandle(x.f,{create:true})).createWritable();await w.write(await bytes(lib[x.id].list[lib[x.id].use]));await w.close();found[x.id]=true}
draw();say(`已存好 ${list.length} 張：${list.map(x=>x.dir+'/'+x.f).join('、')}。重新整理遊戲就會看到`)}catch(e){say('存檔失敗，請改用「下載這張圖」')}}
g('dir').onclick=pick;g('put').onclick=()=>store([now()]);
g('puta').onclick=()=>{const l=imageSlots(g('th').value).filter(x=>lib[x.id]?.list.length);l.length?store(l):say('這個主題的圖庫還沒有圖')};
g('png').onclick=()=>{const x=now(),e=lib[slot];down(x.f,e.list[e.use]);say(`請把 ${x.f} 放進 ${x.dir}/。瀏覽器如果改成 ${x.f.replace('.',' (1).')}，請改回 ${x.f}`)};
g('del').onclick=()=>{const x=lib[slot];x.list.splice(x.use,1);if(x.figs)x.figs=Object.fromEntries(Object.entries(x.figs).filter(([i])=>+i!==x.use).map(([i,v])=>[i>x.use?i-1:i,v]));x.use=0;if(!x.list.length)delete lib[slot];save();draw()};
g('exp').onclick=()=>{const o={...window.IMAGES};for(const x of every){const e=lib[x.id];if(e?.list.length&&x.kind!=='bg'&&x.kind!=='map')o[x.id]=e.list[e.use]}for(const k in o)if(!every.some(x=>x.id===k))delete o[k];file('images.js','window.IMAGES='+JSON.stringify(o));say('請用下載的 images.js 覆蓋 data/images.js')};
g('bak').onclick=()=>file('image-library.json',JSON.stringify(lib));
g('res').onchange=async e=>{try{const d=JSON.parse(await e.target.files[0].text());if(!Object.values(d).every(v=>Array.isArray(v.list)&&v.list.every(u=>String(u).startsWith('data:image/'))))throw 0;lib=d;save();draw();say('已還原')}catch(x){say('備份檔格式不符')}e.target.value=''};
g('th').onchange=()=>{drawUses();draw()};g('use').onchange=g('only').onchange=()=>{const l=shownList();if(l.length&&!l.some(x=>x.id===slot))slot=l[0].id;draw()};for(const i of['sty','more','tool'])g(i).oninput=text;g('cp').onclick=()=>copy(g('out').value,g('cp'));
g('all').onclick=()=>g('out').value=shownList().map(x=>`【${x.n} ${x.f}】\n${ask(x)}`).join('\n\n');
for(const x of every){const m=new Image();m.onload=()=>{found[x.id]=m.naturalWidth===x.w&&m.naturalHeight===x.h||'raw';draw()};m.src=`../${x.dir}/${x.f}`}drawUses();draw();
try{const q=indexedDB.open('img-lib',1);q.onupgradeneeded=()=>q.result.createObjectStore('s');q.onsuccess=()=>{db=q.result;const r=db.transaction('s').objectStore('s').get('lib');r.onsuccess=()=>{lib=r.result||lib;draw()}}}catch(e){}}
