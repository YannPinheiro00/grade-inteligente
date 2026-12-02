// Testes da interface do index.html num navegador real (Chromium), pelas rotas do próprio site.
// Cada teste recebe a página já aberta e o ajudante `plano`, que grava um estado e navega.
const testes = [];
const t = (grupo, nome, f) => testes.push({ arquivo: "interface.test.js", grupo, nome, f, dom: true });

/** Grava um estado completo no site (como se o aluno tivesse terminado a configuração) e vai à rota. */
async function plano(page, estado, hash, extra = {}) {
  await page.evaluate(({ e, hash, extra }) => {
    st = validarEstado({ ...estadoPadrao(), completo: true, ...e });
    Object.assign(ui, extra);
    recalcular();
    ir(hash);
  }, { e: estado, hash, extra });
  await page.waitForTimeout(150);
}
const colunas = (page) => page.$$eval("#fluxo .fx-col", (cs) => cs.map((c) => c.querySelectorAll(".fx-card").length));
const faixas = (page) => page.$$eval("#fluxo .fx-faixa", (fs) => fs.map((f) => f.textContent.trim()));

let g = "Rotas e navegação";
t(g, "primeira visita numa aba nova abre as boas-vindas", async (page) => {
  const titulo = await page.textContent("#principal h1");
  if (!/Saiba o que cursar/.test(titulo)) throw new Error("tela inicial: " + titulo);
  if (!(await page.isHidden("#nav"))) throw new Error("menu deveria ficar oculto na configuração");
});
t(g, "todas as áreas abrem sem erro e com o título certo", async (page, erros) => {
  await plano(page, { status: { BC001: "aprovada" }, periodo: 1 }, "#/grade");
  const esperado = { "#/grade": /grade/i, "#/trilha": /trilha/i, "#/progresso": /progresso/i, "#/perfil": /perfil/i, "#/historico": /histórico/i, "#/sobre": /sobre/i };
  for (const [hash, re] of Object.entries(esperado)) {
    await page.evaluate((h) => ir(h), hash);
    await page.waitForTimeout(120);
    const h1 = await page.textContent("#titulo-area");
    if (!re.test(h1)) throw new Error(`${hash}: título "${h1}"`);
  }
  if (erros.length) throw new Error("erros na página: " + erros.join("; "));
});
t(g, "a configuração tem 3 etapas, e o ramo aparece na etapa 1 só para a Computação", async (page) => {
  await page.evaluate(() => { st = estadoPadrao(); recalcular(); ir("#/configurar/1"); });
  await page.waitForTimeout(150);
  const etapa = await page.textContent(".onb__topo");
  if (!/Etapa 1 de 3/.test(etapa)) throw new Error("etapa: " + etapa);
  if (!(await page.$("#campo-ramo"))) throw new Error("ramo ausente na Computação");
  await page.evaluate(() => { definirPercurso("transportes"); ir("#/configurar/1"); });
  await page.waitForTimeout(150);
  if (await page.$("#campo-ramo")) throw new Error("ramo não deveria aparecer em Transportes");
});
t(g, "rota de disciplina abre o detalhe da disciplina", async (page) => {
  await plano(page, { status: { BC001: "aprovada" } }, "#/disciplina/BC010");
  await page.waitForTimeout(150);
  const txt = await page.textContent("body");
  if (!/Cálculo Integral/.test(txt)) throw new Error("detalhe de Cálculo Integral não apareceu");
});

g = "Fluxograma da trilha";
for (const [eng, nome, mista] of [
  ["computacao", "Computação", "BICT + Núcleo Tecnológico"],
  ["transportes", "Transportes", "BICT + Núcleo Tecnológico (subnúcleo Transportes)"],
  ["aeroespacial", "Aeroespacial", "BICT + Núcleo Tecnológico (subnúcleo Aeroespacial)"],
]) {
  t(g, `${nome}: 10 colunas no matutino, com as faixas do núcleo comum ao específico`, async (page) => {
    await plano(page, { percurso: eng, turnoCurso: "matutino", status: { BC001: "aprovada" } }, "#/trilha", { trilhaModo: "diagrama" });
    const c = await colunas(page);
    if (c.length !== 10 || c.some((n) => n === 0)) throw new Error("colunas: " + JSON.stringify(c));
    const f = await faixas(page);
    for (const x of ["Núcleo comum (BICT)", mista, "Núcleo específico (2º ciclo)"]) if (!f.includes(x)) throw new Error(`faixa "${x}" ausente: ${JSON.stringify(f)}`);
  });
  t(g, `${nome}: 11 colunas no noturno`, async (page) => {
    await plano(page, { percurso: eng, turnoCurso: "noturno", status: { BC001: "aprovada" } }, "#/trilha", { trilhaModo: "diagrama" });
    const c = await colunas(page);
    if (c.length !== 11 || c.some((n) => n === 0)) throw new Error("colunas: " + JSON.stringify(c));
  });
}
for (const [eng, nome] of [["civil", "Civil"], ["bict", "Formação generalista"]])
  t(g, `${nome}: só o BICT, com as quatro formativas comuns e sem 2º ciclo`, async (page) => {
    await plano(page, { percurso: eng, turnoCurso: "noturno", status: { BC001: "aprovada" } }, "#/trilha", { trilhaModo: "diagrama" });
    const c = await colunas(page);
    if (c.length !== 6 || c.some((n) => n === 0)) throw new Error("colunas: " + JSON.stringify(c));
    const nomes = await page.$$eval("#fluxo .fx-card", (cs) => cs.map((x) => x.getAttribute("aria-label").split(",")[0]));
    for (const n of ["Ciência e Tecnologia dos Materiais", "Mecânica dos Fluidos", "Mecânica dos Sólidos", "Eletricidade Aplicada"])
      if (nomes.filter((x) => x === n).length !== 1) throw new Error(`${n} deveria aparecer uma vez`);
    if ((await faixas(page)).includes("Núcleo específico (2º ciclo)")) throw new Error("não deveria ter 2º ciclo");
  });
t(g, "o fluxograma marca aprovadas, sugeridas e falta de base pela cor e pelo rótulo", async (page) => {
  await plano(page, { periodo: 1, status: { BC001: "aprovada", BC002: "aprovada" } }, "#/trilha", { trilhaModo: "diagrama" });
  const st2 = await page.$$eval("#fluxo .fx-card", (cs) => Object.fromEntries(cs.map((c) => [c.dataset.codigo, c.dataset.st])));
  if (st2.BC001 !== "aprovada") throw new Error("BC001: " + st2.BC001);
  if (!Object.values(st2).includes("sugerida")) throw new Error("nenhuma sugerida no fluxograma");
  const lbl = await page.getAttribute('#fluxo .fx-card[data-codigo="BC001"]', "aria-label");
  if (!/Cálculo Diferencial, 1º período, .*Aprovada/.test(lbl)) throw new Error("rótulo: " + lbl);
});
t(g, "com ramo escolhido, as vagas mostram as optativas do ramo", async (page) => {
  await plano(page, { ramo: "dados", status: { BC001: "aprovada" } }, "#/trilha", { trilhaModo: "diagrama" });
  const nomes = await page.$$eval('#fluxo .fx-card[data-codigo^="OP"] .fx-card__nome', (cs) => cs.map((c) => c.textContent));
  if (JSON.stringify(nomes) !== JSON.stringify(["Banco de Dados II", "Mineração de Dados", "Inteligência Computacional"]) && nomes.some((n) => /^Optativa/.test(n)))
    throw new Error("vagas: " + JSON.stringify(nomes));
});

g = "Grade e progresso";
t(g, "a grade mostra os cartões sugeridos e o que ficou de fora", async (page) => {
  await plano(page, { periodo: 1, disponibilidade: "noite", status: Object.fromEntries(["BC001", "BC002", "BC003"].map((c) => [c, "aprovada"])) }, "#/grade");
  const n = await page.$$eval("#principal [data-codigo]", (cs) => cs.length);
  if (!n) throw new Error("nenhum cartão na grade");
  const txt = await page.textContent("#principal");
  if (!/CR|créditos/i.test(txt)) throw new Error("sem o total de créditos");
});
t(g, "o seletor de ramo aparece na Grade só para a Computação", async (page) => {
  await plano(page, { periodo: 9, status: { BC001: "aprovada" } }, "#/grade");
  const comp = await page.$(".ramo-grade");
  await plano(page, { percurso: "transportes", periodo: 9, status: { BC001: "aprovada" } }, "#/grade");
  const tr = await page.$(".ramo-grade");
  if (!comp || tr) throw new Error(`Computação: ${!!comp}, Transportes: ${!!tr}`);
});
t(g, "o painel da formação generalista mostra as cargas do PPC do BICT", async (page) => {
  await plano(page, { percurso: "bict", status: { BC001: "aprovada" } }, "#/progresso");
  const txt = await page.textContent("#principal");
  for (const x of ["Formação generalista", "Núcleo formativo", "Eletivas generalistas", "Livre escolha"]) if (!txt.includes(x)) throw new Error(`"${x}" ausente`);
});

g = "Critérios de dificuldade";
/** Lê a caixa de critérios: aberta ou não, contagem por nível e qual nível está marcado. */
const lerCriterios = (page, sel) => page.$eval(sel, (d) => ({
  aberta: d.open,
  niveis: [...d.querySelectorAll(".criterios__nivel")].map((li) => ({ nivel: li.dataset.nivel, texto: li.textContent, atual: li.dataset.atual === "1" })),
  marca: d.querySelector(".criterios__marca")?.textContent || null,
}));
t(g, "o painel da disciplina tem a caixa fechada; aberta, mostra os três níveis com as contagens dos dados e marca o da disciplina", async (page) => {
  await plano(page, { status: { BC001: "aprovada" } }, "#/disciplina/BC010");
  const sel = '#sheet details[data-criterios="disciplina:BC010"]';
  if ((await lerCriterios(page, sel)).aberta) throw new Error("a caixa deveria começar fechada");
  await page.click(sel + " > summary");
  const c = await lerCriterios(page, sel);
  const esperado = await page.evaluate(() => { const n = { leve: 0, moderada: 0, pesada: 0 }; for (const d of Object.values(D.dificuldade)) n[d.nivel]++; return { n, nivel: dificuldade(V.ctx, st, V.ctx.mapa.get("BC010")).nivel }; });
  if (!c.aberta) throw new Error("a caixa não abriu");
  if (c.niveis.map((x) => x.nivel).join() !== "leve,moderada,pesada") throw new Error("níveis: " + JSON.stringify(c.niveis));
  for (const x of c.niveis) if (!x.texto.includes(`${esperado.n[x.nivel]} disciplinas`)) throw new Error(`${x.nivel}: contagem errada em "${x.texto}"`);
  if (!/Fácil/.test(c.niveis[0].texto) || !/Intermediária/.test(c.niveis[1].texto) || !/Difícil/.test(c.niveis[2].texto)) throw new Error("rótulos dos níveis");
  if (c.niveis.find((x) => x.atual)?.nivel !== esperado.nivel || c.marca !== "Esta disciplina") throw new Error("nível marcado: " + JSON.stringify(c));
  const txt = await page.textContent(sel);
  if (!/optativas ainda não têm classificação revisada/.test(txt)) throw new Error("falta a regra das optativas sem classificação");
});
t(g, "a caixa continua aberta ao escolher a dificuldade logo depois de abrir, e marca \"Sua escolha\"", async (page) => {
  await plano(page, { status: { BC001: "aprovada" } }, "#/disciplina/BC010");
  const sel = '#sheet details[data-criterios="disciplina:BC010"]';
  // Os dois cliques no mesmo instante: o evento "toggle" do <details> só chega depois, e a caixa não pode fechar.
  await page.evaluate((sel) => {
    document.querySelector(sel + " > summary").click();
    [...document.querySelectorAll('#sheet [role="radiogroup"][aria-label="Dificuldade para mim"] [role="radio"]')].find((b) => b.textContent === "Fácil").click();
  }, sel);
  await page.waitForTimeout(100);
  const c = await lerCriterios(page, sel);
  if (!c.aberta) throw new Error("a caixa fechou ao mudar a dificuldade");
  if (c.niveis.find((x) => x.atual)?.nivel !== "leve" || c.marca !== "Sua escolha") throw new Error("marca: " + JSON.stringify(c));
});
t(g, "o cartão expandido da Grade e o painel Ajustar carga também têm a caixa", async (page) => {
  await plano(page, { periodo: 1, status: { BC001: "aprovada" } }, "#/grade");
  const cod = await page.$eval("#principal .turnos .cartao[data-codigo]", (el) => el.dataset.codigo);
  await page.evaluate((cod) => { ui.expandidos.add(cod); render(); }, cod);
  await page.waitForTimeout(100);
  if (!(await page.$(`#principal details[data-criterios="grade:${cod}"]`))) throw new Error("caixa ausente no cartão " + cod);
  await page.evaluate(() => abrirAjustarCarga());
  await page.waitForTimeout(100);
  const sel = '#sheet details[data-criterios="limites"]';
  await page.click(sel + " > summary");
  const c = await lerCriterios(page, sel);
  if (!c.aberta || c.niveis.length !== 3 || c.marca) throw new Error("caixa em Ajustar carga: " + JSON.stringify(c));
});
t(g, "no fluxograma, a disciplina selecionada mostra a dificuldade e o link \"Como classificamos?\" abre o painel com a caixa aberta", async (page) => {
  await plano(page, { status: { BC001: "aprovada" } }, "#/trilha", { trilhaModo: "diagrama" });
  await page.evaluate(() => { pararAnimacao(); ui.fluxoSel = "BC010"; marcarSelecionado(); atualizarDetalheFluxo("BC010"); });
  await page.waitForTimeout(100);
  const linha = await page.textContent("#fluxo-detalhe .fx-detalhe__dif");
  if (!/Dificuldade estimada:/.test(linha) || !/Como classificamos\?/.test(linha)) throw new Error("linha: " + linha);
  await page.click('#fluxo-detalhe button:text-is("Como classificamos?")');
  await page.waitForTimeout(200);
  const c = await lerCriterios(page, '#sheet details[data-criterios="disciplina:BC010"]');
  if (!c.aberta || c.marca !== "Esta disciplina") throw new Error("painel: " + JSON.stringify(c));
});

g = "Dados, privacidade e desfazer";
t(g, "o plano fica só na aba (sessionStorage); localStorage guarda só tema e movimento", async (page) => {
  await plano(page, { status: { BC001: "aprovada" } }, "#/grade");
  await page.waitForTimeout(500); // o site grava 300 ms depois da última alteração
  const r = await page.evaluate(() => ({ sess: Object.keys(sessionStorage), loc: Object.keys(localStorage), pref: localStorage.getItem(CHAVE_PREF) }));
  if (!r.sess.includes("grade-inteligente:plano")) throw new Error("plano não está no sessionStorage");
  if (r.loc.some((k) => k !== "grade-inteligente:preferencias")) throw new Error("localStorage: " + r.loc);
  if (r.pref && /status|BC001/.test(r.pref)) throw new Error("preferências contêm dados do plano");
});
t(g, "nada é enviado para fora: a página só busca fontes e, ao importar PDF, o pdf.js", async (page, erros, rede) => {
  const externos = rede.filter((u) => !u.startsWith("file:") && !u.startsWith("data:"));
  const fora = externos.filter((u) => !/fonts\.googleapis\.com|fonts\.gstatic\.com|cdnjs\.cloudflare\.com\/ajax\/libs\/pdf\.js/.test(u));
  if (fora.length) throw new Error("requisições inesperadas: " + fora.join(", "));
  if (externos.some((u) => /pdf\.js/.test(u))) throw new Error("pdf.js carregado sem importação de PDF");
});
t(g, "desfazer volta a alteração anterior (até 20 passos)", async (page) => {
  await plano(page, { status: {} }, "#/grade");
  await page.evaluate(() => { pilhaDesfazer.length = 0; for (let i = 0; i < 25; i++) acao((s) => { s.maxCreditos = 10 + (i % 5); }); });
  const n = await page.evaluate(() => pilhaDesfazer.length);
  if (n !== 20) throw new Error("pilha de desfazer: " + n);
  const antes = await page.evaluate(() => st.maxCreditos);
  await page.evaluate(() => { acao((s) => { s.maxCreditos = 22; }); desfazer(); });
  const depois = await page.evaluate(() => st.maxCreditos);
  if (antes !== depois) throw new Error(`desfazer: ${antes} → ${depois}`);
});
t(g, "estado salvo inválido é descartado campo a campo", async (page) => {
  const e = await page.evaluate(() => validarEstado({ percurso: "xpto", maxCreditos: 3, status: { BC001: "aprovada", ZZ999: "aprovada", BC002: "talvez" }, horarios: { BC001: "35M12", BC002: "abc" } }));
  if (e.percurso !== "computacao" || e.maxCreditos !== 8) throw new Error("percurso/créditos: " + JSON.stringify([e.percurso, e.maxCreditos]));
  if (JSON.stringify(e.status) !== '{"BC001":"aprovada"}') throw new Error("status: " + JSON.stringify(e.status));
  if (JSON.stringify(e.horarios) !== '{"BC001":"35M12"}') throw new Error("horários: " + JSON.stringify(e.horarios));
});

g = "Importação do histórico";
t(g, "importa um histórico do SIGAA, mostra a conferência e aplica as disciplinas", async (page, erros, rede, fx) => {
  await page.evaluate(() => { st = estadoPadrao(); recalcular(); ir("#/historico"); });
  await page.waitForTimeout(150);
  await page.evaluate((itens) => { extrairConteudo = async () => ({ itens, texto: linhasDoPdf(itens).join("\n"), paginas: Math.max(...itens.map((i) => i.p)) }); }, fx.bictAtivo.itens);
  await page.setInputFiles("#arquivo-historico", { name: "historico.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4") });
  await page.waitForSelector(".resumo-chips", { timeout: 15000 });
  const resumo = await page.textContent(".resumo-chips");
  if (!/aprovad/i.test(resumo) || !/a confirmar/i.test(resumo)) throw new Error("resumo: " + resumo);
  await page.click("text=/^Aplicar/");
  await page.waitForTimeout(500);
  const s = await page.evaluate(() => ({ n: Object.keys(st.status).length, bc018: st.status.BC018, bc009: st.status.BC009, hist: !!st.historico }));
  if (s.n < 30 || s.bc018 !== "reprovada" || !s.hist) throw new Error("estado após aplicar: " + JSON.stringify(s));
  if (s.bc009 === "aprovada") throw new Error("disciplina a confirmar foi aplicada como aprovada sem o aluno marcar");
});

module.exports = { testes, plano };
