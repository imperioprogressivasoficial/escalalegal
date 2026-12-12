# Google Ads da Sua Escala 5x2 (conta da Império Progressivas)

A Sua Escala 5x2 usa a **mesma conta de anúncios** da Império Progressivas. O cuidado é não misturar o rastreio dos dois negócios.

## Regras

1. **Tag Manager: não usar o da Império.** O container GTM da Império dispara as tags do salão. Se ele for instalado aqui, as visitas e conversões da 5x2 entram nos relatórios da Império, e o contrário também. No servidor, `GTM_ID` fica **vazio**. O site carrega o Google Ads direto pelo `gtag` (`/rastreio.js`, em `app/site.js`), só com o ID `AW-`.
2. **O ID da conta (`AW-...`) é o mesmo da Império.** Isso não mistura nada: o que separa os negócios são as **conversões**, cada uma com o seu rótulo.
3. **Toda conversão da 5x2 começa com "5x2 –"** no nome, para não confundir com as do salão.
4. **Metas por campanha:** nas campanhas da 5x2, use só as conversões "5x2 –". Configure em Campanha → Configurações → Metas → "Usar metas específicas da campanha". Nas campanhas da Império, deixe as conversões "5x2 –" de fora. Assim uma conta não otimiza com a venda da outra.
5. Nunca colar token ou senha no código: o ID e os rótulos vão no ambiente do servidor.

## Configurado em 12/12/2026

- Conta: `AW-17200745639` (Império Progressivas)
- 5x2 – Gerou escala grátis: `OGrXCN6eycodEKeZ-olA` (`GOOGLE_ADS_CONVERSAO`)
- 5x2 – Clique para checkout: `MuWRCNueycodEKeZ-olA` (`GOOGLE_ADS_CONVERSAO_CLIQUE`; dispara no clique de compra do site e do blog)
- 5x2 – Compra: `MdeaCNieycodEKeZ-olA` (no rastreio da Kiwify)

## O que o Bruno cria no Google Ads

Em Metas → Conversões → Nova ação de conversão → Site → Configurar manualmente:

| Nome | Categoria | Contagem | Onde dispara |
|---|---|---|---|
| 5x2 – Gerou escala grátis | Lead | Uma | Blog: a pessoa gerou a escala no teste grátis |
| 5x2 – Clique para checkout | Iniciar finalização da compra | Uma | Site e blog: clique no botão de compra |
| 5x2 – Compra | Compra | Uma, valor da transação | Checkout da Kiwify (mensal e anual) |

Ele manda para o Claude Code o ID (`AW-123456789`) e o rótulo de cada conversão (o trecho depois da barra em `AW-123456789/AbCdEf`).

## O que o Claude Code faz quando receber

1. **Servidor (Hostinger, VPS 1969277, projeto `escalalegal`):** ler o compose e o ambiente com `vps_docker_get`. Recriar o projeto com `vps_docker_create`, com o mesmo conteúdo e o mesmo ambiente, somando só:
   ```
   GOOGLE_ADS_ID=AW-...
   GOOGLE_ADS_CONVERSAO=<rótulo de "5x2 – Gerou escala grátis">
   GOOGLE_ADS_CONVERSAO_CLIQUE=<rótulo de "5x2 – Clique para checkout">
   ```
   Nada mais muda: `GTM_ID` continua vazio, o banco não é tocado e o servidor não é reiniciado à mão. O compose já repassa essas variáveis.
2. **Compra na Kiwify:** cadastrar o `AW-...` e o rótulo de "5x2 – Compra" no rastreio dos dois produtos de pagamento único (mensal `20bf2e10-f233-11f1-a34b-a7990369fd63` e anual `219346f0-f233-11f1-907f-6bef37420f74`), com `product_tracking_update`. Antes, ler o rastreio atual com `product_get` e não apagar o Pixel da Meta (2620336901795251). A compra é contada só pela Kiwify.
3. **Conferir no ar:**
   - `/rastreio.js` traz `"aw":"AW-..."`;
   - gerar a escala no blog dispara a conversão "Gerou escala";
   - o botão de compra dispara "Clique".
   As conversões só saem depois do aceite de cookies, ou do aceite automático ao rolar a página. Quem recusa fica de fora.
4. **Clique do site principal:** hoje "5x2 – Clique para checkout" dispara no blog. Se o Bruno quiser também na página de vendas, ligar o `InitiateCheckout` de `app/public/index.html` à mesma conversão em `rastreio.js`.
5. **Razão social e CNPJ:** pedir os dados ao Bruno e preencher `EMPRESA_RAZAO_SOCIAL` e `EMPRESA_CNPJ` no mesmo deploy. Termos e privacidade mostram a empresa, e o Google Ads pode reprovar o anúncio sem isso.

## O que já está pronto

- `gclid`, `gbraid` e `wbraid` seguem do anúncio até o checkout da Kiwify, pelo site e pelo blog.
- UTMs seguem até a Kiwify. Quem chega sem UTM vai como google/orgânico ou direto.
- Modo de consentimento do Google: começa negado e vira concedido no aceite.
- Teste grátis: no máximo 5 escalas por pessoa. Depois, aparece o convite para o checkout.
