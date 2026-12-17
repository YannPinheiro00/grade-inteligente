// Compara as funções do motor de duas versões do index.html, executando-as no próprio site (Chromium/Playwright).
// Uso: node comparar-motor-html.mjs <index-antes.html> <index-depois.html> [N] [saida.json]
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright");
const [A, B, N = "10000", SAIDA = "resultado-motor-html.json"] = process.argv.slice(2);
const fn = fs.readFileSync(new URL("./motor-pagina.js", import.meta.url), "utf8");
const browser = await chromium.launch();
async function rodar(arq) { const p = await browser.newPage(); await p.goto("file://" + path.resolve(arq)); await p.waitForFunction(() => typeof motor === "function");
  const r = await p.evaluate(`(${fn})(${Number(N)})`); await p.close(); return r; }
const ra = await rodar(A), rb = await rodar(B); await browser.close();
const funcoes = [...new Set([...Object.keys(ra.out), ...Object.keys(rb.out)])].filter((f) => f !== "perfil(entrada)");
const porFuncao = {}; let comp = 0, dif = 0; const exemplos = {};
for (const f of funcoes) { const a = ra.out[f] || {}, b = rb.out[f] || {}; const ks = new Set([...Object.keys(a), ...Object.keys(b)]); let d = 0;
  for (const k of ks) { comp++; if (a[k] !== b[k]) { d++; (exemplos[f] ??= []).length < 5 && exemplos[f].push(k); } }
  dif += d; porFuncao[f] = { comparacoes: ks.size, diferencas: d }; }
const entradasIguais = Object.keys(ra.out["perfil(entrada)"] || {}).every((k) => ra.out["perfil(entrada)"][k] === rb.out["perfil(entrada)"]?.[k]);
const res = { errosAntes: ra.erros, errosDepois: rb.erros, antes: A, depois: B, perfis: Number(N), entradasIguais, funcoes: funcoes.length, comparacoes: comp, diferencas: dif, porFuncao, exemplos };
fs.writeFileSync(SAIDA, JSON.stringify(res, null, 1)); console.log(JSON.stringify({ errosAntes: ra.erros, errosDepois: rb.erros, funcoes: funcoes.length, comparacoes: comp, diferencas: dif, entradasIguais, comDiferenca: Object.fromEntries(Object.entries(porFuncao).filter(([, v]) => v.diferencas)) }, null, 1));
