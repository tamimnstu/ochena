// ============================================================
// config.js  -  the ONE place to change the site name and timings
// ============================================================

// Site name. Change here and it updates everywhere (all pages, both languages).
export const BRAND = { bn: "অচেনা", en: "Ochena" };

// Timings and limits used by the browser.
// NOTE: maxChars (500) and msgGapMs are ALSO enforced in database.rules.json.
// If you change those two, change the rules file too.
export const CFG = {
  roomMinutes: 20,      // how long a room lasts after it starts
  warnSeconds: 120,     // show the "closing soon" prompt this many seconds before the end
  groupWaitSec: 45,     // group rooms start anyway after this wait (with 2+ people)
  giveUpSec: 90,        // show "no one is online" after this wait
  maxChars: 500,
  msgGapMs: 1000,       // one message per second
};
