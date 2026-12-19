// Lê o webhook de qualquer checkout (Kiwify, Hotmart, Eduzz, Cakto, Ticto, Clickmax,
// n8n ou um JSON simples) e decide o que fazer com o acesso do comprador.
//
// Resultado: { acao: 'liberar' | 'bloquear' | 'ignorar', email, nome, whatsapp, transacao, evento, plataforma }
//   liberar  -> compra aprovada: cria/libera a conta e envia o acesso
//   bloquear -> reembolso ou chargeback: tira o acesso
//   ignorar  -> boleto gerado, Pix pendente, carrinho abandonado, recusado etc.
// Assinatura (Kiwify: subscription_canceled, subscription_late, subscription_renewed...):
//   assinatura -> 'cancelada' | 'atrasada' | null (esses eventos viram 'ignorar' para o acesso: o vencimento manda)
//   plano      -> 'mensal' | 'anual' | 'vitalicio' (compra antiga de R$ 97 única ou corpo sem dados de assinatura)
const { ID_PRODUTO_ANTIGO, ID_PRODUTO_ASSINATURA, ID_PRODUTO_MENSAL_UNICO, ID_PRODUTO_ANUAL_UNICO } = require('./planos.js');

const PALAVRAS_BLOQUEIO = /refund|reembols|charge_?d?_?back|estorn|disput/i;
const PALAVRAS_CANCELADA = /cancel/i;
const PALAVRAS_ATRASADA = /(?<![a-z])(late|overdue|past_?due|unpaid_?sub)(?![a-z])|atrasad|inadimpl/i;
const PALAVRAS_APROVADO = /renew|renov|approv|aprovad|(?<![a-z])paid|(?<![a-z])pag[oa](?![a-z])|(?<![a-z])complete|conclu[ií]d|succeed|authoriz|autoriz|venda_realizada/i;

function pega(obj, caminho) {
  return caminho.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
}
function primeiro(obj, caminhos) {
  for (const c of caminhos) {
    const v = pega(obj, c);
    if (v != null && v !== '' && typeof v !== 'object') return String(v);
  }
  return '';
}

// Procura um campo "email" em qualquer nível (limite de profundidade).
// Prefere o que estiver dentro de buyer/customer/cliente/comprador.
function achaEmail(obj) {
  const achados = [];
  (function anda(o, preferido, prof) {
    if (!o || typeof o !== 'object' || prof > 6) return;
    for (const [k, v] of Object.entries(o)) {
      if (typeof v === 'string' && /^e-?mail$/i.test(k) && v.includes('@')) achados.push({ v, preferido });
      else if (v && typeof v === 'object') anda(v, preferido || /buyer|customer|client|comprador|cliente|usuario|user|contact|lead/i.test(k), prof + 1);
    }
  })(obj, false, 0);
  return (achados.find(a => a.preferido) || achados[0])?.v || '';
}

function detectaPlataforma(b, headers = {}) {
  if (headers['x-hotmart-hottok'] || b.hottok || (b.event && b.data?.purchase)) return 'hotmart';
  if (b.webhook_event_type || b.Customer || b.order_status) return 'kiwify';
  if (b.trans_cod || b.edz_cli_email || pega(b, 'data.buyer') && b.event?.startsWith?.('myeduzz')) return 'eduzz';
  if (b.secret && b.event && b.data?.customer) return 'cakto';
  if (b.token && b.status && b.customer) return 'ticto';
  return b.plataforma || b.origem || 'checkout';
}

// ---------- plano (mensal, anual ou o antigo de R$ 97 único) ----------
const texto = v => (v != null && typeof v !== 'object') ? String(v).toLowerCase() : '';
function periodoDe(v) {
  const t = texto(v).trim();
  if (!t) return null;
  if (/anu(?!l[a-z])|annual|anual|year|(?<![a-z])ano(?![a-z])|12|365|360/.test(t)) return 'anual';
  if (/mensal|month|mes(?![a-z])|mês|(?<![0-9])(1|30|31)(?![0-9])/.test(t)) return 'mensal';
  return null;
}
// valor do produto (preço de tabela); com pago=true, o que o comprador pagou de fato (com cupom)
function valorDe(b, pago = false) {
  for (const c of (pago ? ['Commissions.charge_amount', 'charge_amount', 'data.purchase.price.value', 'valor', 'amount', 'price', 'data.amount'] : ['Commissions.product_base_price', 'product_base_price', 'Commissions.charge_amount', 'charge_amount', 'data.purchase.price.value',
    'data.purchase.full_price.value', 'valor', 'amount', 'price', 'data.amount'])) {
    let n = +String(pega(b, c) ?? '').replace(',', '.');
    if (!Number.isFinite(n) || n <= 0) continue;
    if (n >= 1000 || (Number.isInteger(n) && n >= 1990 && /charge|base/.test(c))) n /= 100; // Kiwify manda em centavos
    return n;
  }
  return null;
}
function dataDe(v) {
  if (!v) return null;
  const d = new Date(String(v).replace(' ', 'T'));
  return Number.isNaN(+d) ? null : d;
}
function classificaPlano(b) {
  const sub = [b.Subscription, b.subscription, b.data?.subscription, b.assinatura].find(x => x && typeof x === 'object') || {};
  const plan = [sub.plan, sub.plano, b.plan, b.data?.plan].find(x => x && typeof x === 'object') || {};
  const produto = texto(primeiro(b, ['Product.product_id', 'product_id', 'data.product.id', 'produto_id', 'data.purchase.product.id'])).trim();
  const assinatura_id = (primeiro(b, ['Subscription.id', 'subscription_id', 'subscription.id', 'data.subscription.id', 'assinatura.id', 'assinatura_id']) || '').slice(0, 120);
  const proximo = dataDe(sub.next_payment || sub.nextPayment || sub.proximo_pagamento || b.next_payment);
  const valor = valorDe(b);
  const temAssinatura = !!(assinatura_id || Object.keys(sub).length || Object.keys(plan).length || produto === ID_PRODUTO_ASSINATURA
    || texto(b.product_type) === 'subscription' || typeof b.plano === 'string' || typeof b.plan === 'string');
  if (produto === ID_PRODUTO_ANTIGO) return { plano: 'vitalicio', assinatura_id: '', proximo: null, valor };
  // planos de pagamento único: 1 mês ou 1 ano de acesso, sem assinatura
  // o ano inteiro como complemento (order bump de R$ 78,00) no checkout do mensal: se vier no mesmo corpo, vale o ano
  let corpo = ''; try { corpo = JSON.stringify(b); } catch {}
  if (corpo.includes(ID_PRODUTO_ANUAL_UNICO)) return { plano: 'anual', assinatura_id: '', proximo: null, valor };
  if (produto === ID_PRODUTO_MENSAL_UNICO) return { plano: 'mensal', assinatura_id: '', proximo: null, valor };
  if (produto === ID_PRODUTO_ANUAL_UNICO) return { plano: 'anual', assinatura_id: '', proximo: null, valor };
  if (!temAssinatura) return { plano: valor && valor < 30 ? 'mensal' : 'vitalicio', assinatura_id: '', proximo: null, valor };
  let periodo = periodoDe(plan.frequency) || periodoDe(plan.name) || periodoDe(plan.nome) || periodoDe(plan.interval) || periodoDe(sub.frequency)
    || periodoDe(typeof b.plano === 'string' ? b.plano : '') || periodoDe(typeof b.plan === 'string' ? b.plan : '');
  if (!periodo && valor) periodo = valor >= 50 && valor <= 150 ? 'anual' : valor < 30 ? 'mensal' : null;
  if (!periodo && proximo) {
    const ini = dataDe(sub.start_date || sub.created_at || b.approved_date || b.created_at) || new Date();
    const dias = (proximo - ini) / 864e5;
    if (dias > 200) periodo = 'anual'; else if (dias > 0) periodo = 'mensal';
  }
  return { plano: periodo || 'mensal', assinatura_id, proximo, valor, incerto: !periodo };
}

function interpretaPagamento(body, headers = {}) {
  const b = body && typeof body === 'object' ? body : {};

  const email = (primeiro(b, [
    'email', 'buyer.email', 'customer.email', 'Customer.email', 'data.buyer.email', 'data.customer.email',
    'cliente.email', 'comprador.email', 'data.email', 'edz_cli_email', 'cus_email', 'contact.email',
  ]) || achaEmail(b)).trim().toLowerCase().slice(0, 160);

  const nome = primeiro(b, [
    'nome', 'name', 'buyer.name', 'customer.name', 'Customer.full_name', 'Customer.name', 'data.buyer.name',
    'data.customer.name', 'cliente.nome', 'comprador.nome', 'edz_cli_rsocial', 'cus_name', 'contact.name',
  ]).trim().slice(0, 120);

  // telefone do comprador (Kiwify manda Customer.mobile, ex.: "+5571999990000")
  const whatsapp = primeiro(b, [
    'whatsapp', 'telefone', 'phone', 'mobile', 'Customer.mobile', 'Customer.phone', 'customer.phone', 'customer.mobile', 'buyer.phone',
    'buyer.checkout_phone', 'data.buyer.checkout_phone', 'data.buyer.phone', 'data.customer.phone', 'cliente.telefone', 'comprador.telefone', 'edz_cli_cel', 'cus_cel',
  ]).replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '').slice(0, 13);

  const transacao = primeiro(b, [
    'transacao', 'transaction', 'data.purchase.transaction', 'order_id', 'order.id', 'data.id', 'trans_cod',
    'sale_id', 'data.sale.id', 'id',
  ]).slice(0, 120);

  const sinais = [
    'event', 'evento', 'webhook_event_type', 'type', 'trigger', 'status', 'order_status', 'sale_status',
    'payment_status', 'data.status', 'data.purchase.status', 'trans_status', 'order.status',
  ].map(c => pega(b, c)).filter(v => v != null && v !== '' && typeof v !== 'object').map(String);
  const evento = sinais.join(' ').slice(0, 200);
  const plataforma = String(detectaPlataforma(b, headers)).slice(0, 40);

  let acao, assinatura = null;
  if (PALAVRAS_BLOQUEIO.test(evento)) acao = 'bloquear';
  else if (PALAVRAS_CANCELADA.test(evento)) { acao = 'ignorar'; assinatura = 'cancelada'; }
  else if (PALAVRAS_ATRASADA.test(evento)) { acao = 'ignorar'; assinatura = 'atrasada'; }
  else if (PALAVRAS_APROVADO.test(evento)) acao = 'liberar';
  else if (!sinais.length) acao = 'liberar'; // JSON simples { "email": "..." } (n8n, painel, testes)
  else acao = 'ignorar';

  const pl = classificaPlano(b);
  return { acao, email, nome, whatsapp, transacao, evento, plataforma, assinatura, ...pl, pago: valorDe(b, true) };
}

module.exports = { interpretaPagamento, classificaPlano };
