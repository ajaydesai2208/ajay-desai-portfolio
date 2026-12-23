const clamp = (value, max) => Math.max(-max, Math.min(max, value));
export function ease(x) {
  const p = Math.max(0, Math.min(1, x));
  return p * p * (3 - 2 * p);
}

export function around(angle, origin) {
  return origin + Math.atan2(Math.sin(angle - origin), Math.cos(angle - origin));
}

// A moving target can reverse while a damped axis is still coasting.
export function axis() {
  let position, velocity = 0;
  return {
    get speed() { return velocity; },
    follow(target, dt, frequency, limit, lock = 0, acceleration = Infinity) {
      position ??= target;
      const offset = position - target;
      const drift = velocity + frequency * offset;
      const decay = Math.exp(-frequency * dt);
      const next = clamp((velocity - frequency * drift * dt) * decay, limit);
      const delta = next - velocity;
      if (Math.abs(delta) > acceleration * dt) {
        const change = clamp(delta, acceleration * dt);
        position += (velocity + change / 2) * dt;
        velocity += change;
      } else {
        velocity = next;
        position += clamp((offset + drift * dt) * decay - offset, limit * dt);
      }
      // Carry the port's position into release without springing back to a stale target.
      position += (target - position) * lock;
      velocity *= 1 - lock;
      return position;
    },
  };
}

export function docking() {
  let engaged = false, progress = 0, dwell = 0;
  return (remaining, dt) => {
    if (remaining < 12) engaged = true;
    if (remaining > 38) engaged = false;
    // Allow a complete free orbit after the mooring inspection.
    dwell = engaged ? (dwell + dt) % 54 : 0;
    const departing = dwell > 14;
    // Retrace the approach in reverse. First open the latch, then back away
    // along the port axis, then turn. A reversal can interrupt any of these.
    progress = Math.min(7, Math.max(0, progress + dt * (!engaged ? -5 : departing ? -1.6 : 1)));
    return {
      approach: ease((progress - 1.4) / 2.6),
      alignment: ease((progress - 1.9) / 1.9),
      closure: ease((progress - 4) / 2.3),
      capture: ease((progress - 6.3) / .7),
    };
  };
}

const { sin, cos, PI } = Math;
// Precess the ellipse and vary its eccentricity without changing velocity at a seam.
export function orbit(t, w, h, seed) {
  const phase = t * ((2 * PI) / 35) - 0.32 + 0.17 * sin(t * 0.43 + seed);
  const radius = (w < 760 ? 0.065 : 0.092) + 0.012 * sin(t * 0.21 + seed);
  const depth = sin(phase);
  return {
    x: w * (0.54 + radius * cos(phase) + 0.012 * sin(t * 0.37)),
    y: h * (0.55 + 0.19 * depth + 0.045 * sin(phase * 2 + seed)),
    size: Math.min(w * 0.19, h * 0.37, 240) * (0.76 + 0.23 * depth),
  };
}

// Keep the long axis nearly vertical in the narrow reading gutter.
export function passage(gutter) {
  const edge = Math.max(9, gutter * .48);
  const span = Math.min(88, Math.max(gutter * .72, Math.min(38, gutter * 1.35)));
  return { edge, span, pitch: ease((80 - gutter) / 46) };
}

// Flatten the ends of the projected ellipse. A crossing passes behind the
// reading surface, then spends longer in the open sky on the opposite side.
export function flypast(lane, width, phase, cameraX) {
  const arc = Math.sin(phase);
  const side = Math.tanh(3 * Math.cos(phase)) / Math.tanh(3);
  const distance = 1 - side * side;
  const sway = (.32 + .15 * arc + .06 * cameraX) * lane.edge;
  const radius = width * .5 - lane.edge - sway;
  const depth = 1 - .48 * distance - .09 * (1 + arc);
  const bank = Math.atan2(.52 * side, -arc);
  return {
    x: width * .5 + radius * side,
    angle: bank,
    depth,
    crossing: distance,
  };
}

// Invert the plate transform to clip the same lunar limb in both renderers.
export function occultation(moon, x, y, size, width, height, angle = 0, scale = 1) {
  if (!moon || scale <= 0) return "";
  const dx = moon.x - x, dy = moon.y - y;
  if (Math.hypot(dx, dy) > moon.r + size) return "";
  const mx = width / 2 + (dx * cos(angle) + dy * sin(angle)) / scale;
  const my = height / 2 + (dy * cos(angle) - dx * sin(angle)) / scale;
  const r = moon.r / scale;
  return `radial-gradient(circle at ${mx}px ${my}px, transparent ${r - .5}px, black ${r + .5}px)`;
}

// Resolve acceleration into the ship frame. A coast needs no jets, braking
// uses the opposite pair, and a sideways correction uses both on one side.
export function attitude() {
  const bank = axis();
  let vx = 0, vy = 0, spin = 0, torque = 0, lateral = 0, axial = 0;
  return (dt, heading, turn, xSpeed, ySpeed, size, alignment, closure) => {
    if (dt > 0) {
      const forward = (xSpeed - vx) * cos(heading) + (ySpeed - vy) * sin(heading);
      const cross = (ySpeed - vy) * cos(heading) - (xSpeed - vx) * sin(heading);
      const response = 1 - Math.exp(-dt * 19);
      axial += (Math.tanh(forward / (dt * Math.max(size, 40) * 10)) - axial) * response;
      lateral += (Math.tanh(cross / (dt * Math.max(size, 40) * 12)) - lateral) * response;
      torque += (Math.tanh((turn - spin) / (dt * 7)) - torque) * response;
    }
    vx = xSpeed;
    vy = ySpeed;
    spin = turn;
    const roll = bank.follow((.32 * Math.tanh(turn) + .14 * lateral) * (1 - alignment), dt, 9, 1.9, alignment);
    return { roll, axial, torque: torque * (1 - alignment), lateral: lateral * (1 - closure) };
  };
}

// Contact transfers a single impulse. Opening the guides cannot replay it.
export function recoil() {
  let age = 1, previous = 0;
  return (capture, dt) => {
    age = capture > 0 && previous === 0 ? 0 : Math.min(1, age + dt);
    previous = capture;
    return sin(11 * age) * Math.exp(-5 * age) * (1 - age);
  };
}
