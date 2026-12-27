/* Struggle Lyfe — city maps, interiors, peds, cars, props */
(function (SL) {
  "use strict";

  var world = SL.world = {
    mode: "city",
    buildings: [],
    cars: [],
    peds: [],
    cops: [],
    rivals: [],
    props: [],
    bullets: [],
    mapCars: {},
    interior: null,
    player: { x: 200, y: 200, r: 14, car: null, aim: 0, fireCd: 0 },
    cam: { x: 0, y: 0 },
    near: null,
    holdUse: 0
  };

  world.hitBuilding = function (x, y, r) {
    for (var i = 0; i < world.buildings.length; i++) {
      var b = world.buildings[i];
      var cx = SL.cl(x, b.x, b.x + b.w);
      var cy = SL.cl(y, b.y, b.y + b.h);
      if ((x - cx) * (x - cx) + (y - cy) * (y - cy) < r * r) return true;
    }
    return false;
  };

  world.hitInterior = function (x, y, r) {
    var room = world.interior;
    if (!room) return false;
    if (x < 18 + r || y < 18 + r || x > room.w - 18 - r || y > room.h - 18 - r) return true;
    for (var i = 0; i < room.solids.length; i++) {
      var s = room.solids[i];
      var cx = SL.cl(x, s.x, s.x + s.w);
      var cy = SL.cl(y, s.y, s.y + s.h);
      if ((x - cx) * (x - cx) + (y - cy) * (y - cy) < r * r) return true;
    }
    return false;
  };

  world.genBuildings = function (m) {
    var T = SL.T;
    var BD = [];
    var off = (m * 7) % 20;
    var gk = SL.MAPS[m].g;
    var hn = 0;
    for (var i = 0; i < 20; i++) {
      var k = SL.SLOTS[(i + off) % 20];
      var bx = (i % 5) * 8 + 2.5;
      var by = ((i / 5) | 0) * 8 + 2.5;
      if (k === "row") {
        for (var j = 0; j < 3; j++) {
          var nm = SL.NM[(m * 17 + hn) % 40];
          BD.push({
            k: "npc", nm: nm, n: nm, e: ["🏠", "🏡", "🏘️"][hn % 3],
            c: SL.NPC_COLORS[hn % 5],
            x: (bx + j * 1.7) * T, y: by * T, w: 1.6 * T, h: 3 * T
          });
          hn++;
        }
      } else {
        var kk = k === "hq" ? gk : k;
        var bs = SL.INFO[kk];
        BD.push({
          k: kk, e: bs.e, n: k === "home" ? (m ? "Safehouse" : "Your Place") : bs.n,
          c: bs.c, mine: k === "home" && !m,
          x: bx * T, y: by * T, w: 5 * T, h: 4 * T
        });
      }
    }
    BD.forEach(function (b) {
      b.dx = b.x + b.w / 2;
      b.dy = b.y + b.h + T * 0.6;
    });
    var h = BD.find(function (b) { return b.mine; });
    if (h) h.e = SL.HOME_E[SL.state.ht] || "🏠";
    world.buildings = BD;
    return BD;
  };

  world.mkCar = function () {
    var T = SL.T;
    var h = Math.random() < 0.5;
    var r = SL.rn(0, 4);
    var c = SL.rn(0, 5);
    if (h) {
      return { x: SL.rn(100, SL.WW - 100), y: (r * 8 + 1) * T + SL.rr([-16, 16]), a: Math.random() < 0.5 ? 0 : Math.PI, v: 0, col: SL.rr(SL.CAR_COLORS) };
    }
    return { x: (c * 8 + 1) * T + SL.rr([-16, 16]), y: SL.rn(100, SL.WH - 100), a: Math.random() < 0.5 ? 1.57 : -1.57, v: 0, col: SL.rr(SL.CAR_COLORS) };
  };

  world.mkPed = function () {
    var x, y, guard = 0;
    do {
      x = SL.rn(60, SL.WW - 60);
      y = SL.rn(60, SL.WH - 60);
      guard++;
    } while (world.hitBuilding(x, y, 12) && guard < 40);
    return {
      x: x, y: y, a: Math.random() * 6.28, t: 0,
      nm: SL.NM[SL.rn(0, 39)], cash: SL.rn(15, 120),
      c: SL.rr(SL.SKIN), gone: 0, hp: 40, gang: null
    };
  };

  world.mkProps = function () {
    var props = [];
    var kinds = [
      { k: "dumpster", e: "🗑️", n: "Dumpster" },
      { k: "crate", e: "📦", n: "Loose crate" },
      { k: "bag", e: "🛍️", n: "Dropped bag" },
      { k: "news", e: "📰", n: "News stand" }
    ];
    for (var i = 0; i < 18; i++) {
      var x, y, g = 0;
      do {
        x = SL.rn(80, SL.WW - 80);
        y = SL.rn(80, SL.WH - 80);
        g++;
      } while (world.hitBuilding(x, y, 16) && g < 30);
      var kd = kinds[i % kinds.length];
      props.push({ id: SL.state.mapIndex + "-" + i, x: x, y: y, k: kd.k, e: kd.e, n: kd.n, looted: !!SL.state.searched[SL.state.mapIndex + "-" + i] });
    }
    world.props = props;
  };

  world.loadMap = function (m) {
    SL.state.mapIndex = m;
    world.genBuildings(m);
    world.mkProps();
    world.mode = "city";
    world.interior = null;
    SL.state.interior = null;
  };

  function furn(x, y, w, h, col, label, solid) {
    return { x: x, y: y, w: w, h: h, col: col, label: label, solid: solid !== false };
  }
  function st(id, x, y, w, h, label, action) {
    return { id: id, x: x, y: y, w: w, h: h, label: label, action: action };
  }

  world.buildInterior = function (b) {
    var k = b.k;
    var room = {
      k: k, n: b.n, e: b.e, mine: !!b.mine, nm: b.nm,
      w: 920, h: 620, floor: "#1a1d24", wall: "#0c0e12",
      solids: [], deco: [], stations: [],
      spawn: { x: 460, y: 540 },
      exit: { x: 420, y: 575, w: 80, h: 28 }
    };

    function addSolid(f) { room.deco.push(f); if (f.solid) room.solids.push(f); }
    function restroom() {
      addSolid(furn(40, 40, 110, 90, "#2a3340", "Restroom"));
      room.stations.push(st("restroom", 50, 50, 90, 70, "Restroom / shower", "clean"));
    }

    if (k === "home") {
      room.floor = "#2a2430";
      addSolid(furn(60, 80, 160, 90, "#4a3a55", SL.state.f.bed ? "Bed" : "Mattress"));
      room.stations.push(st("sleep", 70, 90, 140, 70, "Sleep", "sleep"));
      addSolid(furn(260, 70, 150, 80, "#3a4a3a", SL.state.f.kit ? "Kitchen" : "Hot plate"));
      room.stations.push(st("cook", 270, 80, 130, 60, "Cook", "cook"));
      addSolid(furn(450, 70, 90, 90, "#2a4a5a", "Shower"));
      room.stations.push(st("shower", 455, 75, 80, 80, "Shower (hold E)", "clean"));
      addSolid(furn(580, 80, 140, 70, "#333", SL.state.f.tv ? "Big TV" : "TV"));
      room.stations.push(st("tv", 590, 85, 120, 55, "Watch TV", "tv"));
      if (SL.state.f.gym) {
        addSolid(furn(60, 240, 140, 80, "#3a3a2a", "Home gym"));
        room.stations.push(st("gym", 70, 250, 120, 60, "Work out", "gym"));
      }
      if (SL.state.f.safe) addSolid(furn(760, 80, 80, 70, "#222", "Safe"));
      addSolid(furn(740, 240, 120, 80, "#3a3040", "Closet"));
      room.stations.push(st("build", 745, 250, 110, 60, "Build / furnish", "build"));
      room.stations.push(st("laylow", 300, 300, 140, 50, "Lay low", "laylow"));
    } else if (k === "store") {
      room.floor = "#1e2a22";
      addSolid(furn(80, 70, 220, 70, "#2f6a45", "Shelves"));
      addSolid(furn(340, 70, 220, 70, "#2f6a45", "Shelves"));
      addSolid(furn(600, 70, 220, 70, "#2f6a45", "Cooler"));
      addSolid(furn(300, 250, 280, 70, "#3f8f5b", "Checkout"));
      room.stations.push(st("shop", 310, 255, 260, 55, "Buy food / drinks", "store"));
      addSolid(furn(760, 250, 90, 110, "#1a3a55", "ATM"));
      room.stations.push(st("atm", 765, 255, 80, 100, "ATM", "atm"));
      restroom();
    } else if (k === "smoke") {
      room.floor = "#242818";
      addSolid(furn(80, 70, 300, 80, "#4a6a2a", "Product wall"));
      addSolid(furn(420, 70, 300, 80, "#4a6a2a", "Glass case"));
      addSolid(furn(280, 250, 320, 70, "#6b8f3f", "Counter"));
      room.stations.push(st("buy", 290, 255, 300, 55, "Buy product", "smoke"));
      restroom();
    } else if (k === "club") {
      room.floor = "#221428";
      addSolid(furn(80, 80, 180, 90, "#5a2a5a", "Booth"));
      addSolid(furn(300, 80, 180, 90, "#5a2a5a", "Booth"));
      addSolid(furn(520, 80, 180, 90, "#5a2a5a", "Booth"));
      addSolid(furn(200, 240, 480, 70, "#8f3f8f", "Bar"));
      room.stations.push(st("party", 220, 245, 440, 55, "Party", "club"));
      addSolid(furn(740, 220, 120, 160, "#3a1848", "DJ booth"));
      restroom();
    } else if (k === "gun") {
      room.floor = "#2a241c";
      addSolid(furn(70, 70, 240, 80, "#5a4030", "Rifle rack"));
      addSolid(furn(350, 70, 240, 80, "#5a4030", "Pistol case"));
      addSolid(furn(630, 70, 200, 80, "#5a4030", "Armor wall"));
      addSolid(furn(260, 250, 360, 70, "#8f6b3f", "Counter"));
      room.stations.push(st("guns", 270, 255, 340, 55, "Buy weapons / armor / ammo", "gun"));
      restroom();
    } else if (k === "lot") {
      room.floor = "#1c282c";
      addSolid(furn(80, 80, 200, 120, "#2a4a55", "Show car"));
      addSolid(furn(340, 80, 200, 120, "#2a4a55", "Show car"));
      addSolid(furn(600, 80, 200, 120, "#2a4a55", "Show car"));
      addSolid(furn(280, 280, 320, 70, "#3f7f8f", "Sales desk"));
      room.stations.push(st("buycar", 290, 285, 300, 55, "Buy / chop cars", "lot"));
    } else if (k === "bank") {
      room.floor = "#1c2228";
      addSolid(furn(80, 70, 200, 90, "#3a4a55", "Teller 1"));
      addSolid(furn(320, 70, 200, 90, "#3a4a55", "Teller 2"));
      addSolid(furn(560, 70, 200, 90, "#3a4a55", "Teller 3"));
      room.stations.push(st("teller", 90, 80, 180, 70, "Teller window", "teller"));
      room.stations.push(st("teller2", 330, 80, 180, 70, "Teller window", "teller"));
      addSolid(furn(80, 240, 90, 120, "#16324a", "ATM"));
      addSolid(furn(200, 240, 90, 120, "#16324a", "ATM"));
      room.stations.push(st("atm", 85, 250, 80, 100, "ATM kiosk", "atm"));
      room.stations.push(st("atm2", 205, 250, 80, 100, "ATM kiosk", "atm"));
      addSolid(furn(700, 220, 150, 160, "#2a3038", "Vault"));
      room.stations.push(st("rob", 710, 240, 130, 80, "Vault (rob)", "rob"));
      addSolid(furn(400, 260, 180, 60, "#4a5560", "Waiting bench"));
    } else if (k === "burger") {
      room.floor = "#2a1c14";
      addSolid(furn(80, 280, 140, 80, "#5a3020", "Booth"));
      addSolid(furn(250, 280, 140, 80, "#5a3020", "Booth"));
      addSolid(furn(80, 400, 140, 80, "#5a3020", "Booth"));
      addSolid(furn(250, 400, 140, 80, "#5a3020", "Booth"));
      addSolid(furn(80, 120, 160, 70, "#8a3a20", "Grill"));
      addSolid(furn(280, 120, 160, 70, "#8a4a20", "Fryer / Prep"));
      addSolid(furn(500, 210, 280, 70, "#b05f2f", "Service Counter"));
      room.stations.push(st("grill", 90, 125, 140, 55, "Grill", "job"));
      room.stations.push(st("fryer", 290, 125, 140, 55, "Fryer / Prep", "job"));
      room.stations.push(st("serve", 510, 215, 260, 55, "Service Counter", "job"));
      room.stations.push(st("clock", 760, 120, 110, 70, "Clock in / menu", "burger"));
      addSolid(furn(750, 110, 130, 90, "#6a3a20", "Time clock"));
      restroom();
    } else if (k === "ware") {
      room.floor = "#242018";
      addSolid(furn(80, 120, 220, 160, "#5a4a38", "Cargo Stack"));
      addSolid(furn(620, 120, 220, 160, "#4a4030", "Loading Bay"));
      room.stations.push(st("cargo", 100, 140, 180, 120, "Cargo Stack", "job"));
      room.stations.push(st("bay", 640, 140, 180, 120, "Loading Bay", "job"));
      addSolid(furn(360, 340, 180, 70, "#6f5f4f", "Foreman desk"));
      room.stations.push(st("clock", 370, 345, 160, 55, "Clock in / menu", "ware"));
      addSolid(furn(80, 320, 120, 80, "#3a3428", "Pallets"));
      addSolid(furn(720, 320, 120, 80, "#3a3428", "Pallets"));
    } else if (k === "clinic") {
      room.floor = "#2a1c20";
      addSolid(furn(80, 80, 180, 90, "#6a3040", "Exam bed"));
      addSolid(furn(300, 80, 180, 90, "#6a3040", "Exam bed"));
      addSolid(furn(540, 80, 180, 90, "#4a3040", "Supply"));
      addSolid(furn(280, 260, 320, 70, "#8f3f4f", "Front desk"));
      room.stations.push(st("med", 290, 265, 300, 55, "Clinic services", "clinic"));
      restroom();
    } else if (k === "police") {
      room.floor = "#1a2030";
      addSolid(furn(80, 80, 200, 90, "#2a3a60", "Front desk"));
      addSolid(furn(340, 80, 160, 90, "#243050", "Records"));
      addSolid(furn(560, 80, 260, 140, "#1a2848", "Holding"));
      room.stations.push(st("bribe", 90, 90, 180, 70, "Bribe desk", "police"));
    } else if (k === "vipers" || k === "kings" || k === "ghosts") {
      room.floor = "#1a221c";
      addSolid(furn(200, 80, 480, 90, "#2a3a2a", "War table"));
      addSolid(furn(80, 240, 140, 80, "#243024", "Couch"));
      addSolid(furn(680, 240, 140, 80, "#243024", "Couch"));
      room.stations.push(st("gang", 220, 90, 440, 70, "Gang business", "gang"));
    } else if (k === "house") {
      room.floor = "#242820";
      addSolid(furn(80, 80, 160, 90, "#4a5040", "Bed"));
      addSolid(furn(300, 80, 140, 70, "#3a4030", "Dresser"));
      room.stations.push(st("burgle", 310, 90, 120, 50, "Search the place", "house"));
    }

    world.interior = room;
    return room;
  };

  world.enterInterior = function (b, silent) {
    if (world.player.car) {
      SL.say("Get out of the car to go inside.");
      return false;
    }
    if (SL.state.dirty && b.k !== "home" && b.k !== "npc") {
      SL.say(SL.DIRTY_LINE);
      if (SL.ui) SL.ui.banner("NOPE", SL.DIRTY_LINE);
      return false;
    }
    if (b.k === "npc") {
      SL.ui.openMenu(b);
      return true;
    }
    if (!SL.ENTERABLE[b.k] && b.k !== "home") {
      SL.ui.openMenu(b);
      return true;
    }
    world.buildInterior(b);
    world.mode = "interior";
    SL.state.interior = { k: b.k, n: b.n, mine: !!b.mine, nm: b.nm };
    world.player.x = world.interior.spawn.x;
    world.player.y = world.interior.spawn.y;
    world.player.car = null;
    if (SL.state.shift.active) SL.jobs.updateTarget();
    if (!silent) SL.say("Entered " + b.n + ".");
    return true;
  };

  world.exitInterior = function () {
    var info = SL.state.interior;
    var b = world.buildings.find(function (x) {
      return info && x.k === info.k && (!info.nm || x.nm === info.nm);
    }) || world.buildings.find(function (x) { return info && x.k === info.k; });
    world.mode = "city";
    world.interior = null;
    SL.state.interior = null;
    if (b) {
      world.player.x = b.dx;
      world.player.y = b.dy;
    }
    if (SL.state.shift.active) SL.jobs.updateTarget();
    SL.say("Back on the street.");
  };

  world.travel = function (d) {
    var S = SL.state;
    world.mapCars[S.mapIndex] = world.cars.filter(function (c) { return c !== world.player.car; });
    var nm = (S.mapIndex + d + 3) % 3;
    world.loadMap(nm);
    world.cars = world.mapCars[nm] || Array.from({ length: 16 }, world.mkCar);
    if (world.player.car) world.cars.push(world.player.car);
    world.peds = Array.from({ length: 60 }, world.mkPed);
    world.cops = [];
    world.rivals = [];
    world.player.x = d > 0 ? 60 : SL.WW - 60;
    if (world.player.car) world.player.car.x = world.player.x;
    SL.say("Entering " + SL.MAPS[nm].n + " · " + SL.GN[SL.MAPS[nm].g] + " turf." + (S.gang && S.gang !== SL.MAPS[nm].g ? " You're on rival turf!" : ""));
  };

  world.searchProp = function (p) {
    if (p.looted) {
      SL.say("Already picked clean.");
      return;
    }
    p.looted = true;
    SL.state.searched[p.id] = 1;
    var roll = Math.random();
    if (roll < 0.45) {
      var cash = SL.rn(4, 38);
      SL.state.cash += cash;
      SL.say("Found $" + cash + " in the " + p.n.toLowerCase() + ".");
    } else if (roll < 0.7) {
      SL.state.hunger = SL.cl(SL.state.hunger + 12);
      SL.say("Found a snack. Hunger +" + 12 + ".");
    } else if (roll < 0.85) {
      var dk = SL.rr(SL.DR_KEYS);
      if (SL.state.lvl >= SL.DR[dk].l) {
        SL.state.stash[dk]++;
        SL.say("Found 1 " + SL.DR[dk].n + ".");
        SL.addHeat(1);
      } else {
        SL.state.cash += 8;
        SL.say("Found $8.");
      }
    } else {
      SL.say("Nothing but trash.");
    }
    SL.gxp(1);
  };

  world.findNear = function () {
    var P = world.player;
    var near = null;
    var bd = 999;
    function consider(t, o, d, r) {
      if (d < r && d < bd) { bd = d; near = { t: t, o: o }; }
    }
    if (world.mode === "interior") {
      var room = world.interior;
      consider("exit", room.exit, Math.hypot(P.x - (room.exit.x + room.exit.w / 2), P.y - (room.exit.y + room.exit.h / 2)), 70);
      if (SL.state.shift.active && SL.jobs.nearStation()) {
        consider("job", SL.state.shift, 4, 90);
      }
      room.stations.forEach(function (s) {
        consider("st", s, Math.hypot(P.x - (s.x + s.w / 2), P.y - (s.y + s.h / 2)), 62);
      });
    } else {
      world.buildings.forEach(function (b) {
        consider("b", b, SL.ds(P, { x: b.dx, y: b.dy }), 74);
      });
      if (!P.car) {
        world.cars.forEach(function (c) { consider("car", c, SL.ds(P, c), 55); });
        world.peds.forEach(function (p) { if (!p.gone) consider("p", p, SL.ds(P, p), 45); });
        world.props.forEach(function (p) { consider("prop", p, SL.ds(P, p), 42); });
      }
      if (SL.state.shift.active && SL.state.shift.jobId === "courier" && SL.jobs.nearStation()) {
        consider("job", SL.state.shift, 8, 90);
      }
    }
    world.near = near;
    return near;
  };

  world.spawnWorld = function () {
    world.loadMap(SL.state.mapIndex || 0);
    var hm = world.buildings.find(function (b) { return b.mine; }) || world.buildings[0];
    world.player.x = hm.dx;
    world.player.y = hm.dy;
    world.player.car = null;
    world.cars = Array.from({ length: 16 }, world.mkCar);
    world.peds = Array.from({ length: 60 }, world.mkPed);
    world.cops = [];
    world.rivals = [];
    world.bullets = [];
    world.mapCars = {};
  };
})(window.SL = window.SL || {});
