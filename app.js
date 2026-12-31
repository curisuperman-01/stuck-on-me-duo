/* 额间猜猜乐 · 2–8 人联机版客户端（无机器人、无预设题库；状态与判定以服务器为准） */
(() => {
  "use strict";

  const { PACKS } = window.GAME_DATA;
  const $ = (id) => document.getElementById(id);
  const PARAMS = new URLSearchParams(location.search);
  const FAST_CLIENT = PARAMS.has("fast");

  const HUES = {
    red: { accent: "#d95b48", soft: "#f9d8d2" }, pink: { accent: "#c96887", soft: "#f8dde6" },
    orange: { accent: "#d98245", soft: "#fae3c8" }, yellow: { accent: "#c99b2e", soft: "#f8ebc3" },
    green: { accent: "#5d956d", soft: "#dcefe1" }, blue: { accent: "#4e84b4", soft: "#dceaf7" },
    purple: { accent: "#8b67ad", soft: "#e9dff3" }, cream: { accent: "#a8875c", soft: "#f4ead5" },
    brown: { accent: "#9a6544", soft: "#eddcc9" }, slate: { accent: "#647386", soft: "#dfe4ea" }
  };

  const SPECIES = {
    bear: { label: "小熊", fur: "#d39b6a", inner: "#a96f45", belly: "#f7e4c8", accent: "#5d927e" },
    cat: { label: "小猫", fur: "#efc07c", inner: "#d8837e", belly: "#fff1d6", accent: "#c96552" },
    penguin: { label: "企鹅", fur: "#465569", inner: "#394556", belly: "#fff8ec", accent: "#e5a545" },
    shiba: { label: "柴犬", fur: "#df9557", inner: "#b65f38", belly: "#fff0d6", accent: "#4f7c9c" },
    rabbit: { label: "小兔", fur: "#f1d8dc", inner: "#e39aaa", belly: "#fff7f2", accent: "#6c9a80" },
    fox: { label: "小狐", fur: "#e38e52", inner: "#9d4a2c", belly: "#fff0d9", accent: "#4e8772" },
    sheep: { label: "小羊", fur: "#f3ede1", inner: "#cbb7d5", belly: "#fffaf2", accent: "#a578b5" },
    owl: { label: "猫头鹰", fur: "#9d8ac7", inner: "#6e5b9b", belly: "#f3eefa", accent: "#d9894a" }
  };
  const AVATAR_KEYS = Object.keys(SPECIES);

  const SESSION_KEY = "stuckonme_duo_session_v1";
  const savedSession = (() => {
    try { return JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null"); } catch (_) { return null; }
  })();
  const savedName = (() => { try { return localStorage.getItem("stuckonme_mp_name") || ""; } catch (_) { return ""; } })();

  const state = {
    ws: null, wsReady: false, reconnectTimer: null,
    view: null, // 服务器下发的本人视角状态
    code: null, myId: null, token: null,
    serverOffset: 0,
    knocked: new Set(),
    rackKey: "",
    knockSyncTimer: null,
    rejoining: false,
    selectedSpecies: (() => { try { const s = localStorage.getItem("stuckonme_duo_species"); return s || "bear"; } catch (_) { return "bear"; } })(),
    rackMode: "knock",
    pendingGuessId: null,
    guessInProgress: false,
    guessTimers: [],
    lastGuessResultAt: 0,
    prevAnswerMap: new Map(),
    lastAskSeq: 0,
    lastPhase: null,
    lastRound: 0,
    soundOn: true,
    musicOn: false,
    lanUrls: [],
    seatBubbles: new Map(), // playerId -> { text, until }（纸团等趣味气泡）
    focusPlayerId: null, // 多人模式下焦点大立牌查看的玩家 ID
    focusManualSeq: -1, // 本次提问回合内是否由玩家手动点选了焦点牌
    localLog: []
  };

  /* ---------------- 音效 ---------------- */
  const Sound = (() => {
    let ctx = null, drumTimer = null, drumStopTimer = null, musicTimer = null, musicStep = 0;
    function ensure() {
      if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) ctx = new AC(); }
      if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
      return ctx;
    }
    function on() { return state.soundOn && ensure(); }
    function tone(freq, dur = 0.12, type = "sine", vol = 0.07, delay = 0, slideTo = null) {
      if (!on()) return;
      const t = ctx.currentTime + delay;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + dur + 0.03);
    }
    function noise(dur = 0.15, vol = 0.08, cutoff = 1200) {
      if (!on()) return;
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource(); src.buffer = buf;
      const filter = ctx.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = cutoff;
      const g = ctx.createGain(); g.gain.setValueAtTime(vol, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      src.connect(filter); filter.connect(g); g.connect(ctx.destination); src.start();
    }
    return {
      unlock: ensure,
      flip() { tone(320 + Math.random() * 60, 0.055, "triangle", 0.055, 0, 170); noise(0.035, 0.025, 2400); },
      click() { tone(520, 0.045, "sine", 0.035); },
      chime() { tone(523, 0.18, "sine", 0.06); tone(784, 0.28, "sine", 0.055, 0.1); },
      question() { tone(392, 0.11, "triangle", 0.06); tone(587, 0.18, "triangle", 0.06, 0.09); },
      yes() { tone(660, 0.09, "sine", 0.045); tone(880, 0.13, "sine", 0.04, 0.07); },
      no() { tone(280, 0.12, "triangle", 0.05); tone(215, 0.16, "triangle", 0.045, 0.08); },
      tickTock() { tone(880, 0.05, "square", 0.02); },
      inflate(durScale = 1) { tone(85, 1.5 * durScale, "sawtooth", 0.025, 0, 230); tone(120, 1.4 * durScale, "sine", 0.05, 0.1, 310); },
      pop() { noise(0.48, 0.22, 900); tone(180, 0.4, "sine", 0.14, 0, 38); },
      drumStart(durationMs) {
        this.drumStop();
        let beat = 0;
        const interval = FAST_CLIENT ? 55 : 175;
        drumTimer = setInterval(() => {
          const f = beat % 4 === 3 ? 118 : 92;
          tone(f, 0.13, "sine", 0.11, 0, 48);
          noise(0.045, 0.035, 450);
          beat++;
        }, interval);
        drumStopTimer = setTimeout(() => this.drumStop(), durationMs + 1200);
      },
      drumStop() { if (drumTimer) clearInterval(drumTimer); if (drumStopTimer) clearTimeout(drumStopTimer); drumTimer = null; drumStopTimer = null; },
      fanfare() {
        [523, 659, 784, 1047].forEach((n, i) => tone(n, i === 3 ? 0.55 : 0.18, "triangle", 0.08, i * 0.11));
        [523, 659, 784].forEach((n) => tone(n, 0.5, "sine", 0.035, 0.48));
      },
      fail() { [330, 294, 247, 165].forEach((n, i) => tone(n, i === 3 ? 0.45 : 0.2, "sawtooth", 0.045, i * 0.17, i === 3 ? 105 : null)); },
      purr() { tone(95, 0.45, "sine", 0.05, 0, 125); tone(88, 0.5, "sine", 0.045, 0.4, 70); },
      crunch() { noise(0.12, 0.08, 2600); noise(0.1, 0.06, 1800); },
      toggleMusic() {
        if (musicTimer) { clearInterval(musicTimer); musicTimer = null; state.musicOn = false; return false; }
        ensure(); state.musicOn = true;
        const chords = [[261.6, 329.6, 392, 523.3], [220, 261.6, 329.6, 440], [174.6, 220, 261.6, 349.2], [196, 246.9, 293.7, 392]];
        const tick = () => {
          if (!state.musicOn || !state.soundOn || !ctx) return;
          const chord = chords[musicStep % chords.length]; musicStep++;
          chord.forEach((n, i) => { tone(n * 2, 0.55, "sine", 0.018, i * 0.22); tone(n, 1.1, "triangle", 0.009, i * 0.22); });
          tone(chord[0], 1.5, "sine", 0.022, 0);
        };
        tick(); musicTimer = setInterval(tick, 2400); return true;
      },
      stopMusic() { if (musicTimer) clearInterval(musicTimer); musicTimer = null; state.musicOn = false; }
    };
  })();

  /* ---------------- 工具 ---------------- */
  function esc(str) {
    return String(str ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function hueStyle(card) {
    const h = HUES[card && card.hue] || HUES.cream;
    return `--accent:${h.accent};--soft:${h.soft};--pack-color:${h.accent}`;
  }
  function nowServer() { return Date.now() + state.serverOffset; }
  function myNameInput() {
    const v = ($("playerNameInput").value || "").trim().slice(0, 10);
    return v || `玩家${Math.floor(Math.random() * 90 + 10)}`;
  }
  function clearGuessTimers() {
    state.guessTimers.forEach((t) => { clearTimeout(t); clearInterval(t); });
    state.guessTimers = [];
  }

  /* ---------------- 毛毡玩偶 SVG（8 种原创形象） ---------------- */
  function puppetSVG(p) {
    const species = SPECIES[p.species] ? p.species : "bear";
    const s = SPECIES[species];
    const fur = s.fur, belly = s.belly, accent = s.accent, inner = s.inner;
    let ears = "";
    if (species === "bear") {
      ears = `<circle cx="40" cy="43" r="20" fill="${fur}" stroke="#5b3d2a" stroke-opacity=".2"/><circle cx="40" cy="43" r="10" fill="${belly}" opacity=".75"/><circle cx="120" cy="43" r="20" fill="${fur}" stroke="#5b3d2a" stroke-opacity=".2"/><circle cx="120" cy="43" r="10" fill="${belly}" opacity=".75"/>`;
    } else if (species === "rabbit") {
      ears = `<g transform="rotate(-11 51 30)"><ellipse cx="51" cy="27" rx="14" ry="37" fill="${fur}"/><ellipse cx="51" cy="28" rx="7" ry="26" fill="${inner}" opacity=".8"/></g><g transform="rotate(11 109 30)"><ellipse cx="109" cy="27" rx="14" ry="37" fill="${fur}"/><ellipse cx="109" cy="28" rx="7" ry="26" fill="${inner}" opacity=".8"/></g>`;
    } else if (species === "cat" || species === "shiba" || species === "fox") {
      const big = species === "fox" ? "21,64 24,5 69,40" : "27,62 31,18 68,44";
      const bigR = species === "fox" ? "139,64 136,5 91,40" : "133,62 129,18 92,44";
      ears = `<polygon points="${big}" fill="${fur}" stroke="#5b3d2a" stroke-opacity=".14" stroke-width="2" stroke-linejoin="round"/><polygon points="${bigR}" fill="${fur}" stroke="#5b3d2a" stroke-opacity=".14" stroke-width="2" stroke-linejoin="round"/><polygon points="32,53 34,22 58,42" fill="${inner}" opacity=".65"/><polygon points="128,53 126,22 102,42" fill="${inner}" opacity=".65"/>`;
    } else if (species === "sheep") {
      ears = `<ellipse cx="34" cy="76" rx="14" ry="9" fill="#e5cdbd" transform="rotate(-24 34 76)"/><ellipse cx="126" cy="76" rx="14" ry="9" fill="#e5cdbd" transform="rotate(24 126 76)"/>`;
    } else if (species === "owl") {
      ears = `<path d="M30 56 L22 14 L60 36 Z" fill="${fur}"/><path d="M130 56 L138 14 L100 36 Z" fill="${fur}"/>`;
    }

    let headFill = fur, faceExtras = "";
    if (species === "penguin") headFill = "#425063";
    else if (species === "sheep") {
      faceExtras = `<ellipse cx="80" cy="78" rx="36" ry="37" fill="#f4dfd2"/>` + [[46,44,15],[64,34,16],[83,31,17],[102,35,15],[116,46,13],[38,57,12]].map(([x,y,r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fur}"/>`).join("");
    } else if (species === "fox" || species === "shiba") {
      faceExtras = `<ellipse cx="61" cy="91" rx="21" ry="17" fill="${belly}" opacity=".85"/><ellipse cx="99" cy="91" rx="21" ry="17" fill="${belly}" opacity=".85"/>`;
    } else if (species === "owl") {
      faceExtras = `<circle cx="59" cy="78" r="19" fill="${belly}"/><circle cx="101" cy="78" r="19" fill="${belly}"/>`;
    }

    let muzzle = "";
    if (species === "penguin") {
      faceExtras += `<ellipse cx="80" cy="81" rx="31" ry="28" fill="${belly}"/>`;
      muzzle = `<path d="M68 88 L92 88 L80 100 Z" fill="#eea23d" stroke="#9c5e17" stroke-width="1"/><path class="puppet-jaw" d="M70 89 L90 89 L80 102 Z" fill="#d98628"/>`;
    } else if (species === "owl") {
      muzzle = `<path d="M72 88 L88 88 L80 100 Z" fill="#eea23d"/><g class="puppet-jaw"><path d="M74 89 L86 89 L80 102 Z" fill="#c97724"/></g>`;
    } else {
      muzzle = `<ellipse cx="80" cy="92" rx="16" ry="12" fill="${species === "cat" ? "#f9e5d6" : belly}" opacity=".95"/>
        <ellipse cx="80" cy="87" rx="6.2" ry="4.5" fill="#3d2921"/>
        <g class="puppet-jaw"><ellipse cx="80" cy="99" rx="5.5" ry="4.3" fill="#813d3d"/><path d="M75 95 Q80 99 85 95" fill="none" stroke="#3d2921" stroke-width="2" stroke-linecap="round"/></g>`;
    }

    const whiskers = species === "cat" ? `<g stroke="#7c5b45" stroke-width="1.4" stroke-linecap="round" opacity=".65"><path d="M52 91 L31 87"/><path d="M52 96 L33 99"/><path d="M108 91 L129 87"/><path d="M108 96 L127 99"/></g>` : "";
    const eyeR = species === "owl" ? 6.4 : 5.2;

    return `<svg viewBox="0 0 160 180" class="puppet-svg" aria-hidden="true">
      <ellipse cx="80" cy="168" rx="47" ry="8" fill="rgba(50,27,13,.18)"/>
      <ellipse cx="41" cy="129" rx="13" ry="25" fill="${fur}" transform="rotate(24 41 129)"/>
      <ellipse cx="119" cy="129" rx="13" ry="25" fill="${fur}" transform="rotate(-24 119 129)"/>
      <ellipse cx="80" cy="130" rx="38" ry="36" fill="${species === "penguin" ? "#425063" : fur}"/>
      <ellipse cx="80" cy="133" rx="25" ry="25" fill="${belly}" opacity=".86"/>
      <path d="M63 122 Q80 132 97 122" fill="none" stroke="rgba(98,64,42,.28)" stroke-width="1.4" stroke-dasharray="3 3"/>
      <rect x="43" y="106" width="74" height="15" rx="7.5" fill="${accent}"/>
      <rect x="91" y="112" width="15" height="28" rx="6" fill="${accent}" transform="rotate(-12 98 120)"/>
      ${ears}
      <ellipse cx="80" cy="77" rx="46" ry="42" fill="${headFill}"/>
      ${faceExtras}
      <ellipse cx="53" cy="91" rx="8" ry="4.8" fill="#eb8d8b" opacity=".48"/>
      <ellipse cx="107" cy="91" rx="8" ry="4.8" fill="#eb8d8b" opacity=".48"/>
      <g class="puppet-eyes">
        <circle cx="64" cy="76" r="${eyeR}" fill="#2d221d"/><circle cx="65.6" cy="74.2" r="1.8" fill="#fff"/>
        <circle cx="96" cy="76" r="${eyeR}" fill="#2d221d"/><circle cx="97.6" cy="74.2" r="1.8" fill="#fff"/>
      </g>
      ${muzzle}${whiskers}
    </svg>`;
  }

  function cottonSVG() {
    return `<svg viewBox="0 0 160 180" class="puppet-svg" aria-label="爆开后的棉花团">
      <ellipse cx="80" cy="161" rx="44" ry="8" fill="rgba(50,27,13,.18)"/>
      <circle cx="52" cy="119" r="28" fill="#fffaf2"/><circle cx="83" cy="107" r="33" fill="#fffdf8"/><circle cx="112" cy="122" r="27" fill="#f7efe4"/>
      <circle cx="68" cy="132" r="25" fill="#fffdf8"/><circle cx="97" cy="134" r="25" fill="#fffaf2"/>
      <rect x="64" y="76" width="34" height="13" rx="4" fill="#e7cfa4" transform="rotate(-14 81 82)"/>
      <path d="M76 79 L81 87 M84 78 L89 86" stroke="#b9996b" stroke-width="1.5"/>
      <circle cx="70" cy="114" r="4.5" fill="#3c2b22"/><circle cx="93" cy="114" r="4.5" fill="#3c2b22"/>
      <path d="M75 126 Q81 121 88 126" fill="none" stroke="#6d5040" stroke-width="2.2" stroke-linecap="round"/>
    </svg>`;
  }

  function crownSVG() {
    return `<svg viewBox="0 0 120 92" style="width:86px;height:66px;display:inline-block" aria-label="皇冠">
      <path d="M14 66 L8 24 L36 44 L60 14 L84 44 L112 24 L106 66 Z" fill="#f4c64f" stroke="#9c6a15" stroke-width="4" stroke-linejoin="round"/>
      <rect x="14" y="64" width="92" height="16" rx="6" fill="#e5ab2e" stroke="#9c6a15" stroke-width="4"/>
      <circle cx="60" cy="52" r="6" fill="#d95b48"/><circle cx="34" cy="55" r="4.5" fill="#5d956d"/><circle cx="86" cy="55" r="4.5" fill="#4e84b4"/>
      <circle cx="8" cy="20" r="6" fill="#ffe28a"/><circle cx="60" cy="10" r="7" fill="#ffe28a"/><circle cx="112" cy="20" r="6" fill="#ffe28a"/>
    </svg>`;
  }

  /* ---------------- 装饰与初始化 ---------------- */
  function packArtIcon(p) {
    const map = {
      animal: "狐狸", bugs: "蝴蝶", party: "礼物", clothes: "连衣裙", produce: "苹果", home: "泰迪熊",
      jobs: "锤子", kitchen: "茶壶", movie: "爆米花", music: "吉他", numbers: "5", history: "秦始皇",
      places: "城堡", school: "铅笔", space: "火箭", sports: "滑板", myth: "龙", toys: "泰迪熊",
      vehicles: "小汽车", weather: "枫叶"
    };
    const c = p.cards.find((x) => x.name === map[p.id]) || p.cards[0];
    if (c) return window.renderCardArt(c);
    return `<span style="font-size:23px">${p.icon || "🎲"}</span>`;
  }

  function selectedThemePackIds(settings) {
    const themeIds = PACKS.filter((p) => !p.mixed).map((p) => p.id);
    if (!settings) return ["animal"];
    if (Array.isArray(settings.packIds) && settings.packIds.length) {
      const valid = settings.packIds.filter((id) => themeIds.includes(id));
      if (valid.length) return valid;
    }
    if (settings.packId === "mixed") return themeIds;
    return [themeIds.includes(settings.packId) ? settings.packId : themeIds[0]];
  }

  function initDecorations() {
    document.querySelectorAll("[data-art]").forEach((el) => { el.innerHTML = window.renderCardArt(el.dataset.art); });
    $("popcornProp").innerHTML = window.renderCardArt("爆米花");
    $("paperProp").innerHTML = `<svg viewBox="0 0 64 64" class="art-svg"><g stroke="#6d5845" stroke-width="2.4" stroke-linecap="round"><path d="M16 19 L32 11 L49 20 L52 39 L38 52 L18 47 L11 33 Z" fill="#fbf7ee"/><path d="M16 19 L30 31 L49 20 M30 31 L38 52 M30 31 L12 33" fill="none" opacity=".65"/></g></svg>`;
    $("recordProp").innerHTML = `<svg viewBox="0 0 64 64" class="art-svg"><circle cx="32" cy="32" r="24" fill="#3d3431" stroke="#241d1a" stroke-width="2.5"/><circle cx="32" cy="32" r="15" fill="none" stroke="#665a55" stroke-width="1.5"/><circle cx="32" cy="32" r="9" fill="#e7b84b" stroke="#241d1a" stroke-width="2"/><circle cx="32" cy="32" r="2.5" fill="#3d3431"/></svg>`;
    $("crownArt").innerHTML = crownSVG();
    $("catProp").querySelector(".cat-bob").innerHTML = window.renderCardArt("猫咪") !== "undefined" ? catIconSVG() : "猫";
    $("catProp").querySelector(".cat-bob").innerHTML = catIconSVG();

    const heroSample = [
      { species: "rabbit", card: { name: "草莓" } },
      { species: "fox", card: { name: "火箭" } },
      { species: "bear", card: { name: "狐狸" } }
    ];
    $("heroPuppets").innerHTML = heroSample.map((h) => `
      <div class="hero-puppet-unit"><div class="hp-body">${puppetSVG(h)}</div><div class="hp-card">${window.renderCardArt(h.card)}</div></div>`).join("");

    renderAvatarPicker();
    renderPackGrid();
    if (savedName) $("playerNameInput").value = savedName;
    const urlRoom = (PARAMS.get("room") || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4);
    if (urlRoom) $("roomCodeInput").value = urlRoom;
    if (!PARAMS.has("room") && savedSession) $("roomCodeInput").value = savedSession.roomCode || "";
  }

  function catIconSVG() {
    return `<svg viewBox="0 0 64 64" style="width:34px;height:34px;display:block;margin:0 auto"><polygon points="10,28 13,8 29,22" fill="#d99a5b"/><polygon points="54,28 51,8 35,22" fill="#d99a5b"/><circle cx="32" cy="36" r="22" fill="#e5a968"/><circle cx="24" cy="34" r="3" fill="#3c2b22"/><circle cx="40" cy="34" r="3" fill="#3c2b22"/><path d="M28 42 Q32 45 36 42" fill="none" stroke="#3c2b22" stroke-width="2" stroke-linecap="round"/></svg>`;
  }

  function renderAvatarPicker() {
    $("avatarPicker").innerHTML = AVATAR_KEYS.map((k) => `
      <button type="button" data-species="${k}" class="${state.selectedSpecies === k ? "active" : ""}">
        <span class="avatar-mini">${puppetSVG({ species: k })}</span>${SPECIES[k].label}
      </button>`).join("");
  }

  function renderPackGrid() {
    const sel = selectedThemePackIds(state.view && state.view.settings);
    const themePacks = PACKS.filter((p) => !p.mixed);
    const uniqIds = new Set();
    themePacks.forEach((p) => { if (sel.includes(p.id)) p.cards.forEach((c) => uniqIds.add(c.id)); });
    if ($("packTools")) {
      $("packTools").innerHTML = `
        <button type="button" class="pack-tool-btn ${sel.length === themePacks.length ? "active" : ""}" data-pack-action="all">🎲 全选大乱斗（20 包）</button>
        <span class="pack-pool-count">已选 ${sel.length} 包 · ${uniqIds.size} 张不重复牌</span>`;
    }
    $("packGrid").innerHTML = themePacks.map((p) => {
      const on = sel.includes(p.id);
      return `<button type="button" class="pack-option ${on ? "active" : ""}" data-pack="${p.id}" title="${esc(p.subtitle)}" style="--pack-color:${p.color}" aria-pressed="${on}">
        <span class="pack-option-icon" style="background:${p.color}1d">${packArtIcon(p)}</span>
        <span class="pack-option-txt"><strong>${p.name}</strong><small>${p.cards.length} 张</small></span>
        ${on ? `<span class="pack-check">✓</span>` : ""}
      </button>`;
    }).join("");
  }

  /* ---------------- WebSocket 连接 ---------------- */
  function connectWs() {
    if (location.protocol === "file:") {
      $("connStatusText").textContent = "请先在文件夹运行 node server.js，再用浏览器打开 http://localhost:8765";
      return;
    }
    const url = `${location.protocol === "https:" ? "wss://" : "ws://"}${location.host}/ws`;
    try { state.ws = new WebSocket(url); } catch (_) { scheduleReconnect(); return; }

    state.ws.addEventListener("open", () => {
      state.wsReady = true;
      $("connBanner").classList.add("hidden");
      $("connDot").classList.remove("offline");
      $("connStatusText").textContent = "已连接联机服务器，可以创建或加入房间";
      // 断线重连后自动找回座位
      const sess = readSession();
      if (sess && sess.roomCode && sess.token) {
        state.rejoining = true;
        send({ type: "rejoin", roomCode: sess.roomCode, playerId: sess.playerId, token: sess.token });
      } else {
        renderAll();
      }
    });
    state.ws.addEventListener("message", (ev) => {
      let msg; try { msg = JSON.parse(ev.data); } catch (_) { return; }
      handleServerMessage(msg);
    });
    state.ws.addEventListener("close", () => {
      state.wsReady = false;
      $("connBanner").classList.remove("hidden");
      $("connDot").classList.add("offline");
      $("connStatusText").textContent = "与服务器断开连接，正在尝试重连…";
      scheduleReconnect();
    });
    state.ws.addEventListener("error", () => {});
  }

  function scheduleReconnect() {
    if (state.reconnectTimer) return;
    state.reconnectTimer = setTimeout(() => {
      state.reconnectTimer = null;
      if (!state.wsReady) connectWs();
    }, 2000);
  }

  function send(obj) {
    if (state.ws && state.ws.readyState === WebSocket.OPEN) { state.ws.send(JSON.stringify(obj)); return true; }
    toast("尚未连接到服务器，正在重连，请稍后再试");
    return false;
  }

  function readSession() {
    try { return JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null"); } catch (_) { return null; }
  }
  function saveSession(data) {
    try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(data)); } catch (_) {}
  }
  function clearSession() {
    try { sessionStorage.removeItem(SESSION_KEY); } catch (_) {}
  }

  function handleServerMessage(msg) {
    if (msg.type === "pong") return;
    if (msg.type === "debug-secret") { state.debugSecret = msg.cardId; return; }
    if (msg.type === "joined") {
      state.code = msg.roomCode;
      state.myId = msg.playerId;
      state.token = msg.token;
      saveSession({ roomCode: msg.roomCode, playerId: msg.playerId, token: msg.token });
      state.rejoining = false;
      state.knocked.clear();
      state.rackKey = "";
      return;
    }
    if (msg.type === "left" || msg.type === "kicked") {
      clearSession();
      state.code = null; state.myId = null; state.token = null; state.view = null;
      state.knocked.clear(); state.rackKey = "";
      closeAllModals();
      $("entryOverlay").classList.remove("hidden-modal");
      if (msg.type === "kicked") toast(msg.message || "你已被房主移出房间");
      renderAll();
      return;
    }
    if (msg.type === "error") {
      if (state.rejoining) {
        state.rejoining = false;
        clearSession();
        state.code = null; state.myId = null; state.view = null;
        closeAllModals();
        $("entryOverlay").classList.remove("hidden-modal");
      }
      toast(msg.message || "操作未成功");
      return;
    }
    if (msg.type === "event") { handleServerEvent(msg.ev, msg.data || {}); return; }
    if (msg.type === "state") {
      state.rejoining = false;
      if (msg.serverNow) state.serverOffset = msg.serverNow - Date.now();
      applyServerState(msg.state);
    }
  }

  function handleServerEvent(ev, d) {
    if (ev === "question-sent") {
      if (d.playerId !== state.myId) {
        Sound.question();
        try { if (navigator.vibrate) navigator.vibrate(60); } catch (_) {}
      }
      return;
    }
    if (ev === "ask-begin") {
      Sound.question();
      const p = state.view ? state.view.players.find((x) => x.id === d.playerId) : null;
      if (p && p.id === state.myId && d.auto) toast("倒计时已自动开始！快大声问一个是非题吧");
      return;
    }
    if (ev === "round-start") {
      Sound.chime();
      toast(`第 ${d.round} / ${d.totalRounds} 小轮开始！看看别人的额头牌`);
      return;
    }
    if (ev === "guess-start") {
      startGuessShow(d);
      return;
    }
    if (ev === "guess-result") {
      finishGuessShow(d);
      return;
    }
    if (ev === "toy") {
      playToyVisual(d);
      return;
    }
  }

  /* ---------------- 应用服务器状态 ---------------- */
  function applyServerState(view) {
    const prev = state.view;
    state.view = view;

    // 本地翻牌状态：新小轮或重连时以服务器保存的为准
    const rKey = `${view.code}:${view.round}:${view.me.id}`;
    if (rKey !== state.rackKey || !prev) {
      state.rackKey = rKey;
      state.knocked = new Set(view.me && view.me.knocked ? view.me.knocked : []);
    }

    // 新回答提示音（排除自己的点击音）
    if (view.askSeq !== state.lastAskSeq) {
      state.lastAskSeq = view.askSeq;
      state.prevAnswerMap = new Map();
    }
    view.answers.forEach((a) => {
      if (state.prevAnswerMap.get(a.playerId) !== a.value) {
        if (state.prevAnswerMap.size || a.playerId !== state.myId) {
          if (a.playerId !== state.myId) {
            if (a.value === "yes") Sound.yes(); else if (a.value === "no") Sound.no(); else Sound.click();
          }
        }
        state.prevAnswerMap.set(a.playerId, a.value);
      }
    });

    // 阶段与弹窗管理
    if (view.phase === "lobby") {
      state.guessInProgress = false;
      clearGuessTimers();
      Sound.drumStop();
      $("entryOverlay").classList.add("hidden-modal");
      $("guessShowOverlay").classList.add("hidden-modal");
      $("roundSummaryOverlay").classList.add("hidden-modal");
      $("finalOverlay").classList.add("hidden-modal");
      $("confirmGuessOverlay").classList.add("hidden-modal");
      $("roomLobbyOverlay").classList.remove("hidden-modal");
      state.rackKey = `${view.code}:lobby`;
    } else if (view.phase === "playing") {
      $("entryOverlay").classList.add("hidden-modal");
      $("roomLobbyOverlay").classList.add("hidden-modal");
      $("roundSummaryOverlay").classList.add("hidden-modal");
      $("finalOverlay").classList.add("hidden-modal");
    } else if (view.phase === "round-end") {
      $("entryOverlay").classList.add("hidden-modal");
      $("roomLobbyOverlay").classList.add("hidden-modal");
      $("finalOverlay").classList.add("hidden-modal");
      if (state.guessInProgress) {
        state.guessTimers.push(setTimeout(() => {
          if (state.view && state.view.phase === "round-end") openRoundSummary();
        }, 1200));
      } else {
        openRoundSummary();
      }
    } else if (view.phase === "final") {
      if (state.lastPhase !== "final") { launchConfetti(140); Sound.fanfare(); }
      openFinalSummary();
    }

    if (view.phase === "playing" && state.lastPhase && state.lastPhase !== "playing") {
      // 从小结/大厅切入新小轮时确保牌架重绘
      state.rackKey = "";
      buildRackFromState(true);
    }
    state.lastPhase = view.phase;
    if (view.round !== state.lastRound) { state.focusPlayerId = null; state.focusManualSeq = -1; }
    state.lastRound = view.round;

    renderAll();
    if (view.phase === "round-end") renderSummaryRows();
    if (view.phase === "final") renderFinalRows();
  }

  /* ---------------- 渲染入口 ---------------- */
  function closeAllModals() {
    ["entryOverlay", "roomLobbyOverlay", "guessShowOverlay", "confirmGuessOverlay", "roundSummaryOverlay", "finalOverlay"].forEach((id) => $(id).classList.add("hidden-modal"));
  }

  function renderAll() {
    const v = state.view;
    const inRoom = !!v;
    $("roomPill").classList.toggle("hidden", !inRoom);
    $("leaveRoomTopBtn").classList.toggle("hidden", !inRoom);
    if (inRoom) {
      $("roomPill").textContent = `房间 ${v.code}`;
      $("roundPill").textContent = `茶会 ${v.round}/${v.totalRounds}`;
    } else {
      $("roundPill").textContent = "未进房间";
    }
    renderScoreStrip();
    renderSeats();
    renderBanner();
    renderRackSection();
    renderTurnPanel();
    renderLog();
    if (inRoom && v.phase === "lobby") renderRoomLobby();
    tick();
  }

  function renderScoreStrip() {
    const v = state.view;
    const topbar = document.querySelector(".topbar");
    if (topbar) topbar.classList.toggle("many-players", !!(v && v.players.length > 3));
    if (!v) { $("scoreStrip").innerHTML = ""; return; }
    // 比分胶囊：按总得分降序排列（自己同分时排前），横向可滑
    const ordered = v.players.slice().sort((a, b) => b.score - a.score || (a.id === v.meId ? -1 : b.id === v.meId ? 1 : 0));
    $("scoreStrip").innerHTML = ordered.map((p) => {
      const isTurn = v.phase === "playing" && v.currentTurn === p.id && p.status === "playing";
      const st = p.status === "popped" && v.phase === "playing" ? "☁" : p.status === "correct" && v.phase === "playing" ? "✓" : !p.connected ? "…" : "";
      return `<div class="score-chip ${isTurn ? "current" : ""} ${p.id === v.meId ? "me" : ""}" title="${esc(p.name)} · ${p.score} 分">
        <span class="score-info"><span class="score-name">${p.id === v.meId ? "我" : esc(p.name)}</span> <span class="score-val">${p.score}</span></span>
        ${st ? `<span class="score-state">${st}</span>` : ""}
      </div>`;
    }).join("");
  }

  function answerLabel(v) { return v === "yes" ? "是" : v === "no" ? "不是" : "不确定"; }

  function renderSeats() {
    const v = state.view;
    const layer = $("seatsLayer");
    const now = Date.now();
    for (const [k, b] of state.seatBubbles.entries()) {
      if (b.until < now) state.seatBubbles.delete(k);
    }
    const oldStrip = layer.querySelector(".multi-chip-strip");
    const oldScrollL = oldStrip ? oldStrip.scrollLeft : 0;
    layer.classList.toggle("multi-seats", !!(v && v.players.length !== 2 && v.players.length > 0));

    if (!v || !v.players || !v.players.length) {
      layer.classList.remove("multi-seats");
      layer.innerHTML = `<div class="preview-duo-card">
        <div class="preview-unit"><div class="preview-puppet">${puppetSVG({ species: "rabbit" })}<div class="preview-mini-card">${window.renderCardArt("草莓")}</div></div><span>小兔 · TA</span></div>
        <div class="preview-vs">VS</div>
        <div class="preview-unit"><div class="preview-puppet">${puppetSVG({ species: "bear" })}<div class="preview-mini-card">${window.renderCardArt("茶壶")}</div></div><span>小熊 · 你</span></div>
      </div>`;
      return;
    }

    const me = v.players.find((p) => p.id === v.meId) || v.players[0];
    const others = v.players.filter((p) => p.id !== me.id);
    if (!others.length) {
      layer.classList.remove("multi-seats");
      layer.innerHTML = `<div class="duo-wait-partner" data-copy-invite="1" role="button">
        <strong>伙伴席位还空着（1/8 人）· 点此复制邀请链接</strong>
        <span>满 2 人即可开局，最多 8 人；复制链接发给朋友邀 TA 入座</span>
      </div>`;
      return;
    }

    const isPlaying = v.phase === "playing";
    const ansMap = {};
    (v.answers || []).forEach((a) => { ansMap[a.playerId] = a.value; });
    const myAns = (v.answers || []).find((a) => a.playerId === me.id);

    const renderBigCard = (p) => p.card
      ? `<div class="opp-big-card" style="${hueStyle(p.card)}"><span class="big-card-art">${window.renderCardArt(p.card)}</span><span class="big-card-name">${esc(p.card.name)}</span></div>`
      : `<div class="opp-big-card is-back"><span class="big-q">?</span><span class="big-card-name">${v.phase === "lobby" ? "开局贴上" : "仅你可见"}</span></div>`;

    // 恰好 2 人：保留原版清晰双人区，界面与之前完全一致
    if (others.length === 1) {
      layer.classList.remove("multi-seats");
      const opp = others[0];
      const isOppTurn = isPlaying && v.currentTurn === opp.id && opp.status === "playing";
      const talking = isOppTurn && v.askPhase === "asking" && v.guessingPlayerId == null;
      let statusLabel = "准备中", statusCls = "";
      if (!opp.connected) { statusLabel = "掉线中…"; statusCls = "popped"; }
      else if (isPlaying) {
        if (opp.status === "popped") { statusLabel = "棉花团 · 仍可作答"; statusCls = "popped"; }
        else if (opp.status === "correct") { statusLabel = `已猜中 +${opp.roundPoints} 分`; statusCls = "correct"; }
        else if (isOppTurn) { statusLabel = v.askPhase === "asking" ? "正在向你提问" : "TA 准备提问中"; statusCls = "asking"; }
        else { statusLabel = "正在思考"; statusCls = ""; }
      } else { statusLabel = "已入座"; }

      let sideHtml = "";
      const tb = state.seatBubbles.get(opp.id);
      if (isPlaying && !isOppTurn && ansMap[opp.id] && v.askPhase === "asking") {
        sideHtml = `<div class="opp-ans-bubble ${ansMap[opp.id]}">TA 答：${answerLabel(ansMap[opp.id])}</div>`;
      } else if (isPlaying && isOppTurn && v.askPhase === "asking") {
        sideHtml = `<div class="opp-ans-bubble ${myAns ? myAns.value : ""}" style="font-size:12px;padding:6px">${myAns ? `你已答：${answerLabel(myAns.value)}` : "轮到你回答 TA"}</div>`;
      } else if (tb) {
        sideHtml = `<div class="opp-ans-bubble">${esc(tb.text)}</div>`;
      } else {
        sideHtml = `<div class="opp-mini-note">${opp.status === "popped" && isPlaying ? "TA 已爆成棉花，但你提问时 TA 仍会回答。" : !isOppTurn ? "TA 正看着额头牌，可直接口头回答你。" : "TA 提问时看着这张立牌回答即可。"}</div>`;
      }
      layer.innerHTML = `<div class="duo-opp-zone ${isOppTurn ? "active-turn" : ""}">
        <div class="opp-puppet-box ${talking ? "talking" : ""}" id="seat-${opp.id}">
          <div class="puppet-holder">${opp.status === "popped" && isPlaying ? cottonSVG() : puppetSVG(opp)}</div>
          <span class="opp-puppet-name">${esc(opp.name)}</span>
        </div>
        <div class="opp-big-card-wrap">${renderBigCard(opp)}</div>
        <div class="opp-info-side">
          <div class="opp-status-line"><span class="opp-status-chip ${statusCls}">${statusLabel}</span></div>
          <div style="font-size:10px;font-weight:800;color:#a04b33">${isPlaying && !isOppTurn ? "TA 的额头牌 · 据此回答 TA" : "TA 的额头牌（你可见）"}</div>
          ${sideHtml}
        </div>
      </div>`;
      return;
    }

    // 3～8 人（含大厅 3～8 人）：顶部横向玩家胶囊条 + 下方焦点大立牌
    const asker = isPlaying ? v.players.find((p) => p.id === v.currentTurn) : null;
    let focusId;
    const manualValid = state.focusManualSeq === v.askSeq && others.some((p) => p.id === state.focusPlayerId);
    if (asker && asker.id !== me.id && !manualValid) focusId = asker.id;
    else if (others.some((p) => p.id === state.focusPlayerId)) focusId = state.focusPlayerId;
    else focusId = others[0].id;
    const focus = others.find((p) => p.id === focusId) || others[0];

    const chipsHtml = others.map((p) => {
      const isTurn = isPlaying && v.currentTurn === p.id && p.status === "playing";
      const isFocus = p.id === focus.id;
      const ans = ansMap[p.id];
      let badge = "";
      if (!p.connected) badge = `<span class="cap-st muted">离线…</span>`;
      else if (isPlaying && v.askPhase === "asking" && !isTurn) {
        badge = ans ? `<span class="cap-st ans ${ans}">${answerLabel(ans)}</span>` : `<span class="cap-st wait">未答</span>`;
      } else if (isPlaying) {
        if (p.status === "popped") badge = `<span class="cap-st popped">☁棉花</span>`;
        else if (p.status === "correct") badge = `<span class="cap-st ok">✓猜中</span>`;
        else if (isTurn) badge = `<span class="cap-st asking">提问中</span>`;
        else badge = `<span class="cap-st muted">思考中</span>`;
      } else badge = `<span class="cap-st muted">${p.score} 分</span>`;
      return `<button type="button" id="seat-${p.id}" class="player-capsule ${isFocus ? "focused" : ""} ${isTurn ? "turning" : ""}" data-focus-player="${p.id}" title="点按查看 ${esc(p.name)} 的额头牌">
        <span class="cap-line1"><i class="cap-dot ${isTurn ? "on" : ""}"></i><b>${esc(p.name)}</b></span>${badge}
      </button>`;
    }).join("");

    const isFocusTurn = isPlaying && v.currentTurn === focus.id;
    let statusLabel = "已入座", statusCls = "";
    if (!focus.connected) { statusLabel = "掉线中…"; statusCls = "popped"; }
    else if (isPlaying) {
      if (focus.status === "popped") { statusLabel = "棉花团 · 可作答"; statusCls = "popped"; }
      else if (focus.status === "correct") { statusLabel = `已猜中 +${focus.roundPoints} 分`; statusCls = "correct"; }
      else if (isFocusTurn) { statusLabel = v.askPhase === "asking" ? "正在向大家提问" : "准备提问"; statusCls = "asking"; }
      else { statusLabel = `得分 ${focus.score}`; statusCls = ""; }
    }

    const tb = state.seatBubbles.get(focus.id);
    let sideHtml = "";
    if (isPlaying && v.askPhase === "asking" && !isFocusTurn) {
      const fa = ansMap[focus.id];
      sideHtml = fa
        ? `<div class="opp-ans-bubble ${fa}">${esc(focus.name)} 答：${answerLabel(fa)}</div>`
        : `<div class="opp-mini-note">${focus.id === me.id ? "" : "该玩家尚未按作答按钮（也可口头答）"}</div>`;
    } else if (isPlaying && isFocusTurn && v.askPhase === "asking") {
      sideHtml = `<div class="opp-ans-bubble ${myAns ? myAns.value : ""}">${myAns ? `你已答：${answerLabel(myAns.value)}` : `轮到你回答 ${esc(focus.name)}`}</div>`;
    } else if (tb) {
      sideHtml = `<div class="opp-ans-bubble">${esc(tb.text)}</div>`;
    } else {
      sideHtml = `<div class="opp-mini-note">${isFocusTurn ? `你正看着 ${esc(focus.name)} 的额头牌` : "点上方胶囊可切换查看任意玩家的牌"}</div>`;
    }

    layer.innerHTML = `<div class="multi-table-wrap">
      <div class="multi-chip-strip">${chipsHtml}</div>
      <div class="duo-opp-zone multi-focus-card ${isFocusTurn ? "active-turn" : ""}">
        <div class="opp-puppet-box ${isFocusTurn && v.askPhase === "asking" ? "talking" : ""}">
          <div class="puppet-holder">${focus.status === "popped" && isPlaying ? cottonSVG() : puppetSVG(focus)}</div>
          <span class="opp-puppet-name">${esc(focus.name)}</span>
        </div>
        <div class="opp-big-card-wrap">${renderBigCard(focus)}</div>
        <div class="opp-info-side">
          <div class="opp-status-line"><span class="opp-status-chip ${statusCls}">${statusLabel}</span><span class="focus-hint-tag">焦点立牌</span></div>
          ${sideHtml}
        </div>
      </div>
    </div>`;
    const newStrip = layer.querySelector(".multi-chip-strip");
    if (newStrip) newStrip.scrollLeft = oldScrollL;
  }

  function renderBanner() {
    lastBannerClockStr = "";
    const v = state.view;
    const iconEl = $("turnBannerIcon"), kEl = $("turnBannerKicker"), tEl = $("turnBannerText");
    const clockBox = $("bannerClockBox");
    clockBox.classList.remove("show", "asking", "urgent");
    $("turnBanner").classList.remove("speaking");
    $("turnBannerAnswers").innerHTML = "";

    if (!v) {
      iconEl.textContent = "茶"; kEl.textContent = "欢迎来到额间茶会（2–8 人）";
      tEl.textContent = "创建房间把链接发给朋友，满 2 人即可开局";
      return;
    }
    if (v.phase === "lobby") {
      iconEl.textContent = "房"; kEl.textContent = `房间 ${v.code} · 等待开局`;
      tEl.textContent = `已入座 ${v.players.filter((p) => p.connected).length}/8 人，满 2 人即可开局`;
      return;
    }
    if (v.phase === "round-end") {
      iconEl.textContent = "结"; kEl.textContent = `第 ${v.round} / ${v.totalRounds} 小轮结束`;
      tEl.textContent = "所有额头牌已揭晓，看看本小轮谁得分最高";
      return;
    }
    if (v.phase === "final") {
      iconEl.textContent = "冠"; kEl.textContent = "茶会圆满结束";
      tEl.textContent = "皇冠属于总得分最高的玩家！";
      return;
    }
    // playing
    const tp = v.players.find((p) => p.id === v.currentTurn);
    const tpName = tp ? tp.name : "伙伴";
    const isMyTurn = v.currentTurn === v.meId;
    if (v.guessingPlayerId != null) {
      const gp = v.players.find((p) => p.id === v.guessingPlayerId);
      iconEl.textContent = "猜"; kEl.textContent = "秘密竞猜进行中";
      tEl.textContent = `${gp ? gp.name : "有伙伴"} 正在提交秘密猜测……`;
      return;
    }
    if (v.askPhase === "asking") {
      $("turnBanner").classList.add("speaking");
      clockBox.classList.add("show", "asking");
      iconEl.textContent = "问"; kEl.textContent = isMyTurn ? `${tpName}（你）提问中 · 向大家发问` : `${tpName} 正在提问 · 看着上方立牌回答`;
      tEl.textContent = v.question && v.question.text
        ? `问题：「${v.question.text}」`
        : (isMyTurn ? "输入问题点「提问」发送，或直接口头提问" : `点下方「是 / 不是 / 不确定」回答 ${tpName}`);
      // 多人模式下答案统一显示在玩家胶囊条与提问面板里，横幅保持固定单行高度
      $("turnBannerAnswers").innerHTML = v.players.length === 2 ? (v.answers || []).map((a) => {
        const ap = v.players.find((x) => x.id === a.playerId);
        return `<span class="answer-pill ${a.value}">${esc(ap ? ap.name : "")}：${answerLabel(a.value)}</span>`;
      }).join("") : "";
    } else {
      iconEl.textContent = "轮";
      kEl.textContent = isMyTurn ? "轮到你了 · 点下方「开始提问」" : `轮到 ${tpName} 提问`;
      tEl.textContent = isMyTurn ? "按下底部按钮后开始倒计时，向全桌问一个是非题！" : `等待 ${tpName} 点击提问按钮……（可点上方胶囊看 TA 的牌）`;
      clockBox.classList.add("show");
    }
  }

  /* ---------------- 牌架 ---------------- */
  let builtRackKey = "";
  function buildRackFromState(force) {
    const v = state.view;
    if (!v) return;
    const rack = (v.phase === "playing" || v.phase === "round-end") && v.me ? v.me.rack : [];
    const key = v ? `${v.code}:${v.round}:${v.me.id}:${v.phase}` : "";
    if (!force && builtRackKey === key) { updateRackStates(); return; }
    builtRackKey = key;
    $("cardRack").innerHTML = rack.length ? rack.map((c) => `
      <div class="rack-card" role="button" tabindex="0" data-id="${c.id}" style="${hueStyle(c)}" aria-label="${esc(c.name)}">
        <span class="card-strip"></span>
        <span class="card-icon-wrap"><span class="card-art">${window.renderCardArt(c)}</span></span>
        <span class="card-name">${esc(c.name)}</span>
        <span class="knocked-stamp">已排除</span>
        <button class="card-guess-btn" data-id="${c.id}" title="秘密猜「${esc(c.name)}」">猜</button>
      </div>`).join("") : `<div class="rack-empty-note">开局后，24 张候选牌会立在这里——你的额头牌就在其中</div>`;
    updateRackStates();
  }

  function renderRackSection() { buildRackFromState(false); }

  function updateRackStates() {
    const v = state.view;
    const playing = v && v.phase === "playing";
    const mePlaying = playing && v.me.status === "playing";
    $("cardRack").classList.toggle("locked", !playing);
    const guessMode = state.rackMode === "guess";
    $("cardRack").classList.toggle("mode-guess", guessMode && playing && mePlaying);
    $("rackModeSwitch").querySelectorAll("button").forEach((b) => b.classList.toggle("active", b.dataset.mode === state.rackMode));
    $("cardRack").querySelectorAll(".rack-card").forEach((el) => {
      const isK = state.knocked.has(el.dataset.id);
      el.classList.toggle("knocked", isK);
    });
    const total = playing && v.me.rack ? v.me.rack.length : 0;
    const left = total - [...state.knocked].filter((id) => !v || !v.me.rack || v.me.rack.some((c) => String(c.id) === String(id))).length;
    $("standingPill").textContent = `${Math.max(0, left)}/${total || 24} 立`;
    let hint = guessMode
      ? (mePlaying ? "【猜题模式】点一张立着的牌，确认后秘密提交答案" : "猜题模式：你已猜中或爆开，不能再提交猜测")
      : "【排除模式】点牌翻倒排除、再点立起，按住滑过可连翻";
    if (playing && v.me.status === "popped") hint = "你已爆成棉花团：本轮不能猜牌，但下方仍能回答 TA 的问题！";
    else if (playing && v.me.status === "correct") hint = `你已猜中（+${v.me.roundPoints} 分）！答案「${v.me.card ? v.me.card.name : ""}」已揭晓，安心帮 TA 作答吧`;
    $("rackHint").textContent = hint;
  }

  function scheduleKnockSync() {
    clearTimeout(state.knockSyncTimer);
    state.knockSyncTimer = setTimeout(() => {
      if (state.view && state.view.phase === "playing") send({ type: "knock", ids: [...state.knocked] });
    }, 120);
  }

  /* ---------------- 右侧操作面板 ---------------- */
  function renderTurnPanel() {
    const v = state.view;
    const card = $("turnCard"), badge = $("turnBadge"), title = $("turnTitle"), sub = $("turnSubtitle"), content = $("turnContent"), clock = $("turnClock"), prog = $("turnProgress");
    card.classList.remove("my-turn", "answer-turn");
    clock.classList.remove("urgent"); prog.classList.remove("urgent");
    clock.textContent = "--:--"; prog.style.width = "100%";

    if (!v) {
      badge.textContent = "大厅"; title.textContent = "先创建或加入一个房间";
      sub.textContent = "2～8 人实时联机（满 2 人就能开局，无需凑满 8 人）。";
      content.innerHTML = `<div class="status-note">创建房间后把邀请链接微信发给朋友，朋友点开填昵称就能入座。</div>`;
      return;
    }
    if (v.phase === "lobby") {
      badge.textContent = "房间等待中"; title.textContent = `茶会房号 ${v.code}`;
      sub.textContent = `当前 ${v.players.filter((p) => p.connected).length}/8 人在线 · 最多 8 人`;
      content.innerHTML = `<div class="status-note">满 2 人即可开局，2～8 人都能玩，不用等满 8 人。<br />每次提问倒计时：<b>${v.settings.askSeconds} 秒</b></div>`;
      return;
    }
    if (v.phase === "round-end" || v.phase === "final") {
      badge.textContent = "小轮间隙"; title.textContent = v.phase === "final" ? "茶会已圆满结束" : "查看小轮小结";
      sub.textContent = "点击弹窗中的按钮进入下一阶段（房主操作）。";
      content.innerHTML = `<div class="status-note">${v.players.filter((p) => p.status === "correct").length} 人猜中 · ${v.players.filter((p) => p.status === "popped").length} 人爆开</div>`;
      return;
    }

    const tp = v.players.find((p) => p.id === v.currentTurn);
    const tpName = tp ? tp.name : "伙伴";
    const isMyTurn = v.currentTurn === v.meId;

    if (isMyTurn && v.me.status === "playing") {
      card.classList.add("my-turn");
      if (v.askPhase === "wait") {
        badge.textContent = "轮到你提问"; title.textContent = "轮到你啦，点击开始提问！";
        sub.textContent = `按下按钮后立刻开始 ${v.settings.askSeconds} 秒倒计时，期间请大声问一个是非题。`;
        content.innerHTML = `
          <button class="primary-btn big ask-now-btn" id="beginAskBtn">开始提问 · 启动 ${v.settings.askSeconds}s 倒计时</button>
          <div class="ask-auto-note" id="autoStartNote">若 ${Math.max(1, Math.ceil((v.autoStartAt - nowServer()) / 1000))} 秒内未点击，将自动开始倒计时</div>
          <div class="clue-box empty">提示：觉得有把握也可以不提问，把牌架切到「猜这张」模式秘密提交答案。</div>`;
      } else {
        badge.textContent = "正在提问"; title.textContent = "倒计时进行中，输入或口头提问！";
        sub.textContent = `输入问题点「提问」发给全桌伙伴（或按回车），也可以直接口头问。`;
        const askKey = `${v.code}:${v.askSeq}:${v.currentTurn}`;
        // 只在本次提问回合首次进入时构建 DOM，避免对方作答/刷新时清空正在输入的文字
        if (content.dataset.askKey !== askKey || !$("askQuestionInput")) {
          content.dataset.askKey = askKey;
          content.innerHTML = `
            <div class="ask-input-box">
              <div class="ask-input-row">
                <input type="text" id="askQuestionInput" maxlength="60" placeholder="输入你想问的问题…" autocomplete="off" enterkeyhint="send" />
                <button type="button" class="ask-send-btn" id="sendQuestionBtn">提问</button>
              </div>
              <div class="ask-sent-line" id="askSentLine"></div>
            </div>
            <div class="asker-ctrl-row">
              <div class="asker-ans-mini" id="askerAnsRow"></div>
              <button type="button" class="pass-btn wide-pass" id="endTurnBtn">结束提问 →</button>
            </div>`;
          const inp = $("askQuestionInput"), btn = $("sendQuestionBtn");
          const submitQ = () => {
            const txt = inp.value.trim();
            if (!txt) { toast("先输入想问的问题，再点「提问」"); inp.focus(); return; }
            send({ type: "send-question", text: txt });
            inp.value = "";
            inp.blur();
            btn.classList.add("sent-flash");
            setTimeout(() => btn.classList.remove("sent-flash"), 450);
          };
          btn.addEventListener("click", submitQ);
          inp.addEventListener("keydown", (e) => {
            if (e.key === "Enter") { e.preventDefault(); submitQ(); }
          });
        }
        const sentEl = $("askSentLine");
        if (sentEl) {
          sentEl.textContent = v.question && v.question.text
            ? `已发给伙伴：「${v.question.text}」`
            : "尚未发送文字问题（输入后点「提问」发送，也可直接口头问）";
          sentEl.classList.toggle("has-q", !!(v.question && v.question.text));
        }
        const ansRow = $("askerAnsRow");
        if (ansRow) {
          if (v.players.length > 2) {
            const cnt = { yes: 0, no: 0, unsure: 0 };
            (v.answers || []).forEach((a) => { cnt[a.value] = (cnt[a.value] || 0) + 1; });
            ansRow.innerHTML = (v.answers || []).length
              ? `<span class="answer-pill yes">是 ${cnt.yes}</span><span class="answer-pill no">不是 ${cnt.no}</span><span class="answer-pill unsure">? ${cnt.unsure}</span>`
              : `<span class="waiting-ans-hint">等大家回答…（上方胶囊可逐人核对）</span>`;
          } else {
            ansRow.innerHTML = (v.answers || []).length
              ? v.answers.map((a) => { const p = v.players.find((x) => x.id === a.playerId); return `<span class="answer-pill ${a.value}">${esc(p ? p.name : "")}：${answerLabel(a.value)}</span>`; }).join("")
              : `<span class="waiting-ans-hint">等 TA 回答…</span>`;
          }
        }
      }
    } else {
      if (!isMyTurn) card.classList.add("answer-turn");
      badge.textContent = isMyTurn ? "观战回合" : "别人提问中";
      title.textContent = isMyTurn ? "本轮你已不再提问" : `轮到 ${tpName} 提问`;
      if (isMyTurn) {
        sub.textContent = v.me.status === "popped" ? "你刚才猜错爆成棉花了，但别人提问时仍然要帮忙回答！" : "你已经猜中答案啦，现在帮其他伙伴判断是非吧。";
      } else {
        sub.textContent = v.askPhase === "asking" ? `${tpName} 正在提问。看着上方 TA 的额头立牌，回答“是 / 不是 / 不确定”。` : `等 ${tpName} 点击「开始提问」后即可作答。`;
      }
      const myAns = (v.answers || []).find((a) => a.playerId === v.meId);
      const canAns = v.askPhase === "asking" && v.guessingPlayerId == null;
      const hasQ = v.askPhase === "asking" && v.question && v.question.text;
      const qBoxHtml = hasQ
        ? `<div class="received-question-box"><span class="rq-tag">${esc(tpName.slice(0, 4))} 问</span><span class="rq-body">${esc(v.question.text)}</span></div>`
        : `<div class="received-question-wait">${canAns ? `等 ${esc(tpName.slice(0, 5))} 发来问题（也可听口头问）…` : `等待 ${esc(tpName.slice(0, 5))} 点击「开始提问」…`}</div>`;
      content.innerHTML = `
        <div class="answer-panel-box">
          ${qBoxHtml}
          <div class="answer-buttons">
            <button class="answer-btn yes ${myAns && myAns.value === "yes" ? "picked" : ""}" data-ans="yes" ${canAns ? "" : "disabled"}>是<small>1</small></button>
            <button class="answer-btn no ${myAns && myAns.value === "no" ? "picked" : ""}" data-ans="no" ${canAns ? "" : "disabled"}>不是<small>2</small></button>
            <button class="answer-btn unsure ${myAns && myAns.value === "unsure" ? "picked" : ""}" data-ans="unsure" ${canAns ? "" : "disabled"}>不确定<small>3</small></button>
          </div>
          <div class="answer-foot-note">也可以直接口头回答；游戏按信任制不代判对错。</div>
        </div>`;
    }
  }

  /* ---------------- 房间内大厅 ---------------- */
  function renderRoomLobby() {
    const v = state.view;
    if (!v || v.phase !== "lobby") return;
    const isHost = v.hostId === v.meId;
    $("roomCodeBig").textContent = v.code;
    const connected = v.players.filter((p) => p.connected).length;
    $("lobbyPlayerCountText").textContent = `当前 ${connected}/8 人入座`;

    const tips = [];
    const isLocal = location.hostname === "localhost" || location.hostname === "127.0.0.1";
    if (isLocal && state.lanUrls.length) {
      tips.push(`同一 Wi-Fi 的朋友可访问 ${state.lanUrls[0]} 输入房号`);
    }
    tips.push(`点「复制邀请链接」发到微信群或私聊，朋友点开填昵称即可入座（也可直接告诉 TA 房号 ${v.code}）`);
    $("lanInviteTip").textContent = tips.join("；");

    // 8 个席位卡槽：2～8 人任意人数即可开局，无需满员
    const slots = [];
    for (let i = 0; i < 8; i++) {
      const p = v.players[i];
      if (p) {
        slots.push(`<div class="lobby-slot filled ${p.connected ? "" : "offline"}">
          <div class="lobby-slot-puppet">${puppetSVG(p)}</div>
          <div class="lobby-slot-name">${esc(p.name)}</div>
          <div class="lobby-slot-tags">${p.id === v.hostId ? `<span class="tag-host">房主</span>` : ""}${!p.connected ? `<span class="tag-off">离线</span>` : `<span class="tag-ok">已入座</span>`}${p.id === v.meId ? `<span class="tag-me">我</span>` : ""}</div>
          ${isHost && p.id !== v.meId ? `<button class="kick-btn" data-kick="${p.id}" title="移出房间">×</button>` : ""}
        </div>`);
      } else {
        slots.push(`<div class="lobby-slot empty"><div class="empty-circle">${i + 1}</div><small>等待伙伴</small></div>`);
      }
    }
    $("lobbyPlayersGrid").innerHTML = slots.join("");

    // 设置项同步到房主视图
    renderPackGrid();
    $("roundsPicker").querySelectorAll("button").forEach((b) => b.classList.toggle("active", Number(b.dataset.value) === v.settings.totalRounds));
    $("clockPicker").querySelectorAll("button").forEach((b) => b.classList.toggle("active", Number(b.dataset.value) === v.settings.askSeconds));
    $("lobbyHostSettings").classList.toggle("readonly", !isHost);
    $("lobbyHostSettings").querySelectorAll("button").forEach((b) => { b.disabled = !isHost; });

    const startBtn = $("startGameBtn");
    startBtn.classList.toggle("hidden", !isHost);
    $("waitHostNote").classList.toggle("hidden", isHost);
    startBtn.disabled = connected < 2;
    startBtn.textContent = connected >= 2 ? `开始茶会（${connected} 人）→` : `还差伙伴（当前 ${connected}/2 人）`;
  }

  /* ---------------- 小结与皇冠结算 ---------------- */
  function openRoundSummary() {
    const v = state.view;
    if (!v || v.phase !== "round-end") return;
    $("roundSummaryOverlay").classList.remove("hidden-modal");
    renderSummaryRows();
  }

  function renderSummaryRows() {
    const v = state.view;
    if (!v) return;
    $("summaryKicker").textContent = `第 ${v.round} / ${v.totalRounds} 小轮结束`;
    $("summaryTitle").textContent = v.round >= v.totalRounds ? "最后一轮结束啦" : "茶桌小结";
    $("summarySubtitle").textContent = "每位玩家额头上的真实卡牌揭晓如下（发牌独立抽取，可能出现撞牌）。";
    $("summaryList").innerHTML = v.players.slice().sort((a, b) => b.roundPoints - a.roundPoints || b.score - a.score).map((p) => {
      const c = p.card;
      const tag = p.status === "correct" ? `<span class="summary-tag">猜中了</span>` : p.status === "popped" ? `<span class="summary-tag popped">爆成棉花</span>` : `<span class="summary-tag muted-tag">未猜中</span>`;
      return `<div class="summary-row ${p.id === v.meId ? "me" : ""}">
        <div class="summary-avatar" style="width:36px;height:40px">${puppetSVG(p)}</div>
        <div class="summary-main"><strong>${esc(p.name)}</strong><small style="display:flex;align-items:center;gap:6px;margin-top:4px">${c ? `<span style="width:22px;height:22px;display:inline-block">${window.renderCardArt(c)}</span>` : ""}额头牌：${c ? esc(c.name) : "—"}</small></div>
        ${tag}
        <span class="round-delta">${p.roundPoints > 0 ? `+${p.roundPoints}` : "0"}</span>
        <span class="round-total">${p.score} 分</span>
      </div>`;
    }).join("");
    const isHost = v.hostId === v.meId;
    $("nextRoundBtn").classList.toggle("hidden", !isHost);
    $("waitHostSummary").classList.toggle("hidden", isHost);
    $("summaryHostTools").classList.toggle("hidden", !isHost);
    $("nextRoundBtn").textContent = v.round < v.totalRounds ? "进入下一小轮 →" : "查看皇冠结算 →";
  }

  function openFinalSummary() {
    const v = state.view;
    if (!v) return;
    closeAllModals();
    $("finalOverlay").classList.remove("hidden-modal");
    renderFinalRows();
  }

  function renderFinalRows() {
    const v = state.view;
    if (!v) return;
    const sorted = v.players.slice().sort((a, b) => b.score - a.score);
    const top = sorted[0];
    const tied = sorted.filter((p) => p.score === top.score).length > 1;
    $("finalTitle").textContent = tied ? "并列冠军诞生！" : `恭喜 ${top.name} 戴上皇冠！`;
    $("finalSubtitle").textContent = `共进行 ${v.totalRounds} 小轮 · 卡包「${v.settings.packLabel || (PACKS.find((p) => p.id === v.settings.packId) || {}).name || "动物王国"}」`;
    $("finalStandings").innerHTML = sorted.map((p, i) => {
      const isWin = p.score === top.score;
      return `<div class="standing-row ${isWin ? "rank-1" : ""}">
        <span class="rank-num">${isWin ? `<span style="width:18px;height:16px;display:block">${miniCrownSVG()}</span>` : i + 1}</span>
        <div class="summary-avatar" style="width:34px;height:38px">${puppetSVG(p)}</div>
        <div class="summary-main"><strong>${esc(p.name)}${p.id === v.meId ? "（你）" : ""}</strong><small>猜中 ${p.totalHits} 次 · 爆开 ${p.totalPops} 次</small></div>
        ${isWin ? crownBadgeMini() : ""}
        <span class="round-total" style="font-size:16px">${p.score} 分</span>
      </div>`;
    }).join("");
    const isHost = v.hostId === v.meId;
    $("finalHostButtons").classList.toggle("hidden", !isHost);
    $("waitHostFinal").classList.toggle("hidden", isHost);
  }
  function miniCrownSVG() {
    return `<svg viewBox="0 0 40 30" style="width:20px;height:16px"><path d="M4 24 L2 6 L13 14 L20 3 L27 14 L38 6 L36 24 Z" fill="#fff" stroke="#8b6215" stroke-width="2"/></svg>`;
  }
  function crownBadgeMini() { return `<span class="summary-tag">冠军</span>`; }

  /* ---------------- 猜题演出 ---------------- */
  function startGuessShow(d) {
    clearGuessTimers();
    state.guessInProgress = true;
    $("confirmGuessOverlay").classList.add("hidden-modal");
    $("roundSummaryOverlay").classList.add("hidden-modal");
    $("guessShowOverlay").classList.remove("hidden-modal");
    $("showKicker").textContent = "秘密竞猜";
    $("showStage").className = "show-stage";
    $("showStage").innerHTML = `<div style="text-align:center"><div style="display:inline-block;width:130px;height:150px;position:relative"><div style="width:100px;height:136px;margin:0 auto">${puppetSVG({ species: d.species })}</div><div class="mystery-mini-card">?</div></div></div>`;
    $("showTitle").textContent = `${d.playerName} 提交了秘密猜测……`;
    $("showDesc").textContent = "鼓点响起，答案即将揭晓。全桌屏住了呼吸！";
    $("scoreBreakdown").innerHTML = "";
    $("showContinueBtn").classList.add("hidden");
    Sound.drumStart(d.drumMs || 3000);
    // 保险：若 result 事件迟迟不到，8 秒后自动关闭
    state.guessTimers.push(setTimeout(() => closeGuessOverlay(), (d.drumMs || 3000) + 7000));
  }

  function finishGuessShow(d) {
    clearGuessTimers();
    Sound.drumStop();
    state.guessInProgress = false;
    state.lastGuessResultAt = Date.now();
    const overlay = $("guessShowOverlay");
    overlay.classList.remove("hidden-modal");
    $("showKicker").textContent = d.correct ? "猜中了！" : "猜错了 · 砰！";
    $("scoreBreakdown").innerHTML = d.breakdown.map((b) => `<span>${esc(b.label)}${b.pts ? ` +${b.pts}` : ""}</span>`).join("");
    const contBtn = $("showContinueBtn");
    contBtn.textContent = "继续"; contBtn.classList.remove("hidden");
    contBtn.onclick = () => closeGuessOverlay();

    const holdMs = d.holdMs || 1600;
    const inflateMs = FAST_CLIENT ? 240 : 1500;

    if (d.correct) {
      Sound.fanfare();
      launchConfetti(d.playerId === (state.myId || 0) ? 140 : 95);
      $("showStage").className = "show-stage";
      $("showStage").innerHTML = `<div class="reveal-pair">
        <div class="big-result-card"><span class="big-result-art">${window.renderCardArt(d.guessedCard)}</span><strong>${esc(d.guessedCard.name)}</strong></div>
        <div class="cotton-aftermath" style="border-color:#d9b354;background:#fff4d4"><strong style="font-size:42px;color:#c58d19;margin:0">✓</strong><strong>就是这张！</strong></div>
      </div>`;
      $("showTitle").textContent = `${d.playerName} 猜对了，+${d.points} 分！`;
      $("showDesc").textContent = `TA 的总得分来到 ${d.totalScore} 分。${d.playerId === state.myId ? "你已经看穿了自己的额头牌，现在帮其他伙伴吧！" : "下一轮 TA 会继续冲刺。"}`;
      state.guessTimers.push(setTimeout(() => closeGuessOverlay(), holdMs + 1500));
    } else {
      Sound.inflate(inflateMs / 1500);
      $("showStage").className = "show-stage wrong-stage";
      $("showStage").innerHTML = `<div class="show-puppet-big inflating" id="showPuppetBig"><div class="puppet-holder" style="animation-duration:${inflateMs}ms">${puppetSVG({ species: d.species })}
        <div class="forehead-card"><span class="forehead-art">${window.renderCardArt(d.actualCard)}</span><span class="forehead-name">${esc(d.actualCard.name)}</span></div></div></div>`;
      $("showTitle").textContent = "玩偶越胀越大，要爆了……";
      $("showDesc").textContent = `TA 猜的是「${d.guessedCard.name}」——不对哦。`;
      state.guessTimers.push(setTimeout(() => {
        if ($("showStage")) $("showStage").innerHTML = `<div class="reveal-pair">
          <div class="cotton-aftermath"><span class="cotton-svg-box">${cottonSVG()}</span><strong>一地棉花</strong></div>
          <div class="big-result-card wrong-card"><span class="big-result-art">${window.renderCardArt(d.actualCard)}</span><strong>${esc(d.actualCard.name)}</strong></div>
        </div>`;
        $("showTitle").textContent = `砰！${d.playerName} 爆成了棉花团`;
        $("showDesc").textContent = `正解是「${d.actualCard.name}」。本轮 TA 不能再提问或竞猜，但别人提问时仍要帮忙回答！`;
        Sound.pop(); Sound.fail(); spawnCottonBurst();
      }, inflateMs + 40));
      state.guessTimers.push(setTimeout(() => closeGuessOverlay(), inflateMs + holdMs + 1900));
    }
  }

  function closeGuessOverlay() {
    clearGuessTimers();
    Sound.drumStop();
    state.guessInProgress = false;
    $("guessShowOverlay").classList.add("hidden-modal");
    // 若小轮恰好结束，把小结补上
    if (state.view && state.view.phase === "round-end") openRoundSummary();
  }

  /* ---------------- 桌面玩具与特效（联网同步） ---------------- */
  function sendToy(kind) {
    Sound.unlock();
    if (kind === "music") {
      if (!state.soundOn) { toast("先点右上角开启声音"); return; }
      const on = Sound.toggleMusic();
      updateMusicLabel();
      toast(on ? "你放起了一张黑胶唱片 ♪" : "唱片停了");
      send({ type: "toy", kind: "music" });
      return;
    }
    send({ type: "toy", kind });
  }

  function playToyVisual(d) {
    const kind = d.kind;
    const fromMe = d.fromId === state.myId;
    if (kind === "paper") {
      const fromP = state.view ? state.view.players.find((p) => p.id === d.fromId) : null;
      const target = d.targetId ? (state.view ? state.view.players.find((p) => p.id === d.targetId) : null) : null;
      const startSeat = fromP ? document.getElementById(`seat-${fromP.id}`) : null;
      const startRect = startSeat ? startSeat.getBoundingClientRect() : { left: window.innerWidth * 0.4, top: window.innerHeight * 0.6, width: 120, height: 120 };
      const targetSeat = target ? document.getElementById(`seat-${target.id}`) : null;
      const endRect = targetSeat ? targetSeat.getBoundingClientRect() : { left: window.innerWidth * 0.5, top: 220, width: 120, height: 120 };
      const startX = startRect.left + startRect.width / 2, startY = startRect.top + startRect.height * 0.5;
      const endX = endRect.left + endRect.width / 2, endY = endRect.top + endRect.height * 0.45;
      const ball = document.createElement("div");
      ball.className = "paper-ball-fx";
      document.body.appendChild(ball);
      ball.animate([
        { transform: `translate(${startX}px,${startY}px) rotate(0deg) scale(.7)` },
        { transform: `translate(${(startX + endX) / 2}px,${Math.min(startY, endY) - 130}px) rotate(240deg) scale(1.1)`, offset: 0.55 },
        { transform: `translate(${endX}px,${endY}px) rotate(480deg) scale(.85)` }
      ], { duration: 760, easing: "ease-in-out" }).onfinish = () => {
        ball.remove(); Sound.flip();
        if (target) {
          state.seatBubbles.set(target.id, { text: choice(["“哎哟！谁扔我？”", "“喂！毛都砸歪啦！”", "“接住……没接住。”"]), until: Date.now() + 2400 });
          renderSeats();
        }
      };
    } else if (kind === "popcorn") {
      Sound.crunch();
      const btn = $("popcornProp").getBoundingClientRect();
      for (let i = 0; i < 8; i++) setTimeout(() => floatSymbol(choice(["爆", "米", "花", "✦"]), btn.left + Math.random() * 50, btn.top, (Math.random() - 0.5) * 100), i * 55);
      if (!fromMe) toast(`${d.fromName} 抓了一把爆米花咔嚓咔嚓`);
    } else if (kind === "cat") {
      Sound.purr();
      const r = $("catProp").getBoundingClientRect();
      for (let i = 0; i < 5; i++) setTimeout(() => floatSymbol(choice(["♡", "✦", "❤"]), r.left + 15 + Math.random() * 40, r.top, (Math.random() - 0.5) * 70), i * 110);
    }
  }

  function choice(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  function launchConfetti(count = 90) {
    const colors = ["#e06c50", "#f0be4f", "#6ca184", "#6f98c9", "#b67bb8", "#ef8fa4"];
    const layer = $("fxLayer");
    for (let i = 0; i < count; i++) {
      const el = document.createElement("div");
      el.className = "confetti-piece";
      el.style.left = `${Math.random() * 100}%`;
      el.style.background = choice(colors);
      el.style.setProperty("--dx", `${(Math.random() - 0.5) * 220}px`);
      el.style.setProperty("--rot", `${360 + Math.random() * 900}deg`);
      el.style.setProperty("--dur", `${2.2 + Math.random() * 1.8}s`);
      el.style.setProperty("--delay", `${Math.random() * 0.45}s`);
      if (Math.random() < 0.35) el.style.borderRadius = "50%";
      layer.appendChild(el);
      setTimeout(() => el.remove(), 4800);
    }
  }

  function spawnCottonBurst() {
    const r = $("showStage").getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const layer = $("fxLayer");
    for (let i = 0; i < 38; i++) {
      const el = document.createElement("div");
      el.className = "cotton-puff";
      const angle = Math.random() * Math.PI * 2, dist = 70 + Math.random() * 260;
      el.style.left = `${cx}px`; el.style.top = `${cy}px`;
      el.style.setProperty("--dx", `${Math.cos(angle) * dist}px`);
      el.style.setProperty("--dy", `${Math.sin(angle) * dist + 35}px`);
      el.style.setProperty("--size", `${15 + Math.random() * 30}px`);
      el.style.setProperty("--dur", `${1.25 + Math.random() * 0.9}s`);
      layer.appendChild(el);
      setTimeout(() => el.remove(), 2400);
    }
  }

  function floatSymbol(txt, x, y, drift = 20) {
    const el = document.createElement("div");
    el.className = "float-emoji";
    el.textContent = txt;
    el.style.fontWeight = "900"; el.style.color = "#e06c50";
    el.style.left = `${x}px`; el.style.top = `${y}px`;
    el.style.setProperty("--drift", `${drift}px`);
    $("fxLayer").appendChild(el);
    setTimeout(() => el.remove(), 1500);
  }

  function updateMusicLabel() { $("musicBtnLabel").textContent = state.musicOn ? "停止唱片" : "放唱片"; }

  /* ---------------- 日志与提示 ---------------- */
  function renderLog() {
    const logs = state.view ? state.view.logs : state.localLog;
    $("eventLog").innerHTML = logs.slice().reverse().map((l) => `<li class="${esc(l.type)}">${esc(l.text)}</li>`).join("");
  }
  let toastTimer = null;
  function toast(text) {
    const el = $("toast");
    el.textContent = text; el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 3000);
  }

  function inviteUrl() {
    const v = state.view;
    if (!v) return "";
    let base = location.origin;
    // 仅在本地 localhost 打开且未配置公网地址时，才回退为局域网地址（公网隧道/云服务器下保留当前公网 origin）
    const isLocal = location.hostname === "localhost" || location.hostname === "127.0.0.1";
    if (isLocal && state.publicUrl) base = state.publicUrl;
    else if (isLocal && !state.forceOriginInvite && state.lanUrls.length) base = state.lanUrls[0];
    return `${base}/?room=${v.code}`;
  }

  function copyInvite() {
    const url = inviteUrl();
    if (!url) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(() => toast(`邀请链接已复制！房间号 ${state.view.code}，发给朋友即可加入`), () => fallbackCopy(url));
    } else fallbackCopy(url);
  }
  function fallbackCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text; document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); toast("邀请链接已复制"); } catch (_) { toast("复制失败，房间号是 " + (state.view ? state.view.code : "")); }
    ta.remove();
  }

  /* ---------------- 时钟 Tick ---------------- */
  let lastBannerClockStr = "";
  function tick() {
    const v = state.view;
    const clock = $("turnClock"), prog = $("turnProgress");
    const bClock = $("bannerClock"), bBox = $("bannerClockBox"), bUnit = $("bannerClockUnit");
    if (!v || v.phase !== "playing" || v.guessingPlayerId != null) {
      clock.classList.remove("urgent");
      return;
    }
    const now = nowServer();
    if (v.askPhase === "asking") {
      const remainMs = Math.max(0, v.askEndsAt - now);
      const sec = Math.ceil(remainMs / 1000);
      bClock.textContent = sec;
      bUnit.textContent = "秒";
      bBox.classList.add("show", "asking");
      bBox.classList.toggle("urgent", sec <= 5);
      clock.textContent = `00:${String(sec).padStart(2, "0")}`;
      clock.classList.toggle("urgent", sec <= 5);
      prog.classList.toggle("urgent", sec <= 5);
      prog.style.width = `${Math.max(0, Math.min(100, (remainMs / (v.settings.askSeconds * 1000)) * 100))}%`;
      const tp = v.players.find((p) => p.id === v.currentTurn);
      const str = `${tp ? tp.name : "伙伴"} 正在提问 · 倒计时 ${sec} 秒`;
      if (str !== lastBannerClockStr && !v.guessingPlayerId) { lastBannerClockStr = str; $("turnBannerText").textContent = str; }
      if (sec <= 5 && sec >= 1 && tick._lastTickSec !== sec && v.currentTurn === v.meId) { tick._lastTickSec = sec; Sound.tickTock(); }
    } else {
      clock.textContent = "待提问";
      bClock.textContent = Math.max(0, Math.ceil((v.autoStartAt - now) / 1000));
      bUnit.textContent = "自动";
      bBox.classList.add("show");
      bBox.classList.remove("urgent");
      clock.classList.remove("urgent"); prog.classList.remove("urgent");
      const autoLeft = Math.max(0, Math.ceil((v.autoStartAt - now) / 1000));
      prog.style.width = `${Math.max(0, Math.min(100, (autoLeft / 20) * 100))}%`;
      const tp = v.players.find((p) => p.id === v.currentTurn);
      const isMyTurn = v.currentTurn === v.meId;
      const str = isMyTurn ? `请点「开始提问」· ${autoLeft} 秒后自动开始` : `等待 ${tp ? tp.name : "伙伴"} 点击提问（${autoLeft}s 后自动开始）`;
      if (str !== lastBannerClockStr && !v.guessingPlayerId) { lastBannerClockStr = str; $("turnBannerText").textContent = str; }
      const note = $("autoStartNote");
      if (note) note.textContent = `若 ${autoLeft} 秒内未点击将自动开始（右上角数字为秒数）`;
    }
    // 纸团气泡到期清理
    const nowMs = Date.now();
    for (const [k, b] of state.seatBubbles.entries()) {
      if (b.until < nowMs) { state.seatBubbles.delete(k); renderSeats(); break; }
    }
  }

  /* ---------------- 事件绑定 ---------------- */
  function openRules() { $("rulesOverlay").classList.remove("hidden-modal"); }
  function closeRules() { $("rulesOverlay").classList.add("hidden-modal"); }

  function leaveRoom(confirmNeeded) {
    if (!state.view) return;
    if (confirmNeeded && !window.confirm("确定要离开当前房间吗？（对局未结束时离开将让出座位）")) return;
    send({ type: "leave" });
    clearSession();
    state.view = null; state.code = null; state.myId = null; state.token = null;
    state.knocked.clear(); state.rackKey = ""; builtRackKey = "__cleared__";
    closeAllModals();
    $("entryOverlay").classList.remove("hidden-modal");
    renderAll();
  }

  function bindEvents() {
    $("avatarPicker").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-species]");
      if (!btn) return;
      Sound.click();
      state.selectedSpecies = btn.dataset.species;
      try { localStorage.setItem("stuckonme_duo_species", state.selectedSpecies); } catch (_) {}
      renderAvatarPicker();
      if (state.view && state.view.phase === "lobby") send({ type: "change-avatar", avatar: state.selectedSpecies, name: myNameInput() });
    });

    $("createRoomBtn").addEventListener("click", () => {
      Sound.unlock();
      if (!state.wsReady) { toast("正在连接联机服务器，请稍等 1 秒再试"); return; }
      try { localStorage.setItem("stuckonme_mp_name", $("playerNameInput").value.trim()); } catch (_) {}
      send({ type: "create", name: myNameInput(), avatar: state.selectedSpecies });
    });
    const doJoin = () => {
      Sound.unlock();
      if (!state.wsReady) { toast("正在连接联机服务器，请稍等 1 秒再试"); return; }
      const code = $("roomCodeInput").value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4);
      if (code.length !== 4) { toast("请输入完整的 4 位房间号"); $("roomCodeInput").focus(); return; }
      try { localStorage.setItem("stuckonme_mp_name", $("playerNameInput").value.trim()); } catch (_) {}
      send({ type: "join", roomCode: code, name: myNameInput(), avatar: state.selectedSpecies });
    };
    $("joinRoomBtn").addEventListener("click", doJoin);
    $("roomCodeInput").addEventListener("input", (e) => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""); });
    $("roomCodeInput").addEventListener("keydown", (e) => { if (e.key === "Enter") doJoin(); });

    $("roomCodeBig").addEventListener("click", copyInvite);
    $("copyInviteBtn").addEventListener("click", copyInvite);
    $("roomPill").addEventListener("click", copyInvite);
    $("leaveRoomLobbyBtn").addEventListener("click", () => leaveRoom(false));
    $("leaveRoomTopBtn").addEventListener("click", () => leaveRoom(true));

    // 大厅房主设置（多卡包混编）
    $("packGrid").addEventListener("click", (e) => {
      const b = e.target.closest("[data-pack]");
      if (!b || !state.view || state.view.hostId !== state.myId || state.view.phase !== "lobby") return;
      const cur = selectedThemePackIds(state.view.settings).slice();
      const id = b.dataset.pack;
      const idx = cur.indexOf(id);
      if (idx >= 0) {
        if (cur.length <= 1) { toast("至少保留 1 个主题卡包；想全包混玩可点上方「全选大乱斗」"); return; }
        cur.splice(idx, 1);
      } else {
        cur.push(id);
      }
      Sound.click();
      send({ type: "lobby-settings", packIds: cur });
    });
    if ($("packTools")) {
      $("packTools").addEventListener("click", (e) => {
        const b = e.target.closest("[data-pack-action]");
        if (!b || !state.view || state.view.hostId !== state.myId || state.view.phase !== "lobby") return;
        if (b.dataset.packAction === "all") {
          Sound.click();
          send({ type: "lobby-settings", packIds: PACKS.filter((p) => !p.mixed).map((p) => p.id) });
        }
      });
    }
    $("seatsLayer").addEventListener("click", (e) => {
      const cap = e.target.closest("[data-focus-player]");
      if (cap) {
        state.focusPlayerId = Number(cap.dataset.focusPlayer);
        state.focusManualSeq = state.view ? state.view.askSeq : 0;
        Sound.click();
        renderSeats();
      }
    });
    $("roundsPicker").addEventListener("click", (e) => {
      const b = e.target.closest("button[data-value]");
      if (!b || !state.view || state.view.hostId !== state.myId) return;
      send({ type: "lobby-settings", totalRounds: Number(b.dataset.value) });
    });
    $("clockPicker").addEventListener("click", (e) => {
      const b = e.target.closest("button[data-value]");
      if (!b || !state.view || state.view.hostId !== state.myId) return;
      send({ type: "lobby-settings", askSeconds: Number(b.dataset.value) });
    });
    $("startGameBtn").addEventListener("click", () => { Sound.unlock(); send({ type: "start-game" }); });
    $("lobbyPlayersGrid").addEventListener("click", (e) => {
      const k = e.target.closest("[data-kick]");
      if (k) send({ type: "kick", playerId: Number(k.dataset.kick) });
    });

    // 牌架点击、拖拽连翻、竞猜
    const rackEl = $("cardRack");
    let painting = false, paintTarget = true, painted = new Set(), suppressClickUntil = 0, lastFlipSound = 0;
    rackEl.addEventListener("pointerdown", (e) => {
      if (state.rackMode === "guess") return;
      const cardEl = e.target.closest(".rack-card");
      if (!cardEl || e.target.closest(".card-guess-btn") || e.button !== 0) return;
      if (!state.view || state.view.phase !== "playing") return;
      if (e.pointerType === "mouse" || e.pointerType === "pen") e.preventDefault();
      const id = cardEl.dataset.id;
      const willK = !state.knocked.has(id);
      if (willK) state.knocked.add(id); else state.knocked.delete(id);
      painting = true; paintTarget = willK; painted = new Set([id]);
      suppressClickUntil = Date.now() + 300;
      Sound.flip(); updateRackStates(); scheduleKnockSync();
    });
    rackEl.addEventListener("pointerover", (e) => {
      if (!painting || !(e.buttons & 1) || !state.view || state.view.phase !== "playing") return;
      const cardEl = e.target.closest(".rack-card");
      if (!cardEl) return;
      const id = cardEl.dataset.id;
      if (painted.has(id)) return;
      painted.add(id);
      if (paintTarget) state.knocked.add(id); else state.knocked.delete(id);
      if (Date.now() - lastFlipSound > 45) { Sound.flip(); lastFlipSound = Date.now(); }
      updateRackStates();
    });
    rackEl.addEventListener("pointermove", (e) => {
      if (!painting || state.rackMode === "guess" || !state.view || state.view.phase !== "playing") return;
      const hit = document.elementFromPoint(e.clientX, e.clientY);
      const cardEl = hit ? hit.closest(".rack-card") : null;
      if (!cardEl || !rackEl.contains(cardEl)) return;
      const id = cardEl.dataset.id;
      if (painted.has(id)) return;
      painted.add(id);
      if (paintTarget) state.knocked.add(id); else state.knocked.delete(id);
      if (Date.now() - lastFlipSound > 45) { Sound.flip(); lastFlipSound = Date.now(); }
      updateRackStates();
    });
    window.addEventListener("pointerup", () => { if (painting) { painting = false; scheduleKnockSync(); } });
    window.addEventListener("pointercancel", () => { if (painting) { painting = false; scheduleKnockSync(); } });
    rackEl.addEventListener("click", (e) => {
      const cardEl = e.target.closest(".rack-card");
      if (!cardEl || Date.now() < suppressClickUntil) return;
      if (!state.view || state.view.phase !== "playing") { toast("对局开始后才能操作牌架"); return; }
      const id = cardEl.dataset.id;
      if (state.rackMode === "guess") {
        if (state.knocked.has(id)) { toast(`「${(state.view.me.rack.find((c) => String(c.id) === String(id)) || {}).name || ""}」已被你翻倒排除啦，请选一张立着的牌`); return; }
        Sound.click();
        requestGuess(id);
        return;
      }
      if (state.knocked.has(id)) state.knocked.delete(id); else state.knocked.add(id);
      Sound.flip(); updateRackStates(); scheduleKnockSync();
    });
    $("rackModeSwitch").addEventListener("click", (e) => {
      const b = e.target.closest("button[data-mode]");
      if (!b) return;
      state.rackMode = b.dataset.mode;
      Sound.click();
      if (state.rackMode === "guess" && state.view && state.view.phase === "playing" && state.view.me.status === "playing") {
        toast("已切到猜题模式：点一张立着的牌，确认后提交秘密答案");
      }
      updateRackStates();
    });
    $("seatsLayer").addEventListener("click", (e) => {
      if (e.target.closest("[data-copy-invite]")) copyInvite();
    });
    $("standAllBtn").addEventListener("click", () => {
      if (!state.view || state.view.phase !== "playing") { toast("开局后才能整理牌架"); return; }
      state.knocked.clear(); Sound.flip(); updateRackStates(); scheduleKnockSync();
      toast("已把牌架上所有牌重新立起来");
    });

    // 右侧回合操作区
    $("turnContent").addEventListener("click", (e) => {
      if (e.target.closest("#beginAskBtn")) { send({ type: "begin-ask" }); return; }
      if (e.target.closest("#endTurnBtn")) { Sound.click(); send({ type: "end-turn" }); return; }
      const ansBtn = e.target.closest("[data-ans]");
      if (ansBtn && !ansBtn.disabled) {
        const val = ansBtn.dataset.ans;
        send({ type: "answer", value: val });
        if (val === "yes") Sound.yes(); else if (val === "no") Sound.no(); else Sound.click();
      }
    });

    $("cancelGuessBtn").addEventListener("click", () => { $("confirmGuessOverlay").classList.add("hidden-modal"); state.pendingGuessId = null; });
    $("confirmGuessOverlay").addEventListener("click", (e) => { if (e.target === $("confirmGuessOverlay")) $("cancelGuessBtn").click(); });
    $("confirmGuessBtn").addEventListener("click", () => {
      const id = state.pendingGuessId;
      state.pendingGuessId = null;
      $("confirmGuessOverlay").classList.add("hidden-modal");
      if (id != null) send({ type: "guess", cardId: String(id) });
    });
    $("showContinueBtn").addEventListener("click", closeGuessOverlay);

    $("nextRoundBtn").addEventListener("click", () => send({ type: "next-round" }));
    $("summaryBackLobbyBtn").addEventListener("click", () => send({ type: "back-lobby" }));
    $("backLobbyBtn").addEventListener("click", () => send({ type: "back-lobby" }));
    $("playAgainBtn").addEventListener("click", () => send({ type: "start-game" }));

    $("soundBtn").addEventListener("click", () => {
      state.soundOn = !state.soundOn;
      if (!state.soundOn) { Sound.drumStop(); Sound.stopMusic(); updateMusicLabel(); }
      $("soundBtn").textContent = state.soundOn ? "音" : "静";
      if (state.soundOn) Sound.click();
      toast(state.soundOn ? "音效已开启" : "已静音");
    });

    $("rulesBtn").addEventListener("click", openRules);
    $("entryRulesBtn").addEventListener("click", openRules);
    $("lobbyRulesBtn").addEventListener("click", openRules);
    $("closeRulesBtn").addEventListener("click", closeRules);
    $("rulesGotItBtn").addEventListener("click", closeRules);
    $("rulesOverlay").addEventListener("click", (e) => { if (e.target === $("rulesOverlay")) closeRules(); });

    document.querySelectorAll("[data-toy]").forEach((b) => b.addEventListener("click", () => sendToy(b.dataset.toy)));
    $("popcornProp").addEventListener("click", () => sendToy("popcorn"));
    $("paperProp").addEventListener("click", () => sendToy("paper"));
    $("recordProp").addEventListener("click", () => sendToy("music"));
    $("catProp").addEventListener("click", () => sendToy("cat"));

    window.addEventListener("keydown", (e) => {
      if (e.target.tagName === "INPUT") return;
      if (e.key === "Escape") { closeRules(); $("confirmGuessOverlay").classList.add("hidden-modal"); return; }
      if (!state.view || state.view.phase !== "playing") return;
      const rulesOpen = !$("rulesOverlay").classList.contains("hidden-modal");
      if (rulesOpen || state.guessInProgress) return;
      if (e.key === "Enter" && state.view.currentTurn === state.myId && state.view.askPhase === "wait") send({ type: "begin-ask" });
      if (state.view.askPhase === "asking" && state.view.currentTurn !== state.myId) {
        if (e.key === "1") { send({ type: "answer", value: "yes" }); Sound.yes(); }
        if (e.key === "2") { send({ type: "answer", value: "no" }); Sound.no(); }
        if (e.key === "3") { send({ type: "answer", value: "unsure" }); Sound.click(); }
      }
    });

    window.addEventListener("resize", () => renderSeats());
    setInterval(tick, 150);

    // 手机切后台回来或亮屏时立即检查连接；在线时每 15 秒发应用层 ping 保活
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState !== "visible") return;
      if (state.ws && state.ws.readyState === WebSocket.OPEN) {
        try { state.ws.send(JSON.stringify({ type: "ping" })); } catch (_) {}
      } else {
        clearTimeout(state.reconnectTimer);
        state.reconnectTimer = null;
        state.wsReady = false;
        connectWs();
      }
    });
    window.addEventListener("online", () => {
      if (!state.ws || state.ws.readyState !== WebSocket.OPEN) {
        clearTimeout(state.reconnectTimer); state.reconnectTimer = null; connectWs();
      }
    });
    setInterval(() => {
      if (state.ws && state.ws.readyState === WebSocket.OPEN) {
        try { state.ws.send(JSON.stringify({ type: "ping" })); } catch (_) {}
      }
    }, 15000);
  }

  function requestGuess(cardId) {
    const v = state.view;
    if (!v || v.phase !== "playing") return;
    if (v.me.status !== "playing") { toast("本轮你已猜中或已爆开，不能再提交猜测啦"); return; }
    if (v.guessingPlayerId != null) { toast("正在揭晓别的猜测，稍等一下！"); return; }
    const card = v.me.rack.find((c) => String(c.id) === String(cardId));
    if (!card) return;
    state.pendingGuessId = card.id;
    $("confirmGuessText").innerHTML = `你准备猜自己额头上的牌是：<br /><div class="confirm-card-preview"><span>${window.renderCardArt(card)}</span><strong>${esc(card.name)}</strong></div>`;
    $("confirmGuessOverlay").classList.remove("hidden-modal");
  }

  /* ---------------- 启动 ---------------- */
  function init() {
    initDecorations();
    bindEvents();
    // 未进房间时的示例牌架，让背景有氛围
    const sample = PACKS[0].cards.slice(0, 24);
    $("cardRack").innerHTML = sample.map((c) => `<div class="rack-card" style="${hueStyle(c)};pointer-events:none"><span class="card-strip"></span><span class="card-icon-wrap"><span class="card-art">${window.renderCardArt(c)}</span></span><span class="card-name">${esc(c.name)}</span></div>`).join("");
    builtRackKey = "__sample__";
    renderSeats();
    renderBanner();
    renderScoreStrip();
    connectWs();
    renderTurnPanel();
    fetch("/api/info").then((r) => r.json()).then((d) => {
      state.lanUrls = d.lanUrls || [];
      const localHost = location.hostname === "localhost" || location.hostname === "127.0.0.1" || /^192\.168\.|^10\.|^172\.(1[6-9]|2\d|3[01])\./.test(location.hostname);
      if (localHost && state.lanUrls.length) {
        $("lanTip").textContent = `局域网地址：${state.lanUrls.join("  ·  ")}（同一 Wi-Fi 下可直接打开）`;
      } else {
        $("lanTip").textContent = "公网房间已就绪：把本页网址或房号发给 TA，两部手机就能一起玩";
      }
    }).catch(() => {});
  }

  window.__GAME__ = { get state() { return state; }, send };
  init();
})();
