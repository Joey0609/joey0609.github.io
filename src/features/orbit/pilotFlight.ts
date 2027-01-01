// The wake is drawn in the prototype's 526 × 406 ship coordinates, independent of screen density.
const wakeWidth = 526 * 1.7, wakeHeight = 406 * 1.45;
const lanes = Array.from({ length: 61 }, (_, i) => ({
  fullAt: i / 60,
  depth: .36 + .64 * (i * 37 % 61) / 60,
  angle: Math.sin(i * 15.11) * .035,
  height: (i * 19 % 61 - 30) * 8.6 + 4 * Math.sin(i * 22),
  phase: i * .618034 % 1,
  size: i % 7 === 0 ? 3.7 : i % 3 === 0 ? 2.42 : 1.48,
  length: 68 + i * 17 % 155,
  twinkle: i % 9 === 1,
}));

function ramp(start: number, end: number, value: number) {
  const t = Math.min(1, Math.max(0, (value - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

export function startThrust(ship: HTMLSpanElement, jet: HTMLSpanElement, onRest: () => void) {
  const compact = ship.offsetWidth < 360;
  let start = performance.now(), releaseAt = Infinity;
  let pose = 0, from = 0, frame = 0;

  function advance(now: number) {
    const t = Math.max(0, now - start), out = Math.max(0, now - releaseAt);
    if (out >= 640) return onRest();
    const energy = (.15 + .85 * ramp(0, 178, t)) * (1 - ramp(0, 234, out));
    // Recoil, surge past the resting thrust position, then spring back on release.
    if (t < 66) pose = from - .135 * ramp(0, 66, t);
    else if (t < 247) pose = 1.185 + (from - .135 - 1.185) * Math.pow(1 - (t - 66) / 181, 2.3);
    else pose = 1 + .185 * Math.exp(-(t - 247) / 96) * Math.cos((t - 247) * .017);
    if (out) {
      const r = out / 640;
      pose *= Math.exp(-5.2 * r) * (Math.cos(10.9 * r) + .68 * Math.sin(10.9 * r)) * (1 - ramp(.68, 1, r));
    }
    const flutter = (Math.sin(t * .077) + Math.cos(t * .113) * .48) * energy;
    const x = pose * (compact ? 8.4 : 10.35) + .28 * flutter;
    const y = pose * (compact ? -5.6 : -7.85) + .31 * flutter + Math.sin(t * .022) * .56 * energy;
    const bank = pose * (compact ? -2 : -3.55) + Math.sin(t * .063) * .29 * energy;
    ship.style.transform = `translate3d(${x}%,${y}%,0) rotate(${bank}deg) scale(${1 + pose * .041},${1 + pose * .016})`;
    jet.style.opacity = String(energy * .98);
    jet.style.scale = `${.32 + energy * .65 + flutter * .042} ${.62 + energy * .36 - flutter * .044}`;
    frame = requestAnimationFrame(advance);
  }

  advance(start);
  return {
    stop() {
      cancelAnimationFrame(frame);
      ship.style.transform = jet.style.opacity = jet.style.scale = "";
    },
    reignite() {
      from = pose;
      start = performance.now();
      releaseAt = Infinity;
    },
    release() {
      // Let even a short tap finish its initial bounce, independently of the hold timer.
      releaseAt = Math.max(start + 465, performance.now());
    },
  };
}

function streaks(ctx: CanvasRenderingContext2D, time: number, charge: number, flightMs: number, dark: boolean, minSize: number) {
  const { width, height } = ctx.canvas;
  ctx.resetTransform();
  ctx.clearRect(0, 0, width, height);
  ctx.setTransform(width / wakeWidth, 0, 0, height / wakeHeight, width * .5294, height * .545);
  ctx.rotate(-.397);
  ctx.globalAlpha = ramp(0, 1, charge);
  const glow = ctx.createRadialGradient(30, -35, 40, 30, -35, 370);
  glow.addColorStop(0, dark ? "#77edff9c" : "#eaffffb8");
  glow.addColorStop(.6, dark ? "#3080ff53" : "#2887ff40");
  glow.addColorStop(1, "#4bd5ff00");
  ctx.fillStyle = glow;
  ctx.fillRect(-410, -340, 840, 720);

  // Fade in a few scattered lanes at a time, keeping each one's path stable.
  const brightness = ramp(0, .1, charge) * (.65 + .35 * charge);
  for (const { fullAt, depth, angle, height, phase, size, length, twinkle } of lanes) {
    const strength = ramp(fullAt - .12, fullAt, charge) * brightness;
    if (!strength) break;
    const t = (phase + time * (.9 + depth * 1.95)) % 1;
    const intensity = ramp(0, .13, t) * (1 - ramp(.68, 1, t)) * strength;
    if (intensity < .02) continue;
    const x = 486 - 1040 * t, y = height + angle * x;
    const len = length * (.24 + charge * .9) * depth;
    const thick = Math.max(size, minSize) * (.47 + depth * .61);
    ctx.globalAlpha = Math.min(1, intensity * (.3 + depth * .82));
    const tail = ctx.createLinearGradient(x, y, x + len, y);
    tail.addColorStop(0, "#fff");
    tail.addColorStop(.18, twinkle ? "#bcfffc" : "#eefbff");
    tail.addColorStop(1, "#b9f6ff00");
    ctx.fillStyle = tail;
    ctx.beginPath();
    ctx.moveTo(x - thick * 1.5, y);
    ctx.lineTo(x + thick, y - thick * .5);
    ctx.lineTo(x + len, y + angle * len);
    ctx.lineTo(x + thick, y + thick * .5);
    ctx.fill();
    if (twinkle) {
      ctx.beginPath();
      ctx.moveTo(x - 7, y);
      ctx.quadraticCurveTo(x, y - 1, x, y - 5);
      ctx.quadraticCurveTo(x, y, x + 12, y);
      ctx.quadraticCurveTo(x, y, x, y + 5);
      ctx.quadraticCurveTo(x, y + 1, x - 7, y);
      ctx.fillStyle = "#fff";
      ctx.fill();
    }
  }

  // The shock fronts now pass through the exhaust at liftoff.
  for (let i = 0; i < 3; i++) {
    const t = (flightMs - i * 74) / 440;
    if (t < 0 || t > 1) continue;
    ctx.lineWidth = 1.45 * (1 - t) + .5;
    ctx.strokeStyle = "#e6ffff";
    ctx.globalAlpha = .78 * (1 - t) * ramp(0, .12, t);
    ctx.beginPath();
    ctx.ellipse(182 - 485 * t, 8, 14 + t * 66, 41 + t * 181, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

export function startWake(canvas: HTMLCanvasElement, chargeMs: number) {
  const density = Math.min(2, window.devicePixelRatio || 1);
  const dark = document.documentElement.classList.contains("dark");
  const { offsetWidth, offsetHeight } = canvas;
  if (!offsetWidth || !offsetHeight) return;
  // Keep fine streaks visible on a small phone, regardless of pixel density.
  const minSize = wakeWidth / offsetWidth;
  canvas.width = Math.ceil(offsetWidth * density);
  canvas.height = Math.ceil(offsetHeight * density);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const start = performance.now();
  let last = start, phase = 0, frame = 0;
  const advance = (now: number) => {
    const age = Math.max(0, now - start);
    const charge = Math.min(1, age / chargeMs);
    const speed = .14 + 1.1 * charge ** 1.6;
    phase += Math.max(0, Math.min(60, now - last)) * speed / 1000;
    streaks(ctx, phase, charge, age - chargeMs, dark, minSize);
    last = now;
    frame = requestAnimationFrame(advance);
  };

  advance(start);
  return () => {
    cancelAnimationFrame(frame);
    ctx.resetTransform();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };
}

// Independent of the real launch schedule. Move the pilot, not its stationary airspace observer.
export function startLaunch(pilot: HTMLButtonElement, reduced: boolean, onRest: () => void) {
  if (reduced) {
    const timer = window.setTimeout(onRest, 650);
    return () => clearTimeout(timer);
  }

  const bounds = pilot.getBoundingClientRect();
  const exit = (innerWidth - bounds.left) / bounds.width + 1;
  const entry = bounds.left / bounds.width + .8;
  const mobile = innerWidth <= 680;
  const start = performance.now();
  const departure = 1.08, landing = departure + 1.58;
  let frame = 0;

  function advance(now: number) {
    const t = Math.max(0, now - start) / 1000;
    if (t >= landing) return onRest();

    let x, y, bank, size, thrust;
    if (t < departure) {
      const lift = 1 - (1 - Math.min(1, t / .43)) ** 3;
      const out = (t / departure) ** 2.58;
      x = (mobile ? .08 : .116) * lift + exit * out;
      y = -(mobile ? .06 : .084) * lift - .41 * out + .012 * Math.sin(t * 2.05);
      bank = -4.9 * lift - 5 * out;
      size = 1 + .029 * lift - .39 * out;
      thrust = 1;
    } else {
      // Circle back across the gap above the greeting before descending into the original slot.
      x = -entry * ((landing - t) / (landing - departure)) ** 2;
      const approach = ramp(-1, 0, x);
      y = (mobile ? -.18 : -.66) * (1 - approach) + .08 * Math.sin(Math.PI * approach);
      bank = 19 * (1 - approach) - 2 * Math.sin(Math.PI * approach);
      size = 1 - (mobile ? .8 : .925) * (1 - approach);
      thrust = .79 * (1 - ramp(.54, 1, approach));
    }
    pilot.style.transform = `translate3d(${x * 100}%,${y * 100}%,0) rotate(${bank}deg) scale(${size})`;
    pilot.style.setProperty("--pilot-thrust", String(thrust));
    frame = requestAnimationFrame(advance);
  }

  advance(start);
  return () => {
    cancelAnimationFrame(frame);
    pilot.style.transform = "";
    pilot.style.removeProperty("--pilot-thrust");
  };
}
