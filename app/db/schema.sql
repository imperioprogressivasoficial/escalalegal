create table if not exists leads (
  id serial primary key, criado_em timestamptz not null default now(),
  nome text not null, empresa text, whatsapp text not null, email text, setor text,
  funcionarios int, escala jsonb, utm jsonb default '{}'::jsonb, ip text, status text not null default 'novo'
);

create table if not exists usuarios (
  id serial primary key,
  criado_em timestamptz not null default now(),
  nome text not null,
  empresa text not null,
  email text not null unique,
  whatsapp text,
  senha_hash text not null,
  acesso_liberado boolean not null default false,
  liberado_em timestamptz
);

create table if not exists equipes (
  id serial primary key,
  usuario_id int not null references usuarios(id) on delete cascade,
  criado_em timestamptz not null default now(),
  nome text not null,
  setor text not null,
  abertos jsonb not null,
  minimo jsonb not null
);
create index if not exists equipes_usuario_idx on equipes (usuario_id);

create table if not exists funcionarios (
  id serial primary key,
  equipe_id int not null references equipes(id) on delete cascade,
  nome text not null,
  cargo text,
  folga_fixa jsonb not null default '[]'::jsonb,
  ativo boolean not null default true
);
create index if not exists funcionarios_equipe_idx on funcionarios (equipe_id);

create table if not exists escalas (
  id serial primary key,
  equipe_id int not null references equipes(id) on delete cascade,
  criado_em timestamptz not null default now(),
  inicio date not null,
  semanas int not null,
  funcionarios jsonb not null,
  abertos jsonb not null,
  minimo jsonb not null,
  dados jsonb not null,
  alertas jsonb not null default '[]'::jsonb
);
create index if not exists escalas_equipe_idx on escalas (equipe_id, criado_em desc);

-- compras que chegam antes do cadastro (webhook do checkout)
create table if not exists compras (
  email text primary key,
  criado_em timestamptz not null default now(),
  origem text
);

-- ---------- v2: entrega de acesso após a compra ----------
-- conta criada pela compra ainda não tem senha (a pessoa define pelo link do e-mail)
alter table usuarios alter column senha_hash drop not null;
alter table usuarios alter column empresa drop not null;
alter table usuarios add column if not exists sessao_v int not null default 0;
alter table usuarios add column if not exists origem text;
alter table usuarios add column if not exists ultimo_acesso timestamptz;

alter table compras add column if not exists status text not null default 'aprovada';
alter table compras add column if not exists nome text;
alter table compras add column if not exists transacao text;
alter table compras add column if not exists atualizado_em timestamptz not null default now();

-- todo evento recebido do checkout fica guardado (auditoria e suporte)
create table if not exists pagamentos_eventos (
  id bigserial primary key,
  criado_em timestamptz not null default now(),
  email text,
  acao text not null,           -- liberar | bloquear | ignorar | erro
  evento text,
  plataforma text,
  payload jsonb
);
create index if not exists pagamentos_eventos_email_idx on pagamentos_eventos (email, criado_em desc);

-- compras feitas pelo Google Play (app Android): o purchaseToken é único, então a mesma compra não libera duas vezes
create table if not exists play_compras (
  token text primary key,
  criado_em timestamptz not null default now(),
  order_id text,
  email text not null,
  produto text not null,        -- mensal | anual
  situacao text                 -- consumida | reconhecida | pendente
);
create index if not exists play_compras_email_idx on play_compras (email);

-- compras feitas pela App Store (app do iPhone): a transação da Apple é única, então a mesma compra não libera duas vezes
create table if not exists apple_compras (
  transacao text primary key,
  criado_em timestamptz not null default now(),
  ambiente text not null,       -- Production | Sandbox (compra de teste)
  email text not null,
  produto text not null         -- mensal | anual
);
create index if not exists apple_compras_email_idx on apple_compras (email);

-- links de criar/redefinir senha (guarda só o hash do token)
create table if not exists acesso_tokens (
  token_hash text primary key,
  usuario_id int not null references usuarios(id) on delete cascade,
  criado_em timestamptz not null default now(),
  expira_em timestamptz not null,
  usado_em timestamptz
);
create index if not exists acesso_tokens_usuario_idx on acesso_tokens (usuario_id);

-- fila de e-mails: tenta de novo se o SMTP falhar
create table if not exists emails (
  id bigserial primary key,
  criado_em timestamptz not null default now(),
  para text not null,
  assunto text not null,
  html text not null,
  texto text not null,
  tentativas int not null default 0,
  proxima_em timestamptz not null default now(),
  enviado_em timestamptz,
  erro text
);
create index if not exists emails_pendentes_idx on emails (proxima_em) where enviado_em is null;

-- ---------- v3: gestão completa ----------
alter table funcionarios add column if not exists matricula text;
alter table funcionarios add column if not exists admissao date;
alter table funcionarios add column if not exists telefone text;
-- v11: CPF e salário do funcionário (para o Kit RH sair preenchido; editável dentro do app, em "Seus materiais")
alter table funcionarios add column if not exists cpf text;
alter table funcionarios add column if not exists salario_mensal numeric(12,2);

-- pessoas com acesso à empresa (conta) de outro usuário: gestor (edita) ou contador (consulta e relatórios)
create table if not exists membros (
  id serial primary key,
  conta_id int not null references usuarios(id) on delete cascade,
  usuario_id int not null references usuarios(id) on delete cascade,
  papel text not null check (papel in ('gestor', 'contador')),
  criado_em timestamptz not null default now(),
  unique (conta_id, usuario_id)
);
create index if not exists membros_usuario_idx on membros (usuario_id);

-- férias, atestado, falta, afastamento, folga extra, banco de horas
create table if not exists ocorrencias (
  id serial primary key,
  funcionario_id int not null references funcionarios(id) on delete cascade,
  tipo text not null,
  inicio date not null,
  fim date not null,
  horas numeric(6,2),
  obs text,
  criado_por int references usuarios(id) on delete set null,
  criado_em timestamptz not null default now()
);
create index if not exists ocorrencias_func_idx on ocorrencias (funcionario_id, inicio);

-- quem mudou o quê (aparece no histórico da empresa)
create table if not exists auditoria (
  id bigserial primary key,
  conta_id int not null references usuarios(id) on delete cascade,
  usuario_id int references usuarios(id) on delete set null,
  criado_em timestamptz not null default now(),
  acao text not null
);
create index if not exists auditoria_conta_idx on auditoria (conta_id, id desc);

-- ---------- v4: integração contábil e acesso do funcionário ----------
-- dados da empresa e códigos dos eventos da folha (rubricas do sistema do contador)
create table if not exists empresa_config (
  conta_id int primary key references usuarios(id) on delete cascade,
  razao_social text,
  cnpj text,
  eventos jsonb not null default '{}'::jsonb,
  api_prefixo text,
  api_hash text unique,
  api_criado_em timestamptz,
  atualizado_em timestamptz not null default now()
);

-- mês fechado: trava alterações e guarda os números como foram entregues ao contador
create table if not exists fechamentos (
  conta_id int not null references usuarios(id) on delete cascade,
  mes text not null,
  fechado_em timestamptz not null default now(),
  fechado_por int references usuarios(id) on delete set null,
  dados jsonb not null,
  primary key (conta_id, mes)
);

-- link da escala para os funcionários (só leitura, sem login)
alter table equipes add column if not exists link_token text unique;

-- ---------- v5: primeiro acesso guiado, porte, estado e feriados da cidade ----------
alter table empresa_config add column if not exists porte text;
alter table empresa_config add column if not exists uf text;
alter table empresa_config add column if not exists cidade text;
alter table empresa_config add column if not exists feriados_locais text[] not null default '{}';
alter table equipes add column if not exists horas_dia numeric(4,2) not null default 8;

-- ---------- v6: escala que se adapta ao segmento ----------
alter table equipes add column if not exists abre text;
alter table equipes add column if not exists fecha text;
-- função que não pode faltar no dia (ex.: farmacêutico): [{ nome, chave, minimo: [7] }]
alter table equipes add column if not exists criticas jsonb not null default '[]'::jsonb;
alter table empresa_config add column if not exists segmento text;

-- v7: várias empresas na mesma conta e programa de indicação
-- empresa extra = um "usuário" sem login (origem 'empresa_extra'); quem a criou entra nela como dono via membros
alter table membros drop constraint if exists membros_papel_check;
alter table membros add constraint membros_papel_check check (papel in ('gestor', 'contador', 'dono'));
alter table usuarios add column if not exists ref_codigo text unique;
alter table usuarios add column if not exists indicado_por int references usuarios(id) on delete set null;
alter table usuarios add column if not exists pix text;
alter table leads add column if not exists ref text;
-- gerador grátis do blog: de onde veio o lead e quando autorizou o envio (LGPD)
alter table leads add column if not exists origem text;
alter table leads add column if not exists consentimento_em timestamptz;
alter table leads add column if not exists novidades boolean not null default false;
-- uma comissão por compra indicada: devida -> paga (ou cancelada se houver reembolso antes de pagar)
create table if not exists comissoes (
  id serial primary key,
  afiliado_id int not null references usuarios(id) on delete cascade,
  comprador_email text not null unique,
  valor numeric(10,2) not null,
  status text not null default 'devida' check (status in ('devida', 'paga', 'cancelada')),
  criado_em timestamptz not null default now(),
  pago_em timestamptz
);
create index if not exists comissoes_afiliado_idx on comissoes (afiliado_id, status);

-- ---------- v8: cadastro completo da empresa (logo depois da compra) e progresso da área do cliente ----------
alter table empresa_config add column if not exists telefone text;
alter table empresa_config add column if not exists responsavel text;
alter table empresa_config add column if not exists responsavel_cargo text;
alter table empresa_config add column if not exists cep text;
alter table empresa_config add column if not exists endereco text;
alter table empresa_config add column if not exists sem_cnpj boolean not null default false;
-- v11: testemunhas dos documentos do Kit RH (editáveis dentro do app, em "Seus materiais")
alter table empresa_config add column if not exists testemunha1_nome text;
alter table empresa_config add column if not exists testemunha1_cpf text;
alter table empresa_config add column if not exists testemunha2_nome text;
alter table empresa_config add column if not exists testemunha2_cpf text;
alter table empresa_config add column if not exists funcionarios_qtd int;
alter table empresa_config add column if not exists unidades_qtd int;
-- nomes das unidades que a pessoa disse no cadastro (o quiz monta a escala de cada uma)
alter table empresa_config add column if not exists unidades_nomes text[];
-- CNPJ de cada unidade que tem o próprio (vazio = usa o da empresa)
alter table empresa_config add column if not exists unidades_cnpj text[];
alter table equipes add column if not exists cnpj text;
-- folgas da semana separadas (ex.: terça e sexta) em vez de seguidas; a empresa escolhe no quiz ou em Funcionamento
alter table equipes add column if not exists folgas_separadas boolean not null default false;
alter table escalas add column if not exists folgas_separadas boolean;
alter table empresa_config add column if not exists como_conheceu text;
alter table empresa_config add column if not exists como_conheceu_outro text;
alter table empresa_config add column if not exists cadastro_em timestamptz;
alter table empresa_config add column if not exists escala_enviada_em timestamptz;
alter table compras add column if not exists whatsapp text;

-- configurações feitas no /admin (ex.: token da API de Conversões da Meta)
create table if not exists config (
  chave text primary key,
  valor text,
  atualizado_em timestamptz not null default now()
);

-- primeiro acesso por função: jornada e folgas de cada função (o motor usa por pessoa)
alter table equipes add column if not exists funcoes jsonb not null default '[]'::jsonb;
alter table funcionarios add column if not exists dias_semana int not null default 5;
alter table funcionarios add column if not exists entrada text;
alter table funcionarios add column if not exists saida text;
alter table funcionarios add column if not exists intervalo_min int;
alter table funcionarios add column if not exists folga_pref jsonb not null default '[]'::jsonb;
alter table escalas add column if not exists ajustes jsonb not null default '[]'::jsonb;
-- A1: o que muda a escala no snapshot (mínimo da função que não pode faltar e segmento da unidade)
alter table escalas add column if not exists criticas jsonb;
alter table escalas add column if not exists setor text;
-- A3: trocas manuais de célula, para o refazer reaplicar em vez de apagar
alter table escalas add column if not exists overrides jsonb not null default '[]'::jsonb;

-- ---------- v9: materiais extras (order bumps do checkout: Kit RH, Calculadora, Plaquinhas) ----------
-- um registro por e-mail e extra; reembolso/chargeback do extra muda só o status dele
create table if not exists extras_compras (
  id serial primary key,
  email text not null,
  extra text not null,
  transacao text,
  status text not null default 'aprovada',
  origem text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (email, extra)
);
alter table extras_compras drop constraint if exists extras_compras_extra_check;
alter table extras_compras add constraint extras_compras_extra_check check (extra in ('kit_rh', 'calculadora', 'plaquinhas'));
alter table extras_compras drop constraint if exists extras_compras_status_check;
alter table extras_compras add constraint extras_compras_status_check check (status in ('aprovada', 'reembolsada'));

-- notificações do app (sino). papel: null = todos da conta, 'dono' = dono e gerente, 'contador'. chave evita repetir.
create table if not exists notificacoes (
  id serial primary key,
  conta_id int not null references usuarios(id) on delete cascade,
  papel text,
  tipo text not null,
  titulo text not null,
  texto text,
  link text,
  chave text,
  lida boolean not null default false,
  criado_em timestamptz not null default now()
);
create unique index if not exists notificacoes_chave_idx on notificacoes (conta_id, chave) where chave is not null;
create index if not exists notificacoes_conta_idx on notificacoes (conta_id, criado_em desc);

-- suporte: conversa com o assistente que precisou de uma pessoa (ou o cliente tocou em "Falar com o suporte").
-- Uma linha por conversa (conversa_id = 'u<usuario>-<id do widget>'); repetir só atualiza.
create table if not exists suporte_chamados (
  id serial primary key,
  conversa_id text not null,
  usuario_id int not null references usuarios(id) on delete cascade,
  conta_id int references usuarios(id) on delete set null,
  resumo text,
  conversa jsonb not null default '[]',
  tela text,
  origem text,
  status text not null default 'aberto',
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create unique index if not exists suporte_chamados_conversa_idx on suporte_chamados (conversa_id);
create index if not exists suporte_chamados_status_idx on suporte_chamados (status, atualizado_em desc);
-- chamado do site (visitante sem conta): usuario_id vazio, origem 'site'
alter table suporte_chamados alter column usuario_id drop not null;
alter table suporte_chamados drop constraint if exists suporte_chamados_status_check;
alter table suporte_chamados add constraint suporte_chamados_status_check check (status in ('aberto', 'fechado'));

-- ---------- v10: sexo do colaborador (domingo das mulheres, CLT art. 386) e feriados por unidade ----------
-- sexo: 'F', 'M' ou vazio (não informado). Usado só para o revezamento de domingo.
alter table funcionarios add column if not exists sexo text;
-- feriados da unidade: { abre: [datas em que abre], removidos: [datas tratadas como dia normal], extras: [{data, nome}] }
alter table equipes add column if not exists feriados_config jsonb not null default '{}'::jsonb;
-- feriados com a unidade fechada que entraram na escala (para refazer as semanas futuras quando mudar)
alter table escalas add column if not exists feriados jsonb;
-- escolha do aviso de cookies guardada na conta: quem já respondeu não vê o aviso de novo (outro aparelho, app na tela inicial)
alter table usuarios add column if not exists cookies text;

-- planos: mensal, anual ou vitalicio (compra antiga única, sem vencimento). acesso_ate nulo = sem vencimento
alter table usuarios add column if not exists plano text;
alter table usuarios add column if not exists acesso_ate timestamptz;
alter table usuarios add column if not exists assinatura_id text;
alter table usuarios add column if not exists plano_status text;
alter table compras add column if not exists plano text;
alter table compras add column if not exists acesso_ate timestamptz;
alter table compras add column if not exists assinatura_id text;
alter table compras add column if not exists plano_status text;
alter table compras add column if not exists pedido_em timestamptz;
alter table compras add column if not exists pedidos text[] not null default '{}';

-- 12x36 (CLT, art. 59-A): regime da pessoa e o dia do primeiro plantão (dia sim, dia não a partir dele)
alter table funcionarios add column if not exists regime text not null default '5x2';
alter table funcionarios add column if not exists plantao_inicio date;
-- fim de semana revezado: 0 = folga no sábado nas semanas pares (desde 01/01/2024), 1 = no domingo; null = a escala decide
alter table funcionarios add column if not exists fds_alterna smallint;
-- true = não trabalha nos feriados em que a unidade abre (folga no feriado, fora as 2 da semana)
alter table funcionarios add column if not exists sem_feriado boolean not null default false;
-- horário diferente em algum dia da semana (ex.: sábado sai mais cedo): {"5": {"entrada": "08:00", "saida": "12:00"}}, 0 = segunda
alter table funcionarios add column if not exists horarios_dia jsonb;
-- horário só de uma data (mudado na escala, ex.: sai mais cedo no dia 24/12): {"2026-12-24": {"entrada": "08:00", "saida": "14:00"}}
alter table funcionarios add column if not exists horarios_data jsonb;
-- cargo de confiança (gerente, CLT art. 62, II): fora do controle de jornada; pode trabalhar 6 dias, com o descanso semanal (Lei 605/49)
alter table funcionarios add column if not exists confianca boolean not null default false;
-- prestador de serviço (não é CLT): até 6 dias, fora da conta de horas e do rodízio do domingo da CLT
alter table funcionarios add column if not exists prestador boolean not null default false;
-- só fim de semana e feriado: trabalha sábado, domingo e feriado em que a unidade abre; folga nos outros dias
alter table funcionarios add column if not exists so_fds boolean not null default false;
-- folga que reveza semana sim, semana não com a folga fixa: {dias:[...], par:0|1}
alter table funcionarios add column if not exists folga_alterna jsonb;
-- olhinho: a pessoa continua na escala, mas não sai na escala enviada (imagem, PDF, planilha, link da equipe)
alter table funcionarios add column if not exists oculto boolean not null default false;
-- ordem na escala: quem marca "por último" (gerente, responsável) aparece depois dos outros
alter table funcionarios add column if not exists por_ultimo boolean not null default false;

-- cor da marca da empresa (#rrggbb): pinta a escala na imagem, no PDF e na impressão
alter table empresa_config add column if not exists cor_marca text;
alter table empresa_config add column if not exists cor_folga text;

-- uso do sistema: 1 bloco = até 5 minutos com o app aberto (painel Uso do sistema no /admin)
create table if not exists uso_diario (
  usuario_id int not null references usuarios(id) on delete cascade,
  dia date not null,
  blocos int not null default 1,
  primary key (usuario_id, dia)
);
create index if not exists uso_diario_dia_idx on uso_diario (dia);

-- artigos do blog publicados pelo artigo automático diário (somam aos de blog/artigos.js)
create table if not exists blog_posts (
  slug text primary key,
  titulo text not null, curto text, h1 text, etiqueta text not null default 'Nova lei',
  resumo text not null, descricao text not null, corpo text not null,
  faq jsonb not null default '[]'::jsonb, base text, relacionados jsonb not null default '[]'::jsonb,
  foto bytea, foto_tipo text, foto_alt text, foto_credito text,
  status text not null default 'publicado',
  publicado timestamptz not null default now(), atualizado timestamptz not null default now(), criado_em timestamptz not null default now()
);

-- banco de horas: a folga de compensação leva junto o desconto das horas (apagar a folga apaga o desconto)
alter table ocorrencias add column if not exists vinculo int references ocorrencias(id) on delete cascade;
create index if not exists ocorrencias_vinculo_idx on ocorrencias (vinculo);
-- prazo para compensar as horas: 6 meses (acordo individual) ou 12 (acordo/convenção coletiva) — CLT, art. 59, §§ 2º e 5º
alter table empresa_config add column if not exists banco_prazo_meses int not null default 6;
-- planilha do banco de horas (lançada do ponto, em minutos): horas com 4 casas para 0:13 não virar 0:12 ou 0:14 na soma
do $$ begin
  if (select numeric_scale from information_schema.columns where table_name='ocorrencias' and column_name='horas') < 4 then
    alter table ocorrencias alter column horas type numeric(8,4);
  end if;
end $$;

-- ---------- v12: logomarca de cada unidade (Funcionamento) ----------
create table if not exists equipe_logo (
  equipe_id integer primary key references equipes(id) on delete cascade,
  logo bytea not null, tipo text not null, em timestamptz not null default now());

-- ---------- v13: comissão recorrente da indicação (uma por pagamento) ----------
alter table comissoes add column if not exists pedido text;
alter table comissoes add column if not exists plano text;
alter table comissoes add column if not exists base numeric(10,2);
alter table comissoes drop constraint if exists comissoes_comprador_email_key;
create unique index if not exists comissoes_pedido_idx on comissoes (pedido) where pedido is not null;

-- ---------- v14: link do colaborador: ciência da escala e pedido de troca de folga ----------
-- ciência: a pessoa confirma "Li e estou ciente" da versão da escala dela (dias = o que ela viu, para mostrar o que mudou depois)
create table if not exists ciencias (
  id serial primary key,
  equipe_id int not null references equipes(id) on delete cascade,
  nome text not null, versao text not null, dias jsonb not null default '[]'::jsonb,
  confirmado_em timestamptz not null default now(),
  unique (equipe_id, nome, versao));
create index if not exists ciencias_equipe_idx on ciencias (equipe_id, nome, confirmado_em desc);
-- troca de folga pedida pelo colaborador no link; o dono ou o gestor aprova (aplica na escala) ou recusa
create table if not exists trocas (
  id serial primary key,
  equipe_id int not null references equipes(id) on delete cascade,
  funcionario_id int references funcionarios(id) on delete cascade,
  nome text not null, de date not null, para date not null, motivo text,
  status text not null default 'pendente', resposta text,
  criado_em timestamptz not null default now(), resolvido_em timestamptz, resolvido_por int);
create index if not exists trocas_equipe_idx on trocas (equipe_id, status, criado_em desc);

-- pop-ups vistos por conta (novidades, indicação): aparecem uma vez por pessoa, em qualquer aparelho
alter table usuarios add column if not exists vistos jsonb not null default '{}'::jsonb;

-- notícias do dia (blog + tela Notícias do app): mesmo artigo do blog, com a fonte original
alter table blog_posts add column if not exists tipo text not null default 'artigo';
alter table blog_posts add column if not exists fonte_url text;
alter table blog_posts add column if not exists fonte_nome text;
-- link do banco de horas para o Google Planilhas (=IMPORTDATA), separado do link da equipe
alter table empresa_config add column if not exists banco_token text;
create unique index if not exists empresa_config_banco_token on empresa_config (banco_token) where banco_token is not null;

-- avisos no celular (web push): uma linha por aparelho que aceitou receber
create table if not exists push_inscricoes (
  id serial primary key,
  usuario_id int not null references usuarios(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  android boolean not null default false,
  criado_em timestamptz not null default now()
);
create index if not exists push_inscricoes_usuario_idx on push_inscricoes (usuario_id);

-- atestado (ou outro comprovante) guardado junto da ausência: foto ou PDF, um por ocorrência
create table if not exists ocorrencia_anexos (
  ocorrencia_id int primary key references ocorrencias(id) on delete cascade,
  nome text,
  tipo text not null,
  tamanho int not null,
  dados bytea not null,
  criado_por int,
  criado_em timestamptz not null default now()
);

-- Escalinha (conversa com IA): liberada conta a conta no /admin enquanto está em teste
alter table usuarios add column if not exists escalinha boolean not null default false;

-- endereço de cada loja ou unidade (cadastro com 2+ unidades): feriados do estado de cada uma
alter table empresa_config add column if not exists unidades_end jsonb;
alter table equipes add column if not exists cep text;
alter table equipes add column if not exists endereco text;
alter table equipes add column if not exists uf text;
alter table equipes add column if not exists cidade text;
-- modelo da escala da unidade: 5x2 (nova lei, padrão) ou 6x1 (1 folga por semana, a pedido do cliente; a análise avisa que está fora da lei)
alter table equipes add column if not exists modelo text not null default '5x2';
alter table escalas add column if not exists modelo text;

-- Escalinha (conversa): cada conversa fica guardada para a pessoa voltar nela em qualquer aparelho
create table if not exists escalinha_conversas (
  usuario_id integer not null references usuarios(id) on delete cascade,
  id text not null,
  conta_id integer not null,
  titulo text not null default '',
  msgs jsonb not null default '[]',
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  primary key (usuario_id, id)
);
create index if not exists escalinha_conversas_recentes on escalinha_conversas (usuario_id, conta_id, atualizado_em desc);

-- turnos da unidade (ex.: Manhã 06:00–14:00, Tarde, Noite): cada um com mínimo de pessoas por dia; cada colaborador fica em um turno
alter table equipes add column if not exists turnos jsonb not null default '[]'::jsonb;
alter table funcionarios add column if not exists turno text;

-- folga banco antes de 16/12/2026 descontava 8h24 (jornada da nova lei); antes da lei o dia era de 8h. Corrige só esses débitos (idempotente).
update ocorrencias b set horas = -8 * (f.fim - f.inicio + 1)
  from ocorrencias f
  where b.vinculo = f.id and b.tipo = 'banco_horas' and f.tipo = 'folga_extra' and f.fim < date '2026-12-16'
    and b.horas = -8.4 * (f.fim - f.inicio + 1);

-- quem fica fora do banco de horas (ex.: veterinário prestador). Nulo = automático: prestador e cargo de confiança ficam fora.
alter table funcionarios add column if not exists fora_banco boolean;
-- dia de folga banco (FB): o desconto já vem da folga. Horas a menos digitadas na planilha nesse mesmo dia descontavam duas vezes.
delete from ocorrencias p using ocorrencias f
  where p.tipo = 'banco_horas' and p.obs = 'Do ponto' and p.horas < 0 and p.vinculo is null
    and f.funcionario_id = p.funcionario_id and f.tipo = 'folga_extra' and p.inicio between f.inicio and f.fim
    and exists (select 1 from ocorrencias b where b.vinculo = f.id and b.tipo = 'banco_horas');
