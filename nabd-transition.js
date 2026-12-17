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

/* v206: شريط سفلي ثابت بلا دائرة/فقاعة متحركة.
   يظهر في الأقسام الرئيسية (الدردشة، الرئيسية، الذكاء الاصطناعي، الملف الشخصي)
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
  var page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  if (!/\.html$/.test(page)) page = 'index.html';
  document.documentElement.classList.toggle('nabd-nav-hidden', !!HIDDEN_PAGES[page]);
  try { sessionStorage.removeItem('nabd_nav_from'); } catch (e) {}
  function clean() {
    document.querySelectorAll('.nav-bubble, .nav-notch-svg').forEach(function (el) { el.remove(); });
    var nav = document.getElementById('bottomNav');
    if (nav) delete nav.dataset.notch;
  }
  clean();
  document.addEventListener('DOMContentLoaded', clean);
  addEventListener('pageshow', clean);
})();
