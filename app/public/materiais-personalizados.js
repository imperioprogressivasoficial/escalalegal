// Sua Escala 5x2 — Plaquinhas e Kit RH já personalizados, no navegador, sem biblioteca nova.
// Geração 100% no aparelho, com os dados da CONTA LOGADA:
//   GET /api/empresa (razão social, CNPJ, endereço, cidade, responsável, testemunhas...),
//   GET /api/equipes (unidades, horários, dias abertos),
//   GET /api/equipes/:id/funcionarios (nome, cargo, matrícula, admissão, entrada, saída, intervalo, CPF, salário),
//   GET /api/equipes/:id/semana (a escala da semana em curso).
// NENHUM nome, CNPJ, setor ou escala de cliente específico está embutido aqui: quando um
// cliente novo compra a plaquinha ou o Kit RH, ele baixa os documentos com os dados que ELE
// cadastrou na conta dele. CPF, salário e testemunhas também têm campo no app (editáveis em
// "Seus materiais" > "Conferir e editar os dados"); só aparece [PREENCHER: ...] no documento
// quando o dado ainda não foi cadastrado — nunca inventado.
// Reutiliza o que já existe: canvasDaEscala/desenhaBloco/pdfDeJpegs/jpgBlob (exportar.js),
// Ooxml.arquivosDocxTexto (ooxml.js) e a logo/cores da empresa (logoEmpresa/corMarca).
// Uso: window.MateriaisPersonalizados.baixarPlaquinha('quadro'|'folga'|'horario'|'clientes'|'todas')
//      window.MateriaisPersonalizados.baixarKitRh('termo'|'comunicado'|'banco'|'aviso'|'ponto'|'todos')
//      window.MateriaisPersonalizados.resumoFaltando() -> lista do que falta cadastrar.
(function (root) {
  const AZUL = '#1351b4', AZUL_ESC = '#071d41', AMARELO = '#ffcd07', VERDE = '#168821', CINZA = '#5b6676', TEXTO = '#1f2a3a';
  const DIAS_LONGO = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
  const DIAS_CURTO = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];
  const FALTA = rotulo => `[PREENCHER: ${rotulo}]`;
  const campo = (v, rotulo) => { const t = String(v ?? '').trim(); return t || FALTA(rotulo); };
  const tem = v => String(v ?? '').trim() !== '';
  // globais do app (scripts clássicos): acesso com typeof para não quebrar fora do app / nos testes
  // sem eval: a CSP do site (sem 'unsafe-eval') barrava o eval e a tela dizia "Não foi possível carregar os dados da empresa"
  const GLOBAIS = {
    Ooxml: () => typeof Ooxml !== 'undefined' ? Ooxml : null,
    api: () => typeof api !== 'undefined' ? api : null,
    arred: () => typeof arred !== 'undefined' ? arred : null,
    atual: () => typeof atual !== 'undefined' ? atual : null,
    baixar: () => typeof baixar !== 'undefined' ? baixar : null,
    carregaPeriodo: () => typeof carregaPeriodo !== 'undefined' ? carregaPeriodo : null,
    conta: () => typeof conta !== 'undefined' ? conta : null,
    desenhaBloco: () => typeof desenhaBloco !== 'undefined' ? desenhaBloco : null,
    jpgBlob: () => typeof jpgBlob !== 'undefined' ? jpgBlob : null,
    logoEmpresa: () => typeof logoEmpresa !== 'undefined' ? logoEmpresa : null,
    pdfDeJpegs: () => typeof pdfDeJpegs !== 'undefined' ? pdfDeJpegs : null,
    toast: () => typeof toast !== 'undefined' ? toast : null,
    semData: () => typeof semData !== 'undefined' ? semData : null,
  };
  const pega = n => { try { return GLOBAIS[n] ? GLOBAIS[n]() : null; } catch (e) { return null; } };
  const apiFn = () => pega('api');
  const contaAtual = () => pega('conta');
  const unidadeAtual = () => pega('atual');
  const slug = t => String(t || 'documento').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'documento';
  const br = d => d ? String(d).slice(0, 10).split('-').reverse().join('/') : '';
  const dm = d => d.slice(8, 10) + '/' + d.slice(5, 7);
  const somaDias = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  const hojeIso = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  const segundaDa = iso => { const d = new Date(iso + 'T12:00:00Z'); return somaDias(iso, -((d.getUTCDay() + 6) % 7)); };
  const fmtHora = h => { const m = /^(\d{1,2}):(\d{2})/.exec(String(h || '')); return m ? `${+m[1]}h${m[2] === '00' ? '' : m[2]}` : String(h || ''); };
  const mascaraCnpj = c => { const n = String(c || '').replace(/\D/g, ''); return n.length === 14 ? n.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5') : String(c || ''); };
  // CPF e salário agora têm campo no app (editáveis em "Seus materiais" > "Conferir e editar os dados"):
  // o documento só marca [PREENCHER: ...] quando o dado ainda não foi cadastrado — nunca inventado.
  const limpaCpf = v => String(v || '').replace(/\D/g, '');
  const validaCpf = v => limpaCpf(v).length === 11;
  const mascaraCpf = c => { const n = limpaCpf(c); return n.length === 11 ? n.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4') : String(c || ''); };
  const parseSalario = v => { if (v == null || v === '') return null; let t = String(v).replace(/[^\d.,-]/g, ''); if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.'); const n = Math.round(+t * 100) / 100; return Number.isFinite(n) && n > 0 && n <= 10000000 ? n : null; };
  const formataSalario = v => { const n = parseSalario(v); return n == null ? '' : n.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
  // corpo do PUT /api/funcionarios/:fid a partir do cadastro atual + o que foi editado (puro, testável)
  function corpoFuncionario(orig, ed) {
    const o = orig || {}, e = ed || {};
    const pega = k => (e[k] === undefined ? o[k] : e[k]);
    return {
      nome: pega('nome'), cargo: pega('cargo') || '', matricula: pega('matricula') || '', admissao: pega('admissao') || null,
      telefone: pega('telefone') || '', sexo: pega('sexo') || null, entrada: pega('entrada') || null, saida: pega('saida') || null,
      intervalo_min: pega('intervalo_min') == null || pega('intervalo_min') === '' ? null : +pega('intervalo_min'),
      folga_fixa: Array.isArray(pega('folga_fixa')) ? pega('folga_fixa') : (o.folga_fixa || []),
      folga_pref: Array.isArray(pega('folga_pref')) ? pega('folga_pref') : (o.folga_pref || []),
      dias_semana: pega('dias_semana') || 5, regime: pega('regime') || '5x2', plantao_inicio: pega('plantao_inicio') || null,
      cpf: limpaCpf(pega('cpf')) || null, salario_mensal: parseSalario(pega('salario_mensal')),
    };
  }
  const intervaloTxt = f => { const m = +f.intervalo_min || 0; return m ? `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}` : '1 hora'; };
  const folgasTxt = f => { const dias = (f.folga_fixa || []).map(d => DIAS_LONGO[d]).filter(Boolean); return dias.length ? dias.join(' e ') : 'em escala de revezamento'; };
  const diaSemanaTxt = (inicio, d) => `${DIAS_CURTO[d]} ${dm(somaDias(inicio, d))}`;

  // ---------- dados da conta logada (genérico: vale para qualquer cliente) ----------
  async function carregaDados() {
    const api = apiFn();
    if (typeof api !== 'function') throw new Error('Não foi possível carregar os dados da empresa. Abra o app de novo.');
    const [empresa, equipes] = await Promise.all([api('/api/empresa'), api('/api/equipes')]);
    const unidade = unidadeAtual() || (Array.isArray(equipes) ? equipes[0] : null) || null;
    let semana = null, funcionarios = [];
    if (unidade) {
      // semana da plaquinha: a que está aberta na Escala, se for desta semana em diante; senão a semana em curso.
      // Antes da nova lei, a primeira semana 5x2 (a plaquinha fala em 2 folgas por semana).
      // Antes usava carregaPeriodo(), que depende da semana aberta na Escala: abrindo direto em Seus materiais, vinha sem escala.
      const semAberta = pega('semData'), estaSemana = segundaDa(hojeIso());
      let inicio = semAberta && semAberta >= estaSemana ? segundaDa(semAberta) : estaSemana;
      const lei = root.Escala && root.Escala.INICIO_5X2;
      if (lei && somaDias(inicio, 6) < lei) inicio = segundaDa(lei);
      const [sems, funcs] = await Promise.all([
        api(`/api/equipes/${unidade.id}/semana?data=${inicio}`).then(r => (r.escala ? [{ inicio, funcionarios: r.escala.funcionarios, abertos: r.escala.abertos, minimo: r.escala.minimo, linhas: r.escala.dados[r.semana], ajustes: r.escala.ajustes || [] }] : [])).catch(() => []),
        api(`/api/equipes/${unidade.id}/funcionarios`).catch(() => []),
      ]);
      semana = sems[0] || null;
      // junta o cadastro completo (matrícula, admissão, entrada, saída) com a escala da semana
      const porId = new Map((funcs || []).map(f => [f.id, f]));
      funcionarios = (semana ? semana.funcionarios : (funcs || [])).map(f => ({ ...(porId.get(f.id) || {}), ...f }));
      if (semana) semana.funcionarios = funcionarios;
    }
    const dados = {
      empresa: {
        fantasia: (contaAtual() && contaAtual().empresa) || empresa.nome || '',
        razao: empresa.razao_social || '', cnpj: empresa.cnpj || '', semCnpj: !!empresa.sem_cnpj,
        endereco: empresa.endereco || '', cidade: empresa.cidade || '', uf: empresa.uf || '', cep: empresa.cep || '',
        telefone: empresa.telefone || '', responsavel: empresa.responsavel || '', responsavelCargo: empresa.responsavel_cargo || '',
        segmento: empresa.segmento || '',
        testemunha1Nome: empresa.testemunha1_nome || '', testemunha1Cpf: empresa.testemunha1_cpf || '',
        testemunha2Nome: empresa.testemunha2_nome || '', testemunha2Cpf: empresa.testemunha2_cpf || '',
      },
      unidade: unidade ? { id: unidade.id, nome: unidade.nome || '', setor: unidade.setor || '', abertos: unidade.abertos || [], abre: unidade.abre || '', fecha: unidade.fecha || '', horasDia: +unidade.horas_dia || 8 } : null,
      semana, funcionarios,
      inicioJornada: semana ? semana.inicio : segundaDa(hojeIso()),
      hoje: hojeIso(),
    };
    dados.faltando = listaFaltando(dados);
    return dados;
  }
  function listaFaltando(d) {
    const f = [];
    if (!tem(d.empresa.razao)) f.push('Razão social — cadastrar em Dados da empresa');
    if (!tem(d.empresa.cnpj) && !d.empresa.semCnpj) f.push('CNPJ — cadastrar em Dados da empresa');
    if (!tem(d.empresa.endereco)) f.push('Endereço — cadastrar em Dados da empresa');
    if (!tem(d.empresa.cidade)) f.push('Cidade — cadastrar em Dados da empresa');
    if (!tem(d.empresa.responsavel)) f.push('Responsável — cadastrar em Dados da empresa');
    if (!tem(d.empresa.responsavelCargo)) f.push('Cargo do responsável — cadastrar em Dados da empresa');
    if (d.unidade && (!tem(d.unidade.abre) || !tem(d.unidade.fecha))) f.push('Horário de funcionamento — cadastrar em Funcionamento da unidade');
    const semMat = d.funcionarios.filter(x => !tem(x.matricula)).length;
    if (semMat) f.push(`${semMat} ${semMat === 1 ? 'funcionário sem' : 'funcionários sem'} matrícula — editar em "Conferir e editar os dados"`);
    const semAdm = d.funcionarios.filter(x => !tem(x.admissao)).length;
    if (semAdm) f.push(`${semAdm} ${semAdm === 1 ? 'funcionário sem' : 'funcionários sem'} data de admissão — editar em "Conferir e editar os dados"`);
    const semCpf = d.funcionarios.filter(x => !tem(x.cpf)).length;
    if (semCpf) f.push(`${semCpf} ${semCpf === 1 ? 'funcionário sem' : 'funcionários sem'} CPF — editar em "Conferir e editar os dados"`);
    const semSal = d.funcionarios.filter(x => x.salario_mensal == null || +x.salario_mensal <= 0).length;
    if (semSal) f.push(`${semSal} ${semSal === 1 ? 'funcionário sem' : 'funcionários sem'} salário mensal — editar em "Conferir e editar os dados"`);
    const semTest = [!tem(d.empresa.testemunha1Nome) || !tem(d.empresa.testemunha1Cpf), !tem(d.empresa.testemunha2Nome) || !tem(d.empresa.testemunha2Cpf)].filter(Boolean).length;
    if (semTest) f.push(`${semTest === 2 ? 'Testemunhas' : 'Uma testemunha'} sem nome ou CPF — editar em "Conferir e editar os dados"`);
    return f;
  }
  async function resumoFaltando() { try { return (await carregaDados()).faltando; } catch { return []; } }

  // ---------- canvas (plaquinhas): mesmo estilo dos modelos (azul, amarelo, Archivo) ----------
  function novoCanvas(w, h) { const cv = document.createElement('canvas'); cv.width = w * 2; cv.height = h * 2; const ctx = cv.getContext('2d'); ctx.scale(2, 2); ctx.textBaseline = 'middle'; return { cv, ctx }; }
  async function cabecalhoPlaca(ctx, W, M, dados, direita) {
    const logoFn = pega('logoEmpresa');
    const logo = (typeof logoFn === 'function') ? await logoFn().catch(() => null) : null;
    const nome = dados.empresa.fantasia || dados.empresa.razao || 'Sua empresa';
    if (logo) {
      const k = Math.min(260 / logo.naturalWidth, 54 / logo.naturalHeight);
      ctx.drawImage(logo, M, 35 - (logo.naturalHeight * k) / 2, logo.naturalWidth * k, logo.naturalHeight * k);
      ctx.fillStyle = '#d5dce6'; ctx.fillRect(M, 68, W - 2 * M, 1);
      ctx.fillStyle = '#0c1b33'; ctx.textAlign = 'right'; ctx.font = '700 20px "Public Sans", Arial, sans-serif'; ctx.fillText(nome, W - M, 35);
    } else {
      ctx.fillStyle = AZUL_ESC; ctx.fillRect(0, 0, W, 70);
      ctx.textAlign = 'left'; ctx.font = '800 26px Archivo, Arial, sans-serif'; ctx.fillStyle = '#fff'; ctx.fillText('SuaEscala', M, 35);
      const lx = M + ctx.measureText('SuaEscala').width; ctx.fillStyle = '#7be08a'; ctx.fillText('5x2', lx, 35);
      ctx.fillStyle = '#fff'; ctx.textAlign = 'right'; ctx.font = '700 20px "Public Sans", Arial, sans-serif'; ctx.fillText(nome, W - M, 35);
    }
    if (direita) { ctx.fillStyle = '#6b778a'; ctx.textAlign = 'right'; ctx.font = '500 14px "Public Sans", Arial, sans-serif'; ctx.fillText(direita, W - M, 88); }
    return 90;
  }
  function rodapePlaca(ctx, W, H, texto) { ctx.textAlign = 'center'; ctx.fillStyle = '#6b778a'; ctx.font = '500 13px "Public Sans", Arial, sans-serif'; ctx.fillText(texto || 'Material de comunicação. As regras da escala seguem a EC 141/2026 e a convenção coletiva da sua categoria.', W / 2, H - 22); }
  function pdfDeCanvases(cvs) {
    const pdfDeJpegs = pega('pdfDeJpegs'), jpgBlob = pega('jpgBlob');
    if (typeof pdfDeJpegs !== 'function' || typeof jpgBlob !== 'function') throw new Error('A geração de PDF não está disponível nesta tela.');
    return (async () => { const imgs = []; for (const cv of cvs) imgs.push({ bytes: new Uint8Array(await (await jpgBlob(cv)).arrayBuffer()), w: cv.width, h: cv.height }); return pdfDeJpegs(imgs); })();
  }
  function baixarBlob(blob, nome) { const baixar = pega('baixar'); if (typeof baixar === 'function') return baixar(blob, nome); const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = nome; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000); }
  function avisoBaixado() { const toast = pega('toast'); if (typeof toast === 'function') toast('Baixado. Confira a pasta de downloads.'); }

  // 01 — Quadro da escala da semana (paisagem): a escala da semana em curso já dentro do quadro.
  async function canvasQuadroSemana(dados) {
    const w = dados.semana;
    if (!w || !w.linhas || !w.linhas.length) throw new Error('Ainda não tem escala para esta semana. Monte a escala primeiro.');
    const desenhaBloco = pega('desenhaBloco');
    if (typeof desenhaBloco !== 'function') throw new Error('A tabela da escala não está disponível nesta tela.');
    const W = 1240, M = 40, altBloco = 48 + 48 + w.linhas.length * 46 + 40 + 30, H = 90 + altBloco + 50;
    const { cv, ctx } = novoCanvas(W, H);
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
    await cabecalhoPlaca(ctx, W, M, dados, `${dados.unidade ? dados.unidade.nome + ' · ' : ''}Semana de ${br(w.inicio)} a ${br(somaDias(w.inicio, 6))}`);
    desenhaBloco(ctx, M, 90, W - 2 * M, w);
    rodapePlaca(ctx, W, H);
    return cv;
  }
  // 02 — Aviso de folga: uma página para cada pessoa de folga hoje; se ninguém folga, uma em branco com a marca.
  function folguistasDeHoje(dados) {
    const w = dados.semana; if (!w) return [];
    const d = Math.round((new Date(dados.hoje + 'T12:00:00Z') - new Date(w.inicio + 'T12:00:00Z')) / 864e5);
    if (d < 0 || d > 6 || !w.abertos[d]) return [];
    const saida = [];
    w.linhas.forEach((l, i) => {
      if (l[d] !== 'F') return;
      const f = w.funcionarios[i];
      let volta = null;
      for (let k = d + 1; k < 7; k++) if (w.abertos[k] && l[k] === 'T') { volta = diaSemanaTxt(w.inicio, k); break; }
      if (!volta) volta = diaSemanaTxt(somaDias(w.inicio, 7), 0);
      const substituto = w.funcionarios.find((_, j) => j !== i && w.linhas[j][d] === 'T');
      saida.push({ nome: f.nome, volta, substituto: substituto ? substituto.nome : null });
    });
    return saida;
  }
  async function canvasAvisoFolga(dados, pessoa) {
    const W = 1240, H = 1754, M = 60;
    const { cv, ctx } = novoCanvas(W, H);
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
    await cabecalhoPlaca(ctx, W, M, dados);
    let y = 150;
    ctx.fillStyle = AZUL; ctx.textAlign = 'center';
    const arred = pega('arred');
    if (typeof arred === 'function') { arred(ctx, M, y, W - 2 * M, 260, 20); } else { ctx.fillRect(M, y, W - 2 * M, 260); }
    ctx.fillStyle = AMARELO;
    if (typeof arred === 'function') { arred(ctx, W / 2 - 160, y + 22, 320, 44, 22); } else { ctx.fillRect(W / 2 - 160, y + 22, 320, 44); }
    ctx.fillStyle = AZUL_ESC; ctx.font = '700 22px "Public Sans", Arial, sans-serif'; ctx.fillText('AVISO DE FOLGA', W / 2, y + 44);
    ctx.fillStyle = '#fff'; ctx.font = '800 88px Archivo, Arial, sans-serif'; ctx.fillText('Hoje estou', W / 2, y + 130); ctx.fillText('de folga', W / 2, y + 215);
    y += 330;
    const campoLinha = (rot, val) => {
      ctx.textAlign = 'left'; ctx.fillStyle = AZUL; ctx.font = '700 24px "Public Sans", Arial, sans-serif'; ctx.fillText(rot.toUpperCase(), M + 20, y);
      ctx.fillStyle = TEXTO; ctx.font = '500 34px "Public Sans", Arial, sans-serif'; ctx.fillText(val, M + 20, y + 48);
      ctx.strokeStyle = '#9aa6b8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(M + 20, y + 78); ctx.lineTo(W - M - 20, y + 78); ctx.stroke();
      y += 150;
    };
    campoLinha('Nome', pessoa ? pessoa.nome : FALTA('nome de quem está de folga'));
    campoLinha('Volto no dia', pessoa ? pessoa.volta : FALTA('dia de volta'));
    campoLinha('Quem atende no meu lugar', pessoa ? (pessoa.substituto || FALTA('quem atende no lugar')) : FALTA('quem atende no lugar'));
    ctx.fillStyle = '#f4f7fc';
    if (typeof arred === 'function') { arred(ctx, M, H - 260, W - 2 * M, 150, 16); } else { ctx.fillRect(M, H - 260, W - 2 * M, 150); }
    ctx.fillStyle = AZUL_ESC; ctx.textAlign = 'center'; ctx.font = '700 28px "Public Sans", Arial, sans-serif';
    ctx.fillText('Aqui todo mundo tem 2 folgas por semana, em rodízio.', W / 2, H - 210);
    ctx.fillText('Assim a equipe descansa e o atendimento continua.', W / 2, H - 165);
    rodapePlaca(ctx, W, H);
    return cv;
  }
  // 03 — Horário de funcionamento: dias e horários da unidade, fechado onde não abre.
  async function canvasHorario(dados) {
    const u = dados.unidade;
    if (!u) throw new Error('Cadastre uma unidade primeiro.');
    const W = 1240, H = 1754, M = 60;
    const { cv, ctx } = novoCanvas(W, H);
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = AZUL; ctx.fillRect(M, M, W - 2 * M, 230);
    await cabecalhoPlaca(ctx, W, M, dados);
    ctx.textAlign = 'center'; ctx.fillStyle = '#c9d8f0'; ctx.font = '700 24px "Public Sans", Arial, sans-serif'; ctx.fillText('HORÁRIO DE', W / 2, M + 130);
    ctx.fillStyle = '#fff'; ctx.font = '800 64px Archivo, Arial, sans-serif'; ctx.fillText('Funcionamento', W / 2, M + 195);
    let y = M + 290;
    const arred = pega('arred');
    DIAS_LONGO.concat(['Feriados']).forEach((dia, i) => {
      const aberto = i < 7 ? !!u.abertos[i] : null;
      if (i % 2 === 0) { ctx.fillStyle = '#f4f7fc'; if (typeof arred === 'function') { arred(ctx, M, y, W - 2 * M, 120, 12); } else { ctx.fillRect(M, y, W - 2 * M, 120); } }
      ctx.textAlign = 'left'; ctx.fillStyle = i === 7 ? AZUL : AZUL_ESC; ctx.font = '700 36px Archivo, Arial, sans-serif'; ctx.fillText(dia, M + 30, y + 60);
      ctx.fillStyle = aberto === false ? '#c4161c' : TEXTO; ctx.font = '700 34px "Public Sans", Arial, sans-serif';
      ctx.fillText(i === 7 ? 'Conforme a escala da semana' : aberto === false ? 'Fechado' : `das ${fmtHora(u.abre)} às ${fmtHora(u.fecha)}`, M + 420, y + 60);
      y += 130;
    });
    ctx.textAlign = 'center'; ctx.fillStyle = AZUL; ctx.font = '700 26px "Public Sans", Arial, sans-serif';
    ctx.fillText('Nossa equipe trabalha na escala 5x2, com 2 folgas por semana em rodízio.', W / 2, y + 40);
    ctx.fillText('O horário de atendimento continua o mesmo.', W / 2, y + 80);
    rodapePlaca(ctx, W, H, 'Preencha com caneta permanente ou imprima a versão já preenchida.');
    return cv;
  }
  // 04 — Aviso aos clientes: escala 5x2, com o nome da empresa no fim.
  async function canvasAvisoClientes(dados) {
    const W = 1240, H = 1754, M = 60;
    const { cv, ctx } = novoCanvas(W, H);
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
    await cabecalhoPlaca(ctx, W, M, dados);
    let y = 170;
    ctx.fillStyle = AMARELO;
    const arred = pega('arred');
    if (typeof arred === 'function') { arred(ctx, W / 2 - 240, y, 480, 44, 22); } else { ctx.fillRect(W / 2 - 240, y, 480, 44); }
    ctx.fillStyle = AZUL_ESC; ctx.textAlign = 'center'; ctx.font = '700 22px "Public Sans", Arial, sans-serif'; ctx.fillText('AVISO AOS CLIENTES', W / 2, y + 22);
    y += 90;
    ctx.fillStyle = AZUL_ESC; ctx.font = '800 64px Archivo, Arial, sans-serif';
    ctx.fillText('Nossa equipe agora', W / 2, y); ctx.fillText('trabalha na', W / 2, y + 80);
    ctx.fillStyle = AZUL; ctx.font = '800 120px Archivo, Arial, sans-serif'; ctx.fillText('escala 5x2', W / 2, y + 200);
    ctx.strokeStyle = AMARELO; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(W / 2 - 160, y + 260); ctx.lineTo(W / 2 + 160, y + 260); ctx.stroke();
    y += 340;
    ctx.fillStyle = TEXTO; ctx.font = '500 32px "Public Sans", Arial, sans-serif';
    ctx.fillText('Cada pessoa da nossa equipe agora tem 2 folgas por semana.', W / 2, y);
    ctx.fillText('É a nova lei, e a gente apoia: equipe descansada atende melhor.', W / 2, y + 50);
    y += 140;
    const caixas = [['Mesmos dias', 'e horários de atendimento'], ['Folgas em rodízio', 'para nunca faltar gente'], ['O mesmo cuidado', 'com você de sempre']];
    const bw = (W - 2 * M - 48) / 3;
    caixas.forEach(([a, b], i) => {
      const x = M + i * (bw + 24);
      ctx.fillStyle = '#f4f7fc';
      if (typeof arred === 'function') { arred(ctx, x, y, bw, 170, 16); } else { ctx.fillRect(x, y, bw, 170); }
      ctx.fillStyle = VERDE; ctx.fillRect(x + bw / 2 - 48, y + 22, 96, 8);
      ctx.fillStyle = AZUL_ESC; ctx.font = '700 28px Archivo, Arial, sans-serif'; ctx.fillText(a, x + bw / 2, y + 70);
      ctx.fillStyle = CINZA; ctx.font = '500 22px "Public Sans", Arial, sans-serif'; ctx.fillText(b, x + bw / 2, y + 115);
    });
    y += 260;
    ctx.fillStyle = AZUL_ESC; ctx.font = '700 38px Archivo, Arial, sans-serif'; ctx.fillText('Obrigado pela preferência.', W / 2, y);
    ctx.strokeStyle = '#9aa6b8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(W / 2 - 400, y + 60); ctx.lineTo(W / 2 + 400, y + 60); ctx.stroke();
    ctx.fillStyle = CINZA; ctx.font = '500 26px "Public Sans", Arial, sans-serif';
    ctx.fillText(dados.empresa.fantasia || dados.empresa.razao || FALTA('nome da empresa'), W / 2, y + 105);
    rodapePlaca(ctx, W, H);
    return cv;
  }

  // ---------- Kit RH: documentos em DOCX, já preenchidos com os dados da conta ----------
  // O que o app não guarda (CPF, salário, testemunhas) aparece como [PREENCHER: ...].
  // A data de início da nova jornada é a segunda da semana em curso (a semana da escala).
  function dadosEmpregado(dados, f) {
    const entrada = f.entrada || (dados.unidade ? dados.unidade.abre : '') || '';
    const saida = f.saida || (dados.unidade ? dados.unidade.fecha : '') || '';
    return {
      nome: f.nome || '', cargo: f.cargo || FALTA('cargo'), matricula: f.matricula || '',
      admissao: f.admissao ? br(f.admissao) : FALTA('data de admissão'),
      cpf: f.cpf ? mascaraCpf(f.cpf) : FALTA('CPF'),
      salario: f.salario_mensal ? formataSalario(f.salario_mensal) : FALTA('salário mensal'),
      entrada: entrada ? fmtHora(entrada) : FALTA('horário de entrada'), saida: saida ? fmtHora(saida) : FALTA('horário de saída'),
      intervalo: intervaloTxt(f), horasDia: dados.unidade ? dados.unidade.horasDia : 8,
      folgas: folgasTxt(f),
    };
  }
  function cabecalhoEmpresa(dados) {
    const e = dados.empresa;
    const test = (nome, cpf) => ({ nome: tem(nome) ? nome : FALTA('nome da testemunha'), cpf: tem(cpf) ? mascaraCpf(cpf) : FALTA('CPF') });
    return {
      razao: campo(e.razao, 'razão social'), cnpj: e.cnpj ? mascaraCnpj(e.cnpj) : FALTA('CNPJ'),
      endereco: campo(e.endereco, 'endereço completo'),
      cidade: campo(e.cidade, 'cidade'), uf: e.uf || FALTA('UF'),
      responsavel: campo(e.responsavel, 'nome do responsável'), cargoResp: campo(e.responsavelCargo, 'cargo do responsável'),
      telefone: e.telefone || FALTA('telefone'),
      testemunha1: test(e.testemunha1Nome, e.testemunha1Cpf), testemunha2: test(e.testemunha2Nome, e.testemunha2Cpf),
    };
  }
  // resumo curto do que vai para o documento (mostrado na tela antes de baixar, para conferir sem baixar)
  function resumoPreview(dados) {
    if (!dados) return '';
    const e = dados.empresa.fantasia || dados.empresa.razao || 'Sua empresa';
    const u = dados.unidade ? `${dados.unidade.nome || 'Unidade'}${dados.unidade.abre && dados.unidade.fecha ? ` (${fmtHora(dados.unidade.abre)}–${fmtHora(dados.unidade.fecha)})` : ''}` : 'Sem unidade';
    const n = dados.funcionarios.length;
    const sem = dados.semana ? ` · semana de ${br(dados.semana.inicio)} a ${br(somaDias(dados.semana.inicio, 6))}` : '';
    return `${e} · ${u} · ${n} ${n === 1 ? 'funcionário' : 'funcionários'}${sem}`;
  }
  function docTermoAditivo(dados, f) {
    const e = cabecalhoEmpresa(dados), p = dadosEmpregado(dados, f), inicio = br(dados.inicioJornada);
    const blocos = [
      { t: 'nota', texto: `Documento gerado com os dados da sua empresa em ${br(dados.hoje)}. Confira com o seu contador ou advogado antes de assinar. Imprima em 2 vias: uma fica com a empresa e a outra com o empregado.` },
      { t: 'p', texto: `Pelo presente instrumento, de um lado **${e.razao}**, inscrita no CNPJ sob o nº ${e.cnpj}, com sede em ${e.endereco}, neste ato representada por **${e.responsavel}**, ${e.cargoResp}, doravante denominada **EMPREGADORA**; e, de outro lado, **${p.nome}**, inscrito(a) no CPF sob o nº ${p.cpf}, ocupante do cargo de ${p.cargo}, admitido(a) em ${p.admissao}, doravante denominado(a) **EMPREGADO(A)**, resolvem firmar este Termo Aditivo ao Contrato Individual de Trabalho, nas condições abaixo.` },
      { t: 'clausula', titulo: 'Cláusula 1ª - Objeto', paras: [`Este termo altera a jornada de trabalho do(a) EMPREGADO(A), que deixa a escala 6x1 (seis dias de trabalho e um de descanso) e passa a cumprir a escala 5x2 (cinco dias de trabalho e dois de descanso por semana), a partir de ${inicio}.`] },
      { t: 'clausula', titulo: 'Cláusula 2ª - Jornada e horário', paras: [`A jornada passa a ser de ${p.horasDia} horas por dia, das ${p.entrada} às ${p.saida}, com intervalo de ${p.intervalo} para repouso e alimentação, totalizando ${p.horasDia * 5} horas por semana.`, 'A jornada semanal nunca passará do limite constitucional em vigor: 42 horas por semana de 15/12/2026 a 14/12/2027 e 40 horas por semana a partir de 15/12/2027. Entre o fim de uma jornada e o início da outra haverá, no mínimo, 11 horas de descanso (CLT, art. 66), e o intervalo para repouso e alimentação seguirá o art. 71 da CLT.'] },
      { t: 'clausula', titulo: 'Cláusula 3ª - Folgas semanais', paras: [`O(A) EMPREGADO(A) terá 2 (duas) folgas por semana, definidas da seguinte forma: ${p.folgas === 'em escala de revezamento' ? 'folgas em escala de revezamento, divulgada no quadro de avisos e pelo link da escala com pelo menos 7 dias de antecedência.' : `folgas fixas, sempre em: ${p.folgas}.`}`, 'Uma das folgas cairá no domingo sempre que possível. No comércio, o descanso coincidirá com o domingo pelo menos uma vez a cada três semanas (Lei 10.101/2000, art. 6º). Nas demais atividades que funcionam aos domingos, será observada a regra aplicável à atividade e a convenção coletiva da categoria.'] },
      { t: 'clausula', titulo: 'Cláusula 4ª - Salário', paras: [`O salário do(a) EMPREGADO(A) fica mantido em R$ ${p.salario} por mês, sem nenhuma redução por causa da diminuição da jornada, conforme a Emenda Constitucional nº 141/2026. Ficam mantidos também os demais benefícios já pagos.`] },
      { t: 'clausula', titulo: 'Cláusula 5ª - Horas extras e feriados', paras: ['O trabalho além da jornada prevista neste termo será pago como hora extra, com adicional mínimo de 50% (cinquenta por cento), ou compensado por banco de horas, quando houver acordo de compensação firmado na forma do art. 59 da CLT.', 'O trabalho em feriado será pago em dobro, salvo se a EMPREGADORA conceder outra folga (Lei 605/1949, art. 9º).'] },
      { t: 'clausula', titulo: 'Cláusula 6ª - Convenção coletiva', paras: ['Prevalecem as regras da convenção ou do acordo coletivo da categoria que sejam compatíveis com a Constituição Federal. Cláusulas que contrariem a Emenda Constitucional nº 141/2026 deixam de valer.'] },
      { t: 'clausula', titulo: 'Cláusula 7ª - Demais condições', paras: ['Todas as demais cláusulas e condições do contrato de trabalho continuam valendo, sem alteração. As partes declaram que leram e entenderam este termo e o assinam em 2 (duas) vias de igual teor, na presença das testemunhas abaixo.'] },
      { t: 'assinaturas', pares: [[e.razao, 'EMPREGADORA'], [p.nome, 'EMPREGADO(A)'], [e.testemunha1.nome, 'CPF: ' + e.testemunha1.cpf], [e.testemunha2.nome, 'CPF: ' + e.testemunha2.cpf]] },
    ];
    return { titulo: 'Termo aditivo ao contrato de trabalho', subtitulo: `Alteração da jornada: da escala 6x1 para a escala 5x2 — ${p.nome}`, blocos };
  }
  function docComunicado(dados) {
    const e = cabecalhoEmpresa(dados), inicio = br(dados.inicioJornada);
    const hoje = new Date(dados.hoje + 'T12:00:00Z');
    const meses = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
    const blocos = [
      { t: 'p', texto: `${e.cidade}, ${hoje.getUTCDate()} de ${meses[hoje.getUTCMonth()]} de ${hoje.getUTCFullYear()}.` },
      { t: 'p', texto: `Olá, equipe da **${dados.empresa.fantasia || e.razao}**.` },
      { t: 'p', texto: `A partir de **${inicio}**, todos nós passamos a trabalhar na **escala 5x2**. A mudança vem da Emenda Constitucional nº 141/2026, que acabou com a escala 6x1 como regra geral no Brasil. Para a nossa equipe, isso quer dizer:` },
      { t: 'item', texto: '**2 folgas por semana** para cada pessoa. Ninguém trabalha 6 dias seguidos.' },
      { t: 'item', texto: '**Até 8 horas por dia**, fora o intervalo do almoço. Na semana, o limite é de 42 horas a partir de 15/12/2026 e de 40 horas a partir de 15/12/2027.' },
      { t: 'item', texto: '**O salário não muda.** A jornada fica menor e o salário continua o mesmo.' },
      { t: 'item', texto: '**A loja continua aberta** nos mesmos dias e horários. Para isso, as folgas são em rodízio: cada pessoa folga em dias diferentes, para o atendimento nunca ficar descoberto.' },
      { t: 'item', texto: '**Domingo de folga em rodízio.** Uma das folgas cai no domingo sempre que possível.' },
      { t: 'item', texto: '**Hora extra só quando for combinada** com a gerência. O que passar da jornada é pago como hora extra ou vai para o banco de horas, se houver acordo assinado.' },
      { t: 'p', texto: `**Como saber as suas folgas:** a escala da semana fica no quadro de avisos e no link que vamos mandar no grupo. Abra no celular, escolha o seu nome e veja os seus dias. A escala é publicada com 7 dias de antecedência.` },
      { t: 'p', texto: `**Trocas de folga, faltas e atestados:** fale com **${e.responsavel}** antes, pelo **${e.telefone}**. Toda troca precisa ser combinada para não deixar nenhum dia sem gente.` },
      { t: 'p', texto: 'Cada pessoa vai assinar um termo aditivo ao contrato com a nova jornada. Qualquer dúvida, é só perguntar.' },
      { t: 'p', texto: 'Obrigado a todos.' },
      { t: 'assinaturas', pares: [[e.responsavel, e.cargoResp], [dados.empresa.fantasia || e.razao, '']] },
      { t: 'quebra' },
      { t: 'p', texto: '**LISTA DE CIÊNCIA**' },
      { t: 'p', texto: `Declaro que recebi e li o comunicado sobre a mudança da escala 6x1 para a escala 5x2 a partir de ${inicio}.` },
      { t: 'tabela', cab: ['Nº', 'Nome completo', 'Cargo', 'Data', 'Assinatura'], larguras: [900, 5600, 2900, 2000, 3600], linhas: dados.funcionarios.map((f, i) => [String(i + 1), f.nome || '', f.cargo || '', '', '']) },
    ];
    return { titulo: 'Comunicado para a equipe', subtitulo: `Nossa escala muda para 5x2 a partir de ${inicio}`, blocos };
  }
  function docBancoHoras(dados, f) {
    const e = cabecalhoEmpresa(dados), p = dadosEmpregado(dados, f), inicio = br(dados.inicioJornada);
    const blocos = [
      { t: 'nota', texto: `Documento gerado com os dados da sua empresa em ${br(dados.hoje)}. Confira a convenção coletiva da sua categoria antes de assinar. Imprima em 2 vias.` },
      { t: 'p', texto: `**EMPREGADORA:** ${e.razao}, CNPJ nº ${e.cnpj}, com sede em ${e.endereco}, representada por ${e.responsavel}, ${e.cargoResp}.` },
      { t: 'p', texto: `**EMPREGADO(A):** ${p.nome}, CPF nº ${p.cpf}, cargo de ${p.cargo}, admitido(a) em ${p.admissao}.` },
      { t: 'p', texto: 'As partes acima firmam este Acordo Individual de Compensação de Horas (banco de horas), com base no art. 59 da Consolidação das Leis do Trabalho (CLT), nas condições abaixo.' },
      { t: 'clausula', titulo: 'Cláusula 1ª - Objeto', paras: ['As horas trabalhadas além da jornada contratual poderão ser compensadas com a diminuição da jornada em outro dia ou com folgas extras, em vez de pagas como hora extra, na forma deste acordo.'] },
      { t: 'clausula', titulo: 'Cláusula 2ª - Jornada de referência', paras: [`A jornada contratual do(a) EMPREGADO(A) é de ${p.horasDia} horas por dia e ${p.horasDia * 5} horas por semana, na escala 5x2, com 2 folgas semanais, respeitado o limite constitucional em vigor (42 horas por semana de 15/12/2026 a 14/12/2027 e 40 horas por semana a partir de 15/12/2027).`] },
      { t: 'clausula', titulo: 'Cláusula 3ª - Limites', paras: ['As horas a mais não passarão de 2 (duas) por dia, e a jornada do dia não passará de 10 (dez) horas, já somadas as horas a mais (CLT, art. 59). Ficam mantidos o descanso mínimo de 11 horas entre uma jornada e outra (CLT, art. 66) e as 2 folgas semanais.'] },
      { t: 'clausula', titulo: 'Cláusula 4ª - Prazo de compensação', paras: ['As horas lançadas no banco serão compensadas em até 6 meses, contados do mês em que foram feitas. O prazo deste acordo nunca será maior que 6 (seis) meses (CLT, art. 59, § 5º).', 'As horas que não forem compensadas dentro do prazo serão pagas como hora extra, com adicional mínimo de 50% (cinquenta por cento), na folha do mês seguinte ao fim do prazo.'] },
      { t: 'clausula', titulo: 'Cláusula 5ª - Como compensar', paras: ['A data da compensação será combinada entre as partes com antecedência mínima de 48 horas, de preferência emendando com as folgas da escala. A compensação será feita na proporção de 1 (uma) hora de descanso para cada hora trabalhada a mais.'] },
      { t: 'clausula', titulo: 'Cláusula 6ª - Controle e extrato', paras: ['As horas de crédito e de débito serão registradas no controle de ponto. Todo mês a EMPREGADORA entregará ao(à) EMPREGADO(A) o extrato do banco de horas, com o saldo do período, que poderá ser conferido e assinado.'] },
      { t: 'clausula', titulo: 'Cláusula 7ª - Fim do contrato', paras: ['Se o contrato de trabalho terminar antes da compensação de todas as horas, as horas a favor do(a) EMPREGADO(A) serão pagas como hora extra, calculadas sobre o salário da data da rescisão (CLT, art. 59, § 3º).'] },
      { t: 'clausula', titulo: 'Cláusula 8ª - Vigência', paras: [`Este acordo vale de ${inicio} a ${br(somaDias(dados.inicioJornada, 180))}, no prazo máximo de 6 (seis) meses, e pode ser renovado por escrito. Qualquer das partes pode encerrá-lo por escrito, com a compensação ou o pagamento do saldo existente.`] },
      { t: 'assinaturas', pares: [[e.razao, 'EMPREGADORA'], [p.nome, 'EMPREGADO(A)'], [e.testemunha1.nome, 'CPF: ' + e.testemunha1.cpf], [e.testemunha2.nome, 'CPF: ' + e.testemunha2.cpf]] },
      { t: 'quebra' },
      { t: 'p', texto: '**EXTRATO MENSAL DO BANCO DE HORAS**' },
      { t: 'p', texto: `Empregado(a): ${p.nome}   ·   Mês de referência: [PREENCHER: mês/ano]` },
      { t: 'tabela', cab: ['Data', 'Horas a mais (crédito)', 'Horas compensadas (débito)', 'Motivo / observação', 'Saldo'], larguras: [2200, 2900, 3100, 4500, 2400], linhas: Array.from({ length: 16 }, () => ['', '', '', '', '']) },
    ];
    return { titulo: 'Acordo individual de compensação de horas', subtitulo: `Banco de horas por acordo individual escrito (CLT, art. 59) — ${p.nome}`, blocos };
  }
  function docAvisoEmpregados(dados) {
    const e = cabecalhoEmpresa(dados), inicio = br(dados.inicioJornada);
    const folgasDaSemana = f => {
      const w = dados.semana; if (!w) return 'revezamento';
      const i = w.funcionarios.findIndex(x => x.id === f.id);
      if (i < 0) return 'revezamento';
      const dias = w.linhas[i].map((c, d) => (c === 'F' && w.abertos[d] ? DIAS_LONGO[d] : null)).filter(Boolean);
      return dias.length ? dias.join(', ') : 'revezamento';
    };
    const blocos = [
      { t: 'p', texto: `A **${e.razao}**, CNPJ nº ${e.cnpj}, comunica a todos os empregados da unidade **${dados.unidade ? dados.unidade.nome : FALTA('nome da unidade')}** que, a partir de **${inicio}**, a jornada de trabalho passa a seguir a escala 5x2, conforme a Emenda Constitucional nº 141/2026:` },
      { t: 'item', texto: 'Cada empregado tem **2 (duas) folgas por semana**, em escala de revezamento.' },
      { t: 'item', texto: 'A jornada é de até **8 horas por dia**, e não passa de 42 horas por semana a partir de 15/12/2026 e de 40 horas por semana a partir de 15/12/2027.' },
      { t: 'item', texto: 'O salário não foi reduzido por causa da nova jornada.' },
      { t: 'item', texto: 'Uma das folgas cai no domingo sempre que possível, em rodízio.' },
      { t: 'item', texto: 'A escala de folgas de cada semana é afixada neste quadro com pelo menos 7 dias de antecedência.' },
      { t: 'item', texto: `Trocas de folga precisam ser combinadas antes com **${e.responsavel}**.` },
      { t: 'p', texto: '**Horário de trabalho**' },
      { t: 'tabela', cab: ['Nome', 'Função', 'Entrada', 'Intervalo', 'Saída', 'Folgas na semana'], larguras: [4000, 2500, 1600, 2500, 1600, 2900],
        linhas: dados.funcionarios.map(f => { const p = dadosEmpregado(dados, f); return [f.nome || '', f.cargo || '', p.entrada, p.intervalo, p.saida, folgasDaSemana(f)]; }) },
      { t: 'p', texto: `${e.cidade}, ${br(dados.hoje)}.   Responsável: ${e.responsavel}, ${e.cargoResp}.` },
    ];
    return { titulo: 'Aviso aos empregados', subtitulo: 'Nova jornada de trabalho e escala de revezamento das folgas', blocos };
  }
  // 05 — Folha de ponto do mês (PDF): empresa, CNPJ, empregado, cargo, mês/ano e as datas
  // do mês já preenchidos; os horários continuam para anotar (é o registro de ponto).
  async function canvasFolhaPonto(dados, f) {
    const e = cabecalhoEmpresa(dados), p = dadosEmpregado(dados, f);
    const [ano, mes] = dados.hoje.slice(0, 7).split('-').map(Number);
    const diasNoMes = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
    const meses = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
    const W = 1240, M = 50, H = 1754;
    const { cv, ctx } = novoCanvas(W, H);
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'left'; ctx.fillStyle = '#0c1b33'; ctx.font = '800 34px Archivo, Arial, sans-serif'; ctx.fillText('Folha de ponto mensal', M, 60);
    ctx.fillStyle = CINZA; ctx.font = '500 20px "Public Sans", Arial, sans-serif'; ctx.fillText('Registro de entrada, intervalo e saída.', M, 92);
    ctx.fillStyle = TEXTO; ctx.font = '700 22px "Public Sans", Arial, sans-serif';
    ctx.fillText(`Empresa: ${e.razao}`, M, 140); ctx.fillText(`CNPJ: ${e.cnpj}`, M + 640, 140);
    ctx.fillText(`Empregado(a): ${p.nome}`, M, 172); ctx.fillText(`Cargo: ${p.cargo}`, M + 640, 172);
    ctx.fillText(`Mês: ${meses[mes - 1]} de ${ano}`, M, 204); ctx.fillText(`Jornada/dia: ${p.horasDia}h00`, M + 640, 204);
    const cols = [['Dia', 70], ['Sem.', 80], ['Entrada', 130], ['Saída intervalo', 150], ['Volta intervalo', 150], ['Saída', 110], ['Horas no dia', 120], ['Observação', 220], ['Rubrica', 110]];
    let y = 240; const lh = 36, hh = 44;
    ctx.fillStyle = AZUL; ctx.fillRect(M, y, W - 2 * M, hh);
    let x = M;
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = '700 18px "Public Sans", Arial, sans-serif';
    cols.forEach(([n, w]) => { ctx.fillText(n, x + w / 2, y + hh / 2); x += w; });
    y += hh;
    for (let dia = 1; dia <= diasNoMes; dia++) {
      const dow = new Date(Date.UTC(ano, mes - 1, dia)).getUTCDay();
      if (dia % 2 === 0) { ctx.fillStyle = '#f4f7fc'; ctx.fillRect(M, y, W - 2 * M, lh); }
      ctx.fillStyle = TEXTO; ctx.font = '500 18px "Public Sans", Arial, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(String(dia), M + 35, y + lh / 2);
      ctx.fillText(DIAS_CURTO[(dow + 6) % 7], M + 70 + 40, y + lh / 2);
      ctx.strokeStyle = '#dfe3ea'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(M, y + lh); ctx.lineTo(W - M, y + lh); ctx.stroke();
      y += lh;
    }
    ctx.strokeStyle = '#dfe3ea'; let xx = M; cols.forEach(([, w]) => { ctx.beginPath(); ctx.moveTo(xx, 240); ctx.lineTo(xx, y); ctx.stroke(); xx += w; });
    ctx.beginPath(); ctx.moveTo(W - M, 240); ctx.lineTo(W - M, y); ctx.stroke();
    ctx.textAlign = 'left'; ctx.fillStyle = TEXTO; ctx.font = '500 20px "Public Sans", Arial, sans-serif';
    ctx.fillText('Assinatura do(a) empregado(a): ______________________', M, y + 50);
    ctx.fillText('Assinatura do responsável: ______________________', M, y + 90);
    ctx.fillStyle = CINZA; ctx.font = 'italic 500 16px "Public Sans", Arial, sans-serif';
    ctx.fillText('Estabelecimento com mais de 20 trabalhadores deve anotar a hora de entrada e de saída (CLT, art. 74, § 2º).', M, y + 130);
    return cv;
  }

  // ---------- downloads ----------
  function docxBlob(doc) {
    const Ooxml = pega('Ooxml');
    if (!Ooxml || typeof Ooxml.arquivosDocxTexto !== 'function') throw new Error('A geração de Word não está disponível nesta tela. Atualize o app.');
    return new Blob([Ooxml.zipBytes(Ooxml.arquivosDocxTexto(doc))], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }
  async function baixarPlaquinha(tipo) {
    const dados = await carregaDados();
    const base = `plaquinha-${slug(dados.empresa.fantasia || dados.empresa.razao)}`;
    if (tipo === 'quadro') { baixarBlob(await pdfDeCanvases([await canvasQuadroSemana(dados)]), `${base}-quadro-semana-${dados.semana.inicio}.pdf`); }
    else if (tipo === 'folga') { const ps = folguistasDeHoje(dados); const cvs = ps.length ? await Promise.all(ps.map(p => canvasAvisoFolga(dados, p))) : [await canvasAvisoFolga(dados, null)]; baixarBlob(await pdfDeCanvases(cvs), `${base}-aviso-folga.pdf`); }
    else if (tipo === 'horario') { baixarBlob(await pdfDeCanvases([await canvasHorario(dados)]), `${base}-horario-funcionamento.pdf`); }
    else if (tipo === 'clientes') { baixarBlob(await pdfDeCanvases([await canvasAvisoClientes(dados)]), `${base}-aviso-clientes.pdf`); }
    else if (tipo === 'todas') {
      const ps = folguistasDeHoje(dados);
      const cvs = [await canvasQuadroSemana(dados), ...(ps.length ? await Promise.all(ps.map(p => canvasAvisoFolga(dados, p))) : [await canvasAvisoFolga(dados, null)]), await canvasHorario(dados), await canvasAvisoClientes(dados)];
      baixarBlob(await pdfDeCanvases(cvs), `${base}-todas.pdf`);
    } else throw new Error('Plaquinha desconhecida.');
    avisoBaixado();
  }
  async function baixarKitRh(tipo) {
    const dados = await carregaDados();
    if (!dados.funcionarios.length) throw new Error('Cadastre pelo menos uma pessoa na equipe antes de baixar o Kit RH.');
    const base = `kit-rh-${slug(dados.empresa.fantasia || dados.empresa.razao)}`;
    const espera = ms => new Promise(r => setTimeout(r, ms));
    if (tipo === 'termo' || tipo === 'todos') {
      for (const f of dados.funcionarios) {
        baixarBlob(docxBlob(docTermoAditivo(dados, f)), `${base}-termo-aditivo-${slug(f.nome)}.docx`);
        await espera(400);
      }
    }
    if (tipo === 'comunicado' || tipo === 'todos') { baixarBlob(docxBlob(docComunicado(dados)), `${base}-comunicado-equipe.docx`); await espera(400); }
    if (tipo === 'banco' || tipo === 'todos') {
      for (const f of dados.funcionarios) { baixarBlob(docxBlob(docBancoHoras(dados, f)), `${base}-banco-horas-${slug(f.nome)}.docx`); await espera(400); }
    }
    if (tipo === 'aviso' || tipo === 'todos') { baixarBlob(docxBlob(docAvisoEmpregados(dados)), `${base}-aviso-empregados.docx`); await espera(400); }
    if (tipo === 'ponto' || tipo === 'todos') {
      const cvs = [];
      for (const f of dados.funcionarios) cvs.push(await canvasFolhaPonto(dados, f));
      baixarBlob(await pdfDeCanvases(cvs), `${base}-folha-ponto-${dados.hoje.slice(0, 7)}.pdf`);
    }
    if (!['termo', 'comunicado', 'banco', 'aviso', 'ponto', 'todos'].includes(tipo)) throw new Error('Documento desconhecido.');
    avisoBaixado();
  }

  const apiPublica = { carregaDados, listaFaltando, resumoFaltando, resumoPreview, baixarPlaquinha, baixarKitRh, canvasHorario, canvasQuadroSemana, canvasAvisoFolga, canvasAvisoClientes, docTermoAditivo, docComunicado, docBancoHoras, docAvisoEmpregados, canvasFolhaPonto, folguistasDeHoje, FALTA, campo, limpaCpf, mascaraCpf, validaCpf, parseSalario, formataSalario, corpoFuncionario };
  if (typeof module !== 'undefined' && module.exports) module.exports = apiPublica;
  else root.MateriaisPersonalizados = apiPublica;
})(typeof window !== 'undefined' ? window : globalThis);
