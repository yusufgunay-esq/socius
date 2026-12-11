// The hero graph: a small, self-contained simulation of the social state Socius keeps.
// Nodes drift, friendships form, parties glow, and one rumor at a time walks friend links.
(function () {
  "use strict";

  var canvas = document.getElementById("society");
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext("2d");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var W = 0, H = 0, DPR = 1;
  var nodes = [];
  var edges = [];
  var parties = [];
  var pulses = [];
  var started = performance.now();
  var running = true;
  var visible = true;
  var last = 0;

  var COL = {
    ink: "241,234,220",
    ember: "224,139,79",
    gold: "201,162,75"
  };

  function rand(a, b) { return a + Math.random() * (b - a); }

  function build() {
    nodes = [];
    edges = [];
    parties = [];
    pulses = [];

    var clusters = [
      [0.24, 0.28], [0.72, 0.22], [0.50, 0.52],
      [0.20, 0.74], [0.76, 0.72], [0.52, 0.86]
    ];

    for (var c = 0; c < clusters.length; c++) {
      var count = c === 2 ? 6 : 8;
      for (var i = 0; i < count; i++) {
        var cx = clusters[c][0] * 1000;
        var cy = clusters[c][1] * 1000;
        var a = Math.random() * Math.PI * 2;
        var r = Math.pow(Math.random(), 0.7) * 118;
        nodes.push({
          c: c,
          hx: cx + Math.cos(a) * r,
          hy: cy + Math.sin(a) * r,
          x: cx + Math.cos(a) * r,
          y: cy + Math.sin(a) * r,
          vx: rand(-0.03, 0.03),
          vy: rand(-0.03, 0.03),
          rad: rand(1.7, 3.0),
          born: rand(0, 4200),
          glow: 0
        });
      }
    }

    var byCluster = {};
    nodes.forEach(function (n, idx) { (byCluster[n.c] = byCluster[n.c] || []).push(idx); });

    var seen = {};
    function addEdge(a, b, kind) {
      if (a === b) return;
      var key = a < b ? a + ":" + b : b + ":" + a;
      if (seen[key]) return;
      seen[key] = true;
      edges.push({ a: a, b: b, kind: kind || "friend", born: rand(400, 5200) });
    }

    Object.keys(byCluster).forEach(function (k) {
      var list = byCluster[k];
      // a connected base inside each cluster
      for (var i = 1; i < list.length; i++) addEdge(list[i], list[i - 1]);
      // a few extra friendships
      for (var j = 0; j < list.length; j++) {
        if (Math.random() < 0.35) {
          addEdge(list[j], list[Math.floor(Math.random() * list.length)]);
        }
      }
    });

    // friend bridges between nearby clusters
    addEdge(byCluster[2][0], byCluster[0][1]);
    addEdge(byCluster[2][2], byCluster[1][1]);
    addEdge(byCluster[2][3], byCluster[3][0]);
    addEdge(byCluster[5][1], byCluster[2][4]);
    addEdge(byCluster[4][2], byCluster[5][3]);
    addEdge(byCluster[0][4], byCluster[3][2]);

    // parties: three groups of established friends
    var starts = [byCluster[0], byCluster[2], byCluster[4]];
    starts.forEach(function (list, gi) {
      var size = 3 + Math.floor(Math.random() * 3);
      var members = [];
      for (var m = 0; m < size && m < list.length; m++) members.push(list[m]);
      parties.push({ members: members, born: rand(2600, 6200) });
      for (var e = 1; e < members.length; e++) addEdge(members[e - 1], members[e], "party");
    });

    var root = document.getElementById("n-friends");
    if (root) root.textContent = "0";
    var p = document.getElementById("n-parties");
    if (p) p.textContent = "0";
    var r = document.getElementById("n-rumors");
    if (r) r.textContent = "0";
  }

  function resize() {
    var rect = canvas.getBoundingClientRect();
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(1, Math.round(rect.width));
    H = Math.max(1, Math.round(rect.height));
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }

  function toXY(p) {
    return [p.x / 1000 * W, p.y / 1000 * H];
  }

  function aliveNow(t) {
    return edges.filter(function (e) { return t >= e.born; });
  }

  function spawnPulse(t) {
    if (!edges.length) return;
    var current = edges[Math.floor(Math.random() * edges.length)];
    var path = [current.a, current.b];
    var used = {};
    used[current.a] = used[current.b] = true;
    for (var step = 0; step < 5; step++) {
      var tail = path[path.length - 1];
      var options = edges.filter(function (e) {
        return (e.a === tail && !used[e.b]) || (e.b === tail && !used[e.a]);
      });
      if (!options.length) break;
      var next = options[Math.floor(Math.random() * options.length)];
      var n = next.a === tail ? next.b : next.a;
      path.push(n);
      used[n] = true;
    }
    if (path.length < 3) return;
    pulses.push({ path: path, t: 0, speed: rand(0.035, 0.055) });
  }

  var friendsShown = -1, partiesShown = -1, botsShown = -1, rumorsShown = 0;

  function updateCounters(t) {
    var grown = edges.filter(function (e) { return t >= e.born; });
    var fEl = document.getElementById("n-friends");
    if (fEl && grown.length !== friendsShown) {
      friendsShown = grown.length;
      fEl.textContent = String(friendsShown);
    }
    var activeParties = parties.filter(function (p) { return t >= p.born; });
    var pEl = document.getElementById("n-parties");
    if (pEl && activeParties.length !== partiesShown) {
      partiesShown = activeParties.length;
      pEl.textContent = String(partiesShown);
    }
    var bEl = document.getElementById("n-bots");
    if (bEl && nodes.length !== botsShown) {
      botsShown = nodes.length;
      bEl.textContent = String(botsShown);
    }
  }

  function draw(t, dt) {
    ctx.clearRect(0, 0, W, H);

    // soft ground rings, barely there
    ctx.save();
    ctx.strokeStyle = "rgba(" + COL.ink + ",0.045)";
    ctx.lineWidth = 1;
    for (var ring = 1; ring <= 3; ring++) {
      ctx.beginPath();
      ctx.arc(W * 0.5, H * 0.5, Math.min(W, H) * (0.18 + ring * 0.14), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // nodes drift
    if (!reduce) {
      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        n.vx += rand(-0.0022, 0.0022);
        n.vy += rand(-0.0022, 0.0022);
        n.vx += (n.hx - n.x) * 0.0006;
        n.vy += (n.hy - n.y) * 0.0006;
        n.vx *= 0.985;
        n.vy *= 0.985;
        n.x += n.vx * dt * 0.06;
        n.y += n.vy * dt * 0.06;
        if (n.glow > 0) n.glow -= dt * 0.0012;
      }
    }

    // edges
    for (var e = 0; e < edges.length; e++) {
      var edge = edges[e];
      if (t < edge.born) continue;
      var a = nodes[edge.a], b = nodes[edge.b];
      var pa = toXY(a), pb = toXY(b);
      var ramp = Math.min(1, (t - edge.born) / 700);
      ctx.beginPath();
      ctx.moveTo(pa[0], pa[1]);
      ctx.lineTo(pb[0], pb[1]);
      if (edge.kind === "party") {
        ctx.strokeStyle = "rgba(" + COL.gold + "," + (0.5 * ramp).toFixed(3) + ")";
        ctx.lineWidth = 1.2;
      } else {
        ctx.strokeStyle = "rgba(" + COL.ember + "," + (0.24 * ramp).toFixed(3) + ")";
        ctx.lineWidth = 0.9;
      }
      ctx.stroke();
    }

    // parties get a soft halo around their members
    if (!reduce) {
      for (var pi = 0; pi < parties.length; pi++) {
        var party = parties[pi];
        if (t < party.born) continue;
        var mx = 0, my = 0;
        party.members.forEach(function (idx) {
          var q = toXY(nodes[idx]); mx += q[0]; my += q[1];
        });
        mx /= party.members.length; my /= party.members.length;
        var g = ctx.createRadialGradient(mx, my, 2, mx, my, 62);
        g.addColorStop(0, "rgba(" + COL.gold + ",0.10)");
        g.addColorStop(1, "rgba(" + COL.gold + ",0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(mx, my, 62, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // rumor pulses
    for (var k = pulses.length - 1; k >= 0; k--) {
      var pulse = pulses[k];
      var seg = Math.floor(pulse.t);
      var f = pulse.t - seg;
      if (seg >= pulse.path.length - 1) {
        pulses.splice(k, 1);
        rumorsShown += 1;
        var rEl = document.getElementById("n-rumors");
        if (rEl) rEl.textContent = String(rumorsShown);
        continue;
      }
      nodes[pulse.path[seg]].glow = 1;
      if (seg + 1 < pulse.path.length) nodes[pulse.path[seg + 1]].glow = 0.7;
      var from = toXY(nodes[pulse.path[seg]]);
      var to = toXY(nodes[pulse.path[seg + 1]]);
      var px = from[0] + (to[0] - from[0]) * f;
      var py = from[1] + (to[1] - from[1]) * f;
      var tail = Math.max(0, seg - 1);
      var tf = toXY(nodes[pulse.path[tail]]);
      var tg = ctx.createLinearGradient(tf[0], tf[1], px, py);
      tg.addColorStop(0, "rgba(" + COL.ember + ",0)");
      tg.addColorStop(1, "rgba(" + COL.ember + ",0.85)");
      ctx.strokeStyle = tg;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(tf[0], tf[1]);
      ctx.lineTo(px, py);
      ctx.stroke();

      ctx.save();
      ctx.shadowColor = "rgba(" + COL.ember + ",0.9)";
      ctx.shadowBlur = 12;
      ctx.fillStyle = "#ffcfa4";
      ctx.beginPath();
      ctx.arc(px, py, 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (!reduce) pulse.t += dt * 0.001 * pulse.speed * 60;
    }

    // nodes
    for (var ni = 0; ni < nodes.length; ni++) {
      var node = nodes[ni];
      if (t < node.born) continue;
      var p2 = toXY(node);
      var appear = Math.min(1, (t - node.born) / 500);
      if (node.glow > 0) {
        ctx.save();
        ctx.shadowColor = "rgba(" + COL.ember + ",0.9)";
        ctx.shadowBlur = 10 * node.glow;
      }
      ctx.fillStyle = "rgba(" + COL.ink + "," + (0.6 * appear).toFixed(3) + ")";
      ctx.beginPath();
      ctx.arc(p2[0], p2[1], node.rad, 0, Math.PI * 2);
      ctx.fill();
      if (node.glow > 0) ctx.restore();
    }
  }

  function frame(now) {
    if (!running) return;
    var t = now - started;
    var dt = last ? Math.min(now - last, 50) : 16;
    last = now;
    if (visible) draw(t, dt);
    if (!reduce) {
      updateCounters(t);
      if (pulses.length < 2 && Math.random() < 0.006) spawnPulse(t);
    }
    requestAnimationFrame(frame);
  }

  function staticFrame() {
    var t = performance.now() - started;
    updateCounters(1e9);
    draw(1e9, 0);
    var rEl = document.getElementById("n-rumors");
    if (rEl) rEl.textContent = "2";
  }

  build();
  resize();
  new ResizeObserver(function () { resize(); }).observe(canvas);

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) { visible = entry.isIntersecting; });
    }, { threshold: 0.05 }).observe(canvas);
  }
  document.addEventListener("visibilitychange", function () {
    visible = !document.hidden;
  });

  if (reduce) {
    staticFrame();
  } else {
    // Let the first paint and the text land before the canvas starts competing for the main thread.
    setTimeout(function () {
      setTimeout(function () { spawnPulse(performance.now() - started); }, 300);
      setTimeout(function () { spawnPulse(performance.now() - started); }, 1100);
      requestAnimationFrame(function (now) { started = now; frame(now); });
    }, 350);
  }
})();
