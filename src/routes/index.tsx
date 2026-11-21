import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  calcularGrade, calcularProgresso, CATEGORIA_LABEL, DISCIPLINAS, DISPONIBILIDADES, ENGENHARIAS,
  type Disponibilidade, type Engenharia, type Resultado, type Turno,
} from "@/lib/grade";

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

type Status = "pendente" | "aprovada" | "reprovada";
const TURNO_LABEL: Record<Turno, string> = { manha: "Manhã", tarde: "Tarde", noite: "Noite" };
const TURNO_CLASS: Record<Turno, string> = {
  manha: "bg-turno-manha text-accent-foreground",
  tarde: "bg-turno-tarde text-accent-foreground",
  noite: "bg-turno-noite text-primary-foreground",
};

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border bg-card p-6 shadow-card">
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
    <button type="button" onClick={onClick}
      className={`rounded-lg border px-4 py-2.5 text-left text-sm transition ${active ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:border-primary/50"}`}>
      {children}
    </button>
  );
}

function Index() {
  const [periodo, setPeriodo] = useState(3);
  const [engenharia, setEngenharia] = useState<Engenharia>("computacao");
  const [disp, setDisp] = useState<Disponibilidade>("trabalha-manha");
  const [maxCreditos, setMaxCreditos] = useState(24);
  const [status, setStatus] = useState<Record<string, Status>>({
    BICT101: "aprovada", BICT102: "aprovada", BICT103: "aprovada", BICT104: "aprovada",
    BICT201: "reprovada", BICT202: "aprovada", BICT203: "aprovada", BICT204: "aprovada",
  });
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [calculando, setCalculando] = useState(false);

  const cursadas = useMemo(() => DISCIPLINAS.filter((d) => d.periodo < periodo && d.engenharias === "bict"), [periodo]);
  const aprovadasAtuais = useMemo(
    () => cursadas.filter((d) => status[d.codigo] === "aprovada").map((d) => d.codigo),
    [cursadas, status],
  );
  const progresso = useMemo(
    () => calcularProgresso(engenharia, aprovadasAtuais, maxCreditos),
    [engenharia, aprovadasAtuais, maxCreditos],
  );
  const cycle = (c: string) => setStatus((s) => {
    const next: Status = s[c] === "aprovada" ? "reprovada" : s[c] === "reprovada" ? "pendente" : "aprovada";
    return { ...s, [c]: next };
  });

  const gerar = () => {
    setCalculando(true);
    setResultado(null);
    const aprovadas = Object.keys(status).filter((k) => status[k] === "aprovada" && cursadas.some((d) => d.codigo === k));
    const reprovadas = Object.keys(status).filter((k) => status[k] === "reprovada" && cursadas.some((d) => d.codigo === k));
    setTimeout(() => {
      setResultado(calcularGrade({ periodo, engenharia, disponibilidade: disp, aprovadas, reprovadas, maxCreditos }));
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
            Conte em que período você está, o que já passou, qual engenharia quer seguir e quando pode estudar. A IA monta a melhor combinação de disciplinas.
          </p>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-8 px-6 py-10 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Step n={1} title="Seu período atual">
            <div className="flex flex-wrap gap-2">
              {[1, 2, 3, 4, 5, 6].map((p) => (
                <Chip key={p} active={periodo === p} onClick={() => setPeriodo(p)}>{p}º período</Chip>
              ))}
            </div>
          </Step>

          <Step n={2} title="Disciplinas já cursadas">
            {cursadas.length === 0 ? (
              <p className="text-sm text-muted-foreground">No 1º período ainda não há disciplinas cursadas.</p>
            ) : (
              <>
                <p className="mb-4 text-sm text-muted-foreground">Toque para alternar: aprovada → reprovada → não cursada.</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {cursadas.map((d) => {
                    const st = status[d.codigo] ?? "pendente";
                    return (
                      <button key={d.codigo} onClick={() => cycle(d.codigo)}
                        className={`flex items-center justify-between rounded-lg border px-4 py-3 text-left text-sm transition ${st === "aprovada" ? "border-success/40 bg-success/10" : st === "reprovada" ? "border-destructive/40 bg-destructive/10" : "bg-background"}`}>
                        <span>
                          <span className="block font-medium">{d.nome}</span>
                          <span className="font-mono text-xs text-muted-foreground">{d.codigo} · {d.periodo}º</span>
                        </span>
                        <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${st === "aprovada" ? "bg-success text-primary-foreground" : st === "reprovada" ? "bg-destructive text-destructive-foreground" : "bg-muted text-muted-foreground"}`}>
                          {st === "aprovada" ? "Aprovada" : st === "reprovada" ? "Reprovada" : "Não cursada"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </Step>

          <Step n={3} title="Engenharia pretendida">
            <div className="grid gap-2 sm:grid-cols-2">
              {ENGENHARIAS.map((e) => (
                <Chip key={e.id} active={engenharia === e.id} onClick={() => setEngenharia(e.id)}>{e.nome}</Chip>
              ))}
            </div>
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
            </div>
          </Step>
        </div>

        <aside className="lg:sticky lg:top-6 lg:self-start">
          <div className="mb-6 rounded-xl bg-hero p-6 text-primary-foreground shadow-card">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">Previsão de formatura</p>
            <p className="mt-2 font-display text-4xl font-bold">
              {progresso.semestres === 0 ? "Formado!" : `${progresso.semestres} semestre${progresso.semestres > 1 ? "s" : ""}`}
            </p>
            <p className="mt-1 text-sm text-primary-foreground/80">
              ≈ {(progresso.semestres / 2).toLocaleString("pt-BR")} ano(s) · {progresso.faltamDisciplinas} disciplinas · {progresso.faltamCreditos} créditos restantes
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
            <p className="mt-4 text-xs text-primary-foreground/70">Estimativa com {maxCreditos} créditos por semestre, considerando pré-requisitos.</p>
          </div>
          <div className="rounded-xl border bg-card p-6 shadow-card">
            <h3 className="font-display text-lg font-semibold">Resumo</h3>
            <dl className="mt-4 space-y-2 text-sm">
              <Row k="Período" v={`${periodo}º`} />
              <Row k="Engenharia" v={ENGENHARIAS.find((e) => e.id === engenharia)!.nome.replace("Engenharia ", "")} />
              <Row k="Horário" v={DISPONIBILIDADES.find((d) => d.id === disp)!.nome} />
              <Row k="Reprovações" v={String(cursadas.filter((d) => status[d.codigo] === "reprovada").length)} />
              <Row k="Créditos máx." v={String(maxCreditos)} />
            </dl>
            <button onClick={gerar} disabled={calculando}
              className="mt-6 w-full rounded-lg bg-accent px-4 py-3 font-semibold text-accent-foreground transition hover:brightness-95 disabled:opacity-60">
              {calculando ? "Calculando a melhor grade…" : "Gerar minha grade"}
            </button>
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
          <h2 className="font-display text-3xl font-bold">{r.grade.length} disciplinas · {r.creditos} créditos</h2>
        </div>
      </div>

      {r.grade.length === 0 ? (
        <p className="rounded-xl border bg-card p-6 text-muted-foreground">Nenhuma disciplina disponível para essa combinação. Tente ampliar sua disponibilidade.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          {turnos.map((t) => (
            <div key={t} className="rounded-xl border bg-card p-4 shadow-card">
              <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${TURNO_CLASS[t]}`}>{TURNO_LABEL[t]}</span>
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
