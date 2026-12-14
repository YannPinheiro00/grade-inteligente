/**
 * Testes da leitura do histórico do SIGAA, inclusive com quatro históricos reais anonimizados
 * (formando do BICT, aluno ativo do BICT e dois alunos da engenharia).
 */
import { describe, it, expect } from "vitest";
import {
  casarHistorico,
  classificarSituacao,
  consolidarHistorico,
  lerHistoricoSigaa,
  lerHistoricoTexto,
  normalizar,
  type HistoricoLido,
  type ItemPdf,
  type ResultadoHistorico,
  type Tentativa,
} from "./historico";
import { curriculo, DISCIPLINAS } from "./grade";
import bictFormando from "./__fixtures__/historico-bict-formando.json";
import bictAtivo from "./__fixtures__/historico-bict-ativo.json";
import engenharia from "./__fixtures__/historico-engenharia.json";
import engenharia2 from "./__fixtures__/historico-engenharia-2.json";

// Atalhos: currículo de referência, leitura + consolidação de um histórico e consultas ao resultado.
const cur = curriculo("computacao");
const consolidar = (fx: { itens: ItemPdf[] }) =>
  consolidarHistorico(lerHistoricoSigaa(fx.itens), cur);
const situacao = (r: ResultadoHistorico, codigo: string) =>
  r.disciplinas.find((d) => d.codigo === codigo)?.situacao ?? "não cursada";
const tentativas = (r: ResultadoHistorico, codigo: string) =>
  r.disciplinas.find((d) => d.codigo === codigo)?.tentativas.map((t) => t.situacao) ?? [];

// Leitura de texto colado ou .txt, sem a tabela do PDF.
describe("texto simples (leitura de reserva)", () => {
  const texto = `HISTÓRICO ESCOLAR - UFMA
Cálculo Diferencial ............ APROVADO 60h
Química Geral e Inorgânica ..... APROVADO 60h
Vetores e Geometria Analítica .. REPROVADO 60h`;
  const r = consolidarHistorico(lerHistoricoTexto(texto, cur), cur);
  it("encontra as disciplinas e lê a situação de cada uma", () => {
    expect(situacao(r, "BC001")).toBe("aprovada");
    expect(situacao(r, "BC006")).toBe("aprovada");
    expect(situacao(r, "BC007")).toBe("reprovada");
  });
  it("não inventa disciplinas que não estão no arquivo", () => {
    expect(casarHistorico("nada constando aqui", cur)).toEqual([]);
  });
  it("normaliza acentos, pontuação e espaços", () => {
    expect(normalizar("  Cálculo  Diferencial! ")).toBe("calculo diferencial");
  });
  it("não marca a disciplina I quando o arquivo só tem a II", () => {
    const achadas = casarHistorico(
      "Banco de Dados II APROVADO\nFísica Experimental II APROVADO\nPráticas de Leitura e Escrita em Inglês APROVADO",
      cur,
    );
    expect(achadas).toEqual(expect.arrayContaining(["CO009", "BC023", "BF021"]));
    expect(achadas).not.toContain("CT004");
    expect(achadas).not.toContain("BC019");
    expect(achadas).not.toContain("BC004");
  });
  it("sem situação reconhecível, a disciplina fica indeterminada (nunca aprovada)", () => {
    const sem = consolidarHistorico(lerHistoricoTexto("Álgebra Linear 60h", cur), cur);
    expect(situacao(sem, "BC009")).toBe("indeterminada");
  });
  it("cancelamento e trancamento não contam como aprovação", () => {
    const t = consolidarHistorico(
      lerHistoricoTexto("Desenho Computacional CANCELADO\nÁlgebra Linear TRANCADO", cur),
      cur,
    );
    expect(situacao(t, "BC003")).toBe("pendente");
    expect(situacao(t, "BC009")).toBe("pendente");
  });
  it("aceita códigos e siglas da legenda do SIGAA", () => {
    const t = consolidarHistorico(
      lerHistoricoTexto(
        "CCCT0096 CÁLCULO INTEGRAL 60 0.0 REPF\nCCCT0091 CÁLCULO DIFERENCIAL 60 8.0 APRN\nEECP0001 ELETRÔNICA APLICADA 60 -- MATR",
        cur,
      ),
      cur,
    );
    expect(situacao(t, "BC010")).toBe("reprovada");
    expect(situacao(t, "BC001")).toBe("aprovada");
    expect(situacao(t, "CT001")).toBe("em_andamento");
  });
});

// Conversão das situações (por extenso e siglas) do SIGAA.
describe("situações do SIGAA", () => {
  it("distingue os tipos de reprovação", () => {
    expect(classificarSituacao("REPROVADO POR MÉDIA E POR FALTAS")).toBe("reprovado_media_falta");
    expect(classificarSituacao("REPROVADO POR FALTAS")).toBe("reprovado_falta");
    expect(classificarSituacao("REPF")).toBe("reprovado_falta");
    expect(classificarSituacao("REPROVADO")).toBe("reprovado");
    expect(classificarSituacao("CUMPRIU")).toBe("cumpriu");
    expect(classificarSituacao("CANCELADO")).toBe("cancelado");
    expect(classificarSituacao("??")).toBe("desconhecida");
  });
  it("reconhece as formas de aproveitamento de estudos", () => {
    for (const t of [
      "APROVEITAMENTO",
      "APROVEITADO",
      "APROVEITAMENTO DE ESTUDOS",
      "APROV. ESTUDOS",
      "APROV",
      "APRV",
      "APROVEITAMENTO EXTRAORDINÁRIO",
    ])
      expect(classificarSituacao(t), t).toBe("aproveitado");
    expect(classificarSituacao("APROVADO")).toBe("aprovado");
  });
});

// TCC e atividades do BICT cumpridos para quem já está na engenharia.
describe("aluno já matriculado na engenharia", () => {
  it("TCC e atividades complementares do BICT contam como aprovados", () => {
    const r = consolidar(engenharia as { itens: ItemPdf[] });
    for (const c of ["BC024", "BC025"]) {
      const d = r.disciplinas.find((x) => x.codigo === c);
      expect(d?.situacao, c).toBe("aprovada");
      expect(d?.motivo).toMatch(/matriculado na engenharia/);
    }
  });
  it("aluno do BICT não recebe esse ajuste", () => {
    const r = consolidar(bictAtivo as { itens: ItemPdf[] });
    expect(r.disciplinas.find((x) => x.codigo === "BC024")?.situacao).toBe("em_andamento");
  });
});

// Aproveitamento de componentes de outro curso conta como aprovação.
describe("aproveitamento de estudos (mudança de curso)", () => {
  const lido = (tentativas: Tentativa[]): HistoricoLido => ({
    origem: "sigaa-pdf",
    cabecalho: {},
    tentativas,
    pendentes: [],
    equivalencias: [],
    avisos: [],
  });
  const t = (codigo: string, nome: string, situacao: Tentativa["situacao"]): Tentativa => ({
    periodoLetivo: "2024.1",
    codigo,
    nome,
    cargaHoraria: 60,
    nota: null,
    situacao,
    situacaoTexto: situacao.toUpperCase(),
  });

  it("aproveitamento com o código do curso conta como aprovada", () => {
    const r = consolidarHistorico(lido([t("CCCT0091", "CÁLCULO DIFERENCIAL", "aproveitado")]), cur);
    expect(situacao(r, "BC001")).toBe("aprovada");
  });
  it("aproveitamento de componente de outro curso (outro código, mesmo nome) conta como aprovada", () => {
    const r = consolidarHistorico(lido([t("DMAT0001", "CÁLCULO DIFERENCIAL", "aproveitado")]), cur);
    expect(situacao(r, "BC001")).toBe("aprovada");
    expect(r.disciplinas.find((d) => d.codigo === "BC001")?.motivo).toMatch(/Aproveitamento/);
  });
  it("aprovação comum em outro código continua a confirmar", () => {
    const r = consolidarHistorico(lido([t("DMAT0001", "CÁLCULO DIFERENCIAL", "aprovado")]), cur);
    expect(situacao(r, "BC001")).toBe("indeterminada");
  });
});

// Leitura completa de PDFs reais, com os dados pessoais removidos.
describe("históricos SIGAA reais (anonimizados)", () => {
  const formando = consolidar(bictFormando as { itens: ItemPdf[] });
  const ativo = consolidar(bictAtivo as { itens: ItemPdf[] });
  const eng = consolidar(engenharia as { itens: ItemPdf[] });
  const eng2 = consolidar(engenharia2 as { itens: ItemPdf[] });

  it("lê todas as linhas da tabela e o cabeçalho do curso", () => {
    const l1 = lerHistoricoSigaa((bictFormando as { itens: ItemPdf[] }).itens);
    const l2 = lerHistoricoSigaa((bictAtivo as { itens: ItemPdf[] }).itens);
    const l3 = lerHistoricoSigaa((engenharia as { itens: ItemPdf[] }).itens);
    expect([l1.tentativas.length, l2.tentativas.length, l3.tentativas.length]).toEqual([
      52, 76, 46,
    ]);
    expect([...l1.avisos, ...l2.avisos, ...l3.avisos]).toEqual([]);
    expect(l1.cabecalho.curriculo).toBe("25 - 2017.2");
    expect(l3.cabecalho.curso).toMatch(/ENGENHARIA DA COMPUTAÇÃO/);
    expect(l3.equivalencias).toHaveLength(11);
    expect(l3.pendentes).toHaveLength(20);
    expect(l1.tentativas.every((t) => t.situacao !== "desconhecida")).toBe(true);
  });

  it("aprovação depois de reprovações conta como aprovada e preserva as tentativas", () => {
    expect(situacao(formando, "BC001")).toBe("aprovada");
    expect(tentativas(formando, "BC001")).toEqual(["reprovado", "aprovado"]);
    expect(situacao(ativo, "BC010")).toBe("aprovada");
    expect(situacao(ativo, "BF010")).toBe("aprovada");
  });

  it("reprovações sem aprovação continuam reprovadas", () => {
    expect(situacao(ativo, "BC018")).toBe("reprovada");
    expect(tentativas(ativo, "BC018")).toEqual(["reprovado", "reprovado"]);
    expect(situacao(ativo, "CT001")).toBe("reprovada");
  });

  it("três registros: reprovação, reprovação por média e falta e matrícula atual → em andamento", () => {
    expect(situacao(ativo, "BF009")).toBe("em_andamento");
    expect(tentativas(ativo, "BF009")).toEqual([
      "reprovado_media_falta",
      "reprovado",
      "matriculado",
    ]);
  });

  it("situação quebrada em duas linhas não contamina a linha vizinha", () => {
    // Funções de Várias Variáveis (aprovada) fica acima de uma reprovação de outro curso.
    expect(situacao(ativo, "BC017")).toBe("aprovada");
  });

  it("cancelamento não é aprovação", () => {
    expect(situacao(ativo, "CT010")).toBe("pendente");
    expect(situacao(ativo, "CE004")).toBe("pendente");
    expect(situacao(formando, "BF006")).toBe("pendente");
  });

  it("aprovação só em componente de outro código, sem equivalência, fica indeterminada", () => {
    const algebra = ativo.disciplinas.find((d) => d.codigo === "BC009");
    expect(algebra?.situacao).toBe("indeterminada");
    expect(algebra?.pendenteNoSigaa).toBe(true);
  });

  it("usa as equivalências registradas no histórico", () => {
    expect(situacao(ativo, "BC006")).toBe("aprovada"); // CCCT0004 por DEQU0160
    expect(situacao(ativo, "BC016")).toBe("aprovada"); // CCCT0097 por DEMA0251
    expect(situacao(ativo, "BC023")).toBe("aprovada"); // CCCT0025 por DEFI0161
    expect(situacao(eng, "CT007")).toBe("aprovada"); // EECP0007 por CCCT0084
    expect(situacao(eng, "BC020")).toBe("aprovada"); // CCCT0022 por DEIN0117
  });

  it("reconhece nomes do SIGAA diferentes do PPC", () => {
    expect(situacao(formando, "BC012")).toBe("aprovada"); // Fundamentos de Computação
    expect(situacao(formando, "BF013")).toBe("aprovada"); // Algoritmos e Estrutura de Dados I
    expect(situacao(eng, "CO013")).toBe("aprovada"); // Tópicos I - Interface Humano-Computador
  });

  it("lista de pendentes do SIGAA nunca vira aprovação", () => {
    for (const c of [
      "CE001",
      "CE002",
      "CE004",
      "CE005",
      "CE006",
      "CE007",
      "CE008",
      "CE012",
      "CE018",
      "CT001",
      "CT006",
      "BF006",
      "BF007",
    ]) {
      expect(situacao(eng, c), c).toBe("pendente");
    }
    // Exceção: TCC do BICT (TCIC I, CCCT0029) conta como cumprido para quem já está na engenharia.
    expect(situacao(eng, "BC024")).toBe("aprovada");
    for (const c of ["CE009", "CE011", "CE015"]) expect(situacao(eng, c), c).toBe("em_andamento");
  });

  // Segundo aluno da engenharia: reingresso no 2º ciclo, com o BICT inteiro registrado como
  // "cumpriu" num único período letivo e sem nenhuma reprovação no histórico.
  it("segundo histórico da engenharia: tudo o que foi cumprido vira aprovação", () => {
    const aprovadas = eng2.disciplinas.filter((d) => d.situacao === "aprovada");
    expect(aprovadas).toHaveLength(48);
    // Toda aprovação tem uma tentativa aprovada, salvo o TCC e as atividades do BICT,
    // que contam como cumpridos para quem já está na engenharia.
    for (const d of aprovadas)
      if (!["BC024", "BC025"].includes(d.codigo))
        expect(
          d.tentativas.some((t) => t.situacao === "cumpriu" || t.situacao === "aprovado"),
          d.codigo,
        ).toBe(true);
    expect(eng2.disciplinas.some((d) => d.situacao === "reprovada")).toBe(false);
    expect(eng2.disciplinas.some((d) => d.situacao === "indeterminada")).toBe(false);
  });

  it("segundo histórico da engenharia: matrículas e pendências seguem o SIGAA", () => {
    for (const c of ["CE004", "CE009", "CE011", "CE018"])
      expect(situacao(eng2, c), c).toBe("em_andamento");
    // Funções de Várias Variáveis do currículo de 2013 (90 h) equivale às duas disciplinas de 2017.
    for (const c of ["BC017", "BC021", "CE001", "CE002", "CE003", "CE005", "CE016", "CE019"])
      expect(situacao(eng2, c), c).toBe("pendente");
    // Optativa que o SIGAA aceita, mas que não está no rol do PPC, fica fora do catálogo.
    expect(eng2.foraDoCatalogo.map((t) => t.codigo)).toContain("EECP0033");
  });

  it("atividades complementares do BICT não contam como as da engenharia", () => {
    expect(situacao(formando, "BC025")).toBe("aprovada");
    expect(situacao(formando, "CE019")).toBe("não cursada");
    expect(situacao(eng, "CE019")).toBe("pendente");
  });

  it("componente de outro curso com nome parecido não marca disciplina do catálogo", () => {
    expect(situacao(ativo, "BG004")).toBe("não cursada"); // Gestão de Projetos x ...de Sistemas de Transporte
    expect(ativo.foraDoCatalogo.map((t) => t.codigo)).toContain("ENGT0009");
  });

  it("nenhum conflito com a lista de pendentes do próprio SIGAA", () => {
    for (const r of [formando, ativo, eng, eng2]) {
      const conflitos = r.disciplinas.filter((d) => d.pendenteNoSigaa && d.situacao === "aprovada");
      expect(conflitos).toEqual([]);
    }
  });

  it("as fixtures não trazem nota, frequência, turma, semestre real nem ENADE", () => {
    for (const fx of [bictFormando, bictAtivo, engenharia, engenharia2]) {
      const { itens } = fx as { itens: ItemPdf[] };
      const lido = lerHistoricoSigaa(itens);
      expect(lido.tentativas.every((t) => t.nota === null)).toBe(true);
      expect(lido.tentativas.every((t) => /^000\d\.[12]$/.test(t.periodoLetivo ?? ""))).toBe(true);
      expect(itens.some((i) => /ENADE|Docente|Período Letivo Atual|Status:/.test(i.s))).toBe(false);
    }
  });

  it("todas as disciplinas citadas existem no catálogo", () => {
    const codigos = new Set(DISCIPLINAS.map((d) => d.codigo));
    for (const r of [formando, ativo, eng, eng2])
      expect(r.disciplinas.every((d) => codigos.has(d.codigo))).toBe(true);
  });
});
