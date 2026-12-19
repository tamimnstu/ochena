// ============================================================
// profanity.js  -  EASY-TO-EDIT bad word lists (starter list)
// Add or remove words in the three lists below. One word per entry.
//  - English and Banglish: write in lowercase letters.
//  - Short words (3 letters or less) only match as a whole word.
//  - Longer words also match when a word starts with them (fuck -> fucking).
// ============================================================

export const BAD_EN = [
  "fuck", "fucker", "motherfucker", "shit", "bitch", "asshole", "bastard",
  "dick", "cock", "pussy", "slut", "whore", "cunt", "nigger", "nigga",
  "faggot", "retard", "porn", "nudes", "xxx",
];

export const BAD_BANGLISH = [
  "chod", "choda", "chodi", "chodna", "chudi", "chuda", "chudai", "chudbo",
  "magi", "magir", "khanki", "khankir", "harami", "haramjada", "haramzada",
  "kuttar", "shuor", "shuorer", "bal", "baal", "gandu", "gaandu",
  "bokachoda", "bokachuda", "madarchod", "madarchoda", "bhosdi", "bessha",
  "beshya", "hijra", "lund", "lauda",
];

export const BAD_BN = [
  "চোদ", "চুদ", "চোদা", "চুদা", "চুদি", "চোদনা", "চোদন", "খানকি", "খানকিরপোলা",
  "মাগি", "মাগী", "মাগির", "হারামি", "হারামজাদা", "হারামজাদি", "কুত্তা",
  "কুত্তার", "কুত্তি", "শুয়োর", "শুয়োরের", "বেশ্যা", "বেশ্যার", "বাল", "বালের",
  "গান্ডু", "গাণ্ডু", "বোকাচোদা", "মাদারচোদ", "মাদারচোদা", "হিজড়া",
];

// ---------- matcher (you normally don't need to edit below) ----------
const LEET = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", "$": "s", "!": "i" };
const squash = (s) => s.replace(/(.)\1+/g, "$1"); // fuuuck -> fuck
const clean = (s) =>
  s.toLowerCase().replace(/[\u200b-\u200d\ufeff]/g, "").replace(/[013457@$!]/g, (c) => LEET[c]);

const WORDS = [...BAD_EN, ...BAD_BANGLISH, ...BAD_BN].map((w) => squash(w.toLowerCase()));

function tokensOf(text) {
  const raw = clean(text).split(/[^\p{L}\p{M}]+/u).filter(Boolean);
  const out = raw.map(squash);
  // join runs of single letters: "f u c k" -> "fuck"
  let run = "";
  for (const tk of raw.concat([""])) {
    if (tk.length === 1) run += tk;
    else { if (run.length > 2) out.push(squash(run)); run = ""; }
  }
  return out;
}

export function isProfane(text) {
  const tokens = tokensOf(text);
  const glued = squash(tokens.join(""));
  for (const w of WORDS) {
    for (const tk of tokens) {
      if (tk === w) return true;
      if (w.length >= 4 && (tk.startsWith(w) || (w.length >= 5 && tk.includes(w)))) return true;
    }
    if (w.length >= 6 && glued.includes(w)) return true; // words stuck together
  }
  return false;
}
