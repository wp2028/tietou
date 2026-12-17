/* 一键回归：等游戏启动后加载测试工具并运行 REGRESS()，结果写到页面和 document.title */
(function () {
  var out = document.getElementById('result');
  function show(txt, pass) {
    out.textContent = txt;
    out.style.color = pass ? '#0f0' : '#f55';
    document.title = (pass ? 'PASS' : 'FAIL') + ' · 铁头小虎回归测试';
    window.__regressDone = { pass: pass, text: txt };
  }
  function load(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = src; s.onload = res; s.onerror = function () { rej(new Error('载入失败：' + src)); };
      document.body.appendChild(s);
    });
  }
  var t0 = Date.now();
  (function wait() {
    if (!window.__running) {
      if (Date.now() - t0 > 10000) return show('游戏 10 秒内没有启动', false);
      return setTimeout(wait, 50);
    }
    out.textContent = '运行中……（15 万帧随机输入需要一些时间）';
    load('./harness.js').then(function () { return load('./regress.js'); }).then(function () {
      setTimeout(function () {
        var r;
        try { r = window.REGRESS(); } catch (e) { return show('测试脚本异常：' + (e && e.stack || e), false); }
        var pass = r[0].indexOf('全部通过') === 0;
        show(r.join('\n') + '\n\n用时 ' + ((Date.now() - t0) / 1000).toFixed(1) + ' 秒', pass);
      }, 50);
    }, function (e) { show(String(e), false); });
  })();
})();
