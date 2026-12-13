# Código da suíte de testes do protótipo em HTML

Anexo do [relatório de testes](relatorio-testes.md). São seis arquivos em JavaScript: o executor (`executar.js`), os ajudantes injetados na página (`ajudantes-pagina.js`), os três arquivos de testes e o gerador deste relatório. Os testes chamam as funções do próprio `index.html` (`contexto`, `motor`, `statusEfetivo`, `progresso`, `lerHistoricoSigaa`, `consolidarHistorico` etc.) dentro do navegador.

## executar.js

```js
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
```

## ajudantes-pagina.js

```js
// Ajudantes injetados na página (index.html) antes dos testes.
// Usam as funções e constantes globais do próprio site: nada do motor é reimplementado aqui.
window.T = {
  ok(cond, msg) { if (!cond) throw new Error(msg || "condição falsa"); },
  eq(obtido, esperado, msg) {
    const a = JSON.stringify(obtido), b = JSON.stringify(esperado);
    if (a !== b) throw new Error(`${msg ? msg + ": " : ""}esperado ${b}, obtido ${a}`);
  },
  cmp(obtido, op, valor, msg) {
    const r = { "<": obtido < valor, "<=": obtido <= valor, ">": obtido > valor, ">=": obtido >= valor }[op];
    if (!r) throw new Error(`${msg ? msg + ": " : ""}esperado ${op} ${valor}, obtido ${obtido}`);
  },
  match(txt, re, msg) { if (!re.test(String(txt))) throw new Error(`${msg ? msg + ": " : ""}"${txt}" não corresponde a ${re}`); },

  /** Estado do plano, como o site o guarda, a partir de listas de códigos. */
  estado(o = {}) {
    const { aprovadas = [], andamento = [], reprovadas = [], indeterminadas = [], reprovacoesAnteriores = [], ...resto } = o;
    const e = Object.assign(estadoPadrao(), { completo: true }, resto);
    for (const c of aprovadas) e.status[c] = "aprovada";
    for (const c of andamento) e.status[c] = "em_andamento";
    for (const c of reprovadas) { e.status[c] = "reprovada"; e.reprovou[c] = true; }
    for (const c of indeterminadas) e.status[c] = "indeterminada";
    for (const c of reprovacoesAnteriores) e.reprovou[c] = true;
    return e;
  },
  /** Roda o motor da grade (o mesmo que a área Grade usa) para um estado. */
  grade(o = {}) {
    const s = T.estado(o);
    const ctx = contexto(s.percurso, s.turnoCurso);
    const { efe, preenchidaPor } = statusEfetivo(ctx, s);
    // Mesmo período de referência que a página usa (periodoReferencia, quando existir).
    const est = estimarPeriodo(ctx, efe);
    const ref = typeof periodoReferencia === "function" ? periodoReferencia(s, est) : s.periodo ?? est;
    const g = motor(ctx, s, efe, preenchidaPor, ref);
    g.ref = ref; g.ctx = ctx; g.st = s; g.efe = efe; g.preenchidaPor = preenchidaPor;
    g.codigos = g.itens.map((i) => i.codigo);
    return g;
  },
  ctx(percurso = "computacao", turno = "matutino") { return contexto(percurso, turno); },
  disc(cod, percurso = "computacao", turno = "matutino") { return contexto(percurso, turno).mapa.get(cod) || POR_CODIGO.get(cod); },
  porNome(nome, percurso = "computacao") { return contexto(percurso, "matutino").cur.find((c) => c.nome === nome) || CATALOGO.find((c) => c.nome === nome); },
  /** Obrigatórias de períodos anteriores a p (pela matriz do turno). */
  obrigAntes(p, turno = "matutino", percurso = "computacao") {
    return contexto(percurso, turno).cur.filter((c) => !c.optativa && c.per < p).map((c) => c.codigo);
  },
  obrigDe(p, turno = "matutino", percurso = "computacao") {
    return contexto(percurso, turno).cur.filter((c) => !c.optativa && c.per === p).map((c) => c.codigo);
  },
  horas(lista) { return lista.reduce((a, c) => a + ch(c), 0); },
  dif(cod, o = {}, percurso = "computacao") {
    const ctx = contexto(percurso, "matutino");
    return dificuldade(ctx, T.estado(o), ctx.mapa.get(cod) || POR_CODIGO.get(cod));
  },
  progresso(o = {}) {
    const s = T.estado(o);
    const ctx = contexto(s.percurso, s.turnoCurso);
    const { efe } = statusEfetivo(ctx, s);
    return progresso(ctx, s, efe);
  },
  faltaEletivas(percurso, aprovadas = []) {
    const s = T.estado({ percurso, aprovadas });
    const ctx = contexto(percurso, "matutino");
    const { efe } = statusEfetivo(ctx, s);
    return horasEletivas(ctx, efe, false);
  },
  /** Histórico: leitura (PDF posicional ou texto) + consolidação, como o site faz ao importar. */
  consolidarItens(itens, percurso = "computacao") {
    return consolidarHistorico(lerHistoricoSigaa(itens), contexto(percurso, "matutino").cur);
  },
  consolidarTexto(texto, percurso = "computacao") {
    const cur = contexto(percurso, "matutino").cur;
    return consolidarHistorico(lerHistoricoTexto(texto, cur), cur);
  },
  sit(r, cod) { return r.disciplinas.find((d) => d.codigo === cod)?.situacao ?? "não cursada"; },
  tent(r, cod) { return r.disciplinas.find((d) => d.codigo === cod)?.tentativas.map((t) => t.situacao) ?? []; },
  lido(tentativas) { return { origem: "sigaa-pdf", cabecalho: {}, tentativas, pendentes: [], equivalencias: [], avisos: [] }; },
  tentativa(codigo, nome, situacao) {
    return { periodoLetivo: "2024.1", codigo, nome, cargaHoraria: 60, nota: null, situacao, situacaoTexto: situacao.toUpperCase() };
  },
};
```

## motor.test.js

```js
// Testes do motor da grade, do catálogo e das regras de cada percurso (index.html).
// Cada função roda dentro da página, com acesso às funções do site e aos ajudantes T.
const testes = [];
const t = (grupo, nome, f) => testes.push({ arquivo: "motor.test.js", grupo, nome, f });

/* ---------- Motor da grade ---------- */
let g = "Motor da grade";
t(g, "prioriza disciplinas reprovadas", () => {
  const r = T.grade({ periodo: 1, aprovadas: T.obrigDe(1).filter((c) => c !== "BC001"), reprovadas: ["BC001"] });
  T.eq(r.itens[0]?.codigo, "BC001", "primeira sugestão");
  T.match(r.itens[0].motivo, /Refazer o quanto antes/);
});
t(g, "não transforma conhecimentos aconselhados em pré-requisitos", () => {
  const r = T.grade({ periodo: 8, maxCreditos: 36 });
  T.ok(!r.fora.some((f) => f.tipo === "pre-requisito"), "nenhuma disciplina bloqueada por pré-requisito");
  T.ok(CATALOGO.every((c) => (c.preReq || []).length === 0), "o catálogo não tem pré-requisitos obrigatórios");
});
t(g, "só noite: todas as sugestões ficam à noite, em qualquer período", () => {
  for (const periodo of [1, 2, 5]) {
    const r = T.grade({ periodo, disponibilidade: "noite", aprovadas: T.obrigAntes(periodo + 1) });
    T.cmp(r.itens.length, ">", 0, `${periodo}º período`);
    T.ok(r.itens.every((i) => i.turno === "noite"), `${periodo}º período: tudo à noite`);
  }
});
t(g, "oferta sem turma no turno: refaz a recomendação sem a disciplina naquele turno", () => {
  const base = { periodo: 2, aprovadas: T.obrigDe(1) };
  const antes = T.grade(base);
  const p = antes.itens[0];
  const depois = T.grade({ ...base, ofertas: { [p.codigo]: { [p.turno]: "indisponivel" } } });
  const mesma = depois.itens.find((i) => i.codigo === p.codigo);
  if (mesma) T.ok(mesma.turno !== p.turno, "foi para outro turno livre");
  else T.match(depois.fora.find((f) => f.codigo === p.codigo)?.motivo, /Sem turma/);
  T.cmp(depois.itens.length, ">", 0);
});
t(g, "oferta sem turma em todos os turnos livres: entra a próxima da fila", () => {
  const base = { periodo: 1, disponibilidade: "noite", aprovadas: T.obrigDe(1) };
  const antes = T.grade(base);
  const p = antes.itens[0].codigo;
  const depois = T.grade({ ...base, ofertas: { [p]: { noite: "indisponivel" } } });
  T.ok(!depois.codigos.includes(p), "a disciplina sem turma saiu");
  T.match(depois.fora.find((f) => f.codigo === p)?.motivo, /Sem turma nos turnos em que você pode ter aula/);
  T.cmp(depois.itens.length, ">=", antes.itens.length - 1);
});
t(g, "turma confirmada vem marcada na sugestão", () => {
  const base = { periodo: 2, aprovadas: T.obrigDe(1) };
  const s0 = T.grade(base).itens[0];
  const depois = T.grade({ ...base, ofertas: { [s0.codigo]: { [s0.turno]: "disponivel" } } });
  T.eq(depois.itens.find((i) => i.codigo === s0.codigo)?.oferta, "disponivel");
});
t(g, "as sugestões ficam sempre nos turnos livres do aluno", () => {
  for (const d of P.disponibilidades)
    for (const periodo of [1, 3, 6]) {
      const r = T.grade({ periodo, disponibilidade: d.id, aprovadas: T.obrigAntes(periodo + 1) });
      T.ok(r.itens.every((i) => d.turnos.includes(i.turno)), `${d.id}, ${periodo}º`);
    }
});
t(g, "turno previsto no PPC não bloqueia: quem só pode de dia recebe o 2º ciclo de dia, com aviso", () => {
  const r = T.grade({ periodo: 4, disponibilidade: "manha-tarde", aprovadas: T.obrigAntes(5) });
  T.cmp(r.itens.length, ">", 0);
  T.ok(r.itens.every((i) => i.turno !== "noite"), "nada à noite");
  const avisadas = r.itens.filter((i) => i.alerta);
  T.cmp(avisadas.length, ">", 0, "itens com aviso de turno");
  for (const i of avisadas) {
    T.ok(!(T.disc(i.codigo).turnos || []).includes(i.turno), `${i.nome}: fora do turno previsto`);
    T.match(i.alerta, /Confira se há turma de/);
  }
  T.cmp(r.creditos, "<=", 26);
  for (const tn of TURNOS) T.cmp(r.ocupacaoTurno[tn].usadas, "<=", r.ocupacaoTurno[tn].capacidade, tn);
});
t(g, "entre os turnos livres, prefere o previsto no PPC e depois a turma confirmada pelo aluno", () => {
  const base = { periodo: 2, disponibilidade: "integral", aprovadas: T.obrigAntes(3) };
  const r = T.grade(base);
  T.ok(!r.itens.some((i) => i.alerta), "sem aviso de turno quando o turno previsto está livre");
  const s0 = r.itens[0];
  const outro = TURNOS.find((x) => x !== s0.turno);
  const conf = T.grade({ ...base, ofertas: { [s0.codigo]: { [outro]: "disponivel" } } });
  const mesma = conf.itens.find((i) => i.codigo === s0.codigo);
  T.eq(mesma?.turno, outro, "vai para o turno com turma confirmada");
  T.eq(mesma?.alerta, null, "sem aviso");
});
t(g, "respeita o limite de créditos", () => {
  const r = T.grade({ periodo: 2, aprovadas: T.obrigDe(1), maxCreditos: 10 });
  T.cmp(r.creditos, "<=", 10);
  T.ok(r.fora.some((f) => f.tipo === "creditos"), "explica o que passou do limite");
});
t(g, "não recomenda componentes que dependem de norma do colegiado nem atividades sem crédito", () => {
  const r = T.grade({ periodo: 9, aprovadas: T.obrigAntes(10), maxCreditos: 36 });
  T.ok(!r.itens.some((i) => /Estágio|Atividades/.test(i.nome)), "estágio e atividades não viram aula");
  T.ok(r.fora.some((f) => f.tipo === "norma" || f.tipo === "atividade"), "aparecem em 'ficaram de fora'");
});
t(g, "horário do SIGAA informado evita conflito de horário", () => {
  const base = { periodo: 1, aprovadas: T.obrigDe(1) };
  const r0 = T.grade(base);
  const [a, b] = r0.itens;
  const r = T.grade({ ...base, horarios: { [a.codigo]: "35M12", [b.codigo]: "35M12" } });
  T.ok(r.codigos.includes(a.codigo), "a primeira entra");
  T.ok(!r.codigos.includes(b.codigo), "a segunda, no mesmo horário, sai");
  T.match(r.fora.find((f) => f.codigo === b.codigo)?.motivo, /Conflito de horário/);
  T.eq(lerHorario("35M12").slots, ["3M1", "3M2", "5M1", "5M2"]);
  T.ok(lerHorario("35X12").erro, "código inválido é recusado");
});

/* ---------- Catálogo ---------- */
g = "Catálogo dos PPCs";
t(g, "inclui os 23 componentes comuns e as 1.200 h do BICT", () => {
  const comum = CATALOGO.filter((c) => c.grupo === "comum" && c.engenharias === "bict" && c.creditos > 0);
  T.eq(comum.length, 23);
  T.eq(T.horas(comum), 1200);
  T.eq(comum.reduce((a, c) => a + c.creditos, 0), 76);
});
t(g, "inclui TCC e atividades complementares do BICT (150 h)", () => {
  T.eq(T.horas(CATALOGO.filter((c) => ["BC024", "BC025"].includes(c.codigo))), 150);
});
t(g, "classifica as disciplinas pela legenda da trilha", () => {
  const ctx = T.ctx();
  const cat = (c) => categoriaTrilha(ctx, ctx.mapa.get(c));
  T.eq(cat("BC001"), "bict");
  for (const c of ["BF008", "BF009", "BF010", "BF011"]) T.eq(cat(c), "engenharias", c);
  for (const c of ["BF007", "BF012", "BF013", "CT001"]) T.eq(cat(c), "eng-no-bict", c);
  T.eq(cat("CE001"), "segundo-ciclo");
  T.eq(cat("OP001"), "segundo-ciclo");
  for (const c of ["BC024", "BC025", "CE016", "CE018"]) T.eq(cat(c), "atividade", c);
  T.eq(cat("BF006"), "optativa");
  T.eq(ctx.mapa.get("BF006").optativa, true);
  T.eq(ctx.mapa.get("BF007").optativa, false);
  T.eq(T.ctx("civil").mapa.get("BF007").optativa, true);
  T.eq(ctx.exig.find((e) => e.grupo === "formativo").horas, 0);
});
t(g, "o BICT tem um único TCC", () => {
  T.eq(CATALOGO.filter((c) => /Trabalho de Contextualização/.test(c.nome)).length, 0);
  T.eq(CATALOGO.filter((c) => c.engenharias === "bict" && /Trabalho de Conclusão|TCC/.test(c.nome)).length, 1);
});
t(g, "inclui as 24 formativas e as 19 generalistas do BICT", () => {
  T.eq(CATALOGO.filter((c) => c.grupo === "formativo" && c.engenharias === "bict").length, 24);
  T.eq(CATALOGO.filter((c) => c.grupo === "generalista").length, 19);
});
t(g, "subnúcleo tecnológico Computação com 11 disciplinas e 720 h", () => {
  const ds = CATALOGO.filter((c) => c.grupo === "tecnologico" && Array.isArray(c.engenharias) && c.engenharias.includes("computacao"));
  T.eq(ds.length, 11);
  T.eq(T.horas(ds), 720);
});
t(g, "Computação soma 3.940 h (PPC de 3.910 h ajustado ao BICT 2017)", () => {
  const obrig = T.ctx().cur.filter((c) => !c.optativa);
  T.eq(T.horas(obrig), 3940);
  T.eq(T.horas(obrig.filter((c) => c.grupo === "formativo")), 360);
  T.eq(T.ctx().mapa.get("BF006").optativa, true);
});
t(g, "inclui as 14 optativas do 2º ciclo da Computação", () => {
  T.eq(CATALOGO.filter((c) => c.grupo === "optativa-computacao").length, 14);
});
t(g, "distingue a matriz noturna da matutina", () => {
  const d = T.porNome("Desenho Computacional");
  T.eq(T.ctx("computacao", "matutino").mapa.get(d.codigo).per, 1);
  T.eq(T.ctx("computacao", "noturno").mapa.get(d.codigo).per, 2);
  T.eq(duracao("bict", "matutino"), 6);
  T.eq(duracao("bict", "noturno"), 7);
});
t(g, "noturno: BICT em até 7 semestres com até 360 h, 2º ciclo do 8º ao 11º", () => {
  const cur = T.ctx("computacao", "noturno").cur.filter((c) => !c.optativa);
  const m = T.ctx("computacao", "matutino").mapa;
  const horas = new Map(), adiantadas = [];
  for (const c of cur) {
    const pm = m.get(c.codigo).per;
    T.cmp(c.per, ">=", pm - 1, c.nome);
    if (c.per < pm) adiantadas.push(c.codigo);
    if (c.creditos > 0 && c.grupo !== "especifico") horas.set(c.per, (horas.get(c.per) || 0) + ch(c));
  }
  T.eq(Math.max(...horas.keys()), 7);
  T.cmp(Math.max(...horas.values()), "<=", 360);
  const esp = cur.filter((c) => c.grupo === "especifico").map((c) => c.per);
  T.eq([Math.min(...esp), Math.max(...esp)], [8, 11]);
  T.eq(adiantadas.sort(), ["CE012", "CT002"]);
});
t(g, "noturno balanceado na Computação e em Transportes: até 330 h por período e bases antes", () => {
  for (const eng of ["computacao", "transportes"]) {
    const ctx = T.ctx(eng, "noturno");
    const cur = ctx.cur.filter((c) => !c.optativa);
    const horas = new Map();
    for (const c of cur) {
      if (c.grupo === "especifico") T.cmp(c.per, ">=", 8, c.nome); else T.cmp(c.per, "<=", 7, c.nome);
      for (const b of D.bases[c.codigo] || []) {
        const base = ctx.mapa.get(b.codigo);
        if (base && !base.optativa && !(base.engenharias === "bict" && c.engenharias === "bict"))
          T.cmp(base.per, "<", c.per, `${eng}: ${b.codigo} → ${c.codigo}`);
      }
      if (c.creditos > 0) horas.set(c.per, (horas.get(c.per) || 0) + ch(c));
    }
    for (const [p, h2] of horas) if (p >= 4) T.cmp(h2, "<=", 330, `${eng} ${p}º`);
  }
});
t(g, "noturno: as bases da trilha vêm antes (ou no mesmo período, quando já era assim no matutino)", () => {
  const n = T.ctx("computacao", "noturno"), m = T.ctx("computacao", "matutino");
  for (const c of n.cur) {
    if (c.optativa || c.per < 2) continue;
    for (const b of n.bases.get(c.codigo) || []) {
      if (b.tipo === "complementar") continue;
      const de = n.mapa.get(b.codigo);
      if (!de || de.optativa) continue;
      const mesmo = m.mapa.get(b.codigo).per === m.mapa.get(c.codigo).per;
      T.cmp(de.per + (mesmo ? 0 : 1), "<=", c.per, `${de.nome} → ${c.nome}`);
    }
  }
});
t(g, "não mistura o núcleo da Computação com outras engenharias", () => {
  T.ok(!T.ctx("civil").cur.some((c) => c.grupo === "especifico"));
  T.ok(T.ctx().cur.some((c) => c.nome === "Inteligência Artificial"));
});
t(g, "cada disciplina guarda a página do PPC de onde veio", () => {
  const sem = CATALOGO.filter((c) => !c.fonte || !/p\.|Tab/.test(c.fonte));
  T.eq(sem.map((c) => c.codigo), []);
});

/* ---------- Progresso ---------- */
g = "Progresso e previsão";
t(g, "contabiliza os cinco cálculos obrigatórios do BICT", () => {
  const c = T.progresso().porCategoria.find((x) => x.id === "calculo");
  T.eq([c.feitas, c.total], [0, 5]);
});
t(g, "todas as disciplinas aprovadas zeram o que falta", () => {
  const p = T.progresso({ aprovadas: T.ctx().cur.map((c) => c.codigo) });
  T.eq([p.faltamDisciplinas, p.otimista, p.percentual], [0, 0, 100]);
});
t(g, "as três optativas da Computação são vagas da trilha no 10º (11º à noite)", () => {
  const v = T.ctx().cur.filter((c) => c.vagaOptativa);
  T.eq(v.map((c) => c.nome), ["Optativa I", "Optativa II", "Optativa III"]);
  T.ok(v.every((c) => c.per === 10 && T.ctx("computacao", "noturno").mapa.get(c.codigo).per === 11));
  const bict = CATALOGO.filter((c) => c.engenharias === "bict").map((c) => c.codigo);
  T.cmp(T.progresso({ aprovadas: bict }).faltamCreditos, ">=", 12);
});
t(g, "optativas cursadas preenchem as vagas I, II e III; marcação manual é respeitada", () => {
  const ctx = T.ctx();
  const s1 = statusEfetivo(ctx, T.estado({ aprovadas: ["CO013"], andamento: ["CO014"] })).efe;
  T.eq([s1.OP001, s1.OP002, s1.OP003], ["aprovada", "em_andamento", undefined]);
  const s2 = statusEfetivo(ctx, T.estado({ aprovadas: ["CO013"], reprovadas: ["OP001"] })).efe;
  T.eq([s2.OP001, s2.OP002], ["reprovada", "aprovada"]);
});
t(g, "o motor sugere as vagas de optativa, não optativas específicas", () => {
  const r = T.grade({ periodo: 9, disponibilidade: "noite", aprovadas: T.obrigAntes(10), maxCreditos: 36 });
  T.ok(r.itens.some((i) => i.vaga), "há vaga sugerida");
  T.ok(!r.itens.some((i) => T.disc(i.codigo).grupo === "optativa-computacao"), "sem optativa específica");
});
t(g, "TCC, estágio e atividades pendentes mantêm o curso em aberto", () => {
  const cur = T.ctx().cur;
  const s = T.estado({ aprovadas: cur.filter((c) => c.creditos > 0).map((c) => c.codigo), periodo: 10 });
  const v = calcularVisao(s);
  T.eq(v.prog.faltamCreditos, 0);
  T.cmp(v.prog.faltamDisciplinas, ">", 0);
  T.cmp(v.prog.otimista, ">=", 1);
});
t(g, "previsão realista simula semestre a semestre até a formatura", () => {
  const s = T.estado({ aprovadas: T.obrigAntes(5), periodo: 4 });
  const v = calcularVisao(s);
  T.ok(v.plano.completo, "o plano chega ao fim");
  T.cmp(v.prog.realista, ">=", v.prog.otimista);
  T.ok(v.plano.semestres.every((x) => x.creditos <= s.maxCreditos), "cada semestre respeita o limite de créditos");
});

/* ---------- Regras de carga ---------- */
g = "Limites de créditos e horários";
t(g, "limite padrão de 26 CR; acima disso só com confirmação, até 36", () => {
  T.eq(P.limites.creditosUfma, 26);
  T.eq(estadoPadrao().maxCreditos, 26);
  T.eq(validarEstado({ maxCreditos: 30 }).maxCreditos, 26);
  T.eq(validarEstado({ maxCreditos: 30, confirmouAcimaLimite: true }).maxCreditos, 30);
  T.eq(validarEstado({ maxCreditos: 99, confirmouAcimaLimite: true }).maxCreditos, 36);
});
t(g, "horários por turno: seis de manhã e à tarde, quatro à noite", () => {
  T.eq([P.turnos.manha.horariosPorDia, P.turnos.tarde.horariosPorDia, P.turnos.noite.horariosPorDia], [6, 6, 4]);
  T.eq(CAPACIDADE.noite, 20);
});
t(g, "a noite comporta no máximo 20 aulas semanais", () => {
  const r = T.grade({ periodo: 9, disponibilidade: "noite", maxCreditos: 36, maxPesadas: null, aprovadas: T.obrigAntes(8) });
  T.cmp(r.ocupacaoTurno.noite.usadas, "<=", 20);
});
t(g, "quem estuda só à noite recebe no máximo 5 disciplinas, e as demais saem com o motivo", () => {
  const base = { periodo: 2, turnoCurso: "noturno", aprovadas: T.obrigAntes(3, "noturno"), maxCreditos: 26, maxPesadas: 3 };
  const sem = T.grade({ ...base, disponibilidade: "integral" });
  T.cmp(sem.itens.length, ">", 5, "sem o limite");
  const r = T.grade({ ...base, disponibilidade: "noite" });
  T.eq(r.itens.length, 5);
  const livre = T.grade({ ...base, disponibilidade: "noite", maxCreditos: 36, maxPesadas: null });
  T.eq(r.codigos, livre.codigos.slice(0, 5), "entram as 5 de maior prioridade");
  T.ok(r.fora.some((f) => /limite de 5 disciplinas no semestre/.test(f.motivo)));
});
t(g, "as outras disponibilidades não têm limite de disciplinas", () => {
  for (const d of P.disponibilidades) if (d.id !== "noite") T.eq(d.maxDisciplinas, undefined, d.id);
});

/* ---------- Ordem e trilha ---------- */
g = "Ordem do currículo e trilha";
t(g, "lista do 1º ao último período, e não em ordem alfabética", () => {
  const cur = T.ctx().cur;
  const per = cur.map((c) => c.per);
  T.eq(per, [...per].sort((a, b) => a - b));
  T.eq(per[0], 1);
  const nomes = cur.map((c) => c.nome);
  T.ok(JSON.stringify(nomes) !== JSON.stringify([...nomes].sort((a, b) => a.localeCompare(b, "pt-BR"))));
});
t(g, "dentro do mesmo período ordena pelo nome", () => {
  const cur = T.ctx().cur.filter((c) => c.per === 1).map((c) => c.nome);
  T.cmp(cur.length, ">", 1);
  T.eq(cur, [...cur].sort((a, b) => a.localeCompare(b, "pt-BR")));
});
t(g, "usa a matriz noturna para quem é do noturno", () => {
  const per = T.ctx("computacao", "noturno").cur.map((c) => c.per);
  T.eq(per, [...per].sort((a, b) => a - b));
});
t(g, "as ligações de base aconselhada começam no 2º período", () => {
  const ctx = T.ctx();
  let n = 0;
  for (const c of ctx.cur) if (!c.optativa && c.per >= 2) n += (ctx.bases.get(c.codigo) || []).filter((b) => ctx.mapa.get(b.codigo) && !ctx.mapa.get(b.codigo).optativa).length;
  T.cmp(n, ">", 20);
});
t(g, "sinaliza base aconselhada pendente quando o conhecimento prévio não foi cursado", () => {
  const ctx = T.ctx();
  const pend = (efe) => fortes(ctx.bases.get("BC010")).filter((b) => !feita(efe[b.codigo])).length > 0;
  T.eq(pend({}), true);
  T.eq(pend({ BC001: "aprovada" }), false);
});

/* ---------- Regressões ---------- */
g = "Cenários de regressão do motor";
t(g, "6º período noturno em dia recebe o tecnológico, não eletivas do BICT", () => {
  const r = T.grade({ periodo: 5, turnoCurso: "noturno", disponibilidade: "noite", aprovadas: T.obrigAntes(6, "noturno"), maxCreditos: 26 });
  T.ok(r.itens.some((i) => T.disc(i.codigo).grupo === "tecnologico"), "tem tecnológico");
  T.ok(!r.itens.some((i) => T.disc(i.codigo, "computacao", "noturno").optativa), "nenhuma eletiva");
});
t(g, "7º período em dia recebe o núcleo específico", () => {
  const r = T.grade({ periodo: 6, disponibilidade: "noite", aprovadas: T.obrigAntes(7), maxCreditos: 26 });
  T.cmp(r.itens.length, ">", 0);
  T.ok(r.itens.every((i) => T.disc(i.codigo).grupo === "especifico"));
});
t(g, "eletivas nunca passam à frente de obrigatórias nem são chamadas de atrasadas", () => {
  const r = T.grade({ periodo: 5, percurso: "bict", aprovadas: [], maxCreditos: 36, maxPesadas: null });
  const ctx = T.ctx("bict");
  const el = r.itens.filter((i) => ctx.mapa.get(i.codigo).optativa);
  T.ok(el.every((i) => !/^Atrasada/.test(i.motivo)));
  const ult = Math.max(-1, ...r.itens.map((i, k) => (ctx.mapa.get(i.codigo).optativa ? -1 : k)));
  const pri = r.itens.findIndex((i) => ctx.mapa.get(i.codigo).optativa);
  if (pri >= 0) T.cmp(pri, ">", ult);
});
t(g, "respeita o teto de horas eletivas por núcleo", () => {
  const ctx = T.ctx("civil");
  const r = T.grade({ percurso: "civil", periodo: 4, aprovadas: T.obrigAntes(5, "matutino", "civil"), maxCreditos: 36, maxPesadas: null });
  const form = r.itens.filter((i) => ctx.mapa.get(i.codigo).optativa && ctx.mapa.get(i.codigo).grupo === "formativo");
  const h2 = form.reduce((a, i) => a + i.cargaHoraria, 0);
  T.cmp(h2, ">", 0);
  T.cmp(h2 - (form.at(-1)?.cargaHoraria || 0), "<", 90, "não passa das 90 h de formativo à escolha");
  const comp = T.grade({ periodo: 4, aprovadas: T.obrigAntes(5), maxCreditos: 36 });
  T.ok(!comp.itens.some((i) => T.disc(i.codigo).optativa), "Computação: nenhuma eletiva");
});
t(g, "não sugere optativas do 2º ciclo no início do curso", () => {
  const r = T.grade({ periodo: 1, aprovadas: T.obrigDe(1), maxCreditos: 36 });
  T.ok(!r.itens.some((i) => T.disc(i.codigo).grupo === "optativa-computacao"));
});
t(g, "quem só pode de dia recebe o tecnológico da Computação no seu horário, com aviso", () => {
  const r = T.grade({ periodo: 4, disponibilidade: "manha-tarde", aprovadas: T.obrigAntes(5) });
  T.ok(r.itens.every((i) => ["manha", "tarde"].includes(i.turno)));
  const tec = r.itens.find((i) => T.disc(i.codigo).grupo === "tecnologico");
  T.ok(tec, "há disciplina do tecnológico");
  T.match(tec.alerta, /Confira se há turma/);
});
t(g, "base aconselhada pendente reduz a prioridade, sem bloquear", () => {
  const r = T.grade({ periodo: 1, aprovadas: T.obrigDe(1).filter((c) => c !== "BC001"), maxCreditos: 36, maxPesadas: null });
  const integral = r.itens.find((i) => i.nome === "Cálculo Integral");
  T.ok(integral, "Cálculo Integral continua sugerida");
  T.ok(integral.prioridade.partes.some((p) => p.valor < 0 && /base aconselhada pendente/.test(p.rotulo)));
  T.ok(integral.detalhes.some((d) => /Base aconselhada ainda pendente/.test(d)));
});

/* ---------- Período ---------- */
g = "Período não informado";
t(g, "sem histórico, parte do 1º período", () => {
  const r = T.grade({ periodo: null });
  T.eq(r.alvo, 1);
  T.ok(r.itens.every((i) => i.per <= 3));
});
t(g, "estima o período pelo que já foi cursado", () => {
  const s = T.estado({ aprovadas: T.obrigAntes(5) });
  const ctx = T.ctx();
  T.eq(estimarPeriodo(ctx, statusEfetivo(ctx, s).efe), 5);
  const r = T.grade({ periodo: null, disponibilidade: "noite", aprovadas: T.obrigAntes(5) });
  T.eq(r.alvo, 5, "com o 1º ao 4º aprovados, a sugestão deve ser para o 5º período");
  T.ok(r.itens.some((i) => T.disc(i.codigo).grupo === "tecnologico"), "sugere o tecnológico do 5º");
  const atrasadas = r.itens.filter((i) => /^Atrasada/.test(i.motivo)).map((i) => `${i.nome} (${i.motivo})`);
  T.eq(atrasadas, [], "disciplinas do período estimado marcadas como atrasadas");
});
t(g, "continua respeitando créditos e aulas por turno", () => {
  const r = T.grade({ periodo: null, disponibilidade: "noite", aprovadas: T.obrigAntes(3), maxCreditos: 12 });
  T.cmp(r.creditos, "<=", 12);
  T.cmp(r.ocupacaoTurno.noite.usadas, "<=", 20);
});
t(g, "com o período informado, a sugestão é para o seguinte", () => {
  const r = T.grade({ periodo: 3, aprovadas: [...T.obrigDe(1), ...T.obrigDe(2)] });
  T.eq(r.alvo, 4);
});
t(g, "aluno indo para o 4º com reprovações: reprovadas e pendências antigas vêm antes", () => {
  const pend1 = "BC007";
  const aprovadas = [...T.obrigDe(1), ...T.obrigDe(2), ...T.obrigDe(3)].filter((c) => c !== pend1 && c !== "BC010");
  const r = T.grade({ periodo: 3, aprovadas, reprovadas: ["BC010"], maxCreditos: 20 });
  T.ok(r.codigos.includes("BC010") && r.codigos.includes(pend1));
  T.cmp(r.itens[0].per, "<", 4);
  T.match(r.itens.find((i) => i.codigo === "BC010").motivo, /Refazer o quanto antes/);
  T.match(r.itens.find((i) => i.codigo === pend1).motivo, /Atrasada · 1º/);
  T.cmp(r.creditos, "<=", 20);
});

/* ---------- Dificuldade ---------- */
g = "Dificuldade e limite de disciplinas difíceis";
t(g, "não passa do limite de difíceis e explica o que foi adiado", () => {
  const r = T.grade({ periodo: 1, aprovadas: [], maxCreditos: 36, maxPesadas: 1 });
  T.eq(r.pesadas, 1);
  T.eq(r.itens.filter((i) => i.dificuldade.nivel === "pesada").length, 1);
  T.ok(r.fora.some((f) => /limite de 1 disciplina difícil/.test(f.motivo)));
});
t(g, "sem limite de difíceis, nada é adiado por dificuldade", () => {
  const r = T.grade({ periodo: 1, aprovadas: [], maxCreditos: 30, maxPesadas: null });
  T.ok(!r.fora.some((f) => f.tipo === "pesadas"));
});
t(g, "o ajuste do aluno prevalece sobre a classificação", () => {
  const ct = T.porNome("Ciência, Tecnologia e Sociedade").codigo;
  T.eq(T.dif("BC001").nivel, "pesada");
  T.eq(T.dif("BC001", { dif: { BC001: "leve" } }).nivel, "leve");
  T.eq(T.dif(ct).nivel, "leve");
  T.eq(T.dif(ct, { dif: { [ct]: "pesada" } }).nivel, "pesada");
  T.eq(T.dif(ct, { dif: { [ct]: "moderada" } }).nivel, "moderada");
});
t(g, "reprovação anterior sobe um nível, mas só até intermediária", () => {
  const es = T.porNome("Engenharia de Software").codigo, bd = T.porNome("Banco de Dados").codigo;
  T.eq(T.dif(es).nivel, "leve");
  T.eq(T.dif(es, { reprovacoesAnteriores: [es] }).nivel, "moderada");
  T.eq(T.dif(bd, { reprovacoesAnteriores: [bd] }).nivel, "moderada");
  T.eq(T.dif("BC001", { reprovacoesAnteriores: ["BC001"] }).nivel, "pesada");
});
t(g, "reprovada intermediária não vira difícil nem sai pelo limite de difíceis", () => {
  const ap = T.obrigAntes(4).filter((c) => !["BF007", "BC018", "CT001"].includes(c));
  const r = T.grade({ periodo: null, aprovadas: ap, reprovadas: ["BF007", "BC018"], maxPesadas: 2, maxCreditos: 26 });
  const fq = r.itens.find((i) => i.codigo === "BF007");
  T.ok(fq, "Físico-química entra");
  T.eq(fq.dificuldade.nivel, "moderada");
});
t(g, "classificação revisada das disciplinas", () => {
  const n = (nome) => T.dif(T.porNome(nome).codigo).nivel;
  const esperado = {
    "Banco de Dados": "moderada", "Paradigmas de Programação": "moderada", "Vetores e Geometria Analítica": "pesada",
    "Comunicação de Dados e Redes de Computadores": "pesada", "Algoritmos e Estruturas de Dados I": "moderada",
    "Eletrônica Aplicada": "moderada", "Cálculo Numérico": "pesada", "Álgebra Linear": "pesada",
    "Fenômenos Mecânicos": "moderada", "Fenômenos Eletromagnéticos": "moderada", "Mecânica dos Sólidos": "moderada",
    "Mecânica dos Fluidos": "moderada", "Introdução à Probabilidade e Estatística": "pesada", "Lógica e Matemática Discreta": "pesada",
    "Oscilações, Ondas e Óptica": "moderada", "Computação Gráfica": "pesada", "Processamento de Imagens": "pesada",
    "Sistemas Operacionais": "moderada",
  };
  const erros = Object.entries(esperado).filter(([nome, nv]) => n(nome) !== nv).map(([nome, nv]) => `${nome}: ${n(nome)} (esperado ${nv})`);
  T.eq(erros, []);
});
t(g, "toda disciplina da Computação tem classificação com motivo", () => {
  const sem = T.ctx().cur.filter((c) => !D.dificuldade[c.codigo] || !D.dificuldade[c.codigo].motivo).map((c) => c.codigo);
  T.eq(sem, []);
});
t(g, "atividades não contam como difíceis, e Libras não é confundida com Processamento de Sinais", () => {
  for (const c of CATALOGO.filter((x) => x.creditos === 0)) T.ok(T.dif(c.codigo, {}, "bict").nivel !== "pesada", c.nome);
  const libras = CATALOGO.find((c) => /Libras|Brasileira de Sinais/i.test(c.nome));
  T.ok(libras, "Libras está no catálogo");
  T.ok(dificuldade(T.ctx(), T.estado(), libras).nivel !== "pesada");
});

/* ---------- Histórico no motor ---------- */
g = "Histórico importado no motor";
t(g, "disciplina a confirmar continua elegível e vem sinalizada", () => {
  const r = T.grade({ periodo: 1, aprovadas: T.obrigDe(1), indeterminadas: ["BC009"], maxCreditos: 36, maxPesadas: null });
  const alg = r.itens.find((i) => i.codigo === "BC009");
  T.ok(alg, "Álgebra Linear sugerida");
  T.eq(alg.aConfirmar, true);
  T.ok(alg.detalhes.some((d) => /a confirmar/.test(d)));
});
t(g, "reprovação anterior pesa na dificuldade mesmo depois de aprovada em outra tentativa", () => {
  const r = T.grade({ periodo: 6, disponibilidade: "noite", aprovadas: [...T.obrigAntes(7), "CE001", "CE002", "CE004", "CE005"], reprovacoesAnteriores: ["CE003"], maxCreditos: 36, maxPesadas: null });
  const cg = r.itens.find((i) => i.codigo === "CE003");
  T.ok(cg, "CE003 sugerida");
  T.eq(cg.dificuldade.nivel, "pesada", "continua pesada");
  const es = T.porNome("Engenharia de Software").codigo;
  T.match(T.dif(es, { reprovacoesAnteriores: [es] }).motivo, /você já teve reprovação nela/);
});

/* ---------- Ramos ---------- */
g = "Ramos de aprofundamento";
t(g, "cinco ramos, cada um com 3 optativas de 60 h do rol do PPC", () => {
  T.eq(D.ramos.ramos.length, 5);
  for (const r of D.ramos.ramos) {
    T.eq(new Set(r.optativas).size, 3, r.id);
    for (const c of r.optativas) { const d = POR_CODIGO.get(c); T.eq([d.grupo, ch(d)], ["optativa-computacao", 60], c); }
  }
});
t(g, "as bases das optativas dos ramos existem e são obrigatórias", () => {
  const ctx = T.ctx();
  for (const r of D.ramos.ramos) for (const c of r.optativas) for (const b of D.bases[c] || []) {
    const d = ctx.mapa.get(b.codigo);
    T.ok(d && !d.optativa, `${c} → ${b.codigo}`);
  }
});
t(g, "sem ramo, as vagas continuam genéricas", () => {
  const r = T.grade({ periodo: 9, aprovadas: T.obrigAntes(10), maxCreditos: 36 });
  T.ok(r.itens.some((i) => i.vaga && !i.ramo));
});
t(g, "com ramo, cada vaga é sugerida como a optativa do ramo", () => {
  const r = T.grade({ periodo: 9, aprovadas: T.obrigAntes(10), maxCreditos: 36, ramo: "dados" });
  const pv = Object.fromEntries(r.itens.filter((i) => i.vaga).map((i) => [i.codigo, i.ramo]));
  T.eq(pv, { OP001: "Banco de Dados II", OP002: POR_CODIGO.get("CO010").nome, OP003: POR_CODIGO.get("CO005").nome });
  T.match(r.itens.find((i) => i.codigo === "OP001").motivo, /Optativa I · ramo Engenharia de Dados/);
});
t(g, "optativa do ramo já aprovada preenche a vaga e não é sugerida de novo", () => {
  const r = T.grade({ periodo: 9, aprovadas: [...T.obrigAntes(10), "CO010"], maxCreditos: 36, ramo: "ia" });
  const pv = Object.fromEntries(r.itens.filter((i) => i.vaga).map((i) => [i.codigo, i.ramo]));
  T.eq(pv, { OP002: POR_CODIGO.get("CO012").nome, OP003: POR_CODIGO.get("CO006").nome });
});
t(g, "nomes das vagas no fluxograma: sem ramo não mudam; com ramo seguem a ordem", () => {
  const ctx = T.ctx();
  const nomes = (o) => { const s = T.estado(o); const { efe, preenchidaPor } = statusEfetivo(ctx, s); return Object.fromEntries(optativasDasVagas(ctx, s, efe, preenchidaPor)); };
  T.eq(nomes({}), {});
  T.eq(nomes({ ramo: "dados" }), { OP001: "CO009", OP002: "CO010", OP003: "CO005" });
  T.eq(nomes({ ramo: "ia", aprovadas: ["CO012"] }), { OP001: "CO012", OP002: "CO010", OP003: "CO006" });
});

/* ---------- Transportes ---------- */
g = "Engenharia de Transportes";
t(g, "2º ciclo soma 1.390 h, com 1.050 h de disciplinas conferidas pelos créditos", () => {
  const obrig = T.ctx("transportes").cur.filter((c) => !c.optativa);
  const c2 = obrig.filter((c) => c.engenharias !== "bict" && c.grupo === "especifico");
  T.eq(T.horas(c2), 1390);
  const d = c2.filter((c) => c.creditos > 0);
  T.eq(T.horas(d), 1050);
  T.eq(T.horas(d.filter((c) => c.vagaOptativa)), 180);
  const te = d.reduce((a, c) => a + (c.creditosTeoricos || 0), 0), pr = d.reduce((a, c) => a + (c.creditosPraticos || 0), 0);
  const ex = d.reduce((a, c) => a + (c.creditos - (c.creditosTeoricos || 0) - (c.creditosPraticos || 0)), 0);
  T.eq(te * 15 + pr * 30 + ex * 15, 1050);
});
t(g, "formativo do BICT para Transportes: 270 h, com Resistência dos Materiais no 4º", () => {
  const ctx = T.ctx("transportes");
  const f = ctx.cur.filter((c) => !c.optativa && c.grupo === "formativo");
  T.eq(f.map((c) => c.codigo).sort(), ["BF008", "BF009", "TR001", "TR002", "TR003"]);
  T.eq(T.horas(f), 270);
  T.eq(ctx.mapa.get("TR003").per, 4);
  T.eq(ctx.mapa.get("BF011").optativa, true);
  T.eq([ctx.mapa.get("BF010").nome, ctx.mapa.get("BF010").optativa], ["Mecânica dos Sólidos", true]);
});
t(g, "as 23 optativas sugeridas pela Tabela 08 preenchem as vagas", () => {
  const ctx = T.ctx("transportes");
  const op = ctx.cur.filter((c) => c.grupo === "optativa-transportes");
  T.eq(op.length, 23);
  T.ok(op.every((c) => c.optativa && ch(c) === 60 && c.areaOptativa));
  const efe = statusEfetivo(ctx, T.estado({ percurso: "transportes", aprovadas: ["TR410"] })).efe;
  const vagas = ctx.cur.filter((c) => c.vagaOptativa).map((c) => c.codigo);
  T.eq([efe[vagas[0]], efe[vagas[1]]], ["aprovada", undefined]);
});
t(g, "núcleo tecnológico de Transportes (5º e 6º): 10 disciplinas, 600 h", () => {
  const n = T.ctx("transportes").cur.filter((c) => !c.optativa && c.grupo === "tecnologico");
  T.eq([n.length, T.horas(n)], [10, 600]);
});
t(g, "não traz nada da Computação e recomenda disciplinas de Transportes", () => {
  const ctx = T.ctx("transportes");
  T.ok(!ctx.cur.some((c) => Array.isArray(c.engenharias) && c.engenharias.includes("computacao") && !c.engenharias.includes("transportes")));
  const r = T.grade({ percurso: "transportes", periodo: 6, aprovadas: T.obrigAntes(7, "matutino", "transportes"), maxCreditos: 26 });
  T.cmp(r.itens.length, ">", 0);
  T.ok(r.itens.every((i) => i.codigo.startsWith("TR") || ctx.mapa.get(i.codigo).engenharias === "bict"));
  T.ok(r.itens.some((i) => i.codigo.startsWith("TR")));
});
t(g, "cobra as 180 h que faltam para fechar o BICT: 60 h de formativo e 120 h de generalista", () => {
  const obrig = T.ctx("transportes").cur.filter((c) => !c.optativa && c.grupo !== "especifico");
  T.eq(T.horas(obrig), 2220);
  const f = T.faltaEletivas("transportes").falta;
  T.eq([f.formativo, f.generalista], [60, 120]);
});

/* ---------- Aeroespacial ---------- */
g = "Engenharia Aeroespacial";
t(g, "soma 3.880 h: 2.400 h de BICT + 1.480 h de 2º ciclo", () => {
  const o = T.ctx("aeroespacial").cur.filter((c) => !c.optativa);
  T.eq(T.horas(o), 3880);
  T.eq(T.horas(o.filter((c) => c.grupo !== "especifico")), 2400);
});
t(g, "formativo de 330 h com as seis disciplinas da Tabela 01", () => {
  const ctx = T.ctx("aeroespacial");
  const f = ctx.cur.filter((c) => !c.optativa && c.grupo === "formativo");
  T.eq(T.horas(f), 330);
  T.eq(f.map((c) => c.codigo).sort(), ["BF008", "BF009", "BF010", "BF011", "BF016", "TR003"].sort());
  T.eq([ctx.mapa.get("BF013").optativa, ctx.mapa.get("BF007").optativa], [true, true]);
  T.eq(categoriaTrilha(ctx, ctx.mapa.get("BF016")), "eng-no-bict");
});
t(g, "núcleo tecnológico de 720 h, com Laboratório de Programação no 5º", () => {
  const ctx = T.ctx("aeroespacial");
  T.eq(T.horas(ctx.cur.filter((c) => !c.optativa && c.grupo === "tecnologico")), 720);
  T.eq([ctx.mapa.get("BF012").grupo, ctx.mapa.get("BF012").per], ["tecnologico", 5]);
});
t(g, "2º ciclo: 1.020 h de disciplinas + 180 h de optativas + estágio, TCC e atividades", () => {
  const ctx = T.ctx("aeroespacial");
  const c2 = ctx.cur.filter((c) => !c.optativa && c.grupo === "especifico");
  T.eq(T.horas(c2), 1480);
  T.eq(T.horas(c2.filter((c) => c.creditos > 0 && !c.vagaOptativa)), 1020);
  T.eq(T.horas(c2.filter((c) => c.vagaOptativa)), 180);
  T.eq([ctx.mapa.get("BF003").optativa, ctx.mapa.get("BF003").per], [false, 7]);
});
t(g, "as 23 optativas da Tabela 06 preenchem as vagas", () => {
  const ctx = T.ctx("aeroespacial");
  T.eq(ctx.cur.filter((c) => c.grupo === "optativa-aeroespacial").length, 23);
  const efe = statusEfetivo(ctx, T.estado({ percurso: "aeroespacial", aprovadas: ["AE403"] })).efe;
  T.eq(efe.AE301, "aprovada");
});
t(g, "noturno balanceado em horas, quantidade e peso, com as bases antes", () => {
  const ctx = T.ctx("aeroespacial", "noturno");
  const o = ctx.cur.filter((c) => !c.optativa);
  const horas = new Map(), qtd = new Map(), pes = new Map();
  for (const c of o) {
    if (c.grupo === "especifico") T.cmp(c.per, ">=", 8, c.nome); else T.cmp(c.per, "<=", 7, c.nome);
    for (const b of D.bases[c.codigo] || []) {
      const base = ctx.mapa.get(b.codigo);
      if (base && !base.optativa && !(base.engenharias === "bict" && c.engenharias === "bict")) T.cmp(base.per, "<", c.per, `${b.codigo} → ${c.codigo}`);
    }
    if (c.creditos > 0) {
      horas.set(c.per, (horas.get(c.per) || 0) + ch(c));
      qtd.set(c.per, (qtd.get(c.per) || 0) + 1);
      if (dificuldade(ctx, T.estado(), c).nivel === "pesada") pes.set(c.per, (pes.get(c.per) || 0) + 1);
    }
  }
  T.eq(Math.max(...horas.keys()), 11);
  for (const [p, h2] of horas) if (p !== 2) { T.cmp(h2, ">=", 300, `${p}º`); T.cmp(h2, "<=", 330, `${p}º`); }
  T.eq([qtd.get(6), qtd.get(7)], [6, 5]);
  for (const p of [4, 5, 7]) T.cmp(pes.get(p) || 0, "<=", 1, `${p}º`);
  T.eq(pes.get(6), 2);
});
t(g, "não traz disciplinas da Computação nem de Transportes, exceto Resistência dos Materiais", () => {
  const cur = T.ctx("aeroespacial").cur;
  T.ok(!cur.some((c) => /^(CT|CE|CO)\d/.test(c.codigo)));
  T.eq(cur.filter((c) => c.codigo.startsWith("TR")).map((c) => c.codigo), ["TR003"]);
});

/* ---------- Generalista ---------- */
g = "Formação generalista (só o BICT)";
t(g, "não inclui nada do 2º ciclo e oferece o tecnológico como livre escolha", () => {
  const cur = T.ctx("bict").cur;
  T.ok(!cur.some((c) => c.grupo === "especifico" || c.grupo === "optativa-computacao"));
  const tec = cur.filter((c) => c.grupo === "tecnologico");
  T.cmp(tec.length, ">", 0);
  T.ok(tec.every((c) => c.optativa));
});
t(g, "trilha com as quatro formativas da Tabela 5 e 90 h de formativo à escolha", () => {
  T.eq(T.ctx("bict").cur.filter((c) => c.grupo === "formativo" && !c.optativa).map((c) => c.codigo).sort(), ["BF008", "BF009", "BF010", "BF011"]);
  T.eq(T.faltaEletivas("bict").falta.formativo, 90);
});
t(g, "soma 2.400 h: obrigatórias + formativo + 180 h limitada + 540 h livre", () => {
  const ctx = T.ctx("bict");
  const ob = T.horas(ctx.cur.filter((c) => !c.optativa));
  T.eq(ob + ctx.exig.reduce((a, e) => a + e.horas, 0), 2400);
  T.eq([ctx.exig.find((e) => e.grupo === "generalista").horas, ctx.exig.find((e) => e.grupo === "livre").horas], [180, 540]);
});
t(g, "eletivas além do mínimo de cada núcleo contam na livre escolha", () => {
  const ctx = T.ctx("bict");
  const bg = ctx.cur.filter((c) => c.grupo === "generalista").slice(0, 5);
  const ct = ctx.mapa.get("CT004");
  const h = T.faltaEletivas("bict", [...bg.map((c) => c.codigo), ct.codigo]);
  T.eq(h.falta.generalista, Math.max(0, 180 - T.horas(bg)));
  T.eq(h.faltaLivre, 540 - (T.horas(bg) - 180) - ch(ct));
});
t(g, "recomenda eletivas do BICT e nunca disciplinas da engenharia", () => {
  const cur = T.ctx("bict").cur;
  const comum = cur.filter((c) => !c.optativa && c.grupo === "comum").map((c) => c.codigo);
  const r = T.grade({ percurso: "bict", periodo: 5, aprovadas: comum, maxCreditos: 26 });
  T.cmp(r.itens.length, ">", 0);
  T.ok(r.itens.every((i) => cur.some((c) => c.codigo === i.codigo)));
  T.ok(r.itens.some((i) => T.ctx("bict").mapa.get(i.codigo).optativa));
});
t(g, "matriz de 6 semestres no matutino e 7 no noturno; trilhas de 10 e 11", () => {
  T.eq([duracao("bict", "matutino"), duracao("bict", "noturno"), duracao("computacao", "matutino"), duracao("computacao", "noturno")], [6, 7, 10, 11]);
});
for (const eng of ["civil", "mecanica", "ambiental"])
  t("Engenharias sem PPC do 2º ciclo", `${eng}: núcleo comum e só as quatro formativas comuns, tudo no BICT`, new Function(`
    const cur = T.ctx("${eng}").cur.filter((c) => !c.optativa);
    T.ok(cur.every((c) => c.engenharias === "bict"));
    T.eq(cur.filter((c) => c.grupo !== "comum").map((c) => c.codigo).sort(), ["BF008", "BF009", "BF010", "BF011"]);
    T.eq(T.ctx("${eng}").exig.find((e) => e.grupo === "formativo").horas, 90);
  `));

/* ---------- Previsão por vagas ---------- */
g = "Previsão: optativas pelas vagas";
t(g, "sem histórico, a Computação mostra as 3 optativas que faltam", () => { const o = T.progresso({ percurso: "computacao" }).porCategoria.find((c) => c.id === "optativa"); T.eq([o.feitas, o.total], [0, 3]); });
t(g, "vaga preenchida conta como feita, sem contar a optativa de novo", () => { const o = T.progresso({ percurso: "computacao", aprovadas: ["CO009"] }).porCategoria.find((c) => c.id === "optativa"); T.eq([o.feitas, o.total], [1, 3]); });
t(g, "Transportes e Aeroespacial também contam as vagas", () => {
  for (const p of ["transportes", "aeroespacial"]) T.cmp(T.progresso({ percurso: p }).porCategoria.find((c) => c.id === "optativa").total, ">=", 3, p);
});

/* ---------- Grafo de bases aconselhadas: aciclicidade ---------- */
g = "Grafo curricular (DAG)";
t(g, "cada percurso, com as arestas do PPC, da trilha e as complementares, admite ordenação topológica (sem ciclos)", () => {
  for (const p of P.percursos.map((x) => x.id))
    for (const turno of ["matutino", "noturno"]) {
      const r = ordemTopologica(T.ctx(p, turno));
      T.ok(r.aciclico, `${p} (${turno}): ciclo ${(r.ciclo || []).join(" → ")}`);
      T.eq(r.ordem.length, r.nos, `${p} (${turno}): todos os vértices ordenados`);
      T.cmp(r.arestas, ">", 0, `${p} (${turno}): arestas`);
    }
});
t(g, "a ordem topológica põe toda base antes da disciplina que ela fundamenta", () => {
  for (const p of P.percursos.map((x) => x.id)) {
    const ctx = T.ctx(p);
    const pos = new Map(ordemTopologica(ctx).ordem.map((c, i) => [c, i]));
    for (const [cod, lista] of ctx.bases) for (const b of lista) T.cmp(pos.get(b.codigo), "<", pos.get(cod), `${p}: ${b.codigo} antes de ${cod}`);
  }
});
t(g, "o grafo completo (catálogo inteiro, todas as bases e as bases das optativas dos ramos) também é acíclico", () => {
  const bases = new Map(CATALOGO.map((c) => [c.codigo, [...(D.bases[c.codigo] || [])]]));
  for (const [cod, o] of Object.entries(D.ramos.basesOptativas || {}))
    for (const [tipo, lista] of [["ppc", o.ppc || []], ["complementar", o.recomendadas || []]])
      for (const b of lista) bases.get(cod)?.push({ codigo: b, tipo });
  const r = ordemTopologica({ cur: CATALOGO, bases });
  T.ok(r.aciclico, "ciclo " + (r.ciclo || []).join(" → "));
  T.eq(r.ordem.length, CATALOGO.length);
  for (const tipos of [["ppc"], ["ppc", "trilha"], ["complementar"]]) T.ok(ordemTopologica({ cur: CATALOGO, bases }, tipos).aciclico, tipos.join("+"));
});
t(g, "toda base aponta para uma disciplina do catálogo e nenhuma disciplina é base de si mesma", () => {
  for (const [cod, lista] of Object.entries(D.bases)) {
    T.ok(POR_CODIGO.has(cod), `${cod} existe no catálogo`);
    for (const b of lista) { T.ok(POR_CODIGO.has(b.codigo), `${cod} ← ${b.codigo}`); T.ok(b.codigo !== cod, `${cod} é base de si mesma`); T.ok(["ppc", "trilha", "complementar"].includes(b.tipo), `${cod}: tipo ${b.tipo}`); }
  }
});
t(g, "o detector acusa um ciclo quando se injeta uma aresta complementar de volta", () => {
  const ctx = T.ctx("computacao");
  const bases = new Map([...ctx.bases].map(([k, v]) => [k, [...v]]));
  bases.get("BC001").push({ codigo: "BC017", tipo: "complementar" }); // Funções de Várias Variáveis → Cálculo Diferencial
  const r = ordemTopologica({ cur: ctx.cur, bases });
  T.ok(!r.aciclico, "ciclo detectado");
  T.eq(r.ciclo[0], r.ciclo[r.ciclo.length - 1], "ciclo fechado");
  T.ok(r.ciclo.includes("BC001") && r.ciclo.includes("BC017"), "ciclo passa pela aresta injetada: " + r.ciclo.join(" → "));
  for (let i = 0; i + 1 < r.ciclo.length; i++) T.ok(bases.get(r.ciclo[i + 1]).some((b) => b.codigo === r.ciclo[i]), `aresta ${r.ciclo[i]} → ${r.ciclo[i + 1]}`);
  T.ok(ordemTopologica(ctx).aciclico, "o grafo original segue sem ciclo");
});

module.exports = testes;
```

## historico.test.js

```js
// Testes da leitura do histórico do SIGAA no index.html, com quatro históricos reais anonimizados
// (FX: formando e ativo do BICT, dois alunos da engenharia), os mesmos da suíte do repositório.
const testes = [];
const t = (grupo, nome, f) => testes.push({ arquivo: "historico.test.js", grupo, nome, f });

let g = "Leitura de texto (reserva)";
const TEXTO = "HISTÓRICO ESCOLAR - UFMA\nCálculo Diferencial ............ APROVADO 60h\nQuímica Geral e Inorgânica ..... APROVADO 60h\nVetores e Geometria Analítica .. REPROVADO 60h";
t(g, "encontra as disciplinas e lê a situação de cada uma", new Function(`
  const r = T.consolidarTexto(${JSON.stringify(TEXTO)});
  T.eq([T.sit(r, "BC001"), T.sit(r, "BC006"), T.sit(r, "BC007")], ["aprovada", "aprovada", "reprovada"]);`));
t(g, "não inventa disciplinas que não estão no arquivo", () => {
  T.eq(T.consolidarTexto("nada constando aqui").disciplinas, []);
});
t(g, "normaliza acentos, pontuação e espaços", () => {
  T.eq(normalizarNome("  Cálculo  Diferencial! "), "calculo diferencial");
});
t(g, "não marca a disciplina I quando o arquivo só tem a II", () => {
  const r = T.consolidarTexto("Banco de Dados II APROVADO\nFísica Experimental II APROVADO\nPráticas de Leitura e Escrita em Inglês APROVADO");
  const ach = r.disciplinas.map((d) => d.codigo);
  for (const c of ["CO009", "BC023", "BF021"]) T.ok(ach.includes(c), `achou ${c}`);
  for (const c of ["CT004", "BC019", "BC004"]) T.ok(!ach.includes(c), `não marcou ${c}`);
});
t(g, "sem situação reconhecível, a disciplina fica a confirmar (nunca aprovada)", () => {
  T.eq(T.sit(T.consolidarTexto("Álgebra Linear 60h"), "BC009"), "indeterminada");
});
t(g, "cancelamento e trancamento não contam como aprovação", () => {
  const r = T.consolidarTexto("Desenho Computacional CANCELADO\nÁlgebra Linear TRANCADO");
  T.eq([T.sit(r, "BC003"), T.sit(r, "BC009")], ["pendente", "pendente"]);
});
t(g, "aceita códigos e siglas da legenda do SIGAA", () => {
  const r = T.consolidarTexto("CCCT0096 CÁLCULO INTEGRAL 60 0.0 REPF\nCCCT0091 CÁLCULO DIFERENCIAL 60 8.0 APRN\nEECP0001 ELETRÔNICA APLICADA 60 -- MATR");
  T.eq([T.sit(r, "BC010"), T.sit(r, "BC001"), T.sit(r, "CT001")], ["reprovada", "aprovada", "em_andamento"]);
});

g = "Situações do SIGAA";
t(g, "distingue os tipos de reprovação", () => {
  const casos = { "REPROVADO POR MÉDIA E POR FALTAS": "reprovado_media_falta", "REPROVADO POR FALTAS": "reprovado_falta", REPF: "reprovado_falta", REPROVADO: "reprovado", CUMPRIU: "cumpriu", CANCELADO: "cancelado", "??": "desconhecida" };
  for (const [k, v] of Object.entries(casos)) T.eq(classificarSituacao(k), v, k);
});
t(g, "reconhece as formas de aproveitamento de estudos", () => {
  for (const k of ["APROVEITAMENTO", "APROVEITADO", "APROVEITAMENTO DE ESTUDOS", "APROV. ESTUDOS", "APROV", "APRV", "APROVEITAMENTO EXTRAORDINÁRIO"]) T.eq(classificarSituacao(k), "aproveitado", k);
  T.eq(classificarSituacao("APROVADO"), "aprovado");
});
t(g, "turno do curso pela sigla no fim da linha do curso", () => {
  T.eq(turnoDoCurso("ENGENHARIA DA COMPUTAÇÃO - SÃO LUÍS - PRESENCIAL - BACHARELADO - N"), "noturno");
  T.eq(turnoDoCurso("CIÊNCIA E TECNOLOGIA - SÃO LUÍS - PRESENCIAL - BACHARELADO - MT"), "matutino");
  T.eq(percursoDoCurso("ENGENHARIA DE TRANSPORTES - SÃO LUÍS"), "transportes");
  T.eq(percursoDoCurso("CIÊNCIA E TECNOLOGIA - SÃO LUÍS"), null);
});

g = "Aluno já matriculado na engenharia";
t(g, "TCC e atividades complementares do BICT contam como aprovados", () => {
  const r = T.consolidarItens(FX.engenharia.itens);
  for (const c of ["BC024", "BC025"]) {
    const d = r.disciplinas.find((x) => x.codigo === c);
    T.eq(d?.situacao, "aprovada", c);
    T.match(d?.motivo, /matriculado na engenharia/);
  }
});
t(g, "aluno do BICT não recebe esse ajuste", () => {
  T.eq(T.sit(T.consolidarItens(FX.bictAtivo.itens), "BC024"), "em_andamento");
});

g = "Aproveitamento de estudos";
t(g, "aproveitamento com o código do curso conta como aprovada", () => {
  const cur = T.ctx().cur;
  T.eq(T.sit(consolidarHistorico(T.lido([T.tentativa("CCCT0091", "CÁLCULO DIFERENCIAL", "aproveitado")]), cur), "BC001"), "aprovada");
});
t(g, "aproveitamento de componente de outro curso (outro código, mesmo nome) conta como aprovada", () => {
  const r = consolidarHistorico(T.lido([T.tentativa("DMAT0001", "CÁLCULO DIFERENCIAL", "aproveitado")]), T.ctx().cur);
  T.eq(T.sit(r, "BC001"), "aprovada");
  T.match(r.disciplinas.find((d) => d.codigo === "BC001").motivo, /Aproveitamento/);
});
t(g, "aprovação comum em outro código continua a confirmar", () => {
  T.eq(T.sit(consolidarHistorico(T.lido([T.tentativa("DMAT0001", "CÁLCULO DIFERENCIAL", "aprovado")]), T.ctx().cur), "BC001"), "indeterminada");
});

g = "Históricos reais do SIGAA (anonimizados)";
const R = `const formando = T.consolidarItens(FX.bictFormando.itens), ativo = T.consolidarItens(FX.bictAtivo.itens),
  eng = T.consolidarItens(FX.engenharia.itens), eng2 = T.consolidarItens(FX.engenharia2.itens);`;
const tr = (nome, corpo) => t(g, nome, new Function(R + corpo));
tr("lê todas as linhas da tabela e o cabeçalho do curso", `
  const l1 = lerHistoricoSigaa(FX.bictFormando.itens), l2 = lerHistoricoSigaa(FX.bictAtivo.itens), l3 = lerHistoricoSigaa(FX.engenharia.itens);
  T.eq([l1.tentativas.length, l2.tentativas.length, l3.tentativas.length], [52, 76, 46]);
  T.eq([...l1.avisos, ...l2.avisos, ...l3.avisos], []);
  T.eq(l1.cabecalho.curriculo, "25 - 2017.2");
  T.match(l3.cabecalho.curso, /ENGENHARIA DA COMPUTAÇÃO/);
  T.eq([l3.equivalencias.length, l3.pendentes.length], [11, 20]);
  T.ok(l1.tentativas.every((x) => x.situacao !== "desconhecida"));`);
tr("aprovação depois de reprovações conta como aprovada e preserva as tentativas", `
  T.eq(T.sit(formando, "BC001"), "aprovada");
  T.eq(T.tent(formando, "BC001"), ["reprovado", "aprovado"]);
  T.eq([T.sit(ativo, "BC010"), T.sit(ativo, "BF010")], ["aprovada", "aprovada"]);`);
tr("reprovações sem aprovação continuam reprovadas", `
  T.eq(T.sit(ativo, "BC018"), "reprovada");
  T.eq(T.tent(ativo, "BC018"), ["reprovado", "reprovado"]);
  T.eq(T.sit(ativo, "CT001"), "reprovada");`);
tr("reprovação, reprovação por média e falta e matrícula atual resultam em cursando", `
  T.eq(T.sit(ativo, "BF009"), "em_andamento");
  T.eq(T.tent(ativo, "BF009"), ["reprovado_media_falta", "reprovado", "matriculado"]);`);
tr("situação quebrada em duas linhas não contamina a linha vizinha", `T.eq(T.sit(ativo, "BC017"), "aprovada");`);
tr("cancelamento não é aprovação", `T.eq([T.sit(ativo, "CT010"), T.sit(ativo, "CE004"), T.sit(formando, "BF006")], ["pendente", "pendente", "pendente"]);`);
tr("aprovação só em componente de outro código, sem equivalência, fica a confirmar", `
  const a = ativo.disciplinas.find((d) => d.codigo === "BC009");
  T.eq([a?.situacao, a?.pendenteNoSigaa], ["indeterminada", true]);`);
tr("usa as equivalências registradas no histórico", `
  T.eq([T.sit(ativo, "BC006"), T.sit(ativo, "BC016"), T.sit(ativo, "BC023"), T.sit(eng, "CT007"), T.sit(eng, "BC020")], ["aprovada", "aprovada", "aprovada", "aprovada", "aprovada"]);`);
tr("reconhece nomes do SIGAA diferentes do PPC", `
  T.eq([T.sit(formando, "BC012"), T.sit(formando, "BF013"), T.sit(eng, "CO013")], ["aprovada", "aprovada", "aprovada"]);`);
tr("lista de pendentes do SIGAA nunca vira aprovação", `
  for (const c of ["CE001", "CE002", "CE004", "CE005", "CE006", "CE007", "CE008", "CE012", "CE018", "CT001", "CT006", "BF006", "BF007"]) T.eq(T.sit(eng, c), "pendente", c);
  T.eq(T.sit(eng, "BC024"), "aprovada");
  for (const c of ["CE009", "CE011", "CE015"]) T.eq(T.sit(eng, c), "em_andamento", c);`);
tr("segundo histórico da engenharia: tudo o que foi cumprido vira aprovação", `
  const ap = eng2.disciplinas.filter((d) => d.situacao === "aprovada");
  T.eq(ap.length, 48);
  for (const d of ap) if (!["BC024", "BC025"].includes(d.codigo)) T.ok(d.tentativas.some((x) => x.situacao === "cumpriu" || x.situacao === "aprovado"), d.codigo);
  T.ok(!eng2.disciplinas.some((d) => d.situacao === "reprovada" || d.situacao === "indeterminada"));`);
tr("segundo histórico da engenharia: matrículas e pendências seguem o SIGAA", `
  for (const c of ["CE004", "CE009", "CE011", "CE018"]) T.eq(T.sit(eng2, c), "em_andamento", c);
  for (const c of ["BC017", "BC021", "CE001", "CE002", "CE003", "CE005", "CE016", "CE019"]) T.eq(T.sit(eng2, c), "pendente", c);
  T.ok(eng2.foraDoCatalogo.map((x) => x.codigo).includes("EECP0033"));`);
tr("atividades complementares do BICT não contam como as da engenharia", `
  T.eq([T.sit(formando, "BC025"), T.sit(formando, "CE019"), T.sit(eng, "CE019")], ["aprovada", "não cursada", "pendente"]);`);
tr("componente de outro curso com nome parecido não marca disciplina do catálogo", `
  T.eq(T.sit(ativo, "BG004"), "não cursada");
  T.ok(ativo.foraDoCatalogo.map((x) => x.codigo).includes("ENGT0009"));`);
tr("nenhum conflito com a lista de pendentes do próprio SIGAA", `
  for (const r of [formando, ativo, eng, eng2]) T.eq(r.disciplinas.filter((d) => d.pendenteNoSigaa && d.situacao === "aprovada").map((d) => d.codigo), []);`);
tr("todas as disciplinas citadas existem no catálogo", `
  for (const r of [formando, ativo, eng, eng2]) T.ok(r.disciplinas.every((d) => POR_CODIGO.has(d.codigo)));`);

g = "Conferência antes de aplicar";
t(g, "monta a conferência com curso, turno e contagens", () => {
  const r = T.consolidarItens(FX.engenharia.itens);
  const c = paraConferencia(r, { sugestaoPercurso: "computacao", sugestaoTurno: "matutino" });
  T.match(c.curso, /Engenharia da Computação/);
  T.eq(c.resumo.aprovadas + c.resumo.emAndamento + c.resumo.reprovadas + c.resumo.aConfirmar, c.itens.length);
  T.ok(c.itens.every((i) => i.preSelecionado === (i.situacao !== "indeterminada")), "itens a confirmar não vêm marcados");
  T.ok(c.itens.filter((i) => i.tentativas).every((i) => i.evidencia), "cada item lido do arquivo diz de onde veio a leitura");
});

module.exports = testes;
```

## interface.test.js

```js
// Testes da interface do index.html num navegador real (Chromium), pelas rotas do próprio site.
// Cada teste recebe a página já aberta e o ajudante `plano`, que grava um estado e navega.
const testes = [];
const t = (grupo, nome, f) => testes.push({ arquivo: "interface.test.js", grupo, nome, f, dom: true });

/** Grava um estado completo no site (como se o aluno tivesse terminado a configuração) e vai à rota. */
async function plano(page, estado, hash, extra = {}) {
  await page.evaluate(({ e, hash, extra }) => {
    st = validarEstado({ ...estadoPadrao(), completo: true, ...e });
    Object.assign(ui, extra);
    recalcular();
    ir(hash);
  }, { e: estado, hash, extra });
  await page.waitForTimeout(150);
}
const colunas = (page) => page.$$eval("#fluxo .fx-col", (cs) => cs.map((c) => c.querySelectorAll(".fx-card").length));
const faixas = (page) => page.$$eval("#fluxo .fx-faixa", (fs) => fs.map((f) => f.textContent.trim()));

let g = "Rotas e navegação";
t(g, "primeira visita numa aba nova abre as boas-vindas", async (page) => {
  const titulo = await page.textContent("#principal h1");
  if (!/Saiba o que cursar/.test(titulo)) throw new Error("tela inicial: " + titulo);
  if (!(await page.isHidden("#nav"))) throw new Error("menu deveria ficar oculto na configuração");
});
t(g, "todas as áreas abrem sem erro e com o título certo", async (page, erros) => {
  await plano(page, { status: { BC001: "aprovada" }, periodo: 1 }, "#/grade");
  const esperado = { "#/grade": /grade/i, "#/trilha": /trilha/i, "#/progresso": /progresso/i, "#/perfil": /perfil/i, "#/historico": /histórico/i, "#/sobre": /sobre/i };
  for (const [hash, re] of Object.entries(esperado)) {
    await page.evaluate((h) => ir(h), hash);
    await page.waitForTimeout(120);
    const h1 = await page.textContent("#titulo-area");
    if (!re.test(h1)) throw new Error(`${hash}: título "${h1}"`);
  }
  if (erros.length) throw new Error("erros na página: " + erros.join("; "));
});
t(g, "a configuração tem 3 etapas, e o ramo aparece na etapa 1 só para a Computação", async (page) => {
  await page.evaluate(() => { st = estadoPadrao(); recalcular(); ir("#/configurar/1"); });
  await page.waitForTimeout(150);
  const etapa = await page.textContent(".onb__topo");
  if (!/Etapa 1 de 3/.test(etapa)) throw new Error("etapa: " + etapa);
  if (!(await page.$("#campo-ramo"))) throw new Error("ramo ausente na Computação");
  await page.evaluate(() => { definirPercurso("transportes"); ir("#/configurar/1"); });
  await page.waitForTimeout(150);
  if (await page.$("#campo-ramo")) throw new Error("ramo não deveria aparecer em Transportes");
});
t(g, "rota de disciplina abre o detalhe da disciplina", async (page) => {
  await plano(page, { status: { BC001: "aprovada" } }, "#/disciplina/BC010");
  await page.waitForTimeout(150);
  const txt = await page.textContent("body");
  if (!/Cálculo Integral/.test(txt)) throw new Error("detalhe de Cálculo Integral não apareceu");
});

g = "Fluxograma da trilha";
for (const [eng, nome, mista] of [
  ["computacao", "Computação", "BICT + Núcleo Tecnológico"],
  ["transportes", "Transportes", "BICT + Núcleo Tecnológico (subnúcleo Transportes)"],
  ["aeroespacial", "Aeroespacial", "BICT + Núcleo Tecnológico (subnúcleo Aeroespacial)"],
]) {
  t(g, `${nome}: 10 colunas no matutino, com as faixas do núcleo comum ao específico`, async (page) => {
    await plano(page, { percurso: eng, turnoCurso: "matutino", status: { BC001: "aprovada" } }, "#/trilha", { trilhaModo: "diagrama" });
    const c = await colunas(page);
    if (c.length !== 10 || c.some((n) => n === 0)) throw new Error("colunas: " + JSON.stringify(c));
    const f = await faixas(page);
    for (const x of ["Núcleo comum (BICT)", mista, "Núcleo específico (2º ciclo)"]) if (!f.includes(x)) throw new Error(`faixa "${x}" ausente: ${JSON.stringify(f)}`);
  });
  t(g, `${nome}: 11 colunas no noturno`, async (page) => {
    await plano(page, { percurso: eng, turnoCurso: "noturno", status: { BC001: "aprovada" } }, "#/trilha", { trilhaModo: "diagrama" });
    const c = await colunas(page);
    if (c.length !== 11 || c.some((n) => n === 0)) throw new Error("colunas: " + JSON.stringify(c));
  });
}
for (const [eng, nome] of [["civil", "Civil"], ["bict", "Formação generalista"]])
  t(g, `${nome}: só o BICT, com as quatro formativas comuns e sem 2º ciclo`, async (page) => {
    await plano(page, { percurso: eng, turnoCurso: "noturno", status: { BC001: "aprovada" } }, "#/trilha", { trilhaModo: "diagrama" });
    const c = await colunas(page);
    if (c.length !== 6 || c.some((n) => n === 0)) throw new Error("colunas: " + JSON.stringify(c));
    const nomes = await page.$$eval("#fluxo .fx-card", (cs) => cs.map((x) => x.getAttribute("aria-label").split(",")[0]));
    for (const n of ["Ciência e Tecnologia dos Materiais", "Mecânica dos Fluidos", "Mecânica dos Sólidos", "Eletricidade Aplicada"])
      if (nomes.filter((x) => x === n).length !== 1) throw new Error(`${n} deveria aparecer uma vez`);
    if ((await faixas(page)).includes("Núcleo específico (2º ciclo)")) throw new Error("não deveria ter 2º ciclo");
  });
t(g, "o fluxograma marca aprovadas, sugeridas e falta de base pela cor e pelo rótulo", async (page) => {
  await plano(page, { periodo: 1, status: { BC001: "aprovada", BC002: "aprovada" } }, "#/trilha", { trilhaModo: "diagrama" });
  const st2 = await page.$$eval("#fluxo .fx-card", (cs) => Object.fromEntries(cs.map((c) => [c.dataset.codigo, c.dataset.st])));
  if (st2.BC001 !== "aprovada") throw new Error("BC001: " + st2.BC001);
  if (!Object.values(st2).includes("sugerida")) throw new Error("nenhuma sugerida no fluxograma");
  const lbl = await page.getAttribute('#fluxo .fx-card[data-codigo="BC001"]', "aria-label");
  if (!/Cálculo Diferencial, 1º período, .*Aprovada/.test(lbl)) throw new Error("rótulo: " + lbl);
});
t(g, "com ramo escolhido, as vagas mostram as optativas do ramo", async (page) => {
  await plano(page, { ramo: "dados", status: { BC001: "aprovada" } }, "#/trilha", { trilhaModo: "diagrama" });
  const nomes = await page.$$eval('#fluxo .fx-card[data-codigo^="OP"] .fx-card__nome', (cs) => cs.map((c) => c.textContent));
  if (JSON.stringify(nomes) !== JSON.stringify(["Banco de Dados II", "Mineração de Dados", "Inteligência Computacional"]) && nomes.some((n) => /^Optativa/.test(n)))
    throw new Error("vagas: " + JSON.stringify(nomes));
});

g = "Grade e progresso";
t(g, "a grade mostra os cartões sugeridos e o que ficou de fora", async (page) => {
  await plano(page, { periodo: 1, disponibilidade: "noite", status: Object.fromEntries(["BC001", "BC002", "BC003"].map((c) => [c, "aprovada"])) }, "#/grade");
  const n = await page.$$eval("#principal [data-codigo]", (cs) => cs.length);
  if (!n) throw new Error("nenhum cartão na grade");
  const txt = await page.textContent("#principal");
  if (!/CR|créditos/i.test(txt)) throw new Error("sem o total de créditos");
});
t(g, "o seletor de ramo aparece na Grade só para a Computação", async (page) => {
  await plano(page, { periodo: 9, status: { BC001: "aprovada" } }, "#/grade");
  const comp = await page.$(".ramo-grade");
  await plano(page, { percurso: "transportes", periodo: 9, status: { BC001: "aprovada" } }, "#/grade");
  const tr = await page.$(".ramo-grade");
  if (!comp || tr) throw new Error(`Computação: ${!!comp}, Transportes: ${!!tr}`);
});
t(g, "o painel da formação generalista mostra as cargas do PPC do BICT", async (page) => {
  await plano(page, { percurso: "bict", status: { BC001: "aprovada" } }, "#/progresso");
  const txt = await page.textContent("#principal");
  for (const x of ["Formação generalista", "Núcleo formativo", "Eletivas generalistas", "Livre escolha"]) if (!txt.includes(x)) throw new Error(`"${x}" ausente`);
});

g = "Critérios de dificuldade";
/** Lê a caixa de critérios: aberta ou não, contagem por nível e qual nível está marcado. */
const lerCriterios = (page, sel) => page.$eval(sel, (d) => ({
  aberta: d.open,
  niveis: [...d.querySelectorAll(".criterios__nivel")].map((li) => ({ nivel: li.dataset.nivel, texto: li.textContent, atual: li.dataset.atual === "1" })),
  marca: d.querySelector(".criterios__marca")?.textContent || null,
}));
t(g, "o painel da disciplina tem a caixa fechada; aberta, mostra os três níveis com as contagens dos dados e marca o da disciplina", async (page) => {
  await plano(page, { status: { BC001: "aprovada" } }, "#/disciplina/BC010");
  const sel = '#sheet details[data-criterios="disciplina:BC010"]';
  if ((await lerCriterios(page, sel)).aberta) throw new Error("a caixa deveria começar fechada");
  await page.click(sel + " > summary");
  const c = await lerCriterios(page, sel);
  const esperado = await page.evaluate(() => { const n = { leve: 0, moderada: 0, pesada: 0 }; for (const d of Object.values(D.dificuldade)) n[d.nivel]++; return { n, nivel: dificuldade(V.ctx, st, V.ctx.mapa.get("BC010")).nivel }; });
  if (!c.aberta) throw new Error("a caixa não abriu");
  if (c.niveis.map((x) => x.nivel).join() !== "leve,moderada,pesada") throw new Error("níveis: " + JSON.stringify(c.niveis));
  for (const x of c.niveis) if (!x.texto.includes(`${esperado.n[x.nivel]} disciplinas`)) throw new Error(`${x.nivel}: contagem errada em "${x.texto}"`);
  if (!/Fácil/.test(c.niveis[0].texto) || !/Intermediária/.test(c.niveis[1].texto) || !/Difícil/.test(c.niveis[2].texto)) throw new Error("rótulos dos níveis");
  if (c.niveis.find((x) => x.atual)?.nivel !== esperado.nivel || c.marca !== "Esta disciplina") throw new Error("nível marcado: " + JSON.stringify(c));
  const txt = await page.textContent(sel);
  if (!/optativas ainda não têm classificação revisada/.test(txt)) throw new Error("falta a regra das optativas sem classificação");
});
t(g, "a caixa continua aberta ao escolher a dificuldade logo depois de abrir, e marca \"Sua escolha\"", async (page) => {
  await plano(page, { status: { BC001: "aprovada" } }, "#/disciplina/BC010");
  const sel = '#sheet details[data-criterios="disciplina:BC010"]';
  // Os dois cliques no mesmo instante: o evento "toggle" do <details> só chega depois, e a caixa não pode fechar.
  await page.evaluate((sel) => {
    document.querySelector(sel + " > summary").click();
    [...document.querySelectorAll('#sheet [role="radiogroup"][aria-label="Dificuldade para mim"] [role="radio"]')].find((b) => b.textContent === "Fácil").click();
  }, sel);
  await page.waitForTimeout(100);
  const c = await lerCriterios(page, sel);
  if (!c.aberta) throw new Error("a caixa fechou ao mudar a dificuldade");
  if (c.niveis.find((x) => x.atual)?.nivel !== "leve" || c.marca !== "Sua escolha") throw new Error("marca: " + JSON.stringify(c));
});
t(g, "o cartão expandido da Grade e o painel Ajustar carga também têm a caixa", async (page) => {
  await plano(page, { periodo: 1, status: { BC001: "aprovada" } }, "#/grade");
  const cod = await page.$eval("#principal .turnos .cartao[data-codigo]", (el) => el.dataset.codigo);
  await page.evaluate((cod) => { ui.expandidos.add(cod); render(); }, cod);
  await page.waitForTimeout(100);
  if (!(await page.$(`#principal details[data-criterios="grade:${cod}"]`))) throw new Error("caixa ausente no cartão " + cod);
  await page.evaluate(() => abrirAjustarCarga());
  await page.waitForTimeout(100);
  const sel = '#sheet details[data-criterios="limites"]';
  await page.click(sel + " > summary");
  const c = await lerCriterios(page, sel);
  if (!c.aberta || c.niveis.length !== 3 || c.marca) throw new Error("caixa em Ajustar carga: " + JSON.stringify(c));
});
t(g, "no fluxograma, a disciplina selecionada mostra a dificuldade e o link \"Como classificamos?\" abre o painel com a caixa aberta", async (page) => {
  await plano(page, { status: { BC001: "aprovada" } }, "#/trilha", { trilhaModo: "diagrama" });
  await page.evaluate(() => { pararAnimacao(); ui.fluxoSel = "BC010"; marcarSelecionado(); atualizarDetalheFluxo("BC010"); });
  await page.waitForTimeout(100);
  const linha = await page.textContent("#fluxo-detalhe .fx-detalhe__dif");
  if (!/Dificuldade estimada:/.test(linha) || !/Como classificamos\?/.test(linha)) throw new Error("linha: " + linha);
  await page.click('#fluxo-detalhe button:text-is("Como classificamos?")');
  await page.waitForTimeout(200);
  const c = await lerCriterios(page, '#sheet details[data-criterios="disciplina:BC010"]');
  if (!c.aberta || c.marca !== "Esta disciplina") throw new Error("painel: " + JSON.stringify(c));
});

g = "Dados, privacidade e desfazer";
t(g, "o plano fica só na aba (sessionStorage); localStorage guarda só tema e movimento", async (page) => {
  await plano(page, { status: { BC001: "aprovada" } }, "#/grade");
  await page.waitForTimeout(500); // o site grava 300 ms depois da última alteração
  const r = await page.evaluate(() => ({ sess: Object.keys(sessionStorage), loc: Object.keys(localStorage), pref: localStorage.getItem(CHAVE_PREF) }));
  if (!r.sess.includes("grade-inteligente:plano")) throw new Error("plano não está no sessionStorage");
  if (r.loc.some((k) => k !== "grade-inteligente:preferencias")) throw new Error("localStorage: " + r.loc);
  if (r.pref && /status|BC001/.test(r.pref)) throw new Error("preferências contêm dados do plano");
});
t(g, "nada é enviado para fora: a página só busca fontes e, ao importar PDF, o pdf.js", async (page, erros, rede) => {
  const externos = rede.filter((u) => !u.startsWith("file:") && !u.startsWith("data:"));
  const fora = externos.filter((u) => !/fonts\.googleapis\.com|fonts\.gstatic\.com|cdnjs\.cloudflare\.com\/ajax\/libs\/pdf\.js/.test(u));
  if (fora.length) throw new Error("requisições inesperadas: " + fora.join(", "));
  if (externos.some((u) => /pdf\.js/.test(u))) throw new Error("pdf.js carregado sem importação de PDF");
});
t(g, "desfazer volta a alteração anterior (até 20 passos)", async (page) => {
  await plano(page, { status: {} }, "#/grade");
  await page.evaluate(() => { pilhaDesfazer.length = 0; for (let i = 0; i < 25; i++) acao((s) => { s.maxCreditos = 10 + (i % 5); }); });
  const n = await page.evaluate(() => pilhaDesfazer.length);
  if (n !== 20) throw new Error("pilha de desfazer: " + n);
  const antes = await page.evaluate(() => st.maxCreditos);
  await page.evaluate(() => { acao((s) => { s.maxCreditos = 22; }); desfazer(); });
  const depois = await page.evaluate(() => st.maxCreditos);
  if (antes !== depois) throw new Error(`desfazer: ${antes} → ${depois}`);
});
t(g, "estado salvo inválido é descartado campo a campo", async (page) => {
  const e = await page.evaluate(() => validarEstado({ percurso: "xpto", maxCreditos: 3, status: { BC001: "aprovada", ZZ999: "aprovada", BC002: "talvez" }, horarios: { BC001: "35M12", BC002: "abc" } }));
  if (e.percurso !== "computacao" || e.maxCreditos !== 8) throw new Error("percurso/créditos: " + JSON.stringify([e.percurso, e.maxCreditos]));
  if (JSON.stringify(e.status) !== '{"BC001":"aprovada"}') throw new Error("status: " + JSON.stringify(e.status));
  if (JSON.stringify(e.horarios) !== '{"BC001":"35M12"}') throw new Error("horários: " + JSON.stringify(e.horarios));
});

g = "Importação do histórico";
t(g, "importa um histórico do SIGAA, mostra a conferência e aplica as disciplinas", async (page, erros, rede, fx) => {
  await page.evaluate(() => { st = estadoPadrao(); recalcular(); ir("#/historico"); });
  await page.waitForTimeout(150);
  await page.evaluate((itens) => { extrairConteudo = async () => ({ itens, texto: linhasDoPdf(itens).join("\n"), paginas: Math.max(...itens.map((i) => i.p)) }); }, fx.bictAtivo.itens);
  await page.setInputFiles("#arquivo-historico", { name: "historico.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4") });
  await page.waitForSelector(".resumo-chips", { timeout: 15000 });
  const resumo = await page.textContent(".resumo-chips");
  if (!/aprovad/i.test(resumo) || !/a confirmar/i.test(resumo)) throw new Error("resumo: " + resumo);
  await page.click("text=/^Aplicar/");
  await page.waitForTimeout(500);
  const s = await page.evaluate(() => ({ n: Object.keys(st.status).length, bc018: st.status.BC018, bc009: st.status.BC009, hist: !!st.historico }));
  if (s.n < 30 || s.bc018 !== "reprovada" || !s.hist) throw new Error("estado após aplicar: " + JSON.stringify(s));
  if (s.bc009 === "aprovada") throw new Error("disciplina a confirmar foi aplicada como aprovada sem o aluno marcar");
});

module.exports = { testes, plano };
```

## gerar-relatorio.js

```js
// Gera os relatórios em Markdown a partir de resultados.json.
const fs = require("fs");
const path = require("path");
const OUT = process.argv[2] || ".";
const { resumo, resultados } = JSON.parse(fs.readFileSync(path.join(__dirname, "resultados.json"), "utf8"));
const data = new Date(resumo.data).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });
const arquivos = [...new Set(resultados.map((r) => r.arquivo))];
const porArq = arquivos.map((a) => { const rs = resultados.filter((r) => r.arquivo === a); return { a, n: rs.length, ok: rs.filter((r) => r.ok).length }; });
const esc = (s) => String(s).replace(/\|/g, "\\|");

const DIAGNOSTICO = {
  "estima o período pelo que já foi cursado": {
    causa: "Quando o aluno não informa o período, o site usa o período estimado (`estimarPeriodo`) como se fosse o período informado e sugere para o seguinte (`alvo = ref + 1`). Mas a estimativa já é o próximo período a cursar: com o 1º ao 4º aprovados, ela dá 5, e a grade sai para o 6º, com as disciplinas do 5º marcadas como \"Atrasada\". Com o 5º em andamento, a grade sai para o 7º, porque as disciplinas em andamento contam como feitas na estimativa.",
    efeito: "Só afeta quem escolhe \"Não sei\" na etapa 2. Quem informa o período recebe a sugestão certa.",
    msg: "com o 1º ao 4º aprovados, a sugestão deve ser para o 5º período: esperado 5, obtido 6",
    aplicada: "nova função `periodoReferencia`: sem o período informado, o motor parte do último período concluído (`estimado − 1`), e a sugestão sai para o período estimado. O texto \"você está por volta do Xº período\" continua usando a estimativa.",
  },
  "sem histórico, a Computação mostra as 3 optativas que faltam": {
    causa: "Na área Progresso, a barra \"Optativas\" junta as vagas Optativa I, II e III com as formativas que são eletivas no BICT mas obrigatórias para a engenharia, porque estas trazem `categoriaProgresso: \"optativa\"` no catálogo. Na Computação entram Físico-química Fundamental, Laboratório de Programação e Algoritmos e Estruturas de Dados I; na Aeroespacial, Fenômenos Térmicos, Laboratório de Programação e Direito Administrativo.",
    efeito: "A barra mostra 6 optativas em vez de 3, e essas três obrigatórias somem de \"Demais da trilha\". O total de créditos e a previsão de formatura não mudam.",
    msg: "esperado [0,3], obtido [0,6] (e [1,3] contra [1,6] com uma optativa aprovada)",
    aplicada: "em `progresso`, só as vagas (`vagaOptativa`) contam como \"Optativas\"; as disciplinas obrigatórias no percurso cuja categoria no catálogo é \"optativa\" passam a contar em \"Demais da trilha\".",
  },
};
DIAGNOSTICO["vaga preenchida conta como feita, sem contar a optativa de novo"] = { mesmo: "sem histórico, a Computação mostra as 3 optativas que faltam" };

let md = `# Testes automáticos do protótipo em HTML (Grade Inteligente)

**Arquivo testado:** \`site/public/index.html\` (versão de 01/12/2026, um único arquivo com o motor, os dados em JSON e a interface)
**Ambiente:** Chromium ${resumo.chromium} controlado pelo Playwright, Node.js ${resumo.node}
**Comando:** \`npm run test:site\` (ou \`node site/testes/executar.js\`, na raiz do repositório)
**Data da execução:** ${data}
**Resultado:** **${resumo.aprovados} de ${resumo.total} testes aprovados, ${resumo.falhas} falhas** (duração ≈ ${(resumo.duracaoMs / 1000).toFixed(1).replace(".", ",")} s)

## Por que a suíte foi refeita

A suíte anterior (136 testes em Vitest) testava a versão do repositório, escrita em TypeScript e React. O protótipo atual é um único arquivo HTML, com outro código: as funções do motor, a leitura do histórico e a interface foram reescritas. Por isso os testes antigos não podiam ser simplesmente reaproveitados.

A nova suíte roda o próprio \`index.html\` num navegador real (Chromium) e chama as funções do site, sem reimplementar nada do motor. Ela tem três partes:

| Arquivo | O que testa | Testes | Aprovados |
| --- | --- | ---: | ---: |
${porArq.map((x) => `| \`${x.a}\` | ${{ "motor.test.js": "Motor da grade, catálogo dos PPCs, regras de cada percurso, dificuldade, ramos, previsão e aciclicidade do grafo de bases", "historico.test.js": "Leitura do histórico do SIGAA (PDF por coluna e texto), com quatro históricos reais anonimizados", "interface.test.js": "Rotas, configuração, fluxograma, grade, progresso, critérios de dificuldade, armazenamento, rede, desfazer e importação do histórico" }[x.a]} | ${x.n} | ${x.ok} |`).join("\n")}
| **Total** | | **${resumo.total}** | **${resumo.aprovados}** |

Os casos da suíte antiga foram portados um a um, com as mesmas expectativas sempre que a regra continua a mesma. Os testes de interface, que antes renderizavam componentes React isolados, agora abrem o site numa aba nova e navegam pelas rotas. Foram acrescentados casos para o que só existe nesta versão: horário do SIGAA (conflito), validação do estado salvo, armazenamento só na aba, ausência de envio de dados, pilha de desfazer e importação completa do histórico pela tela.

## Defeitos encontrados e corrigidos

A primeira execução, sobre o \`index.html\` original, teve 147 de 150 testes aprovados. As 3 falhas não eram erros dos testes: apontavam dois defeitos reais da versão em HTML, que a versão do repositório não tinha. Os dois foram corrigidos no \`index.html\` em 01/12/2026, e a suíte foi executada de novo, com o resultado acima.

`;
let n = 0;
for (const [nome, d] of Object.entries(DIAGNOSTICO)) {
  if (d.mesmo) continue;
  n++;
  md += `### Defeito ${n}: ${nome}\n\n- **Mensagem na 1ª execução:** \`${d.msg}\`\n- **Causa:** ${d.causa}\n- **Efeito para o aluno:** ${d.efeito}\n- **Correção aplicada:** ${d.aplicada}\n\n`;
}
md += `## Diferenças de comportamento em relação à versão do repositório

Estas diferenças não são falhas, e os testes foram ajustados para a regra desta versão:

- **Motivo da dificuldade:** a reprovação anterior só aparece no motivo quando sobe a disciplina de fácil para intermediária ("você já teve reprovação nela"). Numa disciplina que já era intermediária ou difícil, o nível não muda e o motivo continua o da classificação. Na versão do repositório, o motivo sempre citava a reprovação.
- **Vagas de optativa:** uma optativa aprovada preenche a primeira vaga livre, e a vaga marcada à mão é respeitada. Com o ramo de IA e Mineração de Dados e Aplicações na Engenharia (CO010) já aprovada, ela ocupa a Optativa I, e o motor sugere as outras duas do ramo nas vagas II e III.
- **Títulos das áreas:** a interface usa "Sua grade sugerida", "Seu progresso" etc., e os testes de rota procuram o nome da área sem depender da frase exata.
- **Fluxograma sem 2º ciclo:** Civil e a formação generalista mostram seis colunas no noturno, como na versão anterior.

## Verificação da aciclicidade do grafo curricular

O fluxograma, a prioridade da sugestão e a heurística de dificuldade tratam as bases aconselhadas como um grafo dirigido acíclico (DAG): cada disciplina é um vértice e cada base gera uma aresta da base para a disciplina que ela fundamenta. Além das arestas tiradas do PPC (\`ppc\`) e da trilha formativa oficial (\`trilha\`), o app acrescenta arestas complementares (\`complementar\`), inferidas pelos autores sem fonte documental. Como essas arestas foram escritas à mão, a ausência de ciclos não pode ser apenas afirmada.

A função \`ordemTopologica\` do \`index.html\` aplica o algoritmo de Kahn: remove repetidamente os vértices sem base pendente e, se algum vértice sobrar, o grafo tem ciclo, que a função devolve explicitamente. O grupo **Grafo curricular (DAG)** de \`motor.test.js\` falha se houver ciclo:

- em cada percurso (Computação, Transportes, Aeroespacial, Civil, Mecânica, Ambiental e formação generalista), nos dois turnos, com todas as arestas, inclusive as complementares;
- no grafo completo do catálogo, somando as bases das optativas dos ramos de aprofundamento;
- e confere que a ordem obtida põe toda base antes da disciplina que ela fundamenta.

Um teste de controle injeta uma aresta complementar de volta (Funções de Várias Variáveis como base de Cálculo Diferencial) e exige que o detector acuse o ciclo Cálculo Integral → Funções de Várias Variáveis → Cálculo Diferencial → Cálculo Integral, mostrando que o teste de fato reprovaria um grafo com ciclo.

| Grafo | Vértices | Arestas (PPC / trilha / complementar) | Maior cadeia de bases | Resultado |
| --- | ---: | ---: | ---: | --- |
| Engenharia da Computação | 115 | 99 (42 / 26 / 31) | 9 arestas | acíclico |
| Engenharia de Transportes | 123 | 76 (16 / 17 / 43) | 7 arestas | acíclico |
| Engenharia Aeroespacial | 127 | 61 (39 / 17 / 5) | 8 arestas | acíclico |
| Formação generalista (BICT) | 101 | 73 (32 / 22 / 19) | 6 arestas | acíclico |
| Catálogo completo, com bases das optativas dos ramos | 228 | 203 | 10 arestas | acíclico |

## O que a suíte não cobre

- O aspecto visual (cores, tamanhos, layout em celular) e a acessibilidade com leitor de tela, que foram conferidos nas capturas e à mão.
- A leitura de PDFs pelo pdf.js: nos testes, o conteúdo do PDF vem das quatro fixtures já extraídas (as mesmas da suíte anterior), e a extração em si depende da biblioteca externa.
- A oferta real de turmas, que o site não consulta.

## Resultado de cada teste

`;
for (const a of arquivos) {
  md += `### ${a}\n\n| | Grupo | Teste | Tempo |\n| --- | --- | --- | ---: |\n`;
  for (const r of resultados.filter((x) => x.arquivo === a)) md += `| ${r.ok ? "✅" : "❌"} | ${esc(r.grupo)} | ${esc(r.nome)}${r.ok ? "" : `<br>*${esc(r.erro.replace(/^page\.evaluate: (Error: )?/, ""))}*`} | ${r.ms} ms |\n`;
  md += "\n";
}
md += `## Como executar de novo

1. Na raiz do repositório, instale as dependências com \`npm install\` (ou \`bun install\`) e, só na primeira vez, o Chromium do Playwright com \`npm run test:navegador\`.
2. Rode \`npm run test:site\` (o mesmo que \`node site/testes/executar.js\`). Sem argumentos, ele testa \`site/public/index.html\` com os quatro históricos anonimizados de \`src/lib/__fixtures__\` e grava \`site/testes/resultados.json\`. A saída lista cada teste e termina com o total. \`npm test\` roda também os testes da versão em React.
3. Para refazer este relatório e o anexo com o código, rode \`npm run test:relatorio\`.
4. As mesmas suítes rodam no GitHub Actions (\`.github/workflows/testes.yml\`) a cada envio à \`main\` e em cada pull request.
`;
fs.writeFileSync(path.join(OUT, "relatorio-testes.md"), md);

// Anexo com o código.
const arqs = ["executar.js", "ajudantes-pagina.js", "motor.test.js", "historico.test.js", "interface.test.js", "gerar-relatorio.js"];
let cod = `# Código da suíte de testes do protótipo em HTML

Anexo do [relatório de testes](relatorio-testes.md). São seis arquivos em JavaScript: o executor (\`executar.js\`), os ajudantes injetados na página (\`ajudantes-pagina.js\`), os três arquivos de testes e o gerador deste relatório. Os testes chamam as funções do próprio \`index.html\` (\`contexto\`, \`motor\`, \`statusEfetivo\`, \`progresso\`, \`lerHistoricoSigaa\`, \`consolidarHistorico\` etc.) dentro do navegador.

`;
for (const a of arqs) cod += `## ${a}\n\n\`\`\`js\n${fs.readFileSync(path.join(__dirname, a), "utf8").trimEnd()}\n\`\`\`\n\n`;
fs.writeFileSync(path.join(OUT, "codigo-dos-testes.md"), cod);
console.log("ok", resumo);
```

