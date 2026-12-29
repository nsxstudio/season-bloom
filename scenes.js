'use strict';
(() => {
const {sin, cos, PI, sqrt, pow, abs, exp, log, min, max, hypot, atan2, round, ceil} = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
const ease = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]];
const norm = a => mul(a, 1 / (hypot(...a) || 1));
const random = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const hill = (x, z) => -.045 * (x*x + z*z) + .05 * sin(1.3*x + 1) * sin(1.1*z);
const PINK = [1, .63, .77], BLUSH = [.95, .09, .3], GOLD = [1, .62, .22], BARK = [.22, .125, .105];
const AUTUMN = [[1,.36,.03], [.95,.1,.03], [1,.58,.08], [.75,.04,.05]], GOLDEN = 2.39996;

function sheet(out, nu, nv, fn, color, born = -9, mode = 0) {
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const u = (i + .5) / nu, v = (j + .5) / nv, p = fn(u, v);
    out.letter(p, add(fn(u + .5 / nu, v), p, -1), add(fn(u, v + .5 / nv), p, -1),
      typeof color === 'function' ? color(u, v) : color, typeof born === 'function' ? born(u, v) : born, mode);
  }
}

function branch(way, thick, thin, far, level, early) {
  const run = [0];
  for (let i = 1; i < way.length; i++) run.push(run[i - 1] + hypot(...add(way[i], way[i - 1], -1)));
  const length = run[run.length - 1];
  return {way, thick, thin, far, level, early, length,
    at(f) {
      let i = 0;
      while (i < way.length - 2 && run[i + 1] < f * length) i++;
      const k = clamp((f * length - run[i]) / (run[i + 1] - run[i]));
      return [mix(way[i], way[i + 1], k), norm(add(way[i + 1], way[i], -1)), thick + (thin - thick) * f];
    },
    born(f) { const d = far + f * length; return early ? -4 + .3 * d : 1.05 * (d - 1.25) + .1; }};
}
function wander(R, p, d, length, lift) {
  const way = [p], n = 10;
  let noise = [0, 0, 0];
  for (let k = 0; k < n; k++) {
    noise = noise.map(v => v * .6 + (R() - .5) * .55);
    d = norm(add(add(d, noise, .5), [0, lift / n + .16 * max(0, 1.75 - way[k][1]), 0]));
    way.push(add(way[k], d, length / n));
  }
  return way;
}
function aside(d, angle, turn) {
  const a = norm(cross(d, [0, 1, .13])), b = cross(d, a);
  return norm(add(mul(d, cos(angle)), add(mul(a, cos(turn)), b, sin(turn)), sin(angle)));
}
function tree(R) {
  const trunk = branch([[.02,-.15,0], [.11,.35,.04], [-.05,.85,-.03], [.09,1.3,.03], [.02,1.72,-.03]], .2, .095, 0, 0, true);
  const all = [trunk];
  let parents = [];
  for (let k = 0; k < 10; k++) {
    const f = .56 + .44 * pow(k / 9, .9), [p, , r] = trunk.at(f), a = k * GOLDEN + .35;
    const up = k ? .42 + 1.3 * pow(k / 9, 1.6) + (R() - .5) * .16 : .42;
    parents.push(branch(wander(R, p, norm([sin(a), up, cos(a)]), k ? 1.65 + .35 * R() : 1.75, .12), r * .62, .026, f * trunk.length, 1, !k));
  }
  all.push(...parents);
  for (const [count, share] of [[5, .5], [3, .55]]) {
    const young = [];
    for (const b of parents) for (let k = 0; k < count; k++) {
      const f = .3 + .7 * (k + .2 + .6 * R()) / count, [p, d, r] = b.at(f);
      const long = b.length * share * (.75 + .4 * R()) * (1.25 - .55 * f);
      young.push(branch(wander(R, p, aside(d, .55 + .45 * R(), k * GOLDEN + R() - .5), long, b.level === 2 ? -.1 : .22),
        r * .66, b.level === 2 ? .0085 : .013, b.far + f * b.length, b.level + 1, b.early));
    }
    all.push(...young);
    parents = young;
  }
  return all;
}
function skin(out, R, b, snow) {
  const [cw, ch] = [[.032, .045], [.03, .042], [.028, .038], [.024, .03]][b.level];
  const grow = snow ? 1.12 : 1, extra = snow ? .018 : 0;
  const mean = (.6 * b.thick + .4 * b.thin) * grow + extra;
  const rows = max(3, round(2 * PI * mean / ch)), cols = ceil(b.length / cw);
  for (let i = 0; i < cols; i++) {
    const f = (i + .5) / cols, [p, t] = b.at(f);
    const s = norm(cross(t, [.31, .22, .92])), o = cross(t, s);
    for (let j = 0; j < rows; j++) {
      const a = (j + .5) / rows * 2 * PI, n = add(mul(s, cos(a)), o, sin(a));
      if (snow && n[1] <= .3) continue;
      let r = (b.thick + (b.thin - b.thick) * pow(f, .8)) * grow + extra;
      if (!b.level) r *= 1 + .75 * pow(1 - f, 9) * (1 + .35 * sin(5 * a)) + .07 * sin(4 * a + 6 * f);
      const around = add(mul(s, -sin(a)), o, cos(a));
      const ring = .5 + .5 * sin(f * b.length * 46 + 1.5 * sin(2 * a));
      const q = add(p, n, r), U = mul(t, b.length / cols / 2), V = mul(around, -r * PI / rows);
      if (snow) out.letter(add(q, [0, .012, 0]), U, V, [.93, 1.11, 1.42], 10 + 1.2 * pow(R(), .8), 5 + (12.45 + .9 * R()) / 100);
      else out.letter(q, U, V, mul(BARK, .72 + .65 * pow(ring, 5) + .25 * b.level), b.born(f), 0);
    }
  }
}
function blossom(out, R, c, face, size, born, leave, nu, nv) {
  const E = norm(cross(face, [R() - .5, R() - .5, R() + .1])), N = cross(E, face), tint = R() * .35;
  const mode = 1 + leave / 100;
  for (let k = 0; k < 5; k++) {
    const az = k * 1.2566 + R() * .14, along = add(mul(E, cos(az)), N, sin(az)), side = add(mul(E, -sin(az)), N, cos(az));
    const shape = (u, v) => .45 * pow(sin(PI * pow(clamp(v, .02), 1.05) * .93), .7) + .03;
    sheet(out, nu, nv, (u, v) => {
      const x = (u * 2 - 1) * shape(u, v), y = v * (1 - .24 * exp(-pow(x / .3, 2))), a = 1.05 + .2 * y;
      const lift = .45 * x * x;
      return add(add(add(c, along, size * (.05 + y * sin(a) - lift * cos(a))), face, size * (.05 + y * cos(a) + lift * sin(a))), side, size * x);
    }, (u, v) => {
      const deep = clamp(.95 * exp(-v / .2) + .1 * pow(sin(12 * u), 2));
      return mul(mix(mix(PINK, BLUSH, tint), BLUSH, deep), .42 + .35 * v + .75 * pow(abs(u * 2 - 1), 3));
    }, (u, v) => born + .45 * v, mode);
  }
  for (let k = 0; k < 6; k++) {
    const g = k * GOLDEN, tip = add(add(add(c, face, size * .45), E, cos(g) * size * .2), N, sin(g) * size * .2);
    out.letter(tip, mul(E, size * .07), mul(N, -size * .07), mul(GOLD, 1.3), born + .5, mode);
  }
}

const YEAR = [0, 4.9, 6.3, 7.7, 8.8, 10, 10.9, 12.5, 13.8, 15];
const four = (a, b, c, d) => [a, a, b, b, c, c, d, d, a, a];
const DIM = four([.42,.12,.26], [.05,.26,.2], [.42,.15,.04], [.09,.22,.26]);
const PALE = four([.86,.5,.66], [.42,.74,.56], [.95,.58,.28], [.55,.7,.98]);
const SPRING = [.055,.115,.05], MEADOW = four(SPRING, [.04,.14,.05], [.23,.12,.04], [.2,.12,.05]);
MEADOW[6] = [.23,.12,.04];
const LOCK = {spring: 3, summer: 7, autumn: 8.9, winter: 12};
function blend(list, t, out) {
  let i = 1;
  while (i < YEAR.length - 1 && YEAR[i] < t) i++;
  const k = ease(YEAR[i - 1], YEAR[i], t);
  for (let j = 0; j < 3; j++) out[j] = list[i - 1][j] + (list[i][j] - list[i - 1][j]) * k;
}

const look = {tint: new Float32Array(24).fill(1), size: new Float32Array(8).fill(1), dim: new Float32Array(3), pale: new Float32Array(3), frost: 0, melt: 0, time: 0, now: 0};
const ground = new Float32Array(3);
let petals, cherries, leaves, flakes, tour, orbit;

function pile(R, count, sources, color) {
  const a = new Float32Array(count * 11);
  for (let n = 0; n < count; n++) {
    const [p, leave] = sources[n * 7 % sources.length];
    a.set([p[0] + (R() - .5) * .08, p[1] + (R() - .5) * .08, p[2] + (R() - .5) * .08, leave + R() * .1,
      R() * 6.28, .7 + .6 * R(), .15 + .75 * R(), 2 + 2.5 * R(), ...color(R())], n * 11);
  }
  return a;
}
function fall(out, a, letters, length, until, t, locked) {
  for (let n = 0, o = 0; o < a.length; n++, o += 11) {
    const ph = a[o + 4], speed = a[o + 5] * 1.5, wind = a[o + 6] * .7, pace = a[o + 7];
    const cycle = (t / 7.5 + ph / 6.28) % 1 * 5, age = locked ? cycle : t - a[o + 3];
    const fade = locked ? ease(0, .2, cycle) * (1 - ease(4.3, 5, cycle)) : 1 - ease(until, until + .8, t);
    if (age < 0 || fade <= 0) continue;
    const s = max(.05, (a[o + 1] - hill(a[o] + wind, a[o + 2])) / speed), land = (s + sqrt(s * s + 2 * s)) / 2, k = min(age, land);
    const sway = .16 * (sin(pace * k + ph) - sin(ph)) * clamp(k / .6);
    const x = a[o] + wind * k + sway, z = a[o + 2] + .35 * wind * k * cos(ph) + .7 * sway;
    const y = max(a[o + 1] - speed * k * k / (k + .5), hill(x, z) + .035), flat = 1 - .9 * ease(-.25, .1, age - land);
    const g = ph + pace * k * 1.1, c = cos(g), d = sin(g), half = length / letters / 2, h = length * .3 * fade * (.85 + .25 * speed / 1.5), w = half * fade * (.85 + .25 * speed / 1.5);
    out.t = n * 3;
    for (let i = 0; i < letters; i++) {
      const off = (i - (letters - 1) / 2) * half * 2 * fade;
      out.put(x + c * off, y + d * flat * off * .7, z + d * off, c * w, d * flat * w * .7, d * w, -d * h, c * flat * h, c * h * (1 - flat * .5), a[o + 8], a[o + 9], a[o + 10]);
    }
  }
}

const cherry = {
  id: 'cherry', name: 'Cherry Tree', hasSeasons: true,
  init(out) {
    const R = random(235), wood = tree(R), limb = wood[1], tip = limb.at(1)[0];
    const side = atan2(tip[0], tip[2]), front = [sin(side), .25, cos(side)], east = [cos(side), 0, -sin(side)];
    for (const b of wood) { skin(out, R, b, false); skin(out, R, b, true); }
    const petalSpots = [], leafSpots = [], cherrySpots = [];
    for (const [f, x, y, w] of [[.06,0,0,0], [0,-.17,.09,-.6], [-.02,.15,.12,.8], [.03,.1,-.17,.5], [-.04,-.12,-.14,-.7]]) {
      const c = add(add(add(tip, front, f), east, x), [0, y, 0]), leave = 4.5 + 1.4 * R();
      blossom(out, R, c, norm(add(add(front, east, w), [0, y * 4, 0])), .125, -1.45 + 3.6 * hypot(...add(c, tip, -1)), leave, 7, 9);
      petalSpots.push([c, leave]);
    }
    let n = 0;
    for (const b of wood) {
      if (!b.level) continue;
      const count = b.length * [0, 2, 3, 4][b.level];
      for (let i = 0; i < count; i++) {
        const f = (i + R()) / count;
        if (b.level === 1 && f < .45) continue;
        const [p, d, r] = b.at(f), way = norm(add(aside(d, .8 + .9 * R(), R() * 6.28), [0, .12, 0]));
        const c = add(p, way, r + .05 + .07 * R());
        if (b.early && dot(add(c, tip, -1), front) > -.16) continue;
        const born = b.born(f) + .1 + .6 * R(), leave = 4.5 + 1.4 * R();
        blossom(out, R, c, way, .08 + .028 * R(), born, leave, 3, 4);
        petalSpots.push([c, leave]);
        for (let m = 0; m < 2; m++) {
          const w = norm(add(way, [R() - .5, R() - .5, R() - .5], 1.4));
          const near = add(p, w, r + .05 + .07 * R());
          if (!b.early || dot(add(near, tip, -1), front) <= -.16) blossom(out, R, near, w, .075 + .025 * R(), born + .1 + .4 * R(), 4.5 + 1.4 * R(), 3, 3);
        }
        for (let k = 0; k < 2; k++) {
          const dir = norm(add(aside(d, .6 + .9 * R(), R() * 6.28), [0, -.45, 0])), across = norm(cross(dir, [R() - .5, 1, R() - .5]));
          const start = add(p, dir, r), size = .15 + .07 * R(), grows = 4.9 + .3 * max(0, p[1] - .8) * .5 + .7 * R(), drop = 8.8 + 1.4 * R();
          sheet(out, 3, 4, (u, v) => {
            const x = (u * 2 - 1) * (.31 * pow(sin(PI * pow(clamp(v, .03, .97), .85)), .8) + .02);
            return add(add(add(start, dir, v * size), across, x * size), [0, 1, 0], (.6 * abs(x) - .3 * v * v) * size);
          }, [1, 1, 1], grows, 2 + drop / 100);
          leafSpots.push([add(start, dir, size / 2), drop]);
        }
        if (n++ % 6 === 0) for (const off of [-.05, .05]) {
          const mid = add(p, [off, -.2 - .04 * R(), off * .5]), drop = 7.7 + 1.1 * R(), born = 5.8 + .7 * R();
          sheet(out, 6, 4, (u, v) => add(mid, [sin(v * PI) * sin(u * 2 * PI), -cos(v * PI) * .95, sin(v * PI) * cos(u * 2 * PI)], .042), [.9, .01, .06], born, 3 + drop / 100);
          sheet(out, 1, 4, (u, v) => add(mix(p, mid, v), [(u - .5) * .012, 0, 0]), [.24, .42, .08], born, 3 + drop / 100);
          cherrySpots.push([mid, drop]);
        }
      }
    }
    const disc = {letter: (p, ...rest) => hypot(p[0], p[2]) <= 5.5 && out.letter(p, ...rest)};
    for (let j = 0; j < 82; j++) for (let i = 0; i < 122; i++) {
      const x = (i + .5) * .09 - 5.49, z = 5.49 - (j + .5) * .134, p = [x, hill(x, z), z];
      const tone = .75 + .35 * sin(2.1 * x + 1.4 * sin(1.7 * z));
      disc.letter(p, [.043, hill(x + .043, z) - p[1], 0], [0, hill(x, z - .064) - p[1], -.064], [tone, tone, tone], -1.5 + .55 * hypot(x, z), 4);
    }
    for (let t = 0; t < 520; t++) {
      const g = R() * 6.28, r = .25 + 3.6 * pow(R(), .7);
      for (let k = 0; k < 6; k++) {
        const x = r * sin(g) + (R() - .5) * .1, z = r * cos(g) + (R() - .5) * .1, end = .1 + .2 * R(), az = R() * 6.28, lean = .3 + .7 * R(), tone = .8 + 1.1 * R();
        sheet(out, 1, 4, (u, v) => {
          const reach = lean * v * v * end;
          return [x + reach * cos(az) + (u - .5) * .026 * (1.15 - v), hill(x, z) + end * (v - .3 * lean * v * v * v), z + reach * sin(az)];
        }, (u, v) => mul([1, 1.05, 1], tone * (.6 + .8 * v)), -1 + .55 * r, 4);
      }
    }
    petals = pile(R, 640, petalSpots, p => mix(BLUSH, PINK, .4 + .6 * p).map(v => v * 1.25));
    cherries = pile(R, 150, cherrySpots, () => [1.1, .02, .08]);
    leaves = pile(R, 540, leafSpots, p => AUTUMN[p * 4 | 0]);
    flakes = new Float32Array(460 * 6);
    for (let i = 0; i < 460; i++) flakes.set([R() * 6.28, 4.2 * sqrt(R()), 8.6 + 2.4 * R(), 1.6 + .8 * R(), .025 + .02 * R(), R()], i * 6);
    const d = PI / 180, deg = side / d, full = y => [0, y, 0];
    const focus = add(tip, front, .06);
    tour = [[0, 4, 12, .5, focus], [1, 9, 10, .68, focus], [2.6, 34, 3, 3.4, add(mul(focus, .55), [0, .55, 0])], [4.6, 85, 3, 7.7, full(1.85)],
      [7.4, 150, 5, 7.6, full(1.95)], [10.4, 222, 6, 7.8, full(1.9)], [12.6, 275, 4, 7.7, full(1.95)], [15, 330, 2, 7.3, full(2)]]
      .map(([t, a, e, r, p]) => [t, (deg + a) * d, e * d, log(r), ...p]);
    orbit = [0, 1, 2, 3, 4].map(i => [i * 3.75, i * PI / 2, .1, log(7.5), ...full(1.9)]);
  },
  update(out, t, season) {
    const locked = season !== 'all', now = locked ? LOCK[season] : t, size = look.size;
    const melt = ease(12.5, 13.9, now);
    look.now = now;
    look.time = locked ? 20 : t;
    look.melt = melt;
    look.frost = ease(10.4, 11.8, now) * (1 - melt);
    size[1] = now < 10.5 || now > 12.3 ? 1 : 0;
    size[2] = now > 4.8 && now < 10.3 ? 1 : 0;
    size[3] = now > 5.7 && now < 9 ? 1 : 0;
    size[5] = now > 9.9 && now < 13.4 ? 1 : 0;
    if (!locked || season === 'spring') fall(out, petals, 3, .075, 10.4, t, locked);
    if (!locked || season === 'summer') fall(out, cherries, 3, .055, 10.6, t, locked);
    if (!locked || season === 'autumn') fall(out, leaves, 4, .085, 12, t, locked);
    for (let n = 0, o = 0; o < flakes.length && (locked ? season === 'winter' : t > 8.6 && t < 13); n++, o += 6) {
      const a = flakes[o], r = flakes[o + 1], age = locked ? (t / 3 + flakes[o + 5]) % 1 * 3 : t - flakes[o + 2];
      if (age <= 0) continue;
      const x = r * sin(a) + .18 * sin(1.4 * age + a) + .25 * age, z = r * cos(a) + .12 * cos(1.2 * age + 2 * a), y = 5 - flakes[o + 3] * age;
      const k = flakes[o + 4] * ease(0, .6, age) * ease(0, .35, y - hill(x, z)) * (locked ? 1 : 1 - ease(12.3, 13, t));
      if (k < .001) continue;
      out.t = n * 7;
      for (let i = 0; i < 18; i++) {
        const g = (i / 3 | 0) * PI / 3 + .9 * age + a, c = cos(g), s = sin(g), far = (i % 3 + .75) * k, tilt = sin(a + age) * .6;
        out.put(x + c * far, y + s * far, z + c * far * tilt, c * k * .5, s * k * .5, c * tilt * k * .5, -s * k * .42, c * k * .42, 0, .71, .85, 1.09);
      }
    }
    blend(MEADOW, now, ground);
    for (let j = 0; j < 3; j++) look.tint[12 + j] = ground[j] * 2.2;
    blend(DIM, now, look.dim);
    blend(PALE, now, look.pale);
    return look;
  },
  getCamera(t, season) {
    return season === 'all' ? tour : orbit;
  }
};
window.SCENES = {cherry};
})();
