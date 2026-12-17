/* 铁头小虎 · 像素美术（一）：工具、调色板、角色 */
(function () {
  'use strict';
  var ART = (window.ART = {});
  var K = '#1c1214';
  ART.K = K;
  ART.FONT = '"PingFang SC","Hiragino Sans GB","Noto Sans CJK SC","Source Han Sans SC","Microsoft YaHei",sans-serif';

  function mk(w, h) {
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  ART.mk = mk;

  var rgbCache = {};
  function rgb(h) {
    var v = rgbCache[h];
    if (v) return v;
    var n = parseInt(h.slice(1), 16);
    v = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    rgbCache[h] = v;
    return v;
  }
  ART.rgb = rgb;

  function ext(a, b) {
    var o = {}, k;
    for (k in a) o[k] = a[k];
    for (k in b) o[k] = b[k];
    return o;
  }
  ART.ext = ext;

  function fromRows(rows, pal) {
    var w = 0, h = rows.length, i, j;
    for (j = 0; j < h; j++) if (rows[j].length > w) w = rows[j].length;
    var c = mk(w, h), g = c.getContext('2d');
    var img = g.createImageData(w, h), d = img.data;
    for (j = 0; j < h; j++) {
      var r = rows[j];
      for (i = 0; i < r.length; i++) {
        var ch = r.charAt(i);
        if (ch === '.' || ch === ' ') continue;
        var col = pal[ch];
        if (!col) continue;
        var v = rgb(col), o = (j * w + i) * 4;
        d[o] = v[0];
        d[o + 1] = v[1];
        d[o + 2] = v[2];
        d[o + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    return c;
  }
  ART.fromRows = fromRows;

  function flip(c) {
    var f = mk(c.width, c.height), g = f.getContext('2d');
    g.translate(c.width, 0);
    g.scale(-1, 1);
    g.drawImage(c, 0, 0);
    return f;
  }
  function vflip(c) {
    var f = mk(c.width, c.height), g = f.getContext('2d');
    g.translate(0, c.height);
    g.scale(1, -1);
    g.drawImage(c, 0, 0);
    return f;
  }
  ART.flip = flip;
  ART.vflip = vflip;

  /* 像素画笔：所有形状都是整像素，没有抗锯齿 */
  function Pix(w, h) {
    this.c = mk(w, h);
    this.g = this.c.getContext('2d');
    this.w = w;
    this.h = h;
  }
  Pix.prototype.r = function (x, y, w, h, c) {
    this.g.fillStyle = c;
    this.g.fillRect(x, y, w, h);
    return this;
  };
  Pix.prototype.p = function (x, y, c) {
    this.g.fillStyle = c;
    this.g.fillRect(x, y, 1, 1);
    return this;
  };
  Pix.prototype.x = function (x, y, w, h) {
    this.g.clearRect(x, y, w || 1, h || 1);
    return this;
  };
  Pix.prototype.e = function (cx, cy, rx, ry, c) {
    this.g.fillStyle = c;
    var y0 = Math.floor(cy - ry - 1), y1 = Math.ceil(cy + ry + 1);
    var x0 = Math.floor(cx - rx - 1), x1 = Math.ceil(cx + rx + 1);
    for (var y = y0; y <= y1; y++)
      for (var x = x0; x <= x1; x++) {
        var dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1) this.g.fillRect(x, y, 1, 1);
      }
    return this;
  };
  function inPoly(x, y, pts) {
    var ins = false;
    for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      var xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) ins = !ins;
    }
    return ins;
  }
  Pix.prototype.poly = function (pts, c) {
    this.g.fillStyle = c;
    var minx = 1e9, maxx = -1e9, miny = 1e9, maxy = -1e9, i;
    for (i = 0; i < pts.length; i++) {
      minx = Math.min(minx, pts[i][0]);
      maxx = Math.max(maxx, pts[i][0]);
      miny = Math.min(miny, pts[i][1]);
      maxy = Math.max(maxy, pts[i][1]);
    }
    for (var y = Math.floor(miny); y <= Math.ceil(maxy); y++)
      for (var x = Math.floor(minx); x <= Math.ceil(maxx); x++) if (inPoly(x + 0.5, y + 0.5, pts)) this.g.fillRect(x, y, 1, 1);
    return this;
  };
  Pix.prototype.ln = function (x0, y0, x1, y1, c) {
    this.g.fillStyle = c;
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    var dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1, dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1, err = dx + dy;
    for (var n = 0; n < 400; n++) {
      this.g.fillRect(x0, y0, 1, 1);
      if (x0 === x1 && y0 === y1) break;
      var e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
    return this;
  };
  /* 给所有不透明像素描一圈外轮廓 */
  Pix.prototype.o = function (c) {
    var w = this.w, h = this.h, im = this.g.getImageData(0, 0, w, h), d = im.data, out = [], x, y;
    for (y = 0; y < h; y++)
      for (x = 0; x < w; x++) {
        var o = (y * w + x) * 4;
        if (d[o + 3] > 0) continue;
        if ((x > 0 && d[o - 1] > 0) || (x < w - 1 && d[o + 7] > 0) || (y > 0 && d[o - w * 4 + 3] > 0) || (y < h - 1 && d[o + w * 4 + 3] > 0)) out.push(x, y);
      }
    this.g.fillStyle = c;
    for (var i = 0; i < out.length; i += 2) this.g.fillRect(out[i], out[i + 1], 1, 1);
    return this;
  };
  ART.Pix = Pix;

  /* 把汉字渲染成没有抗锯齿的像素字 */
  function glyph(text, px, color, w, h) {
    var t = mk(w, h), g = t.getContext('2d');
    g.font = 'bold ' + px + 'px ' + ART.FONT;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#000';
    g.fillText(text, w / 2, h / 2 + 0.5);
    var im = g.getImageData(0, 0, w, h), d = im.data, v = rgb(color), n = 0;
    for (var i = 0; i < d.length; i += 4) {
      if (d[i + 3] >= 110) {
        d[i] = v[0]; d[i + 1] = v[1]; d[i + 2] = v[2]; d[i + 3] = 255; n++;
      } else d[i + 3] = 0;
    }
    g.putImageData(im, 0, 0);
    t.inked = n;
    return t;
  }
  ART.glyph = glyph;

  /* ---------- 调色板 ---------- */
  var PAL = (ART.PAL = {});
  PAL.p1 = { k: K, H: '#f6a21e', S: '#7a3b0c', W: '#fff7ea', F: '#ffd3ad', C: '#f2878a', R: '#d6283a', r: '#9c1628', Y: '#ffd447', P: '#34456b', B: '#3b2418' };
  PAL.p2 = { k: K, H: '#fff7ea', S: '#e0457b', W: '#ffc2d6', F: '#ffd3ad', C: '#f2878a', R: '#25a05a', r: '#16703d', Y: '#ffd447', P: '#6a3d8a', B: '#3b2418' };
  PAL.p1f = ext(PAL.p1, { R: '#fff7ea', r: '#d9c3a3', P: '#d6283a', Y: '#d6283a' });
  PAL.p2f = ext(PAL.p2, { R: '#fff7ea', r: '#d9c3a3', P: '#25a05a', Y: '#25a05a' });
  PAL.s1 = ext(PAL.p1, { H: '#fff7ea', S: '#d6283a', R: '#ffd447', r: '#c99a12', P: '#1c1214' });
  PAL.s2 = ext(PAL.p1, { H: '#25a05a', S: '#0f4f2a', R: '#25a05a', r: '#16703d', P: '#ffd447' });
  PAL.s3 = ext(PAL.p1, { H: '#3a6fe0', S: '#1b3a80', R: '#3a6fe0', r: '#1b3a80', P: '#fff7ea' });
  PAL.coal = { k: '#0b0b0d', G: '#4d4f57', g: '#2e3036', h: '#17181c', W: '#ffffff', O: '#ff7a1a', B: '#26262a' };
  PAL.coalC = ext(PAL.coal, { G: '#737a8e', g: '#4c5263', h: '#2a2d38' });
  PAL.frog = { k: K, G: '#3fb24a', g: '#1f7a2a', Y: '#f2d34a', W: '#ffffff', E: K, R: '#e0282e', M: '#d8dde3', m: '#7d8590' };
  PAL.frogB = ext(PAL.frog, { M: '#7d8590', m: '#d8dde3' });
  PAL.carp = { k: K, O: '#ff6b35', o: '#ffd23f', Y: '#ffb000', W: '#ffffff', R: '#c1121f' };

  /* ---------- 小虎：头 + 身体拼装 ---------- */
  var HS = [
    '...kk.....kk....',
    '..kHHk...kHHk...',
    '..kHHHkkkHHHk...',
    '.kHSHHHHHHHSHk..',
    '.kHHHSSSSHHHHk..',
    '.kWWWWWWWWWWWk..',
    '.kFFFFFFFkWFFk..',
    '..kFFFFFFkkCFk..',
    '...kkFFFFFFkk...'
  ];
  var BS = {
    stand: ['...kRRRRRRRk....', '..kRRRRYRRRRk...', '..kFkRRYRRkFk...', '...kRRRYRRRk....', '...kPPPPPPPk....', '...kPPk.kPPk....', '..kBBBk.kBBBk...'],
    walk1: ['...kRRRRRRRk....', '..kRRRRYRRRRkFk.', '.kFkRRRYRRRRkk..', '...kRRRYRRRk....', '..kPPPkkPPPPk...', '.kBBkk...kPPk...', '.kkk.....kBBBk..'],
    walk2: ['...kRRRRRRRk....', '...kRRRYRRRk....', '...kRRFYRRRk....', '...kRRRYRRRk....', '....kPPPPPk.....', '....kPPkBBk.....', '...kBBBkkk......'],
    walk3: ['...kRRRRRRRk....', '..kRRRRYRRRRk...', '..kFkRRYRRRkFk..', '...kRRRYRRRk....', '...kPPPkPPPk....', '..kPPk..kBBBk...', '..kBBBk..kkk....'],
    jump: ['...kRRRRRRRkFk..', '..kRRRRYRRRRkk..', '.kFkRRRYRRRk....', '..kkRRRYRRRk....', '...kPPPPPPPPk...', '..kBBBkk.kPPk...', '..kkkk...kBBBk..'],
    skid: ['....kRRRRRRRk...', '...kRRRRYRRRRk..', '..kFkRRRYRRRkFk.', '...kRRRRYRRRk...', '..kPPPPk.kPPPk..', '.kBBBkk...kPPk..', '.kkkk.....kBBBk.'],
    climb: ['.kFk.......kFk..', '.kRk.kRRRk.kRk..', '..kRkRRRRRkRk...', '...kRRRRRRRk....', '...kPPPkPPPk....', '...kBBk..kPPk...', '..kBBBk..kBBBk..']
  };
  var DEAD = [
    '..kFk.kk..kk.kFk',
    '..kFkkHHkkHHkkFk',
    '..kRkHHHHHHHHkRk',
    '..kRkHSHSSHSHkRk',
    '..kRkWWWWWWWWkRk',
    '..kRkFkFFFFkFkRk',
    '...kkFFFFFFFFkk.',
    '....kFFFkkFFFk..',
    '....kFFFkkFFFk..',
    '.....kkFFFFkk...',
    '....kRRRYRRRk...',
    '....kRRRYRRRk...',
    '....kPPPPPPPk...',
    '....kPPPkPPPk...',
    '....kBBBkBBBk...',
    '...kkkkk.kkkkk..'
  ];
  var HB = [
    '...kk.......kk..',
    '..kHHk.....kHHk.',
    '..kHWHkkkkkHWHk.',
    '.kHHHHHHHHHHHHk.',
    '.kHSHHHHHHHHSHk.',
    '.kHHSSHHHHHSSHk.',
    '.kHHHHHSSSHHHHk.',
    '.kWWWWWWWWWWWWk.',
    '.kWFFFFFFFFFFWk.',
    '.kFFFFFFFFkWFFk.',
    '.kFFFFFFFFkkFFk.',
    '..kFFFFFFFFCCk..',
    '...kFFFFFkkFk...',
    '....kkkFFFFkk...'
  ];
  var TB = {
    stand: ['...kkRRRRRRkk...', '..kRRRRRYRRRRk..', '.kRRrRRRYRRRrRk.', '.kRRrRRRYRRRrRk.', '.kRRrRRRYRRRrRk.', '.kFFkRRRYRRRkFFk', '.kFFkRRRYRRRkFFk', '..kkkYYYYYYYkkk.', '....kPPPPPPPPk..'],
    walk: ['...kkRRRRRRkk...', '..kRRRRRYRRRRk..', '.kRRRRRRYRRRRRk.', 'kFkRRRRRYRRRRRk.', 'kFkRRRRRYRRRRRkk', '.kkRRRRRYRRRRkFk', '...kRRRRYRRRkFFk', '...kkYYYYYYYkkk.', '....kPPPPPPPPk..'],
    jump: ['...kkRRRRRRkkFk.', '..kRRRRRYRRRkFk.', '.kRRrRRRYRRRRk..', '.kRRrRRRYRRRRk..', '.kRRrRRRYRRRRk..', '.kFFkRRRYRRRRk..', '.kFFkRRRYRRRRk..', '..kkkYYYYYYYk...', '....kPPPPPPPPk..'],
    throw: ['...kkRRRRRRkk...', '..kRRRRRYRRRRkkk', '.kRRrRRRYRRRRRFk', '.kRRrRRRYRRRRkkk', '.kRRrRRRYRRRk...', '.kFFkRRRYRRRk...', '.kFFkRRRYRRRk...', '..kkkYYYYYYYk...', '....kPPPPPPPPk..'],
    climb: ['kFk.kkRRRRkk.kFk', 'kRk.kRRRRRRk.kRk', '.kRkRRRRRRRRkRk.', '..kRRRRRRRRRRk..', '..kRRRRRRRRRRk..', '..kRRRRRRRRRRk..', '..kRRRRRRRRRRk..', '..kkYYYYYYYYkk..', '....kPPPPPPPPk..']
  };
  var LB = {
    stand: ['....kPPPPPPPPk..', '....kPPPPPPPPk..', '....kPPPkkPPPk..', '....kPPPkkPPPk..', '....kPPk..kPPk..', '....kPPk..kPPk..', '...kBBBk..kBBBk.', '..kBBBBk..kBBBBk', '..kkkkkk..kkkkkk'],
    walk1: ['....kPPPPPPPPk..', '...kPPPPkkPPPPk.', '..kPPPk...kPPPk.', '..kPPk.....kPPk.', '.kPPk.......kPPk', '.kPPk.......kBBk', 'kBBBk......kBBBk', 'kBBBk......kkkk.', 'kkkk............'],
    walk2: ['....kPPPPPPPPk..', '....kPPPPPPPk...', '.....kPPPPPk....', '.....kPPPPPk....', '.....kPPkPPk....', '.....kPPkPPk....', '....kBBBkBBk....', '....kBBBBBBBk...', '....kkkkkkkkk...'],
    walk3: ['....kPPPPPPPPk..', '....kPPPkkPPPk..', '...kPPPk..kPPPk.', '...kPPk....kPPk.', '..kPPk.....kBBk.', '..kPPk....kBBBk.', '.kBBBk....kkkk..', '.kBBBBk.........', '.kkkkkk.........'],
    jump: ['....kPPPPPPPPk..', '....kPPPPkPPPPk.', '...kPPPk..kPPPk.', '..kPPPk....kBBBk', '..kPPk.....kBBBk', '.kBBBk.....kkkk.', '.kBBBk..........', '.kkkk...........', '................'],
    skid: ['....kPPPPPPPPk..', '...kPPPPPPPPPk..', '..kPPPk..kPPPk..', '.kPPPk....kPPk..', '.kPPk.....kPPk..', 'kBBBk.....kPPk..', 'kBBBk....kBBBk..', 'kkkk.....kBBBBk.', '.........kkkkkk.']
  };
  var DUCK = ['..kkRRRRRRRRkk..', '.kFFRRRRYRRRFFk.', '.kFFkRRRYRRkFFk.', '..kkPPPPPPPPkk..', '.kBBBPPPPPPBBBk.', '.kkkkkkkkkkkkkk.'];
  var BLANK = '................';

  var SRC = {};
  function reg(name, rows, pal) { SRC[name] = { rows: rows, pal: pal }; }
  function regF(name, fn) { SRC[name] = { fn: fn }; }
  ART.reg = reg;
  ART.regF = regF;

  ['stand', 'walk1', 'walk2', 'walk3', 'jump', 'skid', 'climb'].forEach(function (f) {
    reg('s_' + f, HS.concat(BS[f]));
  });
  reg('s_dead', DEAD);
  reg('s_head', HS);
  var bigMap = {
    stand: ['stand', 'stand'], walk1: ['walk', 'walk1'], walk2: ['stand', 'walk2'], walk3: ['walk', 'walk3'],
    jump: ['jump', 'jump'], skid: ['stand', 'skid'], climb: ['climb', 'stand'], throw: ['throw', 'stand']
  };
  Object.keys(bigMap).forEach(function (f) {
    reg('b_' + f, HB.concat(TB[bigMap[f][0]]).concat(LB[bigMap[f][1]]));
  });
  var duck = [];
  for (var i = 0; i < 12; i++) duck.push(BLANK);
  reg('b_duck', duck.concat(HB).concat(DUCK));

  /* ---------- 煤球精（蜂窝煤成了精） ---------- */
  var COAL_TOP = [
    '....kkkkkkkk....',
    '..kkGhGGhGGhkk..',
    '.kGGGGGGGGGGGGk.',
    '.kGhGGhGGhGGhGk.',
    'kGGGGGGGGGGGGGGk',
    'kGkkkGGGGGGkkkGk',
    'kGkWOkGGGGkOWkGk',
    'kGGkkGGGGGGkkGGk',
    'kGhGGGGGGGGGGhGk',
    'kGGGGkkkkkkGGGGk',
    '.kGGkGGGGGGkGGk.',
    '.kgGGGGGGGGGGgk.',
    '..kggggggggggk..',
    '...kkkkkkkkkk...'
  ];
  reg('coal1', COAL_TOP.concat(['..kBBBk..kBBBk..', '..kkkkk..kkkkk..']));
  reg('coal2', COAL_TOP.concat(['...kBBBkkBBBk...', '...kkkkkkkkkk...']));
  var flat = [];
  for (i = 0; i < 8; i++) flat.push(BLANK);
  reg('coalF', flat.concat(['...kkkkkkkkkk...', '.kkGhGGhGGhGkk..', 'kGGkkGGGGGkkGGk.', 'kGGGGGGGGGGGGGGk', 'kGhGGGkkkGGGGhGk', 'kGGGGGGGGGGGGGGk', '.kggggggggggggk.', '..kkkkkkkkkkkk..']));

  /* ---------- 铁皮青蛙（上弦玩具） ---------- */
  var FROG_TOP = [
    '..kkk....kkk....',
    '.kWWEk..kWWEk...',
    '.kWEEkkkkWEEk...',
    '..kGGGGGGGGGk...',
    '.kGGGGGGGGGGGk..',
    'kGGkkkkGGGGGGGk.',
    'kGGGGGkGGGGGGGkm',
    'kRRGGGGGGGGGGGkM',
    '.kYYYYGGGGGGGGkM',
    '.kYYYYYGGGGGGGkm',
    '..kYYYYYGGGGGk..',
    '..kGGkkkkkGGGk..'
  ];
  reg('frog1', FROG_TOP.concat(['.kGGk....kGGGk..', '.kGGk....kGGk...', 'kGGGk...kGGGk...', 'kkkk....kkkk....']));
  reg('frog2', FROG_TOP.concat(['..kGGk...kGGGk..', '..kGGGk..kGGk...', '..kGGGk.kGGGk...', '..kkkkk.kkkk....']));
  reg('shell', [
    BLANK, BLANK, BLANK,
    '..kkk....kkk....',
    '.kGGGk..kGGGk...',
    '.kkkkkkkkkkkk...',
    '..kGGGGGGGGGk...',
    '.kGGGGGGGGGGGk..',
    'kGGkkkkGGGGGGGkm',
    'kGGGGGGGGGGGGGkM',
    'kRRGGGGGGGGGGGkM',
    '.kYYYYGGGGGGGGkm',
    '.kYYYYYGGGGGGGk.',
    '..kYYYYYGGGGGk..',
    '..kGGGGGGGGGGk..',
    '...kkkkkkkkkk...'
  ]);

  /* ---------- 锦鲤（从水缸里跳出来） ---------- */
  var CARP_TAIL = [
    '..kkOOOOOOOOkk..',
    '.kYkOoOOoOOoOkYk',
    'kYYkOOoOOoOOkYYk',
    '.kkkOoOOoOOoOkk.',
    '...kOOoOOoOOk...',
    '...kOoOOoOOoOk..',
    '...kOOoOOoOOk...',
    '....kOoOOoOOk...',
    '....kOOOOOOk....',
    '.....kOoOOk.....',
    '.....kOOOOk.....',
    '......kOOk......',
    '......kOOk......',
    '.....kYkkYk.....',
    '....kYYk.kYk....',
    '...kYYk...kYk...',
    '...kkk.....kk...'
  ];
  reg('carp1', ['.....kkkkkk.....', '....kOOOOOOk....', '...kOWkOOkWOk...', '...kOOOOOOOOk...', '...kOOkkkkOOk...', '...kOkRRRRkOk...', '...kOOkkkkOOk...'].concat(CARP_TAIL));
  reg('carp2', ['.....kkkkkk.....', '....kOOOOOOk....', '...kOWkOOkWOk...', '...kOOOOOOOOk...', '...kOOOOOOOOk...', '...kOkkkkkkOk...', '...kOOOOOOOOk...'].concat(CARP_TAIL));

  ART.SRC = SRC;
  var CACHE = {};
  ART.spr = function (name, pal, fl) {
    var key = name + '|' + (pal || '') + '|' + (fl ? 1 : 0);
    var c = CACHE[key];
    if (c) return c;
    if (fl) c = flip(ART.spr(name, pal, false));
    else {
      var s = SRC[name];
      if (!s) throw new Error('缺少图块 ' + name);
      c = s.fn ? s.fn(pal) : fromRows(s.rows, PAL[pal || s.pal] || PAL.p1);
    }
    CACHE[key] = c;
    return c;
  };
})();
