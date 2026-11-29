/**
 * Envio de erros da interface para o painel do Lovable (telemetria do editor).
 * Arquivo da base do Lovable: só os comentários foram traduzidos.
 */

/** Como o erro foi capturado, se foi tratado e sua gravidade. */
type LovableErrorOptions = {
  mechanism?: "manual" | "onerror" | "unhandledrejection" | "react_error_boundary";
  handled?: boolean;
  severity?: "error" | "warning" | "info";
};

/** Funções que o script do Lovable injeta na página (podem não existir fora do editor). */
type LovableEvents = {
  track?: (event: string, properties?: Record<string, unknown>) => string | null;
  captureException?: (
    error: unknown,
    context?: Record<string, unknown>,
    options?: LovableErrorOptions,
  ) => void;
};

// Declara as propriedades que o Lovable acrescenta ao objeto window.
declare global {
  interface Window {
    __lovableEvents?: LovableEvents;
    __lovableReportRuntimeError?: (payload: {
      message: string;
      stack?: string;
      filename?: string;
    }) => void;
  }
}

/** Relata ao Lovable um erro capturado pela barreira de erros do React; não faz nada no servidor. */
export function reportLovableError(error: unknown, context: Record<string, unknown> = {}) {
  if (typeof window === "undefined") return;
  window.__lovableEvents?.captureException?.(
    error,
    {
      source: "react_error_boundary",
      route: window.location.pathname,
      ...context,
    },
    {
      mechanism: "react_error_boundary",
      handled: false,
      severity: "error",
    },
  );
  // Em produção, o React não repassa a window.onerror os erros capturados pela barreira, e a
  // telemetria do editor não os veria. Por isso, eles são enviados ao gancho de relatório do
  // lovable.js, que só existe na pré-visualização do editor.
  const stack = error instanceof Error ? error.stack : undefined;
  window.__lovableReportRuntimeError?.({
    message: describeThrown(error),
    ...(stack !== undefined && { stack }),
    filename: window.location.pathname,
  });
}

// Tamanho máximo do texto gerado a partir de um objeto lançado.
const MAX_SERIALIZED_LENGTH = 2000;

// Loaders e funções do servidor lançam Responses e objetos simples (ex.: um erro do Supabase
// `{ message, code, details }`), que String() reduziria a "[object ...]". Esta função extrai
// um texto útil de qualquer valor lançado.
function describeThrown(error: unknown): string {
  if (error instanceof Response) {
    return `Response ${error.status}${error.url ? ` at ${error.url}` : ""}`;
  }
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  const { message } = (error ?? {}) as { message?: unknown };
  if (typeof message === "string" && message.length > 0) return message;
  try {
    return JSON.stringify(error)?.slice(0, MAX_SERIALIZED_LENGTH) ?? String(error);
  } catch {
    return String(error);
  }
}
