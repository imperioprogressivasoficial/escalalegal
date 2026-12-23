# Instagram da Sua Escala 5x2

100 posts de feed (1080x1350), em `posts/`, numerados na ordem sugerida de postagem. Os carrosséis são pastas com os cartões `1.jpg`, `2.jpg`...

- `posts/legendas.csv` e `posts/legendas.md`: legenda de cada post (ordem, arquivo, tipo, legenda com hashtags). Dá para importar no Muse.
- Tipos: texto (40), lei (15), negocio (12, com foto), app (10, prints do app), pergunta (10), contador (5), carrossel (8, 7 cartões cada).
- Conteúdo em `conteudo.js` (fatos da `app/public/ajuda.html`). Gerar de novo: `node gerar.js` (Playwright).
- Prints do app em `_prints/` tirados do app local com dados de teste (a unidade aparece como "Loja Centro"; empresas do painel do contador são exemplos).

Drive: pasta "Instagram - Sua Escala 5x2" na conta do Bruno, com:
1. Posts prontos
2. Vídeos prontos (horizontais a/b/c, vídeo da lei, tutorial do app e aulas 3, 5 a 9; aulas 2 e 4 ficaram de fora porque dizem 15/12)
3. Stories (até 15-12): estáticos n1 a n4 (falam do dia 16 como futuro)
4. Não postar - preço antigo: os 4 UGC, o reels "blindada", a VSL e os estáticos n5 terminam com R$ 97,90 anual, R$ 97 ou garantia. Precisam de tela final nova antes de postar.

`c-apresentadora.mp4` tem apresentadora feita por IA: marcar "conteúdo feito com IA" e não apresentar como cliente.

## Destaques (stories 1080x1920)
`destaques/<destaque>/01.jpg ...`, na ordem: como-funciona (7), nova-lei (7), como-publicar (6), seu-contador (6), duvidas (8). Cada um começa com uma capa e termina com "Toque no link da bio". Gerar de novo: `node destaques.js` (textos no próprio arquivo; fatos da ajuda). Nada importante nos 250px de cima nem nos 320px de baixo. As capas redondas dos destaques já estão no perfil.
