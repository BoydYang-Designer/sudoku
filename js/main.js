const $=id=>document.getElementById(id);
let theme,board,puzzle,level,items=[],done=false,winTimer;
const SCREENS=['login','theme','levels','practice','lesson','game'];
const pic=k=>window.IMAGES?.[k]||`images/${k}.png`;
const levelsOf=t=>window.PUZZLES?.[t.dir]||[];
const chapterOf=(t,k)=>t.chapters.find(c=>k<=c.to)||t.chapters.at(-1);
const LEVEL_NAMES={easy:'簡單',medium:'普通',hard:'困難'};

// ---------- 畫面切換與彈窗 ----------
function show(id){saveGame();if(id!=='game')clock.stop();closeModals();SCREENS.forEach(s=>$('s-'+s).hidden=s!==id);
Music.want(id==='game'||id==='lesson');document.body.dataset.theme=id==='login'?'market':theme.dir;toggleSettings(false);if(id==='theme')pick(theme);if(id==='levels')drawLevels();if(id==='practice')drawLessons();scrollTo(0,0)}
function openModal(id,focus){$(id).hidden=false;document.querySelectorAll('section').forEach(s=>s.inert=true);$(focus).focus()}
function closeModals(){clearTimeout(winTimer);$('win').hidden=$('intro').hidden=true;document.querySelectorAll('section').forEach(s=>s.inert=false)}
const toggleSettings=open=>{wipeReset();$('settings').hidden=!open;$('gear').setAttribute('aria-expanded',open)};

// ---------- 主題選單 ----------
for(const t of Object.values(THEMES)){const b=document.createElement('button');b.dataset.theme=t.dir;b.innerHTML=`<span aria-hidden="true">${t.piece||t.items[0][1]}</span><b>${t.title}</b>`;b.onclick=()=>pick(t);$('themes').appendChild(b)}
function pick(t){theme=t;Store.data.last=t.dir;document.body.dataset.theme=t.dir;
const total=levelsOf(t).length,cleared=Math.min(Store.theme(t.dir).cleared,total),c=chapterOf(t,Math.min(cleared+1,total));
$('cover-title').textContent=t.title;$('cover-text').textContent=t.cover||'';$('cover-icon').textContent=c.piece||t.piece||t.items[0][1];
$('cover-progress').textContent=`${c.name}｜已過 ${cleared} / ${total} 關`;$('go').disabled=!total;
$('go').textContent=!total?'還沒有題目':cleared>=total?'全部過關，選關重玩':cleared||Store.theme(t.dir).saves[1]?`繼續第 ${cleared+1} 關`:'從第 1 關開始';
[...$('themes').children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.theme===t.dir))}
const info=m=>$('info').textContent=m||`累計過關 ${Store.data.wins} 次`;

// ---------- 關卡列表 ----------
function drawLevels(){const total=levelsOf(theme).length,T=Store.theme(theme.dir);let from=1;$('levels').replaceChildren();
theme.chapters.forEach((c,i)=>{const to=i===theme.chapters.length-1?total:Math.min(c.to,total);if(from>to)return;
const box=document.createElement('div'),h=document.createElement('h2'),grid=document.createElement('div');box.className='chapter';
h.textContent=`第 ${i+1} 章　${c.piece||''}${c.name}${c.target?`　抓 ${c.icon}${c.target}`:''}`;
for(let k=from;k<=to;k++){const b=document.createElement('button'),s=document.createElement('small');b.textContent=k;
s.textContent=T.best[k]!=null?`✓ ${time(T.best[k])}`:k<=T.cleared?'✓':k===T.cleared+1?'下一關':'🔒';b.disabled=k>T.cleared+1;
if(k===T.cleared+1)b.className='now';b.setAttribute('aria-label',`第 ${k} 關 ${b.disabled?'未解鎖':s.textContent}`);b.onclick=()=>play(k);b.appendChild(s);grid.appendChild(b)}
box.append(h,grid);$('levels').appendChild(box);from=to+1})}
const time=s=>s<60?`${s} 秒`:`${s/60|0}:${String(s%60).padStart(2,'0')}`;

// ---------- 遊戲 ----------
// 只計算看著遊戲畫面的時間
const clock={base:0,since:0,go(){this.since||=Date.now()},stop(){this.base=this.ms();this.since=0},ms(){return this.base+(this.since?Date.now()-this.since:0)},set(sec){this.base=sec*1000;this.since=0},sec(){return Math.round(this.ms()/1000)}};
// 每關固定的區域圖示順序，重玩時不會變
function areaOrder(k,len){let x=k*7919+17;const a=[...Array(len).keys()];for(let i=len-1;i>0;i--){x=(x*1103515245+12345)%2147483648;const j=x%(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
// 盤面 n 區各自的 [名稱, 圖示, 顏色, 棋子圖片, 棋子圖示, 打叉圖片]
function dress(k,n,c){const file=c.file||theme.file,piece=c.piece||theme.piece;
return areaOrder(k,theme.items.length).slice(0,n).map(i=>{const x=theme.items[i];return[x[0],x[1],x[2],pic(theme.dir+'/'+(file||x[3])),piece,pic(theme.dir+'/mark')]})}
const saveKey=()=>puzzle.regions.flat().join('');
function saveGame(){if(!board||done||$('s-game').hidden)return;const S=Store.theme(theme.dir).saves,cells=board.dump();
if(/[^0]/.test(cells))S[level]={key:saveKey(),cells,sec:clock.sec()};else delete S[level];Store.save()}
function play(k){const p=levelsOf(theme)[k-1];if(!p)return;show('game');level=k;puzzle={regions:p.regions.map(r=>[...r].map(Number)),solution:p.solution};
const c=chapterOf(theme,k),n=p.size;items=dress(k,n,c);
// 題目換過的話，舊的盤面不能沿用
let s=Store.theme(theme.dir).saves[k];if(s&&(s.key!==saveKey()||s.cells.length!==n*n))s=null;
$('title').textContent=`第 ${k} 關`;$('chapter').textContent=`${c.name}${c.target?` 抓 ${c.icon}${c.target}`:''}｜${n}×${n} ${LEVEL_NAMES[p.level]}`;
done=false;clock.set(s?s.sec:0);board=createBoard($('board'),puzzle,items,onMove,s?.cells,{auto:()=>Store.data.settings.auto});$('msg').textContent=s?'已接續上次的盤面':'';
const first=k===1||theme.chapters.some(x=>x.to===k-1);if(first&&!s)openIntro(c);else clock.go()}
function openIntro(c){const i=theme.chapters.indexOf(c)+1;$('intro-title').textContent=`第 ${i} 章　${c.name}`;icons($('intro-icon'),c);
$('intro-text').textContent=c.target?`這次要抓的是「${c.target}」。\n每橫排、每直排、每個區域各派一位${c.name}，彼此不能相鄰。`:`${theme.cover}。\n每橫排、每直排、每個區域各放一個，彼此不能相鄰。`;
openModal('intro','intro-go')}
function icons(el,c){el.textContent='';el.classList.toggle('pair',!!c.target);put(el,items[0][3],items[0][4]||items[0][1],'');
if(c.target){const a=document.createElement('small'),b=document.createElement('span');a.textContent='▶';b.textContent=c.icon;el.append(a,b)}}
function onMove(v,win,bad){Sound.play(win?'win':bad?'error':v===2?'place':'mark');if(!win){$('msg').textContent='';saveGame();return}if(done)return;
clock.stop();done=true;const s=clock.sec(),isNew=level>Store.theme(theme.dir).cleared,best=Store.clear(theme.dir,level,s);
$('msg').textContent=`過關！用時 ${time(s)}，最佳 ${time(best)}`;winTimer=setTimeout(openWin,600,s,best,isNew)}
// 過關畫面稍等一下再跳出，讓玩家看到完成的盤面，也避免手機誤點到按鈕
function openWin(s,best,isNew){const c=chapterOf(theme,level),last=level>=levelsOf(theme).length,up=!last&&chapterOf(theme,level+1)!==c?chapterOf(theme,level+1):null;
$('win-title').textContent=c.target?`抓到${c.target}了！`:theme.win;icons($('win-icon'),c);
$('win-note').textContent=last?'🎉 全部關卡都過了！':up&&isNew?`🎉 進入下一章：${up.piece||''}${up.name}`:`第 ${level} 關完成`;
$('win-time').textContent=time(s);$('win-best').textContent=time(best);$('next').textContent=last?'回關卡列表':'下一關';
$('confetti').innerHTML=Array.from({length:28},(_,i)=>`<i style="left:${(i*37)%100}%;animation-delay:${(i%7)*.12}s;background:${C[i%C.length]}"></i>`).join('');openModal('win','next')}

// ---------- 按鈕 ----------
$('gear').onclick=()=>{toggleSettings($('settings').hidden);info()};
$('local').onclick=()=>{show('theme');info()};$('home').onclick=()=>show('login');$('list').onclick=()=>show('levels');
$('levels-back').onclick=$('back').onclick=()=>show('theme');$('to-levels').onclick=$('win-levels').onclick=()=>show('levels');
$('go').onclick=()=>{const k=Store.theme(theme.dir).cleared+1;k>levelsOf(theme).length?show('levels'):play(k)};
$('next').onclick=()=>level>=levelsOf(theme).length?show('levels'):play(level+1);$('view').onclick=closeModals;
$('intro-go').onclick=()=>{closeModals();clock.go()};
$('undo').onclick=()=>{board.undo();saveGame()};
$('reset').onclick=()=>{closeModals();board.reset();done=false;clock.set(0);clock.go();$('msg').textContent='';saveGame()};
$('hint').onclick=()=>{if(done)return;const h=findHint(puzzle.regions,board.state,puzzle.solution,g=>items[g][1]+items[g][0]);board.draw(h);$('msg').textContent=h?h.text:'這題找不到下一步提示'};
// 設定：存在瀏覽器，清除遊玩紀錄時保留
const SETTINGS={sound:'音效',music:'音樂',auto:'自動打叉'};
function drawSettings(){for(const[k,name]of Object.entries(SETTINGS)){const on=Store.data.settings[k];$(k).textContent=`${name}：${on?'開':'關'}`;$(k).setAttribute('aria-pressed',on)}Sound.on=Store.data.settings.sound;Music.on=Store.data.settings.music;Music.update()}
for(const k in SETTINGS)$(k).onclick=()=>{Store.data.settings[k]=!Store.data.settings[k];Store.save();drawSettings()};
$('exp').onclick=()=>Store.export();
$('imp').onchange=async e=>{try{Store.merge(JSON.parse(await e.target.files[0].text()));Store.save();pick(theme);info('紀錄已匯入')}catch(x){info('匯入失敗：檔案格式不符')}e.target.value=''};
// 按兩次才清除：第一次變成確認，4 秒沒按就恢復
let wipeTimer;const wipeReset=()=>{clearTimeout(wipeTimer);$('wipe').classList.remove('sure');$('wipe').textContent='清除遊玩紀錄'};
$('wipe').onclick=()=>{const sure=$('wipe').classList.contains('sure');wipeReset();if(sure){Store.wipe();pick(theme);return info('已清除，三個主題都從第 1 關開始')}
$('wipe').classList.add('sure');$('wipe').textContent='再按一次，確定清除';wipeTimer=setTimeout(wipeReset,4000)};
window.onkeydown=e=>{if(e.key!=='Escape')return;if(!$('win').hidden)closeModals();else if(!$('intro').hidden)$('intro-go').click();else toggleSettings(false)};
// 離開分頁時暫停計時並存檔，回來再繼續
document.addEventListener('visibilitychange',()=>{if($('s-game').hidden||done)return;if(document.hidden){saveGame();clock.stop()}else if($('intro').hidden)clock.go()});
window.addEventListener('pagehide',saveGame);
Store.load();drawSettings();theme=THEMES[Store.data.last]||THEMES.police;
