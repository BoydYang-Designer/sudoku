// 有圖片就顯示圖片，找不到檔案改用文字符號
const missing=new Set;
// 符號可以是文字，也可以是 data: 開頭的內建小圖
function glyph(t){if(!/^data:/.test(t))return t;const m=new Image();m.alt='';m.draggable=false;m.src=t;m.style.cssText='width:86%;height:86%;object-fit:contain;pointer-events:none';return m}
// src 可以是一個網址，或依優先順序排好的幾個；都沒有就用文字符號
function put(b,src,text,alt){b.textContent='';const list=[].concat(src).filter(x=>x&&!missing.has(x));if(!list.length){b.append(glyph(text));return}
const m=new Image();m.alt=alt;m.draggable=false;m.style.cssText='width:100%;height:100%;object-fit:contain;pointer-events:none';
m.onerror=()=>{missing.add(list.shift());if(list.length)m.src=list[0];else m.replaceWith(glyph(text))};m.src=list[0];b.appendChild(m)}
// 夜市街：to 是相連的方向（n 上 e 右 s 下 w 左，照這個順序）；big 是整個角落都是街的方向（斜對面和兩旁都有），用來合併成大街
// 夜市：地面整片都是小方磚，打叉的格子站一組人
const CROWD=[[[34,36],[64,58]],[[62,34],[36,62]],[[50,30],[32,60],[68,64]],[[30,46],[66,40]]],SHIRTS=['#e4572e','#2e86de','#f3a712','#8e44ad','#16a085','#d6336c'];
// FLOOR 是區域顏色蓋在地面圖上的濃度。放上攤主後那一區再疊一層打亮的顏色：LIT 是濃度，GLOW 是混入多少暖白光
const FLOOR=.77,LIT=.5,GLOW=.2;
const glow=(color,GLOW)=>'#'+[1,3,5].map((i,k)=>Math.round(parseInt(color.slice(i,i+2),16)*(1-GLOW)+[255,246,205][k]*GLOW).toString(16).padStart(2,'0')).join('');
// k 是人潮的樣子（0～5），每格 2～3 人
const crowdImage=k=>svgUrl(CROWD[k%4].map(([x,y],i)=>`<path d="M${x-9} ${y+17}q0-13 9-13t9 13z" fill="${SHIRTS[(k+i*2)%6]}"/><circle cx="${x}" cy="${y}" r="6.500" fill="#ffd9b3"/><path d="M${x-7} ${y}a7 7 0 0 1 14 0q-7-4-14 0z" fill="#3a2418"/>`).join('').replace(/^/,'<g opacity=".7">')+'</g>');
// 格子 (r,c) 的街道往哪些方向相連、哪幾個角落合併成大街。on(r,c) 回答那一格是不是街
const joins=(on,r,c)=>{const near=(a,d)=>on(r+a,c+d);return[[['n',-1,0],['e',0,1],['s',1,0],['w',0,-1]].filter(x=>near(x[1],x[2])).map(x=>x[0]).join(''),
[[-1,1],[1,1],[1,-1],[-1,-1]].map(([a,d],i)=>near(a,0)&&near(0,d)&&near(a,d)?i:'').join('')]};
// 區域顏色加上透明度，疊在地面圖上
const tint=(color,a=FLOOR)=>color+Math.round(a*255).toString(16).padStart(2,'0');
// 每個方向可以用哪幾格的人：[第幾格, 要不要左右翻轉]。左右方向翻轉後可以互相代替，正面和背面翻轉後看起來像另一個人
const MIRROR={S:'S',N:'N',W:'E',E:'W',SW:'SE',SE:'SW',NW:'NE',NE:'NW'},FACING={};
for(const d in MIRROR)FACING[d]=[...SHEET_DIRS.flatMap((x,i)=>x===d?[[i,false]]:[]),...SHEET_DIRS.flatMap((x,i)=>x===MIRROR[d]?[[i,true]]:[])];
// 人物的固定站位（格子的比例座標）：每格 1～3 人，大人牽小孩算 2 人。人數和站位只看格子位置，加減街道時不會移動
// 同一格不出現同一個人。朝向：八個方向平均分配；直的街沒有人橫著走，橫的街沒有人直著走，這些人改朝街道的方向；轉角、路口、大街八個方向都有
const rnd=(a,b,c)=>{let x=Math.imul(a+1,73856093)^Math.imul(b+1,19349663)^Math.imul(c+1,83492791);x=Math.imul(x^x>>>13,1274126177);return((x^x>>>16)>>>0)/4294967296};
const TURN={ns:{E:'S',W:'N'},ew:{S:'E',N:'W'}},DIRS=Object.keys(MIRROR);
// host(r,c) 回答那一格的區域裡攤主在哪一格。有攤主時，區內的人都換成朝向攤主的，像在圍觀；站位和人數不變
const RING=['E','SE','S','SW','W','NW','N','NE'],turn8=(a,b)=>{const d=Math.abs(RING.indexOf(a)-RING.indexOf(b));return Math.min(d,8-d)};
const SPOTS=[[[.5,.5]],[[.31,.4],[.69,.62]],[[.3,.32],[.7,.44],[.42,.72]]];
// 街景圖 images/market/street.webp：一張 7×4 格，每格畫的是盤面 UNIT 格寬的範圍。編號從左上往右數：
// WALK 逛街的人、FACE 面向攤位的人（u 面向上、r 面向右、d 面向下，左邊用 r 翻轉）、SHOW 街頭藝人、WATCH 圍觀的人（u 站上面、r 站右邊）、其餘是裝飾
const COLS=7,UNIT=.8,WALK=9,FACE={u:9,r:12,d:15},SHOW=[18,19],WATCH={u:20,r:21},LAMP=22,BIN=23,COVER=24,BIG=[25,26,27];
// 每個圖案大約佔幾格寬、幾格高，過關畫面用來避免疊在一起
const SIZE='87,87 131,96 123,108 132,98 132,101 66,95 124,85 71,110 116,97 89,136 87,166 90,105 104,98 155,102 135,148 96,106 149,124 141,124 137,196 134,146 196,104 80,139 120,79 77,51 70,70 168,132 177,117 169,72'.split(' ').map(x=>x.split(',').map(v=>v/200*UNIT));
// 攤位（或藝人）在旁邊的格子，那一格的人要面向它：[橫移, 直移, 朝向, 翻轉]
const SIDES=[[-1,0,'u',false],[0,1,'r',false],[1,0,'d',false],[0,-1,'r',true]];
const faceTo=(at,r,c)=>{for(const[i,[a,d,to,flip]]of SIDES.entries())if(at(r+a,c+d))return{k:FACE[to]+(Math.floor(rnd(r+a,c+d,7)*3)+i)%3,flip,a,d}};
// PROP 是打叉時改放背景物（花台、桌椅）的機會。隨機決定，和答案無關；過關後會留在原位
const PROP=.14;
// 玩的時候：打叉的格子站一組人，攤位旁邊約七成的人面向攤位。picked 記住每格是哪一組，加減別格時不會換人
// 路燈、垃圾桶、人孔蓋等雜物會干擾解題，玩的時候不放，過關後才出現
function mingle(state,picked){const n=state.length,at=(r,c)=>state[r]?.[c]===2,used=Array(WALK).fill(0),all=[];for(const[k,p]of picked)if(state[k/n|0][k%n]!==1)picked.delete(k);else if(p.k<WALK)used[p.k]++;
for(let r=0;r<n;r++)for(let c=0;c<n;c++){if(state[r][c]!==1)continue;const i=r*n+c;if(!picked.has(i)){const near=new Set;if(Math.random()<PROP&&[...picked].filter(([,p])=>p.k>=WALK).length<Math.ceil(n/2)&&![...picked].some(([j,p])=>p.k>=WALK&&Math.hypot((j/n|0)-r,j%n-c)<2.3)){picked.set(i,{k:BIG[Math.random()*2|0],flip:Math.random()<.5,dx:0,dy:0});all.push({x:c+.5,y:r+.5,k:picked.get(i).k,flip:picked.get(i).flip});continue}
for(let a=-1;a<2;a++)for(let d=-1;d<2;d++)if(c+d>=0&&c+d<n&&picked.has(i+a*n+d))near.add(picked.get(i+a*n+d).k);
const k=used.map((u,j)=>[u+(near.has(j)?50:0)+Math.random()*.9,j]).sort((a,b)=>a[0]-b[0])[0][1];used[k]++;picked.set(i,{k,flip:Math.random()<.5,turn:Math.random()<.7,dx:(Math.random()-.5)*.2,dy:(Math.random()-.5)*.16})}
const p=picked.get(i),f=p.turn&&faceTo(at,r,c);all.push(f?{x:c+.5+f.d*.12,y:r+.5+f.a*.1,k:f.k,flip:f.flip}:{x:c+.5+p.dx,y:r+.5+p.dy,k:p.k,flip:p.flip})}return all}
// 一橫排剛好一攤，所以由上到下把每攤的正面連起來，就是一條彎彎的街
const AHEAD={down:[0,1],up:[0,-1],left:[-1,.35],right:[1,.35]};
function route(state,dirs){const n=state.length,st=state.map((row,r)=>{const c=row.indexOf(2),d=dirs[r]||'down',[a,b]=AHEAD[d];return{x:c+.5,y:r+.5,d,fx:Math.min(n-.35,Math.max(.35,c+.5+a*.95)),fy:Math.min(n-.35,Math.max(.35,r+.5+b*.95))}});
const k=[[st[0].fx<n/2?-.3:n+.3,st[0].fy+.2],...st.map(s=>[s.fx,s.fy]),[st[n-1].fx<n/2?n+.3:-.3,n-.45]],pts=[];
for(let i=0;i<k.length-1;i++){const a=k[Math.max(0,i-1)],b=k[i],c=k[i+1],d=k[Math.min(k.length-1,i+2)];for(let t=0;t<1;t+=.05)pts.push([0,1].map(q=>.5*(2*b[q]+(c[q]-a[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t*t+(3*b[q]-a[q]-3*c[q]+d[q])*t*t*t)))}
return{st,pts}}
const sag=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+Math.sin(t*Math.PI)*.22];
// 過關的街景：攤位前有人排隊，人沿著街走，玩的時候放的背景物 props 留在原位，其他地方留白
function streetScene(state,dirs,props){const n=state.length,{st,pts}=route(state,dirs),any=m=>Math.random()*m|0,all=[],lights=[],full=st.map(s=>[s.x,s.y,.96,1]),far=(x,y)=>Math.min(...pts.map(([a,b])=>Math.hypot(a-x,b-y)));
const wires=st.slice(1).map((s,i)=>[[st[i].x,st[i].y-.38],[s.x,s.y-.38]]);for(const[a,b]of wires)for(let t=.12;t<.9;t+=.06){const[x,y]=sag(a,b,t);full.push([x,y,.04,.04,1])}
const put=(x,y,k,flip=Math.random()<.5,wire=true)=>{const[w,h]=k===LAMP?[.34,.8]:SIZE[k];x=Math.min(n-w/2-.03,Math.max(w/2+.03,x));y=Math.min(n-h/2-.03,Math.max(h/2+.03,y));
if(full.some(([a,b,i,j,v])=>(wire||!v)&&Math.abs(a-x)<(w+i)/2-.03&&Math.abs(b-y)<(h+j)/2-.06)||all.some(p=>p.k===k&&k<SHOW[0]&&Math.hypot(p.x-x,p.y-y)<1.5))return false;full.push([x,y,w,h]);all.push({x,y,k,flip,w,h});return true};
for(const p of props)put(p.x,p.y,p.k,p.flip,false);
for(const s of st){const[a,b]=AHEAD[s.d];lights.push([s.x+a*.7,s.y+b*.75,1.25]);
const to=s.d==='down'?'u':s.d==='up'?'d':'r',flip=s.d==='right',side=s.d==='down'||s.d==='up',o=any(3);
[[.92,0],[1.0,.62],[1.0,-.62],[1.5,.1]].slice(0,n<7?3:4).forEach(([f,q],i)=>put(s.x+(side?q:Math.sign(a)*f),s.y+(side?b*f:q+.12),FACE[to]+(o+i)%3,flip,false))}
const free=[];for(let y=.5;y<n;y+=.5)for(let x=.5;x<n;x+=.5){const d=far(x,y),q=Math.min(...st.map(s=>Math.hypot(s.x-x,s.y-y)));if(q>1)free.push([x,y,d])}
const shows=[];for(let i=0;i<(n<7?1:2);i++){const b=free.filter(([x,y])=>x>.9&&x<n-.9&&y>.9&&y<n-.9&&shows.every(([a,d])=>Math.hypot(a-x,d-y)>3)).sort((a,b)=>Math.abs(a[2]-1.1)-Math.abs(b[2]-1.1)+(Math.random()-.5)*.3);
for(const[x,y]of b)if(put(x,y,SHOW[i],false,false)){shows.push([x,y]);lights.push([x,y,1.5]);put(x-.72,y,WATCH.r,false,false);put(x+.72,y,WATCH.r,true,false);put(x,y+.75,FACE.u+any(3),false,false);put(x,y-.75,WATCH.u,false,false);break}}
let big=Math.max(1,Math.round(n*n/16)-props.length),last=any(3);for(const[x,y]of free.filter(f=>f[2]>.95).sort(()=>Math.random()-.5)){if(!big)break;if(put(x,y,BIG[last%2])){big--;last++}}
let lamps=0,next=6;for(let i=6;i<pts.length&&lamps<n/2;i+=3){if(i<next)continue;const[x,y]=pts[i],[u,v]=pts[Math.min(pts.length-1,i+1)],l=Math.hypot(u-x,v-y)||1;for(const e of[.8,-.8])if(put(x-(v-y)/l*e,y+(u-x)/l*e,LAMP,false)){lamps++;next=i+pts.length/n*1.7;lights.push([x-(v-y)/l*e+.12,y+(u-x)/l*e,1.5]);break}}
for(let q=0;q<5;q++)for(let i=0;i<pts.length;i+=3){const[x,y]=pts[i],e=(Math.random()-.5)*.85;put(x+e*.8,y+e,any(WALK))}
for(let i=0;i<n*2;i++)put(Math.random()*n,Math.random()*n,any(WALK));
return{all:all.sort((a,b)=>a.y-b.y),lights,pts,wires}}
// 路燈：細桿、燈罩、發亮的燈泡，外面一圈光暈
function lampPost(t,x,y,c){const b=y+.3*c,h=y-.26*c;t.strokeStyle='#15131f';t.lineWidth=.055*c;t.lineCap='round';t.beginPath();t.moveTo(x,b);t.lineTo(x,h);t.stroke();t.strokeStyle='#4f5a63';t.lineWidth=.028*c;t.stroke();
t.fillStyle='#2b3038';t.beginPath();t.ellipse(x,b,.085*c,.045*c,0,0,7);t.fill();
const g=t.createRadialGradient(x,h,0,x,h,.55*c);g.addColorStop(0,'#fff0b8ee');g.addColorStop(.22,'#ffd27a99');g.addColorStop(.55,'#ffb04a38');g.addColorStop(1,'#ff9a3000');t.globalCompositeOperation='lighter';t.fillStyle=g;t.fillRect(x-.55*c,h-.55*c,1.1*c,1.1*c);t.globalCompositeOperation='source-over';
t.fillStyle='#fffbe6';t.strokeStyle='#7a4a1c';t.lineWidth=.016*c;t.beginPath();t.arc(x,h,.095*c,0,7);t.fill();t.stroke();t.fillStyle='#2b3038';t.beginPath();t.ellipse(x,h-.085*c,.075*c,.032*c,0,0,7);t.fill()}
function paint(canvas,sheet,state,ground,dirs,props){const t=canvas.getContext('2d'),W=canvas.width,cell=W/state.length,n=state.length,{all,lights,pts,wires}=streetScene(state,dirs,props),q=cell*ROAD_CELLS;
if(ground)for(let y=0;y<W;y+=q)for(let x=0;x<W;x+=q)t.drawImage(ground,x,y,q+1,q+1);else{t.fillStyle='#d4d0c8';t.fillRect(0,0,W,W)}
t.globalCompositeOperation='multiply';t.fillStyle='#3d4472';t.fillRect(0,0,W,W);t.globalCompositeOperation='screen';
for(let i=0;i<pts.length;i+=4){const x=pts[i][0]*cell,y=pts[i][1]*cell,g=t.createRadialGradient(x,y,0,x,y,1.05*cell);g.addColorStop(0,'#b07a4c2c');g.addColorStop(.5,'#b07a4c1a');g.addColorStop(1,'#b07a4c00');t.fillStyle=g;t.fillRect(x-1.05*cell,y-1.05*cell,2.1*cell,2.1*cell)}
for(const[x,y,far]of lights){const g=t.createRadialGradient(x*cell,y*cell,0,x*cell,y*cell,far*cell);g.addColorStop(0,'#ffb84d90');g.addColorStop(.5,'#ff9a3338');g.addColorStop(1,'#ff902000');t.fillStyle=g;t.fillRect(0,0,W,W)}
t.globalCompositeOperation='source-over';
{const v=t.createRadialGradient(W/2,W/2,W*.45,W/2,W/2,W*.76);v.addColorStop(0,'#0a0c2400');v.addColorStop(1,'#0a0c2488');t.fillStyle=v;t.fillRect(0,0,W,W)}
for(const p of all){t.save();t.translate((p.x+.03)*cell,(p.y+p.h*.36)*cell);t.scale(1,.42);const r=p.w*.56*cell,g=t.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,'#05061c98');g.addColorStop(.55,'#05061c70');g.addColorStop(1,'#05061c00');t.fillStyle=g;t.fillRect(-r,-r,2*r,2*r);t.restore()}
const s=sheet.s;for(const p of all)if(p.k===LAMP)lampPost(t,p.x*cell,p.y*cell,cell);else t.drawImage(sheet.bright,(p.k%COLS+(p.flip?COLS:0))*s,(p.k/COLS|0)*s,s,s,Math.round(p.x*cell-s/2),Math.round(p.y*cell-s/2),s,s);
// 燈串掛在上下兩攤之間
const colors=['#ffd866','#ff8a5c','#8fe0c8','#ff9fbf'],u=cell/100;let k=0;for(const[a,b]of wires){t.beginPath();for(let i=0;i<=1.001;i+=.05){const[x,y]=sag(a,b,i);t.lineTo(x*cell,y*cell)}t.strokeStyle='#1c1226c0';t.lineWidth=Math.max(1,1.5*u);t.stroke();
const m=Math.max(3,Math.round(Math.hypot(a[0]-b[0],a[1]-b[1])/.36));for(let i=1;i<m;i++,k++){const[fx,fy]=sag(a,b,i/m),x=fx*cell,z=fy*cell+3*u,g=t.createRadialGradient(x,z,0,x,z,13*u);g.addColorStop(0,colors[k%4]+'bb');g.addColorStop(1,colors[k%4]+'00');t.fillStyle=g;t.fillRect(x-13*u,z-13*u,26*u,26*u);t.fillStyle=colors[k%4];t.beginPath();t.arc(x,z,3.6*u,0,7);t.fill();t.fillStyle='#fffbe8';t.beginPath();t.arc(x,z,1.6*u,0,7);t.fill()}}}
function standing(on,n,pairs=[],host=()=>null){const all=[];
for(let r=0;r<n;r++)for(let c=0;c<n;c++){if(!on(r,c))continue;const[to]=joins(on,r,c),road=!to?'':/^[ns]+$/.test(to)?'ns':/^[ew]+$/.test(to)?'ew':'',used=[],here=[];
for(let left=1+Math.floor(rnd(r,c,60)*3),k=0;left>0;k++){let d=DIRS[Math.floor(rnd(r,c,k+80)*8)];d=TURN[road]?.[d]||d;const list=FACING[d],at=Math.floor(rnd(r,c,k+40)*list.length),size=i=>pairs.includes(i)?2:1,
[who,flip]=list.map((_,i)=>list[(at+i)%list.length]).find(v=>!used.includes(v[0])&&size(v[0])<=left)||list[at];used.push(who);left-=size(who);here.push({d,who,flip})}
const mirror=rnd(r,c,61)<.5;stall=host(r,c),busy=new Set;here.forEach((p,k)=>{const[a,b]=SPOTS[here.length-1][k],x=c+(mirror?1-a:a)+(rnd(r,c,k)-.5)*.08,y=r+b+(rnd(r,c,k+20)-.5)*.08;
if(stall){const want=RING[Math.round(Math.atan2(stall[0]+.5-y,stall[1]+.5-x)/Math.PI*4+8)%8],pair=pairs.includes(p.who),best=DIRS.flatMap(d=>FACING[d].filter(v=>pairs.includes(v[0])===pair&&!busy.has(v[0])).map(([who,flip],i)=>({d,who,flip,far:turn8(d,want)+rnd(r*9+k,c,i+100)*.9}))).sort((a,b)=>a.far-b.far)[0];if(best)p=best;busy.add(p.who)}
all.push({x,y,d:p.d,who:p.who,flip:p.flip})})}
return all.sort((a,b)=>a.y-b.y)}
// 把人物圖縮成盤面要用的大小（含左右翻轉），之後只要貼上，畫得快
// PERSON 是大小。FADE 是濃淡，人物是背景，要比攤位小、比攤位淡；區域亮起來後改用 FADE_LIT，恢復原本的顏色
// 街景圖另外存一份淡色低飽和的（CALM 是去掉多少顏色、PALE 是加多少白），玩的時候用；過關才用原色
const PERSON=.44,FADE=.88,FADE_LIT=1,CALM=.55,PALE=.16;
function spriteSheet(img,cell){const street=/street\./.test(img.src),cols=street?COLS:SHEET,rows=street?4:SHEET,s=Math.max(1,Math.round(cell*(street?UNIT:PERSON))),q=img.naturalWidth/cols,make=()=>{const c=document.createElement('canvas');c.width=s*cols*2;c.height=s*rows;return c};
const c=make(),t=c.getContext('2d');t.imageSmoothingQuality='high';for(let r=0;r<rows;r++)for(let k=0;k<cols*2;k++){t.save();t.translate(k*s,r*s);if(k>=cols){t.translate(s,0);t.scale(-1,1)}t.drawImage(img,k%cols*q,r*q,q,q,0,0,s,s);t.restore()}
if(!street)return{c,s,cols,pairs:PAIRS[img.src.match(/people-(\d)/)?.[1]]};
const d=make(),x=d.getContext('2d');x.drawImage(c,0,0);x.globalCompositeOperation='saturation';x.globalAlpha=CALM;x.fillStyle='#888';x.fillRect(0,0,d.width,d.height);x.globalCompositeOperation='source-over';x.globalAlpha=PALE;x.fillStyle='#fff';x.fillRect(0,0,d.width,d.height);x.globalCompositeOperation='destination-in';x.globalAlpha=1;x.drawImage(c,0,0);return{c:d,bright:c,s,cols,street}}
// old 是上次畫的人。只清掉並重畫有變的那一塊，回傳這次的名單
function drawPeople(canvas,sheet,now,cell,old,host=()=>null){const t=canvas.getContext('2d'),{c,s,cols}=sheet;for(const p of now){p.l=Math.round(p.x*cell-s/2);p.t=Math.round(p.y*cell-s/2);p.k??=p.who;p.lit=!!host(p.y|0,p.x|0);p.id=[p.l,p.t,p.k,p.flip,p.lit].join()}
let box=[0,0,canvas.width,canvas.height];if(old){const a=new Set(old.map(p=>p.id)),b=new Set(now.map(p=>p.id)),diff=[...old.filter(p=>!b.has(p.id)),...now.filter(p=>!a.has(p.id))];if(!diff.length)return now;
const l=Math.min(...diff.map(p=>p.l)),u=Math.min(...diff.map(p=>p.t));box=[l,u,Math.max(...diff.map(p=>p.l))+s-l,Math.max(...diff.map(p=>p.t))+s-u]}
const[x,y,w,h]=box;t.save();t.beginPath();t.rect(x,y,w,h);t.clip();t.clearRect(x,y,w,h);
for(const p of now)if(p.l<x+w&&p.l+s>x&&p.t<y+h&&p.t+s>y){t.globalAlpha=(p.lit?FADE_LIT:FADE)*(p.a||1);t.drawImage(c,(p.k%cols+(p.flip?cols:0))*s,(p.k/cols|0)*s,s,s,p.l,p.t,s,s)}t.restore();return now}
// 先載地面圖（小方磚），再載人潮圖。沒有就用那一章的道路圖和人物圖，再沒有就找最接近的一章；都沒有時由程式畫。people：undefined 還在載入（先只顯示道路）、null 沒有圖
let roadUrl='',people,artWant=-1;
function loadStreets(ch){if(ch<0||ch===artWant)return;artWant=ch;people=undefined;const again=()=>{for(const e of document.querySelectorAll('.board'))e.redraw?.()};
const first=(best,name,ext,done)=>{const todo=[pic(...best),...ROADS.map((_,i)=>i).sort((a,b)=>Math.abs(a-ch)-Math.abs(b-ch)||a-b).map(i=>pic(`market/${name}-${i+1}`,ext))];
(function next(){const url=todo.shift();if(!url)return done('',null);if(missing.has(url))return next();const m=new Image();m.onload=()=>artWant===ch&&done(url,m);m.onerror=()=>{missing.add(url);next()};m.src=url})()};
first(['market/tile','jpg'],'road','jpg',(url,m)=>{roadUrl=url;loadStreets.keep=m;again();first(['market/street','webp'],'people','png',(_,p)=>{people=p;again()})})}
const cached=(key,make)=>markCache[key]??=make();
// 只編碼必要的字元，網址短一點，換圖時瀏覽器比較省力
const markCache={}; // 畫過的叉圖案，重複使用
const svgUrl=x=>`url("data:image/svg+xml,${`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'>${x}</svg>`.replace(/"/g,"'").replace(/[%#<>]/g,encodeURIComponent)}")`;
// 腳印的走向：每一群相連的腳印從一端走到另一端，回傳 {格子編號: [角度, 橫移, 直移]}，角度 0 朝上、順時針
function stepFlow(state){const n=state.length,D=[[0,1],[1,0],[0,-1],[-1,0]],on=i=>state[i/n|0][i%n]===1,out={},seen=new Set;
const near=i=>D.map(([a,d])=>{const r=(i/n|0)+a,c=i%n+d;return r>=0&&c>=0&&r<n&&c<n&&on(r*n+c)?{to:r*n+c,d:[a,d]}:null}).filter(Boolean),all=[...Array(n*n).keys()].filter(on);
// 先從只有一個鄰居的盡頭出發，沒有盡頭的群再從最左上開始
for(const start of [...all.filter(i=>near(i).length<2),...all]){if(seen.has(start))continue;seen.add(start);const todo=[{i:start}];
for(const x of todo){x.next=near(x.i).filter(y=>!seen.has(y.to));for(const y of x.next){seen.add(y.to);todo.push({i:y.to,from:y.d})}}
for(const{i,from,next}of todo){const go=next.length===1?next[0].d:null,a=from||go,b=go||from;if(!a){out[i]=[25,0,0];continue}
out[i]=[Math.round(Math.atan2(a[1]+b[1],-(a[0]+b[0]))*180/Math.PI),12*(b[1]-a[1]),12*(b[0]-a[0])]}}return out}
const stepImage=([deg,x,y])=>{const foot=(a,b)=>`<ellipse cx="${a}" cy="${b-6}" rx="8" ry="12"/><ellipse cx="${a}" cy="${b+13}" rx="6" ry="6"/>`;return svgUrl(`<g transform="translate(${50+x} ${50+y}) rotate(${deg})" fill="#1c2147" opacity=".42">${foot(-12,20)}${foot(12,-20)}</g>`)};
// 小草：三種長相輪流，深綠色才能和綠色區域分開
const GRASS=['M50 74Q48 55 50 38M44 74Q40 58 30 48M56 74Q60 58 70 48M40 74Q34 66 24 64M60 74Q66 66 76 64','M46 74Q46 54 40 36M54 74Q56 56 64 42M40 74Q34 62 24 56M60 74Q68 64 78 62','M50 74Q52 56 58 36M44 74Q42 56 36 44M38 74Q32 66 22 62M58 74Q66 62 74 54'];
const grassImage=k=>svgUrl(`<path d="${GRASS[k%3]}" fill="none" stroke="#1f5a2c" stroke-width="5" stroke-linecap="round" opacity=".72"/>`);
// 盤面：狀態 0 空白、1 打叉、2 攤位
// saved：玩到一半的盤面，每格一個數字的字串，3 是自動打的叉
// 操作：點一下打叉或清掉，RULES.doubleTap 內再點同一格就放棋子；第一下立刻生效，不等第二下
// opt.auto()：是否自動打叉
// onChange(動作, 是否過關, 是不是答案格, 橫排, 直排)，動作：place 放對、error 放錯、mark 打叉、clear 清掉叉
function createBoard(el,puzzle,stalls,onChange,saved,opt={}){const reg=puzzle.regions,n=reg.length,soft=stalls[0][8]==='street'/* 夜市的區域之間不畫粗框線 */;
const state=reg.map((r,a)=>r.map((_,c)=>saved?[0,1,2,1][saved[a*n+c]]:0)),auto=new Set,history=[];
if(saved)[...saved].forEach((v,i)=>v==='3'&&auto.add(i));let locked=false,fresh=null,miss=false; // locked：過關後鎖住，按重來才解開
// hint：提示物件，zone 要看的整區或整排、fix 要改正、place 可放、kill 可打叉、focus 推理依據；peek 表示只框出 zone，還不標答案
// 提示會留在盤面上，直到那一步做完
let shown=null;const at=v=>([r,c])=>state[r][c]===v,isDone=h=>(h.place||[]).every(at(2))&&(h.kill||[]).every(at(1))&&(h.fix||[]).every(at(0));
// 格子只建立一次，之後每次只改有變的格子；整盤重建在手機上會卡
const seen=[];let beat=0;el.innerHTML='';el.classList.remove('party');el.style.backgroundImage='';el.style.setProperty('--n',n);el.style.gridTemplateColumns=`repeat(${n},1fr)`;
const cells=reg.flatMap((row,r)=>row.map((g,c)=>{const b=document.createElement('button');b.dataset.r=r;b.dataset.c=c;b.style.backgroundColor=stalls[g][2];
b.onclick=e=>{if(e.detail===0)cycle(r,c,e.timeStamp)};/* 僅鍵盤 */el.appendChild(b);return b}));
// 叉要畫成什麼：[種類, 圖案, 參數]
function markArt(r,c,flow){const kind=stalls[0][8];if(flow){const f=flow[r*n+c];return['step',f.join(),f]}if(kind==='grass')return['grass',(r*2+c)%3];
if(kind==='street')return['street',(r*3+c*2+(r*c>>1))%6+(people===null?'x':'')];return['x','']}
// 地面圖鋪在整個盤面下面，格子只疊半透明的區域顏色，點按時不用重畫地面
let floorUrl='';const ground=g=>floorUrl?tint(stalls[g][2]):stalls[g][2];
function layFloor(){const url=stalls[0][8]==='street'?roadUrl:'';if(url===floorUrl)return;floorUrl=url;el.style.backgroundImage=url?`url("${url}")`:'';el.style.backgroundSize=ROAD_CELLS/n*100+'%';cells.forEach((b,i)=>b.style.backgroundColor=ground(reg[i/n|0][i%n]))}
// 夜市攤位朝哪邊：不朝盤面外，靠邊剩三個方向、角落剩兩個。只看位置，和答案無關；先載好圖，放上去才不會慢半拍
for(const s of stalls)for(const[u]of Object.values(s[10]||{}))new Image().src=u;
function turnOf(g,r,c){const t=stalls[g][10],ok=Object.keys(t||{}).filter(d=>!(d==='up'&&!r||d==='down'&&r===n-1||d==='left'&&!c||d==='right'&&c===n-1));const d=ok[Math.floor(rnd(r,c,g+300)*ok.length)];return d?[...t[d],d]:null}
function drawArt(b,g,v,art){b.textContent='';b.style.backgroundImage='';b.style.backgroundColor=ground(g);delete b.dataset.step;
if(v===2){const a=document.createElement('span');const t=turnOf(g,+b.dataset.r,+b.dataset.c);a.className='art'+(t?.[1]?' flip':'');b.append(a);put(a,t?[t[0],stalls[g][3]]:stalls[g][3],stalls[g][4]||stalls[g][1],'');if(t)a.className+=' shade';if(stalls[g][9]&&!/ low| flat/.test(stalls[g][9][1])){const p=document.createElement('span');[p.textContent,p.className]=stalls[g][9];p.className+=' '+(t?.[2]||'');p.dataset.k=(t?.[0]||'').match(/market.([a-z]+)/)?.[1];b.append(p)}return}if(v!==1)return;const[kind,k,f]=art;
if(kind==='x'){const m=document.createElement('span'),who=stalls[g][7];m.className=who?'who':'x';put(m,stalls[g][5],who||'✕','');return b.appendChild(m)}
if(kind==='step')b.dataset.step=f[0];
// 人潮畫在盤面上的畫布；沒有圖才用程式畫的小人
if(kind==='street'){if(people===null)b.style.backgroundImage=cached('crowd'+k,()=>crowdImage(parseInt(k)));return}
b.style.backgroundImage=cached(kind+k,()=>kind==='step'?stepImage(f):grassImage(k))}
// 夜市：放上攤主的區域會亮起來。litFresh 是這次玩的時候才亮的區域，從攤位往外依序點燈一次；重新進關時直接是亮的
let litBefore=null;const litFresh=new Set;
function litNow(pieces){const lit={};if(stalls[0][8]!=='street')return lit;for(const[r,c]of pieces)lit[reg[r][c]]=[r,c];
for(const g of new Set(reg.flat()))if(!lit[g])litFresh.delete(g);else if(litBefore&&!litBefore[g])litFresh.add(g);litBefore=lit;return lit}
function drawLight(b,g,v,from,r,c){if(!from){b.style.removeProperty('--lit');b.style.removeProperty('--far');return}
const color=tint(glow(stalls[g][2],GLOW),LIT);b.style.setProperty('--far',Math.round(Math.hypot(r-from[0],c-from[1])*60)+'ms');
// 整區共用一圈以攤位為中心的暖光，每格畫出自己的那一塊
const lamp=`radial-gradient(ellipse 280% 280% at ${(from[1]-c+.5)*100}% ${(from[0]-r+.5)*100}%,#fff3d04a,#fff3d000),`;
// 攤位那一格多一圈燈光，是盤面上最亮的地方
b.style.setProperty('--lit',(v===2?'radial-gradient(circle at 50% 55%,#fff3c4c0,#ffe08a55 45%,#ffd66b00 75%),':'')+lamp+`linear-gradient(${color},${color})`)}
function draw(hint){layFloor();shown=hint||null;const zone=new Set((hint?.zone||[]).map(([r,c])=>r*n+c)),tag={},s=[];
if(!hint?.peek)for(const k of ['focus','kill','place','fix'])for(const[r,c]of hint?.[k]||[])tag[r*n+c]=(tag[r*n+c]||'')+' h-'+k;
const flow=stalls[0][8]==='steps'?stepFlow(state):null;state.forEach((row,r)=>row.forEach((v,c)=>v===2&&s.push([r,c])));const lit=litNow(s);if(fresh)beat^=1;
reg.forEach((row,r)=>row.forEach((g,c)=>{const i=r*n+c,b=cells[i],v=state[r][c],old=seen[i],art=v===1?markArt(r,c,flow):null;let cls='cell',frame='';
if(!soft&&r&&reg[r-1][c]!==g)cls+=' t';if(!soft&&c&&reg[r][c-1]!==g)cls+=' l';
if(v===2&&s.some(([a,d])=>(a!==r||d!==c)&&(a===r||d===c||reg[a][d]===g||(Math.abs(a-r)<2&&Math.abs(d-c)<2))))cls+=' bad';
cls+=tag[i]||'';if(v)cls+=v===2?' piece':' mark';if(art&&art[0]!=='x')cls+=' drawn';
// b 讓同一格連續動作時動畫能重播
if(fresh===r+','+c)cls+=(miss?' miss':' pop')+(beat?' b':'');
if(lit[g])cls+=' lit'+(litFresh.has(g)?' spark':'');
if(zone.has(i))frame=[['5px','#0a47ff'],['7px','#fff']].flatMap(([w,k])=>[[-1,0,'0 W'],[1,0,'0 -W'],[0,-1,'W 0'],[0,1,'-W 0']].filter(([a,d])=>{const y=r+a,x=c+d;return y<0||x<0||y>=n||x>=n||!zone.has(y*n+x)}).map(x=>`inset ${x[2].replace('W',w)} 0 ${k}`)).join();
const look=v+(art?art[0]+art[1]:''),light=lit[g]?v+'@'+lit[g]:'';
if((old?.light||'')!==light)drawLight(b,g,v,lit[g],r,c);
if(old?.cls!==cls)b.className=cls;
if(old?.look!==look)drawArt(b,g,v,art);
if(old?.look!==look||old.on!==zone.has(i)||old.frame!==frame){b.querySelector('.zone')?.remove();if(zone.has(i)){const t=document.createElement('span');t.className='zone';t.style.boxShadow=frame;b.appendChild(t)}}
if(old?.v!==v)b.setAttribute('aria-label',`第 ${r+1} 橫排第 ${c+1} 直排 ${stalls[g][6]}${['','，已打叉','，已放置'][v]}`);
seen[i]={cls,look,light,v,frame,on:zone.has(i)}}));drawCrowd();party()}
// 人物畫在蓋住整個盤面的一張畫布上，街道有變才重畫
const picked=new Map;let crowd=null,crowdKey='',sheet=null,crowdNow=null,wide=0; // wide 是盤面寬度，由 ResizeObserver 更新；每次點按都去問瀏覽器會變慢
function drawCrowd(){if(stalls[0][8]!=='street')return;const px=Math.round(wide*Math.min(3,window.devicePixelRatio||1)),key=people&&px?px+people.src.slice(-60)+state.map(r=>r.join('')).join()+Object.keys(litBefore):'';
if(key===crowdKey)return;crowdKey=key;if(!key){if(crowd)crowd.hidden=true;crowdNow=null;return}
if(!crowd){crowd=document.createElement('canvas');crowd.className='crowd';crowd.setAttribute('aria-hidden','true');el.appendChild(crowd)}crowd.hidden=false;
if(crowd.width!==px||sheet?.from!==people){crowd.width=crowd.height=px;sheet={...spriteSheet(people,px/n),from:people};crowdNow=null}
const on=(r,c)=>state[r]?.[c]===1,host=(r,c)=>litBefore[reg[r][c]];crowdNow=drawPeople(crowd,sheet,sheet.street?mingle(state,picked):standing(on,n,sheet.pairs,host),px/n,crowdNow,host)}
// 過關：在人潮上面疊一張畫，慢慢浮現。重來就拿掉
let finale=null;function party(){const on=soft&&!!sheet?.street&&wide>0&&solved();el.classList.toggle('party',on);if(!on){finale?.remove();finale=null;return}
if(finale?.width===crowd.width)return;const old=finale;finale=document.createElement('canvas');finale.className='finale'+(old?' still':'');finale.setAttribute('aria-hidden','true');finale.width=finale.height=crowd.width;paint(finale,sheet,state,roadUrl&&loadStreets.keep,state.map((row,r)=>{const c=row.indexOf(2);return turnOf(reg[r][c],r,c)?.[2]}),[...picked].filter(([,p])=>p.k>=WALK).map(([i,p])=>({x:i%n+.5,y:(i/n|0)+.5,k:p.k,flip:p.flip})));old?.remove();el.appendChild(finale)}
const solved=()=>state.every((row,r)=>row.every((v,c)=>(v===2)===(puzzle.solution[r]===c)));
const changed=(r,c,what)=>{syncAuto();miss=what==='error';fresh=r+','+c;const win=solved();draw(shown&&!win&&!isDone(shown)?shown:null);fresh=null;if(win)locked=true;onChange(what,win,puzzle.solution?.[r]===c,r,c)};
// 自動打叉：棋子影響到的空格打叉；棋子拿掉後，只收回自動打的叉
function syncAuto(){const pieces=[];state.forEach((row,r)=>row.forEach((v,c)=>v===2&&pieces.push([r,c])));
state.forEach((row,r)=>row.forEach((v,c)=>{const i=r*n+c,hit=pieces.some(([a,d])=>a===r||d===c||reg[a][d]===reg[r][c]||(Math.abs(a-r)<2&&Math.abs(d-c)<2));
if(v!==1)auto.delete(i);if(v===1&&auto.has(i)&&!hit){auto.delete(i);row[c]=0}else if(!v&&hit&&opt.auto?.()){auto.add(i);row[c]=1}}))}
const remember=()=>history.push([state.map(r=>[...r]),[...auto]]);
let lastTap={};
function cycle(r,c,t=performance.now()){if(locked)return;const k=r*n+c,near=lastTap.k===k&&t-lastTap.t<RULES.doubleTap;if(near&&lastTap.twice)return; // 放完後多點的不算
lastTap={k,t,twice:near};const v=state[r][c];
if(v===2)return; // 放上去的一定是對的，不用再動
if(auto.has(k)&&opt.auto?.())return; // 自動打的叉一定不是答案
if(near){const right=puzzle.solution[r]===c;state[r][c]=right?2:1;changed(r,c,right?'place':'error')}
else{remember();state[r][c]=v?0:1;changed(r,c,v?'clear':'mark')}}
// press：按下的格子；drag：是否正在拖曳（整段拖曳復原時一次撤回）；last：上一個位置，用來補上滑太快跳過的格子
let press=null,drag=false,last=null,finger=null,box=null;
// box 是按下時量好的盤面位置，拖曳中直接換算是哪一格，不用一直問瀏覽器
const measure=()=>{const b=el.getBoundingClientRect();box={x:b.left+el.clientLeft,y:b.top+el.clientTop,w:el.clientWidth,h:el.clientHeight}};
const cellAt=(x,y)=>{const c=Math.floor((x-box.x)/box.w*n),r=Math.floor((y-box.y)/box.h*n);return r>=0&&c>=0&&r<n&&c<n?[r,c]:null};
const mark=([r,c])=>{if(locked||state[r][c]!==0)return;state[r][c]=1;changed(r,c,'mark')};
el.onpointerdown=e=>{if(e.button!==0||locked||press)return;e.preventDefault();measure();press=cellAt(e.clientX,e.clientY);if(!press)return;drag=false;finger=e.pointerId;last=[e.clientX,e.clientY];
try{el.setPointerCapture(finger)}catch(x){}}; // 盤面會重畫，抓住整個盤面，手指才不會中途斷掉
window.onpointermove=e=>{if(!press||e.pointerId!==finger)return;const [x,y]=last,dx=e.clientX-x,dy=e.clientY-y,steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/(box.w/n/3)));last=[e.clientX,e.clientY];
for(let i=1;i<=steps;i++){const p=cellAt(x+dx*i/steps,y+dy*i/steps);if(!p)continue;
if(!drag){if(p[0]===press[0]&&p[1]===press[1])continue;drag=true;lastTap={};remember();mark(press)}mark(p)}};
const end=()=>{press=null;drag=false};
window.onpointerup=e=>{if(!press||e.pointerId!==finger)return;const p=press,tapped=!drag;end();if(tapped)cycle(...p,e.timeStamp)};
window.onpointercancel=e=>{if(e.pointerId===finger)end()};
draw();el.redraw=()=>draw(shown);createBoard.watch?.disconnect();if(stalls[0][8]==='street')(createBoard.watch=new ResizeObserver(()=>{wide=el.clientWidth;drawCrowd();party()})).observe(el);return{state,draw,hint:()=>shown,dump:()=>state.flat().map((v,i)=>v===1&&auto.has(i)?3:v).join(''),
undo(){if(locked)return;lastTap={};const h=history.pop();if(h){h[0].forEach((row,r)=>row.forEach((v,c)=>state[r][c]=v));auto.clear();h[1].forEach(i=>auto.add(i));draw()}},
lock(){locked=true},reset(){locked=false;history.length=0;auto.clear();state.forEach(r=>r.fill(0));draw()}}}
