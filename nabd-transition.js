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

/* v207: شريط سفلي بتأثير انتقال مضبوط — تجويف SVG + فقاعة تنزلق للقسم الحالي،
   مع انزلاق خفيف لمحتوى الصفحة باتجاه التنقل.
   يظهر في الدردشة والرئيسية والذكاء الاصطناعي والملف الشخصي وبقية الأقسام،
   ويختفي في الإعدادات وبوابة المشرفين والأخبار.
   إصلاحات عن النسخة القديمة: تهيئة واحدة فقط بلا حذف وإعادة إنشاء، بلا مراقب دائم،
   الفقاعة بلون التطبيق الأساسي لا ذهبية، والموضع يُحفظ كنسبة من العرض. */
(function () {
  'use strict';
  var HIDDEN_PAGES = {
    'settings.html': true,
    'news.html': true,
    'admin-dashboard.html': true,
    'supervision.html': true,
    'premium-admin.html': true
  };
  var page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  if (!/\.html$/.test(page)) page = 'index.html';
  var hidden = !!HIDDEN_PAGES[page];
  document.documentElement.classList.toggle('nabd-nav-hidden', hidden);
  if (hidden) return;

  var reduceMotion = false;
  try { reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var ease = function (k) { return 1 - Math.pow(1 - k, 3); };

  function notchPath(cx, W, H, dip) {
    var r = 20;
    if (!dip) {
      return 'M0 ' + H + ' V' + r + ' Q0 0 ' + r + ' 0 H' + (W - r) +
             ' Q' + W + ' 0 ' + W + ' ' + r + ' V' + H + ' Z';
    }
    /* عند القسمين الطرفيين (الدردشة/حسابي) وعلى الشاشات الضيقة يخرج التجويف
       عن حافة الشريط فيرسم انبعاجاً صغيراً زائداً بالزاوية؛ نضيّقه على مقاس
       المسافة المتاحة ونلغي استدارة الزاوية القريبة منه. */
    var half = Math.max(30, Math.min(44, cx - 2, W - cx - 2)), depth = 34;
    var s = half / 44, left = cx - half, right = cx + half;
    var start = left > r
      ? 'M0 ' + H + ' V' + r + ' Q0 0 ' + r + ' 0 H' + left
      : 'M0 ' + H + ' V0 H' + left;
    var end = right < W - r
      ? ' H' + (W - r) + ' Q' + W + ' 0 ' + W + ' ' + r + ' V' + H + ' Z'
      : ' H' + W + ' V' + H + ' Z';
    return start +
           ' C' + (cx - 32 * s) + ' 0 ' + (cx - 30 * s) + ' ' + depth + ' ' + cx + ' ' + depth +
           ' C' + (cx + 30 * s) + ' ' + depth + ' ' + (cx + 32 * s) + ' 0 ' + right + ' 0' +
           end;
  }

  function slidePage(fromIndex, toIndex) {
    if (reduceMotion || fromIndex == null || fromIndex === toIndex || page === 'chat.html') return;
    var main = document.querySelector('.app, main, .main-content');
    if (!main) return;
    /* الشريط RTL: زيادة المؤشر تعني الانتقال يساراً، فيدخل المحتوى من اليسار */
    main.style.setProperty('--nabd-slide-x', (toIndex > fromIndex ? -18 : 18) + 'px');
    main.classList.add('nabd-slide-in');
    setTimeout(function () { main.classList.remove('nabd-slide-in'); }, 380);
  }

  function init(nav) {
    if (!nav || nav.dataset.notch) return;
    var links = Array.prototype.slice.call(nav.querySelectorAll('.bottom-link'));
    if (!links.length) return;
    nav.dataset.notch = '1';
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

    var active = nav.querySelector('.bottom-link.active');
    if (!active) {
      /* صفحة مساعد نبض جزء من قسم الذكاء الاصطناعي، فتقف الفقاعة على AI */
      var activePage = page === 'assistant.html' ? 'ai.html' : page;
      active = links.filter(function (a) {
        return (a.getAttribute('href') || '').split('/').pop() === activePage;
      })[0] || null;
      if (active) active.classList.add('active');
    }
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
           { transform: 'translateY(6px) scale(.82)' },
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

    /* البدء من موضع القسم السابق ثم الانزلاق للقسم الحالي */
    var stored = null;
    try {
      stored = JSON.parse(sessionStorage.getItem('nabd_nav_from') || 'null');
      sessionStorage.removeItem('nabd_nav_from');
    } catch (e) {}
    if (active && stored && typeof stored.ratio === 'number' && nav.clientWidth) {
      cx = stored.ratio * nav.clientWidth;
      setIcon(links[stored.index] || active);
      paint(cx);
      requestAnimationFrame(function () { go(centerOf(active)); });
      slidePage(stored.index, activeIndex);
    } else {
      setIcon(active);
      paint(cx);
    }

    links.forEach(function (a) {
      a.addEventListener('pointerdown', function () {
        try {
          sessionStorage.setItem('nabd_nav_from', JSON.stringify({
            ratio: nav.clientWidth ? cx / nav.clientWidth : 0,
            index: activeIndex
          }));
        } catch (e) {}
      }, { passive: true });
    });

    var resizeTimer;
    addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        if (active) cx = centerOf(active);
        paint(cx);
      }, 80);
    }, { passive: true });
    addEventListener('pageshow', function (e) {
      if (e.persisted && active) { cx = centerOf(active); setIcon(active); paint(cx); }
    });
  }

  var nav = document.getElementById('bottomNav');
  if (nav && nav.querySelector('.bottom-link')) { init(nav); return; }
  /* بعض الصفحات تبني الشريط بعد التحميل: ننتظره مرة واحدة فقط */
  var observer = new MutationObserver(function () {
    var n = document.getElementById('bottomNav');
    if (n && n.querySelector('.bottom-link')) { observer.disconnect(); init(n); }
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
  setTimeout(function () { observer.disconnect(); }, 6000);
})();
