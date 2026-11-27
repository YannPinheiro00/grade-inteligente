import { createFileRoute } from "@tanstack/react-router";
import {
  DISPONIBILIDADES,
  DURACAO_BICT,
  DURACAO_TRILHA,
  ENGENHARIAS,
  LIMITE_CR_UFMA,
  type Sugestao,
} from "@/lib/grade";
import { usePlanejamento } from "@/hooks/use-planejamento";
import { TrilhaComputacao } from "@/components/TrilhaComputacao";
import { Chip, OfertasIndisponiveis, SeletorOferta, Step } from "@/components/planejamento/basicos";
import { ImportarHistorico } from "@/components/planejamento/ImportarHistorico";
import { ListaDisciplinas } from "@/components/planejamento/ListaDisciplinas";
import { BotaoGerar, PrevisaoFormatura, Resumo } from "@/components/planejamento/PainelLateral";
import { ResultadoGrade } from "@/components/planejamento/ResultadoGrade";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Grade Inteligente — Monte sua grade no BICT" },
      {
        name: "description",
        content:
          "Informe seu período, reprovações, engenharia e horários e receba a melhor grade de disciplinas.",
      },
      { property: "og:title", content: "Grade Inteligente — BICT" },
      { property: "og:description", content: "A melhor grade de disciplinas para a sua situação." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function rolarParaResultado() {
  document.getElementById("resultado")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function Index() {
  const plano = usePlanejamento();
  const {
    periodo,
    turnoCurso,
    engenharia,
    disp,
    maxCreditos,
    maxPesadas,
    ajustesDificuldade,
    status,
    cursadas,
    resultado,
    progresso,
  } = plano;
  const engAtual = ENGENHARIAS.find((e) => e.id === engenharia);
  // Depois de "Limpar tudo" ou da remoção do histórico, nada é sugerido até o aluno pedir de novo.
  const sugestoes = plano.sugestoesLimpas ? [] : resultado.grade;
  const irParaResultado = () => {
    plano.mostrarSugestoes();
    rolarParaResultado();
  };
  const seletorOferta = (s: Sugestao) => (
    <SeletorOferta sugestao={s} onChange={plano.marcarOferta} />
  );
  const temSemTurma = Object.values(plano.oferta).some((t) =>
    Object.values(t).includes("indisponivel"),
  );
  const avisoOferta = temSemTurma ? (
    <OfertasIndisponiveis
      oferta={plano.oferta}
      disciplinas={cursadas}
      onChange={plano.marcarOferta}
      onLimpar={plano.limparOferta}
    />
  ) : null;

  return (
    <div className="min-h-screen font-sans">
      <header className="bg-hero text-primary-foreground">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">
            BICT · Planejamento acadêmico
          </p>
          <h1 className="mt-3 max-w-2xl font-display text-3xl font-bold leading-tight sm:text-4xl md:text-5xl">
            A grade certa para o seu semestre.
          </h1>
          <p className="mt-4 max-w-xl text-primary-foreground/80">
            Conte em que período você está (ou deixe que o histórico diga), qual engenharia quer
            seguir, o que já cursou e quando pode estudar. A grade é recalculada a cada mudança e
            fica salva neste navegador.
          </p>
        </div>
      </header>

      <main className="space-y-8 pb-28 pt-8 lg:pb-10 lg:pt-10">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:px-6 lg:grid-cols-[1fr_380px]">
          <div className="min-w-0 space-y-6">
            {plano.restaurado && (
              <div
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card px-4 py-3 text-sm"
                role="status"
              >
                <span>Recuperamos o histórico que você marcou da última vez neste navegador.</span>
                <Button type="button" size="sm" variant="ghost" onClick={plano.limparHistorico}>
                  Começar do zero
                </Button>
              </div>
            )}

            <Step n={1} title="Seu período atual e turno no BICT">
              <div className="flex flex-wrap gap-2">
                {Array.from({ length: DURACAO_TRILHA[turnoCurso] }, (_, i) => i + 1).map((p) => (
                  <Chip key={p} active={periodo === p} onClick={() => plano.setPeriodo(p)}>
                    {p}º período
                  </Chip>
                ))}
                <Chip active={periodo === null} onClick={() => plano.setPeriodo(null)}>
                  Prefiro não informar
                </Chip>
              </div>
              {periodo === null && (
                <p className="mt-3 rounded-md bg-muted px-3 py-2 text-xs" role="status">
                  Pelo histórico marcado no passo 3, você está por volta do{" "}
                  <strong>{resultado.periodoReferencia}º período</strong>. A grade parte das
                  disciplinas que você já cursou e respeita seus horários e créditos.
                  {plano.aprovadas.length + plano.cursando.length === 0 &&
                    " Sem histórico marcado, a sugestão começa pelo 1º período."}
                </p>
              )}
              <div className="mt-5 border-t pt-4">
                <p className="mb-2 text-sm font-medium">Turno em que está matriculado no BICT</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {(["matutino", "noturno"] as const).map((t) => (
                    <Chip key={t} active={turnoCurso === t} onClick={() => plano.setTurnoCurso(t)}>
                      <span className="block font-medium">
                        {t === "matutino" ? "Matutino" : "Noturno"}
                      </span>
                      <span className="text-xs opacity-75">
                        BICT em {DURACAO_BICT[t]} semestres · trilha até a Engenharia em{" "}
                        {DURACAO_TRILHA[t]}
                      </span>
                    </Chip>
                  ))}
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  A matriz de períodos muda pelo turno de matrícula. Sua disponibilidade de horários
                  é informada no passo 4.
                </p>
              </div>
            </Step>

            <Step n={2} title="Engenharia pretendida">
              <div className="grid gap-2 sm:grid-cols-2">
                {ENGENHARIAS.map((e) => (
                  <Chip
                    key={e.id}
                    active={engenharia === e.id}
                    onClick={() => plano.setEngenharia(e.id)}
                  >
                    <span className="block font-medium">{e.nome}</span>
                    {!e.temPPC && (
                      <span className="text-xs opacity-75">
                        Sem PPC do 2º ciclo: só disciplinas do BICT
                      </span>
                    )}
                  </Chip>
                ))}
              </div>
              {!engAtual?.temPPC && (
                <p className="mt-3 text-xs text-muted-foreground">
                  Não há PPC desta engenharia cadastrado; o catálogo e a previsão consideram apenas
                  os componentes do BICT.
                </p>
              )}
            </Step>

            <Step n={3} title="Seu histórico de disciplinas">
              <p className="mb-3 text-sm text-muted-foreground">
                PPC BICT 2017{engAtual?.temPPC ? " e PPC de Computação" : ""} · {cursadas.length}{" "}
                componentes
              </p>
              <ImportarHistorico
                disciplinas={cursadas}
                status={status}
                onAplicar={plano.aplicarHistorico}
                onRemover={plano.limparHistorico}
              />
              {engenharia === "computacao" ? (
                <p className="rounded-md bg-muted px-3 py-2 text-xs">
                  Depois de importar, confira e ajuste a situação de cada disciplina no{" "}
                  <a href="#fluxograma" className="font-medium underline underline-offset-2">
                    fluxograma da trilha
                  </a>
                  , logo após o passo 4. A lista completa do currículo fica depois da sugestão de
                  disciplinas.
                </p>
              ) : (
                <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/40 p-4 text-xs text-muted-foreground">
                  <span>A trilha visual está disponível para Engenharia de Computação (UFMA).</span>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={periodo === null}
                      onClick={plano.marcarPeriodosAnteriores}
                    >
                      Marcar períodos anteriores
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => plano.setEngenharia("computacao")}
                    >
                      Ver trilha de Computação
                    </Button>
                  </div>
                </div>
              )}
              {engenharia !== "computacao" && (
                <ListaDisciplinas
                  disciplinas={cursadas}
                  turnoCurso={turnoCurso}
                  status={status}
                  tentativas={plano.tentativas}
                  onAlterarStatus={plano.alterarStatus}
                  ajustesDificuldade={ajustesDificuldade}
                  onAjustarDificuldade={plano.ajustarDificuldade}
                />
              )}
            </Step>

            <Step n={4} title="Sua disponibilidade">
              <div className="grid gap-2 sm:grid-cols-2">
                {DISPONIBILIDADES.map((d) => (
                  <Chip key={d.id} active={disp === d.id} onClick={() => plano.setDisp(d.id)}>
                    <span className="block font-medium">{d.nome}</span>
                    <span className="text-xs opacity-75">{d.desc}</span>
                  </Chip>
                ))}
              </div>
              {engenharia === "computacao" &&
                !DISPONIBILIDADES.find((d) => d.id === disp)?.turnos.includes("noite") && (
                  <p className="mt-3 rounded-md bg-muted px-3 py-2 text-xs">
                    O PPC de Computação prevê oferta à noite. Sem a noite livre, as disciplinas do
                    2º ciclo ficam de fora.
                  </p>
                )}
              <div className="mt-6">
                <label htmlFor="max-creditos" className="flex justify-between text-sm font-medium">
                  Carga máxima <span className="font-mono">{maxCreditos} créditos</span>
                </label>
                <input
                  id="max-creditos"
                  type="range"
                  min={8}
                  max={36}
                  step={2}
                  value={maxCreditos}
                  onChange={(e) => plano.setMaxCreditos(Number(e.target.value))}
                  className="mt-2 w-full accent-primary"
                />
                <p
                  className={`mt-1 text-xs ${maxCreditos > LIMITE_CR_UFMA ? "text-destructive" : "text-muted-foreground"}`}
                >
                  {maxCreditos > LIMITE_CR_UFMA
                    ? `Acima de ${LIMITE_CR_UFMA} CR: é preciso solicitar créditos extras à coordenação.`
                    : `Limite UFMA: ${LIMITE_CR_UFMA} CR por semestre sem pedido à coordenação.`}
                </p>
              </div>
              <div className="mt-6 border-t pt-4">
                <p className="text-sm font-medium">Disciplinas pesadas por semestre</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Evita juntar muitas disciplinas difíceis no mesmo semestre. As que passarem do
                  limite ficam para depois e aparecem em “Ficaram de fora”.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Chip key={n} active={maxPesadas === n} onClick={() => plano.setMaxPesadas(n)}>
                      {n === 1 ? "No máximo 1" : `Até ${n}`}
                    </Chip>
                  ))}
                  <Chip active={maxPesadas === null} onClick={() => plano.setMaxPesadas(null)}>
                    Sem limite
                  </Chip>
                </div>
                <details className="mt-3 text-xs text-muted-foreground">
                  <summary className="cursor-pointer font-medium text-foreground">
                    Como o app decide o que é pesado?
                  </summary>
                  <p className="mt-2">
                    É uma estimativa, não um dado do PPC. Somam pontos: conteúdo matemático ou
                    teórico denso (cálculos, físicas, álgebra, sinais, controle, linguagens
                    formais…) +2; carga de 90 h ou mais +1; disciplina avançada na cadeia de bases
                    aconselhadas +1; reprovação anterior sua +1. Com 2 pontos ou mais, a disciplina
                    conta como pesada.
                  </p>
                  <p className="mt-2">
                    Você pode corrigir a estimativa em cada disciplina (na trilha ou na lista
                    completa), marcando “Difícil para mim” ou “Tranquila para mim”.
                  </p>
                </details>
              </div>
            </Step>
          </div>

          <aside className="lg:sticky lg:top-6 lg:self-start">
            <PrevisaoFormatura
              progresso={progresso}
              turnoCurso={turnoCurso}
              maxCreditos={maxCreditos}
            />
            <Resumo plano={plano} onGerar={irParaResultado} />
          </aside>
        </div>

        {engenharia === "computacao" && (
          <section
            id="fluxograma"
            className="mx-auto max-w-[1800px] scroll-mt-6 px-4 sm:px-6"
            aria-label="Fluxograma da trilha"
          >
            <TrilhaComputacao
              disciplinas={cursadas}
              turnoCurso={turnoCurso}
              periodoAtual={resultado.periodoReferencia}
              periodoEstimado={resultado.periodoEstimado}
              status={status}
              tentativas={plano.tentativas}
              ajustesDificuldade={ajustesDificuldade}
              onAjustarDificuldade={plano.ajustarDificuldade}
              sugestoes={sugestoes}
              onAlterarStatus={plano.alterarStatus}
              onMarcarAnteriores={plano.marcarPeriodosAnteriores}
              onLimparTudo={plano.limparHistorico}
              acoesSugestao={seletorOferta}
              rodapeSugestao={avisoOferta}
              depoisDaSugestao={
                <div className="mt-4 border-t pt-4">
                  <ListaDisciplinas
                    disciplinas={cursadas}
                    turnoCurso={turnoCurso}
                    status={status}
                    tentativas={plano.tentativas}
                    onAlterarStatus={plano.alterarStatus}
                    ajustesDificuldade={ajustesDificuldade}
                    onAjustarDificuldade={plano.ajustarDificuldade}
                  />
                </div>
              }
            />
          </section>
        )}

        <section
          id="resultado"
          className="mx-auto max-w-6xl scroll-mt-6 px-4 sm:px-6"
          aria-live="polite"
        >
          <ResultadoGrade
            r={resultado}
            limpa={plano.sugestoesLimpas}
            onMostrar={plano.mostrarSugestoes}
            acoes={seletorOferta}
            rodape={avisoOferta}
          />
        </section>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-card/95 px-4 py-3 shadow-card backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-6xl items-center gap-3">
          <p className="min-w-0 flex-1 text-xs leading-tight">
            <span className="block font-semibold">
              {plano.sugestoesLimpas
                ? "Sugestões limpas"
                : `${resultado.grade.length} disciplinas · ${resultado.creditos} créditos`}
            </span>
            <span className="text-muted-foreground">
              {resultado.periodoReferencia}º período{periodo === null ? " (estimado)" : ""} ·
              previsão: {progresso.semestres} sem.
            </span>
          </p>
          <BotaoGerar onClick={irParaResultado} className="w-auto shrink-0 px-5" />
        </div>
      </div>
    </div>
  );
}
