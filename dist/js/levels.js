/* 铁头小虎 · 关卡（全部原创布局） */
(function () {
  'use strict';
  var T = (window.T = { E: 0, GR: 1, BR: 2, QB: 3, UB: 4, HB: 5, HI: 6, JTL: 7, JTR: 8, JBL: 9, JBR: 10, CL: 11, RF: 12, BG: 13, LT: 14, LB: 15, CN: 16, FI: 19, FU: 22 });
  var SOLID = (T.SOLID = new Uint8Array(32));
  [1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12, 13, 14, 15].forEach(function (i) { SOLID[i] = 1; });

  function Area(id, w, theme, o) {
    o = o || {};
    this.id = id;
    this.w = w;
    this.t = new Uint8Array(w * 15);
    this.c = {};
    this.mc = {};
    this.sp = [];
    this.dec = [];
    this.jars = [];
    this.theme = theme;
    this.music = o.music || 'day';
    this.mid = o.mid || 0;
    this.pole = null;
    this.gate = null;
    this.fuse = null;
    this.npc = null;
    this.exitRight = null;
    this.warp = null;
    this.labels = [];
    this.spawned = null;
  }
  var P = Area.prototype;
  P.set = function (x, y, v) { if (x >= 0 && x < this.w && y >= 0 && y < 15) this.t[y * this.w + x] = v; return this; };
  P.get = function (x, y) { return x < 0 || x >= this.w || y < 0 || y > 14 ? 0 : this.t[y * this.w + x]; };
  P.fill = function (x0, y0, x1, y1, v) { for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) this.set(x, y, v); return this; };
  P.gr = function (x0, x1, top) { return this.fill(x0, top === undefined ? 13 : top, x1, 14, T.GR); };
  P.q = function (x, y, k) { this.set(x, y, T.QB); this.c[y * this.w + x] = k || 'coin'; return this; };
  P.b = function (x, y, k) { this.set(x, y, T.BR); if (k) this.c[y * this.w + x] = k; return this; };
  P.bs = function (x0, x1, y) { for (var x = x0; x <= x1; x++) this.b(x, y); return this; };
  P.hid = function (x, y, k) { this.set(x, y, T.HI); this.c[y * this.w + x] = k || 'coin'; return this; };
  P.coins = function (x0, x1, y) { for (var x = x0; x <= x1; x++) this.set(x, y, T.CN); return this; };
  P.stairs = function (x, n, dir) {
    for (var i = 0; i < n; i++) { var h = dir > 0 ? i + 1 : n - i; this.fill(x + i, 13 - h, x + i, 12, T.HB); }
    return this;
  };
  P.jar = function (x, h, o) {
    o = o || {};
    var top = 13 - h;
    this.set(x, top, T.JTL).set(x + 1, top, T.JTR);
    for (var y = top + 1; y <= 12; y++) this.set(x, y, T.JBL).set(x + 1, y, T.JBR);
    var j = { x: x, top: top, to: o.to || null, id: o.id || null, label: o.label || null };
    this.jars.push(j);
    if (o.carp) this.sp.push({ k: 'carp', x: x * 16 + 8, y: top * 16, jx: x, jt: top });
    return this;
  };
  P.e = function (k, x, y, o) {
    var s = { k: k, x: x * 16, y: y * 16 };
    if (o) for (var key in o) s[key] = o[key];
    this.sp.push(s);
    return this;
  };
  P.d = function (k, x, y, o) {
    var s = { k: k, x: x * 16, y: y * 16 };
    if (o) for (var key in o) s[key] = o[key];
    this.dec.push(s);
    return this;
  };
  P.lift = function (x, y, ax, a0, a1, w) {
    this.sp.push({ k: 'lift', x: x * 16, y: y * 16, ax: ax, a0: a0 * 16, a1: a1 * 16, w: (w || 3) * 16 });
    return this;
  };
  P.end = function (x) {
    this.set(x, 12, T.HB);
    this.pole = { x: x };
    this.gate = { x: x + 4 };
    this.d('shop', x + 4, 13);
    return this;
  };
  P.fire = function (x0, x1) { for (var x = x0; x <= x1; x++) this.set(x, 14, T.FI); return this; };
  P.done = function () {
    this.sp.sort(function (a, b) { return a.x - b.x; });
    this.dec.sort(function (a, b) { return a.x - b.x; });
    this.spawned = new Uint8Array(this.sp.length);
    return this;
  };
  /* 列 tx 上从顶往下第一个能站的地面，返回人物脚底 y（像素） */
  P.floorY = function (tx) {
    /* 从下往上找：取最低的、头顶留有两格空间的落脚面（避免出生在天花板上） */
    for (var y = 14; y >= 2; y--) if (SOLID[this.get(tx, y)] && !SOLID[this.get(tx, y - 1)] && !SOLID[this.get(tx, y - 2)]) return y * 16;
    return 13 * 16;
  };

  function dayDecor(a, w) {
    for (var x = 0; x < w; x += 48) {
      a.d('cloud', x + 6, 3);
      if (x % 96 === 0) a.d('cloud', x + 30, 1);
    }
  }
  function streetDecor(a, list) {
    list.forEach(function (it) { a.d(it[0], it[1], 13); });
  }

  /* ===== 第一关 胡同口 ===== */
  function L11(L, hard) {
    var a = new Area('main', 210, 'day', { music: 'day', mid: 104 });
    a.gr(0, 47).gr(50, 96).gr(100, 139).gr(145, 209);
    dayDecor(a, 210);
    streetDecor(a, [['house', 2], ['tree', 20], ['bush', 38], ['house2', 56], ['tree', 74], ['house', 104], ['bush', 120], ['tree', 132], ['house2', 150], ['bush', 168], ['tree', 182]]);
    /* 开头：单个福块 + 三连砖，高处藏一块多金币砖 */
    a.q(9, 9, 'coin');
    a.b(13, 9).q(14, 9, 'power').b(15, 9);
    a.b(14, 5, 'multi');
    a.e('coal', 21, 12);
    a.jar(26, 2);
    a.e('coal', 30, 12);
    a.jar(34, 3, { to: { area: 'cellar' } });
    a.coins(38, 43, 8);
    a.hid(45, 9, '1up');
    /* 小坑之后：门墩台阶 + 一排砖 */
    a.fill(52, 11, 55, 12, T.HB);
    a.e(hard ? 'frogw' : 'frog', 58, 12);
    a.bs(60, 66, 9);
    a.q(63, 9, 'coin');
    a.q(62, 5, 'power');
    a.e('coal', 64, 8);
    a.bs(68, 72, 9);
    a.b(70, 9, 'vine');
    a.jar(76, 3, { carp: true });
    /* 戏台：高台上一排铜钱，两只煤球精，台上方藏风车 */
    a.fill(80, 10, 90, 12, T.HB);
    a.coins(81, 89, 8);
    a.e('coal', 84, 9).e(hard ? 'frog' : 'coal', 87, 9);
    a.b(92, 6, 'star');
    /* 三格坑 */
    a.e('frog', 106, 12);
    a.q(108, 9, 'coin').q(110, 9, 'coin').q(112, 9, 'coin');
    a.q(110, 5, 'power');
    a.bs(114, 116, 9);
    a.b(115, 9, 'multi');
    a.e('coal', 116, 12).e(hard ? 'frog' : 'coal', 118, 12);
    a.e('coal', 134, 12);
    /* 大坑上的横移木板 */
    a.lift(139, 10, 'x', 139, 142, 3);
    a.coins(140, 143, 6);
    a.jar(150, 2, { id: 'back' });
    a.e('coal', 155, 12).e('coal', 157, 12);
    a.b(160, 9).q(161, 9, 'coin').b(162, 9);
    a.e(hard ? 'frogw' : 'frog', 166, 12);
    /* 城楼：三座越来越高的墩子 */
    a.fill(172, 11, 174, 12, T.HB);
    a.fill(177, 9, 179, 12, T.HB);
    a.e('coal', 181, 12);
    a.fill(183, 7, 186, 12, T.HB);
    a.end(193);
    L.areas.main = a.done();
    L.vineTo = 'sky';

    var c = new Area('cellar', 16, 'cave', { music: 'cave' });
    c.gr(0, 15).fill(0, 0, 0, 12, T.BR).fill(3, 2, 15, 2, T.BR).fill(15, 3, 15, 12, T.BR);
    c.coins(3, 11, 11);
    c.bs(3, 11, 8);
    c.coins(3, 11, 7);
    c.coins(4, 10, 5);
    c.jar(13, 3, { to: { area: 'main', jar: 'back' } });
    L.areas.cellar = c.done();
    c.entry = { drop: true, x: 1 };

    var s = new Area('sky', 64, 'sky', { music: 'day' });
    s.fill(2, 11, 50, 11, T.CL);
    s.coins(7, 18, 7);
    s.coins(22, 30, 5);
    s.coins(33, 46, 8);
    s.exitRight = { area: 'main', x: 100 };
    dayDecor(s, 64);
    L.areas.sky = s.done();
  }

  /* ===== 第二关 防空洞 ===== */
  function L12(L, hard) {
    var a = new Area('main', 154, 'cave', { music: 'cave', mid: 82 });
    a.gr(0, 79).gr(82, 113).gr(118, 153);
    a.fill(0, 2, 0, 12, T.BR);
    a.fill(6, 0, 135, 2, T.BR);
    a.q(10, 9, 'power');
    a.bs(14, 16, 9);
    a.b(15, 9, 'multi');
    a.e('coal', 18, 12).e('coal', 20, 12);
    a.fill(24, 11, 24, 12, T.BR).fill(26, 10, 26, 12, T.BR).fill(28, 9, 28, 12, T.BR).fill(30, 10, 30, 12, T.BR);
    a.set(24, 10, T.CN).set(26, 9, T.CN).set(28, 8, T.CN).set(30, 9, T.CN);
    a.fill(34, 7, 39, 8, T.BR);
    a.b(36, 7, 'multi');
    a.b(39, 8, 'star');
    a.e('frog', 44, 12);
    a.fill(48, 5, 58, 6, T.BR);
    a.fill(50, 10, 56, 10, T.BR);
    a.coins(50, 56, 8);
    a.e('coal', 53, 9);
    a.e('coal', 62, 12).e(hard ? 'frogw' : 'frog', 66, 12);
    a.fill(70, 9, 77, 9, T.BR);
    a.q(73, 9, 'power');
    a.coins(71, 76, 11);
    a.e('coal', 86, 12).e('coal', 88, 12).e(hard ? 'frog' : 'coal', 90, 12);
    a.hid(94, 9, '1up');
    a.jar(98, 3, { carp: true });
    a.jar(104, 4, { carp: true });
    a.jar(110, 2);
    a.lift(114, 12, 'x', 114, 116, 2);
    a.fill(122, 6, 127, 6, T.BR);
    a.fill(122, 10, 127, 10, T.BR);
    a.q(124, 10, 'coin');
    a.e('frog', 126, 12).e('coal', 130, 12);
    a.stairs(134, 8, 1);
    a.fill(143, 0, 153, 2, T.BR);
    a.jar(146, 3, { to: { area: 'out', jar: 'in' } });
    a.fill(152, 3, 153, 12, T.BR);
    L.areas.main = a.done();

    var o = new Area('out', 32, 'day', { music: 'day' });
    o.gr(0, 31);
    dayDecor(o, 32);
    o.d('tree', 7, 13);
    o.jar(2, 2, { id: 'in' });
    o.end(13);
    L.areas.out = o.done();
  }

  /* ===== 第三关 屋顶 ===== */
  function L13(L, hard) {
    var a = new Area('main', 176, 'dusk', { music: 'day', mid: 72 });
    function roof(x, y, w) { a.fill(x, y, x + w - 1, y, T.RF); a.d('hbody', x, y + 1, { w: w, h: 14 - y }); }
    a.gr(0, 14);
    a.d('house', 1, 13);
    roof(18, 10, 6); a.q(20, 6, 'power'); a.e('coal', 22, 9);
    roof(26, 8, 5); a.coins(27, 29, 5);
    roof(34, 11, 8); a.e('coal', 37, 10).e(hard ? 'frog' : 'coal', 39, 10);
    roof(45, 8, 4); a.e('frogw', 46, 6);
    a.lift(51, 10, 'y', 6, 11, 3);
    roof(57, 9, 6); a.e('frogw', 60, 6); a.q(59, 5, 'coin');
    roof(65, 7, 3); a.coins(65, 67, 4);
    roof(71, 10, 10); a.e('coal', 74, 9).e('coal', 76, 9); a.q(73, 6, 'coin'); a.b(77, 6, '1up');
    a.lift(83, 9, 'x', 83, 89, 3);
    roof(94, 8, 5); a.e('frogw', 96, 5);
    roof(102, 11, 3);
    roof(107, 9, 3); a.coins(107, 109, 6);
    roof(112, 7, 3);
    a.lift(117, 10, 'y', 5, 10, 3);
    roof(122, 9, 9);
    a.set(128, 8, T.LB).set(128, 7, T.LT);
    a.e('launcher', 128, 7);
    a.b(124, 5).q(125, 5, 'power').b(126, 5);
    if (hard) a.e('coal', 123, 8);
    roof(134, 11, 4);
    a.gr(140, 175);
    a.stairs(146, 4, 1);
    a.fill(150, 9, 151, 12, T.HB);
    a.e('frog', 151, 8);
    a.end(158);
    L.areas.main = a.done();
  }

  /* ===== 第四关 古庙 ===== */
  function L14(L, hard) {
    var a = new Area('main', 150, 'temple', { music: 'temple', mid: 64 });
    a.fill(0, 2, 149, 3, T.HB);
    a.gr(0, 15).gr(19, 32).gr(36, 59).gr(64, 94);
    a.fire(16, 18).fire(33, 35).fire(60, 63);
    a.set(61, 10, T.HB).set(62, 10, T.HB);
    for (var x = 10; x < 150; x += 24) a.d('tlantern', x, 4);
    a.set(22, 9, T.HB); a.e('firebar', 22, 9, { n: 6, dir: 1 });
    a.q(26, 9, 'power');
    a.fill(44, 4, 56, 7, T.HB);
    a.set(48, 12, T.HB); a.e('firebar', 48, 12, { n: 5, dir: -1 });
    a.e('frog', 54, 12);
    a.set(70, 8, T.HB); a.e('firebar', 70, 8, { n: 6, dir: 1 });
    a.set(80, 8, T.HB); a.e('firebar', 80, 8, { n: 6, dir: -1 });
    a.q(75, 8, 'coin');
    a.e(hard ? 'frog' : 'coal', 86, 12);
    if (hard) a.set(90, 9, T.HB).e('firebar', 90, 9, { n: 4, dir: 1 });
    a.fill(95, 11, 109, 14, T.GR);
    a.fill(110, 11, 123, 14, T.GR);
    a.fill(124, 11, 149, 14, T.GR);
    a.fill(149, 4, 149, 10, T.HB);
    a.set(124, 10, T.FU);
    a.fuse = { x: 124, y: 10 };
    a.e('nian', 119, 9);
    a.npc = { x: 138 };
    /* 柱子立在地面或桥上；下面是火坑、机关或方块就不放 */
    for (x = 4; x < 150; x += 12) {
      var h = 0;
      while (4 + h < 14 && !a.get(x, 4 + h)) h++;
      if (h > 2 && 4 + h < 14 && (a.get(x, 4 + h) === T.GR || a.get(x, 4 + h) === T.BG)) a.d('pillar', x, 4, { h: h });
    }
    L.areas.main = a.done();
  }

  var LV = (window.LV = {});
  LV.names = ['胡同口', '防空洞', '屋顶', '古庙'];
  LV.time = [400, 400, 300, 300];
  LV.Area = Area;
  LV.build = function (i, loop) {
    var L = { idx: i, loop: loop, areas: {}, vineTo: null };
    var hard = loop > 0;
    [L11, L12, L13, L14][i](L, hard);
    return L;
  };
})();
