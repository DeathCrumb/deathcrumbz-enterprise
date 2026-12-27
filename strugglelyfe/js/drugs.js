/* Struggle Lyfe — drug highs, visuals, comedowns, overdose (SLDrugs.cpp) */
(function (SL) {
  "use strict";

  var drugs = SL.drugs = {};
  var TWO_PI = Math.PI * 2;

  drugs.PROFILES = [
    {
      k: "weed", n: "Weed", verb: "You spark a joint. A slow green haze rolls in.",
      dur: 18, rampIn: 1.4, rampOut: 3.2, cd: 6, hard: 0.1,
      sat: 0.18, con: -0.04, vig: 0.3, gain: [-0.16, 0.13, -0.2],
      sway: 1.3, swayHz: 0.22, spd: 0.93, dmg: 1,
      hp: 0.4, hunger: -0.8, energy: -0.2, fun: 1.6, hyg: 0,
      iHp: 0, iHunger: 0, iEnergy: 0, iFun: 4,
      cHunger: -1.4, cEnergy: -0.7, cFun: -0.2, cSpd: 0.95,
      col: "rgba(80,200,70,", hue: 0, weave: 0, shake: 0, shakeHz: 0
    },
    {
      k: "pills", n: "Pills", verb: "You swallow a couple of pills. Everything goes soft and heavy.",
      dur: 16, rampIn: 1.4, rampOut: 3.2, cd: 5, hard: 0.6,
      sat: -0.38, con: -0.1, vig: 0.38, gain: [-0.02, -0.04, 0.1],
      sway: 1.6, swayHz: 0.16, spd: 0.88, dmg: 0.75,
      hp: 2.2, hunger: 0, energy: -1.2, fun: 0.3, hyg: 0,
      iHp: 5, iHunger: 0, iEnergy: 0, iFun: 0,
      cHunger: 0, cEnergy: -1.1, cFun: -0.8, cSpd: 0.92,
      col: "rgba(160,130,240,", hue: 0, weave: 4, shake: 0, shakeHz: 0
    },
    {
      k: "lsd", n: "LSD", verb: "You drop a tab of LSD. Give it a few minutes...",
      dur: 28, rampIn: 2.4, rampOut: 4.5, cd: 7, hard: 0.4,
      sat: 0.38, con: 0.1, vig: 0.2, gain: [0.05, 0.02, 0.08],
      sway: 3.4, swayHz: 0.19, spd: 0.95, dmg: 1,
      hp: 0, hunger: -0.4, energy: -0.5, fun: 2.2, hyg: 0,
      iHp: 0, iHunger: 0, iEnergy: 0, iFun: 6,
      cHunger: -0.4, cEnergy: -0.8, cFun: -1.4, cSpd: 0.95,
      col: "rgba(255,80,210,", hue: 0.34, weave: 2, shake: 0, shakeHz: 0
    },
    {
      k: "coke", n: "Coke", verb: "You snort a line. Heart pounding, you feel unstoppable.",
      dur: 11, rampIn: 0.4, rampOut: 1.8, cd: 6, hard: 1,
      sat: 0.22, con: 0.22, vig: 0.3, gain: [0.1, 0.12, 0.2],
      sway: 0.5, swayHz: 0.5, spd: 1.22, dmg: 1,
      hp: 0, hunger: -0.5, energy: 3.4, fun: 0.6, hyg: 0,
      iHp: 0, iHunger: 0, iEnergy: 8, iFun: 0,
      cHunger: 0, cEnergy: -6.5, cFun: -0.9, cSpd: 0.92,
      col: "rgba(90,180,255,", hue: 0, weave: 0, shake: 0.8, shakeHz: 9
    },
    {
      k: "meth", n: "Meth", verb: "You hit the pipe. Everything sharpens and starts to jitter.",
      dur: 20, rampIn: 0.7, rampOut: 3, cd: 9, hard: 1.5,
      sat: -0.22, con: 0.35, vig: 0.5, gain: [0.1, 0.06, -0.16],
      sway: 0.9, swayHz: 0.6, spd: 1.3, dmg: 0.85,
      hp: 0, hunger: -1.2, energy: 4.0, fun: 0.8, hyg: -0.6,
      iHp: 0, iHunger: 0, iEnergy: 10, iFun: 0,
      cHunger: -0.5, cEnergy: -8.5, cFun: -2.1, cSpd: 0.9,
      col: "rgba(220,170,40,", hue: 0, weave: 0, shake: 1.1, shakeHz: 11, stumble: 0.1
    }
  ];

  drugs.RULES = {
    overdose: true,
    window: 22,
    threshold: 1.6,
    baseChance: 0.18,
    perPoint: 0.22,
    maxChance: 0.72,
    blackout: 6,
    cooldown: 14,
    extendFrac: 0.45,
    maxExtend: 1.6,
    maxDoses: 4,
    doseBonus: 0.18,
    maxScale: 1.55,
    maxTotal: 1.8
  };

  drugs.view = {
    active: false, total: 0, sat: 0, con: 0, vig: 0, hue: 0,
    swayX: 0, swayY: 0, spd: 1, dmg: 1, black: 0, weave: 0,
    gain: [0, 0, 0], tracers: 0
  };

  function sm(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
  function prof(i) { return drugs.PROFILES[Math.max(0, Math.min(4, i))]; }
  drugs.indexOf = function (k) {
    for (var i = 0; i < drugs.PROFILES.length; i++) if (drugs.PROFILES[i].k === k) return i;
    return -1;
  };

  function D() { return SL.state.drug; }

  function highW(dose) {
    if (dose.elapsed >= dose.total) return 0;
    var p = prof(dose.drug);
    var inn = p.rampIn > 0 ? sm(dose.elapsed / p.rampIn) : 1;
    var out = p.rampOut > 0 ? sm((dose.total - dose.elapsed) / p.rampOut) : 1;
    var scale = Math.min(drugs.RULES.maxScale, 1 + drugs.RULES.doseBonus * (dose.doses - 1));
    return inn * out * scale;
  }

  function comeW(dose) {
    if (dose.elapsed < dose.total || dose.cdTot <= 0 || dose.cd <= 0) return 0;
    return Math.max(0, Math.min(1, dose.cd / dose.cdTot)) * Math.max(0, Math.min(1, (dose.cdTot - dose.cd) / 2 + 0.15));
  }

  function odScore() {
    var s = 0, st = D();
    st.odLog.forEach(function (o) {
      var age = st.clock - o.t;
      if (age < drugs.RULES.window) s += o.w * (1 - age / drugs.RULES.window);
    });
    return s;
  }

  drugs.syncFromState = function () {
    if (!SL.state.drug) SL.state.drug = SL.freshDrugState();
    drugs.evalView();
  };

  drugs.use = function (key) {
    var S = SL.state;
    var i = typeof key === "number" ? key : drugs.indexOf(key);
    if (i < 0) return { ok: false, msg: "Unknown." };
    if (D().blackT > 0) return { ok: false, msg: "You're out cold." };
    if ((S.stash[drugs.PROFILES[i].k] || 0) <= 0) return { ok: false, msg: "No " + drugs.PROFILES[i].n.toLowerCase() + " in your stash." };
    if (S.lvl < SL.DR[drugs.PROFILES[i].k].l) return { ok: false, msg: "Requires Level " + SL.DR[drugs.PROFILES[i].k].l + "." };
    S.stash[drugs.PROFILES[i].k]--;
    var p = prof(i);
    var st = D();
    st.uses++;
    var dose = st.doses.find(function (x) { return x.drug === i; });
    var msg = p.verb;
    if (dose && dose.elapsed < dose.total) {
      var rem = dose.total - dose.elapsed;
      var neu = Math.min(rem + drugs.RULES.extendFrac * p.dur, drugs.RULES.maxExtend * p.dur);
      dose.total = dose.elapsed + neu;
      dose.doses = Math.min(drugs.RULES.maxDoses, dose.doses + 1);
      msg = "Another hit of " + p.n + " (x" + dose.doses + "). The high stretches out.";
    } else if (dose) {
      dose.elapsed = 0; dose.total = p.dur; dose.doses = 1; dose.cd = -1; dose.cdTot = 0;
    } else {
      dose = { drug: i, elapsed: 0, total: p.dur, doses: 1, cd: -1, cdTot: 0 };
      st.doses.push(dose);
    }
    S.health = Math.min(SL.mh(), S.health + p.iHp);
    S.hunger = SL.cl(S.hunger + p.iHunger);
    S.energy = SL.cl(S.energy + p.iEnergy);
    S.fun = SL.cl(S.fun + p.iFun);
    if (drugs.RULES.overdose && p.hard > 0) {
      st.odLog.push({ t: st.clock, w: p.hard });
      var score = odScore();
      if (score >= drugs.RULES.threshold && st.odCool <= 0) {
        var chance = Math.max(0, Math.min(drugs.RULES.maxChance, drugs.RULES.baseChance + drugs.RULES.perPoint * (score - drugs.RULES.threshold)));
        if (Math.random() < chance) {
          st.blackT = st.blackTotal = drugs.RULES.blackout;
          st.odCool = drugs.RULES.cooldown;
          st.overdoses++;
          st.odLog = [];
          st.doses.forEach(function (x) {
            var q = prof(x.drug);
            x.elapsed = x.total;
            x.cd = x.cdTot = q.cd * 1.5;
          });
          SL.hurt(18);
          msg = "OVERDOSE! Your heart stutters and the world goes black.";
        }
      }
    }
    drugs.evalView();
    SL.say(msg);
    return { ok: true, msg: msg };
  };

  drugs.quickUse = function () {
    var S = SL.state;
    for (var i = 0; i < SL.DR_KEYS.length; i++) {
      var k = SL.DR_KEYS[i];
      if (S.stash[k] > 0 && S.lvl >= SL.DR[k].l) return drugs.use(k);
    }
    SL.say("No usable product in your stash.");
    return { ok: false };
  };

  drugs.step = function (dt) {
    var S = SL.state;
    var st = D();
    st.clock += dt;
    if (st.odCool > 0) st.odCool = Math.max(0, st.odCool - dt);
    st.odLog = st.odLog.filter(function (o) { return st.clock - o.t < drugs.RULES.window; });
    if (st.blackT > 0) {
      st.blackT -= dt;
      if (st.blackT <= 0) {
        st.blackT = 0;
        SL.say("You come to on the ground. Your whole body aches.");
      }
    }
    var stumble = false;
    for (var i = st.doses.length - 1; i >= 0; i--) {
      var dose = st.doses[i];
      var p = prof(dose.drug);
      if (dose.elapsed < dose.total) {
        dose.elapsed = Math.min(dose.total, dose.elapsed + dt);
        var w = highW(dose);
        S.health = Math.min(SL.mh(), S.health + p.hp * w * dt);
        S.hunger = SL.cl(S.hunger + p.hunger * w * dt);
        S.energy = SL.cl(S.energy + p.energy * w * dt);
        S.fun = SL.cl(S.fun + p.fun * w * dt);
        S.hygiene = SL.cl(S.hygiene + p.hyg * w * dt);
        if (p.stumble && w > 0.6) stumble = true;
        if (dose.elapsed >= dose.total) {
          if (dose.cd < 0) { dose.cd = dose.cdTot = p.cd * (1 + 0.25 * (dose.doses - 1)); }
          SL.say("The " + p.n + " wears off. The comedown is coming.");
        }
      } else {
        var cw = comeW(dose);
        S.hunger = SL.cl(S.hunger + p.cHunger * cw * dt);
        S.energy = SL.cl(S.energy + p.cEnergy * cw * dt);
        S.fun = SL.cl(S.fun + p.cFun * cw * dt);
        dose.cd -= dt;
        if (dose.cd <= 0) {
          st.doses.splice(i, 1);
          if (!st.doses.length) SL.say("You're sober again.");
        }
      }
    }
    if (stumble) {
      st.stumbleChk = (st.stumbleChk || 0) + dt;
      if (st.stumbleChk >= 1) {
        st.stumbleChk = 0;
        if (Math.random() < 0.1) {
          st.stumbleT = 0.6;
          SL.say("You stumble.");
        }
      }
    }
    if (st.stumbleT > 0) st.stumbleT = Math.max(0, st.stumbleT - dt);
    drugs.evalView();
  };

  drugs.evalView = function () {
    var st = D();
    var o = drugs.view;
    o.active = false; o.total = 0; o.sat = 0; o.con = 0; o.vig = 0; o.hue = 0;
    o.swayX = 0; o.swayY = 0; o.spd = 1; o.dmg = 1; o.black = 0; o.weave = 0;
    o.gain = [0, 0, 0]; o.tracers = 0;
    var sum = 0;
    st.doses.forEach(function (d) { sum += highW(d); });
    var cap = sum > drugs.RULES.maxTotal ? drugs.RULES.maxTotal / sum : 1;
    var weaveA = 0;
    st.doses.forEach(function (d) {
      var p = prof(d.drug);
      var w = highW(d), cw = comeW(d), wv = w * cap;
      var ph = d.drug * 1.7;
      o.total += wv;
      o.sat += p.sat * wv;
      o.con += p.con * wv;
      o.vig += p.vig * wv;
      o.gain[0] += p.gain[0] * wv;
      o.gain[1] += p.gain[1] * wv;
      o.gain[2] += p.gain[2] * wv;
      o.hue += p.hue * wv;
      o.swayX += p.sway * wv * Math.sin(TWO_PI * p.swayHz * st.clock + ph) + p.shake * wv * Math.sin(TWO_PI * p.shakeHz * st.clock + ph);
      o.swayY += p.sway * 0.7 * wv * Math.sin(TWO_PI * p.swayHz * 0.77 * st.clock + ph + 1.3);
      o.tracers += (p.k === "lsd" ? 1 : p.k === "meth" ? 0.45 : 0.15) * wv;
      if (w > 0) {
        o.spd *= 1 + (p.spd - 1) * Math.min(w, 1);
        o.dmg *= 1 + (p.dmg - 1) * Math.min(w, 1);
        weaveA += p.weave * w;
      }
      if (cw > 0) {
        o.sat -= 0.35 * cw;
        o.con -= 0.08 * cw;
        o.vig += 0.25 * cw;
        o.gain[0] -= 0.04 * cw;
        o.gain[1] -= 0.02 * cw;
        o.gain[2] += 0.04 * cw;
        o.spd *= 1 + (p.cSpd - 1) * cw;
      }
    });
    o.hue += o.hue * Math.sin(TWO_PI * 0.11 * st.clock);
    o.weave = Math.min(weaveA, 10) * Math.sin(TWO_PI * 0.33 * st.clock);
    if (st.stumbleT > 0) { o.spd *= 0.35; o.swayX += 4 * Math.sin(TWO_PI * 3 * st.clock); }
    o.spd = Math.max(0.4, Math.min(1.6, o.spd));
    o.sat = Math.max(-0.85, Math.min(1.2, o.sat));
    o.vig = Math.max(0, Math.min(0.8, o.vig));
    if (st.blackT > 0) {
      var tt = st.blackTotal - st.blackT;
      o.black = Math.min(1, tt / 0.8) * Math.min(1, st.blackT / 3);
      o.spd = 0;
    }
    o.active = st.doses.length > 0 || st.blackT > 0;
  };

  drugs.hudRows = function () {
    var rows = [];
    D().doses.forEach(function (d) {
      var p = prof(d.drug);
      var phase, secs, frac;
      if (d.elapsed < d.total) {
        phase = d.elapsed < p.rampIn ? "coming up" : "high";
        secs = d.total - d.elapsed;
        frac = secs / Math.max(1, d.total);
      } else {
        phase = "comedown";
        secs = Math.max(0, d.cd);
        frac = d.cdTot > 0 ? Math.max(0, Math.min(1, d.cd / d.cdTot)) : 0;
      }
      rows.push({ name: p.n, doses: d.doses, phase: phase, secs: secs, frac: frac, col: p.col });
    });
    return rows;
  };
})(window.SL = window.SL || {});
