// Abre duas versões do index.html lado a lado (Chromium/Playwright) em 70 situações
// (7 percursos × 2 turnos × 5 momentos de uso), em duas larguras e nas quatro áreas do site,
// e compara o texto e a imagem de cada tela.
// Uso: node comparar-interface-html.mjs <url-antes> <url-depois> <saida.json> <pasta-capturas>
import { createRequire } from "node:module"; import fs from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const [UA, UB, SAIDA, CAPT] = process.argv.slice(2); fs.mkdirSync(CAPT, { recursive: true });
const URLS = { antes: UA, depois: UB };
const LARGURAS = [{ nome: "desktop", width: 1366, height: 900 }, { nome: "celular", width: 390, height: 844, isMobile: true, hasTouch: true }];
const AREAS = ["grade", "trilha", "progresso", "perfil"];
const MOMENTOS = ["inicio", "meio", "reprovacoes", "historico", "reta-final"];
// Monta o estado da situação com as funções do próprio site (contexto, estadoPadrao).
const montar = ([p, t, m]) => {
  const ctx = contexto(p, t), s = estadoPadrao(); Object.assign(s, { completo: true, percurso: p, turnoCurso: t });
  const aprovarAte = (n) => { for (const c of ctx.cur) if (!c.optativa && c.per <= n) s.status[c.codigo] = "aprovada"; };
  if (m === "inicio") { s.periodo = 1; s.periodoInformado = true; }
  if (m === "meio") { s.periodo = Math.floor(ctx.dur / 2); s.periodoInformado = true; aprovarAte(s.periodo); }
  if (m === "reprovacoes") { s.periodo = 2; s.periodoInformado = true; s.disponibilidade = "trabalha-tarde"; aprovarAte(2);
    for (const c of ctx.cur.filter((c) => !c.optativa && c.per <= 2).slice(0, 2)) { s.status[c.codigo] = "reprovada"; s.reprovou[c.codigo] = true; } }
  if (m === "historico") { s.periodo = null; s.periodoInformado = false; s.maxPesadas = 2; aprovarAte(3);
    const p4 = ctx.cur.find((c) => !c.optativa && c.per === 4); if (p4) s.status[p4.codigo] = "em_andamento";
    const x = ctx.cur.find((c) => !c.optativa && c.per === 3); if (x) { s.status[x.codigo] = "indeterminada"; s.obs[x.codigo] = "aprovação em componente de outro código"; }
    const p5 = ctx.cur.filter((c) => !c.optativa && c.per === 5).slice(0, 2); for (const c of p5) s.ofertas[c.codigo] = { manha: "indisponivel" };
    if (p5[0]) s.dif[p5[0].codigo] = "leve"; if (p === "computacao") s.ramo = "dados";
    s.historico = { origem: "sigaa-pdf", aplicadoEm: "2026-12-01T12:00:00.000Z", curso: null }; }
  if (m === "reta-final") { s.periodo = ctx.dur - 1; s.periodoInformado = true; s.disponibilidade = "noite"; s.maxPesadas = null; aprovarAte(ctx.dur - 2);
    for (const c of ctx.cur) if (!c.optativa && c.per === ctx.dur - 1) s.status[c.codigo] = "em_andamento"; if (p === "computacao") s.ramo = "ia"; }
  sessionStorage.setItem("grade-inteligente:plano", JSON.stringify(s)); return JSON.stringify(s);
};
const browser = await chromium.launch(); const res = [];
const percursos = await (async () => { const p = await browser.newPage(); await p.goto(UB); const r = await p.evaluate(() => P.percursos.map((x) => x.id)); await p.close(); return r; })();
async function capturar(v, L, p, t, m) {
  const ctx = await browser.newContext({ viewport: { width: L.width, height: L.height }, isMobile: !!L.isMobile, hasTouch: !!L.hasTouch, reducedMotion: "reduce", deviceScaleFactor: 1 });
  const page = await ctx.newPage(); await page.goto(URLS[v]); const estado = await page.evaluate(montar, [p, t, m]);
  await page.reload(); // recarregar a aba é o que faz o site ler o plano salvo
  const telas = {};
  for (const a of AREAS) {
    await page.evaluate((a) => { location.hash = "#/" + a; }, a); await page.waitForTimeout(250);
    await page.evaluate(() => document.fonts.ready);
    await page.addStyleTag({ content: "*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}" });
    await page.waitForTimeout(150);
    telas[a] = { texto: await page.evaluate(() => document.body.innerText), img: await page.screenshot({ fullPage: true }) };
  }
  await ctx.close(); return { estado, telas };
}
for (const L of LARGURAS) for (const p of percursos) for (const t of ["matutino", "noturno"]) for (const m of MOMENTOS) {
  const id = `${L.nome}-${p}-${t}-${m}`;
  const caps = { antes: [await capturar("antes", L, p, t, m)], depois: [await capturar("depois", L, p, t, m)] };
  for (const a of AREAS) {
    const tIg = caps.antes[0].telas[a].texto === caps.depois[0].telas[a].texto;
    let iIg = () => caps.antes.some((x) => caps.depois.some((y) => Buffer.compare(x.telas[a].img, y.telas[a].img) === 0));
    // Mesma regra da comparação do React: se a imagem diferir, recaptura cada versão (até 3 vezes no total),
    // porque o Chromium às vezes varia alguns pixels entre duas aberturas da mesma versão.
    let tent = 1; while (tIg && !iIg() && tent < 3) { tent++; caps.antes.push(await capturar("antes", L, p, t, m)); caps.depois.push(await capturar("depois", L, p, t, m)); }
    const imagemIgual = iIg();
    if (!tIg || !imagemIgual) for (const v of ["antes", "depois"]) { fs.writeFileSync(`${CAPT}/${id}-${a}-${v}.png`, caps[v][0].telas[a].img); fs.writeFileSync(`${CAPT}/${id}-${a}-${v}.txt`, caps[v][0].telas[a].texto); }
    res.push({ id: id + "-" + a, largura: L.nome, percurso: p, turno: t, momento: m, area: a, estadoIgual: caps.antes[0].estado === caps.depois[0].estado, textoIgual: tIg, imagemIgual, tentativas: tent, assinatura: caps.antes[0].telas[a].texto.length + "-" + caps.antes[0].telas[a].img.length });
  }
  process.stderr.write(id + " " + res.slice(-4).map((r) => (r.textoIgual ? "T" : "t") + (r.imagemIgual ? "I" : "i")).join(" ") + "\n");
}
await browser.close();
const resumo = { situacoes: res.length / (AREAS.length * LARGURAS.length), telas: res.length, telasDistintas: new Set(res.map((r) => r.assinatura)).size, estadoIgual: res.filter((r) => r.estadoIgual).length,
  textoIgual: res.filter((r) => r.textoIgual).length, imagemIgual: res.filter((r) => r.imagemIgual).length, imagemIgualNaPrimeira: res.filter((r) => r.imagemIgual && r.tentativas === 1).length,
  porArea: Object.fromEntries(AREAS.map((a) => [a, { telas: res.filter((r) => r.area === a).length, textoDif: res.filter((r) => r.area === a && !r.textoIgual).length, imagemDif: res.filter((r) => r.area === a && !r.imagemIgual).length }])) };
fs.writeFileSync(SAIDA, JSON.stringify({ antes: UA, depois: UB, resumo, res }, null, 1)); console.log(JSON.stringify(resumo));
