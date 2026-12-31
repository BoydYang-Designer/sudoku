// 本機紀錄：瀏覽器自動暫存，另可匯出／匯入檔案
// themes[主題] = {cleared 已過到第幾關, best {關卡: 秒}, badges, saves {關卡: 玩到一半的盤面、命、提示}}
const Store={data:{wins:0,best:{},themes:{},last:'',drills:{},drafts:{},settings:{sound:true,music:true,auto:false}},
load(){try{const d=JSON.parse(localStorage.getItem('nm-save'));for(const k in this.data.settings)if(typeof d?.settings?.[k]==='boolean')this.data.settings[k]=d.settings[k];this.merge(d)}catch(e){}},
theme(dir){return this.data.themes[dir]??={cleared:0,best:{},badges:{},saves:{}}},
// 匯入時取兩邊較好的紀錄，不會讓進度倒退。drills[技巧]={題號:1} 是解完的練習題；badges[關卡]={獎章:1}。best 是改成關卡制之前的舊紀錄，只保留不使用
merge(d){if(!d||typeof d.best!=='object'||!d.best)throw Error('格式不符');const D=this.data;
D.wins=Math.max(D.wins,+d.wins||0);if(typeof d.last==='string')D.last=d.last;
const low=(to,from)=>{for(const[k,v]of Object.entries(from||{}))if(+v>=0)to[k]=Math.min(+v,to[k]??Infinity)};low(D.best,d.best);
// lessons 是舊版「3 題都練過」的記號
for(const k in d.lessons||{})if(/^T[1-9]$/.test(k))Object.assign(D.drills[k]??={},{0:1,1:1,2:1});
for(const[k,v]of Object.entries(d.drills||{}))if(/^T[1-9]$/.test(k))for(const i in v)if(/^\d+$/.test(i))(D.drills[k]??={})[i]=1;
// drafts[技巧]：練到一半的題目。j 題號、m 方向、look 顏色順序、key 換題檢查、cells 盤面
for(const[k,s]of Object.entries(d.drafts||{}))if(/^T[1-9]$/.test(k)&&s&&typeof s.key==='string'&&/^[0-3]+$/.test(s.cells)&&[s.j,s.m,s.look].every(v=>Number.isInteger(v)&&v>=0))D.drafts[k]??={j:s.j,m:s.m,look:s.look,key:s.key,cells:s.cells};
for(const[k,t]of Object.entries(d.themes||{})){const m=this.theme(k);m.cleared=Math.max(m.cleared,Math.floor(+t?.cleared)||0);low(m.best,t?.best);
for(const[n,v]of Object.entries(t?.badges||{}))for(const b of BADGES)if(/^\d+$/.test(n)&&v?.[b.id])(m.badges[n]??={})[b.id]=1;
for(const[n,s]of Object.entries(t?.saves||{}))if(s&&typeof s.key==='string'&&/^[0-3]+$/.test(s.cells)&&+s.sec>=0)m.saves[n]??={key:s.key,cells:s.cells,sec:+s.sec,...Store.run(s)}}},
// 命、提示等關卡中的狀態；沒有的（舊紀錄）補成全滿
run(s){const num=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max?v:max;return{lives:num(s?.lives,RULES.lives)||RULES.lives,hints:num(s?.hints,RULES.hints),crossed:s?s.crossed??/1/.test(s.cells||''):false,paid:typeof s?.paid==='string'?s.paid.slice(0,300):''}},
save(){try{localStorage.setItem('nm-save',JSON.stringify(this.data))}catch(e){}},
// 過關：回傳最佳秒數。第一次過這關才累計次數與推進進度
clear(dir,level,sec,badges=[]){const t=this.theme(dir);if(level>t.cleared){t.cleared=level;this.data.wins++}
const b=t.best[level]=Math.min(sec,t.best[level]??Infinity);for(const id of badges)(t.badges[level]??={})[id]=1;delete t.saves[level];this.save();return b},
// 清除全部遊玩紀錄：進度、最佳時間、玩到一半的盤面、過關次數、技巧練習
wipe(){Object.assign(this.data,{wins:0,best:{},themes:{},drills:{},drafts:{}});this.save()},
export(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(this.data)],{type:'application/json'}));a.download='game-save.json';a.click()}};
