/* ============================================================
   Shared site settings (accent color + mouse-glow behavior)
   Persisted to localStorage so the admin page and the main
   site stay in sync. Load this BEFORE portfolio-script.js.
============================================================ */
(function (global) {
  var KEY = 'portfolioSettings';

  var DEFAULTS = {
    accent:      '#e7ba18', // saffron-500 (theme accent color)
    mouseRadius: 220,       // px reach of the cursor glow
    mouseGrow:   1,         // how much stars enlarge near cursor (0–3)
    mouseRepel:  1          // how strongly stars push away from cursor (0–3)
  };

  function load() {
    var stored = {};
    try { stored = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) {}
    var s = {};
    for (var k in DEFAULTS) s[k] = (k in stored) ? stored[k] : DEFAULTS[k];
    return s;
  }

  function save(s) {
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {}
  }

  /* ---- color helpers ---- */
  function hexToRgb(hex) {
    hex = String(hex).replace('#', '');
    if (hex.length === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    var n = parseInt(hex, 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }
  function toHex(v) {
    var s = Math.round(Math.max(0, Math.min(255, v))).toString(16);
    return s.length === 1 ? '0' + s : s;
  }
  /* mix a color toward white (amt>0) or black (amt<0), amt in -1..1 */
  function shade(rgb, amt) {
    var target = amt >= 0 ? 255 : 0;
    var t = Math.abs(amt);
    return {
      r: rgb.r + (target - rgb.r) * t,
      g: rgb.g + (target - rgb.g) * t,
      b: rgb.b + (target - rgb.b) * t
    };
  }
  function rgbStr(rgb) { return '#' + toHex(rgb.r) + toHex(rgb.g) + toHex(rgb.b); }

  /* Derive a saffron-style ramp from a single accent color and push it
     onto :root so every var(--saffron-*) reference recolors at once. */
  function applyAccent(accent) {
    var base = hexToRgb(accent);
    var root = document.documentElement;
    var ramp = {
      '--saffron-100': shade(base,  0.75),
      '--saffron-200': shade(base,  0.55),
      '--saffron-300': shade(base,  0.36),
      '--saffron-400': shade(base,  0.18),
      '--saffron-500': base,
      '--saffron-600': shade(base, -0.22),
      '--saffron-700': shade(base, -0.40)
    };
    for (var v in ramp) root.style.setProperty(v, rgbStr(ramp[v]));
  }

  function apply(s) {
    s = s || load();
    applyAccent(s.accent);
    try {
      global.dispatchEvent(new CustomEvent('settingschange', { detail: s }));
    } catch (e) {
      var ev = document.createEvent('CustomEvent');
      ev.initCustomEvent('settingschange', false, false, s);
      global.dispatchEvent(ev);
    }
  }

  function reset() {
    var d = {};
    for (var k in DEFAULTS) d[k] = DEFAULTS[k];
    save(d);
    apply(d);
    return d;
  }

  global.PortfolioSettings = {
    DEFAULTS: DEFAULTS,
    load: load,
    save: save,
    apply: apply,
    reset: reset
  };

  /* Apply accent immediately on load so there's no color flash. */
  applyAccent(load().accent);
}(window));
