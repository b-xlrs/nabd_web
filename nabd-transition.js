/* تنقّل سلس بين الأقسام: بلا شارة تحميل وبلا تعتيم.
   نجلب الصفحة مسبقاً عند أول لمس/مرور فوق الرابط فيبدأ الانتقال فوراً عند النقر. */
(function () {
  'use strict';
  var prefetched = {};
  function prefetch(href) {
    if (prefetched[href]) return;
    prefetched[href] = true;
    var link = document.createElement('link');
    link.rel = 'prefetch';
    link.as = 'document';
    link.href = href;
    document.head.appendChild(link);
  }
  function target(e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.target === '_blank' || a.hasAttribute('download')) return null;
    var u;
    try { u = new URL(a.href, location.href); } catch (x) { return null; }
    if (u.origin !== location.origin || !/\.html$/i.test(u.pathname) || u.pathname === location.pathname) return null;
    u.hash = '';
    return u.href;
  }
  ['pointerdown','touchstart'].forEach(function (type) {
    document.addEventListener(type, function (e) {
      var href = target(e);
      if (href) prefetch(href);
    }, { passive: true, capture: true });
  });
  /* تنظيف أي بقايا من نسخة سابقة كانت تعرض مؤشر التحميل */
  function clear() {
    document.documentElement.classList.remove('nav-out', 'nav-wait');
    var old = document.getElementById('navLoader');
    if (old) old.remove();
  }
  clear();
  /* v191: تجهيز صفحات الشريط السفلي وقت الخمول حتى يكون التنقل فورياً */
  var idle = window.requestIdleCallback || function (f) { return setTimeout(f, 400); };
  idle(function () { document.querySelectorAll('#bottomNav a[href$=".html"]').forEach(function (a) { var h = target({ target: a }); if (h) prefetch(h); }); });
  addEventListener('pageshow', clear);
})();

/* v200 شريط سفلي بتجويف SVG متحرك + فقاعة (نفس الكود المطلوب) */
(function () {
  'use strict';
  var ease = function (k) { return 1 - Math.pow(1 - k, 3); };
  function notch(cx, W, H) {
    return 'M0 ' + H + ' V26 Q0 0 26 0 H' + (cx - 74) + ' C' + (cx - 50) + ' 0 ' + (cx - 48) + ' 48 ' + cx + ' 48 C' + (cx + 48) + ' 48 ' + (cx + 50) + ' 0 ' + (cx + 74) + ' 0 H' + (W - 26) + ' Q' + W + ' 0 ' + W + ' 26 V' + H + ' Z';
  }
  function init() {
    var nav = document.getElementById('bottomNav'); if (!nav || nav.dataset.notch) return;
    var links = Array.prototype.slice.call(nav.querySelectorAll('.bottom-link')); if (!links.length) return;
    nav.dataset.notch = '1';
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'nav-notch-svg'); svg.setAttribute('preserveAspectRatio', 'none');
    var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    svg.appendChild(path); nav.insertBefore(svg, nav.firstChild);
    var bubble = document.createElement('span'); bubble.className = 'nav-bubble'; nav.appendChild(bubble);
    var cx = 0;
    function centerOf(el) { var r = el.getBoundingClientRect(), n = nav.getBoundingClientRect(); return r.left - n.left + r.width / 2; }
    function paint(x) {
      var W = nav.clientWidth, H = nav.clientHeight;
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      path.setAttribute('d', notch(x, W, H));
      bubble.style.left = x + 'px';
    }
    function go(el, ms) {
      ms = ms || 520; var from = cx || centerOf(el), to = centerOf(el), t0 = performance.now();
      try { bubble.animate([{ scale: 1 }, { scale: .55 }, { scale: 1 }], { duration: ms }); } catch (e) {}
      setTimeout(function () { bubble.innerHTML = el.querySelector('i,svg') ? el.querySelector('i,svg').outerHTML : ''; }, ms / 2);
      (function step(now) {
        var k = Math.min(1, (now - t0) / ms); cx = from + (to - from) * ease(k); paint(cx);
        if (k < 1) requestAnimationFrame(step);
      })(t0);
    }
    var active = nav.querySelector('.bottom-link.active') || links[0];
    cx = centerOf(active); paint(cx);
    bubble.innerHTML = active.querySelector('i,svg') ? active.querySelector('i,svg').outerHTML : '';
    links.forEach(function (a) { a.addEventListener('pointerdown', function () { try { sessionStorage.setItem('nabd_nav_from', String(cx)); } catch (e) {} }, { passive: true }); });
    try { var pf = parseFloat(sessionStorage.getItem('nabd_nav_from')); sessionStorage.removeItem('nabd_nav_from'); if (pf && Math.abs(pf - cx) > 4) { var target = cx; cx = pf; paint(cx); go(active); } } catch (e) {}
    addEventListener('resize', function () { var a = nav.querySelector('.bottom-link.active') || links[0]; cx = centerOf(a); paint(cx); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(init, 60); });
  else { setTimeout(init, 60); setTimeout(function(){var n=document.getElementById('bottomNav'); if(n){delete n.dataset.notch; var b=n.querySelector('.nav-bubble'),v=n.querySelector('.nav-notch-svg'); if(b)b.remove(); if(v)v.remove();} init();},700); }
  new MutationObserver(function () { init(); }).observe(document.body, { childList: true, subtree: false });
})();
