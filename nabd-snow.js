/* تأثير الثلج v186: ندفات DOM خفيفة وواضحة داخل التطبيق والمتصفح */
(function () {
  'use strict';
  var KEY = 'nabd_snow_v184';
  var on = true;
  try { on = localStorage.getItem(KEY) !== '0'; } catch (e) { /* تجاهل */ }
  var layer = null;
  function build() {
    if (layer) return layer;
    layer = document.createElement('div');
    layer.id = 'nabdSnow';
    layer.setAttribute('aria-hidden', 'true');
    var count = Math.min(22, Math.max(16, Math.round(innerWidth / 20)));
    for (var i = 0; i < count; i++) {
      var flake = document.createElement('span');
      flake.className = 'nabd-flake';
      var inner = document.createElement('i');
      inner.textContent = i % 3 === 0 ? '❅' : '❄';
      var size = 11 + Math.random() * 13;
      flake.style.left = (Math.random() * 100) + 'vw';
      flake.style.setProperty('--fall', (8 + Math.random() * 7) + 's');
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
})();
