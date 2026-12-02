export function initPrismCanvas(canvas) {
  if (!canvas) {
    return { setThinking() {}, pulseBuild() {}, destroy() {} };
  }

  const ctx = canvas.getContext('2d', { alpha: true });
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let rafId = null;
  let isPaused = false;
  let isThinking = false;
  let energy = 1;
  let targetEnergy = 1;
  let buildWave = 0;
  let time = 0;

  const pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };

  const orbs = [
    { x: 0.18, y: 0.22, r: 0.38, vx: 0.0005, vy: 0.00035, color: '41, 72, 255', alpha: 0.34 },
    { x: 0.82, y: 0.24, r: 0.34, vx: -0.0004, vy: 0.00045, color: '255, 84, 50', alpha: 0.28 },
    { x: 0.65, y: 0.82, r: 0.36, vx: 0.00035, vy: -0.0004, color: '0, 184, 122', alpha: 0.26 },
    { x: 0.24, y: 0.78, r: 0.32, vx: -0.0003, vy: -0.0003, color: '255, 176, 32', alpha: 0.3 }
  ];

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (reducedMotion) drawFrame();
  }

  function onPointerMove(e) {
    if (!width || !height) return;
    pointer.tx = e.clientX / width;
    pointer.ty = e.clientY / height;
  }

  function onVisibilityChange() {
    if (document.hidden) {
      isPaused = true;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    } else {
      isPaused = false;
      if (!reducedMotion && !rafId) {
        rafId = requestAnimationFrame(tick);
      }
    }
  }

  function drawFrame() {
    ctx.clearRect(0, 0, width, height);
    const minSide = Math.min(width, height);

    for (let i = 0; i < orbs.length; i += 1) {
      const orb = orbs[i];
      const px = orb.x * width + (pointer.x - 0.5) * (i % 2 === 0 ? 75 : -65);
      const py = orb.y * height + (pointer.y - 0.5) * (i < 2 ? 60 : -55);
      const radius = orb.r * minSide * (1 + Math.sin(time * 0.8 + i * 1.4) * 0.08 + buildWave * 0.14);

      const grad = ctx.createRadialGradient(px, py, 0, px, py, radius);
      const activeAlpha = Math.min(0.55, orb.alpha * (0.95 + (energy - 1) * 0.3));
      grad.addColorStop(0, `rgba(${orb.color}, ${activeAlpha})`);
      grad.addColorStop(0.55, `rgba(${orb.color}, ${activeAlpha * 0.35})`);
      grad.addColorStop(1, `rgba(${orb.color}, 0)`);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(px, py, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    if (buildWave > 0.01) {
      const cx = width * 0.34;
      const cy = height * 0.52;
      const ringRadius = (1 - buildWave) * minSide * 0.95 + 40;
      ctx.strokeStyle = `rgba(41, 72, 255, ${buildWave * 0.28})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, ringRadius, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function tick() {
    if (isPaused) return;

    energy += (targetEnergy - energy) * 0.06;
    buildWave *= 0.94;
    pointer.x += (pointer.tx - pointer.x) * 0.05;
    pointer.y += (pointer.ty - pointer.y) * 0.05;

    time += 0.014 * energy;

    for (let i = 0; i < orbs.length; i += 1) {
      const orb = orbs[i];
      orb.x += orb.vx * energy + Math.cos(time + i) * 0.00045 * energy;
      orb.y += orb.vy * energy + Math.sin(time * 0.9 + i) * 0.00045 * energy;

      if (orb.x < 0.08 || orb.x > 0.92) orb.vx *= -1;
      if (orb.y < 0.08 || orb.y > 0.92) orb.vy *= -1;
    }

    drawFrame();
    rafId = requestAnimationFrame(tick);
  }

  window.addEventListener('resize', resize);
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  document.addEventListener('visibilitychange', onVisibilityChange);

  resize();
  if (!reducedMotion) {
    rafId = requestAnimationFrame(tick);
  }

  return {
    setThinking(active) {
      isThinking = Boolean(active);
      targetEnergy = isThinking ? 2.6 : 1;
    },
    pulseBuild() {
      buildWave = 1;
    },
    destroy() {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    }
  };
}
