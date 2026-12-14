// Gera os relatórios em Markdown a partir de resultados.json.
const fs = require("fs");
const path = require("path");
const OUT = process.argv[2] || ".";
const { resumo, resultados } = JSON.parse(fs.readFileSync(path.join(__dirname, "resultados.json"), "utf8"));
const data = new Date(resumo.data).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });
const arquivos = [...new Set(resultados.map((r) => r.arquivo))];
const porArq = arquivos.map((a) => { const rs = resultados.filter((r) => r.arquivo === a); return { a, n: rs.length, ok: rs.filter((r) => r.ok).length }; });
const esc = (s) => String(s).replace(/\|/g, "\\|");

const DIAGNOSTICO = {
  "estima o período pelo que já foi cursado": {
    causa: "Quando o aluno não informa o período, o site usa o período estimado (`estimarPeriodo`) como se fosse o período informado e sugere para o seguinte (`alvo = ref + 1`). Mas a estimativa já é o próximo período a cursar: com o 1º ao 4º aprovados, ela dá 5, e a grade sai para o 6º, com as disciplinas do 5º marcadas como \"Atrasada\". Com o 5º em andamento, a grade sai para o 7º, porque as disciplinas em andamento contam como feitas na estimativa.",
    efeito: "Só afeta quem escolhe \"Não sei\" na etapa 2. Quem informa o período recebe a sugestão certa.",
    msg: "com o 1º ao 4º aprovados, a sugestão deve ser para o 5º período: esperado 5, obtido 6",
    aplicada: "nova função `periodoReferencia`: sem o período informado, o motor parte do último período concluído (`estimado − 1`), e a sugestão sai para o período estimado. O texto \"você está por volta do Xº período\" continua usando a estimativa.",
  },
  "sem histórico, a Computação mostra as 3 optativas que faltam": {
    causa: "Na área Progresso, a barra \"Optativas\" junta as vagas Optativa I, II e III com as formativas que são eletivas no BICT mas obrigatórias para a engenharia, porque estas trazem `categoriaProgresso: \"optativa\"` no catálogo. Na Computação entram Físico-química Fundamental, Laboratório de Programação e Algoritmos e Estruturas de Dados I; na Aeroespacial, Fenômenos Térmicos, Laboratório de Programação e Direito Administrativo.",
    efeito: "A barra mostra 6 optativas em vez de 3, e essas três obrigatórias somem de \"Demais da trilha\". O total de créditos e a previsão de formatura não mudam.",
    msg: "esperado [0,3], obtido [0,6] (e [1,3] contra [1,6] com uma optativa aprovada)",
    aplicada: "em `progresso`, só as vagas (`vagaOptativa`) contam como \"Optativas\"; as disciplinas obrigatórias no percurso cuja categoria no catálogo é \"optativa\" passam a contar em \"Demais da trilha\".",
  },
};
DIAGNOSTICO["vaga preenchida conta como feita, sem contar a optativa de novo"] = { mesmo: "sem histórico, a Computação mostra as 3 optativas que faltam" };

let md = `# Testes automáticos do protótipo em HTML (Grade Inteligente)

**Arquivo testado:** \`site/public/index.html\` (versão de 01/12/2026, um único arquivo com o motor, os dados em JSON e a interface)
**Ambiente:** Chromium ${resumo.chromium} controlado pelo Playwright, Node.js ${resumo.node}
**Comando:** \`npm run test:site\` (ou \`node site/testes/executar.js\`, na raiz do repositório)
**Data da execução:** ${data}
**Resultado:** **${resumo.aprovados} de ${resumo.total} testes aprovados, ${resumo.falhas} falhas** (duração ≈ ${(resumo.duracaoMs / 1000).toFixed(1).replace(".", ",")} s)

## Por que a suíte foi refeita

A suíte anterior (136 testes em Vitest) testava a versão do repositório, escrita em TypeScript e React. O protótipo atual é um único arquivo HTML, com outro código: as funções do motor, a leitura do histórico e a interface foram reescritas. Por isso os testes antigos não podiam ser simplesmente reaproveitados.

A nova suíte roda o próprio \`index.html\` num navegador real (Chromium) e chama as funções do site, sem reimplementar nada do motor. Ela tem três partes:

| Arquivo | O que testa | Testes | Aprovados |
| --- | --- | ---: | ---: |
${porArq.map((x) => `| \`${x.a}\` | ${{ "motor.test.js": "Motor da grade, catálogo dos PPCs, regras de cada percurso, dificuldade, ramos, previsão e aciclicidade do grafo de bases", "historico.test.js": "Leitura do histórico do SIGAA (PDF por coluna e texto), com quatro históricos reais anonimizados", "interface.test.js": "Rotas, configuração, fluxograma, grade, progresso, critérios de dificuldade, armazenamento, rede, desfazer e importação do histórico" }[x.a]} | ${x.n} | ${x.ok} |`).join("\n")}
| **Total** | | **${resumo.total}** | **${resumo.aprovados}** |

Os casos da suíte antiga foram portados um a um, com as mesmas expectativas sempre que a regra continua a mesma. Os testes de interface, que antes renderizavam componentes React isolados, agora abrem o site numa aba nova e navegam pelas rotas. Foram acrescentados casos para o que só existe nesta versão: horário do SIGAA (conflito), validação do estado salvo, armazenamento só na aba, ausência de envio de dados, pilha de desfazer e importação completa do histórico pela tela.

## Defeitos encontrados e corrigidos

A primeira execução, sobre o \`index.html\` original, teve 147 de 150 testes aprovados. As 3 falhas não eram erros dos testes: apontavam dois defeitos reais da versão em HTML, que a versão do repositório não tinha. Os dois foram corrigidos no \`index.html\` em 01/12/2026, e a suíte foi executada de novo, com o resultado acima.

`;
let n = 0;
for (const [nome, d] of Object.entries(DIAGNOSTICO)) {
  if (d.mesmo) continue;
  n++;
  md += `### Defeito ${n}: ${nome}\n\n- **Mensagem na 1ª execução:** \`${d.msg}\`\n- **Causa:** ${d.causa}\n- **Efeito para o aluno:** ${d.efeito}\n- **Correção aplicada:** ${d.aplicada}\n\n`;
}
md += `## Diferenças de comportamento em relação à versão do repositório

Estas diferenças não são falhas, e os testes foram ajustados para a regra desta versão:

- **Motivo da dificuldade:** a reprovação anterior só aparece no motivo quando sobe a disciplina de fácil para intermediária ("você já teve reprovação nela"). Numa disciplina que já era intermediária ou difícil, o nível não muda e o motivo continua o da classificação. Na versão do repositório, o motivo sempre citava a reprovação.
- **Vagas de optativa:** uma optativa aprovada preenche a primeira vaga livre, e a vaga marcada à mão é respeitada. Com o ramo de IA e Mineração de Dados e Aplicações na Engenharia (CO010) já aprovada, ela ocupa a Optativa I, e o motor sugere as outras duas do ramo nas vagas II e III.
- **Títulos das áreas:** a interface usa "Sua grade sugerida", "Seu progresso" etc., e os testes de rota procuram o nome da área sem depender da frase exata.
- **Fluxograma sem 2º ciclo:** Civil e a formação generalista mostram seis colunas no noturno, como na versão anterior.

## Verificação da aciclicidade do grafo curricular

O fluxograma, a prioridade da sugestão e a heurística de dificuldade tratam as bases aconselhadas como um grafo dirigido acíclico (DAG): cada disciplina é um vértice e cada base gera uma aresta da base para a disciplina que ela fundamenta. Além das arestas tiradas do PPC (\`ppc\`) e da trilha formativa oficial (\`trilha\`), o app acrescenta arestas complementares (\`complementar\`), inferidas pelos autores sem fonte documental. Como essas arestas foram escritas à mão, a ausência de ciclos não pode ser apenas afirmada.

A função \`ordemTopologica\` do \`index.html\` aplica o algoritmo de Kahn: remove repetidamente os vértices sem base pendente e, se algum vértice sobrar, o grafo tem ciclo, que a função devolve explicitamente. O grupo **Grafo curricular (DAG)** de \`motor.test.js\` falha se houver ciclo:

- em cada percurso (Computação, Transportes, Aeroespacial, Civil, Mecânica, Ambiental e formação generalista), nos dois turnos, com todas as arestas, inclusive as complementares;
- no grafo completo do catálogo, somando as bases das optativas dos ramos de aprofundamento;
- e confere que a ordem obtida põe toda base antes da disciplina que ela fundamenta.

Um teste de controle injeta uma aresta complementar de volta (Funções de Várias Variáveis como base de Cálculo Diferencial) e exige que o detector acuse o ciclo Cálculo Integral → Funções de Várias Variáveis → Cálculo Diferencial → Cálculo Integral, mostrando que o teste de fato reprovaria um grafo com ciclo.

| Grafo | Vértices | Arestas (PPC / trilha / complementar) | Maior cadeia de bases | Resultado |
| --- | ---: | ---: | ---: | --- |
| Engenharia da Computação | 115 | 99 (42 / 26 / 31) | 9 arestas | acíclico |
| Engenharia de Transportes | 123 | 76 (16 / 17 / 43) | 7 arestas | acíclico |
| Engenharia Aeroespacial | 127 | 61 (39 / 17 / 5) | 8 arestas | acíclico |
| Formação generalista (BICT) | 101 | 73 (32 / 22 / 19) | 6 arestas | acíclico |
| Catálogo completo, com bases das optativas dos ramos | 228 | 203 | 10 arestas | acíclico |

## O que a suíte não cobre

- O aspecto visual (cores, tamanhos, layout em celular) e a acessibilidade com leitor de tela, que foram conferidos nas capturas e à mão.
- A leitura de PDFs pelo pdf.js: nos testes, o conteúdo do PDF vem das quatro fixtures já extraídas (as mesmas da suíte anterior), e a extração em si depende da biblioteca externa.
- A oferta real de turmas, que o site não consulta.

## Resultado de cada teste

`;
for (const a of arquivos) {
  md += `### ${a}\n\n| | Grupo | Teste | Tempo |\n| --- | --- | --- | ---: |\n`;
  for (const r of resultados.filter((x) => x.arquivo === a)) md += `| ${r.ok ? "✅" : "❌"} | ${esc(r.grupo)} | ${esc(r.nome)}${r.ok ? "" : `<br>*${esc(r.erro.replace(/^page\.evaluate: (Error: )?/, ""))}*`} | ${r.ms} ms |\n`;
  md += "\n";
}
md += `## Como executar de novo

1. Na raiz do repositório, instale as dependências com \`npm install\` (ou \`bun install\`) e, só na primeira vez, o Chromium do Playwright com \`npm run test:navegador\`.
2. Rode \`npm run test:site\` (o mesmo que \`node site/testes/executar.js\`). Sem argumentos, ele testa \`site/public/index.html\` com os quatro históricos anonimizados de \`src/lib/__fixtures__\` e grava \`site/testes/resultados.json\`. A saída lista cada teste e termina com o total. \`npm test\` roda também os testes da versão em React.
3. Para refazer este relatório e o anexo com o código, rode \`npm run test:relatorio\`.
4. As mesmas suítes rodam no GitHub Actions (\`.github/workflows/testes.yml\`) a cada envio à \`main\` e em cada pull request.
`;
fs.writeFileSync(path.join(OUT, "relatorio-testes.md"), md);

// Anexo com o código.
const arqs = ["executar.js", "ajudantes-pagina.js", "motor.test.js", "historico.test.js", "interface.test.js", "gerar-relatorio.js"];
let cod = `# Código da suíte de testes do protótipo em HTML

Anexo do [relatório de testes](relatorio-testes.md). São seis arquivos em JavaScript: o executor (\`executar.js\`), os ajudantes injetados na página (\`ajudantes-pagina.js\`), os três arquivos de testes e o gerador deste relatório. Os testes chamam as funções do próprio \`index.html\` (\`contexto\`, \`motor\`, \`statusEfetivo\`, \`progresso\`, \`lerHistoricoSigaa\`, \`consolidarHistorico\` etc.) dentro do navegador.

`;
for (const a of arqs) cod += `## ${a}\n\n\`\`\`js\n${fs.readFileSync(path.join(__dirname, a), "utf8").trimEnd()}\n\`\`\`\n\n`;
fs.writeFileSync(path.join(OUT, "codigo-dos-testes.md"), cod);
console.log("ok", resumo);
