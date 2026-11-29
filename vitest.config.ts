/** Configuração dos testes automáticos (Vitest). */
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  // Suporte a JSX/React nos testes.
  plugins: [react()],
  test: {
    // Navegador simulado, para testar componentes.
    environment: "jsdom",
    globals: true,
    // Preparação comum a todos os testes.
    setupFiles: ["./src/test/setup.ts"],
    // Arquivos de teste: *.test.ts(x) ou *.spec.ts(x) dentro de src.
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
  },
  resolve: {
    // "@/…" aponta para src, como no restante do projeto.
    alias: { "@": path.resolve(__dirname, "./src") },
  },
});
