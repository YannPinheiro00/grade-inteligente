import { describe, it, expect } from "vitest";
import { calcularGrade } from "./grade";

const base = { periodo: 2, engenharia: "computacao" as const, disponibilidade: "integral" as const, aprovadas: ["BICT101","BICT102","BICT103","BICT104"], reprovadas: [], maxCreditos: 30 };

describe("calcularGrade", () => {
  it("prioriza disciplinas reprovadas", () => {
    const r = calcularGrade({ ...base, aprovadas: ["BICT102","BICT103","BICT104"], reprovadas: ["BICT101"] });
    expect(r.grade[0]?.disciplina.codigo).toBe("BICT101");
  });
  it("não sugere disciplina sem pré-requisito", () => {
    const r = calcularGrade({ ...base, aprovadas: [] , periodo: 1 });
    expect(r.grade.some((s) => s.disciplina.codigo === "BICT201")).toBe(false);
  });
  it("só noite respeita turno", () => {
    const r = calcularGrade({ ...base, disponibilidade: "noite" });
    expect(r.grade.every((s) => s.turno === "noite")).toBe(true);
  });
  it("respeita limite de créditos", () => {
    const r = calcularGrade({ ...base, maxCreditos: 10 });
    expect(r.creditos).toBeLessThanOrEqual(10);
  });
});

import { calcularProgresso, curriculo, categoria } from "./grade";
describe("calcularProgresso", () => {
  it("sem nada aprovado faltam todos os cálculos", () => {
    const p = calcularProgresso("computacao", [], 24);
    const calc = p.porCategoria.find((c) => c.categoria === "calculo")!;
    expect(calc.faltam).toBe(curriculo("computacao").filter((d) => categoria(d) === "calculo").length);
  });
  it("tudo aprovado = 0 semestres", () => {
    const p = calcularProgresso("civil", curriculo("civil").map((d) => d.codigo), 24);
    expect(p.semestres).toBe(0);
  });
  it("cadeia de pré-requisitos limita semestres mesmo com carga alta", () => {
    const p = calcularProgresso("computacao", [], 999);
    expect(p.semestres).toBeGreaterThanOrEqual(4);
  });
});
