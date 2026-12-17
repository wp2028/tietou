/* 铁头小虎 · 原创芯片音乐与音效（Web Audio 实时合成，不含任何音频文件） */
(function () {
  'use strict';
  var S = (window.SND = {});
  var ac = null, master = null, sfxBus = null, noiseBuf = null, waves = {};
  var muted = false, VOL = 0.5;
  S.ok = false;

  S.init = function () {
    if (ac) return true;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      ac = new AC();
      master = ac.createGain();
      master.gain.value = muted ? 0 : VOL;
      master.connect(ac.destination);
      sfxBus = ac.createGain();
      sfxBus.gain.value = 0.8;
      sfxBus.connect(master);
      var len = ac.sampleRate;
      noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      if (ac.createPeriodicWave) {
        waves.p12 = pulse(0.125);
        waves.p25 = pulse(0.25);
        waves.p50 = pulse(0.5);
      }
      S.ok = true;
    } catch (e) {
      ac = null;
      S.ok = false;
    }
    return S.ok;
  };
  function pulse(duty) {
    var n = 48, re = new Float32Array(n), im = new Float32Array(n);
    for (var k = 1; k < n; k++) re[k] = (2 / (k * Math.PI)) * Math.sin(Math.PI * k * duty);
    return ac.createPeriodicWave(re, im);
  }
  S.unlock = function () {
    if (!S.init()) return;
    try {
      if (ac.state !== 'running') ac.resume();
      var b = ac.createBuffer(1, 1, 22050), s = ac.createBufferSource();
      s.buffer = b;
      s.connect(ac.destination);
      s.start(0);
    } catch (e) { /* 忽略 */ }
  };
  S.suspend = function () { try { if (ac && ac.state === 'running') ac.suspend(); } catch (e) { /* 忽略 */ } };
  S.resume = function () { try { if (ac && ac.state !== 'running' && ac.state !== 'closed') ac.resume(); } catch (e) { /* 忽略 */ } };
  S.running = function () { return !!ac && ac.state === 'running'; };
  S.setMute = function (m) {
    muted = !!m;
    if (master) master.gain.setValueAtTime(muted ? 0 : VOL, ac.currentTime);
  };
  S.muted = function () { return muted; };

  function mf(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  var NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function n2m(s) {
    var m = /^([A-G])(#|b)?(-?\d)$/.exec(s);
    if (!m) return null;
    return 12 * (parseInt(m[3], 10) + 1) + NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  }
  function setWave(o, w) {
    if (waves[w]) o.setPeriodicWave(waves[w]);
    else o.type = w === 'tri' ? 'triangle' : w === 'p50' || w === 'p25' || w === 'p12' ? 'square' : w;
  }
  function tone(w, f, t, dur, v, bus, f1) {
    var o = ac.createOscillator(), g = ac.createGain();
    setWave(o, w);
    o.frequency.setValueAtTime(f, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(v, t);
    g.gain.setValueAtTime(v, t + Math.max(0.005, dur - 0.025));
    g.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(g);
    g.connect(bus || sfxBus);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
  function decay(w, f, t, dur, v, f1, bus) {
    var o = ac.createOscillator(), g = ac.createGain();
    setWave(o, w);
    o.frequency.setValueAtTime(f, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g);
    g.connect(bus || sfxBus);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
  function noise(t, dur, v, type, freq, bus, rate) {
    var s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf;
    s.loop = true;
    s.playbackRate.value = rate || 1;
    f.type = type || 'highpass';
    f.frequency.value = freq || 1000;
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f);
    f.connect(g);
    g.connect(bus || sfxBus);
    s.start(t, Math.random() * 0.5);
    s.stop(t + dur + 0.02);
  }

  /* ---------- 曲谱（全部原创；时值单位为 16 分音符） ---------- */
  function bars(arr) { return arr.join(' '); }
  var SONGS = {
    day: {
      bpm: 140, loop: true, vol: 0.42,
      tracks: [
        { w: 'p25', v: 0.22, s: bars([
          'D5:2 E5:2 G5:2 E5:2', 'D5:2 B4:2 D5:4', 'E5:2 G5:2 A5:2 G5:2', 'E5:4 -:4',
          'D5:2 E5:1 D5:1 B4:2 A4:2', 'G4:2 A4:2 B4:2 D5:2', 'E5:2 D5:2 B4:2 A4:2', 'G4:4 -:4',
          'B4:2 B4:2 D5:2 B4:2', 'A4:2 G4:2 A4:4', 'B4:2 D5:2 E5:2 D5:2', 'B4:4 -:4',
          'G5:2 E5:2 D5:2 E5:2', 'G5:2 A5:2 G5:4', 'E5:2 D5:1 E5:1 D5:2 B4:2', 'D5:6 -:2']) },
        { w: 'p12', v: 0.1, s: bars([
          'B4:2 -:2 D5:2 -:2', 'B4:2 -:2 G4:4', 'C5:2 -:2 E5:2 -:2', 'C5:4 -:4',
          'A4:2 -:2 G4:2 -:2', 'D4:2 -:2 G4:2 -:2', 'C5:2 -:2 G4:2 -:2', 'D4:4 -:4',
          'G4:2 -:2 B4:2 -:2', 'F#4:2 -:2 F#4:4', 'G4:2 -:2 B4:2 -:2', 'G4:4 -:4',
          'E5:2 -:2 C5:2 -:2', 'E5:2 -:2 E5:4', 'C5:2 -:2 A4:2 -:2', 'A4:6 -:2']) },
        { w: 'tri', v: 0.3, s: bars([
          'G2:2 D3:2 G2:2 D3:2', 'G2:2 D3:2 G2:2 D3:2', 'C3:2 G2:2 C3:2 G2:2', 'C3:2 G2:2 C3:2 G2:2',
          'D3:2 A2:2 D3:2 A2:2', 'G2:2 D3:2 G2:2 D3:2', 'C3:2 G2:2 D3:2 A2:2', 'G2:2 D3:2 G2:4',
          'E3:2 B2:2 E3:2 B2:2', 'D3:2 A2:2 D3:2 A2:2', 'E3:2 B2:2 E3:2 B2:2', 'E3:2 B2:2 E3:2 B2:2',
          'C3:2 G2:2 C3:2 G2:2', 'C3:2 G2:2 C3:2 G2:2', 'D3:2 A2:2 D3:2 A2:2', 'D3:2 A2:2 D3:2 F#3:2']) },
        { w: 'nz', v: 0.18, s: 'k:2 h:2 s:2 h:2 '.repeat(16).trim() }
      ]
    },
    cave: {
      bpm: 112, loop: true, vol: 0.45,
      tracks: [
        { w: 'p12', v: 0.2, s: bars([
          'A3:1 -:1 C4:1 -:1 E4:1 -:1 D4:1 -:1', 'C4:1 -:1 A3:1 -:1 G3:2 -:2', 'A3:1 -:1 C4:1 -:1 E4:1 -:1 G4:1 -:1', 'E4:2 D4:2 -:4',
          'A4:1 -:1 G4:1 -:1 E4:1 -:1 D4:1 -:1', 'E4:1 -:1 C4:1 -:1 D4:2 -:2', 'C4:1 -:1 A3:1 -:1 C4:1 D4:1 E4:1 -:1', 'A3:4 -:4']) },
        { w: 'tri', v: 0.32, s: bars([
          'A1:2 -:2 E2:2 -:2', 'A1:2 -:2 E2:2 -:2', 'A1:2 -:2 E2:2 -:2', 'A1:2 -:2 E2:2 -:2',
          'D2:2 -:2 A1:2 -:2', 'D2:2 -:2 A1:2 -:2', 'E2:2 -:2 E2:2 -:2', 'A1:4 -:4']) },
        { w: 'nz', v: 0.12, s: 'k:4 h:4 '.repeat(8).trim() }
      ]
    },
    temple: {
      bpm: 150, loop: true, vol: 0.42,
      tracks: [
        { w: 'p25', v: 0.2, s: bars(['D4:1 F4:1 G4:1 A4:1 G#4:2 A4:2', 'C5:1 A4:1 G4:1 F4:1 D4:4', 'D4:1 F4:1 G4:1 A4:1 C5:2 D5:2', 'C5:1 A4:1 G#4:1 G4:1 F4:2 E4:2']) },
        { w: 'tri', v: 0.32, s: bars(['D2:1 D2:1 D3:1 D2:1 D2:1 D2:1 D3:1 D2:1', 'D2:1 D2:1 D3:1 D2:1 D2:1 D2:1 D3:1 D2:1', 'D2:1 D2:1 D3:1 D2:1 D2:1 D2:1 D3:1 D2:1', 'A1:1 A1:1 A2:1 A1:1 A1:1 A2:1 C#2:1 E2:1']) },
        { w: 'nz', v: 0.2, s: 'd:2 h:2 d:1 d:1 s:2 '.repeat(4).trim() }
      ]
    },
    star: {
      bpm: 180, loop: true, vol: 0.42,
      tracks: [
        { w: 'p50', v: 0.16, s: bars(['C5:1 -:1 C5:1 D5:1 E5:1 -:1 G5:1 -:1', 'A5:1 G5:1 E5:1 D5:1 C5:1 D5:1 E5:2']) },
        { w: 'tri', v: 0.3, s: bars(['C3:1 -:1 G2:1 -:1 C3:1 -:1 G2:1 -:1', 'F2:1 -:1 C3:1 -:1 G2:1 -:1 B2:1 -:1']) },
        { w: 'nz', v: 0.16, s: 'k:1 h:1 s:1 h:1 '.repeat(4).trim() }
      ]
    },
    clear: { bpm: 160, loop: false, vol: 0.45, tracks: [
      { w: 'p25', v: 0.22, s: 'G4:2 B4:2 D5:2 G5:3 -:1 E5:2 F#5:2 G5:6 -:2' },
      { w: 'p12', v: 0.1, s: 'D4:2 G4:2 B4:2 D5:3 -:1 C5:2 D5:2 B4:6 -:2' },
      { w: 'tri', v: 0.3, s: 'G2:2 D3:2 G3:2 B2:4 C3:2 D3:2 G2:6 -:2' }] },
    die: { bpm: 120, loop: false, vol: 0.45, tracks: [
      { w: 'p25', v: 0.22, s: 'B4:2 A4:1 G4:1 E4:4 -:2 D4:2 E4:2 D4:6' },
      { w: 'tri', v: 0.3, s: 'E3:4 C3:4 -:2 G2:4 G2:6' }] },
    over: { bpm: 96, loop: false, vol: 0.45, tracks: [
      { w: 'p25', v: 0.22, s: 'E4:3 D4:3 C4:3 A3:3 G3:4 A3:8' },
      { w: 'tri', v: 0.3, s: 'A2:6 F2:6 E2:4 A1:8' }] },
    hurry: { bpm: 180, loop: false, vol: 0.45, tracks: [
      { w: 'p50', v: 0.18, s: 'E5:1 G5:1 A5:1 -:1 F5:1 A5:1 B5:1 -:1 G5:1 B5:1 D6:1 -:1 D6:4' },
      { w: 'tri', v: 0.3, s: 'E3:4 F3:4 G3:4 D3:4' }] },
    castle: { bpm: 132, loop: false, vol: 0.45, tracks: [
      { w: 'p25', v: 0.22, s: 'D5:2 B4:2 G4:2 A4:2 B4:2 D5:2 E5:4 D5:8' },
      { w: 'tri', v: 0.3, s: 'G2:4 E2:4 C3:4 D3:4 G2:8' }] },
    ending: { bpm: 132, loop: true, vol: 0.42, tracks: [
      { w: 'p25', v: 0.2, s: bars(['G4:2 B4:2 D5:2 E5:2', 'D5:2 B4:2 G4:4', 'A4:2 B4:2 D5:2 E5:2', 'G5:6 -:2', 'E5:2 G5:2 E5:2 D5:2', 'B4:2 D5:2 B4:2 A4:2', 'G4:2 A4:2 B4:2 A4:2', 'G4:6 -:2']) },
      { w: 'tri', v: 0.3, s: bars(['G2:2 D3:2 G2:2 D3:2', 'G2:2 D3:2 G2:2 D3:2', 'D3:2 A2:2 D3:2 A2:2', 'C3:2 G2:2 C3:2 G2:2', 'C3:2 G2:2 C3:2 G2:2', 'G2:2 D3:2 G2:2 D3:2', 'D3:2 A2:2 D3:2 A2:2', 'G2:2 D3:2 G2:4']) },
      { w: 'nz', v: 0.16, s: 'k:2 h:2 s:2 h:2 '.repeat(8).trim() }] }
  };
  var PARSED = {};
  function parse(name) {
    if (PARSED[name]) return PARSED[name];
    var def = SONGS[name];
    var out = { bpm: def.bpm, loop: def.loop, vol: def.vol, tracks: [] };
    def.tracks.forEach(function (tr) {
      var ev = tr.s.split(/\s+/).map(function (tok) {
        var p = tok.split(':'), d = parseInt(p[1], 10) || 1;
        if (tr.w === 'nz') return { n: p[0] === '-' ? null : p[0], d: d };
        return { n: p[0] === '-' ? null : n2m(p[0]), d: d };
      });
      out.tracks.push({ w: tr.w, v: tr.v, ev: ev });
    });
    PARSED[name] = out;
    return out;
  }
  S.songLen = function (name) {
    return parse(name).tracks.map(function (t) { return t.ev.reduce(function (a, e) { return a + e.d; }, 0); });
  };

  var song = null;
  S.play = function (name, opt) {
    opt = opt || {};
    S.stop();
    if (!ac || !SONGS[name]) return;
    var def = parse(name);
    var bus = ac.createGain();
    bus.gain.value = def.vol;
    bus.connect(master);
    var t0 = ac.currentTime + 0.06;
    song = {
      name: name, def: def, bus: bus, tempo: opt.tempo || 1, onEnd: opt.onEnd || null, paused: false,
      tracks: def.tracks.map(function (t) { return { t: t, i: 0, next: t0, done: false, sched: [] }; })
    };
  };
  S.current = function () { return song ? song.name : null; };
  S.setTempo = function (x) { if (song) song.tempo = x; };
  S.stop = function () {
    if (!song) return;
    var b = song.bus;
    try {
      b.gain.cancelScheduledValues(ac.currentTime);
      b.gain.setValueAtTime(b.gain.value, ac.currentTime);
      b.gain.linearRampToValueAtTime(0, ac.currentTime + 0.03);
    } catch (e) { /* 忽略 */ }
    setTimeout(function () { try { b.disconnect(); } catch (e) { /* 忽略 */ } }, 120);
    song = null;
  };
  S.pause = function () {
    if (!song || song.paused || !ac) return;
    var now = ac.currentTime;
    song.tracks.forEach(function (tr) {
      var first = null;
      for (var k = 0; k < tr.sched.length; k++) if (tr.sched[k].t >= now) { first = tr.sched[k]; break; }
      if (first) { tr.i = first.i; tr.off = first.t - now; tr.done = false; }
      else tr.off = Math.max(0, tr.next - now);
      tr.sched = [];
    });
    var b = song.bus;
    try { b.gain.setValueAtTime(0, now); } catch (e) { /* 忽略 */ }
    setTimeout(function () { try { b.disconnect(); } catch (e) { /* 忽略 */ } }, 50);
    song.paused = true;
  };
  S.resumeSong = function () {
    if (!song || !song.paused || !ac) return;
    var bus = ac.createGain();
    bus.gain.value = song.def.vol;
    bus.connect(master);
    song.bus = bus;
    var now = ac.currentTime + 0.05;
    song.tracks.forEach(function (tr) { tr.next = now + (tr.off || 0); });
    song.paused = false;
  };
  function playEv(tr, ev, t, dur, bus) {
    if (ev.n === null) return;
    var v = tr.t.v, w = tr.t.w;
    if (w === 'nz') {
      if (ev.n === 'h') noise(t, 0.04, v * 0.5, 'highpass', 7000, bus);
      else if (ev.n === 's') noise(t, 0.12, v, 'bandpass', 1800, bus);
      else if (ev.n === 'k') { decay('triangle', 160, t, 0.12, v * 1.6, 45, bus); }
      else if (ev.n === 'd') { decay('sine', 120, t, 0.28, v * 2.2, 55, bus); noise(t, 0.08, v * 0.6, 'lowpass', 500, bus); }
      return;
    }
    tone(w, mf(ev.n), t, dur * 0.9, v, bus);
  }
  S.tick = function () {
    if (!song || !ac || song.paused) return;
    var ahead = ac.currentTime + 0.12, sx = 60 / song.def.bpm / 4 / song.tempo, alive = false, endAt = 0;
    for (var k = 0; k < song.tracks.length; k++) {
      var tr = song.tracks[k];
      while (!tr.done && tr.next < ahead) {
        var ev = tr.t.ev[tr.i], dur = ev.d * sx;
        playEv(tr, ev, tr.next, dur, song.bus);
        tr.sched.push({ t: tr.next, i: tr.i });
        if (tr.sched.length > 24) tr.sched.shift();
        tr.next += dur;
        tr.i++;
        if (tr.i >= tr.t.ev.length) {
          if (song.def.loop) tr.i = 0;
          else tr.done = true;
        }
      }
      if (!tr.done) alive = true;
      endAt = Math.max(endAt, tr.next);
    }
    if (!alive && ac.currentTime >= endAt) {
      var cb = song.onEnd;
      song = null;
      if (cb) cb();
    }
  };

  /* ---------- 音效 ---------- */
  S.fx = function (name) {
    if (!ac || muted) return;
    var t = ac.currentTime + 0.005, i;
    switch (name) {
      case 'jump': decay('p25', 330, t, 0.16, 0.16, 880); break;
      case 'jumpBig': decay('p25', 250, t, 0.18, 0.16, 700); break;
      case 'coin': tone('p50', 1175, t, 0.05, 0.12); decay('p25', 1760, t + 0.05, 0.3, 0.13); break;
      case 'bump': decay('triangle', 140, t, 0.1, 0.4, 70); noise(t, 0.05, 0.1, 'lowpass', 800); break;
      case 'break': noise(t, 0.3, 0.3, 'lowpass', 2400); decay('p50', 300, t, 0.15, 0.1, 90); break;
      case 'sprout': for (i = 0; i < 6; i++) tone('p25', 392 * Math.pow(1.12, i), t + i * 0.05, 0.05, 0.1); break;
      case 'power': [523, 659, 784, 1047, 784, 1047, 1319].forEach(function (f, k) { tone('p25', f, t + k * 0.045, 0.05, 0.13); }); break;
      case 'oneup': [1047, 1319, 1568, 2093, 1568, 2093].forEach(function (f, k) { tone('p50', f, t + k * 0.07, 0.07, 0.11); }); break;
      case 'stomp': noise(t, 0.06, 0.2, 'bandpass', 1200); decay('p50', 620, t, 0.1, 0.12, 180); break;
      case 'kick': noise(t, 0.04, 0.2, 'highpass', 3000); decay('p25', 500, t, 0.08, 0.12, 1000); break;
      case 'throw': decay('p12', 900, t, 0.06, 0.12, 1800); break;
      case 'pop': noise(t, 0.12, 0.34, 'highpass', 2500); decay('p50', 1400, t, 0.04, 0.1, 400); break;
      case 'shrink': [880, 660, 494, 392, 330].forEach(function (f, k) { tone('p25', f, t + k * 0.06, 0.06, 0.13); }); break;
      case 'jar': for (i = 0; i < 7; i++) decay('sine', 260 + Math.random() * 380, t + i * 0.07, 0.07, 0.22, 140); break;
      case 'vine': for (i = 0; i < 10; i++) tone('tri', 300 + i * 60, t + i * 0.05, 0.05, 0.18); break;
      case 'boom': noise(t, 0.6, 0.4, 'lowpass', 700); decay('triangle', 90, t, 0.4, 0.4, 40); break;
      case 'pause': tone('p50', 988, t, 0.06, 0.12); tone('p50', 1319, t + 0.08, 0.08, 0.12); break;
      case 'tick': tone('p50', 1568, t, 0.025, 0.06); break;
      case 'select': tone('p25', 1319, t, 0.04, 0.1); break;
      case 'fuse': noise(t, 1.2, 0.12, 'highpass', 5000); break;
      case 'crack': noise(t, 0.05, 0.3, 'highpass', 1800); break;
      case 'roar': decay('sawtooth', 110, t, 0.6, 0.12, 60); noise(t, 0.5, 0.15, 'lowpass', 600); break;
      case 'nfire': noise(t, 0.35, 0.16, 'bandpass', 900); break;
      case 'hit': decay('p50', 300, t, 0.1, 0.14, 120); break;
      case 'launch': noise(t, 0.2, 0.2, 'lowpass', 1200); decay('triangle', 200, t, 0.2, 0.3, 80); break;
      case 'blow': noise(t, 0.6, 0.25, 'bandpass', 800, null, 0.6); break;
      case 'boot': [523, 784, 1047, 1568].forEach(function (f, k) { tone('p25', f, t + k * 0.08, 0.1, 0.12); }); break;
      case 'boing': decay('triangle', 220, t, 0.18, 0.4, 520); break;
      default: break;
    }
  };
})();
