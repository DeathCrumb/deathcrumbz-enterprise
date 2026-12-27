/* Struggle Lyfe — HUD, menus, phone, bag, pause, save slots */
(function (SL) {
  "use strict";

  var ui = SL.ui = {
    menuOpen: false,
    menuKey: null,
    menuPed: null
  };

  function $(id) { return document.getElementById(id); }

  ui.banner = function (title, msg) {
    var el = $("banner");
    el.innerHTML = "<div>" + title + "</div><div>" + msg + "</div>";
    el.style.display = "block";
    clearTimeout(ui._bt);
    ui._bt = setTimeout(function () { el.style.display = "none"; }, 2800);
  };

  ui.renderLog = function () {
    $("log").innerHTML = SL.state.log.slice(0, 4).map(function (l) { return "<p>" + l + "</p>"; }).join("");
  };

  ui.hud = function () {
    var S = SL.state;
    var xpNeed = S.lvl >= 10 ? 1 : SL.xpNeed(S.lvl);
    var xpPct = S.lvl >= 10 ? 100 : (S.xp / xpNeed) * 100;
    $("top").innerHTML =
      "<span>📍 " + SL.MAPS[S.mapIndex].n + (SL.world.mode === "interior" && S.interior ? " · " + S.interior.n : "") + "</span>" +
      "<span>Day " + S.day + " " + String(S.hour).padStart(2, "0") + ":00</span>" +
      "<span class='cash'>Cash " + SL.money(S.cash) + "</span>" +
      "<span class='bank'>Bank " + SL.money(S.bank) + "</span>" +
      "<span>Lv " + S.lvl + "</span>" +
      "<span>⭐ " + Math.floor(S.rep) + "</span>" +
      "<span>🚓 " + Math.floor(S.heat) + "</span>" +
      "<span>" + (S.gang ? SL.GN[S.gang] + " · " + SL.RK[S.rank] : "No gang") + "</span>" +
      "<span>" + (S.wpn ? SL.WP[S.wpn].n + " " : "") + (S.arm ? SL.ARM[S.arm].n + " " : "") +
      "W" + S.stash.weed + " P" + S.stash.pills + " C" + S.stash.coke + " L" + S.stash.lsd + " M" + S.stash.meth + "</span>" +
      (S.dirty ? "<span style='color:#e0b040'>DIRTY</span>" : "");
    function bar(n, v, c, max) {
      var pct = max ? (v / max) * 100 : v;
      return "<div>" + n + "<div><i style='width:" + SL.cl(pct) + "%;background:" + c + "'></i></div></div>";
    }
    $("bars").innerHTML =
      bar("Health " + Math.round(S.health) + "/" + SL.mh(), S.health, "#ff4d5e", SL.mh()) +
      bar("Hunger", S.hunger, "#ffb020") +
      bar("Energy", S.energy, "#008cff") +
      bar("Hygiene", S.hygiene, "#00ff66") +
      bar("Fun", S.fun, "#c77dff") +
      bar("Heat", S.heat, "#ff7043") +
      "<div class='xp'>XP Lv " + S.lvl + (S.lvl >= 10 ? " MAX" : "  " + Math.floor(S.xp) + "/" + xpNeed) +
      "<div class='xpbar'><i style='width:" + SL.cl(xpPct) + "%;background:#ffd34d'></i></div></div>";
    var sh = $("shiftbar");
    if (S.shift.active) {
      sh.style.display = "block";
      sh.textContent = SL.jobs.hudText();
    } else sh.style.display = "none";
    var rows = SL.drugs.hudRows();
    var dh = $("drughud");
    if (rows.length) {
      dh.style.display = "block";
      dh.innerHTML = rows.map(function (r) {
        return r.name + (r.doses > 1 ? " x" + r.doses : "") + " · " + r.phase + " · " + Math.ceil(r.secs) + "s";
      }).join("  |  ");
    } else dh.style.display = "none";
    $("sb").textContent = "Stats (C)" + (S.pts ? " · " + S.pts + " pts!" : "");
  };

  ui.prompt = function () {
    var pb = $("prompt");
    var near = SL.world.near;
    if (!SL.session.started || SL.state.over || ui.menuOpen || SL.session.paused) {
      pb.style.display = "none";
      return;
    }
    var txt = "";
    if (near) {
      if (near.t === "b") txt = near.o.k === "npc" ? "Knock on " + near.o.n + "'s door" : "Enter " + near.o.n;
      else if (near.t === "car") txt = near.o.owned ? "Drive your car" : "Steal car";
      else if (near.t === "p") txt = "Talk / sell / mug";
      else if (near.t === "prop") txt = near.o.looted ? "Already searched" : "Search " + near.o.n;
      else if (near.t === "exit") txt = "Exit to street";
      else if (near.t === "st") txt = near.o.label;
      else if (near.t === "job") txt = SL.state.shift.stationLabel;
      if (SL.state.shift.active && SL.jobs.nearStation()) txt = SL.state.shift.stationLabel;
    else if (SL.state.shift.active && !txt) txt = "Next: " + SL.state.shift.stationLabel;
    } else if (SL.world.player.car) txt = "Exit car";
    if (txt) {
      pb.style.display = "block";
      pb.textContent = "E · " + txt;
    } else pb.style.display = "none";
  };

  ui.closeAll = function () {
    ui.menuOpen = false;
    ["menu", "phone", "bag", "pause", "fullmap"].forEach(function (id) {
      var el = $(id);
      if (el) el.style.display = "none";
    });
    SL.session.fullMap = false;
  };

  ui.back = function () {
    if ($("pause").style.display === "flex") { ui.togglePause(); return; }
    if (ui.menuOpen) { ui.closeAll(); return; }
    if (SL.world.mode === "interior") SL.world.exitInterior();
  };

  ui.openMenu = function (b, ped) {
    ui.menuOpen = true;
    ui.menuKey = b;
    ui.menuPed = ped || null;
    $("menu").style.display = "flex";
    $("mt").textContent = ped ? ped.nm : ((b.e || "") + " " + (b.n || b.k));
    $("ms").textContent = "";
    ui.refreshMenu();
  };

  ui.refreshMenu = function () {
    if (!ui.menuOpen) return;
    var A = ui.items(ui.menuKey, ui.menuPed);
    $("ml").innerHTML = A.map(function (x, i) {
      return "<button data-i='" + i + "' " + (x.ok ? "" : "disabled") + "><b>" + x.l + "</b><small>" + x.d + "</small></button>";
    }).join("");
    $("ml").onclick = function (e) {
      var el = e.target.closest("button");
      if (!el || el.disabled) return;
      A[+el.dataset.i].run();
      SL.checkEnd();
      if (ui.menuOpen) ui.refreshMenu();
      ui.hud();
    };
  };

  ui.items = function (b, ped) {
    var S = SL.state;
    var A = [];
    function a(l, d, ok, run) { A.push({ l: l, d: d, ok: ok, run: run }); }
    function refuse() {
      SL.say(SL.DIRTY_LINE);
      ui.banner("NOPE", SL.DIRTY_LINE);
    }

    if (ped) {
      a("Mug them", "Risk ~" + Math.round(SL.crimeRisk(22)) + "% · $" + ped.cash + "+", true, function () {
        SL.crime("Mugging", 22, ped.cash, ped.cash + 80, 15, 0, 1, function () { ped.gone = 1; });
        ui.closeAll();
      });
      SL.DR_KEYS.forEach(function (k) {
        a("Sell " + SL.DR[k].n + " (up to 10)", "Stash " + S.stash[k] + " · ~$" + Math.round(SL.DR[k].p * SL.mult(k) * 1.65) + " each", S.stash[k] > 0, function () {
          var n = Math.min(10, S.stash[k]);
          var t = 0;
          for (var i = 0; i < n; i++) t += Math.round(SL.DR[k].p * SL.mult(k) * SL.rn(140, 190) / 100 * (SL.ownTurf() ? 1.1 : 1) * (1 + S.st.hus * 0.04));
          S.stash[k] -= n;
          S.cash += t;
          SL.addHeat(1.2 * n);
          S.rep += n * 0.3;
          SL.gxp(n);
          SL.say("Sold " + n + " " + SL.DR[k].n.toLowerCase() + " for $" + t);
          if (Math.random() < 0.1 + S.heat / 200) SL.busted("undercover cop buyer");
          ui.closeAll();
        });
      });
      ui.soc(ped.nm, a);
      return A;
    }

    var k = b.k;
    if (k === "build") {
      a("Home tier: " + SL.HT[S.ht], S.ht < 3 ? "Upgrade to " + SL.HT[S.ht + 1] + " · " + SL.money(SL.HC[S.ht]) + " · rent $" + SL.RENT[S.ht + 1] + "/wk" : "Max tier", S.ht < 3 && S.cash >= SL.HC[S.ht], function () {
        S.cash -= SL.HC[S.ht];
        S.ht++;
        var home = SL.world.buildings.find(function (x) { return x.mine; });
        if (home) home.e = SL.HOME_E[S.ht];
        SL.say("Your place is now a " + SL.HT[S.ht] + "!");
        SL.gxp(15);
      });
      SL.FU.forEach(function (f) {
        a(f.n, S.f[f.k] ? "Owned" : S.ht < f.tier ? "Needs " + SL.HT[f.tier] + " tier" : f.d + " · $" + f.cost, !S.f[f.k] && S.cash >= f.cost && S.ht >= f.tier, function () {
          S.cash -= f.cost;
          S.f[f.k] = 1;
          SL.say("You installed: " + f.n);
          SL.gxp(5);
        });
      });
      a("< Back", "", true, function () { ui.openMenu({ k: "home_menu", n: "Your Place", e: "🏠" }); });
      return A;
    }
    if (k === "npc") {
      ui.soc(b.nm, a);
      var fr = (S.rel[b.nm] || 0) >= 40;
      a("Burgle their home", fr ? "Won't rob a friend" : "Risk ~" + Math.round(SL.crimeRisk(32)) + "% · $250–1,200", !fr, function () {
        SL.crime("Burglary", 32, 250, 1200, 20, 2, 2, function () {
          S.rel[b.nm] = (S.rel[b.nm] || 0) - 35;
          SL.say(b.nm + " will remember this.");
        });
      });
      return A;
    }
    if (k === "rels") {
      var ks = Object.keys(S.rel).sort(function (x, y) { return S.rel[y] - S.rel[x]; });
      if (!ks.length) a("No one yet", "Talk to people on the street or knock on doors", false, function () {});
      ks.forEach(function (n) { a(n, SL.relT(S.rel[n]) + " (" + Math.round(S.rel[n]) + ")", false, function () {}); });
      return A;
    }
    if (k === "stats") {
      a("Stat points available", S.pts + " · you earn 2 per level", false, function () {});
      SL.SD.forEach(function (s) {
        var v = S.st[s.k];
        a(s.n + " " + v + "/10", s.d + " per point", S.pts > 0 && v < 10, function () { S.pts--; S.st[s.k]++; });
      });
      a("Net worth", SL.money(SL.netWorth()) + " · Goal " + SL.money(SL.GOAL) + " (Cash+Bank+Savings)", false, function () {});
      return A;
    }
    if (k === "ph") {
      a("Bank", "Balances, transfers, loans, statement", true, function () { ui.openMenu({ k: "ph_bank", n: "Bank", e: "🏦" }); });
      a("Jobs", "Shifts, courier, ranks, direct deposit", true, function () { ui.openMenu({ k: "ph_jobs", n: "Jobs", e: "💼" }); });
      a("Bag / stash", "Use drugs, check product", true, function () { ui.openBag(); });
      a("People", "Relationships", true, function () { ui.openPeople(); });
      a("Stats", "Level, XP, attributes", true, function () { ui.openStats(); });
      return A;
    }
    if (k === "ph_bank" || k === "ph_bank_stmt" || k === "bank_teller" || k === "bank_atm" || k === "bank_stmt") {
      if (S.dirty && (k === "bank_teller" || k === "bank_atm")) { refuse(); return A; }
      return SL.bank.menuItems(k);
    }
    if (k === "ph_jobs") return SL.jobs.phoneItems();
    if (k === "bag") {
      SL.DR_KEYS.forEach(function (dk) {
        a("Use " + SL.DR[dk].n, "Stash " + S.stash[dk] + (S.lvl < SL.DR[dk].l ? " · locked Lv " + SL.DR[dk].l : ""), S.stash[dk] > 0 && S.lvl >= SL.DR[dk].l, function () { SL.drugs.use(dk); });
      });
      a("Instant ramen", "Have " + (S.bag.ramen || 0), (S.bag.ramen || 0) > 0, function () { S.bag.ramen--; S.hunger = SL.cl(S.hunger + 20); });
      a("Fast food", "Have " + (S.bag.food || 0), (S.bag.food || 0) > 0, function () { S.bag.food--; S.hunger = SL.cl(S.hunger + 40); });
      a("Bandage", "Have " + (S.bag.bandage || 0), (S.bag.bandage || 0) > 0, function () { S.bag.bandage--; S.health = Math.min(SL.mh(), S.health + 15); });
      return A;
    }

    if (S.dirty && ["store", "smoke", "club", "gun", "lot", "clinic", "burger", "ware", "police", "bank"].indexOf(k) >= 0) {
      refuse();
      a("Leave", "Clean up first", true, function () { ui.closeAll(); });
      return A;
    }

    if (k === "home" || k === "home_menu") {
      if (b.mine || (S.interior && S.interior.mine) || k === "home_menu") {
        a("Build Mode", "Furnish & upgrade your place", true, function () { ui.openMenu({ k: "build", n: "Build Mode", e: "🛠️" }); });
      }
      if (SL.friends().length) a("Host a hangout", "a friend comes over · 3h · +40 fun", true, function () {
        var fr = SL.friends();
        var n = fr[SL.rn(0, fr.length - 1)];
        S.rel[n] += 8;
        S.fun = SL.cl(S.fun + 40);
        SL.pass(3);
        SL.say("You hung out with " + n + " at your place.");
      });
      if (S.f.gym) a("Home gym", "2h · +10 health", S.energy >= 20, function () {
        S.health = SL.cl(S.health + 10, 0, SL.mh());
        S.energy = SL.cl(S.energy - 15);
        SL.pass(2);
        SL.gxp(3);
      });
      a("Cook", "$5 · +30 hunger · 1h", S.f.kit || S.cash >= 5, function () {
        if (!S.f.kit) S.cash -= 5;
        S.hunger = SL.cl(S.hunger + (S.f.kit ? 55 : 30));
        SL.pass(1);
      });
      a("Sleep", "8h · big energy", true, function () {
        S.energy = SL.cl(S.energy + (S.f.bed ? 95 : 85));
        SL.pass(S.f.bed ? 6 : 8);
        SL.say("You slept.");
      });
      a("Shower", "1h · clean up", true, function () {
        S.hygiene = 100;
        S.dirty = false;
        SL.pass(1);
        SL.say("You cleaned up.");
      });
      a("Watch TV", "2h · +25 fun", true, function () {
        S.fun = SL.cl(S.fun + (S.f.tv ? 45 : 25));
        SL.pass(2);
      });
      a("Lay low", "6h · −15 heat", true, function () {
        S.heat = SL.cl(S.heat - (S.f.sec ? 25 : 15));
        SL.pass(6);
        SL.say("You kept your head down.");
      });
    }
    if (k === "store") {
      SL.FD.forEach(function (f, i) {
        a(f.n, S.lvl >= f.l ? "$" + f.p + " · +" + f.h + " hunger" + (f.f ? " · +" + f.f + " fun" : "") : "Requires Level " + f.l, S.lvl >= f.l && S.cash >= f.p, function () {
          S.cash -= f.p;
          S.hunger = SL.cl(S.hunger + f.h);
          S.fun = SL.cl(S.fun + (f.f || 0));
          if (i === 0) S.bag.ramen = (S.bag.ramen || 0) + 1;
          if (i === 1) S.bag.food = (S.bag.food || 0) + 1;
          SL.pass(1);
        });
      });
      a("Energy drink", "$3 · +20 energy", S.cash >= 3, function () { S.cash -= 3; S.energy = SL.cl(S.energy + 20); });
      a("Rob the store", "Risk ~" + Math.round(SL.crimeRisk(28)) + "% · $150–600", true, function () { SL.crime("Store robbery", 28, 150, 600, 25, 1, 2); });
    }
    if (k === "smoke") {
      SL.DR_KEYS.forEach(function (d) {
        a((S.lvl >= SL.DR[d].l ? "" : "🔒 ") + "Buy " + SL.DR[d].n + " ×10", S.lvl >= SL.DR[d].l ? "$" + SL.buyP(d) + " each · stash " + S.stash[d] : "Requires Level " + SL.DR[d].l, S.lvl >= SL.DR[d].l && S.cash >= SL.buyP(d) * 10, function () {
          S.cash -= SL.buyP(d) * 10;
          S.stash[d] += 10;
          SL.addHeat(2);
          SL.pass(1);
          SL.say("Bought 10 " + SL.DR[d].n.toLowerCase());
        });
      });
    }
    if (k === "club") a("Party", "$60 · 4h · +45 fun, +rep", S.cash >= 60, function () {
      S.cash -= 60; S.fun = SL.cl(S.fun + 45); S.rep += 1; S.hygiene = SL.cl(S.hygiene - 15); SL.pass(4); SL.say("Wild night. People saw you out."); SL.gxp(3);
    });
    if (k === "gun") {
      SL.WP.forEach(function (w, i) {
        if (!i) return;
        var own = S.wpn >= i;
        a(w.n, own ? "Owned" : S.lvl >= w.l ? "$" + w.p + " · −" + w.r + "% crime risk" : "Requires Level " + w.l, !own && S.lvl >= w.l && S.cash >= w.p, function () {
          S.cash -= w.p; S.wpn = i; S.mag[i] = w.mag; S.ammo[i] += w.pack; SL.addHeat(5); SL.say("You bought a " + w.n + ".");
        });
      });
      SL.WP.forEach(function (w, i) {
        if (!i) return;
        a("Ammo · " + w.n, "$" + w.ammo + " · +" + w.pack, S.wpn >= i && S.cash >= w.ammo, function () {
          S.cash -= w.ammo; S.ammo[i] += w.pack; SL.say("Bought ammo for the " + w.n + ".");
        });
      });
      SL.ARM.forEach(function (r, i) {
        if (!i) return;
        var own = S.arm >= i;
        a(r.n, own ? "Owned" : S.lvl >= r.l ? "$" + r.p + " · −" + Math.round(r.d * 100) + "% damage" : "Requires Level " + r.l, !own && S.lvl >= r.l && S.cash >= r.p, function () {
          S.cash -= r.p; S.arm = i; SL.say("You bought a " + r.n + ".");
        });
      });
      a("Rob the shop", "Risk ~" + Math.round(SL.crimeRisk(40)) + "% · $800–3,500", S.wpn > 0, function () { SL.crime("Gun shop robbery", 40, 800, 3500, 35, 1, 4); });
    }
    if (k === "lot") {
      a("Buy a ride", "$4,500 · parked outside the lot", S.cash >= 4500, function () {
        S.cash -= 4500;
        var l = SL.world.buildings.find(function (bb) { return bb.k === "lot"; });
        SL.world.cars.push({ x: l.dx + 80, y: l.dy + 20, a: 0, v: 0, col: "#00ff66", owned: 1 });
        SL.say("New ride is parked outside the lot.");
      });
      if (SL.world.player.car && SL.world.player.car.stolen) a("Chop this stolen car", "$800–3,000 · more heat", true, function () {
        var v = SL.rn(800, 3000);
        S.cash += v;
        SL.addHeat(10);
        SL.world.cars = SL.world.cars.filter(function (c) { return c !== SL.world.player.car; });
        SL.world.player.car = null;
        SL.say("Chop shop paid $" + v);
        ui.closeAll();
      });
    }
    if (k === "clinic") {
      SL.MD.forEach(function (m) {
        a(m.n, S.lvl >= m.l ? "$" + m.p + " · +" + m.h + " health · " + m.t + "h" : "Requires Level " + m.l, S.lvl >= m.l && S.cash >= m.p, function () {
          S.cash -= m.p;
          S.health = SL.cl(S.health + m.h, 0, SL.mh());
          S.energy = SL.cl(S.energy + (m.e || 0));
          SL.pass(m.t);
        });
      });
      a("Buy bandage", "$15 · keep in bag", S.cash >= 15, function () { S.cash -= 15; S.bag.bandage = (S.bag.bandage || 0) + 1; });
    }
    if (k === "bank") {
      a("Teller window", "Deposit, withdraw, savings, loans", true, function () { ui.openMenu({ k: "bank_teller", n: "First Street Bank", e: "🏦" }); });
      a("ATM kiosk", "Cash & savings", true, function () { ui.openMenu({ k: "bank_atm", n: "ATM", e: "🏧" }); });
      a("Rob the bank", "Risk ~" + Math.round(SL.crimeRisk(55)) + "% · $6,000–20,000 · needs a gun", S.wpn > 0, function () { SL.crime("Bank robbery", 55, 6000, 20000, 50, 2, 10); });
    }
    if (k === "burger" || k === "ware") return SL.jobs.menuItems(k).concat(A);
    if (k === "police") a("Bribe a cop", "$750 · −30 heat", S.cash >= 750 && S.heat > 0, function () {
      S.cash -= 750; S.heat = SL.cl(S.heat - 30); SL.world.cops = []; SL.say("A badge looked the other way.");
    });
    if (k === "house") a("Burgle it", "Risk ~" + Math.round(SL.crimeRisk(35)) + "% · $300–1,500", true, function () { SL.crime("Burglary", 35, 300, 1500, 20, 2, 2); });
    if (SL.GN[k]) {
      if (!S.gang) a("Join " + SL.GN[k], "Needs 10 rep · 65% to survive initiation", S.rep >= 10, function () {
        SL.pass(4);
        if (Math.random() < 0.65) { S.gang = k; S.rank = 1; S.rep += 5; SL.say("You're in " + SL.GN[k] + ". 20% off drugs + weekly cut."); }
        else { SL.hurt(SL.rn(15, 30)); SL.say("The initiation beat-down was too much. Try again."); }
        ui.closeAll();
      });
      else if (S.gang !== k) a("Rival turf", "You run with " + SL.GN[S.gang], false, function () {});
      else {
        var nd = [0, 3, 8, 15][S.rank] || 99;
        var rq = [0, 15, 40, 90][S.rank] || 999;
        a("Run a gang job", "Risk ~" + Math.round(SL.crimeRisk(30)) + "% · $500–1,800 · earn rank", true, function () { SL.crime("Gang job", 30, 500, 1800, 15, 3, 4, function () { S.jobs++; }); });
        if (S.rank < 4) a("Ask for promotion", SL.RK[S.rank] + " → " + SL.RK[S.rank + 1] + " · jobs " + S.jobs + "/" + nd + " rep " + Math.floor(S.rep) + "/" + rq, S.jobs >= nd && S.rep >= rq, function () { S.rank++; SL.say("Promoted to " + SL.RK[S.rank] + "!"); });
        a("Start a turf war", "Soldier+ · $2,500–9,000 · risky", S.rank >= 2, function () { SL.crime("Turf war", 45, 2500, 9000, 35, 4, 10); });
        a("Leave the gang", "−15 rep, they won't like it", true, function () {
          S.gang = null; S.rank = 0; S.jobs = 0; S.rep = Math.max(0, S.rep - 15);
          if (Math.random() < 0.5) { SL.hurt(20); SL.say("They beat you on the way out."); }
          ui.closeAll();
        });
      }
    }
    return A;
  };

  ui.soc = function (nm, a) {
    var S = SL.state;
    function r() { return S.rel[nm] || 0; }
    function ch(v) { S.rel[nm] = SL.cl(r() + v, -100, 100); }
    a(nm, SL.relT(r()) + " (" + Math.round(r()) + ")", false, function () {});
    a("Chat", "1h · +3–8 rel · +5 fun", true, function () { ch(SL.rn(3, 8)); S.fun = SL.cl(S.fun + 5); SL.pass(1); SL.say("You chatted with " + nm + ". " + SL.relT(r())); });
    a("Give a gift", "$25 · +10 rel", S.cash >= 25, function () { S.cash -= 25; ch(10); SL.say(nm + " loved it."); });
    a("Tell a joke", "50/50 · +8 or −4 rel", true, function () { if (Math.random() < 0.5) { ch(8); SL.say(nm + " cracked up."); } else { ch(-4); SL.say(nm + " didn't laugh."); } SL.pass(1); });
    a("Hang out", "2h · needs Acquaintance · +20 fun", r() >= 10, function () { ch(8); S.fun = SL.cl(S.fun + 20); SL.pass(2); SL.say("You hung out with " + nm + "."); });
    a("Ask for a loan", "Friend+ · +$150, −5 rel", r() >= 40, function () { S.cash += 150; ch(-5); SL.say(nm + " lent you $150."); });
    a("Hide at their place", "Friend+ · 4h · −20 heat", r() >= 40, function () { S.heat = SL.cl(S.heat - 20); ch(2); SL.pass(4); SL.say("You hid out at " + nm + "'s."); });
    a("Insult", "−15 rel", true, function () { ch(-15); SL.say("You insulted " + nm + ". " + SL.relT(r())); });
    a("Fight", "Win: +rep +XP · lose: hurt · −30 rel", true, function () {
      ch(-30);
      if (Math.random() < 0.45 + S.lvl * 0.03 + (S.wpn ? 0.1 : 0)) { S.rep += 2; SL.gxp(12); SL.say("You beat " + nm + " down."); }
      else { SL.hurt(SL.rn(8, 22)); SL.say(nm + " beat you up."); }
      SL.pass(1);
      SL.checkEnd();
    });
  };

  ui.openPhone = function () {
    if (!SL.session.started || SL.state.over) return;
    ui.openMenu({ k: "ph", n: "Phone", e: "📱" });
  };
  ui.openBag = function () {
    if (!SL.session.started || SL.state.over) return;
    ui.openMenu({ k: "bag", n: "Bag", e: "🎒" });
  };
  ui.openStats = function () {
    if (!SL.session.started || SL.state.over) return;
    ui.openMenu({ k: "stats", n: "Character Stats", e: "📊" });
  };
  ui.openPeople = function () {
    if (!SL.session.started || SL.state.over) return;
    ui.openMenu({ k: "rels", n: "Relationships", e: "👥" });
  };
  ui.toggleMap = function () {
    if (!SL.session.started) return;
    SL.session.fullMap = !SL.session.fullMap;
  };
  ui.togglePause = function () {
    if (!SL.session.started) return;
    SL.session.paused = !SL.session.paused;
    $("pause").style.display = SL.session.paused ? "flex" : "none";
    if (SL.session.paused) SL.saveGame(true);
  };

  ui.slotsUI = function () {
    $("sl").innerHTML = [1, 2, 3].map(function (n) {
      var d = SL.readSlot(n);
      var st = d && (d.state || d.S);
      return "<div style='display:flex;gap:6px'><button style='flex:1' data-s='" + n + "'><b>Slot " + n + (st ? " · " + st.ch.e + " " + st.ch.n + " Lv " + st.lvl : " · New game") + "</b><small>" + (st ? "Day " + st.day + " · Cash " + SL.money(st.cash) + " · Bank " + SL.money(st.bank || 0) + " · " + SL.MAPS[d.world ? d.world.mapIndex : (d.mi || 0)].n : "Empty slot") + "</small></button>" + (st ? "<button data-d='" + n + "'>" + (SL.session.delArm === n ? "Sure?" : "Delete") + "</button>" : "") + "</div>";
    }).join("");
  };

  ui.bind = function () {
    $("mx").onclick = function () { ui.closeAll(); };
    $("prompt").onclick = function () { SL.game.act(); };
    $("sb").onclick = ui.openStats;
    $("pb").onclick = ui.openPeople;
    $("phb").onclick = ui.openPhone;
    $("bgb").onclick = ui.openBag;
    $("sv").onclick = function () { if (SL.session.started && !SL.state.over) SL.saveGame(false); };
    $("mapb").onclick = ui.toggleMap;
    $("pauseb").onclick = ui.togglePause;
    $("resume").onclick = function () { SL.session.paused = false; $("pause").style.display = "none"; };
    $("savepause").onclick = function () { SL.saveGame(false); };
    $("pantsbtn").onclick = function () { SL.game.triggerPants(); };
    $("chs").innerHTML = SL.CH.map(function (c, i) {
      return "<button data-i='" + i + "'><b>" + c.e + " " + c.n + "</b><small>" + c.d + "</small></button>";
    }).join("");
    $("chs").onclick = function (e) {
      var el = e.target.closest("button");
      if (!el) return;
      SL.state = SL.freshState(SL.CH[+el.dataset.i]);
      SL.world.spawnWorld();
      $("pick").style.display = "none";
      SL.session.started = 1;
      document.body.classList.add("playing");
      SL.saveGame(true);
      SL.say("Welcome to " + SL.MAPS[0].n + ". Stay hungry, stay paid.");
      ui.hud();
      ui.renderLog();
    };
    $("sl").onclick = function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.d) {
        var n = +b.dataset.d;
        if (SL.session.delArm === n) { SL.deleteSlot(n); SL.session.delArm = 0; }
        else SL.session.delArm = n;
        ui.slotsUI();
        return;
      }
      SL.session.slot = +b.dataset.s;
      var d = SL.readSlot(SL.session.slot);
      if (d && SL.applySave(d)) {
        $("slots").style.display = "none";
        document.body.classList.add("playing");
        SL.say("Welcome back.");
        ui.hud();
      } else {
        $("slots").style.display = "none";
        $("pick").style.display = "flex";
      }
    };
    ui.slotsUI();
  };
})(window.SL = window.SL || {});
