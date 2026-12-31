// 每區：[名稱, 圖示, 顏色, 圖片路徑(可省略), 區域稱呼]；piece 有值時，放下的棋子統一用它
// 顏色與名稱成對，提示用名稱指出是哪一區，改顏色時名稱要一起改
const C=['#ffa53d','#a98c78','#fff08a','#82bdff','#7fe3d0','#ffc6de','#9ad152','#b896ee','#f4716b'],CN='橘色 棕色 黃色 藍色 青色 粉紅色 綠色 紫色 紅色'.split(' ');
const make=list=>list.split(' ').map((x,i)=>{const [n,e,f]=x.split(':');return[n,e,C[i],f,CN[i]+'區']});
window.THEMES={
market:{dir:'market',title:'夜市喬攤位',cover:'幫每個攤位喬到好位置',win:'開市啦！',draw:'street',note:'這格留給人走',say:{打過叉:'鋪過街道',叉錯:'鋪錯街道',打叉:'鋪街道',棋子:'攤位'},items:make('雞排:🍗:chicken 珍奶:🥤:bubbletea 蚵仔煎:🍳:omelet 剉冰:🍧:ice 撈金魚:🐟:goldfish 射氣球:🎈:balloon 烤玉米:🌽:corn 臭豆腐:🍢:tofu 糖葫蘆:🍡:tanghulu')},
police:{dir:'police',file:'police',title:'警察抓小偷',cover:'跟著腳印，抓出躲起來的壞蛋',win:'小偷全落網！',piece:'👮',draw:'steps',note:'這格查過了',say:{打過叉:'標過腳印',叉錯:'標錯腳印',打叉:'標腳印'},swap:true,anyPiece:'壞蛋',items:make('銀行:🏦:bank 學校:🏫:school 醫院:🏥:hospital 超商:🏪:store 車站:🚉:station 博物館:🏛️:museum 旅館:🏨:hotel 工廠:🏭:factory 樂園:🎡:park')},
garden:{dir:'garden',title:'種植植物',cover:'每塊田都種下一株',win:'大豐收！',draw:'grass',note:'這格不種',say:{打過叉:'鋪過小草',叉錯:'鋪錯小草',打叉:'鋪小草',棋子:'植物'},items:make('向日葵:🌻:sunflower 鬱金香:🌷:tulip 仙人掌:🌵:cactus 番茄:🍅:tomato 胡蘿蔔:🥕:carrot 草莓:🍓:strawberry 玉米:🌽:corn 香菇:🍄:mushroom 松樹:🌲:pine')},
mine:{dir:'mine',file:'pickaxe',title:'挖金礦',cover:'換上更強的工具，挖出地底寶藏',win:'挖到寶藏了！',piece:'⛏️',verb:'挖',lost:'礦坑塌了！',swap:true,note:'這格找過了',anyMark:'放工具',anyPiece:'礦物',items:make('礦車:🛒:cart 油燈:💡:lamp 鐵軌:🚂:rail 木架:🚪:beam 水桶:🗑️:bucket 炸藥:💣:dynamite 石堆:🗿:rocks 洞口:🌑:tunnel 工寮:🏠:hut')}};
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
chapters('market',[[10,'巷口小攤'],[25,'社區夜市'],[40,'觀光夜市'],[60,'夜市傳奇']]);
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
// 街道人潮：街面和燈泡由程式畫，人用透明圖疊上去。size 是佔一格的百分比；list 每項一張圖，[中文說明, 英文 Prompt]
// 缺的種類會先用 like 的圖代替，都沒有才用程式畫的小人
const CROWDS={
small:{n:'小路',use:'一格寬的直街',size:74,list:[['情侶分吃一份小吃','a young couple walking and sharing one snack'],['爸爸讓小孩坐肩膀','a father carrying a small child on his shoulders'],['兩個學生拿著珍奶','two student friends walking with bubble tea cups']]},
corner:{n:'轉角',use:'街道轉彎的地方',size:74,like:['small'],list:[['有人指路給朋友看','one person pointing the way to a friend'],['街頭藝人彈吉他','a street musician playing guitar with one listener']]},
cross:{n:'路口',use:'丁字路口和十字路口',size:74,like:['small'],list:[['觀光客看地圖找路','two tourists with backpacks looking at a folded map'],['阿嬤推菜籃車和拿氣球的小孩','a grandmother with a shopping trolley and a child holding a balloon']]},
end:{n:'街尾',use:'街道的盡頭',size:74,like:['small'],list:[['兩人坐塑膠凳吃麵','two friends sitting on low plastic stools eating noodles from bowls']]},
single:{n:'單獨一格',use:'旁邊都沒有街的一格',size:70,like:['small'],list:[['一個人和小狗','one person eating a skewer with a small dog beside them']]},
mid:{n:'中路',use:'兩格寬的街，也是大街的邊緣',size:92,like:['small'],list:[['一家四口','a family of four walking together, parents and two children'],['下班的上班族和騎樓阿姨','four adults of different ages, office workers and an auntie carrying snack bags'],['拍照的年輕人','four young friends, one of them taking a selfie with a phone']]},
big:{n:'大路',use:'三格寬以上，大街的中間',size:98,like:['mid','small'],list:[['擠滿的人群','a lively crowd of six people of all ages walking close together'],['排隊的人群','six people in a cheerful loose queue, some holding snack bags'],['觀光團跟著小旗子','a tour group of six following a guide who holds up a small plain flag']]}};
// 各章背景：[中文說明, 英文 Prompt]，順序和章節相同
const BACKDROPS=[
['鄉鎮小夜市：巷子窄、攤車少、老房子','a small quiet night market in a narrow lane of a rural Taiwanese town, a few simple food carts, low old brick houses, a few bare light bulbs on strings, a small temple roof far away'],
['社區夜市：空地上一排排彩色帳篷','a neighborhood night market on an open lot, rows of colorful canvas tents, plastic stools, a small coin-operated kiddie ride, apartment buildings behind'],
['觀光夜市：寬街道、大牌樓、整排燈籠','a famous tourist night market street in Taiwan, a grand traditional entrance archway at the top, long rows of red lanterns, wide busy street lined with bright stalls'],
['知名大夜市：高樓招牌、廟宇、煙火','a legendary huge city night market in Taiwan, tall buildings covered in glowing colorful sign boxes, an ornate temple gate, a ferris wheel and fireworks in the sky']];
const STALLS={
chicken:['頭帶紅頭巾的壯大叔','a stout cheerful middle-aged man with a red headband holding tongs, one giant golden fried chicken cutlet on the counter, red and white striped awning'],
bubbletea:['綁丸子頭的年輕女生','a young woman with a hair bun and green apron holding a drink shaker, one giant cup of bubble milk tea with black pearls, cream and brown awning'],
omelet:['捲髮阿嬤拿鍋鏟','a grandmother with curly grey hair and a floral apron holding a spatula, one giant oyster omelet with egg and greens on a round black griddle, orange awning'],
ice:['戴草帽的年輕人','a young man with a straw hat and blue vest, one towering bowl of mango shaved ice, sky blue awning'],
goldfish:['戴眼鏡的阿公','a grandfather with round glasses holding a paper scoop, a big blue water tub with two large orange goldfish, blue and white awning'],
balloon:['戴鴨舌帽的女生','a young woman with a baseball cap, a board full of big round colorful balloons with one toy dart, yellow awning'],
corn:['留小鬍子的大叔','a tanned man with a moustache holding a sauce brush, one giant grilled corn on the cob on a small charcoal grill, green awning'],
tofu:['燙捲髮的阿姨','a middle-aged woman with short permed hair and an apron, a giant plate of golden fried tofu cubes with pickled cabbage, purple awning'],
tanghulu:['圍紅圍巾的年輕人','a slim young man with a red scarf, a straw stand holding three giant shiny red candied fruit skewers, red awning with gold trim']};
THEMES.market.art=true;
const marketSlots=()=>{const t=THEMES.market,f=(id,n,use,note,en,w=384,h=w,ext='png',more={})=>({id:'market/'+id,f:id+'.'+ext,dir:'images/market',n,use,note,en,w,h,ext,bg:t.bg,kind:use,...more});
return[...t.items.map((x,i)=>f(x[3],x[0]+'攤','piece',STALLS[x[3]][0],STALLS[x[3]][1],384,384,'png',{first:!i})),
...Object.entries(CROWDS).flatMap(([k,c])=>c.list.map((x,i)=>f(`crowd-${k}-${i+1}`,`${c.n} ${i+1}`,'crowd',`${c.use}：${x[0]}`,x[1],256,256,'png',{crowd:k,first:k==='small'&&!i}))),
...BACKDROPS.map((x,i)=>f(`bg-${i+1}`,`背景 ${i+1}`,'bg',`第 ${i+1} 章「${t.chapters[i].name}」：${x[0]}`,x[1],1080,1920,'jpg',{first:!i})),
f('cover','主題封面','scene','主題選單的大圖示和按鈕','a cheerful night market emblem: one round red lantern in front of a small striped food stall',384,384,'png',{first:true}),
...[['鄉鎮小夜市的入口','a small wooden night market entrance with two bare bulbs and one food cart'],['社區夜市的入口','a colorful tent night market entrance with string lights and balloons'],['觀光夜市的牌樓','a grand red traditional night market archway with rows of lanterns'],['知名大夜市的牌樓','a magnificent golden night market archway with neon lights, lanterns and fireworks']].map((x,i)=>f(`chapter-${i+1}`,`第 ${i+1} 章入口`,'scene','章節開頭的彈窗：'+x[0],x[1])),
f('win','過關慶祝','scene','過關的彈窗：攤位老闆一起歡呼','three happy night market stall owners cheering with raised arms under a string of lights and confetti'),
f('lose','收攤','scene','命用完的彈窗：下雨收攤','one sad stall owner closing a small stall under an umbrella in the rain, cute and gentle'),
f('app-icon','手機桌面圖示','icon','加到手機主畫面時的圖示','one round smiling red lantern with a small food stall awning on top',512)]};
// 遊戲會用到的圖片，維護工具的清單由這裡產生。use：piece 盤面棋子、target 章節開頭與過關畫面的角色或目標、mark 打叉（不補也很清楚）；夜市另有 crowd 人潮、bg 背景、scene 封面與彈窗、icon 桌面圖示。w、h 是成品尺寸
const imageSlots=k=>{if(THEMES[k].art)return marketSlots();const t=THEMES[k],f=(id,n,use,note)=>({w:384,h:384,ext:'png',id:k+'/'+id,f:id+'.png',dir:'images/'+k,n,use,note,en:id==='mark'?t.markEn:t.en?.[id]||id,bg:t.bg||t.title});
if(t.swap)return[...t.chapters.map((c,i)=>f(c.tfile,c.target,'piece',`第 ${i+1} 章要${t.verb||'抓'}的，放在盤面上`)),...t.chapters.map((c,i)=>f(c.file,c.name,'target',`第 ${i+1} 章的${t.draw?'主角，出現在開場與過關畫面':'工具，也是盤面上代替叉的小標記'}`))];
return[...(t.file?t.chapters.map((c,i)=>f(c.file||t.file,c.name,'piece',`第 ${i+1} 章的棋子`)):t.items.map(x=>f(x[3],x[0],'piece','盤面上的棋子'))),...t.chapters.flatMap((c,i)=>c.tfile?[f(c.tfile,c.target,'target',`第 ${i+1} 章的目標`)]:[]),...t.draw?[]:[f('mark','打叉','mark','打叉記號，不補會顯示 ✕')]]};
