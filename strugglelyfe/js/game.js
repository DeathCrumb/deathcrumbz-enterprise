/* Struggle Lyfe — main loop, movement, combat, pants accidents */
(function (SL) {
  "use strict";

  SL.session = {
    started: 0,
    paused: false,
    slot: 1,
    delArm: 0,
    fullMap: false,
    frame: 0,
    last: 0,
    hourAcc: 0,
    pantsAcc: 0,
    cv: null,
    g: null
  };

  var game = SL.game = {};

  game.jump = function () {
    if (!SL.session.started || SL.state.over || SL.ui.menuOpen) return;
    SL.world.player.jumpT = 0.18;
  };

  game.triggerPants = function () {
    var S = SL.state;
    if (!SL.session.started || S.over) return;
    S.pantsT = 2.4;
    S.dirty = true;
    S.hygiene = Math.min(S.hygiene, 8);
    SL.say("Oh no. Pants accident. You freeze, trembling...");
    SL.ui.banner("ACCIDENT", "You need a restroom or shower.");
  };

  game.clean = function () {
    var S = SL.state;
    S.dirty = false;
    S.hygiene = 100;
    S.pantsT = 0;
    SL.world.holdUse = 0;
    SL.say("You cleaned up. Dignity restored.");
  };

  game.act = function () {
    if (!SL.session.started || SL.state.over || SL.ui.menuOpen || SL.session.paused) return;
    if (SL.state.pantsT > 0) return;
    if (SL.state.shift.active && SL.jobs.nearStation() && SL.jobs.interact()) return;
    var near = SL.world.near;
    if (SL.world.mode === "interior") {
      if (near && near.t === "exit") { SL.world.exitInterior(); return; }
      if (near && near.t === "st") {
        game.useStation(near.o);
        return;
      }
      return;
    }
    if (near) {
      if (near.t === "b") {
        if (near.o.k === "npc") SL.ui.openMenu(near.o);
        else SL.world.enterInterior(near.o);
      } else if (near.t === "p") {
        if (SL.state.dirty) {
          SL.say(near.o.nm + " backs away. You smell like a crime scene.");
          return;
        }
        SL.ui.openMenu({ k: "ped", n: near.o.nm, e: "" }, near.o);
      } else if (near.t === "prop") {
        SL.world.searchProp(near.o);
      } else if (near.t === "car") {
        var c = near.o;
        if (!c.owned && !c.stolen) {
          c.stolen = 1;
          SL.addHeat(8);
          SL.say("You stole a car. Heat +8");
        }
        SL.world.player.car = c;
      }
    } else if (SL.world.player.car) {
      var car = SL.world.player.car;
      SL.world.player.car = null;
      SL.world.player.x = car.x + Math.cos(car.a + 1.57) * 46;
      SL.world.player.y = car.y + Math.sin(car.a + 1.57) * 46;
      car.v = 0;
      if (SL.world.hitBuilding(SL.world.player.x, SL.world.player.y, 14)) {
        SL.world.player.x = car.x;
        SL.world.player.y = car.y;
      }
    }
  };

  game.useStation = function (s) {
    var S = SL.state;
    if (s.action === "clean") {
      SL.world.holdUse = 0.01;
      SL.say("Hold E / Use to clean up.");
      return;
    }
    if (s.action === "job") {
      if (S.shift.active) SL.jobs.interact();
      else SL.say("Clock in at the desk first.");
      return;
    }
    if (s.action === "atm") { SL.ui.openMenu({ k: "bank_atm", n: "ATM", e: "🏧" }); return; }
    if (s.action === "teller") { SL.ui.openMenu({ k: "bank_teller", n: "First Street Bank", e: "🏦" }); return; }
    if (s.action === "rob") { SL.ui.openMenu({ k: "bank", n: "Bank", e: "🏦" }); return; }
    if (s.action === "burger") { SL.ui.openMenu({ k: "burger", n: "Burger Joint", e: "🍔" }); return; }
    if (s.action === "ware") { SL.ui.openMenu({ k: "ware", n: "Warehouse", e: "📦" }); return; }
    if (s.action === "store") { SL.ui.openMenu({ k: "store", n: "Corner Store", e: "🏪" }); return; }
    if (s.action === "smoke") { SL.ui.openMenu({ k: "smoke", n: "Smoke Shop", e: "💨" }); return; }
    if (s.action === "club") { SL.ui.openMenu({ k: "club", n: "Club Neon", e: "🪩" }); return; }
    if (s.action === "gun") { SL.ui.openMenu({ k: "gun", n: "Gun Shop", e: "🔫" }); return; }
    if (s.action === "lot") { SL.ui.openMenu({ k: "lot", n: "Car Lot", e: "🚗" }); return; }
    if (s.action === "clinic") { SL.ui.openMenu({ k: "clinic", n: "Clinic", e: "🏥" }); return; }
    if (s.action === "police") { SL.ui.openMenu({ k: "police", n: "Police Station", e: "🚔" }); return; }
    if (s.action === "gang") {
      var gk = SL.world.interior.k;
      SL.ui.openMenu({ k: gk, n: SL.GN[gk], e: "" });
      return;
    }
    if (s.action === "house") { SL.ui.openMenu({ k: "house", n: "Suburb House", e: "🏡" }); return; }
    if (s.action === "build") { SL.ui.openMenu({ k: "build", n: "Build Mode", e: "🛠️" }); return; }
    if (s.action === "sleep" || s.action === "cook" || s.action === "tv" || s.action === "gym" || s.action === "laylow") {
      SL.ui.openMenu({ k: "home_menu", n: SL.world.interior.n, e: "🏠", mine: SL.world.interior.mine });
    }
  };

  game.fire = function () {
    var S = SL.state;
    var P = SL.world.player;
    if (P.fireCd > 0 || P.car) return;
    var gun = SL.WP[S.wpn];
    if (S.wpn > 0) {
      if (S.mag[S.wpn] <= 0) {
        if (S.ammo[S.wpn] > 0) {
          var take = Math.min(gun.mag, S.ammo[S.wpn]);
          S.ammo[S.wpn] -= take;
          S.mag[S.wpn] = take;
          SL.say("Reloaded.");
        } else {
          SL.say("Out of ammo.");
          P.fireCd = 0.3;
          return;
        }
      }
      S.mag[S.wpn]--;
    }
    P.fireCd = 60 / gun.rpm;
    var pellets = gun.pellets || 1;
    for (var i = 0; i < pellets; i++) {
      var ang = P.aim + (Math.random() - 0.5) * gun.spread * 2;
      SL.world.bullets.push({
        x: P.x + Math.cos(ang) * 16,
        y: P.y + Math.sin(ang) * 16,
        vx: Math.cos(ang) * 14,
        vy: Math.sin(ang) * 14,
        life: gun.range / 14,
        dmg: gun.dmg,
        col: gun.col
      });
    }
    if (S.wpn > 0) SL.addHeat(0.4);
  };

  game.update = function (dt) {
    if (!SL.session.started || SL.state.over || SL.session.paused) return;
    var S = SL.state;
    var P = SL.world.player;
    var input = SL.input;
    SL.session.frame++;
    SL.drugs.step(dt);
    if (P.fireCd > 0) P.fireCd -= dt;
    if (P.jumpT > 0) P.jumpT -= dt;
    if (S.pantsT > 0) S.pantsT -= dt;

    SL.session.hourAcc += dt;
    if (SL.session.hourAcc >= 8) {
      SL.session.hourAcc = 0;
      SL.pass(1);
      var en = Object.keys(S.rel).filter(function (k) { return S.rel[k] < -40; });
      if (en.length && Math.random() < 0.12) {
        var n = en[SL.rn(0, en.length - 1)];
        SL.hurt(SL.rn(8, 20));
        SL.say(n + " jumped you!");
      }
      if (S.gang && Math.random() < (S.gang !== SL.MAPS[S.mapIndex].g ? 0.12 : 0.04)) {
        SL.hurt(SL.rn(10, 25));
        SL.say("Rival crew ambushed you!");
      }
    }

    SL.session.pantsAcc += dt;
    if (S.pantsCooldown > 0) S.pantsCooldown -= dt;
    if (!S.dirty && S.pantsCooldown <= 0 && SL.session.pantsAcc > 28 && Math.random() < 0.012) {
      SL.session.pantsAcc = 0;
      S.pantsCooldown = 90;
      game.triggerPants();
    }

    if (SL.world.mode === "city") game.updateCity(dt);
    else game.updateInterior(dt);

    if (input.fire && !SL.ui.menuOpen) game.fire();

    SL.world.bullets = SL.world.bullets.filter(function (b) {
      b.x += b.vx;
      b.y += b.vy;
      b.life -= 1;
      if (b.life <= 0) return false;
      var hit = false;
      function hurtList(list, heat) {
        list.forEach(function (p) {
          if (p.gone || hit) return;
          if (Math.hypot(p.x - b.x, p.y - b.y) < 14) {
            p.hp = (p.hp || 40) - b.dmg;
            hit = true;
            if (p.hp <= 0) {
              p.gone = 1;
              SL.addHeat(heat);
              S.rep += 0.4;
            }
          }
        });
      }
      if (SL.world.mode === "city") {
        hurtList(SL.world.peds, 12);
        hurtList(SL.world.rivals, 6);
        SL.world.cops.forEach(function (c) {
          if (!hit && Math.hypot(c.x - b.x, c.y - b.y) < 16) {
            c.hp = (c.hp || 70) - b.dmg;
            hit = true;
            SL.addHeat(8);
            if (c.hp <= 0) c.dead = 1;
          }
        });
        SL.world.cops = SL.world.cops.filter(function (c) { return !c.dead; });
      }
      return !hit;
    });

    var cv = SL.session.cv;
    if (SL.world.mode === "city") {
      SL.world.cam.x = SL.cl(P.x - cv.width / 2, 0, Math.max(0, SL.WW - cv.width));
      SL.world.cam.y = SL.cl(P.y - cv.height / 2, 0, Math.max(0, SL.WH - cv.height));
    } else {
      var room = SL.world.interior;
      var topPad = 118;
      SL.world.cam.x = SL.cl(P.x - cv.width / 2, 0, Math.max(0, room.w - cv.width));
      SL.world.cam.y = P.y - cv.height / 2 + 24;
      SL.world.cam.y = Math.max(-topPad, Math.min(SL.world.cam.y, Math.max(-topPad, room.h - cv.height + 20)));
    }

    SL.world.findNear();
    if (SL.input.keys.e && SL.world.near && SL.world.near.t === "st" && SL.world.near.o.action === "clean") {
      SL.world.holdUse += dt;
      if (SL.world.holdUse > 0.85) game.clean();
    } else if (!SL.input.keys.e) {
      SL.world.holdUse = 0;
    }

    if (SL.session.frame % 8 === 0) {
      SL.ui.hud();
      SL.ui.prompt();
    }
    SL.checkEnd();
  };

  game.updateCity = function (dt) {
    var S = SL.state;
    var P = SL.world.player;
    var input = SL.input;
    var scale = dt * 60;
    var frozen = S.pantsT > 0 || SL.drugs.view.black > 0.2;

    SL.world.peds.forEach(function (p) {
      if (p.gone) { Object.assign(p, SL.world.mkPed()); return; }
      if (S.dirty && SL.ds(p, P) < 90) {
        p.a = Math.atan2(p.y - P.y, p.x - P.x);
        p.s = 1.4;
      } else if (--p.t <= 0) {
        p.t = SL.rn(40, 160);
        p.a = Math.random() * 6.28;
        p.s = Math.random() < 0.3 ? 0 : 0.7;
      }
      var nx = p.x + Math.cos(p.a) * (p.s || 0.7) * scale;
      var ny = p.y + Math.sin(p.a) * (p.s || 0.7) * scale;
      if (SL.world.hitBuilding(nx, ny, 10) || nx < 20 || ny < 20 || nx > SL.WW - 20 || ny > SL.WH - 20) p.t = 0;
      else { p.x = nx; p.y = ny; }
    });

    if (!SL.ui.menuOpen && !frozen) {
      var kx = input.moveX, ky = input.moveY, pa = null;
      if (input.aimOn) {
        var dx = input.aimX - (P.x - SL.world.cam.x);
        var dy = input.aimY - (P.y - SL.world.cam.y);
        if (Math.hypot(dx, dy) > 18) {
          pa = Math.atan2(dy, dx);
          P.aim = pa;
        }
      } else if (kx || ky) {
        P.aim = Math.atan2(ky, kx);
      }
      if (!P.car) {
        var m = Math.hypot(kx, ky) || 1;
        var spd = S.ch.spd * (1 + (S.lvl - 1) * 0.02) * (S.energy < 15 ? 0.6 : 1) * SL.drugs.view.spd * scale;
        if (SL.drugs.view.weave) kx += Math.sin(performance.now() / 180) * 0.15;
        var nx = P.x + kx / m * spd * (kx || ky ? 1 : 0);
        var ny = P.y + ky / m * spd * (kx || ky ? 1 : 0);
        if (!SL.world.hitBuilding(nx, P.y, P.r)) P.x = nx;
        if (!SL.world.hitBuilding(P.x, ny, P.r)) P.y = ny;
      } else {
        var id = P.car;
        var acc = 0, st = 0;
        if (pa != null && (input.mouse.down || input.pad)) {
          var d = pa - id.a;
          d = Math.atan2(Math.sin(d), Math.cos(d));
          st = SL.cl(d * 2, -1, 1);
          acc = Math.abs(d) < 1.9 ? 0.22 : -0.1;
        } else {
          acc = ky < -0.2 ? 0.22 : ky > 0.2 ? -0.14 : 0;
          st = kx;
        }
        id.v = SL.cl((id.v + acc * scale) * Math.pow(0.985, scale), -3, 7.5);
        if (Math.abs(id.v) > 0.3) id.a += st * 0.05 * Math.sign(id.v) * (0.3 + Math.abs(id.v) / 7.5) * scale;
        var cx = id.x + Math.cos(id.a) * id.v * scale;
        var cy = id.y + Math.sin(id.a) * id.v * scale;
        if (SL.world.hitBuilding(cx, cy, 24) || cy < 30 || cy > SL.WH - 30) id.v *= -0.3;
        else { id.x = cx; id.y = cy; }
        P.x = id.x;
        P.y = id.y;
        SL.world.peds.forEach(function (p) {
          if (!p.gone && Math.abs(id.v) > 3 && SL.ds(p, id) < 30) {
            p.gone = 1;
            SL.addHeat(15);
            S.rep += 0.5;
            SL.say("Hit and run! Heat rising.");
          }
        });
      }
    }

    if (P.x > SL.WW - 10) SL.world.travel(1);
    else if (P.x < 10) SL.world.travel(-1);
    P.y = SL.cl(P.y, 10, SL.WH - 10);
    if (P.car) P.car.y = P.y;

    var want = Math.min(4, Math.floor(S.heat / 20));
    if (SL.session.frame % 150 === 0 && SL.world.cops.length < want) {
      var a = Math.random() * 6.28;
      SL.world.cops.push({ x: SL.cl(P.x + Math.cos(a) * 520, 30, SL.WW - 30), y: SL.cl(P.y + Math.sin(a) * 520, 30, SL.WH - 30), hp: 70 });
      SL.say("Cops are after you!");
    }
    if (SL.world.cops.length > want && SL.session.frame % 60 === 0) SL.world.cops.pop();
    SL.world.cops.forEach(function (c) {
      var ang = Math.atan2(P.y - c.y, P.x - c.x);
      var sp = (P.car ? 5 : 2.4) * scale;
      var nx = c.x + Math.cos(ang) * sp;
      var ny = c.y + Math.sin(ang) * sp;
      if (!SL.world.hitBuilding(nx, c.y, 12)) c.x = nx;
      if (!SL.world.hitBuilding(c.x, ny, 12)) c.y = ny;
      if (SL.ds(c, P) < 28) SL.busted("caught by cops");
    });

    if (S.gang && S.gang !== SL.MAPS[S.mapIndex].g && SL.session.frame % 220 === 0 && SL.world.rivals.length < 3) {
      var rp = SL.world.mkPed();
      rp.gang = SL.MAPS[S.mapIndex].g;
      rp.hp = 50;
      SL.world.rivals.push(rp);
    }
    SL.world.rivals.forEach(function (r) {
      var ang = Math.atan2(P.y - r.y, P.x - r.x);
      var nx = r.x + Math.cos(ang) * 1.5 * scale;
      var ny = r.y + Math.sin(ang) * 1.5 * scale;
      if (!SL.world.hitBuilding(nx, ny, 10)) { r.x = nx; r.y = ny; }
      if (SL.ds(r, P) < 22 && SL.session.frame % 40 === 0) SL.hurt(6);
    });
    SL.world.rivals = SL.world.rivals.filter(function (r) { return !r.gone; });
  };

  game.updateInterior = function (dt) {
    var S = SL.state;
    var P = SL.world.player;
    var input = SL.input;
    var scale = dt * 60;
    if (SL.ui.menuOpen || S.pantsT > 0 || SL.drugs.view.black > 0.2) return;
    var kx = input.moveX, ky = input.moveY;
    if (kx || ky) P.aim = Math.atan2(ky, kx);
    if (input.aimOn) {
      var dx = input.aimX - (P.x - SL.world.cam.x);
      var dy = input.aimY - (P.y - SL.world.cam.y);
      if (Math.hypot(dx, dy) > 18) P.aim = Math.atan2(dy, dx);
    }
    var m = Math.hypot(kx, ky) || 1;
    var spd = S.ch.spd * (S.shift.carrying ? 0.78 : 1) * SL.drugs.view.spd * scale;
    var nx = P.x + kx / m * spd * (kx || ky ? 1 : 0);
    var ny = P.y + ky / m * spd * (kx || ky ? 1 : 0);
    if (!SL.world.hitInterior(nx, P.y, P.r)) P.x = nx;
    if (!SL.world.hitInterior(P.x, ny, P.r)) P.y = ny;
  };

  game.loop = function (ts) {
    if (!SL.session.last) SL.session.last = ts;
    var dt = Math.min(0.05, (ts - SL.session.last) / 1000);
    SL.session.last = ts;
    SL.input.poll();
    game.update(dt);
    SL.render.draw();
    requestAnimationFrame(game.loop);
  };

  game.boot = function () {
    SL.session.cv = document.getElementById("c");
    SL.session.g = SL.session.cv.getContext("2d");
    SL.render.resize();
    window.addEventListener("resize", SL.render.resize);
    SL.input.bind();
    SL.ui.bind();
    SL.ui.renderLog();
    SL.world.spawnWorld();
    requestAnimationFrame(game.loop);
  };

  window.SLDebug = {
    startNew: function (slot, ch) {
      SL.session.slot = slot || 1;
      SL.state = SL.freshState(SL.CH[ch || 0]);
      SL.world.spawnWorld();
      SL.session.started = 1;
      document.body.classList.add("playing");
      document.getElementById("slots").style.display = "none";
      document.getElementById("pick").style.display = "none";
      SL.ui.hud();
    },
    enter: function (kind) {
      var b = SL.world.buildings.find(function (x) { return x.k === kind; });
      if (!b) return false;
      SL.world.player.x = b.dx;
      SL.world.player.y = b.dy;
      return SL.world.enterInterior(b);
    },
    openPhone: function (app) {
      SL.ui.openPhone();
      if (app === "bank") SL.ui.openMenu({ k: "ph_bank", n: "Bank", e: "🏦" });
      if (app === "jobs") SL.ui.openMenu({ k: "ph_jobs", n: "Jobs", e: "💼" });
    },
    deposit: function (n) { return SL.bank.deposit(n); },
    withdraw: function (n) { return SL.bank.withdraw(n); },
    toSavings: function (n) { return SL.bank.toSavings(n); },
    clockIn: function (job) { return SL.jobs.start(job); },
    jobStep: function () {
      var sh = SL.state.shift;
      if (!sh.active) return false;
      SL.world.player.x = sh.targetX;
      SL.world.player.y = sh.targetY;
      return SL.jobs.interact();
    },
    useDrug: function (k) {
      if ((SL.state.stash[k] || 0) <= 0) SL.state.stash[k] = 1;
      if (SL.state.lvl < SL.DR[k].l) SL.state.lvl = SL.DR[k].l;
      return SL.drugs.use(k);
    },
    save: function () { return SL.saveGame(false); },
    load: function (n) { return SL.loadGame(n || SL.session.slot); },
    pants: function () { game.triggerPants(); },
    state: function () { return SL.state; }
  };

  window.addEventListener("DOMContentLoaded", game.boot);
})(window.SL = window.SL || {});
