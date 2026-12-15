const $ = s => document.querySelector(s);
const tela = $('#tela'), nav = $('#nav'), modal = $('#modal');

const P = {
  camera:'M4 8h4l2-3h4l2 3h4v12H4zM12 10a3.500 3.500 0 110 7 3.500 3.500 0 010-7z',
  volta:'M15 5l-7 7 7 7', mais:'M12 5v14M5 12h14', seta:'M9 5l7 7-7 7',
  casa:'M3 11l9-8 9 8v10h-6v-6H9v6H3z', pino:'M12 22s7-7 7-13a7 7 0 10-14 0c0 6 7 13 7 13zM12 7v4',
  escudo:'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z', perfil:'M12 4a4 4 0 110 8 4 4 0 010-8zM4 21c1-8 15-8 16 0',
  fone:'M5 3h4l2 5-3 2c1 3 3 5 6 6l2-3 5 2v4c0 1-1 2-2 2C10 21 3 14 3 5c0-1 1-2 2-2z',
  chat:'M4 4h16v13H9l-5 4z', livro:'M3 5c3-1 6-1 9 1 3-2 6-2 9-1v14c-3-1-6-1-9 1-3-2-6-2-9-1zM12 6v14',
  coracao:'M12 3a9 9 0 110 18 9 9 0 010-18zM8 12h8M12 8v8', alerta:'M12 3l10 18H2zM12 10v4M12 17v.5',
  lixo:'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14', ok:'M5 13l4 4L19 7'
};
const ico = n => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;
const logo = '<img class="logo" alt="" src="img/imagem1.png">';

// Dados salvos apenas neste aparelho
let dados = { nome:'', contatos:[], fone:'', noturno:false, viu:false };
try { Object.assign(dados, JSON.parse(localStorage.getItem('shelock')) || {}); } catch {}
function salvar() {
  try { localStorage.setItem('shelock', JSON.stringify(dados)); }
  catch { aviso('Não foi possível salvar neste navegador.'); }
}
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
let tToast;
function aviso(msg) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(tToast); tToast = setTimeout(() => t.hidden = true, 3500);
}

// ---------- Localização ----------
let pos = null, vigia = null, fim = null, atual = '', estado = '', onde = '';
const linkMapa = () => pos ? `https://maps.google.com/?q=${pos.lat},${pos.lon}` : '';
const msgSOS = () => ['ALERTA SHELOCK: posso estar em perigo e talvez não consiga responder.',
  'Nome: ' + (dados.nome || 'não informado'), 'Telefone: ' + (dados.fone || 'não informado'),
  'Localização: ' + localSOS(), 'Data e hora: ' + new Date().toLocaleString('pt-BR'),
  'Procure ajuda e ligue 190 (Polícia) ou 192 (SAMU).'].join('\n');
const wa = (n, m) => `https://wa.me/${n.length <= 11 ? '55' + n : n}?text=${encodeURIComponent(m)}`;
function sms(m) {
  const sep = /iPhone|iPad/.test(navigator.userAgent) ? '&' : '?';
  const n = dados.contatos.map(c => c.tel).join(','), b = encodeURIComponent(m);
  return /iPhone|iPad/.test(navigator.userAgent) ? `sms:/open?addresses=${n}&body=${b}` : `sms:${n}?body=${b}`;
}
const guardar = p => {
  pos = { lat:p.coords.latitude.toFixed(5), lon:p.coords.longitude.toFixed(5) };
  dados.ultima = { ...pos, t:p.timestamp || Date.now() }; salvar();
};
const localSOS = () => pos ? linkMapa() : dados.ultima
  ? `última conhecida em ${new Date(dados.ultima.t).toLocaleString('pt-BR')}: https://maps.google.com/?q=${dados.ultima.lat},${dados.ultima.lon}` : 'não disponível';
// atualiza a última posição ao abrir, só se a permissão já foi dada
navigator.permissions?.query({ name:'geolocation' }).then(p => {
  if (p.state === 'granted') navigator.geolocation.getCurrentPosition(guardar, () => {}, { maximumAge:600000 });
}).catch(() => {});
const chave = () => pos ? (+pos.lat).toFixed(4) + (+pos.lon).toFixed(4) : '';
// não redesenha enquanto a pessoa está digitando
const atualizar = () => { if (atual === 'local' && document.activeElement?.id !== 'onde') ir('local'); };

function motivo(e) {
  if (window.self !== window.top) return 'Esta prévia bloqueia o GPS. Abra o shelock-completo.html pelo Live Server.';
  if (!window.isSecureContext) return 'O GPS só funciona em https ou localhost (Live Server).';
  if (e?.code === 1) return 'Localização bloqueada. Clique no ícone ao lado do endereço, permita a localização e tente de novo.';
  return 'Não encontrei sua posição. Ligue a localização do aparelho e tente de novo.';
}
const erroGPS = e => aviso(motivo(e));

function iniciar() {
  parar();
  if (!navigator.geolocation) { estado = 'Este navegador não tem localização.'; return ir('local'); }
  estado = 'Buscando sua posição…';
  const achou = p => { const antes = chave(); guardar(p); estado = ''; if (antes !== chave()) atualizar(); };
  // tenta o GPS preciso; se falhar, tenta pela rede (computadores sem GPS)
  const observar = preciso => {
    vigia = navigator.geolocation.watchPosition(achou, e => {
      if (pos && e.code !== 1) return;
      navigator.geolocation.clearWatch(vigia);
      if (preciso && e.code !== 1) return observar(false);
      parar(); estado = motivo(e); atualizar();
    }, { enableHighAccuracy:preciso, timeout:15000, maximumAge:30000 });
  };
  observar(true);
  fim = setTimeout(() => { parar(); atualizar(); }, 3600000);
  ir('local');
}
function parar() {
  if (vigia !== null) navigator.geolocation.clearWatch(vigia);
  clearTimeout(fim); vigia = null; pos = null; estado = '';
}
const msgLocal = () => ['Estou compartilhando onde estou.', onde && 'Local: ' + onde, linkMapa()].filter(Boolean).join(' ');

// ---------- Fotinhas dos contatos ----------
function avatar(g) {
  const homem = g === 'h';
  return `<svg class="avatar" viewBox="0 0 48 48" role="img" aria-label="${homem ? 'Homem' : 'Mulher'}"><g stroke="none">
    <circle cx="24" cy="24" r="24" fill="${homem ? '#cfe0f5' : '#f6cbd3'}"/>
    ${homem ? '' : '<path fill="#3b1c14" d="M10 38C7 2 41 2 38 38z"/>'}
    <path fill="${homem ? '#2f5d8c' : '#b3122f'}" d="M9 43c3-15 27-15 30 0q-15 10-30 0z"/>
    <circle cx="24" cy="21" r="10" fill="#e8ab88"/>
    <path fill="#3b1c14" d="${homem ? 'M13 21C10 5 38 5 35 21q-3-8-7-7-8 3-15 7z' : 'M14 21C12 6 36 6 34 21q-10-1-13-9-2 7-7 9z'}"/>
    <path fill="none" stroke="#4a241a" stroke-width="1.5" d="M20 21h.1M28 21h.1M20 26q4 3 8 0"/></g></svg>`;
}
function verContato(i) {
  const c = dados.contatos[i];
  abrir(`<div class="grande">${avatar(c.genero)}</div><h2>${esc(c.nome)}</h2><p>${c.tel}</p>
    <a class="btn" href="tel:${c.tel}">Ligar</a>
    <a class="btn" target="_blank" rel="noopener" href="${wa(c.tel, 'Oi! Estou bem, só passando para avisar.')}">Avisar que estou bem</a>
    <button class="btn leve" data-genero="${i}">Trocar para foto de ${c.genero === 'h' ? 'mulher' : 'homem'}</button>
    <button class="btn leve" data-apagar="${i}">Excluir contato</button>`);
}

// ---------- Telas ----------
const topo = (titulo, extra = '<span style="width:38px"></span>') =>
  `<div class="topo"><button class="icone" data-ir="inicio" aria-label="Voltar">${ico('volta')}</button><h2>${titulo}</h2>${extra}</div>`;
const item = (icone, titulo, sub, attr, tag = 'button') =>
  `<${tag} class="card" ${attr}>${ico(icone)}<span><b>${titulo}</b><small>${sub}</small></span>${ico('seta')}</${tag}>`;

const slides = [
  ['Sua segurança em primeiro lugar.', 'Um app feito para te proteger, apoiar e lembrar que você nunca está sozinha.'],
  ['Peça ajuda rápido.', 'O botão SOS prepara uma mensagem com sua localização. Você confirma o envio.'],
  ['Seus contatos de confiança.', 'Cadastre quem pode te ajudar. Os números ficam só neste aparelho.'],
  ['Você não está sozinha.', 'Ligue 180 e outros canais de apoio a um toque.']
];
let slide = 0;

const faq = [
  ['Ele me agrediu', /me bat|apanh|agred|agress|empurr|soco|tapa|enforc|machuc/, 'Sinto muito. Você não tem culpa. Se ele ainda está perto, ligue 190. Procure atendimento médico, mesmo sem marcas visíveis (principalmente se houve aperto no pescoço), e fotografe os ferimentos.'],
  ['Estou em perigo agora', /perigo|socorro|arma|me matar|trancad|esta aqui|arrombando/, 'Ligue <a href="tel:190">190</a> já. Se não puder falar, deixe a ligação aberta. Vá para um lugar com saída e outras pessoas, evitando cozinha e banheiro. Use o botão SOS para avisar seus contatos.'],
  ['Como identificar um relacionamento abusivo?', /abusiv|ciume|control|relacionamento|proib|celular|humilh/, 'Observe: vigia seu celular, controla roupas, dinheiro ou amizades, humilha, ameaça, culpa você pelas explosões, força sexo. Depois costuma pedir desculpas e repetir. Um sinal já merece atenção.'],
  ['Quais são os tipos de violência?', /tipos|psicologic|patrimonial|moral|vicari/, 'A Lei Maria da Penha inclui violência física, psicológica, sexual, patrimonial, moral e, desde 2026, vicária (atingir você por meio de filhos ou pessoas próximas).'],
  ['O que fazer se estiver sendo ameaçada?', /ameac|medo/, 'Não apague nada: guarde mensagens, áudios e capturas no Cofre. Avise alguém de confiança e registre boletim de ocorrência. Ameaça é crime. Em risco imediato, ligue 190.'],
  ['Como solicitar uma medida protetiva?', /medida|protetiva|juiz/, 'Peça em qualquer delegacia, na Defensoria ou no Ministério Público, contando o que aconteceu. Não precisa de advogado nem de boletim de ocorrência. O juiz tem até 48 horas para decidir.'],
  ['Ele descumpriu a medida protetiva', /descumpri|voltou|aproximou/, 'Ligue 190 na hora. Descumprir medida protetiva é crime. Registre data, hora e provas e avise a delegacia e quem acompanha o seu caso.'],
  ['Como registrar um boletim de ocorrência?', /boletim|registr|denunci|prazo|b\.?o\b/, 'Vá à Delegacia da Mulher ou a qualquer delegacia. Muitos estados têm delegacia online. Leve documento e provas. Alguns crimes têm prazo para representar, então não deixe para depois.'],
  ['Sofri violência sexual, o que fazer?', /sexual|estupr|forcou|abusou/, 'Sinto muito. A culpa não é sua. Procure um hospital o quanto antes, de preferência em até 72 horas, para prevenir HIV, outras infecções e gravidez. O SUS atende sem boletim de ocorrência. Se puder, não tome banho antes e guarde as roupas em papel.'],
  ['Estão me perseguindo', /persegu|segui|stalk|insist/, 'Perseguição repetida, presencial ou pela internet, é crime (art. 147-A do Código Penal). Anote datas, guarde provas, mude trajetos e avise pessoas próximas.'],
  ['Vazaram ou ameaçam vazar fotos íntimas', /foto|intima|nude|vaz|video/, 'Divulgar imagem íntima sem consentimento é crime. Não pague nem envie mais nada. Salve capturas com links e datas, denuncie na plataforma e procure a delegacia.'],
  ['Dependo dele financeiramente', /dinheiro|depend|aluguel|emprego|trabalho|morar/, 'Existe auxílio-aluguel de até 6 meses para quem está em vulnerabilidade, pedido ao juiz. A lei também permite manter o vínculo de emprego por até 6 meses de afastamento. Procure o CRAS ou a Defensoria.'],
  ['Como montar um plano de segurança?', /plano|sair de casa|fugir|seguranca/, 'Separe documentos, remédios, dinheiro, chaves e carregador. Combine uma palavra de código, escolha para onde ir e decore dois telefones. Não conte o plano ao agressor.'],
  ['Onde encontrar ajuda?', /ajuda|onde|delegacia|apoio|advogad|defensoria/, 'O <a href="tel:180">180</a> é gratuito e funciona 24 horas. Procure também a Delegacia da Mulher, o Centro de Referência, a Casa da Mulher Brasileira e a Defensoria. Veja Pontos de Apoio.'],
  ['Como ajudar uma amiga?', /amig|vizinh|irma|colega|mae|filha/, 'Ouça sem julgar, acredite, não pressione. Combine um código, ofereça companhia e guarde provas se ela pedir. Não confronte o agressor. Se ouvir agressão, ligue 190.'],
  ['Estou triste e me sentindo sozinha', /triste|sozinha|ansios|culpa|chorar|depress|suicid|morrer/, 'Você não está sozinha e a culpa não é sua. O CVV atende pelo <a href="tel:188">188</a>, 24 horas. O CAPS e o posto de saúde também acolhem. Quer chamar alguém de confiança agora?']
];
let conversa = [];
let tema = null, nivel = 0;
// próximo passo de cada assunto, na mesma ordem da lista acima
const mais = ['Peça um laudo ou prontuário no atendimento e guarde no Cofre. Depois registre o boletim e peça medida protetiva.',
  'Ao falar com o 190, diga primeiro o endereço. Deixe combinado um código com alguém próximo.',
  'Anote situações com data no Cofre; o padrão fica mais claro. Conversar com o 180 ajuda a avaliar o risco.',
  'Um mesmo caso pode reunir vários tipos. Descreva todos ao registrar.',
  'Ameaça de morte, arma ou separação recente aumentam o risco: conte isso à polícia e peça medida protetiva.',
  'Leve o relato, datas, provas e nomes de testemunhas. Diga se há arma em casa e se existem filhos.',
  'Tenha a decisão da medida com você e anote cada aproximação.',
  'Peça o número do registro e uma cópia. Se não quiserem registrar, procure a Defensoria ou o Ministério Público.',
  'No hospital, peça acompanhamento psicológico. Você decide depois sobre denunciar.',
  'Revise o compartilhamento de localização, senhas e aparelhos desconhecidos no carro ou na bolsa.',
  'Não apague a conversa. O site stopncii.org ajuda a bloquear a imagem em plataformas participantes.',
  'No CRAS, pergunte sobre CadÚnico, benefícios e abrigo. Separe seus documentos e os dos filhos.',
  'Se houver filhos, combine com eles para onde ir e como ligar para o 190.',
  'Antes de sair, ligue para confirmar o horário e leve alguém, se puder.',
  'Pergunte: o que você precisa agora? Mantenha contato mesmo que ela ainda não queira denunciar.',
  'Respire devagar e procure uma pessoa de confiança hoje. Se a dor ficar insuportável, ligue 188 ou 192.'];
let relacionados = [1, 3, 6, 14];
function perguntar(t) {
  const limpo = t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const achados = faq.map((f, i) => [f[0] === t ? 99 : (limpo.match(new RegExp(f[1].source, 'g')) || []).length + (i < 2 && f[1].test(limpo) ? 10 : 0), i])
    .filter(x => x[0]).sort((a, b) => b[0] - a[0]);
  let r;
  if (achados.length) {
    tema = achados[0][1]; nivel = 0; r = faq[tema][2];
    if (achados[1] && achados[0][0] < 99) r += '<br><br><b>Sobre o outro ponto:</b> ' + faq[achados[1][1]][2];
    relacionados = ({ 0:[5,6,8], 1:[7,5,13], 2:[3,4,12], 4:[5,7,12], 5:[6,7,12], 9:[10,4,7], 11:[12,5,13], 14:[2,4,13] })[tema] || [5,7,13];
  } else if (tema !== null && /^(sim|e |e\?|como|mais|depois|quero|pode|explica|continua|entao|o que faco)/.test(limpo)) {
    r = nivel++ ? 'Para o seu caso específico, fale com o 180 ou com a Defensoria Pública. Posso ajudar com outro tema?' : mais[tema];
  } else if (/^(oi|ola|bom dia|boa (tarde|noite))/.test(limpo)) r = 'Oi, estou aqui. Pode me contar com suas palavras o que está acontecendo.';
  else if (/obrigad|valeu/.test(limpo)) r = 'De nada. Você merece estar segura.';
  else r = 'Quero entender melhor. Isso envolve agressão, ameaça, perseguição, fotos, dinheiro ou uma amiga? Se houver perigo agora, ligue <a href="tel:190">190</a>.';
  conversa.push([t, r]); ir('she');
  [...tela.querySelectorAll('.eu')].pop()?.scrollIntoView({ block:'start' });
}
const abertoLogo = '<img alt="" style="width:80px;margin:auto" src="img/imagem2.png">';

let cofreChave = null, itens = [];
const FIGS = ['🌙','🌻','🐱','🍓','⭐','🐢','🎈','🍀','🦋','🍋','🐠','🌵','🔔','🍩','🚲','🏠'];
const embaralhar = () => FIGS.map((_, i) => [Math.random(), i]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
let toques = [], primeira = null, ordem = embaralhar(), erros = 0, espera = 0;
function trancarCofre() {
  if (cofreChave) ordem = embaralhar();
  itens.forEach(i => i.url && URL.revokeObjectURL(i.url));
  cofreChave = null; itens = []; toques = [];
  if (atual !== 'cofre') primeira = null;
}
async function figura(i) {
  if (toques.length >= 5) return;
  if (Date.now() < espera) return aviso(`Aguarde ${Math.ceil((espera - Date.now()) / 1000)} segundos.`);
  toques.push(i);
  if (toques.length < 5) return ir('cofre');
  const seq = toques.join('-'), novo = !localStorage.getItem('shelock-desenho');
  if (novo && !primeira) { primeira = seq; toques = []; ordem = embaralhar(); return ir('cofre'); }
  if (novo && primeira !== seq) { primeira = null; toques = []; aviso('As sequências não são iguais. Crie de novo.'); return ir('cofre'); }
  ir('cofre'); await destrancar(seq); toques = []; primeira = null;
  if (!cofreChave && atual === 'cofre') ir('cofre');
}
const banco = () => new Promise((ok, erro) => { const p = indexedDB.open('shelock-cofre2'); p.onupgradeneeded = () => p.result.createObjectStore('i', { autoIncrement:true }); p.onsuccess = () => ok(p.result); p.onerror = () => erro(p.error); });
async function loja(modo, fn) {
  const db = await banco();
  return new Promise((ok, erro) => { const t = db.transaction('i', modo), r = fn(t.objectStore('i')); t.oncomplete = () => { db.close(); ok(r.result); }; t.onabort = () => { db.close(); erro(t.error); }; });
}
const cifrar = async (buf) => { const iv = crypto.getRandomValues(new Uint8Array(12)); return { iv, d: await crypto.subtle.encrypt({ name:'AES-GCM', iv }, cofreChave, buf) }; };
const abrirCifra = c => crypto.subtle.decrypt({ name:'AES-GCM', iv:c.iv }, cofreChave, c.d);
const json = o => new TextEncoder().encode(JSON.stringify(o));
const ler = b => JSON.parse(new TextDecoder().decode(b));
async function destrancar(senha) {
  if (!crypto.subtle) return aviso('O cofre precisa de https ou localhost.');
  let c; try { c = JSON.parse(localStorage.getItem('shelock-desenho')); } catch {}
  const sal = c ? new Uint8Array(c.sal) : crypto.getRandomValues(new Uint8Array(16));
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(senha), 'PBKDF2', false, ['deriveKey']);
  cofreChave = await crypto.subtle.deriveKey({ name:'PBKDF2', salt:sal, iterations:310000, hash:'SHA-256' }, base, { name:'AES-GCM', length:256 }, false, ['encrypt','decrypt']);
  try {
    if (c) await abrirCifra({ iv:new Uint8Array(c.iv), d:new Uint8Array(c.d) });
    else { const v = await cifrar(json('ok')); localStorage.setItem('shelock-desenho', JSON.stringify({ sal:[...sal], iv:[...v.iv], d:[...new Uint8Array(v.d)] })); }
    erros = 0; await listar();
  } catch { cofreChave = null; if (++erros >= 3) espera = Date.now() + 30000 * (erros - 2); aviso('Sequência incorreta ou armazenamento bloqueado.'); ir('cofre'); }
}
async function listar() {
  const ids = await loja('readonly', o => o.getAllKeys()), regs = await loja('readonly', o => o.getAll());
  itens.forEach(i => i.url && URL.revokeObjectURL(i.url));
  itens = await Promise.all(regs.map(async (r, i) => {
    const m = { id:ids[i], r, ...ler(await abrirCifra(r.meta)) };
    if (r.arq && m.tipo.startsWith('image/')) m.url = URL.createObjectURL(new Blob([await abrirCifra(r.arq)], { type:m.tipo }));
    return m;
  }));
  if (atual === 'cofre') ir('cofre');
}
async function guardarProva(f) {
  const arq = f.get('arq'), texto = f.get('texto').trim();
  if (!texto && !arq.size) return aviso('Escreva um relato ou escolha um arquivo.');
  if (arq.size > 50e6) return aviso('Arquivo acima de 50 MB.');
  try {
    const reg = { meta: await cifrar(json({ data:f.get('data'), texto, nome:arq.size ? arq.name : '', tipo:arq.type })) };
    if (arq.size) reg.arq = await cifrar(await arq.arrayBuffer());
    await loja('readwrite', o => o.add(reg)); await listar(); aviso('Guardado com criptografia.');
  } catch { aviso('Não foi possível guardar.'); }
}
async function baixar(i) {
  const it = itens[i], url = URL.createObjectURL(new Blob([await abrirCifra(it.r.arq)], { type:it.tipo }));
  abrir(`<p>${esc(it.nome)}</p><a class="btn" href="${url}" download="${esc(it.nome)}">Salvar cópia</a>`);
}
const linkar = (icone, t, sub, href) => item(icone, t, sub, `href="${href}" target="_blank" rel="noopener"`, 'a');
const mapaDe = q => 'https://www.google.com/maps/search/' + encodeURIComponent(q + (pos ? ` perto de ${pos.lat},${pos.lon}` : ' perto de mim'));

const telas = {
  she: () => { const chip = i => `<button data-faq="${faq[i][0]}">${faq[i][0]}</button>`;
    return topo('She') + abertoLogo + '<div class="fala">Sou a She. Conte com suas palavras ou escolha um tema. A conversa não é salva.</div>' +
    conversa.map(([q, r]) => `<div class="fala eu">${esc(q)}</div><div class="fala">${r}</div>`).join('') +
    `<div class="chips">${relacionados.map(chip).join('')}${tema !== null ? '<button data-faq="Quero saber mais">Quero saber mais</button>' : ''}</div>
    <form data-she><input name="q" aria-label="Sua mensagem" placeholder="Escreva aqui" required autocomplete="off"><button class="btn">Enviar</button></form>
    <details><summary>Ver todos os temas</summary><div class="chips">${faq.map((_, i) => chip(i)).join('')}</div></details>`; },
  cofre: () => topo('Cofre de Evidências') + (!cofreChave
    ? `<p>${localStorage.getItem('shelock-desenho') ? 'Toque as suas 5 figuras secretas, na ordem.' : primeira ? 'Repita a sequência para confirmar.' : 'Crie seu segredo: invente uma história que só você conheça e toque 5 figuras na ordem dela.'}</p>
      <div class="marcas">${'●'.repeat(toques.length)}${'○'.repeat(5 - toques.length)}</div>
      <div class="figs">${ordem.map(i => `<button data-fig="${i}" aria-label="figura ${FIGS[i]}">${FIGS[i]}</button>`).join('')}</div>
      <button class="btn leve" data-acao="limpar">Recomeçar</button><small>Não há recuperação: se esquecer a sequência, os registros não abrem.</small>`
    : `<form data-prova><input name="data" type="date" aria-label="Data" value="${new Date().toLocaleDateString('sv')}" required><textarea name="texto" aria-label="Relato" placeholder="O que aconteceu? Onde? Quem viu?"></textarea><input name="arq" type="file" aria-label="Foto, vídeo, áudio ou documento" accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.txt"><button class="btn">Guardar no cofre</button></form>
      <h2>${itens.length} registro(s)</h2>` +
      [...itens].sort((a, b) => b.data.localeCompare(a.data)).map(it => `<div class="card prova">${it.url ? `<img src="${it.url}" alt="">` : ico(it.nome ? 'livro' : 'chat')}<span><b>${esc(it.data.split('-').reverse().join('/'))}</b><small>${esc(it.texto)} ${esc(it.nome)}</small></span>${it.nome ? `<button class="icone" data-baixar="${itens.indexOf(it)}">Abrir</button>` : ''}<button class="icone" data-excluir="${it.id}" aria-label="Excluir">${ico('lixo')}</button></div>`).join('') +
      '<button class="btn leve" data-acao="trancar">Trancar cofre</button>'),
  pontos: () => topo('Pontos de Apoio') + '<p>Toque para ver no mapa. Ligue antes para confirmar o horário.</p>' +
    [['Delegacia da Mulher'],['Hospital'],['Centro de Referência de Atendimento à Mulher'],['Casa da Mulher Brasileira'],['Defensoria Pública']].map(([q]) => linkar('pino', q, 'Ver no mapa', mapaDe(q))).join('') +
    [['190','Polícia Militar'],['180','Central de Atendimento à Mulher'],['192','SAMU'],['193','Bombeiros'],['100','Direitos Humanos'],['188','CVV, apoio emocional']].map(([n, t]) => item('fone', n, t, `href="tel:${n}"`, 'a')).join(''),
  educar: () => topo('Aprender') +
    [['Os cinco tipos de violência','Física, psicológica, sexual, patrimonial e moral, conforme a Lei Maria da Penha.'],['Plano de segurança','Separe documentos, remédios, dinheiro e carregador. Combine um código e um destino.'],['Violência digital','Não apague ameaças. Faça capturas com data, troque senhas e revise o compartilhamento de localização.']].map(([t, x]) => `<details class="card"><summary><b>${t}</b></summary><p>${x}</p></details>`).join('') +
    linkar('livro','Instituto Maria da Penha','Artigos e materiais','https://www.institutomariadapenha.org.br') +
    linkar('livro','Ministério das Mulheres','Informações oficiais','https://www.gov.br/mulheres') +
    linkar('livro','Vídeos no YouTube','Busca sobre prevenção','https://www.youtube.com/results?search_query=lei+maria+da+penha+como+pedir+ajuda'),
  splash: () => `<div class="palco"><i></i><i></i><i></i><div class="conjunto"><img class="peca" alt="Cadeado" src="img/imagem3.png"><img class="peca chave" alt="" src="img/imagem4.png"></div></div>
    <h1 class="marca">Shelock</h1><p>Sua segurança começa quando você tem para onde recorrer.</p><div class="barra"><i></i></div>
    <button class="btn entrar" data-acao="ajuda">Preciso de ajuda agora</button>
    <button class="sos-rapido" data-acao="semajuda">Entrar sem pedir ajuda</button>
    <a class="sos-rapido" href="tel:190">Ligue 190</a>`,
  gravar: () => topo('Gravação de áudio') + `<p>${rec?.state === 'recording' ? 'Gravando. Mantenha o app aberto e a tela ligada.' : 'Grave o que está acontecendo. Salve antes de fechar o app.'}</p>
    <button class="btn" data-acao="gravar">${rec?.state === 'recording' ? 'Parar gravação' : 'Iniciar gravação'}</button>` +
    (audioURL ? `<audio controls src="${audioURL}" style="width:100%"></audio><a class="btn leve" href="${audioURL}" download="shelock-audio.${audioExt}">Salvar no aparelho</a>` : ''),
  intro: () => `<div class="arte">${logo}</div><h2 class="marca">Shelock</h2><h2>${slides[slide][0]}</h2><p>${slides[slide][1]}</p>
    <div class="pontos">${slides.map((_, i) => `<i class="${i === slide ? 'on' : ''}"></i>`).join('')}</div>
    <button class="btn" data-acao="proximo">Próximo</button><button class="icone" data-acao="pular">Pular</button>`,
  inicio: () => `<div><h2>Olá${dados.nome ? ', ' + esc(dados.nome) : ''}!</h2><p>Você está segura hoje?</p></div>
    <div class="grade"><button class="btn leve" data-acao="bem">Estou bem</button><button class="btn" data-acao="sos">Preciso de ajuda</button></div>
    <button class="sos" data-acao="sos">${ico('alerta')}<b>SOS</b>Peça ajuda agora</button>
    <div class="grade">${[['contatos','perfil','Meus Contatos'],['local','pino','Compartilhar Localização'],['recursos','livro','Recursos e Apoio'],['config','escudo','Configurações'],['foto','camera','Foto rápida'],['gravar','chat','Gravar áudio'],['she','chat','Assistente She'],['cofre','escudo','Cofre de Evidências'],['pontos','pino','Pontos de Apoio'],['educar','livro','Aprender']]
      .map(([t, i, n]) => `<button class="card" data-ir="${t}">${ico(i)}${n}</button>`).join('')}</div>`,
  contatos: () => topo('Meus Contatos', `<button class="icone" data-acao="novo" aria-label="Adicionar contato">${ico('mais')}</button>`) +
    '<p>Adicione pessoas de confiança para te ajudar em caso de emergência.</p>' +
    (dados.contatos.map((c, i) => `<div class="card"><button class="pessoa" data-ver="${i}">${avatar(c.genero)}<span><b>${esc(c.nome)}</b><small>${c.tel}</small></span></button>
      <a class="icone" href="tel:${c.tel}" aria-label="Ligar">${ico('fone')}</a></div>`).join('')
      || '<button class="btn" data-acao="novo">Adicionar primeiro contato</button>'),
  local: () => {
    let mapa = `<div class="mapa"><p>${estado || 'Toque em Ativar para ver onde você está.'}</p></div>`;
    if (pos) {
      const la = +pos.lat, lo = +pos.lon;
      mapa = window.self === window.top
        ? `<iframe class="mapa" title="Mapa" src="https://www.openstreetmap.org/export/embed.html?bbox=${lo-.005},${la-.004},${lo+.005},${la+.004}&marker=${la},${lo}"></iframe>`
        : `<div class="mapa"><p>Posição: ${la}, ${lo}<br>Use “Abrir no Google Maps” para ver o mapa.</p></div>`;
    }
    const envio = dados.contatos.map((c, i) => `<a class="btn leve" data-loc="${i}" target="_blank" rel="noopener" href="#">Enviar para ${esc(c.nome)}</a>`).join('') ||
      '<button class="btn leve" data-ir="contatos">Cadastrar contato</button>';
    return topo('Localização') + mapa +
      (pos ? `<a class="btn leve" target="_blank" rel="noopener" href="${linkMapa()}">Abrir no Google Maps</a>` : '') +
      `<button class="btn" data-acao="${vigia !== null ? 'parar' : 'iniciar'}">${vigia !== null ? 'Parar localização' : 'Ativar por até 1 hora'}</button>
      <input id="onde" aria-label="Onde você está" placeholder="Endereço ou ponto de referência (opcional)" value="${esc(onde)}">` + envio +
      '<small>O contato recebe a posição do momento do envio.</small>';
  },
  foto: () => topo('Foto rápida') +
    (foto ? `<img class="previa" src="${fotoURL}" alt="Foto tirada">` : '<p>Fotografe o lugar onde você está e envie para alguém de confiança.</p>') +
    `<label class="btn">${foto ? 'Tirar outra foto' : 'Abrir câmera'}<input type="file" accept="image/*" capture="environment" data-foto hidden></label>
    <label class="btn leve">Usar câmera frontal<input type="file" accept="image/*" capture="user" data-foto hidden></label>` +
    (foto ? `<button class="btn" data-acao="enviarFoto">Enviar foto e localização</button>
      <a class="btn leve" href="${fotoURL}" download="shelock-foto.jpg">Salvar no aparelho</a>` : '') +
    '<small>A foto não é enviada sozinha e some ao fechar o app.</small>',
  recursos: () => topo('Recursos e Apoio') + '<p>Você não está sozinha. Aqui você encontra ajuda.</p>' +
    item('alerta','Ligue 190','Polícia Militar, emergências','href="tel:190"','a') +
    item('fone','Ligue 180','Central de Atendimento à Mulher','href="tel:180"','a') +
    item('chat','Chat de Apoio','WhatsApp oficial do Ligue 180','href="https://wa.me/556196100180" target="_blank" rel="noopener"','a') +
    item('livro','Informações','Direitos e dicas de segurança','data-acao="info"') +
    item('coracao','Rede de Apoio','Delegacia da Mulher perto de você','href="https://www.google.com/maps/search/Delegacia+da+Mulher" target="_blank" rel="noopener"','a'),
  config: () => topo('Configurações') +
    item('perfil','Meu nome', esc(dados.nome) || 'Toque para informar','data-acao="nome"') +
    `<button class="card" data-acao="tema" role="switch" aria-checked="${dados.noturno}"><span><b>Tema</b><small>${dados.noturno ? 'Escuro' : 'Claro'}</small></span><em class="chavinha"><i>${dados.noturno ? '☾' : '☀'}</i></em></button>` +
    item('fone','Meu telefone', esc(dados.fone) || 'Vai na mensagem de alerta','data-acao="fone"') +
    item('livro','Privacidade','Seus dados ficam só neste aparelho','data-acao="privacidade"') +
    item('coracao','Sobre o Shelock','Por uma vida mais segura','data-acao="sobre"') +
    item('lixo','Apagar meus dados','Remove nome e contatos','data-acao="sair"'),
  sucesso: () => `<div class="feito">${ico('ok')}</div><h1>Você está mais segura!</h1><p>Conte sempre com o Shelock.</p><button class="btn" data-ir="inicio">Voltar para o Início</button>`
};

function ir(nome, voltando) {
  const animar = nome !== atual || nome === 'intro'; // não repete ao atualizar o GPS
  if (!voltando && nome !== atual) history[nome === 'splash' || !atual ? 'replaceState' : 'pushState']({ t:nome }, '');
  atual = nome;
  if (nome !== 'cofre') trancarCofre();
  $('#app').dataset.aba = nome;
  tela.className = nome === 'splash' ? 'centro splash' : ['intro','sucesso'].includes(nome) ? 'centro' : '';
  tela.innerHTML = telas[nome]();
  if (animar) { void tela.offsetWidth; tela.classList.add('entra'); tela.scrollTop = 0; }
  nav.hidden = ['splash','intro','sucesso'].includes(nome);
  nav.innerHTML = [['inicio','casa','Início'],['local','pino','Mapa'],['recursos','escudo','Recursos'],['config','perfil','Perfil']]
    .map(([t, i, n]) => `<button data-ir="${t}" class="${t === nome ? 'on' : ''}">${ico(i)}${n}</button>`).join('');
}

// ---------- Janelas ----------
let contagem;
function abrir(html) {
  modal.innerHTML = `<div class="folha"><button class="x" data-acao="fechar" aria-label="Fechar">✕</button>${html}</div>`;
  modal.hidden = false;
}
function fechar() { clearInterval(contagem); modal.hidden = true; }

function sos() {
  if (vigia === null) pos = null; // evita enviar uma posição antiga
  const ligar = '<a class="btn" href="tel:190">Ligar 190 (Polícia)</a>';
  navigator.geolocation?.getCurrentPosition(guardar,
    () => navigator.geolocation.getCurrentPosition(guardar, erroGPS, { timeout:8000 }),
    { enableHighAccuracy:true, timeout:8000 });
  navigator.vibrate?.(300);
    abrir(`<h2>Envie seu alerta</h2><p>Toque abaixo e confirme o envio. Nada é enviado sozinho.</p><small>Localização: ${pos ? 'atual' : dados.ultima ? 'última conhecida, de ' + new Date(dados.ultima.t).toLocaleString('pt-BR') : 'buscando…'}</small>${ligar}` +
      dados.contatos.map((c, i) => `<a class="btn" data-wa="${i}" target="_blank" rel="noopener" href="#">WhatsApp: ${esc(c.nome)}</a>`).join('') +
      (dados.contatos.length ? '<a class="btn" data-sms href="#">SMS para todos</a>' : '<p>Você ainda não cadastrou contatos.</p>') +
      '<button class="btn leve" data-acao="audio">Gravar áudio</button><button class="btn leve" data-acao="camera">Tirar foto do local</button><a class="btn leve" href="tel:180">Ligar 180</a>');
}

let foto = null, fotoURL = '';
document.addEventListener('change', e => {
  if (e.target.dataset.foto === undefined || !e.target.files[0]) return;
  foto = e.target.files[0];
  URL.revokeObjectURL(fotoURL);
  fotoURL = URL.createObjectURL(foto);
  if (vigia === null) pos = null;
  navigator.geolocation?.getCurrentPosition(p => { guardar(p); aviso('Localização pronta para enviar.'); }, erroGPS, { timeout:10000 });
  ir('foto');
});

let rec = null, audioURL = '', audioExt = 'webm';
async function gravar() {
  if (rec?.state === 'recording') return rec.stop();
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return aviso('Gravação indisponível. Abra o app em https.');
  try {
    const fluxo = await navigator.mediaDevices.getUserMedia({ audio:true }), partes = [];
    rec = new MediaRecorder(fluxo);
    rec.ondataavailable = e => partes.push(e.data);
    rec.onstop = () => {
      fluxo.getTracks().forEach(t => t.stop());
      URL.revokeObjectURL(audioURL);
      audioURL = URL.createObjectURL(new Blob(partes, { type:rec.mimeType }));
      audioExt = rec.mimeType.includes('mp4') ? 'm4a' : 'webm';
      if (atual === 'gravar') ir('gravar');
    };
    rec.start(); ir('gravar');
  } catch { aviso('Permita o uso do microfone para gravar.'); }
}

const acoes = {
  trancar: () => { trancarCofre(); ir('cofre'); },
  limpar: () => { toques = []; primeira = null; ir('cofre'); },
  gravar, audio: () => { fechar(); ir('gravar'); },
  fone: () => abrir('<h2>Seu telefone</h2><form data-fone><input name="fone" type="tel" maxlength="20" aria-label="Telefone" placeholder="DDD + número"><button class="btn">Salvar</button></form>'),
  conhecer: () => ir('intro'),
  camera: () => { fechar(); ir('foto'); },
  enviarFoto: async () => {
    const dadosEnvio = { files:[foto], text:'Foto de onde estou agora. ' + linkMapa() };
    if (!navigator.canShare?.(dadosEnvio)) return aviso('Toque em Salvar e anexe a foto no WhatsApp.');
    try { await navigator.share(dadosEnvio); }
    catch (e) { if (e.name !== 'AbortError') aviso('Não foi possível enviar. Salve a foto e anexe no WhatsApp.'); }
  },
  ajuda: () => { ir('inicio'); sos(); },
  semajuda: () => {
    if (tela.classList.contains('aberto')) return;
    tela.classList.add('aberto');
    const chave = $('.chave'), barra = $('.barra i');
    const duracao = 2200, inicio = performance.now();
    const suave = t => t * t * (3 - 2 * t);
    const trecho = (p, de, ate) => suave(Math.min(Math.max((p - de) / (ate - de), 0), 1));
    // feito em JavaScript para se mexer mesmo com as animações do aparelho desligadas
    const passo = agora => {
      const p = Math.min((agora - inicio) / duracao, 1);
      barra.style.width = p * 100 + '%';
      // o símbolo sobe, entra pela abertura do cadeado e gira como uma chave
      const y = -170 * (trecho(p, 0, .2) - trecho(p, .3, .75));
      chave.style.transform = `translateY(${y}px) rotateY(${360 * trecho(p, .75, 1)}deg)`;
      if (p < 1) return requestAnimationFrame(passo);
      $('.conjunto').classList.add('pronto');
      setTimeout(() => { if (atual === 'splash') ir(dados.viu ? 'inicio' : 'intro'); }, 250);
    };
    requestAnimationFrame(passo);
  },
  sos, fechar,
  bem: () => abrir('<h2>Que bom!</h2><p>Avise alguém de confiança.</p>' + (dados.contatos.map(c =>
    `<a class="btn" target="_blank" rel="noopener" href="${wa(c.tel, 'Oi! Estou bem.')}">Avisar ${esc(c.nome)}</a>`).join('') || '<p>Cadastre um contato primeiro.</p>')),
  iniciar, parar: () => { parar(); ir('local'); },
  proximo: () => ++slide < slides.length ? ir('intro') : acoes.pular(),
  pular: () => { dados.viu = true; salvar(); ir('inicio'); },
  novo: () => abrir(`<h2>Novo contato</h2><form id="form"><input name="nome" placeholder="Nome" aria-label="Nome" required maxlength="30">
    <input name="tel" type="tel" placeholder="DDD + número" aria-label="Telefone" required>
    <div class="escolha">${['m','h'].map(g => `<label><input type="radio" name="genero" value="${g}" ${g === 'm' ? 'checked' : ''}>${avatar(g)}${g === 'm' ? 'Mulher' : 'Homem'}</label>`).join('')}</div><button class="btn">Salvar contato</button></form>`),
  nome: () => abrir('<h2>Como podemos te chamar?</h2><form data-nome><input name="nome" maxlength="80" aria-label="Nome completo" placeholder="Nome completo"><button class="btn">Salvar</button></form>'),
  tema: () => { dados.noturno = !dados.noturno; document.body.classList.toggle('noturno', dados.noturno); salvar(); ir('config'); },
  info: () => abrir('<h2>Seus direitos</h2><p>A Lei Maria da Penha (11.340/2006) protege mulheres contra violência física, psicológica, sexual, patrimonial e moral, e prevê medidas protetivas.</p><p>Combine uma palavra de código com alguém de confiança e deixe documentos e carregador fáceis de pegar.</p>'),
  privacidade: () => abrir('<h2>Privacidade</h2><p>Nome, telefone, contatos e a última localização ficam no armazenamento deste navegador, sem senha. Quem usa o aparelho pode vê-los. O mapa usa o OpenStreetMap.</p>'),
  sobre: () => abrir('<h2>Shelock</h2><p>O Shelock é um aplicativo de segurança feminina desenvolvido para acompanhar você em sua rotina, oferecendo recursos que ajudam a prevenir situações de risco, facilitar o pedido de ajuda e proporcionar mais segurança no dia a dia. Por meio de ferramentas de proteção, compartilhamento de localização, contatos de emergência e acesso a informações importantes, o Shelock busca estar ao seu lado nos momentos em que você mais precisa, tornando o acesso à ajuda mais rápido, simples e acessível, independentemente de onde esteja.</p><p>Acreditamos que a segurança deve ser parte da liberdade de cada mulher, e não uma condição para que ela possa exercê-la. O seu direito de ir, vir e ocupar qualquer espaço merece ser respeitado.</p>'),
  sair: () => { if (confirma('Toque de novo para apagar tudo.')) { parar(); try { localStorage.removeItem('shelock'); localStorage.removeItem('shelock-desenho'); indexedDB.deleteDatabase('shelock-cofre'); indexedDB.deleteDatabase('shelock-cofre2'); localStorage.removeItem('shelock-chave'); } catch {} location.reload(); } }
};

document.addEventListener('click', e => {
  const el = e.target.closest('[data-ir],[data-acao],[data-apagar],[data-wa],[data-sms],[data-loc],[data-ver],[data-genero]');
  if (!el) return;
  const d = el.dataset;
  // o link é montado no clique para usar a localização mais recente
  if (d.wa !== undefined) el.href = wa(dados.contatos[d.wa].tel, msgSOS());
  else if (d.ver !== undefined) verContato(d.ver);
  else if (d.genero !== undefined) {
    const c = dados.contatos[d.genero];
    c.genero = c.genero === 'h' ? 'm' : 'h';
    salvar(); ir('contatos'); verContato(d.genero);
  }
  else if (d.loc !== undefined) {
    if (!pos && !onde) { e.preventDefault(); return aviso('Ative a localização ou escreva onde você está.'); }
    el.href = wa(dados.contatos[d.loc].tel, msgLocal());
  }
  else if (d.sms !== undefined) el.href = sms(msgSOS());
  else if (d.ir) ir(d.ir);
  else if (d.acao) acoes[d.acao]();
  else if (confirma('Toque de novo para excluir.')) { dados.contatos.splice(d.apagar, 1); salvar(); fechar(); ir('contatos'); }
});

document.addEventListener('input', e => { if (e.target.id === 'onde') onde = e.target.value.trim(); });

let ultimo = 0;
function confirma(msg) {
  if (Date.now() - ultimo < 3000) { ultimo = 0; return true; }
  ultimo = Date.now(); aviso(msg); return false;
}
document.addEventListener('click', e => {
  const botao = e.target.closest('form button');
  if (!botao) return;
  e.preventDefault();
  const form = botao.closest('form');
  const f = new FormData(form);
  if (!form.reportValidity()) return;
  if (form.hasAttribute('data-she')) return perguntar(f.get('q').trim());
  if (form.hasAttribute('data-senha')) return destrancar(f.get('s'));
  if (form.hasAttribute('data-prova')) return guardarProva(f);
  if (form.hasAttribute('data-fone')) { dados.fone = f.get('fone').trim(); salvar(); fechar(); return ir('config'); }
  if (form.hasAttribute('data-nome')) { dados.nome = f.get('nome').trim(); salvar(); fechar(); return ir('config'); }
  const nome = f.get('nome').trim(), tel = f.get('tel').replace(/\D/g, '');
  if (!nome || tel.length < 10 || tel.length > 13) return aviso('Informe o nome e o telefone com DDD.');
  dados.contatos.push({ nome, tel, genero: f.get('genero') }); salvar(); fechar();
  ir(dados.contatos.length === 1 ? 'sucesso' : 'contatos');
});

// ---------- Interatividade ----------
// onda no ponto do toque
document.addEventListener('pointerdown', e => {
  const b = e.target.closest('.btn,.card,.sos,nav button');
  if (!b) return;
  const r = b.getBoundingClientRect(), o = document.createElement('i');
  o.className = 'onda';
  o.style.left = e.clientX - r.left + 'px';
  o.style.top = e.clientY - r.top + 'px';
  b.append(o);
  setTimeout(() => o.remove(), 600);
  navigator.vibrate?.(15);
});
// arrastar para o lado na introdução
let inicioX = 0;
tela.addEventListener('touchstart', e => inicioX = e.touches[0].clientX, { passive:true });
tela.addEventListener('touchend', e => {
  const dx = e.changedTouches[0].clientX - inicioX;
  if (atual !== 'intro' || Math.abs(dx) < 60) return;
  if (dx < 0) acoes.proximo();
  else if (slide > 0) { slide--; ir('intro'); }
});

document.body.classList.toggle('noturno', dados.noturno);
const cadeados = [...document.querySelectorAll('#bolhas i')];
(function mover(t) {
  const aba = $('#app').dataset.aba, s = t / 1000;
  cadeados.forEach((c, i) => {
    const v = .5 + i * .07, a = s * v + i * 2;
    const [x, y] = aba === 'local' ? [Math.sin(a) * 90, Math.sin(a * 2) * 20] : aba === 'recursos' || aba === 'pontos' ? [0, Math.sin(a) * 25] : [Math.sin(a * .7) * 45, Math.cos(a) * 80];
    c.style.transform = `translate(${x}px,${y}px) rotate(${Math.sin(a * 1.6) * 22}deg) scale(${aba === 'recursos' || aba === 'pontos' ? 1 + Math.sin(a * 2) * .3 : 1})`;
  });
  requestAnimationFrame(mover);
})(0);
ir('splash');
document.addEventListener('click', async e => {
  const el = e.target.closest('[data-faq],[data-baixar],[data-excluir],[data-fig]');
  if (!el) return;
  const d = el.dataset;
  if (d.fig) figura(+d.fig);
  else if (d.faq) perguntar(d.faq);
  else if (d.baixar) baixar(d.baixar);
  else if (confirma('Toque de novo para excluir.')) { await loja('readwrite', o => o.delete(+d.excluir)); listar(); }
});
document.addEventListener('visibilitychange', () => { if (document.hidden && atual !== 'cofre') trancarCofre(); });
addEventListener('popstate', e => { fechar(); if (e.state?.t && atual !== 'splash') ir(e.state.t, true); });
let saiu = 0; // mostra a abertura de novo ao reabrir depois de 5 min
document.addEventListener('visibilitychange', () => {
  if (document.hidden) saiu = Date.now();
  else if (saiu && Date.now() - saiu > 300000 && modal.hidden && rec?.state !== 'recording') ir('splash');
});
// ao tocar, ele pula e gira
document.addEventListener('click', e => {
  const alvo = e.target.closest('.palco,.arte');
  if (!alvo) return;
  navigator.vibrate?.([30, 40, 30]);
  alvo.animate([
    { transform:'scale(1) rotateY(0)' },
    { transform:'scale(1.25) rotateY(180deg)' },
    { transform:'scale(1) rotateY(360deg)' }
  ], { duration:800, easing:'ease-in-out' });
});
// acompanha o dedo ou o mouse
document.addEventListener('pointermove', e => {
  const alvo = e.target.closest('.palco,.arte');
  if (!alvo) return;
  const r = alvo.getBoundingClientRect();
  alvo.style.rotate = ((e.clientX - r.left) / r.width - .5) * 24 + 'deg';
});
document.addEventListener('pointerout', e => {
  const alvo = e.target.closest('.palco,.arte');
  if (alvo) alvo.style.rotate = '0deg';
});
