# Aula do banco de horas (1920x1080, 74 s)

- `banco-horas-74s.mp4`: o vídeo pronto, com narração. A cópia publicada fica em `app/public/video/aula-banco.mp4` (pôster `aula-banco.jpg` em 1280x720, legendas `aula-banco.vtt`).
- Narração: ElevenLabs, voz "Tom Mecmename - Calm & Professional" (voice_id `Wy9tl2Gz4dEyE3udiPju`), modelo multilingual v2 (`narracao-elevenlabs.mp3`, 75 s). `narracao.m4a` é a mesma voz 5% mais rápida, normalizada em -16 LUFS e com 1 s de silêncio no começo (o vídeo abre com o título). Sem música.
  ```bash
  ffmpeg -i narracao-elevenlabs.mp3 -af "atempo=1.05,loudnorm=I=-16:TP=-1.5:LRA=11,adelay=1000|1000" -ar 48000 -c:a aac -b:a 128k narracao.m4a
  ```
- Telas: prints reais do app (conta de exemplo "Mercado Bom Preço", unidade Loja Centro, dezembro de 2026), em `telas/`. `capturar.js` tira de novo com o Playwright num servidor local (`LIBERAR_TUDO=1`) e uma conta logada: `SEED=seed.json` com `{"cookie":"sid=..."}`. Etapas: `banco` (planilha, colar, digitar, fim do mês, PDF), `folga`, `saldos`, `mes`, `fechamento` (ou nada = tudo). A etapa `banco` digita 01:20 numa célula vazia do André (dia 10) e cola uma linha na Íris; `folga` lança mesmo a folga banco do André em 17/12. `pdf.jpg` é a página 1 do PDF de verdade (mesmo CSS do Imprimir), convertida com `pdftoppm`.
- `video.html`: cenas, legendas da esquerda e câmera, igual ao `marketing/video-nova-interface`. Tempos em ms, já com o 1 s de silêncio. Câmera `[ms, x, y, largura]` em pixels da tela de 1440; destaques amarelos `[início, fim, x, y, largura, altura]`.

Para gerar de novo (CRF 29 e áudio 96k para ficar com ~7 MB):
```bash
cd marketing/video-banco-horas && CRF=29 AB=96k NODE_PATH=../../app/node_modules:$(npm root -g) node render.js video.html 74 narracao.m4a banco-horas-74s.mp4
cp banco-horas-74s.mp4 ../../app/public/video/aula-banco.mp4
ffmpeg -y -ss 7 -i banco-horas-74s.mp4 -frames:v 1 -vf scale=1280:720 -q:v 3 ../../app/public/video/aula-banco.jpg
```
Para ver só alguns quadros: `node render.js video.html amostra 9500,26500,41000`.

Roteiro (narração):
> O banco de horas agora tem a Planilha do mês. Fica igual à planilha que você fazia com o programa de ponto: uma linha para cada pessoa, e um dia em cada coluna. Você digita o que pegou no ponto: uma hora e vinte a mais, ou quarenta e oito minutos a menos, com o sinal de menos na frente. E pronto: ela salva sozinha. Já tem a planilha pronta? Copie as linhas e cole direto aqui. No primeiro mês, coloque em Saldo de antes o saldo que cada pessoa já tem. Nos meses seguintes, ele vem sozinho. O app soma o mês, o saldo de cada um e o total de cada dia. Domingo fica cinza, e feriado fica verde. Quer dar folga para alguém usando o banco? Lance uma folga extra e marque: Descontar do banco de horas. Na escala, ela aparece como FB (escrito "efe bê" para a voz), folga banco, e as horas saem do saldo. Precisa mandar para a contabilidade? Imprima, salve em PDF ou baixe em Excel. E no fechamento do mês, o saldo já vai junto. Sua Escala 5x2 (escrito "cinco por dois"). A escala da sua empresa, pronta e dentro da lei.
