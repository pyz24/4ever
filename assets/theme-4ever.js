// 4ever.ai.id — tombol SOUND (lo-fi ambience Web Audio, tanpa file audio).
// Sama seperti di homepage: pad jazzy + vinyl crackle + drum pelan. Tombol = on/off.
(function () {
  var btn = document.getElementById('soundBtn');
  if (!btn) return;
  var label = document.getElementById('soundLabel');
  var on = false;
  var ctx = null, master = null, crackle = null, timer = null, noiseBuf = null;
  var chords = [
    [130.81, 164.81, 196.00, 246.94], // Cmaj7
    [110.00, 130.81, 164.81, 196.00], // Am7
    [87.31, 110.00, 130.81, 164.81],  // Fmaj7
    [98.00, 123.47, 146.83, 174.61]   // G7
  ];
  var BPM = 72, BEAT = 60 / BPM, BAR = BEAT * 4;
  var nextBar = 0, barIdx = 0;
  function makeNoise() {
    var len = ctx.sampleRate * 2;
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = buf.getChannelData(0), last = 0;
    for (var i = 0; i < len; i++) {
      var w = Math.random() * 2 - 1;
      last = (last + 0.02 * w) / 1.02;
      d[i] = last * 3.2;
    }
    return buf;
  }
  function playChord(freqs, t) {
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 850; lp.Q.value = 0.4;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.05, t + 0.9);
    g.gain.setValueAtTime(0.05, t + BAR - 0.9);
    g.gain.linearRampToValueAtTime(0, t + BAR);
    lp.connect(g); g.connect(master);
    freqs.forEach(function (f) {
      [0, 4].forEach(function (det) {
        var o = ctx.createOscillator();
        o.type = 'triangle'; o.frequency.value = f; o.detune.value = det;
        o.connect(lp); o.start(t); o.stop(t + BAR + 0.05);
      });
    });
  }
  function kick(t) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(110, t);
    o.frequency.exponentialRampToValueAtTime(45, t + 0.16);
    g.gain.setValueAtTime(0.5, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.25);
  }
  function hat(t, vol) {
    var src = ctx.createBufferSource(); src.buffer = noiseBuf;
    var f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7500;
    var g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    src.connect(f); f.connect(g); g.connect(master); src.start(t); src.stop(t + 0.06);
  }
  function snare(t) {
    var src = ctx.createBufferSource(); src.buffer = noiseBuf;
    var f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 0.8;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.10, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    src.connect(f); f.connect(g); g.connect(master); src.start(t); src.stop(t + 0.15);
  }
  function pop(t) {
    var src = ctx.createBufferSource(); src.buffer = noiseBuf;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.06, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.012);
    src.connect(g); g.connect(master); src.start(t); src.stop(t + 0.02);
  }
  function scheduleBar(t) {
    playChord(chords[barIdx % 4], t);
    for (var b = 0; b < 4; b++) {
      var bt = t + b * BEAT;
      if (b === 0 || b === 2) kick(bt);
      if (b === 1 || b === 3) snare(bt);
      hat(bt, 0.045);
      hat(bt + BEAT * 0.5 + 0.07, 0.025);
      if (Math.random() < 0.35) pop(bt + Math.random() * BEAT);
    }
    barIdx++;
  }
  function start() {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      noiseBuf = makeNoise();
      window.__lofiCtx = ctx;
    }
    if (ctx.state === 'suspended') ctx.resume();
    master = ctx.createGain();
    master.gain.setValueAtTime(0, ctx.currentTime);
    master.gain.linearRampToValueAtTime(0.4, ctx.currentTime + 1.5);
    master.connect(ctx.destination);
    crackle = ctx.createBufferSource(); crackle.buffer = noiseBuf; crackle.loop = true;
    var cf = ctx.createBiquadFilter(); cf.type = 'bandpass'; cf.frequency.value = 2800; cf.Q.value = 0.6;
    var cg = ctx.createGain(); cg.gain.value = 0.012;
    crackle.connect(cf); cf.connect(cg); cg.connect(master); crackle.start();
    nextBar = ctx.currentTime + 0.1; barIdx = 0;
    timer = setInterval(function () {
      while (nextBar < ctx.currentTime + 0.6) {
        scheduleBar(nextBar);
        nextBar += BAR;
      }
    }, 200);
    [523.25, 783.99].forEach(function (f, k) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      var t = ctx.currentTime + 0.05 + k * 0.12;
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.12, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.8);
    });
    window.__lofiOn = true;
  }
  function stop() {
    clearInterval(timer); timer = null;
    var m = master, c = ctx;
    if (crackle) { try { crackle.stop(); } catch (e) {} crackle = null; }
    if (m) m.gain.linearRampToValueAtTime(0, c.currentTime + 0.5);
    setTimeout(function () {
      if (m) m.disconnect();
      if (c && c.state === 'running') c.suspend();
    }, 600);
    master = null;
    window.__lofiOn = false;
  }
  btn.addEventListener('click', function () {
    on = !on;
    label.textContent = on ? 'Sound on' : 'Sound off';
    btn.classList.toggle('on', on);
    try { if (on) start(); else stop(); } catch (e) { label.textContent = 'Sound off'; on = false; btn.classList.remove('on'); }
  });
})();

// Menu overlay ala homepage (tombol MENU di nav). Guarded: tidak jalan kalau elemen tidak ada.
(function () {
  var overlay = document.getElementById('menuOverlay');
  var btn = document.getElementById('menuBtn');
  var close = document.getElementById('menuClose');
  if (!overlay || !btn) return;
  function openMenu() { overlay.classList.add('open'); overlay.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden'; }
  function closeMenu() { overlay.classList.remove('open'); overlay.setAttribute('aria-hidden', 'true'); document.body.style.overflow = ''; }
  btn.addEventListener('click', openMenu);
  if (close) close.addEventListener('click', closeMenu);
  overlay.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', closeMenu); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });
})();

// Jam legal "DIBANGUN DENGAN" (WIB, HH:MM) — live, sama di semua halaman.
// Guarded: tidak jalan kalau #builtTime tidak ada.
(function () {
  var el = document.getElementById('builtTime');
  if (!el) return;
  function tick() {
    var jam = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Jakarta' }).replace(/\./g, ':');
    el.textContent = 'DIBANGUN DENGAN 💜 · TGL ' + jam;
  }
  tick();
  setInterval(tick, 30000);
})();

// Teks pill "Available for" berputar — sama di semua halaman.
// Guarded: tidak jalan kalau #availPill/#availTxt tidak ada.
(function () {
  var pill = document.getElementById('availPill');
  var txt = document.getElementById('availTxt');
  if (!pill || !txt) return;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;
  var items = [
    ['Riset YouTube', 'https://www.youtube.com/@noorpyz'],
    ['Video AI', 'https://4ever.ai.id/#layanan'],
    ['Musik Gratis', 'https://4ever.ai.id/#layanan'],
    ['Tools Gratis', 'https://4ever.ai.id/#layanan'],
    ['Situs Web', 'https://4ever.ai.id/#layanan'],
    ['Chat Grup Muse', 'https://4ever.ai.id/#layanan'],
    ['Auto Follower IG', 'https://4ever.ai.id/auto-follower.html'],
    ['Multi Muse', 'https://4ever.ai.id/multi-muse.html']
  ];
  var i = 0;
  setInterval(function () {
    if (document.hidden) return;
    txt.classList.add('swap');
    setTimeout(function () {
      i = (i + 1) % items.length;
      txt.textContent = items[i][0];
      pill.setAttribute('href', items[i][1]);
      txt.classList.remove('swap');
    }, 350);
  }, 2400);
})();

// Reveal saat scroll — salinan dari index.html (tanpa parallax hero, karena
// .silhouette/.hero-name hanya ada di homepage; menyalin parallax-nya akan
// throw di halaman lain). Aturan CSS-nya ada di theme-4ever.css (.js .reveal).
(function () {
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) return;
  document.documentElement.classList.add('js');
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0.15 });
  document.querySelectorAll('.reveal').forEach(function (el) { io.observe(el); });
})();
