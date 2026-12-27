/* Struggle Lyfe — keyboard, mouse, touch joystick, HTML5 Gamepad */
(function (SL) {
  "use strict";

  var input = SL.input = {
    keys: {},
    moveX: 0,
    moveY: 0,
    aimX: 0,
    aimY: 0,
    aimOn: false,
    fire: false,
    use: false,
    jump: false,
    touch: false,
    pad: false,
    joy: { on: false, x: 0, y: 0, id: null },
    mouse: { x: 0, y: 0, down: false }
  };

  function keyName(e) {
    return e.key.length === 1 ? e.key.toLowerCase() : e.key;
  }

  input.bind = function () {
    window.addEventListener("keydown", function (e) {
      var k = keyName(e);
      input.keys[k] = 1;
      if (k === "ArrowUp" || k === "ArrowDown" || k === "ArrowLeft" || k === "ArrowRight" || k === " ") e.preventDefault();
      if (!SL.session.started) return;
      if (k === "e") SL.game.act();
      if (k === "Escape") SL.ui.togglePause();
      if (k === "t") SL.ui.openPhone();
      if (k === "i") SL.ui.openBag();
      if (k === "g") SL.drugs.quickUse();
      if (k === "m") SL.ui.toggleMap();
      if (k === "c") SL.ui.openStats();
      if (k === "p" || k === "r") SL.ui.openPeople();
      if (k === "F9") SL.game.triggerPants();
      if (k === " ") SL.game.jump();
    });
    window.addEventListener("keyup", function (e) {
      input.keys[keyName(e)] = 0;
    });

    var cv = document.getElementById("c");
    cv.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "touch") input.touch = true;
      input.mouse.x = e.clientX;
      input.mouse.y = e.clientY;
      input.mouse.down = true;
      input.aimOn = true;
      input.aimX = e.clientX;
      input.aimY = e.clientY;
      if (e.pointerType !== "touch") input.fire = true;
    });
    cv.addEventListener("pointermove", function (e) {
      input.mouse.x = e.clientX;
      input.mouse.y = e.clientY;
      input.aimX = e.clientX;
      input.aimY = e.clientY;
    });
    window.addEventListener("pointerup", function () {
      input.mouse.down = false;
      input.fire = false;
      input.aimOn = false;
    });

    var joy = document.getElementById("joy");
    var knob = document.getElementById("joy-knob");
    function joyPos(e) {
      var r = joy.getBoundingClientRect();
      var cx = r.left + r.width / 2;
      var cy = r.top + r.height / 2;
      var dx = e.clientX - cx;
      var dy = e.clientY - cy;
      var m = Math.hypot(dx, dy) || 1;
      var max = r.width * 0.38;
      var nx = dx / m * Math.min(m, max);
      var ny = dy / m * Math.min(m, max);
      knob.style.transform = "translate(" + nx + "px," + ny + "px)";
      input.joy.x = nx / max;
      input.joy.y = ny / max;
    }
    joy.addEventListener("pointerdown", function (e) {
      input.touch = true;
      input.joy.on = true;
      input.joy.id = e.pointerId;
      joy.setPointerCapture(e.pointerId);
      joyPos(e);
    });
    joy.addEventListener("pointermove", function (e) {
      if (input.joy.on && e.pointerId === input.joy.id) joyPos(e);
    });
    function joyEnd(e) {
      if (e.pointerId !== input.joy.id) return;
      input.joy.on = false;
      input.joy.x = 0;
      input.joy.y = 0;
      knob.style.transform = "translate(0,0)";
    }
    joy.addEventListener("pointerup", joyEnd);
    joy.addEventListener("pointercancel", joyEnd);

    document.querySelectorAll("[data-touch]").forEach(function (btn) {
      btn.addEventListener("pointerdown", function (e) {
        e.preventDefault();
        input.touch = true;
        var a = btn.getAttribute("data-touch");
        if (a === "use") SL.game.act();
        if (a === "fire") input.fire = true;
        if (a === "phone") SL.ui.openPhone();
        if (a === "map") SL.ui.toggleMap();
        if (a === "pause") SL.ui.togglePause();
        if (a === "bag") SL.ui.openBag();
        if (a === "jump") SL.game.jump();
      });
      btn.addEventListener("pointerup", function () {
        if (btn.getAttribute("data-touch") === "fire") input.fire = false;
      });
    });

    if ("ontouchstart" in window || navigator.maxTouchPoints > 0) {
      input.touch = true;
      document.body.classList.add("touch");
    }
  };

  input.poll = function () {
    var kx = (input.keys.d || input.keys.ArrowRight ? 1 : 0) - (input.keys.a || input.keys.ArrowLeft ? 1 : 0);
    var ky = (input.keys.s || input.keys.ArrowDown ? 1 : 0) - (input.keys.w || input.keys.ArrowUp ? 1 : 0);
    if (input.joy.on) { kx = input.joy.x; ky = input.joy.y; }

    var pads = navigator.getGamepads ? navigator.getGamepads() : [];
    var gp = null;
    for (var i = 0; i < pads.length; i++) if (pads[i]) { gp = pads[i]; break; }
    input.pad = !!gp;
    if (gp) {
      document.body.classList.add("gamepad");
      var ax = gp.axes[0] || 0;
      var ay = gp.axes[1] || 0;
      if (Math.hypot(ax, ay) > 0.18) { kx = ax; ky = ay; }
      var rx = gp.axes[2] || 0;
      var ry = gp.axes[3] || 0;
      if (Math.hypot(rx, ry) > 0.25) {
        input.aimOn = true;
        var P = SL.world.player;
        input.aimX = (P.x - SL.world.cam.x) + rx * 180;
        input.aimY = (P.y - SL.world.cam.y) + ry * 180;
      }
      var pressed = function (n) { return gp.buttons[n] && gp.buttons[n].pressed; };
      if (pressed(0) && !input._a) SL.game.jump();
      if (pressed(2) && !input._x) SL.game.act();
      if (pressed(1) && !input._b) SL.ui.back();
      if (pressed(9) && !input._st) SL.ui.togglePause();
      if (pressed(3) && !input._y) SL.ui.openPhone();
      if (pressed(12) && !input._du) SL.ui.openStats();
      if (pressed(13) && !input._dd) SL.ui.openBag();
      if (pressed(14) && !input._dl) SL.ui.openPeople();
      if (pressed(15) && !input._dr) SL.ui.toggleMap();
      if (pressed(7) || pressed(5)) input.fire = true;
      else if (!input.mouse.down) input.fire = false;
      input._a = pressed(0); input._x = pressed(2); input._b = pressed(1);
      input._st = pressed(9); input._y = pressed(3);
      input._du = pressed(12); input._dd = pressed(13); input._dl = pressed(14); input._dr = pressed(15);
    }

    input.moveX = kx;
    input.moveY = ky;
    input.use = !!(input.keys.e);
    if (input.keys[" "]) input.jump = true;
  };
})(window.SL = window.SL || {});
