// 每區：[名稱, 圖示, 顏色, 圖片路徑(可省略)]；piece 有值時，放下的棋子統一用它
const C=['#f6b35b','#c9a27e','#ffe680','#a9d8ff','#8fe0d0','#ffb3c8','#bfe58a','#cdb4f0','#ff8f85'];
const make=list=>list.split(' ').map((x,i)=>{const [n,e]=x.split(':');return[n,e,C[i]]});
window.THEMES={
market:{title:'夜市喬攤位',win:'開市啦！',items:make('雞排:🍗 珍奶:🧋 蚵仔煎:🍳 剉冰:🍧 撈金魚:🐟 射氣球:🎈 烤玉米:🌽 臭豆腐:🍢 糖葫蘆:🍡')},
police:{title:'警察抓小偷',win:'小偷全落網！',piece:'👮',items:make('銀行:🏦 學校:🏫 醫院:🏥 超商:🏪 車站:🚉 博物館:🏛️ 旅館:🏨 工廠:🏭 樂園:🎡')},
garden:{title:'種植植物',win:'大豐收！',items:make('向日葵:🌻 鬱金香:🌷 仙人掌:🌵 番茄:🍅 胡蘿蔔:🥕 草莓:🍓 玉米:🌽 香菇:🍄 松樹:🌲')}};
