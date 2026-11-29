/**
 * Passo 3: importação do histórico escolar do SIGAA. Lê o arquivo, mostra a conferência de cada
 * disciplina encontrada e só marca as situações que o aluno confirmar.
 */
import { useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { Disciplina } from "@/lib/grade";
import {
  descreverTentativas,
  resumirTentativa,
  SITUACAO_CONSOLIDADA_ROTULO,
  SITUACAO_SIGAA_ROTULO,
  type DisciplinaNoHistorico,
  type ResultadoHistorico,
  type SituacaoConsolidada,
  type TentativaResumo,
} from "@/lib/historico";
import type { StatusDisciplina } from "@/components/TrilhaFormativa";
import { STATUS_LABEL } from "./basicos";

interface Props {
  /** Currículo do percurso, usado para reconhecer as disciplinas do histórico. */
  disciplinas: Disciplina[];
  /** Situação atual de cada disciplina (para pré-selecionar só o que muda). */
  status: Record<string, StatusDisciplina>;
  /** Aplica as situações escolhidas, as tentativas lidas e as observações. */
  onAplicar: (
    mudancas: Record<string, StatusDisciplina>,
    tentativas: Record<string, TentativaResumo[]>,
    observacoes: Record<string, string>,
  ) => void;
  /** Chamado ao remover um histórico que já foi aplicado: apaga o que ele marcou e limpa as sugestões. */
  onRemover?: () => void;
}

/** Converte a situação consolidada do histórico na situação usada no planejamento. */
const PARA_STATUS: Record<SituacaoConsolidada, StatusDisciplina> = {
  aprovada: "aprovada",
  em_andamento: "cursando",
  reprovada: "reprovada",
  pendente: "pendente",
  indeterminada: "indeterminada",
};

/** Ordem da conferência: o que exige atenção (a confirmar, reprovadas) aparece primeiro. */
const ORDEM: SituacaoConsolidada[] = [
  "indeterminada",
  "reprovada",
  "em_andamento",
  "aprovada",
  "pendente",
];

/** Cor da etiqueta de cada situação na conferência. */
const COR: Record<SituacaoConsolidada, string> = {
  aprovada: "bg-success/15 text-foreground",
  em_andamento: "bg-trilha-cursando/20 text-foreground",
  reprovada: "bg-destructive/15 text-foreground",
  pendente: "bg-muted text-foreground",
  indeterminada: "bg-accent/40 text-foreground",
};

/** Situações do SIGAA que contam como cumpridas (para somar horas fora do catálogo). */
const APROVACOES = ["aprovado", "cumpriu", "dispensado", "aproveitado", "incorporado"];

/** Uma linha da conferência: a disciplina lida, se será aplicada e a situação escolhida. */
interface Linha {
  item: DisciplinaNoHistorico;
  marcada: boolean;
  escolha: StatusDisciplina;
}

/** Como a disciplina foi reconhecida no histórico (código, equivalência, nome, pendentes). */
function evidencia(item: DisciplinaNoHistorico): string {
  const ev = new Set(item.tentativas.flatMap((t) => t.evidencias));
  const partes: string[] = [];
  if (ev.has("codigo")) partes.push("código SIGAA");
  if (ev.has("equivalencia")) partes.push("equivalência");
  if (ev.has("nome")) partes.push("nome");
  if (item.pendenteNoSigaa) partes.push("lista de pendentes do SIGAA");
  return partes.join(" + ");
}

/**
 * Anexo do histórico: lê o arquivo só no navegador, consolida todas as tentativas de cada disciplina e
 * mostra a conferência antes de marcar qualquer coisa. Situações "a confirmar" nunca vêm selecionadas.
 */
export function ImportarHistorico({ disciplinas, status, onAplicar, onRemover }: Props) {
  // Campo de arquivo, arquivo escolhido, estado da leitura e linhas da conferência.
  const fileRef = useRef<HTMLInputElement>(null);
  const [arquivo, setArquivo] = useState<{ nome: string; tamanho: number } | null>(null);
  const [lendo, setLendo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [resultado, setResultado] = useState<ResultadoHistorico | null>(null);
  const [linhas, setLinhas] = useState<Linha[]>([]);
  const [aplicadas, setAplicadas] = useState<number | null>(null);
  // Acesso rápido à disciplina do catálogo pelo código local.
  const porCodigo = useMemo(() => new Map(disciplinas.map((d) => [d.codigo, d])), [disciplinas]);

  // Ao escolher o arquivo: extrai o texto, lê as disciplinas e monta a conferência.
  // A leitura é importada só neste momento, para não pesar o carregamento da página.
  const aoSelecionar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setArquivo({ nome: f.name, tamanho: f.size });
    setErro(null);
    setResultado(null);
    setLinhas([]);
    setAplicadas(null);
    setLendo(true);
    try {
      const { extrairConteudo, lerHistorico, consolidarHistorico } =
        await import("@/lib/historico");
      const r = consolidarHistorico(
        lerHistorico(await extrairConteudo(f), disciplinas),
        disciplinas,
      );
      setResultado(r);
      setLinhas(
        [...r.disciplinas]
          .sort((a, b) => ORDEM.indexOf(a.situacao) - ORDEM.indexOf(b.situacao))
          .map((item) => {
            // Vem marcada só a disciplina cuja situação muda em relação à atual.
            const escolha = PARA_STATUS[item.situacao];
            const atual = status[item.codigo] ?? "pendente";
            return {
              item,
              escolha,
              marcada: atual !== escolha,
            };
          }),
      );
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível ler este arquivo.");
    } finally {
      setLendo(false);
      e.target.value = "";
    }
  };

  // Remove o arquivo e volta ao estado inicial.
  const remover = () => {
    // Só desfaz o que o histórico marcou se ele chegou a ser aplicado.
    if (aplicadas !== null) onRemover?.();
    setArquivo(null);
    setResultado(null);
    setLinhas([]);
    setErro(null);
    setLendo(false);
    setAplicadas(null);
  };

  // Altera uma linha da conferência (marcar/desmarcar ou trocar a situação).
  const editar = (codigo: string, patch: Partial<Linha>) =>
    setLinhas((ls) => ls.map((l) => (l.item.codigo === codigo ? { ...l, ...patch } : l)));

  // Aplica as linhas marcadas ao planejamento.
  const aplicar = () => {
    const mudancas: Record<string, StatusDisciplina> = {};
    const tentativas: Record<string, TentativaResumo[]> = {};
    const observacoes: Record<string, string> = {};
    for (const l of linhas) {
      // As tentativas ficam guardadas para todas as disciplinas lidas (histórico de desempenho).
      if (l.item.tentativas.length)
        tentativas[l.item.codigo] = l.item.tentativas.map(resumirTentativa);
      if (l.marcada) {
        mudancas[l.item.codigo] = l.escolha;
        if (l.item.motivo) observacoes[l.item.codigo] = l.item.motivo;
      }
    }
    onAplicar(mudancas, tentativas, observacoes);
    setAplicadas(Object.keys(mudancas).length);
    setLinhas((ls) => ls.map((l) => ({ ...l, marcada: false })));
  };

  // Números do resumo: quantas por situação, selecionadas, com várias tentativas e fora do catálogo.
  const contagem = useMemo(() => {
    const c: Partial<Record<SituacaoConsolidada, number>> = {};
    for (const l of linhas) c[l.item.situacao] = (c[l.item.situacao] ?? 0) + 1;
    return c;
  }, [linhas]);
  const selecionadas = linhas.filter((l) => l.marcada).length;
  const variasTentativas = linhas.filter((l) => l.item.tentativas.length > 1).length;
  const fora = resultado?.foraDoCatalogo ?? [];
  const horasFora = fora
    .filter((t) => APROVACOES.includes(t.situacao))
    .reduce((a, t) => a + (t.cargaHoraria ?? 0), 0);

  return (
    <div className="mb-4 rounded-lg border border-dashed p-4">
      <p className="text-sm font-medium">Anexe seu histórico escolar do SIGAA</p>
      <p className="mt-1 text-xs text-muted-foreground">
        PDF emitido pelo SIGAA (ou arquivo de texto). O arquivo é lido só neste navegador; nada é
        enviado para nenhum servidor. O app considera todas as tentativas de cada disciplina, não só
        a primeira.
      </p>
      <input
        ref={fileRef}
        type="file"
        accept=".pdf,.txt,.csv,application/pdf,text/plain,text/csv"
        className="sr-only"
        onChange={aoSelecionar}
      />
      {/* Sem arquivo: botão para anexar. Com arquivo: nome, tamanho e opções de trocar ou remover. */}
      {!arquivo ? (
        <Button
          type="button"
          variant="outline"
          className="mt-3"
          onClick={() => fileRef.current?.click()}
        >
          Selecionar arquivo
        </Button>
      ) : (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <span className="min-w-0 break-all font-mono text-xs">
            {arquivo.nome} · {(arquivo.tamanho / 1024).toFixed(0)} KB
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fileRef.current?.click()}
          >
            Trocar
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={remover}>
            Remover
          </Button>
        </div>
      )}
      {/* Mensagens de leitura, erro, nada encontrado e confirmação da aplicação. */}
      {lendo && (
        <p className="mt-2 text-xs text-muted-foreground" role="status">
          Lendo o arquivo…
        </p>
      )}
      {erro && (
        <p className="mt-2 text-xs text-destructive" role="alert">
          {erro}
        </p>
      )}
      {!lendo && !erro && resultado && linhas.length === 0 && aplicadas === null && (
        <p className="mt-2 text-xs text-muted-foreground">
          Nenhuma disciplina do catálogo foi reconhecida no arquivo. Você pode marcar tudo
          manualmente abaixo.
        </p>
      )}
      {aplicadas !== null && (
        <p className="mt-2 text-xs text-trilha-cursada" role="status">
          {aplicadas} {aplicadas === 1 ? "disciplina atualizada" : "disciplinas atualizadas"}. As
          tentativas ficaram guardadas; confira na trilha e na lista abaixo.
        </p>
      )}

      {/* Conferência: uma linha por disciplina, com situação, tentativas e como foi reconhecida. */}
      {!lendo && resultado && linhas.length > 0 && (
        <div className="mt-3 rounded-md border bg-background p-3">
          {resultado.cabecalho.curso && (
            <p className="text-xs">
              <span className="font-medium">{resultado.cabecalho.curso}</span>
              {resultado.cabecalho.curriculo && <> · currículo {resultado.cabecalho.curriculo}</>}
              {resultado.cabecalho.status && <> · {resultado.cabecalho.status.toLowerCase()}</>}
            </p>
          )}
          <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
            {ORDEM.filter((s) => contagem[s]).map((s) => (
              <span key={s} className={`rounded-full px-2 py-0.5 ${COR[s]}`}>
                {contagem[s]} {SITUACAO_CONSOLIDADA_ROTULO[s].toLowerCase()}
              </span>
            ))}
            {variasTentativas > 0 && (
              <span className="rounded-full border px-2 py-0.5">
                {variasTentativas} com mais de uma tentativa
              </span>
            )}
          </div>
          {(contagem.indeterminada ?? 0) > 0 && (
            <p className="mt-2 text-xs text-muted-foreground">
              Disciplinas “a confirmar” entram no fluxograma como “A confirmar”, com a observação do
              motivo: o histórico não permite concluir a situação. Confira com a coordenação e
              depois marque a situação certa.
            </p>
          )}
          {resultado.avisos.map((a) => (
            <p key={a} className="mt-1 text-xs text-muted-foreground">
              {a}
            </p>
          ))}

          <ul className="mt-3 max-h-96 divide-y overflow-y-auto rounded-md border">
            {linhas.map((l) => {
              const d = porCodigo.get(l.item.codigo);
              const atual = status[l.item.codigo] ?? "pendente";
              const tents = l.item.tentativas.map(resumirTentativa);
              return (
                <li
                  key={l.item.codigo}
                  className="flex flex-wrap items-start gap-2 px-3 py-2 text-xs"
                >
                  <input
                    type="checkbox"
                    checked={l.marcada}
                    onChange={(e) => editar(l.item.codigo, { marcada: e.target.checked })}
                    aria-label={`Aplicar ${d?.nome ?? l.item.codigo}`}
                    className="mt-0.5 size-4 accent-primary"
                  />
                  <div className="min-w-0 flex-1 basis-48">
                    <p className="font-medium">
                      {d?.nome ?? l.item.codigo}{" "}
                      <span
                        className={`ml-1 rounded px-1.5 py-0.5 font-normal ${COR[l.item.situacao]}`}
                      >
                        {SITUACAO_CONSOLIDADA_ROTULO[l.item.situacao]}
                      </span>
                    </p>
                    {tents.length > 0 && (
                      <p className="mt-0.5 text-muted-foreground">
                        {tents.length > 1 ? `${tents.length} tentativas: ` : ""}
                        {descreverTentativas(tents)}
                      </p>
                    )}
                    {l.item.motivo && <p className="mt-0.5 text-foreground">{l.item.motivo}</p>}
                    <p className="mt-0.5 text-muted-foreground">
                      Identificada por {evidencia(l.item)}
                      {atual !== "pendente" && <> · hoje: {STATUS_LABEL[atual]}</>}
                    </p>
                  </div>
                  <select
                    aria-label={`Situação a aplicar em ${d?.nome ?? l.item.codigo}`}
                    value={l.escolha}
                    onChange={(e) =>
                      editar(l.item.codigo, {
                        escolha: e.target.value as StatusDisciplina,
                        marcada: true,
                      })
                    }
                    className="rounded-md border bg-background px-2 py-1.5"
                  >
                    {(
                      ["aprovada", "cursando", "reprovada", "pendente", "indeterminada"] as const
                    ).map((s) => (
                      <option key={s} value={s}>
                        {STATUS_LABEL[s]}
                      </option>
                    ))}
                  </select>
                </li>
              );
            })}
          </ul>

          {fora.length > 0 && (
            <details className="mt-3 text-xs">
              <summary className="cursor-pointer font-medium">
                {fora.length} {fora.length === 1 ? "componente" : "componentes"} fora do catálogo do
                app
                {horasFora > 0 && ` (${horasFora} h aprovadas)`}
              </summary>
              <p className="mt-1 text-muted-foreground">
                Disciplinas de outros cursos ou que não estão nos PPCs cadastrados. O SIGAA pode
                contá-las como optativas; o app ainda não as usa no cálculo.
              </p>
              <ul className="mt-1 list-disc pl-5 text-muted-foreground">
                {fora.map((t, i) => (
                  <li key={`${t.codigo}-${i}`}>
                    {t.periodoLetivo} · {t.codigo} {t.nome} · {SITUACAO_SIGAA_ROTULO[t.situacao]}
                  </li>
                ))}
              </ul>
            </details>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button type="button" size="sm" disabled={selecionadas === 0} onClick={aplicar}>
              Aplicar {selecionadas} {selecionadas === 1 ? "selecionada" : "selecionadas"}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setLinhas((ls) => ls.map((l) => ({ ...l, marcada: true })))}
            >
              Selecionar todas
            </Button>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Vêm selecionadas as disciplinas cuja situação mudou em relação ao que você já marcou.
          </p>
        </div>
      )}
    </div>
  );
}
