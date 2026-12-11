// The realm: one fixed night map whose clock follows the scroll.
// It is an illustration. 50 bots, a fixed layout and fixed schedules, so a visit always tells the same day.
// The chat lines are the engine's own shipped templates (templates/chatter-packs.json), filled with sample names.
(function () {
  "use strict";

  var cfgEl = document.getElementById("realm-cfg");
  var canvas = document.getElementById("realm");
  if (!cfgEl || !canvas || !canvas.getContext) return;
  var cfg = JSON.parse(cfgEl.textContent);
  var T = cfg.t;
  var ctx = canvas.getContext("2d");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var MONO = "'IBM Plex Mono', ui-monospace, monospace";

  // ---- real chat templates (templates/chatter-packs.json) -------------------------------------
  var PACKS = {
    en: {
      FRIEND_PARTY_INVITE: ["hey {nick} come {goal}, saved u a spot", "{nick} {goal} in 5, u in?"],
      LFG_MISSING_ROLE: ["LF{missing}M {role} {goal} pst", "need {role} for {goal}, {missing} spot left LFG"],
      WTB_ITEM_NEED: ["wtb {qty}x {item} pst price", "any1 selling {qty}x {item}? wtb"],
      TRADE_FRIEND_REPLY: ["got spare {nick}, trade me ty", "i got it {nick}, cheap for u"],
      BOSS_KILL: {
        GAMER: ["gg clean kill", "first try, check loot kk"],
        TRICKSTER: ["carried again, you're welcome", "don't ninja my drop"],
        QUIET_PRO: ["clean. next?", "done"],
        MENTOR: ["great timing on the interrupts", "solid teamwork everyone"]
      },
      fill: {
        goal: ["the crypt", "tonight's raid", "the mine run", "the gate boss"],
        role: ["tank", "healer"], missing: ["1", "2"], qty: ["3", "5", "12"],
        item: ["iron ore", "linen cloth", "frost root"]
      }
    },
    tr: {
      FRIEND_PARTY_INVITE: ["{nick} gel {goal} giriyoruz, yer ayirdim", "{nick} hazirsan {goal} yapalim, ekip toplaniyor", "{nick} {goal} lazim mi? bos yer var, gir"],
      LFG_MISSING_ROLE: ["{goal} icin {role} ariyoruz, {missing} kisi eksik LFG", "LF{missing}M {role} {goal}, haziriz davet atarim", "{goal} grubuna son {role} lazim, gelen var mi LFG"],
      WTB_ITEM_NEED: ["WTB {qty}x {item}, fiyatinizi yazin", "elinde fazla {item} olan var mi, {qty} tane lazim WTB"],
      TRADE_FRIEND_REPLY: ["{nick} bende var, gel uyguna vereyim", "{nick} bankada duruyordu, atayim simdi ty"],
      BOSS_KILL: {
        GAMER: ["gg temiz kill", "tek seferde indi eline saglik kk"],
        TRICKSTER: ["ben olmasam wipe vardi, itiraf edin", "lootu esit paylasak ben ilk bakayim"],
        QUIET_PRO: ["temiz. siradaki?", "guzeldi"],
        MENTOR: ["zamanlama iyiydi, mekanikleri tuttuk", "rotasyon temiz, sag olun ekip"]
      },
      fill: {
        goal: ["zindan", "maden turu", "bu geceki baskin", "kapi boss'u"],
        role: ["tank", "sifaci"], missing: ["1", "2"], qty: ["3", "5", "12"],
        item: ["demir cevheri", "keten", "don koku"]
      }
    }
  };
  var PACK = PACKS[cfg.lang === "tr" ? "tr" : "en"];

  var NICKS = ["Garco", "Shakira", "Tomu", "Vexa", "Lorn", "Ilya", "Brun", "Odessa", "Kaan", "Mira", "Dircck", "Billa", "Nox", "Salto", "Fenn", "Aydin", "Rook", "Yara", "Cato", "Elif", "Zed", "Mona", "Pike", "Selin", "Orin", "Tuna", "Hale", "Ayla", "Brix", "Nila", "Doruk", "Wren", "Ozan", "Kira", "Moss", "Deniz", "Tarn", "Lale", "Ruvo", "Ceren", "Bram", "Isa", "Koray", "Vela", "Dune", "Asli", "Finn", "Sibel", "Oz", "Nehir"];

  // ---- the day: 50 bots on a fixed layout --------------------------------------------------------
  function mulberry(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  var rnd = mulberry(20261212);
  var ZONES = [[0.30, 0.46], [0.72, 0.22], [0.18, 0.80], [0.60, 0.76], [0.90, 0.54], [0.50, 0.12]];
  var GROUPS = [
    { n: 5, s: 18.6, l: 4.2 }, { n: 4, s: 19.2, l: 3.8 }, { n: 4, s: 19.7, l: 3.9 },
    { n: 4, s: 20.2, l: 3.4 }, { n: 4, s: 18.9, l: 4.5 }, { n: 3, s: 19.5, l: 4.0 }
  ];
  var bots = [];
  var members = [];
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function addBot(x, y, s, l, zone, group) {
    bots.push({
      x: clamp(x, 0.03, 0.97), y: clamp(y, 0.05, 0.95), s: s, l: l, zone: zone, g: group,
      nick: NICKS[bots.length % NICKS.length], a: 0, on: false, ring: -1,
      ph: rnd() * 6.28, sp: 0.15 + rnd() * 0.25, amp: 5 + rnd() * 9, px: 0, py: 0
    });
    return bots.length - 1;
  }
  GROUPS.forEach(function (gr, g) {
    var list = [];
    for (var i = 0; i < gr.n; i++) {
      var s = gr.s + rnd() * 0.6;
      var l = gr.l - (s - gr.s) + (rnd() - 0.5) * 0.3;
      list.push(addBot(ZONES[g][0] + (rnd() - 0.5) * 0.11, ZONES[g][1] + (rnd() - 0.5) * 0.13, s, l, g, g));
    }
    members.push(list);
  });
  function loose(count, s0, s1, l0, l1) {
    for (var i = 0; i < count; i++) {
      var z = Math.floor(rnd() * ZONES.length);
      addBot(ZONES[z][0] + (rnd() - 0.5) * 0.2, ZONES[z][1] + (rnd() - 0.5) * 0.24, s0 + rnd() * (s1 - s0), l0 + rnd() * (l1 - l0), z, -1);
    }
  }
  loose(14, 17.5, 21, 2.2, 4.5);   // evening players
  loose(8, 9, 15, 1.5, 4);         // daytime players
  addBot(0.34, 0.60, 22.4, 5.8, 0, -1); addBot(0.70, 0.40, 23.0, 5.2, 1, -1);   // night owls
  addBot(0.22, 0.70, 22.0, 3.5, 2, -1); addBot(0.64, 0.66, 21.5, 4.0, 3, -1);

  function act(b, h) {
    var e = b.s + b.l;
    return (h >= b.s && h < e) || (e > 24 && h < e - 24);
  }
  function online(h) { var n = 0; for (var i = 0; i < bots.length; i++) if (act(bots[i], h)) n++; return n; }
  function partiesAt(h) {
    var out = [];
    members.forEach(function (list, g) {
      var live = list.filter(function (i) { return act(bots[i], h); });
      if (live.length >= 2) out.push(g);
    });
    return out;
  }

  // chain for the rumour (witness -> three hops) and the cast for the market
  var RUM = { x: members[0][0], w: members[1][0], b: members[2][0], c: members[3][0], d: members[4][0] };
  var MKT = { seller: members[4][1], close: members[4][2], friend: members[3][1], stranger: members[5][0] };

  // ---- layout ----------------------------------------------------------------------------------
  var W = 0, H = 0, S = 1, map = { x: 0, y: 0, w: 0, h: 0 };
  var layer = null;
  var vh = window.innerHeight;
  function setup() {
    S = Math.min(window.devicePixelRatio || 1, 2);
    var cw = window.innerWidth, ch = window.innerHeight;
    vh = ch;
    W = Math.round(cw * S); H = Math.round(ch * S);
    canvas.width = W; canvas.height = H;
    var narrow = cw <= 860;
    map.x = (narrow ? 0.06 : 0.45) * W;
    map.w = (narrow ? 0.88 : 0.52) * W;
    map.y = (narrow ? 0.14 : 0.13) * H;
    map.h = (narrow ? 0.27 : 0.55) * H;
    buildLayer();
    buildKeys();
  }
  function zx(x) { return map.x + x * map.w; }
  function zy(y) { return map.y + y * map.h; }

  function buildLayer() {
    layer = document.createElement("canvas");
    layer.width = W; layer.height = H;
    var c = layer.getContext("2d");
    // survey marks
    c.fillStyle = "rgba(236,230,214,.07)";
    var step = 56 * S;
    for (var x = step / 2; x < W; x += step) {
      for (var y = step / 2; y < H; y += step) { c.fillRect(x - 3 * S, y, 6 * S, S); c.fillRect(x, y - 3 * S, S, 6 * S); }
    }
    // roads between zones
    c.strokeStyle = "rgba(236,230,214,.13)";
    c.lineWidth = S;
    c.setLineDash([2 * S, 7 * S]);
    var order = [0, 5, 1, 4, 3, 2, 0, 3];
    c.beginPath();
    for (var i = 0; i < order.length; i++) {
      var p = ZONES[order[i]];
      var px = zx(p[0]), py = zy(p[1]);
      if (!i) { c.moveTo(px, py); continue; }
      var q = ZONES[order[i - 1]];
      var mx = (zx(q[0]) + px) / 2 + (i % 2 ? 1 : -1) * 0.05 * map.w;
      var my = (zy(q[1]) + py) / 2 + (i % 2 ? -1 : 1) * 0.05 * map.h;
      c.quadraticCurveTo(mx, my, px, py);
    }
    c.stroke();
    c.setLineDash([]);
    // zone rings
    var R = Math.min(map.w, map.h);
    ZONES.forEach(function (z) {
      [0.11, 0.19, 0.29].forEach(function (k, n) {
        c.beginPath();
        c.setLineDash([1.5 * S, 5 * S]);
        c.strokeStyle = "rgba(143,168,207," + (0.16 - n * 0.045) + ")";
        c.arc(zx(z[0]), zy(z[1]), R * k, 0, 6.2832);
        c.stroke();
      });
    });
    c.setLineDash([]);
  }

  // ---- scroll -> hour --------------------------------------------------------------------------
  var hero = document.querySelector(".hero");
  var chapters = [].slice.call(document.querySelectorAll(".chapter"));
  var stage = document.querySelector(".stage");
  var keys = [];
  var elapsed = 0;
  function heroHour() { return Math.min(20.9, 20.4 + elapsed / 72); }
  function buildKeys() {
    keys = [];
    if (!hero) return;
    var sy = window.pageYOffset;
    var hr = hero.getBoundingClientRect();
    keys.push({ y: hr.top + sy, h: null });
    keys.push({ y: hr.top + sy + hr.height * 0.45, h: null });
    chapters.forEach(function (el, i) {
      var r = el.getBoundingClientRect();
      var t = r.top + sy, hg = r.height;
      keys.push({ y: t + hg * 0.22, h: parseFloat(el.getAttribute("data-from")), link: "smooth", ch: i });
      keys.push({ y: t + hg * 0.78, h: parseFloat(el.getAttribute("data-to")), link: "lin", ch: i });
    });
  }
  function keyHour(k) { return k.h === null ? heroHour() : k.h; }
  function hourAt(y) {
    if (!keys.length) return heroHour();
    if (y <= keys[0].y) return keyHour(keys[0]);
    for (var i = 1; i < keys.length; i++) {
      if (y < keys[i].y) {
        var a = keys[i - 1], b = keys[i];
        var t = (y - a.y) / Math.max(1, b.y - a.y);
        if (b.link !== "lin") t = smooth(t);
        return lerp(keyHour(a), keyHour(b), t);
      }
    }
    return keyHour(keys[keys.length - 1]);
  }
  function viewY() { return window.pageYOffset + vh * 0.5; }
  function scrollToHour(h) {
    if (keys.length < 4) return;
    var lo = keys[2].y, hi = keys[keys.length - 1].y;
    var min = keys[2].h, max = keys[keys.length - 1].h;
    h = clamp(h, min, max);
    for (var n = 0; n < 24; n++) {
      var mid = (lo + hi) / 2;
      if (hourAt(mid) < h) lo = mid; else hi = mid;
    }
    window.scrollTo(0, (lo + hi) / 2 - vh * 0.5);
  }

  // ---- HUD -------------------------------------------------------------------------------------
  var elHH = document.getElementById("h-hh"), elMM = document.getElementById("h-mm");
  var elOn = document.getElementById("s-on"), elParty = document.getElementById("s-party"), elRum = document.getElementById("s-rum");
  var chatEl = document.getElementById("chat");
  var range = document.getElementById("tl-range");
  var tlDot = document.getElementById("tl-dot"), tlMk = document.getElementById("tl-mk");
  var tlCurve = document.getElementById("tl-curve"), tlArea = document.getElementById("tl-area");
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function hm(h) { var m = Math.floor(h * 60 + 0.5) % 1440; return [Math.floor(m / 60), m % 60]; }

  var MAXON = 1;
  (function curve() {
    if (!tlCurve) return;
    var pts = [], d = "";
    for (var i = 0; i <= 96; i++) { var v = online((i / 4) % 24); pts.push(v); if (v > MAXON) MAXON = v; }
    pts.forEach(function (v, i) {
      var x = (i / 96) * 960, y = 70 - (v / MAXON) * 58;
      d += (i ? " L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
    });
    tlCurve.setAttribute("d", d);
    tlArea.setAttribute("d", d + " L960 76 L0 76 Z");
  })();

  function nickOf(i) { return bots[i].nick; }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function fillTpl(tpl, speaker) {
    var f = PACK.fill;
    var other = bots[(speaker + 7) % bots.length].nick;
    return tpl.replace("{nick}", other).replace("{goal}", pick(f.goal)).replace("{role}", pick(f.role))
      .replace("{missing}", pick(f.missing)).replace("{qty}", pick(f.qty)).replace("{item}", pick(f.item));
  }
  function lineFor(kind, speaker) {
    var tpl;
    if (kind.indexOf("BOSS_") === 0) tpl = pick(PACK.BOSS_KILL[kind.slice(5)]);
    else tpl = pick(PACK[kind]);
    return fillTpl(tpl, speaker);
  }

  // scripted log: a function of the hour, so scrubbing back removes lines again
  var SCRIPT = [
    [3.3, "BOSS_QUIET_PRO", members[0][0]],
    [11.6, "WTB_ITEM_NEED", 30], [12.8, "TRADE_FRIEND_REPLY", 31],
    [18.7, "FRIEND_PARTY_INVITE", members[0][1]], [19.15, "LFG_MISSING_ROLE", members[1][0]],
    [19.55, "FRIEND_PARTY_INVITE", members[2][1]], [19.95, "LFG_MISSING_ROLE", members[3][0]],
    [20.45, "FRIEND_PARTY_INVITE", members[4][0]],
    [21.05, "sys", 0], [21.35, "sys", 1], [21.6, "sys", 2], [21.85, "sys", 3],
    [22.05, "BOSS_TRICKSTER", members[3][2]],
    [22.4, "WTB_ITEM_NEED", MKT.stranger], [22.55, "TRADE_FRIEND_REPLY", MKT.seller],
    [22.9, "BOSS_GAMER", members[5][1]],
    [23.45, "BOSS_QUIET_PRO", members[4][3]]
  ].map(function (e) {
    var text;
    if (e[1] === "sys") {
      var set = T.sys[e[2]];
      text = set.replace("{x}", nickOf(RUM.x)).replace("{w}", nickOf(RUM.w)).replace("{b}", nickOf(RUM.b)).replace("{c}", nickOf(RUM.c)).replace("{d}", nickOf(RUM.d));
    } else text = lineFor(e[1], e[2]);
    return { h: e[0], sys: e[1] === "sys", who: e[1] === "sys" ? -1 : e[2], text: text };
  });
  var drip = [];
  var logSig = "";
  function renderLog(list) {
    if (!chatEl) return;
    var show = list.slice(-6);
    var sig = show.map(function (e) { return e.h + e.text; }).join("|");
    if (sig === logSig) return;
    logSig = sig;
    while (chatEl.firstChild) chatEl.removeChild(chatEl.firstChild);
    show.forEach(function (e) {
      var p = document.createElement("p");
      var t = document.createElement("time");
      var tt = hm(e.h); t.textContent = pad2(tt[0]) + ":" + pad2(tt[1]);
      p.appendChild(t);
      if (e.sys) {
        var s = document.createElement("span"); s.className = "sys"; s.textContent = e.text; p.appendChild(s);
      } else {
        var n = document.createElement("span"); n.className = "n" + (bots[e.who] && bots[e.who].g >= 0 ? " p" : "");
        n.textContent = "[" + bots[e.who].nick + "]"; p.appendChild(n);
        p.appendChild(document.createTextNode(" " + e.text));
      }
      chatEl.appendChild(p);
    });
  }
  function seedDrip() {
    var kinds = ["FRIEND_PARTY_INVITE", "LFG_MISSING_ROLE", "WTB_ITEM_NEED", "TRADE_FRIEND_REPLY", "BOSS_GAMER", "BOSS_MENTOR"];
    var live = bots.map(function (b, i) { return i; }).filter(function (i) { return act(bots[i], 20.4); });
    for (var i = 0; i < 4; i++) {
      var who = pick(live);
      drip.push({ h: 20.05 + i * 0.1, sys: false, who: who, text: lineFor(kinds[(i * 2 + 1) % kinds.length], who) });
    }
  }
  var nextDrip = 3.5;
  function dripTick(h) {
    var kinds = ["FRIEND_PARTY_INVITE", "LFG_MISSING_ROLE", "WTB_ITEM_NEED", "TRADE_FRIEND_REPLY", "BOSS_GAMER", "BOSS_MENTOR", "BOSS_TRICKSTER"];
    var live = bots.map(function (b, i) { return i; }).filter(function (i) { return act(bots[i], h); });
    var who = pick(live);
    drip.push({ h: h, sys: false, who: who, text: lineFor(pick(kinds), who) });
    if (drip.length > 8) drip.shift();
  }

  // ---- drawing ---------------------------------------------------------------------------------
  var glow = document.createElement("canvas");
  glow.width = glow.height = 64;
  (function () {
    var g = glow.getContext("2d");
    var r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, "rgba(255,255,255,.9)"); r.addColorStop(0.25, "rgba(255,255,255,.32)"); r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  })();
  var glowTint = {};
  function tinted(color) {
    if (glowTint[color]) return glowTint[color];
    var c = document.createElement("canvas"); c.width = c.height = 64;
    var g = c.getContext("2d");
    g.drawImage(glow, 0, 0);
    g.globalCompositeOperation = "source-in";
    g.fillStyle = color; g.fillRect(0, 0, 64, 64);
    glowTint[color] = c;
    return c;
  }

  var groupK = GROUPS.map(function () { return 0; });
  var Hnow = 20.4, Hlast = 20.4, started = false;

  function chip(text, sub, x, y, alpha) {
    if (alpha <= 0.01) return;
    var fs = 10.5 * S, pad = 7 * S;
    ctx.font = fs + "px " + MONO;
    var w1 = ctx.measureText(text).width;
    ctx.font = (9 * S) + "px " + MONO;
    var w2 = sub ? ctx.measureText(sub).width : 0;
    var w = Math.max(w1, w2) + pad * 2, h = (sub ? 34 : 22) * S;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = "rgba(10,12,17,.88)";
    ctx.strokeStyle = "rgba(234,166,74,.55)";
    ctx.lineWidth = S;
    if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(x, y, w, h, 3 * S); ctx.fill(); ctx.stroke(); }
    else { ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); }
    ctx.textBaseline = "top";
    ctx.fillStyle = "#f5c27d";
    ctx.font = fs + "px " + MONO;
    ctx.fillText(text, x + pad, y + 6 * S);
    if (sub) { ctx.fillStyle = "#a8a295"; ctx.font = (9 * S) + "px " + MONO; ctx.fillText(sub, x + pad, y + 21 * S); }
    ctx.globalAlpha = 1;
  }

  function draw(time, dt) {
    var h = Hnow;
    // sky
    var day = h > 5.5 && h < 20.5 ? Math.sin(Math.PI * (h - 5.5) / 15) : 0;
    var dusk = Math.exp(-Math.pow((h - 19.2) / 1.3, 2)) + Math.exp(-Math.pow((h - 6.3) / 1.0, 2)) * 0.8;
    var r = Math.round(lerp(10, 23, day)), g = Math.round(lerp(12, 31, day)), b = Math.round(lerp(17, 46, day));
    ctx.fillStyle = "rgb(" + r + "," + g + "," + b + ")";
    ctx.fillRect(0, 0, W, H);
    if (dusk > 0.02) {
      var rg = ctx.createRadialGradient(W * 0.78, H * 1.02, 0, W * 0.78, H * 1.02, W * 0.7);
      rg.addColorStop(0, "rgba(234,166,74," + (0.17 * Math.min(1, dusk)) + ")");
      rg.addColorStop(1, "rgba(234,166,74,0)");
      ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    }
    ctx.drawImage(layer, 0, 0);

    var zoneCount = [0, 0, 0, 0, 0, 0];
    // positions + presence
    for (var i = 0; i < bots.length; i++) {
      var bo = bots[i];
      var live = act(bo, h);
      if (live && !bo.on && started && Math.abs(h - Hlast) < 0.5 && !reduce) bo.ring = 0;
      bo.on = live;
      var tgt = live ? 1 : 0;
      bo.a = reduce || !started ? tgt : bo.a + (tgt - bo.a) * Math.min(1, dt * 5);
      if (bo.ring >= 0) { bo.ring += dt / 1.5; if (bo.ring > 1) bo.ring = -1; }
      var wob = reduce ? 0 : 1;
      bo.px = zx(bo.x) + Math.cos(time * bo.sp + bo.ph) * bo.amp * S * wob;
      bo.py = zy(bo.y) + Math.sin(time * bo.sp * 1.3 + bo.ph * 2) * bo.amp * 0.8 * S * wob;
      if (live) zoneCount[bo.zone]++;
    }

    // zone labels
    ctx.textBaseline = "alphabetic";
    ctx.font = (10.5 * S) + "px " + MONO;
    ZONES.forEach(function (z, zi) {
      var label = cfg.zones[zi].toLocaleUpperCase(cfg.lang);
      ctx.fillStyle = "rgba(143,168,207,.6)";
      var tx = zx(z[0]), ty = zy(z[1]) - Math.min(map.w, map.h) * 0.205;
      ctx.textAlign = "center";
      ctx.fillText(label + "  " + pad2(zoneCount[zi]), tx, ty);
    });
    ctx.textAlign = "left";

    // offline homes
    ctx.fillStyle = "rgba(143,168,207,.22)";
    for (var j = 0; j < bots.length; j++) {
      var bj = bots[j];
      if (bj.a < 0.98) {
        ctx.globalAlpha = 1 - bj.a;
        ctx.beginPath(); ctx.arc(zx(bj.x), zy(bj.y), 1.3 * S, 0, 6.2832); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    // parties
    var partyGroups = partiesAt(h);
    members.forEach(function (list, gi) {
      var on = partyGroups.indexOf(gi) >= 0;
      groupK[gi] += ((on ? 1 : 0) - groupK[gi]) * (reduce ? 1 : Math.min(1, dt * 2.5));
      var k = groupK[gi];
      if (k < 0.02) return;
      var pts = list.map(function (i) { return bots[i]; }).filter(function (bb) { return bb.a > 0.5; });
      if (pts.length < 2) return;
      var cx = 0, cy = 0;
      pts.forEach(function (bb) { cx += bb.px; cy += bb.py; });
      cx /= pts.length; cy /= pts.length;
      var rad = 0;
      pts.forEach(function (bb) { rad = Math.max(rad, Math.hypot(bb.px - cx, bb.py - cy)); });
      rad += 16 * S;
      var hg = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
      hg.addColorStop(0, "rgba(234,166,74," + 0.12 * k + ")"); hg.addColorStop(1, "rgba(234,166,74,0)");
      ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(cx, cy, rad, 0, 6.2832); ctx.fill();
      // minimum spanning links
      var inTree = [pts[0]], rest = pts.slice(1);
      ctx.strokeStyle = "rgba(245,194,125," + 0.62 * k + ")"; ctx.lineWidth = 1.2 * S;
      while (rest.length) {
        var best = null, bi = -1, bd = 1e9;
        inTree.forEach(function (a) { rest.forEach(function (c, ci) { var d = Math.hypot(a.px - c.px, a.py - c.py); if (d < bd) { bd = d; best = a; bi = ci; } }); });
        var c2 = rest.splice(bi, 1)[0];
        ctx.beginPath(); ctx.moveTo(best.px, best.py);
        ctx.lineTo(lerp(best.px, c2.px, k), lerp(best.py, c2.py, k)); ctx.stroke();
        inTree.push(c2);
      }
      ctx.fillStyle = "rgba(245,194,125," + 0.85 * k + ")";
      ctx.font = (9.5 * S) + "px " + MONO; ctx.textAlign = "center";
      ctx.fillText(T.party.toLocaleUpperCase(cfg.lang) + " " + pts.length + "/" + list.length, cx, cy - rad + 4 * S);
      ctx.textAlign = "left";
    });

    // rumour: witness -> three hops, fading certainty
    var rp = clamp((h - 20.95) / (22.0 - 20.95), 0, 1);
    var rFade = h > 22.15 ? clamp(1 - (h - 22.15) / 0.2, 0, 1) : 1;
    if (rp > 0 && rFade > 0) {
      var chain = [RUM.w, RUM.b, RUM.c, RUM.d];
      var cert = ["", "80%", "60%", "42%"];
      var segs = 3;
      var reveal = rp * (segs + 0.35);
      ctx.lineWidth = 1.6 * S;
      var wx = bots[RUM.w], x0 = wx.px;
      for (var sI = 0; sI < segs; sI++) {
        var t = clamp(reveal - sI, 0, 1);
        if (t <= 0) break;
        var A = bots[chain[sI]], B = bots[chain[sI + 1]];
        var al = (1 - sI * 0.27) * rFade;
        ctx.strokeStyle = "rgba(234,166,74," + (0.75 * al) + ")";
        ctx.setLineDash([6 * S, 6 * S]);
        ctx.lineDashOffset = -time * 14 * S;
        ctx.beginPath(); ctx.moveTo(A.px, A.py);
        ctx.lineTo(lerp(A.px, B.px, t), lerp(A.py, B.py, t)); ctx.stroke();
        ctx.setLineDash([]);
        if (t < 1) {
          var sx = lerp(A.px, B.px, t), sy = lerp(A.py, B.py, t);
          ctx.globalAlpha = al; ctx.drawImage(tinted("#f5c27d"), sx - 14 * S, sy - 14 * S, 28 * S, 28 * S); ctx.globalAlpha = 1;
        } else {
          chip(cert[sI + 1], T.certainty, B.px + 10 * S, B.py + 10 * S, al);
        }
      }
      chip(T.saw, T.deed, bots[RUM.w].px + 10 * S, bots[RUM.w].py + 10 * S, Math.min(1, rp * 6) * rFade);
    }

    // market: one ask, three prices
    var mp = clamp((h - 22.25) / 0.7, 0, 1);
    var mFade = h > 23.2 ? clamp(1 - (h - 23.2) / 0.25, 0, 1) : 1;
    if (mp > 0 && mFade > 0) {
      var sel = bots[MKT.seller];
      var buyers = [[MKT.close, "17g", T.closeFriend, 0.18], [MKT.friend, "18g", T.friend, 0.45], [MKT.stranger, "20g", T.stranger, 0.72]];
      ctx.strokeStyle = "rgba(234,166,74," + (0.4 * mFade) + ")";
      ctx.lineWidth = S;
      buyers.forEach(function (bu) {
        var t = clamp((mp - bu[3] * 0.55) / 0.3, 0, 1);
        if (t <= 0) return;
        var B = bots[bu[0]];
        ctx.beginPath(); ctx.moveTo(sel.px, sel.py); ctx.lineTo(lerp(sel.px, B.px, t), lerp(sel.py, B.py, t)); ctx.stroke();
        if (t >= 1) chip(bu[1], bu[2], B.px + 10 * S, B.py + 8 * S, mFade);
      });
      chip(T.ask + " 20g", T.illustrative, sel.px + 10 * S, sel.py - 42 * S, Math.min(1, mp * 5) * mFade);
    }

    // bots
    var party = {};
    partyGroups.forEach(function (gi) { party[gi] = 1; });
    for (var k = 0; k < bots.length; k++) {
      var bt = bots[k];
      if (bt.a < 0.02) continue;
      var inParty = bt.g >= 0 && party[bt.g];
      var tint = inParty ? "#f5c27d" : "#8fa8cf";
      ctx.globalAlpha = bt.a * (inParty ? 0.55 : 0.4);
      ctx.drawImage(tinted(tint), bt.px - 13 * S, bt.py - 13 * S, 26 * S, 26 * S);
      ctx.globalAlpha = bt.a;
      ctx.fillStyle = inParty ? "#fff1d6" : "#ece6d6";
      ctx.beginPath(); ctx.arc(bt.px, bt.py, (inParty ? 3.2 : 2.6) * S, 0, 6.2832); ctx.fill();
      if (bt.ring >= 0) {
        ctx.globalAlpha = (1 - bt.ring) * 0.7;
        ctx.strokeStyle = "#eaa64a"; ctx.lineWidth = 1.2 * S;
        ctx.beginPath(); ctx.arc(bt.px, bt.py, (3 + bt.ring * 20) * S, 0, 6.2832); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  // ---- loop ------------------------------------------------------------------------------------
  var lastT = 0, rafId = 0, dirty = true, seen = true, lastMin = -1, lastOn = -1, lastParty = -1, lastRum = -1, inHero = true;
  var cardState = [];

  function updateHud() {
    var t = hm(Hnow);
    var mm = t[0] * 60 + t[1];
    if (mm !== lastMin) {
      lastMin = mm;
      if (elHH) elHH.textContent = pad2(t[0]);
      if (elMM) elMM.textContent = pad2(t[1]);
      if (range) { range.value = (Hnow).toFixed(2); range.setAttribute("aria-valuetext", pad2(t[0]) + ":" + pad2(t[1])); }
      var f = Hnow / 24;
      if (tlMk) { tlMk.setAttribute("x1", f * 960); tlMk.setAttribute("x2", f * 960); }
      if (tlDot) {
        tlDot.style.left = (f * 100) + "%";
        tlDot.style.top = ((70 - (online(Hnow % 24) / MAXON) * 58) / 76 * 100) + "%";
      }
    }
    var on = online(Hnow % 24), par = partiesAt(Hnow).length;
    var rum = Hnow > 20.95 && Hnow < 22.2 ? 1 : 0;
    if (on !== lastOn && elOn) { elOn.textContent = on; lastOn = on; }
    if (par !== lastParty && elParty) { elParty.textContent = par; lastParty = par; }
    if (rum !== lastRum && elRum) { elRum.textContent = rum; lastRum = rum; }
  }

  function updateLog() {
    var y = viewY();
    var nowHero = window.pageYOffset < vh * 0.3;
    if (nowHero) {
      renderLog(drip);
    } else {
      renderLog(SCRIPT.filter(function (e) { return e.h <= Hnow; }));
    }
    inHero = nowHero;
  }

  function updateCards() {
    var y = viewY();
    chapters.forEach(function (el, i) {
      var r = el.getBoundingClientRect();
      var on = r.top < vh * 0.55 && r.bottom > vh * 0.45;
      if (cardState[i] !== on) { cardState[i] = on; el.classList.toggle("on", on); }
    });
  }

  function inView() {
    if (!stage) return true;
    return stage.getBoundingClientRect().bottom > -vh * 0.2;
  }

  function frame(now) {
    rafId = 0;
    var dt = Math.min(0.05, (now - lastT) / 1000 || 0.016);
    lastT = now;
    elapsed += dt;
    var target = hourAt(viewY());
    var firstTime = !started;
    Hlast = Hnow;
    Hnow = firstTime || reduce ? target : Hnow + (target - Hnow) * (1 - Math.exp(-dt * 7));
    if (inHero && !reduce) {
      nextDrip -= dt;
      if (nextDrip <= 0) { dripTick(Hnow); nextDrip = 3.2 + Math.random() * 2.6; }
    }
    draw(now / 1000, dt);
    started = true;
    updateHud();
    updateLog();
    updateCards();
    dirty = false;
    if (!reduce && seen && !document.hidden) rafId = requestAnimationFrame(frame);
  }
  function kick() {
    if (!rafId && seen && !document.hidden) rafId = requestAnimationFrame(frame);
  }

  window.addEventListener("scroll", function () {
    seen = inView();
    if (seen) kick();
  }, { passive: true });
  window.addEventListener("resize", function () { setup(); started = false; kick(); });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) { lastT = performance.now(); kick(); } });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { setup(); kick(); });

  if (range) {
    range.addEventListener("input", function () { scrollToHour(parseFloat(range.value)); });
  }

  seedDrip();
  setup();
  document.documentElement.classList.add("realm-on");
  kick();
})();
