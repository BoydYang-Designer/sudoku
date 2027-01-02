// 過關規則，想調整難易度改這裡就好
window.RULES={
party:3200, // 夜市過關後，先看幾毫秒的夜市畫面再跳出結果
lives:3,   // 每關幾條命
hints:3,   // 每關幾次提示
doubleTap:350, // 同一格連點兩下的間隔（毫秒），在這之內算放棋子
learn:3,   // 技巧練習解完幾題算學會
// 「神速」獎章的目標秒數：盤面＋難度
fast:{'5easy':45,'5medium':60,'6easy':75,'6medium':120,'7medium':180,'7hard':300,'8medium':300,'8hard':480},
fastDefault:300};
// 特殊過關獎章。run＝這一關的紀錄：lives 剩幾條命、hints 剩幾次提示、crossed 有沒有在不是答案的格子打過叉、sec 用時、target 目標秒數
window.BADGES=[
{id:'hit',icon:'🎯',name:'神準',how:'沒在別的格子打叉，也沒放錯；要放的那格先打叉沒關係',ok:r=>!r.crossed&&r.lives===RULES.lives},
{id:'safe',icon:'❤️',name:'零失誤',how:'一條命都沒扣',ok:r=>r.lives===RULES.lives},
{id:'brain',icon:'🧠',name:'不靠提示',how:'沒用過提示',ok:r=>r.hints===RULES.hints},
{id:'fast',icon:'⚡',name:'神速',how:'在目標時間內過關',ok:r=>r.sec<=r.target}];
