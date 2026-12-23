# Vídeo da nova interface (1920x1080, 90 s)

- `nova-interface-90s.mp4`: o vídeo pronto, horizontal, com narração.
- Narração: ElevenLabs, voz "Tom Mecmename - Calm & Professional", modelo multilingual v2 (`narracao-elevenlabs.mp3`). `narracao.m4a` é a mesma voz 6% mais rápida e com volume normalizado (-16 LUFS), para caber em 90 s. Não tem música: dá para pôr uma trilha por baixo na edição.
- Telas: prints reais do app (empresa de exemplo "Mercado Bom Preço", 2 lojas e 17 colaboradores), em `telas/`.
- `video.html`: as cenas, as legendas da esquerda e os movimentos de câmera. Todos os tempos estão em ms e seguem a narração. A câmera de cada tela é `[ms, x, y, largura]`, em pixels da tela de 1440. Os destaques amarelos são `[início, fim, x, y, largura, altura]`.

Para gerar de novo:
```bash
cd marketing/video-nova-interface && NODE_PATH=$(npm root -g) node render.js video.html 90.5 narracao.m4a nova-interface-90s.mp4
```
Para ver só alguns quadros: `node render.js video.html amostra 3000,20000,45000`.

Roteiro (narração):
> Chegou a cara nova do Sua Escala 5x2. Mais rápida, mais limpa, e com tudo no lugar certo. No menu da esquerda ficam as quatro telas que você mais usa: Início, Escala, Colaboradores e Fechamento. Logo no Início, você vê quem trabalha hoje em cada unidade, os próximos feriados e o seu próximo passo. A Escala agora é uma tela só. Dia, semana ou mês, com um toque. No mês, cada dia vem com a palavra escrita: trabalha, folga, férias, atestado. Sem ficar adivinhando cor. Precisa trocar uma folga? Toque no nome da pessoa. Lançar férias ou atestado? É uma folha só: quem, o quê, e quando. Em Colaboradores, você cuida das funções e do banco de horas, com o saldo de cada pessoa. Os relatórios mostram domingos, feriados, ausências e a cobertura de cada dia. No Fechamento, a sua contabilidade entra, confere e baixa tudo. Sem planilha perdida no WhatsApp. Na hora de enviar, é imagem, PDF, Excel ou o link da equipe. E cada colaborador confirma que leu a escala dele. Tudo isso já dentro da nova lei: escala cinco por dois, duas folgas por semana e o rodízio de domingo certinho. Sua Escala 5x2. A escala da sua empresa, pronta e dentro da lei. Por dezenove e noventa, um mês, sem assinatura.
