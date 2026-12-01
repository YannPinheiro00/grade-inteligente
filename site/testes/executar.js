// Executa a suíte de testes do index.html no Chromium (Playwright) e grava os resultados em JSON.
// Uso: node site/testes/executar.js [index.html] [pasta das fixtures] [saída.json]
// Sem argumentos, testa site/public/index.html com as fixtures de src/lib/__fixtures__.
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const [, , SITE = path.join(__dirname, "../public/index.html"), FIXDIR = path.join(__dirname, "../../src/lib/__fixtures__"), SAIDA = path.join(__dirname, "resultados.json")] = process.argv;
const URL = "file://" + path.resolve(SITE);
const ajudantes = fs.readFileSync(path.join(__dirname, "ajudantes-pagina.js"), "utf8");
const fx = Object.fromEntries([
  ["bictFormando", "historico-bict-formando"], ["bictAtivo", "historico-bict-ativo"],
  ["engenharia", "historico-engenharia"], ["engenharia2", "historico-engenharia-2"],
].map(([k, f]) => [k, JSON.parse(fs.readFileSync(path.join(FIXDIR, f + ".json"), "utf8"))]));

const unitarios = [...require("./motor.test.js"), ...require("./historico.test.js")];
const { testes: dom } = require("./interface.test.js");

async function novaPagina(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  const erros = [], rede = [];
  page.on("pageerror", (e) => erros.push(e.message));
  page.on("request", (r) => rede.push(r.url()));
  await page.goto(URL);
  await page.waitForLoadState("load");
  return { ctx, page, erros, rede };
}

(async () => {
  const inicio = Date.now();
  const browser = await chromium.launch();
  const versao = browser.version();
  const resultados = [];

  // Testes de unidade: uma página, funções do próprio site.
  const u = await novaPagina(browser);
  await u.page.addScriptTag({ content: ajudantes });
  await u.page.evaluate((f) => { window.FX = f; }, fx);
  for (const tc of unitarios) {
    const t0 = Date.now();
    let erro = null;
    try { await u.page.evaluate((src) => (0, eval)("(" + src + ")")(), tc.f.toString()); }
    catch (e) { erro = String(e.message).split("\n")[0].replace(/^Error: /, ""); }
    resultados.push({ arquivo: tc.arquivo, grupo: tc.grupo, nome: tc.nome, ok: !erro, erro, ms: Date.now() - t0 });
  }
  if (u.erros.length) resultados.push({ arquivo: "motor.test.js", grupo: "Página", nome: "nenhum erro de script durante os testes de unidade", ok: false, erro: u.erros.join("; "), ms: 0 });
  await u.ctx.close();

  // Testes de interface: uma aba nova por teste.
  for (const tc of dom) {
    const t0 = Date.now();
    const p = await novaPagina(browser);
    let erro = null;
    try { await tc.f(p.page, p.erros, p.rede, fx); if (p.erros.length) throw new Error("erro de script: " + p.erros.join("; ")); }
    catch (e) { erro = String(e.message).split("\n")[0].replace(/^Error: /, ""); }
    resultados.push({ arquivo: tc.arquivo, grupo: tc.grupo, nome: tc.nome, ok: !erro, erro, ms: Date.now() - t0 });
    await p.ctx.close();
  }
  await browser.close();

  const resumo = { site: path.relative(process.cwd(), path.resolve(SITE)), chromium: versao, node: process.version, data: new Date().toISOString(), duracaoMs: Date.now() - inicio,
    total: resultados.length, aprovados: resultados.filter((r) => r.ok).length, falhas: resultados.filter((r) => !r.ok).length };
  fs.writeFileSync(SAIDA, JSON.stringify({ resumo, resultados }, null, 2));
  for (const r of resultados) console.log(`${r.ok ? "✓" : "✗"} [${r.arquivo}] ${r.grupo} › ${r.nome}${r.ok ? "" : "\n    → " + r.erro}`);
  console.log(`\n${resumo.aprovados} aprovados, ${resumo.falhas} falhas, ${resumo.total} testes (${(resumo.duracaoMs / 1000).toFixed(1)} s)`);
  process.exit(resumo.falhas ? 1 : 0);
})();
