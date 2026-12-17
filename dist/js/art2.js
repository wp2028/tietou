/* 铁头小虎 · 像素美术（二）：道具、年兽、方块、场景、像素字体 */
(function () {
  'use strict';
  var ART = window.ART, Pix = ART.Pix, K = ART.K, mk = ART.mk, regF = ART.regF;

  /* ---------- 道具 ---------- */
  regF('bun', function () {
    var p = new Pix(16, 16), w = '#fff5e1', s = '#e9cfa6';
    p.e(8, 10.5, 7, 5.5, w).r(2, 11, 12, 4, w).r(2, 14, 12, 1, s);
    p.e(8, 5.5, 2, 1.6, s).p(6, 7, s).p(10, 7, s).p(5, 8, s).p(11, 8, s).p(7, 6, '#fffdf6');
    p.p(5, 11, K).p(10, 11, K).p(7, 12, K).p(8, 12, K).p(4, 12, '#f5a3a3').p(11, 12, '#f5a3a3');
    p.p(3, 9, '#ffffff').p(4, 8, '#ffffff');
    return p.o(K).c;
  });
  regF('candy', function () {
    var p = new Pix(16, 16), red = '#e0282e', hi = '#ffd0d0';
    p.ln(3, 15, 12, 2, '#c8a165').ln(4, 15, 13, 2, '#c8a165');
    [[11, 4], [8.5, 7], [6, 10]].forEach(function (b) {
      p.e(b[0], b[1], 2.8, 2.8, red).p(Math.floor(b[0]) - 1, Math.floor(b[1]) - 1, hi);
    });
    return p.o(K).c;
  });
  function cracker(f) {
    var p = new Pix(16, 16), red = '#d6283a', dk = '#9c1628', gold = '#ffd447';
    [3, 7, 11].forEach(function (x, i) {
      p.r(x - 1, 6 + (i === 1 ? -1 : 0), 3, 9 - (i === 1 ? -1 : 0), red).r(x - 1, 13, 3, 1, dk);
    });
    p.r(2, 9, 12, 2, gold);
    p.ln(7, 4, 6, 2, '#e8e0d2').ln(3, 5, 2, 3, '#e8e0d2').ln(11, 5, 12, 3, '#e8e0d2');
    p.o(K);
    var sp = f ? '#ffffff' : '#ffd447';
    p.p(6, 1, sp).p(2, 2, sp).p(12, 2, sp).p(f ? 5 : 7, f ? 0 : 1, '#ff7b1a');
    return p.c;
  }
  regF('cracker1', function () { return cracker(0); });
  regF('cracker2', function () { return cracker(1); });
  function pinwheel(f) {
    var p = new Pix(16, 16), cols = ['#e0282e', '#ffd447', '#3a6fe0', '#25a05a'];
    p.ln(8, 9, 8, 15, '#a26a2e').ln(9, 9, 9, 15, '#7a4a1e');
    var a0 = f * Math.PI / 4;
    for (var i = 0; i < 4; i++) {
      var a = a0 + i * Math.PI / 2, r = 6.2;
      var x1 = 8 + Math.cos(a) * r, y1 = 7 + Math.sin(a) * r;
      var x2 = 8 + Math.cos(a + 0.9) * r * 0.75, y2 = 7 + Math.sin(a + 0.9) * r * 0.75;
      p.poly([[8, 7], [x1, y1], [x2, y2]], cols[i]);
    }
    p.e(8, 7, 1.2, 1.2, '#fff7ea');
    return p.o(K).c;
  }
  for (var pf = 0; pf < 4; pf++) (function (f) { regF('pin' + f, function () { return pinwheel(f); }); })(pf);
  function coin(rx) {
    var p = new Pix(16, 16), g = '#ffcb3d', d = '#e0a21a', l = '#fff0a8';
    p.e(8, 8, rx, 6.5, g);
    if (rx >= 3) {
      p.e(8, 8, Math.max(1, rx - 1.4), 5.1, d).e(8, 8, Math.max(1, rx - 2.2), 4.2, g);
      p.x(7, 7, 2, 2);
      p.p(Math.round(8 - rx + 1), 6, l).p(Math.round(8 - rx + 1), 7, l);
    } else p.r(8, 2, 1, 12, l);
    return p.o('#6e4108').c;
  }
  var CW = [5.5, 3.6, 1.2, 3.6];
  CW.forEach(function (w, i) { regF('coin' + i, function () { return coin(w); }); });
  regF('hcoin', function () {
    var p = new Pix(8, 8);
    p.e(4, 4, 3, 3.5, '#ffcb3d').x(3, 3, 2, 2);
    return p.o('#6e4108').c;
  });
  function snap(f) {
    var p = new Pix(8, 8);
    p.e(4, 4, 2.6, 2.6, '#fff7ea');
    if (f) p.p(3, 3, '#e0282e').p(5, 5, '#e0282e').p(4, 1, '#e8d3b0');
    else p.p(5, 3, '#e0282e').p(3, 5, '#e0282e').p(6, 4, '#e8d3b0');
    return p.o(K).c;
  }
  regF('snap0', function () { return snap(0); });
  regF('snap1', function () { return snap(1); });
  regF('orb', function () {
    var p = new Pix(8, 8);
    p.e(4, 4, 3.2, 3.2, '#ff7b1a').e(4, 4, 2, 2, '#ffd447').p(3, 3, '#fff7ea');
    return p.c;
  });
  function nfire(f) {
    var p = new Pix(24, 10), o = '#ff7b1a', y = '#ffd447';
    p.e(6, 5, 5, 4, o).e(12, 5 + (f ? 1 : -1), 4.5, 3, o).e(17, 5, 3.5, 2.2, o).e(21, 5 + (f ? -1 : 1), 2, 1.5, o);
    p.e(6, 5, 3, 2.4, y).e(11, 5, 2.5, 1.5, y).p(5, 4, '#fff7ea').p(4, 5, '#fff7ea');
    return p.c;
  }
  regF('nf0', function () { return nfire(0); });
  regF('nf1', function () { return nfire(1); });
  function rocket(f) {
    var p = new Pix(16, 16), red = '#c3202e', gold = '#ffd447';
    p.r(4, 5, 9, 7, red).r(9, 5, 2, 7, gold).poly([[0, 8.5], [4.5, 4.5], [4.5, 12.5]], '#3a2a2a');
    p.r(4, 5, 9, 1, '#e8545e');
    p.p(6, 7, '#ffffff').p(6, 8, K).p(5, 6, K).p(6, 6, K);
    p.o(K);
    var s = f ? ['#ffd447', '#ff7b1a'] : ['#ff7b1a', '#ffffff'];
    p.p(14, 7, s[0]).p(15, 8, s[1]).p(14, 10, s[1]).p(15, 9, s[0]).p(14, 8, '#fff7ea');
    return p.c;
  }
  regF('rk0', function () { return rocket(0); });
  regF('rk1', function () { return rocket(1); });
  regF('wing', function () {
    var p = new Pix(10, 8);
    p.poly([[1, 7], [9, 0], [9, 4], [6, 7]], '#fff7ea').ln(3, 6, 8, 2, '#c9d6e6');
    return p.o(K).c;
  });

  /* ---------- 年兽（最终头目） ---------- */
  function nian(f) {
    var p = new Pix(36, 34), B = '#3b56a8', b = '#25397a', M = '#e23b3b', Y = '#ffcf3f', W = '#fff7ea', L = '#f6d7a7';
    var ox = 2, oy = 1;
    function E(x, y, rx, ry, c) { p.e(x + ox, y + oy, rx, ry, c); }
    E(31, 14, 3, 3, M); E(29, 10, 2.2, 2.2, M); E(32, 18, 2, 2, Y);
    [[14, 10], [18, 11], [22, 11], [26, 12]].forEach(function (s) { E(s[0], s[1], 3, 3, M); });
    var lo = f === 1 ? 2 : 0;
    p.r(11 + lo + ox, 25 + oy, 5, 6, b).r(23 - lo + ox, 25 + oy, 5, 6, b);
    p.r(10 + lo + ox, 30 + oy, 6, 2, W).r(22 - lo + ox, 30 + oy, 6, 2, W);
    E(19, 19, 11.5, 8, B);
    E(19, 23, 9, 3.5, L);
    [[13, 5], [17, 8], [18.5, 13], [16, 18], [11, 20]].forEach(function (s) { E(s[0], s[1], 3.4, 3.4, M); });
    E(9.5, 13, 8, 7, B);
    p.poly([[5 + ox, 8 + oy], [9 + ox, 7 + oy], [4 + ox, oy]], Y);
    if (f === 3) {
      E(6.5, 11, 2.6, 2.6, W); p.p(6 + ox, 11 + oy, K);
      p.r(2 + ox, 16 + oy, 7, 1, K).p(3 + ox, 17 + oy, K).p(5 + ox, 17 + oy, K).p(7 + ox, 17 + oy, K);
      p.r(1 + ox, 7 + oy, 1, 2, '#8fd0ff').p(16 + ox, 5 + oy, '#8fd0ff').r(17 + ox, 3 + oy, 1, 2, '#8fd0ff');
    } else {
      E(6.5, 11.5, 2.2, 1.8, W); p.p(5 + ox, 11 + oy, f === 2 ? '#e0282e' : K);
      p.r(3 + ox, 9 + oy, 6, 1, K);
      if (f === 2) {
        p.r(1 + ox, 15 + oy, 9, 4, '#7a0f1f').p(2 + ox, 15 + oy, W).p(4 + ox, 15 + oy, W).p(6 + ox, 15 + oy, W).p(8 + ox, 15 + oy, W).p(3 + ox, 18 + oy, W).p(7 + ox, 18 + oy, W);
      } else {
        p.r(1 + ox, 16 + oy, 9, 1, K).p(3 + ox, 17 + oy, W).p(7 + ox, 17 + oy, W);
      }
    }
    p.r(1 + ox, 12 + oy, 2, 2, K);
    p.o(K);
    return p.c;
  }
  for (var nfi = 0; nfi < 4; nfi++) (function (f) { regF('nian' + f, function () { return nian(f); }); })(nfi);

  /* ---------- 小猫、奶奶、饺子 ---------- */
  regF('cat', function () {
    var p = new Pix(16, 16), o = '#f4a03a', d = '#c46d1c', w = '#fff7ea';
    p.e(14, 9, 1.3, 3.5, o);
    p.e(9, 11.5, 5, 3.8, o).e(5.5, 7, 4, 3.6, o);
    p.poly([[2, 5], [3, 1], [5, 4]], o).poly([[6, 4], [8, 1], [9, 5]], o);
    p.e(8, 13, 3, 2, w).r(5, 10, 1, 2, d).r(11, 9, 1, 3, d).r(13, 11, 1, 2, d);
    p.p(4, 7, K).p(7, 7, K).p(5, 8, '#f08080').p(6, 9, K);
    return p.o(K).c;
  });
  regF('granny', function () {
    var p = new Pix(16, 32), hair = '#c9c9cf', skin = '#ffd3ad', blue = '#2f5d9e', ap = '#fff7ea';
    p.e(9, 6, 5.5, 5, hair).e(12, 2.6, 2.6, 2.3, hair);
    p.e(7, 9, 4.6, 4.6, skin);
    p.r(3, 7, 3, 2, '#ffffff').r(7, 7, 3, 2, '#ffffff').p(3, 7, K).p(9, 7, K).r(6, 7, 1, 1, K);
    p.p(4, 8, K).p(8, 8, K).r(5, 11, 3, 1, '#c05050');
    p.e(8, 20, 6.2, 8, blue).r(2, 20, 12, 8, blue);
    p.r(5, 18, 6, 10, ap).r(4, 17, 2, 2, '#e0282e');
    p.r(2, 21, 2, 3, skin).r(12, 21, 2, 3, skin);
    p.r(4, 28, 3, 2, '#3b3b44').r(9, 28, 3, 2, '#3b3b44');
    return p.o(K).c;
  });
  regF('plate', function () {
    var p = new Pix(32, 14);
    p.e(16, 10, 14, 3, '#f2f6ff').e(16, 10, 11, 2, '#8fb8e8').e(16, 9.5, 10, 1.5, '#f2f6ff');
    [[8, 7], [13, 6], [19, 6], [24, 7], [16, 4]].forEach(function (d) {
      p.e(d[0], d[1], 3.2, 2.4, '#fffaf0').p(d[0] - 1, d[1] - 2, '#e8dcc4').p(d[0] + 1, d[1] - 2, '#e8dcc4');
    });
    return p.o(K).c;
  });

  /* ---------- 地形主题 ---------- */
  var TH = (ART.TH = {
    day: { bg: '#8fd0ff', g: ['#c98b4f', '#8a5a2e', '#e8b47a'], b: ['#8a96a2', '#3f4852', '#b9c4cd'], h: ['#b3a796', '#6c6258', '#e2d8ca'] },
    sky: { bg: '#8fd0ff', g: ['#c98b4f', '#8a5a2e', '#e8b47a'], b: ['#8a96a2', '#3f4852', '#b9c4cd'], h: ['#b3a796', '#6c6258', '#e2d8ca'] },
    dusk: { bg: '#ffae7a', g: ['#c98b4f', '#8a5a2e', '#e8b47a'], b: ['#8a96a2', '#3f4852', '#b9c4cd'], h: ['#b3a796', '#6c6258', '#e2d8ca'] },
    cave: { bg: '#0a0b16', g: ['#41608f', '#1b2a45', '#7598cc'], b: ['#3b6aa0', '#141f33', '#7fa6d6'], h: ['#5a6c8a', '#262f40', '#93a6c4'] },
    temple: { bg: '#1d0d0f', g: ['#8e8e96', '#4a4a52', '#c4c4cc'], b: ['#8a2626', '#3e0d0d', '#c45a48'], h: ['#9a3a30', '#4a1410', '#d8775f'] }
  });

  function tGround(c) {
    var p = new Pix(16, 16);
    p.r(0, 0, 16, 16, c[0]).r(0, 0, 16, 1, c[2]).r(0, 7, 16, 1, c[1]).r(0, 15, 16, 1, c[1]);
    p.r(5, 1, 1, 6, c[1]).r(6, 1, 1, 6, c[2]).r(12, 8, 1, 7, c[1]).r(13, 8, 1, 7, c[2]).r(0, 8, 16, 1, c[2]);
    p.p(2, 3, c[1]).p(9, 4, c[1]).p(14, 2, c[2]).p(3, 11, c[1]).p(8, 12, c[2]).p(10, 10, c[1]).p(15, 5, c[1]);
    return p.c;
  }
  function tBrick(c) {
    var p = new Pix(16, 16);
    p.r(0, 0, 16, 16, c[0]).r(0, 0, 16, 1, c[2]).r(0, 8, 16, 1, c[2]).r(0, 7, 16, 1, c[1]).r(0, 15, 16, 1, c[1]);
    p.r(7, 0, 1, 7, c[1]).r(15, 0, 1, 7, c[1]).r(3, 8, 1, 7, c[1]).r(11, 8, 1, 7, c[1]);
    p.r(8, 1, 1, 6, c[2]).r(0, 1, 1, 6, c[2]).r(4, 9, 1, 6, c[2]).r(12, 9, 1, 6, c[2]);
    return p.c;
  }
  function tHard(c) {
    var p = new Pix(16, 16);
    p.r(0, 0, 16, 16, c[1]).r(1, 1, 14, 14, c[0]).r(1, 1, 14, 1, c[2]).r(1, 1, 1, 14, c[2]).r(2, 14, 13, 1, c[1]).r(14, 2, 1, 13, c[1]);
    p.r(4, 4, 8, 8, c[2]).r(5, 5, 7, 7, c[1]).r(5, 5, 6, 6, c[0]);
    return p.c;
  }
  function tUsed() {
    var p = new Pix(16, 16);
    p.r(0, 0, 16, 16, '#3a2a1e').r(1, 1, 14, 14, '#7a5a40').r(1, 1, 14, 1, '#9a7a5a').r(1, 1, 1, 14, '#9a7a5a');
    p.r(2, 2, 2, 2, '#c9a27a').r(12, 2, 2, 2, '#c9a27a').r(2, 12, 2, 2, '#c9a27a').r(12, 12, 2, 2, '#c9a27a');
    return p.c;
  }
  var FU = [];
  function tFu(gc) {
    var p = new Pix(16, 16);
    p.r(0, 0, 16, 16, '#5a0a16').r(1, 1, 14, 14, '#d6283a').r(1, 1, 14, 1, '#ff6b6b').r(1, 1, 1, 14, '#ff6b6b').r(1, 14, 14, 1, '#9c1628').r(14, 1, 1, 14, '#9c1628');
    var gl = ART.glyph('福', 11, gc, 16, 16);
    if (gl.inked > 10) p.g.drawImage(gl, 0, 0);
    else p.poly([[8, 3], [13, 8], [8, 13], [3, 8]], gc).r(7, 7, 2, 2, '#d6283a');
    p.p(2, 2, gc).p(13, 2, gc).p(2, 13, gc).p(13, 13, gc);
    return p.c;
  }
  function jarPieces() {
    var M = '#7a4428', D = '#4a2412', L = '#c07a48', body = '#6b3a1e', bodyL = '#a8653a', W = '#1c3557', w2 = '#2e5687';
    var top = new Pix(32, 16), bot = new Pix(32, 16);
    top.r(0, 2, 32, 14, M).r(0, 2, 32, 1, L).r(2, 3, 28, 3, W).r(4, 3, 10, 1, w2).r(0, 6, 32, 2, L).r(0, 14, 32, 2, D);
    top.r(3, 8, 3, 6, L).r(26, 8, 4, 6, D).r(0, 1, 32, 1, K).r(0, 2, 1, 14, K).r(31, 2, 1, 14, K).r(0, 15, 32, 1, K);
    bot.r(2, 0, 28, 16, body).r(4, 0, 3, 16, bodyL).r(8, 0, 1, 16, '#8a4c2a').r(23, 0, 5, 16, D).r(2, 0, 1, 16, K).r(29, 0, 1, 16, K);
    bot.r(3, 6, 26, 2, '#e0b25a').r(10, 6, 2, 2, '#c0392b').r(20, 6, 2, 2, '#c0392b');
    function half(src, x) { var c = mk(16, 16); c.getContext('2d').drawImage(src.c, -x, 0); return c; }
    return { tl: half(top, 0), tr: half(top, 16), bl: half(bot, 0), br: half(bot, 16) };
  }
  function tCloud() {
    var p = new Pix(16, 16);
    p.e(4, 9, 5, 5, '#ffffff').e(12, 8, 5, 5.5, '#ffffff').r(0, 9, 16, 5, '#ffffff').r(0, 13, 16, 3, '#d4ebff').r(0, 15, 16, 1, '#aed6f7');
    return p.c;
  }
  function tRoof() {
    var p = new Pix(16, 16);
    p.r(0, 0, 16, 12, '#59636f').r(0, 0, 16, 1, '#8a95a2');
    for (var x = 0; x < 16; x += 4) p.r(x, 1, 1, 11, '#3c444e').r(x + 1, 1, 1, 11, '#7d8896');
    p.r(0, 12, 16, 4, '#2f353d').e(4, 13.5, 2, 2, '#6f7a88').e(12, 13.5, 2, 2, '#6f7a88');
    return p.c;
  }
  function tBridge() {
    var p = new Pix(16, 16);
    p.r(0, 0, 16, 6, '#b0703a').r(0, 0, 16, 1, '#d89a5a').r(0, 5, 16, 1, '#6a3e18');
    p.r(0, 0, 1, 6, '#5a3413').r(8, 0, 1, 6, '#5a3413').r(0, 8, 16, 1, '#e3c48d');
    return p.c;
  }
  function tLaunchTop() {
    var p = new Pix(16, 16);
    p.r(1, 3, 14, 11, '#c3202e').r(1, 7, 14, 2, '#ffd447').r(1, 3, 14, 1, '#e8545e').r(0, 5, 1, 7, K).r(15, 5, 1, 7, K);
    return p.o(K).c;
  }
  function tLaunchBase() {
    var p = new Pix(16, 16);
    p.r(1, 0, 14, 16, '#8a5a2e').r(1, 0, 14, 1, '#b07a42').r(1, 7, 14, 1, '#5a3413').r(4, 0, 1, 16, '#6a4220').r(11, 0, 1, 16, '#6a4220');
    p.r(0, 0, 1, 16, K).r(15, 0, 1, 16, K);
    return p.c;
  }
  function tFire(f) {
    var p = new Pix(16, 16), o = '#ff7b1a', y = '#ffd447', r = '#d6283a';
    p.r(0, 8, 16, 8, r).r(0, 10, 16, 6, o).r(0, 13, 16, 3, y);
    var tips = [[[2, 4], [7, 2], [12, 5]], [[3, 2], [9, 5], [13, 1]], [[1, 5], [6, 1], [11, 3]]][f];
    tips.forEach(function (t) { p.poly([[t[0] - 2.5, 10], [t[0], t[1]], [t[0] + 2.5, 10]], o).poly([[t[0] - 1, 12], [t[0], t[1] + 4], [t[0] + 1, 12]], y); });
    return p.c;
  }
  function tFuse(f) {
    var p = new Pix(16, 16), red = '#d6283a';
    [3, 6, 9, 12].forEach(function (x) { p.r(x - 1, 7, 3, 9, red).r(x - 1, 7, 3, 1, '#ff6b6b'); });
    p.r(1, 11, 14, 2, '#ffd447').ln(8, 7, 6, 3, '#e8e0d2').ln(6, 3, 8, 1, '#e8e0d2');
    p.o(K);
    p.p(8, f ? 0 : 1, '#ffffff').p(f ? 9 : 7, 0, '#ffd447');
    return p.c;
  }
  function tHbody(win) {
    var p = new Pix(16, 16);
    p.r(0, 0, 16, 16, '#e6ddcf').r(0, 15, 16, 1, '#c8bca8').r(0, 0, 1, 16, '#c8bca8');
    if (win) p.r(4, 3, 8, 9, '#3a2a20').r(5, 4, 6, 7, '#ffcf6b').r(7, 4, 1, 7, '#a0522d').r(5, 7, 6, 1, '#a0522d');
    return p.c;
  }

  var tileCache = {};
  ART.tiles = function (theme) {
    if (tileCache[theme]) return tileCache[theme];
    var c = TH[theme], T = window.T, t = {};
    t[T.GR] = tGround(c.g);
    t[T.BR] = tBrick(c.b);
    t[T.HB] = tHard(c.h);
    t[T.UB] = tUsed();
    var j = jarPieces();
    t[T.JTL] = j.tl; t[T.JTR] = j.tr; t[T.JBL] = j.bl; t[T.JBR] = j.br;
    t[T.CL] = tCloud();
    t[T.RF] = tRoof();
    t[T.BG] = tBridge();
    t[T.LT] = tLaunchTop();
    t[T.LB] = tLaunchBase();
    tileCache[theme] = t;
    return t;
  };
  ART.fuFrames = function () {
    if (!FU.length) ['#ffd447', '#ffc21a', '#f0a000', '#ffc21a'].forEach(function (c) { FU.push(tFu(c)); });
    return FU;
  };
  var FIRE = [], FUSE = [], HBOD = [];
  ART.fire = function (f) { if (!FIRE.length) for (var i = 0; i < 3; i++) FIRE.push(tFire(i)); return FIRE[f % 3]; };
  ART.fuse = function (f) { if (!FUSE.length) FUSE.push(tFuse(0), tFuse(1)); return FUSE[f % 2]; };
  ART.hbody = function (w) { if (!HBOD.length) HBOD.push(tHbody(0), tHbody(1)); return HBOD[w ? 1 : 0]; };

  /* ---------- 场景装饰 ---------- */
  function house(v) {
    var p = new Pix(80, 64), roof = '#4a5361', rd = '#2e343c', wall = '#a39c92', wd = '#857e74';
    p.r(6, 22, 68, 42, wall);
    for (var y = 26; y < 64; y += 6) p.r(6, y, 68, 1, wd);
    for (var yy = 22, row = 0; yy < 64; yy += 6, row++) for (var x = 6 + (row % 2) * 6; x < 74; x += 12) p.r(x, yy + 1, 1, 5, wd);
    p.poly([[0, 24], [6, 12], [74, 12], [80, 24]], roof).r(4, 9, 72, 4, rd).poly([[0, 26], [0, 19], [7, 24]], rd).poly([[80, 26], [80, 19], [73, 24]], rd);
    for (var rx = 8; rx < 74; rx += 4) p.r(rx, 13, 1, 10, '#3a414d');
    p.r(0, 23, 80, 2, rd);
    var dx = v ? 46 : 14;
    p.r(dx, 36, 20, 28, '#7a1f1f').r(dx + 2, 38, 16, 26, '#b3202a').r(dx + 9, 38, 2, 26, '#7a1f1f').p(dx + 7, 50, '#ffd447').p(dx + 12, 50, '#ffd447');
    p.r(dx - 1, 32, 22, 4, '#3a2a20');
    var wx = v ? 14 : 46;
    p.r(wx, 36, 20, 14, '#3a2a20').r(wx + 1, 37, 18, 12, '#f2e4c4');
    for (var i = 0; i < 3; i++) p.r(wx + 1 + i * 6 + 5, 37, 1, 12, '#8a5a2e');
    p.r(wx + 1, 42, 18, 1, '#8a5a2e');
    var lx = v ? 34 : 70;
    p.r(lx, 25, 1, 3, K).e(lx + 0.5, 32, 4, 4.5, '#e0282e').r(lx - 2, 27, 5, 1, '#ffd447').r(lx - 2, 36, 5, 1, '#ffd447').r(lx, 37, 1, 3, '#ffd447');
    return p.c;
  }
  function tree() {
    var p = new Pix(48, 64), g = '#3f9a4a', g2 = '#2c7a37', gl = '#6cc06a';
    p.r(21, 36, 6, 28, '#7a4a28').r(21, 36, 2, 28, '#9a6a3e');
    p.e(24, 22, 20, 15, g2).e(14, 24, 11, 10, g).e(32, 20, 12, 11, g).e(24, 14, 12, 10, g);
    p.e(18, 12, 5, 4, gl).e(30, 14, 4, 3, gl).e(12, 22, 4, 3, gl);
    return p.o('#1d4a24').c;
  }
  function bush() {
    var p = new Pix(48, 18);
    p.e(10, 12, 9, 7, '#3f9a4a').e(24, 10, 11, 9, '#3f9a4a').e(38, 12, 9, 7, '#3f9a4a').r(2, 12, 44, 6, '#3f9a4a');
    p.e(20, 7, 4, 3, '#6cc06a').e(34, 9, 3, 2, '#6cc06a');
    return p.o('#1d4a24').c;
  }
  function cloudD() {
    var p = new Pix(56, 26);
    p.e(14, 16, 11, 8, '#ffffff').e(28, 11, 13, 10, '#ffffff').e(42, 16, 11, 8, '#ffffff').r(4, 16, 48, 8, '#ffffff');
    p.r(4, 21, 48, 3, '#d4ebff');
    return p.o('#a8d4f5').c;
  }
  function shop() {
    var p = new Pix(96, 80), wall = '#9c958c', wd = '#7f786f';
    p.r(4, 26, 88, 54, wall);
    for (var y = 30; y < 80; y += 6) p.r(4, y, 88, 1, wd);
    p.poly([[0, 24], [8, 10], [88, 10], [96, 24]], '#4a5361').r(6, 7, 84, 4, '#2e343c');
    p.poly([[0, 27], [0, 18], [8, 24]], '#2e343c').poly([[96, 27], [96, 18], [88, 24]], '#2e343c');
    for (var x = 10; x < 88; x += 4) p.r(x, 11, 1, 12, '#3a414d');
    p.r(0, 23, 96, 3, '#2e343c');
    p.r(28, 28, 40, 13, '#ffd447').r(29, 29, 38, 11, '#b3202a');
    var t = ART.glyph('小卖部', 10, '#ffd447', 38, 11);
    p.g.drawImage(t, 29, 29);
    p.r(36, 44, 24, 36, '#5a1a1a').r(38, 46, 20, 34, '#2f5d9e').r(38, 46, 20, 2, '#e8eef8').r(38, 46, 2, 34, '#e8eef8').r(56, 46, 2, 34, '#e8eef8');
    for (var i = 0; i < 3; i++) p.poly([[48, 54 + i * 8], [51, 57 + i * 8], [48, 60 + i * 8], [45, 57 + i * 8]], '#e8eef8');
    [[8, 46], [66, 46]].forEach(function (w) {
      p.r(w[0], w[1], 22, 18, '#3a2a20').r(w[0] + 1, w[1] + 1, 20, 16, '#f2e4c4');
      p.r(w[0] + 3, w[1] + 9, 3, 7, '#e0282e').r(w[0] + 8, w[1] + 11, 3, 5, '#3a6fe0').r(w[0] + 13, w[1] + 10, 3, 6, '#25a05a').r(w[0] + 17, w[1] + 12, 3, 4, '#ffd447');
      p.r(w[0] + 1, w[1] + 8, 20, 1, '#8a5a2e').r(w[0] + 11, w[1] + 1, 1, 16, '#8a5a2e');
    });
    [12, 84].forEach(function (lx) { p.r(lx, 26, 1, 2, K).e(lx + 0.5, 32, 4, 4.5, '#e0282e').r(lx - 2, 27, 5, 1, '#ffd447').r(lx - 2, 36, 5, 1, '#ffd447'); });
    return p.c;
  }
  function pillar() {
    var p = new Pix(16, 16);
    p.r(3, 0, 10, 16, '#7a1616').r(4, 0, 3, 16, '#a52a2a').r(11, 0, 2, 16, '#4a0c0c');
    return p.c;
  }
  function tlantern() {
    var p = new Pix(16, 24);
    p.r(7, 0, 2, 4, '#5a4a3a').e(8, 12, 6, 7, '#e0282e').r(3, 5, 10, 2, '#ffd447').r(3, 18, 10, 2, '#ffd447').r(7, 20, 2, 4, '#ffd447');
    p.r(5, 8, 1, 8, '#ff6b6b');
    return p.o('#3a0a0a').c;
  }
  var DEC = {};
  ART.dec = function (k) {
    if (DEC[k]) return DEC[k];
    var c = null;
    if (k === 'house') c = house(0);
    else if (k === 'house2') c = house(1);
    else if (k === 'tree') c = tree();
    else if (k === 'bush') c = bush();
    else if (k === 'cloud') c = cloudD();
    else if (k === 'shop') c = shop();
    else if (k === 'pillar') c = pillar();
    else if (k === 'tlantern') c = tlantern();
    DEC[k] = c;
    return c;
  };

  /* ---------- 远景（视差层） ---------- */
  var FAR = {};
  ART.far = function (theme) {
    if (FAR[theme] !== undefined) return FAR[theme];
    var p = new Pix(256, 110), i, x;
    if (theme === 'day' || theme === 'sky') {
      p.poly([[0, 110], [0, 60], [40, 30], [80, 58], [120, 24], [170, 62], [210, 36], [256, 60], [256, 110]], '#b6e2fb');
      p.poly([[0, 110], [0, 78], [30, 64], [70, 80], [110, 60], [150, 82], [200, 66], [256, 80], [256, 110]], '#a2d4f2');
      for (i = 0; i < 8; i++) { x = i * 34 + 4; p.r(x, 92, 26, 18, '#8fbfe0').poly([[x - 3, 93], [x + 3, 86], [x + 23, 86], [x + 29, 93]], '#7aaed4'); }
    } else if (theme === 'dusk') {
      p.poly([[0, 110], [0, 64], [50, 40], [100, 66], [150, 44], [210, 70], [256, 54], [256, 110]], '#e98a74');
      for (i = 0; i < 9; i++) { x = i * 30; p.r(x, 84, 24, 26, '#b85c58').poly([[x - 3, 85], [x + 3, 78], [x + 21, 78], [x + 27, 85]], '#9a4a4a'); if (i % 3 === 1) p.r(x + 16, 68, 4, 12, '#9a4a4a'); }
    } else if (theme === 'temple') {
      for (i = 0; i < 8; i++) { x = i * 32 + 8; p.r(x, 20, 8, 90, '#2a1214').r(x + 1, 20, 2, 90, '#3a181a'); }
      p.r(0, 18, 256, 4, '#2a1214');
    } else { FAR[theme] = null; return null; }
    FAR[theme] = p.c;
    return p.c;
  };

  /* 夕阳：固定在天上，不随视差循环 */
  var SUN = null;
  ART.sun = function () {
    if (SUN) return SUN;
    var p = new Pix(48, 48);
    p.e(24, 24, 22, 22, '#ffe08a').e(24, 24, 18, 18, '#fff0b8');
    SUN = p.c;
    return SUN;
  };

  /* ---------- 5×7 像素字体（数字与少量字母） ---------- */
  var FNT = {
    '0': '01110100011001110101110011000101110', '1': '00100011000010000100001000010001110', '2': '01110100010000100010001000100011111',
    '3': '11111000100010000010000011000101110', '4': '00010001100101010010111110001000010', '5': '11111100001111000001000011000101110',
    '6': '00110010001000011110100011000101110', '7': '11111000010001000100010000100001000', '8': '01110100011000101110100011000101110',
    '9': '01110100011000101111000010001001100', 'x': '00000000001000101010001000101010001', '-': '00000000000000011111000000000000000',
    ':': '00000011000110000000011000110000000', 'P': '11110100011000111110100001000010000', 'U': '10001100011000110001100011000101110',
    '+': '00000001000010011111001000010000000', '!': '00100001000010000100001000000000100', ' ': '00000000000000000000000000000000000',
    '*': '00100101010111011111011100101000000'
  };
  var GLY = {};
  function gl(ch, col) {
    var key = ch + col, c = GLY[key];
    if (c) return c;
    var bits = FNT[ch] || FNT[' '];
    c = mk(5, 7);
    var g = c.getContext('2d');
    g.fillStyle = col;
    for (var i = 0; i < 35; i++) if (bits.charAt(i) === '1') g.fillRect(i % 5, Math.floor(i / 5), 1, 1);
    GLY[key] = c;
    return c;
  }
  ART.text = function (g, s, x, y, col, sh) {
    s = String(s);
    for (var i = 0; i < s.length; i++) {
      if (sh) g.drawImage(gl(s.charAt(i), sh), x + i * 6 + 1, y + 1);
      g.drawImage(gl(s.charAt(i), col), x + i * 6, y);
    }
  };
  ART.textW = function (s) { return String(s).length * 6 - 1; };
})();
