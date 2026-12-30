// Avisos no iPhone (APNs): o app do iPhone manda o código do aparelho e o servidor fala direto com a Apple (HTTP/2, sem pacote novo).
// Desligado até existir a chave de avisos da Apple: APNS_CHAVE_P8 (conteúdo do .p8 ou em base64), APNS_CHAVE_ID e APPLE_TIME_ID.
const crypto = require('crypto');
const http2 = require('http2');

function credencial(env = process.env) {
  const bruto = String(env.APNS_CHAVE_P8 || '').trim();
  if (!bruto || !env.APNS_CHAVE_ID || !env.APPLE_TIME_ID) return null;
  const pem = bruto.includes('BEGIN') ? bruto.replace(/\\n/g, '\n') : Buffer.from(bruto, 'base64').toString('utf8');
  try { return { chave: crypto.createPrivateKey(pem), id: env.APNS_CHAVE_ID, time: env.APPLE_TIME_ID }; } catch { return null; }
}
const configurado = (env = process.env) => !!credencial(env);

let cracha = null; // a Apple pede para reaproveitar o token por 20 a 60 minutos
function token(cred, agora = Date.now()) {
  if (cracha && cracha.id === cred.id && agora - cracha.em < 40 * 60e3) return cracha.t;
  const b = o => Buffer.from(JSON.stringify(o)).toString('base64url');
  const corpo = `${b({ alg: 'ES256', kid: cred.id })}.${b({ iss: cred.time, iat: Math.floor(agora / 1000) })}`;
  const t = `${corpo}.${crypto.sign('sha256', Buffer.from(corpo), { key: cred.chave, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
  cracha = { t, em: agora, id: cred.id }; return t;
}

// envia o aviso para um ou mais aparelhos; devolve os códigos que a Apple disse que não existem mais (para apagar)
function envia(aparelhos, { titulo, texto, link }, { env = process.env, host = 'https://api.push.apple.com' } = {}) {
  const cred = credencial(env);
  if (!cred || !aparelhos.length) return Promise.resolve([]);
  const corpo = JSON.stringify({ aps: { alert: { title: titulo, body: texto || '' }, sound: 'default' }, link: link || '' });
  return new Promise(resolve => {
    const mortos = []; let faltam = aparelhos.length;
    const s = http2.connect(host);
    const fim = () => { if (--faltam <= 0) { s.close(); resolve(mortos); } };
    s.on('error', e => { console.error('apns:', e.message); resolve(mortos); });
    s.setTimeout(15000, () => { s.destroy(); resolve(mortos); });
    for (const a of aparelhos) {
      const r = s.request({ ':method': 'POST', ':path': `/3/device/${a}`, authorization: `bearer ${token(cred)}`, 'apns-topic': env.APPLE_BUNDLE || 'com.suaescala5x2.app',
        'apns-push-type': 'alert', 'apns-priority': '10', 'apns-expiration': String(Math.floor(Date.now() / 1000) + 86400) });
      let st = 0, txt = '';
      r.on('response', h => { st = h[':status']; }); r.setEncoding('utf8'); r.on('data', d => { txt += d; });
      r.on('end', () => { if (st === 410 || /BadDeviceToken|Unregistered/.test(txt)) mortos.push(a); else if (st !== 200) console.error('apns:', st, txt.slice(0, 120)); fim(); });
      r.on('error', () => fim()); r.end(corpo);
    }
  });
}
module.exports = { configurado, credencial, token, envia };
