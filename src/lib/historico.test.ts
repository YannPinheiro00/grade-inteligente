import { describe, it, expect } from "vitest";
import { casarHistorico, normalizar } from "./historico";
import { curriculo } from "./grade";

const texto = `HISTÓRICO ESCOLAR - UFMA
Cálculo Diferencial ............ APROVADO 60h
Química Geral e Inorgânica ..... APROVADO 60h
Vetores e Geometria Analítica .. REPROVADO 60h`;

describe("cruzamento do histórico anexado", () => {
  it("encontra as disciplinas citadas no arquivo", () => {
    const achadas = casarHistorico(texto, curriculo("computacao"));
    expect(achadas).toContain("BC001");
    expect(achadas).toContain("BC006");
    expect(achadas).toContain("BC007");
  });
  it("não inventa disciplinas que não estão no arquivo", () => {
    expect(casarHistorico("nada constando aqui", curriculo("computacao"))).toEqual([]);
  });
  it("normaliza acentos, pontuação e espaços", () => {
    expect(normalizar("  Cálculo  Diferencial! ")).toBe("calculo diferencial");
  });
});
