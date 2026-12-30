// 每區：[名稱, 圖示, 顏色, 圖片路徑(可省略)]；piece 有值時，放下的棋子統一用它
const C=['#f6b35b','#c9a27e','#ffe680','#a9d8ff','#8fe0d0','#ffb3c8','#bfe58a','#cdb4f0','#ff8f85'];
const make=list=>list.split(' ').map((x,i)=>{const [n,e,f]=x.split(':');return[n,e,C[i],f]});
window.THEMES={
market:{dir:'market',title:'夜市喬攤位',win:'開市啦！',items:make('雞排:🍗:chicken 珍奶:🧋:bubbletea 蚵仔煎:🍳:omelet 剉冰:🍧:ice 撈金魚:🐟:goldfish 射氣球:🎈:balloon 烤玉米:🌽:corn 臭豆腐:🍢:tofu 糖葫蘆:🍡:tanghulu')},
police:{dir:'police',file:'police',title:'警察抓小偷',win:'小偷全落網！',piece:'👮',items:make('銀行:🏦:bank 學校:🏫:school 醫院:🏥:hospital 超商:🏪:store 車站:🚉:station 博物館:🏛️:museum 旅館:🏨:hotel 工廠:🏭:factory 樂園:🎡:park')},
garden:{dir:'garden',title:'種植植物',win:'大豐收！',items:make('向日葵:🌻:sunflower 鬱金香:🌷:tulip 仙人掌:🌵:cactus 番茄:🍅:tomato 胡蘿蔔:🥕:carrot 草莓:🍓:strawberry 玉米:🌽:corn 香菇:🍄:mushroom 松樹:🌲:pine')}};
