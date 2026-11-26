import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useRef, useState } from "react";
import {
  calcularGrade, calcularProgresso, CATEGORIA_LABEL, DISPONIBILIDADES, ENGENHARIAS,
  curriculo, DURACAO_BICT, GRUPO_LABEL, LIMITE_CR_UFMA, CAPACIDADE_TURNO, ordenarPorPeriodo, periodoDisciplina,
  type Disponibilidade, type Disciplina, type Engenharia, type Resultado, type Turno, type TurnoCurso,
} from "@/lib/grade";
import { TrilhaComputacao, type StatusDisciplina } from "@/components/TrilhaComputacao";

import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Grade Inteligente — Monte sua grade no BICT" },
      { name: "description", content: "Informe seu período, reprovações, engenharia e horários e receba a melhor grade de disciplinas." },
      { property: "og:title", content: "Grade Inteligente — BICT" },
      { property: "og:description", content: "A melhor grade de disciplinas para a sua situação." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

type Status = StatusDisciplina;
const TURNO_LABEL: Record<Turno, string> = { manha: "Manhã", tarde: "Tarde", noite: "Noite" };
const TURNO_CLASS: Record<Turno, string> = {
  manha: "bg-turno-manha text-accent-foreground",
  tarde: "bg-turno-tarde text-accent-foreground",
  noite: "bg-turno-noite text-primary-foreground",
};

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="min-w-0 rounded-xl border bg-card p-6 shadow-card">
      <div className="mb-4 flex items-center gap-3">
        <span className="grid size-7 place-items-center rounded-full bg-primary font-mono text-xs text-primary-foreground">{n}</span>
        <h2 className="font-display text-xl font-semibold">{title}</h2>
      </div>
      {children}
    </section>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <Button variant="outline" type="button" onClick={onClick}
      className={`h-auto whitespace-normal rounded-lg border px-4 py-2.5 text-left text-sm transition ${active ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:border-primary/50"}`}>
      {children}
    </Button>
  );
}

function Index() {
  const [periodo, setPeriodo] = useState(3);
  const [turnoCurso, setTurnoCurso] = useState<TurnoCurso>("matutino");
  const [engenharia, setEngenharia] = useState<Engenharia>("computacao");
  const [disp, setDisp] = useState<Disponibilidade>("trabalha-manha");
  const [maxCreditos, setMaxCreditos] = useState(LIMITE_CR_UFMA);
  const [status, setStatus] = useState<Record<string, Status>>({});
  const [busca, setBusca] = useState("");
  const [nucleo, setNucleo] = useState("todos");
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [calculando, setCalculando] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [arquivo, setArquivo] = useState<{ nome: string; tamanho: number } | null>(null);
  const [lendo, setLendo] = useState(false);
  const [erroArquivo, setErroArquivo] = useState<string | null>(null);
  const [encontradas, setEncontradas] = useState<string[]>([]);

  const cursadas = useMemo(() => curriculo(engenharia), [engenharia]);
  const filtradas = useMemo(() => cursadas.filter((d) => {
    const normalizar = (v: string) => v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    return (nucleo === "todos" || d.grupo === nucleo) && normalizar(`${d.nome} ${d.codigo}`).includes(normalizar(busca));
  }), [cursadas, nucleo, busca]);
  const porPeriodo = useMemo(() => {
    const grupos = new Map<number, Disciplina[]>();
    for (const d of ordenarPorPeriodo(filtradas, turnoCurso)) {
      const p = periodoDisciplina(d, turnoCurso);
      const lista = grupos.get(p);
      if (lista) lista.push(d); else grupos.set(p, [d]);
    }
    return [...grupos.entries()].sort((a, b) => a[0] - b[0]);
  }, [filtradas, turnoCurso]);
  const aprovadasAtuais = useMemo(
    () => cursadas.filter((d) => status[d.codigo] === "aprovada").map((d) => d.codigo),
    [cursadas, status],
  );
  const cursandoAtuais = useMemo(
    () => cursadas.filter((d) => status[d.codigo] === "cursando").map((d) => d.codigo),
    [cursadas, status],
  );
  const reprovadasAtuais = useMemo(
    () => cursadas.filter((d) => status[d.codigo] === "reprovada").map((d) => d.codigo),
    [cursadas, status],
  );
  const sugestaoTrilha = useMemo(
    () => calcularGrade({
      periodo, turnoCurso, engenharia, disponibilidade: disp,
      aprovadas: aprovadasAtuais, cursando: cursandoAtuais, reprovadas: reprovadasAtuais, maxCreditos,
    }),
    [periodo, turnoCurso, engenharia, disp, aprovadasAtuais, cursandoAtuais, reprovadasAtuais, maxCreditos],
  );
  const progresso = useMemo(
    () => calcularProgresso(engenharia, aprovadasAtuais, maxCreditos),
    [engenharia, aprovadasAtuais, maxCreditos],
  );

  const aoSelecionarArquivo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setArquivo({ nome: f.name, tamanho: f.size });
    setErroArquivo(null);
    setEncontradas([]);
    setLendo(true);
    try {
      const { extrairTexto, casarHistorico } = await import("@/lib/historico");
      const { texto } = await extrairTexto(f);
      setEncontradas(casarHistorico(texto, cursadas));
    } catch (err) {
      setErroArquivo(err instanceof Error ? err.message : "Não foi possível ler este arquivo.");
    } finally {
      setLendo(false);
      e.target.value = "";
    }
  };

  const removerArquivo = () => {
    setArquivo(null);
    setEncontradas([]);
    setErroArquivo(null);
    setLendo(false);
  };

  const marcarEncontradas = () => {
    setStatus((s) => {
      const novo = { ...s };
      for (const c of encontradas) if (!novo[c] || novo[c] === "pendente") novo[c] = "aprovada";
      return novo;
    });
    setResultado(null);
  };

  const alterarStatus = (codigo: string, novo: Status) => {
    setStatus((s) => ({ ...s, [codigo]: novo }));
    setResultado(null);
  };

  const marcarPeriodosAnteriores = () => {
    setStatus((s) => {
      const novo = { ...s };
      for (const d of cursadas) {
        if (!d.optativa && periodoDisciplina(d, turnoCurso) < periodo) novo[d.codigo] = "aprovada";
      }
      return novo;
    });
    setResultado(null);
  };

  const limparHistorico = () => {
    setStatus({});
    setResultado(null);
  };

  const gerar = () => {
    setCalculando(true);
    setResultado(null);
    setTimeout(() => {
      setResultado(calcularGrade({
        periodo, turnoCurso, engenharia, disponibilidade: disp,
        aprovadas: aprovadasAtuais, cursando: cursandoAtuais, reprovadas: reprovadasAtuais, maxCreditos,
      }));
      setCalculando(false);
      document.getElementById("resultado")?.scrollIntoView({ behavior: "smooth" });
    }, 900);
  };

  return (
    <div className="min-h-screen font-sans">
      <header className="bg-hero text-primary-foreground">
        <div className="mx-auto max-w-6xl px-6 py-14">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">BICT · Planejamento acadêmico</p>
          <h1 className="mt-3 max-w-2xl font-display text-4xl font-bold leading-tight md:text-5xl">
            A grade certa para o seu semestre.
          </h1>
          <p className="mt-4 max-w-xl text-primary-foreground/80">
            Conte em que período você está, o que já passou, qual engenharia quer seguir e quando pode estudar. As sugestões consideram seu histórico e a carga disponível.
          </p>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-8 px-6 py-10 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-6">
          <Step n={1} title="Seu período atual e turno no BICT">
            <div className="flex flex-wrap gap-2">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((p) => (
                <Chip key={p} active={periodo === p} onClick={() => setPeriodo(p)}>{p}º período</Chip>
              ))}
            </div>
            <div className="mt-5 border-t pt-4">
              <p className="mb-2 text-sm font-medium">Turno em que está matriculado no BICT</p>
              <div className="grid gap-2 sm:grid-cols-2">
                <Chip active={turnoCurso === "matutino"} onClick={() => { setTurnoCurso("matutino"); setResultado(null); }}>
                  <span className="block font-medium">Matutino</span>
                  <span className="text-xs opacity-75">Duração regular prevista: {DURACAO_BICT.matutino} semestres</span>
                </Chip>
                <Chip active={turnoCurso === "noturno"} onClick={() => { setTurnoCurso("noturno"); setResultado(null); }}>
                  <span className="block font-medium">Noturno</span>
                  <span className="text-xs opacity-75">Duração regular prevista: {DURACAO_BICT.noturno} semestres</span>
                </Chip>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">A matriz de períodos muda automaticamente pelo turno de matrícula (independente da sua disponibilidade de horários).</p>
            </div>
          </Step>

          <Step n={2} title="Seu histórico de disciplinas">
            <p className="mb-3 text-sm text-muted-foreground">PPC BICT 2017 e PPC de Computação anexado · {cursadas.length} componentes</p>
            <div className="mb-4 rounded-lg border border-dashed p-4">
              <p className="text-sm font-medium">Anexe seu histórico escolar</p>
              <p className="mt-1 text-xs text-muted-foreground">PDF ou arquivo de texto. O arquivo fica só neste navegador — nada é enviado para nenhum servidor.</p>
              <input ref={fileRef} type="file" accept=".pdf,.txt,.csv,application/pdf,text/plain,text/csv" className="sr-only" onChange={aoSelecionarArquivo} />
              {!arquivo ? (
                <Button type="button" variant="outline" className="mt-3" onClick={() => fileRef.current?.click()}>Selecionar arquivo</Button>
              ) : (
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <span className="min-w-0 break-all font-mono text-xs">{arquivo.nome} · {(arquivo.tamanho / 1024).toFixed(0)} KB</span>
                  <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()}>Trocar</Button>
                  <Button type="button" variant="ghost" size="sm" onClick={removerArquivo}>Remover</Button>
                </div>
              )}
              {lendo && <p className="mt-2 text-xs text-muted-foreground">Lendo o arquivo…</p>}
              {erroArquivo && <p className="mt-2 text-xs text-destructive">{erroArquivo}</p>}
              {!lendo && !erroArquivo && arquivo && encontradas.length === 0 && (
                <p className="mt-2 text-xs text-muted-foreground">Nenhuma disciplina do catálogo foi reconhecida no arquivo. Você pode marcar tudo manualmente abaixo.</p>
              )}
              {!lendo && encontradas.length > 0 && (
                <div className="mt-3 rounded-md bg-success/10 p-3">
                  <p className="text-xs">{encontradas.length} disciplinas do catálogo foram encontradas no arquivo.</p>
                  <Button type="button" size="sm" className="mt-2" onClick={marcarEncontradas}>Marcar como aprovadas</Button>
                  <p className="mt-1 text-xs text-muted-foreground">Isso preenche apenas o que está como "Não cursada". Suas marcações já feitas não mudam — confira antes de gerar a grade.</p>
                </div>
              )}
            </div>
            {engenharia === "computacao" ? (
              <TrilhaComputacao
                disciplinas={cursadas}
                turnoCurso={turnoCurso}
                periodoAtual={periodo}
                status={status}
                sugestoes={sugestaoTrilha.grade}
                onAlterarStatus={alterarStatus}
                onMarcarAnteriores={marcarPeriodosAnteriores}
                onLimparTudo={limparHistorico}
              />
            ) : (
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/40 p-4 text-xs text-muted-foreground">
                <span>A trilha visual completa está disponível para Engenharia de Computação (UFMA).</span>
                <Button type="button" size="sm" variant="outline" onClick={() => { setEngenharia("computacao"); setNucleo("todos"); setResultado(null); }}>
                  Ver trilha de Computação
                </Button>
              </div>
            )}
            <div className="mb-4 grid gap-3 sm:grid-cols-2">
              <input aria-label="Buscar disciplina" type="search" placeholder="Buscar disciplina" value={busca} onChange={(e) => setBusca(e.target.value)} className="min-w-0 rounded-md border bg-background px-3 py-2 text-sm" />
              <select aria-label="Filtrar núcleo" value={nucleo} onChange={(e) => setNucleo(e.target.value)} className="min-w-0 rounded-md border bg-background px-3 py-2 text-sm">
                <option value="todos">Todos os núcleos</option>
                {Object.entries(GRUPO_LABEL).filter(([id]) => cursadas.some((d) => d.grupo === id)).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
              </select>
            </div>
            <p className="mb-3 text-xs text-muted-foreground">{filtradas.length} componentes · {aprovadasAtuais.length} aprovados</p>
            <div className="max-h-[560px] space-y-5 overflow-y-auto pr-1">
              {porPeriodo.map(([p, ds]) => (
                <div key={p}>
                  <p className="sticky top-0 z-10 mb-2 flex flex-wrap items-center gap-2 bg-card/95 py-1 font-mono text-xs uppercase tracking-[0.15em] text-muted-foreground backdrop-blur">
                    <span className="size-1.5 rounded-full bg-accent" />
                    {p}º período
                    <span className="font-sans normal-case tracking-normal">· {ds.length} {ds.length === 1 ? "componente" : "componentes"}</span>
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {ds.map((d) => {
                      const st = status[d.codigo] ?? "pendente";
                      return (
                        <div key={d.codigo} className={`min-w-0 rounded-lg border p-3 ${st === "aprovada" ? "border-success/40 bg-success/10" : st === "cursando" ? "border-trilha-cursando/50 bg-trilha-cursando/10" : st === "reprovada" ? "border-destructive/40 bg-destructive/10" : "bg-background"}`}>
                          <p className="break-words text-sm font-medium">{d.nome}</p>
                          <p className="mt-1 text-xs text-muted-foreground">{periodoDisciplina(d, turnoCurso)}º sugerido · {d.cargaHoraria}h · {d.creditos} créditos ({d.creditosTeoricos}T + {d.creditosPraticos}P)</p>
                          <p className="mt-1 text-xs text-muted-foreground">{d.grupo ? GRUPO_LABEL[d.grupo] : ""} · {d.optativa ? "Eletiva" : "Obrigatória"}</p>
                          <p className="mt-1 text-xs text-muted-foreground">{d.fonte} · ID local {d.codigo}</p>
                          {turnoCurso === "noturno" && d.notaTurno && <p className="mt-1 text-xs text-primary">{d.notaTurno}</p>}
                          {d.exigeNorma && <p className="mt-1 text-xs text-muted-foreground">Requisitos definidos pelo colegiado</p>}
                          <select aria-label={`Situação de ${d.nome} (${d.codigo})`} value={st} onChange={(e) => alterarStatus(d.codigo, e.target.value as Status)} className="mt-3 w-full rounded-md border bg-background px-2 py-2 text-xs">
                            <option value="pendente">Não cursada</option>
                            <option value="aprovada">Aprovada</option>
                            <option value="cursando">Cursando</option>
                            <option value="reprovada">Reprovada</option>
                          </select>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
              {porPeriodo.length === 0 && <p className="py-4 text-sm text-muted-foreground">Nenhuma disciplina encontrada.</p>}
            </div>
            <p className="mt-4 text-xs text-muted-foreground">Créditos conforme as tabelas das matrizes. Há divergências com algumas ementas. IDs são locais, não códigos SIGAA. Períodos são sugestões; a oferta de turmas precisa ser confirmada.</p>
          </Step>

          <Step n={3} title="Engenharia pretendida">
            <div className="grid gap-2 sm:grid-cols-2">
              {ENGENHARIAS.map((e) => (
                <Chip key={e.id} active={engenharia === e.id} onClick={() => { setEngenharia(e.id); setNucleo("todos"); setResultado(null); }}>{e.nome}</Chip>
              ))}
            </div>
            {engenharia !== "computacao" && <p className="mt-3 text-xs text-muted-foreground">Sem PPC específico anexado para esta engenharia; o catálogo mostra apenas os componentes do BICT.</p>}
          </Step>

          <Step n={4} title="Sua disponibilidade">
            <div className="grid gap-2 sm:grid-cols-2">
              {DISPONIBILIDADES.map((d) => (
                <Chip key={d.id} active={disp === d.id} onClick={() => setDisp(d.id)}>
                  <span className="block font-medium">{d.nome}</span>
                  <span className="text-xs opacity-75">{d.desc}</span>
                </Chip>
              ))}
            </div>
            <div className="mt-6">
              <label className="flex justify-between text-sm font-medium">
                Carga máxima <span className="font-mono">{maxCreditos} créditos</span>
              </label>
              <input type="range" min={8} max={36} step={2} value={maxCreditos}
                onChange={(e) => setMaxCreditos(Number(e.target.value))} className="mt-2 w-full accent-primary" />
              <p className={`mt-1 text-xs ${maxCreditos > LIMITE_CR_UFMA ? "text-destructive" : "text-muted-foreground"}`}>
                {maxCreditos > LIMITE_CR_UFMA
                  ? `Acima de ${LIMITE_CR_UFMA} CR: é preciso solicitar créditos extras à coordenação.`
                  : `Limite UFMA: ${LIMITE_CR_UFMA} CR por semestre sem pedido à coordenação.`}
              </p>
            </div>
          </Step>
        </div>

        <aside className="lg:sticky lg:top-6 lg:self-start">
          <div className="mb-6 rounded-xl bg-hero p-6 text-primary-foreground shadow-card">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">Previsão de formatura</p>
            <p className="mt-2 font-display text-4xl font-bold">
              {progresso.semestres === 0 ? "Disciplinas concluídas" : `${progresso.semestres} semestre${progresso.semestres > 1 ? "s" : ""}`}
            </p>
            <p className="mt-1 text-sm text-primary-foreground/80">
              ≈ {(progresso.semestres / 2).toLocaleString("pt-BR")} ano(s) · {progresso.faltamDisciplinas} disciplinas · {progresso.faltamCreditos} créditos restantes
            </p>
            <p className="mt-2 rounded-md bg-primary-foreground/10 px-2.5 py-1.5 text-xs text-primary-foreground/90">
              BICT {turnoCurso}: duração regular prevista de {DURACAO_BICT[turnoCurso]} semestres (não inclui o 2º ciclo nem garante prazo individual).
            </p>
            <ul className="mt-5 space-y-3">
              {progresso.porCategoria.map((c) => (
                <li key={c.categoria}>
                  <div className="flex justify-between text-sm">
                    <span>{CATEGORIA_LABEL[c.categoria]}</span>
                    <span className="font-mono">faltam {c.faltam}</span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-primary-foreground/20">
                    <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${c.total ? (c.feitas / c.total) * 100 : 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs text-primary-foreground/70">Estimativa parcial da carga cadastrada, com {maxCreditos} créditos por semestre. Não certifica formatura: faltam validar equivalências entre os PPCs, oferta de turmas e exigências complementares do BICT.</p>
          </div>
          <div className="rounded-xl border bg-card p-6 shadow-card">
            <h3 className="font-display text-lg font-semibold">Resumo</h3>
            <dl className="mt-4 space-y-2 text-sm">
              <Row k="Período" v={`${periodo}º`} />
              <Row k="Turno BICT" v={turnoCurso === "matutino" ? "Matutino (6 sem.)" : "Noturno (7 sem.)"} />
              <Row k="Engenharia" v={(ENGENHARIAS.find((e) => e.id === engenharia)?.nome ?? "").replace("Engenharia ", "")} />
              <Row k="Horário" v={DISPONIBILIDADES.find((d) => d.id === disp)?.nome ?? ""} />
              <Row k="Reprovações" v={String(reprovadasAtuais.length)} />
              <Row k="Créditos máx." v={String(maxCreditos)} />
            </dl>
            <Button onClick={gerar} disabled={calculando}
              className="mt-6 w-full rounded-lg bg-accent px-4 py-3 font-semibold text-accent-foreground transition hover:brightness-95 disabled:opacity-60">
              {calculando ? "Calculando a melhor grade…" : "Gerar minha grade"}
            </Button>
          </div>
        </aside>

        <div id="resultado" className="lg:col-span-2">
          {resultado && <ResultadoView r={resultado} />}
        </div>
      </main>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return <div className="flex justify-between"><dt className="text-muted-foreground">{k}</dt><dd className="font-medium">{v}</dd></div>;
}

function ResultadoView({ r }: { r: Resultado }) {
  const turnos: Turno[] = ["manha", "tarde", "noite"];
  return (
    <div className="animate-rise space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">Grade recomendada</p>
          <p className="mb-2 text-sm text-muted-foreground">Turnos do curso segundo os PPCs, não horários de turmas confirmados.</p>
          <h2 className="font-display text-3xl font-bold">{r.grade.length} disciplinas · {r.creditos} créditos</h2>
        </div>
      </div>

      {r.grade.length === 0 ? (
        <p className="rounded-xl border bg-card p-6 text-muted-foreground">Nenhuma disciplina disponível para essa combinação. Tente ampliar sua disponibilidade.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          {turnos.map((t) => (
            <div key={t} className="rounded-xl border bg-card p-4 shadow-card">
              <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${TURNO_CLASS[t]}`}>{TURNO_LABEL[t]} <span className="text-xs font-normal opacity-75">{r.aulasPorTurno[t]}/{CAPACIDADE_TURNO[t]} aulas</span></span>
              <div className="mt-3 space-y-2">
                {r.grade.filter((s) => s.turno === t).map((s, i) => (
                  <div key={s.disciplina.codigo} className="animate-rise rounded-lg border bg-background p-3" style={{ animationDelay: `${i * 80}ms` }}>
                    <div className="flex justify-between gap-2">
                      <span className="font-medium">{s.disciplina.nome}</span>
                      <span className="font-mono text-xs text-muted-foreground">{s.disciplina.creditos}cr</span>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">{s.motivo}</p>
                  </div>
                ))}
                {!r.grade.some((s) => s.turno === t) && <p className="text-sm text-muted-foreground">Livre</p>}
              </div>
            </div>
          ))}
        </div>
      )}

      {r.bloqueadas.length > 0 && (
        <div className="rounded-xl border bg-card p-6">
          <h3 className="font-display text-lg font-semibold">Ficaram de fora</h3>
          <ul className="mt-3 divide-y text-sm">
            {r.bloqueadas.map((b) => (
              <li key={b.disciplina.codigo} className="flex justify-between gap-4 py-2">
                <span>{b.disciplina.nome}</span>
                <span className="text-right text-muted-foreground">{b.motivo}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
