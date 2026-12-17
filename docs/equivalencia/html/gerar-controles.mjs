// Gera as duas versões de controle a partir da primeira versão do HTML (00583b8), trocando só as linhas
// das mudanças intencionais de regra pelas da main (d3bcbb6):
//   - so-textos: nomes dos níveis e motivos "pesada" → "difícil" (commit 9e45fad);
//   - regras-aplicadas: o mesmo + dados do catálogo, em que Redes de Computadores passa a Difícil (commit 7fe645b).
// Uso: node gerar-controles.mjs <pasta versoes>
import fs from "node:fs"; import path from "node:path";
const V = process.argv[2] || path.join(path.dirname(new URL(import.meta.url).pathname), "versoes");
const a = fs.readFileSync(path.join(V, "00583b8/index.html"), "utf8"), b = fs.readFileSync(path.join(V, "d3bcbb6/index.html"), "utf8");
const linha = (txt, p) => { const r = txt.split("\n").filter((l) => l.includes(p)); if (r.length !== 1) throw new Error(p); return r[0]; };
const TEXTOS = ['const NIVEL_ROTULO =', 'd = { nivel: pts >= r.pontosPesada', 'if (dif.nivel === "pesada" && st.maxPesadas != null && pesadas >= st.maxPesadas)'];
const DADOS = '<script type="application/json" id="dados">';
const trocar = (pats) => pats.reduce((t, p) => t.replace(linha(a, p), () => linha(b, p)), a);
for (const [nome, pats] of [["00583b8-so-textos", TEXTOS], ["00583b8-regras-aplicadas", [...TEXTOS, DADOS]]]) {
  fs.mkdirSync(path.join(V, nome), { recursive: true }); fs.writeFileSync(path.join(V, nome, "index.html"), trocar(pats));
}
console.log("Controles gerados em", V);
