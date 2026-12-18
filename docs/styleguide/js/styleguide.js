const COLOURS = [
  ['Ink', '#121410'],
  ['Paper', '#F2FDFA'],
  ['Lime', '#D6F24A'],
  ['Sage', '#B9C9C0'],
  ['Mint', '#B1E7B2'],
  ['Blue', '#95C6FF'],
];
const MAX_COLONIES = 7;

// через несколько секунд после того, как колония плеснь вырастет
const LIVE_FOR = 5;
const FILL_FADE = 2.5;
const TRACE_FADE = 2;

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const darkScheme = matchMedia('(prefers-color-scheme: dark)');

const cover = document.getElementById('start');
const plantCanvas = document.getElementById('plant');
const readingCanvas = document.getElementById('grow');
const swatches = document.getElementById('swatches');
const copied = document.getElementById('copied');
const tocLinks = document.querySelectorAll('.toc nav a');
const sections = document.querySelectorAll('main section[id]');

if (checkElements()) {
  plantColonies();
  growReadingColony();
  copySwatches();
  highlightChapter();
}

function checkElements() {
  const required = { cover, plantCanvas, readingCanvas, swatches, copied };
  const missing = Object.keys(required).filter((name) => !required[name]);
  if (missing.length) console.warn('Style guide: missing elements:', missing.join(', '));
  return missing.length === 0;
}

function plantColonies() {
  const planted = [];
  const startTime = performance.now();
  let canvas = setupCanvas(plantCanvas);

  cover.addEventListener('pointerdown', (e) => {
    if (e.target.closest('a, button')) return;
    const rect = plantCanvas.getBoundingClientRect();
    const seed = (e.clientX * 31 + e.clientY * 17) | 0;
    const colony = makeColony(e.clientX - rect.left, e.clientY - rect.top, seed, 0.9 + Math.random() * 0.5);
    planted.push({ ...colony, plantedAt: (performance.now() - startTime) / 1000 });
    if (planted.length > MAX_COLONIES) planted.shift();
  });

  addEventListener('resize', () => {
    canvas = setupCanvas(plantCanvas);
  });

  function animate(now) {
    const time = (now - startTime) / 1000;
    const line = darkScheme.matches ? '#F2FDFA' : '#121410';

    canvas.ctx.clearRect(0, 0, canvas.w, canvas.h);
    for (const colony of planted) {
      const age = time - colony.plantedAt;
      const dying = age - colony.end - LIVE_FOR;
      const alive = 1 - clamp(dying / FILL_FADE);
      const trace = 1 - clamp((dying - FILL_FADE) / TRACE_FADE);
      if (reduceMotion) {
        drawColony(canvas, colony, 99, 1, '#D6F24A', line, 1);
      } else {
        drawColony(canvas, colony, age, alive, '#D6F24A', line, trace);
      }
    }

    // Колония исчезает, как только её след стирается; при ослаблении движения она попросту пропадает.
    while (planted.length && time - planted[0].plantedAt > planted[0].end + LIVE_FOR + FILL_FADE + TRACE_FADE) {
      planted.shift();
    }
    requestAnimationFrame(animate);
  }

  requestAnimationFrame(animate);
}

function growReadingColony() {
  let canvas = setupCanvas(readingCanvas);
  const colony = makeColony(canvas.w * 0.5, canvas.h * 0.55, 7, 0.62);

  function draw() {
    const scrolled = Math.min(1, scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight));
    canvas.ctx.clearRect(0, 0, canvas.w, canvas.h);
    drawColony(canvas, colony, 0.35 + scrolled * (colony.end - 0.2), 1, '#D6F24A', '#B9C9C0', 1);
  }

  addEventListener('scroll', draw, { passive: true });
  addEventListener('resize', () => {
    canvas = setupCanvas(readingCanvas);
  });
  draw();
}

function copySwatches() {
  swatches.innerHTML = COLOURS.map(([name, hex]) =>
    `<button type="button" style="background:${hex}" aria-label="Copy ${name} ${hex}" title="${name} ${hex}" data-name="${name}" data-hex="${hex}"></button>`
  ).join('');

  swatches.addEventListener('click', async (e) => {
    const button = e.target.closest('button');
    if (!button) return;
    const { name, hex } = button.dataset;
    try {
      await navigator.clipboard.writeText(hex);
      copied.textContent = `${name} ${hex} copied`;
    } catch {
      copied.textContent = `${name} ${hex}`;
    }
  });
}

function highlightChapter() {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      for (const link of tocLinks) link.classList.toggle('active', link.dataset.s === entry.target.id);
    }
  }, { rootMargin: '-45% 0px -50% 0px' });

  sections.forEach((section) => observer.observe(section));
}

// плесень рисунок

//mulberry32, значит, из одного и того же семени всегда вырастает одна и та же колония
function seededRandom(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(value) {
  return Math.min(1, Math.max(0, value));
}

function makeColony(x, y, seed, size) {
  const rand = seededRandom(seed);
  const circles = [{ x, y, r: 16 * size + rand() * 8 * size, born: 0 }];
  const spores = [];
  const arms = 3 + Math.floor(rand() * 3);
  const startAngle = rand() * 6.28;

  function growArm(px, py, angle, length, radius, time, depth) {
    const step = radius * 0.55;
    for (let i = 0; i < Math.floor(length / step); i++) {
      angle += (rand() - 0.5) * 0.7;
      px += Math.cos(angle) * step;
      py += Math.sin(angle) * step;
      time += (step / 150) * (0.6 + rand() * 0.8);
      circles.push({ x: px, y: py, r: radius * (0.75 + rand() * 0.5), born: time });
      if (depth < 1 && rand() < 0.09) {
        growArm(px, py, angle + (rand() < 0.5 ? -1 : 1) * 0.9, length * 0.5, radius * 0.8, time, depth + 1);
      }
    }
    for (let j = 0; j < 3 + Math.floor(rand() * 3); j++) {
      circles.push({
        x: px + (rand() - 0.5) * radius * 2,
        y: py + (rand() - 0.5) * radius * 2,
        r: radius * (1 + rand() * 0.7),
        born: time + 0.2 + rand() * 0.4,
      });
    }
  }

  for (let k = 0; k < arms; k++) {
    const angle = startAngle + (k * 6.28) / arms + (rand() - 0.5) * 0.8;
    growArm(x, y, angle, (70 + rand() * 110) * size, (9 + rand() * 6) * size, 0.05, 0);
  }

  for (const c of circles) {
    for (let j = 0; j < Math.max(1, Math.round((c.r * c.r) / 60)); j++) {
      const angle = rand() * 6.28;
      const dist = Math.sqrt(rand()) * Math.max(0, c.r - 5);
      if (rand() < 0.9 - c.born * 0.2) {
        spores.push({
          x: c.x + Math.cos(angle) * dist,
          y: c.y + Math.sin(angle) * dist,
          r: 1.4 + rand() * 1.5,
          rotation: rand() * 3,
          born: c.born + 0.3,
        });
      }
    }
  }

  return { circles, spores, end: Math.max(...circles.map((c) => c.born + 0.7)) };
}

function setupCanvas(canvas) {
  const dpr = Math.min(2, devicePixelRatio || 1);
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const buffer = document.createElement('canvas');

  for (const c of [canvas, buffer]) {
    c.width = w * dpr;
    c.height = h * dpr;
    c.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  return { ctx: canvas.getContext('2d'), buffer, bufferCtx: buffer.getContext('2d'), w, h };
}

// «Alive» плавно меняет заливку; «opacity» (непрозрачность) плавно меняет весь объект целиком, включая след.
function drawColony(target, colony, age, alive, fill, line, opacity) {
  const { bufferCtx: ctx, buffer, w, h } = target;
  const body = shape(0);
  const dots = new Path2D();

  function shape(extra) {
    const path = new Path2D();
    for (const c of colony.circles) {
      const grown = Math.min(1, (age - c.born) / 0.7);
      if (grown <= 0) continue;
      const r = c.r * grown + extra;
      path.moveTo(c.x + r, c.y);
      path.arc(c.x, c.y, r, 0, 6.2832);
    }
    return path;
  }

  if (opacity <= 0) return;

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = line;
  ctx.fill(shape(3));
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fill(body);
  ctx.globalCompositeOperation = 'source-over';

  if (alive > 0) {
    ctx.globalAlpha = alive;
    ctx.fillStyle = fill;
    ctx.fill(body);
    ctx.globalAlpha = 1;
  }

  for (const s of colony.spores) {
    if (age < s.born) continue;
    dots.moveTo(s.x + s.r, s.y);
    dots.ellipse(s.x, s.y, s.r, s.r * 0.7, s.rotation, 0, 6.2832);
  }
  ctx.fillStyle = line;
  ctx.fill(dots);

  target.ctx.globalAlpha = opacity;
  target.ctx.drawImage(buffer, 0, 0, w, h);
  target.ctx.globalAlpha = 1;
}
