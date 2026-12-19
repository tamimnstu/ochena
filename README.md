# অচেনা (Ochena) - anonymous chat, free to run

Plain HTML/CSS/JS + Firebase (free Spark plan) + GitHub Pages. No build tools, no credit card.

## Files

| File | What it does |
|---|---|
| `index.html`, `style.css`, `app.js` | The website, design and chat logic |
| `firebase.js` | **All database code** + the place you paste your Firebase config |
| `config.js` | **Site name** and timings (20 min, 45 s, 90 s, 500 chars) |
| `profanity.js` | Bad-word lists (Bangla, English, Banglish). Easy to edit |
| `database.rules.json` | Security rules you paste into Firebase |
| `terms.html`, `privacy.html`, `rules.html`, `pages.js` | Info pages |

## Assumptions I made

- There are two queues: One-to-One, and one Group queue (a room holds up to 5). The group starts at once when 5 people are in, or after 45 seconds if 2 or more are there. Change `startSearch("g5", 5)` in `app.js` if you want a different maximum.
- The 45-second group wait counts from when the room was created.
- Names come from your seat number, so nobody in a room shares a name.
- The 24-hour block triggers when **3 different rooms** report the same person.
- A profane message is **blocked** (not masked) and the sender sees a warning.
- Region: choose **Singapore (asia-southeast1)** for Bangladesh (fastest).

---

## Setup, step by step

### Part 1 - Create the Firebase project (about 10 minutes)

1. Go to <https://console.firebase.google.com> and sign in with a Google account.
2. Click **Create a project** → name it (for example `ochena`) → you can turn **Google Analytics off** → **Create project**.
3. **Enable Anonymous login:** left menu **Build → Authentication → Get started → Sign-in method → Anonymous → Enable → Save**.
4. **Create the database:** left menu **Build → Realtime Database → Create Database** → location **Singapore** → choose **Locked mode** → **Enable**.
   (Make sure it says *Realtime Database*, not *Firestore*.)
5. **Paste the rules:** in Realtime Database click the **Rules** tab → delete everything → open `database.rules.json`, copy all of it, paste → **Publish**.
6. **Get your config:** click the gear icon → **Project settings** → scroll to **Your apps** → click the **`</>`** (Web) icon → give a nickname → **Register app**. You will see a block like `const firebaseConfig = { ... }`.
7. Open `firebase.js` and replace the 5 values in `FIREBASE_CONFIG` (`apiKey`, `authDomain`, `databaseURL`, `projectId`, `appId`). If the console does not show `databaseURL`, copy it from the top of the Realtime Database **Data** tab.

> The apiKey is *meant* to be public. Your rules are what protect the data.

### Part 2 - Test on your own computer

The site uses JavaScript modules, so double-clicking `index.html` will **not** work. Use one of these:
- **VS Code:** install the *Live Server* extension → right-click `index.html` → *Open with Live Server*.
- **Python:** open a terminal in the folder, run `python -m http.server 8000`, open <http://localhost:8000>.

### Part 3 - Upload to GitHub and turn on GitHub Pages

1. Create a free account at <https://github.com>.
2. Click **+ → New repository** → name it (e.g. `ochena`) → **Public** → **Create repository**.
3. Click **uploading an existing file** → drag in **all the files** (not a folder inside a folder: `index.html` must be at the top level) → **Commit changes**.
   (You don't need to upload `database.rules.json` or this README, but it's fine to.)
4. Go to **Settings → Pages** → under *Branch* choose **main** and **/ (root)** → **Save**.
5. After 1-2 minutes your site is live at `https://YOUR-USERNAME.github.io/ochena/`.
6. **Back in Firebase:** Authentication → **Settings → Authorized domains → Add domain** → add `YOUR-USERNAME.github.io`. (If login ever fails on the live site, this is the first thing to check.)

### Part 4 - Test with two phones or two tabs

- **Two tabs:** open the site in two tabs of the same browser. Anonymous login is *per browser profile*, so both tabs share one identity and will not match each other. Use a **normal window + a private/incognito window**, or two different browsers (Chrome + Edge).
- **Two phones:** open the live link on both. Pick the same mode and size.
- Use the checklist below.

---

## Testing checklist

Tick each box.

**Setup**
- [ ] 18+ screen appears first. "Yes" opens Home and is remembered after a refresh. "No" blocks.
- [ ] Bangla/English toggle and dark/light toggle work and are remembered.

**Matching**
- [ ] A (One-to-One) and B (One-to-One) are matched and chat starts.
- [ ] A picks Group 3, B picks One-to-One → they do **not** match.
- [ ] A and B both pick Group 3 → they wait together ("2/3"). After about 45 seconds the room starts with 2 people.
- [ ] C picks Group 3 after the room has started → C can still join (until 3 people).
- [ ] With 3 people the room starts immediately (no 45 s wait).
- [ ] Open 3 windows and pick One-to-One in all: two match, the third keeps waiting.
- [ ] Nobody joins for 90 seconds → "No one is online right now" + **Try again** works.

**Leaving**
- [ ] Leave button returns to Home. The others see "X left".
- [ ] Close a tab (don't press Leave): the others see "X left" within a few seconds.
- [ ] In a 2-person room, one person leaves → the other sees "Everyone else left" + **Find new room**.
- [ ] Turn on airplane mode for 1 minute then off: you see "Connection lost".

**Chat**
- [ ] Random colour + animal name, different for each person, in Bangla and English.
- [ ] "X people in room", join/leave notices, typing indicator show correctly.
- [ ] Messages over 500 characters are impossible to type. 1 message per second (send two very fast → "Slow down").
- [ ] Mute hides that person's messages only for you (and unmute brings them back).

**Timers**
- [ ] Countdown starts at 20:00 when the room starts.
- [ ] For quick testing set `roomMinutes: 3` and `warnSeconds: 60` in `config.js`. The gentle prompt appears, then the room closes with "Room time is over".
- [ ] After closing, in Firebase Console → Realtime Database → Data, the `rooms` node is gone.

**Reports**
- [ ] Report → pick a reason → "Report sent". In Console → Data → `reports`, you see room ID, name and last 10 messages.
- [ ] Reporting someone from 3 different rooms (use 3 different private windows as reporters) blocks the reported person: they see "Temporarily blocked" when searching.
- [ ] To undo a test block, delete both `strikes` and `strikeRooms` in the Console.

**Filters** (all should be blocked with a warning)
- [ ] `https://example.com`, `www.test.com`, `abc.com`
- [ ] `me@mail.com`, `@someone`
- [ ] `01712345678`, `০১৭১২৩৪৫৬৭৮`, `017 1234 5678`, `+880 1712-345678`
- [ ] Bad words from your list in Bangla, English and Banglish, also `f u c k`, `fuuuck`, `f*ck`-style tricks
- [ ] Normal sentences with the words `balance`, `class`, `Basra` are **not** blocked.

---

## Free-plan limits to watch (Firebase Spark, checked December 2026)

| Limit | Free amount | What it means for you |
|---|---|---|
| **Simultaneous connections** | **100** | Each open tab/phone = 1 connection. At most **~100 people online at once**. The most important limit. |
| Stored data | 1 GB | Tiny for you: messages are deleted when rooms close. |
| Downloaded data | 10 GB / month | Text chat is small, but every person receives every message in their room. |
| Multiple databases | Not on Spark | Needs the paid Blaze plan. |

Watch it in **Firebase Console → Realtime Database → Usage**.

**When you outgrow it**
1. First, shorten rooms or reduce group sizes to lower traffic.
2. The 100-connection cap is the usual wall. The Firebase fix is the **Blaze** plan (pay-as-you-go, **needs a credit card**, includes the free amounts first). Set a **budget alert** if you do.
3. To stay free, move to another free backend such as **Supabase**: rewrite only `firebase.js` (keep the same exported function names) and port `database.rules.json` into Supabase policies. Check their current free limits first.

## Honest security notes (read this)

- The link/phone/profanity filters run in the browser. A technical person could bypass them. The database rules enforce the 500-character limit, 1-message-per-second, room size, and "write only your own data" on the server. Receivers also hide any bad message they receive, as a second layer.
- Anonymous logins are free to create, so a banned person can return by clearing browser data. This is a limit of "no accounts" on the free plan (server-side blocking needs Cloud Functions, which require the paid plan).
- Reports from colluding users could unfairly block someone. Review `reports` in the Console from time to time.
- If everyone closes their tabs at once, an empty room can be left behind. Nobody can read it (only members can), and it is deleted the next time anyone searches for a room. You can also delete the `rooms` node in the Console at any time.
- **Read your reports** (Console → Realtime Database → `reports`), and keep your contact email on the info pages up to date. Replace `your-email@example.com` in the three info pages, and have a lawyer check Terms and Privacy before a public launch.

## Changing things

- **Site name:** `config.js` → `BRAND`.
- **Timings:** `config.js` → `CFG` (if you change `maxChars` or the message gap, also edit the numbers `500` and `900` in `database.rules.json`).
- **Bad words:** `profanity.js` lists.
- **Colours:** top of `style.css`.
- **Texts:** `TXT` block in `app.js`.
