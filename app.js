"use strict";

/* ---------- helpers ---------- */
const $ = (s, root = document) => root.querySelector(s);
const el = (tag, props = {}, ...kids) => {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids.filter(k => k != null));
  return n;
};
const heart = (cls = "") => {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("viewBox", "0 0 32 30");
  s.setAttribute("class", "h " + cls);
  s.setAttribute("aria-hidden", "true");
  const u = document.createElementNS("http://www.w3.org/2000/svg", "use");
  u.setAttribute("href", "#heart");
  s.append(u);
  return s;
};
const uid = () => Math.random().toString(36).slice(2, 10);
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const signed = n => (n >= 0 ? "+" : "−") + Math.abs(n);
const MIN = 2, MAX = 20, LIMIT = 99999;
const clamp = n => Math.max(-LIMIT, Math.min(LIMIT, n));

/* ---------- motion ---------- */
const calmQuery = matchMedia("(prefers-reduced-motion: reduce)");
const calm = () => calmQuery.matches;
const OUT = "cubic-bezier(.2,.8,.2,1)";
const IN = "cubic-bezier(.5,0,.9,.4)";
const SPRING = window.CSS && CSS.supports("transition-timing-function", "linear(0, 1)")
  ? "linear(0, .009, .035 2.1%, .141 4.4%, .723 12.9%, .938 16.7%, 1.017 19.4%, 1.067, 1.099 24.3%, 1.108 26%, 1.1 30.1%, 1.049 37.3%, 1.013 43.7%, .995 51.3%, .989 58.3%, 1.001 78%, 1)"
  : "cubic-bezier(.3,1.5,.5,1)";

function anim(node, frames, opts) {
  if (calm()) return Promise.resolve();
  return node.animate(frames, { fill: "backwards", easing: OUT, ...opts }).finished.catch(() => {});
}
const bump = (node, s = 1.18) =>
  anim(node, [{ transform: `scale(${s})` }, { transform: "scale(1)" }], { duration: 450, easing: SPRING });
const shake = node =>
  anim(node, [0, -7, 6, -4, 2, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: 340, easing: "ease-out" });
const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch {} };

function countUp(node, from, to, duration, alive) {
  if (calm() || from === to) { node.textContent = to; return; }
  const t0 = performance.now();
  (function tick(now) {
    if (!alive()) return;
    const t = Math.min(1, Math.max(0, (now - t0) / duration));
    node.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - t, 3)));
    if (t < 1) requestAnimationFrame(tick);
  })(t0);
}

/* Heart particles on a full-screen canvas */
const fx = (() => {
  const c = $("#fx"), g = c.getContext("2d");
  const shape = new Path2D("M16 30C6 21 0 15.5 0 8.7 0 3.7 3.7 0 8.300 0 11.600 0 14.600 1.900 16 5c1.400-3.100 4.400-5 7.700-5C28.300 0 32 3.700 32 8.700 32 15.500 26 21 16 30z");
  const colours = ["#ffffff", "#ffc531", "#ff8fa0"];
  let bits = [], running = false, last = 0;
  const add = b => bits.push({
    s: .3 + Math.random() * .5, r: Math.random() * 6, vr: (Math.random() - .5) * 6,
    c: colours[Math.random() * colours.length | 0], age: 0, sway: Math.random() * 6, ...b
  });
  function frame(now) {
    const dt = Math.min(.04, (now - last) / 1000), dpr = devicePixelRatio || 1;
    last = now;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, c.width, c.height);
    bits = bits.filter(b => b.age < b.life && b.y < innerHeight + 40);
    for (const b of bits) {
      b.age += dt;
      if (b.age < 0) continue;
      b.vy += b.g * dt;
      b.x += (b.vx + (b.rain ? Math.sin(b.age * 2 + b.sway) * 40 : 0)) * dt;
      b.y += b.vy * dt;
      b.r += b.vr * dt;
      g.setTransform(dpr, 0, 0, dpr, b.x * dpr, b.y * dpr);
      g.rotate(b.r);
      g.scale(b.s, b.s);
      g.globalAlpha = Math.min(1, (b.life - b.age) * 2.5);
      g.fillStyle = b.c;
      g.translate(-16, -15);
      g.fill(shape);
    }
    g.globalAlpha = 1;
    if (bits.length) requestAnimationFrame(frame);
    else { running = false; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); }
  }
  function go() {
    if (running) return;
    const dpr = devicePixelRatio || 1;
    c.width = innerWidth * dpr; c.height = innerHeight * dpr;
    running = true; last = performance.now();
    requestAnimationFrame(frame);
  }
  addEventListener("resize", () => {
    const dpr = devicePixelRatio || 1;
    c.width = innerWidth * dpr; c.height = innerHeight * dpr;
  });
  return {
    burst(node, n = 16) {
      if (calm()) return;
      const r = node.getBoundingClientRect();
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, v = 120 + Math.random() * 260;
        add({ x: r.left + r.width / 2, y: r.top + r.height / 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 160, g: 700, life: .7 + Math.random() * .5 });
      }
      go();
    },
    rain(n = 110) {
      if (calm()) return;
      for (let i = 0; i < n; i++)
        add({ x: Math.random() * innerWidth, y: -30, vx: 0, vy: 130 + Math.random() * 170, g: 30, life: 9, age: -Math.random() * 2.8, rain: true, s: .3 + Math.random() * .75 });
      go();
    },
    clear() { bits = []; }
  };
})();

/* ---------- game data ----------
   { id, players:[{id,name,start}], rounds:[[n|null,...]], offset, ended, draft:[string] }
   The lowest total wins.
   Each round lines up with players by position. null = was not in that round. */
const KEY = "badam7.game", SEEN = "badam7.preloaded";
let G = null;          // the game on this device
let incoming = null;   // a game preloaded from the site or a link

function normalize(raw) {
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.players)) return null;
  const num = v => (v === null || v === "" || !Number.isFinite(Number(v)) ? null : clamp(Math.round(Number(v))));
  const players = raw.players.slice(0, MAX).map((p, i) => {
    const o = typeof p === "string" ? { name: p } : p || {};
    return {
      id: uid(),
      name: String(o.name ?? "").trim().slice(0, 24) || `Player ${i + 1}`,
      start: num(o.start ?? o.points ?? 0) ?? 0
    };
  });
  if (players.length < MIN) return null;
  const rounds = (Array.isArray(raw.rounds) ? raw.rounds : [])
    .filter(Array.isArray)
    .map(r => players.map((_, i) => num(r[i] ?? null)));
  const offset = Number.isInteger(raw.offset) ? raw.offset
    : Number.isInteger(raw.round) ? raw.round - 1 - rounds.length : 0;
  return {
    id: String(raw.id || uid()).slice(0, 40), players, rounds,
    offset: Math.max(0, Math.min(9999, offset)),
    ended: raw.ended === true,
    draft: players.map((_, i) => (Array.isArray(raw.draft) ? cleanExpr(raw.draft[i]) : ""))
  };
}
const pack = (g, withDraft) => ({
  id: g.id, players: g.players.map(({ name, start }) => ({ name, start })), rounds: g.rounds,
  offset: g.offset, ended: g.ended, ...(withDraft ? { draft: g.draft } : {})
});
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(pack(G, true))); } catch {}
}
function load() {
  try { return normalize(JSON.parse(localStorage.getItem(KEY))); } catch { return null; }
}
function encodeGame(g) {
  let s = "";
  for (const b of new TextEncoder().encode(JSON.stringify(pack(g)))) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function decodeGame(code) {
  try {
    const s = atob(code.replace(/-/g, "+").replace(/_/g, "/"));
    return normalize(JSON.parse(new TextDecoder().decode(Uint8Array.from(s, c => c.charCodeAt(0)))));
  } catch { return null; }
}

const totalsOf = g => g.players.map((p, i) => g.rounds.reduce((t, r) => t + (r[i] ?? 0), p.start));
function standings(g) {
  const totals = totalsOf(g);
  const list = g.players.map((p, i) => ({ p, i, total: totals[i] })).sort((a, b) => a.total - b.total || a.i - b.i);
  list.forEach((s, k) => { s.rank = k && list[k - 1].total === s.total ? list[k - 1].rank : k + 1; });
  const level = list[0].total === list[list.length - 1].total;
  list.forEach(s => { s.lead = !level && s.rank === 1; });
  return list;
}
function bestOf(g, round) {
  const v = round.filter(x => x !== null);
  if (!v.length || Math.min(...v) === Math.max(...v)) return null;
  return Math.min(...v);
}
const nextRound = g => g.offset + g.rounds.length + 1;
const names = list => list.length < 2 ? list.join("") : list.slice(0, -1).join(", ") + " and " + list[list.length - 1];

const cleanExpr = v => String(v ?? "").replace(/−/g, "-").replace(/[^\d+-]/g, "").slice(0, 40);
const evalExpr = v => {
  const m = cleanExpr(v).match(/[+-]?\d+/g);
  return m ? clamp(m.reduce((t, x) => t + clamp(Number(x)), 0)) : null;
};

/* ---------- screens ---------- */
let current = "home";
function show(name) {
  hideToast();
  fx.clear();
  for (const s of document.querySelectorAll(".screen")) s.hidden = s.id !== name;
  const changed = current !== name;
  current = name;
  scrollTo(0, 0);
  if (changed) anim($("#" + name), [{ opacity: 0, transform: "translateY(26px)" }, { opacity: 1, transform: "none" }], { duration: 380 });
}
document.addEventListener("click", e => {
  const go = e.target.closest("[data-go]");
  if (go) { renderHome(); show(go.dataset.go); dealFan(); }
  const close = e.target.closest("[data-close]");
  if (close) closeDialog(close.closest("dialog"));
});

/* ---------- dialogs ---------- */
function openDialog(d) {
  hideToast();
  d.classList.remove("closing");
  d.showModal();
  const sheet = d.classList.contains("sheet");
  anim(d, sheet
    ? [{ transform: "translateY(100%)" }, { transform: "none" }]
    : [{ transform: "scale(.8) rotate(-3deg)", opacity: 0 }, { transform: "none", opacity: 1 }],
    { duration: sheet ? 420 : 520, easing: sheet ? OUT : SPRING });
}
async function closeDialog(d) {
  if (!d.open || d.classList.contains("closing")) return;
  d.classList.add("closing");
  await anim(d, [{ transform: "none", opacity: 1 }, d.classList.contains("sheet") ? { transform: "translateY(100%)", opacity: 1 } : { transform: "scale(.92)", opacity: 0 }],
    { duration: 200, easing: IN, fill: "both" });
  d.close();
  d.classList.remove("closing");
  d.getAnimations().forEach(a => a.cancel());
}
for (const d of document.querySelectorAll("dialog")) {
  d.addEventListener("cancel", e => { e.preventDefault(); closeDialog(d); });
  d.addEventListener("pointerdown", e => {
    if (e.target !== d) return;
    const r = d.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closeDialog(d);
  });
}
function ask(title, body, yes) {
  const d = $("#ask");
  $("#ask-title").textContent = title;
  $("#ask-body").textContent = body;
  $("#ask-yes").textContent = yes;
  return new Promise(resolve => {
    let answer = false;
    $("#ask-yes").onclick = () => { answer = true; closeDialog(d); };
    $("#ask-no").onclick = () => closeDialog(d);
    d.addEventListener("close", () => resolve(answer), { once: true });
    openDialog(d);
  });
}
let toastTimer;
function toast(text, undo) {
  const t = $("#toast");
  clearTimeout(toastTimer);
  $("span", t).textContent = text;
  $("button", t).hidden = !undo;
  $("button", t).onclick = () => { hideToast(); undo(); };
  t.hidden = false;
  anim(t, [{ transform: "translate(-50%, 40px)", opacity: 0 }, { transform: "translate(-50%, 0)", opacity: 1 }], { duration: 500, easing: SPRING });
  toastTimer = setTimeout(hideToast, undo ? 10000 : 3500);
}
function hideToast() { clearTimeout(toastTimer); $("#toast").hidden = true; }

/* ---------- home ---------- */
function playingCard(n, cls) {
  const L = 32, R = 68, C = 50;
  const pips = [[L, 21], [R, 21], [L, 50], [R, 50], [L, 79], [R, 79]];
  if (n >= 7) pips.push([C, 35.5]);
  if (n >= 8) pips.push([C, 64.5]);
  const idx = b => el("div", { className: "idx" + (b ? " b" : "") }, String(n), heart());
  const card = el("div", { className: "pcard " + cls }, idx(), idx(true));
  for (const [x, y] of pips) {
    const h = heart("pip" + (y > 50 ? " inv" : ""));
    h.style.left = x + "%"; h.style.top = y + "%";
    card.append(h);
  }
  return card;
}
function dealFan() {
  const [l, r, m] = $("#fan").children;
  anim(m, [{ transform: "translateY(-70vh) rotate(-40deg)" }, { transform: "none" }], { duration: 620 });
  for (const c of [l, r])
    anim(c, [{ transform: "none", opacity: 0 }, { opacity: 1, offset: .05 }, { transform: getComputedStyle(c).transform, opacity: 1 }], { duration: 800, delay: 480, easing: SPRING });
  [...m.querySelectorAll(".pip")].forEach((p, i) => {
    const turn = p.classList.contains("inv") ? "rotate(180deg) " : "";
    anim(p, [{ transform: turn + "scale(0)" }, { transform: turn + "scale(1)" }], { duration: 600, delay: 380 + i * 55, easing: SPRING });
  });
  [...$("#home-actions").children].forEach((n, i) =>
    anim(n, [{ opacity: 0, transform: "translateY(24px)" }, { opacity: 1, transform: "none" }], { duration: 420, delay: 420 + i * 80 }));
}
function savedCard(title, g, button, primary, onClick) {
  const top = standings(g), lead = top.filter(s => s.lead).map(s => s.p.name);
  const state = g.ended ? "Finished" : `Round ${nextRound(g)}`;
  return el("div", { className: "saved" },
    el("h3", { textContent: title }),
    el("p", { textContent: `${state}, ${plural(g.players.length, "player")}. ${lead.length ? `${names(lead)} ${g.ended ? "won" : lead.length > 1 ? "lead" : "leads"} with ${top[0].total}.` : "All level."}` }),
    el("button", { className: "btn wide " + (primary ? "primary" : "outline"), textContent: button, onclick: onClick }));
}
function renderHome() {
  const box = $("#home-actions");
  box.replaceChildren();
  if (G) box.append(savedCard("Your game", G, G.ended ? "See result" : "Continue", true, openGame));
  if (incoming) box.append(savedCard(incoming.fromSite ? "Newer saved game" : "Shared game", incoming, "Load these points", !G, async () => {
    if (!(await mayReplace())) return;
    if (incoming.fromSite) markSeen();
    const g = incoming;
    incoming = null;
    adopt(g);
  }));
  box.append(
    el("button", { className: "btn wide " + (G || incoming ? "" : "primary"), textContent: "Start a new game", onclick: openSetup }),
    el("button", { className: "btn quiet", textContent: "Load a game file", onclick: () => $("#file").click() }));
}
const mayReplace = () => !G || G.ended ? Promise.resolve(true)
  : ask("Replace your game?", `Your game at round ${nextRound(G)} will be cleared from this device.`, "Replace game");
function adopt(g) {
  G = normalize(pack(g));
  save();
  if (location.hash) history.replaceState(null, "", location.pathname + location.search);
  openGame();
}
function openGame() {
  if (G.ended) return showFinal();
  show("game");
  renderGame();
  dealBoard();
}
$("#file").addEventListener("change", async e => {
  const f = e.target.files[0];
  e.target.value = "";
  if (!f) return;
  let g = null;
  try {
    const t = await f.text();
    g = normalize(JSON.parse(t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1)));
  } catch {}
  if (!g) return toast("That file isn't a saved game. Use one made with Save game file.");
  if (await mayReplace()) adopt(g);
});

/* ---------- player editor (setup and mid-game) ---------- */
function makeEditor(box, onChange) {
  const rows = () => [...box.children].filter(r => !r.leaving);
  function refresh() {
    rows().forEach((r, i) => {
      $(".n", r).textContent = i + 1;
      $(".name", r).placeholder = `Player ${i + 1}`;
      $(".name", r).setAttribute("aria-label", `Player ${i + 1} name`);
      $(".pts", r).setAttribute("aria-label", `Player ${i + 1} starting points`);
      $(".x", r).setAttribute("aria-label", `Remove player ${i + 1}`);
      $(".x", r).disabled = rows().length <= MIN;
    });
    onChange(rows().length);
  }
  function add(p = {}, { focus, quiet, delay = 0 } = {}) {
    if (rows().length >= MAX) return;
    const name = el("input", { className: "name", value: p.name || "", maxLength: 24, autocomplete: "off", enterKeyHint: "next" });
    const pts = el("input", { className: "pts", value: p.start || "", placeholder: "0", inputMode: "numeric", autocomplete: "off", maxLength: 6 });
    pts.addEventListener("input", () => { pts.value = pts.value.replace(/(?!^-)[^\d]/g, ""); });
    const x = el("button", { className: "x", type: "button", textContent: "×", onclick: () => remove(row) });
    const row = el("div", { className: "p-row" }, el("span", { className: "n" }), name, pts, x);
    row.src = p.src ?? null;
    row.addEventListener("keydown", e => {
      if (e.key !== "Enter" || e.target.tagName !== "INPUT") return;
      e.preventDefault();
      const next = rows()[rows().indexOf(row) + 1];
      next ? $(".name", next).focus() : name.value.trim() ? add({}, { focus: true }) : name.blur();
    });
    box.append(row);
    refresh();
    if (!quiet) {
      anim(row, [{ opacity: 0, transform: "translateY(-30px) rotate(-5deg) scale(1.05)" }, { opacity: 1, transform: "none" }], { duration: 560, delay, easing: SPRING });
      buzz(8);
    }
    if (focus) { name.focus(); row.scrollIntoView({ block: "nearest" }); }
  }
  async function remove(row = rows().at(-1)) {
    if (rows().length <= MIN || row.leaving) return;
    const kids = rows(), at = kids.indexOf(row);
    row.leaving = true;
    refresh();
    buzz(8);
    await anim(row, [{ transform: "none", opacity: 1 }, { transform: "translateX(70%) rotate(9deg)", opacity: 0 }], { duration: 220, easing: IN });
    const step = row.offsetHeight + 10;
    row.remove();
    for (const r of kids.slice(at + 1))
      anim(r, [{ transform: `translateY(${step}px)` }, { transform: "none" }], { duration: 420, easing: SPRING });
  }
  return {
    add, remove, rows,
    set(list) { box.replaceChildren(); list.forEach((p, i) => add(p, { delay: i * 60 })); },
    read: () => rows().map((r, i) => ({
      name: $(".name", r).value.trim() || `Player ${i + 1}`,
      start: clamp(parseInt($(".pts", r).value, 10) || 0), src: r.src
    }))
  };
}

const setup = makeEditor($("#setup-editor"), n => {
  const c = $("#count");
  if (c.textContent !== String(n)) { c.textContent = n; bump(c, 1.35); }
  $("#fewer").disabled = n <= MIN;
  $("#more").disabled = n >= MAX;
});
function openSetup() {
  show("setup");
  $("#mid-game").checked = false;
  $("#setup-editor").classList.remove("with-points");
  setup.set([{}, {}, {}, {}]);
}
$("#more").onclick = () => setup.add();
$("#fewer").onclick = () => setup.remove();
$("#mid-game").onchange = e => {
  const on = e.target.checked;
  $("#setup-editor").classList.toggle("with-points", on);
  if (on) setup.rows().forEach((r, i) => anim($(".pts", r), [{ opacity: 0, transform: "translateX(24px)" }, { opacity: 1, transform: "none" }], { duration: 450, delay: i * 45, easing: SPRING }));
};
$("#start").onclick = async () => {
  if (!(await mayReplace())) return;
  const mid = $("#mid-game").checked;
  G = normalize({
    players: setup.read().map(p => ({ name: p.name, start: mid ? p.start : 0 })),
    rounds: []
  });
  save();
  openGame();
};

/* ---------- scoreboard ---------- */
let run = 0;   // bumping this cancels any scoring animation still in flight
const rowEls = new Map();

function boardRow(p) {
  let li = rowEls.get(p.id);
  if (!li) {
    li = el("li", { className: "row" }, el("button", { type: "button" },
      el("span", { className: "rank" }, el("span"), heart()),
      el("span", { className: "who" }, el("b"), el("span")),
      el("span", { className: "total" })));
    $("button", li).onclick = () => openSheet(null, G.players.findIndex(x => x.id === p.id));
    rowEls.set(p.id, li);
  }
  return li;
}
const totalEl = li => $(".total", li);

function renderGame(from) {
  const token = ++run, alive = () => token === run;
  const board = $("#board"), list = standings(G), last = G.rounds.at(-1);
  board.querySelectorAll(".chip").forEach(c => c.remove());
  for (const [id, li] of rowEls) if (!G.players.some(p => p.id === id)) { li.remove(); rowEls.delete(id); }

  const settle = () => {
    const oldLead = new Set([...board.querySelectorAll(".lead")]);
    const before = new Map([...board.children].map(n => [n, n.getBoundingClientRect().top]));
    for (const s of list) {
      const li = boardRow(s.p);
      $(".rank span", li).textContent = s.rank;
      li.classList.toggle("lead", s.lead);
      board.append(li);
    }
    if (!from || calm()) return;
    board.querySelectorAll(".row").forEach(li => li.getAnimations().forEach(a => a instanceof CSSTransition || a.cancel()));
    for (const s of list) {
      const li = boardRow(s.p), dy = (before.get(li) ?? 0) - li.getBoundingClientRect().top;
      if (Math.abs(dy) < 1) continue;
      const up = dy > 0;
      li.style.zIndex = up ? 2 : 1;
      anim(li, [
        { transform: `translateY(${dy}px) scale(1)` },
        { transform: `translateY(${dy * .5}px) scale(${up ? 1.05 : .97}) rotate(${up ? -1.2 : .6}deg)`, offset: .35 },
        { transform: "none" }
      ], { duration: 700, easing: "cubic-bezier(.5,0,.2,1)" }).then(() => { li.style.zIndex = ""; });
    }
    const fresh = list.filter(s => s.lead && !oldLead.has(boardRow(s.p)));
    if (fresh.length) setTimeout(() => {
      if (alive() && current === "game") fresh.forEach(s => { fx.burst($(".rank", boardRow(s.p)), 20); bump(totalEl(boardRow(s.p)), 1.3); });
    }, 560);
  };

  // Text that changes straight away
  for (const s of list) {
    const li = boardRow(s.p), d = last ? last[s.i] : null;
    $(".who b", li).textContent = s.p.name;
    $(".who > span", li).textContent = d == null ? (s.p.start ? `Started on ${s.p.start}` : "No rounds yet")
      : d === bestOf(G, last) ? `Won last round, ${signed(d)}` : `Last round ${signed(d)}`;
  }
  const no = $("#round-no"), n = nextRound(G);
  if (no.textContent !== String(n)) {
    no.textContent = n;
    if (from) anim(no, [{ transform: "translateY(-60%) rotate(-14deg)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 650, easing: SPRING });
  }
  const leads = list.filter(s => s.lead);
  const behind = list.find(s => s.rank > 1);
  $("#round-note").textContent = leads.length
    ? `${names(leads.map(s => s.p.name))} ${leads.length > 1 ? "lead" : "leads"} by ${Math.abs(behind.total - leads[0].total)}`
    : "All level. Lowest total wins.";
  $("#open-sheet").textContent = `${G.draft.some(Boolean) ? "Finish" : "Score"} round ${n}`;
  $("#end-game").disabled = !leads.length && !G.rounds.length;
  renderPad(from);

  if (!from || calm()) {
    for (const s of list) totalEl(boardRow(s.p)).textContent = s.total;
    settle();
    return;
  }
  // Points land on each player from the top, totals roll, then cards change places
  [...board.children].forEach((li, k) => {
    const s = list.find(x => boardRow(x.p) === li);
    const old = from.get(s.p.id) ?? s.total, delta = s.total - old;
    totalEl(li).textContent = old;
    setTimeout(() => {
      if (!alive()) return;
      const chip = el("span", { className: "chip", textContent: signed(delta), ariaHidden: "true" });
      li.append(chip);
      anim(chip, [
        { transform: "translate(0,-140%) scale(.4) rotate(12deg)", opacity: 0 },
        { transform: "translate(0,-50%) scale(1.15) rotate(-4deg)", opacity: 1, offset: .35 },
        { transform: "translate(0,-50%) scale(1)", opacity: 1, offset: .7 },
        { transform: "translate(0,-50%) scale(.3)", opacity: 0 }
      ], { duration: 720 }).then(() => chip.remove());
      setTimeout(() => {
        if (!alive()) return;
        countUp(totalEl(li), old, s.total, 520, alive);
        bump(totalEl(li), 1.2);
        buzz(6);
      }, 480);
    }, k * 90);
  });
  setTimeout(() => alive() && settle(), 1080 + list.length * 90);
}
function dealBoard() {
  [...$("#board").children].forEach((li, i) =>
    anim(li, [{ transform: "translateY(-50px) rotate(-6deg)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 620, delay: 80 + i * 75, easing: SPRING }));
  anim($("#pad"), [{ transform: "translateY(40px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 500, delay: 200 + G.players.length * 75 });
}
const snapshot = () => new Map(totalsOf(G).map((t, i) => [G.players[i].id, t]));

function renderPad(animate) {
  const box = $("#pad-scroll");
  if (!G.rounds.length && !G.players.some(p => p.start)) {
    box.replaceChildren(el("p", { textContent: "Each round you score is written here. Tap a round to fix it." }));
    box.dataset.n = 0;
    return;
  }
  const head = el("tr", {}, el("th", { scope: "col", textContent: "Round" }), ...G.players.map(p => el("th", { scope: "col", textContent: p.name })));
  const body = el("tbody");
  G.rounds.forEach((r, k) => {
    const best = bestOf(G, r), no = G.offset + k + 1;
    const edit = el("button", { className: "edit-round", textContent: no, onclick: () => openSheet(k) });
    edit.setAttribute("aria-label", `Edit round ${no}`);
    body.prepend(el("tr", {}, el("th", { scope: "row" }, edit), ...r.map(v => {
      const win = v !== null && v === best;
      return el("td", { className: win ? "best" : "" }, win ? heart() : null, v === null ? "–" : String(v).replace("-", "−"));
    })));
  });
  if (G.players.some(p => p.start))
    body.append(el("tr", {}, el("th", { scope: "row" }, el("span", { textContent: "Start" })), ...G.players.map(p => el("td", { textContent: String(p.start).replace("-", "−") }))));
  box.replaceChildren(el("table", {}, el("thead", {}, head), body));
  const added = G.rounds.length > Number(box.dataset.n || 0);
  box.dataset.n = G.rounds.length;
  if (animate && added)
    [...body.firstChild.children].forEach((c, i) => anim(c, [{ opacity: 0, transform: "translateY(-14px) scale(1.3)" }, { opacity: 1, transform: "none" }], { duration: 480, delay: 500 + i * 90, easing: SPRING }));
}

/* ---------- round entry ---------- */
let editing = null;    // index of the round being fixed, or null for a new round
let active = null;
const entryInputs = () => [...$("#entries").querySelectorAll("input")];

function openSheet(index = null, focusAt = -1) {
  editing = index;
  const isNew = index === null, no = isNew ? nextRound(G) : G.offset + index + 1;
  const values = isNew ? G.draft : G.rounds[index].map(v => (v === null ? "" : String(v)));
  const base = totalsOf(G).map((t, i) => t - (isNew ? 0 : G.rounds[index][i] ?? 0));
  $("#sheet-title").textContent = isNew ? `Round ${no}` : `Fix round ${no}`;
  $("#commit").textContent = isNew ? `End round ${no}` : "Save changes";
  $("#delete-round").hidden = isNew;
  $("#entries").replaceChildren(...G.players.map((p, i) => {
    const input = el("input", { value: values[i] || "", placeholder: "0", inputMode: "none", autocomplete: "off", enterKeyHint: "next" });
    const sum = el("span");
    input.setAttribute("aria-label", `Points for ${p.name}`);
    input.preview = pop => {
      const v = evalExpr(input.value), text = v === null ? `On ${base[i]}` : `${base[i]} → ${base[i] + v}`;
      if (sum.textContent !== text) { sum.textContent = text; if (pop) bump(sum, 1.12); }
    };
    input.preview();
    input.addEventListener("focus", () => {
      active = input;
      input.setSelectionRange(input.value.length, input.value.length);
      input.closest(".entry").scrollIntoView({ block: "nearest", behavior: calm() ? "auto" : "smooth" });
    });
    input.addEventListener("input", () => {
      const c = cleanExpr(input.value);
      if (c !== input.value) { input.value = c; shake(input); }
      changed(input);
    });
    input.addEventListener("keydown", e => {
      if (e.key === "Enter") { e.preventDefault(); step(1); }
      if (e.key === "ArrowDown") { e.preventDefault(); step(1); }
      if (e.key === "ArrowUp") { e.preventDefault(); step(-1); }
    });
    return el("label", { className: "entry" }, el("span", { className: "who" }, el("b", { textContent: p.name }), sum), input);
  }));
  updateBlank();
  openDialog($("#sheet"));
  const inputs = entryInputs();
  const blank = inputs.findIndex(i => !i.value);
  inputs[focusAt >= 0 ? focusAt : blank >= 0 ? blank : 0].focus();
  inputs.forEach((n, i) => anim(n.closest(".entry"), [{ opacity: 0, transform: "translateY(22px)" }, { opacity: 1, transform: "none" }], { duration: 380, delay: 90 + i * 40 }));
}
function changed(input) {
  input.preview(true);
  if (editing === null) { G.draft = entryInputs().map(i => i.value); save(); }
  updateBlank();
}
function updateBlank() {
  const values = entryInputs().map(i => evalExpr(i.value));
  const blank = G.players.filter((p, i) => values[i] === null && !(editing !== null && G.rounds[editing][i] === null)).map(p => p.name);
  const none = values.every(v => v === null);
  $("#commit").disabled = none;
  $("#blank-note").textContent = none ? "Enter points for at least one player."
    : blank.length > 3 ? `${blank.length} blank players will get 0.`
    : blank.length ? `${names(blank)} will get 0.` : "";
}
function step(dir) {
  const list = entryInputs(), next = list[list.indexOf(active) + dir];
  if (next) next.focus();
  else if (dir > 0) { $("#commit").focus(); bump($("#commit"), 1.05); }
}
function pressKey(k) {
  if (!active || !active.isConnected) active = entryInputs()[0];
  if (k === "next") return step(1);
  active.value = k === "del" ? active.value.slice(0, -1) : cleanExpr(active.value + k);
  buzz(6);
  bump(active, 1.05);
  changed(active);
}
for (const [k, label, cls, aria] of [
  ["7", "7"], ["8", "8"], ["9", "9"], ["del", "⌫", "op", "Delete last digit"],
  ["4", "4"], ["5", "5"], ["6", "6"], ["+", "+", "op", "Plus"],
  ["1", "1"], ["2", "2"], ["3", "3"], ["-", "−", "op", "Minus"],
  ["0", "0", "w2"], ["next", "Next player", "op w2 next"]
]) {
  const b = el("button", { type: "button", textContent: label, className: cls || "" });
  if (aria) b.setAttribute("aria-label", aria);
  b.addEventListener("pointerdown", e => e.preventDefault());  // keep focus in the field
  b.addEventListener("mousedown", e => e.preventDefault());
  b.addEventListener("click", () => pressKey(k));
  $("#keypad").append(b);
}
$("#open-sheet").onclick = () => openSheet();
$("#commit").onclick = async () => {
  if ($("#sheet").classList.contains("closing")) return;
  const from = snapshot(), index = editing;
  const values = entryInputs().map(i => evalExpr(i.value));
  const no = index === null ? nextRound(G) : G.offset + index + 1;
  let undo;
  if (index === null) {
    const draft = [...G.draft];
    G.rounds.push(values.map(v => v ?? 0));
    G.draft = G.players.map(() => "");
    undo = () => { const f = snapshot(); G.rounds.pop(); G.draft = draft; save(); renderGame(f); };
  } else {
    const old = G.rounds[index];
    G.rounds[index] = values.map((v, i) => v ?? (old[i] === null ? null : 0));
    undo = () => { const f = snapshot(); G.rounds[index] = old; save(); renderGame(f); };
  }
  save();
  buzz(18);
  await closeDialog($("#sheet"));
  scrollTo({ top: 0, behavior: calm() ? "auto" : "smooth" });
  renderGame(from);
  toast(index === null ? `Round ${no} scored` : `Round ${no} fixed`, undo);
};
$("#delete-round").onclick = async () => {
  if ($("#sheet").classList.contains("closing")) return;
  const from = snapshot(), index = editing, no = G.offset + index + 1;
  const [old] = G.rounds.splice(index, 1);
  save();
  await closeDialog($("#sheet"));
  renderGame(from);
  toast(`Round ${no} deleted`, () => { const f = snapshot(); G.rounds.splice(index, 0, old); save(); renderGame(f); });
};
$("#sheet").addEventListener("close", () => { if (G) $("#open-sheet").textContent = `${G.draft.some(Boolean) ? "Finish" : "Score"} round ${nextRound(G)}`; });

/* ---------- players mid-game ---------- */
const roster = makeEditor($("#players-editor"), n => { $("#players-add").disabled = n >= MAX; });
$("#open-players").onclick = () => {
  roster.set(G.players.map((p, i) => ({ ...p, src: i })));
  openDialog($("#players"));
};
$("#players-add").onclick = () => roster.add({}, { focus: true });
$("#players-save").onclick = async () => {
  const next = roster.read();
  const gone = G.players.filter((_, i) => !next.some(p => p.src === i)).map(p => p.name);
  if (gone.length && !(await ask(`Remove ${names(gone)}?`, "Their points in every round will be deleted. This can't be undone.", "Remove"))) return;
  const keep = arr => next.map(p => (p.src === null ? null : arr[p.src]));
  G.rounds = G.rounds.map(keep);
  G.draft = keep(G.draft).map(v => v || "");
  G.players = next.map(p => ({ id: p.src === null ? uid() : G.players[p.src].id, name: p.name, start: p.start }));
  save();
  await closeDialog($("#players"));
  const known = new Set(rowEls.keys());
  renderGame();
  for (const p of G.players) if (!known.has(p.id))
    anim(boardRow(p), [{ transform: "translateY(-50px) rotate(-6deg)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 650, easing: SPRING });
};

/* ---------- share ---------- */
$("#share").onclick = $("#share-final").onclick = () => openDialog($("#share-box"));
$("#copy-link").onclick = async e => {
  const b = e.currentTarget, url = location.href.split("#")[0] + "#g=" + encodeGame(G);
  let ok = false;
  try { await navigator.clipboard.writeText(url); ok = true; } catch {
    const t = el("textarea", { value: url });
    $("#share-box").append(t);
    t.select();
    try { ok = document.execCommand("copy"); } catch {}
    t.remove();
  }
  b.textContent = ok ? "Link copied" : "Couldn't copy. Save the file instead.";
  bump(b, 1.05);
  setTimeout(() => { b.textContent = "Copy game link"; }, 2200);
};
$("#save-file").onclick = () => {
  const text = "// Badam 7 saved game. Upload this as current-game.js to preload it on the site.\nwindow.CURRENT_GAME = " + JSON.stringify(pack(G), null, 2) + ";\n";
  const a = el("a", { href: URL.createObjectURL(new Blob([text], { type: "text/javascript" })), download: "current-game.js" });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};

/* ---------- ending ---------- */
$("#end-game").onclick = async () => {
  const half = G.draft.some(Boolean);
  if (!(await ask("End the game?", half
    ? `Round ${nextRound(G)} has points you haven't finished entering. They won't count.`
    : `Final standings will use the totals after ${plural(G.offset + G.rounds.length, "round")}.`, "End game"))) return;
  G.ended = true;
  save();
  run++;
  showFinal();
};
function showFinal() {
  show("final");
  const list = standings(G), top = list.filter(s => s.rank === 1), won = G.players.map((_, i) => G.rounds.filter(r => r[i] !== null && r[i] === bestOf(G, r)).length);
  const tie = top.length > 1;
  $("#final-title").textContent = top.length === list.length ? "Everyone ties" : `${names(top.map(s => s.p.name))} ${tie ? "tie" : "wins"}${tie ? "" : "!"}`;
  const second = list.find(s => s.rank > 1), rounds = G.offset + G.rounds.length;
  $("#final-note").textContent = `${plural(rounds, "round")} played.` + (second ? ` Ahead by ${Math.abs(second.total - top[0].total)}.` : "");
  const card = playingCard(7, "");
  card.querySelectorAll(".pip").forEach(p => p.remove());
  card.append(heart("big"), el("div", { className: "score", textContent: top[0].total }));
  $("#winner-card").replaceChildren(card);
  const items = list.map(s => el("li", { className: s.lead ? "lead" : "" },
    el("span", { className: "rank", textContent: s.rank }),
    el("div", {}, el("b", { textContent: s.p.name }), G.rounds.length ? el("small", { textContent: won[s.i] ? `Won ${plural(won[s.i], "round")}` : "No rounds won" }) : null),
    el("strong", { textContent: s.total })));
  $("#results").replaceChildren(...items);
  $("#final-title").focus({ preventScroll: true });

  const token = ++run, inner = $(".flip-in");
  anim($("#flip"), [{ transform: "translateY(-70vh) rotate(-25deg)" }, { transform: "none" }], { duration: 650 });
  anim(inner, [{ transform: "rotateY(0deg)" }, { transform: "rotateY(0deg) scale(1.06)", offset: .3 }, { transform: "rotateY(180deg)" }], { duration: 950, delay: 620, easing: "cubic-bezier(.5,0,.2,1)" })
    .then(() => { if (run === token && current === "final") { fx.burst($("#flip"), 34); fx.rain(); buzz([20, 40, 30]); bump($("#flip"), 1.08); } });
  anim($("#final-title"), [{ opacity: 0, transform: "scale(.5)" }, { opacity: 1, transform: "none" }], { duration: 700, delay: 1480, easing: SPRING });
  anim($("#final-note"), [{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: 1700 });
  items.forEach((li, i) => anim(li, [{ opacity: 0, transform: "translateX(-40px) rotate(-2deg)" }, { opacity: 1, transform: "none" }], { duration: 560, delay: 1750 + i * 90, easing: SPRING }));
}
$("#resume").onclick = () => { G.ended = false; save(); openGame(); };
$("#again").onclick = () => {
  G = normalize({ players: G.players.map(p => p.name), rounds: [] });
  save();
  openGame();
};

/* ---------- start up ----------
   The game in current-game.js becomes this device's own save on the first visit,
   and playing on overwrites that save. Each version of the file is used once, so
   old points never come back. A newer file is offered if a game is already here. */
const fileMark = () => JSON.stringify(window.CURRENT_GAME);
function markSeen() { try { localStorage.setItem(SEEN, fileMark()); } catch {} }
function sitesGame() {
  const g = normalize(window.CURRENT_GAME);
  if (!g) return null;
  try { if (localStorage.getItem(SEEN) === fileMark()) return null; } catch {}
  if (!G) { G = g; save(); markSeen(); return null; }
  if (G.id === g.id && G.offset + G.rounds.length >= g.offset + g.rounds.length) { markSeen(); return null; }
  g.fromSite = true;
  return g;
}
function readIncoming() {
  const m = location.hash.match(/^#g=([\w-]+)/);
  const linked = m && decodeGame(m[1]);
  incoming = linked || sitesGame();
  if (m && !linked) toast("That game link is incomplete. Ask for it again.");
}
addEventListener("hashchange", () => {
  if (!location.hash.startsWith("#g=")) return;
  document.querySelectorAll("dialog[open]").forEach(d => d.close());
  show("home");
  readIncoming();
  renderHome();
});
$("#fan").append(playingCard(6, "left"), playingCard(8, "right"), playingCard(7, "mid"));
G = load();
readIncoming();
renderHome();
dealFan();
