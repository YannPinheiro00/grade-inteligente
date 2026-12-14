#!/usr/bin/env bash
# Extrai do histórico as versões do index.html comparadas e gera as duas versões de controle.
# Rode na raiz do repositório: bash docs/equivalencia/html/preparar.sh
set -euo pipefail
PASTA="$(cd "$(dirname "$0")" && pwd)"
for c in 00583b8 d3bcbb6 74534e6; do
  mkdir -p "$PASTA/versoes/$c"
  git show "$c:site/public/index.html" > "$PASTA/versoes/$c/index.html"
done
node "$PASTA/gerar-controles.mjs" "$PASTA/versoes"
