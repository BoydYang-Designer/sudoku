const $=id=>document.getElementById(id);let board,puzzle,start,done;
function newGame(){const n=+$('size').value;puzzle=generate(n);const stalls=shuffle([...STALLS]).slice(0,n);
board=createBoard($('board'),puzzle,stalls,(v,win)=>{Sound.play(v===2?660:330);if(win&&!done){done=true;const s=Math.round((Date.now()-start)/1000);Sound.play(880,.4);$('msg').textContent=`開市啦！用時 ${s} 秒，最佳 ${Store.best(n,s)} 秒`}else if(!win)$('msg').textContent=''});
start=Date.now();done=false;$('msg').textContent=''}
$('new').onclick=$('size').onchange=newGame;
$('undo').onclick=()=>board.undo();
$('reset').onclick=()=>{board.reset();done=false;start=Date.now();$('msg').textContent=''};
$('hint').onclick=()=>{const h=findHint(puzzle.regions,board.state);board.draw(h?.cell);$('msg').textContent=h?h.text:'目前的基本提示找不到下一步，請檢查有沒有放錯或打錯叉'};
$('sound').onclick=()=>{Sound.on=!Sound.on;$('sound').textContent='音效：'+(Sound.on?'開':'關')};
newGame();
