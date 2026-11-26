import { describe, it, expect } from "vitest";
import { calcularGrade, calcularProgresso, curriculo, DISCIPLINAS, DURACAO_BICT, ordenarPorPeriodo, periodoDisciplina } from "./grade";
import { listarLigacoesTrilha, faltaBaseAconselhada } from "./trilha-computacao";

const base = { periodo: 2, engenharia: "computacao" as const, disponibilidade: "integral" as const, aprovadas: [], reprovadas: [], maxCreditos: 30 };

describe("calcularGrade", () => {
  it("prioriza disciplinas reprovadas", () => {
    const r = calcularGrade({ ...base, reprovadas: ["BC001"] });
    expect(r.grade[0]?.disciplina.codigo).toBe("BC001");
  });
  it("não transforma conhecimentos aconselhados em pré-requisitos", () => {
    const r = calcularGrade({ ...base, periodo: 8, maxCreditos: 999 });
    expect(r.bloqueadas.some((s) => s.disciplina.nome === "Compiladores" && s.motivo.includes("pré-requisito"))).toBe(false);
  });
  it("só noite respeita turno", () => {
    const r = calcularGrade({ ...base, disponibilidade: "noite" });
    expect(r.grade.length).toBeGreaterThan(0);
    expect(r.grade.every((s) => s.turno === "noite")).toBe(true);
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

describe("catálogo dos PPCs anexados", () => {
  it("inclui os 23 componentes comuns e as 1200 horas do BICT", () => {
    const comum = DISCIPLINAS.filter((d) => d.grupo === "comum");
    expect(comum).toHaveLength(23);
    expect(comum.reduce((n, d) => n + (d.cargaHoraria ?? 0), 0)).toBe(1200);
    expect(comum.reduce((n, d) => n + d.creditos, 0)).toBe(76);
  });
  it("inclui as 24 formativas e 19 generalistas do BICT", () => {
    expect(DISCIPLINAS.filter((d) => d.grupo === "formativo")).toHaveLength(24);
    expect(DISCIPLINAS.filter((d) => d.grupo === "generalista")).toHaveLength(19);
  });
  it("inclui o apêndice tecnológico completo, com 750 horas", () => {
    const ds = DISCIPLINAS.filter((d) => d.grupo === "tecnologico");
    expect(ds).toHaveLength(12);
    expect(ds.reduce((n, d) => n + (d.cargaHoraria ?? 0), 0)).toBe(750);
  });
  it("inclui as 14 opções de optativas do segundo ciclo", () => {
    expect(DISCIPLINAS.filter((d) => d.grupo === "optativa-computacao")).toHaveLength(14);
  });
  it("distingue a matriz noturna da matutina", () => {
    const desenho = DISCIPLINAS.find((d) => d.nome === "Desenho Computacional");
    expect(desenho).toBeDefined();
    if (!desenho) throw new Error("Disciplina ausente");
    expect(periodoDisciplina(desenho, "matutino")).toBe(1);
    expect(periodoDisciplina(desenho, "noturno")).toBe(2);
    expect(DURACAO_BICT.matutino).toBe(6);
    expect(DURACAO_BICT.noturno).toBe(7);
  });
  it("não mistura o núcleo de Computação com outras engenharias", () => {
    expect(curriculo("civil").some((d) => d.grupo === "especifico")).toBe(false);
    expect(curriculo("computacao").some((d) => d.nome === "Inteligência Artificial")).toBe(true);
  });
});

describe("progresso parcial", () => {
  it("contabiliza os cinco cálculos obrigatórios do BICT", () => {
    expect(calcularProgresso("computacao", [], 24).porCategoria.find((c) => c.categoria === "calculo")?.faltam).toBe(5);
  });
  it("todas as disciplinas aprovadas zeram a carga cadastrada", () => {
    expect(calcularProgresso("computacao", curriculo("computacao").map((d) => d.codigo), 24).semestres).toBe(0);
  });
  it("as três optativas de computação não são substituídas por eletivas BICT", () => {
    const bict = DISCIPLINAS.filter((d) => d.engenharias === "bict").map((d) => d.codigo);
    expect(calcularProgresso("computacao", bict, 24).porCategoria.find((c) => c.categoria === "optativa")?.faltam).toBe(3);
  });
});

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

describe("ordenação do hall por período", () => {
  it("lista do 1º ao último período, não em ordem alfabética", () => {
    const cur = curriculo("computacao");
    const ordem = ordenarPorPeriodo(cur, "matutino").map((d) => d.nome);
    const periodos = ordenarPorPeriodo(cur, "matutino").map((d) => periodoDisciplina(d, "matutino"));
    expect(periodos).toEqual([...periodos].sort((a, b) => a - b));
    expect(periodos[0]).toBe(1);
    expect(ordem).not.toEqual([...ordem].sort((a, b) => a.localeCompare(b, "pt-BR")));
  });
  it("dentro do mesmo período ordena pelo nome", () => {
    const ordem = ordenarPorPeriodo(curriculo("computacao"), "matutino");
    const primeiro = ordem[0]!;
    const doMesmoPeriodo = ordem.filter((d) => periodoDisciplina(d, "matutino") === primeiro.periodo).map((d) => d.nome);
    expect(doMesmoPeriodo).toEqual([...doMesmoPeriodo].sort((a, b) => a.localeCompare(b, "pt-BR")));
    expect(doMesmoPeriodo.length).toBeGreaterThan(1);
  });
  it("usa a matriz noturna ao ordenar pelo turno de matrícula noturno", () => {
    const ordem = ordenarPorPeriodo(curriculo("computacao"), "noturno").map((d) => periodoDisciplina(d, "noturno"));
    expect(ordem).toEqual([...ordem].sort((a, b) => a - b));
  });
});

describe("trilha visual de Engenharia da Computação", () => {
  it("gera ligações de base aconselhada apenas a partir do 2º período", () => {
    const cur = curriculo("computacao");
    const ligs = listarLigacoesTrilha(cur, "matutino");
    expect(ligs.length).toBeGreaterThan(20);
    const porCodigo = new Map(cur.map((d) => [d.codigo, d]));
    expect(ligs.every((l) => periodoDisciplina(porCodigo.get(l.para)!, "matutino") >= 2)).toBe(true);
  });
  it("sinaliza falta de base quando conhecimento prévio aconselhado não foi cursado", () => {
    expect(faltaBaseAconselhada("BC010", new Set())).toBe(true);
    expect(faltaBaseAconselhada("BC010", new Set(["BC001"]))).toBe(false);
  });
});
