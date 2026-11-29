/**
 * Peças básicas da interface do planejamento: passos numerados, botões de escolha, seletores de
 * situação, dificuldade e oferta de turma.
 */
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import type { StatusDisciplina } from "@/components/TrilhaFormativa";
import { ROTULO_NIVEL } from "@/lib/dificuldade";
import {
  avaliarDificuldade,
  type AjusteDificuldade,
  type Dificuldade,
  type Disciplina,
  type OfertaTurno,
  type Sugestao,
  type Turno,
} from "@/lib/grade";

/** Cartão de um passo do formulário, com número e título. */
export function Step({
  n,
  title,
  children,
}: {
  n: number | string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="min-w-0 rounded-xl border bg-card p-4 shadow-card sm:p-6">
      <div className="mb-4 flex items-center gap-3">
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary font-mono text-xs text-primary-foreground">
          {n}
        </span>
        <h2 className="font-display text-xl font-semibold">{title}</h2>
      </div>
      {children}
    </section>
  );
}

/** Botão de escolha que fica destacado quando selecionado (ex.: turno, engenharia). */
export function Chip({
  active,
  onClick,
  children,
  disabled = false,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
  disabled?: boolean;
}) {
  return (
    <Button
      variant="outline"
      type="button"
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={`h-auto flex-col items-start justify-start gap-0.5 whitespace-normal rounded-lg border px-4 py-2.5 text-left text-sm transition ${active ? "border-primary bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground" : "bg-background hover:border-primary/50"}`}
    >
      {children}
    </Button>
  );
}

/** Texto mostrado para cada situação da disciplina. */
export const STATUS_LABEL: Record<StatusDisciplina, string> = {
  pendente: "A cursar",
  aprovada: "Aprovada",
  cursando: "Cursando",
  reprovada: "Reprovada",
  indeterminada: "A confirmar",
};

/** Opções dos seletores. "Reprovada" não aparece: é mostrada como "a cursar". */
export const STATUS_ORDEM: StatusDisciplina[] = [
  "pendente",
  "aprovada",
  "cursando",
  "indeterminada",
];

/** Lista suspensa para mudar a situação de uma disciplina (a cursar, cursando, aprovada…). */
export function SeletorStatus({
  valor,
  onChange,
  rotulo,
  className = "",
}: {
  valor: StatusDisciplina;
  onChange: (s: StatusDisciplina) => void;
  rotulo: string;
  className?: string;
}) {
  return (
    <select
      aria-label={rotulo}
      value={valor === "reprovada" ? "pendente" : valor}
      onChange={(e) => onChange(e.target.value as StatusDisciplina)}
      className={`w-full rounded-md border bg-background px-2 py-2 text-xs text-foreground ${className}`}
    >
      {STATUS_ORDEM.map((s) => (
        <option key={s} value={s}>
          {STATUS_LABEL[s]}
        </option>
      ))}
    </select>
  );
}

/** Ajuste da dificuldade: a classificação do app ou o nível (leve, moderada, pesada) que o aluno escolher. */
export function SeletorDificuldade({
  disciplina,
  ajustes,
  onChange,
  className = "",
}: {
  disciplina: Disciplina;
  ajustes: Record<string, AjusteDificuldade>;
  onChange: (codigo: string, ajuste: AjusteDificuldade | null) => void;
  className?: string;
}) {
  const auto = avaliarDificuldade(disciplina);
  const valor = ajustes[disciplina.codigo] ?? "auto";
  return (
    <select
      aria-label={`Dificuldade de ${disciplina.nome}`}
      value={valor}
      onChange={(e) =>
        onChange(
          disciplina.codigo,
          e.target.value === "auto" ? null : (e.target.value as AjusteDificuldade),
        )
      }
      className={`w-full rounded-md border bg-background px-2 py-2 text-xs text-foreground ${className}`}
    >
      <option value="auto">
        Dificuldade: {ROTULO_NIVEL[auto.nivel].toLowerCase()} (classificação do app)
      </option>
      <option value="leve">Leve para mim</option>
      <option value="moderada">Moderada para mim</option>
      <option value="pesada">Pesada para mim</option>
    </select>
  );
}

/** Selo de dificuldade: aparece para moderada e pesada (leve não leva selo). */
export function SeloDificuldade({ dificuldade }: { dificuldade: Dificuldade }) {
  if (dificuldade.nivel === "leve") return null;
  const pesada = dificuldade.nivel === "pesada";
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
        pesada
          ? "border-foreground/70 bg-foreground text-background"
          : "border-foreground/30 bg-muted text-foreground"
      }`}
      title={dificuldade.motivos.join("; ")}
    >
      <span aria-hidden="true" className="tracking-[-0.1em]">
        {pesada ? "●●●" : "●●○"}
      </span>
      {ROTULO_NIVEL[dificuldade.nivel]}
    </span>
  );
}

// Turno por extenso, para frases como "turma da manhã".
const TURNO_DA: Record<Turno, string> = { manha: "da manhã", tarde: "da tarde", noite: "da noite" };

/**
 * Lista suspensa para o aluno informar se há turma da disciplina no horário em que pode estudar.
 * A oferta real só se conhece na matrícula, então a resposta é dele: "tem turma" confirma o turno
 * sugerido; "sem turma" vale para todos os turnos livres e a recomendação é refeita com outra.
 */
export function SeletorOferta({
  sugestao,
  turnosLivres,
  onChange,
  className = "",
}: {
  sugestao: Sugestao;
  /** Turnos em que o aluno disse que pode estudar. */
  turnosLivres: Turno[];
  onChange: (codigo: string, turno: Turno, valor: OfertaTurno | null) => void;
  className?: string;
}) {
  const { disciplina: d, turno, oferta } = sugestao;
  const livres = turnosLivres.length ? turnosLivres : [turno];
  const escolher = (v: string) => {
    if (v === "disponivel") onChange(d.codigo, turno, "disponivel");
    else if (v === "indisponivel") livres.forEach((t) => onChange(d.codigo, t, "indisponivel"));
  };
  return (
    <label className={`block ${className}`}>
      <span className="sr-only">Há turma de {d.nome} no seu horário?</span>
      <select
        value={oferta === "disponivel" ? "disponivel" : ""}
        onChange={(e) => escolher(e.target.value)}
        className={`w-full rounded-md border px-2 py-1.5 text-xs text-foreground ${
          oferta === "disponivel" ? "border-success/50 bg-success/10" : "bg-background"
        }`}
      >
        <option value="" disabled>
          Há turma no seu horário? Escolha uma opção
        </option>
        <option value="disponivel">Tem turma no meu horário ✓</option>
        <option value="indisponivel">Sem turma no meu horário: recomendar outra</option>
      </select>
    </label>
  );
}

/** Disciplinas que o aluno marcou como sem turma, com opção de voltar a considerá-las. */
export function OfertasIndisponiveis({
  oferta,
  disciplinas,
  onChange,
  onLimpar,
}: {
  oferta: Record<string, Partial<Record<Turno, OfertaTurno>>>;
  disciplinas: Disciplina[];
  onChange: (codigo: string, turno: Turno, valor: OfertaTurno | null) => void;
  onLimpar: () => void;
}) {
  const nomes = new Map(disciplinas.map((d) => [d.codigo, d.nome]));
  const marcadas = Object.entries(oferta).flatMap(([codigo, porTurno]) =>
    (Object.entries(porTurno) as [Turno, OfertaTurno][])
      .filter(([, o]) => o === "indisponivel")
      .map(([turno]) => ({ codigo, turno })),
  );
  if (!marcadas.length) return null;
  return (
    <div className="mt-3 rounded-md border border-dashed p-2.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-medium">
          Marcadas sem turma ({marcadas.length}): a recomendação foi refeita sem elas
        </p>
        <button
          type="button"
          onClick={onLimpar}
          className="text-muted-foreground underline underline-offset-2 hover:text-foreground"
        >
          Limpar marcações de oferta
        </button>
      </div>
      <ul className="mt-1.5 flex flex-wrap gap-1.5">
        {marcadas.map(({ codigo, turno }) => (
          <li
            key={`${codigo}-${turno}`}
            className="flex items-center gap-1.5 rounded-full border bg-muted/50 py-0.5 pl-2.5 pr-1"
          >
            <span>
              {nomes.get(codigo) ?? codigo} · {TURNO_DA[turno].replace(/^da /, "")}
            </span>
            <button
              type="button"
              onClick={() => onChange(codigo, turno, null)}
              aria-label={`Voltar a considerar ${nomes.get(codigo) ?? codigo} no turno ${TURNO_DA[turno]}`}
              className="rounded-full px-1.5 py-0.5 text-muted-foreground hover:bg-background hover:text-foreground"
            >
              Desfazer
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
