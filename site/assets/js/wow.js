// Scroll-linked progress for the pinned folds. Sets --q (0 to 1) and drives the 5pm to 8am clock.
(function () {
  var wows = document.querySelectorAll('.wow');
  if (!wows.length) return;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function q(el) { var r = el.getBoundingClientRect(), s = r.height - (innerHeight - 72); return s > 0 ? Math.min(1, Math.max(0, -r.top / s)) : 1; }
  function fmt(v) {
    var m = Math.round(17 * 60 + v * 15 * 60), d = m % 1440, h = Math.floor(d / 60), mi = d % 60, ap = h >= 12 ? 'PM' : 'AM', h12 = h % 12 || 12;
    return h12 + ':' + (mi < 10 ? '0' : '') + mi + '<small>' + ap + '</small>';
  }
  function tick() {
    wows.forEach(function (el) {
      var v = reduce ? 1 : q(el); var p = Math.min(1, v * 1.15);
      el.style.setProperty('--q', p.toFixed(3));
      var t = el.querySelector('[data-clock]');
      if (t) {
        t.innerHTML = fmt(p);
        var lab = el.querySelector('[data-clock-label]');
        lab.textContent = p < .02 ? 'Resident pays rent.' : p < .98 ? 'Payment in motion.' : 'Funded. Money in your account.';
        var n = el.querySelectorAll('.node');
        n[0].classList.toggle('on', p > 0); n[1].classList.toggle('on', p > .34); n[2].classList.toggle('on', p > .98);
      }
    });
  }
  addEventListener('scroll', tick, { passive: true }); addEventListener('resize', tick); tick();
})();
