// 音檔放在 audio/sfx/；找不到檔案時改播合成音
const Sound={on:true,ctx:null,files:{660:'place',330:'mark',880:'win'},
play(f=440,d=.08){if(!this.on)return;const name=this.files[f];
if(!name)return this.beep(f,d);
const a=new Audio(`audio/sfx/${name}.mp3`);a.play().catch(()=>this.beep(f,d))},
beep(f,d){try{this.ctx??=new AudioContext();const o=this.ctx.createOscillator(),g=this.ctx.createGain();g.gain.value=.08;o.frequency.value=f;o.connect(g).connect(this.ctx.destination);o.start();o.stop(this.ctx.currentTime+d)}catch(e){}}};
