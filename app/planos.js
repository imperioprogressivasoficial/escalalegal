// Planos e prazo de acesso. Tudo aqui é função pura (sem banco), para o servidor, o site e os testes usarem igual.
//   mensal   R$ 19,90 por mês     -> acesso_ate = base + 1 mês + 3 dias de tolerância
//   anual    R$ 97,90 por ano        -> acesso_ate = base + 1 ano + 3 dias de tolerância
//   vitalicio (só interno)        -> compra antiga de R$ 97 única: acesso_ate nulo = sem vencimento
// Renovar antes do fim soma o período ao vencimento atual (não perde dias); vencido conta a partir de agora.

const TOLERANCIA_DIAS = 3;
const ID_PRODUTO_ANTIGO = '6f254d50-e0a4-11f1-9205-439bc5ce1992';
const ID_PRODUTO_ASSINATURA = '33361fc0-ea7e-11f1-898a-c9e7fb7febf5';
// Desde 07/12/2026 os dois planos são pagamento único (sem renovação automática nem Pix automático):
// produto mensal (1 mês de acesso) e produto anual (1 ano). O produto de assinatura continua aceito para quem já assinou.
const ID_PRODUTO_MENSAL_UNICO = '20bf2e10-f233-11f1-a34b-a7990369fd63';
const ID_PRODUTO_ANUAL_UNICO = '219346f0-f233-11f1-907f-6bef37420f74';
const CHECKOUT_PADRAO = { mensal: 'https://pay.kiwify.com.br/TNDknXA', anual: 'https://pay.kiwify.com.br/HXpU6jp' };

const numero = (v, padrao) => { const n = +String(v ?? '').replace(',', '.'); return Number.isFinite(n) && n > 0 ? n : padrao; };
const reais = n => Number(n).toFixed(2).replace('.', ',');

// preços e links de pagamento (variáveis de ambiente; CHECKOUT_URL antigo vale para o anual)
function config(E = process.env) {
  const mensal = numero(E.PRECO_MENSAL, 19.9), anual = numero(E.PRECO_ANUAL, 97.9);
  const porMes = Math.round(anual / 12 * 100) / 100;
  const economia = Math.round((mensal * 12 - anual) * 100) / 100;
  return {
    mensal, anual, por_mes_anual: porMes, economia, economia_pct: Math.round(economia / (mensal * 12) * 100),
    checkout: {
      mensal: E.CHECKOUT_URL_MENSAL || CHECKOUT_PADRAO.mensal,
      anual: E.CHECKOUT_URL_ANUAL || E.CHECKOUT_URL || CHECKOUT_PADRAO.anual,
    },
  };
}

// soma meses de calendário (31/01 + 1 mês = 28/02, não 03/03)
function somaMeses(data, meses) {
  const d = new Date(data), dia = d.getUTCDate();
  d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + meses);
  const ultimo = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(dia, ultimo));
  return d;
}
const somaDias = (data, dias) => new Date(new Date(data).getTime() + dias * 864e5);

// novo vencimento depois de uma compra ou renovação aprovada. Vitalício = null (sem vencimento).
function novoVencimento(plano, atual, agora = new Date()) {
  if (plano === 'vitalicio') return null;
  const meses = plano === 'anual' ? 12 : 1;
  // renovou antes de vencer: soma o período ao vencimento atual (que já guarda a tolerância, que não se acumula)
  if (atual && new Date(atual) > agora) return somaMeses(new Date(atual), meses);
  return somaDias(somaMeses(agora, meses), TOLERANCIA_DIAS);
}

// o que vale agora para uma conta: { liberado, vencido, ... }
function situacao(u, agora = new Date()) {
  const ate = u?.acesso_ate ? new Date(u.acesso_ate) : null;
  const vencido = !!(u?.acesso_liberado && ate && ate <= agora);
  return { liberado: !!u?.acesso_liberado && !vencido, vencido, acesso_ate: ate, plano: u?.plano || (u?.acesso_liberado ? 'vitalicio' : null) };
}

module.exports = { config, novoVencimento, somaMeses, somaDias, situacao, reais, numero, TOLERANCIA_DIAS, ID_PRODUTO_ANTIGO, ID_PRODUTO_ASSINATURA, ID_PRODUTO_MENSAL_UNICO, ID_PRODUTO_ANUAL_UNICO, CHECKOUT_PADRAO };
