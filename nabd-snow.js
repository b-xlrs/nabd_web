/* تأثير الثلج v186: ندفات DOM خفيفة وواضحة داخل التطبيق والمتصفح */
(function () {
  'use strict';
  var KEY = 'nabd_snow_v184';
  var on = true;
  try { on = localStorage.getItem(KEY) !== '0'; } catch (e) { /* تجاهل */ }
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) on = false;
  var layer = null;
  function build() {
    if (layer) return layer;
    layer = document.createElement('div');
    layer.id = 'nabdSnow';
    layer.setAttribute('aria-hidden', 'true');
    var count = Math.min(16, Math.max(10, Math.round(innerWidth / 26))); /* v218: ثلج خفيف لا يعلّق الأجهزة الضعيفة */
    for (var i = 0; i < count; i++) {
      var flake = document.createElement('span');
      flake.className = 'nabd-flake';
      var inner = document.createElement('i');
      inner.textContent = ['❄','❅','❆','✻'][i % 4];
      var size = 9 + Math.random() * 18;
      flake.style.left = (Math.random() * 100) + 'vw';
      flake.style.setProperty('--fall', (7 + Math.random() * 8) + 's');
      flake.style.setProperty('--delay', (-Math.random() * 14) + 's');
      inner.style.fontSize = size + 'px';
      inner.style.opacity = String(.68 + Math.random() * .32);
      inner.style.setProperty('--sway', (2.2 + Math.random() * 2.4) + 's');
      inner.style.setProperty('--sdelay', (-Math.random() * 3) + 's');
      flake.appendChild(inner);
      layer.appendChild(flake);
    }
    document.body.appendChild(layer);
    return layer;
  }
  function apply() {
    document.documentElement.classList.toggle('snow-on', on);
    if (on) build().style.display = '';
    else if (layer) layer.style.display = 'none';
  }
  window.nabdSnowSet = function (v) {
    try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) { /* تجاهل */ }
    on = !!v;
    apply();
  };
  window.nabdSnowOn = function () { return on; };
  function init() {
    var sw = document.getElementById('nabdSnowSwitch');
    if (sw) {
      sw.checked = on;
      sw.addEventListener('change', function () { window.nabdSnowSet(sw.checked); });
    }
    apply();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  document.addEventListener('visibilitychange', function () {
    if (layer) layer.style.display = document.hidden ? 'none' : '';
  });
  /* أداء: إيقاف الثلج أثناء التمرير/اللمس حتى لا ينافس التحكم */
  var resumeT = 0;
  var pauseSnow = function () {
    if (!layer || !on) return;
    layer.style.visibility = 'hidden';
    clearTimeout(resumeT);
    resumeT = setTimeout(function () { if (layer) layer.style.visibility = ''; }, 450);
  };
  window.addEventListener('scroll', pauseSnow, { passive: true, capture: true });
  window.addEventListener('touchmove', pauseSnow, { passive: true });
})();
