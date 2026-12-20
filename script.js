// Threshold demo: synthetic data, fixed seed, so every visit shows the same points.
(function () {
  var canvas = document.getElementById('lab-canvas');
  var range = document.getElementById('lab-range');
  var read = document.getElementById('lab-read');
  if (!canvas || !range || !read || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');

  var seed = 20260;
  function rand() { // mulberry32
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function gauss() { return Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand()); }
  function clamp(v) { return Math.min(0.99, Math.max(0.01, v)); }

  var pts = [], FRAUD = 24, NORMAL = 220, i;
  for (i = 0; i < NORMAL; i++) pts.push({ s: clamp(0.28 + 0.16 * gauss()), y: rand(), fraud: false });
  for (i = 0; i < FRAUD; i++) pts.push({ s: clamp(0.72 + 0.17 * gauss()), y: rand(), fraud: true });

  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ease = reduce ? 1 : 0, W = 0, H = 0, PAD = 14;
  var css = getComputedStyle(document.documentElement);
  var AMBER = css.getPropertyValue('--hi').trim() || '#ffffff';
  var SLATE = css.getPropertyValue('--slate-pt').trim() || '#7f95c2';

  function size() {
    var dpr = window.devicePixelRatio || 1;
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function diamond(x, y, r, fill) {
    ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.closePath();
    if (fill) ctx.fill(); else ctx.stroke();
  }

  function draw() {
    var t = range.value / 100, caught = 0, falseA = 0, p, x, y, a = ease;
    ctx.clearRect(0, 0, W, H);
    var tx = PAD + t * (W - 2 * PAD);
    ctx.fillStyle = 'rgba(127,149,194,.10)'; ctx.fillRect(tx, 0, W - tx, H);
    ctx.lineWidth = 1.5;
    for (var k = 0; k < pts.length; k++) {
      p = pts[k];
      x = PAD + p.s * (W - 2 * PAD);
      y = PAD + (0.5 + (p.y - 0.5) * a) * (H - 2 * PAD);
      ctx.globalAlpha = a;
      if (p.fraud) {
        ctx.fillStyle = AMBER; ctx.strokeStyle = AMBER;
        if (p.s >= t) { caught++; diamond(x, y, 6, true); } else diamond(x, y, 6, false);
      } else {
        ctx.fillStyle = SLATE; ctx.strokeStyle = AMBER;
        ctx.beginPath(); ctx.arc(x, y, 3.2, 0, 6.2832); ctx.fill();
        if (p.s >= t) { falseA++; ctx.beginPath(); ctx.arc(x, y, 6, 0, 6.2832); ctx.stroke(); }
      }
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = AMBER; ctx.lineWidth = 2; ctx.shadowColor = AMBER; ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.moveTo(tx, 0); ctx.lineTo(tx, H); ctx.stroke(); ctx.shadowBlur = 0;
    return { caught: caught, falseA: falseA };
  }

  function update() {
    var r = draw();
    var txt = 'Caught <b>' + r.caught + '</b> of ' + FRAUD + ' fraud · <b>' + r.falseA + '</b> false alerts';
    if (read.innerHTML !== txt) read.innerHTML = txt;
    range.setAttribute('aria-valuetext', 'Threshold ' + (range.value / 100).toFixed(2) + ': caught ' + r.caught + ' of ' + FRAUD + ' fraud, ' + r.falseA + ' false alerts');
  }

  size(); update();
  window.addEventListener('resize', function () { size(); update(); });
  range.addEventListener('input', update);

  if (!reduce) { // points settle in once
    var start = null;
    (function step(ts) {
      if (start === null) start = ts;
      var k = Math.min(1, (ts - start) / 900);
      ease = 1 - Math.pow(1 - k, 3);
      update();
      if (k < 1) requestAnimationFrame(step);
    })(performance.now());
  }
})();
