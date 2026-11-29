/**
 * Preparação dos testes (Vitest + jsdom): carrega os verificadores do Testing Library e cria
 * versões vazias de funções do navegador que o jsdom não implementa.
 */
import "@testing-library/jest-dom/vitest";

// A página rola até a sugestão; no jsdom, rolar não faz nada.
Object.defineProperty(window, "scrollTo", {
  writable: true,
  value: () => {},
});

// Consultas de mídia (largura da tela) sempre respondem "não corresponde".
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => {},
  }),
});
