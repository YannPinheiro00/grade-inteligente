/**
 * Captura de erros do servidor.
 *
 * Guarda o último erro original fora do fluxo normal, para que server.ts recupere a pilha de
 * chamadas quando o h3 já transformou a exceção numa resposta 500 genérica. Arquivo da base do
 * Lovable: só os comentários foram traduzidos.
 */

// Último erro registrado e o momento do registro.
let lastCapturedError: { error: unknown; at: number } | undefined;
// Tempo (ms) em que o erro registrado ainda é considerado recente.
const TTL_MS = 5_000;

/** Registra um erro como o mais recente. */
function record(error: unknown) {
  lastCapturedError = { error, at: Date.now() };
}

// O HTTPError do h3 vira {"status":500,"unhandled":true,"message":"HTTPError"} ao ser
// serializado, sem pilha nem causa; um console.error(error) comum chegaria ao log sem os
// detalhes. Por isso, argumentos do tipo Error são expandidos num texto que mantém a mensagem,
// a pilha e toda a cadeia de causas.
const CAUSE_DEPTH_LIMIT = 5;
const DESCRIPTION_LENGTH_LIMIT = 8_000;

/** Descreve um erro em texto: mensagem, pilha, status HTTP e as causas encadeadas. */
export function describeError(error: unknown): string {
  const parts: string[] = [];
  let current: unknown = error;
  for (let depth = 0; depth < CAUSE_DEPTH_LIMIT && current != null; depth++) {
    if (!(current instanceof Error)) {
      parts.push(typeof current === "string" ? current : safeStringify(current));
      break;
    }
    const label = depth === 0 ? "" : "caused by: ";
    const status = describeStatus(current);
    parts.push(`${label}${current.stack ?? `${current.name}: ${current.message}`}${status}`);
    current = current.cause;
  }
  return parts.join("\n").slice(0, DESCRIPTION_LENGTH_LIMIT);
}

/** Texto do status HTTP do erro, se houver (ex.: " (status 404)"). */
function describeStatus(error: Error): string {
  const { status, statusCode } = error as { status?: unknown; statusCode?: unknown };
  const value = status ?? statusCode;
  return typeof value === "number" ? ` (status ${value})` : "";
}

/** Converte qualquer valor em texto sem lançar exceção (ex.: objetos circulares). */
function safeStringify(value: unknown): string {
  try {
    return JSON.stringify(value) ?? String(value);
  } catch {
    return String(value);
  }
}

/** Diz se o valor é um Error. */
function isErrorLike(value: unknown): value is Error {
  return value instanceof Error;
}

// Envolve o console.error para que erros registrados por qualquer camada (inclusive o log
// interno do h3, que este arquivo não alcança diretamente) fiquem guardados para
// consumeLastCapturedError e sejam expandidos antes de virar texto.
const originalConsoleError = console.error.bind(console);
console.error = (...args: unknown[]) => {
  const expanded = args.map((arg) => {
    if (!isErrorLike(arg)) return arg;
    record(arg);
    return describeError(arg);
  });
  originalConsoleError(...expanded);
};

// Onde houver eventos globais, registra também erros e promessas rejeitadas sem tratamento.
if (typeof globalThis.addEventListener === "function") {
  globalThis.addEventListener("error", (event) => record((event as ErrorEvent).error ?? event));
  globalThis.addEventListener("unhandledrejection", (event) =>
    record((event as PromiseRejectionEvent).reason),
  );
}

/** Devolve e apaga o último erro registrado, se ainda for recente (até TTL_MS). */
export function consumeLastCapturedError(): unknown {
  if (!lastCapturedError) return undefined;
  if (Date.now() - lastCapturedError.at > TTL_MS) {
    lastCapturedError = undefined;
    return undefined;
  }
  const { error } = lastCapturedError;
  lastCapturedError = undefined;
  return error;
}
