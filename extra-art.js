/* 扩充牌组矢量插画（85 个物件插画 + 40 个人物徽章 + 26 个数字符号图形）与 emoji 插画回退 */
(() => {
  const ART = window.CARD_ART || (window.CARD_ART = {});
  const C = (cx, cy, r, fill, extra = "") => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" ${extra}/>`;
  const O = (cx, cy, rx, ry, fill, extra = "") => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`;
  const R = (x, y, w, h, rx, fill, extra = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${extra}/>`;
  const P = (pts, fill, extra = "") => `<polygon points="${pts}" fill="${fill}" ${extra}/>`;
  const PATH = (d, fill, extra = "") => `<path d="${d}" fill="${fill}" ${extra}/>`;
  const L = (x1, y1, x2, y2, color = "#4a3225", w = 2.1) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`;
  const T = (x, y, txt, size, fill = "#3a281d", weight = 900) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="${weight}" font-family="Verdana, 'Microsoft YaHei', sans-serif" fill="${fill}" stroke="none">${txt}</text>`;
  const EYES = (y = 31, dx = 5) => `<circle cx="${32 - dx}" cy="${y}" r="1.8" fill="#33231c" stroke="none"/><circle cx="${32 + dx}" cy="${y}" r="1.8" fill="#33231c" stroke="none"/>`;
  const starPts = (cx, cy, r1, r2, n = 5) => {
    const pts = [];
    for (let i = 0; i < n * 2; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / n;
      const r = i % 2 ? r2 : r1;
      pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
    }
    return pts.join(" ");
  };
  const S = (star = "", bg = "#f7f1e3") => `${C(32, 32, 29, bg, 'stroke="none" opacity=".5"')}${star}`;

  /* ---------------- 数字、符号与几何形状 ---------------- */
  const NUM_BADGES = {
    "加号": "+", "减号": "−", "乘号": "×", "除号": "÷", "等号": "=", "大于号": ">", "小于号": "<", "百分号": "%"
  };
  const NUM_COLORS = { "0": "#f6d5cf", "1": "#fbe2c4", "2": "#f7ecc4", "3": "#d9f0dc", "4": "#d7e9f8", "5": "#e9def5", "6": "#f8dfe9", "7": "#f6d5cf", "8": "#fbe2c4", "9": "#d7e9f8" };
  for (let i = 0; i <= 9; i++) {
    ART[String(i)] = `${R(10, 8, 44, 48, 10, NUM_COLORS[String(i)], 'stroke="#c7ad89" stroke-width="2"')}${R(14, 12, 36, 40, 7, "#fffdf8", 'stroke="none"')}${T(32, 44, String(i), 32)}`;
  }
  const SYM_COLORS = ["#f6d5cf", "#d7e9f8", "#d9f0dc", "#fbe2c4", "#e9def5", "#f8dfe9", "#d7e9f8", "#f7ecc4"];
  Object.entries(NUM_BADGES).forEach(([k, sym], i) => {
    ART[k] = `${R(10, 8, 44, 48, 10, SYM_COLORS[i], 'stroke="#c7ad89" stroke-width="2"')}${T(32, 44, sym, 33, "#3d2a1e")}`;
  });
  Object.assign(ART, {
    "圆形": `${C(32, 33, 22, "#f6d5cf", 'stroke="#c84b38" stroke-width="3"')}`,
    "正方形": `${R(13, 14, 38, 38, 3, "#cfe6fa", 'stroke="#3c78a8" stroke-width="3"')}`,
    "三角形": `${P("32,10 57,52 7,52", "#d6f0d9", 'stroke="#3f8251" stroke-width="3"')}`,
    "五角星": `${P(starPts(32, 34, 25, 11), "#ffe07a", 'stroke="#b9891c" stroke-width="2.5"')}`,
    "心形": `${PATH("M32 53 C10 38 8 22 18 16 C25 12 31 17 32 21 C33 17 39 12 46 16 C56 22 54 38 32 53 Z", "#f58aa8", 'stroke="#b83b5b" stroke-width="2.5"')}`,
    "菱形": `${P("32,8 55,32 32,56 9,32", "#e8dcf6", 'stroke="#7c54a8" stroke-width="3"')}`,
    "月牙形": `${PATH("M41 10 C23 14 17 35 31 47 C38 53 49 51 54 45 C40 49 29 39 30 27 C31 18 35 13 41 10 Z", "#f7cf4d", 'stroke="#a97e14" stroke-width="2.4"')}`,
    "水滴形": `${PATH("M32 8 C32 8 15 29 15 39 C15 50 23 56 32 56 C41 56 49 50 49 39 C49 29 32 8 32 8 Z", "#9ad6f7", 'stroke="#357aa8" stroke-width="2.5"')}${O(25, 39, 3, 6, "#fff", 'stroke="none" opacity=".7"')}`
  });

  /* ---------------- 参数化卡通人物徽章 ---------------- */
  function portrait(cfg) {
    const skin = cfg.skin || "#f6cfa8";
    const robe = cfg.robe || "#4e6d8c";
    const hair = cfg.hair || "#332620";
    let s = C(32, 32, 29, cfg.bg || "#f6ecd9", 'stroke="none" opacity=".75"');

    // 后层头发 / 长辫子
    if (cfg.hairBack === "long") s += O(32, 33, 17, 20, hair);
    if (cfg.hairBack === "afro") {
      s += [-18, -10, 0, 10, 18].map((dx, i) => C(32 + dx, 20 + (i % 2) * -3, 9, hair)).join("");
    }

    // 肩膀衣袍
    s += PATH("M11 61 Q13 45 32 45 Q51 45 53 61 Z", robe);
    s += PATH("M25 46 L32 54 L39 46", "none", `stroke="${cfg.trim || "#f4e6cc"}" stroke-width="2.4"`);
    s += R(28, 41, 8, 7, 3, skin);

    // 双耳与脸
    s += C(18, 32, 3.2, skin) + C(46, 32, 3.2, skin) + O(32, 31, 13.5, 14, skin);

    // 刘海与发型
    if (cfg.hairFront === "bangs") {
      s += PATH("M19 27 Q20 16 32 16 Q44 16 45 27 Q38 21 32 23 Q25 21 19 27 Z", hair);
    } else if (cfg.hairFront === "part") {
      s += PATH("M18 27 Q20 15 33 15 Q43 16 45 26 Q36 20 26 23 L20 28 Z", hair);
    } else if (cfg.hairFront === "bun") {
      s += PATH("M19 26 Q21 16 32 16 Q43 16 45 26 Q32 21 19 26 Z", hair);
      s += C(32, 12, 6.5, hair);
    } else if (cfg.hairFront === "doublebun") {
      s += C(18, 16, 7, hair) + C(46, 16, 7, hair) + C(18, 16, 3.5, "#e2483d", 'stroke="none"') + C(46, 16, 3.5, "#e2483d", 'stroke="none"');
      s += PATH("M19 26 Q21 17 32 17 Q43 17 45 26 Z", hair);
    } else if (cfg.hairFront === "curly") {
      s += [19, 24, 30, 36, 41, 45].map((x, i) => C(x, 19 - (i % 2) * 3, 6.5, hair)).join("") + C(17, 28, 5, hair) + C(47, 28, 5, hair);
    }

    // 五官与腮红
    s += O(24, 34, 3, 1.8, "#f28f8f", 'stroke="none" opacity=".55"') + O(40, 34, 3, 1.8, "#f28f8f", 'stroke="none" opacity=".55"');
    s += EYES(30.5, 5);
    s += PATH("M28 36.5 Q32 39 36 36.5", "none", 'stroke="#5a3628" stroke-width="1.7"');

    if (cfg.beard === "full") s += PATH("M20 35 Q22 49 32 51 Q42 49 44 35 Q40 42 32 41 Q24 42 20 35 Z", cfg.beardColor || hair);
    if (cfg.beard === "long") s += PATH("M21 36 Q23 53 32 56 Q41 53 43 36 Q38 40 32 39 Q26 40 21 36 Z", cfg.beardColor || hair);
    if (cfg.beard === "mustache") s += PATH("M25 35 Q29 32 32 35 Q35 32 39 35 Q35 38 32 36 Q29 38 25 35 Z", cfg.beardColor || hair);
    if (cfg.beard === "whiteLong") s += PATH("M21 35 Q23 53 32 57 Q41 53 43 35 Q38 40 32 39 Q26 40 21 35 Z", "#f4f1ea") + PATH("M25 34 Q29 31 32 34 Q35 31 39 34 Q35 37 32 35 Q29 37 25 34 Z", "#f4f1ea");
    s += PATH("M28 37 Q32 39 36 37", "none", 'stroke="#8d4b3a" stroke-width="1.4"');

    if (cfg.glasses) {
      s += `<g fill="none" stroke="#3a2d25" stroke-width="1.8"><circle cx="26.5" cy="30.5" r="4.5" fill="#fff" fill-opacity=".2"/><circle cx="37.5" cy="30.5" r="4.5" fill="#fff" fill-opacity=".2"/><path d="M31 30.5 H33"/></g>`;
    }

    // 帽子与头饰
    const hat = cfg.hat;
    if (hat === "mian") {
      s += R(21, 15, 22, 10, 3, "#2e2724") + R(12, 9, 40, 7, 2, "#2b2421");
      [15, 21, 27, 37, 43, 49].forEach((x) => { s += L(x, 16, x, 22, "#d9b456", 1.3) + C(x, 23, 1.6, "#f4cf62", 'stroke="none"'); });
    } else if (hat === "guan") {
      s += R(23, 5, 18, 18, 3, "#332823") + R(20, 14, 24, 5, 2, "#d5a440") + L(27, 8, 27, 13, "#d5a440", 1.6) + L(37, 8, 37, 13, "#d5a440", 1.6);
    } else if (hat === "futou") {
      s += PATH("M20 24 Q20 13 32 13 Q44 13 44 24 Z", "#2e2725") + R(5, 20, 17, 5, 2, "#2e2725") + R(42, 20, 17, 5, 2, "#2e2725");
    } else if (hat === "helmet") {
      s += PATH("M18 25 Q18 11 32 11 Q46 11 46 25 Z", cfg.hatColor || "#7d8794") + R(17, 23, 30, 4, 2, cfg.hatTrim || "#d7ab45");
      s += O(32, 6, 5, 6, cfg.plume || "#d94b3c") + L(32, 10, 32, 14, "#7d2d22", 2);
    } else if (hat === "phoenix") {
      s += P("20,22 22,10 27,16 32,7 37,16 42,10 44,22", "#f0bd45") + C(32, 15, 2.5, "#d94848") + C(24, 17, 1.8, "#4ba3d3") + C(40, 17, 1.8, "#4ba3d3") + L(44, 14, 54, 10, "#d5a440", 1.8);
    } else if (hat === "wrap") {
      s += PATH("M18 25 Q19 13 32 13 Q45 13 46 25 L19 26 Z", cfg.hatColor || "#4f7a55") + R(17, 22, 30, 4, 2, cfg.hatColor || "#4f7a55") + P("44,22 54,16 52,27", cfg.hatColor || "#4f7a55");
    } else if (hat === "blackOfficial") {
      s += R(20, 13, 24, 12, 3, "#262225") + R(4, 18, 17, 4, 2, "#262225") + R(43, 18, 17, 4, 2, "#262225") + C(32, 16, 3, "#d94b3c", 'stroke="none"');
    } else if (hat === "qing") {
      s += P("17,24 32,9 47,24", "#2e2b30") + O(32, 24, 17, 4.5, "#d9a441") + C(32, 8, 4, "#c9382d");
    } else if (hat === "furhat") {
      s += O(32, 18, 17, 8, "#8b5e3c") + PATH("M19 22 Q22 10 32 10 Q42 10 45 22 Z", "#a8764e") + C(32, 11, 4, "#c43f35");
    } else if (hat === "beret") {
      s += O(33, 17, 17, 7, cfg.hatColor || "#b84a3a", 'transform="rotate(-10 33 17)"') + L(33, 10, 35, 7, "#5a3d2c", 2);
    } else if (hat === "bicorne") {
      s += P("7,23 32,9 57,23 32,18", "#2b303c") + PATH("M11 22 Q32 15 53 22", "none", 'stroke="#e5b94e" stroke-width="2.5"');
    } else if (hat === "sailor") {
      s += O(32, 21, 21, 5, "#6b4a32") + PATH("M21 20 Q22 9 32 9 Q42 9 43 20 Z", "#7d5a40") + P("42,12 54,4 50,17", "#d94848");
    } else if (hat === "cap") {
      s += PATH("M19 23 Q20 12 32 12 Q44 12 45 23 Z", cfg.hatColor || "#3c82c9") + O(36, 23, 13, 3, cfg.hatColor || "#3c82c9") + L(45, 18, 47, 13, "#fff", 1.6);
    } else if (hat === "helmetWork") {
      s += PATH("M18 25 Q18 11 32 11 Q46 11 46 25 Z", cfg.hatColor || "#f5c431") + R(16, 23, 32, 4, 2, cfg.hatColor || "#f5c431") + R(29, 11, 6, 12, 2, cfg.hatTrim || "#d89b1d");
    } else if (hat === "nurseCap") {
      s += P("20,20 44,20 40,10 24,10", "#ffffff", 'stroke="#4a3225" stroke-width="2"') + PATH("M30 12 H34 M32 10.5 V15.5", "none", 'stroke="#d94343" stroke-width="2"');
    }

    // 手持小道具
    const prop = cfg.prop;
    if (prop === "fan") s += P("32,57 22,42 38,39 44,46", "#fff8e8") + L(32, 57, 26, 42, "#b79c6d", 1.2) + L(32, 57, 33, 40, "#b79c6d", 1.2) + L(32, 57, 40, 43, "#b79c6d", 1.2);
    if (prop === "apple") s += C(47, 49, 7, "#df4a3a") + L(47, 42, 48, 39, "#5a3d2c", 2) + O(51, 41, 3.5, 1.8, "#5b9e54");
    if (prop === "flask") s += P("45,38 49,38 49,44 56,56 38,56 45,44", "#d9f2ff") + P("42,49 52,49 55,55 39,55", "#6cc27a");
    if (prop === "scroll") s += R(40, 40, 14, 18, 3, "#efe0bf") + L(43, 45, 51, 45, "#9b7b52", 1.4) + L(43, 50, 51, 50, "#9b7b52", 1.4);
    if (prop === "sword") s += L(44, 36, 55, 55, "#cfd6df", 3.5) + L(40, 44, 50, 38, "#d5a440", 3) + L(41, 40, 46, 46, "#7d4c2a", 3);
    if (prop === "note") s += T(49, 54, "♪", 22, "#6a459c");
    if (prop === "notes2") s += T(49, 52, "♫", 21, "#6a459c");
    if (prop === "cup") s += R(42, 44, 12, 10, 3, "#f3f0e8") + PATH("M54 46 Q59 49 54 52", "none") + L(41, 55, 55, 55, "#d5a440", 2.5);
    if (prop === "board") s += R(37, 39, 24, 18, 3, "#f8f5ec") + T(49, 50, "E=mc²", 7.2, "#3b2c22", 800);
    if (prop === "brush") s += L(42, 56, 55, 38, "#8a5732", 3) + P("53,40 56,34 58,39", "#4a3225") + C(42, 54, 4, "#d94b3c", 'stroke="none"');
    if (prop === "sunflower") s += C(48, 46, 9, "#f2c230") + C(48, 46, 4.5, "#6b4427") + L(45, 55, 50, 58, "#4f8a47", 2.5);
    if (prop === "pen") s += P("44,56 55,33 57,36 48,57", "#fffaf0") + L(46, 52, 55, 35, "#5b432e", 1.3);
    if (prop === "box") s += R(38, 39, 21, 18, 2, "#d7a565") + L(38, 46, 59, 46, "#b88242", 1.5) + R(46, 39, 4, 18, 0, "#f3dfb7", 'stroke="none"');
    if (prop === "bag") s += R(40, 38, 18, 20, 3, "#f5c431") + PATH("M44 38 Q49 33 54 38", "none", 'stroke="#4a3225" stroke-width="2"');
    if (prop === "cross") s += R(40, 39, 19, 18, 4, "#fff") + PATH("M48 42 H52 V46 H56 V50 H52 V54 H48 V50 H44 V46 H48 Z", "#df4a3a", 'stroke="none"');
    if (prop === "moon") s += O(49, 17, 7, 7, "#f7d564") + C(52, 15, 6, cfg.bg || "#f6ecd9", 'stroke="none"');
    if (prop === "jade") s += C(49, 46, 8, "#ffffff") + O(45, 35, 3, 8, "#ffffff") + O(52, 35, 3, 8, "#ffffff") + EYES2(49, 45);
    if (prop === "stones") s += [0, 1, 2, 3, 4].map((i) => { const cols = ["#e4574f", "#f2c230", "#5cb878", "#4d94e8", "#9b6bd6"]; return C(40 + (i % 3) * 8, 43 + Math.floor(i / 3) * 9, 4.2, cols[i]); }).join("");

    // 人物专属小标记
    if (cfg.staff) s += L(50, 30, 56, 56, "#5b3d2c", 2.5) + C(50, 30, 3, "#d5a440");
    if (cfg.pipaRake) s += L(50, 33, 58, 55, "#8a5a32", 2.5) + R(46, 31, 10, 3, 1, "#cfd6df");
    return s;
  }
  const EYES2 = (cx, cy) => `<circle cx="${cx - 2.2}" cy="${cy}" r=".9" fill="#33231c" stroke="none"/><circle cx="${cx + 2.2}" cy="${cy}" r=".9" fill="#33231c" stroke="none"/>`;

  const PORTRAITS = {
    "孔子": { hat: "guan", beard: "whiteLong", robe: "#5b6f8c", bg: "#f5e8cc", prop: "scroll" },
    "屈原": { hairFront: "bun", beard: "long", beardColor: "#3a2d25", robe: "#5e8c7a", bg: "#e4f0e8", prop: "scroll" },
    "秦始皇": { hat: "mian", beard: "mustache", robe: "#2f2c33", trim: "#d5a440", bg: "#f2dfbe", prop: "sword" },
    "项羽": { hat: "helmet", hatColor: "#49525e", plume: "#d83b30", beard: "mustache", hairFront: "part", robe: "#8a342c", bg: "#f7dcd2" },
    "刘邦": { hat: "guan", beard: "mustache", robe: "#7a3e2e", bg: "#f4e5cb", prop: "cup" },
    "曹操": { hat: "futou", beard: "full", robe: "#4d3b68", bg: "#eae2f4", prop: "scroll" },
    "关羽": { hat: "wrap", hatColor: "#3f7a4f", beard: "long", hair: "#2c221d", robe: "#4a7c54", bg: "#e1efe2", prop: "sword" },
    "诸葛亮": { hat: "guan", beard: "long", hair: "#2e2622", robe: "#e8e3d5", trim: "#5b6f8c", bg: "#e7eef5", prop: "fan" },
    "华佗": { hairFront: "bun", beard: "whiteLong", robe: "#d9d1be", bg: "#eef2e6", prop: "flask" },
    "李白": { hat: "futou", beard: "mustache", robe: "#6b93b8", bg: "#e4eff8", prop: "cup" },
    "杜甫": { hat: "futou", beard: "long", hair: "#4a3b32", beardColor: "#4a3b32", robe: "#8b7c68", bg: "#efe7d8", prop: "scroll" },
    "白居易": { hat: "futou", beard: "mustache", robe: "#5d8a88", bg: "#e3f1f0", prop: "fan" },
    "武则天": { hairFront: "bun", hairBack: "long", hat: "phoenix", robe: "#c94b4b", trim: "#f0c14b", bg: "#fbe4d4", prop: "scroll" },
    "苏轼": { hat: "guan", beard: "long", robe: "#4f718c", bg: "#e2edf5", prop: "cup" },
    "岳飞": { hat: "helmet", hatColor: "#6b7787", beard: "mustache", robe: "#8c3c2e", bg: "#f6e2d5", prop: "sword" },
    "包青天": { hat: "blackOfficial", beard: "long", skin: "#c89668", robe: "#3b3d4d", bg: "#e4e4ea", prop: "scroll" },
    "花木兰": { hairFront: "bangs", hairBack: "long", hat: "helmet", hatColor: "#9b4b4b", plume: "#e25844", beard: false, robe: "#b84b45", bg: "#f8e1e2", prop: "sword", skin: "#f9d6b5" },
    "成吉思汗": { hat: "furhat", beard: "full", robe: "#6e4b32", trim: "#d9ab55", bg: "#f1e4cf", staff: true },
    "郑和": { hat: "futou", beard: "mustache", robe: "#3d6fa8", bg: "#e1eef8", prop: "scroll" },
    "康熙": { hat: "qing", beard: "mustache", beardColor: "#3a2c22", robe: "#e0b23e", trim: "#2e5a88", bg: "#f8ecc9", prop: "scroll" },
    "乾隆": { hat: "qing", beard: "long", beardColor: "#2e2622", robe: "#e5b53d", trim: "#2e5a88", bg: "#f8ecc9", prop: "fan" },
    "牛顿": { hairFront: "curly", hair: "#e8e4dc", beard: false, robe: "#7b3f3f", bg: "#f5e8dc", prop: "apple", glasses: false },
    "爱因斯坦": { hairFront: "afro", hairBack: "afro", hair: "#f4f1eb", beard: "mustache", beardColor: "#f4f1eb", robe: "#7a6f63", bg: "#e8eef5", prop: "board" },
    "爱迪生": { hairFront: "part", hair: "#d9d4cb", beard: false, robe: "#3e4d63", bg: "#eef1f5", prop: "flask" },
    "达芬奇": { hat: "beret", hatColor: "#a64738", hair: "#8c8378", beard: "whiteLong", beardColor: "#e8e3da", robe: "#4d5f73", bg: "#efe8dc", prop: "brush" },
    "梵高": { hairFront: "part", hair: "#d97836", beard: "full", beardColor: "#d97836", hat: "beret", hatColor: "#d8a941", robe: "#4c7d70", bg: "#f9edcb", prop: "sunflower" },
    "莎士比亚": { hairFront: "part", hair: "#5a3b29", beard: "full", beardColor: "#5a3b29", robe: "#5b3b2b", trim: "#d9b455", bg: "#efe2d0", prop: "pen" },
    "贝多芬": { hairFront: "curly", hair: "#5d4a3c", beard: false, robe: "#33455c", bg: "#e4ebf3", prop: "note" },
    "莫扎特": { hairFront: "curly", hair: "#eadfce", beard: false, robe: "#8b3d4f", trim: "#f0d38a", bg: "#f7e6ec", prop: "notes2" },
    "居里夫人": { hairFront: "bangs", hairBack: "long", hair: "#6d503b", robe: "#3d454d", bg: "#e7ecef", prop: "flask" },
    "拿破仑": { hat: "bicorne", hairFront: "part", hair: "#4b3b2f", beard: false, robe: "#2f4470", trim: "#e0b64a", bg: "#e2e9f5", staff: true },
    "哥伦布": { hat: "sailor", hairFront: "part", hair: "#5a4232", beard: "full", beardColor: "#7b6a5b", robe: "#3e5c46", bg: "#e5efe7", prop: "board" },
    "护士": { hat: "nurseCap", hairFront: "bangs", hair: "#5b3d2e", beard: false, robe: "#f39bb4", bg: "#fde8ef", prop: "cross" },
    "快递员": { hat: "cap", hatColor: "#2f78c4", hairFront: "bangs", beard: false, robe: "#3b86d9", bg: "#e1effc", prop: "box" },
    "外卖员": { hat: "helmetWork", hatColor: "#f7c928", hairFront: "bangs", beard: false, robe: "#f5c625", bg: "#fff4ce", prop: "bag" },
    // 神话人物
    "孙悟空": { hairFront: "part", hair: "#b57a40", skin: "#d59b62", robe: "#d97b2b", trim: "#f2c14e", bg: "#fbe7c6", prop: "note", beard: false, hat: "none" },
    "猪八戒": { hairFront: "bangs", hair: "#4b352a", skin: "#f4b3ad", robe: "#3b3430", trim: "#d9a441", bg: "#f8e2df", prop: "cup", beard: false },
    "哪吒": { hairFront: "doublebun", hair: "#2f2521", skin: "#f7d0ad", robe: "#e34235", trim: "#f7c948", bg: "#fbe1da", prop: "sword", beard: false },
    "嫦娥": { hairFront: "bun", hairBack: "long", hair: "#2c2424", skin: "#f9d7bc", robe: "#b79bdb", trim: "#fff3f6", bg: "#f2ebfa", prop: "jade", beard: false },
    "女娲": { hairFront: "bun", hairBack: "long", hair: "#322825", skin: "#f5ccb0", robe: "#5da27d", trim: "#f0c964", bg: "#e2f2e8", prop: "stones", beard: false }
  };
  // 孙悟空金箍圈、猪鼻、哪吒乾坤圈等面部特征追加
  Object.entries(PORTRAITS).forEach(([name, cfg]) => {
    let inner = portrait(cfg);
    if (name === "孙悟空") {
      inner = C(32, 32, 29, cfg.bg, 'stroke="none" opacity=".75"') + PATH("M20 25 Q21 14 32 14 Q43 14 44 25 Z", "#b57a40") +
        PATH("M11 61 Q13 45 32 45 Q51 45 53 61 Z", "#d97b2b") + O(32, 31, 14, 14.5, "#b57a40") +
        O(27.5, 32, 6.5, 8, "#f9e1c4") + O(36.5, 32, 6.5, 8, "#f9e1c4") + O(32, 37, 7, 5.5, "#f9e1c4") +
        EYES(30.5, 5) + PATH("M28 38 Q32 40.5 36 38", "none", 'stroke="#5a3628" stroke-width="1.6"') +
        R(19, 21, 26, 3.5, 1.8, "#f4c542", 'stroke="#8c6214" stroke-width="1.4"') +
        PATH("M23 20 Q12 4 8 9 Q14 14 21 21", "#e25844") + PATH("M41 20 Q52 4 56 9 Q50 14 43 21", "#e25844") +
        `<g><line x1="45" y1="38" x2="56" y2="57" stroke="#d5a440" stroke-width="4" stroke-linecap="round"/><circle cx="44" cy="36" r="3" fill="#c93c32"/></g>`;
    } else if (name === "猪八戒") {
      inner += O(32, 35, 7.5, 5.5, "#eb8d88", 'stroke="#8d4b45" stroke-width="1.8"') + C(29.5, 35, 1.3, "#5a322e", 'stroke="none"') + C(34.5, 35, 1.3, "#5a322e", 'stroke="none"') +
        O(15, 29, 6, 9, "#f4b3ad", 'transform="rotate(25 15 29)"') + O(49, 29, 6, 9, "#f4b3ad", 'transform="rotate(-25 49 29)"') +
        L(50, 34, 58, 56, "#8a5a32", 2.8) + PATH("M47 34 H57 M49 31 V37 M53 31 V37 M56 31 V37", "none", 'stroke="#cfd6df" stroke-width="2.2"');
    } else if (name === "哪吒") {
      inner += C(46, 45, 8, "none", 'stroke="#f4c542" stroke-width="2.6"') + C(46, 45, 4.5, "none", 'stroke="#e34235" stroke-width="1.5"');
    }
    ART[name] = inner;
  });

  /* ---------------- 虫虫世界 ---------------- */
  Object.assign(ART, {
    "蜻蜓": `${O(19, 24, 14, 4.8, "#e3f4ff", 'transform="rotate(-22 19 24)" opacity=".9"')}${O(45, 24, 14, 4.8, "#e3f4ff", 'transform="rotate(22 45 24)" opacity=".9"')}${O(21, 34, 12, 4.2, "#d3edff", 'transform="rotate(-8 21 34)"')}${O(43, 34, 12, 4.2, "#d3edff", 'transform="rotate(8 43 34)"')}${R(29.5, 19, 5, 38, 2.5, "#4e84b4")}${L(30, 28, 34, 28, "#2d5c85", 1.3)}${L(30, 35, 34, 35, "#2d5c85", 1.3)}${L(30, 42, 34, 42, "#2d5c85", 1.3)}${C(32, 15, 8, "#5f9bd1")}${C(27, 14, 3, "#2b4d6e")}${C(37, 14, 3, "#2b4d6e")}`,
    "萤火虫": `${O(32, 33, 11, 16, "#5a3f2e")}${PATH("M32 18 V47", "none", 'stroke="#38261b" stroke-width="1.8"')}${O(32, 20, 9, 6, "#d97745")}${C(27, 19, 1.5, "#33231c", 'stroke="none"')}${C(37, 19, 1.5, "#33231c", 'stroke="none"')}${PATH("M26 15 Q20 8 16 10 M38 15 Q44 8 48 10", "none")}${C(32, 50, 11, "#ffe86b", 'stroke="none" opacity=".45"')}${C(32, 49, 7.5, "#f7d33e", 'stroke="#b99318" stroke-width="1.6"')}${L(14, 49, 9, 49, "#e0b31c", 2)}${L(50, 49, 55, 49, "#e0b31c", 2)}${L(32, 5, 32, 1, "#e0b31c", 2)}`,
    "螳螂": `${PATH("M32 7 L21 20 L43 20 Z", "#7ac74f")}${C(26, 16, 2.5, "#2f5720")}${C(38, 16, 2.5, "#2f5720")}${R(29, 20, 6, 21, 3, "#7ac74f")}${PATH("M32 40 Q40 46 34 55 L28 50 Z", "#6bb543")}${PATH("M29 25 L15 26 L20 37 M35 25 L49 26 L44 37", "none", 'stroke="#5c9c36" stroke-width="3.4"')}${PATH("M28 38 L19 50 M36 38 L45 50", "none", 'stroke="#5c9c36" stroke-width="2.6"')}${PATH("M27 7 L22 2 M37 7 L42 2", "none", 'stroke-width="1.5"')}`,
    "蚕宝宝": `${PATH("M6 50 Q32 58 58 48 Q50 38 34 44 Q18 40 6 50 Z", "#7ab867")}${C(15, 40, 8, "#f8f4e8")}${C(24, 37, 8.5, "#fbf8f0")}${C(33, 38, 8.5, "#f8f4e8")}${C(42, 36, 8, "#fbf8f0")}${C(50, 33, 7, "#fffdf6")}${C(48, 32, 1.2, "#33231c", 'stroke="none"')}${C(53, 32, 1.2, "#33231c", 'stroke="none"')}${PATH("M18 40 L19 43 M28 38 L29 41 M37 39 L38 42", "none", 'stroke="#c7bfae" stroke-width="1.5"')}`,
    "知了": `${O(18, 38, 11, 17, "#efe5cf", 'transform="rotate(24 18 38)" opacity=".92"')}${O(46, 38, 11, 17, "#efe5cf", 'transform="rotate(-24 46 38)" opacity=".92"')}${PATH("M12 34 L25 46 M52 34 L39 46", "none", 'stroke="#c9b796" stroke-width="1.3"')}${PATH("M25 20 Q32 15 39 20 L42 48 Q32 55 22 48 Z", "#9c7246")}${PATH("M26 30 H38 M26 37 H38 M27 44 H37", "none", 'stroke="#6f4e2c" stroke-width="1.6"')}${O(32, 19, 10, 7, "#7d5935")}${C(23, 18, 3.2, "#c94b3b")}${C(41, 18, 3.2, "#c94b3b")}${PATH("M25 13 L20 8 M39 13 L44 8", "none")}`,
    "蚯蚓": `${O(18, 52, 11, 4, "#a67c52")}${O(46, 53, 12, 4, "#b48a60")}${PATH("M8 43 C15 20 26 56 36 30 C42 14 51 28 55 19", "none", 'stroke="#4a3225" stroke-width="11" stroke-linecap="round"')}${PATH("M8 43 C15 20 26 56 36 30 C42 14 51 28 55 19", "none", 'stroke="#eb98a0" stroke-width="7.5" stroke-linecap="round"')}${PATH("M15 30 L19 33 M22 40 L26 37 M35 32 L39 34 M45 23 L47 27", "none", 'stroke="#c96b75" stroke-width="1.5"')}`,
    "蜈蚣": (() => {
      let g = "";
      for (let i = 0; i < 9; i++) {
        const x = 12 + i * 5.2, y = 36 + Math.sin(i * 0.8) * 6;
        g += L(x, y - 3, x - 3, y - 11) + L(x, y + 3, x - 3, y + 11) + C(x, y, 4.8, i % 2 ? "#d97b38" : "#e88c44");
      }
      const hx = 12 + 8 * 5.2, hy = 36 + Math.sin(8 * 0.8) * 6;
      return g + C(hx + 2, hy, 5.8, "#c95b2c") + PATH(`M${hx + 5} ${hy - 3} Q${hx + 11} ${hy - 9} ${hx + 13} ${hy - 5} M${hx + 5} ${hy + 3} Q${hx + 11} ${hy + 9} ${hx + 13} ${hy + 5}`, "none", 'stroke="#4a3225" stroke-width="1.6"') + C(hx + 4, hy - 2, 1.2, "#2b1b12", 'stroke="none"');
    })(),
    "西瓜虫": `${O(32, 34, 22, 15, "#95a3b5")}${PATH("M14 30 Q32 16 50 30 M14 40 Q32 50 50 40", "none", 'stroke="#6d7b8c" stroke-width="1.4"')}${PATH("M22 22 Q19 34 22 47 M28 20 Q26 34 28 49 M34 20 Q34 34 34 49 M40 21 Q42 34 40 48 M46 23 Q49 34 46 45", "none", 'stroke="#5d6b7c" stroke-width="2"')}${L(10, 38, 5, 43) + L(12, 45, 8, 49) + L(52, 38, 57, 43) + L(50, 45, 54, 49)}${PATH("M12 28 Q5 22 7 17", "none")}`,
    "飞蛾": `${PATH("M26 24 Q6 12 7 33 Q9 42 25 37 Z", "#e6d5b8")}${PATH("M38 24 Q58 12 57 33 Q55 42 39 37 Z", "#e6d5b8")}${PATH("M25 34 Q12 40 18 52 L28 44 Z", "#d6bf99")}${PATH("M39 34 Q52 40 46 52 L36 44 Z", "#d6bf99")}${C(18, 27, 3.5, "#8d6b48", 'stroke="none"')}${C(46, 27, 3.5, "#8d6b48", 'stroke="none"')}${O(32, 36, 5, 13, "#8d7052")}${C(32, 22, 6, "#a58a68")}${PATH("M29 17 Q21 8 16 11 M35 17 Q43 8 48 11", "none", 'stroke-width="1.6"')}`,
    "独角仙": `${PATH("M15 32 L7 24 M15 40 L5 42 M17 47 L9 53 M49 32 L57 24 M49 40 L59 42 M47 47 L55 53", "none", 'stroke-width="2.8"')}${O(32, 39, 14, 15, "#4b3024")}${L(32, 25, 32, 53, "#2a1a12", 2)}${O(32, 25, 10, 7, "#634130")}${C(32, 18, 7, "#5a3928")}${PATH("M31 18 Q26 4 34 3 Q32 11 35 18 Z", "#3d2519")}${PATH("M26 20 Q23 14 20 15 M38 20 Q41 14 44 15", "none", 'stroke-width="2.4"')}`,
    "竹节虫": `${L(10, 46, 54, 22, "#6d8f3e", 4.5)}${C(22, 39.5, 2.5, "#5a7a32")}${C(34, 34, 2.5, "#5a7a32")}${C(45, 28, 2.5, "#5a7a32")}${PATH("M24 38 L17 27 L11 27 M25 39 L21 52 L15 54 M39 31 L36 20 L30 18 M41 30 L48 43 L53 45", "none", 'stroke="#5a7a32" stroke-width="2"')}${C(54, 21, 4, "#7da44a")}${PATH("M57 19 L62 12 M57 22 L62 19", "none", 'stroke-width="1.4"')}${PATH("M14 18 Q22 10 27 18 Q20 24 14 18 Z", "#8cc45a")}`,
    "金龟子": `${PATH("M18 30 L8 25 M17 39 L6 40 M20 47 L11 53 M46 30 L56 25 M47 39 L58 40 M44 47 L53 53", "none", 'stroke-width="2.5"')}${O(32, 38, 14, 15, "#3f9e63")}${PATH("M32 23 V52", "none", 'stroke="#236c3f" stroke-width="2"')}${O(32, 23, 10, 6, "#5ec47e")}${C(32, 17, 7, "#3a8754")}${PATH("M25 14 L19 8 M23 15 L17 12 M27 13 L25 6 M39 14 L45 8 M41 15 L47 12 M37 13 L39 6", "none", 'stroke-width="1.8"')}${O(27, 33, 3, 6, "#9be8b6", 'stroke="none" opacity=".7"')}`
  });

  /* ---------------- 派对、衣物、厨房、电影 ---------------- */
  Object.assign(ART, {
    "派对帽": `${P("32,7 15,52 49,52", "#5b9fe8")}${P("23,27 39,21 42,29 20,36", "#f5c542", 'stroke="none"')}${P("18,42 45,33 47,41 16,49", "#e2586f", 'stroke="none"')}${C(32, 7, 6, "#f5c542")}${PATH("M15 52 Q32 61 49 52", "none", 'stroke="#9b7b52" stroke-width="1.6"')}${C(12, 20, 2.2, "#e2586f", 'stroke="none"')}${C(54, 24, 2.2, "#5b9fe8", 'stroke="none"')}`,
    "彩带": `${PATH("M14 8 C26 14 6 24 18 32 C28 39 10 48 20 55", "none", 'stroke="#e2586f" stroke-width="5"')}${PATH("M34 6 C48 14 26 24 40 33 C50 40 32 48 42 56", "none", 'stroke="#4e91d9" stroke-width="5"')}${PATH("M50 10 C58 20 44 28 54 38", "none", 'stroke="#f0b833" stroke-width="5"')}${C(12, 16, 2, "#4e91d9", 'stroke="none"')}${C(52, 51, 2, "#e2586f", 'stroke="none"')}${R(28, 22, 4, 4, 1, "#8e62c7", 'stroke="none"')}`,
    "彩旗": `${PATH("M5 14 Q32 26 59 14", "none", 'stroke="#5a3d2c" stroke-width="2.2"')}${P("10,17 20,19 13,31", "#e2586f")}${P("20,19 30,20 24,33", "#f2c230")}${P("30,20 40,19 35,32", "#4e91d9")}${P("40,19 50,17 46,30", "#6ab876")}${P("49,17 56,15 53,27", "#b47ad9")}`,
    "毛衣": `${PATH("M22 12 L13 17 L7 43 L16 46 L20 32 L20 53 L44 53 L44 32 L48 46 L57 43 L51 17 L42 12 Q32 21 22 12 Z", "#e68a45")}${PATH("M24 13 Q32 23 40 13", "none", 'stroke="#fff0d9" stroke-width="3"')}${PATH("M26 24 L29 29 L26 34 L29 39 M36 24 L33 29 L36 34 L33 39", "none", 'stroke="#c96d2b" stroke-width="1.8"')}${L(21, 49, 43, 49, "#c96d2b", 2.2)}`,
    "背心": `${PATH("M20 11 L27 11 Q32 23 37 11 L44 11 L42 24 L46 52 L18 52 L22 24 Z", "#65b77c")}${PATH("M27 11 Q32 23 37 11", "none", 'stroke="#4a935f" stroke-width="2"')}${L(20, 46, 44, 46, "#4a935f", 2)}`,
    "平底锅": `<g transform="rotate(-14 32 34)">${R(40, 28, 20, 7, 3, "#6b4a35")}${R(42, 29.5, 6, 4, 2, "#3f2b20")}${O(26, 34, 21, 12, "#4a535e")}${O(26, 34, 17, 9, "#303842")}${O(24, 34, 11, 6.5, "#fffaf0", 'stroke="none"')}${C(24, 34, 4.5, "#f6b931")}</g>`,
    "汤锅": `${PATH("M24 16 Q22 9 26 8 M34 14 Q32 7 36 6 M42 16 Q40 10 44 9", "none", 'stroke="#b7c5d6" stroke-width="2.2"')}${L(7, 30, 12, 30, "#5a6675", 4) + L(52, 30, 57, 30, "#5a6675", 4)}${R(11, 26, 42, 26, 5, "#8797a8")}${PATH("M14 23 Q32 12 50 23 Z", "#b7c4d3")}${R(27, 14, 10, 5, 2, "#5a6675")}${L(15, 47, 49, 47, "#6d7c8c", 2)}`,
    "电饭锅": `${O(32, 22, 17, 6, "#dce4ee")}${R(14, 20, 36, 33, 9, "#f5efe4")}${R(14, 24, 36, 5, 1, "#bcc9d8")}${R(24, 13, 16, 6, 3, "#8c9bad")}${R(23, 35, 18, 12, 3, "#566578")}${R(27, 38, 10, 3, 1, "#b7e2c5", 'stroke="none"')}${C(32, 43.5, 1.5, "#6be393", 'stroke="none"')}`,
    "微波炉": `${R(7, 17, 50, 32, 5, "#dfe6ee")}${R(12, 22, 32, 22, 3, "#455366")}${P("18,24 30,24 20,42 15,42", "#6b809b", 'stroke="none" opacity=".55"')}${R(47, 22, 7, 11, 2, "#95a4b5")}${C(50.5, 38, 3.2, "#7d8c9e")}${L(11, 50, 11, 53, "#4a3225", 2.5) + L(53, 50, 53, 53, "#4a3225", 2.5)}`,
    "冰箱": `${R(17, 6, 30, 52, 4, "#e8f2fa")}${L(17, 25, 47, 25, "#8ea4ba", 2.2)}${R(21, 12, 3, 9, 1.5, "#7d92a6")}${R(21, 29, 3, 16, 1.5, "#7d92a6")}${R(32, 12, 10, 8, 1, "#fff3c4", 'stroke="#d8b56a" stroke-width="1.2"')}${C(35, 13, 1.5, "#e2586f", 'stroke="none"')}`,
    "砧板": `${R(9, 16, 38, 34, 6, "#d9ab73")}${R(42, 24, 13, 15, 6, "#d9ab73")}${C(49, 31.5, 2.4, "#fffaf0")}${PATH("M14 23 Q26 20 40 23 M14 42 Q26 45 40 42", "none", 'stroke="#c28f56" stroke-width="1.5"')}${O(24, 32, 7, 6, "#f2903c")}${C(24, 32, 3.5, "#ffd27d", 'stroke="none"')}${C(35, 34, 5, "#7ac74f")}`,
    "擀面杖": `${R(5, 28, 11, 8, 4, "#b88048")}${R(48, 28, 11, 8, 4, "#b88048")}${R(13, 24, 38, 16, 7, "#dfb57d")}${L(20, 26, 20, 38, "#c39256", 1.5) + L(44, 26, 44, 38, "#c39256", 1.5)}`,
    "3D眼镜": `${PATH("M7 22 L29 25 L27 44 L9 41 Z", "#e74c3c")}${PATH("M35 25 L57 22 L55 41 L37 44 Z", "#38b6d8")}${PATH("M7 22 L29 25 L27 44 L9 41 Z M35 25 L57 22 L55 41 L37 44 Z M28 29 Q32 26 36 29", "none", 'stroke="#2e2b2b" stroke-width="3"')}${L(7, 23, 4, 14, "#2e2b2b", 3) + L(57, 23, 60, 14, "#2e2b2b", 3)}`,
    "红毯": `${P("24,10 40,10 57,58 7,58", "#c93838")}${L(24, 10, 7, 58, "#e8bd4e", 2.4) + L(40, 10, 57, 58, "#e8bd4e", 2.4)}${P(starPts(32, 43, 8, 3.5), "#f6cf5c", 'stroke="none"')}${R(8, 22, 4, 24, 1, "#d5a440") + R(52, 22, 4, 24, 1, "#d5a440")}${C(10, 21, 3.5, "#f0c451") + C(54, 21, 3.5, "#f0c451")}${PATH("M12 28 Q32 36 52 28", "none", 'stroke="#b82f2f" stroke-width="2.6"')}`
  });

  /* ---------------- 音乐 11 件中西乐器 ---------------- */
  Object.assign(ART, {
    "笛子": `<g transform="rotate(-22 32 32)">${R(6, 28, 52, 8, 4, "#a5c76c")}${L(18, 28, 18, 36, "#789947", 1.6) + L(46, 28, 46, 36, "#789947", 1.6)}${[25, 30, 35, 40].map((x) => C(x, 32, 1.4, "#4a3525", 'stroke="none"')).join("")}${L(52, 33, 58, 45, "#d94b3d", 1.8) + P("55,44 62,44 59,55", "#e24b3b")}</g>`,
    "二胡": `${R(29, 5, 4.5, 40, 2, "#7a4b2a")}${O(31, 6, 4, 3, "#5b351d")}${R(32, 11, 10, 3.5, 1.5, "#4e2f1c")}${R(32, 17, 10, 3.5, 1.5, "#4e2f1c")}${P("24,42 39,42 43,50 38,57 25,57 20,50", "#6e4225")}${O(31.5, 49.5, 7, 6, "#d8c9a8", 'stroke="#8d7756" stroke-width="1.4"')}${L(30, 8, 29, 55, "#e8e0d0", 1) + L(32, 8, 33, 55, "#e8e0d0", 1)}${PATH("M10 26 Q32 22 54 30", "none", 'stroke="#a97943" stroke-width="2.2"')}${PATH("M11 28 Q32 25 53 32", "none", 'stroke="#f4efe6" stroke-width="1.4"')}`,
    "古筝": `${P("6,37 58,25 59,40 8,51", "#bd7d42")}${P("10,38 54,28 55,36 11,46", "#d69b59", 'stroke="none"')}${[31, 33.5, 36, 38.5, 41].map((y, i) => L(11, y + 7, 55, y - 3.5, "#f6e4b8", 1)).join("")}${[20, 28, 36, 44].map((x) => P(`${x},${44 - (x - 20) * 0.2} ${x + 2},${38 - (x - 20) * 0.2} ${x + 4},${43 - (x - 20) * 0.2}`, "#6b4223")).join("")}${C(53, 33, 3, "#7c4a26")}`,
    "琵琶": `${R(28, 5, 8, 25, 2, "#8a552f")}${R(23, 8, 5, 3, 1, "#5b351d")}${R(36, 12, 5, 3, 1, "#5b351d")}${R(23, 17, 5, 3, 1, "#5b351d")}${R(36, 21, 5, 3, 1, "#5b351d")}${PATH("M32 24 C44 24 51 41 45 52 C39 60 25 60 19 52 C13 41 20 24 32 24 Z", "#cb9252")}${L(30, 9, 28, 55, "#4a3225", 1.2) + L(32, 9, 32, 56, "#4a3225", 1.2) + L(34, 9, 36, 55, "#4a3225", 1.2)}${[29, 34, 39].map((y) => L(22, y, 42, y, "#e9c78d", 1.5)).join("")}`,
    "唢呐": `${P("26,14 38,14 42,41 22,41", "#b56836")}${PATH("M22 41 L15 53 Q32 59 49 53 L42 41 Z", "#ebbd4b")}${R(29, 6, 6, 8, 2, "#f2dfae")}${R(24, 20, 16, 3, 1, "#e0b044")}${R(22, 32, 20, 3, 1, "#e0b044")}${[24, 28, 32, 36].map((y) => C(32, y, 1.2, "#4a2c18", 'stroke="none"')).join("")}`,
    "葫芦丝": `${R(29, 4, 6, 12, 3, "#d8b06a")}${C(32, 21, 8, "#d8a148")}${C(32, 32, 11, "#e3b15c")}${R(24, 39, 4.5, 20, 2, "#b88943")}${R(30, 40, 4.5, 17, 2, "#a97936")}${R(36, 39, 4.5, 21, 2, "#b88943")}${C(26, 47, 1, "#4a2e18", 'stroke="none"') + C(38, 47, 1, "#4a2e18", 'stroke="none"')}${R(23, 37, 18, 3, 1.5, "#c93c32")}`,
    "口琴": `${R(7, 23, 50, 18, 4, "#cfd8e3")}${R(7, 26, 50, 12, 2, "#e7edf4", 'stroke="none"')}${[12, 17, 22, 27, 32, 37, 42, 47].map((x) => R(x, 29, 3.5, 6, 1, "#3d4856", 'stroke="none"')).join("")}${L(9, 26, 55, 26, "#8796a8", 1.2) + L(9, 38, 55, 38, "#8796a8", 1.2)}${T(48, 16, "♪", 15, "#6a459c")}`,
    "竖琴": `${PATH("M16 53 L20 14 Q40 6 52 24 L46 53 Z", "#f0bf48")}${PATH("M23 47 L24 19 Q36 15 45 26 L40 47 Z", "#fffaf0")}${[27, 31, 35, 39].map((x) => L(x, 20 + (x - 24) * 0.6, x - 1, 47, "#b7852e", 1.1)).join("")}${R(13, 14, 7, 40, 3, "#d9a338")}${P("11,51 49,51 52,57 9,57", "#b8822b")}`,
    "架子鼓": `${L(10, 18, 10, 50, "#4a3225", 2) + L(54, 18, 54, 50, "#4a3225", 2)}${O(10, 16, 10, 3.2, "#f2c54c")}${O(54, 16, 10, 3.2, "#f2c54c")}${C(32, 43, 16, "#d9534f")}${C(32, 43, 12, "#fff5e6")}${C(32, 43, 3, "#d9534f", 'stroke="none"')}${R(15, 25, 14, 12, 3, "#e66b5b")}${R(35, 25, 14, 12, 3, "#e66b5b")}${L(22, 8, 37, 24, "#c4925a", 2.4) + L(42, 8, 27, 24, "#c4925a", 2.4)}`,
    "木琴": `${P("10,44 54,44 58,49 6,49", "#8b5a32")}${P("12,21 52,21 56,26 8,26", "#8b5a32")}${["#e24b3b", "#f28e2b", "#f5c431", "#5fb76f", "#4b91d9", "#8c62c4"].map((c, i) => R(8 + i * 8, 17 - i * 0.2, 6.5, 31 - i * 2, 2, c)).join("")}${L(16, 8, 24, 20, "#9c6b3e", 2) + C(15, 7, 3.5, "#f4f0e8") + L(50, 7, 40, 20, "#9c6b3e", 2) + C(51, 6, 3.5, "#f4f0e8")}`,
    "沙锤": `<g transform="rotate(-28 24 32)">${R(21, 28, 5, 27, 2.5, "#b8824b")}${O(23.5, 20, 11, 12, "#e25241")}${PATH("M14 20 H33", "none", 'stroke="#f8d157" stroke-width="3"')}</g><g transform="rotate(28 40 32)">${R(38, 28, 5, 27, 2.5, "#b8824b")}${O(40.5, 20, 11, 12, "#4fa46b")}${PATH("M31 20 H50", "none", 'stroke="#f8d157" stroke-width="3"')}</g>`
  });

  /* ---------------- 世界地标 9 处 ---------------- */
  Object.assign(ART, {
    "埃菲尔铁塔": `${P("28,6 36,6 40,20 52,54 43,54 38,42 26,42 21,54 12,54 24,20", "#8d6b47")}${R(20, 25, 24, 4, 1, "#755838")}${R(14, 40, 36, 4, 1, "#755838")}${P("26,54 32,43 38,54", "#fbf6ec")}${L(26, 20, 38, 25, "#b28d63", 1.5) + L(38, 20, 26, 25, "#b28d63", 1.5)}${L(20, 29, 44, 40, "#b28d63", 1.5) + L(44, 29, 20, 40, "#b28d63", 1.5)}${L(32, 2, 32, 7, "#5a4330", 2.5)}`,
    "金字塔": `${C(50, 14, 7, "#f7d568")}${P("16,26 4,54 32,54", "#e5ba64")}${P("32,9 7,54 58,54", "#f0c56d")}${P("32,9 32,54 58,54", "#d59d43", 'stroke="none"')}${PATH("M5 54 Q30 49 60 54", "none", 'stroke="#c5913e" stroke-width="3"')}`,
    "长城": `${P("0,58 18,28 36,48 50,20 64,40 64,64 0,64", "#7ea968")}${PATH("M4 56 L20 33 L38 48 L51 25", "none", 'stroke="#d8d2c4" stroke-width="9"')}${PATH("M4 52 L20 29 L38 44 L51 21", "none", 'stroke="#9d968a" stroke-width="2" stroke-dasharray="3 3"')}${R(42, 17, 17, 18, 1, "#c8c1b2")}${R(40, 13, 21, 5, 1, "#b3ab9b")}${R(46, 22, 4, 7, 1, "#4a4035")}${R(52, 22, 4, 7, 1, "#4a4035")}`,
    "比萨斜塔": `<g transform="rotate(-9 32 54)">${O(32, 55, 22, 4, "#8bc27b")}${R(23, 10, 18, 44, 3, "#f3ecdc")}${R(21, 7, 22, 5, 2, "#e5dcc7")}${[15, 22, 29, 36, 43].map((y) => [26.5, 32, 37.5].map((x) => PATH(`M${x - 1.6} ${y + 4} V${y} Q${x} ${y - 2} ${x + 1.6} ${y} V${y + 4} Z`, "#8b7d68", 'stroke="none"')).join("")).join("")}${L(22, 13, 42, 13, "#c9bda4", 1.2)}</g>`,
    "自由女神像": `${R(20, 50, 24, 9, 1, "#a99e8e")}${P("24,24 40,24 45,50 19,50", "#79bfa5")}${L(36, 28, 44, 14, "#79bfa5", 5)}${L(44, 15, 44, 9, "#5c9c85", 3)}${P("41,9 44,2 47,9", "#f6c43c")}${O(32, 21, 6, 7, "#86ccb2")}${P("24,17 26,10 29,15 32,8 35,15 38,10 40,17", "#79bfa5")}${L(26, 31, 24, 48, "#5c9c85", 1.4) + L(34, 31, 36, 48, "#5c9c85", 1.4)}`,
    "悉尼歌剧院": `${P("6,56 58,56 58,49 6,49", "#b8b3a8")}${O(32, 58, 28, 3, "#4f95c4")}${PATH("M9 48 Q20 16 34 46 Z", "#fffdf8")}${PATH("M25 48 Q38 11 52 46 Z", "#f7f2e6")}${PATH("M6 48 Q13 28 22 47 Z", "#e9e3d5")}${PATH("M16 45 L27 24 M32 44 L40 22", "none", 'stroke="#d5cebf" stroke-width="1.3"')}`,
    "大本钟": `${P("20,14 32,2 44,14", "#4e8a72")}${R(22, 14, 20, 42, 2, "#b88854")}${R(24, 18, 16, 16, 2, "#e6c99a")}${C(32, 26, 6.5, "#fffdf5", 'stroke="#5a4330" stroke-width="1.5"')}${L(32, 26, 32, 21.5, "#3b2c20", 1.5) + L(32, 26, 36, 27, "#3b2c20", 1.5)}${R(25, 39, 4, 10, 1, "#6e5238") + R(35, 39, 4, 10, 1, "#6e5238")}${R(18, 55, 28, 4, 1, "#8b6842")}`,
    "东方明珠": `${L(24, 52, 29, 14, "#9aa5b1", 3) + L(40, 52, 35, 14, "#9aa5b1", 3)}${L(32, 2, 32, 58, "#c04b73", 4)}${C(32, 42, 12, "#d95b88")}${O(32, 42, 12, 4, "none", 'stroke="#8f2d52" stroke-width="1.5"')}${C(32, 21, 8, "#e06894")}${O(32, 21, 8, 2.8, "none", 'stroke="#8f2d52" stroke-width="1.3"')}${O(32, 58, 24, 3, "#7c8b9c")}`,
    "泰姬陵": `${R(10, 47, 44, 9, 1, "#e3dccd")}${R(19, 25, 26, 23, 1, "#fbf7ee")}${PATH("M22 25 Q22 11 32 6 Q42 11 42 25 Z", "#ffffff")}${L(32, 1, 32, 7, "#d5a440", 2)}${PATH("M28 48 V35 Q32 29 36 35 V48 Z", "#a99c88")}${R(8, 22, 5, 27, 1, "#f3eee4") + R(51, 22, 5, 27, 1, "#f3eee4")}${O(10.5, 21, 4, 2, "#fff") + O(53.5, 21, 4, 2, "#fff")}`
  });

  /* ---------------- 校园文具 8 件 + 科学运动 4 件 ---------------- */
  Object.assign(ART, {
    "黑板": `${R(6, 12, 52, 38, 3, "#a77242")}${R(10, 16, 44, 29, 1, "#2c5d46")}${T(23, 30, "ABC", 11, "#f4f1e6", 700)}${PATH("M31 35 H47 M14 36 H26", "none", 'stroke="#f4f1e6" stroke-width="1.6"')}${R(16, 47, 34, 4, 1, "#c48b56")}${R(20, 44, 8, 3, 1, "#f8f6ef")}${R(35, 43, 9, 4, 1, "#5a4330")}`,
    "课桌": `${R(16, 18, 32, 12, 2, "#8d5d36")}${L(18, 24, 46, 24, "#d9b58a", 2)}${P("8,29 56,29 51,37 13,37", "#dfa461")}${R(14, 37, 36, 8, 1, "#c98e50")}${L(16, 45, 13, 57, "#5a6775", 3) + L(48, 45, 51, 57, "#5a6775", 3)}${P("21,28 32,25 32,31 22,32", "#fffaf0")}${P("32,25 43,28 42,32 32,31", "#f5eedf")}`,
    "橡皮擦": `<g transform="rotate(-18 32 32)">${R(11, 20, 42, 23, 4, "#f49bb4")}${PATH("M11 22 Q11 20 15 20 L30 20 L30 43 L15 43 Q11 43 11 41 Z", "#5b95d9")}${R(30, 20, 4, 23, 0, "#4d84c7", 'stroke="none"')}</g>${C(48, 48, 2, "#c9b8a6", 'stroke="none"')}${C(53, 44, 1.5, "#c9b8a6", 'stroke="none"')}${C(44, 53, 1.6, "#c9b8a6", 'stroke="none"')}`,
    "卷笔刀": `<g transform="rotate(-12 30 32)">${P("12,22 48,18 48,44 12,40", "#4f9ad9")}${P("16,25 44,22 44,31 16,29", "#d9e2ec")}${C(30, 26, 2, "#5d6b7c")}</g>${PATH("M42 43 C48 38 55 42 50 47 C46 51 54 55 58 50", "none", 'stroke="#d8a666" stroke-width="3"')}`,
    "文具盒": `<g transform="rotate(-7 32 32)">${R(7, 20, 50, 25, 7, "#4fb0b8")}${R(10, 23, 44, 19, 5, "#74cad1", 'stroke="none"')}${L(8, 33, 56, 33, "#368790", 2)}${P(starPts(25, 28, 6, 2.6), "#f7cf4d")}${C(43, 28, 4, "#f49bb4")}</g>`,
    "计算器": `${R(16, 6, 32, 52, 5, "#48566a")}${R(20, 11, 24, 11, 2, "#cbe6c3")}${T(39, 19, "123", 8.5, "#2b4230", 700)}${[0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => R(21 + c * 6, 27 + r * 7, 4.6, 5, 1, (c === 3 || (r === 3 && c === 2)) ? "#f2a541" : "#e6ebf0", 'stroke="none"')).join("")).join("")}`,
    "订书机": `${R(9, 43, 46, 8, 3, "#b8342c")}${R(13, 40, 34, 4, 1, "#cfd6df")}${P("9,40 47,23 51,31 13,44", "#df4a3a")}${R(36, 27, 10, 3, 1, "#f2b7b0", 'stroke="none"')}`,
    "胶水": `${PATH("M21 26 L43 26 L45 50 Q45 55 40 55 L24 55 Q19 55 19 50 Z", "#f7f4ec")}${R(25, 18, 14, 8, 2, "#3c82d6")}${P("27,18 29,7 35,7 37,18", "#f29b38")}${R(22, 33, 20, 14, 3, "#4b93e3")}${PATH("M32 36 C29 40 29 44 32 44 C35 44 35 40 32 36 Z", "#dff1ff", 'stroke="none"')}`,
    "黑洞": `${C(32, 32, 28, "#1d1733", 'stroke="none"')}<g transform="rotate(-18 32 32)">${O(32, 32, 25, 7, "#f2a33c")}${O(32, 32, 20, 4.5, "#ffe082")}${C(32, 32, 13, "#0e0b18", 'stroke="#6a45a8" stroke-width="1.5"')}</g>${C(15, 14, 1.4, "#fff", 'stroke="none"')}${C(51, 12, 1.6, "#fff", 'stroke="none"')}${C(53, 50, 1.3, "#fff", 'stroke="none"')}${C(12, 47, 1.2, "#fff", 'stroke="none"')}`,
    "烧杯": `${PATH("M21 12 L18 15 L21 18 L21 50 Q21 55 26 55 L40 55 Q45 55 45 50 L45 12", "#e5f5ff", 'fill-opacity=".85"')}${PATH("M21 33 H45 V50 Q45 54 40 54 H26 Q21 54 21 50 Z", "#59b7e8", 'stroke="none" opacity=".75"')}${C(29, 46, 2, "#dff5ff", 'stroke="none"')}${C(36, 40, 1.8, "#dff5ff", 'stroke="none"')}${L(38, 24, 44, 24, "#4f7b99", 1.6) + L(38, 29, 44, 29, "#4f7b99", 1.6)}`,
    "哨子": `${PATH("M10 28 H32 Q40 22 48 26 Q55 30 52 40 Q49 49 37 48 Q27 47 25 38 L10 36 Z", "#b7c3d1")}${C(39, 36, 5.5, "#4a5568")}${C(52, 22, 4.5, "none", 'stroke="#8d99a8" stroke-width="2.5"')}${L(13, 31, 24, 31, "#eef3f8", 2)}`,
    "哑铃": `${R(10, 29, 44, 6, 2, "#94a3b2")}${R(8, 20, 7, 24, 2, "#465366")}${R(15, 24, 5, 16, 1, "#5d6d82")}${R(44, 20, 7, 24, 2, "#465366")}${R(38, 24, 5, 16, 1, "#5d6d82")}${L(10, 23, 10, 40, "#8ea0b5", 1.5) + L(46, 23, 46, 40, "#8ea0b5", 1.5)}`
  });

  /* ---------------- 神话宝物与神兽 9 件 ---------------- */
  Object.assign(ART, {
    "凤凰": `${C(32, 28, 22, "#fbe3b5", 'stroke="none"')}${PATH("M30 46 C18 52 8 56 6 48 C14 48 20 42 25 38", "#e24b3b")}${PATH("M32 48 C26 58 20 60 18 55 C24 52 26 48 28 44", "#f29b38")}${PATH("M36 47 C40 58 50 58 50 51 C44 50 40 45 38 41", "#e24b3b")}${PATH("M26 36 Q10 22 12 14 Q24 20 31 30 Z", "#f06d3c")}${PATH("M37 34 Q50 18 54 15 Q55 28 40 40 Z", "#e24b3b")}${PATH("M27 24 Q34 16 39 23 Q43 33 35 46 Q27 43 27 24 Z", "#f29035")}${C(35, 19, 6, "#e24b3b")}${P("40,18 47,20 40,22", "#f5c431")}${PATH("M33 13 Q30 5 25 7 M36 13 Q36 4 32 4", "none", 'stroke="#e24b3b" stroke-width="2.2"')}${C(37, 18, 1.3, "#2b1b12", 'stroke="none"')}`,
    "麒麟": `${O(32, 38, 16, 11, "#e8b84b")}${PATH("M23 30 Q20 18 29 19 Q35 21 36 31 Z", "#f2c95c")}${C(27, 20, 6, "#f2c95c")}${PATH("M24 15 Q19 7 15 10 M25 13 Q26 6 30 7", "none", 'stroke="#8d5f2c" stroke-width="2.2"')}${C(29, 19, 1.4, "#2b1b12", 'stroke="none"')}${PATH("M17 28 Q12 24 14 18 M35 27 Q43 22 42 30", "none", 'stroke="#2f9e8f" stroke-width="4"')}${L(22, 46, 21, 55, "#b8862e", 3.5) + L(41, 46, 43, 55, "#b8862e", 3.5)}${PATH("M46 35 Q58 28 55 44", "none", 'stroke="#e24b3b" stroke-width="4"')}${C(26, 37, 2, "#3aa698", 'stroke="none"') + C(33, 39, 2, "#3aa698", 'stroke="none"') + C(38, 36, 2, "#3aa698", 'stroke="none"')}${O(22, 56, 12, 3.5, "#f4f8ff") + O(43, 56, 12, 3.5, "#f4f8ff")}`,
    "水晶鞋": `${PATH("M10 45 Q24 45 30 32 L37 17 Q44 16 45 25 L46 40 L55 45 L55 52 L42 52 L37 45 L10 49 Z", "#c4ebff")}${R(9, 45, 7, 11, 1, "#a9dcf7")}${L(14, 43, 26, 43, "#ffffff", 2.5) + PATH("M34 23 L41 20", "none", 'stroke="#fff" stroke-width="2"')}${P(starPts(14, 14, 5, 2), "#ffe07a", 'stroke="none"') + P(starPts(53, 12, 4, 1.6), "#ffe07a", 'stroke="none"')}`,
    "神灯": `${PATH("M18 38 Q8 36 8 29 Q10 25 19 31", "#e2ad35")}${PATH("M44 34 Q58 28 55 43 Q52 47 45 44", "none", 'stroke="#d8a12c" stroke-width="4"')}${O(32, 40, 16, 12, "#f0bd42")}${PATH("M21 31 Q32 23 43 31 Z", "#f7cf5c")}${C(32, 25, 3.5, "#d8a12c")}${R(25, 51, 14, 4, 2, "#d8a12c")}${PATH("M12 28 Q5 18 15 14 Q23 11 19 6", "none", 'stroke="#8fd0f5" stroke-width="3.5"')}`,
    "魔镜": `${O(32, 30, 20, 25, "#eab94a")}${O(32, 30, 15, 20, "#d7f0ff")}${PATH("M24 38 L35 17 M28 43 L40 21", "none", 'stroke="#ffffff" stroke-width="3"')}${P("24,53 40,53 44,58 20,58", "#d8a438")}${P(starPts(11, 13, 4, 1.8), "#f5d76e")}${P(starPts(53, 15, 4, 1.8), "#f5d76e")}`,
    "魔杖": `<g transform="rotate(40 32 32)">${R(28, 22, 8, 36, 3, "#5a3b6e")}${R(28, 22, 8, 7, 2, "#f5efe6")}${P(starPts(32, 16, 13, 5.5), "#f8d247", 'stroke="#a67a16" stroke-width="2"')}</g>${P(starPts(13, 13, 5, 2), "#ffe07a", 'stroke="none"')}${P(starPts(52, 49, 4, 1.6), "#ffe07a", 'stroke="none"')}${C(52, 12, 2.2, "#f29bb2", 'stroke="none"')}`,
    "飞毯": `${PATH("M14 24 Q32 14 50 24", "none", 'stroke="#d8a848" stroke-width="2"')}${P("16,26 48,26 58,46 6,46", "#8c57b8")}${P("20,29 44,29 50,42 14,42", "#ab7ad9", 'stroke="#f2c54c" stroke-width="1.6"')}${P("32,31 38,35.5 32,40 26,35.5", "#f2c54c")}${L(6, 46, 3, 52, "#f2c54c", 2.5) + L(58, 46, 61, 52, "#f2c54c", 2.5) + L(16, 26, 13, 21, "#f2c54c", 2.2) + L(48, 26, 51, 21, "#f2c54c", 2.2)}${PATH("M12 55 Q22 52 32 55 Q42 58 52 54", "none", 'stroke="#b9d9f2" stroke-width="2.4"')}`,
    "宝箱": `${C(26, 25, 4, "#f7d158")}${C(33, 23, 4.5, "#f7d158")}${C(40, 25, 4, "#f7d158")}${R(11, 26, 42, 27, 3, "#9c6234")}${PATH("M11 26 Q11 12 32 12 Q53 12 53 26 Z", "#b87943")}${R(19, 13, 5, 39, 1, "#e7b849")}${R(40, 13, 5, 39, 1, "#e7b849")}${R(11, 25, 42, 4, 1, "#e7b849")}${R(28, 24, 8, 11, 2, "#f4cb54")}${C(32, 28, 1.6, "#4a3225", 'stroke="none"')}`,
    "魔法书": `${P("14,16 48,12 50,47 16,52", "#5c499c")}${P("16,52 50,47 50,52 18,57", "#f4ecd8")}${P("48,12 52,15 52,50 50,52 50,47", "#dfd3b8")}${R(17, 20, 28, 26, 2, "none", 'stroke="#e8bd4e" stroke-width="1.8"')}${P(starPts(31, 33, 8, 3.5), "#f5cd4d", 'stroke="none"')}${R(40, 15, 5, 34, 1, "#d4a338")}`
  });

  /* ---------------- 玩具 13 件 + 交通工具 5 件 ---------------- */
  Object.assign(ART, {
    "积木": `${R(20, 8, 24, 23, 3, "#f5c842")}${R(23, 11, 18, 17, 2, "#fbe38c")}${T(32, 24, "B", 14, "#8b6215")}${R(8, 32, 23, 23, 3, "#e25241")}${R(11, 35, 17, 17, 2, "#f28b7c")}${T(19.5, 49, "A", 13, "#7d251b")}${R(33, 32, 23, 23, 3, "#438fd6")}${R(36, 35, 17, 17, 2, "#85bff2")}${T(44.5, 49, "C", 13, "#1e4f86")}`,
    "魔方": (() => {
      const cols = ["#e24b3b", "#4b91e2", "#5db86d", "#f5c431", "#f28e2b", "#ffffff"];
      let g = P("32,8 54,19 32,30 10,19", "#3a3532") + P("10,19 32,30 32,55 10,44", "#3a3532") + P("32,30 54,19 54,44 32,55", "#3a3532");
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
        const x = 11.5 + c * 6.8, y = 21 + r * 7.2 + c * 3.4;
        g += P(`${x},${y} ${x + 5.4},${y + 2.7} ${x + 5.4},${y + 9} ${x},${y + 6.3}`, cols[(r * 3 + c) % 6], 'stroke="none"');
        const xr = 33 + c * 6.8, yr = 30.6 - c * 3.4 + r * 7.2;
        g += P(`${xr},${yr} ${xr + 5.4},${yr - 2.7} ${xr + 5.4},${yr + 3.6} ${xr},${yr + 6.3}`, cols[(r + c + 2) % 6], 'stroke="none"');
        const xt = 14 + c * 6.5 + r * 6.5, yt = 18 - c * 3.3 + r * 3.2;
        g += P(`${xt},${yt} ${xt + 5.2},${yt + 2.6} ${xt + 11.5},${yt - 1} ${xt + 6.3},${yt - 3.6}`, cols[(r + c + 3) % 6], 'stroke="none"');
      }
      return g;
    })(),
    "洋娃娃": `${L(19, 20, 12, 34, "#7d4e2d", 6) + L(45, 20, 52, 34, "#7d4e2d", 6)}${C(13, 19, 6.5, "#9a633a") + C(51, 19, 6.5, "#9a633a")}${P("9,21 16,23 13,15", "#e24b3b")}${P("55,21 48,23 51,15", "#e24b3b")}${C(32, 23, 12, "#f9d5b5")}${PATH("M20 21 Q22 10 32 10 Q42 10 44 21 Q34 17 20 21 Z", "#9a633a")}${EYES(23, 4.5)}${PATH("M29 28 Q32 30 35 28", "none", 'stroke="#b85252" stroke-width="1.5"')}${P("26,35 38,35 48,54 16,54", "#f28bb2")}${P("28,37 36,37 39,49 25,49", "#fff7fa")}`,
    "弹珠": `${C(19, 42, 11, "#4da3e8")}${O(19, 42, 7, 3, "#d6f0ff", 'transform="rotate(-25 19 42)" stroke="none"')}${C(43, 41, 11, "#e2584c")}${O(43, 41, 7, 3, "#ffe0b8", 'transform="rotate(20 43 41)" stroke="none"')}${C(31, 27, 12, "#58b86e")}${O(31, 27, 8, 3.5, "#fff2a8", 'transform="rotate(-30 31 27)" stroke="none"')}${C(24, 39, 3, "#fff", 'stroke="none" opacity=".8"')}${C(27, 24, 3.2, "#fff", 'stroke="none" opacity=".8"')}`,
    "陀螺": `${O(32, 23, 14, 4.5, "#f5c431")}${R(29, 10, 6, 12, 3, "#b8824b")}${P("17,24 47,24 32,53", "#e24b3b")}${P("23,32 41,32 37,40 27,40", "#f5c431")}${L(32, 52, 32, 57, "#5a3d2c", 2.5)}${PATH("M10 35 Q6 44 15 50 M54 35 Q58 44 49 50", "none", 'stroke="#8cb6d9" stroke-width="2"')}`,
    "竹蜻蜓": `${PATH("M10 15 Q20 7 32 15 Q44 23 54 15", "none", 'stroke="#b9d9f2" stroke-width="2"')}${O(32, 16, 25, 5.5, "#7ac74f")}${R(29.5, 16, 5, 38, 2.5, "#c99a5b")}${R(28, 15, 8, 4, 2, "#e25241")}${L(29, 32, 34, 34, "#d94b3b", 2)}`,
    "纸飞机": `${PATH("M6 46 Q16 38 12 30", "none", 'stroke="#9bbad6" stroke-width="2" stroke-dasharray="3 3"')}${P("9,31 57,10 34,55 28,36", "#ffffff")}${P("9,31 28,36 57,10", "#dbe6f2", 'stroke="none"')}${L(28, 36, 57, 10, "#8fa6bf", 1.5)}`,
    "水枪": `${PATH("M10 23 L43 23 L45 30 L31 33 L28 50 L18 50 L20 33 L10 31 Z", "#4ea3e8")}${R(41, 20, 10, 9, 2, "#f28e2b")}${P("21,33 29,33 26,39", "#f28e2b")}${R(18, 16, 12, 7, 3, "#f5c431")}${L(54, 22, 61, 20, "#55b8f0", 2.5) + L(54, 26, 62, 27, "#55b8f0", 2.5) + L(54, 29, 60, 32, "#55b8f0", 2.5)}`,
    "毽子": `${O(32, 50, 11, 4.5, "#5a3d2c")}${PATH("M21 46 L43 46 L39 38 L25 38 Z", "#e24b3b")}${PATH("M25 38 Q14 20 18 12 Q26 20 29 38 Z", "#ffffff")}${PATH("M28 38 Q28 16 32 8 Q37 17 34 38 Z", "#4e91d9")}${PATH("M35 38 Q39 20 46 12 Q49 22 40 38 Z", "#ffffff")}${L(23, 42, 41, 42, "#f5c431", 2)}`,
    "呼啦圈": `<g fill="none" stroke-width="7" stroke-linecap="round"><path d="M32 9 A23 23 0 0 1 55 32" stroke="#f26d8d"/><path d="M55 32 A23 23 0 0 1 32 55" stroke="#f5c431"/><path d="M32 55 A23 23 0 0 1 9 32" stroke="#4e91d9"/><path d="M9 32 A23 23 0 0 1 32 9" stroke="#5fb86d"/></g>`,
    "万花筒": `<g transform="rotate(-32 32 32)">${R(12, 20, 36, 21, 4, "#8d5cc4")}${R(16, 24, 28, 5, 2, "#f5c431", 'stroke="none"')}${R(14, 32, 32, 4, 1, "#5ec4b8", 'stroke="none"')}${R(45, 18, 8, 25, 2, "#e6b94b")}${C(52, 30.5, 11, "#f7e8bd")}${C(52, 30.5, 7, "#e2527b")}${P(starPts(52, 30.5, 6, 2.5, 6), "#5ec4b8", 'stroke="none"')}</g>`,
    "彩泥": `${PATH("M14 36 H50 L46 55 H18 Z", "#4fa3d9")}${O(32, 36, 18, 4.5, "#2f80b8")}${C(21, 32, 8, "#ef5b4d")}${C(33, 26, 9, "#f6c93c")}${C(44, 32, 7.5, "#63bd77")}${PATH("M8 52 C4 44 14 42 11 48 C9 53 16 54 18 51", "none", 'stroke="#f28e2b" stroke-width="4"')}`,
    "跳绳": `${PATH("M15 13 C46 0 64 34 46 49 C30 63 4 46 15 24", "none", 'stroke="#f28e2b" stroke-width="2.6"')}${R(11, 8, 7, 16, 3, "#3f9e63")}${R(46, 42, 7, 16, 3, "#3f9e63")}`,
    "热气球": `${L(25, 43, 27, 52, "#8a6a42", 1.5) + L(39, 43, 37, 52, "#8a6a42", 1.5)}${PATH("M32 5 C47 5 55 16 50 29 Q46 38 39 45 L25 45 Q18 38 14 29 C9 16 17 5 32 5 Z", "#ef6351")}${PATH("M27 5 Q20 22 28 45 L33 45 Q29 22 31 5 Z", "#f7d05b", 'stroke="none"')}${PATH("M35 5 Q42 22 35 45 L39 45 Q46 36 48 27 Q49 12 38 5 Z", "#f7d05b", 'stroke="none" opacity=".85"')}${R(24, 50, 16, 10, 2, "#b8824b")}`,
    "潜水艇": `${C(14, 26, 2.5, "none", 'stroke="#7cc4f0" stroke-width="1.6"')}${C(9, 18, 2, "none", 'stroke="#7cc4f0" stroke-width="1.6"')}${R(24, 18, 14, 13, 3, "#f4c242")}${PATH("M30 18 V10 H38", "none", 'stroke="#8d6c23" stroke-width="2.6"')}${O(30, 39, 22, 12, "#f4c242")}${R(7, 33, 6, 12, 2, "#d8a12c")}${P("52,35 59,29 59,49 52,43", "#d8a12c")}${C(21, 39, 3.5, "#6ec6f5")}${C(31, 39, 3.5, "#6ec6f5")}${C(41, 39, 3.5, "#6ec6f5")}${PATH("M8 54 Q20 50 32 54 Q44 58 56 54", "none", 'stroke="#7cc4f0" stroke-width="2.2"')}`,
    "三轮车": `${L(18, 46, 38, 34, "#e24b3b", 3) + L(38, 34, 48, 46, "#e24b3b", 3) + L(18, 46, 48, 46, "#e24b3b", 3)}${L(18, 46, 22, 18, "#5d6d7e", 3) + L(15, 18, 29, 16, "#5d6d7e", 3)}${R(34, 30, 13, 5, 2, "#4a3525")}${C(18, 47, 10, "#3b4654")}${C(18, 47, 5, "#e6ecf2")}${C(50, 47, 8, "#3b4654")}${C(50, 47, 4, "#e6ecf2")}`,
    "滑板车": `${L(46, 44, 42, 14, "#5d6d7e", 3.2)}${R(32, 12, 21, 4, 2, "#e24b3b")}${R(12, 41, 37, 5, 2.5, "#4e91d9")}${L(46, 44, 50, 48, "#5d6d7e", 3)}${C(13, 49, 6, "#3b4654")}${C(13, 49, 2.5, "#d6dee8")}${C(49, 49, 6, "#3b4654")}${C(49, 49, 2.5, "#d6dee8")}`,
    "马车": `${P("8,34 22,31 28,36 25,43 10,43", "#a87042")}${P("8,34 6,24 12,21 18,30", "#a87042")}${C(8, 25, 1, "#2b1b12", 'stroke="none"')}${P("7,22 10,18 12,23", "#8a5830")}${L(12, 42, 11, 54, "#7d512d", 2.5) + L(22, 42, 24, 54, "#7d512d", 2.5) + PATH("M9 33 Q3 36 4 43", "none", 'stroke="#5a3b22" stroke-width="2.5"')}${R(30, 20, 27, 23, 5, "#b44a3c")}${PATH("M28 21 Q43 10 58 21 Z", "#5a3b2b")}${R(36, 25, 12, 11, 3, "#f4e8cf")}${C(44, 48, 10, "#d5a440")}${C(44, 48, 4, "#8a6225")}${L(25, 35, 31, 35, "#5a3d2c", 2)}`
  });

  /* ---------------- renderCardArt：手绘 SVG 优先，缺省使用精致 emoji 插画 ---------------- */
  const HUE_BG = {
    red: "#fbe0da", pink: "#fbe4ec", orange: "#fce7cf", yellow: "#fcf1ce",
    green: "#e1f3e4", blue: "#dff0fc", purple: "#eee4fa", cream: "#f6ecd8",
    brown: "#f1e2d1", slate: "#e6ebf1"
  };
  const ESC = (s) => String(s || "").replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));

  // 设备级 emoji 缺字检测：老手机 / 老桌面系统缺 Unicode 10+ 字形时自动改用中文字标插画
  let probeCtx = null, probeInit = false;
  const emojiOkCache = new Map();
  function getProbeCtx() {
    if (probeInit) return probeCtx;
    probeInit = true;
    if (typeof document === "undefined") return null;
    try {
      const cvs = document.createElement("canvas");
      cvs.width = 48; cvs.height = 48;
      probeCtx = cvs.getContext("2d", { willReadFrequently: true });
    } catch (_) { probeCtx = null; }
    return probeCtx;
  }
  function bitmapOf(ch) {
    const ctx = getProbeCtx();
    if (!ctx) return null;
    ctx.clearRect(0, 0, 48, 48);
    ctx.font = "34px 'Segoe UI Emoji', 'Apple Color Emoji', 'Noto Color Emoji', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(ch, 24, 25);
    const d = ctx.getImageData(0, 0, 48, 48).data;
    const sig = [];
    let opaque = 0;
    for (let y = 0; y < 48; y += 2) {
      for (let x = 0; x < 48; x += 2) {
        const i = (y * 48 + x) * 4 + 3;
        sig.push(d[i] > 24 ? 1 : 0);
        if (d[i] > 24) opaque++;
      }
    }
    return { sig, opaque };
  }
  function bitmapsSame(a, b) {
    if (!a || !b || a.opaque !== b.opaque) return false;
    for (let i = 0; i < a.sig.length; i++) if (a.sig[i] !== b.sig[i]) return false;
    return true;
  }
  function supportsEmoji(emoji) {
    if (!emoji) return false;
    if (emojiOkCache.has(emoji)) return emojiOkCache.get(emoji);
    const ctx = getProbeCtx();
    if (!ctx) return true; // 非浏览器环境不阻断
    const e = bitmapOf(emoji);
    const t1 = bitmapOf("￾");
    const t2 = bitmapOf("￿");
    const ok = !!e && e.opaque >= 6 && !bitmapsSame(e, t1) && !bitmapsSame(e, t2);
    emojiOkCache.set(emoji, ok);
    return ok;
  }
  window.emojiSupported = supportsEmoji;

  function wordCardArt(name, hue, cls) {
    const bg = HUE_BG[hue] || HUE_BG.cream;
    const txt = String(name || "").slice(0, 8);
    const len = txt.length;
    let textNodes = "";
    if (len <= 2) {
      textNodes = `<text x="32" y="39" text-anchor="middle" font-size="20" font-weight="900" fill="#4a3225" stroke="none">${ESC(txt)}</text>`;
    } else if (len === 3) {
      textNodes = `<text x="32" y="38.5" text-anchor="middle" font-size="15.5" font-weight="900" fill="#4a3225" stroke="none">${ESC(txt)}</text>`;
    } else if (len === 4) {
      textNodes = `<text x="32" y="37.5" text-anchor="middle" font-size="12.5" font-weight="900" fill="#4a3225" stroke="none">${ESC(txt)}</text>`;
    } else {
      const cut = Math.ceil(len / 2);
      textNodes = `<text x="32" y="31" text-anchor="middle" font-size="12" font-weight="900" fill="#4a3225" stroke="none">${ESC(txt.slice(0, cut))}</text>` +
        `<text x="32" y="45" text-anchor="middle" font-size="12" font-weight="900" fill="#4a3225" stroke="none">${ESC(txt.slice(cut))}</text>`;
    }
    return `<svg viewBox="0 0 64 64" class="art-svg ${cls}" aria-hidden="true">` +
      `<rect x="7" y="7" width="50" height="50" rx="13" fill="${bg}" stroke="#c7ad89" stroke-width="1.8"/>` +
      `<rect x="12" y="11" width="40" height="4" rx="2" fill="#d9b98c" opacity=".55" stroke="none"/>` +
      `<circle cx="14" cy="48" r="2" fill="#fff" opacity=".8" stroke="none"/><circle cx="50" cy="48" r="2" fill="#fff" opacity=".8" stroke="none"/>` +
      `${textNodes}</svg>`;
  }

  function emojiCardArt(emoji, hue, cls, name) {
    if (!supportsEmoji(emoji) && name) return wordCardArt(name, hue, cls);
    const bg = HUE_BG[hue] || HUE_BG.cream;
    return `<svg viewBox="0 0 64 64" class="art-svg ${cls}" aria-hidden="true">` +
      `<rect x="7" y="7" width="50" height="50" rx="13" fill="${bg}" stroke="#c7ad89" stroke-width="1.8"/>` +
      `<circle cx="16" cy="16" r="2" fill="#fff" opacity=".8" stroke="none"/><circle cx="49" cy="49" r="2.5" fill="#fff" opacity=".65" stroke="none"/>` +
      `<text x="32" y="43" text-anchor="middle" font-size="31" stroke="none">${ESC(emoji)}</text></svg>`;
  }

  window.renderCardArt = (nameOrCard, cls = "") => {
    const name = typeof nameOrCard === "string" ? nameOrCard : nameOrCard?.name;
    const inner = ART[name];
    if (inner) {
      return `<svg viewBox="0 0 64 64" class="art-svg ${cls}" aria-hidden="true"><g stroke="#4a3225" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${inner}</g></svg>`;
    }
    const emoji = typeof nameOrCard === "object" && nameOrCard ? nameOrCard.emoji : "";
    if (emoji) return emojiCardArt(emoji, nameOrCard.hue, cls, name);
    return `<svg viewBox="0 0 64 64" class="art-svg ${cls}" aria-hidden="true"><rect x="12" y="8" width="40" height="48" rx="7" fill="#f5e5c8" stroke="#4a3225" stroke-width="2.5"/><text x="32" y="42" text-anchor="middle" font-size="28" font-weight="bold" fill="#d96645" stroke="none">?</text></svg>`;
  };
  window.EXTRA_ART_READY = true;
})();
