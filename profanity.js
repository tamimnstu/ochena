// ============================================================
// profanity.js  -  EASY-TO-EDIT bad word lists (starter list)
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

const LEET = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", "$": "s", "!": "i" };
const squash = (s) => s.replace(/(.)\1+/g, "$1");
const clean = (s) =>
  s.toLowerCase().replace(/[\u200b-\u200d\ufeff]/g, "").replace(/[013457@$!]/g, (c) => LEET[c]);

const WORDS = [...BAD_EN, ...BAD_BANGLISH, ...BAD_BN].map((w) => squash(w.toLowerCase()));

function tokensOf(text) {
  const raw = clean(text).split(/[^\p{L}\p{M}]+/u).filter(Boolean);
  const out = raw.map(squash);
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
    if (w.length >= 6 && glued.includes(w)) return true;
  }
  return false;
}
