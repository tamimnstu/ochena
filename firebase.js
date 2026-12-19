// ============================================================
// firebase.js  -  ALL database code lives in this one file.
// ============================================================

const FIREBASE_CONFIG = {
  apiKey: "AIzaSyCRcZLKR-KrHBVkW_N7VghI5NsAooQVt-0",
  authDomain: "ochena-96b76.firebaseapp.com",
  databaseURL: "https://ochena-96b76-default-rtdb.asia-southeast1.firebasedatabase.app",
  storageBucket: "ochena-96b76.firebasestorage.app",
  messagingSenderId: "31175505425",
  appId: "1:31175505425:web:57c627d89108934f4ce3b0",
};

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, signInAnonymously, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getDatabase, ref, get, set, update, remove, push, onValue, onChildAdded,
  onDisconnect, runTransaction, serverTimestamp, query, limitToLast,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

const DAY = 86400000;
let auth, db, offset = 0;
const R = (p) => ref(db, p);
const sizeOf = (key) => (key === "o" ? 2 : Number(key.slice(1)));

export const isConfigured = () => !/PASTE/.test(FIREBASE_CONFIG.apiKey);
export const now = () => Date.now() + offset;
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

export async function blockedUntil() {
  const id = uid();
  const snap = await get(R(`strikes/${id}`));
  const live = {};
  const jobs = [];
  snap.forEach((c) => {
    const v = c.val();
    if (now() - v.t > DAY) {
      jobs.push(remove(R(`strikes/${id}/${c.key}`)).catch(() => {}));
      jobs.push(remove(R(`strikeRooms/${id}/${v.r}`)).catch(() => {}));
    } else live[c.key] = v.t;
  });
  await Promise.all(jobs);
  const times = ["s1", "s2", "s3"].map((k) => live[k]);
  if (times.some((x) => x === undefined)) return 0;
  return Math.min(...times) + DAY;
}

async function claimSeat(room, size, id) {
  for (let i = 1; i <= size; i++) {
    try {
      const r = await runTransaction(R(`rooms/${room}/seats/s${i}`), (cur) => (cur === null ? id : undefined));
      if (r.committed && r.snapshot.val() === id) return i;
    } catch (e) {
      return -1;
    }
  }
  return 0;
}

async function armDisconnect(room, seat, id) {
  const b = `rooms/${room}`;
  await onDisconnect(R(`${b}/typing/${id}`)).remove();
  await onDisconnect(R(`${b}/seats/s${seat}`)).remove();
  await onDisconnect(R(`${b}/members/${id}`)).remove();
  await onDisconnect(R(b)).remove();
}

async function takeMember(room, seat, id, profile) {
  try {
    await armDisconnect(room, seat, id);
    await set(R(`rooms/${room}/members/${id}`), profile);
    return true;
  } catch (e) {
    await remove(R(`rooms/${room}/seats/s${seat}`)).catch(() => {});
    return false;
  }
}

export async function joinOrCreate(key, profileFor) {
  const id = uid();
  const size = sizeOf(key);
  const snap = await get(R(`lobby/${key}`));
  const list = [];
  snap.forEach((c) => { list.push({ id: c.key, t: c.val().t || 0 }); });
  list.sort((a, b) => a.t - b.t);

  for (const r of list) {
    if (now() - r.t > 3600000) {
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
      remove(R(`lobby/${key}/${r.id}`)).catch(() => {});
    }
  }

  const roomId = push(R("rooms")).key;
  const profile = profileFor(roomId, 1);
  await armDisconnect(roomId, 1, id);
  await set(R(`rooms/${roomId}`), {
    meta: { key, size, createdAt: serverTimestamp() },
    seats: { s1: id },
    members: { [id]: profile },
  });
  await set(R(`lobby/${key}/${roomId}`), { t: serverTimestamp() });
  return { roomId, seat: 1, profile, created: true };
}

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
  return set(R(`rooms/${room}/startedAt`), serverTimestamp()).catch(() => {});
}

export async function leaveRoom(room, seat, key) {
  const id = uid();
  const b = `rooms/${room}`;
  await Promise.allSettled([
    onDisconnect(R(`${b}/typing/${id}`)).cancel(),
    onDisconnect(R(`${b}/seats/s${seat}`)).cancel(),
    onDisconnect(R(`${b}/members/${id}`)).cancel(),
    onDisconnect(R(b)).cancel(),
  ]);
  await remove(R(`${b}/typing/${id}`)).catch(() => {});
  await remove(R(`${b}/seats/s${seat}`)).catch(() => {});
  await remove(R(`${b}/members/${id}`)).catch(() => {});
  await remove(R(b)).catch(() => {});
  await remove(R(`lobby/${key}/${room}`)).catch(() => {});
}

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
    [`rooms/${room}/last/${id}`]: serverTimestamp(),
  });
}

export function setTyping(room, on) {
  const p = R(`rooms/${room}/typing/${uid()}`);
  return (on ? set(p, true) : remove(p)).catch(() => {});
}

export async function submitReport({ room, targetUid, targetName, reason, messages }) {
  const rid = push(R("reports")).key;
  await set(R(`reports/${rid}`), {
    room, name: targetName.slice(0, 60), reason,
    msgs: JSON.stringify(messages).slice(0, 7500), t: serverTimestamp(),
  });
  const cur = await get(R(`strikes/${targetUid}`));
  for (const slot of ["s1", "s2", "s3"]) {
    if (cur.hasChild(slot)) continue;
    try {
      await update(ref(db), {
        [`strikes/${targetUid}/${slot}`]: { t: serverTimestamp(), r: room },
        [`strikeRooms/${targetUid}/${room}`]: { t: serverTimestamp() },
      });
      break;
    } catch (e) { /* slot taken or already reported */ }
  }
}
