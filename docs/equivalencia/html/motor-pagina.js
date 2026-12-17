// Executado dentro da página (index.html de uma versão). Usa só as funções globais do próprio site.
(N) => {
  const ser = (x) => JSON.stringify(x, (k, v) => v instanceof Set ? { __set: [...v].sort() } : v instanceof Map ? { __map: [...v.entries()].sort((a, b) => String(a[0]).localeCompare(String(b[0]))) } : (k === "ctx" ? "<ctx>" : v));
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36) + ":" + s.length; };
  const out = {}; const erros = {}; const reg = (f, chave, valor) => { (out[f] ??= {})[chave] = hash(valor); };
  const call = (f, chave, fn) => { let v; try { v = ser(fn()); } catch (e) { v = "ERRO " + e.message; erros[f] = (erros[f] || 0) + 1; } reg(f, chave, v); };
  const percursos = P.percursos.map((p) => p.id), turnos = ["matutino", "noturno"];
  // 1) Funções que dependem só do catálogo: todos os percursos e turnos.
  for (const p of percursos) for (const t of turnos) {
    const k = p + "/" + t; const ctx = contexto(p, t);
    call("contexto", k, () => ({ ...ctx }));
    call("duracao", k, () => duracao(p, t));
    call("exigencias", k, () => exigencias(p, ctx.cur));
    for (const c of ctx.cur) { call("profundidade", k + "/" + c.codigo, () => profundidade(contexto(p, t), c.codigo)); call("categoriaTrilha", k + "/" + c.codigo, () => categoriaTrilha(ctx, c)); call("rotuloGrupo", k + "/" + c.codigo, () => rotuloGrupo(c.grupo, p)); }
    call("percursoInfo", k, () => percursoInfo(p)); call("regraPercurso", k, () => regraPercurso(p));
  }
  // 2) Funções que dependem do aluno: N perfis gerados ao acaso (semente fixa, mesma sequência nas duas versões).
  let seed = 20261214; const r = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  const pick = (a) => a[Math.floor(r() * a.length)];
  const disps = P.disponibilidades.map((d) => d.id), ramos = D.ramos.ramos.map((x) => x.id);
  const horarios = ["24M12", "35T34", "246N12", "6M3456", "35N34", "24T12"];
  for (let i = 0; i < N; i++) {
    const p = pick(percursos), t = pick(turnos), ctx = contexto(p, t);
    const s = estadoPadrao(); Object.assign(s, { completo: true, percurso: p, turnoCurso: t, disponibilidade: pick(disps),
      maxCreditos: pick([12, 16, 20, 24, 26]), maxPesadas: r() < 0.3 ? null : 1 + Math.floor(r() * 4) });
    const informa = r() < 0.7; s.periodo = informa ? 1 + Math.floor(r() * ctx.dur) : null; s.periodoInformado = informa;
    const pA = r();
    for (const c of ctx.cur) {
      const x = r();
      if (x < pA * 0.85) s.status[c.codigo] = "aprovada";
      else if (x < pA * 0.85 + 0.06) s.status[c.codigo] = "em_andamento";
      else if (x < pA * 0.85 + 0.12) { s.status[c.codigo] = "reprovada"; s.reprovou[c.codigo] = true; }
      else if (x < pA * 0.85 + 0.15) { s.status[c.codigo] = "indeterminada"; s.obs[c.codigo] = "aprovação em componente de outro código"; }
      if (r() < 0.04) s.dif[c.codigo] = pick(["leve", "moderada", "pesada"]);
      if (r() < 0.08) s.ofertas[c.codigo] = { [pick(TURNOS)]: pick(["disponivel", "indisponivel"]) };
      if (r() < 0.03) s.horarios[c.codigo] = pick(horarios);
      if (s.status[c.codigo] === "aprovada" && r() < 0.05) s.reprovou[c.codigo] = true;
    }
    if (p === "computacao" && r() < 0.6) s.ramo = pick(ramos);
    const k = "perfil" + i; reg("perfil(entrada)", k, ser(s));
    call("validarEstado", k, () => validarEstado(JSON.parse(JSON.stringify(s))));
    let efe, pp; call("statusEfetivo", k, () => { const x = statusEfetivo(ctx, s); efe = x.efe; pp = x.preenchidaPor; return x; });
    if (!efe) continue;
    let est; call("estimarPeriodo", k, () => (est = estimarPeriodo(ctx, efe)));
    const ref = periodoReferencia(s, est); call("periodoReferencia", k, () => ref);
    call("motor", k, () => motor(ctx, s, efe, pp, ref));
    call("progresso", k, () => progresso(ctx, s, efe));
    call("planoAteFormatura", k, () => planoAteFormatura(ctx, s, efe, ref));
    call("optativasDasVagas", k, () => optativasDasVagas(ctx, s, efe, pp));
    call("horasEletivas", k, () => [horasEletivas(ctx, efe, false), horasEletivas(ctx, efe, true)]);
    call("cadeiaPendente", k, () => cadeiaPendente(ctx, efe));
    call("dificuldade", k, () => [0, 1, 2].map(() => dificuldade(ctx, s, pick(ctx.cur))));
    call("calcularVisao", k, () => calcularVisao(s));
  }
  const n = {}; let total = 0; for (const [f, m] of Object.entries(out)) { n[f] = Object.keys(m).length; if (f !== "perfil(entrada)") total += n[f]; }
  return { out, n, total, erros };
}
