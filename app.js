// app.js - screens, chat logic, filters. Database calls live in firebase.js only.
import { BRAND, CFG } from "./config.js";
import { isProfane } from "./profanity.js";
import * as DB from "./firebase.js";

/* ---------------- helpers ---------------- */
const $ = (s) => document.querySelector(s);
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* ignore */ } },
};
const h = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") e.className = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v);
  }
  kids.flat().forEach((c) => e.append(c));
  return e;
};

/* ---------------- anonymous names (colour + animal) ---------------- */
const COLORS = [
  ["নীল", "Blue", "#2F6FDE"], ["লাল", "Red", "#D64545"], ["সবুজ", "Green", "#2E9E5B"],
  ["হলুদ", "Yellow", "#E0A800"], ["বেগুনি", "Purple", "#8A5BD6"], ["কমলা", "Orange", "#E8782A"],
  ["গোলাপি", "Pink", "#D9569A"], ["ধূসর", "Grey", "#7A8794"], ["বাদামি", "Brown", "#8B5E3C"],
  ["আকাশি", "Teal", "#1AA6A6"],
];
const ANIMALS = [
  ["ঈগল", "Eagle"], ["ময়ূর", "Peacock"], ["বাঘ", "Tiger"], ["হাতি", "Elephant"],
  ["ডলফিন", "Dolphin"], ["দোয়েল", "Robin"], ["কাঠবিড়ালি", "Squirrel"], ["পেঁচা", "Owl"],
  ["কচ্ছপ", "Turtle"], ["শেয়াল", "Fox"], ["ভালুক", "Bear"], ["টিয়া", "Parrot"],
];
const nameOf = (c, a, l = lang) => (l === "bn" ? `${COLORS[c][0]} ${ANIMALS[a][0]}` : `${COLORS[c][1]} ${ANIMALS[a][1]}`);
const hash = (s) => { let x = 0; for (const ch of s) x = (x * 31 + ch.charCodeAt(0)) >>> 0; return x; };
// Seat number guarantees a different colour AND animal for every person in one room.
const profileFor = (room, seat) => { const x = hash(room); return { c: (x + seat * 3) % 10, a: (x + seat * 5) % 12, s: "s" + seat }; };

/* ---------------- texts (Bangla + English) ---------------- */
const TXT = {
  bn: {
    toggleLang: "English", online: "{n} জন অনলাইনে", terms: "শর্তাবলি", privacy: "গোপনীয়তা", rules: "কমিউনিটি নিয়ম",
    ageTitle: "আপনার বয়স কি ১৮ বা তার বেশি?",
    ageText: "এখানে অচেনা মানুষের সাথে কথা হয়, তাই শুধু ১৮ বছর বা তার বেশি বয়সীরা ঢুকতে পারবেন। চালিয়ে গেলে আপনি শর্তাবলি ও কমিউনিটি নিয়ম মেনে নিচ্ছেন।",
    ageYes: "হ্যাঁ, আমার বয়স ১৮+", ageNo: "না", ageNoMsg: "দুঃখিত, এই সাইট শুধু ১৮+ বয়সীদের জন্য।",
    homeTitle: "অচেনা কারও সাথে কথা বলুন",
    homeSub: "নাম লাগবে না, সাইন-আপ লাগবে না। চ্যাট কোথাও জমা থাকে না।",
    modeOne: "একজনের সাথে", modeOneSub: "একজন অচেনা মানুষের সাথে ১-১ চ্যাট",
    modeGroup: "দলে আড্ডা", modeGroupSub: "একই রুমে ২ থেকে ৫ জন",
    waitSubGroup: "৫ জন হলে সাথে সাথে শুরু। ২ জন থাকলে ৪৫ সেকেন্ড পরে শুরু হবে।",
    sizeTitle: "রুমে কতজন থাকবেন?", sizeN: "{n} জন", back: "ফিরে যান",
    waitTitle: "কাউকে খুঁজছি…", waitSub: "একটু অপেক্ষা করুন। রুম ভরলেই শুরু হবে।",
    waitCount: "{n}/{size} জন এসেছেন", cancel: "বাতিল করুন",
    peopleCount: "{n} জন রুমে", leave: "বের হই", people: "মানুষ", onlyYou: "এখন আর কেউ নেই।",
    banner: "ব্যক্তিগত তথ্য দেবেন না। ভদ্র থাকুন। যেকোনো সময় বের হতে পারেন।",
    typing: "{name} লিখছেন…", typingMany: "কয়েকজন লিখছেন…", ph: "কিছু লিখুন…", send: "পাঠান",
    joined: "{name} যোগ দিয়েছেন", left: "{name} চলে গেছেন", started: "রুম শুরু হয়েছে। হ্যালো বলুন!",
    warn: "রুম আর {m} মিনিটের মধ্যে বন্ধ হবে। বিদায় বলার সময়।", you: "আপনি",
    noneTitle: "এখন কেউ অনলাইনে নেই", noneText: "কিছুক্ষণ পর আবার চেষ্টা করুন। বন্ধুকে সাইটটা জানালে দ্রুত কাউকে পাবেন।", tryAgain: "আবার চেষ্টা করুন",
    aloneTitle: "বাকি সবাই চলে গেছেন", aloneText: "এই রুমে এখন আপনি একা।", findNew: "নতুন রুম খুঁজুন",
    closedTitle: "রুমের সময় শেষ", closedText: "এই রুম ও এর সব মেসেজ মুছে ফেলা হয়েছে।",
    droppedTitle: "সংযোগ বিচ্ছিন্ন হয়েছে", droppedText: "ইন্টারনেট চলে গিয়েছিল, তাই আপনাকে রুম থেকে সরানো হয়েছে।",
    blockedTitle: "আপাতত ব্যবহার বন্ধ", blockedText: "একাধিক রুম থেকে আপনার বিরুদ্ধে অভিযোগ এসেছে। ২৪ ঘণ্টা পরে আবার চেষ্টা করুন।",
    errTitle: "কিছু একটা গোলমাল হয়েছে", errText: "ইন্টারনেট দেখে আবার চেষ্টা করুন।",
    setupTitle: "সেটআপ বাকি আছে", setupText: "firebase.js ফাইল খুলে আপনার Firebase কনফিগ পেস্ট করুন (README দেখুন)।",
    home: "হোমে যান", close: "বন্ধ করুন",
    report: "রিপোর্ট", mute: "মিউট", unmute: "আনমিউট", reportTitle: "{name}-কে রিপোর্ট করুন",
    reportNote: "রিভিউয়ের জন্য রুম আইডি, শেষ ১০টি মেসেজ ও এই নামটি পাঠানো হবে।",
    reportSend: "রিপোর্ট পাঠান", reportDone: "রিপোর্ট পাঠানো হয়েছে। ধন্যবাদ।",
    r_abuse: "গালিগালাজ / হয়রানি", r_sexual: "অশ্লীল কথা", r_scam: "প্রতারণা / স্ক্যাম", r_spam: "স্প্যাম", r_other: "অন্য কিছু",
    errContact: "লিংক, ফোন নম্বর বা ইমেইল পাঠানো যাবে না।", errBad: "দয়া করে ভদ্র ভাষা ব্যবহার করুন।", errFast: "একটু ধীরে। প্রতি সেকেন্ডে ১টি মেসেজ।",
    errSend: "মেসেজ যায়নি। আবার চেষ্টা করুন।",
  },
  en: {
    toggleLang: "বাংলা", online: "{n} online now", terms: "Terms", privacy: "Privacy", rules: "Community rules",
    ageTitle: "Are you 18 or older?",
    ageText: "You will talk to strangers here, so only people aged 18 or over can enter. By continuing you accept the Terms and Community Rules.",
    ageYes: "Yes, I am 18+", ageNo: "No", ageNoMsg: "Sorry, this site is only for people aged 18+.",
    homeTitle: "Talk to a stranger",
    homeSub: "No name, no sign-up. Chats are not saved anywhere.",
    modeOne: "One-to-One", modeOneSub: "Chat with one stranger",
    modeGroup: "Group chat", modeGroupSub: "2 to 5 people in one room",
    waitSubGroup: "Starts right away at 5 people. With 2 or more it starts after 45 seconds.",
    sizeTitle: "How many people in the room?", sizeN: "{n} people", back: "Back",
    waitTitle: "Looking for people…", waitSub: "Please wait. The chat starts when the room is full.",
    waitCount: "{n}/{size} people here", cancel: "Cancel",
    peopleCount: "{n} people in room", leave: "Leave", people: "People", onlyYou: "No one else is here now.",
    banner: "Don't share personal info. Be kind. You can leave anytime.",
    typing: "{name} is typing…", typingMany: "Several people are typing…", ph: "Type something…", send: "Send",
    joined: "{name} joined", left: "{name} left", started: "The room has started. Say hello!",
    warn: "This room closes in {m} minutes. Time to say goodbye.", you: "You",
    noneTitle: "No one is online right now", noneText: "Try again in a little while. Telling a friend about the site helps you find someone faster.", tryAgain: "Try again",
    aloneTitle: "Everyone else left", aloneText: "You are alone in this room now.", findNew: "Find new room",
    closedTitle: "Room time is over", closedText: "This room and all its messages have been deleted.",
    droppedTitle: "Connection lost", droppedText: "Your internet dropped, so you were removed from the room.",
    blockedTitle: "Temporarily blocked", blockedText: "Several rooms reported you. Please try again after 24 hours.",
    errTitle: "Something went wrong", errText: "Check your internet and try again.",
    setupTitle: "Setup not finished", setupText: "Open firebase.js and paste your Firebase config (see the README).",
    home: "Go home", close: "Close",
    report: "Report", mute: "Mute", unmute: "Unmute", reportTitle: "Report {name}",
    reportNote: "The room ID, the last 10 messages and this name will be sent for review.",
    reportSend: "Send report", reportDone: "Report sent. Thank you.",
    r_abuse: "Abuse / harassment", r_sexual: "Sexual content", r_scam: "Scam / fraud", r_spam: "Spam", r_other: "Something else",
    errContact: "Links, phone numbers and emails can't be sent.", errBad: "Please keep it polite.", errFast: "Slow down. One message per second.",
    errSend: "Message not sent. Try again.",
  },
};
let lang = store.get("lang") === "en" ? "en" : "bn";
const t = (k, v = {}) => (TXT[lang][k] ?? k).replace(/\{(\w+)\}/g, (_, x) => (x in v ? v[x] : x === "brand" ? BRAND[lang] : ""));

function applyLang() {
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll("[data-i18n-ph]").forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
  document.querySelectorAll("[data-brand]").forEach((el) => { el.textContent = BRAND[lang]; });
  document.title = BRAND[lang];
  $("#langBtn").textContent = t("toggleLang");
  document.querySelectorAll("[data-c]").forEach((el) => { el.textContent = nameOf(+el.dataset.c, +el.dataset.a); });
  if (S.room) renderRoomInfo();
  if (!$("#s-wait").hidden) updateWait();
  renderOnline();
}

/* ---------------- filters: links, phone numbers, emails ---------------- */
const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
function hasContact(text) {
  const s = text.replace(/[০-৯]/g, (d) => BN_DIGITS.indexOf(d));
  if (/[^\s@]+@[^\s@]+\.[a-z]{2,}/i.test(s) || /(^|\s)@\w{3,}/.test(s)) return true;
  if (/(https?:\/\/|www\.|t\.me\/|wa\.me\/|bit\.ly|\b[a-z0-9-]{2,}\.(com|net|org|io|me|xyz|bd|info|co|link|ly|gl|app|tk|ml|ga|cf|gq|top|site|online|live|club)\b)/i.test(s)) return true;
  const digits = s.replace(/(\d)[\s\-.()_/]+(?=\d)/g, "$1"); // "017 12 34 56 78" -> one number
  return /\d{8,}/.test(digits);
}
const checkText = (x) => (hasContact(x) ? "errContact" : isProfane(x) ? "errBad" : null);

/* ---------------- state ---------------- */
const S = {
  uid: null, token: 0, key: "o", size: 2,
  room: null, seat: 0, created: false, unwatch: null,
  meta: null, metaSeen: false, started: false, startedAt: 0, warned: false,
  members: {}, gotMembers: false, muted: new Set(), history: [],
  searchStart: 0, lastCheck: 0, lastStartTry: 0, lastSend: 0, typing: false, typeTimer: null,
  typers: {}, busy: false,
};

function show(id) {
  document.querySelectorAll(".screen").forEach((s) => { s.hidden = s.id !== id; });
  document.body.dataset.screen = id;
  window.scrollTo(0, 0);
}
let toastTimer;
function toast(msg) {
  const el = $("#toast");
  el.textContent = msg; el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2800);
}

/* ---------------- online counter ---------------- */
let onlineCount = null;
function renderOnline() {
  document.querySelectorAll("[data-online]").forEach((el) => {
    el.hidden = onlineCount === null;
    if (onlineCount !== null) el.textContent = t("online", { n: onlineCount });
  });
}

/* ---------------- home / size / end screens ---------------- */
function endScreen(kind, err) {
  const map = {
    none: ["noneTitle", "noneText", "tryAgain"], alone: ["aloneTitle", "aloneText", "findNew"],
    closed: ["closedTitle", "closedText", "findNew"], dropped: ["droppedTitle", "droppedText", "findNew"],
    blocked: ["blockedTitle", "blockedText", null], error: ["errTitle", "errText", "tryAgain"],
    setup: ["setupTitle", "setupText", null],
  };
  const [title, text, btn] = map[kind];
  $("#endTitle").textContent = t(title);
  $("#endText").textContent = t(text) + (err ? `  [${err.code || err.message || err}${err.step ? " @ " + err.step : ""}]` : "");
  const p = $("#endPrimary");
  p.hidden = !btn;
  if (btn) p.textContent = t(btn);
  show("s-end");
}

/* ---------------- searching and joining ---------------- */
function updateWait() {
  $("#waitSub").textContent = t(S.key === "o" ? "waitSub" : "waitSubGroup");
  const n = Object.keys(S.members).length;
  $("#waitCount").textContent = S.room ? t("waitCount", { n, size: S.size }) : "";
}
async function startSearch(key, size, keepTimer = false) {
  const tok = ++S.token;
  S.key = key; S.size = size;
  if (!keepTimer) S.searchStart = Date.now();
  show("s-wait"); updateWait();
  try {
    const until = await DB.blockedUntil();
    if (tok !== S.token) return;
    if (until > DB.now()) return endScreen("blocked");
    const r = await DB.joinOrCreate(key, profileFor);
    if (tok !== S.token) { await DB.leaveRoom(r.roomId, r.seat, key); return; }
    enterRoom(r);
  } catch (e) {
    console.error(e);
    if (tok === S.token) endScreen("error", e);
  }
}

function enterRoom(r) {
  Object.assign(S, {
    room: r.roomId, seat: r.seat, created: r.created, meta: null, metaSeen: false, started: false, startedAt: 0,
    warned: false, members: {}, gotMembers: false, typers: {}, lastCheck: Date.now(),
  });
  S.me = r.profile;
  const rid = r.roomId;
  const live = (fn) => (...a) => { if (S.room === rid) fn(...a); };
  S.unwatch = DB.watchRoom(rid, {
    meta: live(onMeta), started: live(onStarted), members: live(onMembers),
    typing: live(onTyping), message: live(addMsg),
  });
  updateWait();
}

async function leaveCurrent() {
  const rid = S.room;
  if (!rid) return;
  const { seat, key } = S;
  S.room = null;
  if (S.unwatch) S.unwatch();
  S.unwatch = null; S.started = false; S.typing = false;
  clearTimeout(S.typeTimer);
  await DB.leaveRoom(rid, seat, key).catch(() => {});
  $("#msgs").replaceChildren();
  S.history = []; S.members = {}; S.muted = new Set(); S.typers = {};
  $("#typing").textContent = ""; $("#sheet").hidden = true;
}

/* ---------------- live room events ---------------- */
function onMeta(m) {
  if (m) { S.meta = m; S.metaSeen = true; return; }
  if (S.metaSeen) { const r = S.room; leaveCurrent().then(() => { if (!S.room) endScreen("closed"); }); void r; }
}
function onStarted(ts) {
  if (!ts || S.started) return;
  S.started = true; S.startedAt = ts;
  show("s-room");
  sys(t("started"));
  renderRoomInfo();
  $("#text").focus();
}
function onMembers(map) {
  const prev = S.members;
  S.members = map;
  if (S.gotMembers) {
    for (const u of Object.keys(map)) if (!(u in prev) && u !== S.uid) sys(t("joined", { name: nameOf(map[u].c, map[u].a) }), map[u]);
    for (const u of Object.keys(prev)) if (!(u in map) && u !== S.uid) sys(t("left", { name: nameOf(prev[u].c, prev[u].a) }), prev[u]);
    if (!(S.uid in map)) { leaveCurrent().then(() => endScreen("dropped")); return; }
  }
  S.gotMembers = true;
  renderRoomInfo(); updateWait(); renderTyping();
}
function onTyping(map) { S.typers = map; renderTyping(); }

function renderRoomInfo() {
  $("#peopleCount").textContent = t("peopleCount", { n: Object.keys(S.members).length });
}
function renderTyping() {
  const names = Object.keys(S.typers).filter((u) => u !== S.uid && !S.muted.has(u) && S.members[u]).map((u) => S.members[u]);
  const el = $("#typing");
  if (!names.length) el.textContent = "";
  else if (names.length === 1) el.textContent = t("typing", { name: nameOf(names[0].c, names[0].a) });
  else el.textContent = t("typingMany");
}

/* ---------------- messages ---------------- */
function sys(text, person, cls = "") {
  const box = $("#msgs");
  const el = h("div", { class: "sys " + cls });
  if (person) { el.dataset.c = person.c; el.dataset.a = person.a; }
  el.textContent = text;
  box.append(el);
  box.scrollTop = box.scrollHeight;
}
function personTag(p) {
  return h("span", { class: "who" }, h("i", { class: "dot", style: `background:${COLORS[p.c][2]}` }),
    h("span", { "data-c": p.c, "data-a": p.a }, nameOf(p.c, p.a)));
}
function addMsg(_id, m) {
  if (!m || typeof m.x !== "string" || typeof m.u !== "string") return;
  const c = Math.abs(m.c | 0) % 10, a = Math.abs(m.a | 0) % 12;
  S.history.push({ u: m.u, c, a, x: m.x });
  if (S.history.length > 50) S.history.shift();
  const mine = m.u === S.uid;
  const text = hasContact(m.x) || isProfane(m.x) ? "•••" : m.x; // second safety net for receivers
  const el = h("div", { class: "msg " + (mine ? "me" : "them") },
    mine ? h("span", { class: "who" }, t("you")) : personTag({ c, a }),
    h("p", { class: "bubble" }, text));
  el.dataset.u = m.u;
  if (S.muted.has(m.u)) el.hidden = true;
  const box = $("#msgs");
  const near = box.scrollHeight - box.scrollTop - box.clientHeight < 140;
  box.append(el);
  if (near || mine) box.scrollTop = box.scrollHeight;
}

async function sendCurrent() {
  const input = $("#text");
  const x = input.value.trim();
  if (!x || !S.room || !S.started) return;
  if (Date.now() - S.lastSend < CFG.msgGapMs) return toast(t("errFast"));
  const bad = checkText(x);
  if (bad) return toast(t(bad));
  S.lastSend = Date.now();
  input.value = ""; $("#counter").hidden = true;
  stopTyping();
  try { await DB.sendMessage(S.room, { c: S.me.c, a: S.me.a, x: x.slice(0, CFG.maxChars) }); }
  catch (e) { console.error(e); input.value = x; toast(t("errSend")); }
}
function stopTyping() {
  clearTimeout(S.typeTimer);
  if (S.typing && S.room) { S.typing = false; DB.setTyping(S.room, false); }
}
function onInput() {
  const v = $("#text").value;
  const c = $("#counter");
  c.hidden = v.length < CFG.maxChars - 100;
  c.textContent = `${v.length}/${CFG.maxChars}`;
  if (!S.room || !S.started) return;
  if (!S.typing) { S.typing = true; DB.setTyping(S.room, true); }
  clearTimeout(S.typeTimer);
  S.typeTimer = setTimeout(stopTyping, 2500);
}

/* ---------------- people sheet: mute and report ---------------- */
function openSheet() { $("#sheet").hidden = false; }
function toggleMute(u) {
  if (S.muted.has(u)) S.muted.delete(u); else S.muted.add(u);
  document.querySelectorAll(".msg").forEach((el) => { if (el.dataset.u === u) el.hidden = S.muted.has(u); });
  renderTyping();
}
function openPeople() {
  const body = $("#sheetBody");
  body.replaceChildren(h("h3", {}, t("people")));
  const others = Object.entries(S.members).filter(([u]) => u !== S.uid);
  if (!others.length) body.append(h("p", { class: "muted" }, t("onlyYou")));
  others.forEach(([u, p]) => {
    body.append(h("div", { class: "row" },
      personTag(p),
      h("button", { class: "btn small ghost", type: "button", onclick: () => { toggleMute(u); openPeople(); } }, t(S.muted.has(u) ? "unmute" : "mute")),
      h("button", { class: "btn small ghost", type: "button", onclick: () => openReport(u) }, t("report"))));
  });
  openSheet();
}
function openReport(u) {
  const p = S.members[u];
  if (!p) return openPeople();
  const body = $("#sheetBody");
  let reason = "abuse";
  body.replaceChildren(h("h3", {}, t("reportTitle", { name: nameOf(p.c, p.a) })));
  ["abuse", "sexual", "scam", "spam", "other"].forEach((r) => {
    const input = h("input", { type: "radio", name: "reason", value: r });
    if (r === reason) input.checked = true;
    input.addEventListener("change", () => { reason = r; });
    body.append(h("label", { class: "radio" }, input, t("r_" + r)));
  });
  body.append(h("p", { class: "muted" }, t("reportNote")));
  body.append(h("button", {
    class: "btn primary", type: "button",
    onclick: async () => {
      const messages = S.history.slice(-10).map((m) => ({ n: nameOf(m.c, m.a, "en"), x: m.x }));
      try {
        await DB.submitReport({
          room: S.room, targetUid: u, reason, messages,
          targetName: `${nameOf(p.c, p.a, "en")} / ${nameOf(p.c, p.a, "bn")}`,
        });
        if (!S.muted.has(u)) toggleMute(u);
        toast(t("reportDone"));
      } catch (e) { console.error(e); toast(t("errSend")); }
      $("#sheet").hidden = true;
    },
  }, t("reportSend")));
  openSheet();
}

/* ---------------- timer loop (runs twice a second) ---------------- */
function tick() {
  if (!S.room || !S.meta) return;
  const n = DB.now();
  const count = Object.keys(S.members).length;

  if (!S.started) {
    updateWait();
    const full = count >= S.size;
    const waitedLong = count >= 2 && n - S.meta.createdAt >= CFG.groupWaitSec * 1000;
    if ((full || waitedLong) && Date.now() - S.lastStartTry > 3000) {
      S.lastStartTry = Date.now();
      DB.markStarted(S.room);
    } else if (count < 2 && Date.now() - S.searchStart >= CFG.giveUpSec * 1000) {
      leaveCurrent().then(() => endScreen("none"));
    } else if (count === 1 && S.created && !S.busy && Date.now() - S.lastCheck > 4000) {
      S.lastCheck = Date.now(); S.busy = true;
      DB.olderRoomExists(S.key, S.room).then(async (older) => {
        if (older && S.room && !S.started && Object.keys(S.members).length === 1) {
          await leaveCurrent();
          await startSearch(S.key, S.size, true);
        }
      }).catch(() => {}).finally(() => { S.busy = false; });
    }
    return;
  }

  const left = S.startedAt + CFG.roomMinutes * 60000 - n;
  const secs = Math.max(0, Math.ceil(left / 1000));
  $("#timer").textContent = `${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`;
  if (!S.warned && left <= CFG.warnSeconds * 1000 && left > 0) {
    S.warned = true;
    sys(t("warn", { m: Math.max(1, Math.round(left / 60000)) }), null, "warn");
    toast(t("warn", { m: Math.max(1, Math.round(left / 60000)) }));
  }
  if (left <= 0) { leaveCurrent().then(() => endScreen("closed")); return; }
  if (S.gotMembers && count < 2) leaveCurrent().then(() => endScreen("alone"));
}

/* ---------------- wiring ---------------- */
function applyTheme(next) {
  if (next) { document.documentElement.dataset.theme = next; store.set("theme", next); }
}
function wire() {
  $("#langBtn").onclick = () => { lang = lang === "bn" ? "en" : "bn"; store.set("lang", lang); applyLang(); };
  $("#themeBtn").onclick = () => {
    const dark = document.documentElement.dataset.theme
      ? document.documentElement.dataset.theme === "dark"
      : matchMedia("(prefers-color-scheme: dark)").matches;
    applyTheme(dark ? "light" : "dark");
  };
  $("#ageYes").onclick = () => { store.set("age18", "1"); show("s-home"); };
  $("#ageNoBtn").onclick = () => { $("#ageNo").hidden = false; $("#ageYes").hidden = true; };
  $("#modeOne").onclick = () => startSearch("o", 2);
  $("#modeGroup").onclick = () => startSearch("g5", 5); // one group mode: 2 to 5 people
  $("#waitCancel").onclick = async () => { S.token++; await leaveCurrent(); show("s-home"); };
  $("#endPrimary").onclick = () => startSearch(S.key, S.size);
  $("#endHome").onclick = () => show("s-home");
  $("#leaveBtn").onclick = async () => { S.token++; await leaveCurrent(); show("s-home"); };
  $("#peopleBtn").onclick = openPeople;
  $("#sheetClose").onclick = () => { $("#sheet").hidden = true; };
  $("#sheet").addEventListener("click", (e) => { if (e.target.id === "sheet") $("#sheet").hidden = true; });
  $("#bannerX").onclick = () => { $("#banner").hidden = true; };
  $("#composer").addEventListener("submit", (e) => { e.preventDefault(); sendCurrent(); });
  $("#text").addEventListener("input", onInput);
}

async function boot() {
  wire();
  applyLang();
  setInterval(tick, 500);
  if (!DB.isConfigured()) return endScreen("setup");
  try {
    S.uid = await DB.init();
  } catch (e) {
    console.error(e);
    return endScreen("error", e);
  }
  DB.watchOnline((n) => { onlineCount = n; renderOnline(); });
  show(store.get("age18") ? "s-home" : "s-age");
}
boot();
