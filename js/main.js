const $=id=>document.getElementById(id);
let theme,board,puzzle,level,items=[],done=false,winTimer,run;
const SCREENS=['login','theme','levels','practice','lesson','game'];
const pic=(k,ext='png')=>window.IMAGES?.[k]||`images/${k}.${ext}`;
// 主題的代表圖：封面，沒有的話用章節棋子或第一個項目
const mainPic=(t,c=t.chapters[0])=>[t.art&&pic(t.dir+'/cover'),pic(t.dir+'/'+(c.file||t.file||t.items[0][3]))];
const levelsOf=t=>window.PUZZLES?.[t.dir]||[];
const chapterOf=(t,k)=>t.chapters.find(c=>k<=c.to)||t.chapters.at(-1);
const verb=t=>t.verb||'抓';
// 換成這個主題的說法：打叉變成鋪路、標腳印、放工具等；角色對調的主題（swap），棋子變成要抓或要挖的東西
function words(text,c){if(theme.swap)text=text.replace(/放錯/g,`${theme.verb||'抓'}錯`);
if(theme.say)for(const[a,b]of Object.entries(theme.say))text=text.replaceAll(a,b);
else if(theme.swap)text=text.replace(/打過叉/g,`放過${c?.name||theme.anyMark.slice(1)}`).replace(/叉錯/g,'標錯').replace(/打叉/g,c?`放${c.name}`:theme.anyMark);
return theme.swap?text.replace(/放[上下](一個)?棋子/g,`${theme.verb||'抓'}到$1${c?.target||theme.anyPiece}`).replace(/棋子/g,c?.target||theme.anyPiece):text}
const plain=t=>!t||/^data:/.test(t)?'':t,iconText=c=>plain(c.icon);
const techName=t=>LESSONS.find(x=>x.tech===t)?.title||'';
const LEVEL_NAMES={easy:'簡單',medium:'普通',hard:'困難'};

// ---------- 畫面切換與彈窗 ----------
// 存檔稍等一下再做，連續點或拖曳時不會每格都存；換畫面、離開分頁前會先存好
let saving=0,saveJob=null;const later=job=>{saveJob=job;clearTimeout(saving);saving=setTimeout(flush,400)},flush=()=>{clearTimeout(saving);const job=saveJob;saveJob=null;job?.()};
function show(id){flush();saveGame();document.documentElement.classList.toggle('playing',id==='game'||id==='lesson');if(id!=='game')clock.stop();closeModals();SCREENS.forEach(s=>$('s-'+s).hidden=s!==id);
Music.want(id==='game'||id==='lesson');document.body.dataset.theme=id==='login'?'market':theme.dir;toggleSettings(false);if(id==='theme')pick(theme);if(id==='levels')drawLevels();if(id==='practice')drawLessons();if(id!=='game')backdrop(id==='login'?null:Store.theme(theme.dir).cleared+1);scrollTo(0,0);fit()}
// 背景圖：k 是第幾關，換成那一章的背景；null 不用。沒有圖就維持原本的配色
const scenes=new Set;let sceneNow='';
function backdrop(k){const n=k==null||!theme.art?-1:theme.chapters.indexOf(chapterOf(theme,k)),url=sceneNow=n<0?'':pic(`${theme.dir}/bg-${n+1}`,'jpg');if(n>=0)loadStreets(n);
const set=on=>{document.body.classList.toggle('scene',on);$('scene').style.backgroundImage=on?`linear-gradient(#160c2b80,#160c2b80),url("${url}")`:''};
if(!url||missing.has(url))return set(false);if(scenes.has(url))return set(true);const m=new Image();m.onload=()=>{scenes.add(url);if(sceneNow===url)set(true)};m.onerror=()=>{missing.add(url);if(sceneNow===url)set(false)};m.src=url}
function openModal(id,focus){$(id).hidden=false;document.querySelectorAll('section').forEach(s=>s.inert=true);$(focus).focus()}
function closeModals(){clearTimeout(winTimer);$('win').hidden=$('intro').hidden=$('over').hidden=true;document.querySelectorAll('section').forEach(s=>s.inert=false)}
const toggleSettings=open=>{wipeReset();$('settings').hidden=!open;$('gear').setAttribute('aria-expanded',open)};

// ---------- 遊玩中鎖住畫面 ----------
const playing=()=>document.documentElement.classList.contains('playing'),landscape=matchMedia('(orientation:landscape) and (max-height:500px)');
// 盤面用掉剩下的高度，讓所有按鈕都在畫面內，不必捲動。橫放時由 CSS 決定
function fit(){for(const id of['s-game','s-lesson']){const s=$(id);if(s.hidden)continue;s.style.removeProperty('--board');if(landscape.matches)continue;
const wide=Math.min(innerWidth-24,560),b=s.querySelector('.board');s.style.setProperty('--board',wide+'px');
const pad=parseFloat(getComputedStyle(document.body).paddingBottom),over=s.getBoundingClientRect().bottom+pad-document.body.getBoundingClientRect().bottom;if(over>0)s.style.setProperty('--board',Math.max(180,Math.floor(b.offsetWidth-over))+'px')}
document.querySelectorAll('.msg').forEach(fitText)}
// 訊息太長就縮小字，不把按鈕往下推
function fitText(m){m.style.fontSize='';if(!m.textContent){m.style.height='';return}m.style.height='';if(!m.offsetHeight||m.scrollHeight<=m.clientHeight)return;const h=m.clientHeight;m.style.height=h+'px';let f=parseFloat(getComputedStyle(m).fontSize);while(m.scrollHeight>h&&f>10)m.style.fontSize=(f-=.5)+'px'}
document.querySelectorAll('.msg').forEach(m=>new MutationObserver(()=>fitText(m)).observe(m,{childList:true,characterData:true,subtree:true}));
const refit=new ResizeObserver(fit);document.querySelectorAll('#chapter,#lesson-idea').forEach(x=>refit.observe(x));
addEventListener('resize',fit);addEventListener('orientationchange',()=>setTimeout(fit,300));window.visualViewport?.addEventListener('resize',fit);
// iPhone 的 Safari 不完全理會 CSS，另外擋掉捲動、回彈、下拉更新與縮放。彈窗內容太長時仍可捲
document.addEventListener('touchmove',e=>{if(!playing())return;const m=e.target.closest?.('.modal');if(e.touches.length<2&&m&&m.scrollHeight>m.clientHeight)return;if(e.cancelable)e.preventDefault()},{passive:false});
for(const t of['gesturestart','gesturechange','dblclick'])document.addEventListener(t,e=>{if(playing())e.preventDefault()},{passive:false});
// 盤面用 pointer 事件操作，擋掉 touchstart 可避免雙擊放大、長按選單與從螢幕邊緣滑回上一頁
for(const id of['board','lesson-board'])$(id).addEventListener('touchstart',e=>{if(e.cancelable)e.preventDefault()},{passive:false});

// ---------- 主題選單 ----------
for(const t of Object.values(THEMES)){const b=document.createElement('button');b.dataset.theme=t.dir;b.innerHTML=`<span aria-hidden="true"></span><b>${t.title}</b>`;put(b.firstChild,mainPic(t),t.piece||t.items[0][1],'');b.onclick=()=>pick(t);$('themes').appendChild(b)}
function pick(t){theme=t;Store.data.last=t.dir;document.body.dataset.theme=t.dir;backdrop(Store.theme(t.dir).cleared+1);
const total=levelsOf(t).length,cleared=Math.min(Store.theme(t.dir).cleared,total),c=chapterOf(t,Math.min(cleared+1,total));
$('cover-title').textContent=t.title;$('cover-text').textContent=t.cover||'';put($('cover-icon'),mainPic(t,c),c.piece||t.piece||t.items[0][1],'');
$('cover-progress').textContent=`${c.name}｜已過 ${cleared} / ${total} 關`;$('go').disabled=!total;
$('go').textContent=!total?'還沒有題目':cleared>=total?'全部過關，選關重玩':cleared||Store.theme(t.dir).saves[1]?`繼續第 ${cleared+1} 關`:'從第 1 關開始';
[...$('themes').children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.theme===t.dir))}
const info=m=>$('info').textContent=m||`累計過關 ${Store.data.wins} 次`;

// ---------- 關卡列表 ----------
function drawLevels(){const list=levelsOf(theme),total=list.length,T=Store.theme(theme.dir);let from=1;$('badge-help').textContent='獎章：'+BADGES.map(b=>`${b.icon}${b.name}（${words(b.how)}）`).join('、')+'。過了的關卡可以重玩補拿。';$('levels').replaceChildren();
theme.chapters.forEach((c,i)=>{const to=i===theme.chapters.length-1?total:Math.min(c.to,total);if(from>to)return;
const techs=new Set,box=document.createElement('div'),h=document.createElement('h2'),grid=document.createElement('div');box.className='chapter';
h.textContent=`第 ${i+1} 章　${plain(c.piece)}${c.name}${c.target?`　${verb(theme)} ${iconText(c)}${c.target}`:''}`;
for(let k=from;k<=to;k++){const b=document.createElement('button'),s=document.createElement('small');b.textContent=k;
const p=list[k-1],got=BADGES.filter(x=>T.badges[k]?.[x.id]);s.innerHTML=`${LEVEL_NAMES[p.level]} ${p.tech}<br>${k<=T.cleared?got.map(x=>x.icon).join('')||'✓':k===T.cleared+1?'下一關':'🔒'}`;b.disabled=k>T.cleared+1;techs.add(p.tech);
if(k===T.cleared+1)b.className='now';b.setAttribute('aria-label',`第 ${k} 關 ${LEVEL_NAMES[p.level]} 最高技巧 ${p.tech} ${b.disabled?'未解鎖':k>T.cleared?'下一關':'已過關 '+got.map(x=>x.name).join('、')}`);b.onclick=()=>play(k);b.appendChild(s);grid.appendChild(b)}
const links=document.createElement('p');links.append('最高技巧，點了去練：',...[...techs].sort().map(t=>{const b=document.createElement('button');b.textContent=`${t} ${techName(t)}`;b.onclick=()=>openLesson(t,'levels');return b}));box.append(h,grid,links);$('levels').appendChild(box);from=to+1})}
const time=s=>s<60?`${s} 秒`:`${s/60|0}:${String(s%60).padStart(2,'0')}`;

// ---------- 遊戲 ----------
// 只計算看著遊戲畫面的時間
const clock={base:0,since:0,go(){this.since||=Date.now()},stop(){this.base=this.ms();this.since=0},ms(){return this.base+(this.since?Date.now()-this.since:0)},set(sec){this.base=sec*1000;this.since=0},sec(){return Math.round(this.ms()/1000)}};
// 每關固定的區域顏色順序，重玩時不會變
function areaOrder(k,len){let x=k*7919+17;const a=[...Array(len).keys()];for(let i=len-1;i>0;i--){x=(x*1103515245+12345)%2147483648;const j=x%(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
// 盤面 n 區各自的 [名稱, 圖示, 顏色, 棋子圖片, 棋子圖示, 打叉圖片, 區域稱呼, 代替叉的圖示, 叉畫成什麼, 招牌]
// 夜市的區域之間沒有粗框線，只靠顏色分辨，所以不讓容易看混的顏色相鄰。數字是 items 的順序，分數越高越容易看混；1 分的是色弱時容易看混
const NEAR={'5-7':9,'3-5':9,'3-7':9,'0-6':9,'2-7':9,'6-9':9,'1-8':4,'3-4':4,'0-1':4,'0-8':4,'1-2':2,'2-4':1,'0-9':1,'8-9':1,'6-10':9,'2-10':2,'0-10':1};
// 每關用哪幾攤：從第 1 關數下來，挑目前最少出現的，所以每種攤位出現得差不多多
function stallSet(k,n){const items=theme.items,used=items.map(()=>0),L=levelsOf(theme);let set;for(let j=1;j<=Math.min(k,L.length+1);j++){const last=j===Math.min(k,L.length+1),c=chapterOf(theme,j),m=last?n:L[j-1].size,mix=areaOrder(j,items.length),own=theme.picks?.[j]?.map(f=>items.findIndex(x=>x[3]===f)),has=(a,i)=>a?.includes(items[i][3])?1:0;
set=own||mix.sort((a,b)=>has(c.skip,a)-has(c.skip,b)||(j%2?has(c.must,b)-has(c.must,a):0)||used[a]-used[b]).slice(0,m);set.forEach(i=>used[i]++)}return set}
// 同一組攤位換不同的排法，挑相鄰區域顏色最不會看混的
function calmOrder(k,set,regions){const touch=new Set;regions.forEach((r,y)=>r.forEach((g,x)=>{for(const h of[r[x+1],regions[y+1]?.[x]])if(h!==undefined&&h!==g)touch.add(Math.min(g,h)+'-'+Math.max(g,h))}));
const pairs=[...touch].map(t=>t.split('-'));let best,low=Infinity;
const tryAll=set=>{for(let i=0;i<600&&low;i++){const o=areaOrder(k+i*997,set.length).map(j=>set[j]),bad=pairs.reduce((s,[a,b])=>s+(NEAR[Math.min(o[a],o[b])+'-'+Math.max(o[a],o[b])]||0),0);if(bad<low){low=bad;best=o}}};tryAll(set);
// 怎麼排都會看混時，換掉其中一攤
const c=chapterOf(theme,k),name=i=>theme.items[i][3];if(low>8)for(const j of theme.items.keys())if(!set.includes(j)&&!c.skip?.includes(name(j)))for(const i of set)if(low>8&&!c.must?.includes(name(i)))tryAll(set.map(x=>x===i?j:x));return best}
function dress(k,n,c,regions){const swap=theme.swap,file=swap?c.tfile:c.file||theme.file,piece=swap?c.icon:c.piece||theme.piece;
const pick=theme.picks?.[k]?.map(f=>theme.items.findIndex(x=>x[3]===f));
return(pick||(theme.soft?calmOrder(k,stallSet(k,n),regions):areaOrder(k,theme.items.length))).slice(0,n).map(i=>{const x=theme.items[i];return[x[0],x[1],x[2],pic(theme.dir+'/'+(file||x[3])),piece,pic(theme.dir+'/'+(swap?c.file:'mark')),x[4],swap&&!theme.draw?c.piece:'',theme.draw,theme.soft&&plate(x),theme.turn&&turns(x[3])]})}
// 攤位各方向的圖：{方向:[網址, 要不要左右翻轉]}
function turns(f){const t=theme.turn,url=pic(theme.dir+'/'+f),own=t.face[f];if(own)return{[own]:[url,false],[own==='left'?'right':'left']:[url,true]};
const o={down:[url,false]},side=pic(`${theme.dir}/${f}-left`,'webp');if(t.left.includes(f)){o.left=[side,false];o.right=[side,true]}if(t.up.includes(f))o.up=[pic(`${theme.dir}/${f}-up`,'webp'),false];return o}
// 攤位招牌：[文字, 樣式]。超過 3 個字分兩行
const plate=x=>[x[0].length>3?x[0].slice(0,3)+'\n'+x[0].slice(3):x[0],'plate'+(x[0].length>3?' two':'')+(theme.low.includes(x[3])?' low':'')+(theme.flat.includes(x[3])?' flat':'')+(theme.tall.includes(x[3])?' tall':'')];
const saveKey=()=>puzzle.regions.flat().join('');
function saveGame(){if(!board||done||$('s-game').hidden)return;const S=Store.theme(theme.dir).saves,cells=board.dump();
if(/[^0]/.test(cells)||run.lives<RULES.lives||run.hints<RULES.hints)S[level]={key:saveKey(),cells,sec:clock.sec(),...run};else delete S[level];Store.save()}
const targetOf=p=>RULES.fast[p.size+p.level]||RULES.fastDefault;
function play(k){const p=levelsOf(theme)[k-1];if(!p)return;show('game');level=k;backdrop(k);puzzle={regions:p.regions.map(r=>[...r].map(Number)),solution:p.solution};
const c=chapterOf(theme,k),n=p.size;items=dress(k,n,c,puzzle.regions);
// 題目換過的話，舊的盤面不能沿用
let s=Store.theme(theme.dir).saves[k];if(s&&(s.key!==saveKey()||s.cells.length!==n*n))s=null;
// 舊紀錄裡放錯的棋子直接拿掉，不扣命
const cells=s&&[...s.cells].map((v,i)=>v==='2'&&puzzle.solution[i/n|0]!==i%n?'0':v).join('');run=Store.run(s);
// 夜市的關卡說明寫在招牌上，「練 T2」放在命和時間中間
const soft=!!theme.soft;$('title').textContent=`第 ${k} 關`;$('sub').hidden=!soft;$('chapter').hidden=soft;$('sub').textContent=`${c.name} ${n}×${n} ${LEVEL_NAMES[p.level]}`;$('chapter').textContent=`${c.name}${c.target?` ${verb(theme)} ${iconText(c)}${c.target}`:''}｜${n}×${n} ${LEVEL_NAMES[p.level]}`;
$('practice-link')?.remove();const link=document.createElement('button');link.id='practice-link';link.textContent=`練 ${p.tech}`;link.setAttribute('aria-label',`這關最高技巧 ${p.tech} ${techName(p.tech)}，去練習`);link.onclick=()=>openLesson(p.tech,'game');soft?$('lives').after(link):$('chapter').append(link);
$('kill-text').textContent=words('可打叉',c);
done=false;clock.set(s?s.sec:0);board=createBoard($('board'),puzzle,items,onMove,cells,{level:k,scene:c.scene,auto:()=>Store.data.settings.auto});drawRun();$('msg').textContent=s?'已接續上次的盤面':'';
const first=k===1||theme.chapters.some(x=>x.to===k-1);if(first&&!s)openIntro(c);else clock.go()}
const howTo=c=>`點一下${words('打叉',c)}${theme.note?`，表示${theme.note}；`:'，'}快速點兩下${theme.swap?verb(theme)+c.target:`放${theme.say?.棋子||'上去'}`}。`;
function openIntro(c){const i=theme.chapters.indexOf(c)+1;$('intro-title').textContent=`第 ${i} 章　${c.name}`;icons($('intro-icon'),c,'chapter-'+i);
$('intro-text').textContent=c.target?`這次要${verb(theme)}的是「${c.target}」。\n每橫排、每直排、每個區域${theme.swap?`各有一個${c.target}`:`各放一個${c.name}`}，彼此不能相鄰。\n${howTo(c)}\n${words('放錯')}扣一條命，每關 ${RULES.lives} 條命、${RULES.hints} 次提示。`:`${theme.cover}。\n每橫排、每直排、每個區域各放一個，彼此不能相鄰。\n${howTo(c)}\n放錯扣一條命，每關 ${RULES.lives} 條命、${RULES.hints} 次提示。`;
openModal('intro','intro-go')}
// art 是有補圖時優先用的場景圖
function icons(el,c,art){el.classList.toggle('pair',!!c.target);put(el,theme.swap?pic(theme.dir+'/'+c.file):[theme.art&&pic(theme.dir+'/'+art),items[0][3]],theme.swap?c.piece:items[0][4]||items[0][1],'');
if(c.target){const a=document.createElement('small'),b=document.createElement('span');a.textContent='▶';put(b,c.tfile&&pic(theme.dir+'/'+c.tfile),c.icon,'');el.append(a,b)}}
function onMove(what,win,right){
Sound.play(win?'win':{place:'place',error:'error'}[what]||'mark');$('msg').textContent=board.hint()?tip:'';if(what==='mark'&&!right)run.crossed=true;
if(what==='error'){run.lives--;drawRun(true);if(!run.lives)return gameOver();$('msg').textContent=`${theme.swap?`這裡沒有${chapterOf(theme,level).target}`:'放錯了'}，扣一條命，還有 ${run.lives} 條。`}
if(!win)return later(saveGame);if(done)return;
saveJob=null;clock.stop();done=true;const s=clock.sec(),result={...run,sec:s,target:targetOf(levelsOf(theme)[level-1])},got=BADGES.filter(b=>b.ok(result)).map(b=>b.id);
const isNew=level>Store.theme(theme.dir).cleared,best=Store.clear(theme.dir,level,s,got);drawRun();
$('msg').textContent=`過關！用時 ${time(s)}，最佳 ${time(best)}`;const born=performance.now();showWin=()=>{if(performance.now()-born<500)return;/* 放最後一攤的那一下不算 */clearTimeout(winTimer);openWin(s,best,isNew,got)};const calm=$('board').classList.contains('party');$('view').textContent=calm?'看夜市':'看盤面';winTimer=setTimeout(showWin,calm?RULES.party:600)}
// 過關後點盤面：不等了，直接看結果；看完夜市也用同一個動作回來
let showWin=null;$('board').addEventListener('click',()=>{if(done&&showWin&&$('board').classList.contains('party'))showWin()});
// 命用完：這關從頭來，命和提示補滿
function gameOver(){saveJob=null;clock.stop();done=true;board.lock();delete Store.theme(theme.dir).saves[level];Store.save();const c=chapterOf(theme,level),p=levelsOf(theme)[level-1];
put($('over-icon'),theme.art?pic(theme.dir+'/lose'):c.tfile&&pic(theme.dir+'/'+c.tfile),c.icon||'💔','');$('over-title').textContent=theme.lost||c.target?theme.lost||`${c.target}跑掉了！`:'命用完了';$('over-text').textContent=`第 ${level} 關重新開始，命和提示都會補滿。`;
$('over-practice').textContent=`練 ${p.tech}`;$('over-practice').onclick=()=>openLesson(p.tech,'game');winTimer=setTimeout(openModal,600,'over','retry')}
function restart(){closeModals();board.reset();run=Store.run();done=false;clock.set(0);clock.go();$('msg').textContent='';drawRun();saveGame()}
function drawRun(hit){$('lives').textContent='❤️'.repeat(run.lives)+'🖤'.repeat(RULES.lives-run.lives);$('lives').setAttribute('aria-label',`剩 ${run.lives} 條命`);$('lives').classList.remove('hit');if(hit){void $('lives').offsetWidth;$('lives').classList.add('hit')}
$('hint').innerHTML=`提示 <b>${run.hints}</b>`;drawTimer()}
const mmss=s=>`${s/60|0}:${String(s%60).padStart(2,'0')}`;
function drawTimer(){if($('s-game').hidden||!level)return;const t=targetOf(levelsOf(theme)[level-1]),s=clock.sec(),text=theme.soft?`${mmss(s)}${s<=t?`　${mmss(t)} 內`:''}`:`⏱ ${mmss(s)}${s<=t?`　⚡ ${mmss(t)} 內`:''}`;if($('timer').textContent!==text)$('timer').textContent=text}
setInterval(drawTimer,500);
// 提示：第一次只說技巧和要看哪裡，同一步再按一次才標出答案，合計扣一次。檢查放錯、叉錯不扣
let tip='';
function useHint(){if(done)return;const h=findHint(puzzle.regions,board.state,puzzle.solution,g=>items[g][6]),say=t=>$('msg').textContent=tip=words(t,chapterOf(theme,level));
if(!h)return say('這題找不到下一步提示');if(h.fix){board.draw(h);return say(h.text)}
// 上一個提示還沒做完：再按只會標答案或重說一次，不換下一步也不扣
const cur=board.hint();if(cur&&!cur.fix){board.draw({...cur,peek:false});return say(cur.text)}
if(run.paid===h.id){board.draw(h);return say(h.text)}
if(!run.hints)return say('這關的提示用完了。叉錯的話，按提示還是會告訴你。');
run.hints--;run.paid=h.id;drawRun();saveGame();board.draw({...h,peek:true});say(`技巧 ${h.tech}「${techName(h.tech)}」：看藍框的${h.who}。想不到再按一次，會標出答案。`)}

// 過關畫面稍等一下再跳出，讓玩家看到完成的盤面，也避免手機誤點到按鈕
function openWin(s,best,isNew,got){$('win-badges').innerHTML=BADGES.map(b=>`<span class="${got.includes(b.id)?'got':''}"><b>${b.icon}</b>${b.name}</span>`).join('');const c=chapterOf(theme,level),last=level>=levelsOf(theme).length,up=!last&&chapterOf(theme,level+1)!==c?chapterOf(theme,level+1):null;
$('win-title').textContent=c.target?`${verb(theme)}到${c.target}了！`:theme.win;icons($('win-icon'),c,'win');
$('win-note').textContent=last?'🎉 全部關卡都過了！':up&&isNew?`🎉 進入下一章：${plain(up.piece)}${up.name}`:`第 ${level} 關完成`;
$('win-time').textContent=time(s);$('win-best').textContent=time(best);$('next').textContent=last?'回關卡列表':'下一關';
$('confetti').innerHTML=Array.from({length:28},(_,i)=>`<i style="left:${(i*37)%100}%;animation-delay:${(i%7)*.12}s;background:${C[i%C.length]}"></i>`).join('');openModal('win','next')}

// ---------- 按鈕 ----------
$('gear').onclick=()=>{toggleSettings($('settings').hidden);info()};
$('local').onclick=()=>{show('theme');info()};$('home').onclick=()=>show('login');$('list').onclick=()=>show('levels');
$('levels-back').onclick=$('back').onclick=()=>show('theme');$('to-levels').onclick=$('win-levels').onclick=()=>show('levels');
$('go').onclick=()=>{const k=Store.theme(theme.dir).cleared+1;k>levelsOf(theme).length?show('levels'):play(k)};
$('next').onclick=()=>level>=levelsOf(theme).length?show('levels'):play(level+1);$('view').onclick=()=>{closeModals();if($('board').classList.contains('party'))$('msg').textContent='點一下盤面，回到過關結果。'};
$('intro-go').onclick=()=>{closeModals();clock.go()};
$('undo').onclick=()=>{if(done)return;board.undo();$('msg').textContent='';saveGame()};

$('retry').onclick=restart;$('over-levels').onclick=()=>show('levels');
$('reset').onclick=restart;
$('hint').onclick=useHint;
// 設定：存在瀏覽器，清除遊玩紀錄時保留
const SETTINGS={sound:'音效',music:'音樂',auto:'自動打叉'};
function drawSettings(){for(const[k,name]of Object.entries(SETTINGS)){const on=Store.data.settings[k];$(k).textContent=`${name}：${on?'開':'關'}`;$(k).setAttribute('aria-pressed',on)}Sound.on=Store.data.settings.sound;Music.on=Store.data.settings.music;Music.update()}
for(const k in SETTINGS)$(k).onclick=()=>{Store.data.settings[k]=!Store.data.settings[k];Store.save();drawSettings()};
$('exp').onclick=()=>Store.export();
$('imp').onchange=async e=>{try{Store.merge(JSON.parse(await e.target.files[0].text()));Store.save();pick(theme);info('紀錄已匯入')}catch(x){info('匯入失敗：檔案格式不符')}e.target.value=''};
// 按兩次才清除：第一次變成確認，4 秒沒按就恢復
let wipeTimer;const wipeReset=()=>{clearTimeout(wipeTimer);$('wipe').classList.remove('sure');$('wipe').textContent='清除遊玩紀錄'};
$('wipe').onclick=()=>{const sure=$('wipe').classList.contains('sure');wipeReset();if(sure){Store.wipe();pick(theme);return info('已清除，所有主題都從第 1 關開始')}
$('wipe').classList.add('sure');$('wipe').textContent='再按一次，確定清除';wipeTimer=setTimeout(wipeReset,4000)};
window.onkeydown=e=>{if(e.key!=='Escape')return;if(!$('win').hidden)closeModals();else if(!$('intro').hidden)$('intro-go').click();else if(!$('over').hidden)restart();else toggleSettings(false)};
// 離開分頁時暫停計時並存檔，回來再繼續
document.addEventListener('visibilitychange',()=>{if(document.hidden)flush();if($('s-game').hidden||done)return;if(document.hidden){saveGame();clock.stop()}else if($('intro').hidden)clock.go()});
window.addEventListener('pagehide',()=>{flush();saveGame()});
Store.load();drawSettings();theme=THEMES[Store.data.last]||THEMES.police;
