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
