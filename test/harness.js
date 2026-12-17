/* 测试工具：仅用于本地测试，不进入发布包 */
(function () {
  window.requestAnimationFrame = function () { return 0; };
  var cv = document.getElementById('cv'), ctx = cv.getContext('2d');
  var buf = ART.mk(256, 240), b = buf.getContext('2d');
  GAME.setCtx(b);
  var S = GAME.debug.S, errs = [];
  function step(inp) { try { GAME.step(inp || {}); } catch (e) { errs.push(String(e.stack)); throw e; } }
  window.TT = {
    S: S, errs: errs, buf: buf,
    run: function (n, inp) { for (var i = 0; i < n; i++) step(inp); return S.st; },
    tap: function (k) { var o = {}; o[k] = true; step(o); step({}); return S.st; },
    draw: function () { GAME.setCtx(b); GAME.render(); var s = cv.width / 256; ctx.imageSmoothingEnabled = false; ctx.drawImage(buf, 0, 0, cv.width, cv.height); GAME.drawHi(ctx, s); return S.st; },
    hold: function (inp, n, fn) { for (var i = 0; i < n; i++) { step(inp); if (fn && fn(i)) return i; } return n; },
    p: function () { var p = S.p; return [S.st, p && p.mode, p && +p.x.toFixed(1), p && +p.y.toFixed(1), p && p.pw, S.A && S.A.id]; }
  };
  var ov = document.createElement('canvas');
  ov.width = 800; ov.height = 600;
  ov.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:75vw;z-index:99;image-rendering:pixelated;background:#000;display:none';
  document.body.appendChild(ov);
  var o = ov.getContext('2d');
  var MAP = { coal: ['coal1', 'coal'], frog: ['frog1', 'frog'], frogw: ['frog1', 'frog'], carp: ['carp1', 'carp'], nian: ['nian0', null], firebar: ['orb', null] };
  window.OV = {
    el: ov,
    hide: function () { ov.style.display = 'none'; },
    show: function (lvl, loop, area, x0) {
      ov.style.display = 'block';
      o.imageSmoothingEnabled = false;
      GAME.setCtx(b);
      GAME.debug.warp(lvl, loop || 0, 0);
      var A = S.L.areas[area || 'main'];
      S.A = A; S.p.hide = true; S.ents = []; S.parts = [];
      o.fillStyle = '#000'; o.fillRect(0, 0, 800, 600);
      for (var row = 0; row < 3; row++) {
        for (var cx = 0; cx < 800; cx += 256) {
          var lx = x0 + row * 800 + cx;
          if (lx >= A.w * 16) break;
          S.cam = lx; S.ents = []; GAME.render();
          var w = Math.min(256, 800 - cx);
          o.drawImage(buf, 0, 40, w, 200, cx, row * 200, w, 200);
          A.sp.forEach(function (s) {
            var m = MAP[s.k];
            if (s.x >= lx && s.x < lx + w) {
              var dx = cx + s.x - lx, dy = row * 200 + s.y - 40;
              if (m) o.drawImage(ART.spr(m[0], m[1]), dx, dy - (s.k === 'carp' ? 24 : 0));
              else { o.strokeStyle = '#f0f'; o.strokeRect(dx, dy, s.w || 16, s.k === 'lift' ? 8 : 16); }
            }
          });
        }
        o.fillStyle = '#ff0'; o.font = '10px sans-serif';
        o.fillText('x=' + (x0 + row * 800) + ' tile ' + ((x0 + row * 800) / 16), 2, row * 200 + 10);
      }
      return [A.w * 16, A.id, A.theme];
    }
  };
})();
