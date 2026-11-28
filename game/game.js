// Gobble Run — the game itself: a turkey escapes Thanksgiving dinner.
// A side-view runner: the turkey auto-runs right through the farmyard, the barn and
// the kitchen while Farmer Jed chases from the left. Dodge the oven and the carving
// knife, jump the chairs and rolling pins, wade the gravy, hide in the haystacks,
// snatch the corn — and reach the fence at 1,500 m. Original game, written for this
// bounty. No libraries, no network, plain Canvas 2D.
(function () {
  "use strict";

  var W = 960;
  var H = 540;
  var GROUND_Y = 470;
  var WIN_DISTANCE = 1500; // metres to the fence
  var PX_PER_M = 40;

  var canvas = document.getElementById("game");
  var ctx = canvas.getContext("2d");

  // ---------------------------------------------------------------- state

  var state = "title"; // title | playing | paused | caught | escaped
  var run = {
    distance: 0, // metres
    score: 0,
    lives: 3,
    corn: 0,
    golden: 0,
    gap: 220, // pixels between turkey and farmer; 0 means caught
    speed: 0,
    time: 0,
    best: 0,
  };
  var turkey = {
    x: 180,
    y: GROUND_Y,
    vy: 0,
    onGround: true,
    slide: false,
    hidden: false,
    hideTimer: 0,
    invincible: 0,
    phase: 0,
  };
  var farmer = { x: 0, phase: 0, searching: false, searchTimer: 0 };
  var obstacles = []; // {kind, x, y, w, h, ...}
  var pickups = []; // {kind: 'corn'|'golden', x, y, taken}
  var particles = []; // {x, y, vx, vy, life, color, size}
  var floaters = []; // {x, y, text, life, color}
  var spawnTimer = 1.2;
  var stage = 0; // 0 farmyard, 1 barn, 2 kitchen
  var stageBanner = 0; // seconds left showing the stage name
  var shake = 0;
  var scroll = 0; // total pixels scrolled (drives the background)
  var spotted = false; // farmer close: flash a warning
  var spottedTimer = 0;

  var keys = {};

  // Buttons drawn on the canvas, hit-tested on click: {x, y, w, h, id}.
  var buttons = [];

  // ---------------------------------------------------------------- helpers

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function rand(lo, hi) {
    return lo + Math.random() * (hi - lo);
  }

  function stageOf(distance) {
    if (distance < 500) return 0;
    if (distance < 1000) return 1;
    return 2;
  }

  var STAGE_NAMES = ["THE FARMYARD", "THE BARN", "THE KITCHEN"];
  var STAGE_SUBS = [
    "Run, Gobble, run!",
    "Hay, hens and hungry knives.",
    "The oven is hot — almost there!",
  ];

  /** Base scroll speed in px/s at a given distance: ramps up as you escape. */
  function baseSpeed(distance) {
    return Math.min(520, 250 + distance * 0.16);
  }

  function addFloater(x, y, text, color) {
    floaters.push({ x: x, y: y, text: text, life: 1.1, color: color || "#fff" });
  }

  function burst(x, y, color, n, speed) {
    for (var i = 0; i < n; i++) {
      particles.push({
        x: x,
        y: y,
        vx: rand(-speed, speed),
        vy: rand(-speed, -20),
        life: rand(0.4, 0.9),
        color: color,
        size: rand(2, 5),
      });
    }
  }

  // ---------------------------------------------------------------- input

  function pressStart() {
    GobbleSounds.unlock();
    GobbleSounds.play("click");
    startRun();
  }

  function togglePause() {
    if (state === "playing") {
      state = "paused";
      GobbleSounds.play("click");
    } else if (state === "paused") {
      state = "playing";
      GobbleSounds.play("click");
    }
  }

  function toggleMute() {
    var muted = GobbleSounds.toggleMute();
    return muted;
  }

  document.addEventListener("keydown", function (e) {
    var k = e.key.toLowerCase();
    if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].indexOf(k) >= 0) e.preventDefault();
    if (k === "enter" || k === " ") {
      if (state === "title" || state === "caught" || state === "escaped") pressStart();
      else if (state === "playing") doJump();
      return;
    }
    keys[k] = true;
    if (k === "arrowup" || k === "w") {
      if (state === "playing") doJump();
    } else if (k === "p" || k === "escape") {
      togglePause();
    } else if (k === "m") {
      toggleMute();
    } else if (k === "r") {
      if (state === "caught" || state === "escaped" || state === "paused") pressStart();
    }
  });

  document.addEventListener("keyup", function (e) {
    keys[e.key.toLowerCase()] = false;
  });

  canvas.addEventListener("mousedown", function (e) {
    GobbleSounds.unlock();
    var rect = canvas.getBoundingClientRect();
    var mx = ((e.clientX - rect.left) / rect.width) * W;
    var my = ((e.clientY - rect.top) / rect.height) * H;
    for (var i = 0; i < buttons.length; i++) {
      var b = buttons[i];
      if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) {
        if (b.id === "start") pressStart();
        else if (b.id === "pause") togglePause();
        else if (b.id === "mute") toggleMute();
        else if (b.id === "restart") pressStart();
        return;
      }
    }
    // Clicking the canvas during play jumps too.
    if (state === "playing") doJump();
  });

  // ---------------------------------------------------------------- run setup

  function startRun() {
    run.distance = 0;
    run.score = 0;
    run.lives = 3;
    run.corn = 0;
    run.golden = 0;
    run.gap = 220;
    run.speed = 0;
    run.time = 0;
    turkey.x = 180;
    turkey.y = GROUND_Y;
    turkey.vy = 0;
    turkey.onGround = true;
    turkey.slide = false;
    turkey.hidden = false;
    turkey.hideTimer = 0;
    turkey.invincible = 0;
    farmer.x = turkey.x - run.gap;
    farmer.searching = false;
    farmer.searchTimer = 0;
    obstacles = [];
    pickups = [];
    particles = [];
    floaters = [];
    spawnTimer = 1.4;
    stage = 0;
    stageBanner = 0;
    scroll = 0;
    spotted = false;
    state = "playing";
    GobbleSounds.play("gobble");
  }

  function doJump() {
    if (!turkey.onGround || turkey.hidden) return;
    turkey.vy = -640;
    turkey.onGround = false;
    turkey.slide = false;
    GobbleSounds.play("jump");
    burst(turkey.x, GROUND_Y, "#d9c49a", 5, 60);
  }

  // ---------------------------------------------------------------- spawning

  /** Pick the next thing to throw at the turkey, fair early, meaner later. */
  function spawnNext() {
    var d = run.distance;
    var roll = Math.random();
    var x = W + rand(40, 160);
    if (d < 60) {
      // The first seconds: corn only, so a new player learns the run.
      spawnCorn(x, rand(0, 1) < 0.25);
      return;
    }
    if (roll < 0.16) {
      spawnCorn(x, false);
      if (Math.random() < 0.3) spawnCorn(x + 60, Math.random() < 0.2);
    } else if (roll < 0.3) {
      obstacles.push({ kind: "chair", x: x, w: 36, h: 66 });
    } else if (roll < 0.44) {
      obstacles.push({ kind: "pin", x: x, w: 52, h: 20, angle: 0, spin: rand(5, 8) });
    } else if (roll < 0.56 && d > 100) {
      // A carving knife drops from the sky with a warning shadow.
      var kx = x + rand(0, 120);
      obstacles.push({ kind: "knife", x: kx, w: 14, h: 74, vy: 0, falling: true, stuck: 0, warn: 0.55 });
    } else if (roll < 0.68 && d > 200) {
      obstacles.push({ kind: "oven", x: x, w: 74, h: 92 });
    } else if (roll < 0.8) {
      obstacles.push({ kind: "gravy", x: x, w: rand(90, 150), h: 10 });
    } else if (roll < 0.9) {
      obstacles.push({ kind: "hay", x: x, w: 86, h: 66 });
    } else {
      spawnCorn(x, true);
    }
    // Sometimes a second obstacle trails the first, so dodging is a choice.
    if (d > 350 && Math.random() < 0.35) {
      var x2 = x + rand(150, 260);
      var kind2 = Math.random() < 0.5 ? "chair" : "pin";
      if (kind2 === "chair") obstacles.push({ kind: "chair", x: x2, w: 36, h: 66 });
      else obstacles.push({ kind: "pin", x: x2, w: 52, h: 20, angle: 0, spin: rand(5, 8) });
    }
  }

  function spawnCorn(x, gold) {
    pickups.push({ kind: gold ? "golden" : "corn", x: x, y: GROUND_Y - rand(60, 130), taken: false, bob: rand(0, 6) });
  }

  // ---------------------------------------------------------------- update

  function update(dt) {
    run.time += dt;
    var sprint = keys["arrowright"] || keys["d"];
    var slow = keys["arrowleft"] || keys["a"];
    var wantSlide = keys["arrowdown"] || keys["s"];

    // Speed: base ramp, sprint faster, backing off slower, gravy slower still.
    var speed = baseSpeed(run.distance);
    if (sprint) speed *= 1.22;
    if (slow) speed *= 0.62;
    var inGravy = false;
    for (var i = 0; i < obstacles.length; i++) {
      var o = obstacles[i];
      if (o.kind === "gravy" && turkey.x > o.x - o.w / 2 && turkey.x < o.x + o.w / 2 && turkey.onGround) inGravy = true;
    }
    if (inGravy) speed *= 0.55;
    run.speed = speed;

    // The gap to the farmer: sprinting and corn open it, slowing and hits close it.
    if (!turkey.hidden) {
      if (sprint) run.gap += 26 * dt;
      if (slow) run.gap -= 34 * dt;
      run.gap -= 4 * dt; // the farmer never quite gives up
    }
    run.gap = clamp(run.gap, 0, 340);

    // Turkey horizontal drift.
    if (sprint) turkey.x = Math.min(300, turkey.x + 40 * dt);
    else if (slow) turkey.x = Math.max(90, turkey.x - 40 * dt);
    else turkey.x += (180 - turkey.x) * 0.5 * dt;

    // Slide and hide.
    turkey.slide = wantSlide && turkey.onGround && !turkey.hidden;
    var nearHay = null;
    for (var h = 0; h < obstacles.length; h++) {
      if (obstacles[h].kind === "hay" && Math.abs(turkey.x - obstacles[h].x) < 70) nearHay = obstacles[h];
    }
    if (wantSlide && nearHay && !turkey.hidden && turkey.onGround) {
      turkey.hidden = true;
      turkey.hideTimer = 2.0;
      farmer.searching = true;
      farmer.searchTimer = 2.2;
      GobbleSounds.play("hide");
      addFloater(turkey.x, GROUND_Y - 90, "HIDDEN!", "#ffd94a");
    }
    if (turkey.hidden) {
      turkey.hideTimer -= dt;
      run.gap = Math.min(340, run.gap + 45 * dt);
      if (turkey.hideTimer <= 0) turkey.hidden = false;
    }
    if (farmer.searching) {
      farmer.searchTimer -= dt;
      if (farmer.searchTimer <= 0) farmer.searching = false;
    }

    // Jump physics.
    if (!turkey.onGround) {
      turkey.vy += 1900 * dt;
      turkey.y += turkey.vy * dt;
      if (turkey.y >= GROUND_Y) {
        turkey.y = GROUND_Y;
        turkey.vy = 0;
        turkey.onGround = true;
        GobbleSounds.play("land");
        burst(turkey.x, GROUND_Y, "#d9c49a", 4, 50);
      }
    }
    turkey.phase += dt * (speed / 60);
    if (turkey.invincible > 0) turkey.invincible -= dt;

    // Distance and score.
    var moved = speed * dt;
    scroll += moved;
    run.distance += moved / PX_PER_M;
    run.score += moved / PX_PER_M;

    // Stage changes.
    var newStage = stageOf(run.distance);
    if (newStage !== stage) {
      stage = newStage;
      stageBanner = 2.4;
      GobbleSounds.play("stage");
    }
    if (stageBanner > 0) stageBanner -= dt;

    // Win: the fence.
    if (run.distance >= WIN_DISTANCE) {
      endRun(true);
      return;
    }

    // Spawning.
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnNext();
      var base = Math.max(0.85, 1.6 - run.distance * 0.00045);
      spawnTimer = rand(base * 0.8, base * 1.25);
    }

    // Move the world left; drop what passed.
    var dx = moved;
    for (i = obstacles.length - 1; i >= 0; i--) {
      var ob = obstacles[i];
      ob.x -= dx;
      if (ob.kind === "pin") ob.angle += ob.spin * dt;
      if (ob.kind === "knife" && ob.falling) {
        ob.warn -= dt;
        if (ob.warn <= 0) {
          ob.vy += 2600 * dt;
          ob.y = (ob.y || 0) + ob.vy * dt;
          if (ob.y >= GROUND_Y - ob.h) {
            ob.y = GROUND_Y - ob.h;
            ob.falling = false;
            ob.stuck = 2.0;
            GobbleSounds.play("land");
          }
        }
      } else if (ob.kind === "knife" && ob.stuck > 0) {
        ob.stuck -= dt;
      }
      if (ob.x < -140) obstacles.splice(i, 1);
    }
    for (i = pickups.length - 1; i >= 0; i--) {
      var p = pickups[i];
      p.x -= dx;
      p.bob += dt * 3;
      if (p.x < -40) pickups.splice(i, 1);
    }

    // Farmer position and the "spotted" warning.
    farmer.x = turkey.x - run.gap;
    farmer.phase += dt * (speed / 55);
    var wasSpotted = spotted;
    spotted = run.gap < 90 && !turkey.hidden;
    if (spotted && !wasSpotted) {
      GobbleSounds.play("spotted");
      spottedTimer = 1.2;
    }
    if (spottedTimer > 0) spottedTimer -= dt;
    if (run.gap <= 0) {
      endRun(false);
      return;
    }

    checkCollisions();
    updateParticles(dt);
  }

  /** AABB-ish collision of the turkey (ducking lowers it) with obstacles and corn. */
  function checkCollisions() {
    if (turkey.invincible > 0 || turkey.hidden) return;
    var tw = 34;
    var th = turkey.slide ? 30 : 58;
    var tx0 = turkey.x - tw / 2;
    var tx1 = turkey.x + tw / 2;
    var ty0 = turkey.y - th;
    var ty1 = turkey.y;
    for (var i = 0; i < obstacles.length; i++) {
      var o = obstacles[i];
      if (o.kind === "gravy" || o.kind === "hay") continue;
      var ox0, ox1, oy0, oy1;
      if (o.kind === "oven") {
        ox0 = o.x;
        ox1 = o.x + o.w;
        oy0 = GROUND_Y - o.h;
        oy1 = GROUND_Y;
      } else if (o.kind === "knife") {
        if (o.falling && o.warn > 0) continue; // still in the air, not yet a danger
        if (o.falling) {
          // Mid-fall the blade is only as tall as itself, not the whole column:
          // a knife still high in the sky must not catch a turkey below it.
          ox0 = o.x - 7;
          ox1 = o.x + 7;
          oy0 = o.y;
          oy1 = o.y + o.h;
        } else {
          ox0 = o.x - 7;
          ox1 = o.x + 7;
          oy0 = GROUND_Y - o.h;
          oy1 = GROUND_Y;
        }
      } else if (o.kind === "pin") {
        ox0 = o.x - 26;
        ox1 = o.x + 26;
        oy0 = GROUND_Y - 20;
        oy1 = GROUND_Y;
      } else {
        // chair
        ox0 = o.x - 18;
        ox1 = o.x + 18;
        oy0 = GROUND_Y - 66;
        oy1 = GROUND_Y;
      }
      if (tx1 > ox0 && tx0 < ox1 && ty1 > oy0 && ty0 < oy1) {
        hitObstacle(o);
        return;
      }
    }
    for (var j = 0; j < pickups.length; j++) {
      var pk = pickups[j];
      if (pk.taken) continue;
      if (Math.abs(pk.x - turkey.x) < 34 && Math.abs(pk.y - (turkey.y - 30)) < 44) {
        pk.taken = true;
        if (pk.kind === "golden") {
          run.golden++;
          run.score += 150;
          run.gap = Math.min(340, run.gap + 18);
          addFloater(pk.x, pk.y - 20, "+150 GOLDEN!", "#ffd94a");
          GobbleSounds.play("golden");
        } else {
          run.corn++;
          run.score += 50;
          run.gap = Math.min(340, run.gap + 6);
          addFloater(pk.x, pk.y - 20, "+50", "#fff3a0");
          GobbleSounds.play("corn");
        }
      }
    }
  }

  function hitObstacle(o) {
    run.lives--;
    run.gap = Math.max(0, run.gap - 70);
    turkey.invincible = 1.3;
    shake = 0.35;
    burst(turkey.x, turkey.y - 30, "#c96a2e", 14, 160);
    burst(turkey.x, turkey.y - 30, "#fff", 6, 120);
    GobbleSounds.play("hit");
    addFloater(turkey.x, turkey.y - 80, o.kind === "oven" ? "OUCH! HOT!" : "OUCH!", "#ff6b5e");
    if (run.lives <= 0 || run.gap <= 0) {
      endRun(false);
    }
  }

  function updateParticles(dt) {
    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 300 * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (var j = floaters.length - 1; j >= 0; j--) {
      var f = floaters[j];
      f.y -= 34 * dt;
      f.life -= dt;
      if (f.life <= 0) floaters.splice(j, 1);
    }
    if (shake > 0) shake -= dt;
    // Running dust.
    if (state === "playing" && turkey.onGround && Math.random() < 0.25) {
      particles.push({ x: turkey.x - 18, y: GROUND_Y - 2, vx: rand(-40, -10), vy: rand(-30, -5), life: 0.4, color: "#d9c49a", size: 3 });
    }
  }

  function endRun(escaped) {
    if (escaped) {
      state = "escaped";
      run.score += 1000;
      GobbleSounds.play("win");
    } else {
      state = "caught";
      GobbleSounds.play("caught");
    }
    if (run.score > run.best) run.best = Math.floor(run.score);
  }

  // ---------------------------------------------------------------- drawing

  function drawHeart(x, y, filled) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = filled ? "#e63946" : "rgba(230,57,70,0.25)";
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.bezierCurveTo(-11, -4, -6, -12, 0, -5);
    ctx.bezierCurveTo(6, -12, 11, -4, 0, 6);
    ctx.fill();
    ctx.restore();
  }

  /** The top HUD bar: score, distance progress, lives, corn and the farmer meter. */
  function drawHud() {
    buttons = [];
    // Bar.
    ctx.fillStyle = "rgba(43,29,18,0.85)";
    ctx.fillRect(0, 0, W, 46);
    ctx.fillStyle = "#ffb340";
    ctx.font = "bold 20px Georgia, serif";
    ctx.textAlign = "left";
    ctx.fillText("SCORE " + Math.floor(run.score), 14, 30);
    // Distance progress.
    var bx = 190;
    var bw = 300;
    ctx.fillStyle = "#5d3a1a";
    ctx.fillRect(bx, 14, bw, 16);
    ctx.fillStyle = "#69a84f";
    ctx.fillRect(bx, 14, bw * clamp(run.distance / WIN_DISTANCE, 0, 1), 16);
    ctx.strokeStyle = "#f6e8c8";
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, 14, bw, 16);
    ctx.fillStyle = "#f6e8c8";
    ctx.font = "bold 13px Georgia, serif";
    ctx.fillText(Math.floor(run.distance) + " / " + WIN_DISTANCE + " m", bx + 8, 27);
    // Lives.
    for (var i = 0; i < 3; i++) drawHeart(540 + i * 26, 26, i < run.lives);
    // Corn.
    ctx.fillStyle = "#ffd94a";
    ctx.font = "bold 18px Georgia, serif";
    ctx.fillText("🌽 " + run.corn, 630, 30);
    // Farmer gap meter: the closer he is, the redder.
    ctx.fillStyle = "#f6e8c8";
    ctx.font = "bold 13px Georgia, serif";
    ctx.fillText("FARMER", 716, 20);
    var gw = 110;
    ctx.fillStyle = "#5d3a1a";
    ctx.fillRect(716, 24, gw, 10);
    var gapFrac = run.gap / 340;
    ctx.fillStyle = gapFrac > 0.5 ? "#69a84f" : gapFrac > 0.25 ? "#ffb340" : "#e63946";
    ctx.fillRect(716, 24, gw * gapFrac, 10);
    ctx.strokeStyle = "#f6e8c8";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(716, 24, gw, 10);
    // Pause and mute buttons.
    ctx.fillStyle = "#7a4a21";
    ctx.fillRect(846, 8, 46, 30);
    ctx.fillRect(900, 8, 46, 30);
    ctx.fillStyle = "#f6e8c8";
    ctx.font = "bold 16px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(state === "paused" ? "▶" : "II", 869, 29);
    ctx.fillText(GobbleSounds.isMuted() ? "🔇" : "🔊", 923, 29);
    ctx.textAlign = "left";
    buttons.push({ x: 846, y: 8, w: 46, h: 30, id: "pause" });
    buttons.push({ x: 900, y: 8, w: 46, h: 30, id: "mute" });
    // Stage banner.
    if (stageBanner > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, stageBanner);
      ctx.fillStyle = "rgba(43,29,18,0.75)";
      ctx.fillRect(W / 2 - 230, 120, 460, 74);
      ctx.fillStyle = "#ffb340";
      ctx.font = "bold 30px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText(STAGE_NAMES[stage], W / 2, 152);
      ctx.fillStyle = "#f6e8c8";
      ctx.font = "italic 16px Georgia, serif";
      ctx.fillText(STAGE_SUBS[stage], W / 2, 178);
      ctx.restore();
      ctx.textAlign = "left";
    }
    // "SPOTTED!" warning.
    if (spottedTimer > 0) {
      ctx.save();
      ctx.globalAlpha = 0.6 + 0.4 * Math.sin(performance.now() / 90);
      ctx.fillStyle = "#e63946";
      ctx.font = "bold 26px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText("⚠ HE SEES YOU — RUN! ⚠", W / 2, 90);
      ctx.restore();
      ctx.textAlign = "left";
    }
  }

  function drawWorld() {
    GobbleArt.drawBackground(ctx, W, H, GROUND_Y, stage, scroll);
    // Finish fence near the end.
    var fenceX = W + (WIN_DISTANCE - run.distance) * PX_PER_M - (W - 180);
    if (run.distance > WIN_DISTANCE - 40) {
      GobbleArt.drawFinishFence(ctx, Math.min(W - 40, fenceX), GROUND_Y);
    }
    // Pickups.
    for (var i = 0; i < pickups.length; i++) {
      var p = pickups[i];
      if (!p.taken) GobbleArt.drawCorn(ctx, p.x, p.y, p.kind === "golden", p.bob);
    }
    // Obstacles.
    for (var j = 0; j < obstacles.length; j++) {
      var o = obstacles[j];
      if (o.kind === "oven") GobbleArt.drawOven(ctx, o.x, GROUND_Y, o.w, o.h);
      else if (o.kind === "knife") {
        if (o.falling && o.warn > 0) {
          // Warning shadow where it will land.
          ctx.fillStyle = "rgba(230,57,70,0.35)";
          ctx.beginPath();
          ctx.ellipse(o.x, GROUND_Y - 3, 16, 5, 0, 0, Math.PI * 2);
          ctx.fill();
          GobbleArt.drawKnife(ctx, o.x, 60, o.h, 0.15);
        } else if (o.falling) {
          GobbleArt.drawKnife(ctx, o.x, o.y + o.h, o.h, 0.1);
        } else {
          GobbleArt.drawKnife(ctx, o.x, GROUND_Y, o.h, 0);
        }
      } else if (o.kind === "pin") GobbleArt.drawRollingPin(ctx, o.x, GROUND_Y, o.angle);
      else if (o.kind === "chair") GobbleArt.drawChair(ctx, o.x, GROUND_Y);
      else if (o.kind === "gravy") GobbleArt.drawGravy(ctx, o.x, GROUND_Y, o.w);
      else if (o.kind === "hay") GobbleArt.drawHaystack(ctx, o.x, GROUND_Y, o.w, o.h);
    }
    // Farmer (behind the turkey, off-screen when the gap is wide).
    if (farmer.x > -80) {
      GobbleArt.drawFarmer(ctx, farmer.x, GROUND_Y, farmer.phase, farmer.searching);
    }
    // The turkey.
    GobbleArt.drawTurkey(ctx, turkey.x, turkey.y, turkey.phase, turkey.slide, turkey.hidden, turkey.invincible > 0);
    // Particles and floaters.
    for (var k = 0; k < particles.length; k++) {
      var pt = particles[k];
      ctx.globalAlpha = clamp(pt.life * 2, 0, 1);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;
    ctx.font = "bold 16px Georgia, serif";
    ctx.textAlign = "center";
    for (var f = 0; f < floaters.length; f++) {
      var fl = floaters[f];
      ctx.globalAlpha = clamp(fl.life, 0, 1);
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, fl.x, fl.y);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = "left";
  }

  function drawTitle() {
    GobbleArt.drawBackground(ctx, W, H, GROUND_Y, 0, 120);
    // Title panel.
    ctx.fillStyle = "rgba(43,29,18,0.82)";
    ctx.fillRect(130, 60, 700, 380);
    ctx.strokeStyle = "#ffb340";
    ctx.lineWidth = 3;
    ctx.strokeRect(130, 60, 700, 380);
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffb340";
    ctx.font = "bold 64px Georgia, serif";
    ctx.fillText("GOBBLE RUN", W / 2, 140);
    ctx.fillStyle = "#f6e8c8";
    ctx.font = "italic 22px Georgia, serif";
    ctx.fillText("The Great Thanksgiving Escape", W / 2, 176);
    // Hero turkey on a hay bale.
    GobbleArt.drawHaystack(ctx, W / 2 - 120, 330, 120, 70);
    GobbleArt.drawTurkey(ctx, W / 2 - 60, 330, 0.2, false, false, false);
    GobbleArt.drawFarmer(ctx, W / 2 + 170, 330, 0.5, false);
    ctx.fillStyle = "#f6e8c8";
    ctx.font = "17px Georgia, serif";
    ctx.fillText("Thanksgiving is coming. The farmer wants you on the table.", W / 2, 232);
    ctx.fillText("Outrun him through the farmyard, the barn and the kitchen —", W / 2, 258);
    ctx.fillText("dodge the oven and the carving knife, hide in the hay, reach the fence!", W / 2, 284);
    ctx.font = "15px Georgia, serif";
    ctx.fillStyle = "#e8d9b0";
    ctx.fillText("← → / A D move · Space / ↑ jump · ↓ slide & hide · P pause · M mute", W / 2, 360);
    // Start button.
    ctx.fillStyle = "#b03a2e";
    ctx.fillRect(W / 2 - 110, 382, 220, 44);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 22px Georgia, serif";
    ctx.fillText("▶  START THE RUN", W / 2, 412);
    ctx.textAlign = "left";
    buttons = [{ x: W / 2 - 110, y: 382, w: 220, h: 44, id: "start" }];
  }

  function drawEnd(escaped) {
    GobbleArt.drawBackground(ctx, W, H, GROUND_Y, escaped ? 0 : 1, escaped ? 900 : 300);
    ctx.fillStyle = "rgba(43,29,18,0.85)";
    ctx.fillRect(180, 90, 600, 360);
    ctx.strokeStyle = escaped ? "#69a84f" : "#e63946";
    ctx.lineWidth = 3;
    ctx.strokeRect(180, 90, 600, 360);
    ctx.textAlign = "center";
    ctx.fillStyle = escaped ? "#8fd07a" : "#ff6b5e";
    ctx.font = "bold 52px Georgia, serif";
    ctx.fillText(escaped ? "ESCAPED!" : "CAUGHT!", W / 2, 170);
    ctx.fillStyle = "#f6e8c8";
    ctx.font = "italic 19px Georgia, serif";
    ctx.fillText(
      escaped ? "Over the fence and into the sunset — no turkey dinner today!" : "The farmer got you. You are Thanksgiving dinner.",
      W / 2,
      206
    );
    if (escaped) GobbleArt.drawTurkey(ctx, W / 2 - 140, 330, 0.3, false, false, false);
    else GobbleArt.drawFarmer(ctx, W / 2 - 60, 330, 0, false);
    ctx.font = "19px Georgia, serif";
    ctx.fillStyle = "#f6e8c8";
    ctx.fillText("Score: " + Math.floor(run.score) + "   ·   Distance: " + Math.floor(run.distance) + " m", W / 2, 250);
    ctx.fillText("Corn: " + run.corn + "   ·   Golden corn: " + run.golden + "   ·   Time: " + run.time.toFixed(1) + " s", W / 2, 280);
    ctx.fillText("Best score: " + run.best, W / 2, 310);
    ctx.fillStyle = "#69a84f";
    ctx.fillRect(W / 2 - 110, 350, 220, 44);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 22px Georgia, serif";
    ctx.fillText("↻  RUN AGAIN  (R)", W / 2, 380);
    ctx.textAlign = "left";
    buttons = [{ x: W / 2 - 110, y: 350, w: 220, h: 44, id: "restart" }];
  }

  function drawPaused() {
    ctx.fillStyle = "rgba(43,29,18,0.7)";
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffb340";
    ctx.font = "bold 48px Georgia, serif";
    ctx.fillText("PAUSED", W / 2, 250);
    ctx.fillStyle = "#f6e8c8";
    ctx.font = "18px Georgia, serif";
    ctx.fillText("Press P or click II to keep running. The farmer waits for no turkey.", W / 2, 290);
    ctx.textAlign = "left";
  }

  // ---------------------------------------------------------------- main loop

  var last = 0;

  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    ctx.save();
    if (shake > 0) ctx.translate(rand(-6, 6) * shake * 10, rand(-4, 4) * shake * 10);
    ctx.clearRect(-20, -20, W + 40, H + 40);
    if (state === "title") {
      drawTitle();
    } else if (state === "playing" || state === "paused") {
      if (state === "playing") update(dt);
      drawWorld();
      drawHud();
      if (state === "paused") drawPaused();
    } else if (state === "caught") {
      drawWorld();
      drawEnd(false);
    } else if (state === "escaped") {
      drawWorld();
      drawEnd(true);
    }
    ctx.restore();
    requestAnimationFrame(frame);
  }

  // Start on the title screen.
  requestAnimationFrame(frame);
})();
