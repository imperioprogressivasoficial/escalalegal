# Sua Escala 5x2 na App Store: textos e respostas

Rascunho para o App Store Connect. Nada daqui foi enviado. Onde está **[dono]**, a resposta é de quem é dono da conta.

## Ficha (português do Brasil)

- **Nome:** Sua Escala 5x2
- **Subtítulo:** Folgas e jornada da equipe
- **Categoria:** Negócios (principal), Produtividade (secundária)
- **Palavras-chave:** `escala,folga,turno,trabalho,funcionários,loja,CLT,12x36,feriado,férias,banco de horas,RH,gerente`
- **URL de suporte:** https://suaescala5x2.com/ajuda
- **URL de marketing:** https://suaescala5x2.com
- **Política de privacidade:** https://suaescala5x2.com/privacidade
- **Preço do app:** grátis
- **Países:** Brasil

**Texto promocional**

> Monte a escala 5x2 da equipe respondendo a poucas perguntas e mande a semana pronta para cada pessoa.

**Descrição**

> A Sua Escala 5x2 monta a escala da sua equipe com duas folgas por semana e mostra se algum dia ficou sem gente suficiente.
>
> Você responde quem trabalha, em que horário e em quais dias a unidade abre. O app gera as semanas e você ajusta com um toque.
>
> NO DIA A DIA
> • Veja a escala por dia, por semana ou pelo mês inteiro
> • Lance faltas, atestados, férias e trocas de folga
> • Acompanhe o banco de horas e os feriados
> • Aviso na tela quando a escala sai da regra de jornada
>
> PARA MANDAR E GUARDAR
> • Baixe em PDF, imagem, Excel, Word ou PowerPoint
> • Compartilhe com a equipe ou imprima direto do iPhone
> • Libere o acesso da contabilidade para o fechamento do mês
>
> NO IPHONE
> • A última escala aberta aparece mesmo sem internet
> • Trava com Face ID para proteger os dados da equipe
> • Avisos quando alguém pede troca de folga ou uma ausência é lançada
>
> PLANOS
> O acesso é por período: 1 mês ou 1 ano. É pagamento único, sem renovação automática.
>
> O app ajuda a organizar a escala e não substitui a orientação da contabilidade ou do jurídico da empresa.
>
> Termos: https://suaescala5x2.com/termos
> Privacidade: https://suaescala5x2.com/privacidade

**Novidades desta versão:** Primeira versão para iPhone.

## Compras dentro do app (assinatura sem renovação automática)

| Produto | ID | Preço | Nome mostrado | Descrição |
|---|---|---|---|---|
| 1 mês | `com.suaescala5x2.app.mensal` | R$ 19,90 | Plano de 1 mês | Acesso completo por 1 mês |
| 1 ano | `com.suaescala5x2.app.anual` | R$ 97,90 | Plano anual | Acesso completo por 1 ano |

A venda só aparece com `APPLE_COBRANCA=1` no servidor. Durante a revisão, `APPLE_SANDBOX_EMAILS=*` deixa o revisor testar a compra com qualquer e-mail; depois de aprovado, apagar.

## Notas para a revisão (campo Notas, até 4.000 letras)

Responde os sete pontos que a Apple costuma pedir (regra 2.1). Conferido no código em 30/12/2026.

```text
1. WHAT THE APP IS
Sua Escala 5x2 builds employee work schedules for small businesses in Brazil (shops, bakeries, restaurants, clinics, pharmacies). Since Dec 2026 Brazilian labor law requires two days off per week. The owner answers a few questions (who works, opening days, hours) and the app builds the weeks, shows if any day is short of staff, and warns when a shift breaks the rules. It is for the general public: any business can buy it. It is not made for one company or an internal team.

2. HOW TO REVIEW
Sign in with the demo account above (business owner). It has a sample team with invented names and this month's schedule.
- Schedule: tab Escala > Dia, Semana, Mes. Tap a day to change it.
- Send: Escala > Enviar escala (PDF, image, print, share).
- Absences: Colaboradores > Ausencias.
- Manager and accountant access: Fechamento > Acesso da contabilidade. The manager edits; the accountant only views and downloads.
- No account: on the sign-in screen tap "Monte uma semana de escala gratis". It works with no personal data.
- iPhone features: schedule offline (turn on airplane mode and open the app), Face ID lock (Configuracoes > Minha conta > Neste iPhone), system print and share, notifications.

3. PURCHASES
Two non-renewing subscriptions through the App Store: 1 month and 1 year of full access. Menu > Minha Escala 5x2 > Meu plano, or at the end of the free week. Nothing renews by itself. Without a plan, the user can still view and download past schedules.

4. DELETE ACCOUNT
Menu > Configuracoes > Minha conta > Excluir minha conta (end of the page). Type the password and EXCLUIR to confirm. Data is deleted at once.

5. EXTERNAL SERVICES
Own sign-in (email and password) and own server. Apple: In-App Purchase and push. AI assistant "Escalinha": Anthropic (Claude) for text and Google (Gemini) for speech to text, only after the user agrees on a screen that says what is sent and to whom; the rest works without it. ViaCEP, BrasilAPI and CNPJ.ws fill in address and company data from public records. No ads and no tracking in the iPhone app.

6. REGIONS
Sold only in Brazil, in Portuguese. Same content and features for everyone.

7. REGULATED FIELD / THIRD-PARTY MATERIAL / USER CONTENT
Not a regulated service: it helps organize schedules and does not replace legal or accounting advice. The News section has short summaries written by our team, with a link to the source. There is no public feed, chat between users or public content: each company sees only its own data.

Versao em portugues: o app monta a escala de trabalho de pequenos negocios do Brasil com duas folgas por semana. E para qualquer empresa. Entre com a conta de demonstracao (dono). Compra: 1 mes ou 1 ano, pela App Store, sem renovacao automatica, em Meu plano. Excluir conta: Configuracoes > Minha conta. IA so com autorizacao. Vendido so no Brasil. Sem rastreamento e sem conteudo publico de usuarios.
```

## Contas de demonstração

Criar só para isto, com nomes inventados. **Quem digita as senhas é o [dono].**

1. Dono: em `/admin`, liberar o acesso para um e-mail da empresa, abrir o link que chega e criar a senha. Depois montar a loja de exemplo (7 pessoas, 4 semanas).
2. Contador e gerente: dentro da conta do dono, em Fechamento > Acesso da contabilidade, convidar dois e-mails e criar as senhas pelos links.
3. No App Store Connect, usuário e senha do dono vão em Informações para revisão. Os outros dois logins entram no começo das notas.

O plano da conta de demonstração precisa valer por pelo menos 60 dias.

## Roteiro do vídeo (iPhone de verdade, no iOS mais novo)

Gravar com o app instalado pelo TestFlight. Ajustes > Central de Controle > Gravação de Tela. De 3 a 4 minutos, sem cortes, sem dados de clientes.

1. Tela inicial do iPhone: tocar no ícone do Sua Escala 5x2.
2. Tocar em "Monte uma semana de escala grátis", escolher o negócio e gerar a escala.
3. Descer até os planos, mostrar os dois preços e fechar.
4. Entrar com a conta do dono (a senha aparece em bolinhas).
5. Escala: abrir Dia, Semana e Mês. Tocar num dia e trocar uma folga.
6. Escala > Enviar escala: baixar o PDF e abrir o compartilhar.
7. Colaboradores > Ausências: lançar uma falta.
8. Escalinha: fazer uma pergunta. Mostrar a tela que pede autorização e tocar em Autorizar. Esperar a resposta.
9. Meu plano: tocar em 1 mês, mostrar a folha de pagamento da Apple e concluir com a conta de teste.
10. Configurações > Minha conta > Neste iPhone: ligar o Face ID, fechar o app e abrir de novo.
11. Ligar o modo avião e abrir o app: aparece a escala guardada. Desligar o modo avião.
12. Sair. Entrar com uma segunda conta de teste, criada só para apagar.
13. Configurações > Minha conta > Excluir minha conta: digitar a senha e EXCLUIR, confirmar e mostrar a volta para a entrada.

## Privacidade (rótulo da App Store)

- **Rastreamento:** não. Dentro do app do iPhone não carregam o Pixel da Meta nem o Google Analytics.
- **Dados ligados à pessoa, para o app funcionar:** nome, e-mail, telefone, histórico de compras, identificador da conta, fotos (atestado e logo que a pessoa anexa), áudio (mensagem falada para a Escalinha), outros conteúdos (equipe, horários, ausências), dados de saúde (atestado anexado), outras informações financeiras (salário que o dono digita), uso do app (dias de acesso).
- **Conferido no código:** a compra pela App Store não é informada à Meta, e as páginas públicas abertas de dentro do app (`?app=ios`) não carregam medição de anúncio.
- **Outros dados:** código do aparelho, só com os avisos ligados; CPF e matrícula dos colaboradores, quando o dono preenche.

## Segurança dos dados na Play Store (o que muda)

- Exclusão da conta: sim, dentro do app, e pela página https://suaescala5x2.com/excluir-conta (depois de publicada).
- Conferir se a declaração atual já cita: foto e documento anexado, áudio, dados de saúde (atestado), CPF e salário.

## Passos que só o dono faz, na ordem

1. App Store Connect > Negócios: aceitar o contrato de apps pagos e preencher banco e impostos. Sem isso a compra não funciona, nem no teste.
2. App Store Connect > Usuários e acesso > Integrações: criar a chave da API. No GitHub deste repositório, em Settings > Secrets and variables > Actions, criar `APPLE_KEY_ID`, `APPLE_ISSUER_ID`, `APPLE_KEY_P8` e `APPLE_TEAM_ID`.
3. Autorizar o código do iPhone no ar e atualizar o servidor, com `APPLE_COBRANCA=1` e, só durante a revisão, `APPLE_SANDBOX_EMAILS=*`.
   Conferir também se `EMPRESA_RAZAO_SOCIAL`, `EMPRESA_CNPJ` e `EMPRESA_EMAIL` estão preenchidos: a página de privacidade e a de termos mostram quem responde pelos dados e o contato, e a Apple confere.
4. developer.apple.com > Keys: criar a chave de avisos e colocar no servidor (`APNS_CHAVE_P8`, `APNS_CHAVE_ID`, `APPLE_TIME_ID`). A descrição da loja cita os avisos: sem a chave, tirar essa linha da descrição e das notas antes de enviar.
5. Declarar no App Store Connect: direitos de conteúdo, comerciante na União Europeia, classificação etária e rótulo de privacidade.
6. Digitar as senhas das contas de demonstração.
7. Instalar pelo TestFlight num iPhone, testar a compra e gravar o vídeo do roteiro.
8. Dar o ok final para a revisão.
