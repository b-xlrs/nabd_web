/* نبض التفوق SPA v220: تنقل داخلي فوري بين الأقسام دون إعادة تحميل.
   المدخل الوحيد index.html، والمسار بالهاش #/chat حتى يعمل التحديث وزر الرجوع.
   الصفحات تُجلب مرة واحدة وتُحفظ عقدها بالذاكرة مع حالة التمرير. */
(() => {
  'use strict';
  if (window.__nabdSpa) return;
  window.__nabdSpa = true;

  const ALLOWED = new Set(['index', 'chat', 'ai', 'news', 'profile']); // مرحلة أولى حذرة: الشريط السفلي فقط
  const cache = new Map();       // route -> {nodes:[], scroll, title, bodyClass}
  const loadedScripts = new Set([...document.scripts].map(s => s.src).filter(Boolean));
  const loadedStyles = new Set([...document.querySelectorAll('link[rel="stylesheet"]')].map(l => l.href));
  let current = 'index';
  let navigating = false;

  const root = document.createElement('div');
  root.id = 'spaRoot';
  // انقل محتوى الرئيسية الحالي داخل الجذر دون إعادة إنشائه
  while (document.body.firstChild) root.appendChild(document.body.firstChild);
  document.body.appendChild(root);
  const shellNav = root.querySelector('#bottomNav');
  if (shellNav) document.body.appendChild(shellNav);
  cache.set('index', { nodes: [...root.childNodes], scroll: 0, title: document.title, bodyClass: document.body.className });

  const style = document.createElement('style');
  style.textContent = '#spaRoot{animation:nabdSpaIn .22s ease both}@keyframes nabdSpaIn{from{opacity:.35;transform:translateY(6px)}to{opacity:1;transform:none}}#spaBar{position:fixed;top:0;right:0;height:3px;width:0;background:linear-gradient(90deg,#0b6a3b,#c9a227);z-index:99999;transition:width .25s ease}';
  document.head.appendChild(style);
  const bar = document.createElement('div'); bar.id = 'spaBar'; document.body.appendChild(bar);
  const progress = p => { bar.style.width = p + '%'; if (p >= 100) setTimeout(() => bar.style.width = '0', 250); };

  const routeOf = href => {
    try {
      const u = new URL(href, location.href);
      if (u.origin !== location.origin) return null;
      const m = u.pathname.match(/\/([^\/]+)\.html$/);
      if (!m) return null;
      return ALLOWED.has(m[1]) ? m[1] : null;
    } catch { return null; }
  };

  async function ensureStyles(doc) {
    for (const l of doc.querySelectorAll('link[rel="stylesheet"][href]')) {
      const href = new URL(l.getAttribute('href'), location.href).href;
      if (loadedStyles.has(href)) continue;
      loadedStyles.add(href);
      const el = document.createElement('link');
      el.rel = 'stylesheet'; el.href = href;
      document.head.appendChild(el);
    }
  }

  async function runScripts(doc, route) {
    const scripts = [...doc.querySelectorAll('script')];
    for (const s of scripts) {
      const src = s.getAttribute('src');
      if (src) {
        const abs = new URL(src, location.href).href;
        if (loadedScripts.has(abs)) continue;
        loadedScripts.add(abs);
        await new Promise(res => {
          const el = document.createElement('script');
          el.src = abs; el.onload = res; el.onerror = res;
          document.body.appendChild(el);
        });
      } else if (s.textContent.trim()) {
        const key = route + ':' + s.textContent.length + ':' + s.textContent.slice(0, 60);
        if (loadedScripts.has(key)) continue;
        loadedScripts.add(key);
        try { (0, eval)(s.textContent); } catch (e) { console.warn('[spa]', route, e.message); }
      }
    }
  }

  async function load(route) {
    if (cache.has(route)) return cache.get(route);
    progress(40);
    const res = await fetch(route + '.html', { credentials: 'same-origin' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const html = await res.text();
    const doc = new DOMParser().parseFromString(html, 'text/html');
    await ensureStyles(doc);
    doc.querySelectorAll('#bottomNav').forEach(el => el.remove());
    const entry = {
      nodes: [...doc.body.childNodes].filter(n => !(n.nodeType === 1 && (n.tagName === 'SCRIPT' || n.id === 'bottomNav'))),
      scroll: 0,
      title: doc.title || document.title,
      bodyClass: doc.body.className,
      doc
    };
    cache.set(route, entry);
    progress(75);
    return entry;
  }

  async function show(route, push) {
    if (navigating || route === current) return;
    navigating = true;
    try {
      const prev = cache.get(current);
      if (prev) prev.scroll = window.scrollY;
      const entry = await load(route);
      document.querySelectorAll('body > .modal-backdrop, body > .nabd-transition-overlay').forEach(el => el.remove());
      root.replaceChildren(...entry.nodes);
      document.body.className = entry.bodyClass;
      document.title = entry.title;
      current = route;
      if (entry.doc) { const d = entry.doc; entry.doc = null; await runScripts(d, route); }
      if (shellNav) shellNav.querySelectorAll('a[href]').forEach(a => {
        const r = routeOf(a.href);
        a.classList.toggle('active', r === route);
        if (r === route) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
      });
      document.dispatchEvent(new CustomEvent('nabd:page', { detail: { route } }));
      window.scrollTo(0, entry.scroll || 0);
      if (push) history.pushState({ route }, '', route === 'index' ? location.pathname : '#/' + route);
      progress(100);
    } catch (e) {
      console.warn('[spa] fallback full navigation', e);
      location.href = route + '.html';
    } finally { navigating = false; }
  }

  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
    const route = routeOf(a.href);
    if (!route) return;
    e.preventDefault();
    show(route, true);
  }, true);

  window.addEventListener('popstate', e => {
    // نافذة منبثقة مفتوحة: أغلقها بدل الرجوع
    const modal = document.querySelector('.modal-backdrop.show, dialog[open]');
    if (modal) {
      if (modal.tagName === 'DIALOG') modal.close();
      else modal.classList.remove('show');
      history.pushState({ route: current }, '', current === 'index' ? location.pathname : '#/' + current);
      return;
    }
    const route = (e.state && e.state.route) || (location.hash.match(/^#\/([\w-]+)/) || [])[1] || 'index';
    show(route, false);
  });

  history.replaceState({ route: 'index' }, '', location.href);
  const initial = (location.hash.match(/^#\/([\w-]+)/) || [])[1];
  if (initial && initial !== 'index' && ALLOWED.has(initial)) show(initial, false);

  window.NabdSPA = { go: r => show(r, true), current: () => current };
})();
