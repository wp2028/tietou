/* 启动保护：脚本出错或超时时给出提示和“重新载入”按钮 */
(function () {
  'use strict';
  var shown = false;
  function show(msg) {
    if (shown) return;
    shown = true;
    var b = document.getElementById('boot'), m = document.getElementById('bootmsg'), r = document.getElementById('retry');
    if (b) b.hidden = false;
    if (m) m.textContent = '卡带没插好：' + msg;
    if (r) r.hidden = false;
  }
  window.__bootFail = show;
  window.addEventListener('error', function (e) {
    if (!window.__running) show(e && e.message ? e.message : '脚本错误');
  });
  var r = document.getElementById('retry');
  if (r) r.addEventListener('click', function () { window.location.reload(); });
  setTimeout(function () { if (!window.__running) show('载入超时，请重试'); }, 9000);
})();
