// The wake is drawn in the prototype's 526 × 406 ship coordinates, independent of screen density.
const lanes = Array.from({ length: 61 }, (_, i) => ({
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

function streaks(ctx: CanvasRenderingContext2D, age: number, dark: boolean, weight: number) {
  const { width, height } = ctx.canvas;
  const seconds = age / 1000;
  const time = seconds * (.45 + .08 * seconds);
  const energy = .65 + .35 * ramp(0, 3500, age);
  ctx.resetTransform();
  ctx.clearRect(0, 0, width, height);
  ctx.setTransform(width / 894.2, 0, 0, height / 588.7, width * .5294, height * .545);
  ctx.rotate(-.397);
  ctx.globalAlpha = energy;
  const glow = ctx.createRadialGradient(30, -35, 40, 30, -35, 370);
  glow.addColorStop(0, dark ? "#77edff9c" : "#eaffffb8");
  glow.addColorStop(.6, dark ? "#3080ff53" : "#2887ff40");
  glow.addColorStop(1, "#4bd5ff00");
  ctx.fillStyle = glow;
  ctx.fillRect(-410, -340, 840, 720);

  for (const { depth, angle, height, phase, size, length, twinkle } of lanes) {
    const t = (phase + time * (.9 + depth * 1.95)) % 1;
    const intensity = ramp(0, .13, t) * (1 - ramp(.68, 1, t)) * energy;
    if (intensity < .02) continue;
    const x = 486 - 1040 * t, y = height + angle * x;
    const len = length * (.24 + energy * .9) * depth, thick = size * (.47 + depth * .61) * weight;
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

  // Three shock fronts pass through the exhaust once as the boost begins.
  for (let i = 0; i < 3; i++) {
    const t = (age - 88 - i * 74) / 440;
    if (t < 0 || t > 1) continue;
    ctx.lineWidth = 1.45 * (1 - t) + .5;
    ctx.strokeStyle = "#e6ffff";
    ctx.globalAlpha = .78 * (1 - t) * energy;
    ctx.beginPath();
    ctx.ellipse(182 - 485 * t, 8, 14 + t * 66, 41 + t * 181, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

export function startWake(canvas: HTMLCanvasElement) {
  const density = Math.min(2, window.devicePixelRatio || 1);
  const dark = document.documentElement.classList.contains("dark");
  const { offsetWidth, offsetHeight } = canvas;
  // Keep the streaks visible on narrow screens without changing their travel distance.
  const weight = Math.min(2, Math.max(1, 530 / offsetWidth));
  canvas.width = Math.ceil(offsetWidth * density);
  canvas.height = Math.ceil(offsetHeight * density);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const start = performance.now();
  let frame = 0;
  const advance = (now: number) => {
    streaks(ctx, Math.max(0, now - start), dark, weight);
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
