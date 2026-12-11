// Whitens only the tooth pixels of the AI smile illustration (media/smile.jpg, 1536x1024).
// Used by the whitening slider (cosmetic.html) and the plaque scrub-off (family.html).
function makeSmile(canvas, onReady) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const E = { cx: 776, cy: 480, rx: 660, ry: 215 };             // teeth sit inside this ellipse
  const ramp = (v, a, b) => Math.min(1, Math.max(0, (v - a) / (b - a)));
  const S = { ctx, mask: null, base: null, out: null, white: null, total: 0 };

  const im = new Image();
  im.onload = () => {
    const W = canvas.width = im.naturalWidth, H = canvas.height = im.naturalHeight;
    ctx.drawImage(im, 0, 0);
    S.base = ctx.getImageData(0, 0, W, H); S.out = ctx.createImageData(S.base);
    S.mask = new Float32Array(W * H); S.white = new Uint8ClampedArray(W * H * 3);
    const d = S.base.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, p = i * 4, r = d[p] / 255, g = d[p + 1] / 255, b = d[p + 2] / 255;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, c = mx - mn;
      const lum = .3 * d[p] + .59 * d[p + 1] + .11 * d[p + 2], L = lum + (255 - lum) * (.36 + .1 * (1 - lum / 255));
      S.white[i * 3] = L; S.white[i * 3 + 1] = L * .99; S.white[i * 3 + 2] = L * .975;   // natural white, keeps the tooth's own shading
      const e = ((x - E.cx) / E.rx) ** 2 + ((y - E.cy) / E.ry) ** 2;
      if (e > 1 || !c) continue;
      const s = c / (1 - Math.abs(2 * l - 1));
      const h = ((mx === r ? ((g - b) / c) % 6 : mx === g ? (b - r) / c + 2 : (r - g) / c + 4) * 60 + 360) % 360;
      // tooth = yellow hue; lips and gums are pink-red, so they stay out
      S.mask[i] = ramp(h, 17, 25) * (1 - ramp(h, 70, 85)) * ramp(l, .14, .28) * ramp(s, .05, .12) * (1 - ramp(e, .85, 1));
      S.total += S.mask[i];
    }
    console.assert(S.total > 20000, 'smile: no tooth pixels found');
    onReady && onReady(S);
  };
  im.src = 'media/smile.jpg';

  // amount(i) gives 0..1 whitening for pixel i; x0..x1 / y0..y1 limit the redraw
  S.paint = (amount, x0 = 0, y0 = 0, x1 = canvas.width, y1 = canvas.height) => {
    const W = canvas.width, a = S.base.data, o = S.out.data, w = S.white;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const i = y * W + x, p = i * 4, k = S.mask[i] && S.mask[i] * amount(i);
      o[p] = a[p] + (w[i * 3] - a[p]) * k; o[p + 1] = a[p + 1] + (w[i * 3 + 1] - a[p + 1]) * k;
      o[p + 2] = a[p + 2] + (w[i * 3 + 2] - a[p + 2]) * k; o[p + 3] = 255;
    }
    ctx.putImageData(S.out, 0, 0, x0, y0, x1 - x0, y1 - y0);
  };
  return S;
}

// whitening slider: <div class="play" data-smile="slider"> with canvas, input[type=range], .big
document.querySelectorAll('[data-smile="slider"]').forEach(box => {
  const cv = box.querySelector('canvas'), r = box.querySelector('input'), out = box.querySelector('.big');
  const shades = ['A3.5', 'A3', 'A2', 'A1', 'B1'];
  const S = makeSmile(cv, () => draw());
  const draw = () => { const t = r.value / 100; S.paint(() => t); out.textContent = shades[Math.round(t * 4)]; };
  r.addEventListener('input', () => requestAnimationFrame(draw));
});

// scrub-off: <div class="play" data-smile="scrub"> with canvas, .meter i, .done, button.reset
document.querySelectorAll('[data-smile="scrub"]').forEach(box => {
  const cv = box.querySelector('canvas'), bar = box.querySelector('.meter i'), done = box.querySelector('.done');
  let clean, got = 0;
  const S = makeSmile(cv, () => { clean = new Float32Array(cv.width * cv.height); S.paint(() => 0); });
  const R = 70;                                                     // brush radius in image pixels
  function scrub(e) {
    if (!clean) return;
    const b = cv.getBoundingClientRect(), x = (e.clientX - b.left) * cv.width / b.width, y = (e.clientY - b.top) * cv.height / b.height;
    const x0 = Math.max(0, x - R | 0), x1 = Math.min(cv.width, x + R | 0), y0 = Math.max(0, y - R | 0), y1 = Math.min(cv.height, y + R | 0);
    for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) {
      const dd = Math.hypot(xx - x, yy - y) / R; if (dd >= 1) continue;
      const i = yy * cv.width + xx, before = clean[i];
      clean[i] = Math.min(1, before + .3 * (1 - dd * dd));
      got += (clean[i] - before) * S.mask[i];
    }
    S.paint(i => clean[i], x0, y0, x1, y1);
    const pct = Math.min(1, got / S.total / .85);                   // 85% of the tooth area counts as done
    bar.style.width = pct * 100 + '%';
    done.classList.toggle('show', pct >= 1);
  }
  let down = false;
  cv.addEventListener('pointerdown', e => { down = true; cv.setPointerCapture(e.pointerId); scrub(e); });
  cv.addEventListener('pointermove', e => { if (down || e.pointerType === 'mouse') scrub(e); });
  addEventListener('pointerup', () => { down = false; });
  box.querySelector('.reset').addEventListener('click', () => { if (!clean) return; clean.fill(0); got = 0; S.paint(() => 0); bar.style.width = '0'; done.classList.remove('show'); });
});
