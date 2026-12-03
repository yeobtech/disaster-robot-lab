"use strict";
// Distances are metres. The floor uses x and z, with y measured upwards.
const Lab = (() => {
  const shapes = [],
    solids = [],
    roundIds = new Set();
  const start = { x: 0, z: -0.85, yaw: 0 };
  const rad = (degrees) => (degrees * Math.PI) / 180;
  const clamp = (value, low, high) => Math.max(low, Math.min(value, high));
  function box(id, x, z, w, d, b, t, color, opts = {}) {
    const s = { type: "box", id, x, z, w, d, b, t, color, ...opts };
    shapes.push(s);
    if (opts.sense !== false) solids.push(s);
    return s;
  }
  function cylinder(id, x, z, r, b, t, color, opts = {}) {
    const s = { type: "cylinder", id, x, z, r, b, t, color, ...opts };
    shapes.push(s);
    if (opts.sense !== false) solids.push(s);
    return s;
  }
  // The same structural surfaces serve the renderer and laser intersections.
  box("벽", 0, 6.05, 16.2, 0.1, 0, 2.7, "#9da9af", { wall: "north" });
  box("벽", 0, -6.05, 16.2, 0.1, 0, 2.7, "#9da9af", { wall: "south" });
  box("벽", -8.05, 0, 0.1, 12.2, 0, 2.7, "#abb6b9", { wall: "west" });
  box("벽", 8.05, 0, 0.1, 12.2, 0, 2.7, "#abb6b9", { wall: "east" });
  box("턱", 0, 1.98, 2.6, 0.3, 0, 0.35, "#e99539", { hazard: true });
  const leftLane = -5.55;
  [-0.6, 0.6].forEach((dx) =>
    box("통로 벽", leftLane + dx, -0.15, 0.2, 3.4, 0, 0.98, "#8ba5b6"),
  );
  function crate(x, z, w, d, b, h, color = "#bd8f61") {
    return box("상자", x, z, w, d, b, b + h, color, { carton: true });
  }
  function rack(x, z, w, d) {
    for (const dx of [-w / 2 + 0.055, w / 2 - 0.055])
      for (const dz of [-d / 2 + 0.055, d / 2 - 0.055])
        box("선반 기둥", x + dx, z + dz, 0.105, 0.105, 0, 2.5, "#42657a");
    for (const y of [0.19, 1.14, 2.14]) {
      box("선반", x, z, w, d, y, y + 0.12, "#db8240", { rack: true });
      for (const [i, dx] of [-0.29, 0.045, 0.29].entries()) {
        if (y > 2 && i === 1) continue;
        crate(
          x + w * dx,
          z + (i % 2 ? 0.04 : -0.05),
          w * (i === 1 ? 0.17 : 0.21),
          d * 0.72,
          y + 0.12,
          0.34 + 0.11 * (i % 2),
          i === 1 ? "#b48658" : "#d2a26e",
        );
      }
    }
  }
  rack(-5.2, 4.45, 3.8, 1.12);
  rack(4.55, 4.25, 3.65, 1.14);
  rack(5.95, -3.72, 2.7, 1.05);
  crate(3.35, 1.65, 1.15, 0.95, 0, 0.76);
  crate(3.27, 1.61, 0.82, 0.65, 0.76, 0.57);
  crate(-3.4, -3.85, 1.02, 0.81, 0, 0.71);
  crate(-2.38, -4.05, 0.67, 0.7, 0, 0.5);
  function drum(id, x, z, r, h, color) {
    roundIds.add(id);
    cylinder(id, x, z, r, 0, h, color, { banded: true });
  }
  drum("파란 드럼통 1", 2.8, -2.2, 0.37, 0.92, "#3d7889");
  drum("파란 드럼통 2", 3.62, -2.45, 0.37, 0.92, "#3b778c");
  drum("파란 드럼통 3", 3.38, -1.46, 0.37, 0.92, "#477e8d");
  drum("안전 기둥 1", -2.8, 1.26, 0.14, 0.77, "#e6b744");
  drum("안전 기둥 2", -2.8, 2.15, 0.14, 0.77, "#e6b744");
  drum("콘크리트 기둥", 6.7, 0.65, 0.36, 2.65, "#a7b2ba");
  function trace(robot, height, yawOffset, pitch, range) {
    const a = robot.yaw + yawOffset,
      cp = Math.cos(pitch),
      dx = Math.sin(a) * cp,
      dz = Math.cos(a) * cp,
      dy = Math.sin(pitch);
    let limit = range + 1e-8,
      id = null;
    if (dy < -0.000001) {
      const floor = -height / dy;
      if (floor < limit) {
        limit = floor;
        id = "바닥";
      }
    }
    for (const s of solids) {
      const ox = robot.x - s.x,
        oz = robot.z - s.z;
      let near, far;
      if (s.type === "box") {
        let nx = -Infinity,
          fx = Infinity,
          nz = -Infinity,
          fz = Infinity;
        if (Math.abs(dx) < 1e-9) {
          if (Math.abs(ox) > s.w / 2) continue;
        } else {
          const a = (-s.w / 2 - ox) / dx,
            b = (s.w / 2 - ox) / dx;
          nx = Math.min(a, b);
          fx = Math.max(a, b);
        }
        if (Math.abs(dz) < 1e-9) {
          if (Math.abs(oz) > s.d / 2) continue;
        } else {
          const a = (-s.d / 2 - oz) / dz,
            b = (s.d / 2 - oz) / dz;
          nz = Math.min(a, b);
          fz = Math.max(a, b);
        }
        near = Math.max(nx, nz);
        far = Math.min(fx, fz);
      } else {
        const k = dx * dx + dz * dz,
          proj = ox * dx + oz * dz,
          disc = proj * proj - k * (ox * ox + oz * oz - s.r * s.r);
        if (disc < 0) continue;
        const root = Math.sqrt(disc);
        near = (-proj - root) / k;
        far = (-proj + root) / k;
      }
      if (near > far || far < 0 || near >= limit) continue;
      if (Math.abs(dy) < 1e-9) {
        if (height < s.b || height > s.t) continue;
      } else {
        const e = (s.b - height) / dy,
          f = (s.t - height) / dy;
        near = Math.max(near, Math.min(e, f));
        far = Math.min(far, Math.max(e, f));
      }
      if (near > far) continue;
      const dist = near >= 0.04 ? near : far;
      if (dist >= 0.04 && dist < limit) {
        limit = dist;
        id = s.id;
      }
    }
    if (!id) return null;
    return {
      id,
      r: limit,
      x: robot.x + dx * limit,
      y: height + dy * limit,
      z: robot.z + dz * limit,
      dx,
      dy,
      dz,
    };
  }
  function scan(robot, cfg) {
    const result = {
      points: [],
      horizontal: [],
      emitted: 0,
      min: Infinity,
      ids: new Set(),
    };
    const channels = cfg.mode === 3 ? cfg.channels : 1;
    const count = Math.max(
      2,
      Math.round(cfg.fov / cfg.step) + (cfg.fov === 360 ? 0 : 1),
    );
    const delta = cfg.fov / (cfg.fov === 360 ? count : count - 1);
    for (let ch = 0; ch < channels; ch++) {
      const pitch = channels > 1 ? rad(-15 + (30 * ch) / (channels - 1)) : 0;
      for (let i = 0; i < count; i++) {
        const angle = rad(-cfg.fov / 2 + i * delta);
        const p = trace(robot, cfg.height, angle, pitch, cfg.range);
        result.emitted++;
        if (p && cfg.noise) {
          const normal =
            Math.sqrt(-2 * Math.log(Math.max(1e-9, Math.random()))) *
            Math.cos(2 * Math.PI * Math.random());
          p.r = clamp(p.r + (normal * cfg.noise) / 100, 0.02, cfg.range);
          p.x = robot.x + p.dx * p.r;
          p.z = robot.z + p.dz * p.r;
          p.y = cfg.height + p.dy * p.r;
        }
        if (p) {
          result.points.push(p);
          result.ids.add(p.id);
          result.min = Math.min(result.min, p.r);
        }
        if (ch === Math.floor(channels / 2))
          result.horizontal.push({ angle, p });
      }
    }
    return result;
  }
  function blocked(x, z) {
    const radius = 0.3;
    return solids.some((s) => {
      if (s.b > 0.45) return false;
      if (s.type === "cylinder")
        return Math.hypot(x - s.x, z - s.z) < radius + s.r;
      const dx = Math.max(0, Math.abs(x - s.x) - s.w / 2),
        dz = Math.max(0, Math.abs(z - s.z) - s.d / 2);
      return dx * dx + dz * dz < radius * radius;
    });
  }
  function thin(points, size) {
    const cells = new Map();
    for (const p of points) {
      const key = [p.x, p.y, p.z].map((v) => Math.floor(v / size)).join(",");
      let cell = cells.get(key);
      if (!cell) {
        cell = { x: 0, y: 0, z: 0, n: 0 };
        cells.set(key, cell);
      }
      cell.x += p.x;
      cell.y += p.y;
      cell.z += p.z;
      cell.n++;
    }
    return Array.from(cells.values(), (c) => ({
      x: c.x / c.n,
      y: c.y / c.n,
      z: c.z / c.n,
    }));
  }
  return {
    shapes,
    solids,
    roundIds,
    start,
    leftLane,
    trace,
    scan,
    blocked,
    thin,
    rad,
    clamp,
  };
})();
