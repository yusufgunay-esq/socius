// The server-day panel: population curve, bots, parties, rumours and the month heatmap.
// Data is illustrative and fixed by design; the product's own entropy lives in the engine, not here.
(function () {
  "use strict";

  var panel = document.getElementById("day-panel");
  if (!panel) return;

  var ONLINE = [4, 3, 2, 2, 1, 1, 2, 3, 5, 7, 9, 10, 9, 8, 7, 8, 10, 14, 22, 30, 38, 42, 40, 26];
  var MAX = 50;
  var clock = document.getElementById("day-clock");
  var onlineEl = document.getElementById("day-online");
  var partiesEl = document.getElementById("day-parties");
  var rumorsEl = document.getElementById("day-rumors");
  var slider = document.getElementById("day-hour");
  var curve = document.getElementById("day-curve");
  var area = document.getElementById("day-area");
  var marker = document.getElementById("day-marker");
  var dot = document.getElementById("day-dot");
  var field = document.getElementById("day-field");
  var lines = document.getElementById("day-lines");

  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  var rand = rng(20261211);
  var bots = [];
  var parties = [];
  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

  // six friend groups: members sit near each other and play the same evening
  for (var g = 0; g < 6; g++) {
    var size = 3 + Math.floor(rand() * 3);
    var cx = 13 + rand() * 74;
    var cy = 16 + rand() * 66;
    var gStart = 18 + Math.floor(rand() * 4);
    var gLen = 4 + Math.floor(rand() * 4);
    var members = [];
    for (var m = 0; m < size; m++) {
      bots.push({
        x: clamp(cx + (rand() - 0.5) * 15, 4, 96),
        y: clamp(cy + (rand() - 0.5) * 20, 8, 92),
        start: gStart,
        len: gLen,
        el: null
      });
      members.push(bots.length - 1);
    }
    parties.push(members);
  }

  // the rest come and go on their own
  while (bots.length < MAX) {
    var evening = rand() < 0.55;
    bots.push({
      x: 3 + rand() * 94,
      y: 8 + rand() * 84,
      start: evening ? 17 + Math.floor(rand() * 5) : 9 + Math.floor(rand() * 7),
      len: 2 + Math.floor(rand() * 4),
      el: null
    });
  }

  bots.forEach(function (b) {
    var el = document.createElement("span");
    el.className = "p";
    el.style.left = b.x + "%";
    el.style.top = b.y + "%";
    field.appendChild(el);
    b.el = el;
  });

  var sparks = [];
  for (var s = 0; s < 3; s++) {
    var spark = document.createElement("span");
    spark.className = "rumor";
    spark.style.left = (14 + s * 29) + "%";
    spark.style.top = (30 + (s % 2) * 34) + "%";
    field.appendChild(spark);
    sparks.push(spark);
  }

  function active(b, h) { return h >= b.start && h < b.start + b.len; }

  function fmt(h) {
    var hh = String(h).padStart(2, "0");
    return hh + ":00";
  }

  function phase(h) {
    if (h < 6) return "night";
    if (h < 9) return "dawn";
    if (h < 17) return "day";
    if (h < 19) return "dusk";
    return "night";
  }

  function point(h, v) {
    return [4 + (h / 23) * 312, 100 - (v / MAX) * 84];
  }

  function drawCurve() {
    var d = "";
    for (var h = 0; h < ONLINE.length; h++) {
      var p = point(h, ONLINE[h]);
      d += (h ? " L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1);
    }
    curve.setAttribute("d", d);
    area.setAttribute("d", d + " L316.6 108 L4 108 Z");
  }

  var partyOn = [];
  function render(h) {
    panel.setAttribute("data-hour", String(h));
    panel.setAttribute("data-phase", phase(h));
    if (clock) clock.textContent = fmt(h);

    var online = ONLINE[h];
    var rumorCount = online >= 25 ? 2 : online >= 12 ? 1 : 0;
    var awakeParties = parties.map(function (group) {
      return group.filter(function (idx) { return active(bots[idx], h); });
    }).filter(function (group) { return group.length >= 2; });
    var partyCount = awakeParties.length;

    if (onlineEl) onlineEl.textContent = String(online);
    if (partiesEl) partiesEl.textContent = String(partyCount);
    if (rumorsEl) rumorsEl.textContent = String(rumorCount);

    bots.forEach(function (b) {
      b.el.classList.remove("party");
      b.el.classList.toggle("on", active(b, h));
    });

    // party links only for groups that are awake together
    partyOn = awakeParties;
    partyOn.forEach(function (group) {
      group.forEach(function (idx) { bots[idx].el.classList.add("party"); });
    });

    while (lines.firstChild) lines.removeChild(lines.firstChild);
    partyOn.forEach(function (group) {
      for (var a = 1; a < group.length; a++) {
        var l = document.createElementNS("http://www.w3.org/2000/svg", "line");
        l.setAttribute("x1", bots[group[a - 1]].x);
        l.setAttribute("y1", bots[group[a - 1]].y);
        l.setAttribute("x2", bots[group[a]].x);
        l.setAttribute("y2", bots[group[a]].y);
        l.setAttribute("class", "on");
        lines.appendChild(l);
      }
    });

    sparks.forEach(function (spark, si) {
      spark.style.opacity = si < rumorCount ? "1" : "0";
    });

    var p = point(h, online);
    marker.setAttribute("x1", p[0]);
    marker.setAttribute("x2", p[0]);
    dot.setAttribute("cx", p[0]);
    dot.setAttribute("cy", p[1]);
  }

  drawCurve();
  render(Number(slider ? slider.value : 21));

  if (slider) {
    slider.addEventListener("input", function () { render(Number(slider.value)); });
  }

  // month heatmap: four weeks, one bot
  var heat = document.getElementById("heat-grid");
  if (heat) {
    function level(w, h) {
      if ((w === 2 || w === 3) && !(w === 2 && (h === 19 || h === 20))) return 0;
      var base = 0;
      if (h >= 18 && h <= 23) base = 3;
      else if (h >= 16 && h <= 17) base = 2;
      else if (w >= 5 && h >= 11 && h <= 15) base = 2;
      else if (w >= 5 && h >= 9 && h <= 10) base = 1;
      if ((w * 5 + h * 7) % 11 === 0 && base > 0 && base < 4) base += 1;
      return Math.min(4, base);
    }
    for (var w = 0; w < 7; w++) {
      for (var h = 0; h < 24; h++) {
        var cell = document.createElement("i");
        var lv = level(w, h);
        if (lv) cell.setAttribute("data-l", String(lv));
        heat.appendChild(cell);
      }
    }
  }
})();
