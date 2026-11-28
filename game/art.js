// Gobble Run art: every sprite is drawn with canvas shapes — no images, no assets.
// Original art for this game: a plump brown turkey, a red-faced farmer, the farmyard,
// the barn and the kitchen, all in one warm autumn palette.
(function () {
  "use strict";

  /** Draw a filled ellipse. */
  function ellipse(ctx, x, y, rx, ry, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  /** Draw a filled circle. */
  function circle(ctx, x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  /** Draw a filled rectangle with slightly rounded corners. */
  function roundRect(ctx, x, y, w, h, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    ctx.fill();
  }

  // ---------------------------------------------------------------- the turkey

  /**
   * The hero turkey, drawn facing right, about 56 wide and 62 tall, standing on
   * groundY. `run` is the run-cycle phase (0..1), `slide` ducks it low, `hidden`
   * draws it peeking out of a haystack instead.
   */
  function drawTurkey(ctx, x, groundY, run, slide, hidden, flash) {
    ctx.save();
    if (flash) ctx.globalAlpha = 0.45 + 0.35 * Math.sin(performance.now() / 60);
    if (hidden) {
      // Just the head and a few tail feathers poking out of the hay.
      circle(ctx, x - 6, groundY - 14, 9, "#8a5a2b");
      circle(ctx, x + 14, groundY - 10, 7, "#b5763a");
      circle(ctx, x - 18, groundY - 8, 6, "#c98d4a");
      ctx.restore();
      return;
    }
    var bob = Math.sin(run * Math.PI * 2) * 2;
    var legSwing = Math.sin(run * Math.PI * 2) * 7;
    // Tail feathers fanned behind.
    var tailColors = ["#c96a2e", "#e09b3f", "#a34d1f", "#d98a35", "#b85c26"];
    for (var i = 0; i < 5; i++) {
      ctx.save();
      ctx.translate(x - 16, groundY - 34 + bob);
      ctx.rotate(-0.9 + i * 0.45);
      ellipse(ctx, 0, -20, 6, 20, tailColors[i]);
      ctx.restore();
    }
    // Legs (two, alternating while running).
    ctx.strokeStyle = "#e8a33d";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x - 4, groundY - 14);
    ctx.lineTo(x - 4 + legSwing, groundY);
    ctx.moveTo(x + 6, groundY - 14);
    ctx.lineTo(x + 6 - legSwing, groundY);
    ctx.stroke();
    // Body: a plump brown oval, lower when sliding.
    if (slide) {
      ellipse(ctx, x, groundY - 16 + bob * 0.5, 26, 14, "#8a5a2b");
      ellipse(ctx, x + 2, groundY - 18 + bob * 0.5, 20, 10, "#a06a33");
    } else {
      ellipse(ctx, x, groundY - 30 + bob, 20, 24, "#8a5a2b");
      ellipse(ctx, x + 2, groundY - 28 + bob, 14, 18, "#a06a33");
    }
    // Wing.
    ellipse(ctx, x - 4, groundY - 30 + bob, 10, 15, "#6f4520");
    // Neck and head.
    var headY = slide ? groundY - 26 : groundY - 52 + bob;
    ctx.strokeStyle = "#c98d4a";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(x + 8, groundY - 40 + bob);
    ctx.lineTo(x + 14, headY + 6);
    ctx.stroke();
    circle(ctx, x + 15, headY, 10, "#d9a05b");
    // Beak, wattle and eye.
    ctx.fillStyle = "#e8a33d";
    ctx.beginPath();
    ctx.moveTo(x + 23, headY - 2);
    ctx.lineTo(x + 33, headY + 2);
    ctx.lineTo(x + 23, headY + 6);
    ctx.closePath();
    ctx.fill();
    ellipse(ctx, x + 20, headY + 8, 3, 6, "#c0392b");
    circle(ctx, x + 18, headY - 3, 2.2, "#1a1a1a");
    // Little red head crest.
    ellipse(ctx, x + 14, headY - 9, 4, 3, "#c0392b");
    ctx.restore();
  }

  // ---------------------------------------------------------------- the farmer

  /**
   * Farmer Jed, chasing from the left: straw hat, red shirt, blue overalls, angry
   * moustache. `run` is his run-cycle phase, `searching` makes him stop and look
   * around (when the turkey hides).
   */
  function drawFarmer(ctx, x, groundY, run, searching) {
    ctx.save();
    var bob = searching ? 0 : Math.abs(Math.sin(run * Math.PI * 2)) * 3;
    var legSwing = searching ? 0 : Math.sin(run * Math.PI * 2) * 9;
    // Legs: blue overalls.
    ctx.strokeStyle = "#2e4d8f";
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x - 5, groundY - 34);
    ctx.lineTo(x - 5 + legSwing, groundY);
    ctx.moveTo(x + 6, groundY - 34);
    ctx.lineTo(x + 6 - legSwing, groundY);
    ctx.stroke();
    // Body: red shirt, belly forward.
    ellipse(ctx, x, groundY - 48 - bob, 17, 20, "#b03a2e");
    // Overalls straps.
    ctx.strokeStyle = "#2e4d8f";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x - 9, groundY - 62 - bob);
    ctx.lineTo(x - 6, groundY - 44 - bob);
    ctx.moveTo(x + 9, groundY - 62 - bob);
    ctx.lineTo(x + 6, groundY - 44 - bob);
    ctx.stroke();
    // Arms pumping (or one hand shading his eyes while searching).
    ctx.strokeStyle = "#b03a2e";
    ctx.lineWidth = 6;
    ctx.beginPath();
    if (searching) {
      ctx.moveTo(x + 10, groundY - 56 - bob);
      ctx.lineTo(x + 22, groundY - 78 - bob);
      ctx.moveTo(x - 10, groundY - 56 - bob);
      ctx.lineTo(x - 18, groundY - 40 - bob);
    } else {
      ctx.moveTo(x + 10, groundY - 56 - bob);
      ctx.lineTo(x + 22 - legSwing, groundY - 44 - bob);
      ctx.moveTo(x - 10, groundY - 56 - bob);
      ctx.lineTo(x - 22 + legSwing, groundY - 44 - bob);
    }
    ctx.stroke();
    // Head.
    circle(ctx, x + 2, groundY - 76 - bob, 12, "#e8b98a");
    // Straw hat.
    ellipse(ctx, x + 2, groundY - 84 - bob, 17, 5, "#d9b64f");
    ellipse(ctx, x + 2, groundY - 89 - bob, 10, 7, "#c9a53f");
    // Moustache and angry brows.
    ctx.strokeStyle = "#5d3a1a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 4, groundY - 72 - bob);
    ctx.lineTo(x + 10, groundY - 72 - bob);
    ctx.moveTo(x - 2, groundY - 82 - bob);
    ctx.lineTo(x + 4, groundY - 80 - bob);
    ctx.moveTo(x + 8, groundY - 82 - bob);
    ctx.lineTo(x + 12, groundY - 80 - bob);
    ctx.stroke();
    circle(ctx, x + 6, groundY - 78 - bob, 1.8, "#1a1a1a");
    circle(ctx, x + 12, groundY - 78 - bob, 1.8, "#1a1a1a");
    ctx.restore();
  }

  // ---------------------------------------------------------------- obstacles

  /** The dreaded oven: a big black box with a glowing door and a chimney. */
  function drawOven(ctx, x, groundY, w, h) {
    roundRect(ctx, x, groundY - h, w, h, 6, "#2b2b30");
    roundRect(ctx, x + 6, groundY - h + 8, w - 12, h * 0.45, 4, "#3d3d44");
    // Glowing hot door window.
    ctx.fillStyle = "#ff7b1c";
    ctx.fillRect(x + w * 0.22, groundY - h * 0.62, w * 0.56, h * 0.22);
    ctx.fillStyle = "#ffc46b";
    ctx.fillRect(x + w * 0.3, groundY - h * 0.58, w * 0.4, h * 0.1);
    // Chimney with smoke puffs.
    ctx.fillStyle = "#1f1f24";
    ctx.fillRect(x + w * 0.62, groundY - h - 18, 12, 20);
    var t = performance.now() / 500;
    circle(ctx, x + w * 0.68 + Math.sin(t) * 3, groundY - h - 26, 5, "rgba(200,200,200,0.7)");
    circle(ctx, x + w * 0.68 + Math.sin(t + 1) * 4, groundY - h - 38, 7, "rgba(200,200,200,0.5)");
    // Control knobs.
    circle(ctx, x + w * 0.2, groundY - h + 16, 3, "#c0c0c0");
    circle(ctx, x + w * 0.32, groundY - h + 16, 3, "#c0c0c0");
  }

  /** A carving knife stuck in the ground (or falling): silver blade, dark handle. */
  function drawKnife(ctx, x, groundY, h, tilt) {
    ctx.save();
    ctx.translate(x, groundY);
    ctx.rotate(tilt || 0);
    // Blade.
    ctx.fillStyle = "#d7dee8";
    ctx.beginPath();
    ctx.moveTo(-5, 0);
    ctx.lineTo(-5, -h + 14);
    ctx.quadraticCurveTo(0, -h - 6, 6, -h + 12);
    ctx.lineTo(6, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#9aa5b5";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -h + 8);
    ctx.lineTo(0, -4);
    ctx.stroke();
    // Handle.
    roundRect(ctx, -6, -h - 22, 12, 18, 4, "#4a2f1d");
    ctx.restore();
  }

  /** A rolling pin rolling along the ground. */
  function drawRollingPin(ctx, x, groundY, angle) {
    ctx.save();
    ctx.translate(x, groundY - 10);
    ctx.rotate(angle);
    roundRect(ctx, -26, -8, 52, 16, 8, "#c9a06a");
    circle(ctx, -30, 0, 5, "#8a6a3f");
    circle(ctx, 30, 0, 5, "#8a6a3f");
    ctx.strokeStyle = "#a37c4a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-20, -5);
    ctx.lineTo(20, -5);
    ctx.moveTo(-20, 5);
    ctx.lineTo(20, 5);
    ctx.stroke();
    ctx.restore();
  }

  /** A kitchen chair to jump over. */
  function drawChair(ctx, x, groundY) {
    ctx.strokeStyle = "#7a4a21";
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    // Legs and back.
    ctx.beginPath();
    ctx.moveTo(x - 14, groundY);
    ctx.lineTo(x - 14, groundY - 34);
    ctx.moveTo(x + 14, groundY);
    ctx.lineTo(x + 14, groundY - 34);
    ctx.moveTo(x - 14, groundY - 34);
    ctx.lineTo(x - 14, groundY - 62);
    ctx.moveTo(x + 14, groundY - 34);
    ctx.lineTo(x + 14, groundY - 62);
    ctx.stroke();
    // Seat and backrest.
    roundRect(ctx, x - 18, groundY - 40, 36, 8, 3, "#a06a33");
    roundRect(ctx, x - 18, groundY - 66, 36, 8, 3, "#a06a33");
  }

  /** A gravy puddle that slows the turkey down. */
  function drawGravy(ctx, x, groundY, w) {
    ctx.fillStyle = "#8a5a1e";
    ctx.beginPath();
    ctx.ellipse(x, groundY - 3, w / 2, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#a5712a";
    ctx.beginPath();
    ctx.ellipse(x - w * 0.15, groundY - 4, w * 0.22, 3.5, 0, 0, Math.PI * 2);
    ctx.ellipse(x + w * 0.2, groundY - 4, w * 0.16, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  /** A haystack: the turkey can hide in it (hold Down). */
  function drawHaystack(ctx, x, groundY, w, h) {
    ctx.fillStyle = "#d9a53f";
    ctx.beginPath();
    ctx.moveTo(x - w / 2, groundY);
    ctx.quadraticCurveTo(x - w / 2, groundY - h, x, groundY - h - 8);
    ctx.quadraticCurveTo(x + w / 2, groundY - h, x + w / 2, groundY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#b5822a";
    ctx.lineWidth = 2;
    for (var i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * (w / 6), groundY - h * 0.9);
      ctx.quadraticCurveTo(x + i * (w / 6) + 4, groundY - h * 0.5, x + i * (w / 6), groundY - 4);
      ctx.stroke();
    }
  }

  // ---------------------------------------------------------------- pickups

  /** An ear of corn (golden when `gold`): +50, or +150 and a speed boost. */
  function drawCorn(ctx, x, y, gold, bob) {
    var yy = y + Math.sin(bob) * 3;
    // Husk leaves.
    ctx.fillStyle = "#4e8a3a";
    ctx.beginPath();
    ctx.moveTo(x - 8, yy + 6);
    ctx.quadraticCurveTo(x - 16, yy - 6, x - 8, yy - 14);
    ctx.lineTo(x - 2, yy - 2);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 8, yy + 6);
    ctx.quadraticCurveTo(x + 16, yy - 6, x + 8, yy - 14);
    ctx.lineTo(x + 2, yy - 2);
    ctx.closePath();
    ctx.fill();
    // Cob.
    ellipse(ctx, x, yy - 4, 8, 13, gold ? "#ffd94a" : "#f2c14e");
    ctx.strokeStyle = gold ? "#e8a90c" : "#d9a53f";
    ctx.lineWidth = 1.5;
    for (var r = -1; r <= 1; r++) {
      ctx.beginPath();
      ctx.moveTo(x - 6, yy - 10 + r * 7);
      ctx.lineTo(x + 6, yy - 10 + r * 7);
      ctx.stroke();
    }
    if (gold) {
      ctx.fillStyle = "#fff3a0";
      circle(ctx, x - 3, yy - 10, 2, "#fff3a0");
      circle(ctx, x + 4, yy + 2, 2, "#fff3a0");
    }
  }

  // ---------------------------------------------------------------- the world

  /**
   * The scrolling background for one of three stages: 0 farmyard (green fields,
   * barn, fence, trees), 1 barn (warm brown, hay bales, beams), 2 kitchen
   * (cream tiles, hanging pots, window). `off` is the scroll offset in pixels.
   */
  function drawBackground(ctx, w, h, groundY, stage, off) {
    var i;
    if (stage === 0) {
      // Sky and sun.
      var sky = ctx.createLinearGradient(0, 0, 0, groundY);
      sky.addColorStop(0, "#7fb6dd");
      sky.addColorStop(1, "#cfe8f5");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, groundY);
      circle(ctx, 830, 70, 34, "#ffd94a");
      circle(ctx, 830, 70, 44, "rgba(255,217,74,0.25)");
      // Clouds (parallax 0.3).
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      for (i = 0; i < 3; i++) {
        var cx = ((i * 340 - off * 0.3) % (w + 200) + w + 200) % (w + 200) - 100;
        ellipse(ctx, cx, 80 + i * 26, 44, 16, "rgba(255,255,255,0.9)");
        ellipse(ctx, cx + 30, 86 + i * 26, 30, 12, "rgba(255,255,255,0.9)");
      }
      // Distant barn and trees (parallax 0.5).
      var bx = ((520 - off * 0.5) % (w + 400) + w + 400) % (w + 400) - 200;
      ctx.fillStyle = "#a34d2d";
      ctx.fillRect(bx, groundY - 110, 130, 110);
      ctx.fillStyle = "#7a3620";
      ctx.beginPath();
      ctx.moveTo(bx - 10, groundY - 108);
      ctx.lineTo(bx + 65, groundY - 150);
      ctx.lineTo(bx + 140, groundY - 108);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#5d3a1a";
      ctx.fillRect(bx + 52, groundY - 62, 26, 62);
      for (i = 0; i < 4; i++) {
        var tx = ((i * 260 + 140 - off * 0.5) % (w + 200) + w + 200) % (w + 200) - 100;
        ctx.fillStyle = "#6a4a21";
        ctx.fillRect(tx - 4, groundY - 60, 8, 60);
        circle(ctx, tx, groundY - 78, 30, "#4e8a3a");
        circle(ctx, tx - 18, groundY - 60, 20, "#5d9c46");
        circle(ctx, tx + 18, groundY - 60, 20, "#5d9c46");
      }
      // Grass.
      ctx.fillStyle = "#69a84f";
      ctx.fillRect(0, groundY, w, h - groundY);
      ctx.fillStyle = "#5d9c46";
      ctx.fillRect(0, groundY, w, 8);
      // Fence posts scrolling by (parallax 1).
      ctx.fillStyle = "#8a6a3f";
      for (i = 0; i < 9; i++) {
        var fx = ((i * 130 - off) % (w + 130) + w + 130) % (w + 130) - 65;
        ctx.fillRect(fx, groundY - 34, 7, 34);
        ctx.fillRect(fx - 20, groundY - 30, 47, 5);
        ctx.fillRect(fx - 20, groundY - 16, 47, 5);
      }
    } else if (stage === 1) {
      // Barn interior: warm brown walls and floor.
      ctx.fillStyle = "#8a5a33";
      ctx.fillRect(0, 0, w, groundY);
      ctx.fillStyle = "#a5713f";
      for (i = 0; i < 6; i++) ctx.fillRect(0, 40 + i * 70, w, 4);
      // Roof beams.
      ctx.fillStyle = "#5d3a1a";
      ctx.fillRect(0, 0, w, 18);
      for (i = 0; i < 5; i++) {
        var beamX = ((i * 240 - off * 0.4) % (w + 240) + w + 240) % (w + 240) - 120;
        ctx.fillRect(beamX, 18, 14, groundY - 18);
      }
      // Hay bales and a lantern.
      ctx.fillStyle = "#d9a53f";
      for (i = 0; i < 3; i++) {
        var hx = ((i * 380 + 90 - off * 0.7) % (w + 380) + w + 380) % (w + 380) - 190;
        ellipse(ctx, hx, groundY - 22, 52, 22, "#d9a53f");
        ctx.strokeStyle = "#b5822a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(hx, groundY - 22, 52, 22, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      circle(ctx, 880, 60, 22, "#ffb340");
      circle(ctx, 880, 60, 30, "rgba(255,179,64,0.25)");
      // Floor.
      ctx.fillStyle = "#c9a06a";
      ctx.fillRect(0, groundY, w, h - groundY);
      ctx.fillStyle = "#b58a52";
      ctx.fillRect(0, groundY, w, 6);
    } else {
      // Kitchen: cream tiles, a window, hanging pots.
      ctx.fillStyle = "#f2e3c6";
      ctx.fillRect(0, 0, w, groundY);
      ctx.strokeStyle = "#d9c49a";
      ctx.lineWidth = 2;
      for (i = 0; i < 9; i++) {
        ctx.beginPath();
        ctx.moveTo(0, i * 60);
        ctx.lineTo(w, i * 60);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(i * 120, 0);
        ctx.lineTo(i * 120, groundY);
        ctx.stroke();
      }
      // Window with evening sky.
      roundRect(ctx, 700, 60, 180, 130, 8, "#7fb6dd");
      ctx.fillStyle = "#87b5d6";
      ctx.fillRect(708, 68, 164, 114);
      circle(ctx, 830, 110, 22, "#ffd94a");
      ctx.fillStyle = "#69a84f";
      ctx.fillRect(708, 150, 164, 32);
      ctx.strokeStyle = "#8a6a3f";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(790, 68);
      ctx.lineTo(790, 182);
      ctx.moveTo(708, 125);
      ctx.lineTo(872, 125);
      ctx.stroke();
      // Hanging pots and pans.
      for (i = 0; i < 3; i++) {
        var px = 150 + i * 130;
        ctx.strokeStyle = "#5d3a1a";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(px, 0);
        ctx.lineTo(px, 46);
        ctx.stroke();
        circle(ctx, px, 66, 20, "#3d3d44");
        circle(ctx, px, 66, 12, "#55555e");
      }
      // Chequered floor.
      for (var fy = 0; fy < 2; fy++) {
        for (var fx2 = 0; fx2 < 12; fx2++) {
          ctx.fillStyle = (fx2 + fy) % 2 === 0 ? "#e8d9b0" : "#c9b48a";
          ctx.fillRect(fx2 * 80, groundY + fy * 34, 80, 34);
        }
      }
    }
  }

  /** The finish fence at the end of the run: white pickets and a "FREEDOM" sign. */
  function drawFinishFence(ctx, x, groundY) {
    ctx.fillStyle = "#f6f0e0";
    for (var i = 0; i < 5; i++) {
      var px = x + i * 18;
      ctx.fillRect(px, groundY - 64, 12, 64);
      ctx.beginPath();
      ctx.moveTo(px, groundY - 64);
      ctx.lineTo(px + 6, groundY - 74);
      ctx.lineTo(px + 12, groundY - 64);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillRect(x - 6, groundY - 48, 96, 6);
    ctx.fillRect(x - 6, groundY - 24, 96, 6);
    ctx.fillStyle = "#b03a2e";
    ctx.font = "bold 15px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("FREEDOM", x + 42, groundY - 84);
    ctx.textAlign = "left";
  }

  window.GobbleArt = {
    drawTurkey: drawTurkey,
    drawFarmer: drawFarmer,
    drawOven: drawOven,
    drawKnife: drawKnife,
    drawRollingPin: drawRollingPin,
    drawChair: drawChair,
    drawGravy: drawGravy,
    drawHaystack: drawHaystack,
    drawCorn: drawCorn,
    drawBackground: drawBackground,
    drawFinishFence: drawFinishFence,
    ellipse: ellipse,
    circle: circle,
    roundRect: roundRect,
  };
})();
