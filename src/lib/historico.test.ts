import { describe, it, expect } from "vitest";
import { casarHistorico, lerHistorico, normalizar } from "./historico";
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

describe("leitura do histórico (corrigida)", () => {
  const cur = curriculo("computacao");
  const nome = (c: string) => cur.find((d) => d.codigo === c)?.nome;
  it("não marca a disciplina I quando o arquivo só tem a II", () => {
    const achadas = casarHistorico(
      "Banco de Dados II APROVADO\nFísica Experimental II APROVADO\nLaboratório de Eletrônica Aplicada APROVADO\nPráticas de Leitura e Escrita em Inglês APROVADO",
      cur,
    ).map(nome);
    expect(achadas).toEqual(
      expect.arrayContaining([
        "Banco de Dados II",
        "Física Experimental II",
        "Laboratório de Eletrônica Aplicada",
        "Práticas de Leitura e Escrita em Inglês",
      ]),
    );
    expect(achadas).not.toContain("Banco de Dados");
    expect(achadas).not.toContain("Física Experimental I");
    expect(achadas).not.toContain("Eletrônica Aplicada");
    expect(achadas).not.toContain("Práticas de Leitura e Escrita");
  });
  it("lê a situação de cada disciplina", () => {
    const itens = lerHistorico(texto, cur);
    expect(itens.find((i) => i.codigo === "BC001")?.situacao).toBe("aprovada");
    expect(itens.find((i) => i.codigo === "BC007")?.situacao).toBe("reprovada");
    expect(lerHistorico("Álgebra Linear MATRICULADO", cur)[0]?.situacao).toBe("cursando");
  });
  it("reprovação seguida de aprovação conta como aprovada", () => {
    const itens = lerHistorico(
      "2023.1 Cálculo Diferencial REPROVADO\n2023.2 Cálculo Diferencial APROVADO",
      cur,
    );
    expect(itens).toEqual([{ codigo: "BC001", situacao: "aprovada", situacaoLida: true }]);
  });
  it("junta palavras hifenizadas na quebra de linha", () => {
    expect(casarHistorico("Cálculo Inte-\ngral APROVADO", cur)).toContain("BC010");
  });
  it("avisa quando não conseguiu ler a situação", () => {
    expect(lerHistorico("Álgebra Linear 60h", cur)[0]?.situacaoLida).toBe(false);
  });
});
