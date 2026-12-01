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
