// Gobble Run sounds: every sound is synthesized live with WebAudio oscillators,
// so the game ships no audio files at all. All original, written for this game.
(function () {
  "use strict";

  var ctx = null;
  var muted = false;

  /** The shared AudioContext, created on the first user gesture (browsers demand one). */
  function audioContext() {
    if (ctx === null) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  /** One short oscillator blip: frequency slides from `from` to `to` over `dur` seconds. */
  function blip(from, to, dur, type, gain, when) {
    if (muted) return;
    var ac = audioContext();
    if (!ac) return;
    var t0 = ac.currentTime + (when || 0);
    var osc = ac.createOscillator();
    var g = ac.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(from, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + dur);
    g.gain.setValueAtTime(gain || 0.12, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  /** A burst of filtered noise (thuds, landings) built from a short buffer. */
  function thud(dur, gain, freq) {
    if (muted) return;
    var ac = audioContext();
    if (!ac) return;
    var len = Math.floor(ac.sampleRate * dur);
    var buf = ac.createBuffer(1, len, ac.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ac.createBufferSource();
    src.buffer = buf;
    var filter = ac.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = freq || 400;
    var g = ac.createGain();
    g.gain.value = gain || 0.25;
    src.connect(filter);
    filter.connect(g);
    g.connect(ac.destination);
    src.start();
  }

  var sounds = {
    /** The turkey's gobble: four quick descending clucks. */
    gobble: function () {
      blip(520, 300, 0.09, "square", 0.08, 0);
      blip(480, 260, 0.09, "square", 0.08, 0.1);
      blip(560, 320, 0.09, "square", 0.08, 0.2);
      blip(420, 180, 0.16, "square", 0.1, 0.3);
    },
    /** Jump: a quick rising chirp. */
    jump: function () {
      blip(280, 640, 0.16, "sine", 0.1);
    },
    /** Landing: a soft dust thud. */
    land: function () {
      thud(0.08, 0.12, 500);
    },
    /** Corn pickup: a bright two-note ding. */
    corn: function () {
      blip(880, 880, 0.08, "triangle", 0.12, 0);
      blip(1318, 1318, 0.12, "triangle", 0.12, 0.07);
    },
    /** Golden corn: a little rising arpeggio. */
    golden: function () {
      blip(660, 660, 0.08, "triangle", 0.12, 0);
      blip(880, 880, 0.08, "triangle", 0.12, 0.08);
      blip(1100, 1100, 0.08, "triangle", 0.12, 0.16);
      blip(1320, 1320, 0.16, "triangle", 0.12, 0.24);
    },
    /** Hitting an obstacle: a low thud plus a descending buzz. */
    hit: function () {
      thud(0.22, 0.3, 300);
      blip(220, 70, 0.28, "sawtooth", 0.14);
    },
    /** The farmer spots you: two alarmed notes. */
    spotted: function () {
      blip(392, 392, 0.1, "square", 0.1, 0);
      blip(523, 523, 0.14, "square", 0.1, 0.11);
    },
    /** Hiding in the hay: a soft rustle. */
    hide: function () {
      thud(0.18, 0.1, 900);
    },
    /** Stage change: a cheerful three-note lift. */
    stage: function () {
      blip(523, 523, 0.1, "triangle", 0.1, 0);
      blip(659, 659, 0.1, "triangle", 0.1, 0.1);
      blip(784, 784, 0.18, "triangle", 0.12, 0.2);
    },
    /** Escape fanfare: a rising major arpeggio. */
    win: function () {
      var notes = [523, 659, 784, 1046, 1318];
      for (var i = 0; i < notes.length; i++) blip(notes[i], notes[i], 0.22, "triangle", 0.12, i * 0.13);
    },
    /** Caught: a sad descending trombone-ish slide. */
    caught: function () {
      blip(392, 370, 0.25, "sawtooth", 0.1, 0);
      blip(370, 349, 0.25, "sawtooth", 0.1, 0.25);
      blip(349, 311, 0.4, "sawtooth", 0.12, 0.5);
    },
    /** Button click. */
    click: function () {
      blip(700, 900, 0.06, "sine", 0.08);
    },
  };

  window.GobbleSounds = {
    play: function (name) {
      if (sounds[name]) sounds[name]();
    },
    toggleMute: function () {
      muted = !muted;
      return muted;
    },
    isMuted: function () {
      return muted;
    },
    unlock: function () {
      audioContext();
    },
  };
})();
