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

/**
 * Cruza o texto do histórico com o catálogo: devolve os códigos cuja disciplina aparece no arquivo.
 * Só confirma presença do nome — não decide aprovação, reprovação nem equivalência.
 */
export function casarHistorico(texto: string, disciplinas: Disciplina[]): string[] {
  const t = normalizar(texto);
  if (!t) return [];
  return disciplinas.filter((d) => t.includes(normalizar(d.nome))).map((d) => d.codigo);
}
