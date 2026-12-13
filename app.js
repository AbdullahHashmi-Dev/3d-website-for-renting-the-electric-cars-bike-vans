// EcoDrive app demo: every functional requirement becomes a working, front-end-only screen here.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const root = $('#appdemo'), scr = $('#app-screen');
  if (!root) return;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const toast = m => window.showToast && window.showToast(m);

  // ---- mock database (kept in the browser) ----
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem('ed_' + k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem('ed_' + k, JSON.stringify(v)); } catch {} },
    clear() { try { Object.keys(localStorage).filter(k => k.startsWith('ed_')).forEach(k => localStorage.removeItem(k)); } catch {} }
  };
  let users = store.get('users', []);
  let lots = store.get('lots', null), bikes = store.get('bikes', null), rides = store.get('rides', []), rate = store.get('rate', { base: 50, perMin: 10 }), payments = store.get('payments', []), alerts = store.get('alerts', []), rateLog = store.get('rateLog', []);
  const active = () => me && rides.filter(r => r.userId === me.id && r.status === 'Active').pop();
  const clock = t => new Date(t).toLocaleTimeString('en-GB');
  const unpaid = () => me && rides.find(r => r.userId === me.id && r.status === 'Unpaid');

  async function hash(p) {          // the real system uses bcrypt (NFR-05); the demo never stores the plain password
    try {
      const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(p));
      return 'sha256:' + [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
    } catch { let h = 5381; for (const c of p) h = (h * 33 ^ c.charCodeAt(0)) >>> 0; return 'demo:' + h.toString(16); }
  }

  // ---- tiny router ----
  const screens = {};
  const go = (n, d) => screens[n](d);
  function show(html, bind) {
    scr.innerHTML = html; scr.scrollTop = 0;
    scr.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => go(b.dataset.go)));
    scr.querySelectorAll('[data-soon]').forEach(b => b.addEventListener('click', () => toast(b.dataset.soon + ' is added in a later step')));
    if (bind) bind();
  }

  // ---- FR-01 Register account ----
  const LOCK_MS = 10 * 60 * 1000;
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  screens.welcome = () => show(`
    <div class="app-hero"><div class="app-logo">Eco<span>Drive</span></div>
    <p>Rent an e-bike from home to campus. Pay for the minutes you ride, then leave it in a parking lot.</p></div>
    <button class="app-btn" data-go="register">Create account</button>
    <button class="app-btn ghost" data-go="login">Log in</button>
    <p class="app-note">Demo build · front end only</p>`);

  screens.register = () => show(`
    <div class="app-top"><button class="app-back" data-go="welcome" aria-label="Back">←</button><span>Register</span></div>
    <form id="reg" novalidate>
      <div class="app-banner" id="reg-err" role="alert" hidden></div>
      <label>Full name<input name="fullname" autocomplete="name" maxlength="50" placeholder="Ali Khan"></label>
      <label>Student ID<input name="sid" maxlength="20" placeholder="LGU-2026-0451"></label>
      <label>University email<input name="email" type="email" autocomplete="email" placeholder="ali.khan@lgu.edu.pk"></label>
      <label>Phone number<input name="phone" type="tel" autocomplete="tel" maxlength="15" placeholder="03001234567"></label>
      <label>Password<span class="app-pw"><input name="password" type="password" autocomplete="new-password" placeholder="At least 8 characters"><button type="button" id="pw-eye" aria-label="Show password">Show</button></span></label>
      <button class="app-btn" type="submit">Register</button>
    </form>`, () => {
    const f = $('#reg'), box = $('#reg-err'), inp = k => f.elements[k];
    $('#pw-eye').onclick = e => { const p = inp('password'), on = p.type === 'password'; p.type = on ? 'text' : 'password'; e.target.textContent = on ? 'Hide' : 'Show'; };
    f.addEventListener('input', e => { e.target.classList.remove('bad'); box.hidden = true; });
    const fail = (m, keys) => {
      box.textContent = m; box.hidden = false;
      ['fullname', 'sid', 'email', 'phone', 'password'].forEach(k => inp(k).classList.toggle('bad', keys.includes(k)));
      inp(keys[0]).focus();
    };
    f.onsubmit = async e => {
      e.preventDefault();
      const v = {}; ['fullname', 'sid', 'email', 'phone', 'password'].forEach(k => v[k] = k === 'password' ? inp(k).value : inp(k).value.trim());
      const empty = Object.keys(v).filter(k => !v[k]);
      if (empty.length) return fail('All fields are required.', empty);                                  // VM-03
      if (!EMAIL.test(v.email)) return fail('Enter a valid email address.', ['email']);                  // VM-01
      if (v.password.length < 8) return fail('Password must be at least 8 characters.', ['password']); // VM-02
      const u = { id: users.length + 1, name: v.fullname, studentId: v.sid, email: v.email.toLowerCase(), phone: v.phone,
        passwordHash: await hash(v.password), role: 'Student', status: 'Active', createdAt: new Date().toISOString() };
      users.push(u); store.set('users', users);
      go('registered', u);
    };
  });

  screens.registered = u => show(`
    <div class="app-center"><div class="app-ok">✓</div><h2>Account created</h2>
    <p>Welcome, ${esc(u.name.split(' ')[0])}. Your student account is ready.</p></div>
    <dl class="app-rec">
      <dt>Name</dt><dd>${esc(u.name)}</dd>
      <dt>Student ID</dt><dd>${esc(u.studentId)}</dd>
      <dt>Email</dt><dd>${esc(u.email)}</dd>
      <dt>Phone</dt><dd>${esc(u.phone)}</dd>
      <dt>Status</dt><dd><span class="app-badge">${u.status}</span></dd>
      <dt>Password</dt><dd>stored as a hash only</dd>
    </dl>
    <button class="app-btn" data-go="login">Log in</button>`);

  // ---- FR-03 Log in ----
  let me = null;
  async function ensureAdmin() {     // seeds the demo admin and the test data of Table 5.1
    if (!lots) {
      lots = [{ id: 1, name: 'Lot A', capacity: 6, x: 60, y: 70 }, { id: 2, name: 'Lot B', capacity: 4, x: 265, y: 170 }, { id: 3, name: 'Lot C', capacity: 5, x: 170, y: 270 }];
      const B = (n, lotId, battery, status = 'Available') => ({ id: 'EB-' + n, qr: 'QR-EB-' + n, lotId, battery, status });
      bikes = [B(101, 1, 80), B(102, 1, 45), B(103, 1, 60), B(104, 1, 92), B(105, 2, 14), B(106, 2, 9), B(107, 3, 70), B(108, 3, 33), B(109, 3, 55, 'Under maintenance')];
      store.set('lots', lots); store.set('bikes', bikes);
    }
    let added = false;
    if (!users.some(u => u.email === 'admin@lgu.edu.pk')) { users.push({ id: 0, name: 'Demo Admin', studentId: null, email: 'admin@lgu.edu.pk', phone: '', passwordHash: await hash('Admin@2026'), role: 'Admin', status: 'Active' }); added = true; }
    if (!users.some(u => u.email === 'sara.ahmed@lgu.edu.pk')) { users.push({ id: 1, name: 'Sara Ahmed', studentId: 'LGU-2026-0102', email: 'sara.ahmed@lgu.edu.pk', phone: '03111234567', passwordHash: await hash('Sara@2026'), role: 'Student', status: 'Active', createdAt: new Date().toISOString() }); added = true; }
    if (added) store.set('users', users);
    const sara = users.find(u => u.email === 'sara.ahmed@lgu.edu.pk');
    if (sara && !rides.some(r => r.userId === sara.id)) {                    // sample history: 3 paid rides
      [[3, 'EB-103', 1, 2, 8, 'Card'], [2, 'EB-107', 3, 1, 15, 'Mobile wallet'], [1, 'EB-102', 1, 3, 6, 'Card']].forEach(([d, bike, from, to, min, method], i) => {
        const end = Date.now() - d * 86400000, id = rides.length + 1;
        rides.push({ id, userId: sara.id, bikeId: bike, startLot: from, endLot: to, startTime: end - min * 60000 + 15000, endTime: end, minutes: min, base: 50, perMin: 10, fare: 50 + min * 10, status: 'Paid' });
        payments.push({ id: payments.length + 1, rideId: id, txn: 'TXN-' + (480100 + i * 37), amount: 50 + min * 10, method, result: 'Success', paidAt: end + 60000 });
      });
      store.set('rides', rides); store.set('payments', payments);
    }
  }
  screens.login = () => show(`
    <div class="app-top"><button class="app-back" data-go="welcome" aria-label="Back">←</button><span>Log in</span></div>
    <form id="log" novalidate>
      <div class="app-banner" id="log-err" role="alert" hidden></div>
      <label>Email<input name="email" type="email" autocomplete="email" placeholder="ali.khan@lgu.edu.pk"></label>
      <label>Password<span class="app-pw"><input name="password" type="password" autocomplete="current-password" placeholder="Your password"><button type="button" id="pw-eye" aria-label="Show password">Show</button></span></label>
      <button class="app-btn" type="submit">Log in</button>
    </form>
    <button class="app-link" id="forgot" type="button">Forgot password?</button>
    <div class="app-sample"><small>Sample accounts (tap to fill)</small>
      <button type="button" data-fill="sara.ahmed@lgu.edu.pk|Sara@2026">Student · sara.ahmed@lgu.edu.pk / Sara@2026</button>
      <button type="button" data-fill="admin@lgu.edu.pk|Admin@2026">Admin · admin@lgu.edu.pk / Admin@2026</button></div>`, () => {
    const f = $('#log'), box = $('#log-err'), inp = k => f.elements[k];
    $('#forgot').onclick = () => toast('Password reset is not available in this demo');     // FR-05: visual only
    scr.querySelectorAll('[data-fill]').forEach(btn => btn.onclick = () => { const [em, pw] = btn.dataset.fill.split('|'); inp('email').value = em; inp('password').value = pw; box.hidden = true; ['email', 'password'].forEach(k => inp(k).classList.remove('bad')); });
    $('#pw-eye').onclick = e => { const p = inp('password'), on = p.type === 'password'; p.type = on ? 'text' : 'password'; e.target.textContent = on ? 'Hide' : 'Show'; };
    f.addEventListener('input', e => { e.target.classList.remove('bad'); box.hidden = true; });
    let timer;
    const mmss = ms => { const t = Math.ceil(ms / 1000); return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); };
    const showErr = (msg, locked, sub = '') => {
      clearInterval(timer); box.hidden = false;
      box.innerHTML = esc(msg) + '<small>' + esc(sub) + '</small>' + (locked ? '<button type="button" id="skip" class="app-link">Demo: skip the 10-minute wait</button>' : '');
      if (!locked) return;
      const small = box.querySelector('small');
      const tick = () => {
        const left = locked.lockUntil - Date.now();
        if (left <= 0 || box.hidden || !box.isConnected) { clearInterval(timer); if (left <= 0) box.hidden = true; return; }
        small.textContent = 'Try again in ' + mmss(left);
      };
      tick(); timer = setInterval(tick, 1000);
      $('#skip').onclick = () => { locked.lockUntil = 0; store.set('users', users); clearInterval(timer); box.hidden = true; toast('Lock cleared (demo)'); };
    };
    f.onsubmit = async e => {
      e.preventDefault();
      const email = inp('email').value.trim().toLowerCase(), acct = users.find(x => x.email === email);
      if (acct && acct.lockUntil > Date.now()) return showErr('Account locked for 10 minutes.', acct);   // VM-06 (FR-04)
      if (acct && acct.status === 'Suspended') return showErr('Your account is suspended. Contact the admin.');   // VM-07 (FR-27)
      const h = await hash(inp('password').value);
      const u = users.find(x => x.email === email && x.passwordHash === h);
      if (!u) {
        ['email', 'password'].forEach(k => inp(k).classList.add('bad'));
        if (!acct) return showErr('Incorrect email or password.');                                      // VM-05
        acct.failedCount = (acct.failedCount || 0) + 1;
        if (acct.failedCount >= 3) { acct.failedCount = 0; acct.lockUntil = Date.now() + LOCK_MS; store.set('users', users); return showErr('Account locked for 10 minutes.', acct); }
        store.set('users', users);
        return showErr('Incorrect email or password.', null, 'Attempt ' + acct.failedCount + ' of 3');
      }
      u.failedCount = 0; u.lockUntil = 0; store.set('users', users);
      me = u; go('home');
    };
  });
  // ---- FR-06 View lots on map ----
  const availList = id => bikes.filter(b => b.lotId === id && b.status === 'Available' && b.battery >= 15);
  const avail = id => availList(id).length;
  let selLot = null;

  // lot boundaries on the map (1 map unit = 2 m) and the 10 m tolerance used when a ride ends (FR-14)
  const polyOf = l => l.poly || [[l.x - 24, l.y - 18], [l.x + 24, l.y - 18], [l.x + 24, l.y + 18], [l.x - 24, l.y + 18]];
  const TOL = 5;
  const inPoly = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > p.y) !== (yj > p.y) && p.x < (xj - xi) * (p.y - yi) / (yj - yi) + xi) c = !c; } return c; };
  const distSeg = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (p.y - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(p.x - a[0] - t * dx, p.y - a[1] - t * dy); };
  const lotAt = p => lots.find(l => { const pl = polyOf(l); return inPoly(p, pl) || pl.some((a, i) => distSeg(p, a, pl[(i + 1) % pl.length]) <= TOL); });

  // ---- FR-07 / FR-08 bike list with battery, low-battery bikes hidden ----
  const bikeSheet = () => {
    const l = lots.find(x => x.id === selLot);
    if (!l) return '<p class="app-hint">Tap a lot on the map to see its bikes.</p>';
    const list = availList(l.id), low = bikes.filter(b => b.lotId === l.id && b.status === 'Available' && b.battery < 15).length;   // FR-08
    return `<div class="app-sheet"><div class="app-maphead"><b>${esc(l.name)}</b><small>${list.length} bike${list.length === 1 ? '' : 's'}</small></div>` +
      (list.length ? list.map(b => `<div class="app-bike"><div><b>${esc(b.id)}</b><small>${esc(l.name)}</small></div>
        <div class="bat" aria-hidden="true"><i class="${b.battery < 50 ? 'low' : ''}" style="width:${b.battery}%"></i></div><strong>${b.battery}%</strong></div>`).join('')
        : '<p class="app-hint">No bikes available in this lot.</p>') +
      (low ? `<p class="app-low">${low} bike${low === 1 ? '' : 's'} hidden: battery below 15%</p>` : '') + '</div>';
  };

  // ---- map drawing (shared by the home map and the ride map) ----
  const ROADS = 'M0 70H320M0 170H320M0 270H320M60 0V400M170 0V400M265 0V400';
  const lotShape = (l, hot) => `<polygon id="lp-${l.id}" points="${polyOf(l).map(q => q.join(',')).join(' ')}" fill="${hot ? 'rgba(255,184,48,.2)' : 'rgba(26,255,140,.08)'}" stroke="${hot ? '#ffb830' : 'rgba(26,255,140,.55)'}" stroke-width="${hot ? 2.5 : 1.5}"${hot ? '' : ' stroke-dasharray="4 3"'}/>`;
  const lotLabel = l => `<text x="${l.x}" y="${l.y + 34}" text-anchor="middle" font-size="11" fill="#8fb3a0" font-family="Space Mono,monospace">${esc(l.name)}</text>`;
  const baseMap = (inner, id = '', label = 'Map of parking lots') => `<svg class="app-svg"${id ? ` id="${id}"` : ''} viewBox="0 0 320 400" role="img" aria-label="${label}">
    <rect width="320" height="400" rx="6" fill="#07120d"/>
    <rect x="195" y="300" width="62" height="48" rx="6" fill="rgba(26,255,140,.05)"/><rect x="80" y="190" width="70" height="60" rx="6" fill="rgba(26,255,140,.04)"/>
    <g stroke="#0e2218" stroke-width="16" stroke-linecap="round" fill="none"><path d="${ROADS}"/><path d="M0 360L320 60" stroke-width="9"/></g>
    <path d="${ROADS}" stroke="rgba(26,255,140,.14)" stroke-dasharray="6 6" fill="none"/>${inner}</svg>`;
  const marker = l => {
    const n = avail(l.id), c = n ? '#1aff8c' : '#ff5d5d', sel = selLot === l.id;
    return `<g class="mk" data-lot="${l.id}" tabindex="0" role="button" aria-label="${esc(l.name)}, ${n} bikes available">${lotShape(l, sel)}
      <g transform="translate(${l.x} ${l.y})">${n ? '<circle class="pulse" r="14" fill="none" stroke="#1aff8c"/>' : ''}<circle r="13" fill="#06100b" stroke="${c}" stroke-width="2.5"/>
      <text y="5" text-anchor="middle" font-size="15" font-weight="700" fill="${c}" font-family="Space Mono,monospace">${n}</text></g>${lotLabel(l)}</g>`;
  };
  const mapSvg = () => baseMap(`<g transform="translate(170 170)"><circle class="pulse" r="9" fill="none" stroke="#ffb830"/><circle r="5" fill="#ffb830"/><text y="-12" text-anchor="middle" font-size="10" fill="#ffb830" font-family="Space Mono,monospace">You</text></g>${lots.map(marker).join('')}`);

  screens.home = () => {
    const admin = me.role === 'Admin', total = lots.reduce((t, l) => t + avail(l.id), 0), ar = active(), up = unpaid();
    show(`
    <div class="app-top sb"><span>Home</span><button class="app-out" id="out">Log out</button></div>
    <div class="app-user"><div><b>Hi, ${esc(me.name.split(' ')[0])}</b><small>${me.role} · ${esc(me.email)}</small></div><span class="app-badge">${me.status}</span></div>
    ` + (admin ? adminHome() : `
    ${ar ? `<button class="app-ride" data-go="ride"><span><b>Ride in progress</b><small>${esc(ar.bikeId)} · started ${clock(ar.startTime)} at ${esc(lots.find(l => l.id === ar.startLot).name)}</small></span><em>Open</em></button>` : ''}
    ${up ? `<div class="app-banner">Unpaid fare: Rs. ${up.fare}. Unlocking is blocked until it is paid.<button class="app-link" data-go="pay" type="button">Pay now</button></div>` : ''}
    ${nearHtml()}
    <button class="app-btn" data-go="scan">Scan QR to unlock</button>
    <button class="app-btn ghost" data-go="history">Ride history</button>
    ${up ? '' : '<button class="app-link" id="unp" type="button">Demo: add an unpaid fare (Rs. 180)</button>'}`), () => {
      askLoc(); if ($('#nearmap')) drawNear();
      $('#out').onclick = () => { me = null; selLot = null; toast('Logged out'); go('welcome'); };
      const keep = fn => { const st = scr.scrollTop; fn(); go('home'); scr.scrollTop = st; };
      const unpBtn = $('#unp');
      if (unpBtn) unpBtn.onclick = () => keep(() => {                 // demo helper; real payment comes with FR-19
        const e = Date.now(); rides.push({ id: rides.length + 1, userId: me.id, bikeId: 'EB-102', startLot: 1, endLot: 2, startTime: e - 750000, endTime: e, minutes: 13, base: 50, perMin: 10, fare: 180, status: 'Unpaid' }); toast('Unpaid fare of Rs. 180 added');
        store.set('rides', rides);
      });
      const tc = $('#tc14');
      if (tc) tc.onclick = () => keep(() => {                         // demo helper for TC-14 (battery boundary)
        const b5 = bikes.find(b => b.id === 'EB-105'), b6 = bikes.find(b => b.id === 'EB-106');
        if (bikes.some(b => b.id === 'EB-111')) { if (b5) b5.battery = 14; if (b6) b6.battery = 9; bikes = bikes.filter(b => b.id !== 'EB-111'); toast('Battery levels restored'); }
        else { if (b5) b5.battery = 14; if (b6) b6.battery = 15; bikes.push({ id: 'EB-111', qr: 'QR-EB-111', lotId: 2, battery: 16, status: 'Available' }); selLot = 2; toast('Lot B bikes set to 14%, 15%, 16%'); }
        store.set('bikes', bikes);
      });
      const pick = el => keep(() => { const id = +el.dataset.lot; selLot = selLot === id ? null : id; });
      scr.querySelectorAll('[data-lot]').forEach(el => { el.onclick = () => pick(el); el.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(el); } }; });
    });
  };

  // ---- FR-09 Unlock bike by QR code (visual simulation, no real camera) ----
  const qrSvg = code => {
    let r = 2166136261; for (const c of code) r = Math.imul(r ^ c.charCodeAt(0), 16777619) >>> 0; r = r || 1;
    const cells = [];
    for (let y = 0; y < 21; y++) for (let x = 0; x < 21; x++) {
      if ((x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12)) continue;
      r ^= r << 13; r >>>= 0; r ^= r >>> 17; r ^= r << 5; r >>>= 0;
      if ((r >>> 8) & 1) cells.push(`<rect x="${x}" y="${y}" width="1" height="1"/>`);
    }
    const f = (x, y) => `<rect x="${x}" y="${y}" width="7" height="7"/><rect x="${x + 1}" y="${y + 1}" width="5" height="5" fill="#e8f0eb"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3"/>`;
    return `<svg viewBox="-1 -1 23 23" aria-hidden="true"><rect x="-1" y="-1" width="23" height="23" fill="#e8f0eb"/><g fill="#06100b">${cells.join('')}${f(0, 0)}${f(14, 0)}${f(0, 14)}</g></svg>`;
  };
  screens.scan = () => {
    const codes = bikes.map(b => b.qr).concat('QR-XYZ-999');
    show(`
    <div class="app-top"><button class="app-back" data-go="home" aria-label="Back">←</button><span>Scan QR</span></div>
    <div class="app-banner" id="sc-err" role="alert" hidden></div>
    <div class="scan-frame" id="sc-frame"><i class="c tl"></i><i class="c tr"></i><i class="c bl"></i><i class="c br"></i><div class="scan-qr" id="sc-qr">${qrSvg(codes[0])}</div><div class="scan-line"></div></div>
    <p class="app-hint">Point the camera at the QR code on the bike</p>
    <label>Demo: choose the QR code to scan
      <select id="sc-sel">${codes.map(c => `<option value="${esc(c)}">${esc(c)}${c === 'QR-XYZ-999' ? ' (not registered)' : ''}</option>`).join('')}</select></label>
    <button class="app-btn" id="sc-go" type="button">Scan</button>
    <p class="app-note">Visual simulation: no real camera is used</p>`, () => {
      const sel = $('#sc-sel'), box = $('#sc-err'), frame = $('#sc-frame');
      sel.onchange = () => { $('#sc-qr').innerHTML = qrSvg(sel.value); box.hidden = true; };
      $('#sc-go').onclick = () => {
        box.hidden = true; frame.classList.add('busy');
        setTimeout(() => {
          if (!frame.isConnected) return;
          frame.classList.remove('busy');
          const b = bikes.find(x => x.qr === sel.value);
          const fail = m => { box.textContent = m; box.hidden = false; };
          if (!b) return fail('Bike not recognised. Scan the QR code on the bike.');                      // VM-09
          if (b.status !== 'Available' || b.battery < 15) return fail('This bike is not available.');     // VM-10
          if (unpaid()) return fail('Pay your pending fare first.');                                      // VM-12 (FR-11)
          const before = counts(), t0 = Date.now(), L = lots.find(l => l.id === b.lotId);
          b.status = 'In use'; b.heldBy = me.id;                                                            // FR-09
          rides.push({ id: rides.length + 1, userId: me.id, bikeId: b.id, startLot: b.lotId, endLot: null, startTime: t0, endTime: null, status: 'Active', base: rate.base, perMin: rate.perMin, pos: { x: L.x, y: L.y }, gps: [], skew: 0, lastPing: t0 });   // FR-12, FR-26
          store.set('rides', rides); store.set('bikes', bikes); emptyCheck(before);                         // FR-28
          go('unlocked', b);
        }, 800);
      };
    });
  };
  screens.unlocked = b => {
    show(`
    <div class="app-center"><div class="app-ok pending" id="unl">🔒</div><h2 id="unl-h">Unlocking…</h2><p id="unl-p">Sending the unlock command to ${esc(b.id)}</p></div>
    <dl class="app-rec" id="unl-rec" hidden>
      <dt>Bike</dt><dd>${esc(b.id)}</dd><dt>Lot</dt><dd>${esc(lots.find(l => l.id === b.lotId).name)}</dd>
      <dt>Battery</dt><dd>${b.battery}%</dd><dt>Status</dt><dd><span class="app-badge">In use</span></dd><dt>Ride started</dt><dd>${clock(rides.filter(x => x.bikeId === b.id && x.status === 'Active').pop().startTime)}</dd><dt>Unlock time</dt><dd>1.2 s (limit 5 s)</dd></dl>
    <div class="app-btns" id="unl-btns" hidden><button class="app-btn" data-go="ride">Open ride timer</button><button class="app-btn ghost" data-go="home">Back to map</button></div>`);
    setTimeout(() => {
      if (!$('#unl')) return;
      $('#unl').textContent = '🔓'; $('#unl').classList.remove('pending');
      $('#unl-h').textContent = 'Bike unlocked'; $('#unl-p').textContent = 'You can ride now.';
      $('#unl-rec').hidden = false; $('#unl-btns').hidden = false;
    }, 1200);
  };

  // ---- FR-12 to FR-18: ride timer, GPS log, end ride, fare ----
  let rideTimer, moveTimer;
  const vnow = r => Date.now() + (r.skew || 0);            // ride clock (the demo can fast-forward it)
  const mmss2 = ms => { const t = Math.floor(ms / 1000), p = n => String(n).padStart(2, '0'); return (t >= 3600 ? p(Math.floor(t / 3600)) + ':' : '') + p(Math.floor(t / 60) % 60) + ':' + p(t % 60); };
  const ll = p => [(31.5497 + (180 - p.y) * 0.00004).toFixed(5), (74.3436 + (p.x - 160) * 0.00004).toFixed(5)];   // demo coordinates
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  const paint = r => {
    const bk = $('#bk'); if (!bk) return;
    bk.setAttribute('transform', `translate(${r.pos.x} ${r.pos.y})`);
    $('#trail').setAttribute('points', r.gps.map(g => g.x + ',' + g.y).concat(r.pos.x + ',' + r.pos.y).join(' '));
    $('#pings').innerHTML = r.gps.map(g => `<circle cx="${g.x}" cy="${g.y}" r="3" fill="#ffb830"/>`).join('');
    const here = lotAt(r.pos);
    lots.forEach(l => { const p = $('#lp-' + l.id), hot = here === l; if (p) { p.setAttribute('fill', hot ? 'rgba(26,255,140,.3)' : 'rgba(26,255,140,.08)'); p.setAttribute('stroke', hot ? '#1aff8c' : 'rgba(26,255,140,.55)'); p.setAttribute('stroke-width', hot ? 2.5 : 1.5); } });
    const loc = $('#loc'); loc.textContent = here ? 'Bike is inside ' + here.name + ' · you can end the ride' : 'Bike is outside every parking lot'; loc.className = 'app-loc ' + (here ? 'in' : 'out');
  };
  const tick = r => {
    while (vnow(r) - r.lastPing >= 10000) { r.lastPing += 10000; r.gps.push({ t: r.lastPing, x: r.pos.x, y: r.pos.y }); store.set('rides', rides); }   // FR-13
    $('#rt').textContent = mmss2(vnow(r) - r.startTime);
    $('#gc').textContent = r.gps.length;
    $('#gn').textContent = Math.max(1, Math.ceil((10000 - (vnow(r) - r.lastPing)) / 1000)) + ' s';
    $('#glog').innerHTML = r.gps.slice(-3).reverse().map(g => `<li>${clock(g.t)} · ${ll(g).join(', ')}</li>`).join('') || '<li>First reading in 10 s</li>';
    paint(r);
  };

  screens.ride = () => {
    const r = active(); if (!r) return go('home');
    const home = lots.find(l => l.id === r.startLot);
    r.gps = r.gps || []; r.skew = r.skew || 0; r.lastPing = r.lastPing || r.startTime; r.pos = r.pos || { x: home.x, y: home.y };
    show(`
    <div class="app-top sb"><button class="app-back" data-go="home" aria-label="Back">←</button><span>Ride · ${esc(r.bikeId)}</span><span class="app-badge">Active</span></div>
    <div class="ride-stats"><div><small>Time</small><b id="rt">00:00</b></div><div><small>GPS points</small><b id="gc">0</b></div><div><small>Next reading</small><b id="gn">10 s</b></div></div>
    ${baseMap(`${lots.map(l => lotShape(l, false) + lotLabel(l)).join('')}<polyline id="trail" fill="none" stroke="#ffb830" stroke-width="1.5" stroke-dasharray="3 3"/><g id="pings"></g><circle id="tg" r="0" fill="none" stroke="#ffb830" stroke-width="2"/>
      <g id="bk"><circle class="pulse" r="11" fill="none" stroke="#1aff8c"/><circle r="6" fill="#1aff8c" stroke="#06100b" stroke-width="2"/></g>`, 'ride-map', 'Ride map: tap to ride to a point')}
    <p class="app-loc" id="loc"></p>
    <p class="app-hint">Tap the map to ride there. Park inside a lot to end the ride.</p>
    <ul class="app-gps" id="glog"></ul>
    <div class="app-banner" id="end-err" role="alert" hidden></div>
    <button class="app-btn" id="end" type="button">End ride</button>
    <button class="app-link" id="ff" type="button">Demo: fast-forward 10 s</button>`, () => {
      let target = null;
      const svg = $('#ride-map'), tg = $('#tg'), box = $('#end-err');
      const setTarget = (x, y) => { target = { x: clamp(x, 8, 312), y: clamp(y, 8, 392) }; tg.setAttribute('cx', target.x); tg.setAttribute('cy', target.y); tg.setAttribute('r', 7); box.hidden = true; };
      svg.addEventListener('click', e => { const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; const q = pt.matrixTransform(svg.getScreenCTM().inverse()); setTarget(q.x, q.y); });
      svg.tabIndex = 0;
      svg.onkeydown = e => { const d = { ArrowUp: [0, -20], ArrowDown: [0, 20], ArrowLeft: [-20, 0], ArrowRight: [20, 0] }[e.key]; if (d) { e.preventDefault(); setTarget(r.pos.x + d[0], r.pos.y + d[1]); } };
      clearInterval(moveTimer); clearInterval(rideTimer);
      moveTimer = setInterval(() => {
        if (!$('#rt')) return clearInterval(moveTimer);
        if (!target) return;
        const dx = target.x - r.pos.x, dy = target.y - r.pos.y, d = Math.hypot(dx, dy);
        if (d <= 3) { r.pos = { x: target.x, y: target.y }; target = null; tg.setAttribute('r', 0); store.set('rides', rides); }
        else r.pos = { x: r.pos.x + dx / d * 3, y: r.pos.y + dy / d * 3 };
        paint(r);
      }, 40);
      rideTimer = setInterval(() => { if (!$('#rt')) return clearInterval(rideTimer); tick(r); }, 1000);
      $('#ff').onclick = () => { r.skew += 10000; tick(r); };
      $('#end').onclick = () => {
        const lot = lotAt(r.pos);                                                                 // FR-14: is the bike inside a lot?
        if (!lot) { box.textContent = 'Return the bike to a parking lot.'; box.hidden = false; return; }   // VM-13 (FR-15)
        clearInterval(moveTimer); clearInterval(rideTimer);
        r.endTime = vnow(r); r.endLot = lot.id;                                                    // FR-16
        r.minutes = Math.ceil((r.endTime - r.startTime) / 60000);                                  // FR-17: round up to the next minute
        r.base = r.base ?? rate.base; r.perMin = r.perMin ?? rate.perMin; r.fare = r.base + r.minutes * r.perMin; r.status = 'Unpaid';
        const b = bikes.find(x => x.id === r.bikeId); b.status = 'Available'; b.lotId = lot.id; delete b.heldBy;
        store.set('rides', rides); store.set('bikes', bikes); go('ended', r);
      };
      tick(r);
    });
  };

  screens.ended = r => {
    const lot = lots.find(l => l.id === r.endLot), secs = Math.round((r.endTime - r.startTime) / 1000);
    show(`
    <div class="app-center"><div class="app-ok pending" id="end-ic">🔒</div><h2 id="end-h">Locking bike…</h2><p id="end-p">Sending the lock command to ${esc(r.bikeId)}</p></div>
    <div id="end-body" hidden>
      <dl class="app-rec"><dt>Bike</dt><dd>${esc(r.bikeId)} · locked</dd><dt>End lot</dt><dd>${esc(lot.name)}</dd><dt>Ride time</dt><dd>${Math.floor(secs / 60)} min ${secs % 60} s</dd><dt>Bike status</dt><dd><span class="app-badge">Available</span></dd></dl>
      <h3 class="app-h3">Fare breakdown</h3>
      <dl class="app-rec"><dt>Base fee</dt><dd>Rs. ${r.base}</dd><dt>Minutes (rounded up)</dt><dd>${r.minutes}</dd><dt>Rate per minute</dt><dd>Rs. ${r.perMin}</dd><dt>Total</dt><dd class="app-total">Rs. ${r.fare}</dd></dl>
      <div class="app-btns"><button class="app-btn" data-go="pay">Pay fare</button><button class="app-btn ghost" data-go="home">Back to map</button></div>
    </div>`);
    setTimeout(() => {
      if (!$('#end-ic')) return;
      $('#end-ic').textContent = '✓'; $('#end-ic').classList.remove('pending');
      $('#end-h').textContent = 'Ride ended'; $('#end-p').textContent = 'The bike is locked and ready for the next student.';
      $('#end-body').hidden = false;
    }, 1000);
  };

  // ---- FR-19 to FR-22: pay fare, receipt, failed payment, ride history ----
  const lotName = id => { const l = lots.find(x => x.id === id); return l ? l.name : '-'; };
  const when = t => t ? new Date(t).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-';
  const payOf = r => payments.filter(p => p.rideId === r.id && p.result === 'Success').pop();
  const rideLine = r => `${lotName(r.startLot)} → ${lotName(r.endLot)}`;

  screens.pay = r => {
    r = r || unpaid(); if (!r) return go('home');
    let method = 'Card', busy = false;
    show(`
    <div class="app-top"><button class="app-back" data-go="home" aria-label="Back">←</button><span>Pay fare</span></div>
    <dl class="app-rec"><dt>Bike</dt><dd>${esc(r.bikeId)}</dd><dt>Trip</dt><dd>${esc(rideLine(r))}</dd><dt>Minutes</dt><dd>${r.minutes}</dd><dt>Amount due</dt><dd class="app-total">Rs. ${r.fare}</dd></dl>
    <div class="app-banner" id="pay-err" role="alert" hidden></div>
    <div class="app-seg"><button type="button" class="on" data-m="Card">Card</button><button type="button" data-m="Mobile wallet">Mobile wallet</button></div>
    <form id="pay" novalidate>
      <div id="f-card"><label>Card number<input name="num" inputmode="numeric" autocomplete="off" placeholder="4242 4242 4242 4242"></label>
        <div class="m-row2"><label>Expiry<input name="exp" maxlength="5" autocomplete="off" placeholder="MM/YY"></label><label>CVV<input name="cvv" inputmode="numeric" maxlength="3" autocomplete="off" placeholder="123"></label></div></div>
      <div id="f-wallet" hidden><label>Wallet number<input name="wal" type="tel" autocomplete="off" placeholder="03XX-XXXXXXX"></label></div>
      <button class="app-btn" type="submit" id="pay-btn">Pay Rs. ${r.fare}</button>
    </form>
    <div class="app-sample"><small>Test mode (tap to fill)</small>
      <span id="t-card"><button type="button" data-cfill="4242 4242 4242 4242">Approved card · 4242 4242 4242 4242</button><button type="button" data-cfill="4000 0000 0000 0002">Declined card · 4000 0000 0000 0002</button></span>
      <span id="t-wallet" hidden><button type="button" data-wfill="03001234567">Approved wallet · 03001234567</button><button type="button" data-wfill="03000000000">Declined wallet · 03000000000</button></span></div>
    <p class="app-note">Card details are never stored. Demo payment provider.</p>`, () => {
      const f = $('#pay'), box = $('#pay-err'), btn = $('#pay-btn'), el = k => f.elements[k];
      const fail = m => { box.textContent = m; box.hidden = false; };
      scr.querySelectorAll('[data-m]').forEach(b => b.onclick = () => {
        method = b.dataset.m; scr.querySelectorAll('[data-m]').forEach(x => x.classList.toggle('on', x === b));
        $('#f-card').hidden = $('#t-card').hidden = method !== 'Card'; $('#f-wallet').hidden = $('#t-wallet').hidden = method === 'Card'; box.hidden = true;
      });
      el('num').oninput = e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim(); };
      scr.querySelectorAll('[data-cfill]').forEach(b => b.onclick = () => { el('num').value = b.dataset.cfill; el('exp').value = '12/30'; el('cvv').value = '123'; box.hidden = true; });
      scr.querySelectorAll('[data-wfill]').forEach(b => b.onclick = () => { el('wal').value = b.dataset.wfill; box.hidden = true; });
      f.onsubmit = e => {
        e.preventDefault(); if (busy) return;
        let ref;
        if (method === 'Card') {
          const num = el('num').value.replace(/\s/g, ''), m = /^(0[1-9]|1[0-2])\/(\d\d)$/.exec(el('exp').value.trim());
          if (!/^\d{16}$/.test(num)) return fail('Enter a valid 16-digit card number.');
          if (!m || new Date(2000 + +m[2], +m[1], 1) <= new Date()) return fail('Enter a valid expiry date (MM/YY).');
          if (!/^\d{3}$/.test(el('cvv').value)) return fail('Enter a valid 3-digit CVV.');
          ref = num;
        } else {
          const wal = el('wal').value.replace(/[\s-]/g, '');
          if (!/^(\+92|0)3\d{9}$/.test(wal)) return fail('Enter a valid wallet number (03XX-XXXXXXX).');
          ref = wal.replace(/^\+92/, '0');
        }
        box.hidden = true; busy = true; btn.disabled = true; btn.textContent = 'Contacting payment provider…';
        setTimeout(() => {
          if (!btn.isConnected) return;
          const ok = !(ref === '4000000000000002' || ref === '03000000000');                 // the provider's test mode declines these two
          payments.push({ id: payments.length + 1, rideId: r.id, txn: ok ? 'TXN-' + Math.floor(100000 + Math.random() * 900000) : null, amount: r.fare, method, result: ok ? 'Success' : 'Failed', paidAt: Date.now() });
          store.set('payments', payments);
          if (ok) { r.status = 'Paid'; store.set('rides', rides); go('receipt', { r, fresh: true }); }                  // FR-19, FR-20
          else { r.status = 'Unpaid'; store.set('rides', rides); busy = false; btn.disabled = false; btn.textContent = 'Pay Rs. ' + r.fare; fail('Payment failed. Try again.'); }   // VM-14 (FR-21)
        }, 1200);
      };
    });
  };

  screens.receipt = ({ r, fresh }) => {
    const p = payOf(r);
    show(`
    <div class="app-top"><button class="app-back" data-go="${fresh ? 'home' : 'history'}" aria-label="Back">←</button><span>${fresh ? 'Payment' : 'Receipt'}</span></div>
    ${fresh ? `<div class="app-center"><div class="app-ok">✓</div><h2>Payment successful</h2><p>Receipt emailed to ${esc(me.email)} in 2 s (limit: 1 min)</p></div>` : `<p class="app-hint">Receipt emailed to ${esc(me.email)}</p>`}
    <dl class="app-rec app-paper"><dt>Receipt no.</dt><dd>${p ? 'RC-' + (1000 + p.id) : '-'}</dd><dt>Ride</dt><dd>${esc(r.bikeId)} · ${esc(rideLine(r))}</dd><dt>Duration</dt><dd>${r.minutes} min</dd>
      <dt>Method</dt><dd>${p ? p.method : '-'}</dd><dt>Transaction</dt><dd>${p ? p.txn : '-'}</dd><dt>Paid</dt><dd>${p ? when(p.paidAt) : '-'}</dd><dt>Amount</dt><dd class="app-total">Rs. ${r.fare}</dd></dl>
    <div class="app-btns"><button class="app-btn" data-go="history">Ride history</button><button class="app-btn ghost" data-go="home">Back to map</button></div>`);
  };

  screens.history = () => {
    const mine = rides.filter(r => r.userId === me.id && r.status !== 'Active').sort((a, b) => (b.endTime || 0) - (a.endTime || 0));
    const paid = mine.filter(r => r.status === 'Paid').reduce((t, r) => t + r.fare, 0);
    show(`
    <div class="app-top"><button class="app-back" data-go="home" aria-label="Back">←</button><span>Ride history</span></div>
    ` + (mine.length ? `<p class="app-hint">${mine.length} ride${mine.length === 1 ? '' : 's'} · Rs. ${paid} paid</p><div class="app-lots">${mine.map(r =>
      `<button class="app-hrow" data-ride="${r.id}"><span><b>${esc(rideLine(r))}</b><small>${when(r.endTime || r.startTime)} · ${r.minutes} min · ${esc(r.bikeId)}</small></span><span class="app-hr"><strong>Rs. ${r.fare}</strong><em class="app-badge${r.status === 'Paid' ? '' : ' warn'}">${r.status}</em></span></button>`).join('')}</div>
    <p class="app-hint">Tap a ride for its receipt, or to pay an unpaid fare.</p>` : '<p class="app-hint">No rides yet. Your completed rides will appear here.</p>'), () => {
      scr.querySelectorAll('[data-ride]').forEach(b => b.onclick = () => {
        const r = rides.find(x => x.id === +b.dataset.ride);
        if (r.status !== 'Paid') return go('pay', r);
        payOf(r) ? go('receipt', { r, fresh: false }) : toast('No receipt for this ride');
      });
    });
  };

  // ---- FR-23 to FR-28: admin ----
  const counts = () => Object.fromEntries(lots.map(l => [l.id, avail(l.id)]));
  const emptyCheck = before => lots.forEach(l => {                                       // FR-28: alert when a lot drops to 0 bikes
    if ((before[l.id] || 0) > 0 && avail(l.id) === 0) {
      alerts.push({ id: alerts.length + 1, lotId: l.id, lot: l.name, at: Date.now(), read: false }); store.set('alerts', alerts);
      if (me && me.role === 'Admin') toast('Alert: ' + l.name + ' has 0 available bikes');
    }
  });
  const today = () => new Date().toISOString().slice(0, 10);
  const topbar = (to, title, extra = '<i></i>') => `<div class="app-top sb"><button class="app-back" data-go="${to}" aria-label="Back">←</button><span>${title}</span>${extra}</div>`;
  const showErr2 = (box, m) => { box.textContent = m; box.hidden = false; };
  const adminMap = () => mapSvg().replace('translate(170 170)"', 'translate(170 170)" display="none"');

  const adminHome = () => {
    const unread = alerts.filter(a => !a.read), last = unread[unread.length - 1];
    return `
    ${last ? `<button class="app-banner app-alertbtn" data-go="alerts" type="button">⚠ ${esc(last.lot)} has 0 available bikes${unread.length > 1 ? ` (+${unread.length - 1} more)` : ''}</button>` : ''}
    <div class="app-maphead"><b>Lots overview</b><small>${lots.length} lots · ${bikes.length} bikes</small></div>
    ${adminMap()}
    ${bikeSheet()}
    <div class="app-btns">
      <button class="app-btn" data-go="adminBikes">Manage bikes</button><button class="app-btn" data-go="adminLots">Manage lots</button>
      <button class="app-btn" data-go="fare">Fare settings</button><button class="app-btn" data-go="adminUsers">Student accounts</button>
      <button class="app-btn ghost" data-go="alerts">Alerts${unread.length ? ` (${unread.length})` : ''}</button></div>`;
  };

  // FR-23 add bike, FR-24 maintenance
  screens.adminBikes = () => {
    const free = bikes.filter(b => b.status === 'Available').length;
    show(topbar('home', 'Bikes', '<button class="app-out" data-go="addBike">+ Add bike</button>') + `
    <p class="app-hint">${bikes.length} bikes · ${free} available. Mark the last available bike of a lot to raise the empty-lot alert.</p>
    <div class="app-lots">${bikes.map(b => `<div class="app-brow"><div><b>${esc(b.id)}</b><small>${esc(lotName(b.lotId))} · ${b.battery}% · ${esc(b.qr)}</small></div><span class="app-badge${b.status === 'Available' ? '' : ' warn'}">${b.status}</span>${b.status === 'In use' ? '' : `<button class="app-mini" data-mt="${esc(b.id)}">${b.status === 'Available' ? 'Maintenance' : 'Back in service'}</button>`}</div>`).join('')}</div>`, () => {
      scr.querySelectorAll('[data-mt]').forEach(btn => btn.onclick = () => {
        const b = bikes.find(x => x.id === btn.dataset.mt), st = scr.scrollTop, before = counts();
        b.status = b.status === 'Available' ? 'Under maintenance' : 'Available';                              // FR-24
        store.set('bikes', bikes); toast(b.id + (b.status === 'Available' ? ' is back in service' : ' marked under maintenance')); emptyCheck(before);
        go('adminBikes'); scr.scrollTop = st;
      });
    });
  };
  screens.addBike = () => show(topbar('adminBikes', 'Add bike') + `
    <form id="ab" novalidate><div class="app-banner" id="ab-err" role="alert" hidden></div>
      <label>Bike ID<input name="bid" maxlength="20" placeholder="EB-110"></label>
      <label>QR code<input name="qr" maxlength="50" placeholder="QR-EB-110"></label>
      <label>Assigned lot<select name="lot">${lots.map(l => `<option value="${l.id}">${esc(l.name)}</option>`).join('')}</select></label>
      <button class="app-btn" type="submit">Save bike</button></form>`, () => {
    const f = $('#ab'), box = $('#ab-err'), el = k => f.elements[k];
    f.addEventListener('input', () => { box.hidden = true; });
    f.onsubmit = e => {
      e.preventDefault();
      const id = el('bid').value.trim(), qr = el('qr').value.trim();
      if (!id || !qr) return showErr2(box, 'All fields are required.');
      if (bikes.some(b => b.id.toLowerCase() === id.toLowerCase())) return showErr2(box, 'Bike ID already exists.');   // VM-15
      if (bikes.some(b => b.qr.toLowerCase() === qr.toLowerCase())) return showErr2(box, 'QR code already in use.');
      bikes.push({ id, qr, lotId: +el('lot').value, battery: 100, status: 'Available' }); store.set('bikes', bikes);   // FR-23
      toast(id + ' added to ' + lotName(+el('lot').value)); go('adminBikes');
    };
  });

  // FR-25 add parking lot (the boundary is drawn on the map)
  screens.adminLots = () => show(topbar('home', 'Parking lots', '<button class="app-out" data-go="addLot">+ Add lot</button>') + `
    ${adminMap()}
    <div class="app-lots">${lots.map(l => `<div class="app-brow"><div><b>${esc(l.name)}</b><small>Capacity ${l.capacity} · ${avail(l.id)} available · ${polyOf(l).length} boundary points</small></div></div>`).join('')}</div>`);
  screens.addLot = () => show(topbar('adminLots', 'Add lot') + `
    <form id="al" novalidate><div class="app-banner" id="al-err" role="alert" hidden></div>
      <label>Lot name<input name="name" maxlength="100" placeholder="Library Lot"></label>
      <label>Capacity (bikes)<input name="cap" inputmode="numeric" placeholder="10"></label>
      <p class="app-hint" id="al-pts"></p>
      ${baseMap(`${lots.map(l => lotShape(l, false) + lotLabel(l)).join('')}<polygon id="draft" fill="rgba(255,184,48,.22)" stroke="#ffb830" stroke-width="2"/><g id="dots"></g>`, 'al-map', 'Tap the map to draw the lot boundary')}
      <div class="m-row"><button class="app-btn ghost" type="button" id="undo">Undo point</button><button class="app-btn ghost" type="button" id="clr">Clear</button></div>
      <button class="app-btn" type="submit">Save lot</button></form>`, () => {
    const f = $('#al'), box = $('#al-err'), svg = $('#al-map'), el = k => f.elements[k];
    let pts = [];
    const draw = () => {
      $('#draft').setAttribute('points', pts.map(p => p.join(',')).join(' '));
      $('#dots').innerHTML = pts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="#ffb830"/><text x="${p[0] + 7}" y="${p[1] - 6}" font-size="10" fill="#ffb830" font-family="Space Mono,monospace">${i + 1}</text>`).join('');
      $('#al-pts').textContent = pts.length + ' boundary point' + (pts.length === 1 ? '' : 's') + ' · tap the map to add (minimum 3)';
    };
    svg.addEventListener('click', e => { const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; const q = pt.matrixTransform(svg.getScreenCTM().inverse()); pts.push([Math.round(clamp(q.x, 4, 316)), Math.round(clamp(q.y, 4, 396))]); box.hidden = true; draw(); });
    $('#undo').onclick = () => { pts.pop(); draw(); };
    $('#clr').onclick = () => { pts = []; draw(); };
    f.addEventListener('input', () => { box.hidden = true; });
    f.onsubmit = e => {
      e.preventDefault();
      const name = el('name').value.trim(), cap = el('cap').value.trim();
      if (!name || !cap) return showErr2(box, 'All fields are required.');
      if (!/^\d+$/.test(cap) || +cap < 1) return showErr2(box, 'Capacity must be a whole number of 1 or more.');       // VM-16
      if (lots.some(l => l.name.toLowerCase() === name.toLowerCase())) return showErr2(box, 'Lot name already exists.');
      if (pts.length < 3) return showErr2(box, 'Tap at least 3 points on the map to draw the boundary.');
      lots.push({ id: Math.max(0, ...lots.map(l => l.id)) + 1, name, capacity: +cap, x: Math.round(pts.reduce((t, p) => t + p[0], 0) / pts.length), y: Math.round(pts.reduce((t, p) => t + p[1], 0) / pts.length), poly: pts });   // FR-25
      store.set('lots', lots); toast(name + ' added'); go('adminLots');
    };
    draw();
  });

  // FR-26 fare rates
  screens.fare = () => show(topbar('home', 'Fare settings') + `
    <dl class="app-rec"><dt>Base fee</dt><dd>Rs. ${rate.base}</dd><dt>Per minute</dt><dd>Rs. ${rate.perMin}</dd><dt>Example: 13 min</dt><dd class="app-total">Rs. ${+(rate.base + 13 * rate.perMin).toFixed(2)}</dd></dl>
    <form id="fs" novalidate><div class="app-banner" id="fs-err" role="alert" hidden></div>
      <label>New base fee (Rs.)<input name="base" inputmode="decimal" placeholder="60"></label>
      <label>New rate per minute (Rs.)<input name="per" inputmode="decimal" placeholder="12"></label>
      <button class="app-btn" type="submit">Save rates</button></form>
    <p class="app-hint">New rates apply to rides that start after saving.</p>
    <h3 class="app-h3">Rate history</h3>
    <div class="app-lots">${rateLog.slice().reverse().map(h => `<div class="app-brow"><div><b>Rs. ${h.base} + Rs. ${h.perMin}/min</b><small>Effective ${h.date}</small></div></div>`).join('')}<div class="app-brow"><div><b>Rs. 50 + Rs. 10/min</b><small>Initial rate</small></div></div></div>`, () => {
    const f = $('#fs'), box = $('#fs-err'), el = k => f.elements[k];
    f.addEventListener('input', e => { e.target.classList.remove('bad'); box.hidden = true; });
    f.onsubmit = e => {
      e.preventDefault();
      const b = Number(el('base').value), p = Number(el('per').value);
      ['base', 'per'].forEach(k => el(k).classList.toggle('bad', !(Number(el(k).value) > 0)));
      if (!(b > 0) || !(p > 0)) return showErr2(box, 'Enter a number greater than 0.');                           // VM-17
      rate = { base: Math.round(b * 100) / 100, perMin: Math.round(p * 100) / 100 };
      rateLog.push({ base: rate.base, perMin: rate.perMin, date: today() });
      store.set('rate', rate); store.set('rateLog', rateLog); toast('New fare rates saved'); go('fare');         // FR-26
    };
  });

  // FR-27 suspend student accounts
  screens.adminUsers = () => {
    const st = users.filter(u => u.role === 'Student');
    show(topbar('home', 'Students') + `<p class="app-hint">${st.length} student account${st.length === 1 ? '' : 's'}. Suspended students cannot log in.</p>
    <div class="app-lots">${st.map(u => `<div class="app-brow"><div><b>${esc(u.name)}</b><small>${esc(u.email)}</small></div><span class="app-badge${u.status === 'Active' ? '' : ' warn'}">${u.status}</span><button class="app-mini" data-su="${users.indexOf(u)}">${u.status === 'Active' ? 'Suspend' : 'Reactivate'}</button></div>`).join('')}</div>`, () => {
      scr.querySelectorAll('[data-su]').forEach(btn => btn.onclick = () => {
        const u = users[+btn.dataset.su], st2 = scr.scrollTop;
        u.status = u.status === 'Active' ? 'Suspended' : 'Active'; store.set('users', users);                  // FR-27
        toast(u.name + (u.status === 'Suspended' ? ' suspended' : ' reactivated')); go('adminUsers'); scr.scrollTop = st2;
      });
    });
  };

  // FR-28 empty-lot alerts
  screens.alerts = () => {
    const list = alerts.slice().reverse();
    alerts.forEach(a => { a.read = true; }); store.set('alerts', alerts);
    show(topbar('home', 'Alerts', list.length ? '<button class="app-out" id="clr-al">Clear all</button>' : '<i></i>') + (list.length
      ? `<div class="app-lots">${list.map(a => `<div class="app-brow"><div><b>${esc(a.lot)} has 0 available bikes</b><small>${when(a.at)}</small></div><span class="app-badge warn">Empty</span></div>`).join('')}</div>`
      : '<p class="app-hint">No alerts. You will be notified when a lot has 0 available bikes.</p>'), () => {
      const c = $('#clr-al'); if (c) c.onclick = () => { alerts = []; store.set('alerts', alerts); go('alerts'); };
    });
  };

  // ---- student home: real map, your location, bikes near you (presentation only) ----
  let userLoc = { lat: 31.5204, lng: 74.3587, real: false }, locTried = false, homeMap, leafletReady;   // default: central Lahore
  const askLoc = () => {
    if (locTried || !navigator.geolocation) return; locTried = true;
    navigator.geolocation.getCurrentPosition(p => { userLoc = { lat: p.coords.latitude, lng: p.coords.longitude, real: true }; if ($('#nearmap')) go('home'); }, () => {}, { timeout: 8000 });
  };
  const loadLeaflet = () => leafletReady || (leafletReady = new Promise((res, rej) => {
    if (window.L) return res(window.L);
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css'; document.head.appendChild(css);
    const js = document.createElement('script'); js.src = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js'; js.onload = () => res(window.L); js.onerror = rej; document.head.appendChild(js);
  }));
  const near = () => {                    // demo bikes are placed around the user, then sorted by distance
    const u = userLoc, rad = Math.PI / 180;
    const list = bikes.filter(b => b.status === 'Available' && b.battery >= 15).map((b, i) => {
      const d = 90 + (i * 137) % 380, a = (i * 61) % 360 * rad;
      return { b, d: Math.round(d / 10) * 10, lat: u.lat + d * Math.cos(a) / 111320, lng: u.lng + d * Math.sin(a) / (111320 * Math.cos(u.lat * rad)) };
    });
    return list.sort((x, y) => x.d - y.d);
  };
  const nearHtml = () => {
    const list = near(), n = list[0];
    return `<div class="app-maphead"><b>Bikes near you</b><small>${userLoc.real ? 'Your location' : 'Demo location · Lahore'}</small></div>
    <div class="near-map" id="nearmap"></div>` + (n ? `
    <div class="near-card"><span class="near-tag">Nearest bike</span><b>${esc(n.b.id)}</b>
      <div class="near-meta"><span>${n.d} m</span><span>${Math.ceil(n.d / 80)} min walk</span><span>${n.b.battery}% battery</span></div><small>Parked at ${esc(lotName(n.b.lotId))}</small></div>
    ${list.slice(1, 3).map(x => `<div class="near-row"><b>${esc(x.b.id)}</b><small>${esc(lotName(x.b.lotId))}</small><span>${x.d} m · ${x.b.battery}%</span></div>`).join('')}`
      : '<p class="app-hint">No bikes available near you right now.</p>');
  };
  const drawNear = async () => {
    const el = $('#nearmap'), list = near(), u = userLoc;
    try {
      const L = await loadLeaflet(); if (!$('#nearmap')) return;
      try { homeMap && homeMap.remove(); } catch {}
      homeMap = L.map($('#nearmap'), { scrollWheelZoom: false }).setView([u.lat, u.lng], 16);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap contributors' }).addTo(homeMap);
      L.circle([u.lat, u.lng], { radius: 70, color: '#3b82f6', weight: 1, fillOpacity: .12, interactive: false }).addTo(homeMap);
      L.marker([u.lat, u.lng], { interactive: false, keyboard: false, icon: L.divIcon({ className: '', html: '<div class="you-dot"></div>', iconSize: [20, 20] }) }).addTo(homeMap);
      list.forEach((x, i) => L.marker([x.lat, x.lng], { interactive: false, keyboard: false, icon: L.divIcon({ className: '', html: `<div class="bk-pin${i ? '' : ' near'}">${x.b.battery}</div>`, iconSize: [30, 30] }) }).addTo(homeMap));
      if (list[0]) L.polyline([[u.lat, u.lng], [list[0].lat, list[0].lng]], { color: '#ffb830', weight: 2, dashArray: '4 6', interactive: false }).addTo(homeMap);
      homeMap.fitBounds(L.latLngBounds([[u.lat, u.lng]].concat(list.slice(0, 3).map(x => [x.lat, x.lng]))).pad(.3), { maxZoom: 17 });
      setTimeout(() => homeMap && homeMap.invalidateSize(), 60);
    } catch { if (el) el.innerHTML = '<p class="app-hint">The map could not load. Check your internet connection.</p>'; }
  };

  // ---- overlay, requirement list, reset ----
  let last;
  const open = async () => { last = document.activeElement; root.classList.add('show'); root.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden'; await ensureAdmin(); (me ? go('home') : go('welcome')); };
  const close = () => { root.classList.remove('show'); root.setAttribute('aria-hidden', 'true'); document.body.style.overflow = ''; if (last) last.focus(); };
  document.addEventListener('click', e => {
    if (e.target.closest('[data-app]')) { e.preventDefault(); open(); }
    else if (e.target.closest('[data-appclose]')) close();
  });
  addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('show')) close(); });
  $('#app-reset').onclick = () => { store.clear(); users = []; rides = []; payments = []; alerts = []; rateLog = []; rate = { base: 50, perMin: 10 }; lots = bikes = null; me = null; ensureAdmin(); toast('Demo data cleared'); go('welcome'); };
})();
