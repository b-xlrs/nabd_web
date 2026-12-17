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
  ['pointerdown','touchstart','pointerover'].forEach(function (type) {
    document.addEventListener(type, function (e) {
      var href = target(e);
      if (href) prefetch(href);
      if (type === 'pointerdown' && href) {
        /* تحرير المعالج لحظة التنقل: إيقاف الثلج والحركات الزخرفية */
        document.documentElement.classList.add('nabd-leaving');
      }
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

/* v210: شريط سفلي بتأثير انزلاق — تجويف SVG + فقاعة خضراء تنزلق للقسم الحالي،
   فوق قاعدة نظيفة: أيقونات ظاهرة، بلا دائرة ذهبية، وبلا قواعد ثيمات متعارضة.
   يظهر في الدردشة والرئيسية والذكاء الاصطناعي والملف الشخصي وبقية الأقسام،
   ويختفي في الإعدادات وبوابة المشرفين والأخبار. */
(function () {
  'use strict';
  var HIDDEN_PAGES = {
    'settings.html': true,
    'news.html': true,
    'admin-dashboard.html': true,
    'supervision.html': true,
    'premium-admin.html': true
  };
  var ORDER = { 'chat.html': 0, 'ai.html': 1, 'assistant.html': 1, 'index.html': 2, 'news.html': 3, 'profile.html': 4 };
  var page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  if (!/\.html$/.test(page)) page = 'index.html';
  var hidden = !!HIDDEN_PAGES[page];
  document.documentElement.classList.toggle('nabd-nav-hidden', hidden);
  if (hidden) return;

  var reduceMotion = false;
  try { reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var ease = function (k) { return 1 - Math.pow(1 - k, 3); };
  var toIndex = ORDER[page];

  var stored = null;
  try {
    stored = JSON.parse(sessionStorage.getItem('nabd_nav_from') || 'null');
    sessionStorage.removeItem('nabd_nav_from');
  } catch (e) {}

  /* انزلاق محتوى الصفحة باتجاه القسم الجديد */
  if (!reduceMotion && stored && typeof stored.index === 'number' &&
      typeof toIndex === 'number' && stored.index !== toIndex && page !== 'chat.html') {
    var slide = function () {
      var main = document.querySelector('.app, main, .main-content');
      if (!main) return;
      main.style.setProperty('--nabd-slide-x', (toIndex > stored.index ? -18 : 18) + 'px');
      main.classList.add('nabd-slide-in');
      setTimeout(function () { main.classList.remove('nabd-slide-in'); }, 380);
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', slide);
    else slide();
  }

  function notchPath(cx, W, H, dip) {
    var r = 20;
    if (!dip) {
      return 'M0 ' + H + ' V' + r + ' Q0 0 ' + r + ' 0 H' + (W - r) +
             ' Q' + W + ' 0 ' + W + ' ' + r + ' V' + H + ' Z';
    }
    /* التجويف ينضغط عند الطرفين حتى لا يخرج عن الشريط */
    var halfL = Math.min(46, Math.max(28, cx - 4));
    var halfR = Math.min(46, Math.max(28, W - cx - 4));
    var depth = 36;
    return 'M0 ' + H + ' V' + r + ' Q0 0 ' + r + ' 0 H' + (cx - halfL) +
           ' C' + (cx - halfL * 0.72) + ' 0 ' + (cx - 30) + ' ' + depth + ' ' + cx + ' ' + depth +
           ' C' + (cx + 30) + ' ' + depth + ' ' + (cx + halfR * 0.72) + ' 0 ' + (cx + halfR) + ' 0' +
           ' H' + (W - r) + ' Q' + W + ' 0 ' + W + ' ' + r + ' V' + H + ' Z';
  }

  var state = null;
  function init(nav) {
    var links = Array.prototype.slice.call(nav.querySelectorAll('.bottom-link'));
    if (!links.length) return;
    if (state && state.nav === nav && nav.querySelector('.nav-bubble') && nav.querySelector('.nav-notch-svg')) return;

    nav.querySelectorAll('.nav-bubble, .nav-notch-svg').forEach(function (el) { el.remove(); });
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'nav-notch-svg');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('aria-hidden', 'true');
    var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    svg.appendChild(path);
    nav.insertBefore(svg, nav.firstChild);
    var bubble = document.createElement('span');
    bubble.className = 'nav-bubble';
    bubble.setAttribute('aria-hidden', 'true');
    nav.appendChild(bubble);
    nav.classList.add('has-notch');

    /* القسم الحالي من اسم الصفحة، لا من كلاس قد يتأخر */
    var activePage = page === 'assistant.html' ? 'ai.html' : page;
    var active = links.filter(function (a) {
      return (a.getAttribute('href') || '').split('/').pop() === activePage;
    })[0] || nav.querySelector('.bottom-link.active') || null;
    links.forEach(function (a) { a.classList.toggle('active', a === active); });
    var activeIndex = active ? links.indexOf(active) : -1;

    function centerOf(el) {
      var r = el.getBoundingClientRect(), n = nav.getBoundingClientRect();
      return r.left - n.left + r.width / 2;
    }
    var cx = active ? centerOf(active) : nav.clientWidth / 2;
    function setIcon(el) {
      var icon = el && el.querySelector('i, svg');
      bubble.innerHTML = icon ? icon.outerHTML : '';
    }
    function paint(x) {
      var W = nav.clientWidth, H = nav.clientHeight;
      if (!W || !H) return;
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      path.setAttribute('d', notchPath(x, W, H, !!active));
      bubble.style.left = x + 'px';
      bubble.style.display = active ? '' : 'none';
    }
    function go(to, ms) {
      ms = reduceMotion ? 0 : (ms || 520);
      var from = cx;
      if (!ms || Math.abs(to - from) < 4) { cx = to; paint(cx); setIcon(active); return; }
      try {
        bubble.animate(
          [{ transform: 'translateY(0) scale(1)' },
           { transform: 'translateY(7px) scale(.8)' },
           { transform: 'translateY(0) scale(1)' }],
          { duration: ms, easing: 'ease-in-out' }
        );
      } catch (e) {}
      setTimeout(function () { setIcon(active); }, ms / 2);
      var t0 = performance.now();
      (function step(now) {
        var k = Math.min(1, (now - t0) / ms);
        cx = from + (to - from) * ease(k);
        paint(cx);
        if (k < 1) requestAnimationFrame(step);
      })(t0);
    }

    state = { nav: nav, active: active, centerOf: centerOf, paint: paint, setIcon: setIcon,
              getCx: function () { return cx; }, setCx: function (v) { cx = v; } };

    if (active && stored && typeof stored.ratio === 'number' && nav.clientWidth && !state.animated) {
      state.animated = true;
      cx = stored.ratio * nav.clientWidth;
      setIcon(links[stored.index] || active);
      paint(cx);
      requestAnimationFrame(function () { go(centerOf(active)); });
    } else {
      setIcon(active);
      paint(cx);
    }
  }

  function ensure() {
    var nav = document.getElementById('bottomNav');
    if (nav) init(nav);
  }
  ensure();
  document.addEventListener('DOMContentLoaded', ensure);
  /* الشريط قد يُعاد بناؤه بعد التحميل: نعيد تركيب التأثير عند الحاجة فقط */
  var pending = false;
  new MutationObserver(function () {
    if (pending) return;
    var nav = document.getElementById('bottomNav');
    if (nav && nav.querySelector('.bottom-link') &&
        (!nav.querySelector('.nav-bubble') || !nav.querySelector('.nav-notch-svg'))) {
      pending = true;
      requestAnimationFrame(function () { pending = false; ensure(); });
    }
  }).observe(document.documentElement, { childList: true, subtree: true });

  document.addEventListener('pointerdown', function (e) {
    var a = e.target.closest && e.target.closest('#bottomNav a[href]');
    if (!a || !state) return;
    try {
      sessionStorage.setItem('nabd_nav_from', JSON.stringify({
        ratio: state.nav.clientWidth ? state.getCx() / state.nav.clientWidth : 0,
        index: typeof toIndex === 'number' ? toIndex : -1
      }));
    } catch (err) {}
  }, { passive: true, capture: true });

  var resizeTimer;
  addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      if (state && state.active) { state.setCx(state.centerOf(state.active)); state.paint(state.getCx()); }
    }, 80);
  }, { passive: true });
  addEventListener('pageshow', function (e) {
    if (e.persisted && state && state.active) {
      state.setCx(state.centerOf(state.active));
      state.setIcon(state.active);
      state.paint(state.getCx());
    }
  });
})();
