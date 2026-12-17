/* 铁头小虎 · 游戏引擎（逻辑） */
(function () {
  'use strict';
  var ART = window.ART, SND = window.SND, T = window.T, LV = window.LV, SOLID = T.SOLID;
  var W = 256, H = 240;
  var G = (window.GAME = {});
  var KEYS = ['l', 'r', 'u', 'd', 'a', 'b', 'st', 'se'];
  var I = {}, PR = {}, prev = {};
  var save = { hi: 0, cleared: false, boot: 0, mute: false };

  /* 共享状态（渲染部分也会读） */
  var S = (G.S = {
    st: 'boot', stT: 0, anim: 0,
    players: [], cur: 0, two: false, menu: 0, startLvl: 0, cont: null,
    L: null, A: null, cam: 0, timer: 0, tsub: 0, hurry: false,
    p: null, ents: [], parts: [], bumps: [], frz: 0, frzKind: null, paused: false,
    msg: null, music: null, titleL: null, spd: 1, boss: false, warpShown: false,
    fw: 0, fwT: 0, fwInit: false, endWait: 0, poleDigit: 0, poleFire: 0
  });
  G.save = save;

  function setState(s) { S.st = s; S.stT = 0; }
  function pl() { return S.players[S.cur]; }
  G.pl = pl;
  function rnd(a, b) { return a + Math.random() * (b - a); }

  /* ---------- 地图 ---------- */
  function tAt(tx, ty) {
    var A = S.A;
    if (ty < 0 || ty > 14) return 0;
    if (tx < 0 || tx >= A.w) return T.HB;
    return A.t[ty * A.w + tx];
  }
  function setT(tx, ty, v) { S.A.t[ty * S.A.w + tx] = v; }
  function solid(tx, ty) { return SOLID[tAt(tx, ty)] === 1; }
  function colX(e) {
    var y0 = Math.floor(e.y / 16), y1 = Math.floor((e.y + e.h - 0.01) / 16), ty, tx;
    if (e.vx > 0) {
      tx = Math.floor((e.x + e.w - 0.01) / 16);
      for (ty = y0; ty <= y1; ty++) if (solid(tx, ty)) { e.x = tx * 16 - e.w; return 1; }
    } else if (e.vx < 0) {
      tx = Math.floor(e.x / 16);
      for (ty = y0; ty <= y1; ty++) if (solid(tx, ty)) { e.x = (tx + 1) * 16; return -1; }
    }
    return 0;
  }
  function colY(e) {
    var x0 = Math.floor(e.x / 16), x1 = Math.floor((e.x + e.w - 0.01) / 16), tx, ty;
    if (e.vy > 0) {
      ty = Math.floor((e.y + e.h - 0.01) / 16);
      for (tx = x0; tx <= x1; tx++) if (solid(tx, ty)) { e.y = ty * 16 - e.h; return 1; }
    } else if (e.vy < 0) {
      ty = Math.floor(e.y / 16);
      for (tx = x0; tx <= x1; tx++) if (solid(tx, ty)) { e.y = (ty + 1) * 16; return -1; }
    }
    return 0;
  }
  function move(e, grav) {
    e.vy = Math.min(e.vy + grav, 4.5);
    e.x += e.vx;
    e.hitW = colX(e);
    e.y += e.vy;
    var r = colY(e);
    e.og = r === 1;
    if (r !== 0) e.vy = 0;
  }
  function ov(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
  function onScreen(e) { return e.x + e.w > S.cam - 8 && e.x < S.cam + W + 8; }

  /* ---------- 分数 ---------- */
  var STOMP = [100, 200, 400, 500, 800, 1000, 2000, 4000, 5000, 8000];
  var SHELL = [500, 800, 1000, 2000, 4000, 5000, 8000];
  function pop(s, x, y) { S.parts.push({ k: 'score', s: String(s), x: x, y: y, t: 0 }); }
  function addScore(n, x, y) {
    var P0 = pl();
    if (P0) P0.score = Math.min(9999990, P0.score + n);
    if (x !== undefined) pop(n, x, y);
  }
  function oneUp(x, y) {
    var P0 = pl();
    P0.lives = Math.min(99, P0.lives + 1);
    if (x !== undefined) pop('1UP', x, y);
    SND.fx('oneup');
    feel('light');
  }
  function chain(arr, i, x, y) { if (i < arr.length) addScore(arr[i], x, y); else oneUp(x, y); }
  function addCoin() {
    var P0 = pl();
    P0.coins++;
    if (P0.coins >= 100) { P0.coins = 0; oneUp(); }
  }

  /* ---------- 粒子 ---------- */
  function coinPop(tx, ty) {
    S.parts.push({ k: 'coin', x: tx * 16, y: ty * 16 - 16, vy: -5, t: 0 });
    addCoin();
    addScore(200);
    SND.fx('coin');
  }
  function sparks(x, y, n, cols) {
    cols = cols || ['#ffd447', '#ff7b1a', '#ffffff'];
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, v = rnd(0.6, 2.2);
      S.parts.push({ k: 'spark', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.6, t: 0, life: rnd(12, 24), c: cols[i % cols.length] });
    }
  }
  function firework(x, y) {
    var cols = [['#ffd447', '#ff7b1a'], ['#ff6b9a', '#ffffff'], ['#7fd4ff', '#ffffff'], ['#8be07a', '#ffd447']][Math.floor(Math.random() * 4)];
    for (var i = 0; i < 28; i++) {
      var a = (i / 28) * Math.PI * 2, v = rnd(1.4, 2.4);
      S.parts.push({ k: 'fw', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: rnd(34, 48), c: cols[i % 2] });
    }
    SND.fx('boom');
  }
  G.firework = firework;

  /* ---------- 玩家 ---------- */
  function newP(x, y, pw) {
    return {
      x: x, y: y, w: 12, h: pw ? 28 : 14, vx: 0, vy: 0, dir: 1, og: false, pw: pw || 0, inv: 0, star: 0,
      mode: 'n', t: 0, chain: 0, duck: false, throwT: 0, lift: null, hide: false, an: 0, skid: false,
      airMax: 1.5, vine: null, climbCool: 0, maxX: x, jarTop: 0, fell: false
    };
  }
  function setPow(n) {
    var p = S.p, big = n > 0, was = p.pw > 0;
    p.pw = n;
    if (big && !was) { p.y -= 14; p.h = 28; }
    else if (!big && was) { p.y += 14; p.h = 14; }
  }
  function prect() {
    var p = S.p;
    if (p.duck && p.pw > 0) return { x: p.x + 1, y: p.y + 14, w: p.w - 2, h: 14 };
    return { x: p.x + 1, y: p.y + 2, w: p.w - 2, h: p.h - 2 };
  }

  function updP() {
    var p = S.p, run = !!I.b, inp = (I.r ? 1 : 0) - (I.l ? 1 : 0);
    if (p.lift && p.og) { p.x += p.lift.dx; p.y = p.lift.y - p.h; }
    if (p.og) p.duck = p.pw > 0 && !!I.d;
    if (p.duck && p.og) inp = 0;
    var maxV = run ? 2.5 : 1.5;
    if (inp) {
      if (p.og) {
        if (p.vx * inp < 0 && Math.abs(p.vx) > 0.4) { p.vx += inp * 0.16; p.skid = true; }
        else { p.vx += inp * (run ? 0.07 : 0.05); p.skid = false; }
        p.dir = inp;
      } else p.vx += inp * 0.05;
    } else {
      p.skid = false;
      if (p.og) {
        var f = p.duck ? 0.1 : 0.06;
        if (Math.abs(p.vx) <= f) p.vx = 0;
        else p.vx -= f * Math.sign(p.vx);
      }
    }
    var cap = p.og ? maxV : Math.max(maxV, p.airMax);
    if (Math.abs(p.vx) > cap) p.vx = Math.sign(p.vx) * (p.og ? Math.max(cap, Math.abs(p.vx) - 0.1) : cap);

    if (PR.a && p.og) {
      var sp = Math.abs(p.vx);
      p.vy = sp > 2 ? -4.7 : sp > 1 ? -4.45 : -4.2;
      p.og = false;
      p.lift = null;
      p.airMax = Math.max(1.5, sp);
      SND.fx(p.pw ? 'jumpBig' : 'jump');
    }
    if (PR.b && p.pw === 2 && !p.duck) {
      var n = 0;
      for (var i = 0; i < S.ents.length; i++) if (S.ents[i].k === 'snap' && !S.ents[i].rm) n++;
      if (n < 2) {
        S.ents.push({ k: 'snap', x: p.x + (p.dir > 0 ? p.w - 2 : -6), y: p.y + 6, w: 8, h: 8, vx: p.dir * 3.6 + p.vx * 0.3, vy: 1.5, t: 0 });
        p.throwT = 10;
        SND.fx('throw');
      }
    }
    if (p.throwT > 0) p.throwT--;
    if (p.climbCool > 0) p.climbCool--;

    p.vy += I.a && p.vy < 0 ? 0.12 : 0.42;
    if (p.vy > 4.5) p.vy = 4.5;
    p.x += p.vx;
    if (p.x < S.cam) { p.x = S.cam; if (p.vx < 0) p.vx = 0; }
    if (colX(p)) p.vx = 0;

    var prevY = p.y, prevB = p.y + p.h;
    p.y += p.vy;
    p.og = false;
    if (p.vy > 0) {
      if (colY(p) === 1) { p.vy = 0; p.og = true; p.lift = null; }
      else {
        for (var k = 0; k < S.ents.length; k++) {
          var l = S.ents[k];
          if (l.k !== 'lift') continue;
          if (p.x + p.w > l.x && p.x < l.x + l.w && prevB <= l.y + 2 && p.y + p.h >= l.y) {
            p.y = l.y - p.h; p.vy = 0; p.og = true; p.lift = l;
            break;
          }
        }
      }
    } else if (p.vy < 0) headHit(prevY);
    if (!p.og) p.lift = null;
    if (p.og) p.chain = 0;
    if (Math.abs(p.vx) > 0.15 && p.og) p.an += Math.abs(p.vx) * 0.13;
  }

  function headHit(prevY) {
    var p = S.p, ty = Math.floor(p.y / 16), x0 = Math.floor((p.x + 0.5) / 16), x1 = Math.floor((p.x + p.w - 0.5) / 16), cands = [], tx, t;
    for (tx = x0; tx <= x1; tx++) {
      t = tAt(tx, ty);
      if (SOLID[t] || (t === T.HI && prevY >= (ty + 1) * 16 - 0.5)) cands.push(tx);
    }
    if (!cands.length) return;
    if (cands.length === 1 && x0 !== x1 && tAt(cands[0], ty) !== T.HI) {
      var c0 = cands[0], ovl = c0 === x0 ? (x0 + 1) * 16 - p.x : p.x + p.w - x1 * 16;
      if (ovl <= 4) {
        if (c0 === x0) p.x = (x0 + 1) * 16;
        else p.x = x1 * 16 - p.w;
        return;
      }
    }
    var cx = p.x + p.w / 2, best = cands[0];
    for (var i = 1; i < cands.length; i++) if (Math.abs(cands[i] * 16 + 8 - cx) < Math.abs(best * 16 + 8 - cx)) best = cands[i];
    p.y = (ty + 1) * 16;
    p.vy = 0.5;
    hitBlock(best, ty);
  }

  function hitBlock(tx, ty) {
    var A = S.A, t = tAt(tx, ty), key = ty * A.w + tx, c = A.c[key];
    bumpAbove(tx, ty);
    if (t === T.BR) {
      if (c === 'multi') {
        A.mc[key] = (A.mc[key] || 0) + 1;
        coinPop(tx, ty);
        bump(tx, ty);
        if (A.mc[key] >= 8) { setT(tx, ty, T.UB); delete A.c[key]; }
      } else if (c) {
        setT(tx, ty, T.UB); delete A.c[key]; bump(tx, ty); release(c, tx, ty);
      } else if (S.p.pw > 0) breakB(tx, ty);
      else { bump(tx, ty); SND.fx('bump'); }
    } else if (t === T.QB || t === T.HI) {
      setT(tx, ty, T.UB); delete A.c[key]; bump(tx, ty); release(c || 'coin', tx, ty);
    } else SND.fx('bump');
  }
  function bump(tx, ty) { S.bumps.push({ tx: tx, ty: ty, t: 0 }); }
  function breakB(tx, ty) {
    setT(tx, ty, T.E);
    var x = tx * 16, y = ty * 16;
    [[-1.2, -5, 0, 0], [1.2, -5, 8, 0], [-1, -3.4, 0, 8], [1, -3.4, 8, 8]].forEach(function (d) {
      S.parts.push({ k: 'deb', x: x + d[2], y: y + d[3], vx: d[0], vy: d[1], t: 0, th: S.A.theme });
    });
    addScore(50);
    SND.fx('break');
  }
  function item(k, tx, ty) {
    var e = { k: k, x: tx * 16, y: ty * 16, w: 16, h: 16, vx: 0, vy: 0, em: 16, behind: true, og: false, t: 0 };
    S.ents.push(e);
    return e;
  }
  function release(k, tx, ty) {
    if (k === 'coin') { coinPop(tx, ty); return; }
    if (k === 'power') item(S.p.pw ? 'cracker' : 'bun', tx, ty);
    else if (k === 'star') item('pin', tx, ty);
    else if (k === '1up') item('candy', tx, ty);
    else if (k === 'vine') {
      S.ents.push({ k: 'vine', x: tx * 16 + 4, w: 8, base: ty * 16, top: ty * 16, y: ty * 16, h: 0, maxTop: -48 });
      SND.fx('vine');
      return;
    }
    SND.fx('sprout');
  }
  function bumpAbove(tx, ty) {
    var top = ty * 16, x0 = tx * 16;
    S.ents.forEach(function (e) {
      if (e.rm || e.dead) return;
      if (!(e.x + e.w > x0 && e.x < x0 + 16 && Math.abs(e.y + e.h - top) < 5)) return;
      if (e.k === 'coal' || e.k === 'frog' || e.k === 'shell') { kill(e, x0 + 8); addScore(100, e.x, e.y); SND.fx('kick'); }
      else if (e.k === 'bun' || e.k === 'candy' || e.k === 'pin') {
        e.vy = -3.2;
        var sp = Math.abs(e.vx) || 1;
        e.vx = e.x + 8 < x0 + 8 ? -sp : sp;
      }
    });
    if (tAt(tx, ty - 1) === T.CN) { setT(tx, ty - 1, 0); coinPop(tx, ty - 1); }
  }
  function kill(e, fromX) {
    e.dead = true;
    e.vy = -3;
    e.vx = e.x + e.w / 2 < (fromX === undefined ? S.p.x : fromX) ? -0.8 : 0.8;
  }

  /* ---------- 生成敌人 ---------- */
  function spawn() {
    var A = S.A, sp = A.sp, f = A.spawned;
    for (var i = 0; i < sp.length; i++) {
      if (f[i]) continue;
      var s = sp[i];
      if (s.x < S.cam - 48 && s.k !== 'lift') { f[i] = 1; continue; }
      if (s.x > S.cam + W + 24) break;
      f[i] = 1;
      make(s);
    }
  }
  function make(s) {
    var e = { k: s.k, x: s.x, y: s.y, w: 16, h: 16, vx: 0, vy: 0, t: 0, og: false, dead: false, dir: -1 };
    var spd = S.spd;
    switch (s.k) {
      case 'coal': e.vx = -0.5 * spd; break;
      case 'frog': e.vx = -0.5 * spd; break;
      case 'frogw': e.k = 'frog'; e.wing = true; e.vx = -0.55 * spd; break;
      case 'carp': e.h = 24; e.jx = s.jx; e.jt = s.jt; e.ph = 0; e.t = 40; e.behind = true; break;
      case 'launcher': e.w = 16; e.t = 70; break;
      case 'firebar': e.cx = s.x + 8; e.cy = s.y + 8; e.n = s.n; e.dir = s.dir; e.ang = s.dir > 0 ? 0 : Math.PI; break;
      case 'nian': e.w = 28; e.h = 30; e.y = s.y + 2; e.home = s.x; e.vx = -0.45; e.hp = 5; e.fireT = 90; e.jumpT = 120; e.face = -1; e.roar = 0; break;
      case 'lift': e.w = s.w; e.h = 8; e.ax = s.ax; e.a0 = s.a0; e.a1 = s.a1; e.v = 0.6; e.dx = 0; e.dy = 0; break;
      default: break;
    }
    S.ents.push(e);
  }

  /* ---------- 实体逻辑 ---------- */
  function deadFall(e) {
    e.vy += 0.3;
    e.x += e.vx;
    e.y += e.vy;
    if (e.y > 270) e.rm = true;
  }
  function walker(e) {
    if (e.dead) return deadFall(e);
    move(e, 0.35);
    if (e.hitW) e.vx = -e.vx;
    if (e.wing && e.og) e.vy = -3.3;
    if (e.y > 260) e.rm = true;
  }
  function emerge(e) {
    if (e.em > 0) {
      e.y -= 0.5;
      e.em -= 0.5;
      if (e.em <= 0) { e.behind = false; return false; }
      return true;
    }
    return false;
  }
  var U = {
    coal: walker,
    frog: walker,
    flat: function (e) { if (--e.t <= 0) e.rm = true; },
    shell: function (e) {
      if (e.dead) return deadFall(e);
      if (e.grace > 0) e.grace--;
      if (e.wob > 0) e.wob--;
      move(e, 0.35);
      if (e.vx === 0) {
        e.t++;
        if (e.t > 420) { e.k = 'frog'; e.t = 0; e.vx = (S.p.x < e.x ? -0.5 : 0.5) * S.spd; }
      } else {
        if (e.hitW) { e.vx = -e.vx; if (onScreen(e)) SND.fx('bump'); }
        for (var i = 0; i < S.ents.length; i++) {
          var o = S.ents[i];
          if (o === e || o.rm || o.dead) continue;
          if ((o.k === 'coal' || o.k === 'frog' || o.k === 'shell' || o.k === 'rocket') && ov(e, o)) {
            kill(o, e.x + 8);
            chain(SHELL, e.kc || 0, o.x, o.y);
            e.kc = (e.kc || 0) + 1;
            SND.fx('kick');
          }
        }
      }
      if (e.y > 260) e.rm = true;
    },
    carp: function (e) {
      if (e.dead) return deadFall(e);
      var hid = e.jt * 16, out = hid - 24, p = S.p;
      e.t--;
      if (e.ph === 0) {
        e.y = hid;
        if (e.t <= 0) {
          var near = Math.abs(p.x + p.w / 2 - (e.jx * 16 + 16)) < 30;
          if (near) e.t = 20;
          else e.ph = 1;
        }
      } else if (e.ph === 1) {
        e.y -= 0.8;
        if (e.y <= out) { e.y = out; e.ph = 2; e.t = 60; }
      } else if (e.ph === 2) {
        if (e.t <= 0) e.ph = 3;
      } else {
        e.y += 0.8;
        if (e.y >= hid) { e.y = hid; e.ph = 0; e.t = 80; }
      }
    },
    launcher: function (e) {
      if (--e.t > 0) return;
      e.t = 190 + Math.floor(Math.random() * 80);
      var p = S.p, dx = p.x + p.w / 2 - (e.x + 8);
      if (Math.abs(dx) > 30 && e.x > S.cam - 8 && e.x < S.cam + W + 8) {
        var d = dx < 0 ? -1 : 1;
        S.ents.push({ k: 'rocket', x: e.x + 1, y: e.y + 3, w: 14, h: 10, vx: d * 1.3 * S.spd, vy: 0, t: 0, behind: true, dead: false });
        SND.fx('launch');
      }
    },
    rocket: function (e) {
      if (e.dead) return deadFall(e);
      e.x += e.vx;
      if (++e.t > 14) e.behind = false;
      if (e.x < S.cam - 40 || e.x > S.cam + W + 40) e.rm = true;
    },
    firebar: function (e) { e.ang += 0.034 * e.dir * S.spd; },
    nian: function (e) {
      if (e.dead) return deadFall(e);
      if (e.flee) {
        e.x += e.vx; e.vy += 0.25; e.y += e.vy;
        if (e.y > 280 || e.x < S.cam - 80) e.rm = true;
        return;
      }
      if (e.hurtT > 0) e.hurtT--;
      if (S.boss) return;
      e.t++;
      move(e, 0.3);
      if (e.x < e.home - 56) e.vx = 0.45;
      if (e.x > e.home + 8) e.vx = -0.45;
      if (e.hitW) e.vx = -e.vx;
      e.face = S.p.x < e.x ? -1 : 1;
      if (e.og && --e.jumpT <= 0) { e.vy = -3.6; e.jumpT = 100 + Math.floor(Math.random() * 90); }
      if (e.roar > 0) e.roar--;
      if (--e.fireT <= 0) {
        e.fireT = 130 + Math.floor(Math.random() * 70);
        if (onScreen(e)) {
          e.roar = 26;
          var lanes = [11 * 16 - 10, 11 * 16 - 26, S.p.y + S.p.h / 2 - 4];
          S.ents.push({ k: 'nfire', x: e.x - 20, y: e.y + 8, w: 20, h: 8, vx: -1.5 * S.spd, vy: 0, ty: lanes[Math.floor(Math.random() * 3)], t: 0 });
          SND.fx('nfire');
        }
      }
    },
    nfire: function (e) {
      e.x += e.vx;
      if (e.y < e.ty - 0.5) e.y += 0.5;
      else if (e.y > e.ty + 0.5) e.y -= 0.5;
      if (e.x < S.cam - 40) e.rm = true;
    },
    lift: function () { /* 在 updLifts 中更新 */ },
    vine: function (e) {
      if (e.top > e.maxTop) e.top -= 1;
      e.y = e.top;
      e.h = e.base - e.top;
    },
    bun: function (e) {
      if (emerge(e)) return;
      if (!e.vx && !e.started) { e.vx = 1; e.started = true; }
      move(e, 0.3);
      if (e.hitW) e.vx = -e.vx;
      if (e.y > 260) e.rm = true;
    },
    candy: function (e) {
      if (emerge(e)) return;
      if (!e.vx && !e.started) { e.vx = 1.2; e.started = true; }
      move(e, 0.3);
      if (e.hitW) e.vx = -e.vx;
      if (e.y > 260) e.rm = true;
    },
    cracker: function (e) { emerge(e); },
    pin: function (e) {
      if (emerge(e)) return;
      if (!e.started) { e.vx = 1.2; e.vy = -3; e.started = true; }
      move(e, 0.25);
      if (e.hitW) e.vx = -e.vx;
      if (e.og) e.vy = -4;
      if (e.y > 260) e.rm = true;
    },
    snap: function (e) {
      e.t++;
      e.vy = Math.min(e.vy + 0.35, 4);
      e.x += e.vx;
      if (colX(e)) { boomSnap(e); return; }
      e.y += e.vy;
      var r = colY(e);
      if (r === 1) e.vy = -2.6;
      else if (r === -1) e.vy = 1;
      if (e.x < S.cam - 16 || e.x > S.cam + W + 16 || e.y > 250) e.rm = true;
    }
  };
  function boomSnap(e) {
    e.rm = true;
    sparks(e.x + 4, e.y + 4, 8, ['#ffffff', '#ffd447', '#e0282e']);
    SND.fx('pop');
  }
  function updLifts() {
    S.ents.forEach(function (e) {
      if (e.k !== 'lift') return;
      var ox = e.x, oy = e.y;
      if (e.ax === 'x') { e.x += e.v; if (e.x < e.a0 || e.x > e.a1) e.v = -e.v; }
      else { e.y += e.v; if (e.y < e.a0 || e.y > e.a1) e.v = -e.v; }
      e.dx = e.x - ox;
      e.dy = e.y - oy;
    });
  }
  function updEnts() {
    var list = S.ents;
    for (var i = 0; i < list.length; i++) {
      var e = list[i];
      if (e.rm || e.k === 'lift') continue;
      var fn = U[e.k];
      if (fn) fn(e);
    }
    /* 同类敌人相撞就各自掉头 */
    for (i = 0; i < list.length; i++) {
      var a = list[i];
      if (a.rm || a.dead || (a.k !== 'coal' && a.k !== 'frog')) continue;
      for (var j = i + 1; j < list.length; j++) {
        var b = list[j];
        if (b.rm || b.dead || (b.k !== 'coal' && b.k !== 'frog')) continue;
        if (ov(a, b)) {
          var l = a.x < b.x ? a : b, r = l === a ? b : a;
          l.vx = -Math.abs(l.vx); r.vx = Math.abs(r.vx);
        }
      }
    }
  }
  function cull() {
    var cam = S.cam, p = S.p;
    S.ents = S.ents.filter(function (e) {
      if (e.rm) return false;
      if (e.k === 'lift' && p.lift === e) return true;
      var right = e.k === 'firebar' ? e.cx + e.n * 8 : e.x + (e.w || 16);
      if (right < cam - 64 && e.k !== 'vine') return false;
      return true;
    });
  }

  /* ---------- 碰撞结算 ---------- */
  function interact() {
    var p = S.p, pr = prect();
    for (var i = 0; i < S.ents.length; i++) {
      var e = S.ents[i];
      if (e.rm || e.dead) continue;
      var k = e.k;
      if (k === 'bun' || k === 'candy' || k === 'cracker' || k === 'pin') { if (e.em <= 6 && ov(pr, e)) pickup(e); }
      else if (k === 'coal' || k === 'frog' || k === 'shell' || k === 'rocket' || k === 'carp' || k === 'nian' || k === 'nfire') enemyTouch(e, pr);
      else if (k === 'firebar') {
        for (var b = 0; b < e.n; b++) {
          var bx = e.cx + Math.cos(e.ang) * b * 8 - 3, by = e.cy + Math.sin(e.ang) * b * 8 - 3;
          if (ov(pr, { x: bx, y: by, w: 6, h: 6 })) { if (p.star <= 0) hurt(); break; }
        }
      }
      if (S.p.mode !== 'n' && S.p.mode !== 'climb') return;
    }
    /* 摔炮命中 */
    S.ents.forEach(function (s) {
      if (s.k !== 'snap' || s.rm) return;
      for (var j = 0; j < S.ents.length; j++) {
        var e = S.ents[j];
        if (e.rm || e.dead) continue;
        if (e.k === 'carp' && e.y > e.jt * 16 - 4) continue;
        if ((e.k === 'coal' || e.k === 'frog' || e.k === 'shell' || e.k === 'rocket' || e.k === 'carp') && ov(s, e)) {
          kill(e, s.x); addScore(200, e.x, e.y); boomSnap(s); return;
        }
        if (e.k === 'nian' && ov(s, e)) {
          boomSnap(s);
          e.hp--; e.hurtT = 12; SND.fx('hit');
          if (e.hp <= 0) { kill(e, s.x); addScore(5000, e.x, e.y); SND.fx('roar'); }
          return;
        }
      }
    });
    /* 铜钱 */
    var x0 = Math.floor(pr.x / 16), x1 = Math.floor((pr.x + pr.w - 1) / 16), y0 = Math.floor(p.y / 16), y1 = Math.floor((p.y + p.h - 1) / 16);
    for (var ty = y0; ty <= y1; ty++) for (var tx = x0; tx <= x1; tx++) {
      if (tAt(tx, ty) === T.CN) { setT(tx, ty, 0); addCoin(); addScore(200); SND.fx('coin'); }
    }
  }
  function enemyTouch(e, pr) {
    var p = S.p;
    if (e.k === 'carp' && e.y > e.jt * 16 - 4) return;
    var box = e;
    if (e.k === 'carp') box = { x: e.x + 2, y: e.y, w: 12, h: e.jt * 16 - e.y };
    if (!ov(pr, box)) return;
    if (p.star > 0) {
      if (e.k === 'nian' || e.k === 'nfire') return;
      kill(e);
      chain(STOMP, p.schain || 0, e.x, e.y);
      p.schain = (p.schain || 0) + 1;
      SND.fx('kick');
      return;
    }
    var stompable = e.k === 'coal' || e.k === 'frog' || e.k === 'shell' || e.k === 'rocket';
    if (stompable && p.vy > 0 && p.y + p.h - e.y <= 8 + p.vy) { stomp(e); return; }
    if (e.k === 'shell' && e.vx === 0) { if (!e.grace) kickShell(e, false); return; }
    if (e.k === 'shell' && e.grace > 0) return;
    hurt();
  }
  function stomp(e) {
    var p = S.p;
    p.y = e.y - p.h;
    p.vy = I.a ? -4.3 : -3.2;
    chain(STOMP, p.chain, e.x, e.y - 8);
    p.chain++;
    SND.fx('stomp');
    if (e.k === 'coal') { e.k = 'flat'; e.t = 30; e.vx = 0; }
    else if (e.k === 'frog') {
      if (e.wing) { e.wing = false; e.vy = 0; }
      else { e.k = 'shell'; e.vx = 0; e.t = 0; e.grace = 8; }
    } else if (e.k === 'shell') {
      if (e.vx !== 0) { e.vx = 0; e.t = 0; e.grace = 8; }
      else kickShell(e, true);
    } else if (e.k === 'rocket') { e.dead = true; e.vx = 0; e.vy = 0.5; }
  }
  function kickShell(e, byStomp) {
    var p = S.p, d = p.x + p.w / 2 < e.x + 8 ? 1 : -1;
    var tx = d > 0 ? Math.floor((e.x + 16 + 3) / 16) : Math.floor((e.x - 3) / 16), ty = Math.floor((e.y + 8) / 16);
    if (solid(tx, ty)) {
      /* 青蛙壳卡在墙边：只弹不走（刷命秘技） */
      if (d > 0) e.x = tx * 16 - 16; else e.x = (tx + 1) * 16;
      e.t = 0; e.wob = 10; e.grace = 10;
      SND.fx('boing');
      return;
    }
    e.vx = d * 3.2 * Math.min(S.spd, 1.15);
    e.grace = 14;
    e.kc = 0;
    SND.fx('kick');
    if (!byStomp) addScore(400, e.x, e.y);
  }
  function hurt() {
    var p = S.p;
    if (p.inv > 0 || p.star > 0 || p.mode !== 'n' && p.mode !== 'climb') return;
    if (p.pw > 0) {
      setPow(0);
      p.inv = 120;
      S.frz = 40;
      S.frzKind = 'shrink';
      SND.fx('shrink');
      feel('medium');
    } else die();
  }
  function pickup(e) {
    var p = S.p;
    e.rm = true;
    feel('light');
    if (e.k === 'bun') {
      if (p.pw === 0) { setPow(1); S.frz = 40; S.frzKind = 'grow'; }
      SND.fx('power');
      addScore(1000, e.x, e.y);
    } else if (e.k === 'cracker') {
      if (p.pw === 0) { setPow(1); S.frz = 40; S.frzKind = 'grow'; }
      else if (p.pw === 1) { setPow(2); S.frz = 30; S.frzKind = 'fire'; }
      SND.fx('power');
      addScore(1000, e.x, e.y);
    } else if (e.k === 'pin') {
      p.star = 660;
      p.schain = 0;
      playMusic('star');
      addScore(1000, e.x, e.y);
    } else if (e.k === 'candy') oneUp(e.x, e.y);
  }

  /* ---------- 死亡与流程 ---------- */
  function die() {
    var p = S.p;
    if (p.mode === 'dead') return;
    p.fell = p.y > H;
    p.mode = 'dead';
    p.t = p.fell ? 40 : 0;
    p.vx = 0;
    p.vy = 0;
    p.star = 0;
    p.inv = 0;
    if (p.pw) { p.pw = 0; p.y += 14; p.h = 14; }
    SND.stop();
    SND.play('die');
    feel('heavy');
  }
  function updDead() {
    var p = S.p;
    p.t++;
    if (!p.fell) {
      if (p.t === 30) p.vy = -4.6;
      if (p.t > 30) { p.vy += 0.25; p.y += p.vy; }
    }
    if (p.t > 200) afterDeath();
  }
  function afterDeath() {
    var P0 = pl(), M = S.L.areas.main;
    P0.pw = 0;
    if (M.mid && S.p.maxX >= M.mid * 16) P0.mid = true;
    P0.lives--;
    if (P0.lives <= 0) {
      P0.over = true;
      S.cont = { lvl: P0.lvl, loop: P0.loop };
      updateHi();
      setState('over');
      SND.play('over');
      return;
    }
    nextTurn();
  }
  function nextTurn() {
    if (S.two) {
      var o = 1 - S.cur;
      if (!S.players[o].over) S.cur = o;
    }
    if (pl().over) { toTitle(); return; }
    setState('lives');
  }
  function updateHi() {
    var best = save.hi;
    S.players.forEach(function (q) { if (q.score > best) best = q.score; });
    if (best !== save.hi) { save.hi = best; doSave(); }
  }
  function doSave() { if (G.onSave) G.onSave(save); }
  function feel(kind) { if (G.onFeel) G.onFeel(kind); }
  function playMusic(name) {
    S.music = name;
    SND.play(name, { tempo: S.hurry ? 1.35 : 1 });
  }
  G.playMusic = playMusic;

  function startLevel() {
    var P0 = pl();
    S.spd = P0.loop > 0 ? 1.3 : 1;
    S.L = LV.build(P0.lvl, P0.loop);
    S.A = S.L.areas.main;
    S.ents = []; S.parts = []; S.bumps = [];
    S.frz = 0; S.paused = false; S.hurry = false; S.msg = null; S.boss = false; S.warpShown = false;
    S.fw = 0; S.fwT = 0; S.fwInit = false; S.endWait = 0; S.poleFire = 0;
    var A = S.A, tx = P0.mid && A.mid ? A.mid : 2;
    S.p = newP(tx * 16 + 2, A.floorY(tx) - (P0.pw ? 28 : 14), P0.pw);
    S.cam = Math.max(0, Math.min(S.p.x - 64, A.w * 16 - W));
    /* 出生保护：出生点附近 5 格内的敌人不出现 */
    for (var i = 0; i < A.sp.length; i++) {
      var k = A.sp[i].k;
      if ((k === 'coal' || k === 'frog' || k === 'frogw') && Math.abs(A.sp[i].x - S.p.x) < 80) A.spawned[i] = 1;
    }
    S.timer = LV.time[P0.lvl];
    S.tsub = 0;
    setState('play');
    playMusic(A.music);
  }
  function findJar(area, id) {
    for (var i = 0; i < area.jars.length; i++) if (area.jars[i].id === id) return area.jars[i];
    return area.jars[0];
  }
  function gotoArea(id, how) {
    var p = S.p, A = (S.A = S.L.areas[id]);
    S.ents = []; S.parts = []; S.bumps = [];
    p.vx = 0; p.vy = 0; p.lift = null; p.mode = 'n'; p.vine = null; p.duck = false;
    if (how.jar) {
      var j = findJar(A, how.jar);
      p.x = j.x * 16 + 16 - p.w / 2;
      p.y = j.top * 16;
      p.jarTop = j.top * 16;
      p.mode = 'pipeOut';
      SND.fx('jar');
    } else if (how.drop) {
      p.x = how.x * 16 + 2;
      p.y = -p.h;
    } else if (how.fall) {
      p.x = how.x * 16;
      p.y = -p.h - 8;
    } else if (how.climb) {
      var v = { k: 'vine', x: 3 * 16 + 4, w: 8, base: 262, top: 6 * 16, y: 96, h: 166, maxTop: 6 * 16 };
      S.ents.push(v);
      p.x = v.x - p.w + 3;
      p.y = 244;
      p.dir = 1;
      p.mode = 'vineUp';
      p.vine = v;
    }
    S.cam = Math.max(0, Math.min(p.x - 80, A.w * 16 - W));
    if (p.star <= 0 && S.music !== A.music) playMusic(A.music);
  }
  function enterJar(j) {
    var p = S.p;
    p.mode = 'pipeIn';
    p.t = 0;
    p.vx = 0;
    p.jar = j;
    SND.fx('jar');
  }
  function pipeDone() {
    var p = S.p, to = p.jar.to, P0 = pl();
    if (to.level !== undefined) {
      P0.lvl = to.level; P0.mid = false; P0.pw = p.pw;
      setState('lives');
      SND.stop();
      return;
    }
    if (to.jar) gotoArea(to.area, { jar: to.jar });
    else {
      var A = S.L.areas[to.area];
      gotoArea(to.area, A.entry || { drop: true, x: 2 });
    }
  }

  function checks() {
    var p = S.p, A = S.A;
    if (p.y > H + 8) {
      /* 天上金币区掉下去会回到主关卡，不算死 */
      if (A.exitRight && A.id !== 'main') gotoArea(A.exitRight.area, { fall: true, x: A.exitRight.x });
      else die();
      return;
    }
    if (p.y + p.h > 14 * 16 + 2 && tAt(Math.floor((p.x + p.w / 2) / 16), 14) === T.FI) { die(); return; }
    if (A.id === 'main' && p.x > p.maxX) p.maxX = p.x;
    if (I.d && p.og) {
      for (var i = 0; i < A.jars.length; i++) {
        var j = A.jars[i];
        if (!j.to) continue;
        if (Math.abs(p.y + p.h - j.top * 16) < 1 && p.x >= j.x * 16 + 1 && p.x + p.w <= j.x * 16 + 31) { enterJar(j); return; }
      }
    }
    if (p.climbCool <= 0) {
      for (var k = 0; k < S.ents.length; k++) {
        var v = S.ents[k];
        if (v.k !== 'vine' || v.base - v.top < 20) continue;
        if (p.x + p.w > v.x && p.x < v.x + v.w && p.y < v.base && p.y + p.h > v.top + 4 && (I.u || !p.og)) {
          p.mode = 'climb'; p.vine = v; p.vx = 0; p.vy = 0;
          if (p.x + p.w / 2 < v.x + 4) { p.x = v.x - p.w + 3; p.dir = 1; } else { p.x = v.x + v.w - 3; p.dir = -1; }
          return;
        }
      }
    }
    if (A.pole) {
      var px = A.pole.x * 16 + 8;
      if (p.x + p.w >= px - 3 && p.x <= px + 3 && p.y + p.h <= 12 * 16 + 1) { grabPole(); return; }
    }
    /* 碰到引信或越过引信所在的那条线都算点燃，避免跳过去卡关 */
    if (A.fuse && (ov(p, { x: A.fuse.x * 16 + 2, y: A.fuse.y * 16, w: 12, h: 16 }) || p.x + p.w / 2 > A.fuse.x * 16 + 8)) { startFuse(); return; }
    if (A.exitRight && p.x > A.w * 16 - 20) { gotoArea(A.exitRight.area, { fall: true, x: A.exitRight.x }); return; }
    if (A.warp && !S.warpShown && p.x > A.warp.x * 16) S.warpShown = true;
  }
  function updClimb() {
    var p = S.p, v = p.vine;
    if (!v) { p.mode = 'n'; return; }
    p.vx = 0; p.vy = 0;
    if (I.u) { p.y -= 1; p.an += 0.12; }
    else if (I.d) { p.y += 1; p.an += 0.12; }
    var minY = v.top + 2 - p.h;
    if (S.A.id === 'main' && S.L.vineTo && v.top <= -40) minY = -p.h - 8;
    if (p.y < minY) p.y = minY;
    if (p.y + p.h > H) p.y = H - p.h;
    if (S.A.id === 'main' && S.L.vineTo && p.y + p.h < 0) { gotoArea(S.L.vineTo, { climb: true }); return; }
    if (I.d) {
      var y0 = p.y;
      p.vy = 1;
      if (colY(p) === 1) { p.mode = 'n'; p.og = true; p.vy = 0; p.climbCool = 12; return; }
      p.y = y0; p.vy = 0;
    }
    if (PR.r && p.dir === 1) { p.x = v.x + v.w - 3; p.dir = -1; }
    else if (PR.l && p.dir === -1) { p.x = v.x - p.w + 3; p.dir = 1; }
    if (PR.a) {
      p.mode = 'n';
      p.vy = -3.6;
      p.vx = I.l ? -1.5 : I.r ? 1.5 : -p.dir * 1.2;
      if (p.vx) p.dir = p.vx > 0 ? 1 : -1;
      p.climbCool = 20;
      p.vine = null;
      SND.fx('jump');
    }
  }
  function grabPole() {
    var p = S.p, A = S.A, feet = p.y + p.h;
    p.mode = 'pole'; p.t = 0; p.vx = 0; p.vy = 0; p.star = 0; p.duck = false;
    var pts = feet < 72 ? 5000 : feet < 104 ? 2000 : feet < 136 ? 800 : feet < 168 ? 400 : 100;
    addScore(pts, A.pole.x * 16 + 14, p.y);
    S.poleDigit = S.timer % 10;
    S.poleFire = 0;
    p.x = A.pole.x * 16 + 8 - p.w + 1;
    p.dir = 1;
    SND.stop();
    SND.fx('fuse');
  }
  function walkAuto(p, sp) {
    p.vx = sp;
    p.vy = Math.min(p.vy + 0.42, 4.5);
    p.x += p.vx;
    if (colX(p)) p.vx = 0;
    p.y += p.vy;
    var r = colY(p);
    p.og = r === 1;
    if (r) p.vy = 0;
    p.an += Math.abs(sp) * 0.13;
  }
  function startFuse() {
    var p = S.p;
    p.mode = 'fuse'; p.t = 0; p.vx = 0; p.star = 0;
    S.boss = true;
    SND.stop();
    SND.fx('fuse');
  }
  function nianEnt() {
    for (var i = 0; i < S.ents.length; i++) if (S.ents[i].k === 'nian' && !S.ents[i].rm) return S.ents[i];
    return null;
  }
  function finishCastle() {
    var P0 = pl();
    P0.pw = S.p.pw; P0.mid = false;
    if (P0.loop === 0) { P0.loop = 1; P0.lvl = 0; S.msg = null; setState('lives'); }
    else {
      save.cleared = true;
      updateHi();
      doSave();
      S.msg = null;
      setState('ending');
      playMusic('ending');
    }
  }
  function nextLevel() {
    var P0 = pl();
    P0.pw = S.p.pw;
    P0.mid = false;
    P0.lvl++;
    setState('lives');
  }

  function updPlayer() {
    var p = S.p, A = S.A;
    switch (p.mode) {
      case 'n': updP(); checks(); break;
      case 'climb': updClimb(); break;
      case 'vineUp':
        p.y -= 0.8; p.an += 0.08;
        if (p.y + p.h <= 10 * 16) p.mode = 'climb';
        break;
      case 'pipeIn':
        p.y += 0.75; p.t++;
        if (p.t >= 42) pipeDone();
        break;
      case 'pipeOut':
        p.y -= 0.75;
        if (p.y + p.h <= p.jarTop) { p.y = p.jarTop - p.h; p.mode = 'n'; p.og = true; }
        break;
      case 'dead': updDead(); break;
      case 'pole':
        p.t++;
        if (p.y + p.h < 12 * 16) p.y = Math.min(p.y + 2, 12 * 16 - p.h);
        S.poleFire = Math.min(140, S.poleFire + 1.6);
        if (p.t % 5 === 0 && S.poleFire < 140) {
          sparks(A.pole.x * 16 + 4, 188 - S.poleFire, 4, ['#ffd447', '#e0282e', '#ffffff']);
          SND.fx('crack');
        }
        if (p.t === 72) { p.x = A.pole.x * 16 + 8; p.dir = -1; }
        if (p.t === 96) { p.mode = 'walkOut'; p.dir = 1; SND.play('clear'); S.music = 'clear'; }
        break;
      case 'walkOut':
        walkAuto(p, 1.1);
        if (p.x + p.w / 2 >= A.gate.x * 16 + 48) { p.hide = true; p.mode = 'tally'; p.t = 0; }
        break;
      case 'tally':
        p.t++;
        if (p.t > 50 && S.timer > 0) {
          var n = Math.min(S.timer, 2);
          S.timer -= n;
          addScore(50 * n);
          if (p.t % 3 === 0) SND.fx('tick');
        } else if (S.timer <= 0) {
          if (!S.fwInit) { S.fwInit = true; S.fw = S.poleDigit === 8 ? 6 : S.poleDigit === 6 ? 3 : 0; S.fwT = 20; S.endWait = 0; }
          if (S.fw > 0) {
            if (--S.fwT <= 0) {
              firework(A.gate.x * 16 + rnd(0, 96), rnd(40, 100));
              addScore(500);
              S.fw--;
              S.fwT = 36;
            }
          } else if (++S.endWait > 90) nextLevel();
        }
        break;
      case 'fuse':
        p.t++;
        if (!p.og) walkAuto(p, 0);
        if (p.t < 110 && p.t % 4 === 0) {
          var bx = A.fuse.x * 16 - (p.t / 110) * (14 * 16);
          sparks(bx, 11 * 16 - 2, 5, ['#ffd447', '#e0282e', '#ffffff']);
          if (p.t % 8 === 0) SND.fx('crack');
        }
        var nn = nianEnt();
        if (nn && !nn.dead) {
          if (p.t === 24) nn.scared = true;
          if (p.t === 110) { nn.flee = true; nn.vx = -2.6; nn.vy = -4; SND.fx('roar'); }
        }
        if (p.t === 170) { SND.play('castle'); S.music = 'castle'; p.mode = 'auto'; }
        break;
      case 'auto':
        walkAuto(p, 1);
        if (p.x >= A.npc.x * 16 - 26) {
          p.vx = 0; p.mode = 'talk'; p.t = 0; p.dir = 1;
          S.msg = pl().loop === 0
            ? ['喵～谢谢小虎赶跑了年兽！', '可饺子不在这儿……', '年兽把它藏到更远的古庙去啦！']
            : ['小虎真棒！', '饺子全都找回来啦！', '快回家吃年夜饭喽！'];
        }
        break;
      case 'talk':
        p.t++;
        if ((p.t > 90 && (PR.a || PR.st)) || p.t > 600) finishCastle();
        break;
      default: break;
    }
  }

  function tickTimer() {
    if (++S.tsub < 24) return;
    S.tsub = 0;
    S.timer--;
    if (S.timer === 100 && !S.hurry) {
      S.hurry = true;
      SND.play('hurry', { onEnd: function () { if (S.st === 'play' && S.p.mode !== 'dead') playMusic(S.p.star > 0 ? 'star' : S.A.music); } });
      S.music = 'hurry';
    }
    if (S.timer <= 0) { S.timer = 0; die(); }
  }

  function updPlay() {
    var p = S.p;
    if (PR.st && (p.mode === 'n' || p.mode === 'climb') && S.frz <= 0) {
      S.paused = !S.paused;
      SND.fx('pause');
      if (S.paused) SND.pause();
      else SND.resumeSong();
    }
    if (S.paused) return;
    if (S.frz > 0) { S.frz--; return; }
    if (p.mode === 'dead') { updDead(); updParts(); return; }
    updLifts();
    updPlayer();
    if (S.st !== 'play') return;
    spawn();
    updEnts();
    if (p.mode === 'n' || p.mode === 'climb') interact();
    var t = p.x + p.w / 2 - 112;
    if (t > S.cam) S.cam = t;
    S.cam = Math.max(0, Math.min(S.cam, S.A.w * 16 - W));
    if (p.mode === 'n' || p.mode === 'climb') tickTimer();
    if (p.inv > 0) p.inv--;
    if (p.star > 0 && --p.star === 0 && p.mode !== 'dead') playMusic(S.A.music);
    updParts();
    cull();
  }
  function updParts() {
    S.parts = S.parts.filter(function (q) {
      q.t++;
      if (q.k === 'score') { q.y -= 0.8; return q.t < 40; }
      if (q.k === 'coin') {
        q.y += q.vy; q.vy += 0.3;
        if (q.t === 30) { pop(200, q.x, q.y); return false; }
        return true;
      }
      if (q.k === 'deb') { q.x += q.vx; q.y += q.vy; q.vy += 0.3; return q.y < 260; }
      if (q.k === 'spark' || q.k === 'fw') { q.x += q.vx; q.y += q.vy; q.vy += q.k === 'fw' ? 0.03 : 0.08; q.vx *= 0.97; return q.t < q.life; }
      return false;
    });
    S.bumps = S.bumps.filter(function (b) { b.t++; return b.t < 10; });
  }

  /* ---------- 状态机 ---------- */
  function mkPl(name, pal, lvl, loop) { return { name: name, pal: pal, lives: 3, score: 0, coins: 0, lvl: lvl, loop: loop, mid: false, pw: 0, over: false }; }
  function newGame(isTwo, lvl, loop, isCont) {
    S.two = isTwo;
    S.players = [mkPl('小虎', 'p1', lvl, loop)];
    if (isTwo) S.players.push(mkPl('小妹', 'p2', lvl, loop));
    S.cur = 0;
    if (!isCont && lvl === 0 && loop === 0) setState('story');
    else setState('lives');
  }
  function toTitle() {
    SND.stop();
    S.music = null;
    S.titleL = LV.build(0, 0);
    S.paused = false;
    setState('title');
  }
  G.toTitle = toTitle;

  G.anyKey = function () { return PR.a || PR.b || PR.st || PR.se || PR.l || PR.r || PR.u || PR.d; };
  G.step = function (inp) {
    for (var i = 0; i < KEYS.length; i++) {
      var k = KEYS[i];
      PR[k] = !!inp[k] && !prev[k];
      prev[k] = !!inp[k];
      I[k] = !!inp[k];
    }
    var tap = !!G.tapped;
    G.tapped = false;
    S.anim++;
    S.stT++;
    switch (S.st) {
      case 'boot':
        if (tap || (S.stT > 20 && G.anyKey())) { SND.fx('blow'); setState('poweron'); save.boot = 1; doSave(); }
        break;
      case 'poweron':
        if (S.stT === 8) SND.fx('boot');
        if (S.stT > 70) {
          var q = S.pending;
          S.pending = null;
          if (q) newGame(q[0], q[1], q[2], q[3]);
          else toTitle();
        }
        break;
      case 'title':
        if (PR.se || PR.u || PR.d) { S.menu = 1 - S.menu; SND.fx('select'); }
        if (PR.b && save.cleared) { S.startLvl = (S.startLvl + 1) % 4; SND.fx('select'); }
        if (PR.st || (tap && S.stT > 20)) {
          SND.fx('select');
          var args = I.a && S.cont ? [S.menu === 1, S.cont.lvl, S.cont.loop, true] : [S.menu === 1, save.cleared ? S.startLvl : 0, 0, false];
          /* 第一次开玩：先来一下“画面花了，吹吹卡带” */
          if (!save.boot) { S.pending = args; setState('boot'); }
          else newGame(args[0], args[1], args[2], args[3]);
        }
        break;
      case 'story':
        if (S.stT > 420 || (S.stT > 40 && (PR.st || PR.a))) setState('lives');
        break;
      case 'lives':
        if (S.stT === 1) SND.stop();
        if (S.stT > 150) startLevel();
        break;
      case 'play':
        updPlay();
        break;
      case 'over':
        if (S.two && !S.players[1 - S.cur].over) {
          if (S.stT > 260) { S.cur = 1 - S.cur; setState('lives'); }
        } else if ((S.stT > 120 && (PR.st || PR.a)) || S.stT > 1800) toTitle();
        break;
      case 'ending':
        if (S.stT % 40 === 0) firework(rnd(30, 226), rnd(30, 90));
        updParts();
        if (S.stT > 240 && PR.st) toTitle();
        break;
      default: break;
    }
  };
  G.init = function (data) {
    if (data) for (var k in data) if (Object.prototype.hasOwnProperty.call(save, k)) save[k] = data[k];
    toTitle();
  };
  G.onHide = function () {
    if (S.st === 'play' && !S.paused && S.p && (S.p.mode === 'n' || S.p.mode === 'climb') && S.frz <= 0) {
      S.paused = true;
      SND.pause();
    }
  };
  G.state = function () { return S.st; };
  G.isStatic = function () { return S.st === 'play' && S.paused; };
  /* 需要屏幕常亮的状态：正在玩的过程 */
  G.wantAwake = function () { return S.st === 'play' || S.st === 'lives' || S.st === 'story'; };
  G.shareInfo = function () {
    var P0 = pl();
    if (!P0) return null;
    if (S.st === 'ending') return { score: P0.score, done: true };
    if (S.st === 'over' && P0.score > 0) return { score: P0.score, done: false };
    return null;
  };
  G.debug = {
    warp: function (lvl, loop, pw) { newGame(false, lvl, loop || 0, true); S.players[0].pw = pw || 0; startLevel(); },
    S: S
  };
  /* =================== 渲染 =================== */
  var g = null, txt = [], vfc = typeof WeakMap === 'function' ? new WeakMap() : null;
  G.setCtx = function (ctx) { g = ctx; g.imageSmoothingEnabled = false; };
  function vf(c) {
    if (!vfc) return ART.vflip(c);
    var r = vfc.get(c);
    if (!r) { r = ART.vflip(c); vfc.set(c, r); }
    return r;
  }
  /* 高清文字：坐标用游戏像素，最后在大画布上绘制 */
  function ht(s, x, y, sz, col, al, o) {
    var t = { s: s, x: x, y: y, sz: sz, c: col || '#fff', al: al || 'center' };
    if (o) for (var k in o) t[k] = o[k];
    txt.push(t);
  }
  function pad(n, l) { n = String(Math.max(0, Math.floor(n))); while (n.length < l) n = '0' + n; return n; }

  function drawWorld(A, camx, ents, withP) {
    var th = ART.TH[A.theme], tiles = ART.tiles(A.theme), cx = Math.round(camx), anim = S.anim, i;
    g.fillStyle = th.bg;
    g.fillRect(0, 0, W, H);
    if (A.theme === 'dusk') g.drawImage(ART.sun(), 172, 136);
    var far = ART.far(A.theme);
    if (far) {
      var fx = -(Math.round(cx * 0.35) % 256), fy = A.theme === 'temple' ? 32 : 102;
      for (var k = fx; k < W; k += 256) g.drawImage(far, k, fy);
    }
    var D = A.dec;
    for (i = 0; i < D.length; i++) {
      var d = D[i];
      if (d.x > cx + W) break;
      var dx = d.x - cx, img;
      if (d.k === 'hbody') {
        if (d.x + d.w * 16 < cx) continue;
        for (var c = 0; c < d.w; c++) for (var r = 0; r < d.h; r++) g.drawImage(ART.hbody(r > 0 && r < 4 && (c * 7 + r * 3 + d.x / 16) % 4 === 1), dx + c * 16, d.y + r * 16);
        continue;
      }
      if (d.k === 'pillar') {
        img = ART.dec('pillar');
        for (var pr = 0; pr < d.h; pr++) g.drawImage(img, dx, d.y + pr * 16);
        continue;
      }
      img = ART.dec(d.k);
      if (!img || d.x + img.width < cx) continue;
      if (d.k === 'cloud' || d.k === 'tlantern') g.drawImage(img, dx, d.y);
      else g.drawImage(img, dx, d.y - img.height);
    }
    if (A.pole) drawPole(A, cx);
    if (ents) for (i = 0; i < ents.length; i++) if (ents[i].behind) drawEnt(ents[i], cx);
    if (withP && S.p && (S.p.mode === 'pipeIn' || S.p.mode === 'pipeOut')) drawPlayer(cx);
    var x0 = Math.max(0, Math.floor(cx / 16)), x1 = Math.min(A.w - 1, x0 + 16), fu = ART.fuFrames(), qf = [0, 0, 0, 1, 2, 1][(anim >> 3) % 6];
    for (var tx = x0; tx <= x1; tx++) {
      for (var ty = 0; ty < 15; ty++) {
        var t = A.t[ty * A.w + tx];
        if (!t || t === T.HI) continue;
        var px = tx * 16 - cx, py = ty * 16, im;
        for (var b = 0; b < S.bumps.length; b++) {
          var bb = S.bumps[b];
          if (bb.tx === tx && bb.ty === ty && S.A === A) py -= Math.round(Math.sin((bb.t / 10) * Math.PI) * 5);
        }
        if (t === T.QB) im = fu[qf];
        else if (t === T.CN) im = ART.spr('coin' + [0, 0, 1, 2, 3, 0][(anim >> 3) % 6]);
        else if (t === T.FI) im = ART.fire((anim >> 3) + tx);
        else if (t === T.FU) im = ART.fuse(anim >> 3);
        else im = tiles[t];
        if (im) g.drawImage(im, px, py);
      }
    }
    for (i = 0; i < A.jars.length; i++) {
      var j = A.jars[i];
      if (j.label) ART.text(g, j.label, j.x * 16 - cx + 16 - ART.textW(j.label) / 2, j.top * 16 - 12, '#ffd447', '#000');
    }
  }
  function drawPole(A, cx) {
    var x = A.pole.x * 16 + 7 - cx;
    if (x < -20 || x > W + 20) return;
    g.fillStyle = '#7cb342';
    g.fillRect(x, 40, 3, 152);
    g.fillStyle = '#4a7a22';
    for (var y = 46; y < 192; y += 12) g.fillRect(x, y, 3, 1);
    g.fillStyle = '#b6e07a';
    g.fillRect(x, 40, 1, 152);
    g.drawImage(ART.dec('tlantern'), x - 6, 20);
    var popped = 188 - S.poleFire;
    for (var cy = 56; cy < 188; cy += 6) {
      if (cy > popped) continue;
      g.fillStyle = (cy / 6) % 2 ? '#e0282e' : '#c3202e';
      g.fillRect(x - 5, cy, 3, 5);
      g.fillStyle = '#ffd447';
      g.fillRect(x - 5, cy + 2, 3, 1);
    }
    g.fillStyle = '#5a3a20';
    g.fillRect(x - 4, 54, 1, Math.max(0, Math.min(popped, 188) - 54));
  }
  function drawEnt(e, cx) {
    var x = Math.round(e.x - cx), y = Math.round(e.y), anim = S.anim, img = null, k = e.k;
    if (x < -48 || x > W + 48) { if (k !== 'firebar' && k !== 'vine' && k !== 'lift') return; }
    var cave = S.A && S.A.theme === 'cave';
    switch (k) {
      case 'coal': img = ART.spr((anim >> 3) & 1 ? 'coal2' : 'coal1', cave ? 'coalC' : 'coal'); break;
      case 'flat': img = ART.spr('coalF', cave ? 'coalC' : 'coal'); break;
      case 'frog':
        img = ART.spr((anim >> 3) & 1 ? 'frog2' : 'frog1', 'frog', e.vx > 0);
        if (e.wing && !e.dead) {
          var wi = ART.spr('wing', null, e.vx < 0);
          g.drawImage(wi, x + (e.vx > 0 ? 1 : 6), y - 5 + ((anim >> 2) & 1));
        }
        break;
      case 'shell':
        img = ART.spr('shell', e.vx && (anim >> 2) & 1 ? 'frogB' : 'frog', e.vx > 0);
        if (e.wob > 0) x += (e.wob & 2) ? 1 : -1;
        else if (e.vx === 0 && e.t > 330) x += (anim & 2) ? 1 : 0;
        break;
      case 'carp': img = ART.spr((anim >> 4) & 1 ? 'carp2' : 'carp1', 'carp'); break;
      case 'rocket': img = ART.spr('rk' + ((anim >> 2) & 1), null, e.vx > 0); y -= 3; break;
      case 'nian':
        if (e.hurtT > 0 && (anim & 2)) return;
        img = ART.spr('nian' + (e.scared ? 3 : e.roar > 0 ? 2 : (anim >> 4) & 1), null, e.face > 0 && !e.flee);
        x -= 4; y -= 4;
        if (e.scared && !e.flee) x += (anim & 2) ? 1 : -1;
        break;
      case 'nfire': img = ART.spr('nf' + ((anim >> 2) & 1)); y -= 1; break;
      case 'bun': case 'candy': img = ART.spr(k); break;
      case 'cracker': img = ART.spr('cracker' + (((anim >> 3) & 1) + 1)); break;
      case 'pin': img = ART.spr('pin' + ((anim >> 2) & 3)); break;
      case 'snap': img = ART.spr('snap' + ((anim >> 2) & 1)); break;
      case 'lift':
        g.fillStyle = '#5a3413'; g.fillRect(x, y, e.w, 8);
        g.fillStyle = '#c8a165'; g.fillRect(x + 1, y + 1, e.w - 2, 5);
        g.fillStyle = '#e8c98a'; g.fillRect(x + 1, y + 1, e.w - 2, 1);
        g.fillStyle = '#7a4a1e';
        for (var s = x + 7; s < x + e.w - 2; s += 8) g.fillRect(s, y + 1, 1, 5);
        return;
      case 'vine':
        var top = Math.round(e.top);
        g.fillStyle = '#3f9a4a'; g.fillRect(x + 2, top, 4, e.base - top);
        g.fillStyle = '#7fd36a'; g.fillRect(x + 2, top, 1, e.base - top);
        g.fillStyle = '#1f6a2a';
        for (var vy = top + 6; vy < e.base; vy += 10) {
          g.fillRect(x + 1, vy, 6, 1);
          g.fillStyle = '#5cc05a';
          if ((vy >> 3) & 1) g.fillRect(x + 6, vy - 3, 4, 2); else g.fillRect(x - 2, vy - 3, 4, 2);
          g.fillStyle = '#1f6a2a';
        }
        return;
      case 'firebar':
        var orb = ART.spr('orb');
        for (var n = 0; n < e.n; n++) g.drawImage(orb, Math.round(e.cx + Math.cos(e.ang) * n * 8 - 4 - cx), Math.round(e.cy + Math.sin(e.ang) * n * 8 - 4));
        return;
      default: return;
    }
    if (!img) return;
    if (e.dead && k !== 'rocket') img = vf(img);
    g.drawImage(img, x, y + (e.h - img.height > 0 && k !== 'carp' ? e.h - img.height : 0));
  }
  function playerFrame(p, big) {
    if (p.mode === 'dead') return 's_dead';
    if (p.mode === 'climb' || p.mode === 'vineUp' || p.mode === 'pole') return 'climb';
    var pre = big ? 'b_' : 's_';
    if (big && p.duck) return 'b_duck';
    if (p.mode === 'pipeIn' || p.mode === 'pipeOut' || p.mode === 'talk' || p.mode === 'fuse' || p.mode === 'tally') return pre + 'stand';
    if (!p.og && (p.mode === 'n')) return pre + 'jump';
    if (p.skid) return pre + 'skid';
    if (big && p.throwT > 0) return 'b_throw';
    if (Math.abs(p.vx) > 0.15) return pre + ['walk1', 'walk2', 'walk3'][Math.floor(p.an) % 3];
    return pre + 'stand';
  }
  function drawPlayer(cx) {
    var p = S.p, anim = S.anim;
    if (!p || p.hide) return;
    if (p.inv > 0 && (anim & 4) && p.mode !== 'dead' && S.frz <= 0) return;
    var big = p.pw > 0, P0 = pl(), base = P0 ? P0.pal : 'p1', pal = base + (p.pw === 2 ? 'f' : '');
    if (S.frz > 0 && S.frzKind === 'grow') big = ((S.frz >> 2) & 1) === 0;
    if (S.frz > 0 && S.frzKind === 'shrink') big = ((S.frz >> 2) & 1) === 1;
    if (S.frz > 0 && S.frzKind === 'fire') pal = (S.frz >> 2) & 1 ? base + 'f' : base;
    if (p.star > 0) pal = [pal, 's1', 's2', 's3'][(anim >> (p.star < 120 ? 3 : 1)) & 3];
    var fr = playerFrame(p, big);
    if (fr === 'climb') fr = (big ? 'b_' : 's_') + 'climb';
    var fl = p.dir < 0;
    if ((p.mode === 'climb' || p.mode === 'vineUp') && (Math.floor(p.an * 2) & 1)) fl = !fl;
    var img = ART.spr(fr, pal, fl);
    g.drawImage(img, Math.round(p.x - cx) - 2, Math.round(p.y + p.h) - img.height);
  }
  function drawParts(cx) {
    for (var i = 0; i < S.parts.length; i++) {
      var q = S.parts[i], x = Math.round(q.x - cx), y = Math.round(q.y);
      if (q.k === 'score') ART.text(g, q.s, x, y, '#fff', '#000');
      else if (q.k === 'coin') g.drawImage(ART.spr('coin' + ((q.t >> 2) % 4)), x, y);
      else if (q.k === 'deb') {
        var c = ART.TH[q.th].b;
        g.fillStyle = c[0]; g.fillRect(x, y, 6, 6);
        g.fillStyle = c[1]; g.fillRect(x, y + 5, 6, 1); g.fillRect(x + 5, y, 1, 6);
      } else if (q.k === 'spark' || q.k === 'fw') {
        if (q.k === 'fw' && q.t > q.life - 10 && (q.t & 1)) continue;
        g.fillStyle = q.c;
        g.fillRect(x, y, q.k === 'fw' ? 2 : 1, q.k === 'fw' ? 2 : 1);
      }
    }
  }
  function drawHUD() {
    var P0 = pl() || { score: 0, coins: 0, name: '小虎', lvl: 0, loop: 0 };
    var name = S.st === 'title' ? '小虎' : P0.name;
    ht(name, 20, 5, 7.5, '#fff', 'left', { sh: 1 });
    ART.text(g, pad(S.st === 'title' ? 0 : P0.score, 6), 20, 16, '#fff', '#000');
    g.drawImage(ART.spr('hcoin'), 92, 16);
    ART.text(g, 'x' + pad(S.st === 'title' ? 0 : P0.coins, 2), 102, 16, '#fff', '#000');
    ht('世界', 150, 5, 7.5, '#fff', 'left', { sh: 1 });
    ART.text(g, LV.names[S.st === 'title' ? 0 : P0.lvl] + (P0.loop && S.st !== 'title' ? '*' : ''), 150, 16, '#fff', '#000');
    ht('时间', 206, 5, 7.5, '#fff', 'left', { sh: 1 });
    if (S.st === 'play') ART.text(g, pad(S.timer, 3), 208, 16, S.timer <= 100 && (S.anim & 16) ? '#ffd447' : '#fff', '#000');
  }
  function panel(x, y, w, h) {
    g.fillStyle = '#ffd447'; g.fillRect(x - 2, y - 2, w + 4, h + 4);
    g.fillStyle = '#7d0f1f'; g.fillRect(x - 1, y - 1, w + 2, h + 2);
    g.fillStyle = '#b3202a'; g.fillRect(x, y, w, h);
  }

  function rTitle() {
    var A = S.titleL.areas.main;
    drawWorld(A, 0, null, false);
    g.drawImage(ART.spr('s_stand', 'p1'), 40, 192);
    g.drawImage(ART.spr('coal1', 'coal'), 196, 192);
    drawHUD();
    panel(30, 36, 196, 70);
    ht('铁头小虎', 128, 44, 30, '#ffd447', 'center', { stroke: '#5a0a16', sw: 4, sh: 1 });
    ht('除夕大冒险', 128, 84, 9, '#fff7ea', 'center', { sh: 1 });
    var my = [120, 136];
    ht('1 人游戏', 116, my[0], 9, '#fff', 'left', { sh: 1 });
    ht('2 人游戏', 116, my[1], 9, '#fff', 'left', { sh: 1 });
    g.drawImage(ART.spr('s_head', 'p1'), 96, my[S.menu] + 1);
    ht('最高分', 98, 158, 8, '#fff', 'left', { sh: 1 });
    ART.text(g, pad(save.hi, 6), 132, 159, '#fff', '#000');
    if ((S.anim >> 5) & 1) ht('按「开始」或点屏幕进入游戏', 128, 174, 8, '#ffd447', 'center', { sh: 1 });
    if (save.cleared) ht('已通关！按 B 选关：' + LV.names[S.startLvl], 128, 186, 7, '#fff7ea', 'center', { sh: 1 });
  }
  function rBoot() {
    var seed = (S.stT >> 2) * 9301 + 49297, tiles = ART.tiles('day');
    function rr() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    g.fillStyle = ['#000', '#1a1030', '#30100a'][(S.stT >> 3) % 3];
    g.fillRect(0, 0, W, H);
    var ids = [1, 2, 5, 7, 11, 12];
    for (var i = 0; i < 70; i++) {
      var tx = Math.floor(rr() * 16) * 16, ty = Math.floor(rr() * 15) * 16;
      var im = rr() < 0.3 ? ART.spr('coal1', 'coal') : rr() < 0.5 ? ART.fuFrames()[0] : tiles[ids[Math.floor(rr() * ids.length)]];
      g.drawImage(im, tx, ty);
    }
    for (i = 0; i < 12; i++) { g.fillStyle = ['#ff00aa', '#00ffcc', '#ffee00'][i % 3]; g.fillRect(0, Math.floor(rr() * 240), 256, 1); }
    g.fillStyle = 'rgba(0,0,0,0.72)';
    g.fillRect(0, 84, 256, 72);
    ht('画面花了？', 128, 92, 16, '#ffd447', 'center', { sh: 1 });
    ht('点一下屏幕，吹吹卡带！', 128, 120, 10, '#fff', 'center', { sh: 1 });
    ht('（小时候都这么干）', 128, 138, 7.5, '#d8d0c0', 'center');
  }
  function rPower() {
    var t = S.stT;
    g.fillStyle = '#000';
    g.fillRect(0, 0, W, H);
    if (t < 20) {
      var h = Math.max(2, 240 - t * 14);
      g.fillStyle = '#fff';
      g.fillRect(0, 120 - h / 2, 256, h);
    } else {
      ht('铁头小虎', 128, 100, 20, '#ffd447', 'center', { sh: 1 });
      ht('原创复古小游戏', 128, 130, 8, '#ccc', 'center');
    }
  }
  function rStory() {
    g.fillStyle = '#000';
    g.fillRect(0, 0, W, H);
    var lines = ['除夕夜，村里闯进一只年兽，', '把奶奶包的饺子全叼走了！', '', '戴上虎头帽，出发吧，小虎！'];
    var shown = Math.floor(S.stT / 4), n = 0;
    for (var i = 0; i < lines.length; i++) {
      var s = lines[i], vis = s.slice(0, Math.max(0, Math.min(s.length, shown - n)));
      n += s.length + 4;
      if (vis) ht(vis, 128, 70 + i * 20, 10, i === 3 ? '#ffd447' : '#fff', 'center');
    }
    g.drawImage(ART.spr('nian0'), 200, 170);
    g.drawImage(ART.spr('plate'), 30, 190);
    if (S.stT > 60 && (S.anim >> 5) & 1) ht('按「开始」继续', 128, 210, 7.5, '#aaa', 'center');
  }
  function rLives() {
    var P0 = pl();
    g.fillStyle = '#000';
    g.fillRect(0, 0, W, H);
    drawHUD();
    if (S.two) ht(P0.name + (S.cur === 0 ? '（1P）' : '（2P）'), 128, 72, 10, S.cur === 0 ? '#fff' : '#ffd447', 'center');
    ht('世界 ' + LV.names[P0.lvl] + (P0.loop ? '  二周目' : ''), 128, 92, 12, '#fff', 'center');
    g.drawImage(ART.spr('s_stand', P0.pal), 104, 114);
    ART.text(g, 'x ' + P0.lives, 126, 119, '#fff');
    if (P0.lvl === 3) ht('古庙里住着年兽，小心火！', 128, 150, 8, '#ffd447', 'center');
  }
  function rOver() {
    var P0 = pl();
    g.fillStyle = '#000';
    g.fillRect(0, 0, W, H);
    drawHUD();
    if (S.two) ht(P0.name, 128, 86, 10, '#fff', 'center');
    ht('游戏结束', 128, 104, 16, '#fff', 'center');
    ht('得分 ' + P0.score, 128, 132, 9, '#ffd447', 'center');
    var last = !(S.two && !S.players[1 - S.cur].over);
    if (last && S.stT > 120 && (S.anim >> 5) & 1) ht('按「开始」回到标题', 128, 170, 7.5, '#aaa', 'center');
    if (last && S.cont && S.stT > 120) ht('小提示：标题画面按住 A 再按开始可以续关', 128, 196, 6.5, '#777', 'center');
  }
  function rEnding() {
    g.fillStyle = '#10183a';
    g.fillRect(0, 0, W, H);
    for (var i = 0; i < 40; i++) { g.fillStyle = i % 5 ? '#6a78b0' : '#fff7ea'; g.fillRect((i * 97) % 256, (i * 53) % 120, 1, 1); }
    var tiles = ART.tiles('day');
    for (var x = 0; x < 16; x++) { g.drawImage(tiles[T.GR], x * 16, 208); g.drawImage(tiles[T.GR], x * 16, 224); }
    g.drawImage(ART.dec('house'), 4, 208 - 64);
    g.drawImage(ART.dec('house2'), 172, 208 - 64);
    g.fillStyle = '#7a4a28'; g.fillRect(112, 194, 40, 4); g.fillRect(116, 198, 3, 10); g.fillRect(145, 198, 3, 10);
    g.drawImage(ART.spr('plate'), 116, 182);
    g.drawImage(ART.spr('granny'), 158, 176);
    g.drawImage(ART.spr('s_stand', pl().pal), 92, 192);
    if (S.two) g.drawImage(ART.spr('s_stand', 'p2'), 74, 192);
    g.drawImage(ART.spr('cat'), 60, 192);
    drawParts(0);
    ht('新年快乐！', 128, 26, 22, '#ffd447', 'center', { stroke: '#5a0a16', sw: 3, sh: 1 });
    ht('饺子都找回来啦！全村一起吃年夜饭', 128, 60, 8, '#fff', 'center', { sh: 1 });
    ht('通关得分 ' + pl().score, 128, 76, 9, '#ffd447', 'center', { sh: 1 });
    ht('感谢游玩《铁头小虎》', 128, 94, 8, '#fff7ea', 'center', { sh: 1 });
    if (S.stT > 240 && (S.anim >> 5) & 1) ht('按「开始」键回到标题', 128, 112, 7.5, '#d8d0c0', 'center');
  }
  function rPlay() {
    var A = S.A, cx = Math.round(S.cam), i;
    drawWorld(A, cx, S.ents, true);
    if (A.npc) {
      var nx = A.npc.x * 16 - cx;
      if (pl().loop === 0) g.drawImage(ART.spr('cat'), nx, 11 * 16 - 16);
      else {
        g.drawImage(ART.spr('granny'), nx, 11 * 16 - 32);
        g.fillStyle = '#7a4a28'; g.fillRect(nx + 18, 160, 36, 4); g.fillRect(nx + 21, 164, 3, 12); g.fillRect(nx + 48, 164, 3, 12);
        g.drawImage(ART.spr('plate'), nx + 20, 148);
      }
    }
    for (i = 0; i < S.ents.length; i++) if (!S.ents[i].behind) drawEnt(S.ents[i], cx);
    if (S.p.mode !== 'pipeIn' && S.p.mode !== 'pipeOut') drawPlayer(cx);
    drawParts(cx);
    drawHUD();
    if (A.warp && S.warpShown) ht('欢迎来到秘密通道！', 128, 60, 10, '#ffd447', 'center', { sh: 1 });
    if (S.msg) {
      panel(28, 58, 200, 66);
      for (i = 0; i < S.msg.length; i++) ht(S.msg[i], 128, 66 + i * 18, 9, '#fff', 'center', { sh: 1 });
    }
    if (S.paused) {
      g.fillStyle = 'rgba(0,0,0,0.45)';
      g.fillRect(0, 0, W, H);
      ht('暂停', 128, 104, 16, '#fff', 'center', { sh: 1 });
      ht('再按「开始」继续', 128, 130, 8, '#ddd', 'center');
    }
  }
  G.render = function () {
    txt = [];
    switch (S.st) {
      case 'boot': rBoot(); break;
      case 'poweron': rPower(); break;
      case 'title': rTitle(); break;
      case 'story': rStory(); break;
      case 'lives': rLives(); break;
      case 'play': rPlay(); break;
      case 'over': rOver(); break;
      case 'ending': rEnding(); break;
      default: break;
    }
  };
  /* 分享图用的画面：通关用结局画面，否则画一张“顶福块”的经典场景 */
  G.renderCard = function () {
    txt = [];
    if (S.st === 'ending') { rEnding(); return; }
    var P0 = pl() || { pal: 'p1' }, L = S.titleL || LV.build(0, 0), A = L.areas.main;
    drawWorld(A, 0, null, false);
    var qx = 12 * 16, qy = 9 * 16;
    g.drawImage(ART.spr('coin1'), qx + 4, qy - 30);
    g.drawImage(ART.spr('b_jump', P0.pal), qx - 2, qy + 16);
    g.drawImage(ART.spr('coal1', 'coal'), 228, 192);
    g.drawImage(ART.spr('bun'), 136, 192);
    drawHUD();
  };
  G.drawHi = function (ctx, s) {
    ctx.textBaseline = 'top';
    for (var i = 0; i < txt.length; i++) {
      var t = txt[i], fs = Math.max(8, Math.round(t.sz * s));
      ctx.font = 'bold ' + fs + 'px ' + ART.FONT;
      ctx.textAlign = t.al;
      var x = t.x * s, y = t.y * s;
      if (t.stroke) {
        ctx.lineJoin = 'round';
        ctx.lineWidth = t.sw * s;
        ctx.strokeStyle = t.stroke;
        if (t.sh) { ctx.fillStyle = '#000'; ctx.strokeText(t.s, x + s * 1.5, y + s * 1.5); }
        ctx.strokeText(t.s, x, y);
      } else if (t.sh) {
        ctx.fillStyle = '#000';
        ctx.fillText(t.s, x + s * 0.8, y + s * 0.8);
      }
      ctx.fillStyle = t.c;
      ctx.fillText(t.s, x, y);
    }
  };
})();
