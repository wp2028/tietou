/* 回归测试：在页面里逐帧驱动游戏，检查关键玩法与流程 */
window.REGRESS = function () {
  var S = TT.S, R = [], fails = 0;
  GAME.save.boot = 1;
  function P() { return S.p; }
  function ok(name, cond, info) { R.push((cond ? '✓ ' : '✗ ') + name + (info !== undefined ? '  ' + JSON.stringify(info) : '')); if (!cond) fails++; }
  function put(tx, row) { var p = P(); p.x = tx * 16 + 2; p.y = row * 16 - p.h; p.vx = 0; p.vy = 0; S.cam = Math.max(0, p.x - 100); }
  function clear() { S.ents = []; S.A.spawned = S.A.sp.map(function () { return 1; }); }
  function spawnE(k, x, y) { var e = { k: k, x: x, y: y, w: 16, h: 16, vx: 0, vy: 0, t: 0, og: false, dead: false, dir: -1 }; S.ents.push(e); return e; }
  function wait(st, max) { return TT.hold({}, max || 3000, function () { return S.st === st; }); }
  function kill() { P().y = 300; P().vy = 1; TT.hold({}, 3); }

  // 跳跃手感
  GAME.debug.warp(0, 0, 0); TT.hold({}, 5); clear(); put(4, 13); TT.hold({}, 5);
  var y0 = P().y, mn = y0; GAME.step({ a: true }); TT.hold({ a: true }, 80, function () { mn = Math.min(mn, P().y); return P().og; });
  ok('长按跳 4~6 格', y0 - mn > 64 && y0 - mn < 96, Math.round(y0 - mn));
  // 顶块、长大、碎砖、多金币砖
  put(9, 13); TT.hold({}, 3); var c0 = S.players[0].coins; GAME.step({ a: true }); TT.hold({ a: true }, 40); TT.hold({}, 40);
  ok('顶福块出铜钱', S.players[0].coins === c0 + 1 && S.A.get(9, 9) === T.UB);
  put(14, 13); TT.hold({}, 3); GAME.step({ a: true }); TT.hold({ a: true }, 30); TT.hold({}, 60);
  var b = S.ents.filter(function (e) { return e.k === 'bun'; })[0]; ok('顶出包子', !!b);
  if (b) { P().x = b.x + 2; P().y = b.y + 2; TT.hold({}, 60); } ok('吃包子变大', P().pw === 1 && P().h === 28);
  put(15, 13); TT.hold({}, 3); GAME.step({ a: true }); TT.hold({ a: true }, 30); TT.hold({}, 40); ok('大虎顶碎砖', S.A.get(15, 9) === 0);
  put(13, 9); TT.hold({}, 5); var c1 = S.players[0].coins;
  for (var i = 0; i < 12; i++) { P().x = 14 * 16 + 2; GAME.step({ a: true }); TT.hold({ a: true }, 14); TT.hold({}, 30); }
  ok('多金币砖正好 8 枚', S.players[0].coins - c1 === 8, S.players[0].coins - c1);
  // 敌人
  clear(); put(8, 13); var e = spawnE('coal', 8 * 16, 12 * 16); P().y = e.y - 40; P().vy = 2; TT.hold({}, 20); ok('踩扁煤球精', e.k === 'flat');
  clear(); put(6, 13); var f = spawnE('frog', 10 * 16, 12 * 16), c = spawnE('coal', 16 * 16, 12 * 16); P().x = f.x; P().y = f.y - 30; P().vy = 2; TT.hold({}, 12);
  ok('踩青蛙成壳', f.k === 'shell'); put(7, 13); TT.hold({ r: true }, 60, function () { return f.vx !== 0; }); TT.hold({}, 60); ok('踢壳撞死敌人', c.dead);
  var l0 = S.players[0].lives, got = [];
  [9, 10, 11, 12].forEach(function (k) { clear(); put(8, 13); TT.hold({}, 3); var ce = spawnE('coal', 8 * 16, 12 * 16); P().chain = k; P().inv = 0; P().y = ce.y - 40; P().vy = 2; var lv = S.players[0].lives; TT.hold({}, 20); got.push(S.players[0].lives - lv); });
  ok('连踩打满一串只加一次命', got.join(',') === '0,1,0,0', got);
  clear(); put(8, 13); P().star = 600; var c3 = spawnE('coal', P().x + 20, 12 * 16); c3.vx = -0.5; TT.hold({}, 30); ok('风车无敌撞死敌人', c3.dead); P().star = 0;
  clear(); put(8, 13); P().pw = 2; P().h = 28; P().y = 13 * 16 - 28; var c4 = spawnE('coal', P().x + 70, 12 * 16); TT.hold({}, 3); TT.tap('b'); TT.hold({}, 40); ok('摔炮炸敌人', c4.dead);
  // 场景切换
  GAME.debug.warp(0, 0, 0); TT.hold({}, 5); clear(); put(34, 10); P().x = 34 * 16 + 10; TT.hold({}, 3); TT.hold({ d: true }, 60); TT.hold({}, 60);
  ok('钻水缸进地下室', S.A.id === 'cellar');
  put(13, 10); P().x = 13 * 16 + 10; TT.hold({}, 3); TT.hold({ d: true }, 50); TT.hold({}, 60); ok('地下室回到主关', S.A.id === 'main' && Math.abs(P().x - 150.5 * 16) < 20);
  GAME.debug.warp(0, 0, 0); TT.hold({}, 5); clear(); put(70, 13); TT.hold({}, 3); GAME.step({ a: true }); TT.hold({ a: true }, 25); TT.hold({}, 150);
  var v = S.ents.filter(function (e) { return e.k === 'vine'; })[0]; ok('顶出竹子', !!v);
  if (v) { P().x = v.x - 6; P().y = 8 * 16; P().vy = 0; TT.hold({ u: true }, 600, function () { return S.A.id === 'sky'; }); }
  ok('爬竹子上天', S.A.id === 'sky'); TT.hold({}, 200); GAME.step({ a: true, r: true }); TT.hold({ r: true, a: true }, 30); TT.hold({ r: true, b: true }, 800, function () { return S.A.id === 'main'; });
  ok('天上掉下回主关', S.A.id === 'main' && P().mode === 'n');
  // 竹竿结算 → 下一关
  GAME.debug.warp(0, 0, 0); TT.hold({}, 5); clear(); put(184, 7); S.lvlCoins = 35; TT.hold({ r: true, b: true }, 20); GAME.step({ a: true, r: true, b: true });
  TT.hold({ r: true, b: true, a: true }, 200, function () { return P().mode === 'pole'; }); ok('跳上竹竿', P().mode === 'pole');
  TT.hold({}, 1500, function () { return S.fwInit; }); ok('本关铜钱数决定烟花', S.fw === 3, S.fw);
  wait('lives', 1500); ok('过关进入第二关', S.players[0].lvl === 1);
  // 第二关：没有天花板捷径，出口水缸 → 室外竹竿 → 第三关
  GAME.debug.warp(1, 0, 0); TT.hold({}, 5); clear(); put(141, 5); P().x = 141 * 16; TT.hold({}, 3);
  var onTop = false; GAME.step({ a: true, r: true }); TT.hold({ a: true, r: true }, 200, function () { if (P().x > 143 * 16 && P().y < 3 * 16) onTop = true; return false; });
  ok('走不上天花板', !onTop && P().x < 152 * 16, Math.round(P().x / 16));
  put(146, 10); P().x = 146 * 16 + 10; TT.hold({}, 3); TT.hold({ d: true }, 60); TT.hold({}, 40); ok('出口水缸到室外', S.A.id === 'out');
  put(9, 13); TT.hold({ r: true }, 10); GAME.step({ r: true, a: true }); TT.hold({ r: true, a: true }, 300, function () { return P().mode === 'pole'; }); wait('lives', 1500); ok('第二关过关进第三关', S.players[0].lvl === 2);
  // 第四关 跳过引信也能触发
  GAME.debug.warp(3, 1, 1); TT.hold({}, 3); P().x = 120 * 16; P().y = 11 * 16 - P().h; S.cam = P().x - 100; P().star = 999; TT.hold({}, 2);
  GAME.step({ r: true, b: true, a: true }); TT.hold({ r: true, b: true, a: true }, 60, function () { return P().mode === 'fuse'; }); ok('跳过引信也会点燃', P().mode === 'fuse');
  TT.hold({}, 800, function () { return P().mode === 'talk'; }); TT.hold({}, 100); TT.tap('a'); TT.hold({}, 5); ok('二周目通关进结局', S.st === 'ending');
  // 第四关 摔炮打年兽
  GAME.debug.warp(3, 0, 2); TT.hold({}, 5); P().x = 106 * 16; P().y = 11 * 16 - P().h; S.cam = 1700; S.A.spawned = S.A.sp.map(function (s) { return s.k === 'nian' ? 0 : 1; }); TT.hold({}, 2);
  var n = S.ents.filter(function (e) { return e.k === 'nian'; })[0];
  TT.hold({}, 900, function (i) { P().inv = 999; P().x = 106 * 16; if (i % 14 === 0) GAME.step({ b: true }); return n && n.dead; }); ok('五发摔炮打倒年兽', n && n.dead);
  // 出生点 & 中点
  var spawnOk = true; for (var lp = 0; lp < 2; lp++) for (var l = 0; l < 4; l++) { var A = LV.build(l, lp).areas.main; [2, A.mid].forEach(function (tx) { if (tx && A.floorY(tx) < 7 * 16 && l !== 2) spawnOk = false; }); }
  ok('出生点/中点都在地面上', spawnOk);
  GAME.debug.warp(0, 0, 0); TT.hold({}, 5); P().x = 105 * 16; P().maxX = P().x; kill(); wait('lives'); wait('play'); ok('中点复活', Math.round(P().x / 16) === 104);
  // 暂停 / 时间
  var x0 = P().x; TT.tap('st'); TT.hold({ r: true }, 30); ok('暂停冻结', S.paused && P().x === x0); TT.tap('st');
  S.timer = 101; S.tsub = 0; TT.hold({}, 30); ok('剩 100 催促', S.hurry && S.music === 'hurry');
  S.timer = 1; S.tsub = 0; TT.hold({}, 30); ok('时间到死亡', P().mode === 'dead');
  // 双人与续关
  GAME.toTitle(); TT.hold({}, 5); S.menu = 1; TT.tap('st'); wait('play'); kill(); wait('lives'); ok('双人轮流', S.cur === 1); wait('play');
  S.players[0].lives = 1; S.players[1].lives = 1; S.players[1].lvl = 2; kill(); wait('over'); wait('lives'); wait('play'); kill(); wait('over');
  TT.hold({}, 130); TT.tap('st'); wait('title'); ok('全灭回标题且记录续关', S.st === 'title' && !!S.cont);
  S.menu = 0; GAME.step({ a: true }); GAME.step({ a: true, st: true }); wait('play'); ok('A+开始续关', S.players[0].lvl === S.cont.lvl && S.players[0].lives === 3);
  // 随机乱按
  var seed = 7, err = null, cur = {};
  function rnd() { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }
  try {
    for (var fr = 0; fr < 150000; fr++) {
      if (fr % 12 === 0) { cur = {}; ['l', 'r', 'u', 'd', 'a', 'b', 'st', 'se'].forEach(function (k) { if (rnd() < { l: 0.2, r: 0.55, u: 0.1, d: 0.1, a: 0.35, b: 0.5, st: 0.02, se: 0.01 }[k]) cur[k] = true; }); }
      if (S.players[0]) S.players[0].lives = Math.max(S.players[0].lives, 3);
      if (fr % 15000 === 0) GAME.debug.warp(Math.floor(rnd() * 4), rnd() < 0.5 ? 0 : 1, Math.floor(rnd() * 3));
      GAME.step(cur); if (fr % 50 === 0) GAME.render();
      if (S.st === 'play' && (!isFinite(S.p.x) || S.ents.length > 200 || S.parts.length > 600)) throw new Error('状态异常 f' + fr);
    }
  } catch (ex) { err = String(ex); }
  ok('15 万帧随机输入无异常', !err, err);
  ok('无运行时错误', TT.errs.length === 0, TT.errs.length);
  R.unshift(fails ? '失败 ' + fails + ' 项' : '全部通过（' + R.length + ' 项）');
  return R;
};
