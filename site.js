// Shared behaviour for every page of the Skopp site.

// review mode: open any page with #review to see the yellow draft notes (remembered for the browser tab)
const review = () => { let on = location.hash === '#review';
  try { on = on || !!sessionStorage.skoppReview; if (on) sessionStorage.skoppReview = 1; } catch (e) {}
  document.documentElement.classList.toggle('review', on); };
addEventListener('hashchange', review); review();

// header: solid once the walk-in has scrolled away (home), always solid elsewhere
const head = document.querySelector('header');
const walkEl = document.getElementById('walk');
const solid = () => head.classList.toggle('solid', !walkEl || walkEl.getBoundingClientRect().bottom < 80);
addEventListener('scroll', () => requestAnimationFrame(solid), { passive: true });
solid();

// phone menu
const menuBtn = document.querySelector('.menu-btn');
if (menuBtn) menuBtn.addEventListener('click', () => {
  const open = head.classList.toggle('menu-open');
  menuBtn.setAttribute('aria-expanded', open);
  menuBtn.textContent = open ? 'Close' : 'Menu';
});

// plans he takes (from his 2024 site); unions are matched by their common names too
const PLANS = ['MetLife', 'Cigna', 'Delta Dental', 'Aetna', 'GHI', 'Guardian', 'CSEA', 'UFT', 'PBA', 'DSNY', 'FDNY', 'DEA', 'AARP', 'AIG', 'Assurant', 'Blue Cross Blue Shield', 'GEHA', 'Principal', 'SIDS', 'Sun Life', 'United Concordia', 'UnitedHealthcare'];
// plans he does not take (checked first, so "Horizon BCBS" is not matched as Blue Cross)
const ALIASES = {
  'anthem': null, 'healthplex': null, 'health plex': null, 'horizon': null,
  'nypd': 'PBA', 'police': 'PBA', 'pba': 'PBA', 'bcbs': 'Blue Cross Blue Shield', 'blue cross': 'Blue Cross Blue Shield', 'blue shield': 'Blue Cross Blue Shield',
  'local 3': 'Blue Cross Blue Shield', 'federal': 'Blue Cross Blue Shield', 'teachers': 'UFT', 'sanitation': 'DSNY', 'fire': 'FDNY', 'detective': 'DEA', 'civil service': 'CSEA', 'united health': 'UnitedHealthcare', 'uhc': 'UnitedHealthcare',
  'emblem': 'GHI', 'met life': 'MetLife', 'sunlife': 'Sun Life'
};
// unions and the carrier each one goes through, from Dr. Skopp's notes
const CARRIER = { UFT: 'Cigna', AARP: 'Delta Dental', PBA: 'Cigna', DSNY: 'Delta and United', FDNY: 'MetLife', DEA: 'MetLife' };
const norm = s => s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
function findPlan(q) {
  const n = norm(q);
  if (n.length < 2) return null;
  for (const [k, v] of Object.entries(ALIASES)) if (n.includes(k)) return v;
  return PLANS.find(p => norm(p).includes(n) || n.includes(norm(p))) || null;
}
// self-check for the matcher
console.assert(findPlan('NYPD') === 'PBA' && findPlan('delta') === 'Delta Dental' && findPlan('bcbs federal') === 'Blue Cross Blue Shield' && findPlan('Medicaid') === null && findPlan('sanitation') === 'DSNY' && findPlan('teachers') === 'UFT' && findPlan('FDNY') === 'FDNY' && findPlan('a') === null && findPlan('Horizon BCBS') === null && findPlan('anthem') === null && findPlan('health plex') === null && findPlan('guardian') === 'Guardian', 'plan matcher');

document.querySelectorAll('.checker').forEach(f => {
  const input = f.querySelector('input'), out = f.querySelector('.result');
  const list = document.getElementById('plan-list');
  if (list && !list.children.length) list.innerHTML = PLANS.map(p => '<option value="' + p + '">').join('');
  const run = () => {
    const q = input.value.trim();
    if (!q) { out.className = 'result'; out.textContent = ''; return; }
    const hit = findPlan(q);
    out.className = 'result ' + (hit ? 'yes' : 'no');
    out.textContent = hit
      ? 'Yes, ' + hit + (CARRIER[hit] ? ' (through ' + CARRIER[hit] + ')' : '') + ' is on our list. Call (718) 982-5230 and we\'ll check your benefits.'
      : 'We don\'t see that one on our list. Call (718) 982-5230. With insurance or without, we\'ll still work with you.';
  };
  input.addEventListener('input', run);
  f.addEventListener('submit', e => { e.preventDefault(); run(); });
});

// plan strip: list written twice so the -50% slide loops seamlessly
const strip = document.querySelector('.strip div');
if (strip) strip.innerHTML = [...PLANS, ...PLANS].map(p => '<span>' + p + '</span>').join('');

// count-up numbers
function count(el) {
  const to = +el.dataset.to, dp = +(el.dataset.dp || 0), from = to >= 1000 ? to - 40 : 0, t0 = performance.now();
  const step = t => { const k = Math.min(1, (t - t0) / 1400), e = 1 - Math.pow(1 - k, 3);
    el.textContent = (from + (to - from) * e).toFixed(dp) + (el.dataset.plus && k === 1 ? '+' : '');
    if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

// entrances fire once, when each piece comes on screen
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  e.target.classList.add('in'); io.unobserve(e.target);
  e.target.querySelectorAll('[data-to]').forEach(count);
}), { threshold: 0.05 });
document.querySelectorAll('.rv').forEach(el => io.observe(el));

// home service cards: tap shows the list first on touch screens, second tap follows the link
document.querySelectorAll('.card').forEach(c => c.addEventListener('click', e => {
  if (matchMedia('(hover: none)').matches && !c.classList.contains('open')) { e.preventDefault(); c.classList.add('open'); }
}));

// today's hours and open/closed, in New York time
const hours = document.getElementById('hours');
if (hours) {
  const ny = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/New_York' }));
  const d = ny.getDay(), h = ny.getHours() + ny.getMinutes() / 60;
  const close = { 1: 19.5, 2: 19.5, 3: 14, 4: 19.5, 5: 14 }[d];
  const open = close !== undefined && h >= 9 && h < close;
  hours.querySelector('tr[data-day="' + d + '"]').classList.add('today');
  document.querySelectorAll('#openNow, #openNow2').forEach(b => {   // Visit panel and the closing section
    b.textContent = open ? 'Open now' : 'Closed now';
    b.classList.toggle('closed', !open);
  });
}

// home: "What worries you most?" chips, one answer at a time
(() => {
  const box = document.getElementById('worry'); if (!box) return;
  const W = [
    ['Needles', 'We put numbing gel on your gum first, so most people hardly feel the needle.'],
    ['Pain', 'If anything hurts, raise your hand and we\'ll stop right away.'],
    ['The sounds', 'You\'re welcome to bring headphones, and we\'ll let you know before we use anything loud.'],
    ['It\'s been years', 'That\'s okay. A lot of our patients waited a long time. We\'ll take a look and go over what you need.'],
    ['A dentist hurt me before', 'Tell us what happened. Your first visit can be just a talk, with no treatment.'],
    ['My kid is scared', 'Your child can sit in the chair and look around first. We don\'t start until they\'re ready.']];
  box.innerHTML = W.map((w, i) => `<button type="button" aria-pressed="${!i}">${w[0]}</button>`).join('');
  const btns = [...box.children], out = document.getElementById('nerve-a');
  const pick = i => { btns.forEach((b, j) => b.setAttribute('aria-pressed', j === i)); out.textContent = W[i][1]; };
  btns.forEach((b, i) => b.addEventListener('click', () => pick(i)));
  pick(0);
  console.assert(btns.length === W.length && out.textContent === W[0][1], 'worry chips');
})();

// home "What we do": each card cross-fades through photos of its services; pointing at a service in the list shows its photo
document.querySelectorAll('.rot').forEach((c, i) => {
  const imgs = [...c.querySelectorAll(':scope > img')], tag = c.querySelector('.svc');
  let n = 0, hold = false;
  // page banners get one progress dash per photo
  const dots = c.matches('.hero-rot') ? Object.assign(c.appendChild(document.createElement('div')), { className: 'dots', innerHTML: imgs.map((_, j) => j ? '<i></i>' : '<i class="on"></i>').join('') }).children : [];
  const show = k => { imgs[n].classList.remove('on'); dots[n]?.classList.remove('on'); n = k; imgs[n].classList.add('on'); dots[n]?.classList.add('on'); tag.textContent = imgs[n].dataset.svc; };
  c.querySelectorAll('li[data-i]').forEach(li => li.addEventListener('pointerenter', () => show(+li.dataset.i)));
  c.addEventListener('pointerenter', () => hold = true);
  c.addEventListener('pointerleave', () => hold = false);
  console.assert([...c.querySelectorAll('li[data-i]')].every(li => imgs[+li.dataset.i]), 'card photo index');
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
    setInterval(() => hold || show((n + 1) % imgs.length), 3600);   // same beat for all three cards
});
