const $=id=>document.getElementById(id);let theme,board,puzzle,start,done,order,items=[];
const show=id=>['login','theme','game'].forEach(s=>$('s-'+s).hidden=s!==id);
const pic=k=>window.IMAGES?.[k]||`images/${k}.png`;
// 換主題只換外觀：沿用同一題與盤面進度
function restyle(){order.forEach((i,g)=>{const x=theme.items[i];items[g]=[x[0],x[1],x[2],pic(theme.dir+'/'+(theme.file||x[3])),theme.piece,pic(theme.dir+'/mark')]});$('title').textContent=theme.title;$('skin').value=theme.dir}
function newGame(){const n=+$('size').value,easy=$('level').value==='easy'&&n<7;if(n>=7)$('level').value='normal';
const bank=window.PUZZLES?.[(easy?'easy':'normal')+n];puzzle=bank?.length?bank[Math.random()*bank.length|0]:easy?generateEasy(n):generate(n);order=shuffle([...theme.items.keys()]).slice(0,n);items=[];restyle();
board=createBoard($('board'),puzzle,items,(v,win)=>{Sound.play(v===2?660:330);if(win&&!done){done=true;const s=Math.round((Date.now()-start)/1000);Sound.play(880,.4);$('msg').textContent=`${theme.win}用時 ${s} 秒，最佳 ${Store.win((easy?'easy':'normal')+n,s)} 秒`}else if(!win)$('msg').textContent=''});
start=Date.now();done=false;$('msg').textContent=''}
for(const t of Object.values(THEMES)){const b=document.createElement('button');b.textContent=(t.piece||t.items[0][1])+' '+t.title;b.onclick=()=>{theme=t;show('game');newGame()};$('themes').appendChild(b);$('skin').add(new Option(t.title,t.dir))}
$('skin').onchange=()=>{theme=THEMES[$('skin').value];restyle();board.draw();if(done)$('msg').textContent=theme.win};
const info=m=>$('info').textContent=m||`累計過關 ${Store.data.wins} 次`;
$('local').onclick=()=>{show('theme');info()};$('home').onclick=()=>show('login');$('back').onclick=()=>{show('theme');info()};
$('new').onclick=$('size').onchange=$('level').onchange=newGame;
$('undo').onclick=()=>board.undo();
$('reset').onclick=()=>{board.reset();done=false;start=Date.now();$('msg').textContent=''};
$('hint').onclick=()=>{const h=findHint(puzzle.regions,board.state);board.draw(h?.cell);$('msg').textContent=h?h.text:'基本提示找不到下一步，請檢查有沒有放錯或打錯叉'};
$('sound').onclick=()=>{Sound.on=!Sound.on;$('sound').textContent='音效：'+(Sound.on?'開':'關')};
$('exp').onclick=()=>Store.export();
$('imp').onchange=async e=>{try{Store.merge(JSON.parse(await e.target.files[0].text()));Store.save();info('紀錄已匯入')}catch(x){info('匯入失敗：檔案格式不符')}e.target.value=''};
Store.load();
