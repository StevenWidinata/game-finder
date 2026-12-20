// The playful layer: stickers you can throw, two pets, and sound effects.
// Nothing here is needed to use the site, and it stays off screen readers.
(() => {
  "use strict";
  const desk = document.getElementById("desk");
  const toysEl = document.getElementById("toys");
  const lawn = document.getElementById("lawn");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  // Fill in every <img data-sprite="…">
  document.querySelectorAll("img[data-sprite]").forEach(img => { img.src = Art.sprite(img.dataset.sprite).src; });

  // The title is written stroke by stroke, so each stroke needs its turn.
  document.querySelectorAll(".title path").forEach((p, i) => { p.setAttribute("pathLength", "1"); p.style.setProperty("--n", i); });

  // ---------- Sound (off until you turn it on) ----------
  let ctx = null;
  const Sfx = {
    on: false,
    beep(freq, at, len, type = "square", vol = .05, to = freq) {
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      o.frequency.exponentialRampToValueAtTime(to, t + len);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(.0001, t + len);
      o.connect(g).connect(ctx.destination);
      o.start(t); o.stop(t + len + .02);
    },
    play(name) {
      if (!Sfx.on) return;
      try {
        ctx ||= new (window.AudioContext || window.webkitAudioContext)();
        if (ctx.state === "suspended") ctx.resume();
        const b = Sfx.beep;
        if (name === "coin") { b(988, 0, .08); b(1319, .08, .28); }
        else if (name === "flip") { b(500, 0, .5, "triangle", .07, 1500); }
        else if (name === "open") { b(330, 0, .06); b(494, .05, .09); }
        else if (name === "close") { b(392, 0, .06); b(262, .05, .09); }
        else if (name === "grab") { b(240, 0, .06, "triangle", .12, 420); }
        else if (name === "drop") { b(260, 0, .09, "triangle", .12, 130); }
        else if (name === "pet") { b(620, 0, .09, "square", .04, 900); b(760, .1, .12, "square", .04, 520); }
        else b(660, 0, .03, "square", .03);
      } catch { /* no audio here, carry on quietly */ }
    },
  };

  // ---------- Stickers ----------
  // x and y are where the sticker's middle sits, as a share of the desk.
  // `phone` is the spot on a narrow screen; without one the sticker stays home.
  const STICKERS = [
    { name: "folder", file: "folder", scale: 3, x: .09, y: .18 },
    { name: "tiles", file: "fun.tiles", scale: 4, x: .9, y: .16, phone: [.84, .045], small: 2 },
    { name: "globe", file: "globe", scale: 4, x: .06, y: .5, phone: [.12, .048], small: 2 },
    { name: "crown", file: "queen", scale: 4, x: .145, y: .79, phone: [.13, .83], small: 2.5 },
    { name: "gamepad", file: "gamepad", scale: 4, x: .93, y: .74, phone: [.86, .83], small: 2.5 },
    { name: "cursor", file: "cursor", scale: 4, x: .94, y: .45 },
    { name: "note", file: "song", scale: 4, x: .82, y: .86 },
    { name: "piece", file: "puzzle", scale: 3, x: .23, y: .08 },
    { name: "sparkle", file: "sparkle", scale: 4, x: .77, y: .07 },
  ];
  const narrow = matchMedia("(max-width: 760px)");
  let toys = [];
  let size = { w: 0, h: 0 };

  function layToys() {
    size = { w: toysEl.clientWidth, h: toysEl.clientHeight };
    toys = [];
    // Phones show fewer, and short phones have no free space above the search bar.
    const room = document.getElementById("jumpSearch").getBoundingClientRect().top - desk.getBoundingClientRect().top;
    const fits = s => !narrow.matches || (s.phone && (room > 60 || s.phone[1] > .1));
    toysEl.replaceChildren(...STICKERS.filter(fits).map((s, i) => {
      const art = Art.sprite(s.name), k = narrow.matches ? s.small : s.scale;
      const w = Math.round(art.w * k), h = Math.round(art.h * k);
      const el = document.createElement("div");
      el.className = "toy";
      el.dataset.size = `${w} × ${h}`;
      el.style.setProperty("--n", i);
      const img = new Image(w, h); img.src = art.src; img.alt = ""; img.draggable = false;
      const label = document.createElement("b"); label.textContent = `${s.file}.png`;
      el.append(img, label, ...Array.from({ length: 4 }, () => document.createElement("i")));
      const [px, py] = narrow.matches ? s.phone : [s.x, s.y];
      const toy = { el, w: w + 12, h: h + 12, x: px * size.w - w / 2 - 6, y: py * size.h - h / 2 - 6, vx: 0, vy: 0, held: false };
      keepInside(toy); place(toy);
      el.addEventListener("pointerdown", e => grab(e, toy));
      toys.push(toy);
      return el;
    }));
  }
  const place = t => { t.el.style.transform = `translate(${t.x}px, ${t.y}px)`; };
  function keepInside(t) {
    const maxX = size.w - t.w, maxY = size.h - t.h;
    if (t.x < 0 || t.x > maxX) { t.x = Math.max(0, Math.min(maxX, t.x)); t.vx *= -.5; }
    if (t.y < 0 || t.y > maxY) { t.y = Math.max(0, Math.min(maxY, t.y)); t.vy *= -.5; }
  }
  function grab(e, t) {
    if (e.button > 0) return;
    e.preventDefault();
    t.held = true; t.vx = t.vy = 0;
    const dx = e.clientX - t.x, dy = e.clientY - t.y;
    let last = { x: e.clientX, y: e.clientY, at: e.timeStamp };
    t.el.classList.add("held");
    t.el.setPointerCapture(e.pointerId);
    Sfx.play("grab");
    const move = m => {
      const dt = Math.max(1, m.timeStamp - last.at);
      t.vx = t.vx * .4 + (m.clientX - last.x) / dt * 16 * .6;
      t.vy = t.vy * .4 + (m.clientY - last.y) / dt * 16 * .6;
      last = { x: m.clientX, y: m.clientY, at: m.timeStamp };
      t.x = m.clientX - dx; t.y = m.clientY - dy;
      place(t);
    };
    const end = u => {
      t.el.removeEventListener("pointermove", move);
      t.el.removeEventListener("pointerup", end);
      t.el.removeEventListener("pointercancel", end);
      t.held = false;
      t.el.classList.remove("held");
      if (calm.matches || u.timeStamp - last.at > 80) t.vx = t.vy = 0;
      keepInside(t); place(t);
      Sfx.play("drop");
      wake();
    };
    t.el.addEventListener("pointermove", move);
    t.el.addEventListener("pointerup", end);
    t.el.addEventListener("pointercancel", end);
  }

  // ---------- Pets ----------
  const pets = [];
  let petsOn = true;
  let lastMove = 0;
  function addPet(kind, start, speed) {
    const a = Art.sprite(kind + "1"), b = Art.sprite(kind + "2"), k = 3;
    const el = document.createElement("div");
    el.className = "pet";
    const img = new Image(a.w * k, a.h * k); img.src = a.src; img.alt = ""; img.draggable = false;
    el.append(img);
    lawn.append(el);
    const pet = { el, img, frames: [a.src, b.src], frame: 0, w: a.w * k, at: start, x: 0, dir: speed > 0 ? 1 : -1, speed: Math.abs(speed), hop: 0 };
    el.addEventListener("pointerdown", () => { pet.hop = 1; Sfx.play("pet"); wake(); });
    pets.push(pet);
  }
  function layGrass() {
    const s = Art.sprite("flowers");
    lawn.querySelectorAll(".grass").forEach(g => g.remove());
    (narrow.matches ? [.06, .76] : [.2, .63, .93]).forEach(x => {
      const img = new Image(s.w * 3, s.h * 3); img.src = s.src; img.alt = ""; img.className = "grass"; img.style.left = x * 100 + "%";
      lawn.append(img);
    });
  }
  function stepPet(p, now, dt) {
    const max = lawn.clientWidth - p.w;
    if (p.x === 0 && p.at) { p.x = max * p.at; p.at = 0; }
    const dancing = petsOn && !calm.matches && now - lastMove > 2500;
    let y = 0;
    if (p.hop > 0) { p.hop = Math.max(0, p.hop - dt / 420); y = -Math.sin(p.hop * Math.PI) * 26; }
    else if (petsOn && !calm.matches) {
      const beat = Math.floor(now / 190);
      if (dancing) { // hop on the beat, turn around every other one
        y = beat % 2 ? -6 : 0;
        p.face = (beat >> 2) % 2 ? 1 : -1;
      } else {
        p.x += p.dir * p.speed * dt / 16;
        if (p.x <= 0) { p.x = 0; p.dir = 1; } else if (p.x >= max) { p.x = max; p.dir = -1; }
        p.face = p.dir;
      }
      if (p.frame !== beat % 2) { p.frame = beat % 2; p.img.src = p.frames[p.frame]; }
    }
    p.x = Math.min(p.x, Math.max(0, max));
    p.el.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(y)}px) scaleX(${p.face || p.dir})`;
  }

  // ---------- One loop, only while the desk is on screen and something moves ----------
  let raf = 0, prev = 0, visible = true;
  function wake() { if (!raf && visible && !document.hidden) { prev = performance.now(); raf = requestAnimationFrame(tick); } }
  function tick(now) {
    const dt = Math.min(50, now - prev); prev = now;
    let busy = petsOn && !calm.matches;
    for (const t of toys) {
      if (t.held || (Math.abs(t.vx) < .05 && Math.abs(t.vy) < .05)) continue;
      const f = dt / 16;
      t.x += t.vx * f; t.y += t.vy * f;
      t.vx *= .94 ** f; t.vy *= .94 ** f;
      keepInside(t); place(t);
      busy = true;
    }
    for (const p of pets) { stepPet(p, now, dt); if (p.hop) busy = true; }
    raf = busy && visible && !document.hidden ? requestAnimationFrame(tick) : 0;
  }

  addPet("cat", .34, .55);
  addPet("dog", .56, -.75);
  layGrass();
  layToys();
  // The real fonts change how much room there is, so lay the phone stickers out again.
  if (narrow.matches) document.fonts?.ready.then(() => { if (!toys.some(t => t.held)) layToys(); });
  addEventListener("pointermove", e => { lastMove = e.timeStamp; }, { passive: true });
  addEventListener("scroll", () => { lastMove = performance.now(); }, { passive: true });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); }).observe(desk);
  document.addEventListener("visibilitychange", wake);
  calm.addEventListener("change", wake);
  new ResizeObserver(() => {
    const w = toysEl.clientWidth;
    if (w !== size.w) { layToys(); layGrass(); wake(); } // phones change height when the address bar hides; ignore that
    else size.h = toysEl.clientHeight;
  }).observe(desk);
  wake();

  window.Toys = {
    Sfx,
    setPets(on) { petsOn = on; wake(); },
    get calm() { return calm.matches; },
  };
})();
