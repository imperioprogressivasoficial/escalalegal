# Cobrança pelo Google Play no app Android

O app (Trusted Web Activity) abre o site. Para vender dentro dele, o site chama a **Digital Goods API** e o **Payment Request** do Chrome; o Google cobra e devolve um `purchaseToken`. O servidor confere o token no Google, libera o plano igual a uma compra da Kiwify e consome a compra (para poder comprar de novo no mês seguinte).

Tudo fica **desligado** até o servidor ter a chave da conta de serviço (`GOOGLE_PLAY_SA_JSON`). Sem ela, o app continua sem nenhum botão de compra.

## O que o Bruno faz (só ele consegue)
1. **Play Console → Monetizar → Produtos → Produtos de compra única**: criar dois produtos ativos, com os ids exatos
   - `plano_mensal` (R$ 19,90), um mês de acesso
   - `plano_anual` (R$ 97,90), um ano de acesso
   (outros ids? defina `PLAY_PRODUTO_MENSAL` e `PLAY_PRODUTO_ANUAL` no servidor). O Google fica com 15% (até US$ 1 milhão por ano) ou 30%; se quiser, o preço no Play pode ser maior que o da Kiwify.
2. **Conta de serviço**: Google Cloud → IAM → Contas de serviço → criar chave JSON → no Play Console, **Usuários e permissões → Convidar usuários** com o e-mail da conta de serviço e as permissões *Ver informações do app*, *Ver dados financeiros* e *Gerenciar pedidos e assinaturas* (só neste app). (Pode levar algumas horas para valer.) Ative a API **Google Play Android Developer API** no mesmo projeto.
3. No servidor, definir `GOOGLE_PLAY_SA_JSON` com o conteúdo do JSON em base64, numa linha só. Nunca no repositório. Antes de abrir para todos, definir também `PLAY_TESTE_EMAILS` com o e-mail de login de quem vai testar: só essa conta vê os botões. Depois da compra de teste, apagar `PLAY_TESTE_EMAILS`.
4. Gerar o `.aab` novo (`versionCode 3`, já no `build.gradle`) e subir numa faixa de teste. Testadores de licença (Play Console → Configurações → Testes de licença) compram sem pagar.
5. Os testes só funcionam com o app **instalado pela Play** e o Chrome padrão do aparelho atualizado.

## Como funciona
- `android/`: `billing:1.2.0` (Play Billing 8), `DelegationService` com o `DigitalGoodsRequestHandler`, e `PaymentActivity`/`PaymentService` no manifesto.
- Site: `public/play.js` (`window.Play`), botões em Meu plano e no aviso de plano vencido (`htmlPlay` em app.js) e, no fim do teste grátis, a oferta para quem ainda não tem conta (`ofertaPlay` em teste.js). `Permissions-Policy` libera `payment=(self)`.
- Servidor: `app/play.js`. `POST /api/play/renovar` (logado) e `POST /api/play/comprar` (sem conta: cria a conta pelo e-mail do teste e manda o link de criar a senha). Tabela `play_compras` (token único: a mesma compra não vale duas vezes). `/api/config` devolve `play` só quando está configurado.
- Compra que o Google cobrou mas o app não registrou (fechou no meio) é confirmada de novo ao abrir o app (`Play.recuperar`).
- Não há link de checkout da Kiwify no app, como pede a política do Google.
