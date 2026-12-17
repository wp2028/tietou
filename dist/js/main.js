/* 铁头小虎 · 启动、输入、平台能力 */
(function () {
  'use strict';
  var ART = window.ART, SND = window.SND, GAME = window.GAME;
  function $(id) { return document.getElementById(id); }
  function fail(e) {
    var msg = e && e.message ? e.message : String(e || '未知错误');
    if (window.__bootFail) window.__bootFail(msg);
  }
  if (!ART || !SND || !GAME || !window.LV || !GAME.render) { fail('模块缺失'); return; }
  var cv = $('cv'), ctx = cv.getContext('2d'), buf = ART.mk(256, 240), bctx = buf.getContext('2d');
  var scale = 2, muted = false, started = false;
  var touch = 'ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0;
  var ins = { top: 0, bottom: 0 };
  if (touch) document.body.className += ' touch';

  function withTimeout(p, ms) {
    return new Promise(function (res, rej) {
      var done = false;
      var t = setTimeout(function () { if (!done) { done = true; rej(new Error('timeout')); } }, ms);
      Promise.resolve(p).then(function (v) { if (!done) { done = true; clearTimeout(t); res(v); } }, function (e) { if (!done) { done = true; clearTimeout(t); rej(e); } });
    });
  }

  /* ---------- 小红书容器能力（不存在时按普通浏览器处理） ---------- */
  var XHS = window.xhs && window.xhs.miniTool ? window.xhs.miniTool : null;
  var BV = 0;
  function parseBV(v) { v = String(v); return /^[1-9]\d{6,}$/.test(v) ? parseInt(v, 10) : 0; }
  function clientVer() { return BV ? Math.floor(BV / 1000) : 0; }
  function getBV() {
    try { BV = parseBV(window.xhs.launchOptions.miniToolEnv.buildVersion); } catch (e) { BV = 0; }
    if (BV || !XHS || typeof XHS.getLaunchOptions !== 'function') return Promise.resolve(BV);
    var r;
    try { r = XHS.getLaunchOptions(); } catch (e) { return Promise.resolve(0); }
    return withTimeout(r, 800).then(function (o) {
      try { BV = parseBV(o.miniToolEnv.buildVersion); } catch (e) { BV = 0; }
      return BV;
    }, function () { return 0; });
  }

  /* ---------- 存档：容器 Storage 优先 ---------- */
  var KEY = 'tietou_save_v1', store = 'mem', loadFailed = false;
  function lsOk() {
    try { localStorage.setItem('__tt', '1'); localStorage.removeItem('__tt'); return true; } catch (e) { return false; }
  }
  function pickStore() {
    if (XHS) {
      var v = clientVer();
      if (v >= 9460 && typeof XHS.setStorage === 'function' && typeof XHS.getStorage === 'function') store = 'xhs';
      else if (v > 0 && v < 9460) store = lsOk() ? 'ls' : 'mem';
      else store = 'mem';
    } else store = lsOk() ? 'ls' : 'mem';
  }
  function load() {
    if (store === 'xhs') {
      var r;
      try { r = XHS.getStorage({ key: KEY }); } catch (e) { loadFailed = true; return Promise.resolve(null); }
      return withTimeout(r, 1500).then(function (o) {
        var d = o && o.data;
        if (d === null || d === undefined || d === '') return null;
        return JSON.parse(d);
      }).catch(function () { loadFailed = true; return null; });
    }
    if (store === 'ls') {
      try { var s = localStorage.getItem(KEY); return Promise.resolve(s ? JSON.parse(s) : null); } catch (e) { loadFailed = true; return Promise.resolve(null); }
    }
    return Promise.resolve(null);
  }
  function persist(obj) {
    if (loadFailed) return; /* 读档失败时不覆盖旧存档 */
    var s = JSON.stringify(obj);
    if (store === 'xhs') {
      try { var r = XHS.setStorage({ key: KEY, data: s }); if (r && r.catch) r.catch(function () {}); } catch (e) { /* 忽略 */ }
    } else if (store === 'ls') {
      try { localStorage.setItem(KEY, s); } catch (e) { /* 忽略 */ }
    }
  }
  GAME.onSave = persist;

  /* ---------- 安全区与胶囊避让 ---------- */
  function probeEnv() {
    var d = document.createElement('div');
    d.style.position = 'fixed';
    d.style.visibility = 'hidden';
    d.style.paddingTop = 'env(safe-area-inset-top)';
    d.style.paddingBottom = 'env(safe-area-inset-bottom)';
    document.body.appendChild(d);
    var cs = window.getComputedStyle(d);
    ins.top = parseFloat(cs.paddingTop) || 0;
    ins.bottom = parseFloat(cs.paddingBottom) || 0;
    document.body.removeChild(d);
    var root = window.getComputedStyle(document.documentElement);
    var st = parseFloat(root.getPropertyValue('--safe-area-inset-top')), sb = parseFloat(root.getPropertyValue('--safe-area-inset-bottom'));
    if (st > ins.top) ins.top = st;
    if (sb > ins.bottom) ins.bottom = sb;
  }
  function readWindowInfo() {
    if (!XHS) return;
    if (typeof XHS.getWindowInfo !== 'function' || clientVer() < 9490) {
      /* 拿不到胶囊位置时，顶部多留一点，避免右上角按钮挡住画面 */
      ins.top = Math.max(ins.top, 48);
      layout();
      return;
    }
    var r;
    try { r = XHS.getWindowInfo(); } catch (e) { return; }
    withTimeout(r, 1200).then(function (info) {
      if (!info) return;
      var top = 0, sa = info.safeArea, mb = info.menuButtons || {}, rects = [];
      if (sa && typeof sa.top === 'number') top = sa.top;
      if (mb.capsule) rects.push(mb.capsule);
      else ['back', 'me', 'share'].forEach(function (k) { if (mb[k]) rects.push(mb[k]); });
      rects.forEach(function (q) { if (q && typeof q.bottom === 'number' && q.top < 140) top = Math.max(top, q.bottom + 6); });
      ins.top = Math.max(ins.top, top);
      if (sa && typeof sa.bottom === 'number' && info.windowHeight) ins.bottom = Math.max(ins.bottom, info.windowHeight - sa.bottom);
      layout();
    }).catch(function () { /* 用默认留白 */ });
  }

  /* ---------- 画面尺寸 ---------- */
  function layout() {
    var vw = window.innerWidth, vh = window.innerHeight, land = touch && vw > vh * 1.05;
    var b = document.body;
    if (land) { if (b.className.indexOf('land') < 0) b.className += ' land'; }
    else b.className = b.className.replace(/\s*land/g, '');
    var app = $('app');
    app.style.paddingTop = Math.round(ins.top + (land ? 4 : 8)) + 'px';
    app.style.paddingBottom = Math.round(ins.bottom + 8) + 'px';
    var sw;
    if (!touch) sw = Math.min(vw - 40, (vh - ins.top - 120) * 256 / 240, 960);
    else if (land) {
      var em = Math.max(13, Math.min(vh / 15, 22));
      $('pad').style.height = '';
      $('pad').style.fontSize = em.toFixed(1) + 'px';
      $('mid').style.top = Math.round(ins.top + 10) + 'px';
      sw = Math.min((vh - ins.top - ins.bottom - 52) * 256 / 240, vw - em * 2 * 9.2);
    } else {
      /* 竖屏：先按宽度定屏幕，剩下的高度都给手柄（手柄最矮 170） */
      var avail = vh - ins.top - ins.bottom - 16, chrome = 12 + 48;
      sw = Math.min(vw - 20, 720, (avail - chrome - 170) * 256 / 240);
      var padH = Math.round(Math.max(170, Math.min(300, avail - chrome - (sw * 240) / 256)));
      var base = Math.max(13, Math.min(22, (vw - 20) / 21.5, padH / 9.5));
      $('pad').style.height = padH + 'px';
      $('mid').style.top = '';
      $('pad').style.fontSize = base.toFixed(1) + 'px';
      $('deco').hidden = padH - base * 11 < 34;
    }
    sw = Math.max(160, Math.floor(sw));
    cv.style.width = sw + 'px';
    cv.style.height = Math.round((sw * 240) / 256) + 'px';
    /* 内部画布取整数倍放大；比显示尺寸大时让浏览器平滑缩小，比显示尺寸小时用像素化放大 */
    var dpr = window.devicePixelRatio || 1, dev = sw * dpr, s = Math.max(1, Math.min(4, Math.ceil(dev / 256)));
    if (s !== scale || cv.width !== 256 * s) {
      scale = s;
      cv.width = 256 * s;
      cv.height = 240 * s;
    }
    cv.style.imageRendering = 256 * s >= dev - 1 ? 'auto' : 'pixelated';
  }

  /* ---------- 输入：键盘 / 触屏 / 手柄 ---------- */
  var kb = {}, tc = {}, gp = {}, hit = {};
  var KC = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd', KeyA: 'l', KeyD: 'r', KeyW: 'u', KeyS: 'd', KeyZ: 'a', KeyK: 'a', Space: 'a', KeyX: 'b', KeyJ: 'b', ShiftLeft: 'b', ShiftRight: 'b', Enter: 'st', NumpadEnter: 'st', KeyP: 'st', KeyC: 'se', Backspace: 'se' };
  var KK = { Left: 'l', Right: 'r', Up: 'u', Down: 'd', ' ': 'a', z: 'a', x: 'b', Enter: 'st', c: 'se' };
  function keyOf(e) { return KC[e.code] || KK[e.key] || null; }
  window.addEventListener('keydown', function (e) {
    var k = keyOf(e);
    unlock();
    if (!k) return;
    e.preventDefault();
    if (!kb[k]) hit[k] = true;
    kb[k] = true;
  });
  window.addEventListener('keyup', function (e) { var k = keyOf(e); if (k) { kb[k] = false; e.preventDefault(); } });
  window.addEventListener('blur', function () { kb = {}; });

  var ptrs = {}, ZONES = { dpad: 1, ab: 1, bse: 1, bst: 1 };
  function zoneEl(el) {
    while (el && el !== document.body) { if (el.id && ZONES[el.id]) return el; el = el.parentNode; }
    return null;
  }
  function recompute() {
    var old = tc;
    tc = {};
    for (var id in ptrs) {
      var q = ptrs[id], r;
      if (q.z === 'dpad') {
        r = $('dpad').getBoundingClientRect();
        var dx = q.x - (r.left + r.width / 2), dy = q.y - (r.top + r.height / 2), dz = r.width * 0.12;
        if (Math.abs(dx) < dz && Math.abs(dy) < dz) continue;
        var a = (Math.atan2(dy, dx) * 180) / Math.PI;
        if (a > -67.5 && a < 67.5) tc.r = true;
        if (a > 112.5 || a < -112.5) tc.l = true;
        if (a > 22.5 && a < 157.5) tc.d = true;
        if (a < -22.5 && a > -157.5) tc.u = true;
      } else if (q.z === 'ab') {
        r = $('ab').getBoundingClientRect();
        var fx = (q.x - r.left) / r.width;
        if (fx < 0.43) tc.b = true;
        else if (fx > 0.57) tc.a = true;
        else { tc.a = true; tc.b = true; }
      } else if (q.z === 'bse') tc.se = true;
      else if (q.z === 'bst') tc.st = true;
    }
    for (var k in tc) if (tc[k] && !old[k]) hit[k] = true;
    var on = { u: tc.u, d: tc.d, l: tc.l, r: tc.r, a: tc.a, b: tc.b, se: tc.se, st: tc.st };
    var map = { u: 'du', d: 'dd', l: 'dl', r: 'dr', a: 'ba', b: 'bb', se: 'bse', st: 'bst' };
    for (var m in map) { var el = $(map[m]); if (el) { var c = el.className.replace(/\s*on/g, ''); el.className = on[m] ? c + ' on' : c; } }
  }
  function pDown(id, target, x, y) {
    var z = zoneEl(target);
    if (!z) return false;
    unlock();
    ptrs[id] = { z: z.id, x: x, y: y };
    recompute();
    return true;
  }
  function pMove(id, x, y) { var q = ptrs[id]; if (!q) return false; q.x = x; q.y = y; recompute(); return true; }
  function pUp(id) { if (ptrs[id]) { delete ptrs[id]; recompute(); } }
  var pad = $('pad');
  if (window.PointerEvent) {
    pad.addEventListener('pointerdown', function (e) {
      if (pDown(e.pointerId, e.target, e.clientX, e.clientY)) {
        e.preventDefault();
        var z = zoneEl(e.target);
        try { z.setPointerCapture(e.pointerId); } catch (er) { /* 忽略 */ }
      }
    });
    window.addEventListener('pointermove', function (e) { if (pMove(e.pointerId, e.clientX, e.clientY)) e.preventDefault(); });
    window.addEventListener('pointerup', function (e) { pUp(e.pointerId); });
    window.addEventListener('pointercancel', function (e) { pUp(e.pointerId); });
  } else {
    pad.addEventListener('touchstart', function (e) {
      for (var i = 0; i < e.changedTouches.length; i++) { var t = e.changedTouches[i]; pDown(t.identifier, t.target, t.clientX, t.clientY); }
      e.preventDefault();
    }, { passive: false });
    pad.addEventListener('touchmove', function (e) {
      for (var i = 0; i < e.changedTouches.length; i++) { var t = e.changedTouches[i]; pMove(t.identifier, t.clientX, t.clientY); }
      e.preventDefault();
    }, { passive: false });
    var end = function (e) { for (var i = 0; i < e.changedTouches.length; i++) pUp(e.changedTouches[i].identifier); };
    pad.addEventListener('touchend', end);
    pad.addEventListener('touchcancel', end);
  }
  /* iOS 需要在 touchend / click 里解锁声音；整页禁止回弹滚动 */
  document.addEventListener('touchend', function () { unlock(); }, { passive: true });
  document.addEventListener('click', function () { unlock(); });
  document.addEventListener('touchmove', function (e) { if (e.cancelable) e.preventDefault(); }, { passive: false });
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
  document.addEventListener('dblclick', function (e) { e.preventDefault(); });
  cv.addEventListener('click', function () { unlock(); GAME.tapped = true; });

  function btn(b, n) { return !!(b[n] && (b[n].pressed || b[n].value > 0.5)); }
  function readPad() {
    var old = gp;
    gp = {};
    if (!navigator.getGamepads) return;
    var list;
    try { list = navigator.getGamepads(); } catch (e) { return; }
    for (var i = 0; list && i < list.length; i++) {
      var q = list[i];
      if (!q) continue;
      var b = q.buttons, ax = q.axes || [0, 0];
      if (btn(b, 0)) gp.a = true;
      if (btn(b, 1) || btn(b, 2)) gp.b = true;
      if (btn(b, 9)) gp.st = true;
      if (btn(b, 8)) gp.se = true;
      if (btn(b, 14) || ax[0] < -0.5) gp.l = true;
      if (btn(b, 15) || ax[0] > 0.5) gp.r = true;
      if (btn(b, 12) || ax[1] < -0.5) gp.u = true;
      if (btn(b, 13) || ax[1] > 0.5) gp.d = true;
      break;
    }
    for (var k in gp) if (gp[k] && !old[k]) { hit[k] = true; unlock(); }
  }
  var KEYS = ['l', 'r', 'u', 'd', 'a', 'b', 'st', 'se'];
  function merged() {
    var o = {};
    for (var i = 0; i < KEYS.length; i++) { var k = KEYS[i]; o[k] = !!(kb[k] || tc[k] || gp[k] || hit[k]); }
    return o;
  }

  /* ---------- 声音 ---------- */
  var unlocked = false;
  function unlock() {
    if (SND.running && SND.running() && unlocked) return;
    SND.unlock();
    if (!unlocked && SND.ok) { unlocked = true; SND.setMute(muted); }
  }
  function setMuteUI() { $('mute').textContent = muted ? '声音：关' : '声音：开'; }
  $('mute').addEventListener('click', function () {
    unlock();
    muted = !muted;
    SND.setMute(muted);
    GAME.save.mute = muted;
    persist(GAME.save);
    setMuteUI();
  });

  /* ---------- 发笔记晒成绩 ---------- */
  var toastT = 0;
  function toast(s) {
    var t = $('toast');
    t.textContent = s;
    t.hidden = false;
    clearTimeout(toastT);
    toastT = setTimeout(function () { t.hidden = true; }, 2600);
  }
  function canShare() { return !!(XHS && typeof XHS.postNote === 'function'); }
  function updShare() {
    var info = GAME.shareInfo(), b = $('share'), show = !!(info && canShare());
    if (b.hidden === show) b.hidden = !show;
  }
  /* 分享图：标题 + 游戏画面 + 成绩 */
  function shareImage(info) {
    var W2 = 600, H2 = 820, c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = W2; c.height = H2;
    g.fillStyle = '#a8192b'; g.fillRect(0, 0, W2, H2);
    g.fillStyle = '#f2c14e'; g.fillRect(14, 14, W2 - 28, H2 - 28);
    g.fillStyle = '#a8192b'; g.fillRect(20, 20, W2 - 40, H2 - 40);
    g.textAlign = 'center'; g.textBaseline = 'top';
    g.font = 'bold 64px ' + ART.FONT;
    g.lineJoin = 'round'; g.lineWidth = 10; g.strokeStyle = '#5a0a16';
    g.strokeText('铁头小虎', W2 / 2, 48);
    g.fillStyle = '#ffd447'; g.fillText('铁头小虎', W2 / 2, 48);
    g.font = 'bold 24px ' + ART.FONT; g.fillStyle = '#fff7ea';
    g.fillText('除夕大冒险 · 原创复古横版闯关', W2 / 2, 128);
    var sw = 512, sh = 480, sx = (W2 - sw) / 2, sy = 176;
    g.fillStyle = '#2b2326'; g.fillRect(sx - 8, sy - 8, sw + 16, sh + 16);
    g.imageSmoothingEnabled = false;
    var sb = ART.mk(256, 240);
    GAME.setCtx(sb.getContext('2d'));
    try { GAME.renderCard(); } finally { GAME.setCtx(bctx); }
    g.drawImage(sb, sx, sy, sw, sh);
    g.save();
    g.translate(sx, sy);
    GAME.drawHi(g, 2);
    g.restore();
    g.textAlign = 'center'; g.textBaseline = 'top';
    g.font = 'bold 40px ' + ART.FONT; g.fillStyle = '#ffd447';
    g.fillText((info.done ? '通关！' : '得分 ') + info.score + (info.done ? ' 分' : ''), W2 / 2, 682);
    g.font = 'bold 22px ' + ART.FONT; g.fillStyle = '#fff7ea';
    g.fillText(info.done ? '年兽赶跑啦，饺子找回来了！' : '小时候的味道，一起来跳吧！', W2 / 2, 738);
    return c.toDataURL('image/png');
  }
  $('share').addEventListener('click', function () {
    var info = GAME.shareInfo();
    if (!info || !canShare()) return;
    var url;
    try { url = shareImage(info); } catch (e) { if (window.console) console.warn('share image', e); toast('截图失败，请稍后再试'); return; }
    var title = (info.done ? '铁头小虎通关啦！' : '铁头小虎冲冲冲！') + info.score + '分';
    var content = info.done
      ? '小时候在游戏机上跳啊跳的感觉回来了！我在《铁头小虎》里赶跑了年兽，找回了饺子，得了 ' + info.score + ' 分，你也来试试？'
      : '《铁头小虎》玩到停不下来，这次得了 ' + info.score + ' 分，下次一定通关！';
    function post(u) {
      return XHS.postNote({ title: title.slice(0, 20), content: content, pageType: 'photo_publish', mediaInfo: { image_resources: [{ url: u }] } });
    }
    var r;
    try { r = post(url); } catch (e) { r = Promise.reject(e); }
    Promise.resolve(r).catch(function () {
      if (typeof XHS.writeTempFile !== 'function') throw new Error('no temp');
      return XHS.writeTempFile({ data: url }).then(function (o) { return post(o.filePath); });
    }).catch(function () { toast('暂时无法发布笔记，请稍后再试'); });
  });

  /* ---------- 主循环 ---------- */
  var last = 0, acc = 0, STEP = 1000 / 60;
  function draw() {
    GAME.render();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(buf, 0, 0, cv.width, cv.height);
    GAME.drawHi(ctx, scale);
  }
  var errs = 0, dead = false, rafId = 0, looping = false, drewStatic = false;
  function frame(ts) {
    if (dead || !looping) return;
    rafId = window.requestAnimationFrame(frame);
    try { tickFrame(ts); errs = 0; } catch (e) {
      if (++errs > 2) { dead = true; stopLoop(); SND.stop(); fail(e); }
    }
  }
  /* 保证同一时间只有一条绘制循环；切后台时停掉，回来时重置帧时间 */
  function startLoop() {
    if (looping || dead) return;
    looping = true;
    last = 0;
    acc = 0;
    drewStatic = false;
    rafId = window.requestAnimationFrame(frame);
  }
  function stopLoop() {
    looping = false;
    if (rafId && window.cancelAnimationFrame) window.cancelAnimationFrame(rafId);
    rafId = 0;
  }
  function tickFrame(ts) {
    if (!last) last = ts;
    var dt = ts - last;
    last = ts;
    if (dt > 250) dt = STEP;
    acc += dt;
    readPad();
    var n = 0;
    while (acc >= STEP && n < 5) {
      GAME.step(merged());
      hit = {};
      acc -= STEP;
      n++;
    }
    if (acc > STEP * 5) acc = 0;
    if (n) {
      /* 暂停时画面不变，只画一次 */
      var still = GAME.isStatic();
      if (!still || !drewStatic) draw();
      drewStatic = still;
    }
    SND.tick();
    updShare();
    updAwake();
  }
  function onVis() {
    if (document.hidden) { GAME.onHide(); SND.suspend(); stopLoop(); updAwake(); }
    else { SND.resume(); drewStatic = false; startLoop(); }
  }
  document.addEventListener('visibilitychange', onVis);
  window.addEventListener('pagehide', function () { GAME.onHide(); SND.suspend(); });

  /* ---------- 屏幕常亮（9.55+）与振动（9.50+） ---------- */
  var awake = false;
  function updAwake() {
    var want = !document.hidden && GAME.wantAwake();
    if (want === awake) return;
    awake = want;
    if (!XHS || typeof XHS.setKeepScreenOn !== 'function' || clientVer() < 9550) return;
    try {
      var r = XHS.setKeepScreenOn({ keepScreenOn: want });
      if (r && r.catch) r.catch(function () { /* 不影响游戏 */ });
    } catch (e) { /* 不影响游戏 */ }
  }
  var lastFeel = 0;
  GAME.onFeel = function (kind) {
    if (!XHS || clientVer() < 9500) return;
    var now = Date.now();
    if (now - lastFeel < 180) return;
    lastFeel = now;
    try {
      var r = typeof XHS.vibrateShort === 'function' ? XHS.vibrateShort({ type: kind }) : null;
      if (r && r.catch) r.catch(function () { /* 不影响游戏 */ });
    } catch (e) { /* 不影响游戏 */ }
  };


  function begin(data) {
    if (started) return;
    started = true;
    try {
      if (data && data.mute) muted = true;
      setMuteUI();
      GAME.init(data);
      window.__running = true;
      $('boot').hidden = true;
      startLoop();
    } catch (e) { fail(e); }
  }
  try {
    GAME.setCtx(bctx);
    probeEnv();
    layout();
    window.addEventListener('resize', layout);
    window.addEventListener('orientationchange', function () { setTimeout(layout, 200); });
    setTimeout(function () { begin(null); }, 2500);
    getBV().then(function () {
      pickStore();
      readWindowInfo();
      return load();
    }).then(begin, function () { begin(null); });
  } catch (e) { fail(e); }
})();
