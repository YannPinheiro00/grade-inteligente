#!/usr/bin/env bash
# Prepara a comparação da versão em React: 5da1103 (antes) × 83b78ff (depois da unificação de funções repetidas).
# Rode na raiz do repositório: bash docs/equivalencia/react/preparar.sh
set -euo pipefail
PASTA="$(cd "$(dirname "$0")" && pwd)"
TMP="${TMPDIR:-/tmp}/equivalencia-react"
mkdir -p "$TMP"
for c in 5da1103 83b78ff; do
  # Código-fonte de cada versão, numa pasta à parte (worktree), para rodar o site e os testes.
  [ -d "$TMP/$c" ] || git worktree add -f "$TMP/$c" "$c"
  # Módulo único com o motor de cada versão, para comparar as funções no Node.
  printf 'export * as g from "./src/lib/grade";\nexport * as tf from "./src/lib/trilha-formativa";\nexport * as ba from "./src/lib/bases-aconselhadas";\nexport * as te from "./src/lib/trilhas-especializacao";\n' > "$TMP/$c/entrada-equivalencia.ts"
  npx --yes esbuild "$TMP/$c/entrada-equivalencia.ts" --bundle --format=esm --platform=node --outfile="$PASTA/v-$c.mjs" --log-level=warning
done
echo "Pronto. Versões em $TMP/5da1103 e $TMP/83b78ff; módulos do motor em $PASTA."
