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
t(g, "arestas do PPC para optativas do rol não entram no n_d (critério da seção 4.2.1)", () => {
  // O aluno cursa só 3 das 14 optativas do rol; as bases que o PPC cita para elas ficam só no quadro do ramo.
  const rol = CATALOGO.filter((c) => c.grupo === "optativa-computacao");
  T.eq(rol.length, 14, "optativas do rol da Computação");
  for (const o of rol) T.ok((D.bases[o.codigo] || []).every((b) => b.tipo === "complementar"), `${o.codigo} sem aresta do PPC ou da trilha`);
  const doPpc = Object.values(D.ramos.basesOptativas).flatMap((b) => b.ppc);
  T.eq(doPpc.length, 10, "arestas do PPC para optativas, guardadas no quadro do ramo");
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
