# Vídeos horizontais (1920x1080, até 1 min)

| Arquivo | Tipo | Duração |
|---|---|---|
| `a-editado.mp4` | Fotos reais (Pexels) + telas do app + locução | 49 s |
| `b-motion.mp4` | Motion só com ícones e números + locução | 47 s |
| `c-apresentadora.mp4` | Apresentadora feita por IA (Higgsfield/Seedance) + legendas + telas do app | 44 s |

- Locuções A e B: ElevenLabs (`audio/`). No C, a voz é a do próprio vídeo gerado, trocada pela voz "Marisol" no voice_change do Higgsfield (mesmo tempo, a boca continua sincronizada).
- Apresentadora feita por IA: marcar "conteúdo feito com IA" no anúncio da Meta; não apresentar como cliente real.
- Gerar de novo: `NODE_PATH=$(npm root -g) node render.js b-motion.html 47.5 audio/b-motion.mp3 b-motion.mp4`
  (A: `a-editado.html 49.4 audio/a-editado.mp3`; C: `c-apresentadora.html 44 avatar/voz.m4a`, depois de recriar `avatar/apresentadora.webm` juntando c1.mp4 (até 19,9 s) e c2.mp4 em VP9).
- Amostras de quadros: `node render.js arquivo.html amostra 2000,9000`.
