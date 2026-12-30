// 暫用合成音；之後換成 audio/sfx 裡的檔案
const Sound={on:true,ctx:null,play(f=440,d=.08){if(!this.on)return;try{this.ctx??=new AudioContext();const o=this.ctx.createOscillator(),g=this.ctx.createGain();g.gain.value=.08;o.frequency.value=f;o.connect(g).connect(this.ctx.destination);o.start();o.stop(this.ctx.currentTime+d)}catch(e){}}};
