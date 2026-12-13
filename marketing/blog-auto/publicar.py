#!/usr/bin/env python3
"""Publica 1 artigo ou notícia no blog (tarefa diária).
Uso: BLOG_TOKEN=... python3 publicar.py artigo.json CATEGORIA
artigo.json: slug, titulo, curto, h1, etiqueta, resumo, descricao, corpo (HTML: p, h2, h3, ul, ol, li, strong, a, table),
faq [[pergunta, resposta]], base, relacionados [slugs].  CATEGORIA: uma chave de fotos.json.
Notícia: "tipo": "noticia", "fonte_url" (https da matéria original), "fonte_nome" (ex.: "Agência Gov");
mínimo 180 palavras e 2 h2, faq e base opcionais. Aparece em /noticias do blog e na aba Notícias do app.
A foto (real, do Pexels) é baixada, recortada em 1200x630 e enviada junto."""
import json, sys, os, io, base64, urllib.request
SITE = os.environ.get('SITE', 'https://suaescala5x2.com')
AQUI = os.path.dirname(os.path.abspath(__file__))
art = json.load(open(sys.argv[1], encoding='utf-8')); cat = sys.argv[2]
fotos = json.load(open(os.path.join(AQUI, 'fotos.json'), encoding='utf-8'))
if cat not in fotos or cat.startswith('_'): sys.exit('Categoria desconhecida: ' + cat)
UA = {'User-Agent': 'Mozilla/5.0 (blog suaescala5x2)'}
lista = json.load(urllib.request.urlopen(urllib.request.Request(SITE + '/api/blog/posts', headers=UA), timeout=30))
n = len(lista.get('automaticos', []))
fid, alt = fotos[cat][n % len(fotos[cat])]
url = f'https://images.pexels.com/photos/{fid}/pexels-photo-{fid}.jpeg?auto=compress&cs=tinysrgb&w=1200&h=630&fit=crop'
img = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read()
try:
    from PIL import Image
    im = Image.open(io.BytesIO(img)).convert('RGB')
    w, h = im.size; alvo = 1200 / 630
    if w / h > alvo: nw = int(h * alvo); im = im.crop(((w - nw) // 2, 0, (w - nw) // 2 + nw, h))
    else: nh = int(w / alvo); im = im.crop((0, (h - nh) // 3, w, (h - nh) // 3 + nh))
    im = im.resize((1200, 630)); b = io.BytesIO(); im.save(b, 'WEBP', quality=78); img = b.getvalue()
except ImportError:
    pass  # sem Pillow vai o JPEG do Pexels, já em 1200x630
art.update(foto=base64.b64encode(img).decode(), foto_alt=art.get('foto_alt') or alt, foto_credito='Foto: Pexels')
req = urllib.request.Request(SITE + '/api/blog/posts', data=json.dumps(art).encode(), method='POST',
    headers={**UA, 'Content-Type': 'application/json', 'x-blog-token': os.environ['BLOG_TOKEN']})
try:
    print(urllib.request.urlopen(req, timeout=60).read().decode())
except urllib.error.HTTPError as e:
    sys.exit(f'Erro {e.code}: {e.read().decode()}')
