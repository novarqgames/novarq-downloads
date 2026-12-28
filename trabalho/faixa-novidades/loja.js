'use strict';
/* A tela da loja. O Android manda o estado por Loja.recebe; os botoes chamam Nativo. Todo texto entra por textContent. */
const Loja = (() => {
  let e = { jogos: [], noticias: [] }, aba = 'inicio', janela = null;
  const tela = document.getElementById('tela'), $ = id => document.getElementById(id);
  const DESENHO = { home: 'M3 11 12 3l9 8M5 10v10h5v-6h4v6h5V10', cart: 'M2 4h3l3 11h10l3-8H6M9 20h.01M17 20h.01', grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z', news: 'M4 4h13v16H6a2 2 0 0 1-2-2zM17 9h3v9a2 2 0 0 1-2 2M7 8h7M7 12h7M7 16h7', user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21c0-5 4-7 8-7s8 2 8 7', dots: 'M12 5h.01M12 12h.01M12 19h.01', play: 'M7 4l13 8-13 8z', pause: 'M8 5v14M16 5v14', gem: 'M6 3h12l4 7-10 11L2 10zM2 10h20' };
  function icone(n, s = 24) { const v = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); for (const [a, b] of Object.entries({ width: s, height: s, viewBox: '0 0 24 24', fill: n === 'play' ? 'currentColor' : 'none', stroke: 'currentColor', 'stroke-width': n === 'dots' || n === 'pause' ? 3.5 : 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' })) v.setAttribute(a, b); p.setAttribute('d', DESENHO[n]); v.append(p); return v; }
  function el(tag, props, ...filhos) { const x = document.createElement(tag); for (const [k, v] of Object.entries(props || {})) if (v === undefined || v === false) continue; else if (k === 'classe') x.className = v; else if (k === 'toca') x.addEventListener('click', v); else if (k === 'largura') x.style.width = v; else x.setAttribute(k, v === true ? '' : v); x.append(...filhos.filter(f => f !== null && f !== undefined && f !== '')); return x; }
  const num = n => (n || 0).toLocaleString('pt-BR'), mb = b => b >= 1e9 ? (b / 1e9).toFixed(2).replace('.', ',') + ' GB' : Math.round(b / 1e6) + ' MB';
  const CAPA = { oceanhunter: 'ocean.jpg', elyndor: 'elyndor.jpg' }, capa = id => CAPA[id] || 'icone.png';
  /* Imagem que veio do catalogo; enquanto ela nao chega (ou se falhar), a que veio no APK. */
  function figura(nome, reserva, props) { const a = nome && (e.imagens || {})[nome], x = el('img', { alt: '', ...props, src: a ? 'https://appassets.androidplatform.net/' + a : reserva }); if (a) x.addEventListener('error', () => { x.src = reserva; }, { once: true }); return x; }
  const capaDe = id => figura('capa-' + id, capa(id));
  const AVATARES = ['pescador', 'oculos', 'ruiva', 'sombra', 'elfa', 'marlim', 'salto', 'coroa'];
  /* 'minha' veio da galeria; 'foto' e a do perfil no Ocean Hunter. Sem escolha: a primeira da lista. */
  const todosAvatares = () => [...(e.minha ? ['minha'] : []), ...(e.conta && e.conta.foto ? ['foto'] : []), ...AVATARES, ...Object.keys(e.imagens || {}).filter(k => k.startsWith('avatar-')).sort()];
  function avatar(id, classe) { const t = todosAvatares(); if (!t.includes(id)) id = t[0]; return id === 'foto' || id === 'minha' ? el('img', { classe, alt: '', src: 'data:image/jpeg;base64,' + (id === 'foto' ? e.conta.foto : e.minha) }) : AVATARES.includes(id) ? el('img', { classe, alt: '', src: 'avatares/' + id + '.jpg' }) : figura(id, 'avatares/pescador.jpg', { classe }); }
  const botao = (txt, classe, toca, ic) => el('button', { classe: 'bt ' + classe, toca }, ic ? icone(ic, 20) : '', txt);

  /* O botao principal muda com a situacao do jogo: nunca aparece BAIXAR junto com a barra. */
  function acao(j) {
    if (j.fase === 'fora') return botao('BAIXAR', '', () => Nativo.baixar(j.id));
    if (j.fase === 'atualizar') return botao('ATUALIZAR', '', () => Nativo.baixar(j.id));
    if (j.fase === 'instalar') return botao('INSTALAR', '', () => Nativo.instalar(j.id));
    if (j.fase === 'pronto') return botao('JOGAR', 'azul', () => j.precisaConta ? entrarParaJogar() : Nativo.abrir(j.id), 'play');
    if (j.fase === 'embreve') return el('button', { classe: 'bt', disabled: true }, 'EM BREVE');
    const pct = j.fase === 'instalando' ? 100 : Math.min(100, Math.floor(j.feito * 100 / Math.max(1, j.tam)));
    const nome = { baixando: 'Baixando...', pausado: 'Pausado', conferindo: 'Conferindo...', instalando: 'Instalando...' }[j.fase] || '';
    return el('div', { classe: 'barra' },
      el('div', {}, el('div', { classe: 'linha' }, el('span', {}, nome), el('span', {}, j.fase === 'baixando' || j.fase === 'pausado' ? mb(j.feito) + ' de ' + mb(j.tam) + ' · ' + pct + '%' : '')), el('div', { classe: 'trilho', role: 'progressbar', 'aria-label': 'Download de ' + j.nome, 'aria-valuenow': pct }, el('i', { largura: pct + '%' }))),
      j.fase === 'baixando' ? el('button', { classe: 'quad', 'aria-label': 'Pausar o download', toca: () => Nativo.pausar() }, icone('pause')) : j.fase === 'pausado' ? el('button', { classe: 'quad', 'aria-label': 'Continuar o download', toca: () => Nativo.baixar(j.id) }, icone('play', 20)) : j.repetir ? botao('INSTALAR', '', () => Nativo.repetir(j.id)) : '');
  }
  const aviso = j => j.nova ? el('p', { classe: 'nova' }, 'Saiu a versão ' + j.nova + '. Toque em JOGAR: o jogo se atualiza sozinho.') : '';
  function cartao(j) {
    const desc = j.fase === 'fora' || j.fase === 'atualizar' ? 'Versão ' + j.versao + ' · ' + mb(j.tam) : j.desc;
    return el('article', { classe: 'cartao' }, el('div', { classe: 'capa' }, capaDe(j.id), el('button', { classe: 'mais', 'aria-label': 'Mais sobre ' + j.nome, toca: () => detalhes(j) }, icone('dots', 22))),
      el('div', { classe: 'base' }, el('div', { classe: 'nome' }, el('h3', {}, j.nome), el('p', { classe: 'fraco' }, desc)), acao(j), aviso(j), j.erro ? el('p', { classe: 'erro', role: 'alert' }, j.erro) : ''));
  }
  const topo = (ic, txt) => el('div', { classe: 'topo' }, icone(ic, 26), el('h1', {}, txt));
  function destaque() {
    const j = e.jogos[0]; if (!j) return ''; const f = acao(j);
    return el('section', { classe: 'destaque', 'aria-label': 'Destaque' }, figura('destaque', 'hero.jpg', { classe: 'fundo' }), figura('logo', 'logo.png', { classe: 'logo', alt: j.nome }), el('button', { classe: 'mais', 'aria-label': 'Mais sobre ' + j.nome, toca: () => detalhes(j) }, icone('dots', 22)), el('div', { classe: 'pe' }, el('p', {}, 'A pesca mais realista ', el('em', {}, 'do Brasil!')), f, aviso(j), j.erro ? el('p', { classe: 'erro', role: 'alert' }, j.erro) : ''));
  }
  function noticia(n) { return el('button', { classe: 'quadro nota', toca: () => abre(n.titulo, [el('p', {}, n.texto), el('p', { classe: 'fraco' }, n.data || '')]) }, figura(n.imagem, capa(n.jogo)), el('div', {}, el('h3', {}, n.titulo), el('p', { classe: 'fraco' }, n.texto), el('p', { classe: 'fraco' }, n.data || ''))); }
  function promocao(p) { return el('button', { classe: 'quadro promo', toca: () => abre(p.titulo, [el('p', {}, p.texto || ''), el('p', { classe: 'fraco' }, p.data || '')]) }, figura(p.imagem, capa(p.jogo)), el('div', {}, el('h3', {}, p.titulo), el('p', { classe: 'fraco' }, p.texto || ''))); }
  const promocoes = () => (e.promocoes || []).length ? [topo('gem', 'PROMOÇÕES'), el('div', { classe: 'grade' }, ...e.promocoes.map(promocao))] : [];
  function avisoDaLoja() { const l = e.loja; if (!l || l.fase === 'pronto' || l.fase === 'embreve' || (l.quieta && !['instalar', 'instalando'].includes(l.fase))) return ''; return el('section', { classe: 'quadro base' }, el('div', { classe: 'nome' }, el('h3', {}, 'Nova versão da loja'), el('p', { classe: 'fraco' }, l.quieta ? 'A versão ' + l.versao + ' já baixou e entra sozinha quando você sair do launcher.' : 'Versão ' + l.versao + '. A loja fecha para atualizar; depois é só abrir de novo.')), acao(l), l.erro ? el('p', { classe: 'erro' }, l.erro) : ''); }
  /* A faixa do topo: a noticia mais nova de cada jogo, passando sozinha para o lado. O fim leva a uma copia da primeira, para rodar sempre no mesmo sentido.
     O mesmo no fica na tela entre um estado e outro: um download em andamento nao reinicia a faixa nem solta o dedo. */
  const TEMPO_FAIXA = 5000;
  let faixaNo = null, faixaChave = '', relogio = 0;
  function faixa() {
    const vistos = new Set(), ns = (e.noticias || []).filter(n => !vistos.has(n.jogo) && vistos.add(n.jogo)).slice(0, 5);
    if (!ns.length) { clearTimeout(relogio); faixaNo = null; faixaChave = ''; return ''; }
    const chave = JSON.stringify([ns, e.imagens]); if (faixaNo && chave === faixaChave) return faixaNo;
    faixaChave = chave;
    const total = ns.length, slide = n => { const j = e.jogos.find(x => x.id === n.jogo); return el('button', { classe: 'aviso', toca: () => abre(n.titulo, [el('p', {}, n.texto), el('p', { classe: 'fraco' }, n.data || '')]) }, figura(n.imagem || 'capa-' + n.jogo, capa(n.jogo), { draggable: 'false' }), el('div', {}, el('span', { classe: 'selo' }, j ? j.nome : 'NOVARQ'), el('h3', {}, n.titulo), el('p', { classe: 'fraco' }, n.texto))); };
    const slides = [...ns, ...(total > 1 ? [ns[0]] : [])].map(slide), trilha = el('div', { classe: 'trilha' }, ...slides), pontos = ns.map(() => el('i'));
    const no = el('section', { classe: 'faixa', 'aria-label': 'Novidades em destaque' }, trilha, total > 1 ? el('div', { classe: 'pontos', 'aria-hidden': 'true' }, ...pontos) : '');
    let i = 0, x0 = null, dx = 0, arrastou = false;
    const poe = (anima, px) => { trilha.style.transition = anima ? '' : 'none'; trilha.style.transform = 'translateX(calc(' + -100 * i + '% + ' + (px || 0) + 'px))'; };
    const salta = (para, px) => { i = para; poe(false, px); trilha.getBoundingClientRect(); };
    const espera = () => { clearTimeout(relogio); if (total > 1) relogio = setTimeout(() => { if (no.isConnected && !document.hidden && !janela && x0 === null) anda(1); else espera(); }, TEMPO_FAIXA); };
    function mostra() { poe(true); slides.forEach((s, k) => { if (k === i) { s.removeAttribute('aria-hidden'); s.removeAttribute('tabindex'); } else { s.setAttribute('aria-hidden', 'true'); s.setAttribute('tabindex', '-1'); } }); pontos.forEach((p, k) => { p.className = k === i % total ? 'ligado' : ''; }); espera(); }
    function anda(n) { if (n > 0 && i === total) salta(0); i += n; mostra(); }
    if (total > 1) {
      no.addEventListener('pointerdown', ev => { if (!ev.isPrimary) return; x0 = ev.clientX; dx = 0; arrastou = false; });
      no.addEventListener('pointermove', ev => {
        if (x0 === null || !ev.isPrimary) return; dx = ev.clientX - x0;
        if (!arrastou) { if (Math.abs(dx) < 10) return; arrastou = true; no.setPointerCapture(ev.pointerId); }
        if (dx > 0 && i === 0) salta(total, dx); else if (dx < 0 && i === total) salta(0, dx); else poe(false, dx);
      });
      const solta = ev => { if (x0 === null || !ev.isPrimary) return; x0 = null; if (arrastou) anda(ev.type === 'pointerup' && Math.abs(dx) > 40 ? dx < 0 ? 1 : -1 : 0); };
      no.addEventListener('pointerup', solta); no.addEventListener('pointercancel', solta);
      no.addEventListener('click', ev => { if (arrastou) { arrastou = false; ev.stopPropagation(); ev.preventDefault(); } }, true);
    }
    mostra(); return faixaNo = no;
  }
  const lista = l => l.length ? el('div', { classe: 'grade' }, ...l.map(cartao)) : el('p', { classe: 'fraco' }, 'Nenhum jogo instalado ainda. Vá em Loja e toque em BAIXAR.');
  const noticias = () => (e.noticias || []).length ? el('div', { classe: 'grade' }, ...e.noticias.map(noticia)) : el('p', { classe: 'fraco' }, 'Nenhuma novidade por enquanto.');

  let nova = false;
  /* Os jogos usam a conta da loja: sem conta, primeiro entra; depois volta ao inicio, onde esta o JOGAR. */
  let paraJogar = false; const entrarParaJogar = () => { if (e.conta) return vai('inicio'); nova = false; paraJogar = true; aba = 'inicio'; desenha(); aba = 'conta'; fecha(); desenha(); tela.scrollTop = 0; };
  const termos = () => el('button', { classe: 'fraco termos', type: 'button', toca: verTermos }, 'Termo de uso');
  const verTermos = () => abre('Termo de uso', window.TERMOS.map(x => el('p', {}, x)));
  const sair = () => { nova = false; Nativo.sair(); };
  function contaTela() {
    const c = e.conta;
    if (c) return [topo('user', 'MINHA CONTA'), el('section', { classe: 'quadro cheio' },
      el('div', { classe: 'eu' }, avatar(e.avatar, 'foto'), el('div', {}, el('h2', {}, c.nome), el('p', { classe: 'fraco' }, c.cargo ? 'Conta ' + c.cargo : 'Conta NOVARQ'))),
      el('div', { classe: 'nums' }, el('div', { classe: 'dia' }, el('b', {}, num(c.diamantes)), el('span', {}, 'diamantes')), el('div', {}, el('b', {}, num(c.moedas)), el('span', {}, 'moedas')), el('div', {}, el('b', {}, num(c.nivel)), el('span', {}, 'nível'))),
      el('p', { classe: 'fraco' }, 'As moedas e o nível são do Ocean Hunter.'), e.avisoAvatar ? el('p', { classe: 'erro', role: 'alert' }, e.avisoAvatar) : '', botao('TROCAR ÍCONE', 'cinza', escolheAvatar), botao('SAIR DA CONTA', 'sair', sair), termos())];
    const campo = (id, mais) => el('input', { id, autocapitalize: 'none', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', ...mais });
    const login = campo('login', { maxlength: 24, autocomplete: 'username' }), senha = campo('senha', { type: 'password', maxlength: 64, autocomplete: nova ? 'new-password' : 'current-password' }), nome = campo('nomeNovo', { maxlength: 16, autocapitalize: 'words' }), outra = campo('senha2', { type: 'password', maxlength: 64 }), aceito = el('input', { id: 'aceito', type: 'checkbox' });
    if (!nova) login.value = e.login || ''; // o ultimo que entrou neste aparelho; a senha nunca fica guardada
    const aviso = el('p', { classe: 'erro', id: 'avisoConta', role: 'alert' }, e.avisoConta || ''), troca = n => () => { nova = n; e.avisoConta = ''; tela.replaceChildren(el('div', { classe: 'coluna' }, ...contaTela())); tela.scrollTop = 0; };
    const b = el('button', { classe: 'bt', id: 'botaoEntrar' }, nova ? 'CRIAR CONTA' : 'ENTRAR'), muda = el('button', { classe: 'bt cinza', type: 'button', toca: troca(!nova) }, nova ? 'JÁ TENHO CONTA' : 'CRIAR CONTA');
    const f = el('form', { classe: 'quadro cheio' }, el('p', {}, nova ? 'Uma conta só para os jogos da NOVARQ. Ela já vale no Ocean Hunter.' : paraJogar ? 'Entre na sua conta para jogar. Se ainda não tem, toque em CRIAR CONTA.' : 'Entre com a mesma conta do Ocean Hunter para ver os seus diamantes.'),
      nova ? el('label', {}, 'Nome do pescador', nome) : '', el('label', {}, 'Login', login), el('label', {}, 'Senha', senha), nova ? el('label', {}, 'Repita a senha', outra) : '',
      nova ? el('div', { classe: 'aceite' }, el('label', {}, aceito, 'Li e aceito os termos'), el('button', { type: 'button', toca: verTermos }, 'Ler os termos')) : '', aviso, b, muda, el('p', { classe: 'fraco' }, nova ? 'Guarde bem o login e a senha.' : 'A loja não guarda a sua senha.'), nova ? '' : termos());
    f.addEventListener('submit', ev => {
      ev.preventDefault(); const l = login.value.trim().toLowerCase(), s = senha.value, n = nome.value.trim(), erro = nova && n.length < 3 ? 'O nome precisa de pelo menos 3 letras.' : nova && !/^[a-z0-9_.-]{4,24}$/.test(l) ? 'O login precisa de 4 a 24 letras ou números, sem espaço e sem acento.' : nova && s.length < 6 ? 'A senha precisa de pelo menos 6 letras ou números.' : nova && s !== outra.value ? 'As duas senhas não são iguais.' : nova && !aceito.checked ? 'Para criar a conta, leia e aceite os termos.' : l.length < 4 || s.length < 6 ? 'Preencha o login e a senha.' : '';
      aviso.textContent = erro; if (erro) return; document.activeElement.blur(); if (nova) Nativo.criar(l, s, n); else Nativo.entrar(l, s);
    });
    return [topo('user', 'MINHA CONTA'), f];
  }
  const TELAS = {
    inicio: () => [avisoDaLoja(), faixa(), destaque(), ...(e.jogos.length > 1 ? [topo('grid', 'OUTROS JOGOS'), lista(e.jogos.slice(1))] : []), ...promocoes(), topo('news', 'NOVIDADES'), noticias()],
    loja: () => [topo('cart', 'LOJA'), lista(e.jogos), ...promocoes()],
    biblioteca: () => [topo('grid', 'BIBLIOTECA'), lista(e.jogos.filter(j => j.instalado || !['fora', 'embreve'].includes(j.fase)))],
    novidades: () => [topo('news', 'NOVIDADES'), noticias()], conta: contaTela
  };

  function fecha() { janela = null; $('janela').hidden = true; }
  function abre(titulo, corpo, ...botoes) { janela = titulo; $('caixa').setAttribute('aria-label', titulo); $('caixa').replaceChildren(el('h2', {}, titulo), ...corpo, el('div', { classe: 'pes' }, botao('Fechar', 'cinza', fecha), ...botoes)); $('janela').hidden = false; }
  const eFecha = f => () => { fecha(); f(); };
  function detalhes(j) {
    const corpo = [el('p', {}, j.fase === 'embreve' ? 'Este jogo ainda vai chegar na loja.' : j.aqui ? 'Versão instalada: ' + j.aqui : 'Versão ' + j.versao + ' · ' + mb(j.tam))], bs = [];
    if ((j.novidades || []).length) corpo.push(el('ul', {}, ...j.novidades.map(n => el('li', {}, n))));
    if (j.fase === 'pausado' || j.fase === 'instalar') bs.push(botao('Apagar o download', 'cinza', eFecha(() => Nativo.apagar(j.id))));
    if (j.instalado) bs.push(botao('Desinstalar', 'cinza', eFecha(() => Nativo.desinstalar(j.id))));
    abre(j.nome, corpo, ...bs);
  }
  function escolheAvatar() {
    const t = todosAvatares(), atual = t.includes(e.avatar) ? e.avatar : t[0];
    abre('Escolha o seu ícone', [el('div', { classe: 'avatares' }, ...t.map((id, n) => el('button', { 'aria-label': id === 'minha' ? 'Minha imagem' : id === 'foto' ? 'Minha foto do Ocean Hunter' : 'Ícone ' + (n + 1), 'aria-pressed': id === atual ? 'true' : 'false', toca: eFecha(() => Nativo.avatar(id)) }, avatar(id))))], botao('Escolher do celular', '', eFecha(() => Nativo.galeria())), botao('Sair da conta', 'sair', eFecha(sair)));
  }
  function pedirPermissao() { abre('Falta uma permissão', [el('p', {}, 'Para a loja instalar os jogos, o Android pede a sua autorização uma vez.'), el('p', {}, 'Na próxima tela, ligue "Permitir desta fonte" e volte para a loja.')], botao('Abrir ajustes', '', eFecha(() => Nativo.permissao()))); }

  /* Troca tudo na tela, menos a faixa quando ela ja esta la. */
  function monta(partes) {
    const col = tela.firstElementChild, k = partes.indexOf(faixaNo);
    if (!faixaNo || k < 0 || !col || faixaNo.parentNode !== col) return tela.replaceChildren(el('div', { classe: 'coluna' }, ...partes));
    for (const x of [...col.childNodes]) if (x !== faixaNo) x.remove();
    faixaNo.before(...partes.slice(0, k).filter(Boolean)); faixaNo.after(...partes.slice(k + 1).filter(Boolean));
  }
  /* Quem esta digitando o login nao perde o que escreveu quando o estado muda. */
  function desenha() {
    if (aba === 'conta' && !e.conta && $('login')) { $('avisoConta').textContent = e.avisoConta || ''; $('botaoEntrar').disabled = !!e.entrando; $('botaoEntrar').textContent = nova ? e.entrando ? 'CRIANDO...' : 'CRIAR CONTA' : e.entrando ? 'ENTRANDO...' : 'ENTRAR'; }
    else { const y = tela.scrollTop; monta(TELAS[aba]()); tela.scrollTop = y; }
    for (const b of $('abas').children) if (b.dataset.aba === aba) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    $('saldo').hidden = !e.conta; $('eu').hidden = !e.conta; $('entrarTopo').hidden = !!e.conta; if (e.conta) $('eu').replaceChildren(avatar(e.avatar)); if (e.conta) $('saldo').replaceChildren(icone('gem', 18), num(e.conta.diamantes));
  }
  function vai(a) { aba = a; paraJogar = false; fecha(); desenha(); tela.scrollTop = 0; }
  for (const [a, ic, t] of [['inicio', 'home', 'Início'], ['loja', 'cart', 'Loja'], ['biblioteca', 'grid', 'Biblioteca'], ['novidades', 'news', 'Novidades'], ['conta', 'user', 'Conta']]) { const b = el('button', { toca: () => vai(a) }, icone(ic), t); b.dataset.aba = a; $('abas').append(b); }
  $('saldo').addEventListener('click', () => vai('conta')); $('eu').addEventListener('click', escolheAvatar); $('entrarTopo').addEventListener('click', () => vai('conta'));
  const semGaleria = () => abre('Sem galeria', [el('p', {}, 'Este celular não tem um aplicativo para escolher imagens. Use um dos ícones prontos.')]);
  /* A imagem nao abriu: a pessoa ve o motivo onde estiver. */
  let ultimo = '';
  return {
    recebe(n) { const t = JSON.stringify(n); if (t === ultimo) return; ultimo = t; if (n.conta && paraJogar) { paraJogar = false; aba = 'inicio'; } const novo = n.avisoAvatar && n.avisoAvatar !== e.avisoAvatar; e = n; desenha(); if (novo) abre('Ícone', [el('p', {}, n.avisoAvatar)]); }, pedirPermissao, semGaleria, entrarParaJogar,
    voltar() { if (janela) { fecha(); return true; } if (aba !== 'inicio') { vai('inicio'); return true; } return false; }
  };
})();
window.Loja = Loja;
