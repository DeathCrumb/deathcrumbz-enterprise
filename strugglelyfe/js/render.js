/* Struggle Lyfe — canvas drawing, minimap, drug overlays */
(function (SL) {
  "use strict";

  var render = SL.render = {};

  function nightAlpha() {
    var h = SL.state.hour;
    if (h >= 7 && h < 18) return 0;
    if (h >= 18 && h < 21) return (h - 18) / 3 * 0.45;
    if (h >= 21 || h < 5) return 0.55;
    return (7 - h) / 2 * 0.45;
  }

  render.resize = function () {
    var cv = SL.session.cv;
    cv.width = window.innerWidth;
    cv.height = window.innerHeight;
  };

  render.draw = function () {
    var cv = SL.session.cv;
    var g = SL.session.g;
    var W = cv.width, H = cv.height;
    var view = SL.drugs.view;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = "#07080c";
    g.fillRect(0, 0, W, H);

    g.save();
    if (view.active) {
      g.translate(view.swayX * 2.2, view.swayY * 2.2);
      if (view.hue) g.filter = "hue-rotate(" + Math.round(view.hue * 180) + "deg) saturate(" + (1 + view.sat) + ")";
      else if (view.sat) g.filter = "saturate(" + (1 + view.sat) + ")";
    }

    if (SL.world.mode === "interior") render.interior(g, W, H);
    else render.city(g, W, H);

    g.restore();
    g.filter = "none";

    var na = nightAlpha();
    if (na > 0 && SL.world.mode === "city") {
      g.fillStyle = "rgba(4,8,22," + na + ")";
      g.fillRect(0, 0, W, H);
    }

    if (view.active) render.drugFx(g, W, H, view);
    if (SL.state.dirty) {
      g.fillStyle = "rgba(90,70,20,0.12)";
      g.fillRect(0, 0, W, H);
    }

    render.minimap(g, W, H);
    if (SL.session.fullMap) render.fullMap(g, W, H);
  };

  render.city = function (g, W, H) {
    var cam = SL.world.cam;
    var T = SL.T;
    g.save();
    g.translate(-cam.x, -cam.y);
    g.fillStyle = "#23262d";
    g.fillRect(0, 0, SL.WW, SL.WH);
    g.fillStyle = SL.MAPS[SL.state.mapIndex].c;
    for (var r = 0; r < 4; r++) for (var c = 0; c < 5; c++) g.fillRect((c * 8 + 2) * T, (r * 8 + 2) * T, 6 * T, 6 * T);
    g.strokeStyle = "#9a8a30";
    g.lineWidth = 3;
    g.setLineDash([30, 26]);
    g.beginPath();
    for (var rr = 0; rr < 5; rr++) { g.moveTo(0, (rr * 8 + 1) * T); g.lineTo(SL.WW, (rr * 8 + 1) * T); }
    for (var cc = 0; cc < 6; cc++) { g.moveTo((cc * 8 + 1) * T, 0); g.lineTo((cc * 8 + 1) * T, SL.WH); }
    g.stroke();
    g.setLineDash([]);

    SL.world.props.forEach(function (p) {
      g.globalAlpha = p.looted ? 0.35 : 1;
      g.font = "22px serif";
      g.textAlign = "center";
      g.fillText(p.e, p.x, p.y);
      g.globalAlpha = 1;
    });

    g.textAlign = "center";
    g.textBaseline = "middle";
    SL.world.buildings.forEach(function (b) {
      g.fillStyle = "#0006";
      g.fillRect(b.x + 6, b.y + 6, b.w, b.h);
      g.fillStyle = b.c;
      g.fillRect(b.x, b.y, b.w, b.h);
      g.fillStyle = "#0004";
      g.fillRect(b.x, b.y, b.w, 14);
      g.fillStyle = "#00ff66";
      g.fillRect(b.dx - 22, b.y + b.h - 5, 44, 8);
      g.font = (b.w > 200 ? "42px" : "26px") + " serif";
      g.fillText(b.e, b.x + b.w / 2, b.y + b.h / 2 - 6);
      g.font = (b.w > 200 ? "bold 15px" : "bold 11px") + " Outfit, system-ui";
      g.fillStyle = "#fff";
      g.fillText(b.n, b.x + b.w / 2, b.y + b.h - 22);
    });

    SL.world.cars.forEach(function (c) {
      g.save();
      g.translate(c.x, c.y);
      g.rotate(c.a);
      g.fillStyle = c.col;
      g.fillRect(-28, -15, 56, 30);
      g.fillStyle = "#bfe3ff";
      g.fillRect(4, -12, 12, 24);
      g.fillStyle = "#0008";
      g.fillRect(-28, -15, 6, 30);
      if (c.owned) {
        g.strokeStyle = "#00ff66";
        g.lineWidth = 3;
        g.strokeRect(-28, -15, 56, 30);
      }
      g.restore();
    });

    SL.world.peds.forEach(function (p) {
      if (p.gone) return;
      g.fillStyle = p.c;
      g.beginPath();
      g.arc(p.x, p.y, 9, 0, 7);
      g.fill();
    });
    SL.world.rivals.forEach(function (p) {
      g.fillStyle = "#c0392b";
      g.beginPath();
      g.arc(p.x, p.y, 10, 0, 7);
      g.fill();
      g.fillStyle = "#fff";
      g.font = "10px sans-serif";
      g.fillText("RIVAL", p.x, p.y - 16);
    });
    g.font = "28px serif";
    SL.world.cops.forEach(function (c) { g.fillText("🚔", c.x, c.y); });

    SL.world.bullets.forEach(function (b) {
      g.strokeStyle = b.col || "#00ff66";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(b.x, b.y);
      g.lineTo(b.x - b.vx * 2, b.y - b.vy * 2);
      g.stroke();
    });

    render.player(g);
    render.jobMarker(g);
    if (SL.world.near && SL.world.near.t === "b") {
      g.strokeStyle = "#00ff66";
      g.lineWidth = 3;
      g.beginPath();
      g.arc(SL.world.near.o.dx, SL.world.near.o.dy - T * 0.6 + 4, 24, 0, 7);
      g.stroke();
    }
    g.restore();
  };

  render.interior = function (g, W, H) {
    var room = SL.world.interior;
    var cam = SL.world.cam;
    g.save();
    g.translate(-cam.x, -cam.y);
    g.fillStyle = room.wall;
    g.fillRect(-40, -40, room.w + 80, room.h + 80);
    g.fillStyle = room.floor;
    g.fillRect(18, 18, room.w - 36, room.h - 36);
    g.strokeStyle = "#00ff6644";
    g.lineWidth = 3;
    g.strokeRect(18, 18, room.w - 36, room.h - 36);

    room.deco.forEach(function (f) {
      g.fillStyle = f.col;
      g.fillRect(f.x, f.y, f.w, f.h);
      g.fillStyle = "#fff";
      g.font = "bold 12px Outfit, system-ui";
      g.textAlign = "center";
      g.fillText(f.label, f.x + f.w / 2, f.y + f.h / 2);
    });

    var pulse = 0.55 + Math.sin(performance.now() / 180) * 0.35;
    room.stations.forEach(function (s) {
      var job = SL.state.shift.active && Math.hypot(s.x + s.w / 2 - SL.state.shift.targetX, s.y + s.h / 2 - SL.state.shift.targetY) < 8;
      g.strokeStyle = job ? "rgba(0,255,102," + pulse + ")" : "rgba(0,140,255,0.55)";
      g.lineWidth = job ? 4 : 2;
      g.strokeRect(s.x, s.y, s.w, s.h);
      if (job) {
        g.fillStyle = "rgba(0,255,102,0.12)";
        g.fillRect(s.x, s.y, s.w, s.h);
      }
    });

    g.fillStyle = "#00ff66";
    g.fillRect(room.exit.x, room.exit.y, room.exit.w, room.exit.h);
    g.fillStyle = "#041208";
    g.font = "bold 12px Outfit, system-ui";
    g.textAlign = "center";
    g.fillText("EXIT", room.exit.x + room.exit.w / 2, room.exit.y + 18);

    g.fillStyle = "#8fe6b0";
    g.font = "bold 16px Rajdhani, sans-serif";
    g.fillText(room.e + "  " + room.n, room.w / 2, 36);

    render.player(g);
    render.jobMarker(g);
    g.restore();
  };

  render.player = function (g) {
    var P = SL.world.player;
    var S = SL.state;
    if (P.car && SL.world.mode === "city") return;
    var tremble = S.dirty || S.pantsT > 0 ? Math.sin(performance.now() / 30) * 2.4 : 0;
    g.save();
    g.translate(P.x + tremble, P.y);
    g.fillStyle = S.ch.c;
    g.beginPath();
    g.arc(0, 0, P.r, 0, 7);
    g.fill();
    g.strokeStyle = S.dirty ? "#8a6a20" : "#fff";
    g.lineWidth = 2;
    g.stroke();
    g.font = "18px serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(S.dirty ? "💩" : S.ch.e, 0, 1);
    if (S.shift.carrying) {
      g.fillStyle = "#c4a46a";
      g.fillRect(-10, -28, 20, 14);
      g.strokeStyle = "#00ff66";
      g.strokeRect(-10, -28, 20, 14);
    }
    var gun = SL.WP[S.wpn];
    if (S.wpn > 0) {
      g.rotate(P.aim);
      g.fillStyle = gun.col;
      g.fillRect(10, -3, 18, 6);
    }
    g.restore();
  };

  render.jobMarker = function (g) {
    var sh = SL.state.shift;
    if (!sh.active) return;
    if (sh.jobId === "courier" && SL.world.mode !== "city") return;
    if (sh.jobId !== "courier" && SL.world.mode !== "interior") return;
    var pulse = 10 + Math.sin(performance.now() / 140) * 6;
    g.strokeStyle = "#00ff66";
    g.lineWidth = 3;
    g.beginPath();
    g.arc(sh.targetX, sh.targetY, 18 + pulse, 0, 7);
    g.stroke();
    g.fillStyle = "#00ff66";
    g.font = "bold 12px Outfit, system-ui";
    g.textAlign = "center";
    g.fillText(sh.stationLabel, sh.targetX, sh.targetY - 28);
  };

  render.drugFx = function (g, W, H, view) {
    if (view.gain[0] || view.gain[1] || view.gain[2]) {
      g.fillStyle = "rgba(" +
        Math.round(128 + view.gain[0] * 180) + "," +
        Math.round(128 + view.gain[1] * 180) + "," +
        Math.round(128 + view.gain[2] * 180) + ",0.16)";
      g.fillRect(0, 0, W, H);
    }
    if (view.vig > 0) {
      var grd = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.25, W / 2, H / 2, Math.max(W, H) * 0.72);
      grd.addColorStop(0, "rgba(0,0,0,0)");
      grd.addColorStop(1, "rgba(0,0,0," + view.vig + ")");
      g.fillStyle = grd;
      g.fillRect(0, 0, W, H);
    }
    if (view.tracers > 0.05) {
      g.strokeStyle = "rgba(255,80,220," + Math.min(0.45, view.tracers * 0.4) + ")";
      g.lineWidth = 2;
      for (var i = 0; i < 8; i++) {
        var y = ((performance.now() / 12) + i * 70) % H;
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(W, y + Math.sin(performance.now() / 200 + i) * 18);
        g.stroke();
      }
    }
    if (view.black > 0) {
      g.fillStyle = "rgba(0,0,0," + view.black + ")";
      g.fillRect(0, 0, W, H);
    }
  };

  render.minimap = function (g, W, H) {
    if (!SL.session.started || SL.world.mode !== "city") return;
    var touch = document.body.classList.contains("touch");
    var mw = touch ? 112 : 148, mh = touch ? 90 : 118;
    var x = W - mw - (touch ? 10 : 12);
    var y = H - mh - (touch ? 250 : 16);
    g.fillStyle = "rgba(0,0,0,0.62)";
    g.fillRect(x, y, mw, mh);
    g.strokeStyle = "#00ff66";
    g.strokeRect(x, y, mw, mh);
    var sx = mw / SL.WW, sy = mh / SL.WH;
    SL.world.buildings.forEach(function (b) {
      g.fillStyle = b.c;
      g.fillRect(x + b.x * sx, y + b.y * sy, Math.max(2, b.w * sx), Math.max(2, b.h * sy));
    });
    g.fillStyle = "#00ff66";
    g.fillRect(x + SL.world.player.x * sx - 2, y + SL.world.player.y * sy - 2, 4, 4);
    if (SL.state.shift.active && SL.state.shift.jobId === "courier") {
      g.fillStyle = "#008cff";
      g.fillRect(x + SL.state.shift.targetX * sx - 2, y + SL.state.shift.targetY * sy - 2, 5, 5);
    }
  };

  render.fullMap = function (g, W, H) {
    g.fillStyle = "rgba(0,0,0,0.82)";
    g.fillRect(0, 0, W, H);
    var pad = 40;
    var mw = W - pad * 2, mh = H - pad * 2;
    var sx = mw / SL.WW, sy = mh / SL.WH;
    g.fillStyle = "#1a1d24";
    g.fillRect(pad, pad, mw, mh);
    SL.world.buildings.forEach(function (b) {
      g.fillStyle = b.c;
      g.fillRect(pad + b.x * sx, pad + b.y * sy, b.w * sx, b.h * sy);
      g.fillStyle = "#fff";
      g.font = "11px Outfit, sans-serif";
      g.textAlign = "center";
      g.fillText(b.n, pad + (b.x + b.w / 2) * sx, pad + (b.y + b.h / 2) * sy);
    });
    g.fillStyle = "#00ff66";
    g.beginPath();
    g.arc(pad + SL.world.player.x * sx, pad + SL.world.player.y * sy, 6, 0, 7);
    g.fill();
    g.fillStyle = "#8fe6b0";
    g.font = "bold 18px Rajdhani, sans-serif";
    g.fillText(SL.MAPS[SL.state.mapIndex].n + "  ·  M to close", W / 2, 24);
  };
})(window.SL = window.SL || {});
