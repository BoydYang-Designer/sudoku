// 每區：[名稱, 圖示, 顏色, 圖片路徑(可省略)]；piece 有值時，放下的棋子統一用它
const C=['#f6b35b','#c9a27e','#ffe680','#a9d8ff','#8fe0d0','#ffb3c8','#bfe58a','#cdb4f0','#ff8f85'];
const make=list=>list.split(' ').map((x,i)=>{const [n,e,f]=x.split(':');return[n,e,C[i],f]});
window.THEMES={
market:{dir:'market',title:'夜市喬攤位',cover:'幫每個攤位喬到好位置',win:'開市啦！',items:make('雞排:🍗:chicken 珍奶:🥤:bubbletea 蚵仔煎:🍳:omelet 剉冰:🍧:ice 撈金魚:🐟:goldfish 射氣球:🎈:balloon 烤玉米:🌽:corn 臭豆腐:🍢:tofu 糖葫蘆:🍡:tanghulu')},
police:{dir:'police',file:'police',title:'警察抓小偷',cover:'派警察守住每個街區',win:'小偷全落網！',piece:'👮',items:make('銀行:🏦:bank 學校:🏫:school 醫院:🏥:hospital 超商:🏪:store 車站:🚉:station 博物館:🏛️:museum 旅館:🏨:hotel 工廠:🏭:factory 樂園:🎡:park')},
garden:{dir:'garden',title:'種植植物',cover:'每塊田都種下一株',win:'大豐收！',items:make('向日葵:🌻:sunflower 鬱金香:🌷:tulip 仙人掌:🌵:cactus 番茄:🍅:tomato 胡蘿蔔:🥕:carrot 草莓:🍓:strawberry 玉米:🌽:corn 香菇:🍄:mushroom 松樹:🌲:pine')}};
// 關卡章節：to 到第幾關為止（最後一章包含之後新增的關卡）。
// piece／file 棋子圖示與圖片檔名、target／icon 要抓的對象，沒寫就用主題原本的
const chapters=(k,list)=>THEMES[k].chapters=list.map(([to,name,piece,file,target,icon])=>({to,name,piece,file,target,icon}));
chapters('police',[[10,'巡警','👮','police','小偷','🦝'],[25,'刑警','🕵️','detective','流氓','😎'],[40,'特警','💂','swat','頭目','🦹'],[60,'局長','🤠','chief','老大','🤵']]);
chapters('market',[[10,'巷口小攤'],[25,'社區夜市'],[40,'觀光夜市'],[60,'夜市傳奇']]);
chapters('garden',[[10,'陽台盆栽'],[25,'小菜園'],[40,'大花園'],[60,'夢幻農場']]);
// 給維護器寫 prompt 用。新增主題時可省略，會改用檔名
const addEn=(k,bg,mark,list)=>Object.assign(THEMES[k],{bg,markEn:mark,en:Object.fromEntries(list.split('|').map((v,i)=>[THEMES[k].items[i][3],v]))});
addEn('market','Taiwanese night market at night','orange traffic cone','fried chicken cutlet|bubble milk tea|oyster omelet|shaved ice|goldfish scooping tub|balloon shooting game|grilled corn|fried stinky tofu|candied fruit skewer');
addEn('police','evening city','footprint','bank|school|hospital|convenience store|train station|museum|hotel|factory|amusement park');
addEn('garden','sunny garden','small grey pebble','sunflower|tulip|flowering cactus|tomato plant|carrot|strawberry plant|corn stalk|shiitake mushroom|young pine tree');
Object.assign(THEMES.police.en,{police:'friendly cartoon police patrol officer',detective:'friendly cartoon police detective in trench coat',swat:'friendly cartoon special forces police officer with helmet',chief:'friendly cartoon police chief with medals'});
