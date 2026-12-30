const $=id=>document.getElementById(id);let theme,board,puzzle,start,done,counted,timer,want='easy',order,items=[];
const show=id=>{closeWin();['login','theme','game'].forEach(s=>$('s-'+s).hidden=s!==id);document.body.dataset.theme=id==='login'?'market':theme.dir;toggleSettings(false);if(id==='theme')pick(theme);scrollTo(0,0)};
// 過關畫面：稍等一下再跳出，讓玩家看到完成的盤面，也避免手機誤點到按鈕
let winTimer;
const sections=()=>document.querySelectorAll('section');
function closeWin(){clearTimeout(winTimer);$('win').hidden=true;sections().forEach(s=>s.inert=false)}
function openWin(sec,best,again){$('win-note').hidden=!again;$('win-title').textContent=theme.win;$('win-time').textContent=sec+' 秒';$('win-best').textContent=best+' 秒';
const icon=$('win-icon');icon.textContent='';put(icon,items[0][3],theme.piece||items[0][1],'');
$('confetti').innerHTML=Array.from({length:28},(_,i)=>`<i style="left:${(i*37)%100}%;animation-delay:${(i%7)*.12}s;background:${C[i%C.length]}"></i>`).join('');
$('win').hidden=false;sections().forEach(s=>s.inert=true);$('again').focus()}
const pic=k=>window.IMAGES?.[k]||`images/${k}.png`;
// 把主題的名稱、顏色、圖片套到這一題的各區
function dress(){items=[];order.forEach((i,g)=>{const x=theme.items[i];items[g]=[x[0],x[1],x[2],pic(theme.dir+'/'+(theme.file||x[3])),theme.piece,pic(theme.dir+'/mark')]});}
// 8×8 的簡單、困難即時出題太慢，有題庫時才開放
const bankOf=(lv,n)=>window.PUZZLES?.[lv+n]||[];
const allowed=(lv,n)=>n<8||lv==='medium'||bankOf(lv,n).length>0;
// 先顯示「出題中」再開始算，避免畫面像當掉
function newGame(){closeWin();$('msg').textContent='出題中…';clearTimeout(timer);timer=setTimeout(startGame,30)}
// want 記住玩家選的難度，盤面換回來時會恢復
function startGame(){const n=+$('size').value,lv=allowed(want,n)?want:'medium';for(const o of $('level').options)o.disabled=!allowed(o.value,n);$('level').value=lv;
const bank=bankOf(lv,n),key=lv+n;puzzle=bank.length?bank[Math.random()*bank.length|0]:generateLevel(n,lv);order=shuffle([...theme.items.keys()]).slice(0,n);dress();
board=createBoard($('board'),puzzle,items,(v,win)=>{Sound.play(v===2?660:330);if(!win){$('msg').textContent='';return}if(done)return;
done=true;Sound.play(880,.4);const s=Math.round((Date.now()-start)/1000),again=counted,best=again?Store.data.best[key]:Store.win(key,s);counted=true;
$('msg').textContent=theme.win+(again?'重玩同一題，不計入紀錄':`用時 ${s} 秒，最佳 ${best} 秒`);winTimer=setTimeout(openWin,600,s,best,again)});
start=Date.now();done=counted=false;$('msg').textContent=lv===want?'':'8×8 目前只開放普通'}
for(const t of Object.values(THEMES)){const b=document.createElement('button');b.dataset.theme=t.dir;b.innerHTML=`<span aria-hidden="true">${t.piece||t.items[0][1]}</span><b>${t.title}</b>`;b.onclick=()=>pick(t);$('themes').appendChild(b)}
// 主題選單：點主題只換封面與配色，按「開始」才進遊戲
function pick(t){theme=t;document.body.dataset.theme=t.dir;$('cover-title').textContent=t.title;$('cover-text').textContent=t.cover||'';
$('cover-icon').textContent=t.piece||t.items[0][1];$('cover-items').textContent=t.items.slice(0,6).map(x=>x[1]).join(' ');
[...$('themes').children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.theme===t.dir))}
const toggleSettings=open=>{$('settings').hidden=!open;$('gear').setAttribute('aria-expanded',open)};
$('gear').onclick=()=>{toggleSettings($('settings').hidden);info()};
$('go').onclick=()=>{$('title').textContent=theme.title;$('board').innerHTML='';show('game');newGame()};
theme=THEMES.market;
const info=m=>$('info').textContent=m||`累計過關 ${Store.data.wins} 次`;
$('local').onclick=()=>{show('theme');info()};$('home').onclick=()=>show('login');$('back').onclick=()=>{show('theme');info()};
$('new').onclick=$('size').onchange=newGame;$('level').onchange=()=>{want=$('level').value;newGame()};
$('undo').onclick=()=>board.undo();
$('again').onclick=newGame;$('view').onclick=closeWin;$('menu').onclick=()=>$('back').click();
window.onkeydown=e=>{if(e.key!=='Escape')return;if(!$('win').hidden)closeWin();else toggleSettings(false)};
$('reset').onclick=()=>{closeWin();board.reset();done=false;start=Date.now();$('msg').textContent=''};
$('hint').onclick=()=>{if(done)return;const h=findHint(puzzle.regions,board.state,puzzle.solution,g=>items[g][0]);board.draw(h);$('msg').textContent=h?h.text:'這題找不到下一步提示'};
$('sound').onclick=()=>{Sound.on=!Sound.on;$('sound').textContent='音效：'+(Sound.on?'開':'關')};
$('exp').onclick=()=>Store.export();
$('imp').onchange=async e=>{try{Store.merge(JSON.parse(await e.target.files[0].text()));Store.save();info('紀錄已匯入')}catch(x){info('匯入失敗：檔案格式不符')}e.target.value=''};
Store.load();
