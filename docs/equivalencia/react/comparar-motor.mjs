// Compara o motor da versão em React antes (5da1103) e depois (83b78ff) da unificação de funções repetidas.
// Os dois módulos v-5da1103.mjs e v-83b78ff.mjs são gerados por ./preparar.sh (ver o README da pasta).
// Uso: node comparar-motor.mjs [N perfis] > resultado-motor.json
import * as A from "./v-5da1103.mjs";
import * as B from "./v-83b78ff.mjs";
const N = Number(process.argv[2] || 10000);
function ser(x){return JSON.stringify(x,(k,v)=>v instanceof Set?{__set:[...v].sort()}:v instanceof Map?{__map:[...v.entries()].sort((a,b)=>String(a[0]).localeCompare(String(b[0])))}:v);}
let seed=20261129; const r=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff;};
const pick=a=>a[Math.floor(r()*a.length)]; const sub=(a,p)=>a.filter(()=>r()<p);
const mods=["g","tf","ba","te"]; const comuns={};
for(const m of mods) for(const k of Object.keys(A[m])) if(typeof A[m][k]==="function" && typeof B[m]?.[k]==="function") comuns[`${m}.${k}`]=[A[m][k],B[m][k]];
const soNovos=[]; for(const m of mods) for(const k of Object.keys(B[m])) if(typeof B[m][k]==="function" && typeof A[m][k]!=="function") soNovos.push(`${m}.${k}`);
const soAntigos=[]; for(const m of mods) for(const k of Object.keys(A[m])) if(typeof A[m][k]==="function" && typeof B[m][k]!=="function") soAntigos.push(`${m}.${k}`);
let comp=0, dif=0; const porF={}; const exemplos=[];
function cmp(nome,...args){const [fa,fb]=comuns[nome]; if(!fa) throw new Error("sem "+nome);
  let ra,rb; try{ra=ser(fa(...structuredClone(args)))}catch(e){ra="ERR "+e.message} try{rb=ser(fb(...structuredClone(args)))}catch(e){rb="ERR "+e.message}
  if(ra.startsWith("ERR")||rb.startsWith("ERR")) {globalThis.erros=(globalThis.erros||0)+1; (globalThis.errF??={})[nome]=ra.slice(0,120);} comp++; porF[nome]=(porF[nome]||0)+1; if(ra!==rb){dif++; if(exemplos.length<5) exemplos.push({nome,args:ser(args).slice(0,300)});}}
const G=A.g; const engs=G.ENGENHARIAS.map(e=>e.id); const turnos=["matutino","noturno"];
const disps=G.DISPONIBILIDADES.map(d=>d.id); const todas=G.DISCIPLINAS;
// Catálogo: para todos os percursos e turnos
for(const d of todas){ for(const nome of ["g.aulasSemanais","g.categoria","g.ehOpcaoDeOptativa","tf.categoriaTrilha"]) if(comuns[nome]) cmp(nome,d);
  if(comuns["g.profundidadeBase"]) cmp("g.profundidadeBase",d.codigo);
  if(comuns["ba.basesObrigatorias"]) cmp("ba.basesObrigatorias",d.codigo);
  for(const t of turnos) cmp("g.periodoDisciplina",d,t);}
for(const e of engs){ cmp("g.exigenciasEletivas",e); cmp("g.nucleosLivreEscolha",e); if(comuns["g.curriculo"]) cmp("g.curriculo",e);
  for(const t of turnos){ cmp("g.duracaoPercurso",e,t); const cur=A.g.curriculo?A.g.curriculo(e):todas; cmp("g.ordenarPorPeriodo",cur,t); cmp("tf.listarLigacoesTrilha",cur,t);} }
for(const e of G.ENGENHARIAS){cmp("g.curtoDaEngenharia",e.nome); cmp("g.rotulosGrupo",e.nome);} cmp("g.rotulosGrupo",undefined);
// Perfis aleatórios
const sit=["aprovada","cursando","pendente",undefined];
for(let i=0;i<N;i++){
  const eng=pick(engs), turnoCurso=pick(turnos); const cur=A.g.curriculo?A.g.curriculo(eng):todas; const cods=cur.map(d=>d.codigo);
  const pAprov=r(); const aprovadas=sub(cods,pAprov); const resto=cods.filter(c=>!aprovadas.includes(c));
  const cursando=sub(resto,0.1); const reprovadas=sub(resto.filter(c=>!cursando.includes(c)),0.12);
  const indeterminadas=sub(resto,0.04); const reprovacoesAnteriores=[...reprovadas,...sub(aprovadas,0.08)];
  const ajustes={}; for(const c of sub(cods,0.05)) ajustes[c]=pick(["leve","moderada","pesada"]);
  const oferta={}; for(const c of sub(resto,0.15)) oferta[c]={[pick(["manha","tarde","noite"])]:pick(["disponivel","indisponivel"])};
  const ramo=eng==="computacao"&&r()<0.6?pick(B.te.TRILHAS_ESPECIALIZACAO??A.te.TRILHAS_ESPECIALIZACAO):null;
  const perfil={periodo:r()<0.3?null:1+Math.floor(r()*11),turnoCurso,engenharia:eng,disponibilidade:pick(disps),aprovadas,cursando,reprovadas,
    maxCreditos:pick([12,16,20,24,26,28,32]),maxPesadas:r()<0.4?null:1+Math.floor(r()*4),ajustesDificuldade:ajustes,indeterminadas,reprovacoesAnteriores,oferta,
    optativasPreferidas:ramo?{codigos:ramo.optativas,rotulo:ramo.nome??ramo.id}:undefined};
  const conc=new Set(aprovadas); const concCur=new Set([...aprovadas,...cursando]);
  cmp("g.calcularGrade",perfil);
  cmp("g.calcularProgresso",eng,aprovadas,perfil.maxCreditos);
  cmp("g.horasEletivasFaltando",eng,conc);
  cmp("g.estimarPeriodo",eng,turnoCurso,conc);
  const d=pick(cur); cmp("g.avaliarDificuldade",d,{reprovadas:new Set(reprovacoesAnteriores),ajustes});
  const status={}; for(const c of cods) status[c]=aprovadas.includes(c)?"aprovada":cursando.includes(c)?"cursando":r()<0.5?"pendente":undefined;
  cmp("g.preencherVagasOptativas",status,eng,{aprovada:"aprovada",cursando:"cursando",pendente:"pendente"});
  cmp("tf.faltaBaseAconselhada",d.codigo,concCur);
  const lig=A.tf.listarLigacoesTrilha(cur,turnoCurso); cmp("tf.contarLiberadas",d.codigo,lig);
  cmp("tf.faixaColuna",sub(cur,0.2));
  if(eng==="computacao"){ const vagas=cur.filter(x=>x.vagaOptativa).map(x=>x.codigo); cmp("te.optativasDasVagas",ramo,vagas,status); cmp("te.trilhaEspecializacao",ramo?.id??null);}
}
console.log(JSON.stringify({errF:globalThis.errF,erros:globalThis.erros||0,perfis:N,funcoesComparadas:Object.keys(porF).length,porFuncao:porF,comparacoes:comp,diferencas:dif,exemplos,soNaNova:soNovos,soNaAntiga:soAntigos},null,1));
