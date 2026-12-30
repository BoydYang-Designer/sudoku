// 本機紀錄：瀏覽器自動暫存，另可匯出／匯入檔案
const Store={data:{wins:0,best:{}},
load(){try{this.merge(JSON.parse(localStorage.getItem('nm-save')))}catch(e){}},
merge(d){if(!d||typeof d.best!=='object'||!d.best)throw Error('格式不符');this.data.wins=Math.max(this.data.wins,+d.wins||0);for(const[k,v]of Object.entries(d.best))if(+v>=0)this.data.best[k]=Math.min(+v,this.data.best[k]??Infinity)},
save(){try{localStorage.setItem('nm-save',JSON.stringify(this.data))}catch(e){}},
win(k,sec){this.data.wins++;const b=Math.min(sec,this.data.best[k]??Infinity);this.data.best[k]=b;this.save();return b},
export(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(this.data)],{type:'application/json'}));a.download='game-save.json';a.click()}};
