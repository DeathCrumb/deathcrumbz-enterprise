/* Struggle Lyfe — single per-player state object + save schema */
(function (SL) {
  "use strict";

  SL.freshState = function (ch) {
    return {
      v: SL.SAVE_VERSION,
      day: 1,
      hour: 8,
      cash: 300,
      bank: 0,
      savings: 0,
      debt: 0,
      loanDueDay: 0,
      bankLastIntDay: 1,
      bankTx: [],
      directDeposit: false,
      hunger: 80,
      energy: 80,
      hygiene: 80,
      fun: 60,
      health: 100,
      heat: 0,
      rep: 0,
      gang: null,
      rank: 0,
      jobs: 0,
      wpn: 0,
      arm: 0,
      ammo: [0, 0, 0, 0, 0],
      mag: [0, 0, 0, 0, 0],
      xp: 0,
      lvl: 1,
      ht: 0,
      f: {},
      rel: {},
      pts: 0,
      st: { vit: 0, tgh: 0, lck: 0, hus: 0, sta: 0 },
      stash: { weed: 0, pills: 0, coke: 0, lsd: 0, meth: 0 },
      bag: { ramen: 0, food: 0, steak: 0, feast: 0, bandage: 0 },
      log: ["Pick a spot and start hustling. Rent is $200 every 7 days."],
      over: 0,
      ch: ch || SL.CH[0],
      dirty: false,
      burgerShifts: 0,
      wareShifts: 0,
      courierDone: 0,
      jobEarnedTotal: 0,
      shift: SL.freshShift(),
      drug: SL.freshDrugState(),
      mapIndex: 0,
      interior: null,
      x: 0,
      y: 0,
      car: null,
      ownedCars: [],
      searched: {},
      pantsCooldown: 0
    };
  };

  SL.freshShift = function () {
    return {
      active: false,
      jobId: "",
      step: 0,
      doneCount: 0,
      goalCount: 0,
      earnedSoFar: 0,
      carrying: false,
      startTime: 0,
      orderStart: 0,
      srcBld: -1,
      dstBld: -1,
      stationLabel: "",
      targetX: 0,
      targetY: 0
    };
  };

  SL.freshDrugState = function () {
    return {
      clock: 0,
      doses: [],
      odLog: [],
      blackT: 0,
      blackTotal: 0,
      odCool: 0,
      stumbleT: 0,
      uses: 0,
      overdoses: 0
    };
  };

  SL.state = SL.freshState(SL.CH[0]);

  SL.mh = function () {
    var S = SL.state;
    return 100 + 12 * (S.lvl - 1) + 10 * S.st.vit;
  };
  SL.sd = function () {
    var S = SL.state;
    return Math.max(0.3, 1 - (S.lvl - 1) * 0.05 - S.st.sta * 0.04);
  };
  SL.lk = function () { return SL.state.st.lck * 2; };
  SL.ownTurf = function () {
    return SL.state.gang && SL.state.gang === SL.MAPS[SL.state.mapIndex].g;
  };
  SL.wr = function () { return SL.WP[SL.state.wpn].r; };
  SL.netWorth = function () {
    var S = SL.state;
    return S.cash + S.bank + S.savings - S.debt;
  };
  SL.goalCash = function () {
    var S = SL.state;
    return S.cash + S.bank + S.savings;
  };

  SL.say = function (t) {
    var S = SL.state;
    S.log.unshift(t);
    S.log = S.log.slice(0, 6);
    if (SL.ui && SL.ui.renderLog) SL.ui.renderLog();
  };

  SL.addHeat = function (n) {
    SL.state.heat = SL.cl(SL.state.heat + n * SL.state.ch.heat);
  };

  SL.hurt = function (n) {
    var S = SL.state;
    var drugDmg = SL.drugs && SL.drugs.view ? SL.drugs.view.dmg : 1;
    S.health -= Math.round(n * S.ch.dmg * drugDmg * (1 - SL.ARM[S.arm].d) * (1 - Math.min(0.6, (S.lvl - 1) * 0.03 + S.st.tgh * 0.02)));
  };

  SL.gxp = function (n) {
    var S = SL.state;
    S.xp += n;
    while (S.lvl < 10 && S.xp >= SL.xpNeed(S.lvl)) {
      S.xp -= SL.xpNeed(S.lvl);
      S.lvl++;
      S.pts += 2;
      S.health = Math.min(SL.mh(), S.health + 25);
      SL.say("LEVEL " + S.lvl + "! +2 stat points (press C). Unlocked: " + (SL.UL[S.lvl] || "more power"));
    }
    if (S.lvl >= 10) S.xp = 0;
  };

  SL.mult = function (k) { return 1 + Math.sin(SL.state.day * (k.length + 3.1)) * 0.25; };
  SL.buyP = function (k) {
    var S = SL.state;
    return Math.round(SL.DR[k].p * SL.mult(k) * (SL.ownTurf() ? 0.8 : 1) * (1 - S.st.hus * 0.03));
  };

  SL.relT = function (v) {
    return v <= -80 ? "Nemesis" : v < -40 ? "Enemy" : v < -10 ? "Dislikes you" : v < 10 ? "Stranger" : v < 40 ? "Acquaintance" : v < 80 ? "Friend" : "Best friend";
  };
  SL.friends = function () {
    return Object.keys(SL.state.rel).filter(function (k) { return SL.state.rel[k] >= 40; });
  };

  SL.pass = function (h) {
    var S = SL.state;
    for (var i = 0; i < h; i++) {
      S.hour++;
      if (S.hour >= 24) {
        S.hour = 0;
        S.day++;
        if (S.day % 7 === 1) {
          var rent = SL.RENT[S.ht];
          if (S.cash >= rent) {
            S.cash -= rent;
            SL.say("Rent paid: -$" + rent + ".");
          } else {
            SL.hurt(25);
            SL.say("Couldn't make rent. Landlord's guys roughed you up.");
          }
        }
        if (S.gang && S.rank > 0 && S.day % 7 === 1) {
          S.cash += S.rank * 250;
          SL.say("Weekly gang cut: +$" + S.rank * 250);
        }
        if (SL.bank && SL.bank.tickDaily) SL.bank.tickDaily();
      }
      var drain = SL.sd();
      S.hunger = SL.cl(S.hunger - 3 * drain);
      S.energy = SL.cl(S.energy - 2.5 * drain);
      S.hygiene = SL.cl(S.hygiene - 1.5 * drain);
      S.fun = SL.cl(S.fun - 2 * drain);
      if (S.hour % 3 === 0) S.heat = SL.cl(S.heat - 1.5);
      if (S.hunger > 50 && S.energy > 30) S.health = Math.min(SL.mh(), S.health + 0.5 + S.lvl * 0.15);
      if (S.hunger <= 0) SL.hurt(4);
      if (S.energy <= 0) SL.hurt(3);
    }
    SL.checkEnd();
    if (SL.session.started && !S.over) SL.saveGame(true);
  };

  SL.checkEnd = function () {
    var S = SL.state;
    S.health = Math.min(SL.mh(), S.health);
    if (S.over) return;
    if (S.health <= 0) SL.finish("You died", "The streets got you on day " + S.day + ".");
    else if (SL.goalCash() >= SL.GOAL && S.rank >= 3) {
      SL.finish("KINGPIN", SL.money(SL.goalCash()) + " and a seat at the top, in " + S.day + " days.");
    }
  };

  SL.finish = function (t, m) {
    SL.state.over = 1;
    if (SL.ui) SL.ui.closeAll();
    var end = document.getElementById("end");
    if (end) {
      document.getElementById("et").textContent = t;
      document.getElementById("em").textContent = m;
      end.style.display = "flex";
    }
  };

  SL.busted = function (why) {
    var S = SL.state;
    var d = 1 + Math.floor(S.heat / 30);
    var l = Math.floor(S.cash * 0.3);
    S.cash -= l;
    for (var k in S.stash) S.stash[k] = Math.floor(S.stash[k] * (S.f.safe ? 0.75 : 0.5));
    S.day += d;
    S.heat = 8;
    S.fun = SL.cl(S.fun - 20);
    if (SL.world.player.car) {
      SL.world.player.car.stolen = 0;
      SL.world.player.car = null;
    }
    SL.world.cops = [];
    S.interior = null;
    SL.world.mode = "city";
    var p = SL.world.buildings.find(function (b) { return b.k === "police"; });
    if (p) {
      SL.world.player.x = p.dx;
      SL.world.player.y = p.dy;
    }
    if (SL.ui) SL.ui.closeAll();
    SL.say("BUSTED (" + why + "): " + d + " day(s) in county, -$" + l + " pocket cash. Checking & Savings protected.");
  };

  SL.crimeRisk = function (risk) {
    var S = SL.state;
    return Math.max(5, risk - S.ch.risk - SL.wr() - SL.lk() - (S.lvl - 1) * 2.5 - S.rank * 3 + S.heat / 5);
  };

  SL.crime = function (n, risk, lo, hi, heat, hrs, rep, ex) {
    SL.pass(hrs);
    if (SL.state.over) return;
    var r = SL.crimeRisk(risk);
    SL.addHeat(heat);
    if (Math.random() * 100 > r) {
      var v = SL.rn(lo, hi);
      SL.state.cash += v;
      SL.state.rep += rep;
      SL.gxp(10 + rep * 3);
      SL.say(n + " went smooth: +$" + v);
      if (ex) ex();
    } else if (Math.random() < 0.5) {
      SL.busted(n);
    } else {
      var d = SL.rn(15, 35);
      SL.hurt(d);
      SL.say(n + " went bad. You got away hurt. -" + d + " health");
    }
    SL.checkEnd();
    if (SL.ui) SL.ui.refreshMenu();
  };

  SL.slotKey = function (n) { return SL.SAVE_PREFIX + n; };

  SL.readSlot = function (n) {
    try {
      var raw = localStorage.getItem(SL.slotKey(n));
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  };

  SL.serialize = function () {
    var S = SL.state;
    var P = SL.world.player;
    var owned = [];
    function collect(list, map) {
      (list || []).forEach(function (c) {
        if (c.owned) owned.push({ m: map, x: c.x, y: c.y, a: c.a, col: c.col });
      });
    }
    collect(SL.world.cars, S.mapIndex);
    Object.keys(SL.world.mapCars || {}).forEach(function (m) {
      if (+m !== S.mapIndex) collect(SL.world.mapCars[m], +m);
    });
    return {
      v: SL.SAVE_VERSION,
      savedAt: Date.now(),
      state: JSON.parse(JSON.stringify(S)),
      world: {
        mapIndex: S.mapIndex,
        x: P.x,
        y: P.y,
        interior: S.interior,
        ownedCars: owned,
        searched: S.searched
      }
    };
  };

  SL.applySave = function (d) {
    if (!d) return false;
    var src = d.state || d.S;
    if (!src) return false;
    var fresh = SL.freshState(src.ch || SL.CH[0]);
    Object.keys(fresh).forEach(function (k) {
      if (src[k] !== undefined) fresh[k] = src[k];
    });
    if (!fresh.stash) fresh.stash = { weed: 0, pills: 0, coke: 0, lsd: 0, meth: 0 };
    SL.DR_KEYS.forEach(function (k) { if (fresh.stash[k] == null) fresh.stash[k] = 0; });
    if (!fresh.st) fresh.st = { vit: 0, tgh: 0, lck: 0, hus: 0, sta: 0 };
    if (!fresh.f) fresh.f = {};
    if (!fresh.rel) fresh.rel = {};
    if (!fresh.bankTx) fresh.bankTx = [];
    if (!fresh.ammo) fresh.ammo = [0, 0, 0, 0, 0];
    if (!fresh.mag) fresh.mag = [0, 0, 0, 0, 0];
    if (!fresh.shift) fresh.shift = SL.freshShift();
    if (!fresh.drug) fresh.drug = SL.freshDrugState();
    if (!fresh.bag) fresh.bag = { ramen: 0, food: 0, steak: 0, feast: 0, bandage: 0 };
    if (!fresh.ownedCars) fresh.ownedCars = [];
    if (!fresh.searched) fresh.searched = {};
    fresh.over = 0;
    SL.state = fresh;
    var w = d.world || {};
    SL.state.mapIndex = w.mapIndex != null ? w.mapIndex : (d.mi || 0);
    SL.world.loadMap(SL.state.mapIndex);
    SL.world.cars = Array.from({ length: 16 }, SL.world.mkCar);
    SL.world.mapCars = {};
    (w.ownedCars || d.o || []).forEach(function (c) {
      var car = { x: c.x, y: c.y, a: c.a, v: 0, col: c.col, owned: 1 };
      if (c.m === SL.state.mapIndex) SL.world.cars.push(car);
      else (SL.world.mapCars[c.m] = SL.world.mapCars[c.m] || []).push(car);
    });
    SL.world.peds = Array.from({ length: 60 }, SL.world.mkPed);
    SL.world.cops = [];
    SL.world.rivals = [];
    SL.world.player.x = w.x != null ? w.x : (d.x || 200);
    SL.world.player.y = w.y != null ? w.y : (d.y || 200);
    SL.world.player.car = null;
    SL.world.mode = "city";
    SL.state.interior = null;
    if (w.interior && w.interior.k) {
      var b = SL.world.buildings.find(function (x) { return x.k === w.interior.k && (!w.interior.nm || x.nm === w.interior.nm); });
      if (b) SL.world.enterInterior(b, true);
    }
    SL.session.started = 1;
    document.body.classList.add("playing");
    SL.drugs.syncFromState();
    return true;
  };

  SL.saveGame = function (silent) {
    try {
      var payload = SL.serialize();
      localStorage.setItem(SL.slotKey(SL.session.slot), JSON.stringify(payload));
      localStorage.setItem(SL.AUTOSAVE_KEY, JSON.stringify(payload));
      if (!silent) SL.say("Saved to slot " + SL.session.slot + ".");
      return true;
    } catch (e) {
      if (!silent) SL.say("Save failed.");
      return false;
    }
  };

  SL.loadGame = function (n) {
    var d = SL.readSlot(n);
    if (!d) return false;
    SL.session.slot = n;
    return SL.applySave(d);
  };

  SL.deleteSlot = function (n) {
    try { localStorage.removeItem(SL.slotKey(n)); } catch (e) {}
  };

  SL.exportSave = function () {
    return JSON.stringify(SL.serialize(), null, 2);
  };
})(window.SL = window.SL || {});
