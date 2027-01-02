// 每區：[名稱, 圖示, 顏色, 圖片路徑(可省略), 區域稱呼]；piece 有值時，放下的棋子統一用它
// 顏色與名稱成對，提示用名稱指出是哪一區，改顏色時名稱要一起改
const C=['#ffa53d','#a98c78','#fff08a','#82bdff','#7fe3d0','#ffc6de','#9ad152','#b896ee','#f4716b'],CN='橘色 棕色 黃色 藍色 青色 粉紅色 綠色 紫色 紅色'.split(' ');
const make=list=>list.split(' ').map((x,i)=>{const [n,e,f]=x.split(':');return[n,e,C[i],f,CN[i]+'區']});
window.THEMES={
market:{dir:'market',title:'夜市喬攤位',cover:'幫每個攤位喬到好位置',win:'開市啦！',soft:true,draw:'street',note:'這格留給人走',say:{打過叉:'鋪過街道',叉錯:'鋪錯街道',打叉:'鋪街道',棋子:'攤位'},items:make('雞排:🍗:chicken 珍奶:🥤:bubbletea 蚵仔煎:🍳:omelet 剉冰:🍧:ice 撈金魚:🐟:goldfish 射氣球:🎈:balloon 烤玉米:🌽:corn 臭豆腐:🍢:tofu 糖葫蘆:🍡:tanghulu 瑪麗歐芭樂:🍈:guava 棉花糖:🍭:cottoncandy')},
police:{dir:'police',file:'police',title:'警察抓小偷',cover:'跟著腳印，抓出躲起來的壞蛋',win:'小偷全落網！',piece:'👮',draw:'steps',note:'這格查過了',say:{打過叉:'標過腳印',叉錯:'標錯腳印',打叉:'標腳印'},swap:true,anyPiece:'壞蛋',items:make('銀行:🏦:bank 學校:🏫:school 醫院:🏥:hospital 超商:🏪:store 車站:🚉:station 博物館:🏛️:museum 旅館:🏨:hotel 工廠:🏭:factory 樂園:🎡:park')},
garden:{dir:'garden',title:'種植植物',cover:'每塊田都種下一株',win:'大豐收！',draw:'grass',note:'這格不種',say:{打過叉:'鋪過小草',叉錯:'鋪錯小草',打叉:'鋪小草',棋子:'植物'},items:make('向日葵:🌻:sunflower 鬱金香:🌷:tulip 仙人掌:🌵:cactus 番茄:🍅:tomato 胡蘿蔔:🥕:carrot 草莓:🍓:strawberry 玉米:🌽:corn 香菇:🍄:mushroom 松樹:🌲:pine')},
mine:{dir:'mine',file:'pickaxe',title:'挖金礦',cover:'換上更強的工具，挖出地底寶藏',win:'挖到寶藏了！',piece:'⛏️',verb:'挖',lost:'礦坑塌了！',swap:true,note:'這格找過了',anyMark:'放工具',anyPiece:'礦物',items:make('礦車:🛒:cart 油燈:💡:lamp 鐵軌:🚂:rail 木架:🚪:beam 水桶:🗑️:bucket 炸藥:💣:dynamite 石堆:🗿:rocks 洞口:🌑:tunnel 工寮:🏠:hut')}};
// 夜市用自己的柔和配色，順序和 items 相同：[顏色, 區域稱呼]
'#e39a5c:橘色 #94705a:棕色 #d795b0:粉紅色 #7f9fc4:藍色 #74bdb2:青色 #525f93:深藍色 #ecd486:黃色 #9d83c2:紫色 #c25a4c:紅色 #93b067:綠色 #e9e0d0:米白色'.split(' ').forEach((x,i)=>{const[c,n]=x.split(':'),m=THEMES.market.items[i];m[2]=c;m[4]=n+'區'});
// 招牌位置：一般放在棚頂中間；low 放在下面，flat（在地上、沒有棚子）貼著上緣，才不會蓋住主角
THEMES.market.low=['tanghulu','cottoncandy'];THEMES.market.flat=['goldfish','balloon'];
// 比較瘦高的攤位，在盤面上放大一點
THEMES.market.tall=['chicken','bubbletea','omelet','ice','guava'];
// 攤位朝向：left、up 是有另外畫圖的攤位（檔名加 -left、-up，朝右用朝左的翻轉）；face 是只有一張圖、靠翻轉換邊的攤位，寫它原本朝哪邊
THEMES.market.turn={left:'chicken bubbletea omelet ice corn tofu guava'.split(' '),up:'chicken bubbletea omelet ice corn tofu guava'.split(' '),face:{balloon:'left',goldfish:'left',tanghulu:'right',cottoncandy:'left'}};
// 指定某一關用哪幾攤，依區域編號排列；沒寫的關卡自動搭配
THEMES.market.picks={1:'chicken tanghulu ice guava omelet'.split(' ')};
// 關卡章節：to 到第幾關為止（最後一章包含之後新增的關卡）。
// piece／file 棋子圖示與圖片檔名、target／icon 要抓或要挖的對象、tfile 它的圖片檔名，沒寫就用主題原本的
// 主題的 verb 是「抓」以外的動詞，lost 是命用完時的標題
// draw 是叉改畫成什麼：street 有人潮的夜市街，相鄰的自動接起來，並排的合併成大街；steps 腳印，順著相鄰的腳印走；grass 小草。沒寫就是 ✕。note 是它代表的意思，say 是把共用說明裡的字換成這個主題的說法
// swap:true 時角色對調：要放的棋子改成 target；叉改用 piece 的圖示表示，但有寫 draw 的主題照 draw 畫，piece 只出現在開場與過關畫面。anyMark／anyPiece 是不分章節時的說法
const ore=(a,b,c)=>'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M8 40L16 20L32 9L50 17L58 36L48 54L20 56Z" fill="${a}" stroke="#2a1a0c" stroke-width="4" stroke-linejoin="round"/><path d="M16 20L32 9L50 17L36 27Z" fill="${c}"/><path d="M36 27L50 17L58 36L42 40Z" fill="${b}"/><path d="M42 40L58 36L48 54L20 56Z" fill="${b}" opacity=".7"/><path d="M20 28l3 6 6 3-6 3-3 6-3-6-6-3 6-3z" fill="#fff"/></svg>`);
const tool=d=>'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><g stroke="#2a1a0c" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${d}</g></svg>`);
const TOOLS={
shovel:tool('<path d="M27 32L45 14L50 19L32 37Z" fill="#b9793f"/><path d="M41 9L55 23L59 19L45 5Z" fill="#e0a45c"/><path d="M20 28L36 44Q30 57 7 57Q7 34 20 28Z" fill="#c3ccd6"/>'),
pickaxe:tool('<path d="M36 22L42 28L14 58L7 51Z" fill="#b9793f"/><path d="M14 11Q40 4 52 15Q61 26 53 50Q48 34 40 26Q31 17 14 11Z" fill="#c3ccd6"/>'),
drill:tool('<path d="M20 34H33L36 57H21Z" fill="#3b4350"/><path d="M8 13H38L44 19V29L38 35H8Z" fill="#ffc21f"/><path d="M44 20H50V28H44Z" fill="#8793a1"/><path d="M50 21L62 24L50 27Z" fill="#c3ccd6"/><path d="M14 20H27M14 27H27" fill="none"/>'),
borer:tool('<path d="M4 24H32V45H4Z" fill="#ffc21f"/><path d="M9 12H24V24H9Z" fill="#8fd3f0"/><path d="M32 17L61 34L32 51Z" fill="#c3ccd6"/><path d="M40 22L37 48M49 27L46 43" fill="none"/><path d="M6 45H31Q36 51 31 57H6Q1 51 6 45Z" fill="#3b4350"/><circle cx="10" cy="51" r="2.5" fill="#c3ccd6"/><circle cx="18.500" cy="51" r="2.500" fill="#c3ccd6"/><circle cx="27" cy="51" r="2.500" fill="#c3ccd6"/>')};
// 四個等級的壞蛋，越後面越有派頭
const face=(skin,d)=>tool(`<circle cx="32" cy="37" r="19" fill="${skin}"/>${d}`);
const BADDIES={
thief:face('#f6cfa4','<path d="M12 29Q12 8 32 8Q52 8 52 29Z" fill="#4a5a7a"/><path d="M10 25H54V32H10Z" fill="#7f90b3"/><path d="M13 34H51V44Q42 47 32 43Q22 47 13 44Z" fill="#1b2130"/><circle cx="24" cy="39" r="3" fill="#fff" stroke="none"/><circle cx="40" cy="39" r="3" fill="#fff" stroke="none"/><path d="M27 50Q32 53 37 50" fill="none"/>'),
hooligan:face('#f0b98a','<path d="M22 21L19 6L28 13L32 2L36 13L45 6L42 21Q32 15 22 21Z" fill="#ff3d7f"/><path d="M12 32H52L50 41Q41 46 35 38H29Q23 46 14 41Z" fill="#111827"/><path d="M18 35L23 35" stroke="#fff"/><path d="M23 49H41Q38 55 32 55Q26 55 23 49Z" fill="#fff"/><path d="M45 44L50 49M50 44L45 49" fill="none" stroke-width="2"/>'),
ringleader:face('#e3a878','<path d="M17 24Q17 6 32 9Q47 6 47 24Z" fill="#5b2a86"/><path d="M4 26Q32 14 60 26Q32 34 4 26Z" fill="#7a3fb0"/><path d="M17 20Q32 15 47 20" fill="none" stroke="#ffc21f" stroke-width="4"/><path d="M36 31L48 33L45 43H37Z" fill="#111827"/><circle cx="24" cy="38" r="2.500" fill="#2a1a0c"/><path d="M20 33L28 35" fill="none"/><path d="M32 46Q24 43 19 50Q27 52 32 48Q37 52 45 50Q40 43 32 46Z" fill="#2a1a0c"/>'),
boss:face('#d99a6c','<path d="M9 62Q12 50 24 52L32 60L40 52Q52 50 55 62Z" fill="#b3182b"/><path d="M14 38Q16 60 32 60Q48 60 50 38Q43 46 32 45Q21 46 14 38Z" fill="#231a16"/><path d="M10 24L7 4L20 14L32 1L44 14L57 4L54 24Q32 17 10 24Z" fill="#ffc21f"/><circle cx="32" cy="14" r="3.500" fill="#e0203a"/><path d="M18 29L28 33M46 29L36 33" fill="none" stroke-width="4"/><circle cx="25" cy="37" r="2.500" fill="#2a1a0c"/><circle cx="39" cy="37" r="2.500" fill="#2a1a0c"/><path d="M26 51H38" stroke="#ffc21f"/>')};
const chapters=(k,list)=>THEMES[k].chapters=list.map(([to,name,piece,file,target,icon,tfile])=>({to,name,piece,file,target,icon,tfile}));
chapters('police',[[10,'巡警','👮','police','小偷',BADDIES.thief,'thief'],[25,'刑警','🕵️','detective','流氓',BADDIES.hooligan,'hooligan'],[40,'特警','💂','swat','頭目',BADDIES.ringleader,'ringleader'],[60,'局長','🤠','chief','老大',BADDIES.boss,'boss']]);
chapters('mine',[[10,'圓鍬',TOOLS.shovel,'shovel','銅礦',ore('#d9824a','#a9552a','#f5b98e'),'copper'],[25,'十字鎬',TOOLS.pickaxe,'pickaxe','銀礦',ore('#c3ccd6','#8793a1','#f4f7fa'),'silver'],[40,'電鑽',TOOLS.drill,'drill','金礦',ore('#ffc21f','#d08c00','#ffe88a'),'gold'],[60,'鑽礦機',TOOLS.borer,'borer','鑽石','💎','diamond']]);
chapters('market',[[10,'地方小夜市'],[25,'祭典夜市'],[40,'煙火夜市'],[60,'下雪夜市']]);
// 每一章是一種夜市，人物和擺設不混搭（內容寫在 board.js 的 SCENES）。must 是那種夜市優先出現的攤位，skip 是不會出現的攤位
[['local'],['festival',['goldfish']],['fireworks'],['snow',[],['ice','goldfish']]].forEach(([scene,must=[],skip=[]],i)=>Object.assign(THEMES.market.chapters[i],{scene,must,skip}));
chapters('garden',[[10,'陽台盆栽'],[25,'小菜園'],[40,'大花園'],[60,'夢幻農場']]);
// 給維護器寫 prompt 用。新增主題時可省略，會改用檔名
const addEn=(k,bg,mark,list)=>Object.assign(THEMES[k],{bg,markEn:mark,en:Object.fromEntries(list.split('|').map((v,i)=>[THEMES[k].items[i][3],v]))});
THEMES.market.bg='Taiwanese night market at night';
addEn('police','evening city','footprint','bank|school|hospital|convenience store|train station|museum|hotel|factory|amusement park');
addEn('garden','sunny garden','small grey pebble','sunflower|tulip|flowering cactus|tomato plant|carrot|strawberry plant|corn stalk|shiitake mushroom|young pine tree');
addEn('mine','lantern-lit underground gold mine','small grey rock','');
Object.assign(THEMES.mine.en,{shovel:'simple digging shovel with wooden handle',pickaxe:'sturdy miner pickaxe',drill:'handheld electric rock drill',borer:'heavy tunnel boring machine vehicle with large cone drill',copper:'chunk of copper ore',silver:'chunk of shiny silver ore',gold:'chunk of shiny gold ore',diamond:'large sparkling diamond'});
Object.assign(THEMES.police.en,{police:'friendly cartoon police patrol officer',detective:'friendly cartoon police detective in trench coat',swat:'friendly cartoon special forces police officer with helmet',chief:'friendly cartoon police chief with medals',thief:'cute cartoon petty thief head with beanie and eye mask',hooligan:'cute cartoon street hooligan head with pink mohawk and sunglasses',ringleader:'cute cartoon gang ringleader head with purple fedora, eyepatch and moustache',boss:'cute cartoon crime boss head with golden crown, black beard and red collar'});
// ===== 夜市圖片規格：遊戲讀圖、編輯器清單和 Prompt 都用這一份 =====
// 全部是空拍機從斜上方往下看的角度，攤位、街道、背景才像同一個夜市
// 道路：只有路面的大圖，四邊可以循環接續，一張涵蓋 ROAD_CELLS×ROAD_CELLS 格。遊戲依格子位置取對應的一塊，再裁成街道形狀，所以怎麼接都對得上
// 人物：一張圖有 SHEET×SHEET 個分開的人，編輯器會自動切開排好。遊戲先鋪道路，再把人一個一個擺上去
// [中文說明, 英文 Prompt]，順序和章節相同；缺的那章先借用別章的
const ROAD_CELLS=4,SHEET=4;
// 人物圖每一格走的方向，由左到右、由上到下：S 往下（面向我們）、N 往上（背對）、W 往左、E 往右，兩個字母是斜的
const SHEET_DIRS='S S S S N N N N W W E E SW SE NW NE'.split(' ');
const ROADS=[
['鄉鎮小夜市的舊水泥路','old patched grey concrete with fine cracks, a few repaired squares and one round manhole cover'],
['社區夜市的柏油路','dark grey asphalt with fine grain, a few damp patches with soft reflections and one round manhole cover'],
['觀光夜市的石板路','large square grey stone paving slabs with thin joints, slightly worn'],
['知名大夜市的紅磚石板路','decorative warm grey stone and muted red brick paving with a simple small repeating pattern']];
// 哪幾格畫的是大人牽小孩（算 2 人），第幾張圖:[第幾格]。用新 Prompt 畫的都是一格 1 人，不用寫
const PAIRS={1:[0],2:[9,10]};
// 人物的 16 個人逐一寫出來，順序和 SHEET_DIRS 相同。人數寫得越清楚，AI 越不會多畫
const PEOPLE=[
['鄉鎮居民：阿公阿嬤、爸媽和小孩','a grandmother with curly grey hair|a bald grandfather|a mother with a ponytail|a small boy with a cap|a farmer with a bamboo hat|a father with short black hair|a girl with pigtails|a woman with a headscarf|a teenage boy|a woman with a shopping bag|a man with a towel around his neck|a small girl in a yellow dress|a man holding a paper bag of snacks|a woman with a hair bun|an old man with a walking stick|a woman with long black hair'],
['社區居民：學生、上班族和家庭','a schoolgirl with short hair|a boy with a baseball cap|an office worker in a white shirt|a woman holding a drink cup|a schoolboy with a school bag|a girl with a backpack and pigtails|a rider with a round helmet|a woman with long hair|a teenager in a hoodie|a man holding a food skewer|a girl with headphones|a woman with a shoulder bag|a small child with a red cap|a father with glasses|a man with short grey hair|a woman with a hair bun'],
['觀光客：背包、遮陽帽、拿手機拍照','a woman with a wide sun hat|a man with a camera around his neck|a person holding an open map|a child with one round balloon|a man with a big backpack|a woman with a sun hat and a backpack|a person in a bucket hat|a man with curly hair|a woman holding up a phone|a man holding a drink cup|a tour guide holding one small plain flag|a woman holding a food skewer|a blond woman|a man with sunglasses on his head|a person with a blue backpack|a woman with a long braid'],
['熱鬧的人群：小燈籠、紙傘、氣球','a woman under one red paper umbrella|a person with a cat-ear headband|a man with a festival headband|a child holding one small glowing lantern|a man with a straw hat|a woman with flowers in her hair|a child with a small backpack|a person with purple dyed hair|a child with one round balloon|a woman holding a paper fan|a man holding a tall drink cup|a person holding a food skewer|a man with a round cap|a woman with a hair bun|a person in a hooded jacket|a grandfather with grey hair']];
// 各章背景：[中文說明, 英文 Prompt]，順序和章節相同
const BACKDROPS=[
['鄉鎮小夜市：巷子窄、攤車少、老房子','a small quiet night market in a narrow lane of a rural Taiwanese town, a few simple food cart roofs, old brick houses with tiled roofs, a few bare light bulbs on strings, a small temple roof'],
['社區夜市：空地上一排排彩色帳篷','a neighborhood night market on an open lot, rows of colorful canvas tent tops, plastic stools, parked scooters, apartment rooftops with water tanks'],
['觀光夜市：寬街道、大牌樓、整排燈籠','a famous tourist night market in Taiwan, a grand traditional entrance archway at the top, long strings of red lanterns, wide streets lined with bright striped awnings'],
['知名大夜市：高樓招牌、廟宇屋頂、摩天輪','a legendary huge city night market in Taiwan, tall buildings with glowing colorful sign boxes, an ornate golden temple roof, a ferris wheel, endless rows of bright awnings']];
const STALLS={
chicken:['頭帶紅頭巾的壯大叔','a stout cheerful middle-aged man with a red headband holding tongs, one giant golden fried chicken cutlet on the counter, red and white striped awning'],
bubbletea:['綁丸子頭的年輕女生','a young woman with a hair bun and green apron holding a drink shaker, one giant cup of bubble milk tea with black pearls, cream and brown awning'],
omelet:['捲髮阿嬤拿鍋鏟','a grandmother with curly grey hair and a floral apron holding a spatula, one giant oyster omelet with egg and greens on a round black griddle, orange awning'],
ice:['戴草帽的年輕人','a young man with a straw hat and blue vest, one towering bowl of mango shaved ice, sky blue awning'],
goldfish:['戴眼鏡的阿公','a grandfather with round glasses holding a paper scoop, a big blue water tub with two large orange goldfish, blue and white awning'],
balloon:['戴鴨舌帽的女生','a young woman with a baseball cap, a board full of big round colorful balloons with one toy dart, yellow awning'],
corn:['留小鬍子的大叔','a tanned man with a moustache holding a sauce brush, one giant grilled corn on the cob on a small charcoal grill, green awning'],
tofu:['燙捲髮的阿姨','a middle-aged woman with short permed hair and an apron, a giant plate of golden fried tofu cubes with pickled cabbage, purple awning'],
tanghulu:['圍紅圍巾的年輕人','a slim young man with a red scarf, a straw stand holding three giant shiny red candied fruit skewers, red awning with gold trim'],
guava:['戴草帽的大鬍子伯伯','an old man with a white beard, a straw hat and a brown apron cutting a guava, a big pile of whole green guavas, a few cut ones, bagged slices and small boxes of plum powder on the counter, green and white striped awning'],
cottoncandy:['戴帽子的棉花糖阿伯','an uncle with a white cap and blue apron behind a small cotton candy machine, a wooden rack with pale blue and cream cotton candy, no awning']};
THEMES.market.art=true;
// 單關專用的圖：整張路面地圖和一張人物，之後切成一格一格用。先試第 1 關。
// 路線圖不能畫出攤位的位置，不然等於公布答案，所以每一格都有路，任何一格都放得下攤位。cells 是盤面格數，guide 是給 AI 對位置的路線參考圖
const LEVEL_ART=[{level:1,cells:5,guide:'guide/level-1-map.png',
map:'Main road, dark grey asphalt with a worn surface: it enters at the top edge in column 3, runs straight down through column 3 to row 4, turns right along row 4 to column 5, then turns down and leaves at the bottom edge in column 5. A side branch of the same asphalt goes left from the top of column 3 to column 1. Red brick lane on the right: a ring around columns 4 and 5, rows 1 to 3, joined to the main road at row 2 and at the lower right, with one exit through the right edge at row 2. Beige stone slab lane on the left: it starts at the asphalt in the top left corner, runs down column 1 to the bottom row, has one exit through the left edge at row 3, one dead-end branch at row 3 that turns up in column 2, runs along the bottom row until it meets the main road in column 5, and one short branch in column 2 goes up from the bottom row to row 4 and joins the main road there',
people:"a grandmother with curly grey hair in a purple jacket|a boy with a yellow cap and a blue shirt|a woman with a ponytail in a red dress|a man in a white shirt holding a drink cup|a farmer with a bamboo hat in a green shirt|a girl with pigtails and an orange backpack|a man with black hair in a blue jacket|a woman with a white headscarf in a red blouse|a teenage boy in a green hoodie|a woman in a yellow raincoat with a shopping bag|a man with a white towel around his neck in an orange shirt|a small girl in a sky blue dress|a man in a red jacket holding a paper bag of snacks|a woman with a hair bun in a white blouse and a green skirt|a grandfather with grey hair in a blue vest|a woman with long black hair in a yellow jacket"}];
const marketSlots=()=>{const t=THEMES.market,f=(id,n,use,note,en,w=384,h=w,ext='png',more={})=>({id:'market/'+id,f:id+'.'+ext,dir:'images/market',n,use,note,en,w,h,ext,bg:t.bg,kind:use,...more});
return[...LEVEL_ART.flatMap(x=>[f(`level-${x.level}-map`,`第 ${x.level} 關路面`,'map',`第 ${x.level} 關整張路面地圖，沒有人也沒有攤位，之後切成 ${x.cells}×${x.cells} 格`,x.map,1600,1600,'jpg',{first:true,cells:x.cells,guide:x.guide}),
f(`level-${x.level}-people`,`第 ${x.level} 關人物`,'people',`第 ${x.level} 關街上的人，之後切成 16 個`,x.people,640,640,'png',{first:true})]),
...t.items.map((x,i)=>f(x[3],x[0]+'攤','piece',STALLS[x[3]][0],STALLS[x[3]][1],384,384,'png',{first:!i})),
...ROADS.map((x,i)=>f(`road-${i+1}`,`道路 ${i+1}`,'road',`第 ${i+1} 章「${t.chapters[i].name}」：${x[0]}，沒有人`,x[1],1024,1024,'jpg',{first:!i})),
...PEOPLE.map((x,i)=>f(`people-${i+1}`,`人物 ${i+1}`,'people',`第 ${i+1} 章「${t.chapters[i].name}」：${x[0]}`,x[1],640,640,'png',{first:!i})),
...BACKDROPS.map((x,i)=>f(`bg-${i+1}`,`背景 ${i+1}`,'bg',`第 ${i+1} 章「${t.chapters[i].name}」：${x[0]}`,x[1],1080,1920,'jpg',{first:!i})),
f('cover','主題封面','scene','主題選單的大圖示和按鈕','a cheerful night market emblem: one round red lantern in front of a small striped food stall',384,384,'png',{first:true}),
...[['鄉鎮小夜市的入口','a small wooden night market entrance with two bare bulbs and one food cart'],['社區夜市的入口','a colorful tent night market entrance with string lights and balloons'],['觀光夜市的牌樓','a grand red traditional night market archway with rows of lanterns'],['知名大夜市的牌樓','a magnificent golden night market archway with neon lights, lanterns and fireworks']].map((x,i)=>f(`chapter-${i+1}`,`第 ${i+1} 章入口`,'scene','章節開頭的彈窗：'+x[0],x[1])),
f('win','過關慶祝','scene','過關的彈窗：攤位老闆一起歡呼','exactly three people: three happy night market stall owners cheering with raised arms under a string of lights and confetti'),
f('lose','收攤','scene','命用完的彈窗：下雨收攤','exactly one person: a sad stall owner closing a small stall under an umbrella in the rain, cute and gentle'),
f('app-icon','手機桌面圖示','icon','加到手機主畫面時的圖示','one round smiling red lantern with a small food stall awning on top',512)]};
// 遊戲會用到的圖片，維護工具的清單由這裡產生。use：piece 盤面棋子、target 章節開頭與過關畫面的角色或目標、mark 打叉（不補也很清楚）；夜市另有 map 單關路面地圖、road 道路、people 人物、bg 背景、scene 封面與彈窗、icon 桌面圖示。w、h 是成品尺寸
const imageSlots=k=>{if(THEMES[k].art)return marketSlots();const t=THEMES[k],f=(id,n,use,note)=>({w:384,h:384,ext:'png',id:k+'/'+id,f:id+'.png',dir:'images/'+k,n,use,note,en:id==='mark'?t.markEn:t.en?.[id]||id,bg:t.bg||t.title});
if(t.swap)return[...t.chapters.map((c,i)=>f(c.tfile,c.target,'piece',`第 ${i+1} 章要${t.verb||'抓'}的，放在盤面上`)),...t.chapters.map((c,i)=>f(c.file,c.name,'target',`第 ${i+1} 章的${t.draw?'主角，出現在開場與過關畫面':'工具，也是盤面上代替叉的小標記'}`))];
return[...(t.file?t.chapters.map((c,i)=>f(c.file||t.file,c.name,'piece',`第 ${i+1} 章的棋子`)):t.items.map(x=>f(x[3],x[0],'piece','盤面上的棋子'))),...t.chapters.flatMap((c,i)=>c.tfile?[f(c.tfile,c.target,'target',`第 ${i+1} 章的目標`)]:[]),...t.draw?[]:[f('mark','打叉','mark','打叉記號，不補會顯示 ✕')]]};
