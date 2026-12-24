"use strict";
(() => {
  var __defProp = Object.defineProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };

  // src/character.ts
  var character_exports = {};
  __export(character_exports, {
    COLOR_OF: () => COLOR_OF,
    DEFAULT_BARISTA: () => DEFAULT_BARISTA,
    DRESSES: () => DRESSES,
    FEET_Y: () => FEET_Y,
    OPTIONS: () => OPTIONS,
    PARTS: () => PARTS,
    drawCharacter: () => drawCharacter,
    drawPortrait: () => drawPortrait,
    isDress: () => isDress,
    option: () => option,
    randomGuest: () => randomGuest,
    resolve: () => resolve
  });

  // src/color.ts
  function rgb(r, g, b, a = 255) {
    return { r, g, b, a };
  }
  var WHITE = rgb(255, 255, 255);
  var BLACK = rgb(0, 0, 0);
  function css(c) {
    return `rgba(${c.r | 0},${c.g | 0},${c.b | 0},${(c.a / 255).toFixed(3)})`;
  }
  function mix(a, b, t) {
    t = Math.max(0, Math.min(1, t));
    return rgb(
      Math.round(a.r + (b.r - a.r) * t),
      Math.round(a.g + (b.g - a.g) * t),
      Math.round(a.b + (b.b - a.b) * t),
      Math.round(a.a + (b.a - a.a) * t)
    );
  }
  function alpha(c, f) {
    return rgb(c.r, c.g, c.b, Math.round(Math.max(0, Math.min(1, f)) * c.a));
  }

  // src/gfx.ts
  var SANS = `"Avenir Next", "Segoe UI", "Helvetica Neue", Roboto, Arial, sans-serif`;
  var SERIF = `Georgia, "Iowan Old Style", "Times New Roman", serif`;
  function font(size, bold = true, serif = false) {
    return `${bold ? "bold " : ""}${size}px ${serif ? SERIF : SANS}`;
  }
  function italic(size) {
    return `italic ${size}px ${SERIF}`;
  }
  function setFill(g, c) {
    g.fillStyle = typeof c === "string" ? c : css(c);
  }
  function setStroke(g, c, width = 1, round = true) {
    g.strokeStyle = typeof c === "string" ? c : css(c);
    g.lineWidth = width;
    g.lineCap = round ? "round" : "butt";
    g.lineJoin = round ? "round" : "miter";
  }
  function ellipsePath(g, x, y, w, h) {
    g.beginPath();
    g.ellipse(x + w / 2, y + h / 2, Math.abs(w / 2), Math.abs(h / 2), 0, 0, Math.PI * 2);
  }
  function fillEllipse(g, x, y, w, h, c) {
    if (c !== void 0) setFill(g, c);
    ellipsePath(g, x, y, w, h);
    g.fill();
  }
  function strokeEllipse(g, x, y, w, h) {
    ellipsePath(g, x, y, w, h);
    g.stroke();
  }
  function fillCircle(g, cx, cy, r, c) {
    fillEllipse(g, cx - r, cy - r, r * 2, r * 2, c);
  }
  function rrectPath(g, x, y, w, h, arc) {
    const r = Math.max(0, Math.min(arc / 2, Math.abs(w) / 2, Math.abs(h) / 2));
    g.beginPath();
    g.moveTo(x + r, y);
    g.lineTo(x + w - r, y);
    g.arcTo(x + w, y, x + w, y + r, r);
    g.lineTo(x + w, y + h - r);
    g.arcTo(x + w, y + h, x + w - r, y + h, r);
    g.lineTo(x + r, y + h);
    g.arcTo(x, y + h, x, y + h - r, r);
    g.lineTo(x, y + r);
    g.arcTo(x, y, x + r, y, r);
    g.closePath();
  }
  function fillRRect(g, x, y, w, h, arc, c) {
    if (c !== void 0) setFill(g, c);
    rrectPath(g, x, y, w, h, arc);
    g.fill();
  }
  function strokeRRect(g, x, y, w, h, arc) {
    rrectPath(g, x, y, w, h, arc);
    g.stroke();
  }
  function fillRect(g, x, y, w, h, c) {
    if (c !== void 0) setFill(g, c);
    g.fillRect(x, y, w, h);
  }
  function line(g, x1, y1, x2, y2) {
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x2, y2);
    g.stroke();
  }
  function polyPath(g, points, close = false) {
    g.beginPath();
    points.forEach(([x, y], i) => i === 0 ? g.moveTo(x, y) : g.lineTo(x, y));
    if (close) g.closePath();
  }
  function strokeArc(g, x, y, w, h, startDeg, extentDeg) {
    const a0 = -startDeg * Math.PI / 180;
    const a1 = -(startDeg + extentDeg) * Math.PI / 180;
    g.beginPath();
    g.ellipse(x + w / 2, y + h / 2, Math.abs(w / 2), Math.abs(h / 2), 0, a0, a1, extentDeg > 0);
    g.stroke();
  }
  function gradientRect(g, x, y, w, h, y0, a, y1, b) {
    const grad = g.createLinearGradient(0, y0, 0, y1);
    grad.addColorStop(0, css(a));
    grad.addColorStop(1, css(b));
    g.fillStyle = grad;
    g.fillRect(x, y, w, h);
  }
  function textWidth(g, text2, f) {
    g.font = f;
    return g.measureText(text2).width;
  }
  function text(g, s, x, y, f, c) {
    g.font = f;
    setFill(g, c);
    g.textAlign = "left";
    g.fillText(s, x, y);
  }
  function centered(g, s, cx, y, f, c) {
    g.font = f;
    setFill(g, c);
    g.textAlign = "center";
    g.fillText(s, cx, y);
    g.textAlign = "left";
  }
  function rightAligned(g, s, rx, y, f, c) {
    g.font = f;
    setFill(g, c);
    g.textAlign = "right";
    g.fillText(s, rx, y);
    g.textAlign = "left";
  }
  function fontSize(f) {
    const m = /(\d+(?:\.\d+)?)px/.exec(f);
    return m ? Number(m[1]) : 12;
  }
  function fit(g, s, f, maxWidth) {
    let size = fontSize(f);
    let current = f;
    while (size > 8 && textWidth(g, s, current) > maxWidth) {
      size -= 0.5;
      current = f.replace(/\d+(?:\.\d+)?px/, `${size}px`);
    }
    return current;
  }
  function wrap(g, s, f, maxWidth) {
    const words = s.split(/\s+/);
    const lines = [];
    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (current && textWidth(g, candidate, f) > maxWidth) {
        lines.push(current);
        current = word;
      } else {
        current = candidate;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  // src/character.ts
  var PARTS = [
    { id: "body", title: "Body" },
    { id: "kind", title: "Magic" },
    { id: "animal", title: "Animal" },
    { id: "skin", title: "Skin" },
    { id: "brows", title: "Brows" },
    { id: "eyes", title: "Eyes" },
    { id: "hair", title: "Hair" },
    { id: "hairColor", title: "Hair colour" },
    { id: "top", title: "Top" },
    { id: "topColor", title: "Top colour" },
    { id: "bottom", title: "Bottom" },
    { id: "bottomColor", title: "Bottom colour" },
    { id: "shoes", title: "Shoes" },
    { id: "shoeColor", title: "Shoe colour" },
    { id: "hat", title: "Hat" },
    { id: "glasses", title: "Glasses" }
  ];
  var opt = (id, label, cost = 0, color) => ({ id, label, cost, color });
  var CLOTH = [
    opt("white", "White", 0, rgb(246, 242, 234)),
    opt("mint", "Mint", 0, rgb(112, 168, 140)),
    opt("rose", "Rose", 0, rgb(214, 132, 140)),
    opt("coral", "Coral", 0, rgb(234, 128, 100)),
    opt("red", "Cherry", 0, rgb(196, 70, 72)),
    opt("mustard", "Mustard", 0, rgb(214, 168, 76)),
    opt("teal", "Teal", 0, rgb(80, 150, 150)),
    opt("denim", "Denim", 0, rgb(96, 128, 172)),
    opt("navy", "Navy", 0, rgb(72, 88, 124)),
    opt("lilac", "Lilac", 0, rgb(150, 128, 176)),
    opt("brown", "Brown", 0, rgb(132, 94, 66)),
    opt("charcoal", "Charcoal", 0, rgb(84, 80, 84)),
    opt("gold", "Gold", 30, rgb(226, 186, 82))
  ];
  var DRESSES = ["sundress", "pinafore", "party"];
  var OPTIONS = {
    body: [opt("boy", "Boy"), opt("girl", "Girl")],
    kind: [opt("human", "Human"), opt("fairy", "Fairy"), opt("mermaid", "Mermaid")],
    animal: [
      opt("none", "None"),
      opt("cat", "Cat"),
      opt("bunny", "Bunny"),
      opt("fox", "Fox"),
      opt("bear", "Bear"),
      opt("pup", "Puppy"),
      opt("mouse", "Mouse")
    ],
    brows: [opt("soft", "Soft"), opt("straight", "Straight"), opt("arched", "Arched"), opt("bold", "Bold"), opt("dots", "Dots")],
    skin: [
      opt("porcelain", "Porcelain", 0, rgb(255, 230, 216)),
      opt("fair", "Fair", 0, rgb(250, 216, 192)),
      opt("peach", "Peach", 0, rgb(242, 198, 166)),
      opt("warm", "Warm", 0, rgb(228, 176, 136)),
      opt("tan", "Tan", 0, rgb(206, 150, 108)),
      opt("golden", "Golden", 0, rgb(186, 128, 86)),
      opt("brown", "Brown", 0, rgb(146, 98, 66)),
      opt("deep", "Deep", 0, rgb(102, 66, 46))
    ],
    eyes: [opt("sparkly", "Sparkly"), opt("round", "Round"), opt("lashes", "Lashes"), opt("happy", "Happy"), opt("sleepy", "Sleepy")],
    hair: [
      opt("short", "Short"),
      opt("spiky", "Spiky"),
      opt("swoop", "Swoop"),
      opt("curls", "Curls"),
      opt("bangs", "Bangs"),
      opt("bob", "Bob"),
      opt("bun", "Bun"),
      opt("ponytail", "Ponytail"),
      opt("pigtails", "Pigtails"),
      opt("long", "Long")
    ],
    hairColor: [
      opt("chestnut", "Chestnut", 0, rgb(122, 78, 52)),
      opt("black", "Black", 0, rgb(52, 44, 44)),
      opt("blonde", "Blonde", 0, rgb(238, 200, 120)),
      opt("auburn", "Auburn", 0, rgb(176, 84, 52)),
      opt("silver", "Silver", 0, rgb(206, 206, 214)),
      opt("pink", "Pink", 25, rgb(244, 160, 186)),
      opt("lilac", "Lilac", 25, rgb(188, 162, 232)),
      opt("mint", "Mint", 25, rgb(142, 210, 184))
    ],
    hat: [
      opt("none", "None"),
      opt("cap", "Barista cap"),
      opt("beret", "Beret"),
      opt("beanie", "Beanie"),
      opt("bandana", "Bandana"),
      opt("bow", "Bow"),
      opt("flowers", "Flower crown", 60),
      opt("crown", "Golden crown", 150)
    ],
    glasses: [opt("none", "None"), opt("round", "Round"), opt("square", "Square"), opt("heart", "Heart shades", 40), opt("star", "Star shades", 40)],
    top: [
      opt("tee", "T-shirt"),
      opt("stripes", "Stripy tee"),
      opt("shirt", "Collared shirt"),
      opt("sweater", "Sweater"),
      opt("hoodie", "Hoodie"),
      opt("turtleneck", "Turtleneck", 35),
      opt("cardigan", "Cardigan", 45),
      opt("sundress", "Sundress"),
      opt("pinafore", "Pinafore dress", 40),
      opt("party", "Party dress", 90)
    ],
    topColor: CLOTH,
    bottom: [
      opt("trousers", "Trousers"),
      opt("shorts", "Shorts"),
      opt("skirt", "Skirt"),
      opt("pleated", "Pleated skirt"),
      opt("long", "Long skirt", 35),
      opt("overalls", "Overalls", 50)
    ],
    bottomColor: CLOTH,
    shoes: [
      opt("sneakers", "Sneakers"),
      opt("maryjanes", "Mary Janes"),
      opt("boots", "Boots"),
      opt("sandals", "Sandals"),
      opt("slippers", "Bunny slippers", 45)
    ],
    shoeColor: CLOTH
  };
  var COLOR_OF = {
    body: "skin",
    hair: "hairColor",
    top: "topColor",
    bottom: "bottomColor",
    shoes: "shoeColor"
  };
  var DEFAULT_BARISTA = {
    body: "boy",
    kind: "human",
    animal: "none",
    brows: "soft",
    skin: "peach",
    eyes: "sparkly",
    hair: "short",
    hairColor: "chestnut",
    hat: "cap",
    glasses: "none",
    top: "tee",
    topColor: "mint",
    bottom: "trousers",
    bottomColor: "denim",
    shoes: "sneakers",
    shoeColor: "white"
  };
  function option(part, id) {
    return OPTIONS[part].find((o) => o.id === id);
  }
  function isDress(top) {
    return DRESSES.includes(top);
  }
  function resolve(choice) {
    const id = (part) => (option(part, choice[part] ?? "") ?? option(part, DEFAULT_BARISTA[part]) ?? OPTIONS[part][0]).id;
    const color = (part) => option(part, id(part)).color;
    return {
      body: id("body"),
      kind: id("kind"),
      animal: id("animal"),
      brows: id("brows"),
      skin: color("skin"),
      eyes: id("eyes"),
      hair: id("hair"),
      hairColor: color("hairColor"),
      hat: id("hat"),
      glasses: id("glasses"),
      top: id("top"),
      topColor: color("topColor"),
      bottom: id("bottom"),
      bottomColor: color("bottomColor"),
      shoes: id("shoes"),
      shoeColor: color("shoeColor")
    };
  }
  function pickFrom(items) {
    return items[Math.floor(Math.random() * items.length)];
  }
  function randomGuest() {
    const ids = (part) => OPTIONS[part].map((o) => o.id);
    const girl = Math.random() < 0.5;
    const colors = ids("topColor").filter((c) => c !== "gold");
    const top = girl ? pickFrom(["tee", "stripes", "sweater", "cardigan", "shirt", "sundress", "sundress", "pinafore", "party"]) : pickFrom(["tee", "stripes", "shirt", "sweater", "hoodie", "turtleneck", "cardigan"]);
    const bottom = girl ? pickFrom(["skirt", "pleated", "long", "trousers", "shorts", "overalls"]) : pickFrom(["trousers", "trousers", "shorts", "overalls"]);
    return resolve({
      body: girl ? "girl" : "boy",
      kind: Math.random() < 0.12 ? "fairy" : Math.random() < 0.1 ? "mermaid" : "human",
      animal: Math.random() < 0.3 ? pickFrom(ids("animal").slice(1)) : "none",
      brows: pickFrom(ids("brows")),
      skin: pickFrom(ids("skin")),
      eyes: pickFrom(girl ? ["sparkly", "lashes", "lashes", "round", "sleepy"] : ["sparkly", "sparkly", "round", "sleepy", "happy"]),
      hair: pickFrom(girl ? ["bangs", "bob", "bun", "ponytail", "pigtails", "long", "long", "curls"] : ["short", "short", "spiky", "swoop", "curls", "bangs"]),
      hairColor: pickFrom(ids("hairColor")),
      hat: Math.random() < 0.3 ? pickFrom(["beret", "beanie", "bandana", "bow", "flowers", "cap"]) : "none",
      glasses: Math.random() < 0.16 ? pickFrom(["round", "square", "heart", "star"]) : "none",
      top,
      topColor: pickFrom(colors),
      bottom,
      bottomColor: pickFrom(["denim", "navy", "brown", "charcoal", ...colors]),
      shoes: pickFrom(girl ? ["sneakers", "maryjanes", "boots", "sandals"] : ["sneakers", "sneakers", "boots", "sandals"]),
      shoeColor: pickFrom(["white", "brown", "charcoal", "red", "navy", ...colors])
    });
  }
  var INK = rgb(58, 44, 40);
  var HEAD_Y = 42;
  function circle(g, cx, cy, r) {
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
  }
  function drawCharacter(g, cx, top, scale, look2, o = {}) {
    const mood = o.mood ?? "normal";
    const time = o.time ?? 0;
    g.save();
    g.translate(cx, top);
    g.scale(scale, scale);
    g.lineCap = "round";
    g.lineJoin = "round";
    if (look2.kind === "fairy") wings(g, look2, time);
    tail(g, look2, time);
    hairBack(g, look2);
    if (look2.kind === "mermaid") mermaidTail(g, look2, o.walk, time);
    else legs(g, look2, o.walk);
    body(g, look2, o.apron ?? false);
    if (look2.kind === "fairy") elfEars(g, look2.skin);
    else if (look2.animal === "none") ears(g, look2.skin);
    head(g, look2);
    const blink = Math.floor(time * 10 + (o.seed ?? 0)) % 37 === 0;
    face(g, look2, mood, blink);
    hairFront(g, look2);
    animalEars(g, look2);
    if (look2.kind === "fairy") sparkles(g, time);
    glasses(g, look2.glasses);
    hat(g, look2.hat);
    g.restore();
  }
  function drawPortrait(g, cx, cy, r, look2, o = {}) {
    setFill(g, o.bg ?? rgb(244, 232, 210));
    circle(g, cx, cy, r);
    g.fill();
    g.save();
    circle(g, cx, cy, r);
    g.clip();
    const s = r / 40;
    drawCharacter(g, cx, cy - 40 * s, s, look2, o);
    g.restore();
    if (o.ring !== null) {
      setStroke(g, o.ring ?? rgb(226, 210, 184), Math.max(1.5, r * 0.07));
      circle(g, cx, cy, r);
      g.stroke();
    }
  }
  function outline(skin) {
    return alpha(mix(skin, BLACK, 0.38), 0.55);
  }
  function ears(g, skin) {
    for (const s of [-1, 1]) {
      fillEllipse(g, s * 29.5 - 5, 41, 10, 13, skin);
      setStroke(g, outline(skin), 1.1);
      ellipsePath(g, s * 29.5 - 5, 41, 10, 13);
      g.stroke();
      fillEllipse(g, s * 29.5 - 2.4, 44, 4.8, 7, mix(skin, rgb(220, 120, 110), 0.25));
    }
  }
  function elfEars(g, skin) {
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * 27, 40);
      g.quadraticCurveTo(s * 40, 30, s * 43, 28);
      g.quadraticCurveTo(s * 38, 44, s * 27, 52);
      g.closePath();
      setFill(g, skin);
      g.fill();
      setStroke(g, outline(skin), 1.1);
      g.stroke();
      g.beginPath();
      g.moveTo(s * 29, 42);
      g.quadraticCurveTo(s * 37, 35, s * 39, 33);
      g.quadraticCurveTo(s * 35, 44, s * 29, 49);
      g.closePath();
      setFill(g, mix(skin, rgb(220, 120, 110), 0.22));
      g.fill();
    }
  }
  function wings(g, look2, time) {
    const flap = 1 + Math.sin(time * 9) * 0.06;
    const tint = mix(look2.topColor, rgb(190, 230, 255), 0.55);
    for (const s of [-1, 1]) {
      g.save();
      g.translate(s * 10, 74);
      g.scale(s * flap, 1);
      for (const [rx, ry, rot, oy] of [[30, 19, -0.55, -10], [21, 13, 0.5, 14]]) {
        g.save();
        g.translate(26, oy);
        g.rotate(rot);
        ellipsePath(g, -rx, -ry, rx * 2, ry * 2);
        const grad = g.createRadialGradient(-rx * 0.6, 0, 2, 0, 0, rx);
        grad.addColorStop(0, css(alpha(WHITE, 0.85)));
        grad.addColorStop(1, css(alpha(tint, 0.7)));
        g.fillStyle = grad;
        g.fill();
        setStroke(g, alpha(mix(tint, BLACK, 0.25), 0.7), 1.2);
        g.stroke();
        setStroke(g, alpha(mix(tint, BLACK, 0.2), 0.4), 0.9);
        line(g, -rx * 0.8, 0, rx * 0.7, 0);
        g.restore();
      }
      g.restore();
    }
  }
  function sparkles(g, time) {
    setFill(g, rgb(255, 236, 150));
    const spots = [[-42, 28], [44, 42], [-46, 70], [40, 86]];
    for (let i = 0; i < spots.length; i++) {
      const x = spots[i][0] + Math.sin(time * 1.3 + i) * 3;
      const y = spots[i][1] + Math.cos(time * 1.1 + i * 2) * 4;
      const r = 0.8 + (Math.sin(time * 5 + i * 1.9) + 1) * 1.1;
      g.beginPath();
      g.moveTo(x, y - r * 2);
      g.lineTo(x + r * 0.6, y - r * 0.6);
      g.lineTo(x + r * 2, y);
      g.lineTo(x + r * 0.6, y + r * 0.6);
      g.lineTo(x, y + r * 2);
      g.lineTo(x - r * 0.6, y + r * 0.6);
      g.lineTo(x - r * 2, y);
      g.lineTo(x - r * 0.6, y - r * 0.6);
      g.closePath();
      g.fill();
    }
  }
  function mermaidTail(g, look2, walk, time) {
    const c = look2.bottomColor;
    const sway = walk === void 0 ? Math.sin(time * 2) * 1.5 : Math.sin(walk) * 5;
    g.save();
    g.translate(0, 0);
    g.beginPath();
    g.moveTo(-22, 96);
    g.bezierCurveTo(-24, 108, -12 + sway, 118, -5 + sway, 122);
    g.lineTo(5 + sway, 122);
    g.bezierCurveTo(12 + sway, 118, 24, 108, 22, 96);
    g.closePath();
    const grad = g.createLinearGradient(0, 96, 0, 124);
    grad.addColorStop(0, css(mix(c, WHITE, 0.12)));
    grad.addColorStop(1, css(mix(c, BLACK, 0.12)));
    g.fillStyle = grad;
    g.fill();
    setStroke(g, alpha(mix(c, BLACK, 0.35), 0.7), 1.1);
    g.stroke();
    g.save();
    g.clip();
    setStroke(g, alpha(mix(c, WHITE, 0.5), 0.7), 1);
    for (let row = 0; row < 4; row++) {
      for (let k = -3; k <= 3; k++) {
        const x = k * 7 + row % 2 * 3.5 + sway * (row / 4);
        g.beginPath();
        g.arc(x, 104 + row * 5.5, 3.5, 0.15 * Math.PI, 0.85 * Math.PI);
        g.stroke();
      }
    }
    g.restore();
    const fin = mix(c, WHITE, 0.25);
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(sway, 120);
      g.quadraticCurveTo(s * 10 + sway, 120, s * 20 + sway, 131);
      g.quadraticCurveTo(s * 9 + sway, 127, sway, 127);
      g.closePath();
      setFill(g, fin);
      g.fill();
      setStroke(g, alpha(mix(c, BLACK, 0.3), 0.6), 1);
      g.stroke();
    }
    g.restore();
  }
  function earColor(look2) {
    return look2.hairColor;
  }
  function animalEars(g, look2) {
    if (look2.animal === "none") return;
    const c = earColor(look2);
    const inner = mix(c, rgb(246, 168, 172), 0.55);
    setStroke(g, alpha(mix(c, BLACK, 0.4), 0.6), 1.2);
    for (const s of [-1, 1]) {
      switch (look2.animal) {
        case "cat":
        case "fox": {
          const big = look2.animal === "fox" ? 1.2 : 1;
          polyPath(g, [[s * 28, 30], [s * 24 * big, 30 - 26 * big], [s * 9, 19]], true);
          setFill(g, c);
          g.fill();
          g.stroke();
          polyPath(g, [[s * 24, 27], [s * 22.5 * big, 30 - 20 * big], [s * 14, 20]], true);
          setFill(g, look2.animal === "fox" ? rgb(255, 246, 236) : inner);
          g.fill();
          break;
        }
        case "bunny":
          g.save();
          g.translate(s * 11, 12);
          g.rotate(s * 0.18);
          fillEllipse(g, -7.5, -30, 15, 40, c);
          ellipsePath(g, -7.5, -30, 15, 40);
          g.stroke();
          fillEllipse(g, -3.8, -25, 7.6, 30, inner);
          g.restore();
          break;
        case "bear":
          setFill(g, c);
          circle(g, s * 21, 18, 9);
          g.fill();
          g.stroke();
          setFill(g, inner);
          circle(g, s * 21, 19, 5);
          g.fill();
          break;
        case "mouse":
          setFill(g, c);
          circle(g, s * 25, 17, 12);
          g.fill();
          g.stroke();
          setFill(g, inner);
          circle(g, s * 25, 18, 7.5);
          g.fill();
          break;
        case "pup":
          g.save();
          g.translate(s * 27, 24);
          g.rotate(s * 0.25);
          fillEllipse(g, -7, -4, 14, 30, mix(c, BLACK, 0.1));
          ellipsePath(g, -7, -4, 14, 30);
          g.stroke();
          g.restore();
          break;
      }
    }
  }
  function tail(g, look2, time) {
    if (look2.animal === "none") return;
    const c = earColor(look2);
    const wag = Math.sin(time * (look2.animal === "pup" ? 8 : 2.5)) * (look2.animal === "pup" ? 0.25 : 0.1);
    g.save();
    g.translate(18, 96);
    g.rotate(wag);
    setStroke(g, alpha(mix(c, BLACK, 0.4), 0.6), 1.2);
    switch (look2.animal) {
      case "cat":
      case "mouse": {
        setStroke(g, look2.animal === "mouse" ? mix(look2.skin, rgb(240, 160, 170), 0.5) : c, look2.animal === "mouse" ? 3 : 6);
        g.beginPath();
        g.moveTo(0, 0);
        g.bezierCurveTo(18, 4, 26, -12, 20, -26);
        g.bezierCurveTo(17, -33, 24, -38, 28, -34);
        g.stroke();
        break;
      }
      case "fox":
        g.beginPath();
        g.moveTo(0, 2);
        g.bezierCurveTo(16, 10, 36, -2, 34, -26);
        g.bezierCurveTo(26, -20, 12, -14, 0, -6);
        g.closePath();
        setFill(g, c);
        g.fill();
        g.stroke();
        g.beginPath();
        g.moveTo(34, -26);
        g.bezierCurveTo(33, -16, 30, -12, 26, -10);
        g.bezierCurveTo(26, -16, 29, -22, 34, -26);
        setFill(g, rgb(255, 246, 236));
        g.fill();
        break;
      case "bunny":
        fillEllipse(g, 2, -6, 13, 13, rgb(255, 250, 244));
        break;
      case "bear":
        fillEllipse(g, 2, -6, 11, 11, c);
        break;
      case "pup":
        setStroke(g, c, 6);
        g.beginPath();
        g.moveTo(0, 0);
        g.quadraticCurveTo(14, -4, 18, -20);
        g.stroke();
        break;
    }
    g.restore();
  }
  var FEET_Y = 130;
  var LEG_TOP = 98;
  var ANKLE = 124;
  function legs(g, look2, walk) {
    const swing = walk === void 0 ? 0 : Math.sin(walk);
    const dress = isDress(look2.top);
    const pants = !dress && (look2.bottom === "trousers" || look2.bottom === "overalls");
    const shorts = !dress && look2.bottom === "shorts";
    const cloth = look2.bottomColor;
    for (const s of [-1, 1]) {
      const lift = walk === void 0 ? 0 : Math.max(0, s * swing) * 5;
      const x = s * 11 + (walk === void 0 ? 0 : s * swing * 2);
      const w = look2.body === "girl" ? 12 : 13;
      g.beginPath();
      g.roundRect(x - w / 2, LEG_TOP, w, ANKLE + 2 - LEG_TOP - lift, 6);
      setFill(g, mix(look2.skin, BLACK, 0.06));
      g.fill();
      setStroke(g, alpha(mix(look2.skin, BLACK, 0.4), 0.6), 1.3, false);
      g.stroke();
      if (pants) {
        g.beginPath();
        g.roundRect(x - w / 2 - 1.5, LEG_TOP, w + 3, ANKLE - 1 - LEG_TOP - lift, [3, 3, 4, 4]);
        setFill(g, mix(cloth, BLACK, 0.04));
        g.fill();
        setStroke(g, alpha(mix(cloth, BLACK, 0.35), 0.7), 1.1, false);
        g.stroke();
        setStroke(g, alpha(mix(cloth, BLACK, 0.3), 0.5), 1, false);
        line(g, x - s * 2, 108, x - s * 2, ANKLE - 4 - lift);
        fillRect(g, x - w / 2 - 1.5, ANKLE - 5 - lift, w + 3, 2, alpha(mix(cloth, WHITE, 0.3), 0.6));
      } else if (shorts) {
        g.beginPath();
        g.roundRect(x - w / 2 - 2, LEG_TOP, w + 4, 15, [3, 3, 3, 3]);
        setFill(g, cloth);
        g.fill();
        setStroke(g, alpha(mix(cloth, BLACK, 0.35), 0.7), 1.1, false);
        g.stroke();
      }
      shoe(g, look2, x, s, lift);
    }
  }
  function shoe(g, look2, x, s, lift) {
    const c = look2.shoeColor;
    const y = ANKLE + 1 - lift;
    const dark = mix(c, BLACK, 0.35);
    switch (look2.shoes) {
      case "boots":
        g.beginPath();
        g.roundRect(x - 7.5, y - 14, 15, 16, 4);
        setFill(g, c);
        g.fill();
        fillEllipse(g, x + s * 2 - 10, y - 4, 20, 10, c);
        fillRect(g, x - 7.5, y - 14, 15, 3, mix(c, WHITE, 0.25));
        fillEllipse(g, x + s * 2 - 10, y + 3, 20, 3.4, dark);
        break;
      case "sandals":
        fillEllipse(g, x + s * 2 - 9, y - 4, 18, 9, mix(look2.skin, BLACK, 0.06));
        fillEllipse(g, x + s * 2 - 10, y + 2.5, 20, 3.6, dark);
        setStroke(g, c, 2.4);
        line(g, x + s * 2 - 7, y - 1, x + s * 2 + 7, y - 1);
        line(g, x - 5, y - 6, x + 5, y - 6);
        break;
      case "maryjanes": {
        const grad = g.createLinearGradient(0, y - 6, 0, y + 5);
        grad.addColorStop(0, css(mix(c, WHITE, 0.15)));
        grad.addColorStop(1, css(mix(c, BLACK, 0.2)));
        ellipsePath(g, x + s * 2 - 9.5, y - 5.5, 19, 11);
        g.fillStyle = grad;
        g.fill();
        setStroke(g, dark, 2);
        line(g, x - 6, y - 7, x + 6, y - 7);
        fillEllipse(g, x - 1.6, y - 8.6, 3.2, 3.2, mix(c, WHITE, 0.5));
        fillEllipse(g, x + s * 2 - 5, y - 4, 5, 2.2, alpha(WHITE, 0.5));
        break;
      }
      case "slippers": {
        const fluff = mix(c, WHITE, 0.45);
        for (const e of [-1, 1]) {
          g.save();
          g.translate(x + s * 5 + e * 3, y - 6);
          g.rotate(e * 0.3 + s * 0.2);
          fillEllipse(g, -2.6, -9, 5.2, 11, fluff);
          fillEllipse(g, -1.2, -7, 2.4, 7, rgb(246, 176, 186));
          g.restore();
        }
        fillEllipse(g, x + s * 2 - 11.5, y - 7, 23, 13, fluff);
        fillEllipse(g, x + s * 6 - 1.2, y - 3, 2.4, 2.4, INK);
        break;
      }
      default:
        fillEllipse(g, x + s * 2 - 10, y - 6, 20, 11, c);
        fillEllipse(g, x + s * 2 - 10.5, y + 1, 21, 4, mix(c, WHITE, 0.7));
        setStroke(g, alpha(mix(c, BLACK, 0.45), 0.8), 1.2);
        ellipsePath(g, x + s * 2 - 10.5, y + 1, 21, 4);
        g.stroke();
        line(g, x - 2.5, y - 4.5, x + 2.5, y - 3.5);
        line(g, x - 2.5, y - 1.8, x + 2.5, y - 0.8);
        fillEllipse(g, x + s * 2 - 6, y - 5, 6, 2.6, alpha(WHITE, 0.4));
    }
  }
  function torsoPath(g, girl) {
    const sh = girl ? 23.5 : 26;
    const waist = girl ? 23 : 27;
    g.beginPath();
    g.moveTo(-18, 60);
    g.lineTo(18, 60);
    g.quadraticCurveTo(sh - 1, 62, sh, 76);
    g.quadraticCurveTo(waist - 1, 88, waist, 99);
    g.quadraticCurveTo(waist, 106, waist - 7, 106);
    g.lineTo(-waist + 7, 106);
    g.quadraticCurveTo(-waist, 106, -waist, 99);
    g.quadraticCurveTo(-waist + 1, 88, -sh, 76);
    g.quadraticCurveTo(-sh + 1, 62, -18, 60);
    g.closePath();
  }
  function skirtPath(g, y0, y1, hw, waist = 22) {
    g.beginPath();
    g.moveTo(-waist, y0);
    g.lineTo(waist, y0);
    g.quadraticCurveTo(hw - 4, y0 + (y1 - y0) * 0.5, hw, y1 - 3);
    g.quadraticCurveTo(hw, y1, hw - 4, y1);
    g.lineTo(-hw + 4, y1);
    g.quadraticCurveTo(-hw, y1, -hw, y1 - 3);
    g.quadraticCurveTo(-hw + 4, y0 + (y1 - y0) * 0.5, -waist, y0);
    g.closePath();
  }
  function fillCloth(g, c, y0, y1) {
    const grad = g.createLinearGradient(0, y0, 0, y1);
    grad.addColorStop(0, css(mix(c, WHITE, 0.14)));
    grad.addColorStop(1, css(mix(c, BLACK, 0.1)));
    g.fillStyle = grad;
    g.fill();
  }
  function body(g, look2, apron) {
    const top = look2.top;
    const girl = look2.body === "girl";
    const tc = look2.topColor;
    const sleeveless = top === "sundress";
    const short = top === "tee" || top === "stripes" || top === "pinafore" || top === "party";
    const shirt = top === "pinafore" ? rgb(250, 248, 242) : tc;
    const stripe = mix(tc, WHITE, 0.75);
    if (top === "hoodie") {
      fillEllipse(g, -24, 52, 48, 18, mix(tc, BLACK, 0.16));
    }
    for (const s of [-1, 1]) {
      g.save();
      g.translate(s * 23, 81);
      g.rotate(s * -0.28);
      fillEllipse(g, -7, -13, 14, 27, mix(look2.skin, BLACK, 0.05));
      if (!sleeveless) {
        const sc = mix(shirt, BLACK, 0.12);
        if (top === "party") {
          fillEllipse(g, -9, -16, 18, 17, mix(tc, WHITE, 0.1));
        } else if (short) {
          g.save();
          ellipsePath(g, -7.5, -13, 15, 27);
          g.clip();
          g.fillStyle = css(sc);
          g.fillRect(-9, -15, 18, 15);
          if (top === "stripes") {
            setFill(g, stripe);
            g.fillRect(-9, -8, 18, 2.6);
          }
          g.restore();
        } else {
          fillEllipse(g, -7.5, -13, 15, 27, sc);
          if (top === "sweater" || top === "hoodie" || top === "turtleneck" || top === "cardigan") {
            g.save();
            ellipsePath(g, -7.5, -13, 15, 27);
            g.clip();
            fillRect(g, -9, 8, 18, 6, mix(sc, BLACK, 0.12));
            g.restore();
          }
        }
      }
      g.restore();
    }
    torsoPath(g, girl);
    fillCloth(g, shirt, 60, 106);
    g.save();
    torsoPath(g, girl);
    g.clip();
    switch (top) {
      case "stripes":
        setFill(g, stripe);
        for (let y = 70; y < 106; y += 9) g.fillRect(-30, y, 60, 3.4);
        break;
      case "sweater":
        fillRect(g, -30, 99, 60, 7, mix(tc, BLACK, 0.12));
        setStroke(g, alpha(mix(tc, BLACK, 0.2), 0.5), 1, false);
        for (let x = -24; x <= 24; x += 4) line(g, x, 100, x, 106);
        setFill(g, mix(tc, WHITE, 0.6));
        g.beginPath();
        g.moveTo(0, 88);
        g.bezierCurveTo(-7, 82, -4, 76, 0, 80);
        g.bezierCurveTo(4, 76, 7, 82, 0, 88);
        g.fill();
        break;
      case "hoodie":
        fillRRect(g, -14, 88, 28, 14, 6, mix(tc, BLACK, 0.1));
        setStroke(g, rgb(250, 248, 242), 1.6);
        line(g, -5, 64, -6, 80);
        line(g, 5, 64, 6, 80);
        fillRect(g, -30, 101, 60, 5, mix(tc, BLACK, 0.12));
        break;
      case "shirt":
        setStroke(g, alpha(mix(tc, BLACK, 0.3), 0.6), 1, false);
        line(g, 0, 66, 0, 106);
        for (let y = 74; y < 104; y += 9) fillEllipse(g, -1.6, y, 3.2, 3.2, mix(tc, WHITE, 0.6));
        strokeRRect(g, 7, 76, 9, 9, 2);
        break;
      case "turtleneck":
        setStroke(g, alpha(mix(tc, BLACK, 0.2), 0.45), 1.4, false);
        for (let x = -20; x <= 20; x += 6) line(g, x, 70, x, 104);
        break;
      case "cardigan":
        fillRect(g, -7, 60, 14, 46, rgb(250, 248, 242));
        setStroke(g, alpha(mix(tc, BLACK, 0.35), 0.7), 1.2, false);
        line(g, -7, 64, -7, 106);
        line(g, 7, 64, 7, 106);
        for (let y = 74; y < 104; y += 9) fillEllipse(g, 8, y, 3.4, 3.4, mix(tc, BLACK, 0.3));
        fillRect(g, -30, 101, 60, 5, mix(tc, BLACK, 0.1));
        break;
      case "sundress":
        fillEllipse(g, -16, 52, 32, 22, mix(look2.skin, BLACK, 0.04));
        setStroke(g, tc, 3);
        line(g, -12, 70, -15, 60);
        line(g, 12, 70, 15, 60);
        setFill(g, alpha(WHITE, 0.55));
        for (const [dx, dy] of [[-12, 82], [8, 78], [-2, 94], [14, 96], [-16, 98]]) {
          g.beginPath();
          g.arc(dx, dy, 1.8, 0, Math.PI * 2);
          g.fill();
        }
        break;
      case "pinafore":
        fillRRect(g, -14, 70, 28, 40, 6, tc);
        setStroke(g, tc, 3.4);
        line(g, -11, 72, -15, 61);
        line(g, 11, 72, 15, 61);
        fillEllipse(g, -9, 78, 3.4, 3.4, mix(tc, WHITE, 0.6));
        fillEllipse(g, 5.6, 78, 3.4, 3.4, mix(tc, WHITE, 0.6));
        break;
      case "party":
        setFill(g, alpha(WHITE, 0.7));
        for (const [dx, dy] of [[-10, 76], [9, 72], [0, 86], [-15, 94], [14, 92]]) {
          g.beginPath();
          g.arc(dx, dy, 1.3, 0, Math.PI * 2);
          g.fill();
        }
        break;
    }
    g.restore();
    if (isDress(top)) {
      const hem = top === "party" ? 122 : 118;
      const hw = top === "party" ? 36 : 32;
      skirtPath(g, 94, hem, hw, girl ? 21 : 24);
      fillCloth(g, tc, 94, hem);
      if (top === "party") {
        skirtPath(g, hem - 7, hem + 2, hw + 2, hw - 2);
        setFill(g, mix(tc, WHITE, 0.35));
        g.fill();
        for (const s of [-1, 1]) {
          polyPath(g, [[0, 95], [s * 9, 90], [s * 9, 100]], true);
          setFill(g, mix(tc, WHITE, 0.55));
          g.fill();
        }
        fillEllipse(g, -2.5, 92.5, 5, 5, mix(tc, WHITE, 0.7));
      } else if (top === "sundress") {
        fillRect(g, -hw + 4, hem - 5, hw * 2 - 8, 2, alpha(WHITE, 0.6));
      } else {
        setStroke(g, alpha(mix(tc, BLACK, 0.3), 0.5), 1.1, false);
        for (const x of [-16, -6, 6, 16]) line(g, x * 0.8, 98, x, hem - 2);
      }
    } else if (look2.kind === "mermaid") {
      for (let x = -18; x <= 18; x += 9) fillEllipse(g, x - 4, 99, 8, 7, rgb(250, 226, 214));
    } else if (look2.bottom === "skirt" || look2.bottom === "pleated" || look2.bottom === "long") {
      const bc = look2.bottomColor;
      const hem = look2.bottom === "long" ? 124 : 116;
      const hw = look2.bottom === "pleated" ? 33 : look2.bottom === "long" ? 29 : 31;
      skirtPath(g, 99, hem, hw, girl ? 22 : 25);
      fillCloth(g, bc, 99, hem);
      fillRect(g, girl ? -22 : -25, 99, girl ? 44 : 50, 3.5, mix(bc, BLACK, 0.14));
      if (look2.bottom === "pleated") {
        setStroke(g, alpha(mix(bc, BLACK, 0.35), 0.6), 1.1, false);
        for (const x of [-24, -12, 0, 12, 24]) line(g, x * 0.8, 103, x, hem - 1);
      }
    } else if (look2.bottom === "overalls") {
      const bc = look2.bottomColor;
      fillRRect(g, -13, 76, 26, 32, 5, bc);
      setStroke(g, bc, 3.2);
      line(g, -10, 78, -15, 61);
      line(g, 10, 78, 15, 61);
      fillRRect(g, -6, 84, 12, 8, 2, mix(bc, BLACK, 0.12));
      fillEllipse(g, -11, 77, 3.6, 3.6, GOLD_BUTTON);
      fillEllipse(g, 7.4, 77, 3.6, 3.6, GOLD_BUTTON);
    }
    if (apron) {
      const cloth = rgb(255, 252, 246);
      setStroke(g, cloth, 2.6);
      line(g, -11, 74, -16, 63);
      line(g, 11, 74, 16, 63);
      fillRRect(g, -14, 72, 28, 34, 9, cloth);
      setStroke(g, rgb(222, 208, 188), 1.2);
      strokeRRect(g, -7, 86, 14, 9, 4);
    }
    if (top === "shirt" || top === "pinafore" || top === "party") {
      setFill(g, WHITE);
      fillEllipse(g, -15, 63, 15, 10);
      fillEllipse(g, 0, 63, 15, 10);
      setStroke(g, rgb(226, 214, 200), 1);
      ellipsePath(g, -15, 63, 15, 10);
      g.stroke();
      ellipsePath(g, 0, 63, 15, 10);
      g.stroke();
    } else if (top === "turtleneck") {
      fillRRect(g, -15, 58, 30, 11, 6, mix(tc, BLACK, 0.1));
    } else if (top !== "sundress") {
      g.beginPath();
      g.ellipse(0, 61, 13, 5, 0, 0, Math.PI);
      setStroke(g, mix(shirt, BLACK, 0.2), 2.2);
      g.stroke();
    }
    for (const s of [-1, 1]) {
      setFill(g, look2.skin);
      circle(g, s * 24, 93, 6.2);
      g.fill();
      setStroke(g, outline(look2.skin), 1);
      g.stroke();
      fillEllipse(g, s * 24 - 2.6, 93, 5.2, 3.2, mix(look2.skin, WHITE, 0.35));
    }
  }
  var GOLD_BUTTON = rgb(232, 196, 104);
  function head(g, look2) {
    const skin = look2.skin;
    const grad = g.createRadialGradient(-9, 32, 3, 0, HEAD_Y + 2, 38);
    grad.addColorStop(0, css(mix(skin, WHITE, 0.2)));
    grad.addColorStop(1, css(skin));
    g.beginPath();
    g.moveTo(-29.5, 40);
    g.bezierCurveTo(-29.5, 18, -16, 13, 0, 13);
    g.bezierCurveTo(16, 13, 29.5, 18, 29.5, 40);
    g.bezierCurveTo(29.5, 58, 17, 69, 0, 69);
    g.bezierCurveTo(-17, 69, -29.5, 58, -29.5, 40);
    g.closePath();
    g.fillStyle = grad;
    g.fill();
    setStroke(g, outline(skin), 1.1);
    g.stroke();
  }
  function face(g, look2, mood, blink) {
    for (const s of [-1, 1]) {
      const b = g.createRadialGradient(s * 18, 56, 0, s * 18, 56, 7);
      b.addColorStop(0, `rgba(240,128,128,${mood === "grumpy" ? 0.2 : 0.42})`);
      b.addColorStop(1, "rgba(240,128,128,0)");
      g.fillStyle = b;
      g.fillRect(s * 18 - 8, 48, 16, 16);
    }
    const closedHappy = mood === "delighted" || look2.eyes === "happy";
    for (const s of [-1, 1]) eye(g, s * 11.5, 47, s, look2.eyes, closedHappy, blink && !closedHappy);
    if (look2.body === "girl" && !closedHappy && !blink && look2.eyes !== "lashes") {
      setStroke(g, INK, 1.4);
      for (const s of [-1, 1]) line(g, s * 16.1, 43, s * 19.1, 40.4);
    }
    brows(g, look2, mood);
    const nose = mix(look2.skin, rgb(120, 60, 50), 0.38);
    setStroke(g, nose, 1.4);
    g.beginPath();
    g.arc(0, 51.5, 2.2, Math.PI * 0.2, Math.PI * 0.8);
    g.stroke();
    const lip = mix(look2.skin, rgb(150, 60, 64), 0.6);
    setStroke(g, lip, 1.5);
    if (mood === "delighted") {
      g.beginPath();
      g.moveTo(-4.8, 57);
      g.quadraticCurveTo(0, 66, 4.8, 57);
      g.closePath();
      setFill(g, rgb(150, 66, 72));
      g.fill();
      fillEllipse(g, -2.4, 60, 4.8, 3.2, rgb(236, 128, 140));
    } else if (mood === "grumpy") {
      g.beginPath();
      g.arc(0, 62.5, 3.8, Math.PI * 1.15, Math.PI * 1.85);
      g.stroke();
    } else {
      g.beginPath();
      g.arc(0, 55.5, 3.8, Math.PI * 0.18, Math.PI * 0.82);
      g.stroke();
    }
  }
  function brows(g, look2, mood) {
    const c = mix(look2.hairColor, INK, 0.45);
    const lift = mood === "delighted" ? -1.6 : 0;
    const tilt = mood === "grumpy" ? 0.32 : 0;
    for (const s of [-1, 1]) {
      g.save();
      g.translate(s * 11.5, 37.5 + lift);
      g.rotate(s * tilt);
      switch (look2.brows) {
        case "straight":
          setStroke(g, c, 2.2);
          line(g, -4.5, 0, 4.5, 0);
          break;
        case "arched":
          setStroke(g, c, 1.8);
          g.beginPath();
          g.moveTo(-s * 5, 1);
          g.quadraticCurveTo(s * 0.5, -3.8, s * 5.5, 0.6);
          g.stroke();
          break;
        case "bold":
          setStroke(g, c, 3.4);
          g.beginPath();
          g.moveTo(-s * 5, 0.8);
          g.quadraticCurveTo(0, -1.8, s * 5, -0.2);
          g.stroke();
          break;
        case "dots":
          fillEllipse(g, -2.6, -1.8, 5.2, 3.6, c);
          break;
        default:
          setStroke(g, c, 1.7);
          g.beginPath();
          g.moveTo(-4.8, 0.8);
          g.quadraticCurveTo(0, -2.4, 4.8, 0.8);
          g.stroke();
      }
      g.restore();
    }
  }
  function rgba(r, gr, b, a) {
    return rgb(r, gr, b, Math.round(a * 255));
  }
  function eye(g, x, y, side, style, happy, blink) {
    setStroke(g, INK, 1.9);
    if (happy) {
      g.beginPath();
      g.arc(x, y + 2, 4.6, Math.PI * 1.15, Math.PI * 1.85);
      g.stroke();
      return;
    }
    if (blink) {
      g.beginPath();
      g.arc(x, y - 2, 4.6, Math.PI * 0.15, Math.PI * 0.85);
      g.stroke();
      return;
    }
    const glossy = () => {
      const grad = g.createLinearGradient(0, y - 6.5, 0, y + 6.5);
      grad.addColorStop(0, "rgb(34,24,22)");
      grad.addColorStop(1, "rgb(120,78,54)");
      ellipsePath(g, x - 5, y - 6.5, 10, 13);
      g.fillStyle = grad;
      g.fill();
      setFill(g, WHITE);
      circle(g, x - 1.8, y - 2.8, 2.2);
      g.fill();
      setFill(g, rgba(255, 255, 255, 0.85));
      circle(g, x + 2, y + 2.6, 1.1);
      g.fill();
    };
    switch (style) {
      case "round":
        fillEllipse(g, x - 3.6, y - 4.4, 7.2, 8.8, INK);
        setFill(g, WHITE);
        circle(g, x - 1.2, y - 1.8, 1.4);
        g.fill();
        break;
      case "sleepy":
        g.save();
        g.beginPath();
        g.rect(x - 7, y - 1.5, 14, 10);
        g.clip();
        glossy();
        g.restore();
        setStroke(g, INK, 1.5);
        g.beginPath();
        g.moveTo(x - side * 5.4, y - 1.5);
        g.quadraticCurveTo(x, y - 2.6, x + side * 5.8, y + 0.2);
        g.stroke();
        break;
      case "lashes":
        glossy();
        setStroke(g, INK, 1.4);
        line(g, x + side * 4, y - 4.5, x + side * 7.6, y - 7);
        line(g, x + side * 5, y - 1.8, x + side * 8.6, y - 3.4);
        break;
      default:
        glossy();
    }
  }
  function capArc(g) {
    g.beginPath();
    g.ellipse(0, HEAD_Y, 31.5, 30, 0, Math.PI, Math.PI * 2);
  }
  function scallops(g, points, dip) {
    for (let i = 1; i < points.length; i++) {
      const [x0, y0] = points[i - 1];
      const [x1, y1] = points[i];
      g.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + dip, x1, y1);
    }
  }
  function hairShine(g) {
    setStroke(g, rgba(255, 255, 255, 0.28), 2.4);
    g.beginPath();
    g.ellipse(-4, 29, 20, 11, 0, Math.PI * 1.15, Math.PI * 1.55);
    g.stroke();
  }
  function hairStroke(g, hc) {
    setStroke(g, alpha(mix(hc, BLACK, 0.3), 0.6), 1);
    g.stroke();
  }
  function cap(g, hc, fringe, dip) {
    capArc(g);
    g.lineTo(fringe[0][0], fringe[0][1]);
    scallops(g, fringe, dip);
    g.closePath();
    setFill(g, hc);
    g.fill();
    hairStroke(g, hc);
    hairShine(g);
  }
  function bangs(g, hc) {
    cap(g, hc, [[31.5, 48], [28, 36], [16, 35], [5, 32.5], [-6, 35], [-17, 33.5], [-28, 36], [-31.5, 48]], 6);
  }
  function shortCut(g, hc) {
    cap(g, hc, [[30.5, 44], [27, 33], [16, 29.5], [4, 28.5], [-8, 29.5], [-19, 29], [-27, 33], [-30.5, 44]], 2.4);
  }
  function hairBack(g, look2) {
    const hc = look2.hairColor;
    const back = mix(hc, BLACK, 0.12);
    switch (look2.hair) {
      case "long":
        g.beginPath();
        g.moveTo(-31, 40);
        g.bezierCurveTo(-39, 62, -40, 82, -34, 90);
        g.quadraticCurveTo(-30, 94, -24, 90);
        g.lineTo(24, 90);
        g.quadraticCurveTo(30, 94, 34, 90);
        g.bezierCurveTo(40, 82, 39, 62, 31, 40);
        g.closePath();
        setFill(g, back);
        g.fill();
        hairStroke(g, hc);
        break;
      case "bob":
        g.beginPath();
        g.moveTo(-31.5, 38);
        g.bezierCurveTo(-37, 52, -36, 64, -30, 68);
        g.quadraticCurveTo(-24, 71, -18, 66);
        g.lineTo(18, 66);
        g.quadraticCurveTo(24, 71, 30, 68);
        g.bezierCurveTo(36, 64, 37, 52, 31.5, 38);
        g.closePath();
        setFill(g, back);
        g.fill();
        hairStroke(g, hc);
        break;
      case "ponytail":
        g.save();
        g.translate(28, 30);
        g.rotate(-0.35);
        g.beginPath();
        g.moveTo(-6, 0);
        g.bezierCurveTo(14, 6, 16, 34, 6, 50);
        g.bezierCurveTo(2, 40, -4, 22, -6, 0);
        setFill(g, back);
        g.fill();
        hairStroke(g, hc);
        g.restore();
        break;
      case "pigtails":
        for (const s of [-1, 1]) {
          g.save();
          g.translate(s * 33, 44);
          g.rotate(s * -0.3);
          g.beginPath();
          g.moveTo(-5, 0);
          g.bezierCurveTo(-12, 14, -8, 30, 0, 36);
          g.bezierCurveTo(8, 30, 12, 14, 5, 0);
          g.closePath();
          setFill(g, back);
          g.fill();
          hairStroke(g, hc);
          g.restore();
        }
        break;
      case "curls":
        setFill(g, back);
        for (const [x, y] of [[-30, 50], [30, 50], [-27, 60], [27, 60]]) {
          circle(g, x, y, 8);
          g.fill();
        }
        break;
    }
  }
  function hairFront(g, look2) {
    const hc = look2.hairColor;
    switch (look2.hair) {
      case "short":
        shortCut(g, hc);
        break;
      case "spiky":
        setFill(g, hc);
        polyPath(g, [[-26, 26], [-24, 10], [-16, 20], [-10, 4], [-3, 17], [4, 2], [9, 16], [17, 5], [19, 20], [27, 12], [27, 28]], true);
        g.fill();
        hairStroke(g, hc);
        shortCut(g, hc);
        break;
      case "bangs":
      case "long":
      case "bob":
        bangs(g, hc);
        break;
      case "bun":
        setFill(g, hc);
        circle(g, 0, 11, 10);
        g.fill();
        hairStroke(g, hc);
        fillRRect(g, -6, 18, 12, 4, 2, mix(hc, BLACK, 0.25));
        bangs(g, hc);
        break;
      case "ponytail":
        cap(g, hc, [[31.5, 46], [26, 33], [12, 27], [-4, 28], [-20, 31], [-29, 37], [-31.5, 46]], 1.5);
        fillEllipse(g, 24, 24, 8, 8, rgb(236, 100, 128));
        break;
      case "pigtails":
        bangs(g, hc);
        for (const s of [-1, 1]) fillEllipse(g, s * 31 - 4, 40, 8, 8, rgb(236, 100, 128));
        break;
      case "swoop":
        capArc(g);
        g.lineTo(31, 44);
        g.lineTo(29, 37);
        g.quadraticCurveTo(12, 23, -4, 36);
        g.quadraticCurveTo(-18, 47, -31.5, 46);
        g.closePath();
        setFill(g, hc);
        g.fill();
        hairStroke(g, hc);
        hairShine(g);
        break;
      case "curls": {
        setFill(g, hc);
        capArc(g);
        g.closePath();
        g.fill();
        for (const a of [-2.95, -2.65, -2.35, -2.05, -1.72, -1.42, -1.09, -0.79, -0.49, -0.19]) {
          circle(g, Math.cos(a) * 27, HEAD_Y + Math.sin(a) * 25, 8.5);
          g.fill();
        }
        for (const [x, y] of [[-16, 31], [-5, 29], [6, 29], [17, 31]]) {
          circle(g, x, y, 6.5);
          g.fill();
        }
        setStroke(g, alpha(mix(hc, BLACK, 0.3), 0.5), 1);
        for (const [x, y] of [[-16, 31], [6, 29], [24, 38]]) {
          g.beginPath();
          g.arc(x, y, 3.5, 0.5, 3.5);
          g.stroke();
        }
        break;
      }
    }
  }
  function glasses(g, kind) {
    if (kind === "none") return;
    const y = 46;
    setStroke(g, rgb(60, 48, 44), 1.8);
    for (const s of [-1, 1]) {
      const x = s * 11;
      switch (kind) {
        case "round":
          setFill(g, rgba(255, 255, 255, 0.18));
          circle(g, x, y, 8);
          g.fill();
          g.stroke();
          break;
        case "square":
          setFill(g, rgba(255, 255, 255, 0.15));
          setStroke(g, rgb(44, 38, 36), 2.4);
          fillRRect(g, x - 9, y - 7, 18, 14, 5);
          strokeRRect(g, x - 9, y - 7, 18, 14, 5);
          break;
        case "heart": {
          const sz = 1.05;
          g.beginPath();
          g.moveTo(x, y + 7 * sz);
          g.bezierCurveTo(x - 12 * sz, y - 1 * sz, x - 8 * sz, y - 10 * sz, x, y - 4 * sz);
          g.bezierCurveTo(x + 8 * sz, y - 10 * sz, x + 12 * sz, y - 1 * sz, x, y + 7 * sz);
          setFill(g, rgba(236, 96, 140, 0.82));
          g.fill();
          setStroke(g, rgb(176, 52, 92), 1.4);
          g.stroke();
          break;
        }
        case "star": {
          g.beginPath();
          for (let i = 0; i < 10; i++) {
            const a = -Math.PI / 2 + i * Math.PI / 5;
            const r = i % 2 === 0 ? 9.5 : 4.4;
            const px = x + Math.cos(a) * r;
            const py = y + 1 + Math.sin(a) * r;
            if (i === 0) g.moveTo(px, py);
            else g.lineTo(px, py);
          }
          g.closePath();
          setFill(g, rgba(255, 204, 84, 0.88));
          g.fill();
          setStroke(g, rgb(196, 136, 36), 1.3);
          g.stroke();
          break;
        }
      }
    }
    setStroke(g, rgb(60, 48, 44), 1.6);
    line(g, -3, y - 1, 3, y - 1);
  }
  function domeHat(g, cy, rx, ry, color) {
    g.beginPath();
    g.ellipse(0, cy, rx, ry, 0, Math.PI, Math.PI * 2);
    g.closePath();
    setFill(g, color);
    g.fill();
  }
  function hat(g, kind) {
    switch (kind) {
      case "cap": {
        const c = rgb(96, 66, 50);
        domeHat(g, 30, 27, 19, c);
        fillRRect(g, -27.5, 26, 55, 6, 4, mix(c, BLACK, 0.2));
        fillEllipse(g, -12, 27.5, 46, 8, mix(c, BLACK, 0.3));
        fillEllipse(g, -4, 15, 8, 10, rgb(246, 226, 196));
        setStroke(g, mix(c, BLACK, 0.1), 1.2);
        g.beginPath();
        g.moveTo(0, 16);
        g.quadraticCurveTo(-1.6, 20, 0, 24);
        g.stroke();
        break;
      }
      case "beret": {
        const c = rgb(184, 64, 76);
        g.save();
        g.translate(-4, 21);
        g.rotate(-0.18);
        fillEllipse(g, -29, -10, 58, 19, c);
        fillEllipse(g, -18, -9, 26, 7, mix(c, WHITE, 0.18));
        fillRRect(g, -1.6, -15, 3.2, 7, 2, mix(c, BLACK, 0.2));
        g.restore();
        break;
      }
      case "beanie": {
        const c = rgb(232, 180, 82);
        domeHat(g, 31, 30, 22, c);
        fillRRect(g, -30.5, 26, 61, 10, 5, mix(c, BLACK, 0.12));
        setStroke(g, mix(c, BLACK, 0.22), 1);
        for (let x = -26; x <= 26; x += 6.5) line(g, x, 28, x, 34);
        setFill(g, mix(c, WHITE, 0.3));
        circle(g, 0, 8, 7);
        g.fill();
        break;
      }
      case "bandana": {
        const c = rgb(214, 84, 88);
        g.beginPath();
        g.ellipse(0, 36, 31.5, 23, 0, Math.PI, Math.PI * 2);
        g.closePath();
        setFill(g, c);
        g.fill();
        setFill(g, rgba(255, 255, 255, 0.85));
        for (const [x, y] of [[-18, 30], [-6, 22], [8, 24], [20, 31], [-2, 32], [12, 33], [-14, 22]]) {
          circle(g, x, y, 1.6);
          g.fill();
        }
        polyPath(g, [[29, 32], [39, 26], [37, 37]], true);
        setFill(g, c);
        g.fill();
        polyPath(g, [[29, 34], [37, 42], [31, 44]], true);
        g.fill();
        break;
      }
      case "bow": {
        const c = rgb(236, 100, 128);
        g.save();
        g.translate(18, 19);
        g.rotate(0.25);
        polyPath(g, [[0, 0], [-12, -8], [-12, 8]], true);
        setFill(g, c);
        g.fill();
        polyPath(g, [[0, 0], [12, -8], [12, 8]], true);
        g.fill();
        setFill(g, mix(c, BLACK, 0.15));
        circle(g, 0, 0, 3.6);
        g.fill();
        g.restore();
        break;
      }
      case "flowers": {
        const petals = [rgb(246, 172, 192), rgb(255, 250, 244), rgb(198, 170, 236)];
        for (let i = 0; i < 7; i++) {
          const a = -2.78 + i * 2.4 / 6;
          const px = Math.cos(a) * 28;
          const py = HEAD_Y + Math.sin(a) * 26;
          if (i < 6) {
            const b = a + 0.2;
            g.save();
            g.translate(Math.cos(b) * 29, HEAD_Y + Math.sin(b) * 27);
            g.rotate(b + Math.PI / 2);
            fillEllipse(g, -4, -2, 8, 4, rgb(110, 168, 98));
            g.restore();
          }
          setFill(g, petals[i % petals.length]);
          for (let k = 0; k < 5; k++) {
            const pa = k * Math.PI * 2 / 5;
            circle(g, px + Math.cos(pa) * 3.6, py + Math.sin(pa) * 3.6, 3.3);
            g.fill();
          }
          setFill(g, rgb(250, 206, 92));
          circle(g, px, py, 2.4);
          g.fill();
        }
        break;
      }
      case "crown": {
        const gold = rgb(242, 196, 82);
        polyPath(g, [[-15, 24], [-16, 8], [-8, 16], [0, 4], [8, 16], [16, 8], [15, 24]], true);
        setFill(g, gold);
        g.fill();
        setStroke(g, rgb(198, 146, 40), 1.4);
        g.stroke();
        fillRRect(g, -15, 20, 30, 5, 2, mix(gold, BLACK, 0.12));
        setFill(g, rgb(214, 70, 92));
        circle(g, 0, 15, 2.6);
        g.fill();
        setFill(g, rgb(90, 150, 220));
        circle(g, -9, 18.5, 1.8);
        g.fill();
        circle(g, 9, 18.5, 1.8);
        g.fill();
        break;
      }
    }
  }

  // src/pet.ts
  var pet_exports = {};
  __export(pet_exports, {
    PET_COLORS: () => PET_COLORS,
    PET_NAMES: () => PET_NAMES,
    PetWalker: () => PetWalker,
    SPECIES: () => SPECIES,
    drawPet: () => drawPet,
    petColor: () => petColor
  });
  var SPECIES = [
    { id: "cat", title: "Kitten" },
    { id: "pup", title: "Puppy" },
    { id: "bunny", title: "Bunny" },
    { id: "hamster", title: "Hamster" }
  ];
  var PET_COLORS = [
    { id: "ginger", title: "Ginger", color: rgb(232, 158, 96) },
    { id: "snow", title: "Snow", color: rgb(250, 246, 240) },
    { id: "cocoa", title: "Cocoa", color: rgb(150, 106, 78) },
    { id: "grey", title: "Grey", color: rgb(176, 170, 168) },
    { id: "honey", title: "Honey", color: rgb(226, 190, 130) },
    { id: "charcoal", title: "Charcoal", color: rgb(96, 88, 88) }
  ];
  var PET_NAMES = [
    "Mochi",
    "Biscuit",
    "Latte",
    "Bean",
    "Sugar",
    "Pudding",
    "Tofu",
    "Maple",
    "Peanut",
    "Dumpling",
    "Muffin",
    "Clover",
    "Pebble",
    "Toffee",
    "Waffles",
    "Noodle",
    "Sesame",
    "Honey",
    "Crumble",
    "Boba"
  ];
  function petColor(id) {
    return (PET_COLORS.find((c) => c.id === id) ?? PET_COLORS[0]).color;
  }
  var INK2 = rgb(58, 44, 40);
  var NOSE = rgb(120, 74, 66);
  var BLUSH = rgb(246, 150, 150, 120);
  function circle2(g, cx, cy, r) {
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
  }
  function edge(c) {
    return mix(c, BLACK, 0.32);
  }
  function blob(g, cx, cy, rx, ry, c) {
    g.beginPath();
    g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    setFill(g, c);
    g.fill();
    setStroke(g, edge(c), 1.6, false);
    g.stroke();
  }
  function drawPet(g, x, ground, scale, pet, pose, facing, time, phase = 0) {
    const fur = petColor(pet.color);
    const light = mix(fur, WHITE, 0.55);
    const sp = pet.species;
    g.save();
    g.translate(x, ground);
    g.scale(scale * (facing < 0 ? -1 : 1), scale);
    g.lineCap = "round";
    g.lineJoin = "round";
    fillEllipse(g, -32, -5, 64, 10, rgb(60, 40, 28, 40));
    const hop = pose === "happy" ? -Math.abs(Math.sin(time * 9)) * 8 : 0;
    g.translate(0, hop);
    if (pose === "sleep") {
      sleeping(g, pet, fur, light, time);
      g.restore();
      return;
    }
    const sitting = pose === "sit" || pose === "happy";
    const step = pose === "walk" ? Math.sin(phase * 10) : 0;
    const wag = Math.sin(time * (pose === "happy" ? 16 : 5));
    const legLen = sp === "hamster" ? 8 : 14;
    const legW = sp === "hamster" ? 7 : 8;
    const bodyRx = sitting ? 19 : sp === "hamster" ? 22 : 24;
    const bodyRy = sitting ? 18 : sp === "hamster" ? 16 : 14;
    const bodyX = sitting ? -6 : -3;
    const bodyY = sitting ? -legLen - bodyRy + 4 : -legLen - bodyRy + 6;
    const far = mix(fur, BLACK, 0.12);
    tail2(g, sp, fur, sitting ? -20 : -25, sitting ? bodyY + 8 : bodyY - 2, wag);
    if (sitting) {
      const chest = bodyY + bodyRy - 9;
      leg(g, 3, chest, -chest, legW + 1, 0, far);
      blob(g, bodyX, bodyY, bodyRx, bodyRy, fur);
      fillEllipse(g, bodyX - bodyRx * 0.4 + 6, bodyY - bodyRy * 0.4, bodyRx * 1.1, bodyRy * 1.2, light);
      blob(g, -13, -10, 11, 10, mix(fur, BLACK, 0.04));
      blob(g, -6, -3.5, 7, 4, mix(fur, WHITE, 0.12));
      leg(g, 11, chest, -chest, legW + 1, 0, mix(fur, WHITE, 0.06));
    } else {
      const top = bodyY + bodyRy - 6;
      const len = -top;
      leg(g, -15, top, len, legW, Math.max(0, -step) * 4, far);
      leg(g, 13, top, len, legW, Math.max(0, step) * 4, far);
      blob(g, bodyX, bodyY, bodyRx, bodyRy, fur);
      fillEllipse(g, bodyX - bodyRx * 0.4 + 6, bodyY - bodyRy * 0.3, bodyRx * 1.1, bodyRy * 1.1, light);
      leg(g, -8, top, len, legW, Math.max(0, step) * 4, mix(fur, WHITE, 0.06));
      leg(g, 19, top, len, legW, Math.max(0, -step) * 4, mix(fur, WHITE, 0.06));
    }
    let hx = sitting ? 6 : 15;
    let hy = sitting ? bodyY - 22 : bodyY - 16;
    if (pose === "eat") {
      hx = 21;
      hy = -22;
    }
    if (sp === "hamster") {
      hx -= 4;
      hy += 8;
    }
    head2(g, sp, fur, light, hx, hy, pose, time, wag);
    g.restore();
  }
  function leg(g, x, top, len, w, lift, c) {
    g.beginPath();
    g.roundRect(x - w / 2, top, w, len - lift, w / 2);
    setFill(g, c);
    g.fill();
    setStroke(g, edge(c), 1.4, false);
    g.stroke();
    fillEllipse(g, x - w / 2 - 0.5, -4 - lift, w + 3, 5, mix(c, WHITE, 0.25));
  }
  function tail2(g, sp, fur, x, y, wag) {
    switch (sp) {
      case "cat":
        setStroke(g, edge(fur), 9);
        curve(g, x, y, wag);
        setStroke(g, fur, 6.5);
        curve(g, x, y, wag);
        break;
      case "pup":
        g.save();
        g.translate(x + 2, y);
        g.rotate(-0.9 + wag * 0.35);
        blob(g, 0, -9, 5, 10, fur);
        g.restore();
        break;
      case "bunny":
        blob(g, x + 2, y + 4, 8, 8, mix(fur, WHITE, 0.6));
        break;
      case "hamster":
        break;
    }
  }
  function curve(g, x, y, wag) {
    g.beginPath();
    g.moveTo(x + 4, y + 4);
    g.quadraticCurveTo(x - 16, y - 2, x - 12 + wag * 4, y - 26);
    g.stroke();
  }
  function head2(g, sp, fur, light, hx, hy, pose, time, wag) {
    const r = sp === "hamster" ? 17 : 18;
    switch (sp) {
      case "cat":
        for (const s of [-1, 1]) {
          g.beginPath();
          g.moveTo(hx + s * 16, hy - 4);
          g.lineTo(hx + s * 13, hy - 24);
          g.lineTo(hx + s * 2, hy - 15);
          g.closePath();
          setFill(g, fur);
          g.fill();
          setStroke(g, edge(fur), 1.6, false);
          g.stroke();
          g.beginPath();
          g.moveTo(hx + s * 13, hy - 9);
          g.lineTo(hx + s * 12, hy - 19);
          g.lineTo(hx + s * 6, hy - 14);
          g.closePath();
          setFill(g, rgb(246, 176, 176));
          g.fill();
        }
        break;
      case "bunny":
        for (const s of [-1, 1]) {
          g.save();
          g.translate(hx + s * 8, hy - 14);
          g.rotate(s * 0.18 + (s > 0 ? wag * 0.04 : 0));
          blob(g, 0, -14, 6.5, 16, fur);
          fillEllipse(g, -3, -26, 6, 22, rgb(246, 186, 186));
          g.restore();
        }
        break;
      case "hamster":
        for (const s of [-1, 1]) {
          blob(g, hx + s * 12, hy - 13, 6, 6, fur);
          fillEllipse(g, hx + s * 12 - 3, hy - 16, 6, 6, rgb(246, 186, 186));
        }
        break;
      case "pup":
        break;
    }
    circle2(g, hx, hy, r);
    const grad = g.createRadialGradient(hx - 6, hy - 8, 2, hx, hy, r);
    grad.addColorStop(0, css(mix(fur, WHITE, 0.2)));
    grad.addColorStop(1, css(fur));
    g.fillStyle = grad;
    g.fill();
    setStroke(g, edge(fur), 1.6, false);
    g.stroke();
    if (sp === "hamster") {
      fillEllipse(g, hx - 16, hy, 14, 12, light);
      fillEllipse(g, hx + 2, hy, 14, 12, light);
    }
    fillEllipse(g, hx - 9 + 3, hy + 1, 18, 13, light);
    if (sp === "pup") {
      for (const s of [-1, 1]) {
        g.save();
        g.translate(hx + s * 15, hy - 8);
        g.rotate(s * -0.35 + s * wag * 0.06);
        blob(g, 0, 8, 6.5, 12, mix(fur, BLACK, 0.18));
        g.restore();
      }
    }
    const fx = hx + 3;
    const happy = pose === "happy" || pose === "eat";
    const blink = Math.floor(time * 10 + hx) % 41 === 0;
    fillEllipse(g, fx - 14, hy + 2, 7, 4.5, BLUSH);
    fillEllipse(g, fx + 7, hy + 2, 7, 4.5, BLUSH);
    for (const s of [-1, 1]) {
      const ex = fx + s * 7;
      const ey = hy - 3;
      if (happy || blink) {
        setStroke(g, INK2, 2);
        g.beginPath();
        if (happy) g.arc(ex, ey + 2, 3, Math.PI * 1.1, Math.PI * 1.9);
        else {
          g.moveTo(ex - 3, ey);
          g.lineTo(ex + 3, ey);
        }
        g.stroke();
      } else {
        fillEllipse(g, ex - 3.4, ey - 4, 6.8, 8, INK2);
        fillEllipse(g, ex - 1.6, ey - 3, 2.6, 2.6, WHITE);
        fillEllipse(g, ex + 0.6, ey + 1, 1.2, 1.2, WHITE);
      }
    }
    setFill(g, NOSE);
    g.beginPath();
    g.moveTo(fx - 2.5, hy + 3);
    g.lineTo(fx + 2.5, hy + 3);
    g.lineTo(fx, hy + 5.5);
    g.closePath();
    g.fill();
    setStroke(g, NOSE, 1.3);
    g.beginPath();
    g.moveTo(fx - 4, hy + 7);
    g.quadraticCurveTo(fx - 2, hy + 9, fx, hy + 6);
    g.quadraticCurveTo(fx + 2, hy + 9, fx + 4, hy + 7);
    g.stroke();
    if (sp === "cat") {
      setStroke(g, edge(fur), 0.9);
      for (const s of [-1, 1]) {
        for (const dy of [-1.5, 1.5]) {
          g.beginPath();
          g.moveTo(fx + s * 9, hy + 5 + dy);
          g.lineTo(fx + s * 17, hy + 4 + dy * 2);
          g.stroke();
        }
      }
    }
  }
  function sleeping(g, pet, fur, light, time) {
    const breathe = Math.sin(time * 2) * 1.2;
    const sp = pet.species;
    if (sp === "cat") {
      setStroke(g, edge(fur), 9);
      g.beginPath();
      g.moveTo(-20, -8);
      g.quadraticCurveTo(-6, 4, 18, -4);
      g.stroke();
      setStroke(g, fur, 6.5);
      g.stroke();
    }
    if (sp === "bunny") blob(g, -24, -12, 7, 7, mix(fur, WHITE, 0.6));
    blob(g, -4, -13 - breathe / 2, 26, 13 + breathe / 2, fur);
    fillEllipse(g, -16, -16, 22, 8, light);
    const hx = 14;
    const hy = -15;
    if (sp === "bunny") {
      g.save();
      g.translate(hx - 4, hy - 6);
      g.rotate(-1.2);
      blob(g, 0, -12, 5.5, 14, fur);
      g.restore();
    }
    if (sp === "cat") {
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(hx + s * 13, hy - 4);
        g.lineTo(hx + s * 11, hy - 19);
        g.lineTo(hx + s * 2, hy - 12);
        g.closePath();
        setFill(g, fur);
        g.fill();
        setStroke(g, edge(fur), 1.4, false);
        g.stroke();
      }
    }
    if (sp === "hamster") {
      for (const s of [-1, 1]) blob(g, hx + s * 10, hy - 11, 5, 5, fur);
    }
    blob(g, hx, hy, 15, 13, fur);
    fillEllipse(g, hx - 7, hy, 16, 10, light);
    if (sp === "pup") {
      for (const s of [-1, 1]) blob(g, hx + s * 12, hy, 5, 9, mix(fur, BLACK, 0.18));
    }
    setStroke(g, INK2, 1.6);
    for (const s of [-1, 1]) {
      g.beginPath();
      g.arc(hx + s * 6, hy - 2, 3, Math.PI * 0.1, Math.PI * 0.9);
      g.stroke();
    }
    fillEllipse(g, hx - 1.5, hy + 2, 3, 2.4, NOSE);
    for (let i = 0; i < 3; i++) {
      const t = (time * 0.4 + i / 3) % 1;
      const a = Math.floor(255 * Math.sin(Math.PI * t));
      text(g, "z", hx + 10 + t * 18 + i * 2, hy - 18 - t * 30, font(10 + i * 3), rgb(120, 110, 150, a));
    }
  }
  var PetWalker = class {
    constructor(speed) {
      this.speed = speed;
      this.x = 640;
      this.y = 520;
      this.facing = 1;
      this.phase = 0;
      this.targetX = 640;
      this.targetY = 520;
      this.moving = false;
      this.onArrive = null;
    }
    walkTo(x, y, then = null) {
      this.targetX = x;
      this.targetY = y;
      this.moving = true;
      this.onArrive = then;
    }
    stop() {
      this.moving = false;
      this.onArrive = null;
    }
    get walking() {
      return this.moving;
    }
    update(dt) {
      if (!this.moving) return;
      const dx = this.targetX - this.x;
      const dy = this.targetY - this.y;
      const dist = Math.hypot(dx, dy);
      const stepLen = this.speed * dt;
      if (Math.abs(dx) > 2) this.facing = dx > 0 ? 1 : -1;
      if (dist <= stepLen) {
        this.x = this.targetX;
        this.y = this.targetY;
        this.moving = false;
        const done = this.onArrive;
        this.onArrive = null;
        done?.();
        return;
      }
      this.x += dx / dist * stepLen;
      this.y += dy / dist * stepLen;
      this.phase += dt;
    }
  };

  // src/latte.ts
  var DESIGNS = [
    { id: "heart", title: "Heart", from: 1 },
    { id: "leaf", title: "Leaf", from: 4 },
    { id: "tulip", title: "Tulip", from: 8 },
    { id: "swan", title: "Swan", from: 12 }
  ];
  var SWEET_LOW = 0.68;
  var SWEET_HIGH = 0.86;
  var PERFECT_LOW = 0.74;
  var PERFECT_HIGH = 0.8;
  var POUR_TIME = 1.6;
  function judgePour(fill) {
    if (fill >= PERFECT_LOW && fill <= PERFECT_HIGH) return "perfect";
    if (fill >= SWEET_LOW && fill <= SWEET_HIGH) return "good";
    return "messy";
  }
  function artBonus(quality) {
    return quality === "perfect" ? 3 : quality === "good" ? 1 : 0;
  }
  var MILK = rgb(252, 246, 236);
  function drawLatteArt(g, art2, r, grow = 1, surface = rgb(150, 100, 64)) {
    const s = r / 50 * Math.min(1, grow);
    const milk = MILK;
    g.save();
    if (art2.quality === "good") g.rotate(0.12);
    g.scale(s, s);
    if (art2.quality === "messy") {
      fillEllipse(g, -30, -22, 56, 46, milk);
      fillEllipse(g, -6, -34, 34, 30, milk);
      fillEllipse(g, -12, -10, 18, 14, mix(milk, surface, 0.3));
      g.restore();
      return;
    }
    const line2 = mix(milk, surface, 0.55);
    switch (art2.design) {
      case "heart":
        setFill(g, milk);
        g.beginPath();
        g.moveTo(0, 34);
        g.bezierCurveTo(-48, 2, -30, -40, 0, -16);
        g.bezierCurveTo(30, -40, 48, 2, 0, 34);
        g.fill();
        if (art2.quality === "perfect") {
          setFill(g, line2);
          g.beginPath();
          g.moveTo(0, 30);
          g.bezierCurveTo(-26, 6, -16, -18, 0, -6);
          g.bezierCurveTo(16, -18, 26, 6, 0, 30);
          g.fill();
          setFill(g, milk);
          g.beginPath();
          g.moveTo(0, 24);
          g.bezierCurveTo(-16, 8, -10, -6, 0, 2);
          g.bezierCurveTo(10, -6, 16, 8, 0, 24);
          g.fill();
        }
        break;
      case "leaf":
        for (let i = 0; i < 7; i++) {
          const w = 40 - i * 4.5;
          const y = 30 - i * 9;
          setFill(g, i % 2 === 0 ? milk : line2);
          g.beginPath();
          g.ellipse(0, y, w, 9, 0, Math.PI, Math.PI * 2);
          g.fill();
        }
        setFill(g, milk);
        fillEllipse(g, -2, -34, 4, 70, line2);
        break;
      case "tulip":
        for (let i = 0; i < 3; i++) {
          const y = 22 - i * 20;
          const w = 30 - i * 6;
          setFill(g, milk);
          g.beginPath();
          g.ellipse(0, y, w, 13, 0, 0, Math.PI * 2);
          g.fill();
          setFill(g, line2);
          g.beginPath();
          g.ellipse(0, y + 4, w - 8, 6, 0, Math.PI, Math.PI * 2);
          g.fill();
        }
        fillEllipse(g, -1.5, -30, 3, 64, milk);
        break;
      case "swan":
        setFill(g, milk);
        for (let i = 0; i < 5; i++) {
          g.beginPath();
          g.ellipse(-10 + i * 4, 24 - i * 9, 26 - i * 3, 8, -0.5, 0, Math.PI * 2);
          g.fill();
        }
        g.lineWidth = 7;
        g.strokeStyle = `rgb(${milk.r},${milk.g},${milk.b})`;
        g.lineCap = "round";
        g.beginPath();
        g.moveTo(14, 26);
        g.bezierCurveTo(40, 10, 34, -28, 14, -30);
        g.stroke();
        fillEllipse(g, 6, -38, 14, 12, milk);
        break;
    }
    g.restore();
  }

  // src/data.ts
  var DRINK_KEYS = "1234QWERASDFZXCV";
  var DESSERT_KEYS = "5678TYUIGHJK";
  var DRINK_SPECS = [
    ["MUG", "Mug", "cup", rgb(244, 236, 222)],
    ["GLASS", "Glass", "cup", rgb(206, 232, 238)],
    ["ICE", "Ice", "ice", rgb(214, 240, 248)],
    ["ESPRESSO", "Espresso", "liquid", rgb(96, 56, 34), 1, 1],
    ["WATER", "Water", "liquid", rgb(140, 196, 236), 1.5, 0],
    ["STEAMED_MILK", "Steamed Milk", "liquid", rgb(240, 226, 204), 1.5, 0.9],
    ["COLD_MILK", "Cold Milk", "liquid", rgb(250, 247, 240), 1.5, 0.9],
    ["FOAM", "Milk Foam", "foam", rgb(255, 251, 243), 0.7, 0],
    ["VANILLA", "Vanilla Syrup", "liquid", rgb(238, 208, 140), 0.35, 0.5],
    ["CARAMEL", "Caramel Syrup", "liquid", rgb(194, 120, 48), 0.35, 0.7],
    ["CHOCOLATE", "Chocolate", "liquid", rgb(84, 44, 26), 0.5, 1.6],
    ["MATCHA", "Matcha", "liquid", rgb(128, 168, 82), 0.9, 1.4],
    ["CHAI", "Chai", "liquid", rgb(178, 120, 72), 1, 1],
    ["WHIP", "Whipped Cream", "topping", rgb(255, 252, 246)],
    ["DRIZZLE", "Caramel Drizzle", "topping", rgb(186, 112, 40)],
    ["CINNAMON", "Cinnamon", "topping", rgb(146, 80, 44)]
  ];
  var DESSERT_SPECS = [
    ["PLATE", "Plate", "plate", rgb(250, 250, 248)],
    ["CROISSANT", "Croissant", "pastry", rgb(226, 166, 82)],
    ["COOKIE", "Cookie", "pastry", rgb(200, 146, 88)],
    ["CAKE", "Cake Slice", "pastry", rgb(250, 234, 214)],
    ["WAFFLE", "Waffle", "pastry", rgb(224, 172, 98)],
    ["OVEN", "Warm Up", "warm", rgb(232, 118, 62)],
    ["STRAWBERRY", "Strawberry", "garnish", rgb(220, 62, 72)],
    ["SUGAR", "Icing Sugar", "garnish", rgb(246, 246, 250)],
    ["CHOC_SAUCE", "Choc Sauce", "garnish", rgb(92, 50, 30)],
    ["CREAM", "Cream", "garnish", rgb(255, 252, 246)]
  ];
  function build(specs, station, keys) {
    return specs.map(([id, label, kind, color, volume = 0, pigment = 0], position) => ({
      id,
      label,
      kind,
      color,
      volume,
      pigment,
      station,
      position,
      key: keys[position]
    }));
  }
  var INGREDIENTS = [
    ...build(DRINK_SPECS, "drinks", DRINK_KEYS),
    ...build(DESSERT_SPECS, "desserts", DESSERT_KEYS)
  ];
  var byId = new Map(INGREDIENTS.map((i) => [i.id, i]));
  function ing(id) {
    const found = byId.get(id);
    if (!found) {
      throw new Error(`Unknown ingredient ${id}`);
    }
    return found;
  }
  function ingredientForKey(key) {
    const upper = key.toUpperCase();
    return INGREDIENTS.find((i) => i.key === upper);
  }
  function isBase(i) {
    return i.kind === "cup" || i.kind === "plate";
  }
  function isStarter(i) {
    return i.id === "MUG" || i.id === "ESPRESSO" || i.id === "WATER" || i.id === "STEAMED_MILK";
  }
  function recipe(id, title, price, ...steps) {
    return { id, title, price, steps: steps.map(ing), dessert: steps[0] === "PLATE" };
  }
  var RECIPES = [
    recipe("ESPRESSO", "Espresso", 3, "MUG", "ESPRESSO"),
    recipe("DOPPIO", "Doppio", 4, "MUG", "ESPRESSO", "ESPRESSO"),
    recipe("AMERICANO", "Americano", 4, "MUG", "ESPRESSO", "WATER"),
    recipe("LATTE", "Latte", 5, "MUG", "ESPRESSO", "STEAMED_MILK"),
    recipe("FLAT_WHITE", "Flat White", 6, "MUG", "ESPRESSO", "ESPRESSO", "STEAMED_MILK"),
    recipe("MACCHIATO", "Macchiato", 5, "MUG", "ESPRESSO", "FOAM"),
    recipe("CAPPUCCINO", "Cappuccino", 6, "MUG", "ESPRESSO", "STEAMED_MILK", "FOAM"),
    recipe("VANILLA_LATTE", "Vanilla Latte", 6, "MUG", "VANILLA", "ESPRESSO", "STEAMED_MILK"),
    recipe("CARAMEL_LATTE", "Caramel Latte", 6, "MUG", "CARAMEL", "ESPRESSO", "STEAMED_MILK"),
    recipe("ICED_AMERICANO", "Iced Americano", 5, "GLASS", "ICE", "ESPRESSO", "WATER"),
    recipe("ICED_LATTE", "Iced Latte", 6, "GLASS", "ICE", "COLD_MILK", "ESPRESSO"),
    recipe("ICED_CARAMEL_LATTE", "Iced Caramel Latte", 7, "GLASS", "CARAMEL", "ICE", "COLD_MILK", "ESPRESSO"),
    recipe("HOT_CHOCOLATE", "Hot Chocolate", 5, "MUG", "CHOCOLATE", "STEAMED_MILK"),
    recipe("MOCHA", "Mocha", 7, "MUG", "CHOCOLATE", "ESPRESSO", "STEAMED_MILK"),
    recipe("MATCHA_LATTE", "Matcha Latte", 6, "MUG", "MATCHA", "STEAMED_MILK"),
    recipe("ICED_MATCHA", "Iced Matcha", 7, "GLASS", "ICE", "COLD_MILK", "MATCHA"),
    recipe("CARAMEL_MACCHIATO", "Caramel Macchiato", 8, "MUG", "VANILLA", "STEAMED_MILK", "ESPRESSO", "DRIZZLE"),
    recipe("MOCHA_SUPREME", "Mocha Supreme", 9, "MUG", "CHOCOLATE", "ESPRESSO", "STEAMED_MILK", "WHIP"),
    recipe("CHAI_LATTE", "Chai Latte", 7, "MUG", "CHAI", "STEAMED_MILK", "CINNAMON"),
    recipe("ICED_CHAI", "Iced Chai", 7, "GLASS", "ICE", "CHAI", "COLD_MILK"),
    recipe("DIRTY_CHAI", "Dirty Chai", 8, "MUG", "CHAI", "ESPRESSO", "STEAMED_MILK", "CINNAMON"),
    recipe("FRESH_COOKIE", "Fresh Cookie", 3, "PLATE", "COOKIE", "OVEN"),
    recipe("WARM_CROISSANT", "Warm Croissant", 4, "PLATE", "CROISSANT", "OVEN"),
    recipe("CHOCOLATE_CROISSANT", "Chocolate Croissant", 5, "PLATE", "CROISSANT", "OVEN", "CHOC_SAUCE"),
    recipe("CHOCOLATE_CAKE", "Chocolate Cake", 6, "PLATE", "CAKE", "CHOC_SAUCE"),
    recipe("STRAWBERRY_CAKE", "Strawberry Cake", 6, "PLATE", "CAKE", "CREAM", "STRAWBERRY"),
    recipe("SUGAR_WAFFLE", "Sugar Waffle", 5, "PLATE", "WAFFLE", "OVEN", "SUGAR"),
    recipe("BERRY_WAFFLE", "Berry Waffle", 7, "PLATE", "WAFFLE", "OVEN", "CREAM", "STRAWBERRY")
  ];
  var extraShots = /* @__PURE__ */ new Map();
  function canAddShot(r) {
    return !r.dessert && !r.base && r.steps.includes(ing("ESPRESSO"));
  }
  function withExtraShot(r) {
    let extra = extraShots.get(r);
    if (!extra) {
      const steps = [...r.steps];
      steps.splice(steps.lastIndexOf(ing("ESPRESSO")) + 1, 0, ing("ESPRESSO"));
      extra = { id: `${r.id}+SHOT`, title: `${r.title} + extra shot`, price: r.price + 1, steps, dessert: false, base: r };
      extraShots.set(r, extra);
    }
    return extra;
  }
  function recipeById(id) {
    if (id.endsWith("+SHOT")) return withExtraShot(recipeById(id.slice(0, -5)));
    const found = RECIPES.find((r) => r.id === id);
    if (!found) {
      throw new Error(`Unknown recipe ${id}`);
    }
    return found;
  }
  function upgrade(id, title, cost, description, ...unlocks) {
    return { id, title, cost, description, unlocks: unlocks.map(ing) };
  }
  var UPGRADES = [
    upgrade("MILK_FROTHER", "Milk Frother", 40, "Silky foam for the classics.", "FOAM"),
    upgrade("TIP_JAR", "Tip Jar", 60, "Delighted guests tip 50% more."),
    upgrade("PASTRY_CASE", "Pastry Case", 70, "Plates, croissants, cookies and an oven.", "PLATE", "CROISSANT", "COOKIE", "OVEN"),
    upgrade("SYRUP_SHELF", "Syrup Shelf", 90, "Vanilla and caramel syrups.", "VANILLA", "CARAMEL"),
    upgrade("COMFY_CHAIRS", "Comfy Chairs", 110, "Guests happily wait 30% longer."),
    upgrade("ICE_MACHINE", "Ice Machine", 140, "Glasses, ice and cold milk.", "GLASS", "ICE", "COLD_MILK"),
    upgrade("CAKE_STAND", "Cake Stand", 150, "Cake, cream, berries and chocolate sauce.", "CAKE", "CREAM", "STRAWBERRY", "CHOC_SAUCE"),
    upgrade("COCOA_STATION", "Cocoa Station", 180, "Rich chocolate sauce.", "CHOCOLATE"),
    upgrade("MATCHA_KIT", "Matcha Kit", 220, "Whisked green tea.", "MATCHA"),
    upgrade("WAFFLE_IRON", "Waffle Iron", 230, "Golden waffles and icing sugar.", "WAFFLE", "SUGAR"),
    upgrade("DESSERT_BAR", "Dessert Bar", 270, "Whipped cream and caramel drizzle.", "WHIP", "DRIZZLE"),
    upgrade("SPICE_RACK", "Spice Rack", 320, "Chai concentrate and cinnamon.", "CHAI", "CINNAMON")
  ];
  function upgradeById(id) {
    return UPGRADES.find((u) => u.id === id);
  }
  function unlockerOf(i) {
    return UPGRADES.find((u) => u.unlocks.includes(i));
  }
  function requiredUpgrades(r) {
    const needed = /* @__PURE__ */ new Set();
    for (const step of r.steps) {
      const u = unlockerOf(step);
      if (u) {
        needed.add(u);
      }
    }
    return needed;
  }
  function recipesNeeding(u) {
    return RECIPES.filter((r) => requiredUpgrades(r).has(u));
  }
  var DECOR_CATEGORIES = [
    { id: "wallpaper", title: "Wallpaper" },
    { id: "counter", title: "Counter" },
    { id: "lights", title: "Lighting" },
    { id: "art", title: "Wall art" },
    { id: "plant", title: "Counter plant" }
  ];
  var MAX_COZINESS = 40;
  function decor(id, category, title, cost, cozy) {
    return { id, category, title, cost, cozy };
  }
  var DECOR = [
    decor("WALL_CREAM", "wallpaper", "Cream Stripes", 0, 0),
    decor("WALL_MINT", "wallpaper", "Mint Stripes", 40, 4),
    decor("WALL_ROSE", "wallpaper", "Rose Polka", 60, 6),
    decor("WALL_SKY", "wallpaper", "Sky Checks", 80, 8),
    decor("WALL_HONEY", "wallpaper", "Honey Diamonds", 110, 10),
    decor("COUNTER_OAK", "counter", "Oak", 0, 0),
    decor("COUNTER_WALNUT", "counter", "Walnut", 30, 3),
    decor("COUNTER_MINT", "counter", "Mint Paint", 50, 5),
    decor("COUNTER_BLUSH", "counter", "Blush Paint", 50, 5),
    decor("COUNTER_MARBLE", "counter", "Marble", 120, 10),
    decor("LIGHT_BULBS", "lights", "Pendant Lamps", 0, 0),
    decor("LIGHT_STRING", "lights", "String Lights", 45, 5),
    decor("LIGHT_LANTERNS", "lights", "Paper Lanterns", 70, 7),
    decor("LIGHT_STARS", "lights", "Star Garland", 90, 8),
    decor("ART_NONE", "art", "Bare Wall", 0, 0),
    decor("ART_COFFEE", "art", "Coffee Print", 35, 3),
    decor("ART_HILLS", "art", "Rolling Hills", 55, 5),
    decor("ART_CAT", "art", "Cat Portrait", 75, 7),
    decor("PLANT_NONE", "plant", "No Plant", 0, 0),
    decor("PLANT_FERN", "plant", "Fern", 25, 3),
    decor("PLANT_CACTUS", "plant", "Cactus", 30, 3),
    decor("PLANT_SUNFLOWER", "plant", "Sunflowers", 45, 5),
    decor("PLANT_BLOSSOM", "plant", "Cherry Blossom", 90, 9)
  ];
  function decorOptions(category) {
    return DECOR.filter((d) => d.category === category);
  }
  function decorById(id) {
    return DECOR.find((d) => d.id === id);
  }
  function defaultLook() {
    return {
      wallpaper: decorOptions("wallpaper")[0],
      counter: decorOptions("counter")[0],
      lights: decorOptions("lights")[0],
      art: decorOptions("art")[0],
      plant: decorOptions("plant")[0]
    };
  }

  // src/art.ts
  function easeOut(t) {
    t = Math.max(0, Math.min(1, t));
    return 1 - Math.pow(1 - t, 3);
  }
  function easeOutBack(t) {
    t = Math.max(0, Math.min(1, t));
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }
  function card(g, x, y, w, h, r, fill, border) {
    fillRRect(g, x, y + 5, w, h, r, rgb(60, 40, 25, 40));
    fillRRect(g, x, y, w, h, r, fill);
    if (border) {
      setStroke(g, border, 1.5, false);
      strokeRRect(g, x + 0.75, y + 0.75, w - 1.5, h - 1.5, r);
    }
  }
  function coin(g, cx, cy, r) {
    fillEllipse(g, cx - r, cy - r + 1.5, r * 2, r * 2, rgb(186, 130, 40));
    fillEllipse(g, cx - r, cy - r, r * 2, r * 2, rgb(240, 192, 76));
    fillEllipse(g, cx - r * 0.6, cy - r * 0.6, r * 1.2, r * 1.2, rgb(255, 226, 140));
    centered(g, "$", cx, cy + r * 0.45, font(Math.max(8, Math.floor(r * 1.2))), rgb(176, 120, 36));
  }
  function heart(g, cx, cy, size, color) {
    const s = size / 20;
    g.beginPath();
    g.moveTo(cx, cy + 8 * s);
    g.bezierCurveTo(cx - 14 * s, cy - 1 * s, cx - 9 * s, cy - 13 * s, cx, cy - 5 * s);
    g.bezierCurveTo(cx + 9 * s, cy - 13 * s, cx + 14 * s, cy - 1 * s, cx, cy + 8 * s);
    setFill(g, color);
    g.fill();
  }
  function star(g, cx, cy, r, filled) {
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const angle = -Math.PI / 2 + i * Math.PI / 5;
      const radius = i % 2 === 0 ? r : r * 0.45;
      const px = cx + Math.cos(angle) * radius;
      const py = cy + Math.sin(angle) * radius;
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.closePath();
    setFill(g, filled ? rgb(240, 186, 64) : rgb(224, 212, 192));
    g.fill();
    setStroke(g, filled ? rgb(198, 140, 40) : rgb(200, 186, 164), 1.5);
    g.stroke();
  }
  function emojiStar(g, cx, cy, size) {
    g.font = `${size}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    setFill(g, rgb(240, 186, 64));
    g.fillText("\u2B50", cx, cy);
    g.textAlign = "left";
    g.textBaseline = "alphabetic";
  }
  function mugBody(g) {
    g.beginPath();
    g.moveTo(-58, -124);
    g.lineTo(58, -124);
    g.lineTo(50, -14);
    g.quadraticCurveTo(48, 0, 34, 0);
    g.lineTo(-34, 0);
    g.quadraticCurveTo(-48, 0, -50, -14);
    g.closePath();
  }
  function mugInside(g) {
    g.beginPath();
    g.moveTo(-52, -122);
    g.lineTo(52, -122);
    g.lineTo(45, -17);
    g.quadraticCurveTo(43, -7, 32, -7);
    g.lineTo(-32, -7);
    g.quadraticCurveTo(-43, -7, -45, -17);
    g.closePath();
  }
  function glassBody(g) {
    g.beginPath();
    g.moveTo(-52, -168);
    g.lineTo(52, -168);
    g.lineTo(43, -10);
    g.quadraticCurveTo(42, 0, 31, 0);
    g.lineTo(-31, 0);
    g.quadraticCurveTo(-42, 0, -43, -10);
    g.closePath();
  }
  function glassInside(g) {
    g.beginPath();
    g.moveTo(-47, -166);
    g.lineTo(47, -166);
    g.lineTo(38, -15);
    g.quadraticCurveTo(37, -7, 28, -7);
    g.lineTo(-28, -7);
    g.quadraticCurveTo(-37, -7, -38, -15);
    g.closePath();
  }
  var WHIP_PUFFS = [[-30, 2, 22], [30, 2, 22], [0, -6, 26], [-14, -22, 18], [14, -22, 18], [0, -36, 14]];
  var CREAM_PUFFS = [[-12, 2, 12], [12, 2, 12], [0, -8, 13], [0, -18, 8]];
  function drawDrink(g, drink, cx, bottom, scale, time) {
    if (!drink.cup) return bottom;
    if (drink.isPlate) return drawPlate(g, drink, cx, bottom, scale, time);
    const glass = drink.cup === ing("GLASS");
    const pop = easeOutBack(drink.cupGrow);
    g.save();
    g.translate(cx, bottom);
    g.scale(scale * pop, scale * pop);
    const body2 = glass ? glassBody : mugBody;
    const inside2 = glass ? glassInside : mugInside;
    const insideTop = glass ? -166 : -122;
    const insideHeight = -7 - insideTop;
    const capacity = glass ? 3.6 : 4;
    fillEllipse(g, -62, -8, 124, 16, rgb(50, 30, 20, 50));
    if (!glass) {
      setStroke(g, rgb(236, 244, 246, 200), 12);
      strokeEllipse(g, 36, -102, 46, 62);
      setStroke(g, rgb(150, 176, 182, 160), 2, false);
      strokeEllipse(g, 30, -108, 58, 74);
    }
    setFill(g, rgb(255, 255, 255, 120));
    body2(g);
    g.fill();
    const layers = drink.layers;
    const total = layers.reduce((sum, l) => sum + l.ingredient.volume, 0);
    const unit = insideHeight * 0.86 / Math.max(capacity, total);
    g.save();
    inside2(g);
    g.clip();
    let y = -7;
    const blend = drink.blend;
    let surface = null;
    let below = null;
    const liquidBottom = y;
    for (const layer of layers) {
      if (!layer.mixes) continue;
      const h = layer.ingredient.volume * unit * easeOut(layer.grow);
      const own = layer.ingredient.color;
      const c = blend ? mix(own, blend, easeOut(layer.mix)) : own;
      setFill(g, c);
      g.fillRect(-70, y - h, 140, h + 1);
      if (below && (below.r !== c.r || below.g !== c.g || below.b !== c.b)) {
        const band = Math.min(14, h);
        gradientRect(g, -70, y - band / 2, 140, band, y + band / 2, below, y - band / 2, c);
      }
      below = c;
      y -= h;
      surface = c;
    }
    const liquidTop = y;
    if (liquidTop < liquidBottom) {
      for (const layer of layers) {
        if (!layer.mixes || layer.mix >= 1 || layer.grow < 0.2) continue;
        const fade = 1 - easeOut(layer.mix);
        setStroke(g, alpha(mix(layer.ingredient.color, WHITE, 0.08), 0.85 * fade), 5);
        const depth = liquidBottom - liquidTop;
        for (let k = 0; k < 3; k++) {
          const base = liquidTop + depth * (0.25 + k * 0.25);
          const phase = time * 7 + k * 2.1 + layer.mix * 6;
          g.beginPath();
          for (let i = 0; i <= 20; i++) {
            const px = -46 + i * 4.6;
            const py = base + Math.sin(phase + i * 0.45) * (4 + 6 * fade) + (k - 1) * 4 * layer.mix;
            if (i === 0) g.moveTo(px, py);
            else g.lineTo(px, py);
          }
          g.stroke();
        }
      }
    }
    for (const layer of layers) {
      if (layer.ingredient.kind !== "foam") continue;
      const h = layer.ingredient.volume * unit * easeOut(layer.grow);
      if (surface) {
        gradientRect(g, -70, y - 5, 140, 10, y + 5, surface, y - 5, layer.ingredient.color);
      }
      setFill(g, layer.ingredient.color);
      g.fillRect(-70, y - h, 140, h - (surface ? 4 : 0) + 1);
      setFill(g, rgb(236, 226, 210));
      for (let i = 0; i < 9; i++) {
        const bx = -44 + i * 11 + i % 2 * 3;
        const by = y - h * (0.25 + 0.5 * (i * 37 % 10) / 10);
        fillEllipse(g, bx, by, 4, 4);
      }
      y -= h;
      surface = layer.ingredient.color;
    }
    if (surface) {
      fillEllipse(g, -58, y - 4, 116, 8, mix(surface, WHITE, 0.18));
    }
    if (surface && drink.art) {
      fillEllipse(g, -60, y - 11, 120, 22, mix(surface, rgb(150, 100, 64), 0.5));
      g.save();
      g.translate(0, y);
      g.scale(1, 0.2);
      drawLatteArt(g, drink.art, 48, 1, mix(surface, rgb(150, 100, 64), 0.5));
      g.restore();
    }
    for (const layer of layers) {
      if (layer.ingredient.id === "ICE") drawIce(g, layer.grow, glass);
    }
    g.restore();
    setStroke(g, rgb(150, 178, 186, 200), 3);
    body2(g);
    g.stroke();
    fillRRect(g, -44, insideTop + 14, 8, insideHeight * 0.65, 8, rgb(255, 255, 255, 140));
    setStroke(g, rgb(255, 255, 255, 220), 2, false);
    line(g, -56, glass ? -167 : -123, 56, glass ? -167 : -123);
    let top = y;
    for (const layer of layers) {
      const t = easeOut(layer.grow);
      switch (layer.ingredient.id) {
        case "WHIP": {
          const s = easeOutBack(layer.grow);
          for (const [shade, dy] of [[rgb(230, 218, 200), 2], [layer.ingredient.color, 0]]) {
            setFill(g, shade);
            for (const [px, py, pr] of WHIP_PUFFS) {
              const r = pr * s;
              fillEllipse(g, px * s - r, top + py * s - r + dy, r * 2, r * 2);
            }
          }
          top -= 40 * s;
          break;
        }
        case "DRIZZLE": {
          const points = Math.max(2, Math.round(11 * t));
          const pts = [];
          for (let i = 0; i < points; i++) pts.push([-40 + i * 8, top + 8 + (i % 2 === 0 ? -5 : 5)]);
          setStroke(g, layer.ingredient.color, 4.5);
          polyPath(g, pts);
          g.stroke();
          break;
        }
        case "CINNAMON": {
          setFill(g, alpha(layer.ingredient.color, t));
          for (let i = 0; i < 22; i++) {
            const px = -40 + i * 53 % 80;
            const py = top - 2 + i * 29 % 9 - (1 - t) * 30;
            fillEllipse(g, px, py, 3.5, 3.5);
          }
          break;
        }
      }
    }
    g.restore();
    return bottom + y * scale * pop;
  }
  function drawIce(g, grow, glass) {
    const drop = (1 - easeOut(grow)) * -150;
    const cubes = glass ? [[-24, -36, 12], [10, -42, -14], [-8, -70, 20], [18, -84, 6], [-22, -102, -10]] : [[-20, -34, 12], [12, -40, -14], [-4, -66, 20]];
    g.save();
    g.globalAlpha *= Math.min(1, grow * 1.6);
    for (const [x, y, deg] of cubes) {
      g.save();
      g.translate(x, y + drop);
      g.rotate(deg * Math.PI / 180);
      fillRRect(g, -13, -13, 26, 26, 8, rgb(232, 248, 255, 170));
      setStroke(g, rgb(255, 255, 255, 210), 2, false);
      strokeRRect(g, -13, -13, 26, 26, 8);
      fillRRect(g, -8, -9, 7, 5, 4, rgb(255, 255, 255, 210));
      g.restore();
    }
    g.restore();
  }
  function drawPlate(g, plate, cx, bottom, scale, time) {
    const pop = easeOutBack(plate.cupGrow);
    g.save();
    g.translate(cx, bottom);
    g.scale(scale * pop, scale * pop);
    fillEllipse(g, -70, -10, 140, 18, rgb(50, 30, 20, 50));
    fillEllipse(g, -72, -26, 144, 28, rgb(214, 218, 222));
    fillEllipse(g, -72, -29, 144, 28, rgb(252, 252, 250));
    fillEllipse(g, -52, -24, 104, 18, rgb(232, 234, 236));
    setStroke(g, rgb(150, 186, 196), 2, false);
    strokeEllipse(g, -64, -27, 128, 24);
    let warm = 0;
    for (const layer of plate.layers) {
      if (layer.ingredient.id === "OVEN") warm = Math.max(warm, easeOut(layer.grow));
    }
    let top = -14;
    for (const layer of plate.layers) {
      const item2 = layer.ingredient;
      const s = easeOutBack(layer.grow);
      const t = easeOut(layer.grow);
      switch (item2.id) {
        case "CROISSANT":
          top -= croissant(g, top, s, warm);
          break;
        case "COOKIE":
          top -= cookie(g, top, s, warm);
          break;
        case "CAKE":
          top -= cake(g, top, s);
          break;
        case "WAFFLE":
          top -= waffle(g, top, s, warm);
          break;
        case "CREAM": {
          for (const [shade, dy] of [[rgb(226, 214, 198), 2], [item2.color, 0]]) {
            setFill(g, shade);
            for (const [px, py, pr] of CREAM_PUFFS) {
              const r = pr * s;
              fillEllipse(g, px * s - r, top + py * s - r + dy, r * 2, r * 2);
            }
          }
          top -= 22 * s;
          break;
        }
        case "STRAWBERRY": {
          const by = top - 6 - (1 - t) * 40;
          g.beginPath();
          g.moveTo(0, by + 12 * s);
          g.bezierCurveTo(-14 * s, by + 2 * s, -11 * s, by - 10 * s, 0, by - 8 * s);
          g.bezierCurveTo(11 * s, by - 10 * s, 14 * s, by + 2 * s, 0, by + 12 * s);
          setFill(g, item2.color);
          g.fill();
          setFill(g, rgb(255, 230, 150));
          for (const [dx, dy] of [[-4, -1], [4, 0], [0, 5], [-2, -5], [3, -5]]) {
            fillEllipse(g, dx * s - 1, by + dy * s - 1, 2, 2);
          }
          setFill(g, rgb(96, 150, 80));
          fillEllipse(g, -7 * s, by - 12 * s, 7 * s, 5 * s);
          fillEllipse(g, 0, by - 12 * s, 7 * s, 5 * s);
          top -= 12;
          break;
        }
        case "SUGAR": {
          setFill(g, alpha(WHITE, t));
          for (let i = 0; i < 26; i++) {
            const px = -34 + i * 47 % 68;
            const py = top + 2 + i * 31 % 12 - (1 - t) * 30;
            fillEllipse(g, px, py, 3, 3);
          }
          break;
        }
        case "CHOC_SAUCE": {
          const points = Math.max(2, Math.round(9 * t));
          const pts = [];
          for (let i = 0; i < points; i++) pts.push([-30 + i * 7.5, top + 6 + (i % 2 === 0 ? -4 : 4)]);
          setStroke(g, item2.color, 4.5);
          polyPath(g, pts);
          g.stroke();
          break;
        }
      }
    }
    if (warm > 0) {
      for (let k = 0; k < 3; k++) {
        const phase = (time * 0.7 + k * 0.33) % 1;
        setStroke(g, rgb(255, 255, 255, Math.floor(150 * warm * Math.sin(Math.PI * phase))), 3);
        const sx = -18 + k * 18;
        const sy = top - 6 - phase * 34;
        g.beginPath();
        g.moveTo(sx, sy);
        g.bezierCurveTo(sx + 7, sy - 8, sx - 7, sy - 16, sx, sy - 24);
        g.stroke();
      }
    }
    g.restore();
    return bottom + top * scale * pop;
  }
  function toasted(base, warm) {
    return mix(base, rgb(176, 96, 40), warm * 0.35);
  }
  function croissant(g, top, s, warm) {
    const base = toasted(ing("CROISSANT").color, warm);
    const lobes = [[-34, 4, 14], [-20, -6, 18], [0, -10, 22], [20, -6, 18], [34, 4, 14]];
    for (const [lx, ly, lr] of lobes) {
      const r = lr * s;
      fillEllipse(g, lx * s - r, top + ly * s - r + 2, r * 2, r * 1.6, mix(base, BLACK, 0.18));
      fillEllipse(g, lx * s - r, top + ly * s - r, r * 2, r * 1.6, base);
    }
    setStroke(g, mix(base, WHITE, 0.3), 2);
    for (const [lx, ly] of lobes) {
      line(g, lx * s - 3 * s, top + (ly - 8) * s, lx * s + 3 * s, top + (ly - 4) * s);
    }
    return 22 * s;
  }
  function cookie(g, top, s, warm) {
    const base = toasted(ing("COOKIE").color, warm);
    fillEllipse(g, -32 * s, top - 12 * s, 64 * s, 22 * s, mix(base, BLACK, 0.2));
    fillEllipse(g, -32 * s, top - 15 * s, 64 * s, 22 * s, base);
    setFill(g, rgb(80, 44, 26));
    for (const [cx, cy] of [[-16, -6], [4, -10], [16, -3], [-4, -2], [-22, -2], [10, 1]]) {
      fillEllipse(g, cx * s - 3, top + cy * s - 2, 6 * s, 4.5 * s);
    }
    return 12 * s;
  }
  function cake(g, top, s) {
    const w = 72 * s;
    const h = 46 * s;
    polyPath(g, [[-w / 2, top - h], [w / 2, top - h], [w / 2 - 14 * s, top - h - 10 * s], [-w / 2 + 6 * s, top - h - 10 * s]], true);
    setFill(g, rgb(250, 244, 236));
    g.fill();
    setFill(g, ing("CAKE").color);
    g.fillRect(-w / 2, top - h, w, h);
    setFill(g, rgb(236, 150, 150));
    g.fillRect(-w / 2, top - h * 0.55, w, 6 * s);
    setFill(g, rgb(255, 250, 244));
    g.fillRect(-w / 2, top - h, w, 6 * s);
    setStroke(g, rgb(214, 190, 164), 1.5, false);
    g.strokeRect(-w / 2, top - h, w, h);
    return 50 * s;
  }
  function waffle(g, top, s, warm) {
    const base = toasted(ing("WAFFLE").color, warm);
    fillRRect(g, -36 * s, top - 15 * s, 72 * s, 24 * s, 14 * s, mix(base, BLACK, 0.2));
    fillRRect(g, -36 * s, top - 18 * s, 72 * s, 24 * s, 14 * s, base);
    setStroke(g, mix(base, BLACK, 0.22), 1.6, false);
    for (let i = 1; i < 6; i++) {
      const gx = -36 * s + i * 12 * s;
      line(g, gx, top - 16 * s, gx, top + 4 * s);
    }
    line(g, -34 * s, top - 6 * s, 34 * s, top - 6 * s);
    return 16 * s;
  }
  function drawIcon(g, item2, cx, cy, r, enabled) {
    g.save();
    if (!enabled) g.globalAlpha *= 0.35;
    const pale = item2.color.r + item2.color.g > 440;
    fillCircle(g, cx, cy, r, pale ? rgb(226, 238, 240) : mix(item2.color, WHITE, 0.72));
    g.translate(cx, cy);
    g.scale(r / 20, r / 20);
    const outline3 = mix(item2.color, BLACK, 0.45);
    setStroke(g, outline3, 2);
    switch (item2.id) {
      case "MUG":
        strokeEllipse(g, 5, -6, 10, 12);
        fillRRect(g, -11, -11, 18, 22, 6, WHITE);
        strokeRRect(g, -11, -11, 18, 22, 6);
        fillRRect(g, -8, -7, 12, 4, 3, rgb(150, 96, 60));
        break;
      case "GLASS":
        polyPath(g, [[-9, -14], [9, -14], [6, 14], [-6, 14]], true);
        setFill(g, rgb(255, 255, 255, 200));
        g.fill();
        setStroke(g, rgb(100, 150, 166), 2);
        g.stroke();
        fillRRect(g, -6, -10, 3, 18, 3, rgb(255, 255, 255, 230));
        break;
      case "ICE":
        setStroke(g, rgb(110, 170, 196), 2);
        for (const [x, y] of [[-12, -2], [2, -12], [2, 2]]) {
          fillRRect(g, x, y, 11, 11, 4, rgb(240, 252, 255));
          strokeRRect(g, x, y, 11, 11, 4);
        }
        break;
      case "FOAM":
        setStroke(g, rgb(200, 186, 166), 2);
        for (const [x, y, rr] of [[-10, 2, 8], [2, 3, 9], [-4, -8, 8], [9, -5, 6]]) {
          fillEllipse(g, x - rr, y - rr, rr * 2, rr * 2, WHITE);
          strokeEllipse(g, x - rr, y - rr, rr * 2, rr * 2);
        }
        break;
      case "WHIP":
        g.beginPath();
        g.moveTo(-13, 10);
        g.quadraticCurveTo(-16, -2, -6, -3);
        g.quadraticCurveTo(-6, -12, 2, -12);
        g.quadraticCurveTo(0, -16, 4, -18);
        g.quadraticCurveTo(8, -10, 6, -6);
        g.quadraticCurveTo(16, -4, 13, 10);
        g.closePath();
        setFill(g, WHITE);
        g.fill();
        setStroke(g, rgb(196, 180, 160), 2);
        g.stroke();
        break;
      case "DRIZZLE":
        setStroke(g, item2.color, 4);
        polyPath(g, [[-13, -8], [-6, 6], [0, -8], [6, 6], [13, -8]]);
        g.stroke();
        break;
      case "PLATE":
        fillEllipse(g, -15, -6, 30, 14, rgb(200, 206, 210));
        fillEllipse(g, -15, -8, 30, 14, WHITE);
        setStroke(g, rgb(150, 186, 196), 2);
        strokeEllipse(g, -10, -5, 20, 8);
        break;
      case "CROISSANT":
      case "COOKIE":
      case "CAKE":
      case "WAFFLE":
        g.scale(0.36, 0.36);
        if (item2.id === "CROISSANT") croissant(g, 14, 1, 0);
        else if (item2.id === "COOKIE") cookie(g, 8, 1, 0);
        else if (item2.id === "CAKE") cake(g, 26, 1);
        else waffle(g, 8, 1, 0);
        break;
      case "OVEN":
        g.beginPath();
        g.moveTo(0, -15);
        g.bezierCurveTo(10, -4, 11, 4, 9, 9);
        g.bezierCurveTo(6, 15, -6, 15, -9, 9);
        g.bezierCurveTo(-11, 3, -6, -2, -3, -6);
        g.bezierCurveTo(-2, -1, 2, 0, 0, -15);
        setFill(g, item2.color);
        g.fill();
        fillEllipse(g, -4, 2, 8, 10, rgb(255, 206, 96));
        break;
      case "STRAWBERRY":
        g.beginPath();
        g.moveTo(0, 14);
        g.bezierCurveTo(-14, 4, -11, -9, 0, -7);
        g.bezierCurveTo(11, -9, 14, 4, 0, 14);
        setFill(g, item2.color);
        g.fill();
        fillEllipse(g, -8, -13, 8, 6, rgb(96, 150, 80));
        fillEllipse(g, 0, -13, 8, 6);
        break;
      case "SUGAR":
        fillRRect(g, -8, -14, 16, 12, 5, rgb(200, 196, 210));
        setFill(g, rgb(170, 166, 180));
        for (const [x, y] of [[-8, 2], [-2, 6], [5, 3], [0, 11], [-6, 10], [7, 10]]) fillEllipse(g, x, y, 3, 3);
        break;
      case "CREAM":
        setFill(g, WHITE);
        for (const [x, y, rr] of [[-7, 5, 8], [7, 5, 8], [0, -3, 9], [0, -11, 5]]) fillEllipse(g, x - rr, y - rr, rr * 2, rr * 2);
        setStroke(g, rgb(200, 186, 166), 2);
        strokeEllipse(g, -15, -12, 30, 26);
        break;
      case "CINNAMON":
        g.rotate(-35 * Math.PI / 180);
        fillRRect(g, -14, -6, 28, 6, 4, item2.color);
        fillRRect(g, -14, 1, 28, 6, 4, item2.color);
        fillEllipse(g, -14, -6, 5, 6, mix(item2.color, WHITE, 0.3));
        fillEllipse(g, -14, 1, 5, 6);
        break;
      default:
        g.beginPath();
        g.moveTo(0, -16);
        g.bezierCurveTo(6, -8, 12, -1, 12, 6);
        g.bezierCurveTo(12, 13, 7, 16, 0, 16);
        g.bezierCurveTo(-7, 16, -12, 13, -12, 6);
        g.bezierCurveTo(-12, -1, -6, -8, 0, -16);
        g.closePath();
        setFill(g, item2.color);
        g.fill();
        setStroke(g, outline3, 2);
        g.stroke();
        fillEllipse(g, -6, 2, 5, 7, rgb(255, 255, 255, 150));
    }
    g.restore();
  }

  // src/audio.ts
  var SETTINGS_KEY = "mallow-mint-cafe-settings";
  var CHORDS = [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]];
  var MELODY = [72, 74, 76, 79, 81, 84];
  var BEAT = 60 / 76;
  function hz(note) {
    return 440 * Math.pow(2, (note - 69) / 12);
  }
  function seeded(seed) {
    let s = seed * 9301 + 49297;
    return () => {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };
  }
  var GameAudio = class {
    constructor() {
      this.musicOn = true;
      this.soundOn = true;
      this.ctx = null;
      this.sfxBus = null;
      this.musicBus = null;
      this.noise = null;
      this.nextBar = 0;
      this.bar = 0;
      this.timer = null;
      try {
        const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? "{}");
        this.musicOn = saved.music !== false;
        this.soundOn = saved.sound !== false;
      } catch {
      }
    }
    /** Starts audio. Must be called from a click or key press. */
    unlock() {
      if (!this.ctx) {
        const Ctor = window.AudioContext ?? window.webkitAudioContext;
        if (!Ctor) return;
        try {
          this.ctx = new Ctor();
        } catch {
          return;
        }
        const master = this.ctx.createGain();
        master.gain.value = 0.9;
        master.connect(this.ctx.destination);
        this.sfxBus = this.ctx.createGain();
        this.sfxBus.gain.value = 0.5;
        this.sfxBus.connect(master);
        const warm = this.ctx.createBiquadFilter();
        warm.type = "lowpass";
        warm.frequency.value = 2400;
        warm.connect(master);
        this.musicBus = this.ctx.createGain();
        this.musicBus.gain.value = this.musicOn ? 0.16 : 0;
        this.musicBus.connect(warm);
        const length = this.ctx.sampleRate;
        this.noise = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
        const data = this.noise.getChannelData(0);
        for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
      }
      if (this.ctx.state === "suspended") void this.ctx.resume();
      if (this.timer === null) {
        this.nextBar = this.ctx.currentTime + 0.1;
        this.timer = window.setInterval(() => this.scheduleMusic(), 200);
      }
    }
    toggleMusic() {
      this.musicOn = !this.musicOn;
      if (this.ctx && this.musicBus) {
        this.musicBus.gain.setTargetAtTime(this.musicOn ? 0.16 : 0, this.ctx.currentTime, 0.2);
      }
      this.saveSettings();
    }
    toggleSound() {
      this.soundOn = !this.soundOn;
      this.saveSettings();
    }
    saveSettings() {
      try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify({ music: this.musicOn, sound: this.soundOn }));
      } catch {
      }
    }
    // ------------------------------------------------------------------ building blocks
    /** A note with a quick attack and an exponential fade. */
    tone(freq, at, dur, type, gain, bus, glideTo, attack = 5e-3) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, at);
      if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, at + dur);
      env.gain.setValueAtTime(1e-4, at);
      env.gain.exponentialRampToValueAtTime(gain, at + attack);
      env.gain.exponentialRampToValueAtTime(1e-4, at + dur);
      osc.connect(env);
      env.connect(bus);
      osc.start(at);
      osc.stop(at + dur + 0.05);
    }
    /** Filtered noise: pours, whooshes, thuds and hi-hats. */
    hiss(at, dur, type, freq, gain, bus, sweepTo, q = 1) {
      const ctx = this.ctx;
      const src = ctx.createBufferSource();
      src.buffer = this.noise;
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = type;
      filter.frequency.setValueAtTime(freq, at);
      if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, at + dur);
      filter.Q.value = q;
      const env = ctx.createGain();
      env.gain.setValueAtTime(1e-4, at);
      env.gain.exponentialRampToValueAtTime(gain, at + Math.min(0.04, dur / 3));
      env.gain.exponentialRampToValueAtTime(1e-4, at + dur);
      src.connect(filter);
      filter.connect(env);
      env.connect(bus);
      src.start(at, Math.random() * 0.5);
      src.stop(at + dur + 0.05);
    }
    chime(notes, at, gap, gain, bus) {
      notes.forEach((n, i) => {
        this.tone(hz(n), at + i * gap, 0.7, "sine", gain, bus);
        this.tone(hz(n) * 2, at + i * gap, 0.3, "triangle", gain * 0.18, bus);
      });
    }
    // ------------------------------------------------------------------ effects
    play(name) {
      if (!this.soundOn || !this.ctx || !this.sfxBus || this.ctx.state !== "running") return;
      const t = this.ctx.currentTime + 0.01;
      const bus = this.sfxBus;
      switch (name) {
        case "click":
          this.tone(1200, t, 0.05, "sine", 0.12, bus);
          break;
        case "cup":
          this.tone(440, t, 0.12, "sine", 0.35, bus, 300);
          this.hiss(t, 0.03, "highpass", 3e3, 0.08, bus);
          break;
        case "plate":
          this.tone(920, t, 0.3, "triangle", 0.16, bus);
          this.tone(1380, t, 0.22, "sine", 0.1, bus);
          break;
        case "pour":
          this.hiss(t, 0.42, "bandpass", 650, 0.32, bus, 1150, 1.4);
          break;
        case "ice":
          for (let i = 0; i < 3; i++) this.tone(2300 + Math.random() * 1200, t + i * 0.065, 0.14, "triangle", 0.12, bus);
          break;
        case "sprinkle":
          for (let i = 0; i < 5; i++) this.tone(3e3 + Math.random() * 2200, t + i * 0.04, 0.09, "sine", 0.05, bus);
          break;
        case "oven":
          this.hiss(t, 0.55, "lowpass", 300, 0.3, bus, 1400);
          this.tone(170, t, 0.5, "sine", 0.12, bus);
          break;
        case "trash":
          this.hiss(t, 0.2, "lowpass", 500, 0.4, bus);
          this.tone(95, t, 0.18, "sine", 0.4, bus, 60);
          break;
        case "nope":
          this.tone(240, t, 0.12, "triangle", 0.18, bus, 200);
          break;
        case "perfect":
          this.chime([84, 88, 91, 96], t, 0.07, 0.2, bus);
          this.coin(t + 0.3);
          break;
        case "good":
          this.chime([88, 91], t, 0.08, 0.16, bus);
          this.coin(t + 0.18);
          break;
        case "wrong":
          this.tone(330, t, 0.16, "triangle", 0.22, bus);
          this.tone(247, t + 0.14, 0.26, "triangle", 0.22, bus);
          break;
        case "door":
          this.tone(1568, t, 1.1, "sine", 0.1, bus);
          this.tone(2093, t, 0.6, "sine", 0.04, bus);
          this.tone(1319, t + 0.16, 1.2, "sine", 0.09, bus);
          break;
        case "walkout":
          this.tone(220, t, 0.4, "sawtooth", 0.06, bus, 130);
          break;
        case "buy":
          this.hiss(t, 0.07, "bandpass", 3200, 0.2, bus, void 0, 3);
          this.coin(t + 0.05);
          this.coin(t + 0.16);
          break;
        case "equip":
          this.chime([91, 96], t, 0.06, 0.1, bus);
          for (let i = 0; i < 4; i++) this.tone(3600 + Math.random() * 1600, t + 0.08 + i * 0.04, 0.08, "sine", 0.04, bus);
          break;
        case "close":
          this.chime([79, 76, 72, 67], t, 0.22, 0.16, bus);
          break;
        case "pat":
          this.tone(660, t, 0.18, "sine", 0.12, bus, 880);
          this.tone(880, t + 0.12, 0.22, "sine", 0.1, bus, 1050);
          this.hiss(t, 0.5, "lowpass", 220, 0.12, bus);
          break;
        case "munch":
          for (let i = 0; i < 3; i++) this.hiss(t + i * 0.09, 0.05, "bandpass", 1600 + Math.random() * 800, 0.25, bus, void 0, 2);
          break;
        case "place":
          this.tone(140, t, 0.14, "sine", 0.4, bus, 90);
          this.hiss(t, 0.06, "lowpass", 900, 0.18, bus);
          break;
        case "pop":
          this.tone(500, t, 0.08, "sine", 0.2, bus, 900);
          break;
        case "toss":
          this.hiss(t, 0.3, "bandpass", 600, 0.18, bus, 2400, 2);
          break;
        case "squeak":
          this.tone(1300, t, 0.09, "square", 0.04, bus, 1800);
          this.tone(1700, t + 0.1, 0.08, "square", 0.035, bus, 1200);
          break;
        case "adopt":
          this.chime([72, 76, 79, 84, 88], t, 0.09, 0.18, bus);
          break;
        case "sleep":
          this.chime([84, 79, 76, 72, 67], t, 0.28, 0.12, bus);
          break;
        case "gift":
          this.chime([88, 91, 96], t, 0.07, 0.16, bus);
          this.coin(t + 0.25);
          break;
      }
    }
    coin(at) {
      this.tone(988, at, 0.07, "square", 0.05, this.sfxBus);
      this.tone(1319, at + 0.07, 0.32, "square", 0.05, this.sfxBus);
    }
    // ------------------------------------------------------------------ music
    /** Keeps about a second of music queued ahead of the clock. */
    scheduleMusic() {
      const ctx = this.ctx;
      if (!ctx || !this.musicBus || ctx.state !== "running") return;
      if (this.nextBar < ctx.currentTime - 0.5) this.nextBar = ctx.currentTime + 0.1;
      while (this.nextBar < ctx.currentTime + 1.2) {
        if (this.musicOn) this.scheduleBar(this.nextBar, this.bar);
        this.nextBar += BEAT * 4;
        this.bar++;
      }
    }
    scheduleBar(at, bar) {
      const bus = this.musicBus;
      const chord = CHORDS[bar % CHORDS.length];
      for (const [beat, level] of [[0, 0.09], [1.5, 0.05]]) {
        for (const n of chord) {
          this.tone(hz(n), at + beat * BEAT, 2.2, "sine", level, bus, void 0, 0.02);
          this.tone(hz(n) * 2, at + beat * BEAT, 0.8, "triangle", level * 0.15, bus, void 0, 0.02);
        }
      }
      this.tone(hz(chord[0] - 12), at, BEAT * 1.8, "sine", 0.22, bus, void 0, 0.03);
      this.tone(hz(chord[0] - 12), at + BEAT * 2.5, BEAT * 1.2, "sine", 0.16, bus, void 0, 0.03);
      const rand = seeded(bar);
      for (let step = 0; step < 8; step++) {
        if (rand() < (bar % 8 < 4 ? 0.22 : 0.34)) {
          const n = MELODY[Math.floor(rand() * MELODY.length)];
          this.tone(hz(n), at + step * BEAT * 0.5, 0.9, "sine", 0.05, bus, void 0, 0.01);
        }
      }
      for (const beat of [0, 2.5]) this.tone(110, at + beat * BEAT, 0.25, "sine", 0.3, bus, 45);
      for (const beat of [1, 3]) this.hiss(at + beat * BEAT, 0.16, "bandpass", 1800, 0.06, bus, void 0, 0.8);
      for (let e = 0; e < 8; e++) this.hiss(at + e * BEAT * 0.5, 0.05, "highpass", 7e3, e % 2 ? 0.02 : 0.012, bus);
    }
  };

  // src/customer.ts
  var COUNTER_SCALE = 1.25;
  var SEATED_SCALE = 0.95;
  var COUNTER_TOP = 168;
  var SEATED_TOP = 182;
  var OFFSTAGE_X = 1390;
  var NAMES = [
    "Pip",
    "Mochi",
    "Clover",
    "Biscuit",
    "Maple",
    "Bean",
    "Miso",
    "Sunny",
    "Pudding",
    "Olive",
    "Noodle",
    "Peach",
    "Chai",
    "Waffle",
    "Hazel",
    "Juniper",
    "Toffee",
    "Basil",
    "Fig",
    "Poppy"
  ];
  function randInt(n) {
    return Math.floor(Math.random() * n);
  }
  function pick(items) {
    return items[randInt(items.length)];
  }
  var Customer = class {
    constructor(seated, spot, spotX, drinkOrder, dessertOrder, patience, regular = null) {
      this.seated = seated;
      this.spot = spot;
      this.spotX = spotX;
      this.drinkOrder = drinkOrder;
      this.dessertOrder = dessertOrder;
      this.regular = regular;
      /** What was delivered to a seated guest, drawn on their table while they enjoy it. */
      this.tableItems = [];
      this.x = OFFSTAGE_X + randInt(60);
      this.state = "entering";
      this.shake = 0;
      this.emote = "none";
      this.emoteAge = 0;
      this.gone = false;
      this.walkPhase = 0;
      this.leaveDelay = 0;
      this.name = regular?.name ?? pick(NAMES);
      this.look = regular?.look ?? randomGuest();
      this.maxPatience = patience;
      this.patience = patience;
    }
    orderTitle() {
      if (this.drinkOrder && this.dessertOrder) return `${this.drinkOrder.title} + ${this.dessertOrder.title}`;
      return (this.drinkOrder ?? this.dessertOrder).title;
    }
    price() {
      return (this.drinkOrder?.price ?? 0) + (this.dessertOrder?.price ?? 0);
    }
    stepCount() {
      return (this.drinkOrder?.steps.length ?? 0) + (this.dessertOrder?.steps.length ?? 0);
    }
    scale() {
      return this.seated ? SEATED_SCALE : COUNTER_SCALE;
    }
    topY() {
      return this.seated ? SEATED_TOP : COUNTER_TOP;
    }
    /** Advances movement and patience. Returns true on the frame the guest reaches their spot. */
    update(dt) {
      const target = this.state === "leaving" ? OFFSTAGE_X + 20 : this.spotX;
      const distance = target - this.x;
      if (Math.abs(distance) > 0.5) {
        const speed = Math.min(460, Math.abs(distance) * 5 + 80);
        this.x += Math.sign(distance) * Math.min(Math.abs(distance), speed * dt);
        this.walkPhase += dt * 11;
      } else {
        this.x = target;
        this.walkPhase = 0;
      }
      let arrived = false;
      if (this.state === "entering" && Math.abs(this.spotX - this.x) < 1) {
        this.state = "waiting";
        arrived = true;
      }
      if (this.state === "waiting") {
        this.patience = Math.max(0, this.patience - dt);
      }
      if (this.state === "served") {
        this.leaveDelay -= dt;
        if (this.leaveDelay <= 0) {
          this.state = "leaving";
          this.tableItems.length = 0;
        }
      }
      if (this.state === "leaving" && this.x >= OFFSTAGE_X) {
        this.gone = true;
      }
      this.shake = Math.max(0, this.shake - dt * 2.5);
      this.emoteAge += dt;
      return arrived;
    }
    /** Paid and happy, but a seated guest's order is still on its way to the table. */
    awaitDelivery() {
      this.state = "awaitingDelivery";
    }
    serve(reaction, delay) {
      this.state = "served";
      this.emote = reaction;
      this.emoteAge = 0;
      this.leaveDelay = delay;
    }
    walkOut(reaction) {
      this.state = "leaving";
      this.emote = reaction;
      this.emoteAge = 0;
      this.tableItems.length = 0;
    }
    react(reaction) {
      this.emote = reaction;
      this.emoteAge = 0;
      this.shake = 1;
    }
    patienceFraction() {
      return this.maxPatience <= 0 ? 0 : this.patience / this.maxPatience;
    }
    isWaiting() {
      return this.state === "waiting";
    }
    bob() {
      return -Math.abs(Math.sin(this.walkPhase)) * 7;
    }
    /** Horizontal jitter: a shake after a wrong order, or a fidget when running out of patience. */
    jitter(time) {
      let j = Math.sin(time * 48) * this.shake * 7;
      if (this.state === "waiting" && this.patienceFraction() < 0.3) {
        j += Math.sin(time * 22) * 1.6;
      }
      return j;
    }
    draw(g, time) {
      const grumpy = this.emote === "storm" || this.state === "waiting" && this.patienceFraction() < 0.3;
      const delighted = this.emote === "heart" && this.state !== "waiting";
      drawCharacter(
        g,
        this.x + this.jitter(time),
        this.topY() + this.bob(),
        this.scale(),
        this.look,
        {
          mood: grumpy ? "grumpy" : delighted ? "delighted" : "normal",
          time,
          seed: this.x,
          walk: this.isWalking() ? this.x * 0.09 : void 0
        }
      );
    }
    isWalking() {
      const target = this.state === "leaving" ? Infinity : this.spotX;
      return (this.state === "entering" || this.state === "leaving") && Math.abs(target - this.x) > 1;
    }
  };

  // src/customizer.ts
  function inside(r, px, py) {
    return px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h;
  }
  var INK3 = rgb(69, 61, 52);
  var SOFT_INK = rgb(128, 112, 94);
  var LINE = rgb(226, 210, 184);
  var GREEN = rgb(88, 140, 98);
  var ORANGE = rgb(220, 146, 70);
  var WOOD = rgb(86, 60, 42);
  var TABS = [
    { part: "body", title: "Body" },
    { part: "kind", title: "Magic" },
    { part: "animal", title: "Animal" },
    { part: "brows", title: "Brows" },
    { part: "eyes", title: "Eyes" },
    { part: "hair", title: "Hair" },
    { part: "hat", title: "Hat" },
    { part: "glasses", title: "Glasses" },
    { part: "top", title: "Tops" },
    { part: "bottom", title: "Bottoms" },
    { part: "shoes", title: "Shoes" }
  ];
  var FOCUS = {
    body: [-14, 134, 0.46],
    kind: [-14, 134, 0.46],
    animal: [-14, 134, 0.46],
    top: [50, 112, 0.92],
    bottom: [90, 130, 1.15],
    shoes: [112, 132, 1.7]
  };
  var Customizer = class {
    constructor() {
      this.part = "body";
    }
    tab(i, ox, oy) {
      return { x: ox + 270 + i % 6 * 77, y: oy + Math.floor(i / 6) * 38, w: 72, h: 32 };
    }
    chip(j, ox, oy) {
      return { x: ox + 270 + j % 5 * 92, y: oy + 82 + Math.floor(j / 5) * 90, w: 84, h: 84 };
    }
    swatchAt(k, ox, oy) {
      return { x: ox + 270 + k * 35, y: oy + 264, w: 30, h: 30 };
    }
    surprise(ox, oy) {
      return { x: ox + 40, y: oy + 286, w: 170, h: 40 };
    }
    colorPart() {
      return COLOR_OF[this.part] ?? null;
    }
    hitAt(px, py, ox, oy) {
      const options = OPTIONS[this.part];
      for (let j = 0; j < options.length; j++) {
        if (inside(this.chip(j, ox, oy), px, py)) return { part: this.part, option: options[j] };
      }
      const cp = this.colorPart();
      if (cp) {
        const colors = OPTIONS[cp];
        for (let k = 0; k < colors.length; k++) {
          if (inside(this.swatchAt(k, ox, oy), px, py)) return { part: cp, option: colors[k] };
        }
      }
      return null;
    }
    wantsHand(px, py, ox, oy) {
      return this.hitAt(px, py, ox, oy) !== null || inside(this.surprise(ox, oy), px, py) || TABS.some((_, i) => inside(this.tab(i, ox, oy), px, py));
    }
    press(px, py, ox, oy, p) {
      for (let i = 0; i < TABS.length; i++) {
        if (inside(this.tab(i, ox, oy), px, py)) {
          this.part = TABS[i].part;
          return { sound: "click" };
        }
      }
      if (inside(this.surprise(ox, oy), px, py)) {
        for (const { id: part2 } of PARTS) {
          const owned = OPTIONS[part2].filter((o) => p.ownsOption(part2, o.id));
          p.barista[part2] = owned[Math.floor(Math.random() * owned.length)].id;
        }
        p.save();
        return { sound: "equip" };
      }
      const hit = this.hitAt(px, py, ox, oy);
      if (!hit) return null;
      const { part, option: picked } = hit;
      if (p.barista[part] === picked.id) return { sound: "click" };
      let result = { sound: "equip" };
      if (!p.ownsOption(part, picked.id)) {
        if (p.coins < picked.cost) {
          return { sound: "nope", note: `You need $${picked.cost} for the ${picked.label.toLowerCase()}.` };
        }
        p.coins -= picked.cost;
        p.wardrobe.add(`${part}:${picked.id}`);
        result = { sound: "buy", note: `Bought the ${picked.label.toLowerCase()}! Looking good.` };
      }
      p.barista[part] = picked.id;
      if ((part === "bottom" || part === "bottomColor") && isDress(p.barista.top)) {
        p.barista.top = "tee";
        result.note ?? (result.note = "Swapped the dress for a T-shirt so it shows.");
      }
      p.save();
      return result;
    }
    draw(g, ox, oy, p, time, mx, my) {
      const hovered = this.hitAt(mx, my, ox, oy);
      const tryOn = { ...p.barista };
      if (hovered) {
        tryOn[hovered.part] = hovered.option.id;
        if ((hovered.part === "bottom" || hovered.part === "bottomColor") && isDress(tryOn.top)) tryOn.top = "tee";
      }
      const trying = hovered !== null && !p.ownsOption(hovered.part, hovered.option.id);
      const box = { x: ox + 10, y: oy, w: 230, h: 276 };
      fillRRect(g, box.x, box.y, box.w, box.h, 28, rgb(250, 240, 222));
      g.save();
      rrectPath(g, box.x, box.y, box.w, box.h, 28);
      g.clip();
      fillRRect(g, box.x, box.y + box.h - 40, box.w, 40, 0, rgb(236, 220, 194));
      fillEllipse(g, box.x + box.w / 2 - 54, box.y + box.h - 30, 108, 16, rgb(60, 40, 28, 40));
      const scale = 1.6;
      drawCharacter(g, box.x + box.w / 2, box.y + box.h - 22 - 130 * scale, scale, resolve(tryOn), {
        time,
        seed: 5,
        mood: trying ? "delighted" : "normal"
      });
      g.restore();
      setStroke(g, LINE, 2, false);
      strokeRRect(g, box.x, box.y, box.w, box.h, 28);
      if (trying) {
        fillRRect(g, box.x + box.w / 2 - 50, box.y + 10, 100, 24, 24, rgb(60, 40, 28, 170));
        centered(g, "Trying on", box.x + box.w / 2, box.y + 27, font(11), WHITE);
      }
      const s = this.surprise(ox, oy);
      const over = inside(s, mx, my);
      fillRRect(g, s.x, s.y + 3, s.w, s.h, 26, mix(ORANGE, BLACK, 0.28));
      fillRRect(g, s.x, s.y - (over ? 2 : 0), s.w, s.h, 26, over ? mix(ORANGE, WHITE, 0.12) : ORANGE);
      centered(g, "Surprise me!", s.x + s.w / 2, s.y + 26 - (over ? 2 : 0), font(15), WHITE);
      TABS.forEach((tab, i) => {
        const r = this.tab(i, ox, oy);
        const active = tab.part === this.part;
        const hover = inside(r, mx, my);
        fillRRect(g, r.x, r.y, r.w, r.h, 18, active ? WOOD : hover ? rgb(226, 206, 178) : rgb(240, 226, 204));
        centered(g, tab.title, r.x + r.w / 2, r.y + 21, fit(g, tab.title, font(13), r.w - 8), active ? WHITE : INK3);
      });
      const focus = FOCUS[this.part] ?? null;
      OPTIONS[this.part].forEach((o, j) => {
        const r = this.chip(j, ox, oy);
        const using = p.barista[this.part] === o.id;
        const owned2 = p.ownsOption(this.part, o.id);
        const hover = hovered?.option === o;
        const lift = hover ? 2 : 0;
        fillRRect(g, r.x, r.y + 3, r.w, r.h, 18, rgb(60, 40, 25, 30));
        fillRRect(g, r.x, r.y - lift, r.w, r.h, 18, hover ? rgb(255, 246, 230) : WHITE);
        const choice = { ...p.barista, [this.part]: o.id };
        if (this.part === "bottom" && isDress(choice.top)) choice.top = "tee";
        const look2 = resolve(choice);
        g.save();
        if (!owned2 && p.coins < o.cost) g.globalAlpha *= 0.6;
        if (focus) this.zoomed(g, r, lift, look2, focus, time, j);
        else drawPortrait(g, r.x + r.w / 2, r.y + r.h / 2 - lift, 34, look2, { time, seed: j * 7, ring: null });
        g.restore();
        if (o.color) this.swatch(g, r.x + 12, r.y + 12, o.color);
        if (focus) centered(g, o.label, r.x + r.w / 2, r.y + r.h - 5 - lift, fit(g, o.label, font(10), r.w - 8), SOFT_INK);
        setStroke(g, using ? GREEN : LINE, using ? 3 : 1.4, false);
        strokeRRect(g, r.x, r.y - lift, r.w, r.h, 18);
        if (using) this.tick(g, r.x + r.w - 20, r.y + 4);
        else if (!owned2) this.price(g, r.x + r.w / 2, r.y + (focus ? 4 : r.h - 20), o.cost, p.coins >= o.cost);
      });
      const cp = this.colorPart();
      if (cp) {
        OPTIONS[cp].forEach((o, k) => {
          const r = this.swatchAt(k, ox, oy);
          const using = p.barista[cp] === o.id;
          const owned2 = p.ownsOption(cp, o.id);
          const hover = hovered?.option === o;
          const cx = r.x + r.w / 2;
          const cy = r.y + r.h / 2 - (hover ? 2 : 0);
          fillEllipse(g, cx - 13, cy - 13 + 2, 26, 26, rgb(60, 40, 25, 40));
          fillEllipse(g, cx - 13, cy - 13, 26, 26, o.color);
          setStroke(g, using ? GREEN : alpha(mix(o.color, BLACK, 0.4), 0.6), using ? 3 : 1.2, false);
          g.beginPath();
          g.arc(cx, cy, using ? 14.5 : 13, 0, Math.PI * 2);
          g.stroke();
          if (!owned2) {
            fillRRect(g, cx - 13, cy + 7, 26, 13, 13, p.coins >= o.cost ? ORANGE : rgb(196, 184, 168));
            centered(g, `$${o.cost}`, cx, cy + 17, font(9), WHITE);
          }
        });
      }
      const info = hovered ?? { part: this.part, option: OPTIONS[this.part].find((o) => o.id === p.barista[this.part]) };
      const owned = p.ownsOption(info.part, info.option.id);
      const status = p.barista[info.part] === info.option.id ? "wearing it" : owned ? "click to wear" : p.coins >= info.option.cost ? `$${info.option.cost} \xB7 click to buy` : `$${info.option.cost} \xB7 keep saving!`;
      let line2 = `${info.option.label}  \xB7  ${status}`;
      if (this.part === "bottom" && !hovered && isDress(p.barista.top)) line2 = "Hidden under your dress. Pick one to swap the dress for a tee.";
      if ((this.part === "bottom" || this.part === "shoes") && p.barista.kind === "mermaid") {
        line2 = this.part === "bottom" ? "Mermaids have a tail! It takes the bottom colour." : "Mermaids don't need shoes. Swim on!";
      }
      text(g, line2, ox + 270, oy + 316, fit(g, line2, font(14), 450), owned ? INK3 : SOFT_INK);
      const coins = `You have $${p.coins} to spend on outfits. Your apron goes on top at work.`;
      text(g, coins, ox + 270, oy + 337, fit(g, coins, font(12, false), 450), SOFT_INK);
    }
    /** A chip that zooms in on part of the barista, like just the shoes. */
    zoomed(g, r, lift, look2, focus, time, j) {
      const [y0, y1, scale] = focus;
      g.save();
      rrectPath(g, r.x + 2, r.y + 2 - lift, r.w - 4, r.h - 4, 16);
      g.clip();
      const midY = r.y + (r.h - 18) / 2 + 2 - lift;
      drawCharacter(g, r.x + r.w / 2, midY - (y0 + y1) / 2 * scale, scale, look2, { time, seed: j * 7 });
      g.fillStyle = "rgba(255,250,242,0.94)";
      g.fillRect(r.x, r.y + r.h - 20 - lift, r.w, 20);
      g.restore();
    }
    tick(g, x, y) {
      fillEllipse(g, x, y, 16, 16, GREEN);
      setStroke(g, WHITE, 2);
      g.beginPath();
      g.moveTo(x + 4, y + 8);
      g.lineTo(x + 7, y + 11);
      g.lineTo(x + 12, y + 5);
      g.stroke();
    }
    price(g, cx, y, cost, affordable) {
      fillRRect(g, cx - 22, y, 44, 18, 18, affordable ? ORANGE : rgb(196, 184, 168));
      centered(g, `$${cost}`, cx, y + 13, font(11), WHITE);
    }
    swatch(g, cx, cy, c) {
      fillEllipse(g, cx - 7, cy - 7, 14, 14, c);
      setStroke(g, alpha(mix(c, BLACK, 0.4), 0.6), 1.2, false);
      g.beginPath();
      g.arc(cx, cy, 7, 0, Math.PI * 2);
      g.stroke();
    }
  };

  // src/drink.ts
  var POUR_SECONDS = 0.32;
  var MIX_SECONDS = 0.9;
  var DILUTED = rgb(250, 244, 232);
  var MAX_INGREDIENTS = 8;
  var Layer = class {
    constructor(ingredient, grow) {
      this.ingredient = ingredient;
      this.grow = grow;
      this.mix = grow;
    }
    get mixes() {
      return this.ingredient.kind === "liquid";
    }
  };
  var Drink = class _Drink {
    constructor() {
      this.cup = null;
      this.cupGrow = 0;
      this.layers = [];
      /** The colour the stirred liquid is shown as; eases toward targetColor(). */
      this.blend = null;
      /** A design poured on top of the milk, if the barista made one. */
      this.art = null;
    }
    /** Latte art can go on a mug once it has steamed milk or foam in it. */
    get canHaveArt() {
      return this.cup === ing("MUG") && this.art === null && this.layers.some((l) => l.ingredient.id === "STEAMED_MILK" || l.ingredient.id === "FOAM");
    }
    static of(recipe2) {
      const d = new _Drink();
      d.cup = recipe2.steps[0];
      d.cupGrow = 1;
      for (const step of recipe2.steps.slice(1)) {
        d.layers.push(new Layer(step, 1));
      }
      d.blend = d.targetColor();
      return d;
    }
    get hasCup() {
      return this.cup !== null;
    }
    get isPlate() {
      return this.cup === ing("PLATE");
    }
    get isFull() {
      return this.layers.length >= MAX_INGREDIENTS;
    }
    setCup(cup) {
      this.cup = cup;
      this.cupGrow = 0;
    }
    add(i) {
      this.layers.push(new Layer(i, 0));
    }
    /** The cup followed by every ingredient, in the order they were added. */
    steps() {
      return this.cup ? [this.cup, ...this.layers.map((l) => l.ingredient)] : [];
    }
    update(dt) {
      this.cupGrow = Math.min(1, this.cupGrow + dt / 0.22);
      for (const layer of this.layers) {
        layer.grow = Math.min(1, layer.grow + dt / POUR_SECONDS);
        if (layer.grow > 0.35) {
          layer.mix = Math.min(1, layer.mix + dt / MIX_SECONDS);
        }
      }
      const target = this.targetColor();
      if (!target) {
        this.blend = null;
      } else if (!this.blend) {
        this.blend = target;
      } else {
        this.blend = mix(this.blend, target, Math.min(1, dt * 3.5));
      }
    }
    /**
     * Finishes every pour and stir at once. Called when the order is served: from then on the cup
     * is drawn flying, on a tray or on a table and no longer animates, so it must be fully mixed.
     */
    settle() {
      this.cupGrow = 1;
      for (const layer of this.layers) {
        layer.grow = 1;
        layer.mix = 1;
      }
      this.blend = this.targetColor();
    }
    /**
     * What the liquid looks like once stirred: a pigment-weighted average of the ingredients,
     * lightened by however much of it is water. Plain water stays blue.
     */
    targetColor() {
      let r = 0, g = 0, b = 0, weight = 0, liquid = 0, water = 0;
      for (const layer of this.layers) {
        if (!layer.mixes) continue;
        const i = layer.ingredient;
        const amount = i.volume * layer.grow;
        liquid += amount;
        if (i.pigment <= 0) {
          water += amount;
          continue;
        }
        const w = amount * i.pigment;
        r += i.color.r * w;
        g += i.color.g * w;
        b += i.color.b * w;
        weight += w;
      }
      if (liquid <= 0) return null;
      if (weight <= 0) return ing("WATER").color;
      const average = rgb(Math.round(r / weight), Math.round(g / weight), Math.round(b / weight));
      return mix(average, DILUTED, water / liquid * 0.38);
    }
    /** The layer still being poured, or null when the cup is settled. */
    pouring() {
      const last = this.layers[this.layers.length - 1];
      return last && last.grow < 1 ? last : null;
    }
  };

  // src/goals.ts
  var GOALS_PER_DAY = 3;
  function goalLabel(goal) {
    switch (goal.kind) {
      case "serve":
        return goal.target === 1 ? "Serve a guest" : `Serve ${goal.target} guests`;
      case "perfect":
        return goal.target === 1 ? "Make a perfect order" : `Make ${goal.target} perfect orders`;
      case "tips":
        return `Earn $${goal.target} in tips`;
      case "drink":
        return `Serve ${goal.target} \xD7 ${goal.recipeTitle}`;
      case "dessert":
        return goal.target === 1 ? "Serve a dessert" : `Serve ${goal.target} desserts`;
      case "regular":
        return goal.target === 1 ? "Make a regular happy" : `Make ${goal.target} regulars happy`;
      case "run":
        return `${goal.target} perfect orders in a row`;
      case "calm":
        return `Serve ${goal.target} with no walkouts`;
      case "art":
        return goal.target === 1 ? "Pour a pretty latte art" : `Pour ${goal.target} pretty latte arts`;
      case "special":
        return goal.target === 1 ? `Serve the seasonal special` : `Serve ${goal.target} seasonal specials`;
    }
  }
  function streakBonus(streak) {
    return Math.min(150, 15 * streak);
  }
  function pick2(items) {
    return items[Math.floor(Math.random() * items.length)];
  }
  function shuffle(items) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  }
  function makeGoals(day, menu, newRecipes, regularsAround, hasSpecial = false) {
    const d = Math.max(1, day);
    const drinks = menu.filter((r) => !r.dessert);
    const desserts = menu.filter((r) => r.dessert);
    const reward = (base) => Math.min(80, base + d * 2);
    const kinds = ["serve", "perfect", "tips", "drink", "run"];
    if (desserts.length > 0) kinds.push("dessert");
    if (regularsAround) kinds.push("regular", "regular");
    if (d >= 2) kinds.push("calm", "art");
    if (hasSpecial) kinds.push("special");
    if (d === 1) {
      kinds.splice(kinds.indexOf("run"), 1);
    }
    const chosen = [];
    for (const k of shuffle(kinds)) {
      if (!chosen.includes(k)) chosen.push(k);
      if (chosen.length === GOALS_PER_DAY) break;
    }
    return chosen.map((kind) => {
      const g = (target, base) => ({ kind, target, count: 0, reward: reward(base), done: false });
      switch (kind) {
        case "serve":
          return g(Math.min(14, 4 + Math.floor(d * 0.7)), 15);
        case "perfect":
          return g(Math.min(10, 2 + Math.floor(d * 0.5)), 20);
        case "tips":
          return g(Math.min(150, 10 + d * 6), 20);
        case "dessert":
          return g(Math.min(6, 2 + Math.floor(d / 4)), 20);
        case "regular":
          return g(d >= 5 ? 2 : 1, 20);
        case "run":
          return g(Math.min(6, 3 + Math.floor(d / 6)), 25);
        case "calm":
          return g(Math.min(12, 4 + Math.floor(d * 0.5)), 25);
        case "art":
          return g(Math.min(5, 1 + Math.floor(d / 4)), 20);
        case "special":
          return g(Math.min(5, 2 + Math.floor(d / 7)), 20);
        case "drink": {
          const fresh = newRecipes.filter((r2) => !r2.dessert);
          const r = pick2(fresh.length > 0 ? fresh : drinks);
          return { ...g(d >= 4 ? 3 : 2, 15), recipe: r.id, recipeTitle: r.title };
        }
      }
    });
  }

  // src/seasons.ts
  var SEASON_DAYS = 7;
  var SPECIAL_BONUS = 2;
  var SEASONS = [
    { id: "spring", title: "Spring", specials: ["MATCHA_LATTE", "VANILLA_LATTE", "LATTE"], color: rgb(236, 140, 170) },
    { id: "summer", title: "Summer", specials: ["ICED_CARAMEL_LATTE", "ICED_LATTE", "ICED_AMERICANO", "AMERICANO"], color: rgb(232, 176, 50) },
    { id: "autumn", title: "Autumn", specials: ["CHAI_LATTE", "CARAMEL_LATTE", "CAPPUCCINO", "FLAT_WHITE"], color: rgb(214, 110, 50) },
    { id: "winter", title: "Winter", specials: ["MOCHA_SUPREME", "MOCHA", "HOT_CHOCOLATE", "FLAT_WHITE"], color: rgb(110, 150, 210) }
  ];
  function seasonOf(day) {
    return SEASONS[Math.floor((Math.max(1, day) - 1) / SEASON_DAYS) % SEASONS.length];
  }
  function dayOfSeason(day) {
    return (Math.max(1, day) - 1) % SEASON_DAYS + 1;
  }
  function specialFor(day, canMake) {
    for (const id of seasonOf(day).specials) {
      const r = RECIPES.find((x) => x.id === id);
      if (r && canMake(r)) return r;
    }
    return null;
  }
  function drawWeather(g, season, time, x, y, w, h, count = 26, strength = 1) {
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    if (season === "summer") {
      const glow2 = g.createRadialGradient(x + w * 0.85, y, 0, x + w * 0.85, y, Math.max(w, h) * 0.7);
      glow2.addColorStop(0, `rgba(255,236,170,${0.35 * strength})`);
      glow2.addColorStop(1, "rgba(255,236,170,0)");
      g.fillStyle = glow2;
      g.fillRect(x, y, w, h);
    }
    for (let i = 0; i < count; i++) {
      const seed = i * 7919 % 1e3 / 1e3;
      const speed = season === "winter" ? 26 + seed * 22 : season === "summer" ? 8 + seed * 8 : 34 + seed * 26;
      const py = y + (time * speed + seed * h * 3 + i * 37) % (h + 20) - 10;
      const sway = Math.sin(time * (0.8 + seed) + i) * (season === "winter" ? 10 : 18);
      const px = x + (seed * 997 + i * 61) % w + sway;
      const spin = time * (1 + seed * 2) + i;
      switch (season) {
        case "spring": {
          g.save();
          g.translate(px, py);
          g.rotate(spin);
          fillEllipse(g, -4, -2.5, 8, 5, alpha(i % 3 === 0 ? rgb(255, 250, 252) : rgb(248, 182, 204), 0.85 * strength));
          g.restore();
          break;
        }
        case "summer":
          fillEllipse(g, px - 1.6, py - 1.6, 3.2, 3.2, alpha(rgb(255, 240, 180), (0.4 + 0.4 * Math.sin(time * 3 + i)) * strength));
          break;
        case "autumn": {
          const colors = [rgb(220, 110, 50), rgb(236, 170, 60), rgb(190, 70, 50), rgb(170, 110, 60)];
          g.save();
          g.translate(px, py);
          g.rotate(spin);
          setFill(g, alpha(colors[i % colors.length], 0.9 * strength));
          g.beginPath();
          g.moveTo(0, -6);
          g.quadraticCurveTo(6, 0, 0, 6);
          g.quadraticCurveTo(-6, 0, 0, -6);
          g.fill();
          g.restore();
          break;
        }
        case "winter": {
          const r = 1.6 + seed * 2.4;
          fillEllipse(g, px - r, py - r, r * 2, r * 2, alpha(rgb(255, 255, 255), 0.9 * strength));
          break;
        }
      }
    }
    g.restore();
  }
  function drawGroundCover(g, season, x, groundY, w, h) {
    if (season !== "winter") return;
    setFill(g, rgb(248, 250, 255));
    g.beginPath();
    g.moveTo(x, groundY + 6);
    for (let i = 1; i <= 10; i++) g.quadraticCurveTo(x + (i - 0.5) * (w / 10), groundY - 4, x + i * (w / 10), groundY + 4);
    g.lineTo(x + w, groundY + h);
    g.lineTo(x, groundY + h);
    g.closePath();
    g.fill();
    fillRect(g, x, groundY + 4, w, h, rgb(248, 250, 255));
  }

  // src/regulars.ts
  var look = (c) => resolve(c);
  var REGULARS = [
    {
      id: "juniper",
      name: "Juniper",
      from: 1,
      gift: "monstera",
      giftTitle: "a monstera",
      look: look({
        body: "girl",
        animal: "bunny",
        brows: "arched",
        skin: "porcelain",
        eyes: "lashes",
        hair: "long",
        hairColor: "blonde",
        hat: "none",
        glasses: "none",
        top: "cardigan",
        topColor: "mint",
        bottom: "long",
        bottomColor: "white",
        shoes: "maryjanes",
        shoeColor: "brown"
      }),
      favourites: ["LATTE", "VANILLA_LATTE", "MATCHA_LATTE"],
      blurb: "Reads poetry by the window every morning.",
      lines: [
        '"Same time tomorrow?"',
        '"Your lattes make my poems better."',
        `"I saved you the best seat. Oh wait, it's your caf\xE9."`,
        `"I wrote a poem about this place. It's mostly about foam."`,
        '"Best friends! This plant reminded me of you."'
      ]
    },
    {
      id: "bramble",
      name: "Bramble",
      from: 2,
      gift: "globe",
      giftTitle: "a globe",
      look: look({
        body: "boy",
        animal: "bear",
        brows: "bold",
        skin: "brown",
        eyes: "round",
        hair: "short",
        hairColor: "black",
        hat: "none",
        glasses: "round",
        top: "sweater",
        topColor: "mustard",
        bottom: "trousers",
        bottomColor: "brown",
        shoes: "boots",
        shoeColor: "brown"
      }),
      favourites: ["AMERICANO", "DOPPIO", "DIRTY_CHAI"],
      blurb: "Writing a novel. Chapter one, for three years now.",
      lines: [
        '"Strong and simple. Perfect."',
        '"I finished a whole page today!"',
        `"You're in my novel now. As the hero."`,
        '"Chapter two! It only took one more coffee."',
        '"For your study. Every hero needs a map."'
      ]
    },
    {
      id: "poppy",
      name: "Poppy",
      from: 3,
      gift: "fairy",
      giftTitle: "fairy lights",
      look: look({
        body: "girl",
        kind: "fairy",
        brows: "soft",
        skin: "fair",
        eyes: "sparkly",
        hair: "pigtails",
        hairColor: "auburn",
        hat: "bow",
        glasses: "none",
        top: "party",
        topColor: "rose",
        bottom: "skirt",
        bottomColor: "rose",
        shoes: "maryjanes",
        shoeColor: "red"
      }),
      favourites: ["HOT_CHOCOLATE", "MOCHA", "MOCHA_SUPREME"],
      blurb: "Dances on the way in. Has a sweet tooth.",
      lines: [
        '"Chocolate makes everything sparkly!"',
        '"I did a twirl on my way here!"',
        `"You're my favourite person who isn't a cake."`,
        '"I told everyone at dance class about you."',
        '"Fairy lights! So your home twinkles like you."'
      ]
    },
    {
      id: "milo",
      name: "Milo",
      from: 4,
      gift: "beanbag",
      giftTitle: "a beanbag",
      look: look({
        body: "boy",
        animal: "pup",
        brows: "straight",
        skin: "tan",
        eyes: "sparkly",
        hair: "spiky",
        hairColor: "chestnut",
        hat: "beanie",
        glasses: "none",
        top: "hoodie",
        topColor: "teal",
        bottom: "shorts",
        bottomColor: "navy",
        shoes: "sneakers",
        shoeColor: "red"
      }),
      favourites: ["CAPPUCCINO", "ICED_LATTE", "ICED_CARAMEL_LATTE"],
      blurb: "Skates over after school. Always in a hurry.",
      lines: [
        '"Fast and foamy. Nice!"',
        '"I landed a new trick today!"',
        '"Can I have my birthday party here? Kidding. Unless..."',
        `"You're way cooler than my homework."`,
        '"A beanbag! For flopping after work."'
      ]
    },
    {
      id: "hazel",
      name: "Hazel",
      from: 5,
      gift: "record",
      giftTitle: "a record player",
      look: look({
        body: "girl",
        animal: "mouse",
        brows: "soft",
        skin: "deep",
        eyes: "round",
        hair: "curls",
        hairColor: "black",
        hat: "beret",
        glasses: "none",
        top: "pinafore",
        topColor: "lilac",
        bottom: "skirt",
        bottomColor: "lilac",
        shoes: "boots",
        shoeColor: "charcoal"
      }),
      favourites: ["MACCHIATO", "CARAMEL_MACCHIATO", "CHAI_LATTE"],
      blurb: "Paints the street outside, one corner at a time.",
      lines: [
        '"A little dot of foam. Like paint!"',
        '"I painted your window today."',
        '"Your caf\xE9 is in my gallery now."',
        `"I mixed a colour called 'Caramel Macchiato'."`,
        '"Music to paint by. And to relax by!"'
      ]
    },
    {
      id: "fig",
      name: "Fig",
      from: 6,
      gift: "aquarium",
      giftTitle: "an aquarium",
      look: look({
        body: "boy",
        kind: "mermaid",
        brows: "straight",
        skin: "warm",
        eyes: "sleepy",
        hair: "swoop",
        hairColor: "silver",
        hat: "none",
        glasses: "square",
        top: "turtleneck",
        topColor: "navy",
        bottom: "trousers",
        bottomColor: "teal",
        shoes: "boots",
        shoeColor: "charcoal"
      }),
      favourites: ["ESPRESSO", "FLAT_WHITE", "MOCHA_SUPREME"],
      blurb: "A night-owl mermaid musician. Speaks mostly in nods.",
      lines: [
        "*a small, approving nod*",
        '"...good."',
        `"I wrote a song. It's called 'Espresso'."`,
        '"Come to my show sometime. Bring coffee."',
        '"Fish are calm. Like a good espresso."'
      ]
    }
  ];
  var POINTS_PER_HEART = 3;
  var MAX_HEARTS = 5;
  function heartsFor(points) {
    return Math.min(MAX_HEARTS, Math.floor(points / POINTS_PER_HEART));
  }
  function heartGift(hearts) {
    return hearts * 15;
  }

  // src/furniture.ts
  var SHELVES = [
    { id: "bedroom", title: "Bedroom" },
    { id: "living", title: "Living" },
    { id: "kitchen", title: "Kitchen" },
    { id: "bathroom", title: "Bathroom" },
    { id: "fun", title: "Study & fun" },
    { id: "cozy", title: "Cozy" },
    { id: "pets", title: "Pets" },
    { id: "wall", title: "Wall" }
  ];
  var MAX_COMFORT = 60;
  var STARTER_FURNITURE = ["bed", "bowl"];
  var WOOD2 = rgb(176, 122, 80);
  var WOOD_DARK = rgb(124, 84, 56);
  var WOOD_LIGHT = rgb(214, 170, 120);
  var OUTLINE = rgb(90, 62, 44, 120);
  function outline2(g, width = 1.6) {
    setStroke(g, OUTLINE, width, false);
    g.stroke();
  }
  function rrect(g, x, y, w, h, r, c, stroke = true) {
    fillRRect(g, x, y, w, h, r * 2, c);
    if (stroke) {
      g.beginPath();
      g.roundRect(x, y, w, h, r);
      outline2(g);
    }
  }
  function glow(g, cx, cy, r, c) {
    const grad = g.createRadialGradient(cx, cy, 0, cx, cy, r);
    grad.addColorStop(0, css(c));
    grad.addColorStop(1, css(alpha(c, 0)));
    g.fillStyle = grad;
    g.fillRect(cx - r, cy - r, r * 2, r * 2);
  }
  function shadow(g, w) {
    fillEllipse(g, -w / 2, -6, w, 12, rgb(70, 46, 30, 40));
  }
  function bed(g) {
    shadow(g, 210);
    rrect(g, -104, -118, 22, 118, 9, WOOD2);
    fillEllipse(g, -101, -124, 16, 16, WOOD_LIGHT);
    rrect(g, 84, -64, 20, 64, 8, WOOD2);
    rrect(g, -86, -44, 172, 30, 6, WOOD_DARK);
    rrect(g, -84, -66, 168, 28, 12, rgb(250, 246, 238));
    rrect(g, -80, -84, 50, 24, 12, WHITE);
    g.beginPath();
    g.moveTo(-36, -70);
    g.quadraticCurveTo(10, -80, 86, -70);
    g.lineTo(86, -30);
    g.quadraticCurveTo(20, -26, -40, -32);
    g.closePath();
    setFill(g, rgb(150, 192, 170));
    g.fill();
    outline2(g);
    setFill(g, rgb(250, 240, 210, 200));
    for (let x = -24; x < 80; x += 22) {
      for (let y = -64; y < -34; y += 14) fillEllipse(g, x, y, 5, 5);
    }
    fillRect(g, -84, -16, 8, 16, WOOD_DARK);
    fillRect(g, 76, -16, 8, 16, WOOD_DARK);
  }
  function cloudBed(g, time) {
    shadow(g, 230);
    setFill(g, rgb(236, 232, 252));
    for (const [x, y, r] of [[-96, -112, 24], [-74, -128, 28], [-48, -118, 24], [-90, -84, 22]]) {
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }
    setStroke(g, rgb(190, 180, 220), 1.6, false);
    g.beginPath();
    g.arc(-74, -128, 28, Math.PI * 0.9, Math.PI * 2.1);
    g.stroke();
    rrect(g, -110, -48, 220, 34, 12, rgb(206, 196, 236));
    rrect(g, -106, -70, 212, 28, 14, WHITE);
    rrect(g, -96, -92, 56, 26, 13, rgb(255, 240, 246));
    g.beginPath();
    g.moveTo(-40, -74);
    g.quadraticCurveTo(20, -84, 110, -72);
    g.lineTo(110, -30);
    g.quadraticCurveTo(30, -24, -44, -32);
    g.closePath();
    setFill(g, rgb(120, 130, 196));
    g.fill();
    outline2(g);
    for (let i = 0; i < 9; i++) {
      const x = -26 + i * 37 % 130;
      const y = -66 + i * 17 % 30;
      const tw = 0.6 + 0.4 * Math.sin(time * 2 + i);
      fillEllipse(g, x - 2.5, y - 2.5, 5, 5, rgb(255, 226, 130, Math.floor(255 * tw)));
    }
    rrect(g, -104, -16, 12, 16, 4, rgb(180, 170, 220), false);
    rrect(g, 92, -16, 12, 16, 4, rgb(180, 170, 220), false);
  }
  function sofa(g) {
    shadow(g, 200);
    const c = rgb(132, 190, 166);
    const dark = mix(c, BLACK, 0.16);
    rrect(g, -90, -92, 180, 56, 22, c);
    rrect(g, -98, -60, 196, 44, 14, dark);
    rrect(g, -86, -58, 84, 26, 12, mix(c, WHITE, 0.12));
    rrect(g, 2, -58, 84, 26, 12, mix(c, WHITE, 0.12));
    rrect(g, -104, -72, 26, 58, 13, c);
    rrect(g, 78, -72, 26, 58, 13, c);
    g.save();
    g.translate(-58, -76);
    g.rotate(-0.15);
    rrect(g, -18, -18, 36, 36, 10, rgb(250, 214, 140));
    g.restore();
    g.save();
    g.translate(60, -76);
    g.rotate(0.12);
    rrect(g, -17, -17, 34, 34, 10, rgb(244, 176, 186));
    g.restore();
    fillRect(g, -92, -16, 8, 16, WOOD_DARK);
    fillRect(g, 84, -16, 8, 16, WOOD_DARK);
  }
  function armchair(g) {
    shadow(g, 104);
    const c = rgb(232, 160, 160);
    rrect(g, -40, -98, 80, 60, 26, c);
    rrect(g, -46, -52, 92, 36, 12, mix(c, BLACK, 0.14));
    rrect(g, -38, -54, 76, 22, 10, mix(c, WHITE, 0.14));
    rrect(g, -52, -66, 22, 52, 11, c);
    rrect(g, 30, -66, 22, 52, 11, c);
    setFill(g, mix(c, WHITE, 0.3));
    for (const [x, y] of [[-14, -76], [14, -76], [0, -64]]) fillEllipse(g, x - 3, y - 3, 6, 6);
    fillRect(g, -44, -16, 7, 16, WOOD_DARK);
    fillRect(g, 37, -16, 7, 16, WOOD_DARK);
  }
  function teaTable(g, time) {
    shadow(g, 104);
    rrect(g, -6, -56, 12, 50, 4, WOOD_DARK);
    rrect(g, -30, -10, 60, 10, 5, WOOD_DARK);
    fillEllipse(g, -54, -66, 108, 22, WOOD_DARK);
    fillEllipse(g, -54, -70, 108, 22, WOOD_LIGHT);
    fillEllipse(g, -34, -98, 34, 30, rgb(246, 246, 250));
    fillRRect(g, -30, -102, 26, 6, 6, rgb(226, 226, 236));
    fillEllipse(g, -21, -108, 8, 8, rgb(240, 180, 180));
    setStroke(g, rgb(226, 226, 236), 4);
    g.beginPath();
    g.moveTo(-34, -86);
    g.quadraticCurveTo(-44, -92, -44, -100);
    g.stroke();
    fillRRect(g, 14, -84, 18, 16, 8, rgb(246, 246, 250));
    fillEllipse(g, 14, -88, 18, 6, rgb(180, 120, 80));
    for (let i = 0; i < 2; i++) {
      const t = (time * 0.6 + i * 0.5) % 1;
      setStroke(g, rgb(255, 255, 255, Math.floor(160 * (1 - t))), 2.5);
      g.beginPath();
      g.moveTo(23 + i * 4, -92 - t * 26);
      g.quadraticCurveTo(28 + i * 4, -100 - t * 26, 23 + i * 4, -108 - t * 26);
      g.stroke();
    }
  }
  var BOOK_COLORS = [rgb(226, 120, 110), rgb(110, 160, 200), rgb(240, 200, 110), rgb(140, 190, 140), rgb(190, 150, 210), rgb(240, 160, 120)];
  function bookshelf(g) {
    shadow(g, 104);
    rrect(g, -50, -184, 100, 184, 8, WOOD2);
    fillRect(g, -42, -176, 84, 168, WOOD_DARK);
    for (let shelf = 0; shelf < 4; shelf++) {
      const base = -132 + shelf * 42;
      let x = -40;
      let i = shelf * 2;
      while (x < 34) {
        const w = 8 + i * 7 % 5;
        const h = 26 + i * 11 % 10;
        if (shelf === 2 && x > 6) {
          fillRRect(g, 14, base - 14, 20, 14, 6, rgb(226, 150, 110));
          fillEllipse(g, 10, base - 32, 14, 20, rgb(110, 170, 110));
          fillEllipse(g, 22, base - 34, 14, 22, rgb(130, 186, 120));
          break;
        }
        fillRRect(g, x, base - h, w, h, 3, BOOK_COLORS[i % BOOK_COLORS.length]);
        fillRect(g, x + 1, base - h + 5, w - 2, 2, rgb(255, 255, 255, 110));
        x += w + 1;
        i++;
      }
      fillRect(g, -42, base, 84, 6, WOOD2);
    }
  }
  function fireplace(g, time, on) {
    if (on) glow(g, 0, -50, 120, rgb(255, 170, 80, 70));
    shadow(g, 176);
    rrect(g, -80, -150, 160, 150, 8, rgb(214, 196, 180));
    setStroke(g, rgb(190, 170, 152), 1.4, false);
    for (let row = 0; row < 7; row++) {
      const y = -140 + row * 20;
      g.beginPath();
      g.moveTo(-78, y);
      g.lineTo(78, y);
      g.stroke();
    }
    rrect(g, -92, -164, 184, 18, 6, WOOD2);
    g.beginPath();
    g.moveTo(-48, -6);
    g.lineTo(-48, -76);
    g.quadraticCurveTo(0, -118, 48, -76);
    g.lineTo(48, -6);
    g.closePath();
    setFill(g, rgb(60, 40, 34));
    g.fill();
    fillRRect(g, -34, -18, 68, 12, 8, rgb(120, 76, 50));
    if (!on) {
      for (let i = 0; i < 5; i++) {
        fillEllipse(g, -24 + i * 11, -22, 6, 4, rgb(220, 90, 50, Math.floor(110 + 80 * Math.sin(time * 2 + i))));
      }
    }
    for (let i = 0; on && i < 3; i++) {
      const x = -18 + i * 18;
      const h = 38 + Math.sin(time * 7 + i * 2) * 6 + (i === 1 ? 14 : 0);
      const grad = g.createLinearGradient(0, -18 - h, 0, -16);
      grad.addColorStop(0, "rgba(255,226,120,0.9)");
      grad.addColorStop(1, "rgba(246,120,60,1)");
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(x - 12, -16);
      g.quadraticCurveTo(x - 14, -18 - h * 0.5, x + Math.sin(time * 5 + i) * 3, -18 - h);
      g.quadraticCurveTo(x + 14, -18 - h * 0.5, x + 12, -16);
      g.closePath();
      g.fill();
    }
    fillRRect(g, -70, -186, 10, 22, 4, rgb(250, 240, 220));
    fillEllipse(g, -68, -196 + Math.sin(time * 9) * 0.8, 6, 10, rgb(255, 200, 90));
    rrect(g, 40, -196, 30, 32, 4, WOOD_DARK, false);
    fillRect(g, 44, -192, 22, 24, rgb(190, 220, 236));
    fillEllipse(g, 49, -184, 12, 12, rgb(214, 170, 122));
  }
  function recordPlayer(g, time, full) {
    shadow(g, 96);
    rrect(g, -44, -60, 88, 60, 8, rgb(166, 112, 82));
    fillRect(g, -36, -48, 72, 2, rgb(130, 84, 60));
    fillRRect(g, -30, -40, 26, 30, 6, rgb(130, 84, 60));
    fillRRect(g, 4, -40, 26, 30, 6, rgb(130, 84, 60));
    rrect(g, -46, -76, 92, 18, 6, rgb(236, 220, 196));
    g.save();
    g.translate(-6, -70);
    g.scale(1, 0.32);
    fillEllipse(g, -30, -30, 60, 60, rgb(40, 34, 36));
    g.rotate(time * 3);
    setStroke(g, rgb(90, 80, 84), 1, false);
    g.beginPath();
    g.arc(0, 0, 20, 0, Math.PI * 0.6);
    g.stroke();
    fillEllipse(g, -9, -9, 18, 18, rgb(230, 120, 110));
    g.restore();
    setStroke(g, rgb(160, 160, 170), 2.5);
    g.beginPath();
    g.moveTo(34, -76);
    g.lineTo(18, -70);
    g.stroke();
    if (full) {
      for (let i = 0; i < 2; i++) {
        const t = (time * 0.5 + i * 0.5) % 1;
        const a = Math.floor(255 * Math.sin(Math.PI * t));
        const x = -10 + i * 22 + Math.sin(time * 2 + i) * 6;
        const y = -92 - t * 50;
        setFill(g, rgb(110, 90, 140, a));
        fillEllipse(g, x - 5, y - 4, 10, 8);
        setStroke(g, rgb(110, 90, 140, a), 2);
        g.beginPath();
        g.moveTo(x + 4, y);
        g.lineTo(x + 4, y - 16);
        g.lineTo(x + 10, y - 12);
        g.stroke();
      }
    }
  }
  function lamp(g, time, on) {
    if (on) glow(g, 0, -140, 110 + Math.sin(time * 1.3) * 3, rgb(255, 214, 140, 90));
    shadow(g, 56);
    fillEllipse(g, -22, -10, 44, 12, WOOD_DARK);
    fillRect(g, -2.5, -150, 5, 144, rgb(120, 100, 84));
    g.beginPath();
    g.moveTo(-18, -170);
    g.lineTo(18, -170);
    g.lineTo(30, -134);
    g.lineTo(-30, -134);
    g.closePath();
    setFill(g, on ? rgb(252, 232, 190) : rgb(226, 214, 190));
    g.fill();
    outline2(g);
    fillEllipse(g, -26, -140, 52, 10, on ? rgb(255, 246, 214) : rgb(206, 196, 178));
  }
  function monstera(g, time) {
    shadow(g, 70);
    const sway = Math.sin(time * 1.2) * 0.04;
    const leaves = [[-0.9, 60, 0], [-0.4, 78, 1], [0.15, 84, 2], [0.7, 68, 3], [1.1, 52, 4]];
    for (const [angle, len, i] of leaves) {
      g.save();
      g.translate(0, -44);
      g.rotate(angle * 0.9 + sway);
      setStroke(g, rgb(90, 140, 80), 3);
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, -len);
      g.stroke();
      g.translate(0, -len);
      const c = i % 2 ? rgb(96, 160, 96) : rgb(120, 180, 110);
      g.beginPath();
      g.ellipse(0, 0, 20, 26, 0, 0, Math.PI * 2);
      setFill(g, c);
      g.fill();
      setStroke(g, mix(c, BLACK, 0.2), 2);
      g.beginPath();
      g.moveTo(0, 22);
      g.lineTo(0, -20);
      g.stroke();
      setStroke(g, mix(c, WHITE, 0.25), 3);
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(s * 20, -4);
        g.lineTo(s * 9, -2);
        g.stroke();
      }
      g.restore();
    }
    g.beginPath();
    g.moveTo(-26, -48);
    g.lineTo(26, -48);
    g.lineTo(20, 0);
    g.lineTo(-20, 0);
    g.closePath();
    setFill(g, rgb(230, 150, 110));
    g.fill();
    outline2(g);
    fillRRect(g, -30, -54, 60, 12, 10, rgb(240, 170, 130));
  }
  function roundRug(g) {
    const rings = [rgb(240, 196, 150), rgb(250, 228, 190), rgb(226, 160, 130), rgb(250, 236, 206)];
    rings.forEach((c, i) => {
      const s = 1 - i * 0.22;
      fillEllipse(g, -110 * s, -35 * s, 220 * s, 70 * s, c);
    });
  }
  function stripeRug(g) {
    g.save();
    g.beginPath();
    g.roundRect(-130, -38, 260, 76, 16);
    g.clip();
    const colors = [rgb(130, 170, 200), rgb(246, 236, 214), rgb(230, 150, 140), rgb(246, 236, 214)];
    for (let i = 0; i < 10; i++) fillRect(g, -130 + i * 26, -38, 26, 76, colors[i % colors.length]);
    g.restore();
    setStroke(g, rgb(246, 236, 214), 2);
    for (let y = -34; y <= 34; y += 6) {
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(s * 130, y);
        g.lineTo(s * 138, y);
        g.stroke();
      }
    }
  }
  function petBed(g) {
    shadow(g, 94);
    fillEllipse(g, -46, -36, 92, 36, rgb(214, 140, 150));
    fillEllipse(g, -38, -30, 76, 22, rgb(250, 226, 226));
    fillEllipse(g, -46, -22, 92, 22, rgb(226, 156, 164));
    setFill(g, rgb(250, 226, 226, 200));
    for (let x = -34; x <= 30; x += 16) fillEllipse(g, x, -14, 5, 5);
  }
  function catTower(g) {
    shadow(g, 84);
    const post = rgb(222, 196, 150);
    setStroke(g, rgb(196, 166, 120), 1.4, false);
    for (const [x, top, bottom] of [[-18, -150, -10], [16, -96, -10]]) {
      fillRect(g, x - 6, top, 12, bottom - top, post);
      for (let y = top + 6; y < bottom; y += 7) {
        g.beginPath();
        g.moveTo(x - 6, y);
        g.lineTo(x + 6, y + 3);
        g.stroke();
      }
    }
    rrect(g, -42, -14, 84, 14, 6, rgb(196, 166, 220));
    rrect(g, -6, -104, 46, 12, 6, rgb(196, 166, 220));
    rrect(g, -44, -162, 54, 14, 7, rgb(196, 166, 220));
    setStroke(g, rgb(150, 130, 120), 1.2);
    g.beginPath();
    g.moveTo(30, -92);
    g.lineTo(30, -66);
    g.stroke();
    fillEllipse(g, 25, -68, 10, 10, rgb(240, 120, 120));
  }
  function bowl(g, _time, full) {
    shadow(g, 46);
    if (full) {
      setFill(g, rgb(176, 120, 80));
      for (const [x, y] of [[-12, -22], [-4, -25], [4, -23], [12, -21], [-8, -19], [8, -19], [0, -20]]) fillEllipse(g, x - 4, y - 3, 8, 6);
    }
    g.beginPath();
    g.moveTo(-22, -18);
    g.lineTo(22, -18);
    g.lineTo(16, 0);
    g.lineTo(-16, 0);
    g.closePath();
    setFill(g, rgb(120, 170, 210));
    g.fill();
    outline2(g);
    fillEllipse(g, -22, -22, 44, 8, full ? rgb(150, 196, 230) : rgb(90, 130, 170));
    setFill(g, WHITE);
    fillEllipse(g, -3, -11, 6, 5);
    for (const [x, y] of [[-6, -15], [-2, -16.5], [2, -16.5], [6, -15]]) fillEllipse(g, x - 1.3, y - 1.3, 2.6, 2.6);
  }
  function frame(g, w, h, c) {
    rrect(g, -w / 2 - 5, -h / 2 - 5, w + 10, h + 10, 4, c);
    fillRect(g, -w / 2, -h / 2, w, h, rgb(250, 246, 236));
  }
  function photo(g) {
    frame(g, 60, 46, WOOD2);
    fillRect(g, -30, -23, 60, 46, rgb(196, 226, 210));
    fillRect(g, -30, 6, 60, 17, rgb(200, 160, 120));
    fillRRect(g, -10, -6, 20, 16, 6, WHITE);
    fillEllipse(g, -10, -10, 20, 6, rgb(170, 110, 70));
    setStroke(g, WHITE, 2.5);
    g.beginPath();
    g.arc(12, 2, 5, -Math.PI / 2, Math.PI / 2);
    g.stroke();
  }
  function clock(g) {
    const now = /* @__PURE__ */ new Date();
    fillEllipse(g, -30, -30, 60, 60, WOOD2);
    fillEllipse(g, -25, -25, 50, 50, rgb(252, 248, 240));
    setFill(g, rgb(150, 120, 100));
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2;
      fillEllipse(g, Math.sin(a) * 20 - 1.5, -Math.cos(a) * 20 - 1.5, 3, 3);
    }
    const hand = (angle, len, width, c) => {
      setStroke(g, c, width);
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(Math.sin(angle) * len, -Math.cos(angle) * len);
      g.stroke();
    };
    const m = now.getMinutes() + now.getSeconds() / 60;
    hand((now.getHours() % 12 + m / 60) / 12 * Math.PI * 2, 11, 3, rgb(80, 60, 50));
    hand(m / 60 * Math.PI * 2, 16, 2, rgb(80, 60, 50));
    hand(now.getSeconds() / 60 * Math.PI * 2, 18, 1, rgb(220, 100, 90));
    fillEllipse(g, -2.5, -2.5, 5, 5, rgb(80, 60, 50));
  }
  function plantShelf(g, time) {
    rrect(g, -60, 12, 120, 10, 4, WOOD2);
    setFill(g, WOOD_DARK);
    polyPath(g, [[-44, 22], [-36, 22], [-44, 32]], true);
    g.fill();
    polyPath(g, [[44, 22], [36, 22], [44, 32]], true);
    g.fill();
    const pots = [[-38, rgb(240, 180, 150)], [0, rgb(170, 200, 230)], [38, rgb(240, 220, 150)]];
    pots.forEach(([x, c], i) => {
      if (i === 1) {
        setStroke(g, rgb(110, 170, 100), 2);
        for (const s of [-1, 1]) {
          g.beginPath();
          g.moveTo(x + s * 6, 0);
          g.quadraticCurveTo(x + s * 16, 20, x + s * 10 + Math.sin(time + s) * 2, 40);
          g.stroke();
          for (let k = 1; k <= 3; k++) fillEllipse(g, x + s * (12 - k) - 3, k * 11 - 2, 7, 5, rgb(120, 180, 110));
        }
      } else {
        fillEllipse(g, x - 9, -22, 10, 22, rgb(110, 170, 100));
        fillEllipse(g, x - 1, -24, 10, 24, rgb(130, 186, 116));
      }
      g.beginPath();
      g.moveTo(x - 12, -4);
      g.lineTo(x + 12, -4);
      g.lineTo(x + 9, 12);
      g.lineTo(x - 9, 12);
      g.closePath();
      setFill(g, c);
      g.fill();
      outline2(g, 1.2);
    });
  }
  function fairyLights(g, time, lit) {
    setStroke(g, rgb(110, 90, 80), 1.5);
    g.beginPath();
    g.moveTo(-150, -14);
    g.quadraticCurveTo(-75, 22, 0, -6);
    g.quadraticCurveTo(75, 22, 150, -14);
    g.stroke();
    const colors = [rgb(255, 214, 120), rgb(255, 170, 180), rgb(170, 220, 255), rgb(190, 240, 180)];
    for (let i = 0; i <= 12; i++) {
      const half = i < 6 ? 0 : 1;
      const u = (i - half * 6) / 6;
      const [x0, y0, cx, cy, x1, y1] = half === 0 ? [-150, -14, -75, 22, 0, -6] : [0, -6, 75, 22, 150, -14];
      const x = (1 - u) ** 2 * x0 + 2 * u * (1 - u) * cx + u * u * x1;
      const y = (1 - u) ** 2 * y0 + 2 * u * (1 - u) * cy + u * u * y1;
      const on = lit ? 0.55 + 0.45 * Math.sin(time * 3 + i * 1.7) : 0;
      const c = colors[i % colors.length];
      if (lit) glow(g, x, y + 6, 14, alpha(c, 0.4 * on));
      fillEllipse(g, x - 4, y + 1, 8, 11, lit ? alpha(c, 0.5 + 0.5 * on) : mix(c, rgb(150, 140, 130), 0.6));
    }
  }
  function moonPrint(g, time) {
    frame(g, 54, 74, rgb(236, 214, 170));
    fillRect(g, -27, -37, 54, 74, rgb(60, 70, 120));
    fillEllipse(g, -14, -24, 28, 28, rgb(255, 240, 200));
    fillEllipse(g, -6, -28, 26, 26, rgb(60, 70, 120));
    for (const [x, y, i] of [[12, -26, 0], [-16, 10, 1], [10, 18, 2], [16, -2, 3]]) {
      const tw = 0.5 + 0.5 * Math.sin(time * 2 + i);
      fillEllipse(g, x - 2, y - 2, 4, 4, rgb(255, 240, 200, Math.floor(120 + 135 * tw)));
    }
    setFill(g, rgb(90, 100, 150));
    g.beginPath();
    g.moveTo(-27, 37);
    g.quadraticCurveTo(-8, 18, 8, 28);
    g.quadraticCurveTo(18, 22, 27, 26);
    g.lineTo(27, 37);
    g.closePath();
    g.fill();
  }
  function wardrobe(g) {
    shadow(g, 112);
    rrect(g, -55, -190, 110, 184, 8, rgb(226, 196, 160));
    rrect(g, -60, -198, 120, 14, 6, WOOD2);
    fillRect(g, -1, -180, 2, 166, rgb(190, 156, 120));
    for (const s of [-1, 1]) {
      rrect(g, s * 26 - 20, -170, 40, 70, 6, rgb(236, 210, 178));
      rrect(g, s * 26 - 20, -90, 40, 70, 6, rgb(236, 210, 178));
      fillEllipse(g, s * 6 - 3, -110, 6, 6, rgb(200, 160, 90));
    }
    fillRect(g, -50, -8, 8, 8, WOOD_DARK);
    fillRect(g, 42, -8, 8, 8, WOOD_DARK);
  }
  function nightstand(g, time) {
    glow(g, 0, -80, 60 + Math.sin(time * 1.3) * 2, rgb(255, 214, 140, 70));
    shadow(g, 58);
    rrect(g, -26, -50, 52, 46, 6, WOOD_LIGHT);
    fillRect(g, -22, -30, 44, 2, WOOD2);
    fillEllipse(g, -3, -42, 6, 6, WOOD_DARK);
    fillEllipse(g, -3, -20, 6, 6, WOOD_DARK);
    fillRect(g, -24, -6, 6, 6, WOOD_DARK);
    fillRect(g, 18, -6, 6, 6, WOOD_DARK);
    fillRRect(g, -8, -60, 16, 10, 6, rgb(170, 200, 190));
    fillRect(g, -1.5, -76, 3, 16, rgb(170, 150, 130));
    setFill(g, rgb(252, 232, 190));
    polyPath(g, [[-10, -94], [10, -94], [16, -76], [-16, -76]], true);
    g.fill();
    outline2(g);
  }
  function dresser(g) {
    shadow(g, 122);
    rrect(g, -60, -76, 120, 70, 8, rgb(240, 214, 214));
    for (let r = 0; r < 3; r++) {
      rrect(g, -52, -70 + r * 21, 104, 17, 5, rgb(250, 230, 230));
      fillEllipse(g, -3, -65 + r * 21, 6, 6, rgb(210, 170, 110));
    }
    fillRect(g, -56, -6, 8, 6, WOOD_DARK);
    fillRect(g, 48, -6, 8, 6, WOOD_DARK);
    fillEllipse(g, -30, -150, 60, 70, rgb(226, 190, 150));
    fillEllipse(g, -24, -144, 48, 58, rgb(214, 234, 244));
    setStroke(g, rgb(255, 255, 255, 180), 3);
    g.beginPath();
    g.moveTo(-10, -132);
    g.lineTo(0, -122);
    g.stroke();
    fillRRect(g, 34, -94, 14, 18, 4, rgb(240, 170, 200));
    fillRect(g, 38, -100, 6, 6, rgb(210, 170, 110));
  }
  function beanbag(g) {
    shadow(g, 92);
    g.beginPath();
    g.moveTo(-44, -6);
    g.quadraticCurveTo(-50, -44, -10, -58);
    g.quadraticCurveTo(30, -64, 42, -30);
    g.quadraticCurveTo(48, -10, 40, -4);
    g.closePath();
    setFill(g, rgb(250, 190, 110));
    g.fill();
    outline2(g);
    setStroke(g, rgb(230, 160, 90), 2);
    g.beginPath();
    g.moveTo(-30, -20);
    g.quadraticCurveTo(0, -34, 32, -18);
    g.stroke();
  }
  function coffeeTable(g) {
    shadow(g, 134);
    rrect(g, -64, -46, 128, 14, 7, WOOD_LIGHT);
    fillRect(g, -56, -32, 8, 30, WOOD_DARK);
    fillRect(g, 48, -32, 8, 30, WOOD_DARK);
    fillRect(g, -50, -18, 100, 6, WOOD2);
    fillRRect(g, -40, -56, 36, 10, 3, rgb(110, 160, 200));
    fillRRect(g, -36, -62, 30, 6, 3, rgb(240, 200, 110));
    fillRRect(g, 22, -62, 16, 16, 5, WHITE);
    setStroke(g, WHITE, 2.5);
    g.beginPath();
    g.arc(39, -54, 4, -Math.PI / 2, Math.PI / 2);
    g.stroke();
  }
  function tv(g, time, on) {
    shadow(g, 144);
    rrect(g, -70, -46, 140, 44, 8, WOOD2);
    rrect(g, -60, -38, 56, 28, 5, WOOD_DARK);
    rrect(g, 4, -38, 56, 28, 5, WOOD_DARK);
    fillRect(g, -8, -60, 16, 14, rgb(70, 70, 80));
    rrect(g, -62, -128, 124, 72, 8, rgb(50, 50, 60));
    if (!on) {
      fillRect(g, -56, -122, 112, 60, rgb(34, 36, 44));
      setFill(g, rgb(255, 255, 255, 30));
      g.beginPath();
      g.moveTo(-50, -118);
      g.lineTo(-20, -118);
      g.lineTo(-44, -68);
      g.lineTo(-56, -68);
      g.closePath();
      g.fill();
      return;
    }
    g.save();
    g.beginPath();
    g.rect(-56, -122, 112, 60);
    g.clip();
    gradientRect(g, -56, -122, 112, 60, -122, rgb(140, 200, 240), -62, rgb(200, 230, 250));
    fillEllipse(g, -80, -82, 160, 60, rgb(120, 190, 110));
    const bx = Math.sin(time * 1.2) * 36;
    fillEllipse(g, bx - 7, -96 - Math.abs(Math.sin(time * 4)) * 18, 14, 14, rgb(236, 96, 96));
    g.restore();
  }
  function piano(g) {
    shadow(g, 152);
    const body2 = rgb(60, 50, 56);
    rrect(g, -72, -138, 144, 100, 8, body2);
    rrect(g, -76, -44, 152, 14, 4, mix(body2, WHITE, 0.08));
    fillRect(g, -70, -66, 140, 22, WHITE);
    setFill(g, rgb(40, 34, 38));
    for (let i = 0; i < 20; i++) {
      if (i % 7 === 2 || i % 7 === 6) continue;
      g.fillRect(-66 + i * 7, -66, 4, 13);
    }
    setStroke(g, rgb(200, 200, 200), 0.8, false);
    for (let i = 1; i < 20; i++) {
      g.beginPath();
      g.moveTo(-70 + i * 7, -66);
      g.lineTo(-70 + i * 7, -44);
      g.stroke();
    }
    fillRect(g, -66, -30, 8, 30, body2);
    fillRect(g, 58, -30, 8, 30, body2);
    fillRRect(g, -24, -120, 48, 30, 4, rgb(250, 246, 236));
    setStroke(g, rgb(120, 110, 130), 1.2);
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      g.moveTo(-18, -112 + i * 8);
      g.lineTo(18, -112 + i * 8);
      g.stroke();
    }
    fillRRect(g, 40, -150, 16, 12, 4, rgb(250, 240, 220));
    fillEllipse(g, 44, -158, 8, 10, rgb(255, 200, 90));
  }
  function fridge(g) {
    shadow(g, 82);
    rrect(g, -40, -180, 80, 176, 12, rgb(196, 226, 220));
    fillRect(g, -38, -120, 76, 3, rgb(160, 196, 190));
    rrect(g, 26, -166, 6, 34, 3, rgb(240, 250, 248));
    rrect(g, 26, -108, 6, 50, 3, rgb(240, 250, 248));
    fillEllipse(g, -26, -160, 10, 10, rgb(240, 120, 120));
    fillEllipse(g, -10, -150, 10, 10, rgb(250, 210, 100));
    fillRect(g, -28, -100, 34, 26, WHITE);
    setStroke(g, rgb(230, 130, 140), 2);
    g.beginPath();
    g.arc(-11, -86, 6, 0, Math.PI * 2);
    g.stroke();
    fillRect(g, -34, -6, 8, 6, rgb(130, 150, 150));
    fillRect(g, 26, -6, 8, 6, rgb(130, 150, 150));
  }
  function stove(g, time) {
    shadow(g, 98);
    rrect(g, -48, -84, 96, 80, 8, rgb(240, 236, 230));
    rrect(g, -38, -60, 76, 44, 6, rgb(70, 70, 80));
    fillRect(g, -30, -52, 60, 3, rgb(120, 120, 130));
    for (let i = 0; i < 4; i++) fillEllipse(g, -34 + i * 20, -78, 8, 8, rgb(200, 170, 120));
    rrect(g, -52, -96, 104, 14, 5, rgb(90, 90, 100));
    rrect(g, -30, -124, 44, 28, 8, rgb(230, 110, 100));
    fillRect(g, -36, -118, 6, 4, rgb(200, 90, 80));
    fillRect(g, 14, -118, 6, 4, rgb(200, 90, 80));
    fillRRect(g, -32, -130, 48, 8, 8, rgb(210, 96, 88));
    for (let i = 0; i < 3; i++) {
      const t = (time * 0.6 + i / 3) % 1;
      fillEllipse(g, -20 + i * 12 - 5 - t * 4, -140 - t * 40, 10 + t * 8, 10 + t * 8, rgb(255, 255, 255, Math.floor(150 * (1 - t))));
    }
  }
  function counterSink(g) {
    shadow(g, 152);
    rrect(g, -74, -86, 148, 82, 6, rgb(170, 200, 214));
    for (const x of [-66, -14, 38]) {
      rrect(g, x, -70, 46, 60, 5, rgb(190, 216, 228));
      fillRect(g, x + 19, -50, 8, 3, rgb(240, 240, 240));
    }
    rrect(g, -78, -98, 156, 14, 5, rgb(236, 226, 214));
    fillRRect(g, 6, -96, 48, 8, 6, rgb(170, 180, 190));
    setStroke(g, rgb(190, 196, 206), 4);
    g.beginPath();
    g.moveTo(30, -98);
    g.lineTo(30, -118);
    g.quadraticCurveTo(30, -126, 40, -124);
    g.stroke();
    fillRRect(g, -60, -106, 46, 8, 6, WOOD_LIGHT);
    fillEllipse(g, -52, -112, 24, 7, rgb(240, 150, 70));
    fillEllipse(g, -30, -114, 8, 7, rgb(110, 170, 90));
  }
  function diningTable(g) {
    shadow(g, 192);
    for (const s of [-1, 1]) {
      rrect(g, s * 76 - 12, -96, 24, 60, 8, WOOD2);
      rrect(g, s * 76 - 16, -46, 32, 10, 5, WOOD_DARK);
      fillRect(g, s * 76 - 12, -36, 5, 36, WOOD_DARK);
      fillRect(g, s * 76 + 7, -36, 5, 36, WOOD_DARK);
    }
    rrect(g, -64, -66, 128, 14, 6, WOOD_LIGHT);
    fillRect(g, -64, -54, 128, 12, rgb(250, 246, 240));
    setFill(g, rgb(230, 140, 140));
    for (let x = -60; x < 64; x += 16) g.fillRect(x, -54, 8, 12);
    fillRect(g, -54, -42, 8, 42, WOOD_DARK);
    fillRect(g, 46, -42, 8, 42, WOOD_DARK);
    fillEllipse(g, -30, -80, 40, 18, rgb(240, 240, 250));
    fillEllipse(g, -24, -88, 12, 12, rgb(236, 96, 96));
    fillEllipse(g, -14, -90, 12, 12, rgb(250, 200, 90));
    fillEllipse(g, -18, -80, 12, 10, rgb(140, 190, 90));
    fillRRect(g, 20, -90, 14, 24, 6, rgb(170, 200, 230));
    fillEllipse(g, 16, -102, 10, 10, rgb(250, 160, 180));
    fillEllipse(g, 26, -106, 10, 10, rgb(255, 230, 120));
  }
  function jarShelf(g) {
    rrect(g, -64, 16, 128, 10, 4, WOOD2);
    const jars = [[-48, rgb(240, 200, 120), 30], [-18, rgb(200, 140, 100), 36], [12, rgb(240, 240, 230), 28], [42, rgb(170, 110, 80), 34]];
    for (const [x, c, h] of jars) {
      fillRRect(g, x - 11, 16 - h, 22, h, 8, rgb(230, 244, 250));
      fillRRect(g, x - 9, 22 - h * 0.7, 18, h * 0.7 - 8, 6, c);
      fillRRect(g, x - 12, 12 - h, 24, 7, 4, rgb(230, 120, 110));
    }
    for (const s of [-1, 1]) {
      setFill(g, WOOD_DARK);
      polyPath(g, [[s * 48, 26], [s * 40, 26], [s * 48, 36]], true);
      g.fill();
    }
  }
  function bathtub(g, time) {
    shadow(g, 192);
    for (let i = 0; i < 9; i++) {
      const r = 10 + i % 3 * 3;
      fillEllipse(g, -78 + i * 18 - r, -86 - r - Math.sin(time * 2 + i) * 1.5, r * 2, r * 2, rgb(240, 248, 255));
    }
    for (let i = 0; i < 4; i++) {
      const t = (time * 0.3 + i / 4) % 1;
      const x = -50 + i * 30 + Math.sin(time + i) * 6;
      setStroke(g, rgb(200, 230, 250, Math.floor(200 * (1 - t))), 1.5, false);
      g.beginPath();
      g.arc(x, -100 - t * 60, 5 + i, 0, Math.PI * 2);
      g.stroke();
    }
    g.beginPath();
    g.moveTo(-94, -84);
    g.lineTo(94, -84);
    g.quadraticCurveTo(92, -20, 60, -18);
    g.lineTo(-60, -18);
    g.quadraticCurveTo(-92, -20, -94, -84);
    g.closePath();
    setFill(g, WHITE);
    g.fill();
    outline2(g);
    fillRRect(g, -98, -90, 196, 12, 10, rgb(246, 246, 250));
    for (const s of [-1, 1]) {
      fillEllipse(g, s * 56 - 8, -24, 16, 24, rgb(220, 190, 120));
    }
    setStroke(g, rgb(200, 200, 210), 5);
    g.beginPath();
    g.moveTo(-82, -90);
    g.lineTo(-82, -120);
    g.lineTo(-66, -120);
    g.stroke();
  }
  function basin(g) {
    shadow(g, 82);
    fillRRect(g, -32, -190, 64, 80, 30, rgb(226, 196, 150));
    fillRRect(g, -26, -184, 52, 68, 24, rgb(214, 234, 244));
    setStroke(g, rgb(255, 255, 255, 180), 3);
    g.beginPath();
    g.moveTo(-12, -168);
    g.lineTo(-2, -158);
    g.stroke();
    fillRect(g, -8, -84, 16, 80, rgb(246, 246, 250));
    g.beginPath();
    g.moveTo(-38, -100);
    g.lineTo(38, -100);
    g.quadraticCurveTo(36, -80, 0, -78);
    g.quadraticCurveTo(-36, -80, -38, -100);
    g.closePath();
    setFill(g, WHITE);
    g.fill();
    outline2(g);
    setStroke(g, rgb(190, 196, 206), 4);
    g.beginPath();
    g.moveTo(0, -100);
    g.lineTo(0, -112);
    g.lineTo(10, -112);
    g.stroke();
    fillRRect(g, 22, -110, 10, 10, 4, rgb(240, 170, 200));
    fillRRect(g, -32, -108, 6, 14, 3, rgb(150, 210, 200));
  }
  function bathMat(g) {
    fillRRect(g, -70, -22, 140, 44, 22, rgb(160, 210, 220));
    fillRRect(g, -60, -14, 120, 28, 16, rgb(200, 236, 240));
    setFill(g, WHITE);
    for (let x = -48; x <= 48; x += 24) fillEllipse(g, x - 3, -3, 6, 6);
  }
  function towelRail(g) {
    fillRect(g, -44, -24, 88, 5, rgb(190, 196, 206));
    fillEllipse(g, -48, -27, 10, 10, rgb(170, 176, 186));
    fillEllipse(g, 38, -27, 10, 10, rgb(170, 176, 186));
    fillRRect(g, -38, -22, 34, 52, 4, rgb(250, 190, 200));
    fillRect(g, -38, 18, 34, 4, rgb(255, 255, 255));
    fillRRect(g, 2, -22, 34, 44, 4, rgb(170, 210, 230));
    fillRect(g, 2, 12, 34, 4, rgb(255, 255, 255));
  }
  function duck(g, time) {
    const bob = Math.sin(time * 2) * 1.5;
    g.translate(0, bob);
    fillEllipse(g, -16, -18, 30, 18, rgb(255, 214, 80));
    fillEllipse(g, -2, -30, 16, 16, rgb(255, 214, 80));
    polyPath(g, [[12, -24], [20, -22], [12, -19]], true);
    setFill(g, rgb(250, 140, 60));
    g.fill();
    fillEllipse(g, 6, -26, 3, 3, rgb(40, 30, 30));
  }
  function desk(g, time) {
    shadow(g, 142);
    rrect(g, -70, -78, 140, 12, 5, WOOD_LIGHT);
    rrect(g, 20, -66, 44, 62, 5, WOOD2);
    fillRect(g, 26, -50, 32, 2, WOOD_DARK);
    fillRect(g, 26, -28, 32, 2, WOOD_DARK);
    fillRect(g, -64, -66, 7, 66, WOOD_DARK);
    setFill(g, rgb(170, 176, 190));
    polyPath(g, [[-50, -80], [-6, -80], [-14, -78], [-48, -78]], true);
    g.fill();
    g.save();
    g.translate(-28, -80);
    fillRRect(g, -22, -34, 44, 32, 4, rgb(150, 156, 170));
    fillRect(g, -18, -30, 36, 24, rgb(200, 230, 250));
    fillRect(g, -14, -26, 20, 3, rgb(120, 160, 220));
    fillRect(g, -14, -20, 26 * (0.5 + 0.5 * Math.abs(Math.sin(time * 0.7))), 3, rgb(160, 200, 160));
    g.restore();
    fillRRect(g, 34, -98, 14, 20, 4, rgb(240, 180, 150));
    setStroke(g, rgb(250, 210, 90), 2.5);
    g.beginPath();
    g.moveTo(38, -98);
    g.lineTo(36, -110);
    g.stroke();
    setStroke(g, rgb(110, 160, 220), 2.5);
    g.beginPath();
    g.moveTo(44, -98);
    g.lineTo(47, -108);
    g.stroke();
  }
  function globe(g, time) {
    shadow(g, 60);
    fillEllipse(g, -20, -10, 40, 10, WOOD_DARK);
    fillRect(g, -3, -46, 6, 38, WOOD2);
    g.save();
    g.beginPath();
    g.arc(0, -76, 28, 0, Math.PI * 2);
    g.clip();
    setFill(g, rgb(120, 180, 230));
    g.fillRect(-30, -106, 60, 60);
    const off = time * 10 % 60 - 30;
    setFill(g, rgb(130, 190, 110));
    for (const dx of [off, off - 60, off + 60]) {
      fillEllipse(g, dx - 14, -96, 22, 18);
      fillEllipse(g, dx + 6, -78, 16, 24);
      fillEllipse(g, dx - 20, -66, 14, 10);
    }
    g.restore();
    setStroke(g, rgb(200, 170, 110), 3, false);
    g.beginPath();
    g.arc(0, -76, 32, Math.PI * 0.6, Math.PI * 2.4);
    g.stroke();
  }
  function aquarium(g, time) {
    shadow(g, 132);
    rrect(g, -60, -48, 120, 44, 6, WOOD2);
    fillRect(g, -54, -10, 8, 6, WOOD_DARK);
    fillRect(g, 46, -10, 8, 6, WOOD_DARK);
    rrect(g, -62, -128, 124, 80, 8, rgb(120, 190, 220));
    g.save();
    g.beginPath();
    g.rect(-58, -122, 116, 72);
    g.clip();
    gradientRect(g, -58, -122, 116, 72, -122, rgb(150, 214, 236), -50, rgb(90, 160, 200));
    fillEllipse(g, -60, -60, 120, 20, rgb(230, 210, 160));
    for (let i = 0; i < 3; i++) {
      const sway = Math.sin(time * 1.5 + i) * 4;
      setStroke(g, rgb(90, 170, 100), 4);
      g.beginPath();
      g.moveTo(-40 + i * 36, -54);
      g.quadraticCurveTo(-40 + i * 36 + sway, -76, -40 + i * 36 - sway, -96);
      g.stroke();
    }
    const fish = [[rgb(250, 150, 70), 0, -96], [rgb(250, 220, 90), 2.2, -76], [rgb(240, 120, 160), 4.1, -88]];
    for (const [c, off, y] of fish) {
      const t = time * 0.4 + off;
      const fx = Math.sin(t) * 40;
      const dir = Math.cos(t) > 0 ? 1 : -1;
      fillEllipse(g, fx - 9, y - 5, 18, 10, c);
      setFill(g, c);
      polyPath(g, [[fx - dir * 8, y], [fx - dir * 15, y - 5], [fx - dir * 15, y + 5]], true);
      g.fill();
      fillEllipse(g, fx + dir * 4 - 1.5, y - 2.5, 3, 3, rgb(40, 30, 30));
    }
    for (let i = 0; i < 3; i++) {
      const t = (time * 0.5 + i / 3) % 1;
      setStroke(g, rgb(255, 255, 255, 180), 1.2, false);
      g.beginPath();
      g.arc(30 + i * 4, -56 - t * 64, 3, 0, Math.PI * 2);
      g.stroke();
    }
    g.restore();
    fillRect(g, -64, -132, 128, 8, rgb(70, 90, 100));
  }
  function corkboard(g) {
    frame(g, 90, 64, WOOD2);
    fillRect(g, -45, -32, 90, 64, rgb(214, 170, 120));
    const notes = [[-34, -24, rgb(255, 240, 150)], [-4, -26, rgb(170, 220, 240)], [16, 0, rgb(250, 190, 200)], [-30, 4, WHITE]];
    for (const [x, y, c] of notes) {
      fillRect(g, x, y, 24, 22, c);
      fillEllipse(g, x + 9, y - 2, 6, 6, rgb(220, 90, 90));
    }
    fillRect(g, -28, 12, 12, 2, rgb(150, 150, 160));
    fillRect(g, -28, 16, 8, 2, rgb(150, 150, 160));
  }
  function cactus(g) {
    shadow(g, 90);
    const pots = [[-28, 40, rgb(240, 180, 150)], [2, 56, rgb(170, 200, 230)], [32, 34, rgb(240, 220, 150)]];
    pots.forEach(([x, h, c], i) => {
      fillRRect(g, x - 8, -h - 18, 16, h, 8, rgb(110, 170, 110));
      if (i === 1) {
        fillRRect(g, x + 6, -h + 2, 12, 8, 4, rgb(110, 170, 110));
        fillRRect(g, x + 12, -h - 10, 8, 18, 4, rgb(110, 170, 110));
        fillEllipse(g, x - 4, -h - 24, 8, 8, rgb(250, 150, 180));
      }
      g.beginPath();
      g.moveTo(x - 13, -20);
      g.lineTo(x + 13, -20);
      g.lineTo(x + 10, 0);
      g.lineTo(x - 10, 0);
      g.closePath();
      setFill(g, c);
      g.fill();
      outline2(g, 1.2);
    });
  }
  function toyBox(g) {
    shadow(g, 92);
    fillEllipse(g, -30, -78, 22, 22, rgb(236, 96, 96));
    fillRRect(g, -4, -84, 18, 18, 4, rgb(110, 160, 220));
    fillEllipse(g, 16, -86, 18, 26, rgb(240, 200, 110));
    rrect(g, -44, -66, 88, 62, 8, rgb(250, 200, 120));
    rrect(g, -48, -70, 96, 14, 6, rgb(236, 170, 90));
    fillEllipse(g, -10, -40, 20, 20, rgb(255, 240, 200));
    setFill(g, rgb(236, 130, 140));
    fillEllipse(g, -6, -34, 12, 10);
  }
  function wheel(g, time) {
    shadow(g, 82);
    fillRect(g, -4, -46, 8, 42, rgb(170, 176, 190));
    fillRRect(g, -28, -10, 56, 10, 6, rgb(170, 176, 190));
    g.save();
    g.translate(0, -50);
    setStroke(g, rgb(120, 200, 190), 6, false);
    g.beginPath();
    g.arc(0, 0, 36, 0, Math.PI * 2);
    g.stroke();
    g.rotate(time * 2);
    setStroke(g, rgb(150, 220, 210), 2.5, false);
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(Math.cos(a) * 34, Math.sin(a) * 34);
      g.stroke();
    }
    g.restore();
    fillEllipse(g, -5, -55, 10, 10, rgb(120, 200, 190));
  }
  var item = (id, title, cost, comfort, spot, shelf, w, h, draw) => ({ id, title, cost, comfort, spot, shelf, w, h, draw });
  var FURNITURE = [
    item("bed", "Cozy bed", 60, 3, "floor", "bedroom", 210, 126, bed),
    item("cloudbed", "Cloud bed", 180, 8, "floor", "bedroom", 232, 154, cloudBed),
    item("wardrobe", "Wardrobe", 80, 3, "floor", "bedroom", 110, 190, wardrobe),
    item("nightstand", "Nightstand", 30, 2, "floor", "bedroom", 56, 96, nightstand),
    item("dresser", "Dresser", 70, 3, "floor", "bedroom", 120, 150, dresser),
    item("sofa", "Mint sofa", 90, 6, "floor", "living", 210, 98, sofa),
    item("armchair", "Armchair", 55, 4, "floor", "living", 106, 100, armchair),
    item("beanbag", "Bean bag", 40, 3, "floor", "living", 90, 60, beanbag),
    item("coffeetable", "Coffee table", 45, 2, "floor", "living", 130, 64, coffeeTable),
    item("tv", "TV stand", 150, 5, "floor", "living", 140, 130, tv),
    item("bookshelf", "Bookshelf", 70, 4, "floor", "living", 102, 186, bookshelf),
    item("fireplace", "Fireplace", 220, 10, "floor", "living", 186, 200, fireplace),
    item("piano", "Piano", 300, 8, "floor", "living", 150, 140, piano),
    item("fridge", "Fridge", 120, 3, "floor", "kitchen", 80, 180, fridge),
    item("stove", "Stove", 140, 4, "floor", "kitchen", 96, 130, stove),
    item("counter", "Counter & sink", 90, 3, "floor", "kitchen", 150, 110, counterSink),
    item("dining", "Dining table", 110, 5, "floor", "kitchen", 190, 100, diningTable),
    item("jars", "Jar shelf", 35, 2, "wall", "kitchen", 130, 64, jarShelf),
    item("bathtub", "Bubble bath", 160, 7, "floor", "bathroom", 190, 96, bathtub),
    item("basin", "Basin & mirror", 80, 3, "floor", "bathroom", 80, 190, basin),
    item("bathmat", "Bath mat", 20, 1, "rug", "bathroom", 140, 44, bathMat),
    item("towels", "Towel rail", 25, 1, "wall", "bathroom", 90, 70, towelRail),
    item("duck", "Rubber duck", 10, 1, "floor", "bathroom", 34, 30, duck),
    item("desk", "Desk & laptop", 130, 4, "floor", "fun", 140, 120, desk),
    item("globe", "Globe", 55, 2, "floor", "fun", 60, 110, globe),
    item("record", "Record player", 110, 5, "floor", "fun", 94, 80, recordPlayer),
    item("aquarium", "Aquarium", 180, 6, "floor", "fun", 130, 130, aquarium),
    item("table", "Tea table", 40, 3, "floor", "fun", 110, 112, teaTable),
    item("corkboard", "Cork board", 30, 1, "wall", "fun", 100, 74, corkboard),
    item("lamp", "Floor lamp", 35, 3, "floor", "cozy", 60, 172, lamp),
    item("monstera", "Monstera", 30, 2, "floor", "cozy", 90, 150, monstera),
    item("cactus", "Cactus trio", 25, 1, "floor", "cozy", 90, 70, cactus),
    item("rug", "Round rug", 30, 2, "rug", "cozy", 220, 70, roundRug),
    item("striperug", "Striped rug", 45, 3, "rug", "cozy", 276, 76, stripeRug),
    item("bowl", "Food bowl", 10, 0, "floor", "pets", 48, 28, bowl),
    item("petbed", "Pet bed", 25, 2, "floor", "pets", 94, 38, petBed),
    item("cattower", "Cat tower", 80, 3, "floor", "pets", 88, 166, catTower),
    item("toybox", "Toy box", 35, 2, "floor", "pets", 90, 70, toyBox),
    item("wheel", "Exercise wheel", 45, 2, "floor", "pets", 80, 90, wheel),
    item("photo", "Caf\xE9 photo", 20, 1, "wall", "wall", 72, 58, photo),
    item("clock", "Wall clock", 35, 1, "wall", "wall", 62, 62, clock),
    item("moon", "Moon print", 30, 1, "wall", "wall", 66, 86, moonPrint),
    item("plantshelf", "Plant shelf", 40, 2, "wall", "wall", 124, 70, plantShelf),
    item("fairy", "Fairy lights", 50, 3, "wall", "wall", 304, 40, fairyLights)
  ];
  function furnitureById(id) {
    return FURNITURE.find((f) => f.id === id);
  }
  function clampPlacement(p, room) {
    const f = p.item;
    const halfW = Math.min(f.w / 2, (room.right - room.left) / 2);
    p.x = Math.max(room.left + halfW, Math.min(room.right - halfW, p.x));
    if (f.spot === "wall") {
      p.y = Math.max(room.top + f.h / 2 + 8, Math.min(room.floorY - f.h / 2 - 8, p.y));
    } else if (f.spot === "rug") {
      p.y = Math.max(room.floorY + 22 + f.h / 2, Math.min(room.bottom - f.h / 2 - 4, p.y));
    } else {
      p.y = Math.max(room.floorY + 36, Math.min(room.bottom - 8, p.y));
    }
  }
  function placedBounds(p) {
    const f = p.item;
    return f.spot === "floor" ? { x: p.x - f.w / 2, y: p.y - f.h, w: f.w, h: f.h + 4 } : { x: p.x - f.w / 2, y: p.y - f.h / 2, w: f.w, h: f.h };
  }
  function drawPlaced(g, p, time, full = false) {
    g.save();
    g.translate(p.x, p.y);
    if (p.flip) g.scale(-1, 1);
    p.item.draw(g, time, full);
    g.restore();
  }
  function drawThumb(g, f, cx, cy, box, time) {
    const s = Math.min(1, box / Math.max(f.w, f.h));
    g.save();
    g.translate(cx, f.spot === "floor" ? cy + f.h * s / 2 : cy);
    g.scale(s, s);
    f.draw(g, time, true);
    g.restore();
  }

  // src/house.ts
  var STYLES = [
    {
      id: "cottage",
      title: "Cozy cottage",
      blurb: "Flower garden and a red tiled roof",
      wallTop: rgb(252, 240, 226),
      wallBottom: rgb(242, 222, 204),
      trim: rgb(222, 188, 156),
      floorA: rgb(200, 150, 106),
      floorB: rgb(172, 122, 86),
      outside: rgb(150, 110, 84)
    },
    {
      id: "apartment",
      title: "City apartment",
      blurb: "Rooftop views and the city lights",
      wallTop: rgb(240, 238, 246),
      wallBottom: rgb(224, 222, 236),
      trim: rgb(190, 186, 206),
      floorA: rgb(186, 150, 124),
      floorB: rgb(156, 122, 100),
      outside: rgb(120, 92, 86)
    },
    {
      id: "seaside",
      title: "Seaside bungalow",
      blurb: "Sea breeze and a sunset over the waves",
      wallTop: rgb(236, 246, 248),
      wallBottom: rgb(216, 234, 240),
      trim: rgb(170, 206, 218),
      floorA: rgb(222, 196, 160),
      floorB: rgb(198, 170, 134),
      outside: rgb(120, 150, 170)
    },
    {
      id: "cabin",
      title: "Forest cabin",
      blurb: "Warm logs and pine trees outside",
      wallTop: rgb(214, 164, 118),
      wallBottom: rgb(190, 140, 98),
      trim: rgb(150, 104, 70),
      floorA: rgb(170, 118, 80),
      floorB: rgb(142, 96, 64),
      outside: rgb(70, 92, 74)
    }
  ];
  function styleById(id) {
    return STYLES.find((s) => s.id === id) ?? STYLES[0];
  }
  var ROOM_TYPES = [
    { id: "bedroom", title: "Bedroom", cost: 0, blurb: "Where every day starts" },
    { id: "living", title: "Living room", cost: 350, blurb: "Sofas, books and a fireplace" },
    { id: "kitchen", title: "Kitchen", cost: 450, blurb: "Fridge, stove and a dining table" },
    { id: "bathroom", title: "Bathroom", cost: 400, blurb: "Bubble baths and fluffy towels" },
    { id: "study", title: "Study", cost: 550, blurb: "A desk, a globe and a record player" },
    { id: "playroom", title: "Playroom", cost: 500, blurb: "Toys and climbing for your pet" }
  ];
  function roomTitle(type) {
    return ROOM_TYPES.find((r) => r.id === type).title;
  }
  var FLOOR_COSTS = [0, 900, 1800];
  var FLOOR_NAMES = ["Ground floor", "Upstairs", "Top floor"];
  var LEVEL_NAMES = ["Cozy", "Roomy", "Spacious"];
  var EXPAND_COSTS = [0, 300, 650];
  var ROOM_COMFORT = 3;
  var LEVEL_COMFORT = 2;
  var MAX_FLOORS = 3;
  var SLOTS_PER_FLOOR = 2;
  var LEVEL_WIDTHS = [820, 1020, 1220];
  function roomBounds(level) {
    const w = LEVEL_WIDTHS[Math.max(0, Math.min(2, level - 1))];
    return { left: 640 - w / 2, right: 640 + w / 2, top: 66, floorY: 362, bottom: 612 };
  }
  function palette(style, type) {
    const base = { wallTop: style.wallTop, wallBottom: style.wallBottom, trim: style.trim, floorA: style.floorA, floorB: style.floorB };
    const tint = (c, t, f) => mix(c, t, f);
    switch (type) {
      case "bedroom":
        return { ...base, wallTop: tint(base.wallTop, rgb(250, 220, 230), 0.25), pattern: alpha(mix(base.wallBottom, rgb(230, 170, 180), 0.4), 0.5) };
      case "living":
        return { ...base, pattern: alpha(mix(base.wallBottom, BLACK, 0.08), 0.5) };
      case "kitchen":
        return { ...base, wallTop: tint(base.wallTop, rgb(250, 246, 220), 0.4), pattern: alpha(rgb(250, 250, 250), 0.9), floorA: rgb(236, 232, 226), floorB: rgb(196, 110, 100) };
      case "bathroom":
        return { ...base, wallTop: rgb(226, 242, 246), wallBottom: rgb(206, 230, 238), pattern: alpha(rgb(255, 255, 255), 0.85), floorA: rgb(226, 238, 244), floorB: rgb(176, 206, 222) };
      case "study":
        return { ...base, wallTop: tint(base.wallTop, rgb(200, 220, 200), 0.3), pattern: alpha(mix(base.wallBottom, rgb(90, 130, 100), 0.3), 0.4) };
      case "playroom":
        return { ...base, wallTop: tint(base.wallTop, rgb(240, 230, 255), 0.4), pattern: alpha(rgb(255, 214, 120), 0.6) };
    }
  }
  function drawRoomShell(g, styleId, type, b, time, season = "spring") {
    const style = styleById(styleId);
    const pal = palette(style, type);
    const W2 = 1280, H3 = 800;
    fillRect(g, 0, 0, W2, H3, style.outside);
    setFill(g, alpha(mix(style.outside, BLACK, 0.15), 0.7));
    for (let y = 70; y < 620; y += 28) {
      for (let x = y / 28 % 2 * 30; x < W2; x += 60) {
        if (x + 56 < b.left - 10 || x > b.right + 10) g.fillRect(x, y, 56, 24);
      }
    }
    const { left, right, top, floorY, bottom } = b;
    const w = right - left;
    gradientRect(g, left, top, w, floorY - top, top, pal.wallTop, floorY, pal.wallBottom);
    g.save();
    g.beginPath();
    g.rect(left, top, w, floorY - top);
    g.clip();
    setFill(g, pal.pattern);
    if (style.id === "cabin" && type !== "kitchen" && type !== "bathroom") {
      for (let y = top + 8; y < floorY; y += 30) {
        fillRRect(g, left, y, w, 24, 24, alpha(mix(pal.wallBottom, WHITE, 0.12), 0.8));
        for (let x = left + 40 + y / 30 % 2 * 120; x < right; x += 240) fillEllipse(g, x, y + 6, 10, 10, alpha(mix(pal.wallBottom, BLACK, 0.2), 0.5));
      }
    } else {
      switch (type) {
        case "bedroom":
          for (let y = top + 22; y < floorY - 30; y += 34) {
            for (let x = left + 20 + y / 34 % 2 * 22; x < right; x += 44) fillEllipse(g, x - 3, y - 3, 6, 6);
          }
          break;
        case "living":
          for (let x = left; x < right; x += 48) g.fillRect(x, top, 18, floorY - top);
          break;
        case "kitchen":
        case "bathroom": {
          const from = type === "kitchen" ? floorY - 140 : top;
          setStroke(g, alpha(mix(pal.wallBottom, BLACK, 0.12), 0.6), 1, false);
          for (let y = from; y < floorY; y += 22) {
            g.beginPath();
            g.moveTo(left, y);
            g.lineTo(right, y);
            g.stroke();
          }
          for (let x = left; x < right; x += 22) {
            g.beginPath();
            g.moveTo(x, from);
            g.lineTo(x, floorY);
            g.stroke();
          }
          break;
        }
        case "study":
          fillRect(g, left, floorY - 120, w, 120, alpha(mix(style.trim, BLACK, 0.15), 0.55));
          setStroke(g, alpha(mix(style.trim, BLACK, 0.35), 0.5), 1.4, false);
          for (let x = left + 30; x < right; x += 90) {
            g.beginPath();
            g.roundRect(x, floorY - 106, 70, 80, 6);
            g.stroke();
          }
          break;
        case "playroom":
          for (let i = 0; i < 40; i++) {
            const x = left + i * 97 % w;
            const y = top + 16 + i * 53 % (floorY - top - 60);
            star5(g, x, y, 6, i % 3 === 0 ? alpha(rgb(150, 200, 240), 0.6) : pal.pattern);
          }
          break;
      }
    }
    g.restore();
    if (type !== "kitchen" && type !== "bathroom") {
      fillRect(g, left, floorY - 28, w, 28, style.trim);
      fillRect(g, left, floorY - 30, w, 4, mix(style.trim, BLACK, 0.12));
    }
    if (type === "kitchen" || type === "bathroom") {
      const size = 28;
      for (let y = floorY, row = 0; y < bottom; y += size, row++) {
        for (let x = left, col = 0; x < right; x += size, col++) {
          fillRect(g, x, y, Math.min(size, right - x), Math.min(size, bottom - y), (row + col) % 2 ? pal.floorB : pal.floorA);
        }
      }
    } else {
      gradientRect(g, left, floorY, w, bottom - floorY, floorY, pal.floorA, bottom, pal.floorB);
      setStroke(g, alpha(mix(pal.floorB, BLACK, 0.15), 0.45), 1.2, false);
      for (let y = floorY + 26, row = 0; y < bottom; y += 26, row++) {
        g.beginPath();
        g.moveTo(left, y);
        g.lineTo(right, y);
        g.stroke();
        for (let x = left + row % 2 * 90 + 40; x < right; x += 180) {
          g.beginPath();
          g.moveTo(x, y - 26);
          g.lineTo(x, y);
          g.stroke();
        }
      }
    }
    fillRect(g, left, floorY, w, 6, mix(pal.floorB, BLACK, 0.15));
    setStroke(g, mix(style.outside, BLACK, 0.3), 6, false);
    g.strokeRect(left - 3, top - 3, w + 6, bottom - top + 6);
    drawWindow(g, style, (left + right) / 2, top + 30, time, season);
  }
  function star5(g, cx, cy, r, c) {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5;
      const rr = i % 2 ? r * 0.45 : r;
      pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
    }
    setFill(g, c);
    polyPath(g, pts, true);
    g.fill();
  }
  function drawView(g, style, x, y, w, h, time, season = "spring") {
    g.save();
    g.beginPath();
    g.roundRect(x, y, w, h, 8);
    g.clip();
    const sky = style === "seaside" ? [rgb(90, 110, 180), rgb(250, 170, 130)] : style === "cabin" ? [rgb(40, 50, 96), rgb(110, 110, 160)] : style === "cottage" ? [rgb(110, 110, 180), rgb(250, 190, 160)] : [rgb(70, 76, 140), rgb(236, 150, 140)];
    gradientRect(g, x, y, w, h, y, sky[0], y + h, sky[1]);
    for (let i = 0; i < 12; i++) {
      const sx = x + 10 + i * 53 % (w - 20);
      const sy = y + 8 + i * 29 % (h * 0.4);
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(time * 1.5 + i));
      fillEllipse(g, sx - 1.5, sy - 1.5, 3, 3, rgb(255, 246, 220, Math.floor(255 * tw)));
    }
    fillEllipse(g, x + w * 0.7, y + 18, 30, 30, rgb(255, 244, 210));
    fillEllipse(g, x + w * 0.7 + 9, y + 14, 27, 27, sky[0]);
    switch (style) {
      case "apartment": {
        setFill(g, rgb(70, 60, 90));
        const roofs = [[0, 0.7, 0.21], [0.19, 0.6, 0.18], [0.36, 0.75, 0.25], [0.58, 0.58, 0.19], [0.75, 0.68, 0.26]];
        roofs.forEach(([rx, ry, rw], i) => {
          g.fillRect(x + rx * w, y + ry * h, rw * w, h);
          for (let k = 0; k < 2; k++) fillRect(g, x + rx * w + 8 + k * 14, y + ry * h + 12 + i % 2 * 14, 7, 9, rgb(255, 214, 130, 220));
          setFill(g, rgb(70, 60, 90));
        });
        break;
      }
      case "cottage":
        setFill(g, rgb(96, 140, 96));
        g.beginPath();
        g.moveTo(x, y + h * 0.72);
        g.quadraticCurveTo(x + w * 0.3, y + h * 0.55, x + w * 0.6, y + h * 0.7);
        g.quadraticCurveTo(x + w * 0.85, y + h * 0.6, x + w, y + h * 0.68);
        g.lineTo(x + w, y + h);
        g.lineTo(x, y + h);
        g.fill();
        for (let i = 0; i < 9; i++) {
          const c = [rgb(250, 150, 170), rgb(255, 230, 120), rgb(255, 255, 255)][i % 3];
          fillEllipse(g, x + 10 + i * (w / 9), y + h * 0.84 + i % 2 * 8, 8, 8, c);
        }
        setFill(g, rgb(80, 120, 80));
        g.beginPath();
        g.arc(x + w * 0.18, y + h * 0.55, 20, 0, Math.PI * 2);
        g.fill();
        fillRect(g, x + w * 0.18 - 3, y + h * 0.6, 6, 26, rgb(110, 80, 60));
        break;
      case "seaside": {
        const sea = y + h * 0.62;
        gradientRect(g, x, sea, w, h, sea, rgb(70, 120, 170), y + h, rgb(40, 80, 130));
        for (let i = 0; i < 4; i++) {
          const wy = sea + 10 + i * 12;
          setStroke(g, rgb(255, 255, 255, 90), 1.5);
          g.beginPath();
          for (let k = 0; k <= w; k += 20) {
            const yy = wy + Math.sin(time * 1.5 + k * 0.08 + i) * 2;
            if (k === 0) g.moveTo(x + k, yy);
            else g.lineTo(x + k, yy);
          }
          g.stroke();
        }
        fillRect(g, x + w * 0.62, sea - 1, w * 0.2, 3, rgb(255, 210, 150, 200));
        const bx = x + time * 6 % (w + 60) - 30;
        setFill(g, WHITE);
        polyPath(g, [[bx, sea - 4], [bx + 12, sea - 26], [bx + 14, sea - 4]], true);
        g.fill();
        fillRRect(g, bx - 6, sea - 4, 26, 6, 6, rgb(170, 90, 70));
        break;
      }
      case "cabin":
        setFill(g, rgb(90, 100, 140));
        polyPath(g, [[x, y + h * 0.7], [x + w * 0.35, y + h * 0.35], [x + w * 0.65, y + h * 0.7]], true);
        g.fill();
        setFill(g, rgb(230, 236, 250));
        polyPath(g, [[x + w * 0.27, y + h * 0.43], [x + w * 0.35, y + h * 0.35], [x + w * 0.43, y + h * 0.43]], true);
        g.fill();
        setFill(g, rgb(40, 80, 60));
        for (let i = 0; i < 7; i++) {
          const tx = x + i * (w / 6);
          const th = 50 + i % 3 * 14;
          polyPath(g, [[tx - 18, y + h], [tx, y + h - th], [tx + 18, y + h]], true);
          g.fill();
        }
        break;
    }
    drawGroundCover(g, season, x, y + h * 0.8, w, h * 0.2);
    drawWeather(g, season, time, x, y, w, h, 12, 1);
    g.restore();
  }
  function drawWindow(g, style, cx, y, time, season) {
    const w = 240, h = 170, x = cx - w / 2;
    const frame2 = style.id === "cabin" ? rgb(150, 104, 70) : rgb(236, 220, 200);
    fillRRect(g, x - 12, y - 12, w + 24, h + 24, 20, frame2);
    drawView(g, style.id, x, y, w, h, time, season);
    setFill(g, frame2);
    g.fillRect(x + w / 2 - 4, y, 8, h);
    g.fillRect(x, y + h / 2 - 4, w, 8);
    fillRRect(g, x - 20, y + h + 6, w + 40, 14, 8, mix(frame2, BLACK, 0.08));
    const curtain = style.id === "seaside" ? rgb(130, 190, 210) : style.id === "cabin" ? rgb(190, 80, 70) : style.id === "apartment" ? rgb(170, 160, 210) : rgb(232, 168, 168);
    for (const s of [-1, 1]) {
      const c = s < 0 ? x - 14 : x + w + 14;
      g.beginPath();
      g.moveTo(c - 22, y - 22);
      g.lineTo(c + 22, y - 22);
      g.quadraticCurveTo(c + 6 * -s, y + h * 0.6, c + 16 * -s, y + h + 20);
      g.lineTo(c + 16 * s, y + h + 20);
      g.closePath();
      setFill(g, curtain);
      g.fill();
    }
    fillRRect(g, x - 48, y - 28, w + 96, 10, 10, rgb(86, 60, 42));
  }
  function drawFacade(g, id, cx, base, s, time) {
    g.save();
    g.translate(cx, base);
    g.scale(s, s);
    fillEllipse(g, -90, -6, 180, 12, rgb(60, 40, 28, 40));
    const win = (x, y, w = 22, h = 24) => {
      fillRRect(g, x, y, w, h, 6, rgb(255, 224, 150));
      setStroke(g, rgb(255, 255, 255, 180), 2, false);
      g.strokeRect(x, y, w, h);
      g.beginPath();
      g.moveTo(x + w / 2, y);
      g.lineTo(x + w / 2, y + h);
      g.stroke();
    };
    switch (id) {
      case "cottage":
        fillRect(g, -64, -70, 128, 70, rgb(250, 236, 214));
        setFill(g, rgb(206, 96, 80));
        polyPath(g, [[-80, -66], [0, -126], [80, -66]], true);
        g.fill();
        fillRect(g, 30, -118, 14, 30, rgb(170, 90, 80));
        fillRRect(g, -12, -40, 24, 40, 12, rgb(150, 100, 70));
        win(-50, -52);
        win(28, -52);
        for (let i = 0; i < 8; i++) fillEllipse(g, -70 + i * 18, -10, 10, 10, [rgb(250, 150, 170), rgb(255, 230, 120)][i % 2]);
        break;
      case "apartment":
        fillRect(g, -54, -150, 108, 150, rgb(196, 120, 100));
        setStroke(g, rgb(170, 100, 84), 1, false);
        for (let y = -146; y < 0; y += 8) {
          g.beginPath();
          g.moveTo(-54, y);
          g.lineTo(54, y);
          g.stroke();
        }
        fillRect(g, -60, -156, 120, 10, rgb(120, 90, 90));
        for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) win(-42 + c * 32, -140 + r * 32, 20, 22);
        fillRRect(g, -12, -34, 24, 34, 4, rgb(80, 70, 90));
        break;
      case "seaside":
        fillRect(g, -70, -64, 140, 56, rgb(150, 200, 220));
        setStroke(g, rgb(120, 176, 200), 1.2, false);
        for (let y = -60; y < -8; y += 8) {
          g.beginPath();
          g.moveTo(-70, y);
          g.lineTo(70, y);
          g.stroke();
        }
        setFill(g, rgb(250, 250, 246));
        polyPath(g, [[-84, -60], [0, -104], [84, -60]], true);
        g.fill();
        for (const x of [-60, -20, 20, 60]) fillRect(g, x - 3, -8, 6, 8, rgb(200, 170, 130));
        fillRect(g, -76, -10, 152, 4, rgb(220, 190, 150));
        fillRRect(g, -12, -46, 24, 36, 10, rgb(250, 250, 246));
        win(-52, -46);
        win(30, -46);
        fillEllipse(g, -98, -40, 10, 40, rgb(110, 160, 90));
        break;
      case "cabin":
        for (let i = 0; i < 6; i++) fillRRect(g, -70, -14 - i * 12, 140, 12, 12, i % 2 ? rgb(170, 112, 70) : rgb(156, 100, 62));
        setFill(g, rgb(80, 100, 80));
        polyPath(g, [[-84, -70], [0, -124], [84, -70]], true);
        g.fill();
        setFill(g, rgb(240, 244, 250));
        polyPath(g, [[-30, -105], [0, -124], [30, -105]], true);
        g.fill();
        fillRect(g, 36, -122, 14, 34, rgb(120, 110, 110));
        for (let i = 0; i < 3; i++) {
          const t = (time * 0.4 + i / 3) % 1;
          fillEllipse(g, 38 + t * 14 - 6, -130 - t * 40, 12 + t * 10, 12 + t * 10, rgb(240, 240, 240, Math.floor(160 * (1 - t))));
        }
        fillRRect(g, -12, -44, 24, 44, 6, rgb(110, 70, 44));
        win(-52, -56);
        win(30, -56);
        break;
    }
    g.restore();
  }
  function drawMiniRoom(g, styleId, type, x, y, w, h) {
    const pal = palette(styleById(styleId), type);
    fillRect(g, x, y, w, h * 0.68, pal.wallTop);
    fillRect(g, x, y + h * 0.68, w, h * 0.32, type === "kitchen" || type === "bathroom" ? pal.floorA : pal.floorB);
    const fx = x + w / 2, fy = y + h * 0.82;
    const ink = rgb(120, 90, 70);
    switch (type) {
      case "bedroom":
        fillRRect(g, fx - 34, fy - 18, 68, 18, 8, rgb(150, 192, 170));
        fillRRect(g, fx - 38, fy - 32, 10, 32, 4, ink);
        fillRRect(g, fx - 26, fy - 24, 18, 10, 8, WHITE);
        break;
      case "living":
        fillRRect(g, fx - 34, fy - 26, 68, 18, 10, rgb(132, 190, 166));
        fillRRect(g, fx - 38, fy - 14, 76, 14, 8, mix(rgb(132, 190, 166), BLACK, 0.15));
        break;
      case "kitchen":
        fillRRect(g, fx - 40, fy - 26, 22, 30, 4, rgb(240, 240, 246));
        fillRRect(g, fx - 14, fy - 18, 54, 22, 4, rgb(200, 160, 120));
        fillEllipse(g, fx + 4, fy - 26, 16, 10, rgb(90, 90, 100));
        break;
      case "bathroom":
        fillRRect(g, fx - 34, fy - 18, 60, 20, 10, WHITE);
        for (let i = 0; i < 4; i++) fillEllipse(g, fx - 28 + i * 12, fy - 26, 10, 10, rgb(200, 230, 250));
        break;
      case "study":
        fillRect(g, fx - 30, fy - 20, 60, 6, ink);
        fillRect(g, fx - 26, fy - 14, 4, 16, ink);
        fillRect(g, fx + 22, fy - 14, 4, 16, ink);
        fillRRect(g, fx - 12, fy - 34, 24, 14, 3, rgb(90, 100, 120));
        break;
      case "playroom":
        fillRRect(g, fx - 30, fy - 16, 26, 18, 4, rgb(240, 180, 110));
        fillEllipse(g, fx + 6, fy - 12, 14, 14, rgb(236, 96, 96));
        fillRect(g, fx + 24, fy - 36, 6, 38, rgb(222, 196, 150));
        fillRRect(g, fx + 16, fy - 40, 22, 6, 6, rgb(196, 166, 220));
        break;
    }
    centered(g, roomTitle(type), x + w / 2, y + 18, font(12), rgb(80, 60, 50));
  }

  // src/garden.ts
  var crop = (id, title, season, cost, days, value, kind, color) => ({ id, title, season, cost, days, value, kind, color });
  var CROPS = [
    crop("mint", "Mint", "spring", 6, 1, 14, "leaf", rgb(110, 190, 130)),
    crop("tulip", "Tulips", "spring", 10, 2, 26, "flower", rgb(236, 110, 140)),
    crop("strawberry", "Strawberries", "spring", 14, 3, 38, "berry", rgb(222, 64, 70)),
    crop("tomato", "Tomatoes", "summer", 10, 2, 26, "berry", rgb(226, 80, 60)),
    crop("sunflower", "Sunflowers", "summer", 12, 3, 34, "flower", rgb(250, 196, 40)),
    crop("blueberry", "Blueberries", "summer", 16, 3, 42, "berry", rgb(80, 100, 190)),
    crop("carrot", "Carrots", "autumn", 8, 2, 22, "root", rgb(236, 130, 40)),
    crop("mum", "Chrysanthemums", "autumn", 12, 2, 30, "flower", rgb(200, 90, 50)),
    crop("pumpkin", "Pumpkins", "autumn", 20, 4, 60, "big", rgb(236, 140, 40)),
    crop("kale", "Winter kale", "winter", 8, 2, 22, "leaf", rgb(90, 140, 110)),
    crop("snowdrop", "Snowdrops", "winter", 10, 2, 26, "flower", rgb(250, 252, 255)),
    crop("holly", "Holly", "winter", 16, 3, 42, "berry", rgb(200, 40, 50))
  ];
  var PLOTS = 6;
  function cropById(id) {
    return CROPS.find((c) => c.id === id);
  }
  function emptyPlots() {
    return Array.from({ length: PLOTS }, () => ({ crop: null, grown: 0, watered: 0 }));
  }
  function isReady(plot) {
    const c = cropById(plot.crop);
    return c !== void 0 && plot.grown >= c.days;
  }
  var LEAF = rgb(96, 170, 96);
  function drawPlant(g, c, t, time) {
    const sway = Math.sin(time * 1.5 + c.cost) * 0.05;
    g.save();
    g.rotate(sway);
    if (t <= 0) {
      fillEllipse(g, -12, -6, 24, 10, rgb(110, 76, 52));
      for (const x of [-6, 0, 6]) fillEllipse(g, x - 1.5, -5, 3, 3, rgb(230, 210, 160));
      g.restore();
      return;
    }
    const h = 14 + t * (c.kind === "big" ? 30 : c.kind === "flower" ? 56 : 40);
    setStroke(g, mix(LEAF, BLACK, 0.15), 3);
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(-3, -h / 2, 0, -h);
    g.stroke();
    const leaves = c.kind === "leaf" ? 5 : 3;
    for (let i = 0; i < leaves; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const ly = -h * (0.2 + i / leaves * 0.7);
      const size = (c.kind === "leaf" ? 16 : 11) * Math.min(1, t * 1.4);
      g.save();
      g.translate(0, ly);
      g.rotate(side * 0.9);
      fillEllipse(g, -size * 0.3, -size, size * 0.6 + 4, size, c.kind === "leaf" ? c.color : LEAF);
      g.restore();
    }
    if (t >= 1) {
      switch (c.kind) {
        case "flower":
          for (let k = 0; k < 6; k++) {
            const a = k * Math.PI * 2 / 6;
            fillEllipse(g, Math.cos(a) * 7 - 5, -h + Math.sin(a) * 7 - 5, 10, 10, c.color);
          }
          fillEllipse(g, -4.5, -h - 4.5, 9, 9, c.id === "sunflower" ? rgb(120, 80, 40) : rgb(255, 214, 90));
          break;
        case "berry":
          for (const [x, y] of [[-10, -h * 0.4], [9, -h * 0.55], [-6, -h * 0.75], [6, -h * 0.25], [0, -h * 0.9]]) {
            fillEllipse(g, x - 4.5, y - 4.5, 9, 9, c.color);
            fillEllipse(g, x - 2.5, y - 3, 3, 2.4, alpha(WHITE, 0.6));
          }
          break;
        case "big":
          fillEllipse(g, -22, -24, 44, 28, c.color);
          setStroke(g, mix(c.color, BLACK, 0.2), 1.4);
          for (const x of [-10, 0, 10]) {
            g.beginPath();
            g.ellipse(x, -10, 5, 13, 0, 0, Math.PI * 2);
            g.stroke();
          }
          fillRRect(g, -2, -30, 4, 8, 2, mix(LEAF, BLACK, 0.3));
          break;
        case "root":
          g.beginPath();
          g.moveTo(-6, -2);
          g.lineTo(6, -2);
          g.lineTo(0, 14);
          g.closePath();
          setFill(g, c.color);
          g.fill();
          break;
        case "leaf":
          break;
      }
    } else if (t > 0.5 && (c.kind === "flower" || c.kind === "berry")) {
      fillEllipse(g, -4, -h - 5, 8, 10, mix(LEAF, c.color, 0.4));
    }
    g.restore();
  }

  // src/scenery.ts
  var W = 1280;
  var H = 800;
  var SLOT_X = [492, 650, 808];
  var SEAT_X = [922, 1008, 1070, 1156];
  var TABLE_X = [965, 1113];
  var LIGHT_X = [482, 646, 810, 965, 1113];
  var BOARD_TITLE = font(13);
  var SIGN = font(10);
  function tableOf(seat) {
    return TABLE_X[Math.floor(seat / 2)];
  }
  function radialGlow(g, cx, cy, r, c) {
    const grad = g.createRadialGradient(cx, cy, 0, cx, cy, r);
    grad.addColorStop(0, css(c));
    grad.addColorStop(1, css(alpha(c, 0)));
    g.fillStyle = grad;
    g.fillRect(cx - r, cy - r, r * 2, r * 2);
  }
  function wall(g, look2) {
    const paper = look2.wallpaper.id;
    let top, bottom, pattern;
    switch (paper) {
      case "WALL_MINT":
        top = rgb(236, 246, 238);
        bottom = rgb(218, 236, 224);
        pattern = rgb(204, 230, 212, 150);
        break;
      case "WALL_ROSE":
        top = rgb(252, 238, 236);
        bottom = rgb(244, 222, 220);
        pattern = rgb(236, 192, 196);
        break;
      case "WALL_SKY":
        top = rgb(234, 243, 250);
        bottom = rgb(216, 230, 244);
        pattern = rgb(200, 220, 240, 150);
        break;
      case "WALL_HONEY":
        top = rgb(252, 240, 212);
        bottom = rgb(242, 224, 188);
        pattern = rgb(234, 208, 158, 170);
        break;
      default:
        top = rgb(250, 240, 222);
        bottom = rgb(240, 224, 198);
        pattern = rgb(236, 220, 194, 120);
    }
    gradientRect(g, 0, 0, W, 300, 0, top, 300, bottom);
    setFill(g, pattern);
    switch (paper) {
      case "WALL_ROSE":
        for (let row = 0; row * 40 < 300; row++) {
          for (let x = row % 2 * 22; x < W; x += 44) fillEllipse(g, x - 5, row * 40 + 14, 10, 10);
        }
        break;
      case "WALL_SKY":
        for (let row = 0; row * 36 < 300; row++) {
          for (let x = row % 2 * 36; x < W; x += 72) g.fillRect(x, row * 36, 36, 36);
        }
        break;
      case "WALL_HONEY":
        for (let row = 0; row * 40 < 320; row++) {
          for (let x = row % 2 * 30; x < W + 30; x += 60) {
            polyPath(g, [[x, row * 40 - 14], [x + 12, row * 40], [x, row * 40 + 14], [x - 12, row * 40]], true);
            g.fill();
          }
        }
        break;
      default:
        for (let x = 0; x < W; x += 48) g.fillRect(x, 0, 24, 300);
    }
  }
  function lights(g, look2, time) {
    const kind = look2.lights.id;
    if (kind === "LIGHT_STRING" || kind === "LIGHT_STARS") {
      const stars = kind === "LIGHT_STARS";
      const bulbs = [rgb(255, 206, 96), rgb(240, 140, 150), rgb(140, 206, 170), rgb(140, 186, 236)];
      let i = 0;
      for (let x = 0; x < W; x += 160) {
        setStroke(g, rgb(90, 70, 52), 1.6, false);
        g.beginPath();
        g.moveTo(x, 60);
        g.quadraticCurveTo(x + 80, 92, x + 160, 60);
        g.stroke();
        for (let k = 1; k < 5; k++) {
          const t = k / 5;
          const px = x + 160 * t;
          const py = (1 - t) * (1 - t) * 60 + 2 * (1 - t) * t * 92 + t * t * 60;
          const twinkle = 0.65 + 0.35 * Math.sin(time * 2.4 + i * 1.7);
          if (stars) {
            fillEllipse(g, px - 12, py - 4, 24, 24, rgb(255, 214, 100, Math.floor(60 * twinkle)));
            star(g, px, py + 8, 7, true);
          } else {
            const c = bulbs[i % bulbs.length];
            fillEllipse(g, px - 11, py - 3, 22, 22, alpha(c, 0.35 * twinkle));
            fillEllipse(g, px - 4, py + 2, 8, 11, c);
          }
          i++;
        }
      }
    } else if (kind === "LIGHT_LANTERNS") {
      const colors = [rgb(226, 104, 92), rgb(240, 170, 80), rgb(236, 140, 170)];
      LIGHT_X.forEach((x, i) => {
        const sway = Math.sin(time * 1.3 + i) * 2;
        radialGlow(g, x, 96, 110, rgb(255, 200, 140, 70));
        setStroke(g, rgb(90, 70, 52), 1.4, false);
        line(g, x, 56, x + sway, 78);
        const c = colors[i % colors.length];
        fillEllipse(g, x + sway - 15, 78, 30, 32, c);
        const dark = mix(c, BLACK, 0.2);
        setStroke(g, dark, 1.4, false);
        line(g, x + sway, 79, x + sway, 109);
        strokeEllipse(g, x + sway - 8, 78, 16, 32);
        fillRect(g, Math.floor(x + sway - 6), 76, 12, 4, dark);
        fillRect(g, Math.floor(x + sway - 6), 108, 12, 4);
      });
    } else {
      for (const x of LIGHT_X) {
        radialGlow(g, x, 80, 120, rgb(255, 230, 160, 70));
        setStroke(g, rgb(90, 70, 52), 1.4, false);
        line(g, x, 56, x, 70);
        polyPath(g, [[x - 6, 70], [x + 6, 70], [x + 16, 84], [x - 16, 84]], true);
        setFill(g, rgb(88, 120, 96));
        g.fill();
        fillEllipse(g, x - 5, 81, 10, 7, rgb(255, 236, 176));
      }
    }
  }
  function art(g, look2) {
    const kind = look2.art.id;
    if (kind === "ART_NONE") return;
    const x = 984, y = 60, w = 110, h = 44;
    fillRect(g, x + 2, y + 3, w, h, rgb(60, 40, 25, 40));
    fillRect(g, x, y, w, h, rgb(150, 104, 66));
    const ix = x + 5, iy = y + 5, iw = w - 10, ih = h - 10;
    switch (kind) {
      case "ART_COFFEE": {
        fillRect(g, ix, iy, iw, ih, rgb(246, 234, 210));
        const brown = rgb(120, 76, 48);
        fillRRect(g, ix + 14, iy + 10, 18, 16, 6, brown);
        setStroke(g, brown, 2, false);
        strokeEllipse(g, ix + 29, iy + 13, 8, 9);
        text(g, "COFFEE", ix + 44, iy + 17, SIGN, brown);
        text(g, "& friends", ix + 44, iy + 29, `italic 10px Georgia, serif`, rgb(150, 110, 80));
        break;
      }
      case "ART_HILLS":
        fillRect(g, ix, iy, iw, ih, rgb(190, 222, 236));
        g.save();
        g.beginPath();
        g.rect(ix, iy, iw, ih);
        g.clip();
        fillEllipse(g, ix + 70, iy + 4, 12, 12, rgb(255, 214, 120));
        fillEllipse(g, ix - 20, iy + 18, 80, 40, rgb(140, 186, 120));
        fillEllipse(g, ix + 34, iy + 22, 80, 40, rgb(110, 160, 100));
        g.restore();
        break;
      case "ART_CAT": {
        fillRect(g, ix, iy, iw, ih, rgb(250, 226, 210));
        const cx = ix + iw / 2, cy = iy + ih / 2 + 3;
        fillEllipse(g, cx - 14, cy - 11, 28, 22, rgb(90, 84, 80));
        polyPath(g, [[cx - 13, cy - 4], [cx - 10, cy - 17], [cx - 3, cy - 9]], true);
        g.fill();
        polyPath(g, [[cx + 13, cy - 4], [cx + 10, cy - 17], [cx + 3, cy - 9]], true);
        g.fill();
        fillEllipse(g, cx - 8, cy - 3, 5, 5, rgb(240, 210, 110));
        fillEllipse(g, cx + 3, cy - 3, 5, 5);
        break;
      }
    }
  }
  function menuBoards(g, menu, fresh, dessertsUnlocked) {
    board(g, 8, 254, "~ DRINKS ~", menu.filter((r) => !r.dessert), fresh, null);
    board(
      g,
      268,
      142,
      "~ DESSERTS ~",
      menu.filter((r) => r.dessert),
      fresh,
      dessertsUnlocked ? null : ["Coming soon!", "Unlock the", "Pastry Case"]
    );
  }
  function board(g, x, w, title, items, fresh, emptyLines) {
    fillRRect(g, x, 68, w, 216, 14, rgb(130, 92, 62));
    fillRRect(g, x + 8, 76, w - 16, 200, 10, rgb(58, 72, 60));
    centered(g, title, x + w / 2, 98, BOARD_TITLE, rgb(250, 238, 206));
    if (emptyLines) {
      let y = 150;
      for (const l of emptyLines) {
        centered(g, l, x + w / 2, y, font(11, false), rgb(200, 204, 190));
        y += 18;
      }
      return;
    }
    const perColumn = items.length > 20 ? 11 : 10;
    const rowStep = perColumn > 10 ? 14.8 : 16;
    const twoColumns = items.length > 10;
    const pad = twoColumns ? 14 : 13;
    const gap = 8;
    const columnWidth = twoColumns ? (w - pad * 2 - gap) / 2 : w - pad * 2;
    for (let i = 0; i < items.length && i < perColumn * 2; i++) {
      const recipe2 = items[i];
      const column = Math.floor(i / perColumn);
      const row = i % perColumn;
      const left = x + pad + column * (columnWidth + gap);
      const right = left + columnWidth;
      const y = 118 + row * rowStep;
      const isNew = fresh.includes(recipe2);
      const color = isNew ? rgb(255, 214, 120) : rgb(238, 232, 214);
      const f = font(twoColumns ? 10 : 11, false);
      let textLeft = left;
      if (isNew) {
        emojiStar(g, left + 5, y - 4, 10);
        textLeft += 13;
      }
      const price = `$${recipe2.price}`;
      const nameRoom = right - textLeft - textWidth(g, price, f) - 5;
      text(g, recipe2.title, textLeft, y, fit(g, recipe2.title, f, nameRoom), color);
      rightAligned(g, price, right, y, f, rgb(214, 206, 180));
    }
  }
  function door(g, open) {
    fillRRect(g, 1194, 82, 90, 220, 18, rgb(130, 92, 62));
    fillRRect(g, 1202, 92, 78, 210, 12, rgb(176, 128, 86));
    fillRRect(g, 1212, 106, 58, 88, 10, rgb(196, 228, 222));
    fillEllipse(g, 1213, 160, 36, 26, rgb(160, 206, 180));
    fillEllipse(g, 1232, 152, 36, 34);
    fillEllipse(g, 1262, 236, 10, 10, rgb(230, 190, 90));
    setStroke(g, rgb(90, 70, 50), 1.5, false);
    line(g, 1226, 112, 1241, 98);
    line(g, 1256, 112, 1241, 98);
    fillRRect(g, 1213, 112, 56, 22, 8, open ? rgb(88, 140, 98) : rgb(176, 92, 76));
    centered(g, open ? "OPEN" : "CLOSED", 1241, 127, SIGN, WHITE);
  }
  function chairs(g) {
    for (const x of SEAT_X) {
      fillRRect(g, x - 24, 206, 48, 60, 14, rgb(150, 104, 70));
      fillRRect(g, x - 18, 212, 36, 48, 10, rgb(184, 134, 92));
    }
  }
  function tables(g) {
    for (const x of TABLE_X) {
      fillRect(g, x - 6, 258, 12, 30, rgb(110, 74, 50));
      fillEllipse(g, x - 64, 246, 128, 24, rgb(126, 84, 56));
      fillEllipse(g, x - 64, 242, 128, 22, rgb(196, 144, 98));
      setStroke(g, rgb(220, 176, 128), 1.2, false);
      strokeEllipse(g, x - 54, 245, 108, 16);
    }
  }
  function counter(g, look2) {
    const finish = look2.counter.id;
    let frontTop, frontBottom, top, seam;
    switch (finish) {
      case "COUNTER_WALNUT":
        frontTop = rgb(112, 76, 52);
        frontBottom = rgb(86, 56, 38);
        top = rgb(150, 106, 72);
        seam = rgb(72, 46, 32);
        break;
      case "COUNTER_MINT":
        frontTop = rgb(150, 198, 172);
        frontBottom = rgb(122, 172, 146);
        top = rgb(214, 170, 120);
        seam = rgb(110, 156, 132);
        break;
      case "COUNTER_BLUSH":
        frontTop = rgb(230, 176, 176);
        frontBottom = rgb(208, 150, 152);
        top = rgb(214, 170, 120);
        seam = rgb(190, 134, 138);
        break;
      case "COUNTER_MARBLE":
        frontTop = rgb(240, 236, 232);
        frontBottom = rgb(222, 216, 210);
        top = rgb(250, 248, 246);
        seam = rgb(206, 200, 194);
        break;
      default:
        frontTop = rgb(150, 102, 68);
        frontBottom = rgb(124, 82, 54);
        top = rgb(204, 152, 104);
        seam = rgb(112, 74, 50);
    }
    gradientRect(g, 0, 300, W, 66, 300, frontTop, 366, frontBottom);
    if (finish === "COUNTER_MARBLE") {
      setStroke(g, seam, 1.4, false);
      for (let x = 30; x < W; x += 140) {
        g.beginPath();
        g.moveTo(x, 306);
        g.bezierCurveTo(x + 30, 320, x + 10, 340, x + 50, 362);
        g.stroke();
      }
    } else {
      setFill(g, seam);
      for (let x = 40; x < W; x += 160) g.fillRect(x, 312, 2, 46);
    }
    fillRect(g, 0, 286, W, 18, top);
    fillRect(g, 0, 286, W, 3, mix(top, WHITE, 0.25));
    fillRect(g, 0, 304, W, 3, mix(frontBottom, BLACK, 0.15));
  }
  function plant(g, look2, time) {
    const kind = look2.plant.id;
    if (kind === "PLANT_NONE") return;
    const x = 571, base = 290;
    const sway = Math.sin(time * 1.1) * 1.5;
    let pot = rgb(196, 116, 80);
    switch (kind) {
      case "PLANT_FERN":
        setFill(g, rgb(96, 146, 88));
        for (let i = 0; i < 7; i++) {
          const angle = (-150 + i * 20) * Math.PI / 180 + sway * 0.02;
          g.save();
          g.translate(x, base - 26);
          g.rotate(angle);
          fillEllipse(g, 0, -5, 38, 10);
          g.restore();
        }
        break;
      case "PLANT_CACTUS":
        setFill(g, rgb(112, 160, 104));
        fillRRect(g, x - 9, base - 70, 18, 50, 18);
        fillRRect(g, x - 22, base - 56, 10, 22, 10);
        fillRRect(g, x - 22, base - 40, 16, 8, 8);
        fillRRect(g, x + 12, base - 62, 10, 22, 10);
        fillRRect(g, x + 6, base - 46, 16, 8, 8);
        fillEllipse(g, x - 5, base - 76, 10, 9, rgb(236, 130, 160));
        pot = rgb(214, 170, 110);
        break;
      case "PLANT_SUNFLOWER": {
        setStroke(g, rgb(96, 146, 88), 2.5, false);
        const heads = [[x - 14 + sway, base - 70], [x + 2 + sway, base - 82], [x + 16 + sway, base - 64]];
        for (const [hx, hy] of heads) line(g, x, base - 26, hx, hy);
        for (const [hx, hy] of heads) {
          setFill(g, rgb(248, 196, 64));
          for (let p = 0; p < 10; p++) {
            const a = p * Math.PI / 5;
            fillEllipse(g, hx + Math.cos(a) * 7 - 4, hy + Math.sin(a) * 7 - 4, 8, 8);
          }
          fillEllipse(g, hx - 5, hy - 5, 10, 10, rgb(120, 80, 44));
        }
        pot = rgb(170, 210, 220, 220);
        break;
      }
      case "PLANT_BLOSSOM": {
        setStroke(g, rgb(120, 84, 60), 3);
        line(g, x, base - 26, x - 4, base - 90);
        line(g, x - 2, base - 60, x - 26, base - 84);
        line(g, x - 3, base - 70, x + 22, base - 96);
        const blooms = [[-4, -92, 14], [-26, -86, 12], [22, -98, 13], [10, -80, 10], [-16, -100, 10], [-30, -72, 9], [28, -84, 9]];
        setFill(g, rgb(244, 180, 200));
        for (const [bx, by, bs] of blooms) fillEllipse(g, x + bx - bs / 2 + sway, base + by - bs / 2, bs, bs);
        setFill(g, rgb(250, 214, 226));
        for (const [bx, by] of blooms) fillEllipse(g, x + bx - 2 + sway, base + by - 2, 4, 4);
        break;
      }
    }
    fillRRect(g, x - 18, base - 28, 36, 8, 6, mix(pot, BLACK, 0.2));
    polyPath(g, [[x - 16, base - 22], [x + 16, base - 22], [x + 12, base], [x - 12, base]], true);
    setFill(g, pot);
    g.fill();
  }
  function worktop(g) {
    gradientRect(g, 0, 366, W, H - 366, 366, rgb(184, 132, 90), H, rgb(160, 110, 74));
    setFill(g, rgb(150, 102, 68, 90));
    for (let y = 420; y < H; y += 64) g.fillRect(0, y, W, 2);
  }

  // src/ui.ts
  var INK4 = rgb(69, 61, 52);
  var SOFT_INK2 = rgb(128, 112, 94);
  var CREAM = rgb(255, 249, 236);
  var PAPER = rgb(255, 252, 245);
  var LINE2 = rgb(226, 210, 184);
  var GREEN2 = rgb(88, 140, 98);
  var ORANGE2 = rgb(220, 146, 70);
  var RED = rgb(198, 90, 76);
  var GOLD = rgb(236, 186, 76);
  var MUTED = rgb(150, 128, 104);
  var WOOD_DARK2 = rgb(86, 60, 42);
  var BOLD_18 = font(18);
  var BOLD_15 = font(15);
  function contains(r, px, py) {
    return px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h;
  }
  var Button = class {
    constructor(x, y, w, h, label, color, action) {
      this.x = x;
      this.y = y;
      this.w = w;
      this.h = h;
      this.label = label;
      this.color = color;
      this.action = action;
      this.enabled = true;
      this.visible = true;
      /** Drawn by its screen rather than by drawButton. */
      this.custom = false;
      this.hover = 0;
    }
    hit(mx, my) {
      return this.visible && this.enabled && contains(this, mx, my);
    }
    /** Eases the hover highlight toward whether the pointer is over it. */
    updateHover(mx, my, dt) {
      const over = this.hit(mx, my) ? 1 : 0;
      this.hover += (over - this.hover) * Math.min(1, dt * 14);
    }
  };
  function drawButton(g, b) {
    if (!b.visible || b.custom) return;
    const lift = b.enabled ? b.hover * 2 : 0;
    const base = b.enabled ? mix(b.color, WHITE, b.hover * 0.12) : rgb(196, 184, 168);
    const arc = Math.min(b.h, 26);
    fillRRect(g, b.x, b.y + 4, b.w, b.h, arc, mix(b.enabled ? b.color : base, BLACK, 0.28));
    fillRRect(g, b.x, b.y - lift, b.w, b.h, arc, base);
    const f = fit(g, b.label, b.h > 46 ? BOLD_18 : BOLD_15, b.w - 20);
    g.textBaseline = "middle";
    centered(g, b.label, b.x + b.w / 2, b.y + b.h / 2 - lift + 1, f, b.enabled ? WHITE : rgb(250, 246, 240));
    g.textBaseline = "alphabetic";
  }

  // src/home.ts
  var PROFILE = { x: 8, y: 4, w: 48, h: 48 };
  var WARDROBE_X = 270;
  var WARDROBE_Y = 172;
  var FURNITURE_LINES = {
    nightstand: ["You set an alarm for the morning shift."],
    coffeetable: ["You put your feet up with a mug of cocoa."],
    bookshelf: ["You read a chapter of a cozy mystery.", "You find a pressed flower in an old book."],
    fridge: ["A midnight snack! Strawberry milk.", "There's leftover cake in here!"],
    stove: ["You cook a little soup. Smells lovely!", "Pancakes for dinner? Why not."],
    counter: ["You wipe the counter until it shines."],
    dining: ["You sit down for a quiet dinner."],
    jars: ["Cookies, tea and sugar, all neatly labelled."],
    bathtub: ["Bubble bath time! So many bubbles.", "A long, warm soak. Bliss."],
    basin: ["Splash! Teeth brushed, face washed."],
    bathmat: ["Soft and fluffy under your feet."],
    towels: ["Warm, fluffy towels. Lovely."],
    desk: ["You jot down tomorrow's recipe ideas.", "You doodle a new latte art design."],
    globe: ["You spin the globe... next holiday: somewhere sunny!"],
    aquarium: ["You sprinkle some fish food. The fish do a happy dance."],
    table: ["You set out a board game for later."],
    monstera: ["You water the monstera. It looks happier already."],
    cactus: ["The cactus needs no water. It's very independent."],
    plantshelf: ["You water the plants on the shelf."],
    rug: ["You wiggle your toes in the rug."],
    striperug: ["You wiggle your toes in the rug."],
    photo: ["A photo from the caf\xE9's opening day. Look how far you've come!"],
    moon: ["The moon print glows softly. Time to wind down."]
  };
  var H2 = font(24, true, true);
  var BOLD_182 = font(18);
  var BOLD_152 = font(15);
  var BOLD_13 = font(13);
  var BOLD_11 = font(11);
  var BODY = font(14, false);
  var SMALL = font(12, false);
  var TINY = font(11, false);
  var BARISTA_SCALE = 1.2;
  var PANEL_Y = 626;
  var FEED_LOVE = 6;
  var PLAY_LOVE = 3;
  var PAT_LOVE = 1;
  var PLAYS_PER_DAY = 3;
  var PATS_PER_DAY = 6;
  var RESTYLE_COST = 100;
  var _Home = class _Home {
    constructor(host) {
      this.host = host;
      this.overlay = "none";
      /** Lamps, lights, the TV and the fire that have been switched off this evening. */
      this.off = /* @__PURE__ */ new Set();
      this.customizer = new Customizer();
      /** Out in the garden instead of a room. */
      this.inGarden = false;
      /** The plot the seed picker is open for. */
      this.seedPlot = 0;
      this.decorating = false;
      this.shelf = "bedroom";
      this.selected = null;
      /** Which slot of the house is on screen. */
      this.slot = 0;
      this.styleChoice = "cottage";
      this.adoptSpecies = "cat";
      this.adoptColor = PET_COLORS[0].id;
      this.adoptName = PET_NAMES[0];
      this.mapPick = { kind: "slot", slot: 0 };
      this.barista = new PetWalker(170);
      this.pet = new PetWalker(110);
      this.petState = "idle";
      this.petTimer = 2;
      this.bowlFull = false;
      this.ball = null;
      this.drag = null;
      this.floats = [];
      /** Watering-can splashes over garden plots. */
      this.drops = [];
      this.note = "";
      this.noteTime = 0;
      this.buttons = [];
      this.feedButton = new Button(510, 710, 170, 46, "Feed   [F]", ORANGE2, () => this.feed());
      this.playButton = new Button(690, 710, 170, 46, "Play ball   [B]", rgb(110, 150, 190), () => this.throwBall());
      this.decorateButton = new Button(510, 650, 170, 46, "Decorate   [D]", rgb(170, 130, 190), () => this.setDecorating(true));
      this.roomsButton = new Button(690, 650, 170, 46, "+ Rooms   [H]", rgb(120, 150, 110), () => this.openMap());
      this.sleepButton = new Button(900, 706, 326, 56, "", GREEN2, () => this.sleep());
      this.adoptOpenButton = new Button(60, 690, 380, 48, "Adopt a pet", ORANGE2, () => this.openAdoption());
      this.houseButton = new Button(930, 10, 150, 36, "House   [H]", rgb(120, 150, 110), () => this.openMap());
      this.gardenButton = new Button(930, 10, 150, 36, "Garden   [G]", rgb(96, 160, 96), () => this.setGarden(true));
      this.insideButton = new Button(510, 650, 170, 46, "Go inside   [G]", rgb(176, 120, 84), () => this.setGarden(false));
      this.waterAllButton = new Button(690, 650, 170, 46, "Water all   [W]", rgb(110, 150, 200), () => this.waterAll());
      this.doneButton = new Button(930, 10, 150, 36, "Done   [D]", GREEN2, () => this.setDecorating(false));
      this.prevButton = new Button(70, 12, 32, 32, "<", rgb(120, 88, 64), () => this.stepRoom(-1));
      this.nextButton = new Button(
        302,
        12,
        32,
        32,
        ">",
        rgb(120, 88, 64),
        () => this.p.rooms().length > 1 ? this.stepRoom(1) : this.openMap()
      );
      this.buttons.push(
        this.feedButton,
        this.playButton,
        this.decorateButton,
        this.roomsButton,
        this.sleepButton,
        this.adoptOpenButton,
        this.houseButton,
        this.gardenButton,
        this.insideButton,
        this.waterAllButton,
        this.doneButton,
        this.prevButton,
        this.nextButton,
        new Button(1090, 10, 174, 36, "Save & quit   [Esc]", MUTED, () => this.host.quitToTitle())
      );
    }
    get p() {
      return this.host.progress;
    }
    get room() {
      const r = this.p.house.rooms[this.slot];
      if (r) return r;
      this.slot = this.p.house.rooms.findIndex((x) => x !== null);
      return this.p.house.rooms[this.slot];
    }
    get bounds() {
      return roomBounds(this.room.level);
    }
    get petMinY() {
      return this.bounds.floorY + 60;
    }
    get petMaxY() {
      return this.bounds.bottom - 14;
    }
    /** Called each time the barista comes home. */
    enter() {
      const p = this.p;
      p.careToday();
      this.overlay = "none";
      this.slot = Math.max(0, p.house.rooms.findIndex((r) => r?.type === "bedroom"));
      this.arrive();
      if (p.house.style === null) {
        this.styleChoice = "cottage";
        this.overlay = "style";
        return;
      }
      if (!p.pet) {
        this.openAdoption();
        return;
      }
      const pet = p.pet;
      if (pet.love >= 30 && p.petGiftDay !== p.day && Math.random() < 0.3 + pet.love / 250) {
        const found = 3 + Math.floor(Math.random() * (pet.love / 6));
        const where = ["under the sofa", "behind the bookshelf", "in the garden", "in your coat pocket", "under the rug"];
        p.coins += found;
        p.petGiftDay = p.day;
        p.save();
        this.say(`${pet.name} found $${found} ${where[Math.floor(Math.random() * where.length)]}!`);
        this.host.audio.play("gift");
        this.floats.push({ x: this.pet.x, y: this.pet.y - 70, age: 0, text: `+$${found}` });
      }
    }
    /** Puts the barista by the door and the pet nearby, in the room on screen. */
    arrive() {
      const b = this.bounds;
      this.decorating = false;
      this.selected = null;
      this.drag = null;
      this.ball = null;
      this.floats = [];
      this.noteTime = 0;
      this.bowlFull = false;
      this.barista.stop();
      this.barista.x = b.left + 90;
      this.barista.y = b.bottom - 40;
      this.barista.walkTo(b.left + 260, b.bottom - 46);
      this.pet.stop();
      this.pet.speed = 110;
      this.pet.x = b.left + 160;
      this.pet.y = b.bottom - 70;
      this.petState = "idle";
      this.petTimer = 1.5;
    }
    goToRoom(slot) {
      if (!this.p.house.rooms[slot] || slot === this.slot) return;
      this.slot = slot;
      this.arrive();
      this.host.audio.play("door");
    }
    stepRoom(dir) {
      const rooms = this.p.house.rooms;
      for (let i = 1; i <= rooms.length; i++) {
        const s = (this.slot + dir * i + rooms.length * 2) % rooms.length;
        if (rooms[s]) {
          this.goToRoom(s);
          return;
        }
      }
    }
    // ===================================================================== actions
    say(message) {
      this.note = message;
      this.noteTime = 3.5;
    }
    nope(message) {
      this.say(message);
      this.host.audio.play("nope");
    }
    placedOf(id) {
      return this.room.placed.find((pl) => pl.item.id === id);
    }
    setDecorating(on) {
      this.decorating = on;
      this.selected = null;
      this.drag = null;
      if (on) {
        const shelves = {
          bedroom: "bedroom",
          living: "living",
          kitchen: "kitchen",
          bathroom: "bathroom",
          study: "fun",
          playroom: "pets"
        };
        this.shelf = shelves[this.room.type];
      } else {
        this.p.save();
      }
    }
    openAdoption() {
      this.overlay = "adopt";
      this.adoptSpecies = SPECIES[Math.floor(Math.random() * SPECIES.length)].id;
      this.adoptColor = PET_COLORS[Math.floor(Math.random() * PET_COLORS.length)].id;
      this.newName();
    }
    newName() {
      let name = this.adoptName;
      while (name === this.adoptName) name = PET_NAMES[Math.floor(Math.random() * PET_NAMES.length)];
      this.adoptName = name;
    }
    adopt() {
      this.p.pet = { species: this.adoptSpecies, color: this.adoptColor, name: this.adoptName, love: 10 };
      this.p.save();
      this.overlay = "none";
      this.host.audio.play("adopt");
      this.say(`Welcome home, ${this.adoptName}!`);
      this.pet.x = this.bounds.left + 150;
      this.pet.y = this.bounds.bottom - 60;
      this.setPet("happy", 1.4);
      this.hearts(this.pet.x, this.pet.y - 70, 3);
    }
    /** Picks the house style: free the first time, a small fee to repaint later. */
    chooseStyle() {
      const p = this.p;
      const first = p.house.style === null;
      if (!first) {
        if (this.styleChoice === p.house.style) {
          this.overlay = "map";
          return;
        }
        if (p.coins < RESTYLE_COST) {
          this.nope(`Repainting costs $${RESTYLE_COST}.`);
          return;
        }
        p.coins -= RESTYLE_COST;
        this.host.audio.play("buy");
      } else {
        this.host.audio.play("adopt");
      }
      p.house.style = this.styleChoice;
      p.save();
      this.say(first ? `Welcome to your ${styleById(this.styleChoice).title.toLowerCase()}!` : "Fresh paint everywhere!");
      if (first && !p.pet) this.openAdoption();
      else this.overlay = first ? "none" : "map";
    }
    love(amount) {
      const pet = this.p.pet;
      pet.love = Math.min(100, pet.love + amount);
    }
    hearts(x, y, n) {
      for (let i = 0; i < n; i++) this.floats.push({ x: x + (i - (n - 1) / 2) * 16, y: y - i * 6, age: -i * 0.12 });
    }
    feed() {
      const p = this.p;
      if (!p.pet) return;
      const bowl2 = this.placedOf("bowl");
      if (!bowl2) {
        const where = p.rooms().find((r) => r.placed.some((pl) => pl.item.id === "bowl"));
        this.nope(where ? `The food bowl is in the ${roomTitle(where.type).toLowerCase()}.` : "Put a food bowl down first: Decorate, then Pets.");
        return;
      }
      if (p.petFedDay === p.day) {
        this.nope(`${p.pet.name} has already had dinner tonight.`);
        return;
      }
      this.ball = null;
      this.pet.speed = 110;
      this.bowlFull = true;
      p.petFedDay = p.day;
      p.save();
      this.host.audio.play("pop");
      this.say(`Dinner time, ${p.pet.name}!`);
      this.petState = "walk";
      const side = this.pet.x < bowl2.x ? -1 : 1;
      this.pet.walkTo(bowl2.x + side * 34, Math.max(this.petMinY, bowl2.y + 2), () => {
        this.pet.facing = -side;
        this.setPet("eat", 2.8);
      });
    }
    throwBall() {
      if (!this.p.pet || this.ball) return;
      const b = this.bounds;
      const dir = this.barista.x > (b.left + b.right) / 2 ? -1 : 1;
      const toX = Math.max(b.left + 60, Math.min(b.right - 60, this.barista.x + dir * (200 + Math.random() * 260)));
      const toY = this.petMinY + Math.random() * (this.petMaxY - this.petMinY);
      const fromX = this.barista.x + 24;
      const fromY = this.barista.y - 70;
      this.ball = { fromX, fromY, x: fromX, y: fromY, toX, toY, age: 0, state: "flying" };
      this.host.audio.play("toss");
      this.petState = "chase";
      this.pet.speed = 200;
      this.pet.walkTo(toX, toY, () => this.grabBall());
    }
    grabBall() {
      const ball = this.ball;
      if (!ball) return;
      if (ball.state === "flying") {
        this.petState = "chase";
        return;
      }
      ball.state = "carried";
      this.host.audio.play("squeak");
      this.petState = "fetch";
      const side = this.pet.x < this.barista.x ? -1 : 1;
      this.pet.walkTo(this.barista.x + side * 56, Math.max(this.petMinY, this.barista.y - 4), () => this.dropBall());
    }
    dropBall() {
      const p = this.p;
      this.ball = null;
      this.pet.facing = this.barista.x > this.pet.x ? 1 : -1;
      p.careToday();
      if (p.petPlays < PLAYS_PER_DAY) {
        p.petPlays++;
        this.love(PLAY_LOVE);
        p.save();
      }
      this.hearts(this.pet.x, this.pet.y - 70, 2);
      this.host.audio.play("pat");
      this.setPet("happy", 1.2);
    }
    patPet() {
      const p = this.p;
      if (!p.pet || this.petState === "chase" || this.petState === "fetch") return;
      p.careToday();
      if (p.petPats < PATS_PER_DAY) {
        p.petPats++;
        this.love(PAT_LOVE);
        p.save();
      }
      this.host.audio.play("pat");
      this.hearts(this.pet.x, this.pet.y - 72, 1);
      this.pet.stop();
      this.setPet(this.petState === "eat" ? "eat" : "happy", this.petState === "eat" ? this.petTimer : 1.1);
    }
    sleep() {
      for (const plot of this.p.garden) {
        if (plot.crop && !isReady(plot) && plot.watered === this.p.day) plot.grown++;
      }
      this.p.save();
      this.host.audio.play("sleep");
      this.host.goToWork();
    }
    setPet(state, seconds) {
      this.petState = state;
      this.petTimer = seconds;
      this.pet.speed = 110;
    }
    // ----------------------------------------------------------- furniture
    pressCard(f) {
      const p = this.p;
      if (p.stored(f.id) <= 0) {
        if (p.coins < f.cost) {
          this.nope(`You need $${f.cost} for the ${f.title.toLowerCase()}.`);
          return;
        }
        p.coins -= f.cost;
        p.furniture.set(f.id, p.ownedCount(f.id) + 1);
        this.host.audio.play("buy");
        this.say(`Bought the ${f.title.toLowerCase()}! Drag it where you like.`);
      } else {
        this.host.audio.play("place");
      }
      const b = this.bounds;
      const spot = f.spot === "wall" ? { x: b.left + 160, y: 200 } : { x: (b.left + b.right) / 2, y: 520 };
      const piece = { item: f, x: spot.x, y: spot.y, flip: false };
      clampPlacement(piece, b);
      this.room.placed.push(piece);
      this.selected = piece;
      p.save();
    }
    putAway(piece) {
      this.room.placed = this.room.placed.filter((pl) => pl !== piece);
      if (piece.item.id === "bowl") this.bowlFull = false;
      this.selected = null;
      this.host.audio.play("pop");
      this.say(`${piece.item.title} put away. It's still yours to place again.`);
      this.p.save();
    }
    flip(piece) {
      piece.flip = !piece.flip;
      this.host.audio.play("click");
      this.p.save();
    }
    // ----------------------------------------------------------- the house
    openMap() {
      this.overlay = "map";
      this.decorating = false;
      this.selected = null;
      this.mapPick = { kind: "slot", slot: this.slot };
    }
    buildRoom(slot, type) {
      const p = this.p;
      const info = ROOM_TYPES.find((r) => r.id === type);
      if (p.house.rooms[slot] || p.hasRoom(type)) return;
      if (p.coins < info.cost) {
        this.nope(`You need $${info.cost} for the ${info.title.toLowerCase()}.`);
        return;
      }
      p.coins -= info.cost;
      p.house.rooms[slot] = { type, level: 1, placed: [] };
      p.save();
      this.host.audio.play("buy");
      this.say(`The ${info.title.toLowerCase()} is ready! Go and furnish it.`);
    }
    buildFloor() {
      const p = this.p;
      if (p.house.floors >= MAX_FLOORS) return;
      const cost = FLOOR_COSTS[p.house.floors];
      if (p.coins < cost) {
        this.nope(`You need $${cost} to build the ${FLOOR_NAMES[p.house.floors].toLowerCase()}.`);
        return;
      }
      p.coins -= cost;
      p.house.floors++;
      for (let i = 0; i < SLOTS_PER_FLOOR; i++) p.house.rooms.push(null);
      p.save();
      this.host.audio.play("buy");
      this.say(`The ${FLOOR_NAMES[p.house.floors - 1].toLowerCase()} is built! Add some rooms.`);
      this.mapPick = { kind: "slot", slot: (p.house.floors - 1) * SLOTS_PER_FLOOR };
    }
    expand(room) {
      const p = this.p;
      if (room.level >= 3) return;
      const cost = EXPAND_COSTS[room.level];
      if (p.coins < cost) {
        this.nope(`You need $${cost} to expand the ${roomTitle(room.type).toLowerCase()}.`);
        return;
      }
      p.coins -= cost;
      room.level++;
      p.save();
      this.host.audio.play("buy");
      this.say(`The ${roomTitle(room.type).toLowerCase()} is now ${LEVEL_NAMES[room.level - 1].toLowerCase()}!`);
    }
    // ===================================================================== layout
    shelfTab(i) {
      return { x: 46 + i * 148, y: 634, w: 140, h: 26 };
    }
    cardRect(i) {
      return { x: 46 + i * 116, y: 666, w: 108, h: 116 };
    }
    shelfItems() {
      return FURNITURE.filter((f) => f.shelf === this.shelf);
    }
    toolbar(piece) {
      const b = placedBounds(piece);
      let y = b.y - 34;
      if (y < 64) y = b.y + b.h + 8;
      const cx = Math.max(110, Math.min(W - 110, piece.x));
      return { flip: { x: cx - 92, y, w: 80, h: 28 }, away: { x: cx - 6, y, w: 98, h: 28 } };
    }
    drawOrder() {
      const rank = { wall: 0, rug: 1, floor: 2 };
      return [...this.room.placed].sort((a, b) => rank[a.item.spot] - rank[b.item.spot] || (a.item.spot === "floor" ? a.y - b.y : 0));
    }
    pieceAt(x, y) {
      const order = this.drawOrder();
      for (let i = order.length - 1; i >= 0; i--) {
        if (contains(placedBounds(order[i]), x, y)) return order[i];
      }
      return null;
    }
    petHit(x, y) {
      return this.p.pet !== null && Math.abs(x - this.pet.x) < 36 && y > this.pet.y - 70 && y < this.pet.y + 6;
    }
    doorRect() {
      const b = this.bounds;
      return { x: b.left + 36, y: 160, w: 104, h: b.floorY - 160 };
    }
    refreshButtons() {
      const p = this.p;
      const pet = p.pet;
      const care = !this.decorating;
      const inside2 = care && !this.inGarden;
      this.feedButton.visible = inside2 && pet !== null;
      this.playButton.visible = inside2 && pet !== null;
      this.decorateButton.visible = inside2;
      this.roomsButton.visible = inside2;
      this.sleepButton.visible = care;
      this.adoptOpenButton.visible = inside2 && pet === null;
      this.doneButton.visible = this.decorating;
      this.houseButton.visible = false;
      this.gardenButton.visible = inside2;
      this.insideButton.visible = this.inGarden;
      this.waterAllButton.visible = this.inGarden;
      this.waterAllButton.enabled = p.garden.some((pl) => pl.crop !== null && !isReady(pl) && pl.watered !== p.day);
      const several = p.rooms().length > 1 && !this.inGarden;
      this.prevButton.visible = several;
      this.nextButton.visible = !this.decorating && !this.inGarden || several;
      this.nextButton.label = several ? ">" : "+";
      this.sleepButton.label = `Sleep  \xB7  off to Day ${p.day}   [Enter]`;
      this.feedButton.enabled = pet !== null && p.petFedDay !== p.day;
      this.feedButton.label = this.feedButton.enabled ? "Feed   [F]" : "Fed  \u2713";
      this.playButton.enabled = this.ball === null;
    }
    // ===================================================================== overlays' buttons
    overlayActions() {
      const out = [];
      const add = (x, y, w, h, label, color, run, enabled = true) => {
        const button = new Button(x, y, w, h, label, color, run);
        button.enabled = enabled;
        button.hover = button.hit(this.host.mouseX, this.host.mouseY) ? 1 : 0;
        out.push({ button, run });
      };
      const p = this.p;
      switch (this.overlay) {
        case "style": {
          if (p.house.style === null) {
            add(490, 586, 300, 52, "Move in   [Enter]", GREEN2, () => this.chooseStyle());
          } else {
            const same = this.styleChoice === p.house.style;
            add(
              430,
              586,
              260,
              52,
              same ? "Keep this style" : `Repaint  \xB7  $${RESTYLE_COST}`,
              GREEN2,
              () => this.chooseStyle(),
              same || p.coins >= RESTYLE_COST
            );
            add(710, 586, 140, 52, "Back", MUTED, () => {
              this.overlay = "map";
            });
          }
          break;
        }
        case "adopt":
          add(470, 566, 200, 50, "Adopt   [Enter]", GREEN2, () => this.adopt());
          add(690, 566, 120, 50, "Not now", MUTED, () => {
            this.overlay = "none";
          });
          add(760, 482, 132, 34, "New name", MUTED, () => this.newName());
          break;
        case "map": {
          const x = 830, w = 270;
          const pick3 = this.mapPick;
          if (pick3.kind === "floor") {
            const cost = FLOOR_COSTS[p.house.floors];
            add(x, 300, w, 50, `Build it  \xB7  $${cost}`, ORANGE2, () => this.buildFloor(), p.coins >= cost);
          } else {
            const room = p.house.rooms[pick3.slot];
            if (room) {
              const here = pick3.slot === this.slot;
              add(x, 280, w, 50, here ? "You're here  \xB7  close map" : "Go to this room   [Enter]", GREEN2, () => {
                this.goToRoom(pick3.slot);
                this.overlay = "none";
              });
              if (room.level < 3) {
                const cost = EXPAND_COSTS[room.level];
                add(x, 342, w, 46, `Expand to ${LEVEL_NAMES[room.level]}  \xB7  $${cost}`, ORANGE2, () => this.expand(room), p.coins >= cost);
              }
            } else {
              ROOM_TYPES.filter((t) => !p.hasRoom(t.id)).forEach((t, i) => {
                add(x, 250 + i * 50, w, 42, `${t.title}  \xB7  $${t.cost}`, ORANGE2, () => this.buildRoom(pick3.slot, t.id), p.coins >= t.cost);
              });
            }
          }
          add(x, 616, 130, 44, "Repaint", rgb(170, 130, 190), () => {
            this.styleChoice = p.house.style ?? "cottage";
            this.overlay = "style";
          });
          add(x + 140, 616, 130, 44, "Close   [Esc]", MUTED, () => {
            this.overlay = "none";
          });
          break;
        }
        case "sleep":
          add(452, 452, 200, 52, "Sleep   [Enter]", GREEN2, () => {
            this.overlay = "none";
            this.sleep();
          });
          add(668, 452, 160, 52, "Not yet", MUTED, () => {
            this.overlay = "none";
          });
          break;
        case "wardrobe":
          add(540, 544, 200, 48, "Done   [Esc]", GREEN2, () => this.closeWardrobe());
          break;
        case "seeds":
          add(560, 540, 160, 46, "Close   [Esc]", MUTED, () => {
            this.overlay = "none";
          });
          break;
        case "none":
          break;
      }
      return out;
    }
    // ===================================================================== input
    press(x, y) {
      if (this.overlay !== "none") {
        for (const a of this.overlayActions()) {
          if (a.button.hit(x, y)) {
            this.host.audio.play("click");
            a.run();
            return;
          }
        }
        this.pressOverlay(x, y);
        return;
      }
      this.refreshButtons();
      for (const b2 of this.buttons) {
        if (b2.hit(x, y)) {
          this.host.audio.play("click");
          b2.action();
          return;
        }
      }
      if (this.decorating) {
        this.pressDecorating(x, y);
        return;
      }
      if (this.petHit(x, y)) {
        this.patPet();
        return;
      }
      if (contains(PROFILE, x, y)) {
        this.host.audio.play("click");
        this.openWardrobe();
        return;
      }
      if (this.inGarden) {
        for (let i = 0; i < PLOTS; i++) {
          if (contains(this.plotRect(i), x, y)) this.pressPlot(i);
        }
        return;
      }
      if (contains(this.doorRect(), x, y)) {
        this.host.audio.play("click");
        this.openMap();
        return;
      }
      const piece = y < PANEL_Y ? this.pieceAt(x, y) : null;
      if (piece) {
        this.interact(piece);
        return;
      }
      const b = this.bounds;
      if (y > b.floorY + 30 && y < b.bottom && x > b.left && x < b.right) {
        this.barista.walkTo(Math.max(b.left + 40, Math.min(b.right - 40, x)), Math.max(b.floorY + 70, Math.min(b.bottom - 10, y + 40)));
      }
    }
    pressOverlay(x, y) {
      switch (this.overlay) {
        case "seeds": {
          this.seasonCrops().forEach((c, i) => {
            if (contains(this.seedRect(i), x, y)) this.plant(c);
          });
          return;
        }
        case "wardrobe": {
          const result = this.customizer.press(x, y, WARDROBE_X, WARDROBE_Y, this.p);
          if (result) {
            this.host.audio.play(result.sound);
            if (result.note) this.say(result.note);
          }
          return;
        }
        case "style":
          STYLES.forEach((s, i) => {
            if (contains(this.styleRect(i), x, y)) {
              this.styleChoice = s.id;
              this.host.audio.play("click");
            }
          });
          break;
        case "adopt":
          SPECIES.forEach((s, i) => {
            if (contains(this.speciesRect(i), x, y)) {
              this.adoptSpecies = s.id;
              this.host.audio.play("pat");
            }
          });
          PET_COLORS.forEach((c, i) => {
            if (contains(this.colorRect(i), x, y)) {
              this.adoptColor = c.id;
              this.host.audio.play("click");
            }
          });
          break;
        case "map": {
          const floors = this.p.house.floors;
          for (let s = 0; s < floors * SLOTS_PER_FLOOR; s++) {
            if (contains(this.cellRect(s), x, y)) {
              this.mapPick = { kind: "slot", slot: s };
              this.host.audio.play("click");
              return;
            }
          }
          if (floors < MAX_FLOORS && contains(this.ghostFloorRect(), x, y)) {
            this.mapPick = { kind: "floor" };
            this.host.audio.play("click");
          }
          break;
        }
        case "none":
          break;
      }
    }
    pressDecorating(x, y) {
      if (this.selected) {
        const bar = this.toolbar(this.selected);
        if (contains(bar.flip, x, y)) {
          this.flip(this.selected);
          return;
        }
        if (contains(bar.away, x, y)) {
          this.putAway(this.selected);
          return;
        }
      }
      if (y >= PANEL_Y) {
        SHELVES.forEach((s, i) => {
          if (contains(this.shelfTab(i), x, y)) {
            this.shelf = s.id;
            this.selected = null;
            this.host.audio.play("click");
          }
        });
        this.shelfItems().forEach((f, i) => {
          if (contains(this.cardRect(i), x, y)) this.pressCard(f);
        });
        return;
      }
      const piece = this.pieceAt(x, y);
      this.selected = piece;
      if (piece) {
        this.drag = { placed: piece, dx: x - piece.x, dy: y - piece.y, moved: false };
        this.host.audio.play("pop");
      }
    }
    release() {
      if (this.drag) {
        if (this.drag.moved) this.host.audio.play("place");
        this.drag = null;
        this.p.save();
      }
    }
    key(key) {
      const k = key.length === 1 ? key.toLowerCase() : key;
      const enter = k === "Enter" || k === " ";
      switch (this.overlay) {
        case "style":
          if (enter) this.chooseStyle();
          else if (k === "Escape" && this.p.house.style !== null) this.overlay = "map";
          else return false;
          return true;
        case "adopt":
          if (enter) this.adopt();
          else if (k === "Escape") this.overlay = "none";
          else return false;
          return true;
        case "map": {
          if (k === "Escape" || k === "h") {
            this.overlay = "none";
            return true;
          }
          const pick3 = this.mapPick;
          if (enter && pick3.kind === "slot" && this.p.house.rooms[pick3.slot]) {
            this.goToRoom(pick3.slot);
            this.overlay = "none";
            return true;
          }
          return false;
        }
        case "sleep":
          if (enter) {
            this.overlay = "none";
            this.sleep();
          } else if (k === "Escape") this.overlay = "none";
          else return false;
          return true;
        case "wardrobe":
          if (k === "Escape" || k === "Enter") this.closeWardrobe();
          else return false;
          return true;
        case "seeds":
          if (k === "Escape") this.overlay = "none";
          else return false;
          return true;
        case "none":
          break;
      }
      if (this.decorating) {
        if (k === "d" || k === "Escape" || k === "Enter") {
          this.setDecorating(false);
          return true;
        }
        if (this.selected && (k === "Backspace" || k === "Delete")) {
          this.putAway(this.selected);
          return true;
        }
        if (this.selected && k === "r") {
          this.flip(this.selected);
          return true;
        }
        return false;
      }
      switch (k) {
        case "Enter":
        case " ":
          this.sleep();
          return true;
        case "Escape":
          this.host.quitToTitle();
          return true;
        case "d":
          this.setDecorating(true);
          return true;
        case "f":
          this.feed();
          return true;
        case "b":
          this.throwBall();
          return true;
        case "h":
          this.setGarden(false);
          this.openMap();
          return true;
        case "g":
          this.setGarden(!this.inGarden);
          return true;
        case "w":
          if (!this.inGarden) return false;
          this.waterAll();
          return true;
        case "ArrowLeft":
          this.stepRoom(-1);
          return true;
        case "ArrowRight":
          this.stepRoom(1);
          return true;
      }
      return false;
    }
    wantsHand() {
      const mx = this.host.mouseX, my = this.host.mouseY;
      if (this.overlay !== "none") {
        if (this.overlayActions().some((a) => a.button.hit(mx, my))) return true;
        switch (this.overlay) {
          case "style":
            return STYLES.some((_, i) => contains(this.styleRect(i), mx, my));
          case "adopt":
            return SPECIES.some((_, i) => contains(this.speciesRect(i), mx, my)) || PET_COLORS.some((_, i) => contains(this.colorRect(i), mx, my));
          case "wardrobe":
            return this.customizer.wantsHand(mx, my, WARDROBE_X, WARDROBE_Y);
          case "seeds":
            return this.seasonCrops().some((_, i) => contains(this.seedRect(i), mx, my));
          case "sleep":
            return false;
          case "map": {
            const n = this.p.house.floors * SLOTS_PER_FLOOR;
            for (let s = 0; s < n; s++) if (contains(this.cellRect(s), mx, my)) return true;
            return this.p.house.floors < MAX_FLOORS && contains(this.ghostFloorRect(), mx, my);
          }
        }
      }
      this.refreshButtons();
      if (this.buttons.some((b) => b.hit(mx, my))) return true;
      if (this.decorating) {
        if (this.selected) {
          const bar = this.toolbar(this.selected);
          if (contains(bar.flip, mx, my) || contains(bar.away, mx, my)) return true;
        }
        return this.pieceAt(mx, my) !== null || this.shelfItems().some((_, i) => contains(this.cardRect(i), mx, my)) || SHELVES.some((_, i) => contains(this.shelfTab(i), mx, my));
      }
      if (contains(PROFILE, mx, my)) return true;
      if (this.inGarden) {
        for (let i = 0; i < PLOTS; i++) if (contains(this.plotRect(i), mx, my)) return true;
        return false;
      }
      if (this.petHit(mx, my) || contains(this.doorRect(), mx, my)) return true;
      return my < PANEL_Y && this.pieceAt(mx, my) !== null;
    }
    // ===================================================================== update
    update(dt) {
      const mx = this.host.mouseX, my = this.host.mouseY;
      this.refreshButtons();
      for (const b of this.buttons) b.updateHover(mx, my, dt);
      this.noteTime -= dt;
      for (const f of this.floats) f.age += dt;
      this.floats = this.floats.filter((f) => f.age < 1.4);
      for (const d of this.drops) d.age += dt;
      this.drops = this.drops.filter((d) => d.age < 1);
      if (this.drag && mx >= 0) {
        const d = this.drag;
        const nx = mx - d.dx;
        const ny = my - d.dy;
        if (Math.abs(nx - d.placed.x) + Math.abs(ny - d.placed.y) > 1) d.moved = true;
        d.placed.x = nx;
        d.placed.y = ny;
        clampPlacement(d.placed, this.bounds);
      }
      this.barista.update(dt);
      if (this.ball) {
        const ball = this.ball;
        ball.age += dt;
        if (ball.state === "flying") {
          const t = Math.min(1, ball.age / 0.8);
          ball.x = ball.fromX + (ball.toX - ball.fromX) * t;
          ball.y = ball.fromY + (ball.toY - ball.fromY) * t - Math.sin(Math.PI * t) * 140;
          if (t >= 1) {
            ball.state = "resting";
            ball.age = 0;
            this.host.audio.play("place");
            if (!this.pet.walking && this.petState === "chase") this.grabBall();
          }
        } else if (ball.state === "carried") {
          ball.x = this.pet.x + this.pet.facing * 30;
          ball.y = this.pet.y - 22;
        }
      }
      if (this.p.pet && this.overlay !== "adopt") this.updatePet(dt);
    }
    updatePet(dt) {
      this.pet.update(dt);
      this.petTimer -= dt;
      switch (this.petState) {
        case "walk":
          if (!this.pet.walking) this.setPet("idle", 2 + Math.random() * 3);
          break;
        case "eat":
          if (Math.floor((this.petTimer + dt) / 0.6) !== Math.floor(this.petTimer / 0.6)) this.host.audio.play("munch");
          if (this.petTimer <= 0) {
            this.bowlFull = false;
            this.love(FEED_LOVE);
            this.p.save();
            this.hearts(this.pet.x, this.pet.y - 70, 3);
            this.setPet("happy", 1.2);
          }
          break;
        case "happy":
          if (this.petTimer <= 0) this.setPet("idle", 2 + Math.random() * 2);
          break;
        case "sleep":
          if (this.petTimer <= 0) this.setPet("idle", 1.5);
          break;
        case "chase":
        case "fetch":
          break;
        case "idle":
          if (this.petTimer <= 0) this.choosePetActivity();
          break;
      }
    }
    choosePetActivity() {
      const roll = Math.random();
      const b = this.bounds;
      const bed2 = this.placedOf("petbed") ?? this.placedOf("rug") ?? this.placedOf("striperug") ?? this.placedOf("bathmat");
      if (roll < 0.2 && bed2) {
        const y = bed2.item.spot === "rug" ? bed2.y + 4 : bed2.y + 1;
        this.petState = "walk";
        this.pet.walkTo(bed2.x, Math.max(this.petMinY, Math.min(this.petMaxY + 10, y)), () => this.setPet("sleep", 8 + Math.random() * 6));
      } else if (roll < 0.4) {
        this.petState = "walk";
        const side = this.pet.x < this.barista.x ? -1 : 1;
        this.pet.walkTo(this.barista.x + side * 60, Math.max(this.petMinY, this.barista.y - 6), () => {
          this.pet.facing = -side;
          this.setPet("idle", 3);
        });
      } else if (roll < 0.85) {
        this.petState = "walk";
        this.pet.walkTo(b.left + 60 + Math.random() * (b.right - b.left - 120), this.petMinY + Math.random() * (this.petMaxY - this.petMinY));
      } else {
        this.setPet("idle", 3);
      }
    }
    // ===================================================================== drawing
    draw(g) {
      const t = this.host.time;
      this.refreshButtons();
      if (this.inGarden) this.drawGarden(g, t);
      else this.drawRoom(g, t);
      this.drawTopBar(g);
      this.drawPanel(g, t);
      for (const b of this.buttons) drawButton(g, b);
      switch (this.overlay) {
        case "style":
          this.drawStyleChooser(g, t);
          break;
        case "adopt":
          this.drawAdoption(g, t);
          break;
        case "map":
          this.drawMap(g);
          break;
        case "sleep":
          this.drawSleepPrompt(g);
          break;
        case "wardrobe":
          this.drawWardrobe(g, t);
          break;
        case "seeds":
          this.drawSeeds(g, t);
          break;
        case "none":
          break;
      }
      if (this.overlay !== "none") for (const a of this.overlayActions()) drawButton(g, a.button);
      this.drawNote(g);
    }
    drawRoom(g, t) {
      const room = this.room;
      drawRoomShell(g, this.p.house.style ?? "cottage", room.type, this.bounds, t, seasonOf(this.p.day).id);
      this.drawDoor(g, room.type === "bedroom");
      const order = this.drawOrder();
      for (const pl of order) {
        if (pl.item.spot !== "floor") this.drawPiece(g, pl, t);
      }
      const things = order.filter((pl) => pl.item.spot === "floor").map((pl) => ({ y: pl.y, draw: () => this.drawPiece(g, pl, t) }));
      const look2 = resolve(this.p.barista);
      const bob = this.barista.walking ? Math.abs(Math.sin(this.barista.phase * 9)) * 3 : 0;
      things.push({
        y: this.barista.y,
        draw: () => {
          fillEllipse(g, this.barista.x - 34, this.barista.y - 6, 68, 12, rgb(60, 40, 28, 50));
          drawCharacter(g, this.barista.x, this.barista.y - FEET_Y * BARISTA_SCALE - bob, BARISTA_SCALE, look2, {
            time: t,
            seed: 5,
            walk: this.barista.walking ? this.barista.phase * 9 : void 0,
            mood: this.petState === "happy" ? "delighted" : "normal"
          });
        }
      });
      const pet = this.p.pet;
      if (pet && this.overlay !== "adopt") things.push({ y: this.pet.y + 0.5, draw: () => this.drawThePet(g, pet, t) });
      things.sort((a, c) => a.y - c.y);
      for (const thing of things) thing.draw();
      if (this.ball && this.ball.state !== "carried") {
        const ball = this.ball;
        if (ball.state === "flying") fillEllipse(g, ball.x - 8, ball.toY - 4, 16, 6, rgb(60, 40, 28, 40));
        this.drawBall(g, ball.x, ball.y - 8);
      }
      for (const f of this.floats) {
        if (f.age < 0) continue;
        const a = 1 - f.age / 1.4;
        if (f.text) centered(g, f.text, f.x, f.y - f.age * 40, BOLD_182, alpha(GREEN2, a));
        else heart(g, f.x, f.y - f.age * 40, 20, alpha(rgb(236, 110, 130), a));
      }
      if (this.decorating && this.selected) this.drawSelection(g, this.selected);
      if (!this.decorating && this.overlay === "none" && this.host.mouseY < PANEL_Y && !this.petHit(this.host.mouseX, this.host.mouseY)) {
        const hovered = this.pieceAt(this.host.mouseX, this.host.mouseY);
        if (hovered) this.drawActionTag(g, hovered);
      }
    }
    /** A little tag above the piece under the mouse, saying what clicking it does. */
    drawActionTag(g, piece) {
      const label = this.actionLabel(piece);
      const r = placedBounds(piece);
      const w = textWidth(g, label, BOLD_13) + 24;
      const x = Math.max(this.bounds.left + 4, Math.min(this.bounds.right - w - 4, piece.x - w / 2));
      const y = Math.max(62, r.y - 34);
      fillRRect(g, x, y + 2, w, 26, 26, rgb(40, 28, 20, 60));
      fillRRect(g, x, y, w, 26, 26, rgb(255, 250, 240));
      centered(g, label, x + w / 2, y + 18, BOLD_13, INK4);
    }
    drawPiece(g, pl, t) {
      const full = pl.item.id === "bowl" ? this.bowlFull : pl.item.id === "record" ? this.host.audio.musicOn : !this.off.has(pl);
      drawPlaced(g, pl, t, full);
      if (this.decorating && !this.drag) {
        const hover = this.pieceAt(this.host.mouseX, this.host.mouseY) === pl && this.host.mouseY < PANEL_Y;
        if (hover && this.selected !== pl) {
          const r = placedBounds(pl);
          setStroke(g, rgb(255, 255, 255, 200), 2, false);
          g.setLineDash([6, 5]);
          strokeRRect(g, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 14);
          g.setLineDash([]);
        }
      }
    }
    drawThePet(g, pet, t) {
      let pose;
      switch (this.petState) {
        case "sleep":
          pose = "sleep";
          break;
        case "eat":
          pose = "eat";
          break;
        case "happy":
          pose = "happy";
          break;
        default:
          pose = this.pet.walking ? "walk" : "sit";
      }
      drawPet(g, this.pet.x, this.pet.y, 1.15, pet, pose, this.pet.facing, t, this.pet.phase);
      if (this.ball?.state === "carried") this.drawBall(g, this.ball.x, this.ball.y);
      if (!this.decorating && this.overlay === "none" && this.petHit(this.host.mouseX, this.host.mouseY) && pose !== "sleep") {
        centered(g, pet.name, this.pet.x, this.pet.y - 88, BOLD_13, INK4);
      }
    }
    drawBall(g, x, y) {
      fillEllipse(g, x - 8, y - 8, 16, 16, rgb(236, 96, 96));
      setStroke(g, WHITE, 2.4);
      g.beginPath();
      g.arc(x, y, 8, -0.6, 0.6);
      g.stroke();
      g.beginPath();
      g.arc(x, y, 8, Math.PI - 0.6, Math.PI + 0.6);
      g.stroke();
    }
    drawDoor(g, coatHook) {
      const { x, y, w, h } = this.doorRect();
      const over = !this.decorating && this.overlay === "none" && contains(this.doorRect(), this.host.mouseX, this.host.mouseY);
      fillRRect(g, x - 8, y - 8, w + 16, h + 8, 14, rgb(214, 180, 146));
      fillRRect(g, x, y, w, h, 10, over ? rgb(190, 134, 96) : rgb(176, 120, 84));
      fillRRect(g, x + 14, y + 16, w - 28, 70, 10, rgb(160, 106, 74));
      fillRRect(g, x + 14, y + 100, w - 28, h - 120, 10, rgb(160, 106, 74));
      fillEllipse(g, x + w - 22, y + h / 2, 10, 10, rgb(236, 196, 110));
      if (over) {
        fillRRect(g, x + w / 2 - 50, y - 34, 100, 24, 24, rgb(60, 40, 28, 190));
        centered(g, "House map", x + w / 2, y - 17, BOLD_13, WHITE);
      }
      if (coatHook) {
        fillRect(g, x + w + 22, y + 20, 30, 6, WOOD_DARK2);
        g.beginPath();
        g.moveTo(x + w + 26, y + 26);
        g.lineTo(x + w + 48, y + 26);
        g.lineTo(x + w + 52, y + 80);
        g.lineTo(x + w + 22, y + 80);
        g.closePath();
        setFill(g, resolve(this.p.barista).topColor);
        g.fill();
        fillRRect(g, x + w + 28, y + 34, 18, 40, 6, rgb(252, 248, 240));
      }
    }
    drawSelection(g, piece) {
      const r0 = placedBounds(piece);
      setStroke(g, GREEN2, 3, false);
      g.setLineDash([8, 6]);
      strokeRRect(g, r0.x - 6, r0.y - 6, r0.w + 12, r0.h + 12, 16);
      g.setLineDash([]);
      const bar = this.toolbar(piece);
      const mx = this.host.mouseX, my = this.host.mouseY;
      for (const [r, label, color] of [[bar.flip, "Flip  R", rgb(110, 150, 190)], [bar.away, "Put away", RED]]) {
        const over = contains(r, mx, my);
        fillRRect(g, r.x, r.y + 3, r.w, r.h, r.h, mix(color, BLACK, 0.28));
        fillRRect(g, r.x, r.y - (over ? 1 : 0), r.w, r.h, r.h, over ? mix(color, WHITE, 0.15) : color);
        centered(g, label, r.x + r.w / 2, r.y + 19 - (over ? 1 : 0), BOLD_13, WHITE);
      }
    }
    drawTopBar(g) {
      const p = this.p;
      fillRect(g, 0, 0, W, 56, WOOD_DARK2);
      fillRect(g, 0, 52, W, 4, rgb(110, 78, 54));
      const overProfile = this.overlay === "none" && !this.decorating && contains(PROFILE, this.host.mouseX, this.host.mouseY);
      drawPortrait(g, 32, 28, 22, resolve(p.barista), {
        time: this.host.time,
        seed: 5,
        ring: overProfile ? GREEN2 : rgb(236, 214, 180),
        bg: rgb(250, 240, 222),
        mood: overProfile ? "delighted" : "normal"
      });
      if (this.inGarden) {
        const season = seasonOf(p.day);
        centered(g, "Garden", 202, 30, H2, CREAM);
        centered(g, `${season.title}  \xB7  day ${dayOfSeason(p.day)} of 7`, 202, 47, SMALL, rgb(226, 204, 170));
      } else {
        const room = this.room;
        const title = roomTitle(room.type);
        const floor = FLOOR_NAMES[Math.floor(this.slot / SLOTS_PER_FLOOR)];
        centered(g, title, 202, 30, fit(g, title, H2, 186), CREAM);
        centered(g, `${floor}  \xB7  ${LEVEL_NAMES[room.level - 1]}`, 202, 47, SMALL, rgb(226, 204, 170));
      }
      coin(g, 390, 28, 12);
      text(g, `$${p.coins}`, 408, 36, BOLD_182, CREAM);
      const comfort = p.comfort();
      heart(g, 520, 28, 18, rgb(236, 130, 140));
      text(g, `Comfort ${comfort}`, 536, 34, BOLD_152, CREAM);
      text(g, `tips +${comfort}% tomorrow`, 650, 33, SMALL, rgb(226, 204, 170));
      text(g, `Evening before Day ${p.day}`, 790, 33, SMALL, rgb(226, 204, 170));
    }
    drawPanel(g, t) {
      card(g, 30, PANEL_Y, 1220, 164, 22, PAPER, LINE2);
      if (this.decorating) {
        this.drawShop(g, t);
        return;
      }
      const p = this.p;
      const pet = p.pet;
      if (pet) {
        fillEllipse(g, 52, 646, 104, 104, rgb(246, 234, 214));
        drawPet(g, 104, 736, 1.1, pet, "sit", 1, t);
        text(g, pet.name, 176, 672, H2, INK4);
        const kind = SPECIES.find((s) => s.id === pet.species).title.toLowerCase();
        text(g, `Your ${kind}`, 176 + textWidth(g, pet.name, H2) + 10, 671, SMALL, SOFT_INK2);
        for (let i = 0; i < 5; i++) {
          const fill = Math.max(0, Math.min(1, pet.love / 20 - i));
          heart(g, 188 + i * 26, 694, 20, rgb(226, 214, 204));
          if (fill > 0) {
            g.save();
            g.beginPath();
            g.rect(178 + i * 26, 680, 20 * fill, 30);
            g.clip();
            heart(g, 188 + i * 26, 694, 20, rgb(236, 110, 130));
            g.restore();
          }
        }
        const hungry = p.petFedDay !== p.day;
        const status = this.petState === "sleep" ? "Fast asleep. Shh..." : this.petState === "eat" ? "Munching away happily." : hungry ? "Hungry. Fill the bowl!" : p.petPlays < PLAYS_PER_DAY ? "Full. Wants to play ball!" : "Happy and tired out.";
        text(g, status, 176, 728, BODY, hungry ? ORANGE2 : SOFT_INK2);
        text(g, `Click ${pet.name} for pats`, 176, 750, SMALL, SOFT_INK2);
      } else {
        text(g, "It's a little quiet in here...", 60, 672, H2, INK4);
      }
      if (p.rooms().length === 1 && this.overlay === "none" && !this.inGarden) this.drawRoomsHint(g, t);
      if (this.inGarden) {
        const ready = p.garden.filter((pl) => isReady(pl)).length;
        const thirsty = p.garden.filter((pl) => pl.crop && !isReady(pl) && pl.watered !== p.day).length;
        const l = ready > 0 ? `${ready} ready to harvest!` : thirsty > 0 ? `${thirsty} thirsty plant${thirsty > 1 ? "s" : ""}` : "Watered plants grow overnight.";
        text(g, l, 510, 724, BOLD_13, ready > 0 ? GREEN2 : thirsty > 0 ? ORANGE2 : SOFT_INK2);
        text(g, "Click a plot to plant, water or harvest.", 510, 744, SMALL, SOFT_INK2);
      }
      const comfort = p.comfort();
      text(g, "Well rested?", 900, 668, BOLD_152, INK4);
      const restLine = comfort >= MAX_COMFORT ? `Comfort ${comfort} (max): tips +${comfort}% tomorrow` : `Comfort ${comfort}: tips +${comfort}% tomorrow`;
      text(g, restLine, 900, 690, fit(g, restLine, BODY, 330), comfort > 0 ? GREEN2 : SOFT_INK2);
    }
    /** While the house has a single room, a bobbing bubble points at the Rooms button. */
    drawRoomsHint(g, t) {
      const b = this.roomsButton;
      const cx = b.x + b.w / 2;
      const y = 594 + Math.sin(t * 3) * 3;
      const msg = "Build a kitchen, living room & more!";
      const w = textWidth(g, msg, BOLD_13) + 28;
      fillRRect(g, cx - w / 2, y + 3, w, 30, 30, rgb(60, 40, 28, 50));
      fillRRect(g, cx - w / 2, y, w, 30, 30, rgb(120, 150, 110));
      polyPath(g, [[cx - 8, y + 29], [cx + 8, y + 29], [cx, y + 38]], true);
      setFill(g, rgb(120, 150, 110));
      g.fill();
      centered(g, msg, cx, y + 20, BOLD_13, WHITE);
    }
    drawShop(g, t) {
      const p = this.p;
      const mx = this.host.mouseX, my = this.host.mouseY;
      SHELVES.forEach((s, i) => {
        const r = this.shelfTab(i);
        const on = s.id === this.shelf;
        const over = contains(r, mx, my);
        fillRRect(g, r.x, r.y, r.w, r.h, r.h, on ? WOOD_DARK2 : over ? rgb(226, 206, 178) : rgb(240, 226, 204));
        centered(g, s.title, r.x + r.w / 2, r.y + 18, BOLD_13, on ? WHITE : INK4);
      });
      const items = this.shelfItems();
      items.forEach((f, i) => {
        const r = this.cardRect(i);
        const over = contains(r, mx, my);
        const stored = p.stored(f.id);
        const owned = p.ownedCount(f.id);
        const lift = over ? 2 : 0;
        fillRRect(g, r.x, r.y + 3, r.w, r.h, 18, rgb(60, 40, 25, 30));
        fillRRect(g, r.x, r.y - lift, r.w, r.h, 18, over ? rgb(255, 246, 230) : WHITE);
        setStroke(g, stored > 0 ? GREEN2 : LINE2, stored > 0 ? 2.5 : 1.4, false);
        strokeRRect(g, r.x, r.y - lift, r.w, r.h, 18);
        g.save();
        g.beginPath();
        g.rect(r.x + 4, r.y + 4 - lift, r.w - 8, 70);
        g.clip();
        if (stored <= 0 && p.coins < f.cost) g.globalAlpha = 0.55;
        drawThumb(g, f, r.x + r.w / 2, r.y + 44 - lift, 60, t);
        g.restore();
        centered(g, f.title, r.x + r.w / 2, r.y + 88 - lift, fit(g, f.title, BOLD_11, r.w - 10), INK4);
        if (stored > 0) {
          centered(g, stored > 1 ? `Place one (${stored})` : "Click to place", r.x + r.w / 2, r.y + 106 - lift, BOLD_11, GREEN2);
        } else {
          const ok = p.coins >= f.cost;
          fillRRect(g, r.x + r.w / 2 - 26, r.y + 94 - lift, 52, 18, 18, ok ? ORANGE2 : rgb(196, 184, 168));
          centered(g, `$${f.cost}`, r.x + r.w / 2, r.y + 107 - lift, BOLD_11, WHITE);
        }
        if (f.comfort > 0) {
          heart(g, r.x + 14, r.y + 13 - lift, 11, rgb(236, 130, 140));
          text(g, `+${f.comfort}`, r.x + 22, r.y + 17 - lift, BOLD_11, SOFT_INK2);
        }
        if (owned > 0) {
          fillRRect(g, r.x + r.w - 34, r.y + 5 - lift, 28, 16, 16, rgb(236, 226, 210));
          centered(g, `\xD7${owned}`, r.x + r.w - 20, r.y + 17 - lift, BOLD_11, SOFT_INK2);
        }
      });
      if (items.length < 9) {
        const x = 46 + items.length * 116 + 12;
        const lines = wrap(g, "Buy a piece and drag it into place. You can own more than one of anything.", SMALL, 1230 - x);
        lines.slice(0, 4).forEach((l, i) => text(g, l, x, 700 + i * 17, SMALL, SOFT_INK2));
      }
    }
    drawNote(g) {
      if (this.noteTime <= 0 || !this.note) return;
      const a = Math.min(1, this.noteTime * 2);
      const pop = easeOutBack(Math.min(1, (3.5 - this.noteTime) / 0.3));
      const f = fit(g, this.note, BOLD_152, 700);
      const w = textWidth(g, this.note, f) + 48;
      const y = (this.overlay === "none" ? 566 : 740) + (1 - pop) * 16;
      fillRRect(g, 640 - w / 2, y, w, 36, 36, alpha(GREEN2, a));
      centered(g, this.note, 640, y + 24, f, alpha(WHITE, a));
    }
    // ----------------------------------------------------------- choose a style
    styleRect(i) {
      return { x: 214 + i * 216, y: 208, w: 204, h: 350 };
    }
    drawStyleChooser(g, t) {
      const first = this.p.house.style === null;
      fillRect(g, 0, 0, W, H, rgb(40, 28, 20, 160));
      card(g, 190, 100, 900, 570, 28, PAPER, LINE2);
      centered(g, first ? "Choose your home" : "Repaint your house", 640, 150, H2, INK4);
      centered(g, first ? "Pick the kind of house you'd like to live in. You can add rooms and floors later." : "Every room takes on the new style's walls, floors and window view.", 640, 178, SMALL, SOFT_INK2);
      const mx = this.host.mouseX, my = this.host.mouseY;
      STYLES.forEach((s, i) => {
        const r = this.styleRect(i);
        const on = s.id === this.styleChoice;
        const over = contains(r, mx, my);
        const pal = styleById(s.id);
        fillRRect(g, r.x, r.y, r.w, r.h, 22, on ? rgb(236, 246, 230) : over ? rgb(255, 246, 230) : WHITE);
        setStroke(g, on ? GREEN2 : LINE2, on ? 3 : 1.4, false);
        strokeRRect(g, r.x, r.y, r.w, r.h, 22);
        fillRRect(g, r.x + 12, r.y + 12, r.w - 24, 150, 16, alpha(pal.outside, 0.25));
        drawFacade(g, s.id, r.x + r.w / 2, r.y + 150, 0.95, t);
        fillRRect(g, r.x + 22, r.y + 176, r.w - 44, 88, 12, pal.wallTop);
        fillRect(g, r.x + 22, r.y + 242, r.w - 44, 22, pal.floorA);
        fillRRect(g, r.x + 58, r.y + 182, r.w - 116, 54, 8, pal.trim);
        drawView(g, s.id, r.x + 62, r.y + 186, r.w - 124, 46, t);
        centered(g, s.title, r.x + r.w / 2, r.y + 292, BOLD_152, on ? GREEN2 : INK4);
        wrap(g, s.blurb, SMALL, r.w - 28).forEach((l, k) => centered(g, l, r.x + r.w / 2, r.y + 314 + k * 16, SMALL, SOFT_INK2));
      });
    }
    // ----------------------------------------------------------- adoption
    speciesRect(i) {
      return { x: 384 + i * 132, y: 236, w: 120, h: 150 };
    }
    colorRect(i) {
      return { x: 452 + i * 64, y: 404, w: 48, h: 48 };
    }
    // ===================================================================== garden
    setGarden(on) {
      if (this.inGarden === on) return;
      this.inGarden = on;
      this.setDecorating(false);
      this.host.audio.play("click");
      if (on) {
        const ready = this.p.garden.filter((pl) => isReady(pl)).length;
        this.say(ready > 0 ? "Something's ready to pick!" : `A fresh ${seasonOf(this.p.day).title.toLowerCase()} evening in the garden.`);
      }
    }
    plotRect(i) {
      return { x: 220 + i % 3 * 300, y: 392 + Math.floor(i / 3) * 112, w: 240, h: 96 };
    }
    seasonCrops() {
      const season = seasonOf(this.p.day).id;
      return CROPS.filter((c) => c.season === season);
    }
    seedRect(i) {
      return { x: 380 + i * 180, y: 260, w: 160, h: 250 };
    }
    pressPlot(i) {
      const p = this.p;
      const plot = p.garden[i];
      const c = cropById(plot.crop);
      if (!c) {
        this.seedPlot = i;
        this.overlay = "seeds";
        this.host.audio.play("click");
        return;
      }
      const r = this.plotRect(i);
      if (isReady(plot)) {
        p.coins += c.value;
        plot.crop = null;
        plot.grown = 0;
        plot.watered = 0;
        p.save();
        this.host.audio.play("gift");
        this.floats.push({ x: r.x + r.w / 2, y: r.y - 10, age: 0, text: `+$${c.value}` });
        this.say(`Harvested the ${c.title.toLowerCase()}! +$${c.value}`);
        return;
      }
      if (plot.watered === p.day) {
        this.say(`The ${c.title.toLowerCase()} are watered. They'll grow tonight.`);
        return;
      }
      this.water(i);
      this.say(`Watered the ${c.title.toLowerCase()}. ${c.days - plot.grown} more night${c.days - plot.grown > 1 ? "s" : ""} to go.`);
    }
    water(i) {
      const plot = this.p.garden[i];
      plot.watered = this.p.day;
      this.p.save();
      this.host.audio.play("pour");
      const r = this.plotRect(i);
      this.drops.push({ x: r.x + r.w / 2, y: r.y, age: 0 });
    }
    waterAll() {
      const p = this.p;
      let n = 0;
      p.garden.forEach((plot, i) => {
        if (plot.crop && !isReady(plot) && plot.watered !== p.day) {
          this.water(i);
          n++;
        }
      });
      this.say(n > 0 ? `Watered ${n} plant${n > 1 ? "s" : ""}. They'll grow overnight.` : "Nothing needs water right now.");
    }
    plant(c) {
      const p = this.p;
      if (p.coins < c.cost) {
        this.nope(`You need $${c.cost} for ${c.title.toLowerCase()} seeds.`);
        return;
      }
      p.coins -= c.cost;
      const plot = p.garden[this.seedPlot];
      plot.crop = c.id;
      plot.grown = 0;
      plot.watered = 0;
      this.overlay = "none";
      this.water(this.seedPlot);
      this.host.audio.play("place");
      this.say(`Planted ${c.title.toLowerCase()} and gave them a drink. Ready in ${c.days} night${c.days > 1 ? "s" : ""}.`);
    }
    drawGarden(g, t) {
      const season = seasonOf(this.p.day).id;
      const sky = {
        spring: [rgb(120, 130, 200), rgb(250, 196, 190)],
        summer: [rgb(90, 110, 190), rgb(250, 190, 140)],
        autumn: [rgb(90, 80, 140), rgb(240, 160, 110)],
        winter: [rgb(70, 86, 130), rgb(190, 200, 226)]
      };
      const grass = {
        spring: rgb(130, 190, 110),
        summer: rgb(110, 176, 90),
        autumn: rgb(170, 160, 90),
        winter: rgb(200, 214, 220)
      };
      const [top, bottom] = sky[season];
      fillRect(g, 0, 56, W, H, rgb(110, 78, 54));
      gradientRect(g, 30, 62, 1220, 270, 62, top, 332, bottom);
      for (let i = 0; i < 14; i++) fillEllipse(g, 50 + i * 89 % 1180, 76 + i * 47 % 120, 3, 3, rgb(255, 250, 220, 200));
      fillEllipse(g, 1080, 90, 46, 46, rgb(255, 240, 200));
      for (let i = 0; i < 7; i++) {
        const tx = 90 + i * 180 + i % 2 * 40;
        const th = 120 + i % 3 * 24;
        fillRect(g, tx - 7, 332 - th * 0.45, 14, th * 0.45, rgb(110, 80, 60));
        const leaf = season === "spring" ? i % 2 ? rgb(246, 186, 206) : rgb(130, 186, 120) : season === "summer" ? rgb(90, 160, 90) : season === "autumn" ? i % 2 ? rgb(220, 120, 50) : rgb(236, 176, 60) : null;
        if (leaf) {
          fillEllipse(g, tx - 46, 332 - th, 92, th * 0.7, leaf);
          fillEllipse(g, tx - 32, 332 - th - 16, 64, th * 0.45, mix(leaf, WHITE, 0.12));
        } else {
          setStroke(g, rgb(110, 80, 60), 4);
          for (const a of [-0.6, 0, 0.6]) {
            g.beginPath();
            g.moveTo(tx, 332 - th * 0.45);
            g.lineTo(tx + Math.sin(a) * 40, 332 - th * 0.9);
            g.stroke();
          }
          fillEllipse(g, tx - 30, 332 - th * 0.95, 60, 12, rgb(250, 252, 255));
        }
      }
      fillRect(g, 30, 332, 1220, 288, grass[season]);
      setFill(g, rgb(246, 236, 220));
      for (let x = 40; x < 1250; x += 34) fillRRect(g, x, 286, 22, 62, 6);
      fillRect(g, 30, 302, 1220, 8, rgb(236, 222, 200));
      fillRect(g, 30, 326, 1220, 8, rgb(236, 222, 200));
      drawGroundCover(g, season, 30, 344, 1220, 276);
      const p = this.p;
      const mx = this.host.mouseX, my = this.host.mouseY;
      for (let i = 0; i < PLOTS; i++) {
        const r = this.plotRect(i);
        const plot = p.garden[i];
        const c = cropById(plot.crop);
        const over = this.overlay === "none" && contains(r, mx, my);
        const wet = plot.watered === p.day;
        fillRRect(g, r.x, r.y + 30, r.w, r.h - 30, 18, mix(rgb(120, 84, 58), BLACK, wet ? 0.25 : 0));
        setStroke(g, over ? WHITE : rgb(90, 62, 44), over ? 3 : 2, false);
        strokeRRect(g, r.x, r.y + 30, r.w, r.h - 30, 18);
        setFill(g, rgb(96, 66, 46));
        for (let k = 0; k < 5; k++) fillRRect(g, r.x + 20 + k * 44, r.y + 48, 22, 4, 2);
        if (c) {
          const ready = isReady(plot);
          const tGrow = ready ? 1 : plot.grown / c.days;
          for (const dx of [-70, 0, 70]) {
            g.save();
            g.translate(r.x + r.w / 2 + dx, r.y + 62);
            drawPlant(g, c, tGrow, t + dx);
            g.restore();
          }
          const label = ready ? `${c.title}: ready!` : wet ? `${c.title}: watered` : `${c.title}: needs water`;
          const w = textWidth(g, label, BOLD_11) + 18;
          fillRRect(g, r.x + r.w / 2 - w / 2, r.y + r.h + 4, w, 20, 20, ready ? GREEN2 : wet ? rgb(110, 150, 200) : ORANGE2);
          centered(g, label, r.x + r.w / 2, r.y + r.h + 18, BOLD_11, WHITE);
        } else {
          centered(g, over ? "Plant seeds" : "Empty plot", r.x + r.w / 2, r.y + 70, BOLD_13, rgb(240, 226, 204));
        }
      }
      drawCharacter(g, 110, 600 - FEET_Y * 1.05, 1.05, resolve(p.barista), { time: t, seed: 5 });
      if (p.pet) drawPet(g, 176, 604, 0.9, p.pet, "sit", 1, t);
      for (const d of this.drops) {
        for (let k = 0; k < 6; k++) {
          const dy = d.age * 120 + k * 9;
          fillEllipse(g, d.x - 60 + k * 24, d.y + dy % 60, 5, 9, rgb(130, 190, 240, Math.floor(220 * (1 - d.age))));
        }
      }
      drawWeather(g, season, t, 30, 62, 1220, 558, 30, 0.9);
      for (const f of this.floats) {
        if (f.age < 0 || !f.text) continue;
        centered(g, f.text, f.x, f.y - f.age * 40, BOLD_182, alpha(GREEN2, 1 - f.age / 1.4));
      }
    }
    drawSeeds(g, t) {
      fillRect(g, 0, 0, W, H, rgb(40, 28, 20, 150));
      card(g, 340, 170, 600, 440, 28, PAPER, LINE2);
      const season = seasonOf(this.p.day);
      centered(g, `${season.title} seeds`, 640, 214, H2, INK4);
      centered(g, "Water each evening and they grow overnight. Harvest for coins.", 640, 240, SMALL, SOFT_INK2);
      const mx = this.host.mouseX, my = this.host.mouseY;
      this.seasonCrops().forEach((c, i) => {
        const r = this.seedRect(i);
        const over = contains(r, mx, my);
        const afford = this.p.coins >= c.cost;
        fillRRect(g, r.x, r.y, r.w, r.h, 20, over ? rgb(255, 246, 230) : WHITE);
        setStroke(g, over ? GREEN2 : LINE2, over ? 2.5 : 1.4, false);
        strokeRRect(g, r.x, r.y, r.w, r.h, 20);
        fillRRect(g, r.x + 20, r.y + 120, r.w - 40, 22, 10, rgb(120, 84, 58));
        g.save();
        g.translate(r.x + r.w / 2, r.y + 128);
        drawPlant(g, c, 1, t + i);
        g.restore();
        centered(g, c.title, r.x + r.w / 2, r.y + 168, BOLD_152, INK4);
        centered(g, `Ready in ${c.days} night${c.days > 1 ? "s" : ""}`, r.x + r.w / 2, r.y + 190, SMALL, SOFT_INK2);
        centered(g, `Sells for $${c.value}`, r.x + r.w / 2, r.y + 208, SMALL, GREEN2);
        fillRRect(g, r.x + r.w / 2 - 40, r.y + 218, 80, 24, 24, afford ? ORANGE2 : rgb(196, 184, 168));
        centered(g, `Seeds $${c.cost}`, r.x + r.w / 2, r.y + 235, BOLD_13, WHITE);
      });
      const others = SEASONS.filter((s) => s.id !== season.id).map((s) => s.title.toLowerCase()).join(", ");
      centered(g, `Other seeds come in ${others}.`, 640, 528, TINY, SOFT_INK2);
    }
    drawSleepPrompt(g) {
      fillRect(g, 0, 0, W, H, rgb(30, 24, 40, 150));
      card(g, 400, 250, 480, 280, 28, PAPER, LINE2);
      const p = this.p;
      centered(g, "Time for bed?", 640, 304, H2, INK4);
      centered(g, `Sleep now and wake up for Day ${p.day}.`, 640, 338, BODY, SOFT_INK2);
      const comfort = p.comfort();
      const line2 = comfort > 0 ? `You'll be well rested: tips +${comfort}% tomorrow.` : "A cozier home makes for bigger tips tomorrow.";
      centered(g, line2, 640, 362, SMALL, comfort > 0 ? GREEN2 : SOFT_INK2);
      const pet = p.pet;
      if (pet && p.petFedDay !== p.day) centered(g, `${pet.name} hasn't had dinner yet!`, 640, 388, BOLD_13, ORANGE2);
      fillEllipse(g, 812, 272, 40, 40, rgb(255, 232, 160));
      fillEllipse(g, 826, 266, 36, 36, PAPER);
    }
    drawWardrobe(g, t) {
      fillRect(g, 0, 0, W, H, rgb(40, 28, 20, 150));
      card(g, 250, 96, 780, 516, 28, PAPER, LINE2);
      centered(g, "Your wardrobe", 640, 136, H2, INK4);
      this.customizer.draw(g, WARDROBE_X, WARDROBE_Y, this.p, t, this.host.mouseX, this.host.mouseY);
    }
    openWardrobe() {
      this.overlay = "wardrobe";
      this.customizer.part = "top";
    }
    closeWardrobe() {
      this.overlay = "none";
      this.p.save();
      this.say("Looking good!");
    }
    // ===================================================================== furniture
    isOn(piece) {
      return !this.off.has(piece);
    }
    actionLabel(piece) {
      const p = this.p;
      const name = p.pet?.name ?? "your pet";
      switch (piece.item.id) {
        case "bed":
        case "cloudbed":
          return "Go to sleep";
        case "wardrobe":
        case "dresser":
          return "Change clothes";
        case "petbed":
        case "cattower":
          return p.pet ? `Nap time for ${name}` : piece.item.title;
        case "wheel":
          return p.pet ? `${name} can run!` : piece.item.title;
        case "toybox":
          return p.pet ? "Play with a toy" : piece.item.title;
        case "bowl":
          return p.pet && p.petFedDay !== p.day ? `Feed ${name}` : "Food bowl";
        case "tv":
          return this.isOn(piece) ? "Turn off the TV" : "Watch TV";
        case "fireplace":
          return this.isOn(piece) ? "Let the fire die down" : "Light the fire";
        case "lamp":
        case "fairy":
          return this.isOn(piece) ? "Switch off" : "Switch on";
        case "record":
          return this.host.audio.musicOn ? "Stop the music" : "Play a record";
        case "piano":
          return "Play a tune";
        case "duck":
          return "Squeak!";
        case "sofa":
        case "armchair":
        case "beanbag":
          return "Sit down";
        case "bookshelf":
          return "Read a book";
        case "fridge":
          return "Grab a snack";
        case "stove":
          return "Cook dinner";
        case "bathtub":
          return "Take a bath";
        case "basin":
          return "Brush your teeth";
        case "desk":
          return "Write";
        case "globe":
          return "Spin the globe";
        case "aquarium":
          return "Feed the fish";
        case "monstera":
        case "cactus":
        case "plantshelf":
          return "Water the plants";
        default:
          return piece.item.title;
      }
    }
    /** Clicking a piece of furniture: sleep, dress up, switch things on and off, or a cozy moment. */
    interact(piece) {
      const p = this.p;
      const pet = p.pet;
      const id = piece.item.id;
      const pick3 = (lines) => lines[Math.floor(Math.random() * lines.length)];
      const goTo = (then) => {
        const b = this.bounds;
        let x = piece.x;
        let y = piece.y + 26;
        if (piece.item.spot === "wall") y = b.floorY + 90;
        else if (piece.item.spot === "floor") x = piece.x + (this.barista.x < piece.x ? -1 : 1) * (piece.item.w / 2 + 26);
        x = Math.max(b.left + 40, Math.min(b.right - 40, x));
        y = Math.max(b.floorY + 70, Math.min(b.bottom - 10, y));
        this.barista.walkTo(x, y, () => {
          this.barista.facing = piece.x > this.barista.x ? 1 : -1;
          then();
        });
      };
      const cozy = (line2) => goTo(() => {
        this.say(line2);
        this.host.audio.play("pop");
        this.hearts(this.barista.x, this.barista.y - 190, 2);
      });
      const petGoes = (line2, after) => {
        if (!pet) {
          this.say("This is for a pet. Adopt one to share your home!");
          this.host.audio.play("nope");
          return;
        }
        this.petState = "walk";
        const y = Math.max(this.petMinY, Math.min(this.petMaxY + 10, piece.y + 2));
        this.pet.walkTo(piece.x, y, after);
        this.say(line2);
        this.host.audio.play("click");
      };
      const toggle = (onLine, offLine) => {
        if (this.off.has(piece)) this.off.delete(piece);
        else this.off.add(piece);
        this.host.audio.play("click");
        this.say(this.isOn(piece) ? onLine : offLine);
      };
      switch (id) {
        case "bed":
        case "cloudbed":
          this.host.audio.play("click");
          this.overlay = "sleep";
          return;
        case "wardrobe":
        case "dresser":
          this.host.audio.play("click");
          this.openWardrobe();
          return;
        case "petbed":
        case "cattower":
          petGoes(`${pet?.name} curls up for a nap.`, () => this.setPet("sleep", 10 + Math.random() * 5));
          return;
        case "wheel":
          petGoes(`${pet?.name} runs and runs on the wheel!`, () => {
            this.setPet("happy", 3);
            this.hearts(this.pet.x, this.pet.y - 70, 3);
            this.host.audio.play("squeak");
          });
          return;
        case "toybox":
          petGoes(`${pet?.name} digs out a squeaky toy!`, () => {
            this.setPet("happy", 2);
            this.hearts(this.pet.x, this.pet.y - 70, 2);
            this.host.audio.play("squeak");
          });
          return;
        case "bowl":
          if (pet && p.petFedDay !== p.day) this.feed();
          else this.say(pet ? `${pet.name} has already had dinner today.` : "An empty food bowl, waiting for a pet.");
          return;
        case "record":
          this.host.audio.toggleMusic();
          this.say(this.host.audio.musicOn ? "The record spins up again." : "You lift the needle. Nice and quiet.");
          return;
        case "piano":
          this.host.audio.play("adopt");
          cozy(pick3(["You play a little tune.", "Twinkle, twinkle... nailed it."]));
          return;
        case "duck":
          this.host.audio.play("squeak");
          return;
        case "tv":
          toggle(pick3(["Cartoons are on!", "A baking show. Inspiring!"]), "Click. Peace and quiet.");
          return;
        case "fireplace":
          toggle("The fire crackles back to life. So warm.", "The fire settles into glowing embers.");
          return;
        case "lamp":
          toggle("Warm light fills the room.", "Lamp off. Cozy and dim.");
          return;
        case "fairy":
          toggle("The fairy lights twinkle on.", "Fairy lights off.");
          return;
        case "sofa":
        case "armchair":
        case "beanbag":
          cozy(pick3(["You sink into the cushions. Ahh.", "Feet up. You earned it.", "So comfy you could nap right here."]));
          return;
        case "corkboard":
          cozy(p.streak > 0 ? `Pinned up: your ${p.streak}-day goal streak!` : "Pinned up: recipe notes and a caf\xE9 photo.");
          return;
        case "clock":
          cozy(`It's getting late. Day ${p.day} starts in the morning!`);
          return;
        default: {
          const lines = FURNITURE_LINES[id];
          if (lines) cozy(pick3(lines));
          else cozy(`Your ${piece.item.title.toLowerCase()} makes the room feel like home.`);
        }
      }
    }
    drawAdoption(g, t) {
      fillRect(g, 0, 0, W, H, rgb(40, 28, 20, 150));
      card(g, 350, 130, 580, 510, 28, PAPER, LINE2);
      centered(g, "A little friend is at the door!", 640, 180, H2, INK4);
      centered(g, "Pick a pet to share your home. Feed, pat and play with them every evening.", 640, 208, SMALL, SOFT_INK2);
      const mx = this.host.mouseX, my = this.host.mouseY;
      SPECIES.forEach((s, i) => {
        const r = this.speciesRect(i);
        const on = s.id === this.adoptSpecies;
        const over = contains(r, mx, my);
        fillRRect(g, r.x, r.y, r.w, r.h, 20, on ? rgb(236, 246, 230) : over ? rgb(255, 246, 230) : WHITE);
        setStroke(g, on ? GREEN2 : LINE2, on ? 3 : 1.4, false);
        strokeRRect(g, r.x, r.y, r.w, r.h, 20);
        const data = { species: s.id, color: this.adoptColor, name: "", love: 0 };
        drawPet(g, r.x + r.w / 2, r.y + 116, 1.2, data, on ? "happy" : "sit", 1, t);
        centered(g, s.title, r.x + r.w / 2, r.y + 140, BOLD_13, on ? GREEN2 : INK4);
      });
      PET_COLORS.forEach((c, i) => {
        const r = this.colorRect(i);
        const on = c.id === this.adoptColor;
        fillEllipse(g, r.x + 4, r.y + 4, r.w - 8, r.h - 8, c.color);
        setStroke(g, on ? GREEN2 : mix(c.color, BLACK, 0.3), on ? 3.5 : 1.4, false);
        g.beginPath();
        g.arc(r.x + r.w / 2, r.y + r.h / 2, r.w / 2 - (on ? 1 : 4), 0, Math.PI * 2);
        g.stroke();
      });
      text(g, "Name:", 392, 506, BOLD_152, SOFT_INK2);
      text(g, this.adoptName, 452, 508, H2, INK4);
    }
    cellRect(slot) {
      const floor = Math.floor(slot / SLOTS_PER_FLOOR);
      const side = slot % SLOTS_PER_FLOOR;
      return {
        x: _Home.MAP_LEFT + side * _Home.CELL_W + 8,
        y: _Home.MAP_BASE - (floor + 1) * _Home.CELL_H + 8,
        w: _Home.CELL_W - 16,
        h: _Home.CELL_H - 16
      };
    }
    /** The dashed outline of the next floor, drawn above the roof. */
    ghostFloorRect() {
      const floors = this.p.house.floors;
      return { x: _Home.MAP_LEFT, y: _Home.MAP_BASE - (floors + 1) * _Home.CELL_H - 56, w: _Home.CELL_W * 2, h: _Home.CELL_H - 26 };
    }
    drawMap(g) {
      const p = this.p;
      const house = p.house;
      const style = styleById(house.style);
      fillRect(g, 0, 0, W, H, rgb(40, 28, 20, 160));
      card(g, 170, 64, 960, 660, 28, PAPER, LINE2);
      text(g, "Your house", 214, 106, H2, INK4);
      text(g, `${style.title}  \xB7  ${house.floors} ${house.floors === 1 ? "floor" : "floors"}  \xB7  comfort ${p.comfort()}`, 214, 128, SMALL, SOFT_INK2);
      const left = _Home.MAP_LEFT;
      const width = _Home.CELL_W * 2;
      const topY = _Home.MAP_BASE - house.floors * _Home.CELL_H;
      fillRect(g, left - 30, _Home.MAP_BASE, width + 60, 14, rgb(130, 170, 110));
      fillRect(g, left - 6, topY, width + 12, _Home.MAP_BASE - topY, mix(style.trim, BLACK, 0.1));
      setFill(g, house.style === "cabin" ? rgb(80, 100, 80) : house.style === "seaside" ? rgb(236, 240, 244) : house.style === "apartment" ? rgb(120, 90, 90) : rgb(206, 96, 80));
      g.beginPath();
      g.moveTo(left - 26, topY);
      g.lineTo(left + width / 2, topY - 50);
      g.lineTo(left + width + 26, topY);
      g.closePath();
      g.fill();
      const mx = this.host.mouseX, my = this.host.mouseY;
      for (let s = 0; s < house.floors * SLOTS_PER_FLOOR; s++) {
        const r = this.cellRect(s);
        const room = house.rooms[s];
        const picked = this.mapPick.kind === "slot" && this.mapPick.slot === s;
        const over = contains(r, mx, my);
        if (room) {
          drawMiniRoom(g, house.style ?? "cottage", room.type, r.x, r.y, r.w, r.h);
          for (let k = 0; k < 3; k++) {
            fillEllipse(g, r.x + r.w / 2 - 22 + k * 16, r.y + 26, 9, 9, k < room.level ? rgb(236, 186, 76) : rgb(220, 210, 196));
          }
          if (s === this.slot) {
            fillRRect(g, r.x + 8, r.y + r.h - 26, 90, 20, 20, rgb(60, 40, 28, 170));
            centered(g, "You're here", r.x + 53, r.y + r.h - 12, BOLD_11, WHITE);
          }
        } else {
          fillRect(g, r.x, r.y, r.w, r.h, over ? rgb(250, 240, 226) : rgb(240, 230, 214));
          setStroke(g, rgb(190, 170, 150), 2, false);
          g.setLineDash([8, 6]);
          g.strokeRect(r.x + 6, r.y + 6, r.w - 12, r.h - 12);
          g.setLineDash([]);
          centered(g, "+ Add a room", r.x + r.w / 2, r.y + r.h / 2 + 5, BOLD_152, SOFT_INK2);
        }
        if (picked || over) {
          setStroke(g, picked ? GREEN2 : rgb(255, 255, 255), picked ? 4 : 2, false);
          g.strokeRect(r.x - 2, r.y - 2, r.w + 4, r.h + 4);
        }
      }
      if (house.floors < MAX_FLOORS) {
        const r = this.ghostFloorRect();
        const picked = this.mapPick.kind === "floor";
        const over = contains(r, mx, my);
        fillRect(g, r.x, r.y, r.w, r.h, over || picked ? rgb(246, 240, 226, 230) : rgb(246, 240, 226, 150));
        setStroke(g, picked ? GREEN2 : rgb(190, 170, 150), picked ? 3 : 2, false);
        g.setLineDash([10, 7]);
        g.strokeRect(r.x, r.y, r.w, r.h);
        g.setLineDash([]);
        centered(
          g,
          `+ Build the ${FLOOR_NAMES[house.floors].toLowerCase()}  \xB7  $${FLOOR_COSTS[house.floors]}`,
          r.x + r.w / 2,
          r.y + r.h / 2 + 6,
          BOLD_152,
          SOFT_INK2
        );
      }
      const x = 830;
      const pick3 = this.mapPick;
      if (pick3.kind === "floor") {
        text(g, `The ${FLOOR_NAMES[house.floors].toLowerCase()}`, x, 200, H2, INK4);
        wrap(g, "Space for two more rooms. Build it, then add a kitchen, a bathroom or anything you like.", BODY, 270).forEach((l, i) => text(g, l, x, 228 + i * 20, BODY, SOFT_INK2));
      } else {
        const room = house.rooms[pick3.slot];
        const floorName = FLOOR_NAMES[Math.floor(pick3.slot / SLOTS_PER_FLOOR)];
        if (room) {
          text(g, roomTitle(room.type), x, 196, H2, INK4);
          text(g, `${floorName}  \xB7  ${LEVEL_NAMES[room.level - 1]}`, x, 220, BODY, SOFT_INK2);
          const roomComfort = ROOM_COMFORT + (room.level - 1) * LEVEL_COMFORT + room.placed.reduce((n, pl) => n + pl.item.comfort, 0);
          text(g, `${room.placed.length} ${room.placed.length === 1 ? "piece" : "pieces"} of furniture  \xB7  comfort ${roomComfort}`, x, 244, SMALL, SOFT_INK2);
          if (room.level >= 3) text(g, "Fully expanded!", x, 370, BOLD_13, GREEN2);
          else wrap(g, `Expanding makes the room wider, with space for more furniture, and adds ${LEVEL_COMFORT} comfort.`, SMALL, 270).forEach((l, i) => text(g, l, x, 410 + i * 16, SMALL, SOFT_INK2));
        } else {
          text(g, "Add a room", x, 196, H2, INK4);
          text(g, `${floorName}  \xB7  each room adds ${ROOM_COMFORT} comfort`, x, 220, SMALL, SOFT_INK2);
          if (ROOM_TYPES.every((t) => p.hasRoom(t.id))) text(g, "You have every kind of room!", x, 270, BODY, GREEN2);
        }
      }
      coin(g, x + 8, 594, 10);
      text(g, `$${p.coins} to spend`, x + 24, 599, BOLD_13, INK4);
    }
  };
  // ----------------------------------------------------------- the house map
  _Home.MAP_LEFT = 214;
  _Home.MAP_BASE = 690;
  _Home.CELL_W = 280;
  _Home.CELL_H = 140;
  var Home = _Home;

  // src/progress.ts
  var STORAGE_KEY = "mallow-mint-cafe";
  var WAITRESS_COST = 120;
  var WAITRESS_WAGE = 12;
  var WAITRESS_NAME = "Marigold";
  var Progress = class _Progress {
    constructor() {
      this.day = 1;
      this.coins = 0;
      this.totalServed = 0;
      this.owned = /* @__PURE__ */ new Set();
      /** Upgrades bought since the last shift started; their recipes are starred as new. */
      this.fresh = /* @__PURE__ */ new Set();
      this.waitress = false;
      /** Decorations bought (free ones are always owned) and the one shown in each category. */
      this.decor = /* @__PURE__ */ new Set();
      this.look = defaultLook();
      /** How the player's barista looks, one option id per part. */
      this.barista = { ...DEFAULT_BARISTA };
      /** Paid outfit pieces the player owns, as "part:id". */
      this.wardrobe = /* @__PURE__ */ new Set();
      /** How many of each piece of furniture you own; placed pieces count too. */
      this.furniture = new Map(STARTER_FURNITURE.map((id) => [id, 1]));
      /** The house: its style (picked on the first visit), floors, and the room in each slot. */
      this.house = newHouse();
      this.pet = null;
      /** The evening (day number) the pet was last fed, and today's play and pat counts. */
      this.petFedDay = 0;
      this.petCareDay = 0;
      this.petPlays = 0;
      this.petPats = 0;
      this.petGiftDay = 0;
      /** Friendship points with each regular you've met, and how many hearts have been rewarded. */
      this.friends = /* @__PURE__ */ new Map();
      this.friendGifts = /* @__PURE__ */ new Map();
      /** Regulars who already came in today, so each visits at most once a day. */
      this.regularsDay = 0;
      this.regularsToday = [];
      /** Today's goals, and how many days in a row every goal was finished. */
      this.goals = [];
      this.goalsDay = 0;
      this.streak = 0;
      this.bestStreak = 0;
      /** The garden plots out back. */
      this.garden = emptyPlots();
      /** A shift that was saved part-way through, so Continue can pick it back up. */
      this.inShift = false;
      this.shiftTime = 0;
      this.shiftServed = 0;
      this.shiftPerfect = 0;
      this.shiftWalkouts = 0;
      this.shiftEarned = 0;
      this.shiftTips = 0;
    }
    hearts(id) {
      return heartsFor(this.friends.get(id) ?? 0);
    }
    has(u) {
      return this.owned.has(u);
    }
    isUnlocked(i) {
      if (isStarter(i)) {
        return true;
      }
      for (const u of this.owned) {
        if (u.unlocks.includes(i)) {
          return true;
        }
      }
      return false;
    }
    canMake(r) {
      return r.steps.every((s) => this.isUnlocked(s));
    }
    menu() {
      return RECIPES.filter((r) => this.canMake(r));
    }
    ownsOption(part, id) {
      const o = option(part, id);
      return o !== void 0 && (o.cost === 0 || this.wardrobe.has(`${part}:${id}`));
    }
    ownedCount(id) {
      return this.furniture.get(id) ?? 0;
    }
    placedCount(id) {
      let n = 0;
      for (const room of this.rooms()) n += room.placed.filter((p) => p.item.id === id).length;
      return n;
    }
    /** Copies you own that aren't standing in any room. */
    stored(id) {
      return this.ownedCount(id) - this.placedCount(id);
    }
    /** The rooms that have been built, in slot order. */
    rooms() {
      return this.house.rooms.filter((r) => r !== null);
    }
    hasRoom(type) {
      return this.rooms().some((r) => r.type === type);
    }
    /** Comfort from rooms and furniture: tips are this many percent bigger at work. */
    comfort() {
      let total = 0;
      for (const room of this.rooms()) {
        total += ROOM_COMFORT + (room.level - 1) * LEVEL_COMFORT;
        for (const p of room.placed) total += p.item.comfort;
      }
      return Math.min(MAX_COMFORT, total);
    }
    /** Resets the pet's daily care counts when a new evening starts. */
    careToday() {
      if (this.petCareDay !== this.day) {
        this.petCareDay = this.day;
        this.petPlays = 0;
        this.petPats = 0;
      }
    }
    ownsDecor(d) {
      return d.cost === 0 || this.decor.has(d);
    }
    /** Sum of the equipped decorations' coziness: a percentage boost to guest patience. */
    coziness() {
      const total = Object.values(this.look).reduce((sum, d) => sum + d.cozy, 0);
      return Math.min(MAX_COZINESS, total);
    }
    isFresh() {
      return this.day <= 1 && this.totalServed === 0 && this.coins === 0 && this.owned.size === 0 && !this.inShift && !this.waitress && this.decor.size === 0 && this.wardrobe.size === 0 && this.house.style === null && this.pet === null;
    }
    save() {
      const data = {
        day: this.day,
        coins: this.coins,
        served: this.totalServed,
        upgrades: [...this.owned].map((u) => u.id),
        fresh: [...this.fresh].map((u) => u.id),
        waitress: this.waitress,
        decor: [...this.decor].map((d) => d.id),
        look: Object.values(this.look).map((d) => d.id),
        barista: this.barista,
        wardrobe: [...this.wardrobe],
        furnitureCount: Object.fromEntries(this.furniture),
        house: {
          style: this.house.style,
          floors: this.house.floors,
          rooms: this.house.rooms.map((r) => r && {
            type: r.type,
            level: r.level,
            placed: r.placed.map((p) => ({ id: p.item.id, x: Math.round(p.x), y: Math.round(p.y), flip: p.flip }))
          })
        },
        pet: this.pet,
        petCare: { fed: this.petFedDay, day: this.petCareDay, plays: this.petPlays, pats: this.petPats, gift: this.petGiftDay },
        friends: Object.fromEntries(this.friends),
        friendGifts: Object.fromEntries(this.friendGifts),
        regulars: { day: this.regularsDay, today: this.regularsToday },
        garden: this.garden,
        goals: { day: this.goalsDay, list: this.goals, streak: this.streak, best: this.bestStreak },
        inShift: this.inShift,
        shift: this.inShift ? {
          time: this.shiftTime,
          served: this.shiftServed,
          perfect: this.shiftPerfect,
          walkouts: this.shiftWalkouts,
          earned: this.shiftEarned,
          tips: this.shiftTips
        } : null
      };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      } catch {
      }
    }
    static load() {
      const progress = new _Progress();
      let raw = null;
      try {
        raw = localStorage.getItem(STORAGE_KEY);
      } catch {
        return progress;
      }
      if (!raw) {
        return progress;
      }
      try {
        const data = JSON.parse(raw);
        progress.day = Math.max(1, Number(data.day) || 1);
        progress.coins = Math.max(0, Number(data.coins) || 0);
        progress.totalServed = Math.max(0, Number(data.served) || 0);
        progress.waitress = Boolean(data.waitress);
        for (const id of data.upgrades ?? []) {
          const u = upgradeById(id);
          if (u) progress.owned.add(u);
        }
        for (const id of data.fresh ?? []) {
          const u = upgradeById(id);
          if (u) progress.fresh.add(u);
        }
        for (const id of data.decor ?? []) {
          const d = decorById(id);
          if (d) progress.decor.add(d);
        }
        for (const id of data.look ?? []) {
          const d = decorById(id);
          if (d && progress.ownsDecor(d)) progress.look[d.category] = d;
        }
        for (const key of data.wardrobe ?? []) {
          const [part, id] = String(key).split(":");
          if (part in OPTIONS && option(part, id)) progress.wardrobe.add(`${part}:${id}`);
        }
        for (const part of Object.keys(OPTIONS)) {
          const id = data.barista?.[part];
          if (typeof id === "string" && progress.ownsOption(part, id)) progress.barista[part] = id;
        }
        const oldOutfit = data.barista?.outfit;
        if (typeof data.barista?.topColor !== "string" && typeof oldOutfit === "string" && option("topColor", oldOutfit)) {
          progress.barista.topColor = oldOutfit;
        }
        loadHouse(progress, data);
        loadFriends(progress, data);
        loadGarden(progress, data);
        const pet = data.pet;
        if (pet && SPECIES.some((s) => s.id === pet.species)) {
          progress.pet = {
            species: pet.species,
            color: PET_COLORS.some((c) => c.id === pet.color) ? String(pet.color) : PET_COLORS[0].id,
            name: String(pet.name || "Mochi").slice(0, 16),
            love: Math.max(0, Math.min(100, Number(pet.love) || 0))
          };
        }
        const care = data.petCare ?? {};
        progress.petFedDay = Number(care.fed) || 0;
        progress.petCareDay = Number(care.day) || 0;
        progress.petPlays = Number(care.plays) || 0;
        progress.petPats = Number(care.pats) || 0;
        progress.petGiftDay = Number(care.gift) || 0;
        if (data.inShift && data.shift) {
          progress.inShift = true;
          progress.shiftTime = Math.max(0, Number(data.shift.time) || 0);
          progress.shiftServed = Number(data.shift.served) || 0;
          progress.shiftPerfect = Number(data.shift.perfect) || 0;
          progress.shiftWalkouts = Number(data.shift.walkouts) || 0;
          progress.shiftEarned = Number(data.shift.earned) || 0;
          progress.shiftTips = Number(data.shift.tips) || 0;
        }
      } catch {
        return new _Progress();
      }
      return progress;
    }
  };
  function newHouse() {
    const at = (id, x, y) => ({ item: furnitureById(id), x, y, flip: false });
    const b = roomBounds(1);
    return {
      style: null,
      floors: 1,
      rooms: [{ type: "bedroom", level: 1, placed: [at("bed", b.right - 140, 486), at("bowl", b.left + 230, b.bottom - 50)] }, null]
    };
  }
  function loadPlaced(list, level, counts) {
    const out = [];
    if (!Array.isArray(list)) return out;
    const used = /* @__PURE__ */ new Map();
    for (const raw of list) {
      const item2 = furnitureById(String(raw?.id));
      if (!item2) continue;
      const n = (used.get(item2.id) ?? 0) + 1;
      if (n > (counts.get(item2.id) ?? 0)) continue;
      used.set(item2.id, n);
      const placed = { item: item2, x: Number(raw.x) || 640, y: Number(raw.y) || 500, flip: Boolean(raw.flip) };
      clampPlacement(placed, roomBounds(level));
      out.push(placed);
    }
    return out;
  }
  function loadHouse(progress, data) {
    const counts = progress.furniture;
    if (data.furnitureCount && typeof data.furnitureCount === "object") {
      counts.clear();
      for (const [id, n] of Object.entries(data.furnitureCount)) {
        if (furnitureById(id)) counts.set(id, Math.max(0, Math.floor(Number(n) || 0)));
      }
    } else if (Array.isArray(data.furniture)) {
      for (const id of data.furniture) if (furnitureById(String(id))) counts.set(String(id), 1);
    }
    const house = data.house;
    if (house && Array.isArray(house.rooms)) {
      const style = STYLES.some((s) => s.id === house.style) ? house.style : null;
      const floors = Math.max(1, Math.min(MAX_FLOORS, Math.floor(Number(house.floors) || 1)));
      const rooms = [];
      const seen = /* @__PURE__ */ new Set();
      for (let i = 0; i < floors * SLOTS_PER_FLOOR; i++) {
        const r = house.rooms[i];
        const type = r && ROOM_TYPES.some((t) => t.id === r.type) ? r.type : null;
        if (!type || seen.has(type)) {
          rooms.push(null);
          continue;
        }
        seen.add(type);
        const level = Math.max(1, Math.min(3, Math.floor(Number(r.level) || 1)));
        rooms.push({ type, level, placed: [] });
      }
      const left = new Map(counts);
      rooms.forEach((room, i) => {
        if (!room) return;
        room.placed = loadPlaced(house.rooms[i].placed, room.level, left);
        for (const p of room.placed) left.set(p.item.id, (left.get(p.item.id) ?? 0) - 1);
      });
      if (!rooms.some((r) => r?.type === "bedroom")) rooms[rooms.indexOf(null)] = { type: "bedroom", level: 1, placed: [] };
      progress.house = { style, floors, rooms };
    } else if (Array.isArray(data.placed)) {
      progress.house = { style: null, floors: 1, rooms: [{ type: "bedroom", level: 3, placed: loadPlaced(data.placed, 3, counts) }, null] };
    }
  }
  var GOAL_KINDS = ["serve", "perfect", "tips", "drink", "dessert", "regular", "run", "calm", "art", "special"];
  function loadGarden(progress, data) {
    if (!Array.isArray(data.garden)) return;
    progress.garden = emptyPlots().map((empty, i) => {
      const d = data.garden[i];
      if (!d || !cropById(d.crop)) return empty;
      return { crop: String(d.crop), grown: Math.max(0, Number(d.grown) || 0), watered: Number(d.watered) || 0 };
    });
  }
  function loadFriends(progress, data) {
    const known = (id) => REGULARS.some((r) => r.id === id);
    for (const [id, points] of Object.entries(data.friends ?? {})) {
      if (known(id)) progress.friends.set(id, Math.max(0, Math.min(99, Number(points) || 0)));
    }
    for (const [id, hearts] of Object.entries(data.friendGifts ?? {})) {
      if (known(id)) progress.friendGifts.set(id, Math.max(0, Math.min(5, Number(hearts) || 0)));
    }
    progress.regularsDay = Number(data.regulars?.day) || 0;
    progress.regularsToday = Array.isArray(data.regulars?.today) ? data.regulars.today.filter((id) => known(String(id))) : [];
    const goals = data.goals;
    if (goals) {
      progress.goalsDay = Number(goals.day) || 0;
      progress.streak = Math.max(0, Number(goals.streak) || 0);
      progress.bestStreak = Math.max(progress.streak, Number(goals.best) || 0);
      if (Array.isArray(goals.list)) {
        progress.goals = goals.list.filter((g) => g && GOAL_KINDS.includes(g.kind)).slice(0, GOALS_PER_DAY).map((g) => ({
          kind: g.kind,
          target: Math.max(1, Number(g.target) || 1),
          count: Math.max(0, Number(g.count) || 0),
          reward: Math.max(0, Number(g.reward) || 0),
          recipe: typeof g.recipe === "string" ? g.recipe : void 0,
          recipeTitle: typeof g.recipeTitle === "string" ? g.recipeTitle : void 0,
          done: Boolean(g.done),
          failed: Boolean(g.failed)
        }));
      }
    }
  }

  // src/waitress.ts
  var WAITRESS_HOME_X = 866;
  var TOP = 174;
  var LOOK = resolve({
    body: "girl",
    brows: "soft",
    skin: "golden",
    eyes: "lashes",
    hair: "ponytail",
    hairColor: "chestnut",
    hat: "bow",
    glasses: "none",
    top: "shirt",
    topColor: "navy",
    bottom: "pleated",
    bottomColor: "navy",
    shoes: "maryjanes",
    shoeColor: "charcoal"
  });
  var Waitress = class {
    constructor() {
      this.queue = [];
      this.current = null;
      this.x = WAITRESS_HOME_X;
      this.walkPhase = 0;
      this.pause = 0;
    }
    /** Queues a delivery: she walks to standX, hands the items over, then runs onDeliver. */
    deliver(items, standX, onDeliver) {
      this.queue.push({ items, standX, onDeliver });
    }
    isIdle() {
      return this.current === null && this.queue.length === 0;
    }
    reset() {
      this.queue.length = 0;
      this.current = null;
      this.x = WAITRESS_HOME_X;
      this.walkPhase = 0;
      this.pause = 0;
    }
    update(dt) {
      if (!this.current && this.queue.length > 0) {
        this.current = this.queue.shift();
        this.pause = 0;
      }
      const target = this.current ? this.current.standX : WAITRESS_HOME_X;
      const distance = target - this.x;
      if (Math.abs(distance) > 0.5) {
        const speed = Math.min(420, Math.abs(distance) * 6 + 90);
        this.x += Math.sign(distance) * Math.min(Math.abs(distance), speed * dt);
        this.walkPhase += dt * 12;
      } else {
        this.x = target;
        this.walkPhase = 0;
        if (this.current) {
          this.pause += dt;
          if (this.pause > 0.3) {
            const done = this.current;
            this.current = null;
            done.onDeliver();
          }
        }
      }
    }
    draw(g, time) {
      const bob = -Math.abs(Math.sin(this.walkPhase)) * 6;
      drawWaitress(g, this.x, TOP + bob, 1, time, this.current ? this.current.items : null, bob !== 0 ? this.walkPhase : void 0);
    }
  };
  function drawWaitress(g, cx, top, scale, time, tray, walk) {
    drawCharacter(g, cx, top, scale, LOOK, { time, seed: 3, apron: true, walk });
    g.save();
    g.translate(cx, top);
    g.scale(scale, scale);
    if (tray && tray.length > 0) {
      fillEllipse(g, 18, 66, 46, 10, rgb(176, 180, 184));
      fillEllipse(g, 18, 64, 46, 9, rgb(210, 214, 218));
      let ix = 30;
      for (const item2 of tray) {
        drawDrink(g, item2, ix, 69, 0.2, time);
        ix += 20;
      }
    }
    g.restore();
  }

  // src/game.ts
  var DAY_LENGTH = 100;
  var CUP_X = 470;
  var PLATE_X = 690;
  var ITEM_BOTTOM = 690;
  var SPOUT_Y = 452;
  var CARRY_SECONDS = 1.4;
  var DRINK_TAB = { x: 826, y: 374, w: 208, h: 30 };
  var DESSERT_TAB = { x: 1042, y: 374, w: 208, h: 30 };
  var TITLE = font(56, true, true);
  var H1 = font(30, true, true);
  var H22 = font(24, true, true);
  var BOLD_183 = font(18);
  var BOLD_153 = font(15);
  var BOLD_132 = font(13);
  var BOLD_112 = font(11);
  var BODY2 = font(14, false);
  var SMALL2 = font(12, false);
  var TINY2 = font(11, false);
  var SCRIPT = italic(17);
  var INGREDIENT_SOUND = {
    cup: "cup",
    plate: "plate",
    liquid: "pour",
    foam: "pour",
    ice: "ice",
    topping: "sprinkle",
    garnish: "sprinkle",
    pastry: "plate",
    warm: "oven"
  };
  function tileRect(item2) {
    const col = item2.position % 4;
    const row = Math.floor(item2.position / 4);
    return { x: 826 + col * 108, y: 412 + row * 86, w: 100, h: 80 };
  }
  function decorChip(categoryIndex, optionIndex) {
    return { x: 530 + optionIndex * 136, y: 416 + categoryIndex * 62, w: 128, h: 34 };
  }
  function tableItemX(guest, index) {
    const leftOfTable = guest.spot % 2 === 0;
    const step = 26 + index * 18;
    return guest.spotX + (leftOfTable ? step : -step);
  }
  function sameSteps(a, b) {
    return a.length === b.length && a.every((x, i) => x === b[i]);
  }
  function judge(made, wanted) {
    if (sameSteps(made, wanted)) return "perfect";
    const key = (list) => list.map((i) => i.id).sort().join(",");
    return key(made) === key(wanted) && made[0] === wanted[0] ? "good" : "wrong";
  }
  function names(list) {
    return list.map((i) => i.label.toLowerCase()).join(", ");
  }
  function difference(made, wanted) {
    const missing = [...wanted];
    const extra = [];
    for (const item2 of made) {
      const at = missing.indexOf(item2);
      if (at >= 0) missing.splice(at, 1);
      else extra.push(item2);
    }
    let out = "";
    if (missing.length) out += `Missing ${names(missing)}`;
    if (extra.length) out += `${out ? "; extra " : "Extra "}${names(extra)}`;
    return out;
  }
  var Game = class {
    constructor() {
      this.progress = Progress.load();
      this.audio = new GameAudio();
      this.customizer = new Customizer();
      this.home = new Home(this);
      this.scene = "title";
      this.time = 0;
      this.fadeIn = 1;
      this.transition = null;
      this.transitionT = 0;
      this.mouseX = -1;
      this.mouseY = -1;
      // the current day
      this.customers = [];
      this.titleGuests = [];
      this.waitress = new Waitress();
      this.selected = null;
      this.drink = new Drink();
      this.plate = new Drink();
      this.lastTouched = this.drink;
      this.stationTab = "drinks";
      this.dayTime = 0;
      this.spawnTimer = 0;
      this.displayCoins = 0;
      this.cupHintFlash = 0;
      this.plateHintFlash = 0;
      this.carrying = 0;
      this.served = 0;
      this.perfect = 0;
      this.walkouts = 0;
      this.earned = 0;
      this.tips = 0;
      this.wages = 0;
      this.completedDay = 0;
      /** Perfect orders in a row, for the "in a row" goal. */
      this.perfectRun = 0;
      /** The latte art pour in progress: the meter fills while running; result counts down after. */
      this.pour = null;
      this.artDesign = "heart";
      /** Today's seasonal special, if the café can make one. */
      this.special = null;
      /** The day that just ended: its goals, and the streak bonus paid for them. */
      this.dayGoals = [];
      this.streakPaid = 0;
      this.streakBroken = 0;
      this.stars = 0;
      this.paused = false;
      this.tutorial = false;
      this.confirmNew = false;
      this.confirmClose = false;
      this.pauseNote = "";
      this.pauseNoteTime = 0;
      this.message = "";
      this.messageColor = INK4;
      this.messageTime = 0;
      this.bannerTitle = "";
      this.bannerText = "";
      this.bannerTime = 99;
      this.shopNote = "";
      this.shopNoteTime = 0;
      this.shopTab = "upgrades";
      this.newRecipes = [];
      this.tilePress = new Array(INGREDIENTS.length).fill(0);
      this.tileHover = new Array(INGREDIENTS.length).fill(0);
      this.floats = [];
      this.flying = [];
      this.previews = /* @__PURE__ */ new Map();
      /** "new" opens the café when done; "edit" goes back to the title. */
      this.baristaMode = "new";
      this.baristaMood = "normal";
      this.baristaMoodTime = 0;
      this.baristaHop = 0;
      this.baristaSweat = 0;
      this.titleButtons = [];
      this.playButtons = [];
      this.pauseButtons = [];
      this.summaryButtons = [];
      this.baristaButtons = [];
      this.toggleButtons = [];
      this.buyButtons = /* @__PURE__ */ new Map();
      this.tabButtons = /* @__PURE__ */ new Map();
      this.displayCoins = this.progress.coins;
      this.buildButtons();
      this.makeTitleGuests();
    }
    // =====================================================================================
    // Setup
    // =====================================================================================
    buildButtons() {
      this.continueButton = new Button(440, 548, 400, 56, "", GREEN2, () => this.continueGame());
      this.newButton = new Button(440, 616, 400, 50, "New caf\xE9", MUTED, () => this.newGame());
      this.myBaristaButton = new Button(1078, 14, 186, 56, "My barista", WOOD_DARK2, () => this.openBarista("edit"));
      this.myBaristaButton.custom = true;
      this.titleButtons.push(this.continueButton, this.newButton, this.myBaristaButton);
      this.baristaDoneButton = new Button(470, 560, 340, 54, "", GREEN2, () => this.finishBarista());
      this.baristaBackButton = new Button(470, 626, 340, 44, "Back to title   [Esc]", MUTED, () => this.goTo(() => this.showTitle()));
      this.baristaButtons.push(this.baristaDoneButton, this.baristaBackButton);
      this.trashButton = new Button(352, 726, 150, 50, "Trash", MUTED, () => this.trash());
      this.serveButton = new Button(516, 726, 248, 50, "Serve", GREEN2, () => this.serve());
      this.artButton = new Button(395, 456, 150, 34, "Latte art   [L]", rgb(176, 120, 84), () => this.startPour());
      this.playButtons.push(
        this.trashButton,
        this.serveButton,
        this.artButton,
        new Button(1180, 10, 84, 36, "Menu", rgb(120, 88, 64), () => this.openMenu())
      );
      this.pauseButtons.push(new Button(490, 298, 300, 50, "Resume   [Esc]", GREEN2, () => {
        this.paused = false;
      }));
      this.pauseButtons.push(new Button(490, 360, 300, 50, "Save game", rgb(96, 132, 160), () => {
        this.saveShift();
        this.pauseNote = "Game saved! You can pick up right here later.";
        this.pauseNoteTime = 3;
      }));
      this.closeEarlyButton = new Button(490, 422, 300, 50, "Close up early", ORANGE2, () => this.closeEarly());
      this.pauseButtons.push(this.closeEarlyButton);
      this.pauseButtons.push(new Button(490, 484, 300, 50, "Save & quit to title", MUTED, () => {
        this.saveShift();
        this.paused = false;
        this.goTo(() => this.showTitle());
      }));
      const music = new Button(16, 14, 118, 34, "", MUTED, () => this.audio.toggleMusic());
      const sound = new Button(142, 14, 118, 34, "", MUTED, () => this.audio.toggleSound());
      this.titleButtons.push(music, sound);
      const pauseMusic = new Button(490, 556, 145, 40, "", MUTED, () => this.audio.toggleMusic());
      const pauseSound = new Button(645, 556, 145, 40, "", MUTED, () => this.audio.toggleSound());
      this.pauseButtons.push(pauseMusic, pauseSound);
      this.toggleButtons.push(music, pauseMusic, sound, pauseSound);
      let tabX = 526;
      const tabs = [
        ["upgrades", "Upgrades"],
        ["staff", "Staff"],
        ["regulars", "Regulars"],
        ["decor", "Decorate"],
        ["barista", "Barista"]
      ];
      for (const [tab, label] of tabs) {
        const button = new Button(tabX, 114, 132, 36, label, MUTED, () => {
          this.shopTab = tab;
        });
        this.tabButtons.set(tab, button);
        this.summaryButtons.push(button);
        tabX += 138;
      }
      let rowY = 164;
      for (const upgrade2 of UPGRADES) {
        const buy = new Button(1104, rowY + 5, 108, 34, "", ORANGE2, () => this.buy(upgrade2));
        this.buyButtons.set(upgrade2, buy);
        this.summaryButtons.push(buy);
        rowY += 46;
      }
      this.hireButton = new Button(760, 340, 250, 48, "", GREEN2, () => this.toggleWaitress());
      this.summaryButtons.push(this.hireButton);
      this.openDayButton = new Button(72, 668, 366, 54, "Head home   [Enter]", GREEN2, () => this.goTo(() => this.showHome()));
      this.summaryButtons.push(this.openDayButton);
      this.summaryButtons.push(new Button(
        72,
        604,
        366,
        44,
        "Save & quit to title   [Esc]",
        MUTED,
        () => this.saveAndQuitFromSummary()
      ));
    }
    makeTitleGuests() {
      this.titleGuests.length = 0;
      SLOT_X.forEach((x, i) => {
        const guest = new Customer(false, i, x, RECIPES[randInt(RECIPES.length)], null, 1);
        guest.x = guest.spotX;
        guest.state = "served";
        this.titleGuests.push(guest);
      });
      for (const seat of [0, 3]) {
        const guest = new Customer(true, seat, SEAT_X[seat], recipeById("LATTE"), null, 1);
        guest.x = guest.spotX;
        guest.state = "served";
        guest.tableItems.push(this.preview(recipeById(seat === 0 ? "LATTE" : "CAPPUCCINO")));
        this.titleGuests.push(guest);
      }
    }
    preview(recipe2) {
      let d = this.previews.get(recipe2);
      if (!d) {
        d = Drink.of(recipe2);
        this.previews.set(recipe2, d);
      }
      return d;
    }
    // =====================================================================================
    // Loop
    // =====================================================================================
    update(dt) {
      this.time += dt;
      if (this.transition) {
        this.transitionT += dt * 4.5;
        if (this.transitionT >= 1) {
          const action = this.transition;
          this.transition = null;
          action();
          this.fadeIn = 1;
        }
      } else {
        this.fadeIn = Math.max(0, this.fadeIn - dt * 3.5);
      }
      for (const button of this.activeButtons()) {
        const over = button.hit(this.mouseX, this.mouseY) ? 1 : 0;
        button.hover += (over - button.hover) * Math.min(1, dt * 14);
      }
      INGREDIENTS.forEach((item2, i) => {
        this.tilePress[i] = Math.max(0, this.tilePress[i] - dt * 6);
        const over = this.scene === "playing" && item2.station === this.stationTab && contains(tileRect(item2), this.mouseX, this.mouseY) ? 1 : 0;
        this.tileHover[i] += (over - this.tileHover[i]) * Math.min(1, dt * 14);
      });
      this.displayCoins += (this.progress.coins - this.displayCoins) * Math.min(1, dt * 6);
      if (Math.abs(this.progress.coins - this.displayCoins) < 0.5) this.displayCoins = this.progress.coins;
      this.messageTime -= dt;
      this.shopNoteTime -= dt;
      this.pauseNoteTime -= dt;
      this.baristaMoodTime -= dt;
      if (this.baristaMoodTime <= 0) this.baristaMood = "normal";
      this.baristaHop = Math.max(0, this.baristaHop - dt * 2.2);
      this.baristaSweat = Math.max(0, this.baristaSweat - dt * 0.8);
      this.cupHintFlash = Math.max(0, this.cupHintFlash - dt);
      this.plateHintFlash = Math.max(0, this.plateHintFlash - dt);
      for (const f of this.floats) f.age += dt;
      this.floats = this.floats.filter((f) => f.age <= 1.4);
      if (this.scene === "playing" && !this.paused && !this.tutorial && !this.transition) {
        this.updateDay(dt);
      }
      if (this.scene === "playing" && !this.paused) this.bannerTime += dt;
      if (this.scene === "home" && !this.transition) this.home.update(dt);
    }
    updateDay(dt) {
      this.dayTime += dt;
      this.drink.update(dt);
      if (this.pour) {
        if (this.pour.running) {
          this.pour.fill += dt / POUR_TIME;
          if (this.pour.fill >= 1) {
            this.pour.fill = 1;
            this.finishPour();
          }
        } else if (this.pour.result > 0) {
          this.pour.result -= dt;
          if (this.pour.result <= 0) this.pour = null;
        }
      }
      this.plate.update(dt);
      this.carrying = Math.max(0, this.carrying - dt);
      if (this.progress.waitress) this.waitress.update(dt);
      const open = this.dayTime < DAY_LENGTH;
      if (open) {
        this.spawnTimer -= dt;
        if (this.activeCustomerCount() === 0) this.spawnTimer = Math.min(this.spawnTimer, 1.2);
        if (this.spawnTimer <= 0 && (this.freeSpot(false) >= 0 || this.freeSpot(true) >= 0)) {
          this.spawnCustomer();
          this.spawnTimer = 6 + Math.random() * 4 - Math.min(2.5, (this.progress.day - 1) * 0.25);
        }
      }
      for (const c of [...this.customers]) {
        const arrived = c.update(dt);
        if (arrived && !this.selected) this.selected = c;
        if (c.isWaiting() && c.patience <= 0) this.walkout(c);
      }
      for (let i = this.customers.length - 1; i >= 0; i--) {
        if (this.customers[i].gone) this.customers.splice(i, 1);
      }
      for (const f of [...this.flying]) {
        f.age += dt;
        if (f.age >= f.duration) {
          this.flying.splice(this.flying.indexOf(f), 1);
          f.onArrive?.();
        }
      }
      if (this.selected && !this.selected.isWaiting()) this.selected = null;
      if (!this.selected) this.autoSelect();
      if (!open && this.customers.length === 0 && this.flying.length === 0 && this.waitress.isIdle()) {
        this.endDay();
      }
    }
    activeCustomerCount() {
      return this.customers.filter((c) => c.state !== "leaving").length;
    }
    freeSpot(seated) {
      const count = seated ? SEAT_X.length : SLOT_X.length;
      const taken = new Array(count).fill(false);
      for (const c of this.customers) {
        if (c.seated === seated && c.state !== "leaving") taken[c.spot] = true;
      }
      const free = [];
      for (let i = 0; i < count; i++) if (!taken[i]) free.push(i);
      if (free.length === 0) return -1;
      return seated ? free[randInt(free.length)] : free[0];
    }
    /** New recipes are three times as likely to be ordered, so the player gets to try them. */
    pick(options) {
      const weighted = [];
      for (const r of options) {
        weighted.push(r);
        if (this.newRecipes.includes(r)) weighted.push(r, r);
        if (r === this.special) weighted.push(r, r);
      }
      return weighted[randInt(weighted.length)];
    }
    /** A regular who hasn't been in today, now and then. */
    pickRegular() {
      const p = this.progress;
      if (this.tutorial || Math.random() > 0.25) return null;
      const around = REGULARS.filter((r) => r.from <= p.day && !p.regularsToday.includes(r.id) && !this.customers.some((c) => c.regular === r));
      return around.length === 0 ? null : around[randInt(around.length)];
    }
    /** A regular orders one of their favourites: usually the fanciest one the café can make. */
    favouriteOf(regular) {
      const can = regular.favourites.map((id) => RECIPES.find((r) => r.id === id)).filter((r) => r !== void 0 && this.progress.canMake(r));
      if (can.length === 0) return null;
      return Math.random() < 0.6 ? can[can.length - 1] : can[randInt(can.length)];
    }
    spawnCustomer() {
      const slot = this.freeSpot(false);
      const seat = this.freeSpot(true);
      const sit = seat >= 0 && (slot < 0 || Math.random() < 0.45);
      const menu = this.progress.menu();
      const regular = this.pickRegular();
      const favourite = regular ? this.favouriteOf(regular) : null;
      const drinks = menu.filter((r) => !r.dessert);
      const desserts = menu.filter((r) => r.dessert);
      let drinkOrder = null;
      let dessertOrder = null;
      const roll = Math.random();
      if (desserts.length === 0 || roll >= 0.5) {
        drinkOrder = this.pick(drinks);
      } else if (roll < 0.2) {
        dessertOrder = this.pick(desserts);
      } else {
        drinkOrder = this.pick(drinks);
        dessertOrder = this.pick(desserts);
      }
      if (drinkOrder && this.progress.day >= 2 && canAddShot(drinkOrder) && Math.random() < 0.22) {
        drinkOrder = withExtraShot(drinkOrder);
      }
      if (favourite) {
        drinkOrder = favourite.dessert ? null : favourite;
        dessertOrder = favourite.dessert ? favourite : null;
      }
      if (regular) this.progress.regularsToday.push(regular.id);
      const steps = (drinkOrder?.steps.length ?? 0) + (dessertOrder?.steps.length ?? 0);
      const patience = (30 + steps * 5.5) * (this.progress.has(upgradeById("COMFY_CHAIRS")) ? 1.3 : 1) * (1 + this.progress.coziness() / 100) * (sit ? 1.25 : 1) * (regular ? 1.15 : 1) * Math.max(0.72, 1 - (this.progress.day - 1) * 0.025);
      const spot = sit ? seat : slot;
      const spotX = sit ? SEAT_X[seat] : SLOT_X[slot];
      this.customers.push(new Customer(sit, spot, spotX, drinkOrder, dessertOrder, patience, regular));
      this.audio.play("door");
    }
    autoSelect() {
      let best = null;
      for (const c of this.customers) {
        if (c.isWaiting() && (!best || c.patience < best.patience)) best = c;
      }
      this.selected = best;
    }
    // =====================================================================================
    // Barista actions
    // =====================================================================================
    busyCarrying() {
      if (this.carrying > 0) {
        this.say("Hang on, you're carrying an order to a table!", SOFT_INK2);
        this.audio.play("nope");
        return true;
      }
      return false;
    }
    addIngredient(item2) {
      this.tilePress[INGREDIENTS.indexOf(item2)] = 1;
      this.stationTab = item2.station;
      if (this.busyCarrying()) return;
      if (!this.progress.isUnlocked(item2)) {
        const from = unlockerOf(item2);
        this.say(`${item2.label} comes with the ${from ? from.title : "next upgrade"}.`, SOFT_INK2);
        this.audio.play("nope");
        return;
      }
      const dessert = item2.station === "desserts";
      const target = dessert ? this.plate : this.drink;
      if (isBase(item2)) {
        if (target.hasCup) {
          this.say(dessert ? "You already have a plate out. Trash it to start over." : "You're already holding a cup. Trash it to start over.", SOFT_INK2);
          this.flash(dessert);
          return;
        }
        target.setCup(item2);
        this.lastTouched = target;
        this.audio.play(dessert ? "plate" : "cup");
        return;
      }
      if (!target.hasCup) {
        this.say(dessert ? "Grab a plate first (5)." : "Grab a cup first: Mug (1) or Glass (2).", ORANGE2);
        this.flash(dessert);
        return;
      }
      if (target.isFull) {
        this.say(dessert ? "That plate is full!" : "That cup is full!", ORANGE2);
        this.flash(dessert);
        return;
      }
      target.add(item2);
      this.lastTouched = target;
      this.audio.play(INGREDIENT_SOUND[item2.kind]);
    }
    flash(dessert) {
      this.audio.play("nope");
      if (dessert) this.plateHintFlash = 1.2;
      else this.cupHintFlash = 1.2;
    }
    trashTarget() {
      if (this.lastTouched.hasCup) return this.lastTouched;
      return this.drink.hasCup ? this.drink : this.plate.hasCup ? this.plate : null;
    }
    /** Throws away whichever cup or plate was touched last. */
    trash() {
      if (this.carrying > 0) return;
      const target = this.trashTarget();
      if (!target) return;
      const isPlate = target === this.plate;
      this.audio.play("trash");
      this.addFloat("Tossed", isPlate ? PLATE_X : CUP_X, ITEM_BOTTOM - 150, SOFT_INK2, 15);
      if (isPlate) {
        this.plate = new Drink();
        this.lastTouched = this.drink;
      } else {
        this.drink = new Drink();
        this.lastTouched = this.plate;
      }
    }
    serve() {
      if (this.busyCarrying()) return;
      const guest = this.selected;
      if (!guest) {
        this.say(this.customers.length === 0 ? "No one is waiting yet." : "Click a guest to choose who this is for.", SOFT_INK2);
        this.audio.play("nope");
        return;
      }
      const wantsDrink = guest.drinkOrder !== null;
      const wantsDessert = guest.dessertOrder !== null;
      if (guest.drinkOrder && !this.drink.hasCup) {
        this.say(`Make ${guest.name}'s ${guest.drinkOrder.title} first.`, SOFT_INK2);
        this.audio.play("nope");
        this.cupHintFlash = 1.2;
        return;
      }
      if (guest.dessertOrder && !this.plate.hasCup) {
        this.say(`${guest.name} is still waiting on the ${guest.dessertOrder.title}.`, SOFT_INK2);
        this.audio.play("nope");
        this.plateHintFlash = 1.2;
        return;
      }
      const drinkVerdict = guest.drinkOrder ? judge(this.drink.steps(), guest.drinkOrder.steps) : "perfect";
      const dessertVerdict = guest.dessertOrder ? judge(this.plate.steps(), guest.dessertOrder.steps) : "perfect";
      const bubbleY = guest.seated ? 104 : 110;
      if (drinkVerdict === "wrong" || dessertVerdict === "wrong") {
        guest.react("confused");
        guest.patience = Math.max(0, guest.patience - guest.maxPatience * 0.2);
        const problems = [];
        if (drinkVerdict === "wrong") {
          problems.push(difference(this.drink.steps(), guest.drinkOrder.steps));
          this.drink = new Drink();
        }
        if (dessertVerdict === "wrong") {
          problems.push(difference(this.plate.steps(), guest.dessertOrder.steps));
          this.plate = new Drink();
        }
        this.say(`"That's not what I ordered!"  ${problems.join(" / ")}`, RED);
        this.perfectRun = 0;
        this.addFloat("Wrong order", guest.x, bubbleY, RED, 18);
        this.audio.play("wrong");
        this.baristaSweat = 1.6;
        return;
      }
      const allPerfect = drinkVerdict === "perfect" && dessertVerdict === "perfect";
      const price = guest.price();
      let tip = 0;
      if (allPerfect) {
        const hurry = 0.25 + 0.75 * guest.patienceFraction();
        const bonus = (this.progress.has(upgradeById("TIP_JAR")) ? 1.5 : 1) * (guest.seated && this.progress.waitress ? 1.2 : 1) * (1 + this.progress.comfort() / 100) * (guest.regular ? 1 + 0.1 * this.progress.hearts(guest.regular.id) : 1);
        tip = Math.round(price * hurry * bonus);
        this.perfect++;
        this.addFloat(`Perfect!  +$${price + tip}`, guest.x, bubbleY, GREEN2, 18);
        this.say(`${guest.name} loves it! $${price} + $${tip} tip`, GREEN2);
        this.audio.play("perfect");
        this.setBaristaMood("delighted");
      } else {
        this.addFloat(`+$${price}`, guest.x, bubbleY, INK4, 18);
        this.say("Right order, but some steps were out of order, so no tip.", SOFT_INK2);
        this.audio.play("good");
        this.baristaHop = 1;
      }
      const art2 = wantsDrink ? this.drink.art : null;
      const artTip = art2 ? artBonus(art2.quality) : 0;
      if (artTip > 0) {
        tip += artTip;
        this.addFloat(`Latte art!  +$${artTip}`, guest.x, bubbleY - 26, rgb(176, 120, 84), 15);
      }
      const ordered = guest.drinkOrder?.base ?? guest.drinkOrder;
      const specialBonus = ordered && this.special && ordered.id === this.special.id ? SPECIAL_BONUS : 0;
      if (specialBonus > 0) {
        this.earned += specialBonus;
        this.progress.coins += specialBonus;
        this.addFloat(`Seasonal special  +$${specialBonus}`, guest.x, bubbleY - 48, seasonOf(this.progress.day).color, 14);
      }
      const reaction = allPerfect || art2?.quality === "perfect" ? "heart" : "smile";
      this.served++;
      this.earned += price;
      this.tips += tip;
      this.progress.coins += price + tip;
      this.perfectRun = allPerfect ? this.perfectRun + 1 : 0;
      if (guest.regular) this.befriend(guest, allPerfect ? 2 : 1);
      this.trackGoals(guest, allPerfect, art2?.quality ?? null, specialBonus > 0);
      this.drink.settle();
      this.plate.settle();
      const items = [];
      const fromX = [];
      if (wantsDrink) {
        items.push(this.drink);
        fromX.push(CUP_X);
        this.drink = new Drink();
      }
      if (wantsDessert) {
        items.push(this.plate);
        fromX.push(PLATE_X);
        this.plate = new Drink();
      }
      this.lastTouched = this.drink;
      const fly = (item2, from, toX, toBottom, toScale, duration, onArrive) => {
        this.flying.push({ item: item2, fromX: from, toX, toBottom, toScale, duration, onArrive, age: 0 });
      };
      if (!guest.seated) {
        guest.serve(reaction, 0.6);
        items.forEach((item2, i) => {
          const offset = items.length > 1 ? i === 0 ? -18 : 18 : 0;
          fly(item2, fromX[i], guest.x + offset, 300, 0.45, 0.5, null);
        });
      } else if (this.progress.waitress) {
        guest.awaitDelivery();
        items.forEach((item2, i) => fly(item2, fromX[i], WAITRESS_HOME_X + 20 * i, 300, 0.3, 0.4, null));
        this.waitress.deliver(items, tableOf(guest.spot), () => {
          guest.tableItems.push(...items);
          guest.serve(reaction, 3.5);
        });
        this.addFloat(`${WAITRESS_NAME} will take it over`, WAITRESS_HOME_X, 196, SOFT_INK2, 13);
      } else {
        guest.awaitDelivery();
        this.carrying = CARRY_SECONDS;
        items.forEach((item2, i) => {
          const last = i === items.length - 1;
          fly(item2, fromX[i], tableItemX(guest, i), 256, 0.26, CARRY_SECONDS, () => {
            guest.tableItems.push(item2);
            if (last) guest.serve(reaction, 3.5);
          });
        });
      }
      this.selected = null;
      this.autoSelect();
      this.saveShift();
    }
    walkout(c) {
      c.walkOut("storm");
      this.walkouts++;
      this.addFloat("Left unhappy", c.x, c.seated ? 104 : 110, RED, 15);
      this.say(`${c.name} got tired of waiting.`, RED);
      this.perfectRun = 0;
      if (c.regular) this.befriend(c, -1);
      for (const goal of this.progress.goals) {
        if (goal.done) continue;
        if (goal.kind === "calm") goal.failed = true;
        if (goal.kind === "run") goal.count = 0;
      }
      this.audio.play("walkout");
      this.setBaristaMood("grumpy");
      if (this.selected === c) this.selected = null;
      this.saveShift();
    }
    // ------------------------------------------------------------------ latte art
    startPour() {
      if (!this.drink.canHaveArt || this.carrying > 0) return;
      const designs = DESIGNS.filter((d) => d.from <= this.progress.day);
      if (!designs.some((d) => d.id === this.artDesign)) this.artDesign = designs[0].id;
      this.pour = { fill: 0, running: false, result: 0 };
      this.audio.play("click");
    }
    /** The first tap starts pouring; the second stops it and the art is judged. */
    tapPour() {
      const pour = this.pour;
      if (!pour || pour.result > 0) return;
      if (!pour.running) {
        pour.running = true;
        this.audio.play("pour");
      } else {
        this.finishPour();
      }
    }
    finishPour() {
      const pour = this.pour;
      pour.running = false;
      const quality = judgePour(pour.fill);
      this.drink.art = { design: this.artDesign, quality };
      pour.result = 1.2;
      const title = DESIGNS.find((d) => d.id === this.artDesign).title.toLowerCase();
      if (quality === "perfect") {
        this.audio.play("perfect");
        this.say(`A perfect ${title}! That's worth a bonus tip.`, GREEN2);
      } else if (quality === "good") {
        this.audio.play("good");
        this.say(`A pretty good ${title}. A small bonus tip.`, INK4);
      } else {
        this.audio.play("pop");
        this.say(pour.fill >= 1 ? "Whoops, too much milk! A happy blob." : "Too little milk... a happy blob.", SOFT_INK2);
      }
    }
    pourRects() {
      const designs = DESIGNS.filter((d) => d.from <= this.progress.day);
      return {
        panel: { x: 330, y: 372, w: 470, h: 344 },
        chips: designs.map((_, i) => ({ x: 352 + i * 70, y: 418, w: 62, h: 62 }))
      };
    }
    pressPour(x, y) {
      const pour = this.pour;
      const { chips, panel } = this.pourRects();
      if (!contains(panel, x, y)) {
        if (!pour.running && pour.result <= 0) this.pour = null;
        return;
      }
      const designs = DESIGNS.filter((d) => d.from <= this.progress.day);
      for (let i = 0; i < chips.length; i++) {
        if (contains(chips[i], x, y)) {
          if (!pour.running && pour.result <= 0) {
            this.artDesign = designs[i].id;
            this.audio.play("click");
          }
          return;
        }
      }
      this.tapPour();
    }
    drawPourPanel(g) {
      const pour = this.pour;
      const { chips, panel } = this.pourRects();
      card(g, panel.x, panel.y, panel.w, panel.h, 22, PAPER, LINE2);
      text(g, "LATTE ART", panel.x + 22, panel.y + 30, BOLD_112, SOFT_INK2);
      rightAligned(g, "Esc to cancel", panel.x + panel.w - 22, panel.y + 30, TINY2, SOFT_INK2);
      const designs = DESIGNS.filter((d) => d.from <= this.progress.day);
      const surface = this.drink.blend ? mix(this.drink.blend, rgb(150, 100, 64), 0.4) : rgb(150, 100, 64);
      designs.forEach((d, i) => {
        const r = chips[i];
        const on = d.id === this.artDesign;
        fillRRect(g, r.x, r.y, r.w, r.h, 14, on ? rgb(236, 246, 230) : WHITE);
        setStroke(g, on ? GREEN2 : LINE2, on ? 2.5 : 1.2, false);
        strokeRRect(g, r.x, r.y, r.w, r.h, 14);
        fillEllipse(g, r.x + 9, r.y + 6, 44, 44, surface);
        g.save();
        g.translate(r.x + 31, r.y + 28);
        drawLatteArt(g, { design: d.id, quality: "perfect" }, 19, 1, surface);
        g.restore();
        centered(g, `${i + 1} ${d.title}`, r.x + r.w / 2, r.y + r.h - 3, TINY2, INK4);
      });
      const locked = DESIGNS.find((d) => d.from > this.progress.day);
      if (locked) {
        text(g, `\u{1F512} ${locked.title}`, 686, 640, BOLD_112, SOFT_INK2);
        text(g, `unlocks on day ${locked.from}`, 686, 656, TINY2, SOFT_INK2);
      }
      const cx = 480, cy = 594;
      fillEllipse(g, cx - 92, cy - 92, 184, 184, rgb(236, 228, 216));
      fillEllipse(g, cx - 76, cy - 76, 152, 152, WHITE);
      fillEllipse(g, cx - 66, cy - 66, 132, 132, surface);
      fillEllipse(g, cx - 66, cy - 66, 132, 132, alpha(rgb(255, 240, 210), 0.12));
      if (this.drink.art) {
        g.save();
        g.translate(cx, cy);
        drawLatteArt(g, this.drink.art, 58, 1, surface);
        g.restore();
      } else if (pour.running || pour.fill > 0) {
        g.save();
        g.translate(cx, cy);
        drawLatteArt(g, { design: this.artDesign, quality: "good" }, 58, pour.fill / ((SWEET_LOW + SWEET_HIGH) / 2), surface);
        g.restore();
        if (pour.running) {
          fillRRect(g, cx - 3, cy - 104, 6, 104, 3, rgb(252, 246, 236));
        }
      }
      const mx = 640, my = 432, mw = 30, mh = 250;
      fillRRect(g, mx, my, mw, mh, 12, rgb(240, 230, 214));
      const band = (lo, hi, c) => fillRect(g, mx, my + mh * (1 - hi), mw, mh * (hi - lo), c);
      band(SWEET_LOW, SWEET_HIGH, rgb(170, 214, 160));
      band(PERFECT_LOW, PERFECT_HIGH, rgb(110, 176, 110));
      const level = my + mh * (1 - pour.fill);
      fillRRect(g, mx + 4, level, mw - 8, my + mh - level, 8, alpha(rgb(252, 246, 236), 0.95));
      setStroke(g, INK4, 2, false);
      g.beginPath();
      g.moveTo(mx - 8, level);
      g.lineTo(mx + mw + 8, level);
      g.stroke();
      setStroke(g, LINE2, 1.4, false);
      strokeRRect(g, mx, my, mw, mh, 12);
      const help = pour.result > 0 ? this.drink.art?.quality === "perfect" ? "Perfect!  +$3 tip" : this.drink.art?.quality === "good" ? "Pretty good!  +$1 tip" : "A happy blob. No bonus." : pour.running ? "Tap again in the green!" : "Tap L, Space or click to pour";
      const helpLines = wrap(g, help, BOLD_132, 100);
      helpLines.forEach((l, i) => text(g, l, 686, 456 + i * 17, BOLD_132, pour.result > 0 && this.drink.art?.quality !== "messy" ? GREEN2 : INK4));
      const lines = pour.running ? ["Stop in the", "dark green", "for perfect."] : ["Pick a design,", "then pour.", "Then serve!"];
      lines.forEach((l, i) => text(g, l, 686, 470 + helpLines.length * 17 + i * 18, TINY2, SOFT_INK2));
    }
    /** Friendship with a regular goes up (or down after a walkout). A new heart brings a thank-you. */
    befriend(guest, points) {
      const p = this.progress;
      const r = guest.regular;
      const before = p.friends.get(r.id) ?? 0;
      const after = Math.max(0, Math.min(MAX_HEARTS * POINTS_PER_HEART, before + points));
      p.friends.set(r.id, after);
      if (points < 0) return;
      const hearts = heartsFor(after);
      const rewarded = p.friendGifts.get(r.id) ?? 0;
      if (hearts <= rewarded) {
        if (after > before && hearts < MAX_HEARTS) this.addFloat("+\u2665", guest.x + 40, guest.seated ? 150 : 130, rgb(226, 96, 120), 20);
        return;
      }
      p.friendGifts.set(r.id, hearts);
      const gift = heartGift(hearts);
      p.coins += gift;
      this.tips += gift;
      this.bannerTitle = `${r.name}  ${"\u2665".repeat(hearts)}${"\u2661".repeat(MAX_HEARTS - hearts)}`;
      this.bannerText = `${r.lines[hearts - 1]}  +$${gift}`;
      if (hearts === MAX_HEARTS) {
        p.furniture.set(r.gift, p.ownedCount(r.gift) + 1);
        this.bannerText = `${r.lines[hearts - 1]}  You got ${r.giftTitle} for your home!`;
      }
      this.bannerTime = 0;
      this.addFloat(`\u2665 ${hearts}`, guest.x + 40, guest.seated ? 150 : 130, rgb(226, 96, 120), 24);
      this.audio.play("gift");
    }
    /** Moves today's goals along after a serve, and pays out any that are finished. */
    trackGoals(guest, perfect, art2, special) {
      const p = this.progress;
      for (const goal of p.goals) {
        if (goal.done || goal.failed) continue;
        switch (goal.kind) {
          case "serve":
            goal.count++;
            break;
          case "perfect":
            if (perfect) goal.count++;
            break;
          case "tips":
            goal.count = this.tips;
            break;
          case "drink": {
            const ordered = guest.drinkOrder?.base ?? guest.drinkOrder;
            if (ordered?.id === goal.recipe) goal.count++;
            break;
          }
          case "dessert":
            if (guest.dessertOrder) goal.count++;
            break;
          case "regular":
            if (guest.regular) goal.count++;
            break;
          case "run":
            goal.count = this.perfectRun;
            break;
          case "calm":
            goal.count++;
            break;
          case "art":
            if (art2 === "perfect" || art2 === "good") goal.count++;
            break;
          case "special":
            if (special) goal.count++;
            break;
        }
        if (goal.count >= goal.target) {
          goal.count = goal.target;
          goal.done = true;
          p.coins += goal.reward;
          this.addFloat(`Goal done!  +$${goal.reward}`, 1136, 300, GREEN2, 17);
          this.say(`Goal complete: ${goalLabel(goal)}. +$${goal.reward}`, GREEN2);
          this.audio.play("gift");
        }
      }
    }
    setBaristaMood(mood) {
      this.baristaMood = mood;
      this.baristaMoodTime = 1.4;
      if (mood === "delighted") this.baristaHop = 1;
    }
    say(message, color) {
      this.message = message;
      this.messageColor = color;
      this.messageTime = 3.2;
    }
    addFloat(message, x, y, color, size) {
      this.floats.push({ text: message, x, y, color, size, age: 0 });
    }
    // =====================================================================================
    // Days, saving and the shop
    // =====================================================================================
    showTitle() {
      this.progress = Progress.load();
      this.displayCoins = this.progress.coins;
      this.confirmNew = false;
      this.waitress.reset();
      this.makeTitleGuests();
      this.scene = "title";
    }
    /** Continue resumes a saved shift; between days it goes home, where sleeping starts the next one. */
    continueGame() {
      const p = this.progress;
      if (p.inShift || p.day === 1) this.goTo(() => this.startDay());
      else this.goTo(() => this.showHome());
    }
    showHome() {
      this.floats = [];
      this.home.enter();
      this.scene = "home";
    }
    /** The home's bed: sleep, and the next shift starts. */
    goToWork() {
      this.goTo(() => this.startDay());
    }
    quitToTitle() {
      this.progress.save();
      this.goTo(() => this.showTitle());
    }
    newGame() {
      if (!this.progress.isFresh() && !this.confirmNew) {
        this.confirmNew = true;
        return;
      }
      this.progress = new Progress();
      this.progress.save();
      this.displayCoins = 0;
      this.openBarista("new");
    }
    /** The barista creator: "new" before the first shift, "edit" from the title. */
    openBarista(mode) {
      this.baristaMode = mode;
      this.customizer.part = "body";
      this.shopNote = "";
      this.shopNoteTime = 0;
      this.goTo(() => {
        this.scene = "barista";
      });
    }
    finishBarista() {
      this.progress.save();
      if (this.baristaMode === "new") this.goTo(() => this.startDay());
      else this.goTo(() => this.showTitle());
    }
    startDay() {
      this.scene = "playing";
      this.customers.length = 0;
      this.flying = [];
      this.floats = [];
      this.waitress.reset();
      this.selected = null;
      this.drink = new Drink();
      this.plate = new Drink();
      this.lastTouched = this.drink;
      this.stationTab = "drinks";
      this.carrying = 0;
      this.dayTime = 0;
      this.spawnTimer = 0.6;
      this.served = 0;
      this.perfect = 0;
      this.walkouts = 0;
      this.earned = 0;
      this.tips = 0;
      this.paused = false;
      this.message = "";
      this.messageTime = 0;
      this.newRecipes = [];
      for (const upgrade2 of this.progress.fresh) {
        for (const r of recipesNeeding(upgrade2)) {
          if (this.progress.canMake(r) && !this.newRecipes.includes(r)) this.newRecipes.push(r);
        }
      }
      this.progress.fresh.clear();
      const p = this.progress;
      if (p.regularsDay !== p.day) {
        p.regularsDay = p.day;
        p.regularsToday = [];
      }
      if (p.goalsDay !== p.day) {
        p.goalsDay = p.day;
        p.goals = makeGoals(
          p.day,
          p.menu(),
          this.newRecipes,
          REGULARS.some((r) => r.from <= p.day),
          specialFor(p.day, (r) => p.canMake(r)) !== null
        );
      }
      this.perfectRun = 0;
      this.pour = null;
      this.special = specialFor(p.day, (r) => p.canMake(r));
      this.bannerTitle = `Day ${this.progress.day}`;
      if (this.newRecipes.length > 0) {
        this.bannerText = `New on the menu: ${this.newRecipes.map((r) => r.title).join(", ")}`;
      } else {
        const comfort = this.progress.comfort();
        this.bannerText = this.progress.day === 1 ? "Your first shift. Apron on!" : comfort > 0 ? `Well rested! Tips are ${comfort}% bigger today.` : "The caf\xE9 is open. Let's brew!";
      }
      const season = seasonOf(p.day);
      if (dayOfSeason(p.day) === 1 && p.day > 1 && this.newRecipes.length === 0) {
        this.bannerTitle = `${season.title} is here!  \xB7  Day ${p.day}`;
        this.bannerText = this.special ? `Seasonal special: ${this.special.title} earns $${SPECIAL_BONUS} extra all week.` : "A new season at the caf\xE9.";
      }
      this.bannerTime = 0;
      this.tutorial = this.progress.day === 1 && this.progress.totalServed === 0;
      if (this.progress.inShift) {
        this.dayTime = Math.min(this.progress.shiftTime, DAY_LENGTH);
        this.served = this.progress.shiftServed;
        this.perfect = this.progress.shiftPerfect;
        this.walkouts = this.progress.shiftWalkouts;
        this.earned = this.progress.shiftEarned;
        this.tips = this.progress.shiftTips;
        this.tutorial = false;
        this.bannerText = this.dayTime >= DAY_LENGTH ? "Picking up where you left off. Time to close up!" : "Welcome back! Picking up where you left off.";
      }
    }
    /** Saves the shift so far (coins, stats and the clock), so Continue resumes it. */
    saveShift() {
      if (this.scene !== "playing") return;
      const p = this.progress;
      p.inShift = true;
      p.shiftTime = this.dayTime;
      p.shiftServed = this.served;
      p.shiftPerfect = this.perfect;
      p.shiftWalkouts = this.walkouts;
      p.shiftEarned = this.earned;
      p.shiftTips = this.tips;
      p.save();
    }
    /** Called when the page is hidden or closed, so no progress is lost. */
    saveOnExit() {
      if (this.scene === "playing" && !this.transition) this.saveShift();
    }
    /** The tab was hidden mid-shift: save, and wait on the break menu rather than leave guests waiting. */
    onHidden() {
      this.saveOnExit();
      if (this.scene === "playing" && !this.paused && !this.tutorial && !this.transition) this.openMenu();
    }
    openMenu() {
      this.paused = true;
      this.confirmClose = false;
      this.pauseNoteTime = 0;
    }
    /** Ends the shift now: the doors close and any waiting guests head home without penalty. */
    closeEarly() {
      if (!this.confirmClose) {
        this.confirmClose = true;
        return;
      }
      this.confirmClose = false;
      this.paused = false;
      this.dayTime = Math.max(this.dayTime, DAY_LENGTH);
      for (const c of this.customers) {
        if (c.state === "entering" || c.isWaiting()) c.walkOut("none");
      }
      this.selected = null;
      this.drink = new Drink();
      this.plate = new Drink();
      this.lastTouched = this.drink;
      this.say("Closed early. Tidying up the counter...", SOFT_INK2);
    }
    endDay() {
      const p = this.progress;
      this.completedDay = p.day;
      const guests = this.served + this.walkouts;
      const score = guests === 0 ? 0 : (this.perfect + (this.served - this.perfect) * 0.6) / guests;
      this.stars = guests === 0 ? 0 : Math.max(1, Math.round(score * 5));
      this.wages = p.waitress ? Math.min(p.coins, WAITRESS_WAGE) : 0;
      p.coins -= this.wages;
      this.dayGoals = p.goals.map((g) => ({ ...g }));
      this.streakPaid = 0;
      this.streakBroken = 0;
      if (p.goals.length > 0 && p.goals.every((g) => g.done)) {
        p.streak++;
        p.bestStreak = Math.max(p.bestStreak, p.streak);
        this.streakPaid = streakBonus(p.streak);
        p.coins += this.streakPaid;
        this.audio.play("gift");
      } else {
        this.streakBroken = p.streak;
        p.streak = 0;
      }
      p.day++;
      p.totalServed += this.served;
      p.inShift = false;
      p.save();
      this.shopNote = "";
      this.shopTab = "upgrades";
      this.audio.play("close");
      this.goTo(() => {
        this.floats = [];
        this.scene = "summary";
      });
    }
    /** Everything is already saved at closing time and after each purchase; save once more and leave. */
    saveAndQuitFromSummary() {
      this.progress.save();
      this.goTo(() => this.showTitle());
    }
    note(message) {
      this.shopNote = message;
      this.shopNoteTime = 4;
    }
    buy(upgrade2) {
      const p = this.progress;
      if (p.has(upgrade2) || p.coins < upgrade2.cost) return;
      p.coins -= upgrade2.cost;
      p.owned.add(upgrade2);
      p.fresh.add(upgrade2);
      p.save();
      this.audio.play("buy");
      const titles = recipesNeeding(upgrade2).filter((r) => p.canMake(r)).map((r) => r.title);
      this.note(titles.length === 0 ? `${upgrade2.title} installed!` : `New recipes: ${titles.join(", ")}`);
    }
    toggleWaitress() {
      const p = this.progress;
      if (p.waitress) {
        p.waitress = false;
        p.save();
        this.note(`${WAITRESS_NAME} has hung up her apron. You can rehire her any time.`);
        return;
      }
      if (p.coins < WAITRESS_COST) {
        this.note(`You need $${WAITRESS_COST} to hire ${WAITRESS_NAME}.`);
        this.audio.play("nope");
        return;
      }
      p.coins -= WAITRESS_COST;
      p.waitress = true;
      p.save();
      this.audio.play("buy");
      this.note(`${WAITRESS_NAME} joins the team! She'll serve your seated guests.`);
    }
    buyOrUseDecor(item2) {
      const p = this.progress;
      if (p.look[item2.category] === item2) return;
      if (!p.ownsDecor(item2)) {
        if (p.coins < item2.cost) {
          this.note(`You need $${item2.cost} for the ${item2.title}.`);
          this.audio.play("nope");
          return;
        }
        p.coins -= item2.cost;
        p.decor.add(item2);
        this.note(`Bought the ${item2.title}! Your caf\xE9 feels cozier.`);
        this.audio.play("buy");
      } else {
        this.note(`Now using: ${item2.title}`);
        this.audio.play("equip");
      }
      p.look[item2.category] = item2;
      p.save();
    }
    goTo(action) {
      if (!this.transition) {
        this.transition = action;
        this.transitionT = 0;
      }
    }
    // =====================================================================================
    // Input
    // =====================================================================================
    activeButtons() {
      if (this.scene === "title") return this.titleButtons;
      if (this.scene === "barista") return this.baristaButtons;
      if (this.scene === "summary") return this.summaryButtons;
      if (this.scene === "home") return [];
      return this.paused ? this.pauseButtons : this.playButtons;
    }
    /** A click or tap at stage coordinates. */
    press(x, y) {
      this.mouseX = x;
      this.mouseY = y;
      if (this.transition) return;
      if (this.scene === "home") {
        this.home.press(x, y);
        return;
      }
      if (this.scene === "playing" && this.tutorial) {
        this.tutorial = false;
        return;
      }
      if (this.scene === "playing" && this.pour && !this.paused) {
        this.pressPour(x, y);
        return;
      }
      this.refreshButtons();
      for (const button of this.activeButtons()) {
        if (button.hit(x, y)) {
          this.audio.play("click");
          button.action();
          return;
        }
      }
      const origin = this.customizerOrigin();
      if (origin) {
        const result = this.customizer.press(x, y, origin[0], origin[1], this.progress);
        if (result) {
          this.audio.play(result.sound);
          if (result.note) this.note(result.note);
        }
        return;
      }
      if (this.scene === "summary" && this.shopTab === "decor") {
        const item2 = this.decorAt(x, y);
        if (item2) this.buyOrUseDecor(item2);
        return;
      }
      if (this.scene !== "playing" || this.paused) return;
      if (contains(DRINK_TAB, x, y)) {
        if (this.stationTab !== "drinks") this.audio.play("click");
        this.stationTab = "drinks";
        return;
      }
      if (contains(DESSERT_TAB, x, y)) {
        if (this.stationTab !== "desserts") this.audio.play("click");
        this.stationTab = "desserts";
        return;
      }
      for (const item2 of INGREDIENTS) {
        if (item2.station === this.stationTab && contains(tileRect(item2), x, y)) {
          this.addIngredient(item2);
          return;
        }
      }
      const guest = this.guestAt(x, y);
      if (guest) {
        if (guest !== this.selected) this.audio.play("click");
        this.selected = guest;
      }
    }
    /** Where the barista creator is drawn on this screen, or null when it isn't shown. */
    customizerOrigin() {
      if (this.scene === "barista") return [270, 150];
      if (this.scene === "summary" && this.shopTab === "barista") return [505, 172];
      return null;
    }
    guestAt(x, y) {
      for (const c of this.customers) {
        if (!c.isWaiting()) continue;
        const hit = c.seated ? Math.abs(x - c.x) < 32 && y > 96 && y < 290 : Math.abs(x - c.x) < 80 && y > 56 && y < 300;
        if (hit) return c;
      }
      return null;
    }
    /** A key press; returns true when the game used it (so the page should not). */
    key(key) {
      if (this.transition) return false;
      const enter = key === "Enter" || key === " ";
      if (key === "m" || key === "M") {
        this.audio.toggleMusic();
        return true;
      }
      switch (this.scene) {
        case "barista":
          if (enter) {
            this.audio.play("click");
            this.finishBarista();
            return true;
          }
          if (key === "Escape") {
            this.goTo(() => this.showTitle());
            return true;
          }
          return false;
        case "title":
          if (enter) {
            if (this.progress.isFresh()) this.newGame();
            else this.continueGame();
            return true;
          }
          return false;
        case "home":
          return this.home.key(key);
        case "summary":
          if (enter) {
            this.goTo(() => this.showHome());
            return true;
          }
          if (key === "Escape") {
            this.saveAndQuitFromSummary();
            return true;
          }
          return false;
        case "playing": {
          if (this.tutorial) {
            this.tutorial = false;
            return true;
          }
          if (this.pour && key === "Escape" && !this.paused) {
            this.pour = null;
            return true;
          }
          if (key === "Escape" || key === "p" || key === "P") {
            if (this.paused) this.paused = false;
            else this.openMenu();
            return true;
          }
          if (this.paused) return false;
          if (this.pour) {
            const design = DESIGNS.filter((d) => d.from <= this.progress.day)[Number(key) - 1];
            if (key === "Escape") this.pour = null;
            else if (design && !this.pour.running && this.pour.result <= 0) this.artDesign = design.id;
            else if (enter || key === "l" || key === "L") this.tapPour();
            return true;
          }
          if ((key === "l" || key === "L") && this.drink.canHaveArt) {
            this.startPour();
            return true;
          }
          if (enter) {
            this.serve();
          } else if (key === "Backspace" || key === "Delete") {
            this.trash();
          } else if (key === "Tab") {
            this.stationTab = this.stationTab === "drinks" ? "desserts" : "drinks";
          } else if (key.length === 1 && ingredientForKey(key)) {
            this.addIngredient(ingredientForKey(key));
          } else {
            return false;
          }
          return true;
        }
      }
    }
    /** The pointer or finger lifted: ends a furniture drag at home. */
    release() {
      if (this.scene === "home") this.home.release();
    }
    /** Whether the pointer is over something clickable, for the hand cursor. */
    wantsHand() {
      if (this.scene === "home") return this.home.wantsHand();
      const mx = this.mouseX, my = this.mouseY;
      if (this.activeButtons().some((b) => b.hit(mx, my))) return true;
      if (this.scene === "playing" && !this.paused) {
        if (INGREDIENTS.some((i) => i.station === this.stationTab && contains(tileRect(i), mx, my) && this.progress.isUnlocked(i))) {
          return true;
        }
        if (this.guestAt(mx, my) || contains(DRINK_TAB, mx, my) || contains(DESSERT_TAB, mx, my)) return true;
      }
      const origin = this.customizerOrigin();
      if (origin) return this.customizer.wantsHand(mx, my, origin[0], origin[1]);
      return this.scene === "summary" && this.shopTab === "decor" && this.decorAt(mx, my) !== null;
    }
    decorAt(x, y) {
      for (let c = 0; c < DECOR_CATEGORIES.length; c++) {
        const options = decorOptions(DECOR_CATEGORIES[c].id);
        for (let o = 0; o < options.length; o++) {
          if (contains(decorChip(c, o), x, y)) return options[o];
        }
      }
      return null;
    }
    /** Updates button labels and visibility for the current state. */
    refreshButtons() {
      const p = this.progress;
      for (const [upgrade2, buy] of this.buyButtons) {
        buy.visible = this.shopTab === "upgrades" && !p.has(upgrade2);
        buy.enabled = p.coins >= upgrade2.cost;
        buy.label = `$${upgrade2.cost}`;
      }
      this.hireButton.visible = this.shopTab === "staff";
      this.hireButton.enabled = p.waitress || p.coins >= WAITRESS_COST;
      this.hireButton.label = p.waitress ? "Let her go" : `Hire for $${WAITRESS_COST}`;
      this.hireButton.color = p.waitress ? MUTED : GREEN2;
      for (const [tab, button] of this.tabButtons) {
        button.color = tab === this.shopTab ? WOOD_DARK2 : rgb(200, 180, 154);
      }
      const [music, pauseMusic, sound, pauseSound] = this.toggleButtons;
      for (const b of [music, pauseMusic]) {
        b.label = `Music ${this.audio.musicOn ? "on" : "off"}`;
        b.color = this.audio.musicOn ? rgb(120, 150, 170) : MUTED;
      }
      for (const b of [sound, pauseSound]) {
        b.label = `Sound ${this.audio.soundOn ? "on" : "off"}`;
        b.color = this.audio.soundOn ? rgb(120, 150, 170) : MUTED;
      }
      this.baristaDoneButton.label = this.baristaMode === "new" ? "Open the caf\xE9   [Enter]" : "Done   [Enter]";
      this.baristaBackButton.visible = this.baristaMode === "new";
      if (p.isFresh()) {
        this.continueButton.label = "Start your first shift";
        this.newButton.visible = false;
      } else {
        this.continueButton.label = `Continue  \xB7  Day ${p.day}${p.inShift ? " (in progress)" : ""}  \xB7  $${p.coins}`;
        this.newButton.visible = true;
        this.newButton.label = this.confirmNew ? "Erase my caf\xE9 and start over?" : "New caf\xE9";
        this.newButton.color = this.confirmNew ? RED : MUTED;
      }
      const toss = this.trashTarget();
      this.trashButton.label = toss === this.plate ? "Trash plate" : "Trash cup";
      this.serveButton.label = "Serve   [Space]";
      this.trashButton.enabled = toss !== null && this.carrying <= 0;
      this.artButton.visible = this.drink.canHaveArt && this.pour === null && this.carrying <= 0;
      this.serveButton.enabled = this.carrying <= 0;
      this.closeEarlyButton.label = this.confirmClose ? "Close now? Click again" : "Close up early";
      this.closeEarlyButton.color = this.confirmClose ? RED : ORANGE2;
    }
    // =====================================================================================
    // Rendering
    // =====================================================================================
    render(g) {
      this.refreshButtons();
      switch (this.scene) {
        case "title":
          this.drawTitle(g);
          break;
        case "barista":
          this.drawBaristaScene(g);
          break;
        case "playing":
          this.drawPlaying(g);
          break;
        case "summary":
          this.drawSummary(g);
          break;
        case "home":
          this.home.draw(g);
          break;
      }
      const overlay = this.transition ? easeOut(this.transitionT) : this.fadeIn;
      if (overlay > 0) fillRect(g, 0, 0, W, H, rgb(40, 28, 20, Math.floor(255 * overlay)));
    }
    // ---------------------------------------------------------------- the room
    /** Wall, decorations, guests, tables, waitress and counter, in back-to-front order. */
    drawRoom(g, look2, open, guests, showWaitress) {
      const t = this.time;
      wall(g, look2);
      lights(g, look2, t);
      art(g, look2);
      menuBoards(
        g,
        this.progress.menu(),
        this.scene === "playing" ? this.newRecipes : [],
        this.progress.isUnlocked(ing("PLATE"))
      );
      door(g, open);
      chairs(g);
      for (const c of guests) if (c.seated) c.draw(g, t);
      tables(g);
      for (const c of guests) {
        if (c.seated && c.state === "served") {
          c.tableItems.forEach((item2, i) => drawDrink(g, item2, tableItemX(c, i), 256, 0.26, t));
        }
      }
      if (showWaitress) this.waitress.draw(g, t);
      for (const c of guests) if (!c.seated) c.draw(g, t);
      counter(g, look2);
      plant(g, look2, t);
    }
    // ---------------------------------------------------------------- title
    drawTitle(g) {
      this.drawRoom(g, this.progress.look, true, this.titleGuests, this.progress.waitress);
      for (const guest of this.titleGuests) {
        if (!guest.seated && (Math.floor(this.time / 2.5) + guest.spot) % 3 === 0) {
          const t = this.time % 2.5 / 2.5;
          heart(g, guest.x + 30, 150 - t * 30, 22, alpha(rgb(226, 110, 110), 1 - t));
        }
      }
      worktop(g);
      fillRect(g, 0, 366, W, H - 366, rgb(40, 28, 20, 90));
      card(g, 340, 384, 600, 390, 32, PAPER, LINE2);
      centered(g, "Mallow & Mint", 640, 456, TITLE, INK4);
      centered(g, "C A F \xC9", 640, 490, BOLD_153, rgb(108, 140, 98));
      centered(g, "Put on your apron. The neighbourhood is hungry and thirsty.", 640, 524, SCRIPT, SOFT_INK2);
      for (const button of this.titleButtons) drawButton(g, button);
      this.drawMyBarista(g);
      if (this.progress.isFresh()) {
        centered(g, "Take orders  \xB7  follow the recipes  \xB7  hire staff  \xB7  decorate your caf\xE9", 640, 650, BODY2, SOFT_INK2);
      }
      centered(
        g,
        "Drinks 1-4 / Q-R / A-F / Z-V  \xB7  Desserts 5-8 / T-I / G-K  \xB7  Space serves  \xB7  Esc menu  \xB7  M music",
        640,
        742,
        TINY2,
        SOFT_INK2
      );
    }
    // ---------------------------------------------------------------- playing
    drawPlaying(g) {
      const open = this.dayTime < DAY_LENGTH;
      this.drawRoom(g, this.progress.look, open, this.customers, this.progress.waitress);
      drawWeather(g, seasonOf(this.progress.day).id, this.time, 0, 56, W, 234, 16, 0.6);
      this.drawHud(g, open);
      for (const c of this.customers) {
        if (c.isWaiting()) {
          if (c.seated) this.drawSeatBubble(g, c);
          else this.drawOrderBubble(g, c);
        }
        this.drawEmote(g, c);
      }
      this.drawMessage(g);
      worktop(g);
      this.drawGoalsPanel(g);
      this.drawTicket(g);
      this.drawDrinkStation(g);
      this.drawDessertStation(g);
      this.drawStationTabs(g);
      this.drawTiles(g);
      if (this.pour) this.drawPourPanel(g);
      for (const button of this.playButtons) drawButton(g, button);
      if (this.carrying > 0) this.drawCarrying(g);
      for (const f of this.flying) {
        const t = easeOut(f.age / f.duration);
        const x = f.fromX + (f.toX - f.fromX) * t;
        const bottom = ITEM_BOTTOM + (f.toBottom - ITEM_BOTTOM) * t - Math.sin(Math.PI * t) * 60;
        drawDrink(g, f.item, x, bottom, 1 + (f.toScale - 1) * t, this.time);
      }
      this.drawFloats(g);
      this.drawBanner(g);
      if (this.tutorial) this.drawTutorial(g);
      if (this.paused) this.drawPause(g);
    }
    drawHud(g, open) {
      fillRect(g, 0, 0, W, 56, WOOD_DARK2);
      fillRect(g, 0, 52, W, 4, rgb(110, 78, 54));
      this.drawHudBarista(g);
      text(g, `Day ${this.progress.day}`, 66, 36, H22, CREAM);
      const season = seasonOf(this.progress.day);
      const seasonLine = `${season.title}, day ${dayOfSeason(this.progress.day)} of 7${this.special ? `  \xB7  ${this.special.title} special` : ""}`;
      text(g, seasonLine, 162, 35, fit(g, seasonLine, SCRIPT, 296), mix(season.color, WHITE, 0.45));
      const left = Math.max(0, DAY_LENGTH - this.dayTime);
      const secs = Math.floor(left);
      const label = open ? `Open  \xB7  closes in ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}` : "Closing time  \xB7  serve the last guests";
      centered(g, label, 640, 22, BOLD_112, rgb(236, 214, 180));
      fillRRect(g, 470, 30, 340, 12, 12, rgb(60, 42, 30));
      fillRRect(g, 470, 30, Math.max(12, 340 * left / DAY_LENGTH), 12, 12, open ? GOLD : rgb(200, 120, 90));
      if (this.progress.streak > 0) {
        flame(g, 842, 28, 1);
        text(g, `${this.progress.streak}-day streak`, 856, 34, BOLD_132, rgb(255, 196, 120));
      }
      coin(g, 960, 28, 12);
      text(g, `$${Math.round(this.displayCoins)}`, 978, 36, BOLD_183, CREAM);
      text(g, `Served ${this.served}`, 1074, 35, BOLD_132, rgb(226, 204, 170));
    }
    /** Today's three goals, on the front of the counter. */
    drawGoalsPanel(g) {
      const goals = this.progress.goals;
      if (goals.length === 0) return;
      const x = 1e3, y = 306, w = 268, rowH = 18;
      fillRRect(g, x, y, w, 12 + goals.length * rowH, 14, rgb(255, 250, 240, 225));
      setStroke(g, LINE2, 1.2, false);
      strokeRRect(g, x, y, w, 12 + goals.length * rowH, 14);
      goals.forEach((goal, i) => {
        const cy = y + 15 + i * rowH;
        if (goal.done) {
          fillEllipse(g, x + 8, cy - 6, 12, 12, GREEN2);
          setStroke(g, WHITE, 1.8);
          g.beginPath();
          g.moveTo(x + 11, cy);
          g.lineTo(x + 13.5, cy + 2.5);
          g.lineTo(x + 17, cy - 2.5);
          g.stroke();
        } else {
          setStroke(g, goal.failed ? RED : rgb(196, 176, 150), 1.6, false);
          g.beginPath();
          g.arc(x + 14, cy, 5.5, 0, Math.PI * 2);
          g.stroke();
        }
        const label = goalLabel(goal);
        const progress = goal.failed ? "missed" : goal.done ? `+$${goal.reward}` : goal.kind === "tips" ? `$${goal.count}/$${goal.target}` : `${goal.count}/${goal.target}`;
        const color = goal.done ? GREEN2 : goal.failed ? RED : INK4;
        text(g, label, x + 26, cy + 4, fit(g, label, goal.done ? TINY2 : BOLD_112, w - 90), goal.done ? SOFT_INK2 : INK4);
        rightAligned(g, progress, x + w - 10, cy + 4, BOLD_112, color);
      });
    }
    drawOrderBubble(g, c) {
      const cx = c.x + c.jitter(this.time);
      const isSelected = c === this.selected;
      const w = 156, h = 82;
      const x = cx - w / 2, y = 64;
      const textX = x + 54, textW = w - 62;
      this.drawBubbleShape(g, x, y, w, h, cx, isSelected);
      if (c.drinkOrder && c.dessertOrder) {
        drawDrink(g, this.preview(c.drinkOrder), x + 19, y + h - 16, 0.27, this.time);
        drawDrink(g, this.preview(c.dessertOrder), x + 37, y + h - 10, 0.23, this.time);
        const first = c.drinkOrder.base?.title ?? c.drinkOrder.title;
        text(g, first, textX, y + 21, fit(g, first, BOLD_132, textW), INK4);
        const second = `+ ${c.dessertOrder.title}`;
        text(g, second, textX, y + 37, fit(g, second, BOLD_132, textW), INK4);
        text(g, `${c.regular ? "\u2665 " : ""}${c.name}  \xB7  $${c.price()}`, textX, y + 53, TINY2, c.regular ? rgb(206, 86, 110) : SOFT_INK2);
      } else {
        const only = c.drinkOrder ?? c.dessertOrder;
        drawDrink(g, this.preview(only), x + (only.dessert ? 28 : 25), y + h - 12, only.dessert ? 0.28 : 0.31, this.time);
        const title = only.base?.title ?? only.title;
        text(g, title, textX, y + 26, fit(g, title, BOLD_153, textW), INK4);
        text(g, `${c.regular ? "\u2665 " : ""}${c.name}  \xB7  $${c.price()}`, textX, y + 46, SMALL2, c.regular ? rgb(206, 86, 110) : SOFT_INK2);
      }
      this.drawPatienceBar(g, c, textX, y + 62, textW - 4, 9);
      if (c.drinkOrder?.base) this.drawShotBadge(g, x + 4, y + 5);
      if (isSelected) this.drawMakingTag(g, cx, y - 12);
    }
    drawSeatBubble(g, c) {
      const cx = c.x + c.jitter(this.time);
      const isSelected = c === this.selected;
      const w = 60, h = 52;
      const x = cx - w / 2, y = 112;
      this.drawBubbleShape(g, x, y, w, h, cx, isSelected);
      if (c.drinkOrder && c.dessertOrder) {
        drawDrink(g, this.preview(c.drinkOrder), cx - 12, y + 36, 0.2, this.time);
        drawDrink(g, this.preview(c.dessertOrder), cx + 13, y + 38, 0.17, this.time);
      } else {
        const only = c.drinkOrder ?? c.dessertOrder;
        drawDrink(g, this.preview(only), cx, y + 38, only.dessert ? 0.2 : 0.22, this.time);
      }
      this.drawPatienceBar(g, c, x + 7, y + 42, w - 14, 6);
      if (c.drinkOrder?.base) this.drawShotBadge(g, x + w - 30, y - 8);
      if (isSelected) this.drawMakingTag(g, cx, y - 13);
    }
    drawBubbleShape(g, x, y, w, h, cx, selected) {
      fillRRect(g, x, y + 4, w, h, 18, rgb(60, 40, 25, 35));
      fillRRect(g, x, y, w, h, 18, PAPER);
      polyPath(g, [[cx - 8, y + h - 2], [cx + 8, y + h - 2], [cx, y + h + 10]], true);
      g.fill();
      setStroke(g, selected ? ORANGE2 : LINE2, selected ? 3 : 1.5, false);
      strokeRRect(g, x, y, w, h, 18);
    }
    drawPatienceBar(g, c, x, y, w, h) {
      const frac = c.patienceFraction();
      const bar = frac > 0.5 ? GREEN2 : frac > 0.25 ? ORANGE2 : RED;
      fillRRect(g, x, y, w, h, h, rgb(236, 226, 210));
      fillRRect(g, x, y, Math.max(h, w * frac), h, h, bar);
    }
    /** A little "+1 shot" tag on an order bubble for a guest who wants an extra espresso shot. */
    drawShotBadge(g, x, y) {
      fillRRect(g, x, y, 42, 16, 16, rgb(96, 56, 34));
      centered(g, "+1 shot", x + 21, y + 12, font(10), WHITE);
    }
    drawMakingTag(g, cx, y) {
      fillRRect(g, cx - 32, y, 64, 20, 20, ORANGE2);
      centered(g, "MAKING", cx, y + 14, BOLD_112, WHITE);
    }
    drawEmote(g, c) {
      if (c.emote === "none") return;
      const lingering = c.emote === "confused";
      if (lingering && c.emoteAge > 1.4) return;
      const rise = easeOut(Math.min(1, c.emoteAge / 0.4));
      const cx = c.seated ? c.x : c.x + 46;
      const base = c.seated ? 166 : c.isWaiting() ? 168 : 140;
      const cy = base - rise * 18;
      const fade = lingering ? Math.min(1, (1.4 - c.emoteAge) * 3) : 1;
      const size = (c.seated ? 13 : 16) + easeOutBack(Math.min(1, c.emoteAge / 0.3)) * 6;
      fillEllipse(g, cx - size, cy - size, size * 2, size * 2, alpha(WHITE, fade));
      setStroke(g, alpha(LINE2, fade), 1.5, false);
      strokeEllipse(g, cx - size, cy - size, size * 2, size * 2);
      switch (c.emote) {
        case "heart":
          heart(g, cx, cy + 1, 22, rgb(226, 100, 104));
          break;
        case "smile":
          fillEllipse(g, cx - 10, cy - 10, 20, 20, rgb(240, 190, 80));
          fillEllipse(g, cx - 5, cy - 4, 3, 4, INK4);
          fillEllipse(g, cx + 2, cy - 4, 3, 4);
          setStroke(g, INK4, 1.6);
          strokeArc(g, Math.floor(cx) - 5, Math.floor(cy) - 2, 10, 7, 0, -180);
          break;
        case "confused":
          centered(g, "?!", cx, cy + 7, BOLD_183, alpha(RED, fade));
          break;
        case "storm":
          setFill(g, rgb(130, 130, 140));
          fillEllipse(g, cx - 12, cy - 6, 14, 12);
          fillEllipse(g, cx - 4, cy - 10, 16, 14);
          fillEllipse(g, cx - 14, cy - 2, 28, 9);
          polyPath(g, [[cx, cy + 4], [cx - 4, cy + 11], [cx, cy + 10], [cx - 2, cy + 16], [cx + 5, cy + 8], [cx + 1, cy + 9]], true);
          setFill(g, GOLD);
          g.fill();
          break;
      }
    }
    drawMessage(g) {
      if (this.messageTime <= 0 || !this.message) return;
      const a = Math.min(1, this.messageTime * 3);
      const pop = easeOutBack(Math.min(1, (3.2 - this.messageTime) / 0.25));
      const f = fit(g, this.message, BOLD_132, 860);
      const w = textWidth(g, this.message, f) + 40;
      const y = 318 + (1 - pop) * 10;
      fillRRect(g, 640 - w / 2, y, w, 34, 34, alpha(PAPER, a * 0.96));
      centered(g, this.message, 640, y + 22, f, alpha(this.messageColor, a));
    }
    // ---------------------------------------------------------------- order ticket
    drawTicket(g) {
      const x = 24, y = 380, w = 280, h = 396;
      card(g, x, y, w, h, 22, PAPER, LINE2);
      setFill(g, rgb(176, 124, 84));
      for (let i = 0; i < 9; i++) fillEllipse(g, x + 22 + i * 28, y - 5, 10, 10);
      text(g, "ORDER TICKET", x + 22, y + 30, BOLD_112, SOFT_INK2);
      const guest = this.selected;
      if (!guest) {
        const l = this.customers.length === 0 ? "Waiting for guests..." : "Click a guest to take their order";
        centered(g, l, x + w / 2, y + h / 2, BODY2, SOFT_INK2);
        return;
      }
      const where = guest.seated ? `Table ${Math.floor(guest.spot / 2) + 1}` : "Counter";
      rightAligned(g, `${guest.name}  \xB7  ${where}`, x + w - 22, y + 30, SMALL2, SOFT_INK2);
      const both = guest.drinkOrder !== null && guest.dessertOrder !== null;
      const extraShot = guest.drinkOrder?.base !== void 0;
      const title = both && extraShot ? `${guest.drinkOrder.base.title} + ${guest.dessertOrder.title}` : guest.orderTitle();
      text(g, title, x + 22, y + 64, fit(g, title, H22, w - 44), INK4);
      if (guest.regular) {
        const hearts = this.progress.hearts(guest.regular.id);
        for (let i = 0; i < MAX_HEARTS; i++) heart(g, x + 30 + i * 16, y + 82, 12, i < hearts ? rgb(232, 104, 126) : rgb(226, 214, 204));
        const note = `Regular  \xB7  $${guest.price()} + tip`;
        text(g, note, x + 112, y + 86, fit(g, note, SMALL2, w - 134), rgb(206, 86, 110));
      } else {
        const isSpecial = this.special !== null && (guest.drinkOrder?.base ?? guest.drinkOrder) === this.special;
        const priceLine = isSpecial ? `$${guest.price()} + $${SPECIAL_BONUS} seasonal special + tip` : `$${guest.price()} + tip if made exactly in order`;
        text(g, priceLine, x + 22, y + 86, fit(g, priceLine, SMALL2, w - 44), isSpecial ? seasonOf(this.progress.day).color : SOFT_INK2);
      }
      fillRect(g, x + 22, y + 98, w - 44, 1.5, LINE2);
      const rows = guest.stepCount();
      const headers = both ? 2 * 18 : 0;
      const rowH = Math.min(40, (h - 108 - 44 - headers) / rows);
      let rowY = y + 106;
      let footer = null;
      let footerColor = SOFT_INK2;
      let allDone = true;
      const parts = [[guest.drinkOrder, this.drink], [guest.dessertOrder, this.plate]];
      parts.forEach(([recipe2, builder], p) => {
        if (!recipe2) return;
        if (both) {
          text(g, p === 0 ? "DRINK" : "DESSERT", x + 22, rowY + 13, BOLD_112, SOFT_INK2);
          if (p === 0 && extraShot) text(g, "+1 extra shot", x + 70, rowY + 13, BOLD_112, rgb(150, 90, 50));
          rowY += 18;
        }
        const made = builder.steps();
        const want = recipe2.steps;
        let firstWrong = -1;
        for (let i = 0; i < made.length; i++) {
          if (i >= want.length || made[i] !== want[i]) {
            firstWrong = i;
            break;
          }
        }
        const current = firstWrong < 0 && made.length < want.length ? made.length : -1;
        for (let i = 0; i < want.length; i++) {
          this.drawStepRow(
            g,
            want[i],
            i,
            x,
            w,
            rowY,
            rowH,
            i < made.length && (firstWrong < 0 || i < firstWrong),
            i === firstWrong,
            i === current
          );
          rowY += rowH;
        }
        if (firstWrong >= 0 && footer === null) {
          footer = firstWrong >= want.length ? `Too much on the ${p === 0 ? "cup" : "plate"}. Trash it!` : "Oops, wrong step. Trash and remake.";
          footerColor = RED;
        }
        if (made.length !== want.length || firstWrong >= 0) {
          allDone = false;
          if (footer === null) {
            footer = made.length === 0 ? p === 0 ? "Start with the cup" : "Grab a plate [5]" : `Next: ${want[made.length].label}`;
          }
        }
      });
      if (allDone) {
        footer = "Ready! Press Space to serve";
        footerColor = GREEN2;
      }
      centered(g, footer ?? "", x + w / 2, y + h - 22, BOLD_132, footerColor);
    }
    drawStepRow(g, step, index, x, w, rowY, rowH, done, wrong, current) {
      const r = Math.min(12, rowH * 0.34);
      const cy = rowY + rowH / 2;
      if (current) {
        const pulse = 0.5 + 0.5 * Math.sin(this.time * 5);
        fillRRect(g, x + 12, rowY + 1, w - 24, rowH - 2, 14, mix(rgb(255, 238, 200), rgb(255, 226, 170), pulse));
      }
      const cx = x + 36;
      if (done) {
        fillEllipse(g, cx - r, cy - r, r * 2, r * 2, GREEN2);
        setStroke(g, WHITE, 2.4);
        polyPath(g, [[cx - r * 0.5, cy], [cx - r * 0.12, cy + r * 0.38], [cx + r * 0.5, cy - r * 0.42]]);
        g.stroke();
      } else if (wrong) {
        fillEllipse(g, cx - r, cy - r, r * 2, r * 2, RED);
        setStroke(g, WHITE, 2.4);
        line(g, cx - r * 0.4, cy - r * 0.4, cx + r * 0.4, cy + r * 0.4);
        line(g, cx + r * 0.4, cy - r * 0.4, cx - r * 0.4, cy + r * 0.4);
      } else {
        fillEllipse(g, cx - r, cy - r, r * 2, r * 2, current ? ORANGE2 : rgb(236, 226, 210));
        centered(g, String(index + 1), cx, cy + 4.5, rowH < 30 ? BOLD_112 : BOLD_132, current ? WHITE : SOFT_INK2);
      }
      drawIcon(g, step, x + 64, cy, Math.min(12, rowH * 0.34), true);
      text(g, step.label, x + 84, cy + 5, rowH < 30 ? BOLD_132 : BOLD_153, done ? SOFT_INK2 : INK4);
      const capH = Math.min(21, rowH - 3);
      this.drawKeyCap(g, step.key, x + w - 42, cy - capH / 2, capH);
    }
    /** A keyboard key showing a station's shortcut; `h` shrinks it to fit tight ticket rows. */
    drawKeyCap(g, key, x, y, h = 21) {
      fillRRect(g, x, y + 2, 24, h + 1, 7, rgb(236, 226, 210));
      fillRRect(g, x, y, 24, h, 7, WHITE);
      setStroke(g, LINE2, 1, false);
      strokeRRect(g, x, y, 24, h, 7);
      centered(g, key, x + 12, y + h / 2 + 4, h < 18 ? font(10) : BOLD_112, SOFT_INK2);
    }
    // ---------------------------------------------------------------- build stations
    drawDrinkStation(g) {
      const mx = CUP_X - 110;
      g.save();
      rrectPath(g, mx, 378, 220, 66, 18);
      g.clip();
      gradientRect(g, mx, 378, 220, 66, 376, rgb(222, 222, 216), 446, rgb(170, 170, 164));
      g.restore();
      setStroke(g, rgb(140, 140, 134), 1.5, false);
      strokeRRect(g, mx, 378, 220, 66, 18);
      fillEllipse(g, mx + 18, 392, 32, 32, WHITE);
      setStroke(g, rgb(120, 120, 114), 1.5, false);
      strokeEllipse(g, mx + 18, 392, 32, 32);
      const needle = -2.2 + 1.4 * Math.sin(this.time * 0.8);
      setStroke(g, RED, 2);
      line(g, mx + 34, 408, mx + 34 + Math.cos(needle) * 11, 408 + Math.sin(needle) * 11);
      centered(g, "MALLOW & MINT", mx + 136, 404, BOLD_112, rgb(110, 110, 104));
      centered(g, "espresso co.", mx + 136, 420, TINY2, rgb(130, 130, 124));
      fillRRect(g, CUP_X - 30, 440, 60, 10, 6, rgb(80, 80, 76));
      fillRRect(g, CUP_X - 8, 446, 16, 8, 4);
      this.drawMat(g, CUP_X);
      if (!this.drink.hasCup) {
        this.drawPlaceholder(g, CUP_X, "Grab a cup", "Mug [1]  \xB7  Glass [2]", this.cupHintFlash, false);
        return;
      }
      const wobble = this.cupHintFlash > 0 ? Math.sin(this.time * 50) * this.cupHintFlash * 5 : 0;
      const surface = drawDrink(g, this.drink, CUP_X + wobble, ITEM_BOTTOM, 1, this.time);
      const pouring = this.drink.pouring();
      if (pouring) {
        const item2 = pouring.ingredient;
        if (item2.kind === "liquid" || item2.kind === "foam") {
          const fadeOut = pouring.grow > 0.8 ? (1 - pouring.grow) / 0.2 : 1;
          const width = (item2.volume < 0.5 ? 4 : 8) * fadeOut;
          fillRRect(g, CUP_X - width / 2, SPOUT_Y, width, surface - SPOUT_Y, width, item2.color);
          fillRect(g, CUP_X - width / 2 + 1, SPOUT_Y, Math.max(1, width / 4), surface - SPOUT_Y, alpha(WHITE, 0.35));
        }
      }
    }
    drawDessertStation(g) {
      const unlocked = this.progress.isUnlocked(ing("PLATE"));
      const cx = PLATE_X;
      fillRRect(g, cx - 80, 432, 160, 14, 8, rgb(150, 104, 70));
      fillRRect(g, cx - 74, 380, 148, 54, 16, rgb(232, 244, 246, unlocked ? 200 : 110));
      setStroke(g, rgb(170, 196, 204), 1.5, false);
      strokeRRect(g, cx - 74, 380, 148, 54, 16);
      if (unlocked) {
        let ix = cx - 52;
        for (const id of ["CROISSANT", "COOKIE", "CAKE", "WAFFLE"]) {
          const pastry = ing(id);
          if (this.progress.isUnlocked(pastry)) {
            drawIcon(g, pastry, ix, 410, 14, true);
            ix += 34;
          }
        }
      } else {
        centered(g, "Pastry Case", cx, 404, BOLD_112, SOFT_INK2);
        centered(g, "unlock to serve desserts", cx, 420, TINY2, SOFT_INK2);
      }
      this.drawMat(g, PLATE_X);
      if (!unlocked) return;
      if (!this.plate.hasCup) {
        this.drawPlaceholder(g, PLATE_X, "Grab a plate", "Plate [5]", this.plateHintFlash, true);
        return;
      }
      const wobble = this.plateHintFlash > 0 ? Math.sin(this.time * 50) * this.plateHintFlash * 5 : 0;
      drawDrink(g, this.plate, PLATE_X + wobble, ITEM_BOTTOM, 1, this.time);
    }
    drawMat(g, cx) {
      fillRRect(g, cx - 96, ITEM_BOTTOM - 4, 192, 20, 14, rgb(90, 64, 46));
      setFill(g, rgb(110, 80, 58));
      for (let i = 0; i < 8; i++) g.fillRect(cx - 84 + i * 22, ITEM_BOTTOM, 12, 3);
    }
    drawPlaceholder(g, cx, title, hint, flash, round) {
      const pulse = flash > 0 ? 0.5 + 0.5 * Math.sin(this.time * 18) : 0.5 + 0.5 * Math.sin(this.time * 3);
      setStroke(g, alpha(CREAM, 0.35 + 0.35 * pulse), 3);
      g.setLineDash([10, 9]);
      g.lineDashOffset = -this.time * 20;
      if (round) strokeEllipse(g, cx - 70, ITEM_BOTTOM - 40, 140, 34);
      else strokeRRect(g, cx - 58, ITEM_BOTTOM - 130, 116, 126, 20);
      g.setLineDash([]);
      const ty = round ? ITEM_BOTTOM - 80 : ITEM_BOTTOM - 70;
      centered(g, title, cx, ty, BOLD_153, alpha(CREAM, 0.7 + 0.3 * pulse));
      centered(g, hint, cx, ty + 20, SMALL2, alpha(CREAM, 0.7));
    }
    drawCarrying(g) {
      const t = 1 - this.carrying / CARRY_SECONDS;
      fillRRect(g, 322, 372, 482, 420, 24, rgb(60, 40, 28, 120));
      card(g, 392, 520, 342, 110, 22, PAPER, LINE2);
      centered(g, "Carrying it to the table...", 563, 556, BOLD_153, INK4);
      fillRRect(g, 422, 572, 282, 10, 10, rgb(236, 226, 210));
      fillRRect(g, 422, 572, Math.max(10, 282 * t), 10, 10, ORANGE2);
      centered(g, "Hire a waitress to stay at the counter", 563, 608, SMALL2, SOFT_INK2);
    }
    // ---------------------------------------------------------------- stations
    nextNeeded(recipe2, builder) {
      if (!recipe2) return null;
      const made = builder.steps();
      if (made.length < recipe2.steps.length && sameSteps(recipe2.steps.slice(0, made.length), made)) {
        return recipe2.steps[made.length];
      }
      return null;
    }
    drawStationTabs(g) {
      const dessertsOpen = this.progress.isUnlocked(ing("PLATE"));
      const s = this.selected;
      const needDrink = s ? this.nextNeeded(s.drinkOrder, this.drink) : null;
      const needDessert = s ? this.nextNeeded(s.dessertOrder, this.plate) : null;
      this.drawTab(
        g,
        DRINK_TAB,
        "Drinks  [Tab]",
        this.stationTab === "drinks",
        true,
        needDrink !== null && this.stationTab !== "drinks"
      );
      this.drawTab(
        g,
        DESSERT_TAB,
        "Desserts",
        this.stationTab === "desserts",
        dessertsOpen,
        needDessert !== null && this.stationTab !== "desserts"
      );
    }
    drawTab(g, r, label, active, open, needed) {
      fillRRect(g, r.x, r.y, r.w, r.h, 16, active ? PAPER : rgb(150, 106, 72));
      const color = active ? INK4 : open ? CREAM : rgb(210, 186, 160);
      centered(g, open ? label : `${label} (locked)`, r.x + r.w / 2, r.y + 20, BOLD_132, color);
      if (needed) {
        const pulse = 0.6 + 0.4 * Math.sin(this.time * 6);
        fillEllipse(g, r.x + r.w - 22, r.y + 9, 12, 12, alpha(ORANGE2, pulse));
      }
    }
    drawTiles(g) {
      let next = null;
      if (this.selected) {
        next = this.stationTab === "drinks" ? this.nextNeeded(this.selected.drinkOrder, this.drink) : this.nextNeeded(this.selected.dessertOrder, this.plate);
      }
      const coach = this.progress.day <= 2;
      const baseFlash = this.stationTab === "drinks" ? this.cupHintFlash : this.plateHintFlash;
      INGREDIENTS.forEach((item2, i) => {
        if (item2.station !== this.stationTab) return;
        const r = tileRect(item2);
        const unlocked = this.progress.isUnlocked(item2);
        const lift = unlocked ? this.tileHover[i] * 3 : 0;
        const press = this.tilePress[i];
        const squash = 1 - 0.07 * Math.sin(Math.min(1, press) * Math.PI);
        const cx = r.x + r.w / 2;
        const cy = r.y + r.h / 2 - lift + press * 2;
        g.save();
        g.translate(cx, cy);
        g.scale(squash, squash);
        g.translate(-r.w / 2, -r.h / 2);
        fillRRect(g, 0, 5 + lift, r.w, r.h, 18, rgb(90, 60, 40, unlocked ? 70 : 40));
        fillRRect(g, 0, 0, r.w, r.h, 18, unlocked ? mix(PAPER, WHITE, this.tileHover[i]) : rgb(222, 206, 184));
        const glow2 = unlocked && (item2 === next && coach || isBase(item2) && baseFlash > 0);
        if (glow2) {
          const pulse = 0.5 + 0.5 * Math.sin(this.time * 6);
          setStroke(g, alpha(ORANGE2, 0.45 + 0.45 * pulse), 3.5, false);
          strokeRRect(g, 1.5, 1.5, r.w - 3, r.h - 3, 17);
        } else {
          setStroke(g, unlocked ? LINE2 : rgb(206, 188, 164), 1.5, false);
          strokeRRect(g, 0.75, 0.75, r.w - 1.5, r.h - 1.5, 18);
        }
        drawIcon(g, item2, r.w / 2, 31, 19, unlocked);
        if (unlocked) {
          centered(g, item2.label, r.w / 2, 68, fit(g, item2.label, BOLD_112, r.w - 10), INK4);
          fillRRect(g, 6, 6, 18, 17, 6, rgb(240, 230, 214));
          centered(g, item2.key, 15, 19, BOLD_112, SOFT_INK2);
        } else {
          this.drawLock(g, r.w / 2, 31);
          const from = unlockerOf(item2);
          const label = from ? from.title : "Locked";
          centered(g, label, r.w / 2, 68, fit(g, label, TINY2, r.w - 10), SOFT_INK2);
        }
        g.restore();
      });
    }
    drawLock(g, cx, cy) {
      setStroke(g, MUTED, 3, false);
      strokeArc(g, cx - 7, cy - 14, 14, 16, 0, 180);
      fillRRect(g, cx - 10, cy - 6, 20, 16, 5, MUTED);
      fillEllipse(g, cx - 2.5, cy - 1, 5, 5, rgb(222, 206, 184));
    }
    drawFloats(g) {
      for (const f of this.floats) {
        const t = f.age / 1.4;
        const a = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
        const rise = easeOut(t) * 50;
        const fnt = font(f.size * (0.8 + 0.2 * easeOutBack(Math.min(1, f.age / 0.25))));
        const w = textWidth(g, f.text, fnt);
        fillRRect(g, f.x - w / 2 - 12, f.y - rise - 20, w + 24, 28, 28, alpha(PAPER, a * 0.92));
        centered(g, f.text, f.x, f.y - rise, fnt, alpha(f.color, a));
      }
    }
    drawBanner(g) {
      if (this.bannerTime > 4) return;
      const inT = easeOutBack(Math.min(1, this.bannerTime / 0.45));
      const outT = this.bannerTime > 3.5 ? easeOut((this.bannerTime - 3.5) / 0.5) : 0;
      const y = -90 + 160 * inT - 160 * outT;
      const f = fit(g, this.bannerText, BODY2, 560);
      const w = Math.max(320, textWidth(g, this.bannerText, f) + 70);
      card(g, 640 - w / 2, y, w, 78, 24, PAPER, ORANGE2);
      centered(g, this.bannerTitle, 640, y + 36, H22, INK4);
      centered(g, this.bannerText, 640, y + 60, f, this.newRecipes.length === 0 ? SOFT_INK2 : GREEN2);
    }
    drawTutorial(g) {
      fillRect(g, 0, 0, W, H, rgb(40, 28, 20, 140));
      card(g, 330, 150, 620, 480, 30, PAPER, LINE2);
      centered(g, "How to work the counter", 640, 206, H1, INK4);
      const steps = [
        ["1", "Guests order at the counter or take a seat.", "Click or tap a guest to put their order on the ticket."],
        ["2", "Grab a cup (or plate), then add each step in order.", "Click a station or press its key."],
        ["3", "Press Serve (Space) when the ticket is all green.", "Exact recipes earn tips. Faster means bigger tips."],
        ["4", "Seated guests need their order carried over.", "Hire a waitress so you never leave the counter."],
        ["5", "Between days: upgrades, staff and decorating.", "New stations bring new drinks and desserts."]
      ];
      let y = 240;
      for (const [n, head3, sub] of steps) {
        fillEllipse(g, 380, y, 34, 34, ORANGE2);
        centered(g, n, 397, y + 23, BOLD_153, WHITE);
        text(g, head3, 432, y + 15, BOLD_153, INK4);
        text(g, sub, 432, y + 35, SMALL2, SOFT_INK2);
        y += 64;
      }
      const pulse = 0.6 + 0.4 * Math.sin(this.time * 4);
      centered(g, "Click anywhere or press any key to open the doors", 640, 600, BOLD_132, alpha(GREEN2, pulse));
    }
    drawPause(g) {
      fillRect(g, 0, 0, W, H, rgb(40, 28, 20, 150));
      card(g, 440, 200, 400, 460, 28, PAPER, LINE2);
      centered(g, "Taking a break", 640, 252, H1, INK4);
      centered(g, "Progress also saves automatically after every guest.", 640, 278, SMALL2, SOFT_INK2);
      for (const button of this.pauseButtons) drawButton(g, button);
      if (this.pauseNoteTime > 0) {
        centered(g, this.pauseNote, 640, 628, BOLD_132, alpha(GREEN2, Math.min(1, this.pauseNoteTime * 2)));
      } else if (this.confirmClose) {
        centered(g, "Waiting guests will head home and the day ends.", 640, 628, SMALL2, SOFT_INK2);
      } else {
        centered(g, "M turns the music on or off any time", 640, 628, SMALL2, SOFT_INK2);
      }
    }
    // ---------------------------------------------------------------- end of day
    drawSummary(g) {
      gradientRect(g, 0, 0, W, H, 0, rgb(250, 240, 222), H, rgb(232, 212, 182));
      setFill(g, rgb(236, 220, 194, 120));
      for (let x = 0; x < W; x += 48) g.fillRect(x, 0, 24, H);
      centered(g, `Closing up \xB7 Day ${this.completedDay}`, 640, 66, H1, INK4);
      this.drawResults(g);
      card(g, 500, 100, 740, 640, 28, PAPER, LINE2);
      switch (this.shopTab) {
        case "upgrades":
          this.drawUpgradesTab(g);
          break;
        case "staff":
          this.drawStaffTab(g);
          break;
        case "regulars":
          this.drawRegularsTab(g);
          break;
        case "decor":
          this.drawDecorTab(g);
          break;
        case "barista":
          this.drawBaristaTab(g);
          break;
      }
      for (const button of this.summaryButtons) drawButton(g, button);
      this.drawShopNote(g, 870, 752);
    }
    drawShopNote(g, cx, y) {
      if (this.shopNoteTime <= 0 || !this.shopNote) return;
      const a = Math.min(1, this.shopNoteTime * 2);
      const pop = easeOutBack(Math.min(1, (4 - this.shopNoteTime) / 0.3));
      const f = fit(g, this.shopNote, BOLD_153, 680);
      const w = textWidth(g, this.shopNote, f) + 48;
      const ny = y + (1 - pop) * 20;
      fillRRect(g, cx - w / 2, ny, w, 36, 36, alpha(GREEN2, a));
      centered(g, this.shopNote, cx, ny + 24, f, alpha(WHITE, a));
    }
    drawBaristaTab(g) {
      const [ox, oy] = this.customizerOrigin();
      this.customizer.draw(g, ox, oy, this.progress, this.time, this.mouseX, this.mouseY);
      const lines = [
        "Your barista shows up in the corner of the caf\xE9 while you work.",
        "Basic looks are free. Fancy clothes, hair colours, hats and glasses cost coins."
      ];
      lines.forEach((l, i) => centered(g, l, 870, 560 + i * 22, BODY2, SOFT_INK2));
    }
    // ---------------------------------------------------------------- your barista
    baristaLook() {
      return resolve(this.progress.barista);
    }
    drawBaristaScene(g) {
      gradientRect(g, 0, 0, W, H, 0, rgb(250, 240, 222), H, rgb(232, 212, 182));
      setFill(g, rgb(236, 220, 194, 120));
      for (let x = 0; x < W; x += 48) g.fillRect(x, 0, 24, H);
      const fresh = this.baristaMode === "new";
      centered(g, fresh ? "Make your barista" : "Your barista", 640, 70, H1, INK4);
      centered(g, fresh ? "This is you behind the counter. You can change it any time from the title or after a shift." : "Try things on. Pieces you've bought stay in your wardrobe.", 640, 100, BODY2, SOFT_INK2);
      card(g, 250, 125, 780, 400, 28, PAPER, LINE2);
      const [ox, oy] = this.customizerOrigin();
      this.customizer.draw(g, ox, oy, this.progress, this.time, this.mouseX, this.mouseY);
      for (const button of this.baristaButtons) drawButton(g, button);
      this.drawShopNote(g, 640, 700);
    }
    /** The "My barista" chip on the title screen: a little portrait you can click. */
    drawMyBarista(g) {
      const b = this.myBaristaButton;
      const lift = b.hover * 2;
      fillRRect(g, b.x, b.y + 4, b.w, b.h, b.h, rgb(40, 28, 20, 110));
      fillRRect(g, b.x, b.y - lift, b.w, b.h, b.h, mix(PAPER, WHITE, b.hover * 0.4));
      setStroke(g, LINE2, 1.5, false);
      strokeRRect(g, b.x, b.y - lift, b.w, b.h, b.h);
      drawPortrait(g, b.x + 28, b.y + 28 - lift, 22, this.baristaLook(), {
        time: this.time,
        seed: 5,
        apron: true,
        mood: b.hover > 0.5 ? "delighted" : "normal",
        ring: GREEN2
      });
      text(g, "My barista", b.x + 58, b.y + 26 - lift, BOLD_153, INK4);
      text(g, "Change your look", b.x + 58, b.y + 43 - lift, SMALL2, SOFT_INK2);
    }
    /** Your barista in the top bar: hops on a good order, sweats on a wrong one. */
    drawHudBarista(g) {
      const hop = Math.sin(Math.PI * this.baristaHop) * 6;
      drawPortrait(g, 32, 28 - hop, 22, this.baristaLook(), {
        time: this.time,
        seed: 5,
        apron: true,
        mood: this.baristaMood,
        ring: rgb(236, 214, 180),
        bg: rgb(250, 240, 222)
      });
      if (this.baristaSweat > 0) {
        const a = Math.min(1, this.baristaSweat);
        const dy = (1.6 - this.baristaSweat) * 6;
        setFill(g, rgb(120, 190, 236, Math.floor(255 * a)));
        g.beginPath();
        g.moveTo(50, 12 + dy);
        g.quadraticCurveTo(56, 22 + dy, 50, 25 + dy);
        g.quadraticCurveTo(44, 22 + dy, 50, 12 + dy);
        g.fill();
      }
    }
    drawResults(g) {
      card(g, 40, 100, 430, 640, 28, PAPER, LINE2);
      drawPortrait(g, 86, 146, 30, this.baristaLook(), {
        time: this.time,
        seed: 5,
        apron: true,
        ring: LINE2,
        mood: this.stars >= 4 ? "delighted" : this.stars <= 1 && this.served + this.walkouts > 0 ? "grumpy" : "normal"
      });
      centered(g, "Today's shift", 255, 148, H22, INK4);
      for (let i = 0; i < 5; i++) star(g, 175 + i * 40, 190, 16, i < this.stars);
      const rows = [
        ["Guests served", String(this.served)],
        ["Perfect orders", String(this.perfect)],
        ["Walked out", String(this.walkouts)],
        ["Sales", `$${this.earned}`],
        ["Tips", `$${this.tips}`]
      ];
      if (this.wages > 0) rows.push([`${WAITRESS_NAME}'s wage`, `-$${this.wages}`]);
      const goalCoins = this.dayGoals.filter((g2) => g2.done).reduce((sum, g2) => sum + g2.reward, 0) + this.streakPaid;
      if (goalCoins > 0) rows.push(["Goals & streak", `$${goalCoins}`]);
      let y = 230;
      for (const [label, value] of rows) {
        text(g, label, 80, y, BODY2, SOFT_INK2);
        rightAligned(g, value, 430, y, BOLD_153, value.startsWith("-") ? RED : INK4);
        fillRect(g, 80, y + 10, 350, 1, rgb(240, 230, 214));
        y += 27;
      }
      text(g, "Earned today", 80, y + 6, BOLD_153, INK4);
      rightAligned(g, `$${this.earned + this.tips - this.wages + goalCoins}`, 430, y + 6, BOLD_183, GREEN2);
      y += 40;
      coin(g, 92, y - 6, 14);
      text(g, "In the till", 116, y, BODY2, SOFT_INK2);
      rightAligned(g, `$${Math.round(this.displayCoins)}`, 430, y, H22, INK4);
      this.drawDayGoals(g, y + 30);
    }
    /** The day's goals on the results card, and what happened to the streak. */
    drawDayGoals(g, top) {
      fillRect(g, 80, top - 14, 350, 1.5, LINE2);
      text(g, "Daily goals", 80, top + 6, BOLD_153, INK4);
      this.dayGoals.forEach((goal, i) => {
        const y2 = top + 30 + i * 21;
        const label = goalLabel(goal);
        text(g, `${goal.done ? "\u2713" : "\u2717"}  ${label}`, 84, y2, fit(g, `${goal.done ? "\u2713" : "\u2717"}  ${label}`, SMALL2, 270), goal.done ? INK4 : SOFT_INK2);
        rightAligned(
          g,
          goal.done ? `+$${goal.reward}` : goal.kind === "tips" ? `$${goal.count}/$${goal.target}` : `${goal.count}/${goal.target}`,
          430,
          y2,
          BOLD_132,
          goal.done ? GREEN2 : SOFT_INK2
        );
      });
      const y = top + 30 + this.dayGoals.length * 21 + 6;
      const p = this.progress;
      if (this.streakPaid > 0) {
        flame(g, 90, y - 5, 1);
        text(g, `All done! ${p.streak}-day streak`, 104, y, BOLD_132, ORANGE2);
        rightAligned(g, `+$${this.streakPaid}`, 430, y, BOLD_132, GREEN2);
      } else if (this.dayGoals.length > 0) {
        const l = this.streakBroken > 0 ? `Your ${this.streakBroken}-day streak ended. Finish all three tomorrow!` : "Finish all three to start a streak.";
        text(g, l, 84, y, fit(g, l, SMALL2, 346), SOFT_INK2);
      }
    }
    drawRegularsTab(g) {
      const p = this.progress;
      text(g, "Your regulars", 540, 190, H22, INK4);
      text(g, "Serve them well for hearts. Each heart brings a thank-you, friends tip 10% more per heart,", 540, 214, SMALL2, SOFT_INK2);
      text(g, "and at five hearts they bring a present for your home.", 540, 232, SMALL2, SOFT_INK2);
      REGULARS.forEach((r, i) => {
        const x = 530 + i % 3 * 228, y = 250 + Math.floor(i / 3) * 236;
        const met = p.friends.has(r.id);
        const arrived = r.from <= this.progress.day;
        card(g, x, y, 216, 224, 20, met ? rgb(255, 252, 246) : rgb(244, 236, 222), LINE2);
        if (met) {
          drawPortrait(g, x + 52, y + 54, 38, r.look, { time: this.time, seed: i * 9, ring: LINE2, bg: rgb(250, 240, 222) });
          text(g, r.name, x + 100, y + 44, BOLD_183, INK4);
          const hearts = p.hearts(r.id);
          for (let k = 0; k < MAX_HEARTS; k++) heart(g, x + 108 + k * 19, y + 66, 15, k < hearts ? rgb(232, 104, 126) : rgb(226, 214, 204));
          const fav = r.favourites.map((id) => RECIPES.find((rc) => rc.id === id)).filter((rc) => p.canMake(rc));
          const loves = fav.length > 0 ? `Loves: ${fav.map((rc) => rc.title).join(", ")}` : "Loves something you can't make yet";
          const lines = wrap(g, r.blurb, SMALL2, 186);
          lines.forEach((l, k) => text(g, l, x + 16, y + 122 + k * 17, SMALL2, SOFT_INK2));
          const lovesLines = wrap(g, loves, BOLD_112, 186);
          lovesLines.slice(0, 2).forEach((l, k) => text(g, l, x + 16, y + 166 + k * 15, BOLD_112, INK4));
          const points = p.friends.get(r.id) ?? 0;
          const next = hearts >= MAX_HEARTS ? `Best friends! Gave you ${r.giftTitle}.` : `Next heart: ${points - hearts * POINTS_PER_HEART}/${POINTS_PER_HEART}  (perfect orders count double)`;
          text(g, next, x + 16, y + 210, fit(g, next, TINY2, 186), hearts >= MAX_HEARTS ? GREEN2 : SOFT_INK2);
        } else {
          fillEllipse(g, x + 70, y + 30, 76, 76, rgb(232, 220, 200));
          centered(g, "?", x + 108, y + 82, H1, rgb(200, 184, 160));
          centered(g, arrived ? "Not met yet" : `Visits from Day ${r.from}`, x + 108, y + 140, BOLD_153, SOFT_INK2);
          centered(g, arrived ? "Keep the caf\xE9 open!" : "Someone new is coming...", x + 108, y + 162, SMALL2, SOFT_INK2);
        }
      });
    }
    drawUpgradesTab(g) {
      const p = this.progress;
      let rowY = 164;
      for (const upgrade2 of UPGRADES) {
        if (p.has(upgrade2)) fillRRect(g, 516, rowY, 708, 42, 14, rgb(236, 244, 230));
        this.drawUpgradeIcon(g, upgrade2, 544, rowY + 21);
        text(g, upgrade2.title, 572, rowY + 18, BOLD_132, INK4);
        text(g, upgrade2.description, 572 + textWidth(g, upgrade2.title, BOLD_132) + 10, rowY + 18, TINY2, SOFT_INK2);
        const recipes = recipesNeeding(upgrade2);
        let unlocks;
        if (recipes.length === 0) {
          unlocks = "Perk";
        } else {
          const now = [];
          let later = 0;
          for (const r of recipes) {
            const also = [...requiredUpgrades(r)].filter((u) => u !== upgrade2 && !p.has(u));
            if (also.length === 0) now.push(r.title);
            else later++;
          }
          const shown = Math.min(3, now.length);
          const hidden = now.length - shown + later;
          unlocks = now.length === 0 ? "Unlocks recipes when combined with other upgrades" : `Unlocks: ${now.slice(0, shown).join(", ")}`;
          if (now.length > 0 && hidden > 0) unlocks += `  (+${hidden} more)`;
        }
        text(g, unlocks, 572, rowY + 35, fit(g, unlocks, TINY2, 515), recipes.length === 0 ? SOFT_INK2 : GREEN2);
        if (p.has(upgrade2)) centered(g, "Installed", 1158, rowY + 26, BOLD_132, GREEN2);
        rowY += 46;
      }
    }
    drawStaffTab(g) {
      const hired = this.progress.waitress;
      fillEllipse(g, 560, 176, 170, 170, rgb(244, 232, 210));
      drawWaitress(g, 645, 186, 1.35, this.time, [this.preview(recipeById("LATTE"))]);
      text(g, WAITRESS_NAME, 760, 204, H22, INK4);
      text(g, hired ? "Waitress  \xB7  on your team" : "Waitress  \xB7  looking for work", 760, 226, SMALL2, hired ? GREEN2 : SOFT_INK2);
      const lines = [
        "Carries finished orders to seated guests.",
        "You stay at the counter and keep making orders.",
        "Seated guests tip 20% more when she serves them.",
        `$${WAITRESS_COST} to hire  \xB7  $${WAITRESS_WAGE} wage at the end of each day`
      ];
      let y = 258;
      for (const l of lines) {
        fillEllipse(g, 762, y - 8, 7, 7, ORANGE2);
        text(g, l, 778, y, SMALL2, INK4);
        y += 20;
      }
      card(g, 530, 420, 680, 290, 22, rgb(250, 244, 232), LINE2);
      text(g, "How seating works", 556, 456, BOLD_153, INK4);
      const info = [
        "Some guests sit at one of the four seats by the window instead of the counter.",
        "Click a seated guest (or their small bubble) to make their order, just like at the counter.",
        "Seated guests are comfier: they wait 25% longer and stay to enjoy their order.",
        "Without a waitress, you carry the order over yourself and the counter pauses briefly.",
        `With ${WAITRESS_NAME}, finished orders go straight onto her tray.`
      ];
      y = 488;
      for (const l of info) {
        text(g, l, 556, y, fit(g, l, SMALL2, 630), SOFT_INK2);
        y += 28;
      }
    }
    drawDecorTab(g) {
      const p = this.progress;
      const hovered = this.decorAt(this.mouseX, this.mouseY);
      const look2 = { ...p.look };
      if (hovered) look2[hovered.category] = hovered;
      const px = 530, py = 160, scale = 680 / W, ph = 366 * scale;
      g.save();
      rrectPath(g, px, py, 680, ph, 18);
      g.clip();
      g.translate(px, py);
      g.scale(scale, scale);
      this.drawRoom(g, look2, true, this.titleGuests, p.waitress);
      g.restore();
      setStroke(g, LINE2, 2, false);
      strokeRRect(g, px, py, 680, ph, 18);
      if (hovered && !p.ownsDecor(hovered)) {
        fillRRect(g, px + 10, py + 10, 120, 24, 12, rgb(60, 40, 28, 170));
        centered(g, "Previewing", px + 70, py + 27, BOLD_112, WHITE);
      }
      const coziness = p.coziness();
      heart(g, 540, 374, 18, rgb(226, 110, 110));
      text(g, `Coziness ${coziness}  \xB7  guests wait ${coziness}% longer (max ${MAX_COZINESS}%)`, 556, 380, BOLD_132, INK4);
      rightAligned(g, "Hover to preview \xB7 click to buy or use", 1212, 380, SMALL2, SOFT_INK2);
      DECOR_CATEGORIES.forEach((category, c) => {
        text(g, category.title, 530, 410 + c * 62, BOLD_112, SOFT_INK2);
        decorOptions(category.id).forEach((option2, o) => {
          this.drawDecorChip(g, option2, decorChip(c, o), option2 === hovered);
        });
      });
    }
    drawDecorChip(g, item2, r, hover) {
      const p = this.progress;
      const using = p.look[item2.category] === item2;
      const owned = p.ownsDecor(item2);
      const affordable = p.coins >= item2.cost;
      let fill = using ? GREEN2 : owned ? WHITE : affordable ? rgb(255, 244, 226) : rgb(238, 230, 218);
      if (hover && !using) fill = mix(fill, rgb(255, 226, 180), 0.5);
      fillRRect(g, r.x, r.y + 3, r.w, r.h, 14, rgb(60, 40, 25, 30));
      fillRRect(g, r.x, r.y, r.w, r.h, 14, fill);
      setStroke(g, using ? rgb(62, 98, 69) : LINE2, 1.4, false);
      strokeRRect(g, r.x, r.y, r.w, r.h, 14);
      const color = using ? WHITE : owned || affordable ? INK4 : SOFT_INK2;
      centered(g, item2.title, r.x + r.w / 2, r.y + 15, fit(g, item2.title, BOLD_112, r.w - 10), color);
      const status = using ? "In use" : owned ? "Owned \xB7 use" : `$${item2.cost}  \xB7  +${item2.cozy} cozy`;
      const statusColor = using ? rgb(226, 244, 228) : owned ? GREEN2 : affordable ? ORANGE2 : SOFT_INK2;
      centered(g, status, r.x + r.w / 2, r.y + 28, TINY2, statusColor);
    }
    drawUpgradeIcon(g, upgrade2, cx, cy) {
      if (upgrade2.unlocks.length > 0) {
        drawIcon(g, upgrade2.unlocks[upgrade2.unlocks.length >= 3 ? 1 : 0], cx, cy, 16, true);
        return;
      }
      fillEllipse(g, cx - 16, cy - 16, 32, 32, rgb(244, 232, 210));
      if (upgrade2.id === "TIP_JAR") {
        fillRRect(g, cx - 8, cy - 8, 16, 18, 6, rgb(255, 255, 255, 220));
        setStroke(g, rgb(120, 150, 160), 1.5, false);
        strokeRRect(g, cx - 8, cy - 8, 16, 18, 6);
        coin(g, cx, cy + 3, 4.5);
      } else {
        setFill(g, rgb(176, 112, 90));
        fillRRect(g, cx - 9, cy - 11, 18, 12, 6);
        fillRRect(g, cx - 11, cy, 22, 6, 4);
        fillRect(g, cx - 9, cy + 5, 3, 7, rgb(130, 84, 60));
        fillRect(g, cx + 6, cy + 5, 3, 7);
      }
    }
    // =====================================================================================
    // Test hooks (used by the automated browser checks, not by the game itself)
    // =====================================================================================
    debugStartDay() {
      this.startDay();
      this.fadeIn = 0;
    }
    debugGuest(seated, spot, drinkId, dessertId, regularId) {
      const spotX = seated ? SEAT_X[spot] : SLOT_X[spot];
      const c = new Customer(
        seated,
        spot,
        spotX,
        drinkId ? recipeById(drinkId) : null,
        dessertId ? recipeById(dessertId) : null,
        60,
        REGULARS.find((r) => r.id === regularId) ?? null
      );
      c.x = spotX;
      c.state = "waiting";
      this.customers.push(c);
      return c;
    }
    debugNoSpawns() {
      this.spawnTimer = 9999;
    }
    /** Presses the visible button whose label starts with `label`. */
    debugPress(label) {
      this.refreshButtons();
      const button = this.activeButtons().find((b) => b.visible && b.label.startsWith(label));
      if (!button) throw new Error(`no button ${label}`);
      button.action();
    }
    debugFinishTransition() {
      if (this.transition) {
        this.transitionT = 1;
        this.update(1e-3);
      }
      this.fadeIn = 0;
    }
    debugEndDay() {
      this.dayTime = DAY_LENGTH;
      this.customers.length = 0;
      this.flying = [];
      this.waitress.reset();
      this.update(0.01);
      this.debugFinishTransition();
    }
    debugReload() {
      this.progress = Progress.load();
      this.displayCoins = this.progress.coins;
    }
    get debugStats() {
      return {
        served: this.served,
        perfect: this.perfect,
        walkouts: this.walkouts,
        earned: this.earned,
        tips: this.tips,
        carrying: this.carrying,
        flying: this.flying.length,
        stars: this.stars
      };
    }
  };
  function flame(g, cx, cy, s) {
    g.save();
    g.translate(cx, cy);
    g.scale(s, s);
    g.beginPath();
    g.moveTo(0, -10);
    g.bezierCurveTo(6, -4, 8, 2, 6, 6);
    g.bezierCurveTo(4, 10, -4, 10, -6, 6);
    g.bezierCurveTo(-8, 1, -4, -2, 0, -10);
    setFill(g, rgb(240, 120, 60));
    g.fill();
    g.beginPath();
    g.moveTo(0, -2);
    g.bezierCurveTo(3, 1, 4, 4, 2.5, 6.5);
    g.bezierCurveTo(1, 8, -2.5, 8, -3, 6);
    g.bezierCurveTo(-4, 3, -1, 1, 0, -2);
    setFill(g, rgb(255, 210, 110));
    g.fill();
    g.restore();
  }

  // src/main.ts
  var BACKDROP = "rgb(52,38,30)";
  function start(canvas2) {
    const game2 = new Game();
    const g = canvas2.getContext("2d");
    let scale = 1;
    let offsetX = 0;
    let offsetY = 0;
    let dpr = 1;
    function resize() {
      dpr = window.devicePixelRatio || 1;
      const cssW = window.innerWidth;
      const cssH = window.innerHeight;
      canvas2.style.width = `${cssW}px`;
      canvas2.style.height = `${cssH}px`;
      canvas2.width = Math.round(cssW * dpr);
      canvas2.height = Math.round(cssH * dpr);
      scale = Math.min(cssW / W, cssH / H);
      offsetX = (cssW - W * scale) / 2;
      offsetY = (cssH - H * scale) / 2;
    }
    function toStage(e) {
      const rect = canvas2.getBoundingClientRect();
      return [(e.clientX - rect.left - offsetX) / scale, (e.clientY - rect.top - offsetY) / scale];
    }
    function draw() {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = BACKDROP;
      g.fillRect(0, 0, canvas2.width, canvas2.height);
      g.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * offsetX, dpr * offsetY);
      g.save();
      g.beginPath();
      g.rect(0, 0, W, H);
      g.clip();
      game2.render(g);
      g.restore();
    }
    let last = performance.now();
    function frame2(now) {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1e3));
      last = now;
      game2.update(dt);
      draw();
      requestAnimationFrame(frame2);
    }
    canvas2.addEventListener("pointerdown", (e) => {
      canvas2.focus();
      game2.audio.unlock();
      const [x, y] = toStage(e);
      game2.press(x, y);
      e.preventDefault();
    });
    canvas2.addEventListener("pointermove", (e) => {
      const [x, y] = toStage(e);
      game2.mouseX = x;
      game2.mouseY = y;
      canvas2.style.cursor = game2.wantsHand() ? "pointer" : "default";
    });
    canvas2.addEventListener("pointerleave", () => {
      game2.release();
      game2.mouseX = -1;
      game2.mouseY = -1;
    });
    canvas2.addEventListener("pointercancel", () => game2.release());
    canvas2.addEventListener("pointerup", (e) => {
      game2.release();
      if (e.pointerType !== "mouse") {
        game2.mouseX = -1;
        game2.mouseY = -1;
      }
    });
    window.addEventListener("keydown", (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      game2.audio.unlock();
      if (game2.key(e.key)) e.preventDefault();
    });
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") game2.onHidden();
    });
    window.addEventListener("pagehide", () => game2.saveOnExit());
    resize();
    draw();
    requestAnimationFrame(frame2);
    return game2;
  }
  var canvas = document.getElementById("game");
  var game = start(canvas);
  window.cafe = {
    game,
    characters: character_exports,
    pets: pet_exports,
    draw: () => game.render(canvas.getContext("2d"))
  };
})();
