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

A venda só aparece com `APPLE_COBRANCA=1` no servidor. O e-mail do revisor vai em `APPLE_SANDBOX_EMAILS`.

## Notas para a revisão

> O app é para donos e gerentes de pequenos negócios montarem a escala de trabalho da equipe. Use a conta de demonstração informada; ela já tem uma equipe e a escala do mês.
>
> Recursos do iPhone: escala sem internet (ligue o modo avião e abra o app), Face ID (Conta > Neste iPhone), impressão e compartilhamento do sistema, avisos e compra pela App Store (Plano).
>
> Inteligência artificial: antes do primeiro uso da Escalinha o app pede autorização e diz quais dados vão e para quem (Anthropic e Google). Sem autorizar, o resto do app funciona.
>
> Excluir a conta: Conta > Excluir minha conta.

**Conta de demonstração:** criar uma só para isto, com dados inventados. A senha quem digita é o **[dono]**.

## Privacidade (rótulo da App Store)

- **Rastreamento:** não. Dentro do app do iPhone não carregam o Pixel da Meta nem o Google Analytics.
- **Dados ligados à pessoa, para o app funcionar:** nome, e-mail, telefone, histórico de compras, identificador da conta, fotos (atestado e logo que a pessoa anexa), áudio (mensagem falada para a Escalinha), outros conteúdos (equipe, horários, ausências), dados de saúde (atestado anexado), outras informações financeiras (salário que o dono digita), uso do app (dias de acesso).
- **Outros dados:** CPF e matrícula dos colaboradores, quando o dono preenche.

## Segurança dos dados na Play Store (o que muda)

- Exclusão da conta: sim, dentro do app, e pela página https://suaescala5x2.com/excluir-conta (depois de publicada).
- Conferir se a declaração atual já cita: foto e documento anexado, áudio, dados de saúde (atestado), CPF e salário.

## Passos que só o dono faz

1. App Store Connect: aceitar o contrato de apps pagos e preencher banco e impostos.
2. Criar no GitHub deste repositório os quatro segredos da Apple (`APPLE_KEY_ID`, `APPLE_ISSUER_ID`, `APPLE_KEY_P8`, `APPLE_TEAM_ID`).
3. Criar a chave de avisos da Apple e colocar no servidor (`APNS_CHAVE_P8`, `APNS_CHAVE_ID`, `APPLE_TIME_ID`).
4. Declarar os direitos sobre o conteúdo e a classificação de comerciante.
5. Digitar a senha da conta de demonstração.
6. Dar o ok final para a revisão.
