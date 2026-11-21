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
