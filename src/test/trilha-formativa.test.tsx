/**
 * Testes de interface: o fluxograma de cada percurso (colunas, faixas de núcleo, avisos) e o
 * painel da formação generalista, renderizados no navegador simulado (jsdom).
 */
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { RequisitosGeneralista } from "@/components/planejamento/RequisitosGeneralista";
import { TrilhaFormativa } from "@/components/TrilhaFormativa";
import { curriculo, type Engenharia, type TurnoCurso } from "@/lib/grade";

// Desmonta o que cada teste renderizou.
afterEach(cleanup);

// O jsdom não tem ResizeObserver; a trilha só o usa para redesenhar as ligações.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;

// Função vazia para as ações que os testes não usam.
const nada = () => {};

/** Renderiza o fluxograma de um percurso num turno. */
function renderTrilha(eng: Engenharia, nome: string, turno: TurnoCurso) {
  return render(
    <TrilhaFormativa
      disciplinas={curriculo(eng)}
      turnoCurso={turno}
      periodoAtual={1}
      nomeEngenharia={nome}
      status={{}}
      ajustesDificuldade={{}}
      onAjustarDificuldade={nada}
      sugestoes={[]}
      onAlterarStatus={nada}
      onMarcarAnteriores={nada}
      onLimparTudo={nada}
    />,
  );
}

// Área do fluxograma e cartões de um período.
const fluxograma = () => screen.getByLabelText("Fluxograma de disciplinas por período");
const cartoes = (periodo: number) =>
  within(fluxograma()).queryAllByLabelText(new RegExp(`, ${periodo}º período, `));

// Percursos com 2º ciclo: colunas por turno, faixas e ramo.
describe("TrilhaFormativa", () => {
  const casos: [Engenharia, string, string][] = [
    ["computacao", "Engenharia da Computação", "BICT + Núcleo Tecnológico"],
    [
      "transportes",
      "Engenharia de Transportes",
      "BICT + Núcleo Tecnológico (subnúcleo Transportes)",
    ],
    [
      "aeroespacial",
      "Engenharia Aeroespacial",
      "BICT + Núcleo Tecnológico (subnúcleo Aeroespacial)",
    ],
  ];

  for (const [eng, nome, faixaMista] of casos) {
    it(`${nome}: 10 colunas no matutino, faixas do núcleo comum ao específico`, () => {
      renderTrilha(eng, nome, "matutino");
      expect(screen.getByText(`Trilha visual · ${nome} (UFMA)`)).toBeTruthy();
      for (let p = 1; p <= 10; p++) expect(cartoes(p).length, `${p}º`).toBeGreaterThan(0);
      expect(cartoes(11)).toHaveLength(0);
      expect(screen.getAllByText("Núcleo comum (BICT)").length).toBeGreaterThan(0);
      expect(screen.getAllByText(faixaMista).length).toBeGreaterThan(0);
      expect(screen.getAllByText("Núcleo específico (2º ciclo)").length).toBeGreaterThan(0);
    });

    it(`${nome}: 11 colunas no noturno`, () => {
      renderTrilha(eng, nome, "noturno");
      for (let p = 1; p <= 11; p++) expect(cartoes(p).length, `${p}º`).toBeGreaterThan(0);
    });
  }

  it("ramo de aprofundamento só aparece na Computação", () => {
    renderTrilha("transportes", "Engenharia de Transportes", "matutino");
    expect(screen.queryByText(/Ramo de aprofundamento/i)).toBeNull();
  });
});

// Percursos que cobrem só o BICT.
describe("TrilhaFormativa sem 2º ciclo", () => {
  const casos: [Engenharia, string, RegExp][] = [
    ["civil", "Engenharia Civil", /Sem PPC do 2º ciclo de Civil/],
    ["bict", "Só concluir o BICT (formação generalista)", /^Formação generalista: a trilha/],
  ];
  for (const [eng, nome, aviso] of casos) {
    it(`${nome}: só o BICT, com as quatro formativas comuns`, () => {
      renderTrilha(eng, nome, "noturno");
      expect(screen.getByText(aviso)).toBeTruthy();
      for (let p = 1; p <= 6; p++) expect(cartoes(p).length, `${p}º`).toBeGreaterThan(0);
      expect(cartoes(7)).toHaveLength(0);
      for (const n of [
        "Ciência e Tecnologia dos Materiais",
        "Mecânica dos Fluidos",
        "Mecânica dos Sólidos",
        "Eletricidade Aplicada",
      ])
        expect(within(fluxograma()).getAllByLabelText(new RegExp(`^${n},`)).length).toBe(1);
      expect(screen.queryByText("Núcleo específico (2º ciclo)")).toBeNull();
    });
  }
});

// Painel de horas da formação generalista.
describe("RequisitosGeneralista", () => {
  it("mostra as cargas do PPC BICT e soma as aprovadas", () => {
    const disciplinas = curriculo("bict");
    const { rerender } = render(<RequisitosGeneralista disciplinas={disciplinas} status={{}} />);
    for (const linha of [
      "Núcleo comum (obrigatórias)",
      "Formativas obrigatórias para as engenharias (Tabela 5)",
      "Formativo (formativas à escolha)",
      "Generalista: opção limitada",
      "Generalista: livre escolha",
      "Atividades complementares",
      "TCC",
    ])
      expect(screen.getByText(linha)).toBeTruthy();
    const total = screen.getByText(/^0 de \d+ h$/).textContent!;
    const horas = Number(total.match(/de (\d+)/)![1]);

    rerender(<RequisitosGeneralista disciplinas={disciplinas} status={{ BC001: "aprovada" }} />);
    expect(screen.getByText(`60 de ${horas} h`)).toBeTruthy();
  });
});
