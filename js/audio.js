// 音效：audio/sfx/<名稱>.mp3；背景音樂：audio/bgm/theme.mp3。找不到檔案時改用合成音
// 合成音每個音是 [頻率, 開始秒, 長度]
const Sound={on:true,ctx:null,files:{},missing:new Set,
synth:{place:[[660,0,.09]],mark:[[330,0,.05]],error:[[196,0,.12],[165,.13,.2]],win:[[523,0,.12],[659,.12,.12],[784,.24,.12],[1047,.36,.3]]},
// 瀏覽器要等玩家點過畫面才准出聲，所以第一次用到才建立
audio(){this.ctx??=new AudioContext();if(this.ctx.state==='suspended')this.ctx.resume();return this.ctx},
tone(f,at,d,vol,type,out){const c=this.ctx,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(vol,at+.01);g.gain.exponentialRampToValueAtTime(.0001,at+d);o.connect(g).connect(out||c.destination);o.start(at);o.stop(at+d+.02)},
play(name){if(!this.on)return;if(this.missing.has(name))return this.beep(name);
const a=this.files[name]??=new Audio(`audio/sfx/${name}.mp3`);a.currentTime=0;a.play().catch(e=>{if(e.name==='AbortError')return;if(e.name!=='NotAllowedError')this.missing.add(name);this.beep(name)})},
beep(name){try{const c=this.audio();for(const[f,t,d]of this.synth[name])this.tone(f,c.currentTime+t,d,.09,name==='error'?'square':'sine')}catch(e){}}};

// 背景音樂：進入關卡或練習時播放，離開或切到別的分頁就停
const Music={on:true,wanted:false,file:null,noFile:false,timer:0,step:0,next:0,out:null,
// 合成版：輕柔的五聲音階循環，低音每兩拍換一次
melody:[392,0,440,523,0,440,392,0,330,0,392,440,0,392,330,0,294,0,330,392,0,440,392,0,330,294,0,262,0,294,330,0],bass:[131,110,147,98],
want(v){this.wanted=v;this.update()},
update(){const go=this.wanted&&this.on&&!document.hidden;if(!go){this.file?.pause();this.stopSynth();return}
if(this.noFile)return this.startSynth();if(!this.file){this.file=new Audio('audio/bgm/theme.mp3');this.file.loop=true;this.file.volume=.35}
this.file.play().catch(e=>{if(e.name==='AbortError'||e.name==='NotAllowedError')return;this.noFile=true;this.update()})},
startSynth(){if(this.timer)return;try{const c=Sound.audio();this.out=c.createGain();this.out.gain.value=.5;this.out.connect(c.destination);this.next=c.currentTime+.1;this.timer=setInterval(()=>this.fill(),200);this.fill()}catch(e){}},
// 先排好接下來 0.6 秒的音，計時稍微延遲也不會斷
fill(){const c=Sound.ctx;if(this.next<c.currentTime)this.next=c.currentTime+.05;while(this.next<c.currentTime+.6){const i=this.step++%this.melody.length,f=this.melody[i];
if(f)Sound.tone(f,this.next,.55,.045,'triangle',this.out);if(i%8===0)Sound.tone(this.bass[i/8],this.next,2,.05,'sine',this.out);this.next+=.32}},
stopSynth(){clearInterval(this.timer);this.timer=0;this.out?.disconnect();this.out=null}};
document.addEventListener('visibilitychange',()=>Music.update());
