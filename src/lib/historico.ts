import type { Disciplina } from "./grade";

/** Texto extraído de um arquivo anexado pelo usuário. */
export interface TextoExtraido {
  texto: string;
  paginas: number;
}

/** Minúsculas, sem acentos e sem pontuação: serve para comparar nomes de disciplinas. */
export function normalizar(v: string): string {
  return v
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/**
 * Lê o conteúdo de um arquivo anexado. PDF usa pdfjs (carregado só aqui, no navegador);
 * texto e CSV são lidos direto. Imagens não têm OCR, então avisamos em vez de fingir que lemos.
 */
export async function extrairTexto(file: File): Promise<TextoExtraido> {
  const nome = file.name.toLowerCase();
  if (nome.endsWith(".txt") || nome.endsWith(".csv") || file.type.startsWith("text/")) {
    return { texto: await file.text(), paginas: 1 };
  }
  if (file.type === "application/pdf" || nome.endsWith(".pdf")) {
    const pdfjs = await import("pdfjs-dist");
    const workerUrl = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
    pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
    const data = new Uint8Array(await file.arrayBuffer());
    const doc = await pdfjs.getDocument({ data }).promise;
    const partes: string[] = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const pagina = await doc.getPage(i);
      const conteudo = await pagina.getTextContent();
      partes.push(conteudo.items.map((it) => ("str" in it ? it.str : "")).join(" "));
    }
    return { texto: partes.join("\n"), paginas: doc.numPages };
  }
  throw new Error("Não dá para ler este tipo de arquivo. Envie um PDF ou um arquivo de texto.");
}

export type SituacaoHistorico = "aprovada" | "reprovada" | "cursando";

export interface ItemHistorico {
  codigo: string;
  situacao: SituacaoHistorico;
  /** Falso quando o arquivo cita a disciplina mas não deu para ler a situação. */
  situacaoLida: boolean;
}

/** Junta palavras hifenizadas na quebra de linha ("Inte-\ngral" → "Integral"). */
function desfazerHifenizacao(texto: string): string {
  return texto.replace(/(\p{L})-\s*\n\s*(\p{L})/gu, "$1$2");
}

const PADROES_SITUACAO: { situacao: SituacaoHistorico | "ignorar"; re: RegExp }[] = [
  { situacao: "reprovada", re: /\b(reprov\w*|rep|rpf|rpn|rf|rmf)\b/ },
  { situacao: "cursando", re: /\b(matriculad\w*|cursando|em curso|mat)\b/ },
  { situacao: "ignorar", re: /\b(trancad\w*|tranc|cancelad\w*|desistencia)\b/ },
  {
    situacao: "aprovada",
    re: /\b(aprov\w*|apr|cumpriu|cump|dispensad\w*|disp|aproveitamento|incorporad\w*|equivalencia)\b/,
  },
];

/**
 * Cruza o texto do histórico com o catálogo pelo nome inteiro da disciplina (o nome mais longo primeiro,
 * para "Banco de Dados II" não marcar também "Banco de Dados") e tenta ler a situação no trecho
 * logo depois do nome. Não decide equivalências entre PPCs.
 */
export function lerHistorico(texto: string, disciplinas: Disciplina[]): ItemHistorico[] {
  let t = ` ${normalizar(desfazerHifenizacao(texto))} `;
  if (!t.trim()) return [];
  const porNome = [...disciplinas].sort(
    (a, b) => normalizar(b.nome).length - normalizar(a.nome).length,
  );
  const achados: { codigo: string; inicio: number; fim: number }[] = [];
  for (const d of porNome) {
    const alvo = ` ${normalizar(d.nome)} `;
    let pos = t.indexOf(alvo);
    while (pos >= 0) {
      achados.push({ codigo: d.codigo, inicio: pos, fim: pos + alvo.length - 1 });
      // Apaga o trecho casado para que nomes contidos nele não casem de novo.
      t = t.slice(0, pos + 1) + "#".repeat(alvo.length - 2) + t.slice(pos + alvo.length - 1);
      pos = t.indexOf(alvo, pos + 1);
    }
  }
  achados.sort((a, b) => a.inicio - b.inicio);
  const original = ` ${normalizar(desfazerHifenizacao(texto))} `;
  const situacoes = new Map<string, Set<SituacaoHistorico>>();
  const vistos = new Set<string>();
  achados.forEach((a, i) => {
    vistos.add(a.codigo);
    const fimTrecho = Math.min(achados[i + 1]?.inicio ?? original.length, a.fim + 160);
    const trecho = ` ${original.slice(a.fim, fimTrecho)} `;
    const achado = PADROES_SITUACAO.find((p) => p.re.test(trecho));
    if (!achado || achado.situacao === "ignorar") return;
    const set = situacoes.get(a.codigo) ?? new Set<SituacaoHistorico>();
    set.add(achado.situacao);
    situacoes.set(a.codigo, set);
  });
  return disciplinas
    .filter((d) => vistos.has(d.codigo))
    .map((d) => {
      const s = situacoes.get(d.codigo);
      // Mais de um registro (ex.: reprovou e depois passou): aprovação vence, depois matrícula atual.
      const situacao: SituacaoHistorico = s?.has("aprovada")
        ? "aprovada"
        : s?.has("cursando")
          ? "cursando"
          : s?.has("reprovada")
            ? "reprovada"
            : "aprovada";
      return { codigo: d.codigo, situacao, situacaoLida: !!s };
    });
}

/** Códigos das disciplinas citadas no arquivo (compatível com a versão anterior). */
export function casarHistorico(texto: string, disciplinas: Disciplina[]): string[] {
  return lerHistorico(texto, disciplinas).map((i) => i.codigo);
}
