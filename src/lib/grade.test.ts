/** Testes do motor do planejamento (grade.ts), do catálogo e das regras de cada percurso. */
import {
  BASES_OPTATIVAS,
  TRILHAS_ESPECIALIZACAO,
  optativasDasVagas,
  trilhaEspecializacao,
} from "./trilhas-especializacao";
import { describe, it, expect } from "vitest";
import {
  avaliarDificuldade,
  CAPACIDADE_TURNO,
  DISPONIBILIDADES,
  calcularGrade,
  calcularProgresso,
  curriculo,
  ehOpcaoDeOptativa,
  DISCIPLINAS,
  DURACAO_BICT,
  duracaoPercurso,
  estimarPeriodo,
  exigenciasEletivas,
  horasEletivasFaltando,
  ordenarPorPeriodo,
  periodoDisciplina,
  preencherVagasOptativas,
} from "./grade";
import { categoriaTrilha, listarLigacoesTrilha, faltaBaseAconselhada } from "./trilha-formativa";
import { BASE_ACONSELHADA } from "./bases-aconselhadas";

/** Perfil básico usado como ponto de partida nos testes. */
const base = {
  periodo: 2,
  engenharia: "computacao" as const,
  disponibilidade: "integral" as const,
  aprovadas: [],
  reprovadas: [],
  maxCreditos: 30,
};

// Motor de sugestão: prioridades, turnos, créditos e eletivas.
describe("calcularGrade", () => {
  it("prioriza disciplinas reprovadas", () => {
    const r = calcularGrade({ ...base, reprovadas: ["BC001"] });
    expect(r.grade[0]?.disciplina.codigo).toBe("BC001");
  });
  it("não transforma conhecimentos aconselhados em pré-requisitos", () => {
    const r = calcularGrade({ ...base, periodo: 8, maxCreditos: 999 });
    expect(
      r.bloqueadas.some(
        (s) => s.disciplina.nome === "Compiladores" && s.motivo.includes("pré-requisito"),
      ),
    ).toBe(false);
  });
  it("só noite: todas as sugestões ficam à noite, em qualquer período", () => {
    for (const periodo of [1, 2, 5]) {
      const r = calcularGrade({ ...base, periodo, disponibilidade: "noite" });
      expect(r.grade.length).toBeGreaterThan(0);
      expect(r.grade.every((s) => s.turno === "noite")).toBe(true);
    }
  });
  it("oferta sem turma no turno: refaz a recomendação sem a disciplina", () => {
    const antes = calcularGrade(base);
    const primeira = antes.grade[0]!;
    const semTurma = {
      [primeira.disciplina.codigo]: { [primeira.turno]: "indisponivel" as const },
    };
    const depois = calcularGrade({ ...base, oferta: semTurma });
    const mesma = depois.grade.find((s) => s.disciplina.codigo === primeira.disciplina.codigo);
    // Ou vai para outro turno livre, ou fica de fora com o motivo da oferta.
    if (mesma) expect(mesma.turno).not.toBe(primeira.turno);
    else
      expect(
        depois.bloqueadas.find((b) => b.disciplina.codigo === primeira.disciplina.codigo)?.motivo,
      ).toMatch(/Sem turma/);
    expect(depois.grade.length).toBeGreaterThan(0);
  });
  it("oferta sem turma em todos os turnos livres: entra a próxima da fila", () => {
    const antes = calcularGrade({ ...base, periodo: 1, disponibilidade: "noite" });
    const primeira = antes.grade[0]!.disciplina.codigo;
    const depois = calcularGrade({
      ...base,
      periodo: 1,
      disponibilidade: "noite",
      oferta: { [primeira]: { noite: "indisponivel" } },
    });
    expect(depois.grade.some((s) => s.disciplina.codigo === primeira)).toBe(false);
    expect(depois.bloqueadas.find((b) => b.disciplina.codigo === primeira)?.motivo).toMatch(
      /Sem turma nos seus horários livres \(noite\)/,
    );
    expect(depois.grade.length).toBeGreaterThanOrEqual(antes.grade.length - 1);
  });
  it("turma confirmada vem marcada na sugestão", () => {
    const antes = calcularGrade(base);
    const s0 = antes.grade[0]!;
    const depois = calcularGrade({
      ...base,
      oferta: { [s0.disciplina.codigo]: { [s0.turno]: "disponivel" as const } },
    });
    expect(depois.grade.find((s) => s.disciplina.codigo === s0.disciplina.codigo)?.oferta).toBe(
      "disponivel",
    );
  });
  it("as sugestões ficam sempre nos turnos livres do aluno", () => {
    for (const disp of DISPONIBILIDADES)
      for (const periodo of [1, 3, 6]) {
        const r = calcularGrade({ ...base, periodo, disponibilidade: disp.id });
        expect(r.grade.every((s) => disp.turnos.includes(s.turno))).toBe(true);
      }
  });
  it("turno previsto no PPC não bloqueia: quem só pode de dia recebe o 2º ciclo de dia, com aviso", () => {
    const cur = curriculo("computacao");
    const ate4 = cur
      .filter((d) => !d.optativa && periodoDisciplina(d, "matutino") <= 4)
      .map((d) => d.codigo);
    const r = calcularGrade({
      ...base,
      periodo: 5,
      disponibilidade: "manha-tarde",
      aprovadas: ate4,
    });
    expect(r.grade.length).toBeGreaterThan(0);
    expect(r.grade.every((s) => s.turno !== "noite")).toBe(true);
    const avisadas = r.grade.filter((s) => s.foraDoTurnoPrevisto);
    expect(avisadas.length).toBeGreaterThan(0);
    for (const s of avisadas) {
      expect(s.disciplina.turnos).not.toContain(s.turno);
      expect(s.motivo).toMatch(/o PPC prevê turma de/);
    }
    expect(r.creditos).toBeLessThanOrEqual(base.maxCreditos);
    for (const t of ["manha", "tarde", "noite"] as const)
      expect(r.aulasPorTurno[t]).toBeLessThanOrEqual(CAPACIDADE_TURNO[t]);
  });
  it("entre os turnos livres, prefere o previsto no PPC e depois a turma confirmada pelo aluno", () => {
    const r = calcularGrade({ ...base, periodo: 3, disponibilidade: "integral" });
    expect(r.grade.some((s) => s.foraDoTurnoPrevisto)).toBe(false);
    const s0 = r.grade[0]!;
    const outro = (["manha", "tarde", "noite"] as const).find((t) => t !== s0.turno)!;
    const confirmada = calcularGrade({
      ...base,
      periodo: 3,
      disponibilidade: "integral",
      oferta: { [s0.disciplina.codigo]: { [outro]: "disponivel" as const } },
    });
    const mesma = confirmada.grade.find((s) => s.disciplina.codigo === s0.disciplina.codigo);
    expect(mesma?.turno).toBe(outro);
    expect(mesma?.foraDoTurnoPrevisto).toBeUndefined();
  });
  it("respeita limite de créditos", () => {
    const r = calcularGrade({ ...base, maxCreditos: 10 });
    expect(r.creditos).toBeLessThanOrEqual(10);
  });
  it("não recomenda componentes cujas normas não estão no PPC", () => {
    const r = calcularGrade({ ...base, periodo: 10, maxCreditos: 999 });
    expect(r.grade.some((s) => s.disciplina.nome === "Estágio Supervisionado")).toBe(false);
    expect(r.bloqueadas.some((s) => s.disciplina.nome === "Estágio Supervisionado")).toBe(true);
  });
});

// Catálogo: cargas horárias e totais conferidos com os PPCs, e matriz do noturno.
describe("catálogo dos PPCs anexados", () => {
  it("inclui os 23 componentes comuns e as 1200 horas do BICT", () => {
    const comum = DISCIPLINAS.filter(
      (d) => d.grupo === "comum" && d.engenharias === "bict" && d.creditos > 0,
    );
    expect(comum).toHaveLength(23);
    expect(comum.reduce((n, d) => n + (d.cargaHoraria ?? 0), 0)).toBe(1200);
    expect(comum.reduce((n, d) => n + d.creditos, 0)).toBe(76);
  });
  it("inclui TCC e atividades complementares do BICT (150 h, como o SIGAA exige)", () => {
    const atividades = DISCIPLINAS.filter((d) => ["BC024", "BC025"].includes(d.codigo));
    expect(atividades.reduce((n, d) => n + (d.cargaHoraria ?? 0), 0)).toBe(150);
  });
  it("classifica as disciplinas pela legenda da trilha formativa", () => {
    const cur = curriculo("computacao");
    const cat = (c: string) => categoriaTrilha(cur.find((d) => d.codigo === c)!);
    expect(cat("BC001")).toBe("obrigatoria-bict");
    for (const c of ["BF008", "BF009", "BF010", "BF011"])
      expect(cat(c), c).toBe("obrigatoria-engenharias");
    for (const c of ["BF007", "BF012", "BF013", "CT001"])
      expect(cat(c), c).toBe("engenharia-no-bict");
    expect(cat("CE001")).toBe("segundo-ciclo");
    expect(cat("OP001")).toBe("segundo-ciclo");
    for (const c of ["BC024", "BC025", "CE016", "CE018"]) expect(cat(c), c).toBe("atividade");
    // Química Orgânica e Biotecnologia é apenas optativa e fica fora da trilha.
    expect(cat("BF006")).toBe("optativa");
    expect(cur.find((d) => d.codigo === "BF006")?.optativa).toBe(true);
    // As eletivas da trilha entram no percurso da Computação, mas não em outras engenharias.
    expect(cur.find((d) => d.codigo === "BF007")?.optativa).toBe(false);
    expect(curriculo("civil").find((d) => d.codigo === "BF007")?.optativa).toBe(true);
    expect(exigenciasEletivas("computacao").find((e) => e.grupo === "formativo")?.horas).toBe(0);
  });
  it("o BICT tem um único TCC (sem TCIC separado)", () => {
    expect(DISCIPLINAS.filter((d) => /Trabalho de Contextualização/.test(d.nome))).toEqual([]);
    expect(
      DISCIPLINAS.filter((d) => d.engenharias === "bict" && /Trabalho de Conclusão/.test(d.nome)),
    ).toHaveLength(1);
  });
  it("inclui as 24 formativas e 19 generalistas do BICT", () => {
    expect(
      DISCIPLINAS.filter((d) => d.grupo === "formativo" && d.engenharias === "bict"),
    ).toHaveLength(24);
    expect(DISCIPLINAS.filter((d) => d.grupo === "generalista")).toHaveLength(19);
  });
  it("inclui o subnúcleo tecnológico Computação, com 720 horas (PPC Computação p. 24)", () => {
    const ds = DISCIPLINAS.filter(
      (d) =>
        d.grupo === "tecnologico" &&
        d.engenharias !== "bict" &&
        d.engenharias.includes("computacao"),
    );
    expect(ds).toHaveLength(11);
    expect(ds.reduce((n, d) => n + (d.cargaHoraria ?? 0), 0)).toBe(720);
  });
  it("Computação soma 3.940 h: PPC de 3.910 h ajustado ao BICT 2017 (+60 no núcleo comum, −30 nas formativas)", () => {
    const obrig = curriculo("computacao").filter((d) => !d.optativa);
    expect(obrig.reduce((n, d) => n + (d.cargaHoraria ?? 0), 0)).toBe(3940);
    expect(
      obrig.filter((d) => d.grupo === "formativo").reduce((n, d) => n + (d.cargaHoraria ?? 0), 0),
    ).toBe(360);
    // Fundamentos de Química Orgânica e Biotecnologia é eletiva no PPC do BICT (p. 42 e ementa).
    expect(curriculo("computacao").find((d) => d.codigo === "BF006")?.optativa).toBe(true);
  });
  it("inclui as 14 opções de optativas do segundo ciclo", () => {
    expect(DISCIPLINAS.filter((d) => d.grupo === "optativa-computacao")).toHaveLength(14);
  });
  it("distingue a matriz noturna da matutina", () => {
    const desenho = DISCIPLINAS.find((d) => d.nome === "Desenho Computacional");
    expect(desenho).toBeDefined();
    if (!desenho) throw new Error("Disciplina ausente");
    expect(periodoDisciplina(desenho, "matutino")).toBe(1);
    expect(periodoDisciplina(desenho, "noturno")).toBe(2); // informado pelo curso
    expect(DURACAO_BICT.matutino).toBe(6);
    expect(DURACAO_BICT.noturno).toBe(7);
  });
  it("noturno: BICT em 7 semestres com até 360 h, engenharia do 8º ao 11º, só 2 adiantadas", () => {
    const cur = curriculo("computacao").filter((d) => !d.optativa);
    const horas = new Map<number, number>();
    const adiantadas: string[] = [];
    for (const d of cur) {
      const pn = periodoDisciplina(d, "noturno"),
        pm = periodoDisciplina(d, "matutino");
      expect(pn, d.nome).toBeGreaterThanOrEqual(pm - 1);
      if (pn < pm) adiantadas.push(d.codigo);
      if (d.creditos > 0 && d.grupo !== "especifico") {
        const p = periodoDisciplina(d, "noturno");
        horas.set(p, (horas.get(p) ?? 0) + (d.cargaHoraria ?? 0));
      }
    }
    expect(Math.max(...horas.keys())).toBe(7);
    expect(Math.max(...horas.values())).toBeLessThanOrEqual(360);
    const especifico = cur
      .filter((d) => d.grupo === "especifico")
      .map((d) => periodoDisciplina(d, "noturno"));
    expect(Math.min(...especifico)).toBe(8);
    expect(Math.max(...especifico)).toBe(11);
    // Circuitos Digitais e Sistemas Embarcados, sem base pendente, adiantam um semestre.
    expect(adiantadas.sort()).toEqual(["CE012", "CT002"]);
  });
  it("noturno balanceado na Computação e em Transportes: do 4º ao 11º, no máximo 330 h e bases antes", () => {
    for (const eng of ["computacao", "transportes"] as const) {
      const cur = curriculo(eng).filter((d) => !d.optativa);
      const horas = new Map<number, number>();
      for (const d of cur) {
        const pn = periodoDisciplina(d, "noturno");
        if (d.grupo === "especifico") expect(pn, d.nome).toBeGreaterThanOrEqual(8);
        else expect(pn, d.nome).toBeLessThanOrEqual(7);
        for (const b of BASE_ACONSELHADA[d.codigo] ?? []) {
          const base = cur.find((x) => x.codigo === b.codigo);
          if (base && !(base.engenharias === "bict" && d.engenharias === "bict"))
            expect(
              periodoDisciplina(base, "noturno"),
              `${eng}: ${b.codigo} → ${d.codigo}`,
            ).toBeLessThan(pn);
        }
        if (d.creditos > 0) horas.set(pn, (horas.get(pn) ?? 0) + (d.cargaHoraria ?? 0));
      }
      for (const [p, h] of horas) if (p >= 4) expect(h, `${eng} ${p}º`).toBeLessThanOrEqual(330);
    }
  });
  it("noturno: as bases da trilha vêm antes (ou no mesmo período, quando já era assim no matutino)", () => {
    const cur = curriculo("computacao").filter((d) => !d.optativa);
    const por = new Map(cur.map((d) => [d.codigo, d]));
    for (const l of listarLigacoesTrilha(cur, "noturno").filter((l) => l.tipo !== "complementar")) {
      const de = por.get(l.de)!,
        para = por.get(l.para)!;
      const mesmo = periodoDisciplina(de, "matutino") === periodoDisciplina(para, "matutino");
      expect(
        periodoDisciplina(de, "noturno") + (mesmo ? 0 : 1),
        `${de.nome} → ${para.nome}`,
      ).toBeLessThanOrEqual(periodoDisciplina(para, "noturno"));
    }
  });
  it("não mistura o núcleo de Computação com outras engenharias", () => {
    expect(curriculo("civil").some((d) => d.grupo === "especifico")).toBe(false);
    expect(curriculo("computacao").some((d) => d.nome === "Inteligência Artificial")).toBe(true);
  });
});

// Previsão de formatura com parte do curso concluída.
describe("progresso parcial", () => {
  it("contabiliza os cinco cálculos obrigatórios do BICT", () => {
    expect(
      calcularProgresso("computacao", [], 24).porCategoria.find((c) => c.categoria === "calculo")
        ?.faltam,
    ).toBe(5);
  });
  it("todas as disciplinas aprovadas zeram a carga cadastrada", () => {
    expect(
      calcularProgresso(
        "computacao",
        curriculo("computacao").map((d) => d.codigo),
        24,
      ).semestres,
    ).toBe(0);
  });
  it("as três optativas de computação são vagas da trilha e não são substituídas por eletivas BICT", () => {
    const bict = DISCIPLINAS.filter((d) => d.engenharias === "bict").map((d) => d.codigo);
    const p = calcularProgresso("computacao", bict, 24);
    const vagas = curriculo("computacao").filter((d) => d.vagaOptativa);
    expect(vagas.map((d) => d.nome)).toEqual(["Optativa I", "Optativa II", "Optativa III"]);
    expect(
      vagas.every(
        (d) => periodoDisciplina(d, "matutino") === 10 && periodoDisciplina(d, "noturno") === 11,
      ),
    ).toBe(true);
    expect(p.faltamCreditos).toBeGreaterThanOrEqual(12);
  });
  it("optativas cursadas preenchem as vagas I, II e III; marcação manual é respeitada", () => {
    const r = { aprovada: "aprovada", cursando: "cursando", pendente: "pendente" } as const;
    const s1 = preencherVagasOptativas({ CO013: "aprovada", CO014: "cursando" }, "computacao", r);
    expect([s1["OP001"], s1["OP002"], s1["OP003"]]).toEqual(["aprovada", "cursando", undefined]);
    const s2 = preencherVagasOptativas({ CO013: "aprovada", OP001: "reprovada" }, "computacao", r);
    expect([s2["OP001"], s2["OP002"]]).toEqual(["reprovada", "aprovada"]);
  });
  it("o motor sugere as vagas de optativa, não optativas específicas", () => {
    const r = calcularGrade({
      ...base,
      periodo: 10,
      disponibilidade: "noite",
      aprovadas: curriculo("computacao")
        .filter((d) => !d.optativa && periodoDisciplina(d, "matutino") < 10)
        .map((d) => d.codigo),
      maxCreditos: 999,
    });
    expect(r.grade.some((s) => s.disciplina.vagaOptativa)).toBe(true);
    expect(r.grade.some((s) => s.disciplina.grupo === "optativa-computacao")).toBe(false);
  });
});

// Limites da UFMA (créditos por semestre e aulas por turno).
describe("regras UFMA", () => {
  it("limite padrão de 26 CR e aviso acima disso", async () => {
    const { LIMITE_CR_UFMA } = await import("./grade");
    expect(LIMITE_CR_UFMA).toBe(26);
    expect(calcularGrade({ ...base, maxCreditos: 26 }).precisaCoordenacao).toBe(false);
  });
  it("noite comporta no máximo 20 aulas semanais (4 horários × 5 dias)", () => {
    const r = calcularGrade({ ...base, periodo: 10, disponibilidade: "noite", maxCreditos: 999 });
    expect(r.aulasPorTurno.noite).toBeLessThanOrEqual(20);
  });
});

// Ordem da lista de disciplinas por período e nome.
describe("ordenação do hall por período", () => {
  it("lista do 1º ao último período, não em ordem alfabética", () => {
    const cur = curriculo("computacao");
    const ordem = ordenarPorPeriodo(cur, "matutino").map((d) => d.nome);
    const periodos = ordenarPorPeriodo(cur, "matutino").map((d) =>
      periodoDisciplina(d, "matutino"),
    );
    expect(periodos).toEqual([...periodos].sort((a, b) => a - b));
    expect(periodos[0]).toBe(1);
    expect(ordem).not.toEqual([...ordem].sort((a, b) => a.localeCompare(b, "pt-BR")));
  });
  it("dentro do mesmo período ordena pelo nome", () => {
    const ordem = ordenarPorPeriodo(curriculo("computacao"), "matutino");
    const primeiro = ordem[0]!;
    const doMesmoPeriodo = ordem
      .filter((d) => periodoDisciplina(d, "matutino") === primeiro.periodo)
      .map((d) => d.nome);
    expect(doMesmoPeriodo).toEqual([...doMesmoPeriodo].sort((a, b) => a.localeCompare(b, "pt-BR")));
    expect(doMesmoPeriodo.length).toBeGreaterThan(1);
  });
  it("usa a matriz noturna ao ordenar pelo turno de matrícula noturno", () => {
    const ordem = ordenarPorPeriodo(curriculo("computacao"), "noturno").map((d) =>
      periodoDisciplina(d, "noturno"),
    );
    expect(ordem).toEqual([...ordem].sort((a, b) => a - b));
  });
});

// Categorias e ligações do fluxograma da Computação.
describe("trilha visual de Engenharia da Computação", () => {
  it("gera ligações de base aconselhada apenas a partir do 2º período", () => {
    const cur = curriculo("computacao");
    const ligs = listarLigacoesTrilha(cur, "matutino");
    expect(ligs.length).toBeGreaterThan(20);
    const porCodigo = new Map(cur.map((d) => [d.codigo, d]));
    expect(ligs.every((l) => periodoDisciplina(porCodigo.get(l.para)!, "matutino") >= 2)).toBe(
      true,
    );
  });
  it("sinaliza falta de base quando conhecimento prévio aconselhado não foi cursado", () => {
    expect(faltaBaseAconselhada("BC010", new Set())).toBe(true);
    expect(faltaBaseAconselhada("BC010", new Set(["BC001"]))).toBe(false);
  });
});

// Casos que motivaram correções no motor (regressões).
describe("cenários do diagnóstico (motor corrigido)", () => {
  const obrigatoriasAntes = (p: number, turno: "matutino" | "noturno") =>
    curriculo("computacao")
      .filter((d) => !d.optativa && periodoDisciplina(d, turno) < p)
      .map((d) => d.codigo);

  it("6º período noturno em dia recebe disciplinas do tecnológico, não eletivas do BICT", () => {
    const r = calcularGrade({
      ...base,
      periodo: 6,
      turnoCurso: "noturno",
      disponibilidade: "noite",
      aprovadas: obrigatoriasAntes(6, "noturno"),
      maxCreditos: 26,
    });
    expect(r.grade.some((s) => s.disciplina.grupo === "tecnologico")).toBe(true);
    expect(r.grade.some((s) => s.disciplina.grupo === "formativo" && s.disciplina.optativa)).toBe(
      false,
    );
  });
  it("7º período em dia recebe disciplinas do núcleo específico", () => {
    const r = calcularGrade({
      ...base,
      periodo: 7,
      disponibilidade: "noite",
      aprovadas: obrigatoriasAntes(7, "matutino"),
      maxCreditos: 26,
    });
    expect(r.grade.length).toBeGreaterThan(0);
    expect(r.grade.every((s) => s.disciplina.grupo === "especifico")).toBe(true);
  });
  it("eletivas nunca passam à frente de obrigatórias nem são chamadas de atrasadas", () => {
    const r = calcularGrade({
      ...base,
      periodo: 6,
      disponibilidade: "integral",
      aprovadas: [],
      maxCreditos: 999,
    });
    const eletivas = r.grade.filter((s) => s.disciplina.optativa);
    expect(eletivas.every((s) => !s.motivo.startsWith("Atrasada"))).toBe(true);
    const ultimaObrig = Math.max(...r.grade.map((s, i) => (s.disciplina.optativa ? -1 : i)));
    const primeiraElet = r.grade.findIndex((s) => s.disciplina.optativa);
    if (primeiraElet >= 0) expect(primeiraElet).toBeGreaterThan(ultimaObrig);
  });
  it("respeita o teto de horas eletivas por núcleo", () => {
    const r = calcularGrade({
      ...base,
      engenharia: "civil",
      periodo: 5,
      disponibilidade: "integral",
      aprovadas: curriculo("civil")
        .filter((d) => !d.optativa && periodoDisciplina(d, "matutino") < 5)
        .map((d) => d.codigo),
      maxCreditos: 999,
    });
    const formativas = r.grade.filter(
      (s) => s.disciplina.optativa && s.disciplina.grupo === "formativo",
    );
    const horas = formativas.reduce((a, s) => a + (s.disciplina.cargaHoraria ?? 0), 0);
    expect(horas).toBeGreaterThan(0);
    // Civil exige as quatro formativas comuns (240 h); faltam 90 h de formativo à escolha.
    expect(horas - (formativas.at(-1)?.disciplina.cargaHoraria ?? 0)).toBeLessThan(90);
    const comp = calcularGrade({
      ...base,
      periodo: 5,
      disponibilidade: "integral",
      aprovadas: obrigatoriasAntes(5, "matutino"),
      maxCreditos: 999,
    });
    // Na Computação as 330 h formativas já são obrigatórias: nenhuma eletiva formativa é sugerida.
    expect(
      comp.grade.some((s) => s.disciplina.optativa && s.disciplina.grupo === "formativo"),
    ).toBe(false);
    expect(comp.grade.some((s) => s.disciplina.grupo === "generalista")).toBe(false);
  });
  it("não sugere optativas do 2º ciclo para quem está no início do curso", () => {
    const r = calcularGrade({
      ...base,
      periodo: 1,
      disponibilidade: "integral",
      aprovadas: [],
      maxCreditos: 999,
    });
    expect(r.grade.some((s) => s.disciplina.grupo === "optativa-computacao")).toBe(false);
  });
  it("atividades complementares não viram aula", () => {
    const r = calcularGrade({
      ...base,
      periodo: 10,
      disponibilidade: "noite",
      aprovadas: obrigatoriasAntes(10, "matutino"),
      maxCreditos: 999,
    });
    expect(r.grade.some((s) => s.disciplina.nome === "Atividades Complementares")).toBe(false);
  });
  it("quem só pode de dia recebe o tecnológico de Computação no seu horário, com aviso do PPC", () => {
    const r = calcularGrade({
      ...base,
      periodo: 5,
      disponibilidade: "manha-tarde",
      aprovadas: obrigatoriasAntes(5, "matutino"),
    });
    expect(r.grade.every((s) => ["manha", "tarde"].includes(s.turno))).toBe(true);
    const tec = r.grade.find((s) => s.disciplina.grupo === "tecnologico");
    expect(tec?.foraDoTurnoPrevisto).toBe(true);
    expect(tec?.motivo).toContain("noite");
  });
  it("arestas do PPC para optativas do rol não entram no n_d (critério da seção 4.2.1)", () => {
    const rol = curriculo("computacao").filter((d) => d.grupo === "optativa-computacao");
    expect(rol).toHaveLength(14);
    for (const o of rol) {
      expect((BASE_ACONSELHADA[o.codigo] ?? []).every((b) => b.tipo === "complementar")).toBe(true);
    }
    expect(Object.values(BASES_OPTATIVAS).flatMap((b) => b.ppc)).toHaveLength(10);
  });
  it("base aconselhada pendente reduz a prioridade, sem bloquear", () => {
    const r = calcularGrade({
      ...base,
      periodo: 2,
      disponibilidade: "integral",
      aprovadas: [],
      maxCreditos: 999,
    });
    const integral = r.grade.find((s) => s.disciplina.nome === "Cálculo Integral");
    expect(integral?.motivo).toContain("base aconselhada pendente");
  });
});

// Previsão de formatura com TCC, estágio e atividades pendentes.
describe("previsão de formatura (corrigida)", () => {
  it("TCC, estágio e atividades complementares pendentes mantêm o curso em aberto", () => {
    const tudoMenosZeroCredito = curriculo("computacao")
      .filter((d) => d.creditos > 0)
      .map((d) => d.codigo);
    const p = calcularProgresso("computacao", tudoMenosZeroCredito, 26);
    expect(p.faltamCreditos).toBe(0);
    expect(p.semestres).toBeGreaterThanOrEqual(2);
  });
});

// Sugestão quando o aluno não informa o período (estimado pelo histórico).
describe("período não informado", () => {
  const obrigatoriasAntes = (p: number) =>
    curriculo("computacao")
      .filter((d) => !d.optativa && periodoDisciplina(d, "matutino") < p)
      .map((d) => d.codigo);

  it("sem histórico, parte do 1º período", () => {
    const r = calcularGrade({ ...base, periodo: null, disponibilidade: "integral" });
    expect(r.periodoEstimado).toBe(true);
    expect(r.periodoReferencia).toBe(1);
    expect(r.grade.every((s) => periodoDisciplina(s.disciplina, "matutino") <= 2)).toBe(true);
  });
  it("estima o período pelo que já foi cursado", () => {
    expect(estimarPeriodo("computacao", "matutino", new Set(obrigatoriasAntes(5)))).toBe(5);
    const r = calcularGrade({
      ...base,
      periodo: null,
      disponibilidade: "noite",
      aprovadas: obrigatoriasAntes(5),
      maxCreditos: 26,
    });
    expect(r.periodoReferencia).toBe(5);
    expect(r.grade.some((s) => s.disciplina.grupo === "tecnologico")).toBe(true);
    expect(r.grade.every((s) => !s.motivo.startsWith("Atrasada"))).toBe(true);
  });
  it("continua respeitando créditos e aulas por turno", () => {
    const r = calcularGrade({
      ...base,
      periodo: null,
      disponibilidade: "noite",
      aprovadas: obrigatoriasAntes(3),
      maxCreditos: 12,
    });
    expect(r.creditos).toBeLessThanOrEqual(12);
    expect(r.aulasPorTurno.noite).toBeLessThanOrEqual(20);
  });
});

// Limite de pesadas por semestre, ajustes do aluno e efeito das reprovações.
describe("limite de disciplinas difíceis", () => {
  it("não passa do limite e explica o que foi adiado", () => {
    const r = calcularGrade({
      ...base,
      periodo: 2,
      disponibilidade: "integral",
      maxCreditos: 999,
      maxPesadas: 1,
    });
    expect(r.pesadas).toBe(1);
    expect(r.grade.filter((s) => s.dificuldade.pesada)).toHaveLength(1);
    expect(r.bloqueadas.some((b) => b.motivo.includes("limite de 1 disciplina difícil"))).toBe(true);
  });
  it("sem limite, não adia nada por dificuldade", () => {
    const r = calcularGrade({
      ...base,
      periodo: 1,
      disponibilidade: "integral",
      maxCreditos: 30,
      maxPesadas: null,
    });
    expect(r.bloqueadas.some((b) => b.motivo.startsWith("Adiada"))).toBe(false);
  });
  it("o ajuste do aluno prevalece sobre a classificação", () => {
    const calculo = DISCIPLINAS.find((d) => d.nome === "Cálculo Diferencial")!;
    const ctsoc = DISCIPLINAS.find((d) => d.nome === "Ciência, Tecnologia e Sociedade")!;
    expect(avaliarDificuldade(calculo).nivel).toBe("pesada");
    expect(avaliarDificuldade(calculo, { ajustes: { BC001: "leve" } }).pesada).toBe(false);
    expect(avaliarDificuldade(ctsoc).nivel).toBe("leve");
    expect(avaliarDificuldade(ctsoc, { ajustes: { [ctsoc.codigo]: "pesada" } }).pesada).toBe(true);
    expect(avaliarDificuldade(ctsoc, { ajustes: { [ctsoc.codigo]: "moderada" } }).nivel).toBe(
      "moderada",
    );
  });
  it("reprovação anterior sobe um nível, mas só até moderada", () => {
    const es = DISCIPLINAS.find((d) => d.nome === "Engenharia de Software")!;
    const bd = DISCIPLINAS.find((d) => d.nome === "Banco de Dados")!;
    expect(avaliarDificuldade(es).nivel).toBe("leve");
    expect(avaliarDificuldade(es, { reprovadas: new Set([es.codigo]) }).nivel).toBe("moderada");
    expect(avaliarDificuldade(bd, { reprovadas: new Set([bd.codigo]) }).nivel).toBe("moderada");
    const calc = DISCIPLINAS.find((d) => d.nome === "Cálculo Diferencial")!;
    expect(avaliarDificuldade(calc, { reprovadas: new Set([calc.codigo]) }).nivel).toBe("pesada");
  });
  it("reprovada intermediária não vira difícil nem sai da sugestão pelo limite de difíceis", () => {
    const cur = curriculo("computacao");
    const ate3 = cur
      .filter((d) => !d.optativa && periodoDisciplina(d, "matutino") <= 3)
      .map((d) => d.codigo)
      .filter((c) => !["BF007", "BC018", "CT001"].includes(c));
    const r = calcularGrade({
      ...base,
      periodo: null,
      aprovadas: ate3,
      reprovadas: ["BF007", "BC018"],
      maxPesadas: 2,
      maxCreditos: 26,
    });
    const fq = r.grade.find((s) => s.disciplina.codigo === "BF007");
    expect(fq).toBeDefined();
    expect(fq?.dificuldade.nivel).toBe("moderada");
    expect(fq?.dificuldade.motivos).toContain("você já reprovou");
  });
  it("revisão: casos que a regra antiga errava", () => {
    const nivel = (nome: string) =>
      avaliarDificuldade(DISCIPLINAS.find((d) => d.nome === nome)!).nivel;
    // eram pesadas só por 90 h ou pelo nome, são moderadas
    expect(nivel("Banco de Dados")).toBe("moderada");
    expect(nivel("Paradigmas de Programação")).toBe("moderada");
    expect(nivel("Vetores e Geometria Analítica")).toBe("pesada");
    // 90 h no fim de uma cadeia longa de bases (Arquitetura de Computadores, Sistemas Operacionais)
    expect(nivel("Comunicação de Dados e Redes de Computadores")).toBe("pesada");
    // eram leves, mas exigem bastante
    expect(nivel("Algoritmos e Estruturas de Dados I")).toBe("moderada");
    expect(nivel("Eletrônica Aplicada")).toBe("moderada");
    expect(nivel("Cálculo Numérico")).toBe("pesada");
    expect(nivel("Álgebra Linear")).toBe("pesada");
    expect(nivel("Fenômenos Mecânicos")).toBe("moderada");
    expect(nivel("Fenômenos Eletromagnéticos")).toBe("moderada");
    expect(nivel("Mecânica dos Sólidos")).toBe("moderada");
    expect(nivel("Mecânica dos Fluidos")).toBe("moderada");
    // matemática pesada, física moderada
    expect(nivel("Introdução à Probabilidade e Estatística")).toBe("pesada");
    expect(nivel("Lógica e Matemática Discreta")).toBe("pesada");
    expect(nivel("Oscilações, Ondas e Óptica")).toBe("moderada");
    expect(nivel("Computação Gráfica")).toBe("pesada");
    expect(nivel("Processamento de Imagens")).toBe("pesada");
    expect(nivel("Sistemas Operacionais")).toBe("moderada");
    // atividades não contam como pesadas
    expect(nivel("Atividades Acadêmicas Complementares (BICT)")).toBe("leve");
  });
  it("toda disciplina do currículo de Computação tem classificação revisada", () => {
    for (const d of curriculo("computacao"))
      expect(avaliarDificuldade(d).motivos.length, d.codigo).toBeGreaterThan(0);
  });
  it("Libras não é confundida com Processamento de Sinais", () => {
    const libras = DISCIPLINAS.find((d) => d.nome === "Linguagem Brasileira de Sinais")!;
    expect(avaliarDificuldade(libras).pesada).toBe(false);
  });
});

// Situações vindas do histórico (a confirmar, reprovações anteriores).
describe("histórico importado no motor", () => {
  it("disciplina a confirmar continua elegível e vem sinalizada", () => {
    const r = calcularGrade({
      ...base,
      periodo: 2,
      disponibilidade: "integral",
      aprovadas: ["BC001"],
      indeterminadas: ["BC009"],
      maxCreditos: 999,
    });
    const algebra = r.grade.find((s) => s.disciplina.codigo === "BC009");
    expect(algebra?.motivo).toContain("situação a confirmar");
  });
  it("reprovação em tentativa anterior pesa na dificuldade mesmo depois de aprovada em outra", () => {
    const comHistorico = calcularGrade({
      ...base,
      periodo: 7,
      disponibilidade: "noite",
      aprovadas: [
        ...curriculo("computacao")
          .filter((d) => !d.optativa && periodoDisciplina(d, "matutino") < 7)
          .map((d) => d.codigo),
        "CE001",
        "CE002",
        "CE004",
        "CE005",
      ],
      reprovacoesAnteriores: ["CE003"],
      maxCreditos: 999,
    });
    const cg = comHistorico.grade.find((s) => s.disciplina.codigo === "CE003");
    expect(cg?.dificuldade.motivos).toContain("você já reprovou");
  });
});

// A sugestão é sempre para o período seguinte ao informado.
describe("sugestão para o período seguinte", () => {
  const cur = curriculo("computacao");
  const obrigDe = (n: number) =>
    cur.filter((d) => !d.optativa && periodoDisciplina(d, "matutino") === n).map((d) => d.codigo);

  it("com o período informado, a sugestão é para o seguinte", () => {
    const r = calcularGrade({ ...base, periodo: 3, aprovadas: [...obrigDe(1), ...obrigDe(2)] });
    expect(r.periodoAlvo).toBe(4);
  });

  it("sem o período informado, não há número de período na sugestão", () => {
    const r = calcularGrade({ ...base, periodo: null, aprovadas: obrigDe(1) });
    expect(r.periodoAlvo).toBeNull();
  });

  it("aluno indo para o 4º com reprovações: reprovadas e pendências antigas vêm antes do 4º", () => {
    // Aprovado em quase tudo do 1º ao 3º, mas reprovou Cálculo Integral (2º) e não fez uma do 1º.
    const pendente1 = "BC007"; // Vetores e GA (1º)
    const aprovadas = [...obrigDe(1), ...obrigDe(2), ...obrigDe(3)].filter(
      (c) => c !== pendente1 && c !== "BC010",
    );
    const r = calcularGrade({
      ...base,
      periodo: 3,
      aprovadas,
      reprovadas: ["BC010"],
      maxCreditos: 20,
    });
    const codigos = r.grade.map((s) => s.disciplina.codigo);
    expect(codigos).toContain("BC010");
    expect(codigos).toContain(pendente1);
    // Não sugere só disciplinas do 4º: as atrasadas entram primeiro.
    const ordem = r.grade.map((s) => periodoDisciplina(s.disciplina, "matutino"));
    expect(ordem[0]).toBeLessThan(4);
    expect(r.grade.find((s) => s.disciplina.codigo === "BC010")?.motivo).toMatch(
      /refazer o quanto antes/,
    );
    expect(r.grade.find((s) => s.disciplina.codigo === pendente1)?.motivo).toMatch(/Atrasada \(1º/);
    // E o limite de créditos continua valendo só para as sugeridas.
    expect(r.creditos).toBeLessThanOrEqual(20);
  });
});

// Ramos de aprofundamento: optativas do ramo no lugar das vagas genéricas.
describe("ramos de aprofundamento (Optativas I, II e III)", () => {
  const cur = curriculo("computacao");
  const ate9 = cur
    .filter((d) => !d.optativa && !d.vagaOptativa && periodoDisciplina(d, "matutino") <= 9)
    .map((d) => d.codigo);

  it("cada ramo tem 3 optativas de 60 h do rol do PPC e bases obrigatórias existentes", () => {
    expect(TRILHAS_ESPECIALIZACAO).toHaveLength(5);
    for (const t of TRILHAS_ESPECIALIZACAO) {
      expect(new Set(t.optativas).size, t.id).toBe(3);
      for (const c of t.optativas) {
        const d = cur.find((x) => x.codigo === c);
        expect(d?.grupo, c).toBe("optativa-computacao");
        expect(d?.cargaHoraria, c).toBe(60);
        const b = BASES_OPTATIVAS[c]!;
        for (const base of [...b.ppc, ...b.recomendadas]) {
          const db = cur.find((x) => x.codigo === base);
          expect(db, `${c} → ${base}`).toBeDefined();
          expect(db?.optativa, `${c} → ${base}`).toBe(false);
        }
      }
    }
  });

  it("sem ramo, as vagas genéricas continuam genéricas", () => {
    const r = calcularGrade({ ...base, periodo: 9, aprovadas: ate9, maxCreditos: 40 });
    expect(r.grade.some((s) => s.disciplina.vagaOptativa)).toBe(true);
    expect(r.grade.some((s) => s.disciplina.grupo === "optativa-computacao")).toBe(false);
  });

  it("com ramo, cada vaga é sugerida como a optativa do ramo", () => {
    const ramo = trilhaEspecializacao("dados")!;
    const r = calcularGrade({
      ...base,
      periodo: 9,
      aprovadas: ate9,
      maxCreditos: 40,
      optativasPreferidas: { codigos: ramo.optativas, rotulo: ramo.nome },
    });
    const porVaga = Object.fromEntries(r.grade.filter((s) => s.vaga).map((s) => [s.vaga!, s]));
    expect(porVaga["OP001"]?.disciplina.codigo).toBe("CO009");
    expect(porVaga["OP002"]?.disciplina.codigo).toBe("CO010");
    expect(porVaga["OP003"]?.disciplina.codigo).toBe("CO005");
    expect(porVaga["OP001"]?.motivo).toContain("Optativa I do ramo Engenharia de Dados");
    expect(r.grade.some((s) => s.disciplina.vagaOptativa)).toBe(false);
  });

  it("optativa do ramo já aprovada preenche a vaga e não é sugerida de novo", () => {
    const ramo = trilhaEspecializacao("ia")!;
    const r = calcularGrade({
      ...base,
      periodo: 9,
      aprovadas: [...ate9, "CO010", "OP001"],
      maxCreditos: 40,
      optativasPreferidas: { codigos: ramo.optativas, rotulo: ramo.nome },
    });
    const porVaga = Object.fromEntries(
      r.grade.filter((s) => s.vaga).map((s) => [s.vaga!, s.disciplina.codigo]),
    );
    expect(porVaga).toEqual({ OP002: "CO012", OP003: "CO006" });
  });
});

// Qual optativa do ramo aparece em cada vaga do fluxograma.
describe("nomes das vagas no fluxograma com ramo escolhido", () => {
  const vagas = ["OP001", "OP002", "OP003"];
  it("sem ramo, nenhuma vaga muda de nome", () => {
    expect(optativasDasVagas(null, vagas, {}).size).toBe(0);
  });
  it("com ramo, cada vaga mostra a optativa do ramo na ordem", () => {
    const m = optativasDasVagas(trilhaEspecializacao("dados"), vagas, {});
    expect([...m.entries()]).toEqual([
      ["OP001", "CO009"],
      ["OP002", "CO010"],
      ["OP003", "CO005"],
    ]);
  });
  it("vaga preenchida por optativa do ramo já cursada mostra essa optativa", () => {
    const m = optativasDasVagas(trilhaEspecializacao("ia"), vagas, {
      CO012: "aprovada",
      OP001: "aprovada",
    });
    expect(m.get("OP001")).toBe("CO012");
    expect(m.get("OP002")).toBe("CO010");
    expect(m.get("OP003")).toBe("CO006");
  });
});

// Transportes: catálogo, cargas, optativas e noturno.
describe("Engenharia de Transportes (PPC Transportes)", () => {
  const cur = curriculo("transportes");
  const ch = (ds: { cargaHoraria?: number }[]) => ds.reduce((a, d) => a + (d.cargaHoraria ?? 0), 0);
  const obrig = cur.filter((d) => !d.optativa);

  it("2º ciclo (7º–10º) soma 1.390 h, a carga que bate com os créditos da Tab. 07", () => {
    const ciclo2 = obrig.filter((d) => d.engenharias !== "bict" && d.grupo === "especifico");
    expect(ch(ciclo2)).toBe(1390);
    const disciplinas = ciclo2.filter((d) => d.creditos > 0);
    expect(ch(disciplinas)).toBe(1050); // 870 h obrigatórias + 180 h optativas
    expect(ch(disciplinas.filter((d) => d.vagaOptativa))).toBe(180);
    // créditos: 52 T × 15 h + 5 P × 30 h + 8 E × 15 h
    const t = disciplinas.reduce((a, d) => a + (d.creditosTeoricos ?? 0), 0);
    const pr = disciplinas.reduce((a, d) => a + (d.creditosPraticos ?? 0), 0);
    const e = disciplinas.reduce(
      (a, d) => a + (d.creditos - (d.creditosTeoricos ?? 0) - (d.creditosPraticos ?? 0)),
      0,
    );
    expect(t * 15 + pr * 30 + e * 15).toBe(1050);
  });

  it("formativo do BICT para Transportes: 270 h, com Resistência dos Materiais no 4º período", () => {
    const form = obrig.filter((d) => d.grupo === "formativo");
    expect(form.map((d) => d.codigo).sort()).toEqual(["BF008", "BF009", "TR001", "TR002", "TR003"]);
    expect(ch(form)).toBe(270);
    expect(
      periodoDisciplina(
        cur.find((d) => d.codigo === "TR003")!,
        "matutino",
      ),
    ).toBe(4);
    // formativas obrigatórias só da Computação viram eletivas em Transportes
    expect(cur.find((d) => d.codigo === "BF011")?.optativa).toBe(true);
    // Mecânica dos Sólidos é outra disciplina: segue no catálogo do BICT, mas como eletiva
    const ms = cur.find((d) => d.codigo === "BF010")!;
    expect(ms.nome).toBe("Mecânica dos Sólidos");
    expect(ms.optativa).toBe(true);
  });

  it("opções para Optativa I, II e III de Transportes: as 23 sugestões da Tab. 08", () => {
    const opcoes = cur.filter(ehOpcaoDeOptativa);
    expect(opcoes).toHaveLength(23);
    expect(opcoes.every((d) => d.optativa && d.cargaHoraria === 60 && d.areaOptativa)).toBe(true);
    expect(opcoes.find((d) => d.codigo === "BF001")?.grupo).toBe("optativa-transportes");
    const st = preencherVagasOptativas({ TR410: "aprovada" }, "transportes", {
      aprovada: "aprovada",
      cursando: "cursando",
      pendente: "pendente",
    });
    expect(st["TR301"]).toBe("aprovada");
    expect(st["TR302"]).toBeUndefined();
  });

  it("núcleo de Transportes do 5º–6º período: 10 disciplinas, 600 h", () => {
    const nucleo = obrig.filter((d) => d.grupo === "tecnologico");
    expect(nucleo).toHaveLength(10);
    expect(ch(nucleo)).toBe(600);
  });

  it("não traz nada da Computação e recomenda disciplinas de Transportes", () => {
    expect(cur.some((d) => d.engenharias !== "bict" && d.engenharias.includes("computacao"))).toBe(
      false,
    );
    const ate6 = obrig.filter((d) => periodoDisciplina(d, "matutino") <= 6).map((d) => d.codigo);
    const r = calcularGrade({ ...base, engenharia: "transportes", periodo: 6, aprovadas: ate6 });
    expect(r.grade.length).toBeGreaterThan(0);
    // Disciplinas de Transportes ou as eletivas que faltam para fechar as 2.400 h do BICT.
    expect(
      r.grade.every(
        (s) => s.disciplina.codigo.startsWith("TR") || s.disciplina.engenharias === "bict",
      ),
    ).toBe(true);
    expect(r.grade.some((s) => s.disciplina.codigo.startsWith("TR"))).toBe(true);
  });

  it("cobra as 180 h que faltam para fechar o BICT: 60 h de formativo e 120 h de eletivo", () => {
    const bict = obrig.filter((d) => d.grupo !== "especifico");
    expect(ch(bict)).toBe(2220);
    const faltam = horasEletivasFaltando("transportes", new Set());
    expect(faltam.get("formativo")).toBe(60);
    expect(faltam.get("generalista")).toBe(120);
  });
});

// Aeroespacial: catálogo, cargas, optativas e noturno balanceado.
describe("Engenharia Aeroespacial (PPC Aeroespacial 2020)", () => {
  const cur = curriculo("aeroespacial");
  const ch = (ds: { cargaHoraria?: number }[]) => ds.reduce((a, d) => a + (d.cargaHoraria ?? 0), 0);
  const obrig = cur.filter((d) => !d.optativa);

  it("soma as 3.880 h do PPC (Tab. 04): 2.400 h de BICT + 1.480 h de 2º ciclo", () => {
    expect(ch(obrig)).toBe(3880);
    const bict = obrig.filter((d) => d.grupo !== "especifico");
    expect(ch(bict)).toBe(2400);
  });
  it("formativo de 330 h com as seis disciplinas da Tab. 01", () => {
    const f = obrig.filter((d) => d.grupo === "formativo");
    expect(ch(f)).toBe(330);
    expect(f.map((d) => d.codigo).sort()).toEqual(
      ["BF008", "BF009", "BF010", "BF011", "BF016", "TR003"].sort(),
    );
    // Demais formativas viram eletivas (ex.: AED I, Físico-química).
    expect(cur.find((d) => d.codigo === "BF013")?.optativa).toBe(true);
    expect(cur.find((d) => d.codigo === "BF007")?.optativa).toBe(true);
    // Na trilha, as formativas exigidas aparecem como obrigatórias da engenharia cursadas no BICT.
    const ft = cur.find((d) => d.codigo === "BF016");
    expect(ft && categoriaTrilha(ft)).toBe("engenharia-no-bict");
  });
  it("núcleo tecnológico de 720 h (Tab. 02), com Laboratório de Programação do BICT no 5º", () => {
    const t = obrig.filter((d) => d.grupo === "tecnologico");
    expect(ch(t)).toBe(720);
    const lab = cur.find((d) => d.codigo === "BF012");
    expect(lab?.grupo).toBe("tecnologico");
    expect(lab && periodoDisciplina(lab, "matutino")).toBe(5);
  });
  it("2º ciclo: 1.020 h de disciplinas + 180 h de optativas + estágio, TCC e atividades", () => {
    const ciclo2 = obrig.filter((d) => d.grupo === "especifico");
    expect(ch(ciclo2)).toBe(1480);
    const disciplinas = ciclo2.filter((d) => d.creditos > 0 && !d.vagaOptativa);
    expect(ch(disciplinas)).toBe(1020);
    expect(ch(ciclo2.filter((d) => d.vagaOptativa))).toBe(180);
    // Direito Administrativo, formativa eletiva do BICT, é obrigatória no 7º período.
    const dir = cur.find((d) => d.codigo === "BF003");
    expect(dir?.optativa).toBe(false);
    expect(dir && periodoDisciplina(dir, "matutino")).toBe(7);
  });
  it("as 23 optativas sugeridas (Tab. 06) preenchem as vagas", () => {
    expect(cur.filter(ehOpcaoDeOptativa)).toHaveLength(23);
    const st = preencherVagasOptativas({ AE403: "aprovada" }, "aeroespacial", {
      aprovada: "aprovada",
      cursando: "cursando",
      pendente: "pendente",
    });
    expect(st["AE301"]).toBe("aprovada");
  });
  it("noturno balanceado em horas, quantidade e peso, com as bases antes", () => {
    const horas = new Map<number, number>();
    const qtd = new Map<number, number>();
    const pesadas = new Map<number, number>();
    for (const d of obrig) {
      const pn = periodoDisciplina(d, "noturno");
      // BICT noturno até o 7º; 2º ciclo do 8º em diante.
      if (d.grupo === "especifico") expect(pn, d.nome).toBeGreaterThanOrEqual(8);
      else expect(pn, d.nome).toBeLessThanOrEqual(7);
      for (const b of BASE_ACONSELHADA[d.codigo] ?? []) {
        const base = obrig.find((x) => x.codigo === b.codigo);
        // Pares só do BICT seguem a matriz noturna do próprio BICT.
        if (base && !(base.engenharias === "bict" && d.engenharias === "bict"))
          expect(periodoDisciplina(base, "noturno"), `${b.codigo} → ${d.codigo}`).toBeLessThan(pn);
      }
      if (d.creditos > 0) {
        horas.set(pn, (horas.get(pn) ?? 0) + (d.cargaHoraria ?? 0));
        qtd.set(pn, (qtd.get(pn) ?? 0) + 1);
        if (avaliarDificuldade(d).nivel === "pesada") pesadas.set(pn, (pesadas.get(pn) ?? 0) + 1);
      }
    }
    expect(Math.max(...horas.keys())).toBe(11);
    for (const [p, h] of horas) {
      if (p === 2) continue; // matriz noturna do BICT
      expect(h, `${p}º período`).toBeGreaterThanOrEqual(300);
      expect(h, `${p}º período`).toBeLessThanOrEqual(330);
    }
    // 6º (com Mecânica Orbital, de 30 h) e 7º já têm TCC e atividades do BICT.
    expect(qtd.get(6)).toBe(6);
    expect(qtd.get(7)).toBe(5);
    // Uma pesada por período; o 6º tem duas (Sinais e Sistemas e Mecânica Orbital, mantida no 6º).
    for (const p of [4, 5, 7]) expect(pesadas.get(p) ?? 0, `${p}º período`).toBeLessThanOrEqual(1);
    expect(pesadas.get(6)).toBe(2);
  });
  it("não traz disciplinas próprias da Computação nem de Transportes, exceto Resistência dos Materiais", () => {
    expect(cur.some((d) => /^(CT|CE|CO)\d/.test(d.codigo))).toBe(false);
    expect(cur.filter((d) => d.codigo.startsWith("TR")).map((d) => d.codigo)).toEqual(["TR003"]);
  });
});

// Formação generalista: exigências do PPC do BICT e livre escolha.
describe("formação generalista (só concluir o BICT)", () => {
  const cur = curriculo("bict");
  const ch = (ds: { cargaHoraria?: number }[]) => ds.reduce((a, d) => a + (d.cargaHoraria ?? 0), 0);

  it("não inclui nada do 2º ciclo e oferece o tecnológico como livre escolha", () => {
    expect(cur.some((d) => d.grupo === "especifico" || d.grupo === "optativa-computacao")).toBe(
      false,
    );
    const tec = cur.filter((d) => d.grupo === "tecnologico");
    expect(tec.length).toBeGreaterThan(0);
    expect(tec.every((d) => d.optativa)).toBe(true);
  });

  it("trilha com as quatro formativas da Tabela 5 do BICT e 90 h de formativo à escolha", () => {
    expect(
      cur
        .filter((d) => d.grupo === "formativo" && !d.optativa)
        .map((d) => d.codigo)
        .sort(),
    ).toEqual(["BF008", "BF009", "BF010", "BF011"]);
    expect(horasEletivasFaltando("bict", new Set()).get("formativo")).toBe(90);
  });

  it("soma 2.400 h como no PPC: obrigatórias + formativo + 180 limitada + 540 livre", () => {
    const obrig = ch(cur.filter((d) => !d.optativa));
    const eletivas = exigenciasEletivas("bict").reduce((a, e) => a + e.horas, 0);
    expect(obrig + eletivas).toBe(2400);
    expect(exigenciasEletivas("bict").find((e) => e.grupo === "generalista")?.horas).toBe(180);
    expect(exigenciasEletivas("bict").find((e) => e.grupo === "livre")?.horas).toBe(540);
  });

  it("eletivas além do mínimo de cada núcleo contam na livre escolha", () => {
    const bg = cur.filter((d) => d.grupo === "generalista").slice(0, 5); // 5 × 60 h = 300 h
    const ct = cur.find((d) => d.codigo === "CT004")!; // 90 h
    const f = horasEletivasFaltando("bict", new Set([...bg.map((d) => d.codigo), ct.codigo]));
    expect(f.get("generalista")).toBe(Math.max(0, 180 - ch(bg)));
    expect(f.get("livre")).toBe(540 - (ch(bg) - 180) - 90);
  });

  it("recomenda eletivas do BICT e nunca disciplinas da engenharia", () => {
    const comum = cur.filter((d) => !d.optativa && d.grupo === "comum").map((d) => d.codigo);
    const r = calcularGrade({
      ...base,
      engenharia: "bict",
      periodo: 5,
      aprovadas: comum,
      maxCreditos: 26,
    });
    expect(r.grade.length).toBeGreaterThan(0);
    expect(r.grade.every((s) => cur.some((d) => d.codigo === s.disciplina.codigo))).toBe(true);
    expect(r.grade.some((s) => s.disciplina.optativa)).toBe(true);
  });

  it("matriz de 6 semestres no matutino e 7 no noturno", () => {
    expect(duracaoPercurso("bict", "matutino")).toBe(6);
    expect(duracaoPercurso("bict", "noturno")).toBe(7);
    expect(duracaoPercurso("computacao", "matutino")).toBe(10);
  });
});

// Civil, Mecânica e Ambiental e Sanitária: só o BICT com as formativas comuns.
describe("engenharias sem PPC do 2º ciclo", () => {
  for (const eng of ["civil", "mecanica", "ambiental"] as const) {
    it(`${eng}: trilha com o núcleo comum e só as quatro formativas comuns, tudo no BICT`, () => {
      const cur = curriculo(eng).filter((d) => !d.optativa);
      expect(cur.every((d) => d.engenharias === "bict")).toBe(true);
      expect(
        cur
          .filter((d) => d.grupo !== "comum")
          .map((d) => d.codigo)
          .sort(),
      ).toEqual(["BF008", "BF009", "BF010", "BF011"]);
      expect(exigenciasEletivas(eng).find((e) => e.grupo === "formativo")?.horas).toBe(90);
    });
  }
});

// Quem estuda só à noite: 20 horários por semana, 4 por disciplina de 60 h; a sugestão tem no máximo 5.
describe("limite de disciplinas para quem estuda só à noite", () => {
  // Aluno do noturno da Computação com o 1º e o 2º períodos aprovados (cenário da simulação).
  const cur = curriculo("computacao");
  const aprovadas = cur
    .filter((d) => !d.optativa && periodoDisciplina(d, "noturno") <= 2)
    .map((d) => d.codigo);
  const perfil = {
    ...base,
    periodo: 2,
    turnoCurso: "noturno" as const,
    aprovadas,
    maxCreditos: 26,
    maxPesadas: 3,
  };

  it("sugere no máximo 5 disciplinas e adia as demais com o motivo", () => {
    const sem = calcularGrade({ ...perfil, disponibilidade: "integral" });
    expect(sem.grade.length).toBeGreaterThan(5);
    const r = calcularGrade({ ...perfil, disponibilidade: "noite" });
    expect(r.grade).toHaveLength(5);
    // Entram as 5 de maior prioridade, na mesma ordem da sugestão sem limite.
    expect(r.grade.map((s) => s.disciplina.codigo)).toEqual(
      calcularGrade({ ...perfil, disponibilidade: "noite", maxCreditos: 36, maxPesadas: null })
        .grade.slice(0, 5)
        .map((s) => s.disciplina.codigo),
    );
    expect(r.bloqueadas.some((b) => b.motivo.includes("limite de 5 disciplinas no semestre"))).toBe(
      true,
    );
  });

  it("as outras disponibilidades não têm esse limite", () => {
    for (const d of DISPONIBILIDADES)
      if (d.id !== "noite") expect(d.maxDisciplinas, d.id).toBeUndefined();
  });
});

// As vagas Optativa I, II e III contam na barra de optativas da previsão, e não em "demais".
describe("previsão: optativas pelas vagas", () => {
  const opt = (eng: Parameters<typeof calcularProgresso>[0], aprovadas: string[]) =>
    calcularProgresso(eng, aprovadas, 26).porCategoria.find((c) => c.categoria === "optativa")!;
  it("sem histórico, a Computação mostra as 3 optativas que faltam", () => {
    expect(opt("computacao", [])).toMatchObject({ faltam: 3, total: 3, feitas: 0 });
  });
  it("vaga preenchida conta como feita, sem contar a optativa de novo", () => {
    expect(opt("computacao", ["OP001", "CO009"])).toMatchObject({ faltam: 2, total: 3, feitas: 1 });
  });
  it("Transportes e Aeroespacial também contam as vagas", () => {
    expect(opt("transportes", []).faltam).toBeGreaterThanOrEqual(3);
    expect(opt("aeroespacial", []).faltam).toBeGreaterThanOrEqual(3);
  });
});
