/** Hook que indica se a tela é de celular (largura abaixo de 768 px). */
import * as React from "react";

// Largura, em pixels, a partir da qual a tela deixa de ser considerada de celular.
const MOBILE_BREAKPOINT = 768;

/** Retorna true em telas estreitas e acompanha mudanças de tamanho da janela. */
export function useIsMobile() {
  // undefined até a primeira medição no navegador (no servidor não há janela).
  const [isMobile, setIsMobile] = React.useState<boolean | undefined>(undefined);

  React.useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`);
    const onChange = () => {
      setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
    };
    mql.addEventListener("change", onChange);
    setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
    // Remove o ouvinte quando o componente sai da tela.
    return () => mql.removeEventListener("change", onChange);
  }, []);

  return !!isMobile;
}
