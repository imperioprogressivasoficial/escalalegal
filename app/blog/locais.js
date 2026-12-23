// Páginas por estado e por tipo de negócio (SEO local). Tudo sai de dados reais: feriados do motor (scheduler.js),
// regras de cada segmento (SETORES) e uma escala de exemplo gerada pelo próprio motor. Nada de texto inventado por cidade.
const Escala = require('../public/scheduler.js');

// UF: [nome, slug, preposição, região, cidades (a capital primeiro)]
const ESTADOS = {
  AC: ['Acre', 'acre', 'no', 'Norte', ['Rio Branco', 'Cruzeiro do Sul']],
  AL: ['Alagoas', 'alagoas', 'em', 'Nordeste', ['Maceió', 'Arapiraca']],
  AP: ['Amapá', 'amapa', 'no', 'Norte', ['Macapá', 'Santana']],
  AM: ['Amazonas', 'amazonas', 'no', 'Norte', ['Manaus', 'Parintins', 'Itacoatiara']],
  BA: ['Bahia', 'bahia', 'na', 'Nordeste', ['Salvador', 'Feira de Santana', 'Vitória da Conquista', 'Camaçari', 'Juazeiro', 'Lauro de Freitas', 'Itabuna', 'Ilhéus']],
  CE: ['Ceará', 'ceara', 'no', 'Nordeste', ['Fortaleza', 'Caucaia', 'Juazeiro do Norte', 'Maracanaú', 'Sobral']],
  DF: ['Distrito Federal', 'distrito-federal', 'no', 'Centro-Oeste', ['Brasília', 'Ceilândia', 'Taguatinga', 'Samambaia']],
  ES: ['Espírito Santo', 'espirito-santo', 'no', 'Sudeste', ['Vitória', 'Serra', 'Vila Velha', 'Cariacica', 'Cachoeiro de Itapemirim']],
  GO: ['Goiás', 'goias', 'em', 'Centro-Oeste', ['Goiânia', 'Aparecida de Goiânia', 'Anápolis', 'Rio Verde']],
  MA: ['Maranhão', 'maranhao', 'no', 'Nordeste', ['São Luís', 'Imperatriz', 'São José de Ribamar', 'Timon']],
  MT: ['Mato Grosso', 'mato-grosso', 'em', 'Centro-Oeste', ['Cuiabá', 'Várzea Grande', 'Rondonópolis', 'Sinop']],
  MS: ['Mato Grosso do Sul', 'mato-grosso-do-sul', 'em', 'Centro-Oeste', ['Campo Grande', 'Dourados', 'Três Lagoas']],
  MG: ['Minas Gerais', 'minas-gerais', 'em', 'Sudeste', ['Belo Horizonte', 'Uberlândia', 'Contagem', 'Juiz de Fora', 'Betim', 'Montes Claros']],
  PA: ['Pará', 'para', 'no', 'Norte', ['Belém', 'Ananindeua', 'Santarém', 'Marabá']],
  PB: ['Paraíba', 'paraiba', 'na', 'Nordeste', ['João Pessoa', 'Campina Grande', 'Santa Rita', 'Patos']],
  PR: ['Paraná', 'parana', 'no', 'Sul', ['Curitiba', 'Londrina', 'Maringá', 'Ponta Grossa', 'Cascavel']],
  PE: ['Pernambuco', 'pernambuco', 'em', 'Nordeste', ['Recife', 'Jaboatão dos Guararapes', 'Olinda', 'Caruaru', 'Petrolina']],
  PI: ['Piauí', 'piaui', 'no', 'Nordeste', ['Teresina', 'Parnaíba', 'Picos']],
  RJ: ['Rio de Janeiro', 'rio-de-janeiro', 'no', 'Sudeste', ['Rio de Janeiro', 'São Gonçalo', 'Duque de Caxias', 'Nova Iguaçu', 'Niterói']],
  RN: ['Rio Grande do Norte', 'rio-grande-do-norte', 'no', 'Nordeste', ['Natal', 'Mossoró', 'Parnamirim']],
  RS: ['Rio Grande do Sul', 'rio-grande-do-sul', 'no', 'Sul', ['Porto Alegre', 'Caxias do Sul', 'Canoas', 'Pelotas', 'Santa Maria']],
  RO: ['Rondônia', 'rondonia', 'em', 'Norte', ['Porto Velho', 'Ji-Paraná', 'Ariquemes']],
  RR: ['Roraima', 'roraima', 'em', 'Norte', ['Boa Vista', 'Rorainópolis']],
  SC: ['Santa Catarina', 'santa-catarina', 'em', 'Sul', ['Florianópolis', 'Joinville', 'Blumenau', 'São José', 'Chapecó', 'Itajaí']],
  SP: ['São Paulo', 'sao-paulo', 'em', 'Sudeste', ['São Paulo', 'Guarulhos', 'Campinas', 'São Bernardo do Campo', 'Santo André', 'Ribeirão Preto', 'Sorocaba']],
  SE: ['Sergipe', 'sergipe', 'em', 'Nordeste', ['Aracaju', 'Nossa Senhora do Socorro', 'Lagarto', 'Itabaiana']],
  TO: ['Tocantins', 'tocantins', 'no', 'Norte', ['Palmas', 'Araguaína', 'Gurupi']],
};
const REGIOES = ['Nordeste', 'Sudeste', 'Sul', 'Centro-Oeste', 'Norte'];

// setor do motor -> [slug, nome curto, artigo ("a farmácia"), foto]
const NEGOCIOS = {
  mercado: ['supermercado', 'supermercado', 'o supermercado', null],
  farmacia: ['farmacia', 'farmácia', 'a farmácia', ['slide-farmacia', 'Farmacêutica atendendo uma cliente na farmácia']],
  varejo: ['loja', 'loja', 'a loja', ['slide-loja', 'Dona de loja de roupas na porta do seu negócio']],
  restaurante: ['restaurante', 'restaurante', 'o restaurante', ['slide-restaurante', 'Cozinheiro sorrindo na cozinha do restaurante']],
  padaria: ['padaria', 'padaria', 'a padaria', ['slide-confeitaria', 'Confeiteira decorando um bolo']],
  salao: ['salao-de-beleza', 'salão de beleza', 'o salão', ['slide-salao', 'Cabeleireira sorrindo enquanto atende um cliente no salão']],
  clinica: ['clinica', 'clínica', 'a clínica', null],
  academia: ['academia', 'academia', 'a academia', null],
  posto: ['posto-de-combustivel', 'posto de combustível', 'o posto', null],
  escritorio: ['escritorio', 'escritório', 'o escritório', null],
  seguranca: ['portaria-e-limpeza', 'portaria e limpeza', 'o posto de trabalho', null],
};

const DIAS_SEM = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const ANO = 2027;
const lista = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1];
const corta = (t, n) => t.length <= n ? t : t.slice(0, t.lastIndexOf(' ', n - 1)).replace(/[,.]$/, '') + '.';

// feriados nacionais + o estadual do ano, em ordem, com o dia da semana
function feriadosDoEstado(uf) {
  const out = Object.entries(Escala.feriados(ANO)).map(([d, nome]) => ({ d, nome, tipo: 'Nacional' }));
  for (const [md, nome] of Object.entries(Escala.ESTADUAIS[uf] || {})) out.push({ d: `${ANO}-${md}`, nome, tipo: 'Estadual' });
  return out.sort((a, b) => a.d.localeCompare(b.d)).map(f => ({ ...f, dow: new Date(f.d + 'T12:00:00Z').getUTCDay() }));
}

// a menor equipe que cobre o mínimo do segmento sem alerta do motor
function exemplo(chave) {
  const s = Escala.SETORES[chave];
  const crit = s.criticas[0];
  const soma = a => a.reduce((x, y) => x + y, 0);
  let nCrit = crit ? Math.ceil(soma(crit.minimo) / 5) : 0;
  let nResto = Math.max(1, Math.ceil((soma(s.minimo) - (crit ? soma(crit.minimo) : 0)) / 5));
  const outras = s.funcoes.filter(f => !crit || f !== crit.nome);
  for (let tent = 0; tent < 12; tent++) {
    const pessoas = [];
    for (let i = 0; i < nCrit; i++) pessoas.push({ nome: `${crit.nome} ${i + 1}` });
    const cont = {};
    for (let i = 0; i < nResto; i++) { const f = outras[i % Math.max(1, outras.length)] || 'Colaborador(a)'; cont[f] = (cont[f] || 0) + 1; pessoas.push({ nome: `${f} ${cont[f]}` }); }
    const grupos = crit ? [{ nome: crit.nome, membros: [...Array(nCrit).keys()], minimo: crit.minimo }] : [];
    const r = Escala.gerarEscala({ funcionarios: pessoas, abertos: s.abertos, minimo: s.minimo, semanas: 4, grupos, domingoSemanas: Escala.domingoSemanasDe(chave) });
    if (!r.alertas.length) return { pessoas, semana: r.escala[0], s };
    if (tent % 2 === 0 && crit) nCrit++; else nResto++;
  }
  return null;
}

module.exports = function locais({ pagina, esc, BLOG_URL, PT, cartao, ladoGerador, blocoPago }) {
  const trilha = itens => `<nav class="trilha" aria-label="Você está em"><a href="/">Início</a>${itens.map(([t, u]) => `<span aria-hidden="true">›</span>${u ? `<a href="${u}">${esc(t)}</a>` : `<span aria-current="page">${esc(t)}</span>`}`).join('')}</nav>`;
  const migalhas = itens => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['Início', '/'], ...itens].map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: BLOG_URL + u })) });
  const faqLd = faq => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([p, r]) => ({ '@type': 'Question', name: p, acceptedAnswer: { '@type': 'Answer', text: r.replace(/<[^>]+>/g, '') } })) });
  const faqHtml = faq => `<section class="faq" aria-labelledby="perguntas"><h2 id="perguntas">Perguntas frequentes</h2>${faq.map(([p, r]) => `<details><summary>${esc(p)}</summary><p>${r}</p></details>`).join('')}</section>`;
  const artigos = slugs => slugs.map(s => PT.get(s)).filter(Boolean);
  const leiaTambem = slugs => { const a = artigos(slugs); return a.length ? `<section class="relacionados"><h2>Leia também</h2><div class="cartoes">${a.map(cartao).join('')}</div></section>` : ''; };
  const linkNeg = (k, txt) => `<a href="/escala-5x2/${NEGOCIOS[k][0]}">${esc(txt || NEGOCIOS[k][1][0].toUpperCase() + NEGOCIOS[k][1].slice(1))}</a>`;
  const linkUf = uf => `<a href="/escala-5x2/${ESTADOS[uf][1]}">${esc(ESTADOS[uf][0])}</a>`;
  const ctaGerador = `<aside class="cta-g"><img src="/img/mascote.svg" width="64" height="76" alt="" loading="lazy"><div><h2>Monte a semana da sua equipe agora</h2><p>Grátis, sem cadastro, até 10 pessoas. 2 folgas para cada um e domingo em rodízio.</p><a class="btn" href="/gerador">Gerar escala 5x2 grátis</a></div></aside>`;
  const regraDomingo = '<p>No comércio, cada pessoa folga pelo menos <b>1 domingo a cada 3 semanas</b> (Lei 10.101/2000). Nas demais atividades, <b>1 domingo a cada 4 semanas</b> (Portaria MTE 2.041/2026). Mulheres folgam no domingo <b>a cada 15 dias</b>, em qualquer atividade (CLT, art. 386).</p>';
  const datas = '<ul class="lista-datas"><li><b>16/12/2026:</b> começa a escala 5x2. São 2 folgas por semana e no máximo 42 horas semanais.</li><li><b>15/01/2027:</b> prazo para atualizar todo contrato ativo no eSocial, com os dias de trabalho, as folgas, os horários e a carga semanal.</li><li><b>16/12/2027:</b> o limite cai para 40 horas por semana.</li></ul>';

  // ---------- página do estado ----------
  function estado(uf) {
    const [nome, slug, prep, regiao, cidades] = ESTADOS[uf];
    const em = `${prep} ${nome}`, cap = cidades[0], rota = `/escala-5x2/${slug}`;
    const fer = feriadosDoEstado(uf), uteis = fer.filter(f => f.dow !== 0);
    const est = fer.find(f => f.tipo === 'Estadual');
    const vizinhos = Object.keys(ESTADOS).filter(u => u !== uf && ESTADOS[u][3] === regiao);
    const faq = [
      [`A escala 5x2 já vale ${em}?`, `Sim. A Emenda Constitucional 141/2026 vale no Brasil todo a partir de 16/12/2026, inclusive em ${lista(cidades.slice(0, 3))}. Toda empresa com empregados CLT precisa dar 2 folgas por semana e respeitar o limite de 42 horas semanais.`],
      [`Qual é o feriado estadual ${em}?`, est ? `${est.nome}, em ${+est.d.slice(8)}/${est.d.slice(5, 7)}. Em ${ANO} cai numa ${DIAS_SEM[est.dow]}. Ele soma aos feriados nacionais na escala de quem trabalha ${em}.` : `Na nossa base, ${nome} não tem feriado estadual fixo além dos nacionais. Confira com o seu contador e informe os feriados da sua cidade no app.`],
      [`Quantos feriados caem em dia de trabalho ${em} em ${ANO}?`, `${uteis.length} dos ${fer.length} feriados nacionais e estaduais de ${ANO} caem de segunda a sábado ${em}. Some a eles os feriados da sua cidade, como o do padroeiro e o aniversário do município.`],
      ['A convenção coletiva da minha cidade muda a escala?', 'Pode mudar. A convenção da sua categoria pode trazer regras próprias de domingo, feriado e banco de horas. No comércio, trabalhar em feriado depende de autorização na convenção coletiva e da lei municipal. Confira com o seu contador ou com o sindicato.'],
    ];
    const corpo = `<article class="artigo local">
<div class="wrap duas"><div class="art-main">
<header class="cab-art">
  ${trilha([['Escala 5x2 por estado', '/escala-5x2'], [nome]])}
  <p class="etq">Escala 5x2 por estado · ${esc(regiao)}</p>
  <h1>Escala 5x2 ${esc(em)}: o fim da 6x1 em ${esc(cap)} e em todo o estado</h1>
  <p class="sub">O que muda para as empresas ${esc(em)}, os feriados de ${ANO} do estado e como montar a escala com 2 folgas por semana.</p>
</header>
<div class="texto">
  <h2 id="o-que-muda">O que muda para as empresas ${esc(em)}</h2>
  <p>A nova regra vale igual em todo o país. Comércio, salão, restaurante, farmácia e escritório de ${esc(lista(cidades))} seguem as mesmas datas:</p>
  ${datas}
  <p>Na prática, quem trabalha 6 dias e folga 1 passa a trabalhar 5 e folgar 2. Para manter a loja aberta todos os dias, a equipe precisa de um rodízio de folgas. É isso que a escala 5x2 organiza.</p>
  <h2 id="feriados">Feriados de ${ANO} ${esc(em)}</h2>
  <p>${uteis.length} dos ${fer.length} feriados nacionais e estaduais de ${ANO} caem em dia de trabalho ${esc(em)}${est ? `, contando o ${esc(est.nome)}` : ''}. Os feriados da sua cidade somam a estes.</p>
  <div class="tabela-g"><table class="feriados"><thead><tr><th scope="col">Data</th><th scope="col">Dia</th><th scope="col">Feriado</th><th scope="col">Tipo</th></tr></thead><tbody>
  ${fer.map(f => `<tr><th scope="row">${+f.d.slice(8)} ${MESES[+f.d.slice(5, 7) - 1]}</th><td>${DIAS_SEM[f.dow]}</td><td>${esc(f.nome)}</td><td>${f.tipo}</td></tr>`).join('')}
  </tbody></table></div>
  <p>No comércio, trabalhar em feriado depende de autorização na convenção coletiva e da lei municipal. Quem trabalha no feriado tem direito a folga compensatória ou ao pagamento em dobro. No app você marca se a unidade abre em cada feriado, e a escala já sai com isso.</p>
  <h2 id="domingo">Domingo ${esc(em)}</h2>
  ${regraDomingo}
  <h2 id="por-negocio">Escala 5x2 por tipo de negócio</h2>
  <p>Cada negócio tem a sua função que não pode faltar e o seu horário. Veja o modelo pronto do seu:</p>
  <ul class="lista-links">${Object.keys(NEGOCIOS).map(k => `<li>${linkNeg(k)}</li>`).join('')}</ul>
  <h2 id="cidades">Para empresas de ${esc(cap)} e do interior</h2>
  <p>A Sua Escala 5x2 funciona on-line, no celular e no computador. Serve para empresas de ${esc(lista(cidades))} e de qualquer outra cidade ${esc(em)}. Você informa o estado e os feriados da sua cidade, e a escala do mês sai pronta, dentro da lei.</p>
  ${ctaGerador}
  ${faqHtml(faq)}
  <p class="aviso-info">Conteúdo informativo; confira com seu contador. A convenção coletiva da sua categoria pode ter regras próprias. Base: EC 141/2026, Lei 10.101/2000, Lei 605/1949, CLT e Portaria MTE 2.041/2026.</p>
  ${blocoPago('estado', slug)}
  ${leiaTambem(['escala-5x2-fim-da-6x1', 'feriados-escala-5x2', 'domingo-escala-5x2-comercio'])}
</div></div>
<aside class="lado">${ladoGerador}<section class="lado-bloco"><h2>Outros estados do ${esc(regiao)}</h2><ul class="lado-links">${vizinhos.map(u => `<li>${linkUf(u)}</li>`).join('')}</ul><p><a href="/escala-5x2">Todos os estados</a></p></section></aside>
</div>
</article>`;
    const aba = `Escala 5x2 ${em}: feriados ${ANO} e fim da 6x1`;
    const desc = corta(`Escala 5x2 ${em} (${lista(cidades.slice(0, 2))}): 2 folgas por semana, 42 horas, domingo e os ${fer.length} feriados de ${ANO}. Gerador grátis.`, 155);
    return pagina({ aba, desc, rota, corpo, og: '/img/blog/og-blog.jpg', ogAlt: `Escala 5x2 ${em}`,
      dados: [
        { '@context': 'https://schema.org', '@type': 'WebPage', name: aba, description: desc, url: BLOG_URL + rota, inLanguage: 'pt-BR',
          about: { '@type': 'State', name: nome, containedInPlace: { '@type': 'Country', name: 'Brasil' } },
          mentions: cidades.map(c => ({ '@type': 'City', name: c })) },
        migalhas([['Escala 5x2 por estado', '/escala-5x2'], [nome, rota]]),
        faqLd(faq),
      ] });
  }

  // ---------- página do tipo de negócio ----------
  function negocio(chave) {
    const [slug, curto, art, foto] = NEGOCIOS[chave];
    const ex = exemplo(chave), s = Escala.SETORES[chave], rota = `/escala-5x2/${slug}`;
    const crit = s.criticas[0], h = Escala.horasAberto(s.abre, s.fecha), comercio = Escala.domingoSemanasDe(chave) === 3;
    const diasAbre = s.abertos.map((a, i) => a ? Escala.DIAS[i] : null).filter(Boolean);
    const Art = art[0].toUpperCase() + art.slice(1), fem = art.startsWith('a ');
    const nPessoas = ex ? ex.pessoas.length : null, pes = n => `${n} ${n === 1 ? 'pessoa' : 'pessoas'}`;
    const tabela = ex ? `<div class="tabela-g"><table><thead><tr><th scope="col">Pessoa</th>${Escala.DIAS.map(d => `<th scope="col">${d}</th>`).join('')}</tr></thead><tbody>
${ex.pessoas.map((p, i) => `<tr><th scope="row">${esc(p.nome)}</th>${ex.semana[i].map((c, d) => `<td>${!s.abertos[d] ? '<i class="c-x">Fechado</i>' : c === 'T' ? '<i class="c-t">Trabalha</i>' : '<i class="c-f">Folga</i>'}</td>`).join('')}</tr>`).join('')}
</tbody><tfoot><tr><th scope="row">Mínimo do dia</th>${s.minimo.map((m, d) => `<td>${s.abertos[d] ? m : '—'}</td>`).join('')}</tr></tfoot></table></div>` : '';
    const faq = [
      [`Quantos funcionários ${art} precisa para abrir ${diasAbre.length === 7 ? 'todos os dias' : 'na semana toda'} na escala 5x2?`, nPessoas ? `No modelo desta página, com o mínimo de pessoas sugerido para cada dia, ${nPessoas === 1 ? 'basta' : 'são'} ${pes(nPessoas)}, ${nPessoas === 1 ? 'com' : 'cada uma com'} 2 folgas por semana${crit ? ` e pelo menos ${Math.max(...crit.minimo)} ${crit.nome.toLowerCase()} por dia` : ''}. O número certo depende do movimento do seu negócio: no gerador grátis você ajusta o mínimo de cada dia e vê na hora.` : 'Depende do mínimo de pessoas em cada dia. No gerador grátis você informa o mínimo e vê na hora quantas pessoas precisa.'],
      [`${Art} pode abrir no domingo na escala 5x2?`, comercio ? 'Pode. No comércio, cada pessoa folga pelo menos 1 domingo a cada 3 semanas (Lei 10.101/2000), e as mulheres a cada 15 dias (CLT, art. 386). A escala faz o rodízio sozinha.' : 'Pode. Nesta atividade, cada pessoa folga pelo menos 1 domingo a cada 4 semanas (Portaria MTE 2.041/2026), e as mulheres a cada 15 dias (CLT, art. 386). A escala faz o rodízio sozinha.'],
      ['E quem trabalha em 12x36?', 'A 12x36 continua permitida por acordo ou convenção (CLT, art. 59-A). No app, você escolhe a jornada 12x36 no cadastro da pessoa: ela trabalha um dia sim, um dia não, fica fora do rodízio de folgas e conta na cobertura do dia.'],
    ];
    const corpo = `<article class="artigo local">
<div class="wrap duas"><div class="art-main">
<header class="cab-art">
  ${trilha([['Escala 5x2 por tipo de negócio', '/escala-5x2#negocios'], [curto[0].toUpperCase() + curto.slice(1)]])}
  <p class="etq">Escala 5x2 por tipo de negócio</p>
  <h1>Escala 5x2 para ${esc(curto)}: modelo pronto dentro da nova lei</h1>
  <p class="sub">Quantas pessoas ${esc(art)} precisa, quem não pode faltar no dia, o rodízio de domingo e uma semana de exemplo montada pelo sistema.</p>
</header>
${foto ? `<figure class="art-foto"><img src="/img/blog/${foto[0]}.webp?v=4" width="1600" height="700" alt="${esc(foto[1])}" fetchpriority="high" decoding="async"><figcaption>${esc(foto[1])}. Foto: Pexels</figcaption></figure>` : ''}
<div class="texto">
  <h2 id="como-funciona">Como funciona ${esc(art)} na escala 5x2</h2>
  <p>${Art} ${fem ? 'típica' : 'típico'} abre ${diasAbre.length === 7 ? 'todos os dias' : `de ${diasAbre[0]} a ${diasAbre[diasAbre.length - 1]}`}, das ${s.abre} às ${s.fecha}${h ? ` (${String(h).replace('.', ',')} horas por dia)` : ''}. Com a nova lei, cada pessoa trabalha 5 dias e folga 2, com no máximo 42 horas por semana. As funções mais comuns são ${esc(lista(s.funcoes.map(f => f.toLowerCase())))}.</p>
  ${h && h > 8.4 ? `<p>Como ${esc(art)} fica ${fem ? 'aberta' : 'aberto'} ${String(h).replace('.', ',')} horas e cada pessoa trabalha até 8h24 por dia em 5 dias, uma pessoa não cobre o dia inteiro. Monte dois turnos e conte as pessoas dos dois no mínimo de cada dia.</p>` : ''}
  ${crit ? `<h2 id="nao-pode-faltar">Quem não pode faltar: ${esc(crit.nome.toLowerCase())}</h2><p>${esc(crit.explica)}</p>` : ''}
  <h2 id="exemplo">Exemplo: uma semana com ${nPessoas ? pes(nPessoas) : 'a sua equipe'}</h2>
  <p>Esta semana foi montada pelo mesmo motor do app, com o mínimo sugerido para ${esc(art)} em cada dia${crit ? ` e o mínimo de ${esc(crit.nome.toLowerCase())}` : ''}. Todo mundo tem 2 folgas e ninguém passa de 6 dias seguidos de trabalho.</p>
  ${tabela}
  <p>Nas semanas seguintes o sistema gira as folgas para cada um ter o seu domingo livre dentro do prazo da lei.</p>
  <h2 id="domingo">Domingo ${esc(art.startsWith('a ') ? 'na' : 'no')} ${esc(curto)}</h2>
  ${regraDomingo}
  ${s.dicas.length ? `<h2 id="dicas">Dicas para ${esc(art)}</h2><ul>${s.dicas.map(d => `<li>${esc(d)}</li>`).join('')}</ul>` : ''}
  ${s.aviso12x36 ? '<p>Tem gente em 12x36? No cadastro da pessoa, escolha a jornada 12x36: ela trabalha um dia sim, um dia não e conta na cobertura.</p>' : ''}
  <h2 id="datas">As datas da nova lei</h2>
  ${datas}
  ${ctaGerador}
  ${faqHtml(faq)}
  <p class="aviso-info">Conteúdo informativo; confira com seu contador. A convenção coletiva da sua categoria pode ter regras próprias. Base: EC 141/2026, CLT, Lei 10.101/2000 e Portaria MTE 2.041/2026${chave === 'farmacia' ? ' e Lei 13.021/2014' : ''}.</p>
  ${blocoPago('negocio', slug)}
  ${leiaTambem(['como-fazer-escala-5x2', 'escala-5x2-farmacia-mercado-restaurante', 'escala-5x2-6x1-12x36'])}
</div></div>
<aside class="lado">${ladoGerador}<section class="lado-bloco"><h2>Outros negócios</h2><ul class="lado-links">${Object.keys(NEGOCIOS).filter(k => k !== chave).map(k => `<li>${linkNeg(k)}</li>`).join('')}</ul></section></aside>
</div>
</article>`;
    const aba = `Escala 5x2 para ${curto}: modelo pronto e regras`;
    const desc = corta(`Escala 5x2 para ${curto}: quantas pessoas precisa, ${crit ? `${crit.nome.toLowerCase()} todo dia, ` : ''}rodízio de domingo e uma semana de exemplo. Gere a sua grátis.`, 155);
    return pagina({ aba, desc, rota, corpo, og: foto ? `/img/blog/${foto[0]}.webp` : '/img/blog/og-blog.jpg', ogAlt: `Escala 5x2 para ${curto}`,
      dados: [
        { '@context': 'https://schema.org', '@type': 'WebPage', name: aba, description: desc, url: BLOG_URL + rota, inLanguage: 'pt-BR', about: { '@type': 'Thing', name: s.nome } },
        migalhas([['Escala 5x2 por tipo de negócio', '/escala-5x2'], [curto, rota]]),
        faqLd(faq),
      ] });
  }

  // ---------- índice ----------
  function indice() {
    const corpo = `<section class="cab-blog"><div class="wrap">${trilha([['Escala 5x2 por estado e negócio']])}
  <h1>Escala 5x2 no seu estado e no seu negócio</h1><p class="sub">Os feriados de ${ANO} de cada estado e o modelo de escala de cada tipo de negócio, dentro da nova lei.</p></div></section>
<div class="wrap duas"><section class="texto">
  <h2 id="estados">Por estado</h2>
  ${REGIOES.map(r => `<h3>${r}</h3><ul class="lista-links">${Object.keys(ESTADOS).filter(u => ESTADOS[u][3] === r).map(u => `<li>${linkUf(u)}</li>`).join('')}</ul>`).join('')}
  <h2 id="negocios">Por tipo de negócio</h2>
  <ul class="lista-links">${Object.keys(NEGOCIOS).map(k => `<li>${linkNeg(k)}</li>`).join('')}</ul>
  ${ctaGerador}
</section><aside class="lado">${ladoGerador}</aside></div>`;
    return pagina({ aba: 'Escala 5x2 por estado e por tipo de negócio', rota: '/escala-5x2', corpo,
      desc: `Escala 5x2 em cada estado, com os feriados de ${ANO}, e o modelo pronto para farmácia, supermercado, loja, restaurante, salão, padaria e mais.`,
      dados: [migalhas([['Escala 5x2 por estado e negócio', '/escala-5x2']])] });
  }

  const PAGINAS = new Map([
    ...Object.keys(ESTADOS).map(uf => [ESTADOS[uf][1], () => estado(uf)]),
    ...Object.keys(NEGOCIOS).map(k => [NEGOCIOS[k][0], () => negocio(k)]),
  ]);
  const rotas = () => ['/escala-5x2', ...[...PAGINAS.keys()].map(s => `/escala-5x2/${s}`)];
  // bloco do início do blog: links para todos os estados e negócios (leva o Google até as páginas)
  const blocoHome = () => `<section class="wrap por-local" aria-labelledby="tLocal"><div class="cab"><h2 id="tLocal">Escala 5x2 no seu estado e no seu negócio</h2><a href="/escala-5x2">Ver tudo</a></div>
<div class="local-col"><div><h3>Por estado</h3><ul class="lista-links">${Object.keys(ESTADOS).map(u => `<li>${linkUf(u)}</li>`).join('')}</ul></div>
<div><h3>Por tipo de negócio</h3><ul class="lista-links">${Object.keys(NEGOCIOS).map(k => `<li>${linkNeg(k)}</li>`).join('')}</ul></div></div></section>`;
  const llms = () => [
    ...Object.keys(ESTADOS).map(u => `- [Escala 5x2 ${ESTADOS[u][2]} ${ESTADOS[u][0]}](${BLOG_URL}/escala-5x2/${ESTADOS[u][1]}): feriados de ${ANO} e o fim da 6x1 em ${ESTADOS[u][4][0]} e no estado.`),
    ...Object.keys(NEGOCIOS).map(k => `- [Escala 5x2 para ${NEGOCIOS[k][1]}](${BLOG_URL}/escala-5x2/${NEGOCIOS[k][0]}): modelo pronto, quem não pode faltar e o rodízio de domingo.`),
  ].join('\n');
  // barra lateral dos artigos: o negócio citado no texto vem primeiro
  const ladoArtigo = (texto = '') => {
    const t = texto.toLowerCase();
    const chaves = Object.keys(NEGOCIOS);
    const citados = chaves.filter(k => t.includes(NEGOCIOS[k][1].split(' ')[0].toLowerCase()));
    const ordem = [...citados, ...chaves.filter(k => !citados.includes(k))];
    return `<section class="lado-bloco"><h2>Escala 5x2 por negócio</h2><ul class="lado-links">${ordem.map(k => `<li>${linkNeg(k)}</li>`).join('')}</ul><p><a href="/escala-5x2">Por estado, com os feriados</a></p></section>`;
  };
  return { PAGINAS, indice, rotas, blocoHome, llms, ladoArtigo };
};
module.exports.ESTADOS = ESTADOS;
module.exports.NEGOCIOS = NEGOCIOS;
module.exports.exemplo = exemplo;
module.exports.feriadosDoEstado = feriadosDoEstado;
