// Gera themes/cyber-theme-<cor>.json a partir de themes/cyber-theme.json (o vermelho original),
// trocando só os tons derivados do accent. Fundo, ANSI, cursor e cores de status ficam iguais.
// Também gera as versões claras: cyber-theme-claro.json (vermelho) e cyber-theme-<cor>-claro.json,
// com fundo de papel, ANSI escuros e um accent mais escuro por cor (o neon não tem contraste no claro).
// Uso: node tools/palettes.mjs
import { readFile, writeFile } from "node:fs/promises";

// `accent` no escuro, `light` no claro. O vermelho original (name "") só gera o claro aqui.
export const PRESETS = [
  { name: "laranja", accent: "#ff8a1f", light: "#d9600a" },
  { name: "ambar", accent: "#ffc23d", light: "#b07800" },
  { name: "verde", accent: "#5be08a", light: "#1f9d55" },
  { name: "ciano", accent: "#35d0e6", light: "#0a8fa5" },
  { name: "azul", accent: "#4c8dff", light: "#2563d9" },
  { name: "violeta", accent: "#a879ff", light: "#7b4be0" },
  { name: "magenta", accent: "#ff4fa8", light: "#d6247f" },
];
// Só no claro: superfícies brancas, sem tom de accent, e um grafite como accent.
export const BRANCO = { name: "branco", light: "#2f2a2d", white: true };
export const RED = { name: "", accent: "#f44638", light: "#c62a1f" };

// Base do tema claro: tudo que não depende do accent.
export const LIGHT = {
  paper: "#f6f1ee", // base das misturas (canvas)
  terminal: "#f9f6f2",
  foreground: "#2a2326",
  cursor: "#008b99",
  ansi: [
    "#2a2326", "#c4122f", "#1a7f4b", "#9a6b00", "#1f5fb0", "#a02a9e", "#0b7c86", "#8a8280",
    "#b5adab", "#e0304f", "#2a9d5f", "#b8860b", "#3b7be0", "#b84cd6", "#138f9b", "#14110f",
  ],
  status: { working: "#008b99", blocked: "#e8143f", done: "#c99a00", solid: "#fcee0a", ink: "#14110f" },
};

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (c) => "#" + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
// mix(a, b, t): t de a, (1 - t) de b.
const mix = (a, b, t) => hex(rgb(a).map((v, i) => v * t + rgb(b)[i] * (1 - t)));

// Proporções medidas no vermelho original (#f44638 sobre canvas #0a0b0f).
export function derive(accent, base, fg) {
  const muted = mix(mix(accent, fg, 0.75), base, 0.92);
  const dim = mix(muted, base, 0.77);
  return {
    chrome: mix(accent, base, 0.04),
    surface: mix(accent, base, 0.04),
    raised: mix(accent, base, 0.07),
    popover: mix(accent, base, 0.07),
    hover: mix(accent, base, 0.14),
    selected: mix(accent, base, 0.27),
    border: mix(accent, base, 0.48),
    muted,
    dim,
    idle: dim,
    unknown: mix(dim, base, 0.3),
    accent,
  };
}

// Versão clara: as proporções do escuro, mas a base é o papel e o texto derivado escurece em direção ao foreground.
export function deriveLight(accent, base, fg) {
  const muted = mix(accent, fg, 0.6);
  const dim = mix(muted, base, 0.78);
  return {
    chrome: mix(accent, base, 0.06),
    surface: mix(accent, base, 0.06),
    raised: mix(accent, base, 0.035),
    popover: mix(accent, "#ffffff", 0.03),
    hover: mix(accent, base, 0.14),
    selected: mix(accent, base, 0.25),
    border: mix(accent, base, 0.55),
    muted,
    dim,
    idle: dim,
    unknown: mix(dim, base, 0.4),
    accent,
  };
}

const root = new URL("../themes/", import.meta.url);
const theme = JSON.parse(await readFile(new URL("cyber-theme.json", root), "utf8"));
const base = theme.colors.canvas, fg = theme.colors.foreground;
for (const p of PRESETS) {
  const d = derive(p.accent, base, fg);
  const out = { ...theme, selection: d.selected, colors: { ...theme.colors, ...d } };
  await writeFile(new URL(`cyber-theme-${p.name}.json`, root), JSON.stringify(out, null, 2) + "\n");
  console.log(`cyber-theme-${p.name}.json  accent ${p.accent}`);
}

const L = LIGHT, S = L.status;
for (const p of [RED, ...PRESETS, BRANCO]) {
  const d = deriveLight(p.light, L.paper, L.foreground);
  if (p.white) Object.assign(d, {
    chrome: "#ffffff", surface: "#ffffff", popover: "#ffffff", raised: "#fafafa",
    hover: "#efeeee", selected: "#e0dddd", border: "#b9b3b4",
  });
  const out = {
    background: p.white ? "#ffffff" : L.terminal,
    foreground: L.foreground,
    selection: d.selected,
    cursor: L.cursor,
    ansi: L.ansi,
    colors: {
      canvas: p.white ? "#f3f3f3" : L.paper,
      ...d,
      background: p.white ? "#ffffff" : L.terminal,
      input: S.working,
      foreground: L.foreground,
      accent_foreground: "#ffffff",
      solid: S.solid,
      solid_foreground: S.ink,
      working: S.working,
      blocked: S.blocked,
      done: S.done,
    },
  };
  const file = `cyber-theme${p.name ? "-" + p.name : ""}-claro.json`;
  await writeFile(new URL(file, root), JSON.stringify(out, null, 2) + "\n");
  console.log(`${file}  accent ${p.light}`);
}
