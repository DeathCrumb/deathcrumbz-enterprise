/* Struggle Lyfe — static tables ported from the original canvas game + SLData.h */
(function (SL) {
  "use strict";

  SL.T = 64;
  SL.WW = 42 * SL.T;
  SL.WH = 34 * SL.T;
  SL.GOAL = 250000;
  SL.SAVE_VERSION = 2;
  SL.SAVE_PREFIX = "strugglelyfe.slot.";
  SL.AUTOSAVE_KEY = "strugglelyfe.autosave";
  SL.DIRTY_LINE = "Get yo shitty ass outta here dookie boy!";

  SL.CH = [
    { n: "Dre", e: "😎", c: "#e0a030", spd: 3.4, risk: 0, heat: 1, dmg: 1, d: "Fast on foot" },
    { n: "Rosa", e: "😏", c: "#e0508a", spd: 3.0, risk: 6, heat: 1, dmg: 1, d: "Crimes are 6% less risky" },
    { n: "Big Mike", e: "😠", c: "#4a7fd0", spd: 2.7, risk: 0, heat: 1, dmg: 0.6, d: "Takes 40% less damage" },
    { n: "Jinx", e: "🥷", c: "#8a5fd0", spd: 3.0, risk: 0, heat: 0.65, dmg: 1, d: "Gains 35% less heat" }
  ];

  SL.WP = [
    { n: "Fists", r: 0, l: 0, p: 0, dmg: 12, rpm: 180, mag: 0, auto: false, range: 42, spread: 0, pellets: 1, ammo: 0, pack: 0, col: "#00ff66" },
    { n: "Pistol", r: 8, l: 1, p: 650, dmg: 22, rpm: 280, mag: 12, auto: false, range: 420, spread: 0.08, pellets: 1, ammo: 40, pack: 36, col: "#00ff66" },
    { n: "SMG", r: 14, l: 3, p: 1800, dmg: 14, rpm: 720, mag: 30, auto: true, range: 360, spread: 0.16, pellets: 1, ammo: 60, pack: 90, col: "#008cff" },
    { n: "Shotgun", r: 18, l: 5, p: 2600, dmg: 11, rpm: 70, mag: 6, auto: false, range: 220, spread: 0.38, pellets: 6, ammo: 70, pack: 24, col: "#00ff66" },
    { n: "Assault Rifle", r: 24, l: 8, p: 4800, dmg: 26, rpm: 540, mag: 30, auto: true, range: 520, spread: 0.07, pellets: 1, ammo: 90, pack: 90, col: "#008cff" }
  ];

  SL.ARM = [
    { n: "None", d: 0, l: 0, p: 0 },
    { n: "Leather Jacket", d: 0.15, l: 2, p: 120 },
    { n: "Kevlar Vest", d: 0.3, l: 4, p: 850 },
    { n: "Tactical Armor", d: 0.45, l: 7, p: 3200 }
  ];

  SL.FD = [
    { n: "Instant ramen", p: 3, h: 20, f: 0, l: 1 },
    { n: "Fast food", p: 9, h: 40, f: 0, l: 1 },
    { n: "Steak dinner", p: 38, h: 70, f: 10, l: 3 },
    { n: "Gourmet feast", p: 95, h: 100, f: 30, l: 6 }
  ];

  SL.MD = [
    { n: "Bandage", p: 15, h: 15, t: 1, l: 1, e: 0 },
    { n: "Patch up", p: 180, h: 40, t: 3, l: 1, e: 0 },
    { n: "Back-alley surgery", p: 650, h: 80, t: 5, l: 4, e: 0 },
    { n: "Stim shot (full heal + energy)", p: 1200, h: 100, t: 1, l: 7, e: 60 }
  ];

  SL.SD = [
    { k: "vit", n: "Vitality", d: "+10 max health" },
    { k: "tgh", n: "Toughness", d: "−2% damage taken" },
    { k: "lck", n: "Luck", d: "−2% crime failure chance" },
    { k: "hus", n: "Hustle", d: "+4% drug sell price, −3% buy price" },
    { k: "sta", n: "Stamina", d: "needs drain 4% slower" }
  ];

  SL.XP_NEED = [40, 40, 75, 130, 220, 330, 450, 580, 720, 880];
  SL.xpNeed = function (lvl) {
    return SL.XP_NEED[Math.max(1, Math.min(9, lvl | 0))];
  };

  SL.UL = {
    2: "Pills, Leather Jacket",
    3: "SMG, LSD, steak dinners",
    4: "Kevlar Vest, coke, surgery",
    5: "Shotgun",
    6: "Meth, gourmet feast",
    7: "Tactical Armor, stim shot",
    8: "Assault Rifle",
    10: "Max level, you run this city"
  };

  SL.DR = {
    weed: { n: "Weed", p: 10, l: 1 },
    pills: { n: "Pills", p: 25, l: 2 },
    lsd: { n: "LSD", p: 15, l: 3 },
    coke: { n: "Coke", p: 90, l: 4 },
    meth: { n: "Meth", p: 70, l: 6 }
  };
  SL.DR_KEYS = ["weed", "pills", "lsd", "coke", "meth"];

  SL.GN = { vipers: "Los Vipers", kings: "Eastside Kings", ghosts: "Ghost Syndicate" };
  SL.RK = ["Outsider", "Prospect", "Soldier", "Captain", "Boss"];

  SL.BD0 = [
    ["home", "🏠", "Your Place", "#5b6b8c"],
    ["store", "🏪", "Corner Store", "#3f8f5b"],
    ["smoke", "💨", "Smoke Shop", "#6b8f3f"],
    ["club", "🪩", "Club Neon", "#8f3f8f"],
    ["gun", "🔫", "Gun Shop", "#8f6b3f"],
    ["lot", "🚗", "Car Lot", "#3f7f8f"],
    ["vipers", "🐍", "Los Vipers HQ", "#2f8f4f"],
    ["kings", "👑", "Eastside Kings HQ", "#b08f1f"],
    ["ghosts", "👻", "Ghost Syndicate HQ", "#6f6f8f"],
    ["clinic", "🏥", "Clinic", "#8f3f4f"],
    ["bank", "🏦", "Bank", "#5f6f7f"],
    ["burger", "🍔", "Burger Joint", "#b05f2f"],
    ["ware", "📦", "Warehouse", "#6f5f4f"],
    ["police", "🚔", "Police Station", "#2f4f9f"],
    ["house", "🏡", "Suburb House", "#7f8f5f"]
  ].map(function (b) {
    return { k: b[0], e: b[1], n: b[2], c: b[3] };
  });

  SL.INFO = {};
  SL.BD0.forEach(function (b) { SL.INFO[b.k] = b; });

  SL.MAPS = [
    { n: "Viper Valley", g: "vipers", c: "#2e4a36" },
    { n: "Kings Row", g: "kings", c: "#4f4727" },
    { n: "Ghost Harbor", g: "ghosts", c: "#3b3b55" }
  ];

  SL.NM = ["Marcus", "Tasha", "Dre", "Lola", "Big Ray", "Nina", "Cruz", "Mei", "Jay", "Rosa", "Tony", "Keisha", "Omar", "Bree", "Vince", "Luz", "Kai", "Sade", "Hank", "Yuki", "Dante", "Pearl", "Rico", "Gwen", "Boone", "Ivy", "Sal", "Nova", "Cal", "Mona", "Tre", "Fay", "Gus", "Shay", "Otis", "Zara", "Lenny", "Cleo", "Abe", "Wren"];
  SL.SLOTS = ["home", "store", "smoke", "club", "gun", "lot", "hq", "clinic", "bank", "burger", "ware", "police", "row", "row", "row", "row", "row", "row", "row", "row"];

  SL.FU = [
    { k: "bed", n: "Bed", cost: 450, d: "Sleep 6h, full energy", tier: 0 },
    { k: "tv", n: "Big TV", cost: 600, d: "TV gives +45 fun", tier: 0 },
    { k: "kit", n: "Kitchen", cost: 1800, d: "Free cooking, +55 hunger", tier: 1 },
    { k: "safe", n: "Hidden safe", cost: 450, d: "Lose less stash when busted", tier: 1 },
    { k: "gym", n: "Home gym", cost: 1500, d: "Work out at home", tier: 2 },
    { k: "sec", n: "Security", cost: 1200, d: "Lay low removes more heat", tier: 2 }
  ];

  SL.HT = ["Studio", "Apartment", "House", "Mansion"];
  SL.HC = [2500, 30000, 200000];
  SL.RENT = [200, 350, 600, 1500];
  SL.HOME_E = ["🛖", "🏠", "🏡", "🏰"];
  SL.NPC_COLORS = ["#7a5b5b", "#5b7a6a", "#6a5b7a", "#7a6f5b", "#5b6f7a"];
  SL.CAR_COLORS = ["#c0392b", "#2980b9", "#8e44ad", "#16a085", "#7f8c8d", "#d35400"];
  SL.SKIN = ["#d9a066", "#8d5524", "#f1c27d", "#c68642"];

  SL.ENTERABLE = {
    home: 1, store: 1, smoke: 1, club: 1, gun: 1, lot: 1, bank: 1, burger: 1,
    ware: 1, clinic: 1, police: 1, vipers: 1, kings: 1, ghosts: 1, house: 1
  };

  SL.cl = function (v, a, b) {
    if (a == null) a = 0;
    if (b == null) b = 100;
    return Math.max(a, Math.min(b, v));
  };
  SL.rn = function (a, b) { return Math.floor(a + Math.random() * (b - a + 1)); };
  SL.ds = function (a, b) { return Math.hypot(a.x - b.x, a.y - b.y); };
  SL.rr = function (arr) { return arr[SL.rn(0, arr.length - 1)]; };
  SL.money = function (n) { return "$" + Math.round(n).toLocaleString(); };
  SL.lerp = function (a, b, t) { return a + (b - a) * t; };
})(window.SL = window.SL || {});
