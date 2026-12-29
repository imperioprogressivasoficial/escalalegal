// Sua Escala 5x2 — blog e gerador grátis no subdomínio (blog.DOMAIN), servidos pelo mesmo app e separados pelo Host.
// Tudo é montado aqui no servidor (sem CMS): os artigos ficam em artigos.js e o gerador roda no navegador
// com o mesmo motor do app (public/scheduler.js) e o gerador.js desta pasta.
const fs = require('fs');
const path = require('path');
const express = require('express');
const Escala = require('../public/scheduler.js');
const ARTIGOS = require('./artigos.js');
const Planos = require('../planos.js');
const PLANOS = Planos.config(process.env);

const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ld = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const slugDe = t => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/<[^>]+>/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const dataBr = d => `${+d.slice(8)} de ${MESES[+d.slice(5, 7) - 1]} de ${d.slice(0, 4)}`;
// atendimento (widget "Fale com a gente"): carrega depois da página, para não pesar no carregamento
const ATENDIMENTO = `<script>addEventListener('load',function(){setTimeout(function(){var s=document.createElement('script');s.src='/suporte.js?v=11';s.dataset.modo='site';document.body.appendChild(s)},1200)})</script>`;
const palavras = h => String(h).replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;

// Títulos do gerador que acompanham a palavra-chave do anúncio (?utm_term= ou ?kw=). Só textos fixos: nada do endereço vai para a página.
const TITULOS = [
  [/como\s*(fazer|montar|criar)/i, 'Como fazer escala 5x2: gere a sua grátis'],
  [/6\s*x\s*1|6x1|seis\s*por\s*um/i, 'Fim da 6x1: gere sua escala 5x2 grátis'],
  [/modelo|planilha|exemplo|excel/i, 'Modelo de escala 5x2 grátis, pronto na hora'],
  [/42\s*h|42\s*horas|40\s*h|40\s*horas/i, 'Escala 5x2 dentro das 42h, grátis'],
  [/domingo/i, 'Escala 5x2 com rodízio de domingo, grátis'],
];
const H1_PADRAO = 'Gere sua escala 5x2 grátis';
function h1Para(query = {}) {
  const termo = String(query.utm_term || query.kw || query.palavra || '').slice(0, 120);
  for (const [re, t] of TITULOS) if (re.test(termo)) return t;
  return H1_PADRAO;
}

// imagens dentro dos artigos: [antes do H2 número n (0 = no fim), arquivo em /img/blog/fig-*.webp, texto alternativo]
const FIGURAS = {
  'escala-5x2-fim-da-6x1': [[3, 'linha-tempo', 'Linha do tempo: 44 horas até 15/12/2026, 42 horas a partir de 16/12/2026 e 40 horas a partir de 16/12/2027'], [4, '6x1-5x2', 'Semana na 6x1 com uma folga e na 5x2 com duas folgas'], [8, 'app-semana', 'Tela do app Sua Escala 5x2 com a escala da semana pronta']],
  'como-fazer-escala-5x2': [[1, 'passos', 'Os 7 passos para montar a escala 5x2'], [4, 'conta-pessoas', 'Conta de quantas pessoas a escala precisa: 16 turnos divididos por 5 dá 3,2, arredonda para 4'], [9, 'app-tabela', 'Escala do mês inteiro numa tabela no app Sua Escala 5x2']],
  'domingo-escala-5x2-comercio': [[4, 'rodizio-domingo', 'Rodízio de domingo em 3 grupos ao longo de 4 semanas'], [8, 'app-escala', 'Tela do app com quem trabalha e quem folga no dia']],
  'jornada-42-horas': [[2, 'conta-horas', '8 horas vezes 5 dias dá 40 horas, abaixo do limite de 42 horas'], [0, 'dois-turnos', 'Loja das 10h às 22h com turno de abertura das 10h às 19h e de fechamento das 13h às 22h']],
  'escala-5x2-farmacia-mercado-restaurante': [[2, 'conta-pessoas', 'Conta de quantas pessoas a escala precisa'], [6, 'app-quiz', 'O app pergunta o tipo de negócio e as funções da equipe']],
  'banco-de-horas-hora-extra-5x2': [[2, 'hora-extra', 'Dois limites da hora extra: 8 horas no dia e 42 horas na semana'], [7, 'registro-mes', 'O que registrar todo mês para o contador']],
  'feriados-escala-5x2': [[2, 'feriado-regra', 'Quem trabalha no feriado recebe em dobro ou ganha outra folga'], [7, 'dezembro-2026', 'Calendário de dezembro de 2026 com a regra nova no dia 16 e o Natal na sexta-feira 25'], [0, 'app-saidas', 'Formas de mandar a escala para a equipe pelo app']],
  'escala-5x2-6x1-12x36': [[3, 'tres-escalas', 'Comparação de uma semana na 6x1, na 5x2 e na 12x36'], [9, 'app-semana', 'Tela do app Sua Escala 5x2 com a escala da semana pronta']],
};
// foto real (Pexels) e vídeo de cada artigo fixo; os automáticos usam a foto que vier e, sem foto, uma destas
const MIDIA = {
  'escala-5x2-fim-da-6x1': ['Atendentes no caixa de um café', 'blog-lei', 'A nova lei em 47 segundos'],
  'como-fazer-escala-5x2': ['Mulher anotando a escala da equipe num calendário de papel', 'aula-03', 'Aula: as 2 folgas por semana'],
  'domingo-escala-5x2-comercio': ['Atendentes no balcão de uma cafeteria atendendo um cliente', 'aula-05', 'Aula: o domingo na escala 5x2'],
  'jornada-42-horas': ['Mulher fazendo contas na calculadora em frente ao computador', 'blog-lei', 'A nova lei em 47 segundos'],
  'escala-5x2-farmacia-mercado-restaurante': ['Farmacêutica atendendo uma cliente na farmácia', 'aula-08', 'Aula: MEI, micro e pequena empresa'],
  'banco-de-horas-hora-extra-5x2': ['Gestora conferindo um papel no escritório', 'aula-09', 'Aula: onde a empresa perde dinheiro'],
  'feriados-escala-5x2': ['Atendente de avental conversando com uma cliente no restaurante', 'aula-06', 'Aula: feriado na escala 5x2'],
  'escala-5x2-6x1-12x36': ['Dois colegas conferindo a escala no notebook', 'aula-07', 'Aula: descanso entre jornadas'],
};
// fotos para os artigos automáticos sem foto: a do segmento do assunto, senão uma de reserva (nunca repete a de um artigo fixo)
const SEGMENTOS = [
  [/restaurante|bar\b|lanchonete|cozinha/i, 'slide-restaurante', 'Cozinheiro sorrindo na cozinha do restaurante'],
  [/farm[aá]cia|drogaria/i, 'slide-farmacia', 'Farmacêutica atendendo uma cliente na farmácia'],
  [/sal[aã]o|cabele|beleza|barbearia/i, 'slide-salao', 'Cabeleireira sorrindo enquanto atende um cliente no salão'],
  [/padaria|confeitaria/i, 'slide-confeitaria', 'Confeiteira decorando um bolo'],
  [/loja|varejo|shopping|roupa/i, 'slide-loja', 'Dona de loja de roupas na porta do seu negócio'],
];
const RESERVA = [['slide-atendimento', 'Atendente entregando o pedido no balcão'], ['slide-loja', 'Dona de loja de roupas na porta do seu negócio'], ['slide-confeitaria', 'Confeiteira decorando um bolo']];
// notícias reais sobre a EC 141/2026 (prints em /img/noticias, link para a fonte)
const NOTICIAS = [
  ['https://www.camara.leg.br/noticias/1311797-congresso-promulga-emenda-que-acaba-com-escala-6x1-e-estabelece-jornada-maxima-de-40-horas-semanais', 'camara', 'Câmara dos Deputados', '16/10/2026', 'Congresso promulga emenda que acaba com escala 6x1 e estabelece jornada máxima de 40 horas semanais'],
  ['https://agenciabrasil.ebc.com.br/politica/noticia/2026-10/saiba-quando-comeca-valer-o-fim-da-escala-6-por-1', 'agbr-quando', 'Agência Brasil', '16/10/2026', 'Saiba quando começa a valer o fim da escala 6x1 (a data foi depois confirmada para 16/12/2026)'],
  ['https://www.brasildefato.com.br/2026/10/16/promulgada-escala-5x2-passa-a-valer-na-semana-anterior-ao-natal/', 'brasildefato', 'Brasil de Fato', '16/10/2026', 'Promulgada: escala 5x2 passa a valer na semana anterior ao Natal'],
];
const blocoNoticias = (titulo = 'Na imprensa') => `<section class="noticias" aria-labelledby="tNot"><h2 id="tNot">${titulo}</h2><div class="not-lista">${NOTICIAS.map(([u, img, fonte, data, t]) => `<a class="not" href="${u}" target="_blank" rel="noopener"><img src="/img/noticias/${img}.webp" width="1100" height="550" alt="" loading="lazy" decoding="async"><span><small>${fonte} · ${data}</small><b>${esc(t)}</b></span></a>`).join('')}</div></section>`;
const blocoVideo = (v, t) => `<figure class="video"><video controls preload="none" playsinline poster="/video/${v}.jpg" width="1280" height="720"><source src="/video/${v}.mp4" type="video/mp4">${v.startsWith('aula') ? `<track kind="captions" src="/video/${v}.vtt" srclang="pt" label="Português" default>` : ''}</video><figcaption>${esc(t)}</figcaption></figure>`;
const TAM = { 'linha-tempo': 482, '6x1-5x2': 467, 'tres-escalas': 552, passos: 603, 'conta-pessoas': 415, 'rodizio-domingo': 556, 'conta-horas': 557, 'dois-turnos': 497, 'dezembro-2026': 729, 'feriado-regra': 423, 'hora-extra': 470, 'registro-mes': 503 };
const figura = ([, f, alt]) => `<figure class="fig"><img src="/img/blog/fig-${f}.webp" width="1200" height="${TAM[f] || 641}" alt="${alt}" loading="lazy" decoding="async"></figure>`;
function comFiguras(slug, corpo) {
  const figs = FIGURAS[slug] || [];
  const [, vid = 'blog-lei', vt = 'A nova lei em 47 segundos'] = MIDIA[slug] || [];
  let n = 0;
  // o vídeo entra antes do 2º intertítulo
  corpo = corpo.replace(/<h2>/g, m => { n++; return figs.filter(x => x[0] === n).map(figura).join('\n') + (n === 2 ? blocoVideo(vid, vt) : '') + m; });
  if (n < 2) corpo += blocoVideo(vid, vt);
  return corpo + figs.filter(x => x[0] === 0).map(figura).join('\n');
}

// artigos completos: id nos H2, índice, tempo de leitura e título da aba com no máximo 60 caracteres
function montaArtigo(a) {
  const indice = [];
  const corpo = comFiguras(a.slug, a.corpo).replace(/<h2>([\s\S]*?)<\/h2>/g, (_, t) => { const id = slugDe(t); indice.push({ id, t: t.replace(/<[^>]+>/g, '') }); return `<h2 id="${id}">${t}</h2>`; });
  const aba = (a.titulo + ' | Blog Sua Escala 5x2').length <= 60 ? a.titulo + ' | Blog Sua Escala 5x2' : a.titulo;
  // toda matéria tem foto real: a própria, a do artigo fixo ou uma de reserva
  let foto = a.foto, foto_alt = a.foto_alt, foto_credito = a.foto_credito, miniatura = a.foto;
  if (!foto && !MIDIA[a.slug]) {
    // automático sem foto: a foto do segmento do assunto; sem segmento, uma das fotos de reserva
    const seg = SEGMENTOS.find(([re]) => re.test(a.slug + ' ' + a.titulo));
    const [arq, alt] = seg ? seg.slice(1) : RESERVA[[...a.slug].reduce((h, c) => h + c.charCodeAt(0), 0) % RESERVA.length];
    foto = `/img/blog/${arq}.webp?v=4`; miniatura = foto; foto_alt = alt; foto_credito = 'Foto: Pexels';
  } else if (!foto) {
    const s = a.slug;
    foto = `/img/blog/foto-${s}.webp?v=3`; miniatura = `/img/blog/foto-${s}-p.webp?v=3`; foto_alt = MIDIA[s][0]; foto_credito = 'Foto: Pexels';
  }
  return { ...a, foto, foto_alt, foto_credito, miniatura, corpo, indice, aba, minutos: Math.max(3, Math.round(palavras(a.corpo) / 200)), palavras: palavras(a.corpo) };
}
const LISTA = ARTIGOS.map(montaArtigo).sort((x, y) => y.publicado.localeCompare(x.publicado));
const POR_SLUG = new Map(LISTA.map(a => [a.slug, a]));

module.exports = function blog({ APP_URL, BLOG_URL, BLOG_HOST, PRODUCAO, seg, q }) {
  // artigos fixos (artigos.js) + os do artigo automático (tabela blog_posts), recarregados a cada 5 min e logo depois de publicar
  let LT = LISTA, PT = POR_SLUG;
  const cache = new Map();
  async function recarrega() {
    if (!q) return;
    try {
      const { rows } = await q(`select slug, titulo, curto, h1, etiqueta, resumo, descricao, corpo, faq, base, relacionados, foto_alt, foto_credito, foto is not null tem_foto, tipo, fonte_url, fonte_nome,
        to_char(publicado at time zone 'America/Sao_Paulo', 'YYYY-MM-DD') publicado, to_char(atualizado at time zone 'America/Sao_Paulo', 'YYYY-MM-DD') atualizado,
        extract(epoch from atualizado)::bigint versao
        from blog_posts where status='publicado' and publicado <= now() order by publicado desc limit 1000`);
      const db = rows.filter(r => !POR_SLUG.has(r.slug)).map(r => montaArtigo({ ...r, automatico: true, foto: r.tem_foto ? `/blog/foto/${r.slug}.webp?v=${r.versao}` : null }));
      LT = [...db, ...LISTA].sort((x, y) => y.publicado.localeCompare(x.publicado));
      PT = new Map(LT.map(a => [a.slug, a]));
      cache.clear();
    } catch (e) { console.warn('blog: não carregou os artigos automáticos:', e.message); }
  }
  const SITE = APP_URL.replace(/^https?:\/\//, '');
  const ehBlog = req => !!BLOG_HOST && String(req.hostname || '').toLowerCase() === BLOG_HOST;
  // link para o site pago (página de vendas, direto no preço). O script da página leva junto ind/utm/gclid de quem chegou.
  const pago = (meio, campanha) => `${APP_URL}/?utm_source=blog&amp;utm_medium=${meio}&amp;utm_campaign=${encodeURIComponent(campanha)}#preco`;
  const v = PRODUCAO ? '20261115b' : String(Date.now());

  const CSS = fs.readFileSync(path.join(__dirname, 'blog.css'), 'utf8').replace(/\s*\n\s*/g, '\n');
  const JS_GERADOR = fs.readFileSync(path.join(__dirname, 'gerador.js'), 'utf8');
  // leva ind/utm/gclid de quem chegou (anúncio ou indicação) para os links do site pago e conta o clique (só com cookies aceitos)
  const JS_LINKS = `(function(){var K='blog_origem',p=new URLSearchParams(location.search),g={},novo=0;try{g=JSON.parse(sessionStorage.getItem(K)||'{}')||{}}catch(e){}
p.forEach(function(v,n){if(/^(utm_|ind$|gclid$|gbraid$|wbraid$|fbclid$|src$|sck$)/.test(n)){if(!novo){g={};novo=1}g[n]=String(v).slice(0,120)}});
try{if(novo)sessionStorage.setItem(K,JSON.stringify(g))}catch(e){}window.origemBlog=g;
window.linkPago=function(h){try{var u=new URL(h,location.href),k;if(Object.keys(g).some(function(n){return n.indexOf('utm_')===0}))[].slice.call(u.searchParams.keys()).filter(function(n){return n.indexOf('utm_')===0}).forEach(function(n){u.searchParams.delete(n)});for(k in g)u.searchParams.set(k,g[k]);return u.toString()}catch(e){return h}};
[].forEach.call(document.querySelectorAll('a[data-pago]'),function(a){a.href=linkPago(a.href)});
document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[data-pago]');if(a&&window.rastrear)rastrear('CliqueSitePago')});})();`;

  // data de hoje e a faixa do prazo da lei, no fuso de São Paulo
  const hojeSP = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
  const DIAS_SEM = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
  const hojeExtenso = () => { const d = hojeSP(); return `${DIAS_SEM[new Date(d + 'T12:00:00Z').getUTCDay()]}, ${dataBr(d)}`; };
  const diasAte = alvo => Math.round((Date.parse(alvo + 'T12:00:00Z') - Date.parse(hojeSP() + 'T12:00:00Z')) / 864e5);
  function faixaPrazo() {
    const v = diasAte('2026-12-16'), e = diasAte('2027-01-15'), q = diasAte('2027-12-16');
    let t;
    if (v > 1) t = `<b>Faltam ${v} dias</b> para a escala 5x2 valer (16/12).`;
    else if (v === 1) t = '<b>É amanhã:</b> a escala 5x2 vale a partir de 16 de dezembro.';
    else if (v === 0) t = '<b>Começa hoje:</b> 2 folgas por semana e limite de 42 horas.';
    else if (e >= 0) t = `<b>Em vigor desde 16/12.</b> Prazo do eSocial: ${e ? `faltam ${e} dia${e > 1 ? 's' : ''}` : 'termina hoje'} (15/01/2027).`;
    else if (q > 0) t = `<b>42 horas por semana em vigor.</b> O limite cai para 40 horas em 16/12/2027.`;
    else t = '<b>40 horas por semana em vigor</b> desde 16/12/2027.';
    return `<a class="prazo" href="/blog/escala-5x2-fim-da-6x1"><span class="wrap"><span>${t}</span><u>Veja o que muda</u></span></a>`;
  }

  // ---------- moldura de toda página ----------
  // menu azul no estilo do app: ícone de linha em cada item; o item da página atual fica branco com texto azul
  const ICO_BLOG = {
    inicio: '<path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z"/>',
    artigos: '<path d="M7 3.5h7l4.5 4.5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-15.5a1 1 0 0 1 1-1z"/><path d="M14 3.5V8h4.5M9 12.5h6M9 16h6"/>',
    lei: '<path d="M12 4v16M7 20h10M5 7h14M5 7l-2.5 6a3 3 0 0 0 5 0zM19 7l-2.5 6a3 3 0 0 0 5 0z"/>',
    domingo: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4M15 14h2v2h-2z"/>',
    horas: '<circle cx="12" cy="12.5" r="8.5"/><path d="M12 8v4.5l3 2"/>',
    feriados: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4M12 12.5l1.1 2.2 2.4.3-1.7 1.7.4 2.4-2.2-1.2-2.2 1.2.4-2.4-1.7-1.7 2.4-.3z"/>',
    estado: '<path d="M12 21s-6.5-5.8-6.5-11a6.5 6.5 0 0 1 13 0C18.5 15.2 12 21 12 21z"/><circle cx="12" cy="10" r="2.4"/>',
    noticias: '<path d="M5 5.5h11.5v13a1.5 1.5 0 0 0 1.5 1.5H6.5A1.5 1.5 0 0 1 5 18.5z"/><path d="M16.5 9H19v9.5a1.5 1.5 0 0 1-3 0M8 9h5.5M8 12.5h5.5M8 16h3.5"/>',
    gerador: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 9.5h17M9 9.5v10M15 9.5v10"/>',
  };
  const MENU_BLOG = [['/', 'Início', 'inicio'], ['/blog', 'Artigos', 'artigos'], ['/noticias', 'Notícias', 'noticias'], ['/#lei', 'A nova lei', 'lei'], ['/blog/domingo-escala-5x2-comercio', 'Domingo', 'domingo'],
    ['/blog/jornada-42-horas', '42 horas', 'horas'], ['/blog/feriados-escala-5x2', 'Feriados', 'feriados'], ['/escala-5x2', 'Por estado', 'estado'], ['/gerador', 'Gerador grátis', 'gerador']];
  function menuBlog(rota = '') {
    if (rota.startsWith('/blog/') && PT.get(rota.slice(6))?.tipo === 'noticia') rota = '/noticias';
    const exato = MENU_BLOG.some(([h]) => h === rota);
    const ativo = h => exato ? h === rota : (h === '/blog' && rota.startsWith('/blog/')) || (h === '/escala-5x2' && rota.startsWith('/escala-5x2'));
    return MENU_BLOG.map(([h, t, i]) => `<a href="${h}"${ativo(h) ? ' class="on" aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${ICO_BLOG[i]}</svg>${t}</a>`).join('');
  }
  function pagina({ aba, desc, rota, og = '/img/blog/og-blog.jpg', ogAlt = 'Blog Sua Escala 5x2', tipo = 'website', dados = [], corpo, scripts = '', robots = 'index, follow, max-image-preview:large' }) {
    const url = BLOG_URL + rota, img = BLOG_URL + og;
    const marca = seg ? `<!-- Sua Escala 5x2 · original em ${BLOG_URL} · ${seg.MARCA} -->\n` : '';
    return `<!DOCTYPE html>
<html lang="pt-BR" data-se="${seg ? seg.MARCA : ''}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${marca}${seg ? seg.guarda() : ''}
<title>${esc(aba)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="${robots}">
<meta name="theme-color" content="#061533">
<link rel="canonical" href="${url}">
<link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" type="image/png" sizes="96x96" href="/img/favicon-96.png"><link rel="icon" type="image/png" sizes="192x192" href="/img/icone-192.png"><link rel="apple-touch-icon" href="/img/apple-touch-icon.png">
<meta property="og:type" content="${tipo}"><meta property="og:locale" content="pt_BR"><meta property="og:site_name" content="Blog Sua Escala 5x2">
<meta property="og:title" content="${esc(aba)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}">
<meta property="og:image" content="${img}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${esc(ogAlt)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(aba)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${img}">
${process.env.GOOGLE_SITE_VERIFICATION ? `<meta name="google-site-verification" content="${esc(process.env.GOOGLE_SITE_VERIFICATION)}">\n` : ''}${process.env.META_DOMAIN_VERIFICATION ? `<meta name="facebook-domain-verification" content="${esc(process.env.META_DOMAIN_VERIFICATION)}">\n` : ''}<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@75..100,600..800&family=Public+Sans:wght@400;600;700&family=Source+Serif+4:wght@400;600&display=swap" rel="stylesheet">
<style>${CSS}</style>
${dados.map(ld).join('\n')}
</head>
<body>
<a class="pular" href="#conteudo">Pular para o conteúdo</a>
<header class="topo"><div class="mast"><div class="wrap">
  <a class="marca" href="/" aria-label="Blog Sua Escala 5x2, página inicial"><img class="marca-logo" src="/img/logo-claro-completo.webp?v=2" width="814" height="148" alt="SuaEscala5x2"><img class="marca-ico" src="/img/logo-claro-icone.webp?v=1" width="152" height="148" alt=""><em>Blog</em></a>
  <p class="hoje">${hojeExtenso()}</p>
  <a class="btn-topo" href="/gerador">Gerar escala grátis</a>
</div></div><nav class="menu" aria-label="Principal"><div class="wrap">${menuBlog(rota)}</div></nav></header>
${faixaPrazo()}
<main id="conteudo">
${corpo}
</main>
<footer class="rodape"><div class="wrap">
  <div class="rd-marca"><a class="marca" href="/"><img class="rd-logo" src="/img/logo-escuro-completo.webp?v=1" width="814" height="148" alt="SuaEscala5x2" loading="lazy"><em>Blog</em></a>
    <p>Conteúdo sobre a escala 5x2 e o fim da 6x1 para quem tem comércio, salão, restaurante ou farmácia. Feito pela equipe da Sua Escala 5x2.</p></div>
  <div><h2>Blog</h2><ul><li><a href="/gerador">Gerador de escala grátis</a></li><li><a href="/blog">Todos os artigos</a></li>${LT.slice(0, 3).map(a => `<li><a href="/blog/${a.slug}">${esc(a.curto || a.titulo)}</a></li>`).join('')}</ul></div>
  <div><h2>Sua Escala 5x2</h2><ul><li><a href="${pago('rodape', 'rodape')}" data-pago>Conhecer o app completo</a></li><li><a href="${APP_URL}/ajuda">Ajuda e a nova lei</a></li><li><a href="${APP_URL}/privacidade">Privacidade</a></li><li><a href="${APP_URL}/termos">Termos de uso</a></li><li><button type="button" class="link-cookies" onclick="window.preferenciasCookies&&preferenciasCookies()">Preferências de cookies</button></li></ul></div>
  <p class="rd-fim">Conteúdo informativo, sem vínculo com o governo. Confira sempre com o seu contador. © ${new Date().getFullYear()} Sua Escala 5x2</p>
</div></footer>
<script>${JS_LINKS}</script>
${scripts}<script src="/rastreio.js" defer></script>
${ATENDIMENTO}
</body>
</html>`;
  }

  // chamada para o app pago, igual em todo lugar
  const blocoPago = (meio, campanha) => `<aside class="pago" aria-labelledby="tPago-${meio}">
  <div class="pago-txt"><p class="etq etq-claro">Sua Escala 5x2 completa</p>
    <h2 id="tPago-${meio}">Quer o mês inteiro, com os nomes, faltas, férias, envio pelo WhatsApp e acesso do contador?</h2>
    <ul><li>4 semanas prontas, refeitas sozinhas quando a equipe muda</li><li>Nome de cada pessoa, folga fixa e férias</li><li>Link para a equipe ver a folga no celular</li><li>PDF, Excel, Google Planilhas e imagem para o WhatsApp</li><li>Espaço do contador com o mês fechado</li></ul>
    <a class="btn btn-amarelo" href="${pago(meio, campanha)}" data-pago>Ver os planos</a></div>
  <img src="/img/iphone-escala.webp" width="675" height="1380" alt="Tela do app Sua Escala 5x2 com a escala da semana" loading="lazy" decoding="async">
</aside>`;
  const blocoGerador = `<aside class="cta-g"><img src="/img/mascote.svg" width="64" height="76" alt="" loading="lazy"><div><h2>Monte a semana da sua equipe agora</h2><p>Grátis, sem cadastro, até 10 pessoas. 2 folgas para cada um e domingo em rodízio.</p><a class="btn" href="/gerador">Gerar escala 5x2 grátis</a></div></aside>`;
  const cartao = a => `<article class="cartao"><a href="/blog/${a.slug}"><img class="cartao-img" src="${a.miniatura}" width="480" height="252" alt="${esc(a.foto_alt || '')}" loading="lazy" decoding="async"><div><p class="etq">${esc(a.etiqueta)}</p><h3>${esc(a.titulo)}</h3><p>${esc(a.resumo)}</p><span class="cartao-mais"><time datetime="${a.atualizado}">${dataBr(a.atualizado)}</time><span>${a.minutos} min de leitura</span></span></div></a></article>`;
  const miniLista = (lst, titulo) => `<section class="lado-bloco"><h2>${titulo}</h2><ol class="top-lidas">${lst.map(a => `<li><a href="/blog/${a.slug}"><img src="${a.miniatura}" width="480" height="252" alt="" loading="lazy" decoding="async"><span>${esc(a.curto || a.titulo)}</span></a></li>`).join('')}</ol></section>`;
  const ladoGerador = `<section class="lado-bloco lado-cta"><h2>Gerador grátis</h2><p>Monte a semana da sua equipe com 2 folgas para cada um. Sem cadastro.</p><a class="btn" href="/gerador">Gerar escala grátis</a></section>`;

  // ---------- gerador (início e /gerador) ----------
  const LOC = require('./locais.js')({ pagina, esc, BLOG_URL, PT: { get: s => PT.get(s) }, cartao, ladoGerador, blocoPago });
  const SET = Object.entries(Escala.SETORES);
  const FAQ_G = [
    ['O gerador de escala 5x2 é grátis mesmo?', 'É. Você monta uma semana para até 10 pessoas sem cadastro e sem pagar. Nada é salvo: tudo roda no seu navegador. Para o mês inteiro, com nomes, férias e faltas, existe a versão completa da Sua Escala 5x2, por R$ ' + Planos.reais(PLANOS.mensal) + ' (1 mês, pagamento único, sem assinatura).'],
    ['A escala sai dentro da nova lei?', 'Sai com 2 folgas por semana para cada pessoa, no máximo 8 horas por dia e as horas da semana dentro do limite da data (42h a partir de 16/12/2026 e 40h a partir de 16/12/2027). No comércio, o domingo de folga entra em rodízio para cair pelo menos 1 vez a cada 3 semanas (Lei 10.101).'],
    ['Por que aparece "Caixa 1", "Caixa 2" e não o nome das pessoas?', 'A versão grátis não guarda nomes: mostra a semana por função e manda uma cópia para o seu e-mail. Na versão completa cada pessoa tem o próprio nome, vê a folga pelo link e a escala sai em PDF, imagem para o WhatsApp e planilha.'],
    ['Posso usar para mais de uma semana?', 'A versão grátis gera uma semana por vez. Na semana seguinte o rodízio de domingo muda de pessoa, e quem controla isso é você. A versão completa monta as 4 semanas e segura o rodízio sozinha.'],
  ];

  // ---------- início: em alta (todos os artigos à vista) e a nova lei explicada ----------
  const FAQ_LEI = [
    ['Quando a escala 5x2 passa a valer?', 'Em 16 de dezembro de 2026. A partir dessa data cada pessoa tem 2 folgas por semana e o limite cai de 44h para 42h semanais. Em 16 de dezembro de 2027 o limite cai para 40h.'],
    ['O salário pode ser reduzido?', 'Não. A emenda diminui a jornada sem reduzir o salário. O que muda é a conta do salário-hora: o divisor passa a ser 210 com 42h e 200 com 40h (Decreto 13.173/2026).'],
    ['Minha loja pode continuar abrindo no domingo?', 'Pode. A lei limita a jornada de cada pessoa, não o horário da loja. A equipe se reveza: no comércio, cada pessoa folga pelo menos 1 domingo a cada 3 semanas (Lei 10.101); mulheres, a cada 15 dias (CLT, art. 386).'],
    ['Preciso avisar o eSocial?', 'Sim. Todo contrato ativo precisa ser atualizado no eSocial até 15 de janeiro de 2027, com os dias de trabalho, as 2 folgas, os horários e a carga semanal.'],
  ];
  const vertical = a => `<article class="vert"><a href="/blog/${a.slug}"><img src="${a.miniatura}" width="480" height="252" alt="${esc(a.foto_alt || '')}" loading="lazy" decoding="async"><p class="etq">${esc(a.etiqueta)}</p><h3>${esc(a.titulo)}</h3><p class="fina">${esc(a.resumo)}</p></a></article>`;
  const capaPortal = () => {
    const [d, ...sub] = LT;
    if (!d) return '';
    return `<section class="wrap capa-portal" aria-label="Destaques">
<a class="manchete" href="/blog/${d.slug}"><img src="${d.foto}" width="1200" height="630" alt="${esc(d.foto_alt || '')}" fetchpriority="high" decoding="async"><p class="etq">${esc(d.etiqueta)}</p><h2>${esc(d.titulo)}</h2><p class="fina">${esc(d.resumo)}</p></a>
<div class="sub-manchetes">${sub.slice(0, 3).map((a, i) => `<a href="/blog/${a.slug}">${i ? '' : `<img src="${a.miniatura}" width="480" height="252" alt="${esc(a.foto_alt || '')}" decoding="async">`}<p class="etq">${esc(a.etiqueta)}</p><h3>${esc(a.titulo)}</h3></a>`).join('')}</div>
</section>`;
  };
  const ultimas = () => {
    const resto = LT.slice(4);
    if (!resto.length) return '';
    return `<section class="wrap ultimas" id="artigos"><div class="cab"><h2>Últimas</h2><a href="/blog">Todos os artigos</a></div>
<div class="grade3">${resto.slice(0, resto.length >= 3 ? Math.min(9, resto.length - resto.length % 3) : resto.length).map(vertical).join('')}</div>${blocoNoticias('A nova lei na imprensa')}</section>`;
  };
  const guiaLei = () => `<section class="lei" id="lei"><div class="wrap">
  <p class="etq">Especial, atualizado em dezembro de 2026</p>
  <h2>A nova lei da escala 5x2, do começo ao fim</h2>
  <p class="lei-sub">Tudo o que o dono de comércio, salão, restaurante ou farmácia precisa saber: quando foi aprovada, por que mudou, como funciona em outros países e o que fazer na sua empresa.</p>
  <nav class="lei-indice" aria-label="Neste guia"><a href="#lei-quando">Quando foi aprovada</a><a href="#lei-oque">O que muda</a><a href="#lei-porque">Por que mudou</a><a href="#lei-paises">Outros países</a><a href="#lei-pratica">Na prática</a><a href="#lei-fazer">O que fazer agora</a></nav>

  <div class="lei-bloco" id="lei-quando"><h3>Quando foi aprovada e quando vale</h3>
  <p>A <b>Emenda Constitucional 141/2026</b>, que veio da PEC 221/2019, foi promulgada pelo Congresso em <b>16 de outubro de 2026</b>. Ela muda o artigo 7º da Constituição e acaba com a escala 6x1 como regra geral. Depois dela vieram a decisão do STF, o decreto e a portaria que dizem como aplicar.</p>
  <ol class="linha">
    <li><time>16/10/2026</time><b>Congresso promulga a EC 141/2026</b><span>Fim da 6x1 como regra: 2 folgas por semana para cada pessoa.</span></li>
    <li><time>12/11/2026</time><b>STF mantém a data</b><span>O ministro Flávio Dino negou o adiamento pedido pela CNC e pela CNI. Decisão provisória: o plenário ainda vai julgar.</span></li>
    <li><time>19/11/2026</time><b>Decreto 13.173/2026</b><span>Confirma as datas e muda a conta do salário-hora (divisor 210 com 42h e 200 com 40h).</span></li>
    <li><time>23/11/2026</time><b>Portaria MTE 2.041/2026</b><span>Cada folga tem 24 horas e as duas ficam na mesma semana. Onde há trabalho no domingo, a escala de revezamento é mensal.</span></li>
    <li class="forte"><time>16/12/2026</time><b>Começa a valer: 42 horas e 2 folgas</b><span>O limite cai de 44h para 42h por semana.</span></li>
    <li><time>15/01/2027</time><b>Prazo do eSocial</b><span>Todo contrato ativo atualizado com os dias, as folgas, os horários e a carga semanal.</span></li>
    <li class="forte"><time>16/12/2027</time><b>40 horas por semana</b><span>Segunda e última etapa da redução.</span></li>
  </ol>
  <figure class="fig"><img src="/img/blog/fig-linha-tempo.webp" width="1200" height="482" alt="Linha do tempo: 44 horas até 15/12/2026, 42 horas a partir de 16/12/2026 e 40 horas a partir de 16/12/2027" loading="lazy" decoding="async"></figure></div>

  ${blocoVideo('blog-lei', 'A nova lei em 47 segundos')}
  <div class="lei-bloco" id="lei-oque"><h3>O que muda para a sua empresa</h3>
  <div class="lei-cartoes">
    <div><b>2 folgas por semana</b><p>Cada pessoa trabalha 5 dias e folga 2. Uma das folgas cai no domingo sempre que possível.</p></div>
    <div><b>8 horas por dia</b><p>As 8h são de trabalho, fora o almoço. Na transição, até 8h24 por dia em 5 dias, sem hora extra.</p></div>
    <div><b>42h, depois 40h</b><p>42 horas por semana a partir de 16/12/2026 e 40 horas a partir de 16/12/2027.</p></div>
    <div><b>Salário igual</b><p>A jornada diminui e o salário fica o mesmo. Hora extra continua existindo, com adicional mínimo de 50%.</p></div>
  </div>
  <figure class="fig"><img src="/img/blog/fig-6x1-5x2.webp" width="1200" height="467" alt="Comparação da semana na escala 6x1 e na escala 5x2" loading="lazy" decoding="async"></figure></div>

  <div class="lei-bloco" id="lei-porque"><h3>Por que a lei mudou</h3>
  <p>A escala 6x1 deixava o trabalhador com um único dia de descanso por semana, muitas vezes sem coincidir com o fim de semana da família. A discussão ganhou força com o movimento Vida Além do Trabalho e chegou ao Congresso pela PEC 221/2019. Os argumentos que pesaram foram a saúde e o descanso de quem trabalha, a convivência com a família e a ideia de que gente descansada rende mais e falta menos.</p>
  <p>Do lado das empresas, a preocupação foi o custo e a cobertura dos dias de mais movimento. Por isso a mudança veio em duas etapas (42h e depois 40h), com regra de transição, e o comércio continua podendo abrir no domingo com a equipe em rodízio.</p></div>

  <div class="lei-bloco" id="lei-paises"><h3>Já funciona em outros países?</h3>
  <p>O Brasil não é o primeiro a reduzir a jornada. Alguns exemplos:</p>
  <div class="lei-cartoes">
    <div><b>França · 35 horas</b><p>Desde 2000, a jornada legal é de 35 horas por semana. O que passa disso é hora extra.</p></div>
    <div><b>Chile · de 45 para 40 horas</b><p>Lei aprovada em 2023 reduz a jornada aos poucos, até chegar a 40 horas em 2028.</p></div>
    <div><b>Colômbia · de 48 para 42 horas</b><p>Lei de 2021 reduz 1 a 2 horas por ano, até 42 horas semanais em 2026.</p></div>
    <div><b>Reino Unido · teste de 4 dias</b><p>Em 2022, 61 empresas testaram a semana de 4 dias por 6 meses; a grande maioria decidiu continuar depois do teste.</p></div>
  </div>
  <p class="lei-nota">Em todos esses casos a mudança veio em etapas, como aqui. A lição é a mesma: quem organiza a escala com antecedência passa pela transição sem sufoco.</p></div>

  <div class="lei-bloco" id="lei-pratica"><h3>Como fica na prática</h3>
  <p>Pense numa loja que abre de segunda a sábado e no domingo. Antes, cada pessoa trabalhava 6 dias e folgava 1. Agora cada uma trabalha 5 e folga 2, e o domingo de folga roda entre a equipe. Para cobrir todos os dias com o mínimo de gente, as folgas não podem cair todas no mesmo dia: é aí que a escala precisa ser bem montada.</p>
  <figure class="fig"><img src="/img/blog/fig-rodizio-domingo.webp" width="1200" height="556" alt="Rodízio de domingo em 3 grupos ao longo de 4 semanas" loading="lazy" decoding="async"></figure>
  <p>Precisa de mais gente? Faça a conta: some quantas pessoas precisam estar trabalhando em cada dia da semana e divida por 5 (os dias que cada um trabalha). O resultado, arredondado para cima, é o mínimo de pessoas na equipe.</p>
  <figure class="fig"><img src="/img/blog/fig-conta-pessoas.webp" width="1200" height="415" alt="Conta de quantas pessoas a equipe precisa na escala 5x2" loading="lazy" decoding="async"></figure></div>

  <div class="lei-bloco" id="lei-fazer"><h3>O que fazer na sua empresa até 16/12</h3>
  <ol class="lei-passos">
    <li><b>Liste a equipe e os dias que abre.</b> Quantas pessoas em cada função e quantas precisam estar no dia de mais movimento.</li>
    <li><b>Monte a escala com 2 folgas para cada um.</b> Domingo em rodízio e no máximo 6 dias seguidos de trabalho.</li>
    <li><b>Confira as horas.</b> Até 42h por semana a partir de 16/12/2026 e 40h a partir de 16/12/2027.</li>
    <li><b>Mostre a escala para a equipe.</b> Cada pessoa precisa saber a própria folga com antecedência.</li>
    <li><b>Mande para o contador.</b> Ele atualiza os contratos no eSocial até 15/01/2027.</li>
  </ol>
  <div class="lei-cta"><img src="/img/mascote.svg" width="70" height="83" alt="" loading="lazy"><div><b>Quer ver como fica a sua?</b><p>O teste grátis monta 1 semana em 1 minuto. O app completo monta o mês inteiro com o nome de cada pessoa.</p></div><a class="btn" href="#teste">Fazer o teste grátis</a></div>
  <p class="aviso-info">Fontes: Constituição Federal, art. 7º (redação da EC 141/2026), Decreto 13.173/2026, Portaria MTE 2.041/2026, Lei 10.101/2000 e CLT. Conteúdo informativo: confira com o seu contador e a convenção coletiva da sua categoria.</p></div>
</div></section>`;
  function gerador(req, rota) {
    const h1 = h1Para(req.query);
    const hoje = new Date().toISOString().slice(0, 10);
    const dow = (new Date(hoje + 'T12:00:00Z').getUTCDay() + 6) % 7;
    const seg1 = Escala.somaDias(hoje, dow === 0 ? 0 : 7 - dow);
    const semanas = Array.from({ length: 8 }, (_, i) => Escala.somaDias(seg1, i * 7));
    const br = d => d.slice(8) + '/' + d.slice(5, 7);
    const inicio = rota === '/';
    const capa = inicio ? capaPortal() : '';
    const corpo = capa + `<section class="hero-g${inicio ? ' teste' : ''}" id="teste"><div class="wrap g-grid">
  <div class="g-txt">${inicio ? `
    <p class="etq etq-claro">Teste grátis, sem cadastro</p>
    <h1>${esc(h1)}</h1>
    <p class="sub">Responda 3 perguntas e veja a semana da sua equipe com 2 folgas para cada pessoa. Sem nome de funcionário: só a função e quantas pessoas tem. Nada fica salvo.</p>
  </div>` : `
    <p class="etq etq-claro">Grátis · sem cadastro · nada fica salvo</p>
    <h1>${esc(h1)}</h1>
    <p class="sub">Responda 3 perguntas e veja a semana da sua equipe com <b>2 folgas para cada pessoa</b><span class="so-pc">, domingo em rodízio e as horas dentro da nova lei (EC 141/2026)</span>.</p>
    <ul class="g-lim" aria-label="Limites da versão grátis"><li>1 semana</li><li>Até 10 pessoas</li><li>Sem nomes</li><li>Cópia no seu e-mail</li></ul>
    <img class="g-masc" src="/img/mascote.svg" width="150" height="177" alt="Escalinha, a mascote da Sua Escala 5x2">
  </div>`}
  <form id="gerador" class="g-card passo-1" novalidate data-site="${esc(SITE)}" data-pago="${pago('gerador', 'resultado')}" data-checkout="${esc(PLANOS.checkout.mensal)}?utm_source=blog&amp;utm_medium=teste-gratis&amp;utm_campaign=resultado" data-preco="${Planos.reais(PLANOS.mensal)}" data-app="${esc(APP_URL)}">
    <ol class="g-passos" aria-label="Etapas"><li class="on">Dias</li><li>Equipe</li><li>Horas</li></ol>
    <fieldset data-p="1"><legend>Que tipo de negócio e que dias abre?</legend>
      <label for="gSetor">Tipo de negócio</label>
      <select id="gSetor">${SET.map(([k, s]) => `<option value="${k}"${k === 'varejo' ? ' selected' : ''}>${esc(s.nome)}</option>`).join('')}</select>
      <p class="g-rot" id="gDiasRot">Dias que abre</p>
      <div class="g-dias" role="group" aria-labelledby="gDiasRot">${Escala.DIAS.map((d, i) => `<button type="button" data-dia="${i}" aria-pressed="true">${d}</button>`).join('')}</div>
      <p class="g-dica" id="gDomingo"></p>
      <div class="g-nav"><button type="button" class="btn g-prox">Continuar</button></div>
    </fieldset>
    <fieldset data-p="2"><legend>Quantas pessoas em cada função?</legend>
      <p class="g-dica">Conte todo mundo, de todos os turnos. Ao lado, quantas dessa função precisam estar trabalhando por dia.</p>
      <div id="gFuncoes" class="g-funcoes"></div>
      <p class="g-total" aria-live="polite"><b id="gTotal">0</b> de 10 pessoas <span>(limite da versão grátis)</span></p>
      <div class="g-nav"><button type="button" class="link g-volta">Voltar</button><button type="button" class="btn g-prox">Continuar</button></div>
    </fieldset>
    <fieldset data-p="3"><legend>Horas por dia e semana</legend>
      <label for="gHoras">Horas de trabalho por dia (fora o almoço)</label>
      <select id="gHoras"><option value="8">8h por dia · 40h na semana (recomendado)</option><option value="7">7h por dia · 35h na semana</option><option value="6">6h por dia · 30h na semana</option><option value="5">5h por dia · 25h na semana</option><option value="4">4h por dia · 20h na semana</option></select>
      <div class="g-2"><div><label for="gSemana">Semana</label><select id="gSemana">${semanas.map((s, i) => `<option value="${s}"${i ? '' : ' selected'}>${br(s)} a ${br(Escala.somaDias(s, 6))}</option>`).join('')}</select></div>
        <div><label for="gUf">Estado <small>(feriados)</small></label><select id="gUf"><option value="">Só nacionais</option>${Escala.UFS.map(u => `<option>${u}</option>`).join('')}</select></div></div>
      <details class="g-mais"><summary>Horário de abrir e fechar, e feriados da semana</summary>
      <div class="g-2"><div><label for="gAbre">Abre às</label><input id="gAbre" type="time" value="10:00"></div><div><label for="gFecha">Fecha às</label><input id="gFecha" type="time" value="22:00"></div></div>
      <div id="gFeriados" class="g-feriados"></div></details>
      <p class="g-dica" id="gLimite"></p>
      <div class="g-nav"><button type="button" class="link g-volta">Voltar</button><button type="submit" class="btn btn-gerar">Gerar minha escala grátis</button></div>
    </fieldset>
    <p class="g-erro" id="gErro" role="alert"></p>
  </form>
</div></section>
<section id="resultado" class="resultado wrap" hidden aria-live="polite"></section>
${inicio ? '' : `<section class="wrap faixa">
  <div class="tres">
    <div><b>1</b><h2>Dias e equipe</h2><p>Escolha os dias que abre e quantas pessoas tem em cada função. Sem digitar nomes.</p></div>
    <div><b>2</b><h2>A semana sai pronta</h2><p>Cada pessoa trabalha 5 dias e folga 2. O mínimo de gente por dia é respeitado.</p></div>
    <div><b>3</b><h2>Receba no e-mail</h2><p>A semana vai para o seu e-mail. Para imprimir e mandar no grupo da equipe, use o app completo.</p></div>
  </div>
</section>`}
${inicio ? ultimas() + LOC.blocoHome() + guiaLei() : `<section class="wrap recentes"><div class="cab"><h2>Para entender a nova lei</h2><a href="/blog">Ver todos os artigos</a></div><div class="cartoes">${['escala-5x2-fim-da-6x1', 'como-fazer-escala-5x2', 'domingo-escala-5x2-comercio'].map(s => PT.get(s)).filter(Boolean).map(cartao).join('')}</div></section>`}
<section class="wrap duvidas" id="perguntas"><h2>Perguntas frequentes</h2><div class="duv-grade">${(inicio ? FAQ_G.concat(FAQ_LEI) : FAQ_G).map(([p, r]) => `<details><summary>${esc(p)}</summary><p>${esc(r)}</p></details>`).join('')}</div>
<p class="aviso-info">Este conteúdo é informativo; confira com seu contador. A convenção coletiva da sua categoria pode ter regras próprias.</p></section>`;
    const dados = [
      { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Gerador de escala 5x2 grátis', url: BLOG_URL + rota, applicationCategory: 'BusinessApplication', operatingSystem: 'Web', inLanguage: 'pt-BR', isAccessibleForFree: true,
        description: 'Monte grátis uma semana de escala 5x2 para até 10 pessoas, com 2 folgas por semana, rodízio de domingo e as horas dentro da EC 141/2026.', offers: { '@type': 'Offer', price: '0', priceCurrency: 'BRL' },
        publisher: { '@type': 'Organization', name: 'Sua Escala 5x2', url: APP_URL + '/' } },
      { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: (inicio ? FAQ_G.concat(FAQ_LEI) : FAQ_G).map(([p, r]) => ({ '@type': 'Question', name: p, acceptedAnswer: { '@type': 'Answer', text: r } })) },
      ...(inicio ? [{ '@context': 'https://schema.org', '@type': 'WebSite', name: 'Blog Sua Escala 5x2', url: BLOG_URL + '/', inLanguage: 'pt-BR' },
        { '@context': 'https://schema.org', '@type': 'Organization', name: 'Sua Escala 5x2', url: APP_URL + '/', logo: APP_URL + '/img/icone-512.png',
          sameAs: ['https://play.google.com/store/apps/details?id=com.suaescala5x2.app'] }] : []),
    ];
    return pagina({ aba: inicio ? 'Escala 5x2 grátis: gerador e blog da nova lei' : 'Gerador de escala 5x2 grátis | Sua Escala 5x2', rota,
      desc: inicio ? 'Notícias e guia da escala 5x2 (EC 141/2026, fim da 6x1) para pequenos negócios, com gerador grátis: a semana da sua equipe com 2 folgas em 1 minuto.' : 'Gere grátis a escala 5x2 da sua equipe: responda 3 perguntas e veja a semana com 2 folgas para cada um, domingo em rodízio e as horas da EC 141/2026.',
      og: '/img/blog/og-gerador.jpg', ogAlt: 'Gerador de escala 5x2 grátis', dados, corpo,
      scripts: `<script src="/scheduler.js?v=${v}" defer></script>\n<script src="/carregando.js?v=${v}" defer></script>\n<script src="/gerador.js?v=${v}" defer></script>\n` });
  }

  // ---------- lista de artigos ----------
  function lista() {
    const corpo = `<section class="cab-blog"><div class="wrap"><nav class="trilha" aria-label="Você está em"><a href="/">Início</a><span aria-hidden="true">›</span><span aria-current="page">Blog</span></nav>
  <h1>Blog da escala 5x2</h1><p class="sub">O fim da 6x1 explicado sem juridiquês: folgas, domingo, feriado, horas e como montar a escala do seu negócio.</p></div></section>
<div class="wrap duas"><section><div class="cartoes lista">${LT.map(cartao).join('')}</div>${blocoNoticias()}</section>
<aside class="lado">${ladoGerador}${blocoVideo('blog-lei', 'A nova lei em 47 segundos')}</aside></div>`;
    return pagina({ aba: 'Blog da escala 5x2: o fim da 6x1 sem juridiquês', rota: '/blog', corpo,
      desc: 'Artigos sobre a escala 5x2 e a EC 141/2026: como fazer a escala, domingo no comércio, jornada de 42h, feriados, banco de horas e exemplos por tipo de negócio.',
      dados: [
        { '@context': 'https://schema.org', '@type': 'Blog', name: 'Blog Sua Escala 5x2', url: BLOG_URL + '/blog', inLanguage: 'pt-BR',
          blogPost: LT.map(a => ({ '@type': 'BlogPosting', headline: a.titulo, url: `${BLOG_URL}/blog/${a.slug}`, datePublished: a.publicado, dateModified: a.atualizado })) },
        { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Início', item: BLOG_URL + '/' }, { '@type': 'ListItem', position: 2, name: 'Blog', item: BLOG_URL + '/blog' }] },
      ] });
  }

  // ---------- artigo ----------
  function artigo(a) {
    const url = `${BLOG_URL}/blog/${a.slug}`, og = MIDIA[a.slug] ? `/img/blog/og-${a.slug}.jpg` : a.foto;
    const rel = (a.relacionados || []).map(s => PT.get(s)).filter(Boolean);
    const corpo = `<article class="artigo">
<div class="wrap duas"><div class="art-main">
<header class="cab-art">
  <nav class="trilha" aria-label="Você está em"><a href="/">Início</a><span aria-hidden="true">›</span><a href="/blog">Blog</a><span aria-hidden="true">›</span><span aria-current="page">${esc(a.curto || a.titulo)}</span></nav>
  <p class="etq">${esc(a.etiqueta)}</p>
  <h1>${esc(a.h1 || a.titulo)}</h1>
  <p class="sub">${esc(a.resumo)}</p>
  <p class="meta"><b>Por Equipe Sua Escala 5x2</b><span><time datetime="${a.atualizado}">Atualizado em ${dataBr(a.atualizado)}</time>, ${a.minutos} min de leitura</span></p>
  ${a.fonte_url ? `<p class="fonte-not">Resumo da notícia publicada por <a href="${esc(a.fonte_url)}" target="_blank" rel="noopener nofollow">${esc(a.fonte_nome)}</a>. Leia a matéria original na fonte.</p>` : ''}
</header>
<figure class="art-foto"><img src="${a.foto}" width="1200" height="630" alt="${esc(a.foto_alt || '')}" fetchpriority="high" decoding="async"><figcaption>${esc(a.foto_alt ? a.foto_alt + '. ' : '')}${esc(a.foto_credito || 'Foto: Pexels')}</figcaption></figure>
<div class="texto">
  <nav class="indice" aria-label="Neste artigo"><p>Neste artigo</p><ol>${a.indice.map(i => `<li><a href="#${i.id}">${esc(i.t)}</a></li>`).join('')}${a.faq.length ? '<li><a href="#perguntas">Perguntas frequentes</a></li>' : ''}</ol></nav>
  ${a.corpo}
  ${blocoNoticias('A nova lei na imprensa')}
  ${a.fonte_url ? `<p class="fonte-not">Fonte: <a href="${esc(a.fonte_url)}" target="_blank" rel="noopener nofollow">${esc(a.fonte_nome)}</a></p>` : ''}
  ${a.faq.length ? `<section class="faq" aria-labelledby="perguntas"><h2 id="perguntas">Perguntas frequentes</h2>${a.faq.map(([p, r]) => `<details><summary>${esc(p)}</summary><p>${r}</p></details>`).join('')}</section>` : ''}
  <p class="aviso-info">Este conteúdo é informativo; confira com seu contador. A convenção coletiva da sua categoria pode ter regras próprias. ${a.base ? `Base: ${esc(a.base)}.` : ''}</p>
  ${blocoPago('artigo', a.slug)}
  ${rel.length ? `<section class="relacionados"><h2>Leia também</h2><div class="cartoes">${rel.map(cartao).join('')}</div></section>` : ''}
</div></div>
<aside class="lado">${ladoGerador}${miniLista(LT.filter(x => x.slug !== a.slug).slice(0, 5), 'Mais lidas')}${LOC.ladoArtigo(a.titulo + ' ' + (a.categoria || ''))}</aside>
</div>
</article>`;
    return pagina({ aba: a.aba, desc: a.descricao, rota: `/blog/${a.slug}`, og, ogAlt: a.titulo, tipo: 'article', corpo,
      dados: [
        { '@context': 'https://schema.org', '@type': a.tipo === 'noticia' ? 'NewsArticle' : 'Article', headline: a.titulo, description: a.descricao, image: [...new Set([BLOG_URL + og, BLOG_URL + a.foto])], inLanguage: 'pt-BR', articleSection: a.etiqueta, isAccessibleForFree: true,
          datePublished: a.publicado, dateModified: a.atualizado, wordCount: a.palavras, mainEntityOfPage: { '@type': 'WebPage', '@id': url },
          author: { '@type': 'Organization', name: 'Equipe Sua Escala 5x2', url: APP_URL + '/' },
          publisher: { '@type': 'Organization', name: 'Sua Escala 5x2', url: APP_URL + '/', logo: { '@type': 'ImageObject', url: APP_URL + '/img/icone-512.png' } } },
        { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Início', item: BLOG_URL + '/' }, { '@type': 'ListItem', position: 2, name: 'Blog', item: BLOG_URL + '/blog' },
          { '@type': 'ListItem', position: 3, name: a.titulo, item: url }] },
        ...videoLd(a),
        { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: a.faq.map(([p, r]) => ({ '@type': 'Question', name: p, acceptedAnswer: { '@type': 'Answer', text: r.replace(/<[^>]+>/g, '') } })) },
      ] });
  }

  // o vídeo de cada artigo (o mesmo de comFiguras) para o Google mostrar nos resultados de vídeo
  function videoLd(a) {
    const [, v = 'blog-lei', t = 'A nova lei em 47 segundos'] = MIDIA[a.slug] || [];
    return [{ '@context': 'https://schema.org', '@type': 'VideoObject', name: t, description: `${t}. Vídeo do artigo "${a.titulo}".`, inLanguage: 'pt-BR',
      thumbnailUrl: [`${BLOG_URL}/video/${v}.jpg`], contentUrl: `${BLOG_URL}/video/${v}.mp4`, uploadDate: a.publicado + 'T09:00:00-03:00' }];
  }

  function naoAchou(res) {
    res.status(404).type('html').set('Cache-Control', 'no-store').send(pagina({ aba: 'Página não encontrada | Blog Sua Escala 5x2', rota: '/404', robots: 'noindex',
      desc: 'Esta página não existe.', corpo: `<section class="cab-blog"><div class="wrap"><h1>Esta página não existe</h1><p class="sub">O endereço pode ter mudado. Veja os artigos ou gere sua escala grátis.</p></div></section><section class="wrap"><div class="cartoes lista">${LT.slice(0, 3).map(cartao).join('')}</div>${blocoGerador}</section>` }));
  }

  // ---------- notícias (uma por dia, com a fonte original) ----------
  function noticias() {
    const N = LT.filter(a => a.tipo === 'noticia');
    const corpo = `<section class="cab-blog"><div class="wrap"><nav class="trilha" aria-label="Você está em"><a href="/">Início</a><span aria-hidden="true">›</span><span aria-current="page">Notícias</span></nav>
  <h1>Notícias da escala e da CLT</h1><p class="sub">Todo dia, o que saiu sobre a escala 5x2, a jornada e as leis do trabalho, resumido em poucas linhas e com o link da matéria original.</p></div></section>
<div class="wrap duas"><section>${N.length ? `<div class="cartoes lista">${N.map(cartao).join('')}</div>` : '<p class="sub">As primeiras notícias chegam em breve.</p>'}${blocoNoticias('A nova lei na imprensa')}</section>
<aside class="lado">${ladoGerador}</aside></div>`;
    return pagina({ aba: 'Notícias da escala 5x2 e da CLT | Sua Escala 5x2', rota: '/noticias', corpo,
      desc: 'Notícias do dia sobre a escala 5x2, o fim da 6x1, jornada, folgas e leis do trabalho, resumidas e com o link da fonte original.',
      dados: [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Notícias da escala e da CLT', url: BLOG_URL + '/noticias', inLanguage: 'pt-BR',
        hasPart: N.slice(0, 30).map(a => ({ '@type': 'NewsArticle', headline: a.titulo, url: `${BLOG_URL}/blog/${a.slug}`, datePublished: a.publicado })) }] });
  }

  // ---------- rotas (só no Host do blog) ----------
  const r = express.Router({ strict: false });
  const html = (chave, fn) => (req, res) => {
    const k = chave + (chave.startsWith('g:') ? h1Para(req.query) : '');
    let h = PRODUCAO && cache.get(k);
    if (!h) { h = fn(req); cache.set(k, h); }
    res.type('html').set('Cache-Control', PRODUCAO ? 'public, max-age=300' : 'no-store').send(h);
  };
  r.get('/', html('g:/', req => gerador(req, '/')));
  r.get(['/gerador', '/gerador/'], html('g:/gerador', req => gerador(req, '/gerador')));
  r.get('/blog', html('lista', lista));
  r.get(['/noticias', '/noticias/'], html('noticias', noticias));
  r.get('/blog/', (req, res) => res.redirect(301, '/blog'));
  r.get('/blog/:slug', (req, res) => {
    const a = PT.get(String(req.params.slug).toLowerCase());
    if (!a) return naoAchou(res);
    html('a:' + a.slug, () => artigo(a))(req, res);
  });
  r.get(['/escala-5x2', '/escala-5x2/'], html('loc:indice', () => LOC.indice()));
  r.get('/escala-5x2/:slug', (req, res) => {
    const fn = LOC.PAGINAS.get(String(req.params.slug).toLowerCase());
    if (!fn) return naoAchou(res);
    html('loc:' + req.params.slug.toLowerCase(), fn)(req, res);
  });
  r.get('/blog/foto/:arq', async (req, res) => {
    const slug = String(req.params.arq).replace(/\.webp$/, '');
    if (!q || !/^[a-z0-9-]{3,80}$/.test(slug)) return res.status(404).end();
    const { rows } = await q("select foto, foto_tipo from blog_posts where slug=$1 and status='publicado' and foto is not null", [slug]).catch(() => ({ rows: [] }));
    if (!rows[0]) return res.status(404).end();
    res.type(rows[0].foto_tipo || 'image/webp').set('Cache-Control', 'public, max-age=86400').send(rows[0].foto);
  });
  r.get('/gerador.js', (_req, res) => res.type('application/javascript').set('Cache-Control', PRODUCAO ? 'public, max-age=600' : 'no-store').send(JS_GERADOR));
  const naoCopiar = (seg ? seg.ROBOTS_BLOQUEADOS : []).map(b => `User-agent: ${b}\nDisallow: /\n\n`).join('');
  const IAS = ['GPTBot','OAI-SearchBot','ChatGPT-User','Google-Extended','GoogleOther','PerplexityBot','Perplexity-User','ClaudeBot','Claude-SearchBot','Claude-User','anthropic-ai','Bingbot','Applebot','Applebot-Extended','meta-externalagent','CCBot','DuckAssistBot','Amazonbot'];
  r.get('/robots.txt', (_req, res) => res.type('text/plain').send(`${naoCopiar}${IAS.map(b => 'User-agent: ' + b).join('\n')}\nUser-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${BLOG_URL}/sitemap.xml\n`));
  // o mesmo resumo para IAs do site principal (com os artigos)
  r.get('/llms.txt', (_req, res) => res.type('text/plain').set('Cache-Control', 'public, max-age=3600').send(`# Blog Sua Escala 5x2

> Blog e gerador grátis da Sua Escala 5x2, o sistema brasileiro que monta a escala 5x2 das empresas dentro da nova lei (EC 141/2026, fim da escala 6x1). Artigos em português, sem juridiquês, para donos de pequenos negócios. Sistema completo: ${APP_URL}/ (resumo para IAs: ${APP_URL}/llms.txt)

## Ferramenta grátis
- [Teste grátis da escala 5x2](${BLOG_URL}/#teste): 1 semana, até 10 pessoas, sem cadastro e sem nomes de funcionários.

## Artigos
${LT.map(a => `- [${a.titulo}](${BLOG_URL}/blog/${a.slug}): ${a.resumo}`).join('\n')}

## Por estado e por tipo de negócio
${LOC.llms()}
`));
  r.get('/sitemap.xml', (_req, res) => {
    const hoje = LT.reduce((m, a) => a.atualizado > m ? a.atualizado : m, '2026-11-01');
    const itens = [['/', hoje, '1.0'], ['/gerador', hoje, '0.9'], ['/blog', hoje, '0.8'], ['/noticias', hoje, '0.8'], ...LT.map(a => [`/blog/${a.slug}`, a.atualizado, '0.7', a.foto]), ...LOC.rotas().map(u => [u, hoje, '0.6'])];
    const img = f => f ? `<image:image><image:loc>${BLOG_URL}${esc(f)}</image:loc></image:image>` : '';
    res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${itens.map(([u, d, p, f]) => `  <url><loc>${BLOG_URL}${u}</loc><lastmod>${d}</lastmod><priority>${p}</priority>${img(f)}</url>`).join('\n')}\n</urlset>\n`);
  });
  // o que o blog usa do app (imagens, motor da escala, rastreio, API) segue normal; o resto das páginas do app fica no domínio principal
  const DO_APP = /^\/(api\/|img\/|video\/|rastreio\.js$|sem-zoom\.js$|pixel\.js$|scheduler\.js$|carregando\.js$|suporte\.js$|suporte\/faq-vendas\.js$)/;
  r.use((req, res, next) => {
    if (DO_APP.test(req.path) || !['GET', 'HEAD'].includes(req.method)) return next();
    if (req.path.startsWith('/blog/')) return naoAchou(res);
    res.redirect(301, APP_URL + req.originalUrl);
  });

  recarrega(); setInterval(recarrega, 5 * 60e3).unref();
  return { rotas: (req, res, next) => (ehBlog(req) ? r(req, res, next) : next()), ehBlog, get ARTIGOS() { return LT; }, h1Para, recarrega, BLOG_URL };
};
module.exports.ARTIGOS = LISTA;
module.exports.h1Para = h1Para;
