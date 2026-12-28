import { setLanguage } from "../../i18n/i18n";
import { skinSelections } from "../../mochi/skins";
import { OUTFIT_SELECTIONS, outfitLabel, type Outfit } from "../../mochi/wardrobe";
import { drawAvatar, drawHead } from "./avatar";
import { drawFootball, playMotion, WALK_CYCLE } from "./play";
import { drawPlayingAvatar } from "./play-avatar";
import { KIRO_RIG } from "./rig";
import { loadCharacter, loadExtraCharacters } from "./sprites";

const el = (id: string) => document.getElementById(id)!;
const grid = el("grid");
const hero = el("hero") as HTMLCanvasElement;
const track = document.querySelector<HTMLElement>(".track")!;
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
const outfits = [...OUTFIT_SELECTIONS.slice(1), ...skinSelections()] as Outfit[];
const modes = {
  body: ["Спокоен", "Приветствует", "Радуется", "Размышляет", "Хмурится", "Спит", "Слушает", "Удивлён", "Подмигивает"],
  head: ["Спокоен", "Слушает", "Хмурится", "Улыбается", "Спит"],
  walk: ["Левый шаг", "Перенос веса", "Правый шаг", "Перенос веса"],
  football: ["Подготовка", "Замах", "Удар", "Победа", "Возврат мяча"],
};
type Mode = keyof typeof modes;
const modeButtons = document.querySelectorAll<HTMLButtonElement>("[data-mode]");
const nameOf = (id: Outfit) => id === "none" ? "Обычный" : outfitLabel(id);
let mode: Mode = "body";
let outfit: Outfit = "beanie";
let clock = 0;
let mirror = false;
let running = !reduce.matches;
let last = 0;
let raf = 0;
let current = -1;

function timeline() {
  if (mode === "football") return [0, .3, .55, .85, 2.2, 3];
  const step = mode === "walk" ? WALK_CYCLE / 4 : 1.6;
  return Array.from({length: modes[mode].length + 1}, (_, i) => i * step);
}

function render() {
  const times = timeline();
  const t = clock % times[times.length - 1];
  const index = times.findIndex(start => start > t) - 1;
  const ctx = hero.getContext("2d")!;
  const side = hero.width;
  ctx.clearRect(0, 0, side, side);
  ctx.save();
  if (mirror) { ctx.translate(side, 0); ctx.scale(-1, 1); }
  if (mode === "head") {
    drawHead(ctx, [0, 6, 3, 2, 5][index], outfit, side, side);
  } else {
    ctx.fillStyle = "#57446830";
    ctx.beginPath();
    ctx.ellipse(side * (mode === "football" ? .42 : .5), side * .94, side * .19, side * .026, 0, 0, 2 * Math.PI);
    ctx.fill();
    if (mode === "body") {
      ctx.translate(0, Math.sin(clock * 1.65) * side * .008);
      drawAvatar(ctx, index, outfit, side, side);
    } else {
      if (mode === "walk") ctx.translate(0, playMotion(mode, t).bounce * side);
      drawPlayingAvatar(ctx, mode, t, side, side, outfit);
      if (mode === "football") drawFootball(ctx, side, side, t);
    }
  }
  ctx.restore();
  if (index === current) return;
  current = index;
  const fixed = KIRO_RIG.holidayOutfits.includes(outfit) && (mode === "body" || mode === "head");
  const sleeping = mode === "head" ? index === 4 : index === 5;
  el("frame").textContent = fixed && !sleeping ? "В костюме" : modes[mode][index];
  el("counter").textContent = (index + 1) + " / " + modes[mode].length;
  el("note").textContent = fixed ? "Для этого костюма в покое есть две иллюстрации. Киро бодрствует или спит." : "";
  Array.from(track.children).forEach((button, i) => button.setAttribute("aria-pressed", String(i === index)));
}

function tick(now: number) {
  if (last) clock += Math.min(now - last, 100) / 1000;
  last = now;
  render();
  raf = requestAnimationFrame(tick);
}

function play(on: boolean) {
  cancelAnimationFrame(raf);
  last = 0;
  running = on;
  el("play").textContent = on ? "Ⅱ  Пауза" : "▶  Играть";
  if (on && !document.hidden) raf = requestAnimationFrame(tick);
}

function seek(i: number) {
  play(false);
  clock = timeline()[i];
  render();
}

function changeMode(next: Mode) {
  mode = next;
  clock = 0;
  current = -1;
  for (const b of modeButtons) b.setAttribute("aria-pressed", String(b.dataset.mode === next));
  track.replaceChildren(...modes[next].map((label, i) => {
    const button = document.createElement("button");
    button.title = (i + 1) + " · " + label;
    button.setAttribute("aria-label", button.title);
    button.onclick = () => seek(i);
    return button;
  }));
  render();
}

function select(id: Outfit) {
  outfit = id;
  current = -1;
  for (const b of grid.querySelectorAll("button")) b.setAttribute("aria-pressed", String(b.dataset.id === id));
  el("name").textContent = nameOf(id);
  render();
  if (matchMedia("(max-width:700px)").matches) el("name").closest("section")!.scrollIntoView({block:"start"});
}

function setup() {
  setLanguage("ru");
  for (const id of outfits) {
    const button = document.createElement("button");
    const icon = document.createElement("canvas");
    const label = document.createElement("span");
    label.textContent = nameOf(id);
    button.dataset.id = id;
    icon.width = icon.height = 224;
    drawAvatar(icon.getContext("2d")!, 0, id, icon.width, icon.height);
    button.append(icon, label);
    button.onclick = () => select(id);
    grid.append(button);
  }
  el("total").textContent = String(outfits.length);
  const find = el("find") as HTMLInputElement;
  find.oninput = () => {
    const query = find.value.toLowerCase().trim().replaceAll("ё", "е");
    let count = 0;
    for (const b of grid.querySelectorAll("button")) {
      b.hidden = !b.textContent!.toLowerCase().replaceAll("ё", "е").includes(query);
      if (!b.hidden) count++;
    }
    el("total").textContent = String(count);
    el("empty").hidden = !!count;
  };
  el("step").onclick = () => seek((current + 1) % modes[mode].length);
  el("play").onclick = () => play(!running);
  el("rotate").onclick = () => {
    mirror = !mirror;
    el("rotate").setAttribute("aria-pressed", String(mirror));
    render();
  };
  for (const b of modeButtons) b.onclick = () => changeMode(b.dataset.mode as Mode);
  reduce.onchange = () => { if (reduce.matches) play(false); };
  document.addEventListener("visibilitychange", () => play(running));
  changeMode(mode);
  select(outfit);
  play(running);
}

Promise.all([loadCharacter(), loadExtraCharacters()]).then(setup).catch(() => {
  el("name").textContent = "Не удалось загрузить Киро";
});
