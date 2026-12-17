// Compara a interface da versão em React antes (5da1103) e depois (83b78ff) da unificação de funções repetidas.
// As duas versões precisam estar rodando (ver o README da pasta); o módulo v-83b78ff.mjs vem de ./preparar.sh.
// Uso: URL_ANTES=http://127.0.0.1:5301/ URL_DEPOIS=http://127.0.0.1:5302/ node comparar-interface.mjs
import { createRequire } from "node:module"; const { chromium } = createRequire(import.meta.url)("playwright");
import * as B from "./v-83b78ff.mjs";
import fs from "node:fs";
const URLS = { antes: process.env.URL_ANTES || "http://127.0.0.1:5301/", depois: process.env.URL_DEPOIS || "http://127.0.0.1:5302/" };
const FILTRO = process.env.FILTRO ? new Set(process.env.FILTRO.split(",")) : null;
const SAIDA = process.env.SAIDA || "resultado-interface.json";
const CHAVE = "degree-path-compass:planejamento:v1";
const LARGURAS = [{ nome: "desktop", width: 1366, height: 900 }, { nome: "celular", width: 390, height: 844, isMobile: true, hasTouch: true }];
const g = B.g;
const engs = g.ENGENHARIAS.map((e) => e.id), turnos = ["matutino", "noturno"];
function estado(eng, turno, momento) {
  const cur = g.curriculo(eng); const dur = g.duracaoPercurso(eng, turno);
  const per = (d) => g.periodoDisciplina(d, turno);
  const base = { periodo: 1, turnoCurso: turno, engenharia: eng, disp: "integral", maxCreditos: 26, maxPesadas: 3,
    ajustesDificuldade: {}, status: {}, tentativas: {}, observacoes: {}, oferta: {}, especializacao: null };
  const aprovarAte = (p) => { for (const d of cur) if (!d.optativa && per(d) <= p) base.status[d.codigo] = "aprovada"; };
  if (momento === "inicio") return base;
  if (momento === "meio") { const p = Math.floor(dur / 2); base.periodo = p; aprovarAte(p); return base; }
  if (momento === "reprovacoes") {
    base.periodo = 2; base.disp = "trabalha-tarde"; aprovarAte(2);
    const rep = cur.filter((d) => !d.optativa && per(d) <= 2).slice(0, 2);
    for (const d of rep) { base.status[d.codigo] = "reprovada"; base.tentativas[d.codigo] = [{ periodoLetivo: "2026.1", codigo: d.codigo, situacao: "reprovado_nota", nota: 3.5 }]; }
    return base;
  }
  if (momento === "historico") {
    base.periodo = null; base.maxPesadas = 2; aprovarAte(3);
    const p4 = cur.filter((d) => !d.optativa && per(d) === 4);
    if (p4[0]) base.status[p4[0].codigo] = "cursando";
    const x = cur.find((d) => !d.optativa && per(d) === 3); if (x) { base.status[x.codigo] = "indeterminada"; base.observacoes[x.codigo] = "aprovação em componente de outro código"; }
    const pend = cur.filter((d) => !d.optativa && per(d) === 5).slice(0, 2);
    for (const d of pend) base.oferta[d.codigo] = { manha: "indisponivel" };
    if (eng === "computacao") base.especializacao = "dados";
    base.ajustesDificuldade = pend[0] ? { [pend[0].codigo]: "leve" } : {};
    return base;
  }
  if (momento === "reta-final") {
    base.periodo = dur - 1; base.disp = "noite"; base.maxPesadas = null; aprovarAte(dur - 2);
    for (const d of cur) if (!d.optativa && per(d) === dur - 1) base.status[d.codigo] = "cursando";
    if (eng === "computacao") base.especializacao = "ia";
    return base;
  }
}
const momentos = ["inicio", "meio", "reprovacoes", "historico", "reta-final"];
const browser = await chromium.launch();
const res = []; fs.mkdirSync(process.env.CAPT || "capturas", { recursive: true });
for (const L of LARGURAS) {
  for (const eng of engs) for (const turno of turnos) for (const m of momentos) {
    const id0 = `${L.nome}-${eng}-${turno}-${m}`; if (FILTRO && !FILTRO.has(id0)) continue;
    const st = estado(eng, turno, m); const out = {};
    const capturar = async (v) => {
      const ctx = await browser.newContext({ viewport: { width: L.width, height: L.height }, isMobile: !!L.isMobile, hasTouch: !!L.hasTouch, reducedMotion: "reduce", deviceScaleFactor: 1 });
      // O estado da situação é posto no sessionStorage antes de a página carregar. As gravações do próprio
      // app nessa chave são ignoradas (no modo dev, o StrictMode gravaria o estado padrão por cima).
      await ctx.addInitScript(([k, s]) => { sessionStorage.setItem(k, s); const o = Storage.prototype.setItem; Storage.prototype.setItem = function (a, x) { if (a === k) return; return o.call(this, a, x); }; }, [CHAVE, JSON.stringify(st)]);
      const page = await ctx.newPage();
      await page.goto(URLS[v]); await page.waitForLoadState("networkidle"); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(600);
      await page.addStyleTag({ content: "*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}" });
      await page.waitForTimeout(150);
      const texto = await page.evaluate(() => document.body.innerText);
      const img = await page.screenshot({ fullPage: true });
      await ctx.close(); return { texto, img };
    };
    for (const v of Object.keys(URLS)) out[v] = await capturar(v);
    // A renderização do Chromium às vezes varia alguns pixels entre duas aberturas da MESMA versão.
    // Quando as imagens diferem, cada versão é capturada de novo (até 3 vezes) e a tela conta como igual
    // se alguma captura de uma versão for idêntica, pixel a pixel, a alguma da outra.
    let tentativas = 1;
    const imgs = { antes: [out.antes.img], depois: [out.depois.img] };
    const algumParIgual = () => imgs.antes.some((a) => imgs.depois.some((b) => Buffer.compare(a, b) === 0));
    while (!algumParIgual() && tentativas < 4) { tentativas++; for (const v of Object.keys(URLS)) imgs[v].push((await capturar(v)).img); }
    out.tentativas = tentativas; out.parIgual = algumParIgual();
    const tIg = out.antes.texto === out.depois.texto, iIg = out.parIgual;
    const id = `${L.nome}-${eng}-${turno}-${m}`;
    if (!tIg || !iIg) { fs.writeFileSync(`${process.env.CAPT || "capturas"}/${id}-antes.png`, out.antes.img); fs.writeFileSync(`${process.env.CAPT || "capturas"}/${id}-depois.png`, out.depois.img); fs.writeFileSync(`${process.env.CAPT || "capturas"}/${id}-antes.txt`, out.antes.texto); fs.writeFileSync(`${process.env.CAPT || "capturas"}/${id}-depois.txt`, out.depois.texto); }
    res.push({ tentativas: out.tentativas, id, largura: L.nome, eng, turno, momento: m, textoIgual: tIg, imagemIgual: iIg, chars: out.antes.texto.length, bytes: out.antes.img.length });
    process.stderr.write(`${id} ${tIg ? "T" : "t!"} ${iIg ? "I" : "i!"}\n`);
  }
}
await browser.close();
const resumo = { textosDistintos: new Set(res.map((r) => r.chars + "-" + r.bytes)).size, situacoes: res.length / LARGURAS.length, telas: res.length, textoIgual: res.filter((r) => r.textoIgual).length, imagemIgual: res.filter((r) => r.imagemIgual).length, imagemIgualNaPrimeira: res.filter((r) => r.imagemIgual && r.tentativas === 1).length };
fs.writeFileSync(SAIDA, JSON.stringify({ resumo, res }, null, 1));
console.log(JSON.stringify(resumo));
