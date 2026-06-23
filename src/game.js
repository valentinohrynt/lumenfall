(() => {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const ui = {
    hud: document.getElementById("hud"),
    bootPanel: document.getElementById("bootPanel"),
    storyPanel: document.getElementById("storyPanel"),
    tutorialPanel: document.getElementById("tutorialPanel"),
    choicePanel: document.getElementById("choicePanel"),
    endingPanel: document.getElementById("endingPanel"),
    startButton: document.getElementById("startButton"),
    restartButton: document.getElementById("restartButton"),
    tutorialStartButton: document.getElementById("tutorialStartButton"),
    tutorialCloseButton: document.getElementById("tutorialCloseButton"),
    storyButton: document.getElementById("storyButton"),
    helpButton: document.getElementById("helpButton"),
    pauseButton: document.getElementById("pauseButton"),
    muteButton: document.getElementById("muteButton"),
    endingMuteButton: document.getElementById("endingMuteButton"),
    storyKicker: document.getElementById("storyKicker"),
    storyTitle: document.getElementById("storyTitle"),
    storyBody: document.getElementById("storyBody"),
    choiceGrid: document.getElementById("choiceGrid"),
    endingKicker: document.getElementById("endingKicker"),
    endingTitle: document.getElementById("endingTitle"),
    endingBody: document.getElementById("endingBody"),
    healthBar: document.getElementById("healthBar"),
    energyBar: document.getElementById("energyBar"),
    scoreText: document.getElementById("scoreText"),
    objectiveText: document.getElementById("objectiveText"),
    actLabel: document.getElementById("actLabel"),
    stick: document.getElementById("stick"),
    stickKnob: document.querySelector("#stick span"),
    pulseButton: document.getElementById("pulseButton"),
    dashButton: document.getElementById("dashButton")
  };

  const TAU = Math.PI * 2;
  const WORLD_SIZE = 4300;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const lerp = (a, b, t) => a + (b - a) * t;
  const hypot = (x, y) => Math.hypot(x, y);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const angleTo = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
  const rnd = (min, max) => min + Math.random() * (max - min);

  const palette = {
    cyan: "#6ff8ff",
    rose: "#ff5f95",
    gold: "#ffd166",
    mint: "#7dffb2",
    violet: "#b58cff",
    danger: "#ff6d57",
    white: "#eef8fb"
  };

  const acts = [
    {
      name: "Act I: Harbor of Glass",
      shardNeed: 7,
      enemyCap: 8,
      spawnEvery: 1.65,
      enemyMix: ["seeker", "seeker", "warden"],
      objective: "Recover harbor memories",
      intro: {
        kicker: "Act I",
        title: "Harbor of Glass",
        body:
          "You wake below the tide of sleep. The lighthouse has no island now, only a lantern, a hull, and a voice made of static."
      },
      outro: {
        kicker: "Memory restored",
        title: "The First Bell Rings",
        body:
          "A harbor lifts out of the dark for one breath. Every window inside it is watching you with gratitude."
      }
    },
    {
      name: "Act II: The Glass Monsoon",
      shardNeed: 9,
      enemyCap: 12,
      spawnEvery: 1.25,
      enemyMix: ["seeker", "warden", "spinner", "spinner"],
      objective: "Thread the monsoon",
      intro: {
        kicker: "Act II",
        title: "The Glass Monsoon",
        body:
          "The dream buckles. Rain rises upward in bright needles. Somewhere above it, a swallowed moon beats like a second heart."
      },
      outro: {
        kicker: "Storm remembered",
        title: "The Moon Opens",
        body:
          "The monsoon parts around your lantern. The moon inside it is not a place. It is a promise that survived impact."
      }
    },
    {
      name: "Act III: Black Meridian",
      shardNeed: 11,
      enemyCap: 16,
      spawnEvery: 0.95,
      enemyMix: ["seeker", "warden", "spinner", "warden", "seeker"],
      objective: "Unmake the Black Meridian",
      intro: {
        kicker: "Act III",
        title: "Black Meridian",
        body:
          "At the bottom of sleep, the darkness has a spine. It has learned your name. It has been waiting to pronounce it."
      },
      outro: {
        kicker: "Dawn signal",
        title: "The Dawn Remembers You",
        body:
          "Your lantern does not defeat the night by burning brighter. It teaches the night how to become morning."
      }
    }
  ];

  const upgrades = [
    {
      id: "prism",
      title: "Prism Heart",
      desc: "Every lantern pulse forks into a three-note burst.",
      apply(game) {
        game.upgrades.prism = true;
      }
    },
    {
      id: "bulwark",
      title: "Golden Hull",
      desc: "Your maximum hull deepens and each act begins with repair light.",
      apply(game) {
        game.player.maxHealth += 35;
        game.player.health = Math.min(game.player.maxHealth, game.player.health + 55);
        game.upgrades.bulwark = true;
      }
    },
    {
      id: "orbitals",
      title: "Twin Keepers",
      desc: "Two small moons orbit you and shear shadows on contact.",
      apply(game) {
        game.upgrades.orbitals = true;
      }
    },
    {
      id: "gravity",
      title: "Gravity Chorus",
      desc: "Memory shards lean toward you and enemy shots drift off key.",
      apply(game) {
        game.upgrades.gravity = true;
      }
    },
    {
      id: "wake",
      title: "Afterimage Wake",
      desc: "Dashing paints a bright wound through nearby enemies.",
      apply(game) {
        game.upgrades.wake = true;
      }
    },
    {
      id: "chain",
      title: "Choir Spark",
      desc: "Defeated enemies crackle into their nearest companion.",
      apply(game) {
        game.upgrades.chain = true;
      }
    }
  ];

  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.musicClock = 0;
      this.stepIndex = 0;
      this.master = null;
      this.delay = null;
      this.delayFeedback = null;
      
      // Chords definitions
      this.CHORDS = {
        Dm: { root: 73.42, pad: [146.83, 174.61, 220.00], scale: [293.66, 329.63, 349.23, 392.00, 440.00, 523.25, 587.33, 659.25] },
        Bb: { root: 58.27, pad: [116.54, 146.83, 174.61], scale: [233.08, 261.63, 293.66, 349.23, 392.00, 440.00, 466.16, 587.33] },
        F:  { root: 87.31, pad: [130.81, 174.61, 220.00], scale: [261.63, 293.66, 329.63, 349.23, 392.00, 440.00, 523.25, 587.33] },
        C:  { root: 65.41, pad: [130.81, 164.81, 196.00], scale: [261.63, 293.66, 329.63, 392.00, 440.00, 493.88, 523.25, 587.33] },
        Gm: { root: 49.00, pad: [98.00,  116.54, 146.83], scale: [196.00, 220.00, 233.08, 293.66, 329.63, 349.23, 392.00, 466.16] },
        Am: { root: 55.00, pad: [110.00, 130.81, 164.81], scale: [220.00, 246.94, 261.63, 293.66, 329.63, 392.00, 440.00, 523.25] },
        Eb: { root: 77.78, pad: [155.56, 196.00, 233.08], scale: [311.13, 349.23, 392.00, 466.16, 523.25, 587.33, 622.25, 698.46] },
        A:  { root: 55.00, pad: [110.00, 138.59, 164.81], scale: [220.00, 246.94, 277.18, 293.66, 329.63, 369.99, 440.00, 554.37] },
        D:  { root: 73.42, pad: [146.83, 185.00, 220.00], scale: [293.66, 329.63, 369.99, 392.00, 440.00, 554.37, 587.33, 659.25] },
        G:  { root: 49.00, pad: [98.00,  123.47, 146.83], scale: [196.00, 220.00, 246.94, 293.66, 329.63, 392.00, 440.00, 493.88] },
        Bm: { root: 61.74, pad: [123.47, 146.83, 185.00], scale: [246.94, 277.18, 293.66, 329.63, 369.99, 440.00, 493.88, 587.33] }
      };

      // 32-step composition melody pattern (scale degrees)
      this.melodyPattern = [0, 2, 4, 3, 5, 4, 2, 1, 3, 5, 7, 6, 4, 3, 5, 2, 1, 3, 2, 4, 3, 5, 6, 4, 5, 7, 6, 5, 4, 2, 1, 0];
    }

    unlock() {
      if (!this.ctx) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        this.ctx = new AudioContext();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.42;
        this.master.connect(this.ctx.destination);

        // Initialize spatial delay feedback loop for ambient echoes
        this.delay = this.ctx.createDelay(1.0);
        this.delayFeedback = this.ctx.createGain();
        this.delay.delayTime.value = 0.36; // 360ms delay
        this.delayFeedback.gain.value = 0.35; // feedback volume
        this.delay.connect(this.delayFeedback);
        this.delayFeedback.connect(this.delay);
        this.delay.connect(this.master);
      }
      if (this.ctx.state === "suspended") this.ctx.resume();
    }

    setMuted(value) {
      this.muted = value;
      if (this.master) this.master.gain.value = value ? 0 : 0.42;
      const label = value ? "Sound Off" : "Sound On";
      ui.muteButton.textContent = label;
      ui.endingMuteButton.textContent = label;
    }

    tone(freq, duration = 0.12, type = "sine", gain = 0.08, bend = 1, useDelay = false) {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const amp = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq * bend), now + duration);
      amp.gain.setValueAtTime(0.0001, now);
      amp.gain.exponentialRampToValueAtTime(gain, now + 0.015);
      amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(amp);
      amp.connect(this.master);
      if (useDelay && this.delay) {
        amp.connect(this.delay);
      }
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    noise(duration = 0.12, gain = 0.05) {
      if (!this.ctx || this.muted) return;
      const count = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
      const buffer = this.ctx.createBuffer(1, count, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < count; i += 1) data[i] = Math.random() * 2 - 1;
      const source = this.ctx.createBufferSource();
      const amp = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 1600;
      amp.gain.value = gain;
      source.connect(filter);
      filter.connect(amp);
      amp.connect(this.master);
      source.start();
      source.stop(this.ctx.currentTime + duration);
    }

    sfx(name) {
      if (name === "shoot") this.tone(560, 0.08, "triangle", 0.05, 1.7);
      if (name === "collect") this.tone(880 + Math.random() * 220, 0.14, "sine", 0.07, 1.3);
      if (name === "dash") {
        this.noise(0.16, 0.035);
        this.tone(180, 0.18, "sawtooth", 0.045, 0.48);
      }
      if (name === "hit") this.tone(120, 0.1, "square", 0.035, 0.7);
      if (name === "choice") this.tone(420, 0.18, "triangle", 0.07, 2.1);
      if (name === "boss") {
        this.tone(72, 0.8, "sawtooth", 0.08, 0.55);
        this.noise(0.45, 0.04);
      }
      if (name === "win") {
        [440, 554, 659, 880].forEach((note, i) => {
          setTimeout(() => this.tone(note, 0.34, "triangle", 0.08, 1.02), i * 120);
        });
      }
    }

    update(dt, intensity) {
      if (!this.ctx || this.muted || this.ctx.state !== "running") return;
      this.musicClock -= dt;
      if (this.musicClock > 0) return;

      // Select chord progression based on current mode and Act
      let progression = ["Dm", "C"];
      if (mode === "playing" || mode === "paused") {
        if (game.actIndex === 0) progression = ["Dm", "Bb", "F", "C"];
        else if (game.actIndex === 1) progression = ["Dm", "Gm", "Bb", "Am"];
        else progression = ["Dm", "Eb", "Gm", "A"];
      } else if (mode === "ending") {
        progression = ["D", "G", "Bm", "A"];
      }

      const stepsPerChord = 8;
      const totalSteps = progression.length * stepsPerChord;
      const currentStep = this.stepIndex % totalSteps;
      const chordIndex = Math.floor(currentStep / stepsPerChord);
      const chordName = progression[chordIndex];
      const chord = this.CHORDS[chordName] || this.CHORDS.Dm;

      // Setup dynamic tempo and timing (speed up slightly when intense)
      const baseTempo = (mode === "playing") ? 0.28 : 0.32;
      const volumeModifier = (mode === "paused") ? 0.5 : 1.0;
      this.musicClock = baseTempo - intensity * 0.08;

      // 1. Bass Track: Low root note at start of bar, secondary beat in intense acts
      if (currentStep % 8 === 0) {
        this.tone(chord.root, 0.8, "triangle", 0.04 * volumeModifier, 0.98);
      } else if (currentStep % 8 === 4 && (mode === "playing" && game.actIndex > 0)) {
        this.tone(chord.root * 1.5, 0.3, "triangle", 0.02 * (1 + intensity) * volumeModifier, 0.99);
      }

      // 2. Pad Track: Soft ambient chord every 8 steps
      if (currentStep % 8 === 0) {
        chord.pad.forEach((freq, idx) => {
          setTimeout(() => {
            this.tone(freq, 1.8, "sine", 0.008 * volumeModifier, 1.0);
          }, idx * 15);
        });
      }

      // 3. Lead/Melody Track: Adaptive step-gating and synth waves
      let gate = [1, 0, 0, 0, 1, 0, 0, 0];
      let waveType = "sine";
      let noteGain = 0.012;
      let useDelay = true;
      let duration = 0.3;

      if (mode === "playing" || mode === "paused") {
        if (game.actIndex === 0) {
          gate = [1, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0];
          waveType = "sine";
          noteGain = 0.01 + intensity * 0.008;
          duration = 0.35;
        } else if (game.actIndex === 1) {
          gate = [1, 1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 1, 0];
          waveType = "triangle";
          noteGain = 0.012 + intensity * 0.01;
          duration = 0.22;
        } else {
          gate = [1, 1, 1, 0, 1, 1, 0, 1, 1, 1, 1, 0, 1, 0, 1, 1];
          waveType = intensity > 0.55 ? "sawtooth" : "triangle";
          noteGain = 0.014 + intensity * 0.012;
          duration = 0.18;
        }
      } else if (mode === "ending") {
        gate = [1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1];
        waveType = "sine";
        noteGain = 0.014;
        duration = 0.4;
      } else {
        gate = [1, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0];
        waveType = "sine";
        noteGain = 0.01;
        duration = 0.5;
      }

      const gateIndex = this.stepIndex % gate.length;
      if (gate[gateIndex] === 1) {
        const scaleIndex = this.melodyPattern[this.stepIndex % this.melodyPattern.length];
        let noteFreq = chord.scale[scaleIndex % chord.scale.length];
        
        // High octave harmony layer under high pressure
        if (mode === "playing" && intensity > 0.65 && (this.stepIndex % 4 === 0)) {
          noteFreq *= 2;
        }

        this.tone(noteFreq, duration, waveType, noteGain * volumeModifier, 1.01, useDelay);
      }

      this.stepIndex += 1;
    }
  }

  const audio = new AudioEngine();

  let width = 1;
  let height = 1;
  let dpr = 1;
  let lastTime = 0;
  let storyNext = null;
  let mode = "menu";
  let tutorialReturnMode = "menu";
  let game = createGame();

  const keys = new Set();
  const pointer = {
    x: 0,
    y: 0,
    worldX: WORLD_SIZE / 2,
    worldY: WORLD_SIZE / 2,
    down: false,
    active: false
  };
  const stick = {
    active: false,
    id: null,
    centerX: 0,
    centerY: 0,
    max: 42,
    dx: 0,
    dy: 0
  };
  let touchFire = false;
  let dashQueued = false;

  function createRng(seed) {
    let value = seed >>> 0;
    return () => {
      value = (value * 1664525 + 1013904223) >>> 0;
      return value / 4294967296;
    };
  }

  function createGame() {
    const rng = createRng(8128);
    const stars = [];
    for (let i = 0; i < 520; i += 1) {
      stars.push({
        x: rng() * WORLD_SIZE,
        y: rng() * WORLD_SIZE,
        r: 0.6 + rng() * 2.2,
        layer: 0.18 + rng() * 0.82,
        twinkle: rng() * TAU,
        color: rng() > 0.72 ? palette.gold : rng() > 0.5 ? palette.cyan : palette.white
      });
    }

    const currents = [];
    for (let i = 0; i < 30; i += 1) {
      const x = rng() * WORLD_SIZE;
      const y = rng() * WORLD_SIZE;
      currents.push({
        x,
        y,
        length: 240 + rng() * 520,
        bend: rng() * TAU,
        hue: [palette.cyan, palette.violet, palette.rose, palette.mint][Math.floor(rng() * 4)]
      });
    }

    return {
      time: 0,
      actIndex: 0,
      worldSize: WORLD_SIZE,
      stars,
      currents,
      camera: { x: WORLD_SIZE / 2, y: WORLD_SIZE / 2, shake: 0 },
      player: {
        x: WORLD_SIZE / 2,
        y: WORLD_SIZE / 2,
        vx: 0,
        vy: 0,
        r: 22,
        health: 100,
        maxHealth: 100,
        energy: 100,
        maxEnergy: 100,
        fireCooldown: 0,
        dashCooldown: 0,
        invulnerable: 0,
        aim: -Math.PI / 2,
        trail: [],
        lantern: 0
      },
      shards: [],
      enemies: [],
      projectiles: [],
      enemyShots: [],
      particles: [],
      shockwaves: [],
      floaters: [],
      portal: null,
      boss: null,
      score: 0,
      highScore: Number(localStorage.getItem("lumenfallHighScore") || 0),
      collected: 0,
      objective: "Awaken the lighthouse.",
      enemyTimer: 0,
      portalReady: false,
      bossAwake: false,
      upgrades: {},
      chosenUpgrades: new Set()
    };
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(320, window.innerWidth);
    height = Math.max(320, window.innerHeight);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function setMode(next) {
    mode = next;
    ui.bootPanel.classList.toggle("hidden", next !== "menu");
    ui.storyPanel.classList.toggle("hidden", next !== "story");
    ui.tutorialPanel.classList.toggle("hidden", next !== "tutorial");
    ui.choicePanel.classList.toggle("hidden", next !== "choice");
    ui.endingPanel.classList.toggle("hidden", next !== "ending");
    ui.pauseButton.querySelector("span").textContent = next === "paused" ? ">" : "II";
    ui.helpButton.classList.toggle("hidden", next !== "playing" && next !== "paused");
  }

  function showTutorial(returnMode = mode) {
    tutorialReturnMode = returnMode;
    const startingFresh = returnMode === "menu" || returnMode === "ending";
    ui.tutorialStartButton.textContent = startingFresh ? "Start Act I" : "Resume";
    ui.tutorialCloseButton.textContent = startingFresh ? "Back" : "Close";
    setMode("tutorial");
  }

  function leaveTutorial() {
    if (tutorialReturnMode === "menu" || tutorialReturnMode === "ending") {
      setMode(tutorialReturnMode);
    } else {
      setMode(tutorialReturnMode || "playing");
    }
  }

  function acceptTutorial() {
    if (tutorialReturnMode === "menu" || tutorialReturnMode === "ending") {
      resetGame();
      return;
    }
    leaveTutorial();
  }

  function resetGame() {
    game = createGame();
    setMode("story");
    showStory(acts[0].intro, () => beginAct(0));
  }

  function showStory(beat, next) {
    storyNext = next;
    ui.storyKicker.textContent = beat.kicker;
    ui.storyTitle.textContent = beat.title;
    ui.storyBody.textContent = beat.body;
    setMode("story");
  }

  function beginAct(index) {
    game.actIndex = index;
    const act = acts[index];
    const player = game.player;
    player.x = WORLD_SIZE / 2 + rnd(-120, 120);
    player.y = WORLD_SIZE / 2 + rnd(-120, 120);
    player.vx = 0;
    player.vy = 0;
    player.energy = Math.min(player.maxEnergy, player.energy + 48);
    if (game.upgrades.bulwark) player.health = Math.min(player.maxHealth, player.health + 28);
    game.shards = [];
    game.enemies = [];
    game.projectiles = [];
    game.enemyShots = [];
    game.portal = null;
    game.boss = null;
    game.bossAwake = false;
    game.portalReady = false;
    game.collected = 0;
    game.enemyTimer = 0.5;
    game.objective = act.objective;
    spawnShards(act.shardNeed + 4);
    for (let i = 0; i < Math.min(5, act.enemyCap - 2); i += 1) spawnEnemy(true);
    setMode("playing");
    audio.sfx("choice");
  }

  function spawnShards(count) {
    const center = WORLD_SIZE / 2;
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * TAU + rnd(-0.28, 0.28);
      const radius = rnd(420, 1760);
      game.shards.push({
        x: clamp(center + Math.cos(angle) * radius + rnd(-260, 260), 190, WORLD_SIZE - 190),
        y: clamp(center + Math.sin(angle) * radius + rnd(-260, 260), 190, WORLD_SIZE - 190),
        r: 15,
        phase: rnd(0, TAU),
        spin: rnd(-1.8, 1.8),
        taken: false
      });
    }
  }

  function spawnEnemy(initial = false) {
    const act = acts[game.actIndex];
    const type = act.enemyMix[Math.floor(Math.random() * act.enemyMix.length)];
    const player = game.player;
    const angle = rnd(0, TAU);
    const distance = initial ? rnd(420, 760) : Math.max(width, height) * 0.58 + rnd(120, 360);
    const x = clamp(player.x + Math.cos(angle) * distance, 80, WORLD_SIZE - 80);
    const y = clamp(player.y + Math.sin(angle) * distance, 80, WORLD_SIZE - 80);
    const base = {
      type,
      x,
      y,
      vx: 0,
      vy: 0,
      flash: 0,
      attack: rnd(0.5, 1.6),
      phase: rnd(0, TAU),
      dead: false
    };
    if (type === "seeker") {
      Object.assign(base, { r: 20, hp: 34 + game.actIndex * 8, maxHp: 34 + game.actIndex * 8, speed: 118 });
    } else if (type === "warden") {
      Object.assign(base, { r: 25, hp: 54 + game.actIndex * 12, maxHp: 54 + game.actIndex * 12, speed: 82 });
    } else {
      Object.assign(base, { r: 23, hp: 44 + game.actIndex * 11, maxHp: 44 + game.actIndex * 11, speed: 106 });
    }
    game.enemies.push(base);
  }

  function spawnBoss() {
    game.bossAwake = true;
    game.boss = {
      x: WORLD_SIZE / 2,
      y: WORLD_SIZE / 2 - 620,
      vx: 0,
      vy: 0,
      r: 72,
      hp: 780,
      maxHp: 780,
      attack: 1.5,
      beam: 0,
      phase: 0,
      dead: false
    };
    game.camera.shake = Math.max(game.camera.shake, 24);
    addShockwave(game.boss.x, game.boss.y, 580, palette.rose);
    burst(game.boss.x, game.boss.y, palette.rose, 70, 5.2);
    audio.sfx("boss");
  }

  function updatePointer(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = event.clientX - rect.left;
    pointer.y = event.clientY - rect.top;
    pointer.worldX = pointer.x + game.camera.x;
    pointer.worldY = pointer.y + game.camera.y;
    pointer.active = true;
  }

  function claimTouch(event) {
    if (event.cancelable) event.preventDefault();
    event.stopPropagation();
  }

  function firePulse(angle) {
    const player = game.player;
    if (player.fireCooldown > 0 || player.energy < 4) return;
    player.fireCooldown = game.upgrades.prism ? 0.12 : 0.16;
    player.energy = Math.max(0, player.energy - 3.6);
    player.lantern = 1;
    const spread = game.upgrades.prism ? [-0.18, 0, 0.18] : [0];
    for (const offset of spread) {
      const a = angle + offset;
      game.projectiles.push({
        x: player.x + Math.cos(a) * 26,
        y: player.y + Math.sin(a) * 26,
        vx: Math.cos(a) * 760,
        vy: Math.sin(a) * 760,
        r: 6,
        life: 0.92,
        damage: game.upgrades.prism ? 18 : 24,
        color: offset === 0 ? palette.cyan : palette.gold,
        pierce: game.upgrades.chain ? 1 : 0,
        dead: false
      });
    }
    addShockwave(player.x, player.y, 72, palette.cyan);
    audio.sfx("shoot");
  }

  function dash() {
    const player = game.player;
    if (player.dashCooldown > 0 || player.energy < 14) return;
    const input = getMoveVector();
    let angle = player.aim;
    if (Math.abs(input.x) + Math.abs(input.y) > 0.15) angle = Math.atan2(input.y, input.x);
    const force = 940;
    player.vx += Math.cos(angle) * force;
    player.vy += Math.sin(angle) * force;
    player.energy -= 14;
    player.dashCooldown = 0.72;
    player.invulnerable = 0.28;
    game.camera.shake = Math.max(game.camera.shake, 10);
    addShockwave(player.x, player.y, 180, palette.gold);
    burst(player.x, player.y, palette.gold, 34, 3.4);
    if (game.upgrades.wake) {
      for (const enemy of game.enemies) {
        if (dist(player, enemy) < 160) damageEnemy(enemy, 32, player.x, player.y);
      }
      if (game.boss && dist(player, game.boss) < 210) damageBoss(36);
    }
    audio.sfx("dash");
  }

  function getMoveVector() {
    let x = 0;
    let y = 0;
    if (keys.has("KeyA") || keys.has("ArrowLeft")) x -= 1;
    if (keys.has("KeyD") || keys.has("ArrowRight")) x += 1;
    if (keys.has("KeyW") || keys.has("ArrowUp")) y -= 1;
    if (keys.has("KeyS") || keys.has("ArrowDown")) y += 1;
    x += stick.dx;
    y += stick.dy;
    const length = Math.hypot(x, y);
    if (length > 1) {
      x /= length;
      y /= length;
    }
    return { x, y };
  }

  function nearestThreat() {
    const player = game.player;
    let best = null;
    let bestDistance = Infinity;
    for (const enemy of game.enemies) {
      const d = dist(player, enemy);
      if (d < bestDistance) {
        best = enemy;
        bestDistance = d;
      }
    }
    if (game.boss && !game.boss.dead) {
      const d = dist(player, game.boss);
      if (d < bestDistance) best = game.boss;
    }
    return best;
  }

  function aimAngle() {
    const player = game.player;
    if (pointer.active) {
      player.aim = Math.atan2(pointer.worldY - player.y, pointer.worldX - player.x);
    } else {
      const threat = nearestThreat();
      if (threat) player.aim = angleTo(player, threat);
    }
    return player.aim;
  }

  function updatePlaying(dt) {
    const player = game.player;
    const act = acts[game.actIndex];
    const move = getMoveVector();
    const speed = 330;
    player.vx = lerp(player.vx, move.x * speed, 1 - Math.pow(0.001, dt));
    player.vy = lerp(player.vy, move.y * speed, 1 - Math.pow(0.001, dt));
    player.x = clamp(player.x + player.vx * dt, 50, WORLD_SIZE - 50);
    player.y = clamp(player.y + player.vy * dt, 50, WORLD_SIZE - 50);
    player.fireCooldown = Math.max(0, player.fireCooldown - dt);
    player.dashCooldown = Math.max(0, player.dashCooldown - dt);
    player.invulnerable = Math.max(0, player.invulnerable - dt);
    player.energy = Math.min(player.maxEnergy, player.energy + dt * (game.upgrades.gravity ? 13 : 9));
    player.lantern = Math.max(0, player.lantern - dt * 4.5);
    player.trail.push({ x: player.x, y: player.y, life: 0.55 });
    if (player.trail.length > 34) player.trail.shift();

    const angle = aimAngle();
    if (pointer.down || touchFire || keys.has("KeyJ") || keys.has("KeyK")) firePulse(angle);
    if (dashQueued || keys.has("Space")) {
      dash();
      dashQueued = false;
    }

    updateShards(dt);
    updateEnemies(dt);
    updateProjectiles(dt);
    updateEnemyShots(dt);
    updateBoss(dt);
    updateOrbitals(dt);
    updatePortal();
    updateEffects(dt);

    game.enemyTimer -= dt;
    if (game.enemyTimer <= 0 && game.enemies.length < act.enemyCap && !game.portalReady) {
      spawnEnemy(false);
      game.enemyTimer = Math.max(0.42, act.spawnEvery - game.actIndex * 0.08 + rnd(-0.15, 0.22));
    }

    if (game.collected >= act.shardNeed && !game.portalReady && game.actIndex < acts.length - 1) {
      game.portalReady = true;
      const portalAngle = angleTo(player, { x: WORLD_SIZE / 2, y: WORLD_SIZE / 2 }) + Math.PI;
      game.portal = {
        x: clamp(player.x + Math.cos(portalAngle) * 360, 260, WORLD_SIZE - 260),
        y: clamp(player.y + Math.sin(portalAngle) * 360, 260, WORLD_SIZE - 260),
        r: 72,
        phase: 0
      };
      game.objective = "Cross the reverie gate";
      addShockwave(game.portal.x, game.portal.y, 360, palette.mint);
    }

    if (game.collected >= act.shardNeed && game.actIndex === acts.length - 1 && !game.bossAwake) {
      game.objective = "Break the Black Meridian";
      spawnBoss();
    }

    if (player.health <= 0) {
      player.health = 0;
      endGame(false);
    }
  }

  function updateShards(dt) {
    const player = game.player;
    for (const shard of game.shards) {
      if (shard.taken) continue;
      shard.phase += dt * (2 + Math.abs(shard.spin));
      const pullRadius = game.upgrades.gravity ? 250 : 130;
      const d = dist(player, shard);
      if (d < pullRadius) {
        const a = angleTo(shard, player);
        const pull = (1 - d / pullRadius) * (game.upgrades.gravity ? 360 : 180);
        shard.x += Math.cos(a) * pull * dt;
        shard.y += Math.sin(a) * pull * dt;
      }
      if (d < player.r + shard.r + 5) {
        shard.taken = true;
        game.collected += 1;
        game.score += 120 + game.actIndex * 35;
        player.energy = Math.min(player.maxEnergy, player.energy + 18);
        player.health = Math.min(player.maxHealth, player.health + 5);
        addFloater(shard.x, shard.y, "+memory", palette.gold);
        addShockwave(shard.x, shard.y, 110, palette.gold);
        burst(shard.x, shard.y, palette.gold, 22, 2.6);
        audio.sfx("collect");
      }
    }
    game.shards = game.shards.filter((shard) => !shard.taken);
  }

  function updateEnemies(dt) {
    const player = game.player;
    for (const enemy of game.enemies) {
      enemy.phase += dt;
      enemy.flash = Math.max(0, enemy.flash - dt);
      const toPlayer = angleTo(enemy, player);
      const d = dist(enemy, player);
      let desired = toPlayer;
      let targetSpeed = enemy.speed;

      if (enemy.type === "warden") {
        targetSpeed = d < 280 ? -enemy.speed * 0.65 : enemy.speed * 0.72;
      }
      if (enemy.type === "spinner") {
        desired = toPlayer + Math.PI / 2 + Math.sin(game.time * 1.5 + enemy.phase) * 0.45;
        targetSpeed = enemy.speed * (d > 460 ? 1.2 : 0.9);
      }

      enemy.vx = lerp(enemy.vx, Math.cos(desired) * targetSpeed, 1 - Math.pow(0.006, dt));
      enemy.vy = lerp(enemy.vy, Math.sin(desired) * targetSpeed, 1 - Math.pow(0.006, dt));
      enemy.x = clamp(enemy.x + enemy.vx * dt, 38, WORLD_SIZE - 38);
      enemy.y = clamp(enemy.y + enemy.vy * dt, 38, WORLD_SIZE - 38);

      if (enemy.type !== "seeker") {
        enemy.attack -= dt;
        if (enemy.attack <= 0 && d < 820) {
          enemyShoot(enemy, enemy.type === "spinner" ? 3 : 1);
          enemy.attack = enemy.type === "spinner" ? rnd(1.4, 2.1) : rnd(1.15, 1.8);
        }
      }

      if (d < player.r + enemy.r) {
        hurtPlayer(enemy.type === "seeker" ? 18 : 14, enemy.x, enemy.y);
        const push = angleTo(enemy, player);
        player.vx += Math.cos(push) * 210;
        player.vy += Math.sin(push) * 210;
        enemy.vx -= Math.cos(push) * 170;
        enemy.vy -= Math.sin(push) * 170;
      }
    }
    game.enemies = game.enemies.filter((enemy) => !enemy.dead);
  }

  function enemyShoot(enemy, count) {
    const base = angleTo(enemy, game.player);
    for (let i = 0; i < count; i += 1) {
      const offset = count === 1 ? 0 : (i - 1) * 0.22;
      const a = base + offset;
      game.enemyShots.push({
        x: enemy.x + Math.cos(a) * (enemy.r + 6),
        y: enemy.y + Math.sin(a) * (enemy.r + 6),
        vx: Math.cos(a) * 270,
        vy: Math.sin(a) * 270,
        r: 7,
        life: 4,
        color: enemy.type === "spinner" ? palette.violet : palette.rose,
        dead: false
      });
    }
  }

  function updateProjectiles(dt) {
    for (const shot of game.projectiles) {
      shot.life -= dt;
      shot.x += shot.vx * dt;
      shot.y += shot.vy * dt;
      shot.vx *= 1 - dt * 0.1;
      shot.vy *= 1 - dt * 0.1;
      if (shot.life <= 0) shot.dead = true;
      for (const enemy of game.enemies) {
        if (shot.dead && shot.pierce <= 0) break;
        if (dist(shot, enemy) < shot.r + enemy.r) {
          damageEnemy(enemy, shot.damage, shot.x, shot.y);
          shot.pierce -= 1;
          if (shot.pierce < 0) shot.dead = true;
        }
      }
      if (game.boss && !game.boss.dead && dist(shot, game.boss) < shot.r + game.boss.r) {
        damageBoss(shot.damage);
        shot.dead = true;
      }
    }
    game.projectiles = game.projectiles.filter((shot) => !shot.dead);
  }

  function updateEnemyShots(dt) {
    const player = game.player;
    for (const shot of game.enemyShots) {
      shot.life -= dt;
      if (game.upgrades.gravity) {
        const a = angleTo(shot, player) + Math.PI / 2;
        shot.vx += Math.cos(a) * 42 * dt;
        shot.vy += Math.sin(a) * 42 * dt;
      }
      shot.x += shot.vx * dt;
      shot.y += shot.vy * dt;
      if (shot.life <= 0) shot.dead = true;
      if (!shot.dead && dist(shot, player) < shot.r + player.r) {
        shot.dead = true;
        hurtPlayer(13, shot.x, shot.y);
      }
    }
    game.enemyShots = game.enemyShots.filter((shot) => !shot.dead);
  }

  function updateBoss(dt) {
    const boss = game.boss;
    if (!boss || boss.dead) return;
    const player = game.player;
    boss.phase += dt;
    const anchor = angleTo(boss, player);
    const orbit = anchor + Math.sin(game.time * 0.9) * 0.5;
    const desiredDistance = 520 + Math.sin(game.time * 0.7) * 120;
    const targetX = player.x - Math.cos(orbit) * desiredDistance;
    const targetY = player.y - Math.sin(orbit) * desiredDistance;
    boss.vx = lerp(boss.vx, (targetX - boss.x) * 0.42, 1 - Math.pow(0.01, dt));
    boss.vy = lerp(boss.vy, (targetY - boss.y) * 0.42, 1 - Math.pow(0.01, dt));
    boss.x = clamp(boss.x + boss.vx * dt, 160, WORLD_SIZE - 160);
    boss.y = clamp(boss.y + boss.vy * dt, 160, WORLD_SIZE - 160);
    boss.attack -= dt;
    boss.beam = Math.max(0, boss.beam - dt);
    if (boss.attack <= 0) {
      const volley = boss.hp < boss.maxHp * 0.45 ? 16 : 10;
      for (let i = 0; i < volley; i += 1) {
        const a = (i / volley) * TAU + game.time * 0.45;
        game.enemyShots.push({
          x: boss.x + Math.cos(a) * 68,
          y: boss.y + Math.sin(a) * 68,
          vx: Math.cos(a) * (210 + game.actIndex * 22),
          vy: Math.sin(a) * (210 + game.actIndex * 22),
          r: 8,
          life: 5,
          color: i % 2 ? palette.rose : palette.violet,
          dead: false
        });
      }
      boss.beam = 0.48;
      boss.attack = boss.hp < boss.maxHp * 0.45 ? 1.25 : 1.75;
      game.camera.shake = Math.max(game.camera.shake, 8);
      addShockwave(boss.x, boss.y, 240, palette.rose);
    }
    if (dist(player, boss) < player.r + boss.r) hurtPlayer(20, boss.x, boss.y);
  }

  function updateOrbitals(dt) {
    if (!game.upgrades.orbitals) return;
    const player = game.player;
    for (let i = 0; i < 2; i += 1) {
      const a = game.time * 2.1 + i * Math.PI;
      const moon = {
        x: player.x + Math.cos(a) * 68,
        y: player.y + Math.sin(a) * 68,
        r: 15
      };
      for (const enemy of game.enemies) {
        if (dist(moon, enemy) < moon.r + enemy.r) damageEnemy(enemy, 42 * dt, moon.x, moon.y);
      }
      if (game.boss && !game.boss.dead && dist(moon, game.boss) < moon.r + game.boss.r) {
        damageBoss(30 * dt);
      }
    }
  }

  function updatePortal() {
    if (!game.portal) return;
    game.portal.phase += 0.035;
    const d = dist(game.player, game.portal);
    if (d < game.portal.r + game.player.r + 8) completeAct();
  }

  function updateEffects(dt) {
    for (const particle of game.particles) {
      particle.life -= dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vx *= 1 - dt * 0.7;
      particle.vy *= 1 - dt * 0.7;
      particle.spin += particle.turn * dt;
    }
    for (const wave of game.shockwaves) {
      wave.life -= dt;
      wave.r = lerp(wave.r, wave.max, 1 - Math.pow(0.002, dt));
    }
    for (const floater of game.floaters) {
      floater.life -= dt;
      floater.y -= dt * 38;
    }
    for (const dot of game.player.trail) dot.life -= dt;
    game.player.trail = game.player.trail.filter((dot) => dot.life > 0);
    game.particles = game.particles.filter((particle) => particle.life > 0);
    game.shockwaves = game.shockwaves.filter((wave) => wave.life > 0);
    game.floaters = game.floaters.filter((floater) => floater.life > 0);
    game.camera.shake = Math.max(0, game.camera.shake - dt * 34);
  }

  function completeAct() {
    const act = acts[game.actIndex];
    game.score += 1000 + game.actIndex * 600;
    if (game.actIndex === acts.length - 1) {
      showStory(act.outro, () => endGame(true));
      audio.sfx("win");
      return;
    }
    showStory(act.outro, () => {
      game.actIndex += 1;
      showChoice();
    });
  }

  function showChoice() {
    setMode("choice");
    ui.choiceGrid.innerHTML = "";
    const available = upgrades.filter((upgrade) => !game.chosenUpgrades.has(upgrade.id));
    available.sort(() => Math.random() - 0.5);
    for (const upgrade of available.slice(0, 3)) {
      const button = document.createElement("button");
      button.className = "choice-card";
      button.type = "button";
      button.innerHTML = `<i aria-hidden="true"></i><strong>${upgrade.title}</strong><span>${upgrade.desc}</span>`;
      button.addEventListener("click", () => {
        game.chosenUpgrades.add(upgrade.id);
        upgrade.apply(game);
        audio.sfx("choice");
        showStory(acts[game.actIndex].intro, () => beginAct(game.actIndex));
      });
      ui.choiceGrid.appendChild(button);
    }
  }

  function endGame(won) {
    game.highScore = Math.max(game.highScore, game.score);
    localStorage.setItem("lumenfallHighScore", String(game.highScore));
    if (won) {
      ui.endingKicker.textContent = "Signal restored";
      ui.endingTitle.textContent = "The Dawn Remembers You";
      ui.endingBody.textContent =
        `Score ${Math.round(game.score).toLocaleString()} - highest signal ${Math.round(game.highScore).toLocaleString()}. The lighthouse rises, carrying every rescued memory into morning.`;
    } else {
      ui.endingKicker.textContent = "Signal lost";
      ui.endingTitle.textContent = "The Lantern Goes Quiet";
      ui.endingBody.textContent =
        `Score ${Math.round(game.score).toLocaleString()} - highest signal ${Math.round(game.highScore).toLocaleString()}. The dream keeps one ember for your return.`;
    }
    setMode("ending");
  }

  function hurtPlayer(amount, x, y) {
    const player = game.player;
    if (player.invulnerable > 0) return;
    player.health -= amount;
    player.invulnerable = 0.72;
    game.camera.shake = Math.max(game.camera.shake, 14);
    addShockwave(player.x, player.y, 145, palette.danger);
    burst(x, y, palette.danger, 18, 2.8);
    audio.sfx("hit");
  }

  function damageEnemy(enemy, amount, x, y) {
    if (enemy.dead) return;
    enemy.hp -= amount;
    enemy.flash = 0.13;
    const push = angleTo({ x, y }, enemy);
    enemy.vx += Math.cos(push) * amount * 1.7;
    enemy.vy += Math.sin(push) * amount * 1.7;
    burst(x, y, palette.cyan, Math.min(8, Math.ceil(amount / 4)), 1.6);
    if (enemy.hp <= 0) killEnemy(enemy);
  }

  function killEnemy(enemy) {
    if (enemy.dead) return;
    enemy.dead = true;
    game.score += enemy.type === "warden" ? 95 : enemy.type === "spinner" ? 115 : 70;
    game.player.energy = Math.min(game.player.maxEnergy, game.player.energy + 8);
    addFloater(enemy.x, enemy.y, "+signal", palette.mint);
    addShockwave(enemy.x, enemy.y, 105, enemy.type === "spinner" ? palette.violet : palette.cyan);
    burst(enemy.x, enemy.y, enemy.type === "warden" ? palette.rose : palette.mint, 30, 3.8);
    if (game.upgrades.chain) {
      let target = null;
      let best = 360;
      for (const other of game.enemies) {
        if (other === enemy || other.dead) continue;
        const d = dist(enemy, other);
        if (d < best) {
          best = d;
          target = other;
        }
      }
      if (target) {
        damageEnemy(target, 28, enemy.x, enemy.y);
        addShockwave(target.x, target.y, 90, palette.gold);
      }
    }
  }

  function damageBoss(amount) {
    const boss = game.boss;
    if (!boss || boss.dead) return;
    boss.hp -= amount;
    game.score += amount * 1.2;
    if (Math.random() < 0.28) burst(boss.x + rnd(-45, 45), boss.y + rnd(-45, 45), palette.gold, 5, 1.5);
    if (boss.hp <= 0) {
      boss.dead = true;
      game.score += 2600;
      game.camera.shake = 34;
      addShockwave(boss.x, boss.y, 760, palette.gold);
      burst(boss.x, boss.y, palette.gold, 120, 6);
      completeAct();
    }
  }

  function burst(x, y, color, count, power) {
    for (let i = 0; i < count; i += 1) {
      const a = rnd(0, TAU);
      const speed = rnd(30, 150) * power;
      game.particles.push({
        x,
        y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        life: rnd(0.25, 0.9),
        maxLife: 0.9,
        size: rnd(1.5, 4.8),
        color,
        spin: rnd(0, TAU),
        turn: rnd(-5, 5)
      });
    }
  }

  function addShockwave(x, y, max, color) {
    game.shockwaves.push({ x, y, r: 4, max, life: 0.72, color });
  }

  function addFloater(x, y, text, color) {
    game.floaters.push({ x, y, text, color, life: 0.95 });
  }

  function updateCamera() {
    const targetX = clamp(game.player.x - width / 2, 0, WORLD_SIZE - width);
    const targetY = clamp(game.player.y - height / 2, 0, WORLD_SIZE - height);
    game.camera.x = lerp(game.camera.x, targetX, 0.11);
    game.camera.y = lerp(game.camera.y, targetY, 0.11);
    pointer.worldX = pointer.x + game.camera.x;
    pointer.worldY = pointer.y + game.camera.y;
  }

  function updateHud() {
    const player = game.player;
    const act = acts[game.actIndex];
    ui.healthBar.style.transform = `scaleX(${clamp(player.health / player.maxHealth, 0, 1)})`;
    ui.energyBar.style.transform = `scaleX(${clamp(player.energy / player.maxEnergy, 0, 1)})`;
    ui.scoreText.textContent = Math.round(game.score).toLocaleString();
    ui.actLabel.textContent = act ? act.name : "Dream Gate";
    if (mode === "menu") {
      ui.objectiveText.textContent = "Awaken the lighthouse.";
    } else if (mode === "playing") {
      const needed = acts[game.actIndex].shardNeed;
      const suffix = game.boss ? ` - Meridian ${Math.max(0, Math.ceil((game.boss.hp / game.boss.maxHp) * 100))}%` : ` - ${game.collected}/${needed}`;
      ui.objectiveText.textContent = `${game.objective}${suffix}`;
    } else {
      ui.objectiveText.textContent = game.objective;
    }
  }

  function tick(now) {
    const dt = Math.min(0.033, (now - lastTime) / 1000 || 0);
    lastTime = now;
    game.time += dt;
    if (mode === "playing") updatePlaying(dt);
    else updateEffects(dt);
    updateCamera();
    draw();
    updateHud();
    const pressure = clamp((game.enemies.length + (game.boss ? 8 : 0)) / 18, 0, 1);
    audio.update(dt, pressure);
    requestAnimationFrame(tick);
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    const sky = ctx.createLinearGradient(0, 0, width, height);
    sky.addColorStop(0, "#05070b");
    sky.addColorStop(0.42, "#07151b");
    sky.addColorStop(1, "#130915");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);
    drawStars();
    drawWorld();
    if (mode === "paused") drawPaused();
  }

  function drawStars() {
    ctx.save();
    for (const star of game.stars) {
      const x = ((star.x - game.camera.x * star.layer) % WORLD_SIZE + WORLD_SIZE) % WORLD_SIZE;
      const y = ((star.y - game.camera.y * star.layer) % WORLD_SIZE + WORLD_SIZE) % WORLD_SIZE;
      if (x < -12 || y < -12 || x > width + 12 || y > height + 12) continue;
      const alpha = 0.36 + Math.sin(game.time * 1.7 + star.twinkle) * 0.18 + star.layer * 0.28;
      ctx.globalAlpha = clamp(alpha, 0.12, 0.9);
      ctx.fillStyle = star.color;
      ctx.beginPath();
      ctx.arc(x, y, star.r, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawWorld() {
    const shake = game.camera.shake;
    const sx = shake ? rnd(-shake, shake) : 0;
    const sy = shake ? rnd(-shake, shake) : 0;
    ctx.save();
    ctx.translate(-game.camera.x + sx, -game.camera.y + sy);
    drawCurrents();
    drawPortal();
    drawShards();
    drawEnemyShots();
    drawProjectiles();
    drawEnemies();
    drawBoss();
    drawPlayerTrail();
    drawPlayer();
    drawOrbitals();
    drawShockwaves();
    drawParticles();
    drawFloaters();
    ctx.restore();
  }

  function drawCurrents() {
    ctx.save();
    ctx.lineWidth = 2;
    for (const current of game.currents) {
      ctx.globalAlpha = 0.13;
      ctx.strokeStyle = current.hue;
      ctx.beginPath();
      const x = current.x;
      const y = current.y;
      const sway = Math.sin(game.time * 0.8 + current.bend) * 90;
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(
        x + current.length * 0.3,
        y + sway,
        x + current.length * 0.62,
        y - sway,
        x + current.length,
        y + Math.sin(current.bend) * 120
      );
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawShards() {
    ctx.save();
    for (const shard of game.shards) {
      const pulse = 0.75 + Math.sin(game.time * 3 + shard.phase) * 0.25;
      ctx.translate(shard.x, shard.y);
      ctx.rotate(shard.phase);
      ctx.globalCompositeOperation = "lighter";
      ctx.shadowBlur = 24;
      ctx.shadowColor = palette.gold;
      ctx.fillStyle = `rgba(255, 209, 102, ${0.44 + pulse * 0.2})`;
      ctx.beginPath();
      ctx.moveTo(0, -18 * pulse);
      ctx.lineTo(12 * pulse, 0);
      ctx.lineTo(0, 18 * pulse);
      ctx.lineTo(-12 * pulse, 0);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "rgba(255,255,255,0.8)";
      ctx.stroke();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.translate(-game.camera.x, -game.camera.y);
    }
    ctx.restore();
  }

  function drawPortal() {
    const portal = game.portal;
    if (!portal) return;
    ctx.save();
    ctx.translate(portal.x, portal.y);
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 4; i += 1) {
      const r = portal.r + Math.sin(game.time * 2.2 + i) * 12 + i * 18;
      ctx.strokeStyle = i % 2 ? "rgba(125, 255, 178, 0.7)" : "rgba(111, 248, 255, 0.76)";
      ctx.lineWidth = 3 - i * 0.35;
      ctx.beginPath();
      ctx.arc(0, 0, r, portal.phase + i, portal.phase + i + Math.PI * 1.35);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(125, 255, 178, 0.12)";
    ctx.beginPath();
    ctx.arc(0, 0, portal.r * 0.8, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawProjectiles() {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const shot of game.projectiles) {
      ctx.shadowBlur = 18;
      ctx.shadowColor = shot.color;
      ctx.fillStyle = shot.color;
      ctx.beginPath();
      ctx.arc(shot.x, shot.y, shot.r, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.6)";
      ctx.beginPath();
      ctx.moveTo(shot.x - shot.vx * 0.026, shot.y - shot.vy * 0.026);
      ctx.lineTo(shot.x, shot.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawEnemyShots() {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const shot of game.enemyShots) {
      ctx.shadowBlur = 16;
      ctx.shadowColor = shot.color;
      ctx.fillStyle = shot.color;
      ctx.beginPath();
      ctx.arc(shot.x, shot.y, shot.r, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawEnemies() {
    ctx.save();
    for (const enemy of game.enemies) {
      ctx.translate(enemy.x, enemy.y);
      ctx.rotate(enemy.phase * (enemy.type === "spinner" ? 2 : 0.8));
      ctx.globalCompositeOperation = "lighter";
      ctx.shadowBlur = enemy.flash ? 28 : 14;
      ctx.shadowColor = enemy.type === "warden" ? palette.rose : enemy.type === "spinner" ? palette.violet : palette.mint;
      ctx.fillStyle =
        enemy.flash > 0
          ? palette.white
          : enemy.type === "warden"
            ? "rgba(255, 95, 149, 0.72)"
            : enemy.type === "spinner"
              ? "rgba(181, 140, 255, 0.72)"
              : "rgba(125, 255, 178, 0.72)";
      ctx.beginPath();
      const points = enemy.type === "warden" ? 6 : enemy.type === "spinner" ? 5 : 4;
      for (let i = 0; i < points; i += 1) {
        const a = (i / points) * TAU;
        const r = enemy.r * (i % 2 && enemy.type === "spinner" ? 0.58 : 1);
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      ctx.stroke();
      const hp = clamp(enemy.hp / enemy.maxHp, 0, 1);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.translate(-game.camera.x, -game.camera.y);
      ctx.fillStyle = "rgba(255,255,255,0.13)";
      ctx.fillRect(enemy.x - 22, enemy.y - enemy.r - 16, 44, 4);
      ctx.fillStyle = palette.gold;
      ctx.fillRect(enemy.x - 22, enemy.y - enemy.r - 16, 44 * hp, 4);
    }
    ctx.restore();
  }

  function drawBoss() {
    const boss = game.boss;
    if (!boss || boss.dead) return;
    ctx.save();
    ctx.translate(boss.x, boss.y);
    ctx.globalCompositeOperation = "lighter";
    ctx.rotate(game.time * 0.32);
    const pulse = 0.95 + Math.sin(game.time * 4) * 0.05;
    ctx.shadowBlur = 42;
    ctx.shadowColor = palette.rose;
    ctx.fillStyle = "rgba(255, 95, 149, 0.22)";
    ctx.beginPath();
    ctx.arc(0, 0, boss.r * 1.32 * pulse, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "rgba(181, 140, 255, 0.68)";
    ctx.beginPath();
    for (let i = 0; i < 9; i += 1) {
      const a = (i / 9) * TAU;
      const r = i % 2 ? boss.r * 0.72 : boss.r * 1.16;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = 2;
    ctx.stroke();
    if (boss.beam > 0) {
      ctx.strokeStyle = `rgba(255, 209, 102, ${boss.beam})`;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(-boss.r * 1.4, 0);
      ctx.lineTo(boss.r * 1.4, 0);
      ctx.moveTo(0, -boss.r * 1.4);
      ctx.lineTo(0, boss.r * 1.4);
      ctx.stroke();
    }
    ctx.restore();

    ctx.save();
    ctx.fillStyle = "rgba(255,255,255,0.14)";
    ctx.fillRect(boss.x - 116, boss.y - boss.r - 34, 232, 7);
    ctx.fillStyle = palette.rose;
    ctx.fillRect(boss.x - 116, boss.y - boss.r - 34, 232 * clamp(boss.hp / boss.maxHp, 0, 1), 7);
    ctx.restore();
  }

  function drawPlayerTrail() {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const dot of game.player.trail) {
      const alpha = clamp(dot.life / 0.55, 0, 1) * 0.34;
      ctx.fillStyle = `rgba(111, 248, 255, ${alpha})`;
      ctx.beginPath();
      ctx.arc(dot.x, dot.y, 15 * alpha + 2, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawPlayer() {
    const player = game.player;
    const angle = player.aim;
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(angle);
    ctx.globalCompositeOperation = "lighter";

    const inv = player.invulnerable > 0 ? 0.55 + Math.sin(game.time * 40) * 0.25 : 1;
    const lantern = 0.35 + player.lantern * 0.5 + Math.sin(game.time * 5) * 0.06;
    const cone = ctx.createLinearGradient(12, 0, 260, 0);
    cone.addColorStop(0, `rgba(111, 248, 255, ${0.2 * lantern})`);
    cone.addColorStop(1, "rgba(111, 248, 255, 0)");
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(250, -70);
    ctx.lineTo(250, 70);
    ctx.closePath();
    ctx.fill();

    ctx.shadowBlur = 28;
    ctx.shadowColor = palette.cyan;
    ctx.globalAlpha = inv;
    ctx.fillStyle = "rgba(111, 248, 255, 0.9)";
    ctx.beginPath();
    ctx.moveTo(31, 0);
    ctx.lineTo(-17, -20);
    ctx.lineTo(-8, 0);
    ctx.lineTo(-17, 20);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = palette.gold;
    ctx.beginPath();
    ctx.arc(4, 0, 9 + player.lantern * 4, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.75)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, player.r + 4 + Math.sin(game.time * 6) * 2, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  function drawOrbitals() {
    if (!game.upgrades.orbitals) return;
    const player = game.player;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 2; i += 1) {
      const a = game.time * 2.1 + i * Math.PI;
      const x = player.x + Math.cos(a) * 68;
      const y = player.y + Math.sin(a) * 68;
      ctx.shadowBlur = 20;
      ctx.shadowColor = i ? palette.rose : palette.mint;
      ctx.fillStyle = i ? palette.rose : palette.mint;
      ctx.beginPath();
      ctx.arc(x, y, 11, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawShockwaves() {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const wave of game.shockwaves) {
      const alpha = clamp(wave.life / 0.72, 0, 1);
      ctx.strokeStyle = wave.color;
      ctx.globalAlpha = alpha * 0.55;
      ctx.lineWidth = 2 + alpha * 5;
      ctx.beginPath();
      ctx.arc(wave.x, wave.y, wave.r, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawParticles() {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const particle of game.particles) {
      const alpha = clamp(particle.life / particle.maxLife, 0, 1);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = particle.color;
      ctx.translate(particle.x, particle.y);
      ctx.rotate(particle.spin);
      ctx.fillRect(-particle.size / 2, -particle.size / 2, particle.size, particle.size);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.translate(-game.camera.x, -game.camera.y);
    }
    ctx.restore();
  }

  function drawFloaters() {
    ctx.save();
    ctx.font = "700 14px Inter, system-ui, sans-serif";
    ctx.textAlign = "center";
    for (const floater of game.floaters) {
      ctx.globalAlpha = clamp(floater.life, 0, 1);
      ctx.fillStyle = floater.color;
      ctx.fillText(floater.text, floater.x, floater.y);
    }
    ctx.restore();
  }

  function drawPaused() {
    ctx.save();
    ctx.fillStyle = "rgba(5, 7, 11, 0.48)";
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = palette.white;
    ctx.textAlign = "center";
    ctx.font = "800 42px Inter, system-ui, sans-serif";
    ctx.fillText("Paused", width / 2, height / 2);
    ctx.restore();
  }

  function onStart() {
    audio.unlock();
    showTutorial("menu");
  }

  function toggleMuted() {
    audio.unlock();
    audio.setMuted(!audio.muted);
  }

  function togglePause() {
    if (mode === "playing") setMode("paused");
    else if (mode === "paused") setMode("playing");
  }

  window.addEventListener("resize", resize);
  window.addEventListener("keydown", (event) => {
    keys.add(event.code);
    if (event.code === "Escape") togglePause();
    if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.code)) {
      event.preventDefault();
    }
  });
  window.addEventListener("keyup", (event) => keys.delete(event.code));

  canvas.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "touch") claimTouch(event);
    updatePointer(event);
    pointer.down = true;
    canvas.setPointerCapture(event.pointerId);
  }, { passive: false });
  canvas.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") claimTouch(event);
    updatePointer(event);
  }, { passive: false });
  window.addEventListener("pointerup", () => {
    pointer.down = false;
  });
  window.addEventListener("pointerleave", () => {
    pointer.down = false;
  });
  window.addEventListener("contextmenu", (event) => {
    if (event.target instanceof Element && event.target.closest(".game-shell")) event.preventDefault();
  });
  window.addEventListener("selectstart", (event) => {
    if (event.target instanceof Element && event.target.closest(".game-shell")) event.preventDefault();
  });
  window.addEventListener("dragstart", (event) => {
    if (event.target instanceof Element && event.target.closest(".game-shell")) event.preventDefault();
  });

  ui.startButton.addEventListener("click", onStart);
  ui.restartButton.addEventListener("click", onStart);
  ui.tutorialStartButton.addEventListener("click", acceptTutorial);
  ui.tutorialCloseButton.addEventListener("click", leaveTutorial);
  ui.helpButton.addEventListener("click", () => {
    audio.unlock();
    showTutorial(mode === "tutorial" ? tutorialReturnMode : mode);
  });
  ui.storyButton.addEventListener("click", () => {
    ui.storyPanel.classList.add("hidden");
    if (storyNext) storyNext();
  });
  ui.pauseButton.addEventListener("click", togglePause);
  ui.muteButton.addEventListener("click", toggleMuted);
  ui.endingMuteButton.addEventListener("click", toggleMuted);

  ui.pulseButton.addEventListener("pointerdown", (event) => {
    claimTouch(event);
    touchFire = true;
    event.currentTarget.setPointerCapture(event.pointerId);
  }, { passive: false });
  ui.pulseButton.addEventListener("pointerup", (event) => {
    claimTouch(event);
    touchFire = false;
  }, { passive: false });
  ui.pulseButton.addEventListener("pointercancel", (event) => {
    claimTouch(event);
    touchFire = false;
  }, { passive: false });
  ui.dashButton.addEventListener("pointerdown", (event) => {
    claimTouch(event);
    dashQueued = true;
  }, { passive: false });

  function updateStick(event) {
    if (!stick.active || event.pointerId !== stick.id) return;
    claimTouch(event);
    const dx = event.clientX - stick.centerX;
    const dy = event.clientY - stick.centerY;
    const length = Math.min(stick.max, Math.hypot(dx, dy));
    const angle = Math.atan2(dy, dx);
    const knobX = Math.cos(angle) * length;
    const knobY = Math.sin(angle) * length;
    stick.dx = knobX / stick.max;
    stick.dy = knobY / stick.max;
    ui.stickKnob.style.transform = `translate(-50%, -50%) translate(${knobX}px, ${knobY}px)`;
  }

  ui.stick.addEventListener("pointerdown", (event) => {
    claimTouch(event);
    stick.active = true;
    stick.id = event.pointerId;
    const rect = ui.stick.getBoundingClientRect();
    stick.centerX = rect.left + rect.width / 2;
    stick.centerY = rect.top + rect.height / 2;
    stick.max = Math.max(36, Math.min(rect.width, rect.height) * 0.36);
    if (ui.stick.setPointerCapture) ui.stick.setPointerCapture(event.pointerId);
    updateStick(event);
  }, { passive: false });
  ui.stick.addEventListener("pointermove", updateStick, { passive: false });
  window.addEventListener("pointermove", updateStick, { passive: false });
  function resetStick(event) {
    const isPointerEvent = event && "pointerId" in event;
    if (isPointerEvent && stick.id !== null && event.pointerId !== stick.id) return;
    if (!stick.active && stick.id === null) return;
    if (isPointerEvent) claimTouch(event);
    if (stick.id !== null && ui.stick.releasePointerCapture) {
      try {
        ui.stick.releasePointerCapture(stick.id);
      } catch {
        // The browser may have already released capture.
      }
    }
    stick.active = false;
    stick.id = null;
    stick.dx = 0;
    stick.dy = 0;
    ui.stickKnob.style.transform = "translate(-50%, -50%)";
  }
  ui.stick.addEventListener("pointerup", resetStick, { passive: false });
  ui.stick.addEventListener("pointercancel", resetStick, { passive: false });
  window.addEventListener("pointerup", resetStick, { passive: false });
  window.addEventListener("pointercancel", resetStick, { passive: false });
  window.addEventListener("blur", resetStick);

  resize();
  setMode("menu");
  updateHud();
  requestAnimationFrame((now) => {
    lastTime = now;
    requestAnimationFrame(tick);
  });
})();
