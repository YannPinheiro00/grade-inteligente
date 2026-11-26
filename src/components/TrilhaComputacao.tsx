import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Pause, Play, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { periodoDisciplina, type Disciplina, type Sugestao, type TurnoCurso } from "@/lib/grade";
import {
  BASE_ACONSELHADA, contarLiberadas, faixaTrilha, faltaBaseAconselhada, listarLigacoesTrilha, type LigacaoBase,
} from "@/lib/trilha-computacao";

export type StatusDisciplina = "pendente" | "aprovada" | "cursando" | "reprovada";

interface Props {
  disciplinas: Disciplina[];
  turnoCurso: TurnoCurso;
  periodoAtual: number;
  status: Record<string, StatusDisciplina>;
  sugestoes: Sugestao[];
  onAlterarStatus: (codigo: string, novo: StatusDisciplina) => void;
  onMarcarAnteriores: () => void;
  onLimparTudo: () => void;
}

interface LinhaSvg {
  id: string;
  d: string;
  de: string;
  para: string;
  tipo: LigacaoBase["tipo"];
}

const CICLO_STATUS: Record<StatusDisciplina, StatusDisciplina> = {
  pendente: "aprovada",
  aprovada: "cursando",
  cursando: "reprovada",
  reprovada: "pendente",
};

export function TrilhaComputacao({
  disciplinas, turnoCurso, periodoAtual, status, sugestoes, onAlterarStatus, onMarcarAnteriores, onLimparTudo,
}: Props) {
  const [ativo, setAtivo] = useState<string | null>(null);
  const [animando, setAnimando] = useState(false);
  const [mostrarTodas, setMostrarTodas] = useState(true);
  const [linhas, setLinhas] = useState<LinhaSvg[]>([]);
  const [dim, setDim] = useState({ w: 0, h: 0 });

  const containerRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  const obrigatorias = useMemo(() => disciplinas.filter((d) => !d.optativa), [disciplinas]);
  const optativas = useMemo(() => disciplinas.filter((d) => d.grupo === "optativa-computacao"), [disciplinas]);
  const porCodigo = useMemo(() => new Map(disciplinas.map((d) => [d.codigo, d])), [disciplinas]);
  const sugeridasSet = useMemo(() => new Set(sugestoes.map((s) => s.disciplina.codigo)), [sugestoes]);
  const concluidasOuCursando = useMemo(() => {
    const set = new Set<string>();
    for (const [cod, st] of Object.entries(status)) {
      if (st === "aprovada" || st === "cursando") set.add(cod);
    }
    return set;
  }, [status]);

  const colunas = useMemo(() => {
    const mapa = new Map<number, Disciplina[]>();
    for (const d of obrigatorias) {
      const p = periodoDisciplina(d, turnoCurso);
      const lista = mapa.get(p) ?? [];
      lista.push(d);
      mapa.set(p, lista);
    }
    return [...mapa.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([p, ds]) => ({
        periodo: p,
        faixa: faixaTrilha(p, turnoCurso),
        horas: ds.reduce((acc, d) => acc + (d.cargaHoraria ?? 0), 0),
        disciplinas: ds,
      }));
  }, [obrigatorias, turnoCurso]);

  const ligacoes = useMemo(() => listarLigacoesTrilha(obrigatorias, turnoCurso), [obrigatorias, turnoCurso]);

  // Alvos elegíveis para a animação automática (disciplinas do 2º período em diante com pré-requisitos aconselhados)
  const alvosAnimacao = useMemo(() => {
    const comBase = obrigatorias.filter((d) => periodoDisciplina(d, turnoCurso) >= 2 && (BASE_ACONSELHADA[d.codigo]?.length ?? 0) > 0);
    const priorizados = comBase.filter((d) => sugeridasSet.has(d.codigo) || periodoDisciplina(d, turnoCurso) >= periodoAtual);
    return (priorizados.length > 0 ? priorizados : comBase).map((d) => d.codigo);
  }, [obrigatorias, turnoCurso, sugeridasSet, periodoAtual]);

  useEffect(() => {
    if (!animando || alvosAnimacao.length === 0) return;
    let idx = 0;
    const focar = (cod: string | null) => {
      setAtivo(cod);
      if (!cod || !scrollRef.current) return;
      const el = cardRefs.current.get(cod);
      if (!el) return;
      const box = scrollRef.current;
      const alvoX = el.offsetLeft - box.clientWidth / 2 + el.clientWidth / 2;
      box.scrollTo({ left: Math.max(0, alvoX), behavior: "smooth" });
    };
    focar(alvosAnimacao[0] ?? null);
    const id = window.setInterval(() => {
      idx = (idx + 1) % alvosAnimacao.length;
      focar(alvosAnimacao[idx] ?? null);
    }, 2200);
    return () => window.clearInterval(id);
  }, [animando, alvosAnimacao]);

  useLayoutEffect(() => {
    const medir = () => {
      const root = containerRef.current;
      if (!root) return;
      const rr = root.getBoundingClientRect();
      const novas: LinhaSvg[] = [];
      for (const l of ligacoes) {
        const elDe = cardRefs.current.get(l.de);
        const elPara = cardRefs.current.get(l.para);
        if (!elDe || !elPara) continue;
        const r1 = elDe.getBoundingClientRect();
        const r2 = elPara.getBoundingClientRect();
        const x1 = r1.right - rr.left;
        const y1 = r1.top + r1.height / 2 - rr.top;
        const x2 = r2.left - rr.left;
        const y2 = r2.top + r2.height / 2 - rr.top;
        const dx = Math.max(26, Math.abs(x2 - x1) * 0.45);
        novas.push({
          id: `${l.de}-${l.para}`,
          d: `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`,
          de: l.de,
          para: l.para,
          tipo: l.tipo,
        });
      }
      setDim({ w: root.scrollWidth, h: root.scrollHeight });
      setLinhas(novas);
    };
    medir();
    const ro = new ResizeObserver(medir);
    if (containerRef.current) ro.observe(containerRef.current);
    window.addEventListener("resize", medir);
    return () => { ro.disconnect(); window.removeEventListener("resize", medir); };
  }, [ligacoes, colunas]);

  const basesDoAtivo = useMemo(() => new Set(ligacoes.filter((l) => l.para === ativo).map((l) => l.de)), [ligacoes, ativo]);
  const liberadasDoAtivo = useMemo(() => new Set(ligacoes.filter((l) => l.de === ativo).map((l) => l.para)), [ligacoes, ativo]);
  const discAtiva = ativo ? porCodigo.get(ativo) : null;
  const faixaLabel = { comum: "Núcleo comum (BICT)", tecnologico: "Subnúcleo tecnológico Computação", especifico: "Núcleo específico (2º ciclo)" };

  return (
    <div className="mb-6 min-w-0 rounded-xl border bg-background p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-primary">Trilha visual · Engenharia da Computação (UFMA)</p>
          <h3 className="mt-1 font-display text-lg font-semibold">Fluxo de disciplinas cursadas, a cursar e recomendações</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Clique no cartão para alternar a situação (A cursar → Aprovada → Cursando → Reprovada). Passe o mouse ou anime para ver a base aconselhada do 2º período em diante.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" size="sm" variant={animando ? "default" : "outline"} onClick={() => setAnimando((a) => !a)} className="gap-1.5">
            {animando ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
            {animando ? "Parar animação" : "Animar pré-requisitos (2º+)"}
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={onMarcarAnteriores}>Marcar períodos anteriores</Button>
          <Button type="button" size="sm" variant="ghost" onClick={onLimparTudo}>Limpar tudo</Button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 border-y py-2.5 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-trilha-cursada" /> Aprovada</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm border border-trilha-cursando bg-trilha-cursando/20" /> Cursando</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm border border-trilha-sugerida bg-trilha-sugerida/15" /> Sugerida</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm border border-destructive bg-destructive/15" /> Reprovada</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm border bg-card" /> A cursar</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-4 bg-trilha-sugerida" /> Base aconselhada (PPC)</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-4 border-t-2 border-dashed border-primary" /> Sugestão complementar</span>
        <label className="ml-auto inline-flex cursor-pointer items-center gap-1.5 font-medium text-foreground">
          <input type="checkbox" checked={mostrarTodas} onChange={(e) => setMostrarTodas(e.target.checked)} className="accent-primary" />
          Mostrar todas as ligações
        </label>
      </div>

      {discAtiva && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-trilha-sugerida/35 bg-trilha-sugerida/10 px-3 py-2 text-xs animate-rise">
          <Sparkles className="size-3.5 shrink-0 text-trilha-sugerida" />
          <span className="font-semibold text-foreground">{discAtiva.nome} ({periodoDisciplina(discAtiva, turnoCurso)}º período):</span>
          {basesDoAtivo.size > 0 ? (
            <span>Base aconselhada: <strong>{[...basesDoAtivo].map((c) => porCodigo.get(c)?.nome ?? c).join(", ")}</strong></span>
          ) : (
            <span>Sem base aconselhada cadastrada</span>
          )}
          {liberadasDoAtivo.size > 0 && (
            <span className="text-muted-foreground">· Libera {liberadasDoAtivo.size} {liberadasDoAtivo.size === 1 ? "disciplina" : "disciplinas"} adiante</span>
          )}
        </div>
      )}

      <div ref={scrollRef} className="mt-4 w-full overflow-x-auto pb-3">
        <div ref={containerRef} className="relative flex w-max gap-4 pr-2">
          {dim.w > 0 && (
            <svg width={dim.w} height={dim.h} className="pointer-events-none absolute inset-0 z-10 overflow-visible" aria-hidden="true">
              {linhas.map((l) => {
                const ehEntrada = ativo === l.para;
                const ehSaida = ativo === l.de;
                const emFoco = ehEntrada || ehSaida;
                if (!emFoco && !mostrarTodas) return null;
                const cor = ehEntrada ? "var(--trilha-sugerida)" : ehSaida ? "var(--trilha-cursada)" : "var(--border)";
                return (
                  <g key={l.id}>
                    <path
                      d={l.d}
                      fill="none"
                      stroke={cor}
                      strokeWidth={emFoco ? 2.4 : 1.15}
                      strokeOpacity={emFoco ? 0.95 : ativo ? 0.14 : 0.45}
                      strokeDasharray={l.tipo === "complementar" ? "5 4" : emFoco ? "8 6" : undefined}
                      className={emFoco ? "animate-trilha-flow" : undefined}
                    />
                    {ehEntrada && (
                      <circle r="3.5" fill="var(--trilha-sugerida)">
                        <animateMotion dur="1.35s" repeatCount="indefinite" path={l.d} />
                      </circle>
                    )}
                  </g>
                );
              })}
            </svg>
          )}

          {colunas.map((col, idx) => {
            const mostraFaixa = idx === 0 || colunas[idx - 1]?.faixa !== col.faixa;
            return (
              <div key={col.periodo} className="relative z-20 flex w-[184px] shrink-0 flex-col">
                <div className="mb-1.5 h-5">
                  {mostraFaixa && (
                    <span className="block truncate border-b border-primary/30 pb-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-primary">
                      {faixaLabel[col.faixa]}
                    </span>
                  )}
                </div>
                <div className={`mb-2 flex items-center justify-between rounded-md px-2.5 py-1.5 text-xs font-semibold ${col.periodo === periodoAtual ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"}`}>
                  <span>{col.periodo}º período</span>
                  <span className="font-mono text-[11px] opacity-80">{col.horas} h</span>
                </div>
                <div className="space-y-2">
                  {col.disciplinas.map((d) => {
                    const st = status[d.codigo] ?? "pendente";
                    const sugerida = st === "pendente" && sugeridasSet.has(d.codigo);
                    const semBase = st === "pendente" && !sugerida && faltaBaseAconselhada(d.codigo, concluidasOuCursando);
                    const ehAtivo = ativo === d.codigo;
                    const ehBase = basesDoAtivo.has(d.codigo);
                    const ehLiberada = liberadasDoAtivo.has(d.codigo);
                    const esmaecido = ativo !== null && !ehAtivo && !ehBase && !ehLiberada;

                    const estiloBase =
                      st === "aprovada" ? "border-trilha-cursada bg-trilha-cursada text-trilha-cursada-foreground"
                        : st === "cursando" ? "border-trilha-cursando bg-card text-foreground shadow-[inset_0_0_0_999px_color-mix(in_oklab,var(--trilha-cursando)_14%,transparent)]"
                        : st === "reprovada" ? "border-destructive bg-card text-foreground shadow-[inset_0_0_0_999px_color-mix(in_oklab,var(--destructive)_12%,transparent)]"
                        : sugerida ? "border-trilha-sugerida bg-card text-foreground shadow-[inset_0_0_0_999px_color-mix(in_oklab,var(--trilha-sugerida)_11%,transparent)]"
                        : "border-border bg-card text-foreground hover:border-primary/50";

                    const rotulo =
                      st === "aprovada" ? "Aprovada"
                        : st === "cursando" ? "Cursando"
                        : st === "reprovada" ? "Reprovada"
                        : sugerida ? "Sugerida"
                        : semBase ? "Falta base"
                        : "A cursar";

                    return (
                      <button
                        key={d.codigo}
                        ref={(el) => { if (el) cardRefs.current.set(d.codigo, el); else cardRefs.current.delete(d.codigo); }}
                        type="button"
                        onMouseEnter={() => { if (!animando && periodoDisciplina(d, turnoCurso) >= 2) setAtivo(d.codigo); }}
                        onMouseLeave={() => { if (!animando) setAtivo(null); }}
                        onFocus={() => { if (!animando && periodoDisciplina(d, turnoCurso) >= 2) setAtivo(d.codigo); }}
                        onClick={() => onAlterarStatus(d.codigo, CICLO_STATUS[st])}
                        className={`w-full rounded-lg border p-2.5 text-left transition ${estiloBase} ${ehBase ? "ring-2 ring-trilha-sugerida animate-trilha-pulse" : ehAtivo ? "ring-2 ring-primary" : ehLiberada ? "ring-1 ring-trilha-cursada" : ""} ${esmaecido ? "opacity-40" : "opacity-100"}`}
                      >
                        <div className="flex items-center justify-between gap-1 font-mono text-[10px] opacity-80">
                          <span>{d.codigo}</span>
                          <span>{d.cargaHoraria}h</span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-xs font-semibold leading-snug">{d.nome}</p>
                        <div className="mt-2 flex items-center justify-between gap-1 text-[10px] opacity-85">
                          <span>{rotulo}</span>
                          {ehBase && <span className="font-mono font-semibold text-trilha-sugerida">Base</span>}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {sugestoes.length > 0 && (
        <div className="mt-4 rounded-lg border bg-card p-3.5">
          <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-trilha-sugerida">
            Sugestão para o {periodoAtual}º período · {sugestoes.reduce((a, s) => a + (s.disciplina.cargaHoraria ?? 0), 0)} h
          </p>
          <ol className="mt-2.5 grid gap-2 sm:grid-cols-2">
            {sugestoes.slice(0, 6).map((s, i) => {
              const libera = contarLiberadas(s.disciplina.codigo, ligacoes);
              return (
                <li key={s.disciplina.codigo} className="flex items-start gap-2.5 rounded-md border bg-background p-2.5 text-xs">
                  <span className="grid size-5 shrink-0 place-items-center rounded-full bg-trilha-sugerida font-mono text-[10px] font-bold text-primary-foreground">{i + 1}</span>
                  <div className="min-w-0">
                    <p className="font-semibold text-foreground">{s.disciplina.nome}</p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {s.disciplina.codigo} · {s.disciplina.cargaHoraria}h · {s.motivo}
                      {libera > 0 ? ` · Libera ${libera} adiante` : ""}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      )}

      {optativas.length > 0 && (
        <div className="mt-4 border-t pt-4">
          <p className="text-sm font-semibold">Optativas · escolha 3 (180 h)</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Ofertas cadastradas no PPC de Computação. Clique para marcar a situação.</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 md:grid-cols-3">
            {optativas.map((d) => {
              const st = status[d.codigo] ?? "pendente";
              const semBase = st === "pendente" && faltaBaseAconselhada(d.codigo, concluidasOuCursando);
              const estilo =
                st === "aprovada" ? "border-trilha-cursada bg-trilha-cursada text-trilha-cursada-foreground"
                  : st === "cursando" ? "border-trilha-cursando bg-trilha-cursando/15"
                  : st === "reprovada" ? "border-destructive bg-destructive/15"
                  : "bg-card hover:border-primary/50";
              return (
                <button key={d.codigo} type="button" onClick={() => onAlterarStatus(d.codigo, CICLO_STATUS[st])}
                  className={`rounded-lg border p-2.5 text-left transition ${estilo}`}>
                  <div className="flex justify-between font-mono text-[10px] opacity-75">
                    <span>{d.codigo}</span>
                    <span>{d.cargaHoraria}h</span>
                  </div>
                  <p className="mt-1 text-xs font-medium leading-snug">{d.nome}</p>
                  <p className="mt-1.5 text-[10px] opacity-75">{st === "aprovada" ? "Aprovada" : st === "cursando" ? "Cursando" : st === "reprovada" ? "Reprovada" : semBase ? "Falta base" : "A cursar"}</p>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}