// Artigos automáticos do blog: guardados na tabela blog_posts e somados aos de artigos.js sem republicar o site.
// Publicação: POST /api/blog/posts com o cabeçalho x-blog-token = BLOG_TOKEN (usado pela tarefa agendada que escreve 1 artigo por dia).
// O /admin lista e tira do ar (PATCH /api/admin/blog/:slug).
const crypto = require('crypto');

// HTML do corpo: só as tags de texto que o blog usa; atributos só href (link) e src/alt/width/height (imagem nossa)
const TAGS = new Set(['p', 'h2', 'h3', 'ul', 'ol', 'li', 'strong', 'b', 'em', 'i', 'a', 'blockquote', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'figure', 'img', 'figcaption', 'br', 'small']);
const escAttr = v => String(v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function limpaHtml(html) {
  let s = String(html || '').slice(0, 80000).replace(/<(script|style|iframe|object|embed|svg|math|template|noscript)[\s\S]*?<\/\1\s*>/gi, '').replace(/<!--[\s\S]*?-->/g, '');
  s = s.replace(/<\/?([a-zA-Z0-9]+)([^>]*)>/g, (tag, nome, attrs) => {
    nome = nome.toLowerCase();
    if (!TAGS.has(nome)) return '';
    if (tag.startsWith('</')) return nome === 'img' || nome === 'br' ? '' : `</${nome}>`;
    const at = {}; String(attrs).replace(/([a-zA-Z-]+)\s*=\s*("([^"]*)"|'([^']*)')/g, (_, k, __, a, b) => { at[k.toLowerCase()] = a ?? b; });
    if (nome === 'a') {
      const h = String(at.href || '').trim();
      if (!/^(https?:\/\/|\/(?!\/)|#)/i.test(h)) return '<a>';
      const fora = /^https?:\/\//i.test(h) && !/^https?:\/\/([a-z0-9-]+\.)*suaescala5x2\.com(\/|$)/i.test(h);
      return `<a href="${escAttr(h)}"${fora ? ' rel="noopener nofollow" target="_blank"' : ''}>`;
    }
    if (nome === 'img') {
      const src = String(at.src || '');
      if (!/^\/(img\/blog\/[a-z0-9-]+\.(webp|jpg|png)|blog\/foto\/[a-z0-9-]+\.webp)$/i.test(src)) return '';
      const n = v => (/^\d{1,4}$/.test(String(v || '')) ? ` ${v}` : '');
      return `<img src="${escAttr(src)}" alt="${escAttr(at.alt || '')}"${at.width && n(at.width) ? ` width="${at.width}"` : ''}${at.height && n(at.height) ? ` height="${at.height}"` : ''} loading="lazy" decoding="async">`;
    }
    return nome === 'br' ? '<br>' : `<${nome}>`;
  });
  return s.replace(/<(?![a-z/])/gi, '&lt;').trim();
}
const texto = (v, max) => String(v ?? '').replace(/<[^>]*>/g, '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);

function foto(b64) {
  if (!b64) return null;
  const buf = Buffer.from(String(b64).replace(/^data:[^,]+,/, ''), 'base64');
  if (buf.length < 2000 || buf.length > 900 * 1024) return { erro: 'A foto precisa ter entre 2 KB e 900 KB.' };
  if (buf.slice(0, 4).toString() === 'RIFF' && buf.slice(8, 12).toString() === 'WEBP') return { buf, tipo: 'image/webp' };
  if (buf[0] === 0xff && buf[1] === 0xd8) return { buf, tipo: 'image/jpeg' };
  return { erro: 'A foto precisa ser WEBP ou JPEG.' };
}

function validar(b) {
  const p = {
    slug: String(b.slug || '').toLowerCase(), titulo: texto(b.titulo, 110), curto: texto(b.curto, 60) || null, h1: texto(b.h1, 140) || null,
    etiqueta: texto(b.etiqueta, 30) || 'Nova lei', resumo: texto(b.resumo, 320), descricao: texto(b.descricao, 155), corpo: limpaHtml(b.corpo),
    faq: (Array.isArray(b.faq) ? b.faq : []).slice(0, 8).map(x => [texto(x?.[0], 200), texto(x?.[1], 900)]).filter(x => x[0] && x[1]),
    base: texto(b.base, 300) || null, relacionados: (Array.isArray(b.relacionados) ? b.relacionados : []).map(String).filter(s => /^[a-z0-9-]{3,80}$/.test(s)).slice(0, 3),
    foto_alt: texto(b.foto_alt, 200) || null, foto_credito: texto(b.foto_credito, 120) || null,
    tipo: b.tipo === 'noticia' ? 'noticia' : 'artigo', fonte_url: texto(b.fonte_url, 400) || null, fonte_nome: texto(b.fonte_nome, 80) || null,
  };
  if (p.tipo === 'noticia') {
    // notícia: resumo de uma matéria real, sempre com o link da fonte
    if (!/^https:\/\/[^\s"<>]+$/.test(p.fonte_url || '') || !p.fonte_nome) return { erro: 'Notícia precisa da fonte (fonte_url https e fonte_nome).' };
    if (!b.etiqueta) p.etiqueta = 'Notícia';
  } else { p.fonte_url = null; p.fonte_nome = null; }
  if (!/^[a-z0-9]+(-[a-z0-9]+){1,12}$/.test(p.slug) || p.slug.length > 80) return { erro: 'Slug inválido (só letras minúsculas, números e hífen).' };
  if (p.titulo.length < 15) return { erro: 'Título curto demais.' };
  if (p.resumo.length < 40 || p.descricao.length < 50) return { erro: 'Resumo ou descrição curtos demais.' };
  const minP = p.tipo === 'noticia' ? 180 : 400, minH = p.tipo === 'noticia' ? 2 : 3;
  if (p.corpo.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length < minP) return { erro: `O texto precisa ter pelo menos ${minP} palavras.` };
  if ((p.corpo.match(/<h2>/g) || []).length < minH) return { erro: `O texto precisa ter pelo menos ${minH} subtítulos (h2).` };
  if (/vital[ií]cio|garant(?:ia) (de 7|incondicional)/i.test(p.corpo + p.resumo + p.titulo)) return { erro: 'Texto com termo proibido pelas regras do blog.' };
  return { p };
}

const iguais = (a, b) => { const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || '')); return x.length === y.length && x.length > 0 && crypto.timingSafeEqual(x, y); };

module.exports = function posts({ app, q, limite, admin, erro, blog, slugsFixos }) {
  const TOKEN = process.env.BLOG_TOKEN || '';
  const autor = (req, res, next) => (TOKEN.length >= 32 && iguais(req.get('x-blog-token'), TOKEN) ? next() : res.status(401).json({ erro: 'Token do blog inválido.' }));

  // lista pública (títulos e datas) para a tarefa diária não repetir assunto
  app.get('/api/blog/posts', limite(60), erro(async (_req, res) => {
    const { rows } = await q("select slug, titulo, etiqueta, tipo, fonte_url, resumo, to_char(publicado at time zone 'America/Sao_Paulo','YYYY-MM-DD') publicado from blog_posts where status='publicado' order by publicado desc limit 500");
    res.json({ fixos: blog.ARTIGOS.map(a => ({ slug: a.slug, titulo: a.titulo, etiqueta: a.etiqueta, publicado: a.publicado })), automaticos: rows });
  }));
  // notícias para a tela Notícias do app (e quem mais quiser): as últimas 30, com a fonte original
  app.get('/api/noticias', limite(120), erro(async (_req, res) => {
    const { rows } = await q(`select slug, titulo, resumo, fonte_url, fonte_nome, foto is not null tem_foto, extract(epoch from atualizado)::bigint versao,
      to_char(publicado at time zone 'America/Sao_Paulo','YYYY-MM-DD') publicado from blog_posts where status='publicado' and tipo='noticia' and publicado <= now() order by publicado desc limit 30`);
    res.set('Cache-Control', 'public, max-age=300').json(rows.map(r => ({ slug: r.slug, titulo: r.titulo, resumo: r.resumo, publicado: r.publicado, fonte_url: r.fonte_url, fonte_nome: r.fonte_nome,
      url: `${blog.BLOG_URL}/blog/${r.slug}`, foto: r.tem_foto ? `${blog.BLOG_URL}/blog/foto/${r.slug}.webp?v=${r.versao}` : null })));
  }));
  app.post('/api/blog/posts', limite(20), autor, erro(async (req, res) => {
    const v = validar(req.body || {});
    if (v.erro) return res.status(400).json({ erro: v.erro });
    const p = v.p;
    if (slugsFixos.has(p.slug)) return res.status(409).json({ erro: 'Já existe um artigo fixo com esse slug.' });
    const f = foto(req.body.foto);
    if (f?.erro) return res.status(400).json({ erro: f.erro });
    await q(`insert into blog_posts (slug, titulo, curto, h1, etiqueta, resumo, descricao, corpo, faq, base, relacionados, foto, foto_tipo, foto_alt, foto_credito, tipo, fonte_url, fonte_nome)
      values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
      on conflict (slug) do update set titulo=$2, curto=$3, h1=$4, etiqueta=$5, resumo=$6, descricao=$7, corpo=$8, faq=$9, base=$10, relacionados=$11,
        foto=coalesce($12, blog_posts.foto), foto_tipo=coalesce($13, blog_posts.foto_tipo), foto_alt=coalesce($14, blog_posts.foto_alt), foto_credito=coalesce($15, blog_posts.foto_credito),
        tipo=$16, fonte_url=$17, fonte_nome=$18, status='publicado', atualizado=now()`,
      [p.slug, p.titulo, p.curto, p.h1, p.etiqueta, p.resumo, p.descricao, p.corpo, JSON.stringify(p.faq), p.base, JSON.stringify(p.relacionados), f?.buf || null, f?.tipo || null, p.foto_alt, p.foto_credito, p.tipo, p.fonte_url, p.fonte_nome]);
    await blog.recarrega();
    res.json({ ok: true, url: `${blog.BLOG_URL}/blog/${p.slug}` });
  }));
  // /admin: ver e tirar do ar
  app.get('/api/admin/blog', admin, erro(async (_req, res) => {
    const { rows } = await q("select slug, titulo, etiqueta, status, publicado, atualizado, length(corpo) tamanho from blog_posts order by publicado desc limit 300");
    res.json({ url: blog.BLOG_URL, posts: rows });
  }));
  app.patch('/api/admin/blog/:slug', admin, erro(async (req, res) => {
    const st = req.body?.status === 'publicado' ? 'publicado' : 'fora';
    const { rowCount } = await q('update blog_posts set status=$2, atualizado=now() where slug=$1', [String(req.params.slug), st]);
    if (!rowCount) return res.status(404).json({ erro: 'Artigo não encontrado.' });
    await blog.recarrega();
    res.json({ ok: true, status: st });
  }));
};
module.exports.limpaHtml = limpaHtml;
module.exports.validar = validar;
