"use strict";
const Draw = (() => {
  const cache = new Map();
  function shade(hex, k) {
    const key = hex + k;
    if (cache.has(key)) return cache.get(key);
    const v = parseInt(hex.slice(1), 16),
      rgb = [(v >> 16) & 255, (v >> 8) & 255, v & 255].map((n) =>
        Math.round(Math.min(255, n * k)),
      );
    const result = "rgb(" + rgb.join(",") + ")";
    cache.set(key, result);
    return result;
  }
  function surface(el) {
    const w = el.clientWidth,
      h = el.clientHeight;
    if (!w || !h) return null;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    if (
      el.width !== Math.round(w * ratio) ||
      el.height !== Math.round(h * ratio)
    ) {
      el.width = Math.round(w * ratio);
      el.height = Math.round(h * ratio);
    }
    const c = el.getContext("2d");
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.clearRect(0, 0, w, h);
    return { c, w, h };
  }
  function path(c, pts, fill, stroke, width = 1) {
    if (!pts.length) return;
    c.beginPath();
    c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    if (fill) {
      c.closePath();
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = width;
      c.stroke();
    }
  }
  function dot(c, x, y, r, fill) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fillStyle = fill;
    c.fill();
  }
  function warehouse(el, s) {
    const sf = surface(el);
    if (!sf) return;
    const { c, w, h } = sf;
    const ca = Math.cos(s.camera.yaw),
      sa = Math.sin(s.camera.yaw),
      sp = Math.sin(s.camera.pitch),
      cp = Math.cos(s.camera.pitch);
    const scale =
      Math.min(
        w / (16 * Math.abs(ca) + 12 * Math.abs(sa) + 1.6),
        h / ((16 * Math.abs(sa) + 12 * Math.abs(ca)) * sp + 3 * cp + 1.7),
      ) * s.camera.zoom;
    const sx = w / 2,
      sy = h * 0.52 + 1.0 * scale * cp;
    const pt = (x, y, z) => [
      sx + (x * ca + z * sa) * scale,
      sy + ((x * sa - z * ca) * sp - y * cp) * scale,
    ];
    const depth = (x, y, z) => (x * sa - z * ca) * cp + y * sp;
    const ground = (x, z) => pt(x, 0, z);
    const grad = c.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, s.geometry ? "#bfccd6" : "#192a3d");
    grad.addColorStop(1, s.geometry ? "#dce5e9" : "#101c29");
    c.fillStyle = grad;
    c.fillRect(0, 0, w, h);
    const line = (a, b, color, width = 1) =>
      path(c, [a, b], null, color, width);
    const floorPoly = [
      ground(-8, -6),
      ground(8, -6),
      ground(8, 6),
      ground(-8, 6),
    ];
    if (s.geometry) {
      path(
        c,
        floorPoly.map(([x, y]) => [x + 3, y + 6]),
        "#9caab3",
      );
      path(c, floorPoly, "#c3c6c2", "#9da8a8", 1);
    }
    for (let x = -8; x <= 8; x++) {
      line(
        ground(x, -6),
        ground(x, 6),
        s.geometry ? "#a5afad" : "#2c4150",
        x % 2 === 0 ? 0.85 : 0.5,
      );
    }
    for (let z = -6; z <= 6; z++) {
      line(
        ground(-8, z),
        ground(8, z),
        s.geometry ? "#a5afad" : "#2c4150",
        z % 2 === 0 ? 0.85 : 0.5,
      );
    }
    const poly = (pts, color, stroke) =>
      path(
        c,
        pts.map((p) => pt(...p)),
        color,
        stroke,
        0.65,
      );
    const jobs = [];
    function addFace(points, color, edge, offset = 0) {
      const d =
        points.reduce((n, [x, y, z]) => n + depth(x, y, z), 0) / points.length;
      jobs.push({ d: d + offset, fn: () => poly(points, color, edge) });
    }
    function block(s) {
      const { x, z, w, d, b, t, color } = s;
      const l = x - w / 2,
        r = x + w / 2,
        f = z - d / 2,
        k = z + d / 2;
      const back = ca >= 0 ? f : k,
        side = sa >= 0 ? r : l;
      const panel = [
        [l, b, back],
        [r, b, back],
        [r, t, back],
        [l, t, back],
      ];
      const end = [
        [side, b, f],
        [side, b, k],
        [side, t, k],
        [side, t, f],
      ];
      const top = [
        [l, t, f],
        [r, t, f],
        [r, t, k],
        [l, t, k],
      ];
      const outline = shade(color, 0.72);
      addFace(panel, shade(color, 0.87), outline);
      addFace(end, shade(color, 0.72), outline);
      addFace(top, shade(color, 1.11), outline);
      if (s.carton) {
        const gap = w * 0.075;
        addFace(
          [
            [x - gap, t + 0.004, f],
            [x + gap, t + 0.004, f],
            [x + gap, t + 0.004, k],
            [x - gap, t + 0.004, k],
          ],
          "#e1c99f",
          null,
          0.04,
        );
        const bz = back + (ca >= 0 ? -0.003 : 0.003);
        addFace(
          [
            [x - gap, t, bz],
            [x + gap, t, bz],
            [x + gap, t - 0.13, bz],
            [x - gap, t - 0.13, bz],
          ],
          "#c9ab7d",
          null,
          0.04,
        );
      }
      if (s.hazard)
        for (let ax = l + 0.14; ax < r - 0.3; ax += 0.44) {
          addFace(
            [
              [ax, t + 0.008, f],
              [ax + 0.16, t + 0.008, f],
              [ax + 0.3, t + 0.008, k],
              [ax + 0.14, t + 0.008, k],
            ],
            "#414e55",
            null,
            0.03,
          );
        }
    }
    function round(s) {
      const { x, z, r, b, t, color } = s,
        N = 16,
        ring = [];
      for (let i = 0; i < N; i++) {
        const a = (i * 2 * Math.PI) / N,
          a2 = ((i + 1) * 2 * Math.PI) / N,
          mid = (a + a2) / 2;
        const x1 = x + r * Math.cos(a),
          z1 = z + r * Math.sin(a),
          x2 = x + r * Math.cos(a2),
          z2 = z + r * Math.sin(a2);
        ring.push([x1, t, z1]);
        if (Math.cos(mid) * sa - Math.sin(mid) * ca < -0.04) continue;
        const tint = 0.86 - 0.17 * Math.cos(mid) + 0.13 * Math.sin(mid);
        const side = (lo, hi, fill) =>
          addFace(
            [
              [x1, lo, z1],
              [x2, lo, z2],
              [x2, hi, z2],
              [x1, hi, z1],
            ],
            fill,
            null,
            0.002,
          );
        side(b, t, shade(color, tint));
        if (s.banded)
          for (const frac of [0.24, 0.73])
            side(
              b + (t - b) * frac,
              b + (t - b) * (frac + 0.055),
              shade(color, tint * 0.75),
            );
      }
      addFace(ring, shade(color, 1.13), shade(color, 0.78), r * 0.27);
    }
    const rings = (x, z, r, y = 0) =>
      Array.from({ length: 41 }, (_, i) =>
        pt(
          x + r * Math.cos((i * Math.PI) / 20),
          y,
          z + r * Math.sin((i * Math.PI) / 20),
        ),
      );
    const { x: rx, z: rz, yaw } = s.robot;
    if (s.geometry) {
      // Remove the two camera-facing walls for a cutaway view. All four still return beams.
      for (const wall of Lab.shapes.filter((a) => a.wall)) {
        const rear =
          (wall.wall === "north" && ca > 0) ||
          (wall.wall === "south" && ca < 0) ||
          (wall.wall === "west" && sa > 0) ||
          (wall.wall === "east" && sa < 0);
        if (!rear) continue;
        const alongX = wall.w > wall.d,
          A = alongX ? [-8, wall.z] : [wall.x, -6],
          B = alongX ? [8, wall.z] : [wall.x, 6];
        const wallface = (lo, hi, col) =>
          poly(
            [
              [A[0], lo, A[1]],
              [B[0], lo, B[1]],
              [B[0], hi, B[1]],
              [A[0], hi, A[1]],
            ],
            col,
          );
        wallface(0, 2.7, alongX ? "#a4b0b1" : "#95a3a7");
        wallface(0, 0.19, "#84959a");
        wallface(2.63, 2.7, "#d3dad7");
        for (let k = 1; k < (alongX ? 8 : 6); k++) {
          const t = k / (alongX ? 8 : 6),
            x = A[0] + (B[0] - A[0]) * t,
            z = A[1] + (B[1] - A[1]) * t;
          line(pt(x, 0.2, z), pt(x, 2.65, z), "#8e9da1", 0.7);
        }
      }
      for (let z = -4.8; z < 4; z += 1.1) {
        for (const x of [-1.8, 1.8])
          poly(
            [
              [x, 0.007, z],
              [x + 0.055, 0.007, z],
              [x + 0.055, 0.007, z + 0.62],
              [x, 0.007, z + 0.62],
            ],
            "#e5ca7f",
          );
      }
      for (const sh of Lab.shapes) {
        if (sh.wall) continue;
        if (sh.b === 0) {
          const wx = sh.w || sh.r * 2,
            dz = sh.d || sh.r * 2;
          path(
            c,
            [
              [sh.x - wx / 2, sh.z - dz / 2],
              [sh.x + wx / 2, sh.z - dz / 2],
              [sh.x + wx / 2 + 0.28 * sh.t, sh.z + dz / 2 + 0.14 * sh.t],
              [sh.x - wx / 2 + 0.28 * sh.t, sh.z + dz / 2 + 0.14 * sh.t],
            ].map(([x, z]) => ground(x, z)),
            "#394b5628",
          );
        }
        if (sh.type === "box") block(sh);
        else round(sh);
      }
    }
    const bodyY = Math.min(0.26, s.cfg.height * 0.56);
    path(
      c,
      rings(rx, rz, 0.69, 0.012),
      s.geometry ? "#068d8e25" : "#15ccba15",
      s.geometry ? "#188d89" : "#23988b",
      1,
    );
    round({ x: rx, z: rz, r: 0.32, b: 0.055, t: bodyY, color: "#254559" });
    round({
      x: rx,
      z: rz,
      r: 0.3,
      b: bodyY,
      t: bodyY + 0.046,
      color: "#42b6ac",
    });
    round({
      x: rx,
      z: rz,
      r: 0.07,
      b: bodyY + 0.04,
      t: Math.max(bodyY + 0.05, s.cfg.height - 0.035),
      color: "#34586c",
    });
    round({
      x: rx,
      z: rz,
      r: 0.14,
      b: s.cfg.height - 0.035,
      t: s.cfg.height + 0.035,
      color: "#58eee2",
    });
    jobs.sort((a, b) => a.d - b.d);
    for (const j of jobs) j.fn();
    const origin = pt(rx, s.cfg.height, rz);
    if (s.rays) {
      const beams = s.scan.horizontal,
        step = Math.max(1, Math.floor(beams.length / 52));
      for (let i = 0; i < beams.length; i += step) {
        const p = beams[i].p;
        if (p)
          line(
            origin,
            pt(p.x, p.y, p.z),
            s.geometry ? "#008e8163" : "#32d4c85c",
            0.95,
          );
      }
    }
    const points = s.display,
      skip = Math.max(1, Math.ceil(points.length / 9000));
    c.fillStyle = s.geometry ? "#0a8178" : "#61f5dd";
    const size = s.geometry ? 2.5 : 2.2;
    for (let i = 0; i < points.length; i += skip) {
      const p = points[i],
        [x, y] = pt(p.x, p.y, p.z);
      c.fillRect(x - size / 2, y - size / 2, size, size);
    }
    if (s.highlight) {
      const p = s.highlight.hit;
      const end = p
        ? pt(p.x, p.y, p.z)
        : pt(
            rx + s.highlight.dir[0] * s.cfg.range,
            s.cfg.height + s.highlight.dir[1] * s.cfg.range,
            rz + s.highlight.dir[2] * s.cfg.range,
          );
      line(origin, end, "#f6922f", 2.6);
      if (p) dot(c, end[0], end[1], 4, "#ffdc78");
    }
    const front = pt(rx + 0.7 * Math.sin(yaw), 0.02, rz + 0.7 * Math.cos(yaw));
    line(pt(rx, 0.02, rz), front, "#087a73", 2.5);
    const mark = pt(rx, s.cfg.height + 0.14, rz);
    c.font = "bold 11px system-ui";
    c.textAlign = "center";
    c.fillStyle = "#194c54";
    c.fillRect(mark[0] - 16, mark[1] - 21, 32, 16);
    c.fillStyle = "white";
    c.fillText("로봇", mark[0], mark[1] - 9);
  }
  function radar(el, s) {
    const sf = surface(el);
    if (!sf) return;
    const { c, w, h } = sf;
    c.fillStyle = "#101c2a";
    c.fillRect(0, 0, w, h);
    c.font = "10px ui-monospace,monospace";
    if (s.plot === "angle") {
      const l = 39,
        t = 33,
        r = w - 13,
        b = h - 28;
      for (let i = 0; i <= 4; i++) {
        const y = b - ((b - t) * i) / 4;
        path(
          c,
          [
            [l, y],
            [r, y],
          ],
          null,
          "#294054",
        );
        c.fillStyle = "#98adbb";
        c.fillText(((s.cfg.range * i) / 4).toFixed(0), 9, y + 3);
      }
      for (const deg of [-s.cfg.fov / 2, 0, s.cfg.fov / 2]) {
        const x = l + (deg / s.cfg.fov + 0.5) * (r - l);
        path(
          c,
          [
            [x, t],
            [x, b],
          ],
          null,
          "#294054",
        );
        c.fillStyle = "#97adbc";
        c.textAlign = "center";
        c.fillText(deg + "°", Lab.clamp(x, l + 6, r - 9), b + 12);
      }
      c.textAlign = "left";
      let prev = null;
      for (const b0 of s.scan.horizontal) {
        const hit = b0.p;
        if (!hit) {
          prev = null;
          continue;
        }
        const p = [
          l + (b0.angle / Lab.rad(s.cfg.fov) + 0.5) * (r - l),
          b - (hit.r / s.cfg.range) * (b - t),
        ];
        if (prev) path(c, [prev, p], null, "#38a49d", 1);
        dot(c, p[0], p[1], 1.8, "#56e5d0");
        prev = p;
      }
      return;
    }
    const cx = w / 2,
      cy = h * 0.52,
      R = Math.min(w * 0.44, (h - 40) * 0.48);
    const g = c.createRadialGradient(cx, cy, 0, cx, cy, R);
    g.addColorStop(0, "#14383c");
    g.addColorStop(0.7, "#132b34");
    g.addColorStop(1, "#101f2d");
    dot(c, cx, cy, R, g);
    for (let i = 1; i <= 4; i++) {
      const rr = (R * i) / 4;
      c.beginPath();
      c.arc(cx, cy, rr, 0, Math.PI * 2);
      c.strokeStyle = i === 4 ? "#3a5661" : "#2a454f";
      c.lineWidth = 1;
      c.stroke();
    }
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      path(
        c,
        [
          [cx, cy],
          [cx + R * Math.cos(a), cy + R * Math.sin(a)],
        ],
        null,
        "#2c424e",
        0.8,
      );
    }
    for (let i = 0; i < 60; i++) {
      const a = (i * Math.PI) / 30;
      path(
        c,
        [
          [cx + R * Math.cos(a), cy + R * Math.sin(a)],
          [
            cx + (R + (i % 5 === 0 ? 4 : 2)) * Math.cos(a),
            cy + (R + (i % 5 === 0 ? 4 : 2)) * Math.sin(a),
          ],
        ],
        null,
        "#49606b",
        0.8,
      );
    }
    c.textAlign = "center";
    c.fillStyle = "#88a5b0";
    c.fillText(s.cfg.range / 2 + " m", cx + R * 0.5, cy + 12);
    for (const { angle, p } of s.scan.horizontal) {
      if (!p) continue;
      const rr = (R * p.r) / s.cfg.range;
      dot(
        c,
        cx + Math.sin(angle) * rr,
        cy - Math.cos(angle) * rr,
        1.9,
        "#62efcc",
      );
    }
    path(
      c,
      [
        [cx, cy - 6],
        [cx - 4, cy + 4],
        [cx, cy + 2],
        [cx + 4, cy + 4],
      ],
      "#d7fbf2",
    );
  }
  function side(el, s) {
    const sf = surface(el);
    if (!sf) return;
    const { c, w, h } = sf;
    const l = 34,
      right = 22,
      base = h - 25,
      top = 14;
    // Longitudinal section along the selected azimuth through the fixed robot.
    const cos = Math.cos(Lab.rad(s.aim)),
      wall = (6 - Lab.start.z) / cos,
      barrier = (1.83 - Lab.start.z) / cos;
    const hitsBarrier =
      Math.abs(Math.tan(Lab.rad(s.aim)) * (1.83 - Lab.start.z)) <= 1.3;
    const u = (w - l - right) / wall,
      v = (base - top) / 1.05,
      X = (d) => l + d * u,
      Y = (y) => base - y * v;
    const rect = (d, b, width, tint, height) => {
      c.fillStyle = tint;
      c.fillRect(X(d), Y(b + height), width * u, height * v);
    };
    c.fillStyle = "#d4dedc";
    c.fillRect(l - 15, base, w - l - right + 20, 5);
    rect(wall, 0, 0.12, "#7b8e9a", 1);
    if (hitsBarrier) rect(barrier, 0, 0.3 / cos, "#e8a358", 0.35);
    rect(-0.18, 0, 0.36, "#3e6877", Math.min(0.17, s.cfg.height));
    rect(-0.028, 0, 0.056, "#4a6a73", s.cfg.height);
    dot(c, X(0), Y(s.cfg.height), 4.5, "#009785");
    c.fillStyle = "#263e52";
    c.font = "11px system-ui";
    c.textAlign = "left";
    c.fillText(
      Math.round(s.cfg.height * 100) + " cm",
      2,
      Math.max(12, Y(s.cfg.height) - 8),
    );
    c.fillText("로봇", l - 12, base + 20);
    if (hitsBarrier) c.fillText("35 cm 턱", X(barrier) - 17, base + 20);
    c.fillText("벽", X(wall) - 4, base + 20);
    if (s.highlight) {
      const h0 = s.highlight,
        hit = h0.hit,
        range = hit ? hit.r : s.cfg.range,
        dx = range * Math.cos(h0.pitch),
        y = s.cfg.height + range * Math.sin(h0.pitch);
      c.save();
      c.beginPath();
      c.rect(l - 2, 0, w - l, h);
      c.clip();
      path(
        c,
        [
          [X(0), Y(s.cfg.height)],
          [X(dx), Y(y)],
        ],
        null,
        "#dd7a22",
        2.5,
      );
      if (hit) dot(c, X(dx), Y(y), 4.5, "#d06212");
      c.restore();
    }
  }
  return { warehouse, radar, side };
})();
