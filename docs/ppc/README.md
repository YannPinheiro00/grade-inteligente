# Documentos curriculares

| Arquivo                              | Conteúdo usado no app                                                                                                                     |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `PPC_BICT_2017.pdf`                  | Matriz do BICT, núcleos e cargas (p. 32), ementas, e **Apêndice B – Tabela de Equivalência Curricular** 2013 → 2017 (p. 110–112)          |
| `PPC_Engenharia_Computacao_2015.pdf` | Núcleo comum das engenharias com 1.530 h + TCIC I (p. 24), subnúcleo Computação 720 h + TCIC II (p. 24–25), matriz do 2º ciclo (p. 28–30) |

O arquivo `PPC_Engenharia_Computacao_2015.pdf` é a versão final de 2015, publicada pela UFMA com esse nome, do projeto elaborado em 2014, ano que aparece na capa. Nas citações do TCC, ele é UFMA (2014), o ano da capa. Os PPCs de Engenharia de Transportes (2022) e de Engenharia Aeroespacial (2020) também foram usados no catálogo, mas os PDFs não estão nesta pasta; as páginas citadas estão no campo `fonte` de cada disciplina em `src/lib/catalogo-ppc.ts`.

Os históricos usados nos testes ficam em `src/lib/__fixtures__/` e são **anonimizados**. De cada componente cursado
ficam só o código, o nome, a carga horária e a situação (aprovado, reprovado, matriculado, cancelado etc.), além do
curso, do currículo, da lista de pendentes e das equivalências. O semestre real foi trocado por um índice de ordem
genérico (`0001.1`, `0001.2`, `0002.1`…), que só preserva a sequência das tentativas. Foram removidos nome, matrícula,
documentos, filiação, endereço, datas de nascimento, docentes, códigos de verificação, nota, frequência, turma,
período letivo atual, status do vínculo, totais de carga horária integralizada e as linhas do ENADE (com a data de
dispensa). Os PDFs originais não são versionados.
