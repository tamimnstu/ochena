// app.js - UI, matching, chat timers, filters, mute & report logic for Ochena
import { BRAND, CFG } from "./config.js";
import { isProfane } from "./profanity.js";
import {
  init, uid, now, blockedUntil, joinOrCreate, olderRoomExists,
  markStarted, leaveRoom, watchRoom, sendMessage, setTyping, submitReport,
} from "./firebase.js";

const COLORS = [
  { hex: "#0B7A75", bn: "সবুজ-নীল", en: "Teal" },
  { hex: "#D9569A", bn: "গোলাপি", en: "Rose" },
  { hex: "#2F6FDE", bn: "নীল", en: "Cobalt" },
  { hex: "#D97706", bn: "কমলা", en: "Amber" },
  { hex: "#7C3AED", bn: "বেগুনি", en: "Violet" },
  { hex: "#059669", bn: "পান্না", en: "Emerald" },
  { hex: "#DC2626", bn: "লাল", en: "Crimson" },
  { hex: "#0891B2", bn: "আকাশী", en: "Cyan" },
  { hex: "#65A30D", bn: "অলিভ", en: "Olive" },
  { hex: "#4B5563", bn: "ধূসর", en: "Slate" },
];

const ANIMALS = [
  { bn: "বাঘ", en: "Tiger" },
  { bn: "হরিণ", en: "Deer" },
  { bn: "পেঁচা", en: "Owl" },
  { bn: "শিয়াল", en: "Fox" },
  { bn: "কচ্ছপ", en: "Turtle" },
  { bn: "ডলফিন", en: "Dolphin" },
  { bn: "পাণ্ডা", en: "Panda" },
  { bn: "খরগোশ", en: "Rabbit" },
  { bn: "ঈগল", en: "Eagle" },
  { bn: "কাঠবিড়ালি", en: "Squirrel" },
  { bn: "ভাল্লুক", en: "Bear" },
  { bn: "ময়ূর", en: "Peacock" },
];

const TXT = {
  bn: {
    ageTitle: "আপনার বয়স কি ১৮ বা তার বেশি?",
    ageText: "বেনামি চ্যাটে যুক্ত হতে হলে বয়স নিশ্চিত করুন।",
    ageYes: "হ্যাঁ, ১৮+",
    ageNo: "না",
    ageNoMsg: "এই সেবাটি শুধু ১৮ বছর বা তার বেশি বয়সীদের জন্য।",
    homeTitle: "কার সাথে কথা বলতে চান?",
    homeSub: "কোনো অ্যাকাউন্ট লাগবে না। রুম বন্ধ হলে চ্যাট মুছে যাবে।",
    modeOne: "একজনের সাথে (One-to-One)",
    modeOneSub: "একজন অচেনা মানুষের সাথে সরাসরি কথা বলুন",
    modeGroup: "গ্রুপে (Group)",
    modeGroupSub: "২ থেকে ৫ জনের দলে যুক্ত হন",
    sizeTitle: "কত জনের গ্রুপ চান?",
    back: "ফিরে যান",
    waitTitle: "কাউকে খোঁজা হচ্ছে...",
    waitSub: "অন্য কেউ যুক্ত হলেই রুম শুরু হবে।",
    cancel: "বাতিল",
    leave: "বের হই",
    people: "মানুষ",
    banner: "ব্যক্তিগত তথ্য, লিংক বা ফোন নম্বর দেবেন না। রুম বন্ধ হলে মেসেজ মুছে যাবে।",
    ph: "মেসেজ লিখুন...",
    send: "পাঠান",
    close: "বন্ধ করুন",
    home: "হোমে ফিরুন",
    terms: "শর্তাবলি",
    privacy: "গোপনীয়তা",
    rules: "নিয়ম",
    you: "আপনি",
    joined: (n) => `${n} যুক্ত হয়েছেন`,
    left: (n) => `${n} বের হয়ে গেছেন`,
    typing: (names) => `${names.join(", ")} লিখছেন...`,
    peopleCount: (n) => `${n} জন`,
    waitCount: (cur, size) => `অপেক্ষায়: ${cur}/${size}`,
    noOneTitle: "এখন কেউ অনলাইনে নেই",
    noOneText: "কিছুক্ষণ পর আবার চেষ্টা করুন।",
    tryAgain: "আবার চেষ্টা করুন",
    everyoneLeftTitle: "বাকি সবাই বের হয়ে গেছেন",
    everyoneLeftText: "চাইলে নতুন রুম খুঁজতে পারেন।",
    findNew: "নতুন রুম খুঁজুন",
    timeOverTitle: "রুমের সময় শেষ",
    timeOverText: "নিরাপদ ও সংক্ষিপ্ত রাখার জন্য রুম বন্ধ হয়েছে।",
    warnTime: "আর ১ মিনিটের মধ্যে রুম বন্ধ হয়ে যাবে।",
    blockedTitle: "সাময়িকভাবে বন্ধ",
    blockedText: (until) => `${until} পর্যন্ত নতুন রুমে যুক্ত হতে পারবেন না।`,
    connLost: "সংযোগ বিচ্ছিন্ন হয়েছে। আবার চেষ্টা করা হচ্ছে...",
    slowDown: "একটু ধীরে পাঠান।",
    blockedMsg: "লিংক, ফোন নম্বর, ইমেইল বা আপত্তিকর শব্দ পাঠানো যাবে না।",
    muted: (n) => `${n} মিউট করা হয়েছে`,
    unmuted: (n) => `${n} আনমিউট করা হয়েছে`,
    muteBtn: "মিউট",
    unmuteBtn: "আনমিউট",
    reportBtn: "রিপোর্ট",
    reportTitle: (n) => `${n}-কে রিপোর্ট করুন`,
    reasons: {
      abuse: "গালিগালাজ বা হয়রানি",
      sexual: "অশ্লীল কথাবার্তা",
      scam: "প্রতারণা বা স্ক্যাম",
      spam: "স্প্যাম",
      other: "অন্যান্য",
    },
    submitReport: "রিপোর্ট পাঠান",
    reportSent: "রিপোর্ট পাঠানো হয়েছে।",
    errorTitle: "কিছু একটা ভুল হয়েছে",
    errorText: "সংযোগ বা কনফিগারেশন যাচাই করুন।",
  },
  en: {
    ageTitle: "Are you 18 or older?",
    ageText: "Confirm your age to join anonymous chat.",
    ageYes: "Yes, 18+",
    ageNo: "No",
    ageNoMsg: "This service is for people aged 18 and over only.",
    homeTitle: "Who do you want to talk to?",
    homeSub: "No account needed. Chats are deleted when the room closes.",
    modeOne: "One-to-One",
    modeOneSub: "Chat privately with one stranger",
    modeGroup: "Group",
    modeGroupSub: "Join a group of 2 to 5 people",
    sizeTitle: "Choose group size",
    back: "Back",
    waitTitle: "Looking for someone...",
    waitSub: "The room starts as soon as others join.",
    cancel: "Cancel",
    leave: "Leave",
    people: "People",
    banner: "Do not share personal info, links or phone numbers. Messages vanish when the room closes.",
    ph: "Write a message...",
    send: "Send",
    close: "Close",
    home: "Home",
    terms: "Terms",
    privacy: "Privacy",
    rules: "Rules",
    you: "You",
    joined: (n) => `${n} joined`,
    left: (n) => `${n} left`,
    typing: (names) => `${names.join(", ")} typing...`,
    peopleCount: (n) => `${n} people`,
    waitCount: (cur, size) => `Waiting: ${cur}/${size}`,
    noOneTitle: "No one is online right now",
    noOneText: "Please try again in a moment.",
    tryAgain: "Try again",
    everyoneLeftTitle: "Everyone else left",
    everyoneLeftText: "You can search for a new room.",
    findNew: "Find new room",
    timeOverTitle: "Room time is over",
    timeOverText: "The room closed to keep chats short and safe.",
    warnTime: "Less than 1 minute left before the room closes.",
    blockedTitle: "Temporarily blocked",
    blockedText: (until) => `You cannot join rooms until ${until}.`,
    connLost: "Connection lost. Reconnecting...",
    slowDown: "Slow down.",
    blockedMsg: "Links, phone numbers, emails or bad words are blocked.",
    muted: (n) => `Muted ${n}`,
    unmuted: (n) => `Unmuted ${n}`,
    muteBtn: "Mute",
    unmuteBtn: "Unmute",
    reportBtn: "Report",
    reportTitle: (n) => `Report ${n}`,
    reasons: {
      abuse: "Abuse or harassment",
      sexual: "Sexual content",
      scam: "Scam or fraud",
      spam: "Spam",
      other: "Other",
    },
    submitReport: "Send report",
    reportSent: "Report sent.",
    errorTitle: "Something went wrong",
    errorText: "Check your connection or configuration.",
  },
};

const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k, v) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } };

let lang = get("lang") === "en" ? "en" : "bn";
let ready = false;
let session = null;

const $ = (s) => document.querySelector(s);
const toastEl = $("#toast");
let toastTimer = null;

function toast(msg) {
  toastEl.textContent = msg;
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toastEl.hidden = true; }, 2600);
}

function showScreen(id) {
  document.body.dataset.screen = id;
  document.querySelectorAll(".screen").forEach((el) => { el.hidden = el.id !== id; });
}

function nameOf(p) {
  const c = COLORS[p.c] || COLORS[0];
  const a = ANIMALS[p.a] || ANIMALS[0];
  return `${c[lang]} ${a[lang]}`;
}

function applyI18n() {
  document.documentElement.lang = lang;
  const t = TXT[lang];
  document.title = BRAND[lang];
  document.querySelectorAll("[data-brand]").forEach((el) => { el.textContent = BRAND[lang]; });
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const k = el.dataset.i18n;
    if (typeof t[k] === "string") el.textContent = t[k];
  });
  document.querySelectorAll("[data-i18n-ph]").forEach((el) => {
    const k = el.dataset.i18nPh;
    if (typeof t[k] === "string") el.placeholder = t[k];
  });
  $("#langBtn").textContent = lang === "bn" ? "English" : "বাংলা";
}

function hasBlockedContactOrLink(text) {
  const urlRe = /(https?:\/\/|www\.|[a-z0-9-]+\.(com|net|org|io|gg|xyz|me|bd|co|app|link|tk|ml|ga|cf))/i;
  const emailRe = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
  const handleRe = /(^|\s)@[a-z0-9_.-]{2,}/i;
  const digits = text.replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 2534)).replace(/[^\d]/g, "");
  const phoneRe = /((\+?88)?01[3-9]\d{8})/;
  return urlRe.test(text) || emailRe.test(text) || handleRe.test(text) || phoneRe.test(digits);
}

function profileFor(roomId, seat) {
  let h = 2166136261;
  const s = `${roomId}:${seat}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const u = h >>> 0;
  return { c: u % COLORS.length, a: (u >>> 8) % ANIMALS.length, s: `s${seat}` };
}

function addSys(text, warn = false) {
  const div = document.createElement("div");
  div.className = warn ? "sys warn" : "sys";
  div.textContent = text;
  $("#msgs").appendChild(div);
  $("#msgs").scrollTop = $("#msgs").scrollHeight;
}

function addMsg(id, msg) {
  if (!session || session.seenIds.has(id)) return;
  session.seenIds.add(id);
  const myUid = uid();
  const isMe = msg.u === myUid;
  if (!isMe && session.muted.has(msg.u)) return;
  if (!isMe && (hasBlockedContactOrLink(msg.x) || isProfane(msg.x))) return;

  const who = isMe ? TXT[lang].you : nameOf(msg);
  session.recentMsgs.push({ n: who, x: msg.x });
  if (session.recentMsgs.length > 10) session.recentMsgs.shift();

  const wrap = document.createElement("div");
  wrap.className = `msg ${isMe ? "me" : "them"}`;

  const head = document.createElement("div");
  head.className = "who";
  const dot = document.createElement("span");
  dot.className = "dot";
  dot.style.background = (COLORS[msg.c] || COLORS[0]).hex;
  head.append(dot, document.createTextNode(who));

  const bubble = document.createElement("p");
  bubble.className = "bubble";
  bubble.textContent = msg.x;

  wrap.append(head, bubble);
  $("#msgs").appendChild(wrap);
  $("#msgs").scrollTop = $("#msgs").scrollHeight;
}

async function cleanupSession(sendLeave = true) {
  if (!session) return;
  const cur = session;
  session = null;
  clearInterval(cur.timerId);
  clearTimeout(cur.waitTimerId);
  if (cur.unsub) cur.unsub();
  setTyping(cur.roomId, false).catch(() => {});
  if (sendLeave) await leaveRoom(cur.roomId, cur.seat, cur.key).catch(() => {});
}

function showEnd(title, text, primaryLabel, primaryAction) {
  $("#endTitle").textContent = title;
  $("#endText").textContent = text;
  const btn = $("#endPrimary");
  btn.textContent = primaryLabel;
  btn.onclick = primaryAction;
  showScreen("s-end");
}

async function startMatch(key) {
  if (!ready) {
    showEnd(TXT[lang].errorTitle, TXT[lang].errorText, TXT[lang].tryAgain, () => startMatch(key));
    return;
  }
  await cleanupSession(true);

  const until = await blockedUntil().catch(() => 0);
  if (until > now()) {
    const dt = new Date(until).toLocaleString(lang === "bn" ? "bn-BD" : "en-US");
    showEnd(TXT[lang].blockedTitle, TXT[lang].blockedText(dt), TXT[lang].home, () => showScreen("s-home"));
    return;
  }

  const size = key === "o" ? 2 : Number(key.slice(1));
  $("#msgs").innerHTML = "";
  $("#typing").textContent = "";
  $("#banner").hidden = false;
  $("#waitCount").textContent = TXT[lang].waitCount(1, size);
  showScreen("s-wait");

  let joined;
  try {
    joined = await joinOrCreate(key, profileFor);
  } catch (e) {
    showEnd(TXT[lang].errorTitle, e.message || TXT[lang].errorText, TXT[lang].tryAgain, () => startMatch(key));
    return;
  }

  session = {
    key,
    size,
    roomId: joined.roomId,
    seat: joined.seat,
    profile: joined.profile,
    created: joined.created,
    unsub: null,
    timerId: null,
    waitTimerId: null,
    warned: false,
    started: false,
    lastSend: 0,
    members: { [uid()]: joined.profile },
    seenIds: new Set(),
    recentMsgs: [],
    muted: new Set(),
  };

  if (joined.created) {
    const hasOlder = await olderRoomExists(key, joined.roomId).catch(() => false);
    if (hasOlder) {
      await cleanupSession(true);
      return startMatch(key);
    }
  }

  const startRoomClock = (startedTs) => {
    if (session && session.started) return;
    if (!session) return;
    session.started = true;
    clearTimeout(session.waitTimerId);
    showScreen("s-room");
    const endAt = (startedTs || now()) + CFG.roomMinutes * 60000;

    const tick = () => {
      if (!session) return;
      const rem = Math.max(0, Math.floor((endAt - now()) / 1000));
      const m = String(Math.floor(rem / 60)).padStart(2, "0");
      const s = String(rem % 60).padStart(2, "0");
      $("#timer").textContent = `${m}:${s}`;
      if (rem <= CFG.warnSeconds && !session.warned) {
        session.warned = true;
        addSys(TXT[lang].warnTime, true);
      }
      if (rem <= 0) {
        const curKey = session.key;
        cleanupSession(true).then(() => {
          showEnd(
            TXT[lang].timeOverTitle,
            TXT[lang].timeOverText,
            TXT[lang].findNew,
            () => startMatch(curKey)
          );
        });
      }
    };
    tick();
    session.timerId = setInterval(tick, 1000);
  };

  session.unsub = watchRoom(joined.roomId, {
    meta: () => {},
    started: (ts) => {
      if (ts) startRoomClock(ts);
    },
    members: (map) => {
      if (!session) return;
      const prev = session.members;
      const prevIds = Object.keys(prev);
      const nextIds = Object.keys(map);
      session.members = map;

      const count = nextIds.length;
      $("#peopleCount").textContent = TXT[lang].peopleCount(count);
      $("#waitCount").textContent = TXT[lang].waitCount(count, size);

      if (session.started) {
        for (const id of nextIds) {
          if (!prevIds.includes(id) && id !== uid()) addSys(TXT[lang].joined(nameOf(map[id])));
        }
        for (const id of prevIds) {
          if (!nextIds.includes(id) && id !== uid()) addSys(TXT[lang].left(nameOf(prev[id])));
        }
        if (count <= 1 && prevIds.length > 1) {
          const curKey = session.key;
          cleanupSession(true).then(() => {
            showEnd(
              TXT[lang].everyoneLeftTitle,
              TXT[lang].everyoneLeftText,
              TXT[lang].findNew,
              () => startMatch(curKey)
            );
          });
        }
      } else if (count >= size) {
        markStarted(joined.roomId);
      }
    },
    typing: (map) => {
      if (!session) return;
      const me = uid();
      const names = Object.entries(map)
        .filter(([id, on]) => on && id !== me && !session.muted.has(id) && session.members[id])
        .map(([id]) => nameOf(session.members[id]));
      $("#typing").textContent = names.length ? TXT[lang].typing(names) : "";
    },
    message: (id, msg) => {
      if (msg) addMsg(id, msg);
    },
  });

  if (key === "o") {
    session.waitTimerId = setTimeout(async () => {
      if (!session || session.started) return;
      const curKey = session.key;
      await cleanupSession(true);
      showEnd(TXT[lang].noOneTitle, TXT[lang].noOneText, TXT[lang].tryAgain, () => startMatch(curKey));
    }, CFG.matchTimeoutSeconds * 1000);
  } else {
    session.waitTimerId = setTimeout(async () => {
      if (!session || session.started) return;
      if (Object.keys(session.members).length >= 2) {
        markStarted(joined.roomId);
      } else {
        const curKey = session.key;
        await cleanupSession(true);
        showEnd(TXT[lang].noOneTitle, TXT[lang].noOneText, TXT[lang].tryAgain, () => startMatch(curKey));
      }
    }, CFG.groupWaitSeconds * 1000);
  }
}

function openSheet(renderFn) {
  const body = $("#sheetBody");
  body.innerHTML = "";
  renderFn(body);
  $("#sheet").hidden = false;
}

function openPeopleSheet() {
  if (!session) return;
  const me = uid();
  openSheet((body) => {
    const h3 = document.createElement("h3");
    h3.textContent = TXT[lang].people;
    body.appendChild(h3);

    Object.entries(session.members).forEach(([id, prof]) => {
      if (id === me) return;
      const row = document.createElement("div");
      row.className = "row";

      const who = document.createElement("span");
      who.className = "who";
      who.textContent = nameOf(prof);

      const muteBtn = document.createElement("button");
      muteBtn.type = "button";
      muteBtn.className = "btn small ghost";
      const isMuted = session.muted.has(id);
      muteBtn.textContent = isMuted ? TXT[lang].unmuteBtn : TXT[lang].muteBtn;
      muteBtn.onclick = () => {
        if (session.muted.has(id)) {
          session.muted.delete(id);
          toast(TXT[lang].unmuted(nameOf(prof)));
        } else {
          session.muted.add(id);
          toast(TXT[lang].muted(nameOf(prof)));
        }
        openPeopleSheet();
      };

      const repBtn = document.createElement("button");
      repBtn.type = "button";
      repBtn.className = "btn small ghost";
      repBtn.textContent = TXT[lang].reportBtn;
      repBtn.onclick = () => openReportSheet(id, prof);

      row.append(who, muteBtn, repBtn);
      body.appendChild(row);
    });
  });
}

function openReportSheet(targetUid, prof) {
  openSheet((body) => {
    const h3 = document.createElement("h3");
    h3.textContent = TXT[lang].reportTitle(nameOf(prof));
    body.appendChild(h3);

    let selected = "abuse";
    Object.entries(TXT[lang].reasons).forEach(([val, label], i) => {
      const lbl = document.createElement("label");
      lbl.className = "radio";
      const inp = document.createElement("input");
      inp.type = "radio";
      inp.name = "reason";
      inp.value = val;
      inp.checked = i === 0;
      inp.onchange = () => { selected = val; };
      lbl.append(inp, document.createTextNode(label));
      body.appendChild(lbl);
    });

    const sendBtn = document.createElement("button");
    sendBtn.type = "button";
    sendBtn.className = "btn primary";
    sendBtn.textContent = TXT[lang].submitReport;
    sendBtn.onclick = async () => {
      sendBtn.disabled = true;
      await submitReport({
        room: session.roomId,
        targetUid,
        targetName: nameOf(prof),
        reason: selected,
        messages: session.recentMsgs,
      }).catch(() => {});
      $("#sheet").hidden = true;
      toast(TXT[lang].reportSent);
    };
    body.appendChild(sendBtn);
  });
}

const sizesEl = $("#sizes");
CFG.groupSizes.forEach((n) => {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "btn";
  btn.textContent = lang === "bn" ? `${n} জন` : `${n}`;
  btn.onclick = () => startMatch(`g${n}`);
  sizesEl.appendChild(btn);
});

$("#langBtn").onclick = () => {
  lang = lang === "bn" ? "en" : "bn";
  set("lang", lang);
  applyI18n();
  sizesEl.querySelectorAll("button").forEach((btn, i) => {
    const n = CFG.groupSizes[i];
    btn.textContent = lang === "bn" ? `${n} জন` : `${n}`;
  });
};

$("#themeBtn").onclick = () => {
  const cur = document.documentElement.dataset.theme;
  const dark = cur ? cur === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.dataset.theme = dark ? "light" : "dark";
  set("theme", dark ? "light" : "dark");
};

$("#ageYes").onclick = () => { set("age18", "1"); showScreen("s-home"); };
$("#ageNoBtn").onclick = () => { $("#ageNo").hidden = false; };
$("#modeOne").onclick = () => startMatch("o");
$("#modeGroup").onclick = () => showScreen("s-size");
$("#sizeBack").onclick = () => showScreen("s-home");
$("#waitCancel").onclick = async () => { await cleanupSession(true); showScreen("s-home"); };
$("#leaveBtn").onclick = async () => { await cleanupSession(true); showScreen("s-home"); };
$("#peopleBtn").onclick = openPeopleSheet;
$("#sheetClose").onclick = () => { $("#sheet").hidden = true; };
$("#bannerX").onclick = () => { $("#banner").hidden = true; };
$("#endHome").onclick = () => showScreen("s-home");

let typingTimeout = null;
$("#text").addEventListener("input", () => {
  if (!session) return;
  const len = $("#text").value.length;
  const counter = $("#counter");
  if (len >= CFG.maxChars - 60) {
    counter.hidden = false;
    counter.textContent = `${len}/${CFG.maxChars}`;
  } else {
    counter.hidden = true;
  }
  setTyping(session.roomId, true);
  clearTimeout(typingTimeout);
  typingTimeout = setTimeout(() => session && setTyping(session.roomId, false), 1500);
});

$("#composer").onsubmit = async (e) => {
  e.preventDefault();
  if (!session) return;
  const inp = $("#text");
  const x = inp.value.trim();
  if (!x) return;

  if (now() - session.lastSend < CFG.minGapMs) {
    toast(TXT[lang].slowDown);
    return;
  }
  if (hasBlockedContactOrLink(x) || isProfane(x)) {
    toast(TXT[lang].blockedMsg);
    return;
  }

  session.lastSend = now();
  inp.value = "";
  $("#counter").hidden = true;
  setTyping(session.roomId, false);
  try {
    await sendMessage(session.roomId, { c: session.profile.c, a: session.profile.a, x });
  } catch {
    toast(TXT[lang].slowDown);
  }
};

window.addEventListener("offline", () => {
  if (session) toast(TXT[lang].connLost);
});

applyI18n();
if (get("age18") === "1") showScreen("s-home");
else showScreen("s-age");

init().then(() => {
  ready = true;
}).catch(() => {
  ready = false;
  toast(TXT[lang].errorText);
});
