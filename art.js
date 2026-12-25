// All the pixel art on the site is drawn here, in code. No image files.
//   Art.sprite(name)  stickers, pets, coin, heart  -> { src, w, h }
//   Art.card(game)    the 32×22 picture that peeks out of a game's folder -> data URL
(() => {
  "use strict";

  const C = {
    k: "#16140f", w: "#ffffff", c: "#f4f1e6", b: "#2346e8", B: "#1731ad", l: "#a9bbff",
    r: "#e8402a", R: "#a82a1a", p: "#f7b9ae", y: "#f6bd2c", Y: "#c48412", L: "#ffe48a",
    o: "#e8963c", O: "#b4661d", g: "#2f9e5b", G: "#1b6b3c", s: "#b9b4a4", S: "#79756a",
    v: "#7a4fc4", t: "#2aa3a3", n: "#12204d", e: "#e4dfcf",
  };
  const col = c => C[c] || c;

  // 3×5 letters for the tiny pictures (each digit is one row, read as 3 bits)
  const FONT = {
    A: "75755", B: "65656", C: "74447", D: "65556", E: "74647", F: "74644", G: "74557", H: "55755",
    I: "72227", J: "11157", K: "55655", L: "44447", M: "57755", N: "75555", O: "75557", P: "75744",
    Q: "75571", R: "75655", S: "74717", T: "72222", U: "55557", V: "55552", W: "55575", X: "55255",
    Y: "55722", Z: "71247", 0: "75557", 1: "26227", 2: "71747", 3: "71717", 4: "55711", 5: "74717",
    6: "74757", 7: "71111", 8: "75757", 9: "75717", "+": "02720", "-": "00700", "=": "07070",
    "?": "71202", "$": "36236", ".": "00002", "#": "57575",
  };

  function pen(w, h) {
    const cv = document.createElement("canvas");
    cv.width = w; cv.height = h;
    const x = cv.getContext("2d");
    const p = {
      cv, w, h,
      r(a, b, c, d, f) { x.fillStyle = col(f); x.fillRect(a, b, c, d); return p; },
      bg(f) { return p.r(0, 0, w, h, f); },
      box(a, b, c, d, f, line = "k") { return p.r(a, b, c, d, line).r(a + 1, b + 1, c - 2, d - 2, f); },
      disc(cx, cy, rad, f) {
        x.fillStyle = col(f);
        for (let j = -rad; j <= rad; j++) for (let i = -rad; i <= rad; i++)
          if (i * i + j * j <= rad * rad + rad * .4) x.fillRect(cx + i, cy + j, 1, 1);
        return p;
      },
      line(a, b, c, d, f) {
        const n = Math.max(Math.abs(c - a), Math.abs(d - b)) || 1;
        for (let i = 0; i <= n; i++) p.r(Math.round(a + (c - a) * i / n), Math.round(b + (d - b) * i / n), 1, 1, f);
        return p;
      },
      path(pts, f) { for (let i = 1; i < pts.length; i++) p.line(...pts[i - 1], ...pts[i], f); return p; },
      t(str, a, b, f = "k") {
        for (const ch of String(str)) {
          [...(FONT[ch] || "")].forEach((n, j) => { for (let i = 0; i < 3; i++) if (n & (4 >> i)) p.r(a + i, b + j, 1, 1, f); });
          a += ch === " " ? 2 : 4;
        }
        return p;
      },
      // rows of little squares, one letter per colour ("." = skip)
      grid(rows, a, b, size = 3, gap = 1) {
        rows.forEach((row, j) => [...row].forEach((c, i) => { if (c !== ".") p.r(a + i * (size + gap), b + j * (size + gap), size, size, c); }));
        return p;
      },
      map(rows, a = 0, b = 0) { return p.grid(rows, a, b, 1, 0); },
    };
    return p;
  }

  // ---------- Sprites ----------
  const MAPS = {
    heart: [".rr...rr.", "rppr.rrrr", "rprrrrrrr", "rrrrrrrrr", ".rrrrrrr.", "..rrrrr..", "...rrr...", "....r...."],
    cursor: [
      "k...........", "kk..........", "kwk.........", "kwwk........", "kwwwk.......", "kwwwwk......", "kwwwwwk.....",
      "kwwwwwwk....", "kwwwwwwwk...", "kwwwwwwwwk..", "kwwwwwkkkkk.", "kwwkwwk.....", "kwk.kwwk....", "kk..kwwk....",
      "k....kwwk...", ".....kwwk...", "......kk....",
    ],
    crown: [
      ".......kk.......", "......kyyk......", ".k....kyyk....k.", "kyk..kyyyyk..kyk", "kyyk.kyyyyk.kyyk", "kyLykyyLyyykyyyk",
      "kyLyyyyLyyyyyyYk", "kyLyyyyyyyyyyyYk", "kyyyyyyyyyyyyyYk", "kyryyybyyyryyyYk", "kYYYYYYYYYYYYYYk", "kkkkkkkkkkkkkkkk",
    ],
    note: [
      ".....kkkkkkkk", ".....kbbbbbbk", ".....kbbbbbbk", ".....kkkkkkbk", ".....kbk..kbk", ".....kbk..kbk", ".....kbk..kbk",
      "..kkkkbk..kbk", ".kblbbbkkkkbk", "kblbbbbkblbbk", "kbbbbbbkbbbbk", ".kbbbbkkbbbbk", "..kkkk..kkkk.",
    ],
    gamepad: [
      "...kkkk........kkkk...", "..krrrrkkkkkkkkrrrrk..", ".krrrrrrrrrrrrrrrrrrk.", ".krrwrrrrrrrrrrrLrrrk.", "krrrwrrrrkrrkrrrrrrrrk",
      "krwwwwwrrrrrrrrLrrLrrk", "krrrwrrrrrrrrrrrrrrrRk", "krrrwrrrrrrrrrrrLrrRRk", "krrrrrrkkkkkkkkrrrrRRk", "krrrrrk........krrRRRk",
      ".krrrk..........kRRRk.", "..kkk............kkk..",
    ],
    sparkle: [
      ".....b.....", ".....b.....", "....blb....", "....blb....", "..bblwlbb..", "bblwwwwwlbb", "..bblwlbb..", "....blb....", "....blb....", ".....b.....", ".....b.....",
    ],
    flowers: [
      "....r.........r.....", "...rLr.......rLr....", "....r....r....r.....", "....g...rLr...g.....", ".g..g....r....g..g..", ".gg.gg...g...gg.gG..",
      "..gGgg.g.g.g.gGgG...", "..gGGggg.g.gggGGG...", "G..gGgGggGgGgGGg..gG", ".GggGGGgGGGgGGGGgGG.", "..GGGGGGGGGGGGGGGG..",
    ],
    piece: [
      "......kkkk......", ".....kggggk.....", ".....kggggk.....", "kkkkkkggggkkkkkk", "kgggggggggggggGk", "kgggggggggggggGk", "kgggggggggggggkkkk",
      "kggggggggggggggggGk", "kggggggggggggggggGk", "kgggggggggggggkkkk", "kgggggggggggggGk", "kgggggkkkkggggGk", "kgggGk....kggGGk", "kkkkkk....kkkkkk",
    ],
    cat1: [
      "................k...k.", ".kk............kok.kok", "kook...........kookook", "kok............kooooook", "kok...........kookookok", "kook..........kooooppok",
      ".kookkkkkkkkkkkooowwok.", "..kooOooOooOoooooowwk..", "...koOooOooOoooooook...", "...kooooooooooooowwk...", "...koowwwwwoooooowwk...",
      "...kookkkkkkkkkookkk...", "...kok.kok..kok.kok....", "...kwk.kwk..kwk.kwk....", "...kkk.kkk..kkk.kkk....",
    ],
    dog1: [
      "................kkkk..", "..............kkwwwwk.", ".k............kkwwkwkk", "kwk..........kkkwwwwwwk", "kwk..........kkkwwwwwkk", ".kwk.........kkkwwrrwk.",
      "..kwkkkkkkkkkkkwwwkkk..", "...kwwwkkkwwwwwrrrk....", "...kwwkkkkwwwwwwwwk....", "...kwwwkkwwwwkkwwwk....", "...kwwwwwwwwwkkwwwk....",
      "...kwwkkkkkkkkwwkk.....", "...kwk.kwk.kwk.kwk.....", "...kwk.kwk.kwk.kwk.....", "...kkk.kkk.kkk.kkk.....",
    ],
  };
  // second walking frame: same body, legs closer together
  MAPS.cat2 = [...MAPS.cat1.slice(0, 12), "....kokkok..kokkok....", "....kwkkwk..kwkkwk....", "....kkkkkk..kkkkkk...."];
  MAPS.dog2 = [...MAPS.dog1.slice(0, 12), "....kwkkwk.kwkkwk.....", "....kwkkwk.kwkkwk.....", "....kkkkkk.kkkkkk....."];

  const DRAWN = {
    coin() {
      const p = pen(25, 25).disc(12, 12, 12, "k").disc(12, 12, 11, "Y").disc(12, 11, 10, "y").disc(12, 12, 8, "Y").disc(12, 12, 7, "y");
      p.r(6, 4, 4, 1, "L").r(4, 6, 1, 4, "L").r(5, 5, 1, 1, "L");
      for (let i = 0; i < 5; i++) p.r(10 + i, 8 + i, 1, 9 - 2 * i, "k"); // play triangle
      return p;
    },
    globe() {
      const p = pen(23, 27).disc(11, 11, 11, "k").disc(11, 11, 10, "b");
      p.map([
        "......gggg......", "....ggggggg..g..", "...gggggGg..ggg.", "...ggggGg..gggg.", "....gggg....gggg", ".....gg......ggg",
        "......g.....gggg", "......ggg...gggG", ".....ggggg...ggG", ".....ggggG...gg.", "......gggG...g..", "......ggG.......", ".......g........",
      ], 3, 4).r(4, 5, 1, 3, "l").r(5, 4, 2, 1, "l");
      return p.r(10, 22, 3, 2, "k").r(6, 24, 11, 3, "k").r(7, 25, 9, 1, "y");
    },
    tiles() {
      const p = pen(39, 13);
      [["F", "g"], ["U", "y"], ["N", "S"]].forEach(([l, c], i) => p.box(i * 13, 0, 13, 13, c).t(l, i * 13 + 5, 4, i === 1 ? "k" : "w"));
      return p;
    },
    folderBack() {
      return pen(36, 30).r(0, 0, 14, 5, "k").r(1, 1, 12, 4, "B").r(0, 4, 36, 26, "k").r(1, 5, 34, 24, "B").r(1, 4, 12, 1, "B");
    },
    folderFront() {
      const p = pen(36, 19).bg("k").r(1, 1, 34, 17, "b").r(1, 1, 34, 1, "l");
      for (let j = 3; j < 18; j++) for (let i = 1; i < 35; i++) if ((i + (j >> 1)) % 2 === 0 && j % 2) p.r(i, j, 1, 1, "B");
      return p;
    },
    folder() {
      const p = pen(36, 30), x = p.cv.getContext("2d");
      x.drawImage(DRAWN.folderBack().cv, 0, 0);
      p.r(3, 7, 30, 5, "w").r(3, 7, 30, 1, "e");
      x.drawImage(DRAWN.folderFront().cv, 0, 11);
      return p;
    },
  };

  const cache = new Map();
  function sprite(name) {
    if (!cache.has(name)) {
      const m = MAPS[name];
      const p = m ? pen(Math.max(...m.map(r => r.length)), m.length).map(m) : DRAWN[name]();
      cache.set(name, { src: p.cv.toDataURL(), w: p.w, h: p.h });
    }
    return cache.get(name);
  }

  // ---------- Folder pictures (32×22) ----------
  // Only the top few rows show before a folder opens, so each picture starts high.
  const crossword = (p, rows, x, y, s) => {
    p.r(x - 1, y - 1, rows[0].length * s + 1, rows.length * s + 1, "k");
    rows.forEach((r, j) => [...r].forEach((c, i) => { if (c !== "#") p.r(x + i * s, y + j * s, s - 1, s - 1, c === "." ? "w" : c); }));
    return p;
  };
  const film = p => { p.bg("k"); for (let i = 1; i < 32; i += 4) p.r(i, 1, 2, 2, "e").r(i, 19, 2, 2, "e"); return p; };
  const globe = (p, cx, cy, r, sea, land) => p.disc(cx, cy, r + 1, "k").disc(cx, cy, r, sea)
    .r(cx - 4, cy - 5, 5, 3, land).r(cx - 3, cy - 2, 2, 3, land).r(cx + 2, cy - 3, 4, 4, land).r(cx - 2, cy + 2, 3, 3, land).r(cx + 3, cy + 2, 2, 3, land);
  const QUEEN = ["k.k.k", "kkkkk", ".kkk."];

  const CARDS = {
    wordle: p => p.bg("w").grid(["sysss", "gsysg", "ggggg"], 2, 2, 4, 2),
    quordle: p => { p.bg("n"); for (let i = 0; i < 4; i++) p.grid(["sysgs", "gsgsy", "ggggg"], 4 + (i % 2) * 13, 2 + (i >> 1) * 10, 2, 0); return p; },
    octordle: p => { p.bg("B"); for (let i = 0; i < 8; i++) p.grid(["ssy", "gys", "ggg"], 2 + (i % 4) * 7, 2 + (i >> 2) * 10, 2, 0); return p; },
    kilordle: p => { p.bg("k"); for (let y = 1; y < 22; y += 2) for (let x = 1; x < 32; x += 2) p.r(x, y, 1, 1, "gysSg"[(x * 5 + y * 3 + (x * y) % 7) % 5]); return p; },
    absurdle: p => p.bg("r").grid(["sssss"], 2, 2, 4, 2).r(8, 9, 4, 3, "k").r(20, 9, 4, 3, "k").r(10, 17, 12, 1, "k").r(9, 16, 1, 1, "k").r(22, 16, 1, 1, "k").r(8, 15, 1, 1, "k").r(23, 15, 1, 1, "k"),
    "wordle-unlimited": p => p.bg("g").map([
      "..wwwww......wwwww..", ".ww...ww....ww...ww.", "ww.....ww..ww.....ww", "w.......wwww.......w", "w........ww........w", "w.......wwww.......w", "ww.....ww..ww.....ww", ".ww...ww....ww...ww.", "..wwwww......wwwww..",
    ], 6, 3).t("WORDS", 6, 15, "L"),
    semantle: p => p.bg("c").r(3, 3, 26, 4, "r").r(3, 8, 19, 4, "o").r(3, 13, 12, 4, "y").r(3, 18, 6, 3, "l"),
    contexto: p => p.bg("n").r(3, 3, 26, 4, "g").r(3, 9, 18, 4, "y").r(3, 15, 9, 4, "r"),
    connections: p => { p.bg("w"); ["y", "g", "l", "v"].forEach((c, i) => p.r(2, 1 + i * 5, 28, 4, c)); return p; },
    strands: p => {
      p.bg("#cfe4ee");
      for (let y = 3; y < 21; y += 5) for (let x = 4; x < 30; x += 5) p.r(x, y, 2, 2, "S");
      return p.path([[4, 3], [9, 3], [14, 8], [19, 8], [24, 3], [29, 3]], "b").path([[4, 4], [9, 4], [14, 9], [19, 9], [24, 4], [29, 4]], "b").path([[9, 18], [14, 13], [19, 18]], "r");
    },
    "spelling-bee": p => {
      p.bg("c");
      const hex = (x, y, c) => p.r(x + 1, y, 5, 6, c).r(x, y + 1, 7, 4, c);
      [[12, 1], [4, 4], [20, 4], [4, 11], [20, 11], [12, 15]].forEach(([x, y]) => hex(x, y, "s"));
      hex(12, 8, "y");
      return p.t("A", 14, 9, "k");
    },
    "daily-mini": p => crossword(p.bg("#ff7a4d"), ["#...#", ".....", ".yyy.", ".....", "#...#"], 6, 1, 4),
    waffle: p => { p.bg("#f3d9a4"); for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) if (!(x % 2 && y % 2)) p.r(6 + x * 4, 1 + y * 4, 3, 3, "gOOgy"[(x * 2 + y * 3) % 5]); return p; },
    squaredle: p => p.bg("t").grid(["wwww", "wwww", "wwww", "wwww"], 6, 1, 4, 1).path([[8, 3], [13, 3], [13, 8], [18, 13], [23, 13]], "r"),
    phrazle: p => p.bg("w").grid(["gsg.sggs", "ggg.gvgg"], 1, 2, 3, 1).grid(["sv.ggsgg"], 1, 12, 3, 1).r(1, 18, 30, 2, "e"),
    globle: p => globe(p.bg("n"), 16, 11, 9, "#f7d9b0", "r"),
    worldle: p => p.bg("w").map([
      "....kkk.....", "...kkkkkk...", "..kkkkkkkkk.", ".kkkkkkkkkkk", "kkkkkkkkkkk.", ".kkkkkkkkkk.", "..kkkkkkkkk.", "...kkkkkkk..", "...kkkkkk...", "....kkkkk...", "....kkkk....", ".....kkk....", ".....kk.....", "......k.....",
    ], 10, 2).r(2, 18, 28, 2, "e").r(2, 18, 19, 2, "g"),
    flagle: p => p.bg("e").r(2, 2, 9, 8, "b").r(12, 2, 9, 8, "w").r(22, 2, 8, 8, "S").r(2, 12, 9, 8, "S").r(12, 12, 9, 8, "w").r(22, 12, 8, 8, "r"),
    travle: p => p.bg("l").r(1, 3, 9, 8, "g").r(11, 6, 9, 9, "c").r(21, 2, 10, 10, "y").r(5, 14, 8, 6, "o").r(20, 15, 8, 5, "t").path([[5, 7], [15, 10], [26, 7]], "r").r(4, 6, 3, 3, "r").r(25, 6, 3, 3, "r"),
    tradle: p => p.bg("k").r(1, 1, 14, 12, "b").r(16, 1, 9, 7, "r").r(26, 1, 5, 7, "y").r(16, 9, 15, 4, "g").r(1, 14, 8, 7, "o").r(10, 14, 12, 7, "v").r(23, 14, 8, 7, "t"),
    countryle: p => p.bg("c").r(3, 2, 8, 8, "g").r(12, 2, 8, 8, "y").r(21, 2, 8, 8, "r").t("+", 6, 3, "w").t("=", 15, 3, "k").t("-", 24, 3, "w").r(3, 12, 26, 3, "s").r(3, 17, 18, 3, "s"),
    timeguessr: p => p.bg("S").box(3, 1, 18, 13, "e").r(5, 3, 14, 5, "l").r(5, 8, 14, 4, "g").r(9, 5, 4, 7, "R").t("1954", 14, 16, "L").r(25, 3, 3, 3, "r").r(26, 6, 1, 5, "r"),
    emovi: p => p.bg("n").disc(8, 8, 6, "y").r(5, 6, 2, 2, "k").r(10, 6, 2, 2, "k").r(6, 11, 5, 1, "k").disc(23, 8, 6, "l").r(20, 6, 2, 2, "k").r(25, 6, 2, 2, "k").r(22, 10, 3, 3, "k").r(5, 18, 22, 2, "S"),
    krillion: p => p.bg("#7fd0e6").r(0, 5, 32, 5, "#3c93c8").r(0, 10, 32, 6, "B").r(0, 16, 32, 6, "n").line(15, 0, 15, 9, "w").map(["..ppp...", ".pkpppp.", "ppppppp.", ".p.p.p.p"], 11, 11).r(5, 18, 1, 1, "L").r(25, 19, 1, 1, "L"),
    nerdle: p => p.bg("w").r(2, 2, 6, 9, "t").r(9, 2, 6, 9, "v").r(16, 2, 6, 9, "t").r(23, 2, 7, 9, "k").t("7", 3, 4, "w").t("+", 10, 4, "w").t("2", 17, 4, "w").t("=", 25, 4, "w").r(2, 13, 28, 3, "s").r(2, 18, 28, 2, "e"),
    mathler: p => p.bg("B").t("= 42", 9, 2, "L").grid(["ysgsy", "ggggg"], 2, 9, 4, 2),
    queens: p => {
      p.bg("w");
      ["vvoo", "vglo", "ggll", "grrl"].forEach((r, j) => [...r].forEach((c, i) => p.r(2 + i * 7, 1 + j * 5, 7, 5, c)));
      return p.map(QUEEN, 10, 2).map(QUEEN, 24, 7).map(QUEEN, 3, 12).map(QUEEN, 17, 17);
    },
    bandle: p => { p.bg("k"); [["r", 26], ["o", 20], ["y", 14], ["g", 22]].forEach(([c, w], i) => p.r(3, 2 + i * 5, w, 3, c)); return p.r(19, 0, 1, 22, "w"); },
    framed: p => film(p).r(2, 5, 28, 12, "#6d94b8").disc(23, 9, 3, "L").r(2, 13, 28, 4, "S").r(8, 8, 2, 6, "k"),
    costcodle: p => p.bg("r").box(4, 2, 24, 11, "w").t("$", 6, 5, "r").t("9.99", 11, 5, "k").r(4, 15, 24, 2, "w").r(4, 18, 15, 2, "w"),
    metazooa: p => p.bg("#cfe8c6").path([[16, 21], [16, 14], [8, 9], [8, 6]], "G").path([[16, 14], [24, 9], [24, 6]], "G").map(["o...o", "ooooo", "okoko", "ooooo", ".ooo."], 6, 2).map(["S.S..", "SSS..", "kSSSS", "SSS.S"], 22, 2).r(14, 17, 5, 4, "G"),
    metaflora: p => p.bg("c").r(8, 7, 1, 14, "G").r(23, 8, 1, 13, "G").r(9, 13, 4, 2, "g").r(19, 15, 4, 2, "g").map(["..p.p..", ".ppppp.", "pppLppp", ".ppppp.", "..p.p.."], 5, 2).map(["..r.r..", ".rrrrr.", "rrrLrrr", ".rrrrr.", "..r.r.."], 20, 3),
    wikitrivia: p => p.bg("e").box(2, 1, 8, 10, "w").box(12, 1, 8, 10, "L").box(22, 1, 8, 10, "w").r(4, 3, 4, 4, "b").r(14, 3, 4, 4, "r").r(24, 3, 4, 4, "g").r(0, 13, 32, 1, "S").t("1066", 1, 16, "k").t("1969", 17, 16, "k"),
    loldle: p => p.bg("n").map(["...yy...", "..yLLy..", ".yLyyLy.", "yLyttyLy", "yLyttyLy", ".yLyyLy.", "..yLLy..", "...yy..."], 12, 1).grid(["gogrg", "ggggg"], 4, 11, 4, 1),
    angle: p => p.bg("w").line(5, 18, 28, 18, "k").line(5, 17, 28, 17, "k").line(5, 18, 21, 2, "k").line(6, 18, 22, 2, "k").path([[14, 17], [14, 13], [12, 11]], "r").t("45", 20, 10, "r"),
    dordle: p => p.bg("w").r(0, 0, 16, 22, "n").grid(["ssg", "gsg", "ggg"], 2, 2, 3, 1).r(16, 0, 16, 22, "L").grid(["yss", "syg", "ggg"], 18, 2, 3, 1).r(2, 15, 11, 3, "S").r(18, 15, 11, 3, "o"),
    "letter-boxed": p => {
      p.bg("#f7857a").box(9, 3, 15, 15, "w");
      p.path([[12, 4], [23, 9], [10, 15], [17, 17]], "r");
      [[11, 2], [16, 2], [21, 2], [11, 17], [16, 17], [21, 17], [8, 6], [8, 13], [23, 6], [23, 13]].forEach(([x, y]) => p.r(x, y, 3, 3, "k").r(x + 1, y + 1, 1, 1, "w"));
      return p;
    },
    wordiply: p => p.bg("#cfe0f5").r(2, 3, 28, 4, "B").r(8, 3, 8, 4, "y").r(2, 9, 20, 4, "B").r(5, 9, 8, 4, "y").r(2, 15, 14, 4, "B").r(2, 15, 8, 4, "y"),
    weaver: p => p.bg("e").t("COLD", 8, 1, "k").t("CORD", 8, 8, "S").r(15, 7, 5, 7, "g").t("R", 16, 8, "w").t("WARM", 8, 15, "r"),
    redactle: p => p.bg("w").r(2, 2, 12, 3, "k").r(16, 2, 14, 3, "k").r(2, 7, 7, 3, "k").r(11, 7, 8, 3, "l").r(21, 7, 9, 3, "k").r(2, 12, 18, 3, "k").r(22, 12, 8, 3, "k").r(2, 17, 10, 3, "k"),
    puzzgrid: p => p.bg("n").grid(["lllg", "gygy", "vvyv", "gylg"], 3, 1, 4, 1).r(24, 1, 5, 4, "l").r(24, 6, 5, 4, "g").r(24, 11, 5, 4, "y").r(24, 16, 5, 4, "v"),
    pinpoint: p => p.bg("l").disc(16, 11, 10, "b").disc(16, 11, 8, "w").disc(16, 11, 6, "b").disc(16, 11, 4, "w").disc(16, 11, 2, "r"),
    crossclimb: p => { p.bg("#f5cf9d").r(5, 0, 2, 22, "O").r(25, 0, 2, 22, "O"); [2, 7, 12, 17].forEach((y, i) => p.r(7, y, 18, 3, i === 1 ? "g" : "w")); return p; },
    "globle-capitals": p => globe(p.bg("c"), 16, 11, 9, "t", "L").map(["..k..", ".krk.", "krwrk", ".krk.", "..k.."], 14, 3),
    statele: p => p.bg("l").map(["rrrrrrrrrrrrr.....", "rrrrrrrrrrrrrrrrr.", ".rrrrrrrrrrrrrrrrr", ".rrrrrrrrrrrrrrrr.", "..rrrrrrrrrrrrrr..", "..rrrrrrrrrrrrrr..", "...rrrrrrrrrrrrr..", "....rr..rrr...rr..", ".........r.....r.."], 7, 3).map(["..w..", "wwwww", ".www.", ".w.w."], 13, 5).r(4, 16, 24, 3, "B"),
    seterra: p => p.bg("#a7d7ee").r(3, 3, 12, 7, "g").r(13, 8, 8, 8, "y").r(19, 3, 10, 8, "o").r(5, 12, 7, 7, "v").r(22, 13, 7, 6, "r").map(["k....", "kk...", "kwk..", "kwwk.", "kwwwk", "kkkk."], 23, 5),
    foodguessr: p => p.bg("r").disc(16, 11, 10, "w").disc(16, 11, 7, "e").map(["..oooo..", ".oyyyyo.", "oyrygyyo", "oyygyryo", ".oyyyyo.", "..oooo.."], 12, 8).r(3, 3, 1, 15, "w").r(2, 3, 3, 4, "w").r(28, 3, 2, 15, "w"),
    sudoku: p => { p.bg("w"); for (let i = 0; i < 4; i++) p.r(2 + i * 9, 0, 1, 22, "k").r(0, i * 7, 32, 1, "k"); return p.t("5", 5, 1, "k").t("3", 14, 1, "b").t("7", 23, 1, "k").t("1", 5, 8, "b").t("9", 14, 8, "k").t("6", 23, 8, "b").t("8", 5, 15, "k").t("2", 14, 15, "k").t("4", 23, 15, "b"); },
    tango: p => {
      p.bg("w");
      for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) {
        const x = 1 + i * 8, y = 1 + j * 7, moon = (i + j) % 2 === 0;
        p.r(x, y, 7, 6, "e").r(x + 2, y + 1, 4, 4, moon ? "b" : "y");
        if (moon) p.r(x + 4, y + 1, 2, 2, "e");
      }
      return p;
    },
    zip: p => {
      p.bg("c");
      for (const d of [0, 1, 2]) p.path([[4, 4], [27, 4], [27, 11], [4, 11], [4, 17], [20, 17]].map(([x, y]) => [x, y + d]), "o");
      return p.r(25, 4, 4, 9, "o").r(3, 11, 3, 8, "o").disc(5, 5, 3, "k").r(5, 4, 1, 3, "w").disc(16, 12, 3, "k").r(15, 12, 3, 1, "w").disc(21, 18, 3, "k").r(20, 17, 3, 3, "w");
    },
    murdle: p => p.bg("#5a1f2e").map(["......sssss", ".....swwwwws", "....swwwwwwws", "....swwwwwwws", "....swwwwwwws", ".....swwwwws", "....ossssss", "...ooo", "..ooo", ".ooo", "ooo"], 9, 3).map([".r.", "rrr", "rrr", ".r."], 16, 5),
    "clues-by-sam": p => {
      p.bg("#2a2f3d");
      for (let i = 0; i < 8; i++) { const x = 2 + (i % 4) * 7, y = 2 + (i >> 2) * 10; p.r(x, y, 6, 8, "gsrggrsg"[i]).r(x + 2, y + 1, 2, 2, "c").r(x + 1, y + 4, 4, 3, "c"); }
      return p;
    },
    minesweeper: p => {
      p.bg("s");
      for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) p.r(1 + i * 5, 1 + j * 5, 4, 4, (i * 3 + j * 5) % 4 ? "e" : "w");
      return p.r(7, 2, 2, 2, "b").r(17, 2, 2, 2, "g").r(12, 7, 2, 2, "r").r(28, 1, 1, 4, "k").r(26, 1, 2, 2, "r").r(21, 7, 4, 2, "k").r(22, 6, 2, 4, "k").r(2, 12, 2, 2, "b").r(17, 17, 2, 2, "g");
    },
    spotle: p => p.bg("g").disc(16, 11, 10, "k").disc(16, 11, 7, "S").disc(16, 11, 6, "k").disc(16, 11, 3, "y").r(16, 11, 1, 1, "k"),
    "box-office-game": p => p.bg("v").box(2, 2, 12, 8, "L").t("$", 6, 4, "G").r(17, 14, 3, 6, "L").r(21, 9, 3, 11, "L").r(25, 3, 3, 17, "L").r(4, 13, 8, 7, "r").r(6, 13, 1, 7, "w").r(9, 13, 1, 7, "w").r(3, 11, 10, 2, "L"),
    gamedle: p => p.bg("#35c2a0").box(8, 1, 16, 20, "e").r(10, 3, 12, 8, "#8fae3c").r(12, 6, 3, 3, "G").r(18, 5, 2, 4, "G").r(10, 14, 5, 1, "k").r(12, 12, 1, 5, "k").r(18, 15, 2, 2, "r").r(21, 13, 2, 2, "r"),
    pokedle: p => {
      p.bg("l").disc(16, 11, 10, "k").disc(16, 11, 9, "w");
      for (let y = -9; y < 0; y++) for (let x = -9; x <= 9; x++) if (x * x + y * y <= 84) p.r(16 + x, 11 + y, 1, 1, "r");
      return p.r(7, 10, 19, 2, "k").disc(16, 11, 3, "k").disc(16, 11, 1, "w");
    },
    "who-are-ya": p => p.bg("g").r(0, 11, 32, 1, "w").disc(16, 11, 9, "k").disc(16, 11, 8, "w").r(14, 9, 5, 5, "k").r(15, 3, 3, 3, "k").r(8, 9, 2, 4, "k").r(23, 9, 2, 4, "k").r(11, 16, 3, 2, "k").r(19, 16, 3, 2, "k"),
    catfishing: p => p.bg("#0f5a43").map(["y.......yyyy.....", "yy....yyyyyyyy...", ".yyyyyyyyyyykyy..", "..yyyyyyyyyyyyyyy", ".yyyyyyyyyyyyyy.y", "yy....yyyyyyy.y..", "y......yy........"], 8, 2).r(2, 12, 11, 3, "L").r(15, 12, 14, 3, "g").r(2, 17, 18, 3, "g"),
    chronophoto: p => p.bg("k").r(4, 1, 24, 13, "e").r(5, 2, 22, 11, "s").r(9, 7, 6, 6, "S").r(19, 4, 5, 9, "S").r(10, 5, 3, 2, "S").r(4, 18, 24, 1, "w").r(17, 16, 3, 5, "y"),
    "guess-the-game": p => p.bg("n").map(["..l...l..", "...l.l...", "..lllll..", ".llklkll.", "lllllllll", "l.lllll.l", "l.l...l.l", "...l.l..."], 11, 1).grid(["rrgSSS"], 2, 13, 4, 1),
    raddle: p => { p.bg("c").r(4, 0, 2, 22, "g").r(26, 0, 2, 22, "g"); [2, 8, 14].forEach((y, i) => p.r(6, y, 20, 4, "gsL"[i])); return p.r(9, 9, 2, 2, "k").r(13, 9, 2, 2, "k").r(17, 9, 2, 2, "k").r(21, 9, 2, 2, "k").r(6, 20, 20, 2, "g"); },
    hexcodle: p => p.bg("v").r(22, 0, 10, 22, "#b79af0").t("#7A4F", 2, 2, "w").grid(["gyssgy", "gggggg"], 1, 10, 4, 1),
    artle: p => p.bg("e").box(3, 1, 26, 20, "y", "Y").r(5, 3, 22, 16, "b").disc(22, 7, 2, "L").r(11, 5, 4, 1, "l").r(8, 8, 6, 1, "l").r(5, 14, 22, 5, "n").map(["..k..", "..k..", ".kkk.", ".kkk.", "kkkkk", "kkkkk"], 7, 10),
    "movie-grid": p => film(p).r(2, 4, 28, 14, "L").grid(["rgb", "wrw"], 6, 5, 6, 1),
    linxicon: p => p.bg("w").path([[6, 5], [13, 13], [20, 6], [27, 15]], "S").disc(6, 5, 3, "b").disc(13, 13, 2, "l").disc(20, 6, 2, "p").disc(27, 15, 3, "r"),
    "sundial-strait": p => p.bg("#ff996c").disc(6, 5, 4, "L").r(0, 11, 32, 11, "t")
      .r(1, 12, 5, 1, "L").r(3, 17, 4, 1, "L").r(0, 19, 32, 3, "#166481")
      .map(["....n....", "...rrr...", "..rrrrr..", "..nLLLn..", ".nnnnnnn.", "..wwwcc..", "..rrrRR..", "..rrrRR..", ".wwwwccc.", ".wwnnwcc.", ".wwnnwcc.", "nnnnnnnnn"], 19, 2)
      .map(["....rrr.....", "....n.......", "...wwwww....", "...wnwnw....", "nnnnnnnnnnnn", ".rrrrrrrrrr.", "..nnnnnnnn.."], 3, 10)
      .r(18, 14, 12, 1, "n").r(16, 15, 16, 1, "n").r(19, 17, 5, 1, "c").r(1, 20, 8, 1, "t"),
    colorfle: p => { p.bg("c").disc(16, 11, 9, "v"); for (let y = 2; y < 21; y++) for (let x = 7; x < 16; x++) if ((x - 16) ** 2 + (y - 11) ** 2 <= 84) p.r(x, y, 1, 1, y < 12 ? "b" : x > 11 ? "y" : "r"); return p; },
    geogrid: p => p.bg("n").r(11, 1, 5, 4, "S").r(18, 1, 5, 4, "S").r(25, 1, 5, 4, "S").r(3, 7, 6, 5, "S").r(3, 14, 6, 5, "S").r(11, 7, 5, 5, "g").r(18, 7, 5, 5, "y").r(25, 7, 5, 5, "l").r(11, 14, 5, 5, "r").r(18, 14, 5, 5, "l").r(25, 14, 5, 5, "g"),
    thrice: p => p.bg("y").t("3", 5, 2, "k").t("2", 14, 2, "k").t("1", 23, 2, "k").box(3, 9, 26, 5, "w").box(9, 16, 14, 4, "r"),
    gisnep: p => crossword(p.bg("g"), ["...#....", ".#...#..", "....#...", "##......"], 4, 8, 3).r(4, 2, 2, 4, "w").r(10, 3, 2, 3, "w").r(16, 1, 2, 5, "w").r(22, 3, 2, 3, "w"),
    actorle: p => p.bg("r").map(["yyy...yyy", "yyyyyyyyy", "yykyyykyy", "yyyyyyyyy", "ykyyyyyky", ".ykkkkky.", "..yyyyy.."], 4, 2).map(["www...www", "wwwwwwwww", "wwkwwwkww", "wwwwwwwww", "wwkkkkkww", ".kwwwwwk.", "..wwwww.."], 18, 8),
    openguessr: p => p.bg("#9fd0ee").r(0, 9, 32, 13, "g").map(["....SS....", "....SS....", "...SSSS...", "...SSSS...", "..SSSSSS..", "..SSSSSS..", ".SSSSSSSS.", "SSSSSSSSSS"], 11, 12).map([".rrr.", "rrwrr", "rrrrr", ".rrr.", "..r..", "..r.."], 21, 3).r(4, 3, 6, 2, "w"),
  };

  // Games people add themselves: the first letter on a pattern picked from the name.
  function autoCard(p, name) {
    let n = 7;
    for (const ch of name) n = (n * 31 + ch.codePointAt(0)) >>> 0;
    const [bg, fg, txt] = [["b", "B", "w"], ["y", "o", "k"], ["g", "G", "w"], ["r", "R", "w"], ["l", "b", "k"], ["p", "r", "k"], ["t", "n", "w"]][n % 7];
    p.bg(bg);
    const kind = (n >>> 4) % 4;
    for (let y = 0; y < 22; y++) for (let x = 0; x < 32; x++)
      if ([(x + y) % 6 < 2, (x >> 2) % 2 === (y >> 2) % 2, y % 6 < 2, x % 6 < 2 && y % 6 < 2][kind]) p.r(x, y, 1, 1, fg);
    const letter = name.normalize("NFD").toUpperCase().match(/[A-Z0-9]/)?.[0] || "?";
    p.r(9, 0, 14, 22, bg);
    const x = p.cv.getContext("2d");
    x.imageSmoothingEnabled = false;
    x.drawImage(pen(3, 5).t(letter, 0, 0, txt).cv, 12, 3, 9, 15);
    return p;
  }

  const cards = new Map();
  function card(g) {
    const draw = g.starter !== false && CARDS[g.id];
    const key = draw ? g.id : `auto:${g.name}`;
    if (!cards.has(key)) cards.set(key, (draw ? draw(pen(32, 22)) : autoCard(pen(32, 22), g.name)).cv.toDataURL());
    return cards.get(key);
  }

  window.Art = { sprite, card, hasCard: id => id in CARDS };
})();
