/* Struggle Lyfe — playable Burger / Warehouse / Courier jobs (SLBankJobs.cpp) */
(function (SL) {
  "use strict";

  var jobs = SL.jobs = {};

  jobs.rankName = function (jobId, shifts) {
    if (jobId === "burger") {
      if (shifts >= 7) return "Manager";
      if (shifts >= 3) return "Shift Lead";
      return "Crew";
    }
    if (jobId === "ware") {
      if (shifts >= 7) return "Foreman";
      if (shifts >= 3) return "Lead";
      return "Loader";
    }
    if (shifts >= 7) return "Ace Courier";
    if (shifts >= 3) return "Express";
    return "Runner";
  };

  jobs.payMult = function (shifts) {
    if (shifts >= 7) return 1.45;
    if (shifts >= 3) return 1.2;
    return 1;
  };

  jobs.pay = function (amt, label) {
    var S = SL.state;
    amt = Math.round(amt);
    if (amt <= 0) return;
    S.jobEarnedTotal += amt;
    if (S.directDeposit) {
      S.bank += amt;
      SL.bank.logTx(label, amt);
    } else {
      S.cash += amt;
    }
  };

  jobs.now = function () { return performance.now() / 1000; };

  jobs.updateTarget = function () {
    var S = SL.state;
    var sh = S.shift;
    if (!sh.active) return;
    var room = SL.world.interior;
    if (sh.jobId === "burger" && room) {
      var grill = room.stations.find(function (s) { return s.id === "grill"; });
      var fryer = room.stations.find(function (s) { return s.id === "fryer"; });
      var serve = room.stations.find(function (s) { return s.id === "serve"; });
      var t = sh.step === 0 ? grill : sh.step === 1 ? fryer : serve;
      if (t) {
        sh.targetX = t.x + t.w / 2;
        sh.targetY = t.y + t.h / 2;
        sh.stationLabel = sh.step === 0 ? "Cook patty at Grill" : sh.step === 1 ? "Bag fries & burger at Fryer" : "Serve order at Counter";
      }
    } else if (sh.jobId === "ware" && room) {
      var cargo = room.stations.find(function (s) { return s.id === "cargo"; });
      var bay = room.stations.find(function (s) { return s.id === "bay"; });
      var t2 = sh.step === 0 ? cargo : bay;
      if (t2) {
        sh.targetX = t2.x + t2.w / 2;
        sh.targetY = t2.y + t2.h / 2;
        sh.stationLabel = sh.step === 0 ? "Pick up crate at Cargo Stack" : "Drop crate at Loading Bay";
      }
    } else if (sh.jobId === "courier") {
      var bi = sh.step === 0 ? sh.srcBld : sh.dstBld;
      var b = SL.world.buildings[bi];
      if (b) {
        sh.targetX = b.dx;
        sh.targetY = b.dy;
        sh.stationLabel = (sh.step === 0 ? "Pick up package at " : "Deliver package to ") + b.n;
      }
    }
  };

  jobs.start = function (jobId) {
    var S = SL.state;
    if (S.dirty) {
      SL.say(SL.DIRTY_LINE);
      if (SL.ui) SL.ui.banner("BOSS", SL.DIRTY_LINE);
      return false;
    }
    if (S.energy < 15) {
      SL.say("Too exhausted to clock in (need 15+ energy).");
      return false;
    }
    if (S.shift.active) jobs.clockOut(true);
    var now = jobs.now();
    S.shift = SL.freshShift();
    S.shift.active = true;
    S.shift.jobId = jobId;
    S.shift.startTime = now;
    S.shift.orderStart = now;
    if (jobId === "burger") {
      S.shift.goalCount = 4;
      jobs.updateTarget();
      SL.say("Clocked in as " + jobs.rankName("burger", S.burgerShifts) + "! Head behind the counter to the Grill (4 orders).");
    } else if (jobId === "ware") {
      S.shift.goalCount = 5;
      jobs.updateTarget();
      SL.say("Clocked in as " + jobs.rankName("ware", S.wareShifts) + "! Grab crates from the Cargo Stack -> Loading Bay (5 crates).");
    } else if (jobId === "courier") {
      if (SL.world.mode === "interior") {
        S.shift = SL.freshShift();
        SL.say("Start courier runs from the street.");
        return false;
      }
      var pool = [];
      SL.world.buildings.forEach(function (b, i) {
        if (SL.ENTERABLE[b.k] && b.k !== "home") pool.push(i);
      });
      if (pool.length < 2) {
        S.shift = SL.freshShift();
        SL.say("No courier routes available here.");
        return false;
      }
      var ia = SL.rn(0, pool.length - 1);
      var ib = SL.rn(0, pool.length - 2);
      if (ib >= ia) ib++;
      S.shift.srcBld = pool[ia];
      S.shift.dstBld = pool[ib];
      S.shift.goalCount = 1;
      jobs.updateTarget();
      SL.say("Courier gig: pick up at " + SL.world.buildings[S.shift.srcBld].n + ", deliver to " + SL.world.buildings[S.shift.dstBld].n + "!");
    } else {
      S.shift = SL.freshShift();
      return false;
    }
    if (SL.ui) SL.ui.closeAll();
    return true;
  };

  jobs.clockOut = function (silent) {
    var S = SL.state;
    if (!S.shift.active) return;
    var earned = S.shift.earnedSoFar;
    var done = S.shift.doneCount;
    var j = S.shift.jobId;
    S.shift = SL.freshShift();
    if (!silent) SL.say("Clocked out of " + j + " (" + done + " done, kept " + SL.money(earned) + " earned).");
  };

  jobs.nearStation = function () {
    var sh = SL.state.shift;
    if (!sh.active) return false;
    var P = SL.world.player;
    if (sh.jobId === "courier") {
      if (SL.world.mode !== "city") return false;
      return Math.hypot(P.x - sh.targetX, P.y - sh.targetY) < 78;
    }
    if (SL.world.mode !== "interior") return false;
    return Math.hypot(P.x - sh.targetX, P.y - sh.targetY) < 54;
  };

  jobs.interact = function () {
    var S = SL.state;
    var sh = S.shift;
    if (!sh.active || !jobs.nearStation()) return false;
    var now = jobs.now();
    var j = sh.jobId;

    if (j === "burger") {
      if (sh.step === 0) {
        sh.step = 1;
        jobs.updateTarget();
        SL.say("Patty sizzling — grab it at the Fryer / Prep!");
        return true;
      }
      if (sh.step === 1) {
        sh.step = 2;
        jobs.updateTarget();
        SL.say("Order bagged — serve it at the Counter!");
        return true;
      }
      var mult = jobs.payMult(S.burgerShifts);
      var elapsed = now - sh.orderStart;
      var tip = elapsed <= 15 ? SL.rn(5, 10) : SL.rn(1, 3);
      var pay = Math.round(18 * mult) + tip;
      sh.doneCount++;
      sh.earnedSoFar += pay;
      jobs.pay(pay, "Burger Joint order");
      SL.gxp(2);
      SL.say("Served order " + sh.doneCount + "/" + sh.goalCount + "! +" + SL.money(pay - tip) + " (+" + SL.money(tip) + " tip)");
      if (sh.doneCount >= sh.goalCount) {
        var oldRank = jobs.rankName("burger", S.burgerShifts);
        var bonus = Math.round(35 * mult);
        sh.earnedSoFar += bonus;
        jobs.pay(bonus, "Burger Joint shift bonus");
        var total = sh.earnedSoFar;
        S.burgerShifts++;
        var newRank = jobs.rankName("burger", S.burgerShifts);
        S.energy = SL.cl(S.energy - 8);
        S.fun = SL.cl(S.fun - 5);
        S.shift = SL.freshShift();
        SL.gxp(6);
        SL.pass(2);
        SL.say("Burger shift complete! Bonus +" + SL.money(bonus) + " (Total " + SL.money(total) + (S.directDeposit ? " -> Bank" : "") + ").");
        if (newRank !== oldRank) SL.say("PROMOTED at Burger Joint: " + newRank + "! Higher pay unlocked.");
        return true;
      }
      sh.step = 0;
      sh.orderStart = now;
      jobs.updateTarget();
      return true;
    }

    if (j === "ware") {
      if (sh.step === 0) {
        sh.step = 1;
        sh.carrying = true;
        jobs.updateTarget();
        SL.say("Picked up crate — haul it to the Loading Bay!");
        return true;
      }
      sh.carrying = false;
      var multW = jobs.payMult(S.wareShifts);
      var elapsedW = now - sh.orderStart;
      var tipW = elapsedW <= 12 ? SL.rn(4, 8) : 0;
      var payW = Math.round(20 * multW) + tipW;
      sh.doneCount++;
      sh.earnedSoFar += payW;
      jobs.pay(payW, "Warehouse crate");
      SL.gxp(2);
      SL.say("Loaded crate " + sh.doneCount + "/" + sh.goalCount + "! +" + SL.money(payW));
      if (sh.doneCount >= sh.goalCount) {
        var oldW = jobs.rankName("ware", S.wareShifts);
        var bonusW = Math.round(45 * multW);
        sh.earnedSoFar += bonusW;
        jobs.pay(bonusW, "Warehouse shift bonus");
        var totalW = sh.earnedSoFar;
        S.wareShifts++;
        var newW = jobs.rankName("ware", S.wareShifts);
        S.energy = SL.cl(S.energy - 12);
        S.hygiene = SL.cl(S.hygiene - 8);
        S.shift = SL.freshShift();
        SL.gxp(8);
        SL.pass(2);
        SL.say("Warehouse shift complete! Bonus +" + SL.money(bonusW) + " (Total " + SL.money(totalW) + (S.directDeposit ? " -> Bank" : "") + ").");
        if (newW !== oldW) SL.say("PROMOTED at Warehouse: " + newW + "! Higher pay unlocked.");
        return true;
      }
      sh.step = 0;
      sh.orderStart = now;
      jobs.updateTarget();
      return true;
    }

    if (j === "courier") {
      if (sh.step === 0) {
        sh.step = 1;
        sh.carrying = true;
        sh.orderStart = now;
        jobs.updateTarget();
        var dst = SL.world.buildings[sh.dstBld];
        SL.say("Picked up package! Deliver it to " + (dst ? dst.n : "drop-off") + ".");
        return true;
      }
      sh.carrying = false;
      var multC = jobs.payMult(S.courierDone);
      var elapsedC = now - sh.orderStart;
      var tipC = elapsedC <= 45 ? SL.rn(15, 35) : SL.rn(0, 10);
      var payC = Math.round(SL.rn(65, 95) * multC) + tipC;
      sh.doneCount = 1;
      sh.earnedSoFar += payC;
      jobs.pay(payC, "Courier delivery");
      S.courierDone++;
      S.energy = SL.cl(S.energy - 6);
      S.shift = SL.freshShift();
      SL.gxp(6);
      SL.pass(1);
      SL.say("Package delivered! +" + SL.money(payC) + (S.directDeposit ? " -> Bank" : "") + " (Courier runs: " + S.courierDone + ").");
      return true;
    }
    return false;
  };

  jobs.hudText = function () {
    var sh = SL.state.shift;
    if (!sh.active) return "";
    if (sh.jobId === "burger") {
      return "BURGER SHIFT  |  Order " + Math.min(sh.doneCount + 1, sh.goalCount) + "/" + sh.goalCount + "  |  Next: " + sh.stationLabel + " [E]  |  Earned " + SL.money(sh.earnedSoFar);
    }
    if (sh.jobId === "ware") {
      return "WAREHOUSE SHIFT  |  Crate " + Math.min(sh.doneCount + 1, sh.goalCount) + "/" + sh.goalCount + "  |  " + (sh.carrying ? "[CARRYING CRATE]  " : "") + "Next: " + sh.stationLabel + " [E]  |  Earned " + SL.money(sh.earnedSoFar);
    }
    return "COURIER RUN  |  " + (sh.carrying ? "[CARRYING PACKAGE]  " : "") + sh.stationLabel + " [E]";
  };

  jobs.menuItems = function (k) {
    var S = SL.state;
    var A = [];
    function add(l, d, ok, run) { A.push({ l: l, d: d, ok: ok, run: run }); }
    if (k === "burger") {
      var rk = jobs.rankName("burger", S.burgerShifts);
      var mult = jobs.payMult(S.burgerShifts);
      add("Burger Career: " + rk, "Shifts done: " + S.burgerShifts + "  |  Pay rate: " + Math.round(mult * 100) + "%", false, function () {});
      if (S.shift.active && S.shift.jobId === "burger") {
        add("Clock out early", "Done " + S.shift.doneCount + "/" + S.shift.goalCount + "  |  Keep " + SL.money(S.shift.earnedSoFar) + " earned", true, function () { jobs.clockOut(false); SL.ui.closeAll(); });
      } else {
        add("Clock in - Fry Cook", "Playable 4-order shift (~$" + Math.round(107 * mult) + " + tips, 2h, 15+ energy)", S.energy >= 15, function () { jobs.start("burger"); });
      }
      add("Quick shift (skip 8h)", "Auto ~$" + Math.round(82 * mult) + " - 30+ energy", S.energy >= 30, function () {
        if (S.dirty) { SL.say(SL.DIRTY_LINE); SL.ui.banner("BOSS", SL.DIRTY_LINE); return; }
        var pay = Math.round(SL.rn(70, 95) * mult);
        jobs.pay(pay, "Burger Joint quick shift");
        S.energy = SL.cl(S.energy - 10);
        S.fun = SL.cl(S.fun - 10);
        SL.pass(8);
        SL.say("Honest work: +" + SL.money(pay) + (S.directDeposit ? " -> Bank" : ""));
        SL.gxp(5);
      });
    } else if (k === "ware") {
      var rkW = jobs.rankName("ware", S.wareShifts);
      var multW = jobs.payMult(S.wareShifts);
      add("Warehouse Career: " + rkW, "Shifts done: " + S.wareShifts + "  |  Pay rate: " + Math.round(multW * 100) + "%", false, function () {});
      if (S.shift.active && S.shift.jobId === "ware") {
        add("Clock out early", "Done " + S.shift.doneCount + "/" + S.shift.goalCount + "  |  Keep " + SL.money(S.shift.earnedSoFar) + " earned", true, function () { jobs.clockOut(false); SL.ui.closeAll(); });
      } else {
        add("Clock in - Crate Loader", "Playable 5-crate shift (~$" + Math.round(145 * multW) + " + speed bonus, 2h, 15+ energy)", S.energy >= 15, function () { jobs.start("ware"); });
      }
      add("Quick shift (skip 6h)", "Auto ~$" + Math.round(110 * multW) + " - 40+ energy", S.energy >= 40, function () {
        if (S.dirty) { SL.say(SL.DIRTY_LINE); SL.ui.banner("BOSS", SL.DIRTY_LINE); return; }
        var pay = Math.round(SL.rn(95, 125) * multW);
        jobs.pay(pay, "Warehouse quick shift");
        S.energy = SL.cl(S.energy - 20);
        S.hygiene = SL.cl(S.hygiene - 15);
        SL.pass(6);
        SL.say("Warehouse shift: +" + SL.money(pay) + (S.directDeposit ? " -> Bank" : ""));
        SL.gxp(7);
      });
    }
    return A;
  };

  jobs.phoneItems = function () {
    var S = SL.state;
    var A = [];
    function add(l, d, ok, run) { A.push({ l: l, d: d, ok: ok, run: run }); }
    function go(k, title) { return function () { SL.ui.openMenu({ k: k, n: title, e: "" }); }; }
    if (S.shift.active) {
      add("Active: " + S.shift.jobId.toUpperCase() + " (" + S.shift.doneCount + "/" + S.shift.goalCount + ")", "Next: " + S.shift.stationLabel + "  |  Earned " + SL.money(S.shift.earnedSoFar), false, function () {});
      add("Clock out", "End current shift and keep earned pay", true, function () { jobs.clockOut(false); });
    } else {
      add("Take a Courier run", "Pick up & deliver across town ($65–$130 + tip)", S.energy >= 15 && SL.world.mode === "city", function () { jobs.start("courier"); });
    }
    function nextPromo(shifts) {
      if (shifts < 3) return (3 - shifts) + " more to +20%";
      if (shifts < 7) return (7 - shifts) + " more to +45%";
      return "MAX RANK (+45%)";
    }
    add("Burger Joint - " + jobs.rankName("burger", S.burgerShifts), S.burgerShifts + " shifts  |  " + nextPromo(S.burgerShifts), false, function () {});
    add("Warehouse - " + jobs.rankName("ware", S.wareShifts), S.wareShifts + " shifts  |  " + nextPromo(S.wareShifts), false, function () {});
    add("Street Courier - " + jobs.rankName("courier", S.courierDone), S.courierDone + " deliveries  |  " + nextPromo(S.courierDone), false, function () {});
    add("Lifetime job earnings", SL.money(S.jobEarnedTotal), false, function () {});
    add("Direct Deposit: " + (S.directDeposit ? "ON" : "OFF"), "Send job pay straight to Bank Checking", true, jobs === SL.jobs ? SL.bank.toggleDirectDeposit : function () {});
    add("< Back", "", true, go("ph", "Phone"));
    return A;
  };
})(window.SL = window.SL || {});
