/* مؤثرات التنقل: اتجاه الانتقال، شريط تقدّم، تموّج على شريط التنقل */
(() => {
  'use strict';
  const ORDER = { 'chat.html': 1, 'index.html': 3, '': 3, 'news.html': 4, 'profile.html': 5 };
  const idx = u => { try { const p = new URL(u, location.href).pathname.split('/').pop(); return ORDER[p]; } catch { return undefined; } };
  const dirOf = (from, to) => { const a = idx(from), b = idx(to); if (a == null || b == null || a === b) return ''; return b > a ? 'next' : 'prev'; };
  addEventListener('pageswap', e => { try { if (e.activation?.entry?.url) document.documentElement.dataset.fx = dirOf(location.href, e.activation.entry.url); } catch { /* تجاهل */ } });
  addEventListener('pagereveal', e => { try { const from = navigation.activation?.from?.url; document.documentElement.dataset.fx = from ? dirOf(from, location.href) : ''; } catch { /* تجاهل */ } });
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || e.defaultPrevented || a.target === '_blank' || e.metaKey || e.ctrlKey) return;
    const u = new URL(a.href, location.href); if (u.origin !== location.origin || (u.pathname === location.pathname && u.hash)) return;
  }, true);
  /* تسريع التنقل: جلب مسبق للصفحات الأساسية، وعند لمس أي رابط داخلي */
  const pf = new Set();
  const prefetch = href => { try { const u = new URL(href, location.href); if (u.origin !== location.origin || pf.has(u.pathname) || u.pathname === location.pathname || !/\.html$|\/$/.test(u.pathname)) return; pf.add(u.pathname); const l = document.createElement('link'); l.rel = 'prefetch'; l.href = u.pathname; document.head.appendChild(l); } catch { /* تجاهل */ } };
  const hint = e => { const a = e.target.closest && e.target.closest('a[href]'); if (a) prefetch(a.href); };
  document.addEventListener('touchstart', hint, { passive: true, capture: true });
  // v182: بلا جلب خامل لصفحات كاملة؛ كان ينافس الصفحة الحالية ويسبب تعليقاً
})();
