// pages.js - tiny helper for terms.html, privacy.html, rules.html
import { BRAND } from "./config.js";

const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k, v) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } };

let lang = get("lang") === "en" ? "en" : "bn";
function apply() {
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-brand]").forEach((el) => {
    const l = el.closest("[data-l]");
    el.textContent = BRAND[l ? l.dataset.l : lang];
  });
  document.querySelector("#langBtn").textContent = lang === "bn" ? "English" : "বাংলা";
  document.title = document.querySelector(`h1[data-l="${lang}"]`).textContent + " - " + BRAND[lang];
}
document.querySelector("#langBtn").onclick = () => { lang = lang === "bn" ? "en" : "bn"; set("lang", lang); apply(); };
document.querySelector("#themeBtn").onclick = () => {
  const cur = document.documentElement.dataset.theme;
  const dark = cur ? cur === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.dataset.theme = dark ? "light" : "dark";
  set("theme", dark ? "light" : "dark");
};
apply();
