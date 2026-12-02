/**
 * Página principal (/): o formulário em passos (período e turno, percurso, ramo, histórico e
 * disponibilidade), o painel lateral, o fluxograma da trilha e a grade recomendada.
 */
import { TRILHAS_ESPECIALIZACAO } from "@/lib/trilhas-especializacao";
import { createFileRoute } from "@tanstack/react-router";
import {
  DISPONIBILIDADES,
  DURACAO_BICT,
  DURACAO_TRILHA,
  duracaoPercurso,
  ENGENHARIAS,
  LIMITE_CR_UFMA,
  type Sugestao,
} from "@/lib/grade";
import { usePlanejamento } from "@/hooks/use-planejamento";
import { TrilhaFormativa } from "@/components/TrilhaFormativa";
import { Chip, OfertasIndisponiveis, SeletorOferta, Step } from "@/components/planejamento/basicos";
import { ImportarHistorico } from "@/components/planejamento/ImportarHistorico";
import { RequisitosGeneralista } from "@/components/planejamento/RequisitosGeneralista";
import { ListaDisciplinas } from "@/components/planejamento/ListaDisciplinas";
import { BotaoGerar, PrevisaoFormatura, Resumo } from "@/components/planejamento/PainelLateral";
import { ResultadoGrade } from "@/components/planejamento/ResultadoGrade";
import { Button } from "@/components/ui/button";

// Registro da rota "/" com título e descrição da página (aparecem no navegador e ao compartilhar).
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

/** Rola a página suavemente até a grade recomendada. */
function rolarParaResultado() {
  document.getElementById("resultado")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

/** Conteúdo da página principal. */
function Index() {
  // Todo o estado do planejamento vem do hook; a página só exibe e repassa as ações.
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
  // Dados do percurso escolhido (nome, sigla curta, se tem PPC).
  const engAtual = ENGENHARIAS.find((e) => e.id === engenharia);
  // Sem histórico importado nem disciplina marcada, nada é sugerido.
  const sugestoes = plano.semHistorico ? [] : resultado.grade;
  const irParaResultado = rolarParaResultado;
  // Turnos em que o aluno pode estudar e o seletor de oferta de turma usado em cada sugestão.
  const turnosLivres = DISPONIBILIDADES.find((d) => d.id === disp)?.turnos ?? [];
  const seletorOferta = (s: Sugestao) => (
    <SeletorOferta sugestao={s} turnosLivres={turnosLivres} onChange={plano.marcarOferta} />
  );
  // Se alguma disciplina foi marcada como sem turma, mostra a lista para desfazer.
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
      {/* Topo com o título e a explicação do site. */}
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
            fica guardada enquanto esta aba estiver aberta.
          </p>
        </div>
      </header>

      <main className="space-y-8 pb-28 pt-8 lg:pb-10 lg:pt-10">
        {/* Coluna dos passos e, em telas largas, o painel lateral à direita. */}
        <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:px-6 lg:grid-cols-[1fr_380px]">
          <div className="min-w-0 space-y-6">
            {/* Passo 1: período atual (ou não informar) e turno de matrícula no BICT. */}
            <Step n={1} title="Seu período atual e turno no BICT">
              <div className="flex flex-wrap gap-2">
                {Array.from(
                  { length: duracaoPercurso(engenharia, turnoCurso) },
                  (_, i) => i + 1,
                ).map((p) => (
                  <Chip key={p} active={periodo === p} onClick={() => plano.setPeriodo(p)}>
                    {p}º período
                  </Chip>
                ))}
                <Chip active={periodo === null} onClick={() => plano.setPeriodo(null)}>
                  Prefiro não informar
                </Chip>
              </div>
              {periodo !== null && (
                <p className="mt-3 text-xs text-muted-foreground">
                  Marque o período que você está cursando agora. As sugestões são para o seguinte (
                  {periodo + 1}º), começando pelas reprovadas e pendências mais antigas.
                </p>
              )}
              {periodo === null && (
                <p className="mt-3 rounded-md bg-muted px-3 py-2 text-xs" role="status">
                  Sem o período informado, a sugestão parte do que falta no seu histórico: primeiro
                  as reprovadas e as pendências mais antigas, depois as seguintes, respeitando seus
                  horários e créditos.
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

            {/* Passo 2: percurso. Sem PPC do 2º ciclo, aparece a etiqueta "Parcial" e um aviso. */}
            <Step n={2} title="Engenharia pretendida ou só o BICT">
              <div className="grid gap-2 sm:grid-cols-2">
                {ENGENHARIAS.map((e) => (
                  <Chip
                    key={e.id}
                    active={engenharia === e.id}
                    onClick={() => plano.setEngenharia(e.id)}
                  >
                    <span className="flex flex-wrap items-center gap-x-2 font-medium">
                      {e.nome}
                      {!e.temPPC && (
                        <span className="rounded border border-current px-1 text-[10px] font-semibold uppercase tracking-wide opacity-80">
                          Parcial
                        </span>
                      )}
                    </span>
                    {e.id === "bict" ? (
                      <span className="text-xs opacity-75">
                        Sem 2º ciclo: Núcleo Generalista do PPC do BICT
                      </span>
                    ) : (
                      !e.temPPC && (
                        <span className="text-xs opacity-75">
                          Sem PPC do 2º ciclo: só disciplinas do BICT
                        </span>
                      )
                    )}
                  </Chip>
                ))}
              </div>
              {engAtual && !engAtual.temPPC && (
                <div
                  role="note"
                  className="mt-3 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-100"
                >
                  <p className="font-medium">{engAtual.nome}: planejamento parcial</p>
                  <p className="mt-1">
                    O PPC do 2º ciclo não foi cadastrado. O catálogo, as horas e a previsão cobrem
                    só o BICT; formativas exigidas, disciplinas do 2º ciclo e trilha visual não
                    aparecem. Confira com a coordenação do curso antes de decidir.
                  </p>
                </div>
              )}
            </Step>

            {/* Só existe para Engenharia da Computação (vagas de Optativa I, II e III). */}
            {engenharia === "computacao" && (
              <Step n="2.1" title="Ramo de aprofundamento (opcional)">
                <p className="mb-3 text-sm text-muted-foreground">
                  Escolha um ramo para receber sugestões específicas para as Optativas I, II e III
                  do 10º período. Sem ramo, elas continuam genéricas.
                </p>
                <fieldset className="grid gap-2 sm:grid-cols-2">
                  <legend className="sr-only">Ramo de aprofundamento</legend>
                  <Chip
                    active={plano.especializacao === null}
                    onClick={() => plano.setEspecializacao(null)}
                  >
                    <span className="block font-medium">Nenhum</span>
                    <span className="text-xs opacity-75">Optativas I, II e III genéricas</span>
                  </Chip>
                  {TRILHAS_ESPECIALIZACAO.map((t) => (
                    <Chip
                      key={t.id}
                      active={plano.especializacao === t.id}
                      onClick={() => plano.setEspecializacao(t.id)}
                    >
                      <span className="block font-medium">{t.nome}</span>
                      <span className="text-xs opacity-75">Grupo da pesquisa: {t.area}</span>
                    </Chip>
                  ))}
                </fieldset>
              </Step>
            )}

            {/* Passo 3: importação do histórico; no percurso generalista, também o painel de horas. */}
            <Step n={3} title="Seu histórico de disciplinas">
              <p className="mb-3 text-sm text-muted-foreground">
                PPC BICT 2017
                {engAtual?.temPPC && engenharia !== "bict"
                  ? ` e PPC de ${engAtual.curto}`
                  : ""} · {cursadas.length} componentes
              </p>
              <ImportarHistorico
                disciplinas={cursadas}
                status={status}
                onAplicar={plano.aplicarHistorico}
                onRemover={plano.limparHistorico}
              />
              <p className="mb-3 rounded-md bg-muted px-3 py-2 text-xs">
                Depois de importar, confira e ajuste a situação de cada disciplina no{" "}
                <a href="#fluxograma" className="font-medium underline underline-offset-2">
                  fluxograma da trilha
                </a>
                , logo após o passo 4. A lista completa do currículo fica depois da sugestão de
                disciplinas.
              </p>
              {engenharia === "bict" && (
                <RequisitosGeneralista disciplinas={cursadas} status={status} />
              )}
            </Step>

            {/* Passo 4: turnos livres, limite de créditos e de disciplinas pesadas por semestre. */}
            <Step n={4} title="Sua disponibilidade">
              <div className="grid gap-2 sm:grid-cols-2">
                {DISPONIBILIDADES.map((d) => (
                  <Chip key={d.id} active={disp === d.id} onClick={() => plano.setDisp(d.id)}>
                    <span className="block font-medium">{d.nome}</span>
                    <span className="text-xs opacity-75">{d.desc}</span>
                  </Chip>
                ))}
              </div>
              <p className="mt-3 rounded-md bg-muted px-3 py-2 text-xs">
                As disciplinas são sugeridas só nos turnos que você marcar aqui, mesmo que o PPC
                preveja a turma em outro turno (aluno do noturno pode cursar de dia e vice-versa).
                Como a oferta real só aparece na matrícula, você informa em cada disciplina sugerida
                se há turma no seu horário. Os limites de créditos e de horários por turno da UFMA
                valem sempre.
                {disp === "noite" &&
                  " Só à noite, a semana tem 20 horários, e cada disciplina de 60 h ocupa 4 deles: a sugestão traz no máximo 5 disciplinas."}
              </p>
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
                    ? `Acima de ${LIMITE_CR_UFMA} CR: créditos extras só com pedido à secretaria, concedidos em casos específicos.`
                    : `Limite UFMA: ${LIMITE_CR_UFMA} CR por semestre. Mais que isso, só com pedido à secretaria, em casos específicos.`}
                </p>
              </div>
              <div className="mt-6 border-t pt-4">
                <p className="text-sm font-medium">Disciplinas difíceis por semestre</p>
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
                    Como o app classifica a dificuldade?
                  </summary>
                  <p className="mt-2">
                    Cada disciplina foi classificada em fácil, intermediária ou difícil. É uma estimativa
                    do app, não um dado do PPC. Difíceis: disciplinas de matemática (cálculos,
                    geometria analítica, álgebra linear, estatística, cálculo numérico, EDOs,
                    matemática discreta) e teorias avançadas (sinais, imagens, computação gráfica,
                    controle, linguagens formais, compiladores). Intermediárias: físicas, químicas,
                    conteúdo técnico com cálculo ou programação e disciplinas de sistemas com
                    projeto. Fáceis: leitura, escrita, gestão, laboratórios curtos e atividades. Se
                    você já reprovou numa disciplina fácil, ela passa a intermediária; a reprovação
                    sozinha nunca torna uma disciplina difícil.
                  </p>
                  <p className="mt-2">
                    Só as difíceis contam no limite acima. Você pode corrigir a classificação em cada
                    disciplina (na trilha ou na lista completa), escolhendo fácil, intermediária ou difícil
                    para você.
                  </p>
                </details>
              </div>
            </Step>
          </div>

          {/* Painel lateral: previsão de formatura e resumo; fica fixo ao rolar em telas largas. */}
          <aside className="lg:sticky lg:top-6 lg:self-start">
            <PrevisaoFormatura
              progresso={progresso}
              turnoCurso={turnoCurso}
              maxCreditos={maxCreditos}
            />
            <Resumo plano={plano} onGerar={irParaResultado} />
          </aside>
        </div>

        {/* Todos os percursos têm trilha visual; sem PPC do 2º ciclo, ela cobre só o BICT. */}
        {engAtual && (
          <section
            id="fluxograma"
            className="mx-auto max-w-[1800px] scroll-mt-6 px-4 sm:px-6"
            aria-label="Fluxograma da trilha"
          >
            <TrilhaFormativa
              nomeEngenharia={engAtual?.nome}
              disciplinas={cursadas}
              turnoCurso={turnoCurso}
              periodoAtual={periodo ?? Math.max(1, resultado.periodoReferencia - 1)}
              periodoEstimado={resultado.periodoEstimado}
              periodoAlvo={resultado.periodoAlvo}
              especializacao={plano.especializacao}
              status={status}
              tentativas={plano.tentativas}
              observacoes={plano.observacoes}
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
                    nomeEngenharia={engAtual?.nome}
                    turnoCurso={turnoCurso}
                    status={status}
                    tentativas={plano.tentativas}
                    observacoes={plano.observacoes}
                    onAlterarStatus={plano.alterarStatus}
                    ajustesDificuldade={ajustesDificuldade}
                    onAjustarDificuldade={plano.ajustarDificuldade}
                  />
                </div>
              }
            />
          </section>
        )}

        {/* Grade recomendada para o próximo semestre. */}
        <section
          id="resultado"
          className="mx-auto max-w-6xl scroll-mt-6 px-4 sm:px-6"
          aria-live="polite"
        >
          <ResultadoGrade
            r={resultado}
            semHistorico={plano.semHistorico}
            acoes={seletorOferta}
            rodape={avisoOferta}
          />
        </section>
      </main>

      {/* Barra fixa no rodapé do celular, com o resumo e o botão "Ver minha grade". */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-card/95 px-4 py-3 shadow-card backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-6xl items-center gap-3">
          <p className="min-w-0 flex-1 text-xs leading-tight">
            <span className="block font-semibold">
              {plano.semHistorico
                ? "Nenhuma sugestão ainda"
                : `${resultado.grade.length} disciplinas · ${resultado.creditos} créditos`}
            </span>
            <span className="text-muted-foreground">
              {resultado.periodoAlvo
                ? `para o ${resultado.periodoAlvo}º período`
                : "próximo semestre"}{" "}
              · previsão: {progresso.semestres} sem.
            </span>
          </p>
          <BotaoGerar onClick={irParaResultado} className="w-auto shrink-0 px-5" />
        </div>
      </div>
    </div>
  );
}
