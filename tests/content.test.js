const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const read = (file) => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
const html = read("src/index.html");
const css = read("styles.css");
const js = read("script.js");

function luminance(hex) {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

function cssVar(name) {
  return css.match(new RegExp(`${name}:\\s*(#[0-9A-Fa-f]{6})`))[1];
}

test("los años en el INM no se exageran (son 8, no 'más de 8')", () => {
  assert.doesNotMatch(html, /Más de 8 años/);
  assert.doesNotMatch(html, /Over 8 years/);
});

test("el texto no insinúa acceso interno al INM", () => {
  assert.doesNotMatch(html, /desde adentro/);
  assert.doesNotMatch(html, /from the inside/);
});

test("nada aparece al hacer scroll: el contenido se ve sin esperar a JavaScript", () => {
  assert.doesNotMatch(html, /data-reveal/);
  assert.doesNotMatch(css, /reveal-ready|is-visible/);
  assert.doesNotMatch(js, /IntersectionObserver\([^)]*\)[\s\S]*is-visible/);
});

test("la entrada del hero solo corre en pantalla y sin movimiento reducido", () => {
  const rules = css.split(/@media screen and \(prefers-reduced-motion: no-preference\)/);
  assert.equal(rules.length, 2, "un solo bloque para la entrada");
  assert.doesNotMatch(rules[0], /html\.m-enter/, "ninguna regla de entrada fuera de ese bloque");
  assert.match(html, /<section class="hero[^"]*" data-enter/);
});

test("al imprimir se ve todo el contenido", () => {
  assert.match(css, /@media print[\s\S]*main > section[^{]*\{[^}]*height: auto/);
});

test("los colores del texto cumplen el contraste", () => {
  const pairs = [
    ["--p-ink", "--p-bg", 7],
    ["--p-ink", "--p-surface", 7],
    ["--p-muted", "--p-bg", 4.5],
    ["--p-muted", "--p-surface", 4.5],
    ["--p-action-ink", "--p-action", 4.5],
    ["--p-action", "--p-bg", 4.5],
    ["--p-inv-ink", "--p-inv-bg", 7],
    ["--p-inv-muted", "--p-inv-bg", 4.5],
    ["--p-inv-action-ink", "--p-inv-action", 4.5],
  ];
  for (const [text, ground, min] of pairs) {
    const ratio = contrast(cssVar(text), cssVar(ground));
    assert.ok(ratio >= min, `${text} sobre ${ground}: ${ratio.toFixed(2)} (mínimo ${min})`);
  }
});
