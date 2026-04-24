// === CURSOR ===
const cursor = document.getElementById('cursor');
const cursorRing = document.getElementById('cursor-ring');
let mx = 0, my = 0, rx = 0, ry = 0;
document.addEventListener('mousemove', e => {
  mx = e.clientX; my = e.clientY;
  cursor.style.left = mx + 'px';
  cursor.style.top = my + 'px';
});
function animRing() {
  rx += (mx - rx) * 0.12;
  ry += (my - ry) *.12;
  cursorRing.style.left = rx + 'px';
  cursorRing.style.top = ry + 'px';
  requestAnimationFrame(animRing);
}
animRing();

// === BACKGROUND PARTICLE CANVAS ===
const bgCanvas = document.getElementById('canvas-bg');
const bgCtx = bgCanvas.getContext('2d');
let W, H, particles = [];
function resizeBg() {
  W = bgCanvas.width = window.innerWidth;
  H = bgCanvas.height = window.innerHeight;
}
resizeBg();
window.addEventListener('resize', resizeBg);

for (let i = 0; i < 120; i++) {
  particles.push({
    x: Math.random() * W,
    y: Math.random() * H,
    r: Math.random() * 1.5 + 0.3,
    vx: (Math.random() - 0.5) * 0.3,
    vy: -(Math.random() * 0.4 + 0.1),
    opacity: Math.random() * 0.6 + 0.2,
    color: Math.random() > 0.6 ? '#1aff8c' : '#ffb830'
  });
}

function drawBg() {
  bgCtx.clearRect(0, 0, W, H);
  particles.forEach(p => {
    p.x += p.vx; p.y += p.vy;
    if (p.y < -5) { p.y = H + 5; p.x = Math.random() * W; }
    bgCtx.beginPath();
    bgCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    bgCtx.fillStyle = p.color;
    bgCtx.globalAlpha = p.opacity;
    bgCtx.fill();
  });
  bgCtx.globalAlpha = 1;
  requestAnimationFrame(drawBg);
}
drawBg();

// === HERO 3D VEHICLE CANVAS (WebGL-style with Canvas 2D) ===
const vc = document.getElementById('vehicle-canvas');
const vCtx = vc.getContext('2d');
vc.width = vc.offsetWidth * window.devicePixelRatio || 600;
vc.height = vc.offsetHeight * window.devicePixelRatio || 600;

let vt = 0;
function drawHeroCar(t) {
  const w = vc.width, h = vc.height;
  vCtx.clearRect(0, 0, w, h);

  const cx = w * 0.5, cy = h * 0.52;
  const scale = Math.min(w, h) * 0.0022;
  const bobY = Math.sin(t * 0.8) * 8 * scale;
  const lean = Math.sin(t * 0.4) * 0.02;

  vCtx.save();
  vCtx.translate(cx, cy + bobY);
  vCtx.scale(scale, scale);

  // Ground glow
  const grd = vCtx.createRadialGradient(0, 120, 10, 0, 120, 200);
  grd.addColorStop(0, 'rgba(26,255,140,0.18)');
  grd.addColorStop(1, 'rgba(26,255,140,0)');
  vCtx.beginPath();
  vCtx.ellipse(0, 125, 200, 30, 0, 0, Math.PI * 2);
  vCtx.fillStyle = grd;
  vCtx.fill();

  // Car body – sleek EV sedan
  vCtx.save();
  vCtx.rotate(lean);

  // Main body
  vCtx.beginPath();
  vCtx.moveTo(-160, 20);
  vCtx.bezierCurveTo(-160, 30, -190, -30, -100, -30);
  vCtx.lineTo(-60, -70);
  vCtx.bezierCurveTo(-30, -95, 60, -95, 90, -70);
  vCtx.lineTo(140, -30);
  vCtx.bezierCurveTo(175, -28, 165, 20, 160, 20);
  vCtx.closePath();
  const bodyGrd = vCtx.createLinearGradient(-160, -95, 160, 20);
  bodyGrd.addColorStop(0, '#1a2e24');
  bodyGrd.addColorStop(0.4, '#0d1f17');
  bodyGrd.addColorStop(1, '#0a150e');
  vCtx.fillStyle = bodyGrd;
  vCtx.fill();
  vCtx.strokeStyle = 'rgba(26,255,140,0.25)';
  vCtx.lineWidth = 1.5;
  vCtx.stroke();

  // Windshield
  vCtx.beginPath();
  vCtx.moveTo(-55, -68);
  vCtx.lineTo(-20, -90);
vCtx.bezierCurveTo(-15, -92, 55, -85, 80, -70);
  vCtx.lineTo(110, -33);
  vCtx.lineTo(-50, -33);
  vCtx.closePath();
  const wGrd = vCtx.createLinearGradient(-55, -90, 120, -33);
  wGrd.addColorStop(0, 'rgba(26,255,140,0.15)');
  wGrd.addColorStop(0.5, 'rgba(100,220,180,0.08)');
  wGrd.addColorStop(1, 'rgba(26,255,140,0.05)');
  vCtx.fillStyle = wGrd;
  vCtx.fill();
  vCtx.strokeStyle = 'rgba(26,255,140,0.3)';
  vCtx.lineWidth = 1;
  vCtx.stroke();

  // Green accent stripe
  vCtx.beginPath();
  vCtx.moveTo(-160, -2);
  vCtx.lineTo(160, -2);
  vCtx.strokeStyle = 'rgba(26,255,140,0.6)';
  vCtx.lineWidth = 2;
  vCtx.stroke();

  // Headlights
  [[-140, 0], [140, 0]].forEach(([lx, ly], i) => {
    const pulse = Math.abs(Math.sin(t * 1.5)) * 0.3 + 0.7;
    const lGrd = vCtx.createRadialGradient(lx, ly, 2, lx, ly, 22);
    lGrd.addColorStop(0, `rgba(26,255,140,${pulse})`);
    lGrd.addColorStop(1, 'rgba(26,255,140,0)');
    vCtx.beginPath();
    vCtx.arc(lx, ly, 22, 0, Math.PI * 2);
    vCtx.fillStyle = lGrd;
    vCtx.fill();
    vCtx.beginPath();
    vCtx.arc(lx, ly, 8, 0, Math.PI * 2);
    vCtx.fillStyle = 'rgba(26,255,140,0.9)';
    vCtx.fill();
  });

  // Wheels
  [[-100, 70], [100, 70]].forEach(([wx, wy]) => {
    // Tire
    vCtx.beginPath();
    vCtx.arc(wx, wy, 38, 0, Math.PI * 2);
    vCtx.fillStyle = '#080f0a';
    vCtx.fill();
    vCtx.strokeStyle = 'rgba(26,255,140,0.2)';
    vCtx.lineWidth = 2;
    vCtx.stroke();
    // Rim
    vCtx.beginPath();
    vCtx.arc(wx, wy, 24, 0, Math.PI * 2);
    vCtx.fillStyle = '#0d2018';
    vCtx.fill();
    // Spokes
    for (let s = 0; s < 6; s++) {
      const ang = (s / 6) * Math.PI * 2 + t * 0.5;
      vCtx.beginPath();
      vCtx.moveTo(wx, wy);
      vCtx.lineTo(wx + Math.cos(ang) * 22, wy + Math.sin(ang) * 22);
      vCtx.strokeStyle = 'rgba(26,255,140,0.5)';
      vCtx.lineWidth = 2;
      vCtx.stroke();
    }
    // Hub glow
    const hGrd = vCtx.createRadialGradient(wx, wy, 0, wx, wy, 14);
    hGrd.addColorStop(0, 'rgba(26,255,140,0.5)');
    hGrd.addColorStop(1, 'rgba(26,255,140,0)');
    vCtx.beginPath();
    vCtx.arc(wx, wy, 14, 0, Math.PI * 2);
    vCtx.fillStyle = hGrd;
    vCtx.fill();
  });

  // EcoDrive text on car
  vCtx.fillStyle = 'rgba(26,255,140,0.35)';
  vCtx.font = 'bold 14px monospace';
  vCtx.textAlign = 'center';
  vCtx.fillText('ECO DRIVE', 0, 5);

  vCtx.restore();

  // Energy particles around car
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + t * 0.3;
    const r = 220 + Math.sin(t + i) * 30;
    const px = Math.cos(ang) * r, py = Math.sin(ang) * r * 0.35;
    const op = (Math.sin(t * 0.8 + i) + 1) * 0.5 * 0.6;
    vCtx.beginPath();
    vCtx.arc(px, py - 30, 3, 0, Math.PI * 2);
    vCtx.fillStyle = `rgba(26,255,140,${op})`;
    vCtx.fill();
  }

  vCtx.restore();
  vt += 0.016;
  requestAnimationFrame(() => drawHeroCar(vt));
}
drawHeroCar(0);

// === FLEET CARD CANVASES ===
function drawEBike(canvas, t) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width = canvas.offsetWidth * 2;
  const h = canvas.height = canvas.offsetHeight * 2;
  const cx = w / 2, cy = h / 2;
  ctx.clearRect(0, 0, w, h);
  const bob = Math.sin(t * 1.2) * 6;
  ctx.save();
  ctx.translate(cx, cy + bob);
  const s = Math.min(w, h) * 0.0028;
  ctx.scale(s, s);

  // Wheels
  [[-70, 50], [70, 50]].forEach(([wx, wy]) => {
    ctx.beginPath();
    ctx.arc(wx, wy, 55, 0, Math.PI * 2);
    ctx.fillStyle = '#080f0a';
    ctx.fill();
    ctx.strokeStyle = 'rgba(26,255,140,0.4)';
    ctx.lineWidth = 3;
    ctx.stroke();
    for (let s2 = 0; s2 < 8; s2++) {
      const a = (s2 / 8) * Math.PI * 2 + t;
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.lineTo(wx + Math.cos(a) * 48, wy + Math.sin(a) * 48);
      ctx.strokeStyle = 'rgba(26,255,140,0.3)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    const rGrd = ctx.createRadialGradient(wx, wy, 0, wx, wy, 20);
    rGrd.addColorStop(0, 'rgba(26,255,140,0.6)');
    rGrd.addColorStop(1, 'rgba(26,255,140,0)');
    ctx.beginPath();
    ctx.arc(wx, wy, 20, 0, Math.PI * 2);
    ctx.fillStyle = rGrd;
    ctx.fill();
  });

  // Frame
  ctx.beginPath();
  ctx.moveTo(-70, 50); ctx.lineTo(0, -30); ctx.lineTo(70, 50);
  ctx.strokeStyle = 'rgba(26,255,140,0.6)';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -30); ctx.lineTo(-20, -70);
  ctx.strokeStyle = 'rgba(26,255,140,0.4)';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Handlebar
  ctx.beginPath();
  ctx.moveTo(-40, -65); ctx.lineTo(0, -65);
  ctx.strokeStyle = 'rgba(26,255,140,0.5)';
  ctx.lineWidth = 5;
  ctx.stroke();

  // Seat
  ctx.beginPath();
  ctx.roundRect(-10, -45, 40, 10, 3);
  ctx.fillStyle = '#0d2018';
  ctx.fill();
  ctx.strokeStyle = 'rgba(26,255,140,0.3)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Battery glow
  const p = (Math.sin(t) + 1) * 0.5;
  ctx.beginPath();
  ctx.roundRect(-12, -20, 24, 35, 3);
  ctx.fillStyle = `rgba(26,255,140,${0.15 + p * 0.1})`;
  ctx.fill();
  ctx.strokeStyle = 'rgba(26,255,140,0.5)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Light
  const lGrd = ctx.createRadialGradient(-40, -55, 0, -40, -55, 15);
  lGrd.addColorStop(0, `rgba(26,255,140,${0.6 + p * 0.4})`);
  lGrd.addColorStop(1, 'rgba(26,255,140,0)');
  ctx.beginPath();
  ctx.arc(-40, -55, 15, 0, Math.PI * 2);
  ctx.fillStyle = lGrd;
  ctx.fill();

  ctx.restore();
}

function drawEVCar(canvas, t) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width = canvas.offsetWidth * 2;
  const h = canvas.height = canvas.offsetHeight * 2;
  const cx = w / 2, cy = h / 2;
  ctx.clearRect(0, 0, w, h);
  const bob = Math.sin(t * 0.9) * 5;
  ctx.save();
  ctx.translate(cx, cy + 20 + bob);
  const s = Math.min(w, h) * 0.0018;
  ctx.scale(s, s);

  // Shadow
  const shGrd = ctx.createRadialGradient(0, 90, 5, 0, 90, 150);
  shGrd.addColorStop(0, 'rgba(26,255,140,0.12)');
  shGrd.addColorStop(1, 'rgba(26,255,140,0)');
  ctx.beginPath();
  ctx.ellipse(0, 95, 155, 22, 0, 0, Math.PI * 2);
  ctx.fillStyle = shGrd;
  ctx.fill();

  // Body
  ctx.beginPath();
  ctx.moveTo(-150, 15);
  ctx.bezierCurveTo(-150, 15, -150, -25, -90, -25);
  ctx.lineTo(-50, -60);
  ctx.bezierCurveTo(-25, -80, 55, -80, 80, -60);
  ctx.lineTo(130, -25);
  ctx.bezierCurveTo(155, -22, 155, 15, 150, 15);
  ctx.closePath();
  const bGrd = ctx.createLinearGradient(-150, -80, 150, 20);
  bGrd.addColorStop(0, '#1a2e24');
  bGrd.addColorStop(0.6, '#0d1f17');
  bGrd.addColorStop(1, '#08120e');
  ctx.fillStyle = bGrd;
  ctx.fill();
  ctx.strokeStyle = 'rgba(26,255,140,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Window
  ctx.beginPath();
  ctx.moveTo(-48, -58);
  ctx.lineTo(-18, -76);
  ctx.bezierCurveTo(10, -82, 52, -80, 72, -58);
  ctx.lineTo(110, -28);
  ctx.lineTo(-44, -28);
  ctx.closePath();
  const wGrd = ctx.createLinearGradient(-48, -78, 110, -28);
  wGrd.addColorStop(0, 'rgba(26,255,140,0.18)');
  wGrd.addColorStop(1, 'rgba(26,255,140,0.04)');
  ctx.fillStyle = wGrd;
  ctx.fill();
  ctx.strokeStyle = 'rgba(26,255,140,0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Headlights
  const pulse = Math.abs(Math.sin(t * 1.5)) * 0.4 + 0.6;
  [[-130, -3, true], [130, -3, false]].forEach(([lx, ly, isLeft]) => {
    const hGrd = ctx.createRadialGradient(lx, ly, 1, lx, ly, 18);
    hGrd.addColorStop(0, `rgba(26,255,140,${pulse})`);
    hGrd.addColorStop(1, 'rgba(26,255,140,0)');
    ctx.beginPath();
    ctx.arc(lx, ly, 18, 0, Math.PI * 2);
    ctx.fillStyle = hGrd;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(lx, ly, 7, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(26,255,140,0.9)';
    ctx.fill();
  });

  // Accent line
  ctx.beginPath();
  ctx.moveTo(-150, -5);
  ctx.lineTo(150, -5);
  ctx.strokeStyle = `rgba(26,255,140,0.5)`;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Wheels
  [[-90, 60], [90, 60]].forEach(([wx, wy]) => {
    ctx.beginPath();
    ctx.arc(wx, wy, 35, 0, Math.PI * 2);
    ctx.fillStyle = '#080f0a';
    ctx.fill();
    ctx.strokeStyle = 'rgba(26,255,140,0.25)';
    ctx.lineWidth = 2;
    ctx.stroke();
    for (let sv = 0; sv < 5; sv++) {
      const av = (sv / 5) * Math.PI * 2 + t * 0.6;
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.lineTo(wx + Math.cos(av) * 30, wy + Math.sin(av) * 30);
      ctx.strokeStyle = 'rgba(26,255,140,0.4)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    const hGrd2 = ctx.createRadialGradient(wx, wy, 0, wx, wy, 13);
    hGrd2.addColorStop(0, 'rgba(26,255,140,0.6)');
    hGrd2.addColorStop(1, 'rgba(26,255,140,0)');
    ctx.beginPath();
    ctx.arc(wx, wy, 13, 0, Math.PI * 2);
    ctx.fillStyle = hGrd2;
    ctx.fill();
  });

  ctx.restore();
}

function drawVan(canvas, t) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width = canvas.offsetWidth * 2;
  const h = canvas.height = canvas.offsetHeight * 2;
  const cx = w / 2, cy = h / 2;
  ctx.clearRect(0, 0, w, h);
  const bob = Math.sin(t * 0.7) * 4;
  ctx.save();
  ctx.translate(cx, cy + 10 + bob);
  const s = Math.min(w, h) * 0.0016;
  ctx.scale(s, s);

  // Van body - boxy
  ctx.beginPath();
  ctx.moveTo(-160, 20);
  ctx.lineTo(-160, -60);
  ctx.bezierCurveTo(-160, -80, -140, -85, -120, -85);
  ctx.lineTo(120, -85);
  ctx.bezierCurveTo(155, -85, 160, -70, 160, -50);
  ctx.lineTo(160, 20);
  ctx.closePath();
  const vanGrd = ctx.createLinearGradient(-160, -85, 160, 20);
  vanGrd.addColorStop(0, '#162a20');
  vanGrd.addColorStop(1, '#0a150e');
  ctx.fillStyle = vanGrd;
  ctx.fill();
  ctx.strokeStyle = 'rgba(26,255,140,0.3)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Windshield
  ctx.beginPath();
  ctx.moveTo(60, -83);
  ctx.lineTo(130, -83);
  ctx.lineTo(155, -50);
  ctx.lineTo(55, -50);
  ctx.closePath();
  ctx.fillStyle = 'rgba(26,255,140,0.1)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(26,255,140,0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Eco logo panel
  ctx.beginPath();
  ctx.roundRect(-140, -78, 180, 60, 4);
  ctx.strokeStyle = 'rgba(26,255,140,0.15)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.font = 'bold 20px monospace';
  ctx.fillStyle = 'rgba(26,255,140,0.4)';
  ctx.textAlign = 'center';
  ctx.fillText('ECO CARGO', -50, -42);

  // Headlights
  const p2 = Math.abs(Math.sin(t * 1.3)) * 0.4 + 0.6;
  const hGrd3 = ctx.createRadialGradient(148, -25, 1, 148, -25, 20);
  hGrd3.addColorStop(0, `rgba(255,184,48,${p2})`);
  hGrd3.addColorStop(1, 'rgba(255,184,48,0)');
  ctx.beginPath();
  ctx.arc(148, -25, 20, 0, Math.PI * 2);
  ctx.fillStyle = hGrd3;
  ctx.fill();

  // Wheels
  [[-100, 65], [100, 65]].forEach(([wx, wy]) => {
    ctx.beginPath();
    ctx.arc(wx, wy, 40, 0, Math.PI * 2);
    ctx.fillStyle = '#080f0a';
    ctx.fill();
    ctx.strokeStyle = 'rgba(26,255,140,0.25)';
    ctx.lineWidth = 2;
    ctx.stroke();
    for (let sv = 0; sv < 6; sv++) {
      const av = (sv / 6) * Math.PI * 2 + t * 0.4;
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.lineTo(wx + Math.cos(av) * 34, wy + Math.sin(av) * 34);
      ctx.strokeStyle = 'rgba(26,255,140,0.35)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  });

  ctx.restore();
}

// Draw fleet cards
const bikeCanvas = document.getElementById('bike-canvas');
const carCanvas = document.getElementById('car-canvas');
const vanCanvas = document.getElementById('van-canvas');

let ct = 0;
function animateCards() {
  drawEBike(bikeCanvas, ct);
  drawEVCar(carCanvas, ct);
  drawVan(vanCanvas, ct);
  ct += 0.018;
  requestAnimationFrame(animateCards);
}
setTimeout(animateCards, 100);

// === IMPACT CANVAS (rotating globe/earth visualization) ===
const impCanvas = document.getElementById('impact-canvas');
const impCtx = impCanvas.getContext('2d');
impCanvas.width = impCanvas.offsetWidth * 2 || 700;
impCanvas.height = impCanvas.offsetHeight * 2 || 840;
let it = 0;

function drawImpact(t) {
  const w = impCanvas.width, h = impCanvas.height;
  impCtx.clearRect(0, 0, w, h);
  const cx = w / 2, cy = h / 2;
  const R = Math.min(w, h) * 0.32;

  // Globe outer glow
  const globeGrd = impCtx.createRadialGradient(cx, cy, R * 0.5, cx, cy, R * 1.3);
  globeGrd.addColorStop(0, 'rgba(26,255,140,0.06)');
  globeGrd.addColorStop(1, 'rgba(26,255,140,0)');
  impCtx.beginPath();
  impCtx.arc(cx, cy, R * 1.3, 0, Math.PI * 2);
  impCtx.fillStyle = globeGrd;
  impCtx.fill();

  // Globe
  const gGrd = impCtx.createRadialGradient(cx - R * 0.2, cy - R * 0.2, R * 0.1, cx, cy, R);
  gGrd.addColorStop(0, '#1a3028');
  gGrd.addColorStop(0.6, '#0d1f17');
  gGrd.addColorStop(1, '#060e09');
  impCtx.beginPath();
  impCtx.arc(cx, cy, R, 0, Math.PI * 2);
  impCtx.fillStyle = gGrd;
  impCtx.fill();
  impCtx.strokeStyle = 'rgba(26,255,140,0.2)';
  impCtx.lineWidth = 1.5;
  impCtx.stroke();

  // Latitude lines
  for (let la = -60; la <= 60; la += 30) {
    const ry2 = Math.cos(la * Math.PI / 180) * R;
    const y2 = cy + Math.sin(la * Math.PI / 180) * R;
    impCtx.beginPath();
    impCtx.ellipse(cx, y2, ry2, ry2 * 0.18, 0, 0, Math.PI * 2);
    impCtx.strokeStyle = 'rgba(26,255,140,0.1)';
    impCtx.lineWidth = 0.8;
    impCtx.stroke();
  }

  // Longitude lines (rotating)
  for (let lo = 0; lo < 6; lo++) {
    const ang = (lo / 6) * Math.PI + t * 0.15;
    impCtx.beginPath();
    impCtx.ellipse(cx, cy, Math.abs(Math.cos(ang)) * R, R, ang, 0, Math.PI * 2);
    impCtx.strokeStyle = 'rgba(26,255,140,0.08)';
    impCtx.lineWidth = 0.8;
    impCtx.stroke();
  }

  // City dots (Pakistan cities)
  const cities = [
    { name: 'LHR', lat: 31.5, lon: 74.3 },
    { name: 'KHI', lat: 24.8, lon: 67.0 },
    { name: 'ISL', lat: 33.7, lon: 73.1 },
  ];

  cities.forEach(city => {
    const normLon = (city.lon - 71) / 30;
    const normLat = city.lat / 90;
    const angle = normLon * Math.PI + t * 0.15;
    const dotX = cx + Math.cos(angle) * R * 0.85;
    const dotY = cy - normLat * R * 0.6;
    const pulse = (Math.sin(t * 2 + normLon * 5) + 1) * 0.5;

    const dotGrd = impCtx.createRadialGradient(dotX, dotY, 0, dotX, dotY, 20 + pulse * 15);
    dotGrd.addColorStop(0, 'rgba(26,255,140,0.8)');
    dotGrd.addColorStop(1, 'rgba(26,255,140,0)');
    impCtx.beginPath();
    impCtx.arc(dotX, dotY, 20 + pulse * 15, 0, Math.PI * 2);
    impCtx.fillStyle = dotGrd;
    impCtx.fill();

    impCtx.beginPath();
    impCtx.arc(dotX, dotY, 5, 0, Math.PI * 2);
    impCtx.fillStyle = 'rgba(26,255,140,0.9)';
    impCtx.fill();

    impCtx.fillStyle = 'rgba(26,255,140,0.7)';
    impCtx.font = `${R * 0.1}px "Space Mono", monospace`;
    impCtx.textAlign = 'center';
    impCtx.fillText(city.name, dotX, dotY - 14);
  });

  // Orbiting ring
  impCtx.save();
  impCtx.translate(cx, cy);
  impCtx.rotate(t * 0.3);
  impCtx.beginPath();
  impCtx.ellipse(0, 0, R * 1.35, R * 0.35, 0.3, 0, Math.PI * 2);
  impCtx.strokeStyle = 'rgba(26,255,140,0.15)';
  impCtx.lineWidth = 1.5;
  impCtx.setLineDash([8, 12]);
  impCtx.stroke();
  impCtx.setLineDash([]);

  // Orbiting particle
  const orbX = Math.cos(t * 0.8) * R * 1.35;
  const orbY = Math.sin(t * 0.8) * R * 0.35;
  const oGrd = impCtx.createRadialGradient(orbX, orbY, 0, orbX, orbY, 12);
  oGrd.addColorStop(0, 'rgba(255,184,48,0.9)');
  oGrd.addColorStop(1, 'rgba(255,184,48,0)');
  impCtx.beginPath();
  impCtx.arc(orbX, orbY, 12, 0, Math.PI * 2);
  impCtx.fillStyle = oGrd;
  impCtx.fill();
  impCtx.restore();

  it += 0.012;
  requestAnimationFrame(() => drawImpact(it));
}
drawImpact(0);

// === COUNTER ANIMATION ===
function animateCounters() {
  document.querySelectorAll('[data-target]').forEach(el => {
    const target = parseInt(el.dataset.target);
    let current = 0;
    const step = target / 60;
    const timer = setInterval(() => {
      current = Math.min(current + step, target);
      el.textContent = Math.floor(current).toLocaleString();
      if (current >= target) clearInterval(timer);
    }, 25);
  });
}

// Intersection Observer for counters
const observer = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      animateCounters();
      observer.disconnect();
    }
  });
}, { threshold: 0.3 });
const statsEl = document.querySelector('.hero-stats');
if (statsEl) observer.observe(statsEl);

// Also trigger impact stats
const impObserver = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      document.querySelectorAll('.impact-num[data-target]').forEach(el => {
        const target = parseInt(el.dataset.target);
        let current = 0;
        const step = target / 60;
        const timer = setInterval(() => {
          current = Math.min(current + step, target);
          el.textContent = Math.floor(current).toLocaleString();
          if (current >= target) clearInterval(timer);
        }, 25);
      });
      impObserver.disconnect();
    }
  });
}, { threshold: 0.3 });
const impStatsEl = document.querySelector('.impact-stats');
if (impStatsEl) impObserver.observe(impStatsEl);

// Resize canvas on resize
window.addEventListener('resize', () => {
  vc.width = vc.offsetWidth * devicePixelRatio;
  vc.height = vc.offsetHeight * devicePixelRatio;
  impCanvas.width = impCanvas.offsetWidth * 2;
  impCanvas.height = impCanvas.offsetHeight * 2;
});