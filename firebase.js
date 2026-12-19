// ============================================================
// firebase.js  -  ALL database code lives in this one file.
// To move to Supabase later, rewrite only this file and keep
// the exported function names the same (app.js will not change).
// ============================================================

// ---------- 1) PASTE YOUR FIREBASE CONFIG HERE (the only place) ----------
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyCRcZLKR-KrHBVkW_N7VghI5NsAooQVt-0",
  authDomain: "ochena-96b76.firebaseapp.com",
  databaseURL: "https://ochena-96b76-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "ochena-96b76",
  appId: "1:31175505425:web:57c627d89108934f4ce3b0",
};
// --------------------------------------------------------------------------

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, signInAnonymously, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getDatabase, ref, get, set, update, remove, push, onValue, onChildAdded,
  onDisconnect, runTransaction, serverTimestamp, query, limitToLast,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

const DAY = 86400000;
let auth, db, offset = 0;
const R = (p) => ref(db, p);
// tag an error with the step that failed (shown on the error screen to help debugging)
const at = (name, p) => Promise.resolve(p).catch((e) => { e.step = e.step || name; throw e; });
const sizeOf = (key) => (key === "o" ? 2 : Number(key.slice(1)));

export const isConfigured = () => !/PASTE/.test(FIREBASE_CONFIG.apiKey);
export const now = () => Date.now() + offset; // server-corrected clock
export const uid = () => auth.currentUser && auth.currentUser.uid;

export async function init() {
  const app = initializeApp(FIREBASE_CONFIG);
  auth = getAuth(app);
  db = getDatabase(app);
  onValue(R(".info/serverTimeOffset"), (s) => { offset = s.val() || 0; });
  await new Promise((resolve, reject) => {
    const off = onAuthStateChanged(auth, (u) => { if (u) { off(); resolve(); } }, reject);
    signInAnonymously(auth).catch(reject);
  });
  return uid();
}

/* ---------------- blocking (reports from different rooms) ---------------- */
// Returns the time (ms) until which this user is blocked, or 0 if not blocked.
export async function blockedUntil() {
  const id = uid();
  const snap = await at("read strikes", get(R(`strikes/${id}`)));
  const live = {};
  const jobs = [];
  snap.forEach((c) => {
    const v = c.val();
    if (now() - v.t > DAY) { // expired: tidy it up
      jobs.push(remove(R(`strikes/${id}/${c.key}`)).catch(() => {}));
      jobs.push(remove(R(`strikeRooms/${id}/${v.r}`)).catch(() => {}));
    } else live[c.key] = v.t;
  });
  await Promise.all(jobs);
  const times = ["s1", "s2", "s3"].map((k) => live[k]);
  if (times.some((x) => x === undefined)) return 0; // fewer than 3 strikes
  return Math.min(...times) + DAY;
}

/* ---------------- matching ---------------- */
// Try to take a seat with a transaction. Two people can never get the same seat.
async function claimSeat(room, size, id) {
  for (let i = 1; i <= size; i++) {
    try {
      const r = await runTransaction(R(`rooms/${room}/seats/s${i}`), (cur) => (cur === null ? id : undefined));
      if (r.committed && r.snapshot.val() === id) return i;
    } catch (e) {
      return -1; // room is gone (or we are not allowed)
    }
  }
  return 0; // room is full
}

// IMPORTANT: Firebase checks the rules when an onDisconnect is REGISTERED, so call this
// only AFTER the seat and member exist. (A crashed tab leaves an empty room behind;
// joinOrCreate sweeps those away the next time someone searches.)
async function armDisconnect(room, seat, id) {
  const b = `rooms/${room}`;
  // order matters: typing first (needs membership), then seat, then member
  await onDisconnect(R(`${b}/typing/${id}`)).remove();
  await onDisconnect(R(`${b}/seats/s${seat}`)).remove();
  await onDisconnect(R(`${b}/members/${id}`)).remove();
}

async function takeMember(room, seat, id, profile) {
  try {
    await set(R(`rooms/${room}/members/${id}`), profile);
    await armDisconnect(room, seat, id);
    return true;
  } catch (e) {
    await remove(R(`rooms/${room}/seats/s${seat}`)).catch(() => {});
    return false;
  }
}

// key: "o" (one-to-one) or "g2".."g5" (group of that size)
// profileFor(roomId, seat) -> {c, a, s}  (random name data, made by app.js)
export async function joinOrCreate(key, profileFor) {
  const id = uid();
  const size = sizeOf(key);
  const snap = await at("read lobby", get(R(`lobby/${key}`)));
  const list = [];
  snap.forEach((c) => { list.push({ id: c.key, t: c.val().t || 0 }); });
  list.sort((a, b) => a.t - b.t); // fill the oldest waiting room first

  for (const r of list) {
    if (now() - r.t > 3600000) { // very old: sweep it away
      remove(R(`rooms/${r.id}`)).catch(() => {});
      remove(R(`lobby/${key}/${r.id}`)).catch(() => {});
      continue;
    }
    const seatsSnap = await get(R(`rooms/${r.id}/seats`)).catch(() => null);
    if (seatsSnap && !seatsSnap.exists()) { // empty leftover room: delete it and move on
      remove(R(`rooms/${r.id}`)).catch(() => {});
      remove(R(`lobby/${key}/${r.id}`)).catch(() => {});
      continue;
    }
    const seat = await claimSeat(r.id, size, id);
    if (seat > 0) {
      const profile = profileFor(r.id, seat);
      if (await takeMember(r.id, seat, id, profile)) {
        get(R(`rooms/${r.id}/seats`)).then((s) => {
          if (s.size >= size) remove(R(`lobby/${key}/${r.id}`)).catch(() => {});
        });
        return { roomId: r.id, seat, profile, created: false };
      }
    } else {
      remove(R(`lobby/${key}/${r.id}`)).catch(() => {}); // full or gone
    }
  }

  // nobody to join: make a new room and wait
  const roomId = push(R("rooms")).key;
  const profile = profileFor(roomId, 1);
  await at("create room", set(R(`rooms/${roomId}`), {
    meta: { key, size, createdAt: serverTimestamp() },
    seats: { s1: id },
    members: { [id]: profile },
  }));
  await at("arm disconnect", armDisconnect(roomId, 1, id));
  await at("write lobby", set(R(`lobby/${key}/${roomId}`), { t: serverTimestamp() }));
  return { roomId, seat: 1, profile, created: true };
}

// True if another waiting room (older than mine) exists - then I should join it
// (stops two people who started at the same moment from waiting in two rooms).
export async function olderRoomExists(key, roomId) {
  const s = await get(R(`lobby/${key}`));
  let mine = null;
  const others = [];
  s.forEach((c) => {
    const o = { id: c.key, t: c.val().t || 0 };
    if (c.key === roomId) mine = o; else others.push(o);
  });
  if (!mine) return false;
  return others.some((o) => o.t < mine.t || (o.t === mine.t && o.id < mine.id));
}

export function markStarted(room) {
  return set(R(`rooms/${room}/startedAt`), serverTimestamp()).catch(() => {}); // first writer wins
}

export async function leaveRoom(room, seat, key) {
  const id = uid();
  const b = `rooms/${room}`;
  await Promise.allSettled([
    onDisconnect(R(`${b}/typing/${id}`)).cancel(),
    onDisconnect(R(`${b}/seats/s${seat}`)).cancel(),
    onDisconnect(R(`${b}/members/${id}`)).cancel(),
  ]);
  await remove(R(`${b}/typing/${id}`)).catch(() => {});
  await remove(R(`${b}/seats/s${seat}`)).catch(() => {});
  await remove(R(`${b}/members/${id}`)).catch(() => {});
  await remove(R(b)).catch(() => {});                       // works only if the room is now empty
  await remove(R(`lobby/${key}/${room}`)).catch(() => {}); // works only if room is gone or full
}

/* ---------------- live room data ---------------- */
// h = { meta(v), started(ts), members(map), typing(map), message(id, msg) }
export function watchRoom(room, h) {
  const b = `rooms/${room}`;
  const offs = [];
  const on = (path, fn) => offs.push(onValue(R(`${b}/${path}`), (s) => fn(s.val()), () => {}));
  on("meta", h.meta);
  on("startedAt", h.started);
  on("members", (v) => h.members(v || {}));
  on("typing", (v) => h.typing(v || {}));
  offs.push(onChildAdded(query(R(`${b}/messages`), limitToLast(100)), (s) => h.message(s.key, s.val()), () => {}));
  return () => offs.forEach((f) => f());
}

export function sendMessage(room, { c, a, x }) {
  const id = uid();
  const key = push(R(`rooms/${room}/messages`)).key;
  return update(ref(db), {
    [`rooms/${room}/messages/${key}`]: { u: id, c, a, x, t: serverTimestamp() },
    [`rooms/${room}/last/${id}`]: serverTimestamp(), // used by the 1-message-per-second rule
  });
}

export function setTyping(room, on) {
  const p = R(`rooms/${room}/typing/${uid()}`);
  return (on ? set(p, true) : remove(p)).catch(() => {});
}

/* ---------------- reports ---------------- */
// messages: last 10 messages [{n, x}] ; stored only for reports.
export async function submitReport({ room, targetUid, targetName, reason, messages }) {
  const rid = push(R("reports")).key;
  await set(R(`reports/${rid}`), {
    room, name: targetName.slice(0, 60), reason,
    msgs: JSON.stringify(messages).slice(0, 7500), t: serverTimestamp(),
  });
  // one "strike" per reported room; 3 strikes = 24h block (see database.rules.json)
  const cur = await get(R(`strikes/${targetUid}`));
  for (const slot of ["s1", "s2", "s3"]) {
    if (cur.hasChild(slot)) continue;
    try {
      await update(ref(db), {
        [`strikes/${targetUid}/${slot}`]: { t: serverTimestamp(), r: room },
        [`strikeRooms/${targetUid}/${room}`]: { t: serverTimestamp() },
      });
      break;
    } catch (e) { /* slot taken or this room already reported them: try next / stop */ }
  }
}

/* ---------------- how many people are online ---------------- */
// Marks me as online (removed automatically when I close the tab) and reports the
// number of online people to cb(n). cb(null) means the count is not available.
export function watchOnline(cb) {
  const me = R(`presence/${uid()}`);
  const offC = onValue(R(".info/connected"), async (s) => {
    if (s.val() !== true) return;
    try { await onDisconnect(me).remove(); await set(me, true); } catch (e) { /* ignore */ }
  });
  const offP = onValue(R("presence"), (s) => cb(s.size), () => cb(null));
  return () => { offC(); offP(); };
}

/* ---------------- self-test (used by check.html) ---------------- */
// Runs every database step once, alone, and reports which one fails.
export async function diagnose(log) {
  const id = uid();
  const room = push(R("rooms")).key;
  const b = `rooms/${room}`;
  const run = async (name, fn) => {
    try { await fn(); log("OK    " + name); return true; }
    catch (e) { log("FAIL  " + name + "   ->   " + (e.code || e.message)); return false; }
  };
  await run("1. read strikes", () => get(R(`strikes/${id}`)));
  await run("2. read lobby", () => get(R("lobby/o")));
  const made = await run("3. create room", () => set(R(b), {
    meta: { key: "o", size: 2, createdAt: serverTimestamp() },
    seats: { s1: id },
    members: { [id]: { c: 0, a: 0, s: "s1" } },
  }));
  if (!made) { log("(stopped: later steps need the room)"); return; }
  await run("4. arm disconnect", () => armDisconnect(room, 1, id));
  await run("5. write lobby", () => set(R(`lobby/o/${room}`), { t: serverTimestamp() }));
  await run("6. read my room", () => get(R(`${b}/meta`)));
  await run("7. mark started", () => set(R(`${b}/startedAt`), serverTimestamp()));
  await run("8. typing", () => set(R(`${b}/typing/${id}`), true));
  await run("9. send message", () => sendMessage(room, { c: 0, a: 0, x: "test" }));
  await run("10. cleanup (leave + delete room)", async () => {
    await leaveRoom(room, 1, "o");
    const gone = await get(R(`${b}/meta`)).then(() => "unknown").catch(() => "gone");
    if (gone === "unknown") throw new Error("room still readable");
  });
}
