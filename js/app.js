(function () {
  'use strict';

  const $ = (s) => document.querySelector(s);
  const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  const DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
  const SIM = { ok: '✓', wip: '…', no: '×', rest: '–' };
  const NOME = { ok: 'Feito', wip: 'Em andamento', no: 'Não fez', rest: 'Descanso', '': 'Sem anotação' };
  const FLUXO = ['', 'Travado', 'Fraco', 'Ok', 'Bom', 'Ótimo'];

  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const hoje = () => iso(new Date());
  const fmtTempo = (min) => (min ? Math.floor(min / 60) + 'h ' + pad(min % 60) + 'min' : '0h');

  let cache = {};
  let mes = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  let sel = hoje();
  let timer = null;
  let inicioCache; // primeiro dia com registro (undefined = precisa recalcular)
  let pendente = false;
  let vista = 'diario';
  let periodo = 7;

  const vazio = (ds) => ({ date: ds, text: '', min: 0, flow: 0, rendeu: '', travou: '', amanha: '', rest: false, closed: false });
  const obter = (ds) => cache[ds] || vazio(ds);
  const temConteudo = (e) => !!(e.text.trim() || e.min > 0 || e.flow > 0 || e.rendeu.trim() || e.travou.trim() || e.amanha.trim());

  // Primeiro dia em que o app foi usado: dias anteriores a ele não contam como "não fez".
  function primeiroDia() {
    if (inicioCache === undefined) {
      const ks = Object.keys(cache).filter((k) => {
        const e = cache[k];
        return temConteudo(e) || e.rest || e.closed;
      }).sort();
      inicioCache = ks.length ? ks[0] : null;
    }
    return inicioCache;
  }

  function status(ds, e) {
    e = e || obter(ds);
    if (e.rest) return 'rest';
    if (e.closed) return 'ok';
    if (temConteudo(e)) return 'wip';
    const ini = primeiroDia();
    if (ds < hoje() && ini && ds >= ini) return 'no';
    return '';
  }

  /* Calendário */
  function desenharCalendario() {
    const y = mes.getFullYear(), m = mes.getMonth();
    $('#calTitulo').textContent = MESES[m] + ' ' + y;
    const grade = $('#calGrade');
    grade.textContent = '';
    ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].forEach((l) => {
      const c = document.createElement('div');
      c.className = 'cab';
      c.textContent = l;
      grade.appendChild(c);
    });
    const inicio = new Date(y, m, 1).getDay();
    for (let i = 0; i < inicio; i++) grade.appendChild(document.createElement('div'));
    const total = new Date(y, m + 1, 0).getDate();
    for (let d = 1; d <= total; d++) {
      const ds = y + '-' + pad(m + 1) + '-' + pad(d);
      const s = status(ds);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'dia' + (s ? ' s-' + s : '') + (ds === hoje() ? ' hoje' : '') + (ds === sel ? ' sel' : '');
      b.setAttribute('aria-label', d + ' de ' + MESES[m] + ': ' + NOME[s]);
      b.innerHTML = d + '<small>' + (s ? SIM[s] : '') + '</small>';
      b.addEventListener('click', () => escolherDia(ds, true));
      grade.appendChild(b);
    }
  }

  /* Folha do dia */
  function desenharFolha() {
    const e = obter(sel);
    const d = parse(sel);
    $('#diaTitulo').textContent = DIAS[d.getDay()].replace(/^./, (c) => c.toUpperCase()) + ', ' + d.getDate() + ' de ' + MESES[d.getMonth()].toLowerCase();
    $('#fTexto').value = e.text;
    $('#fHoras').value = e.min ? Math.floor(e.min / 60) : '';
    $('#fMin').value = e.min ? e.min % 60 : '';
    $('#fRendeu').value = e.rendeu;
    $('#fTravou').value = e.travou;
    $('#fAmanha').value = e.amanha;
    marcarFluxo(e.flow);
    atualizarBadgeEBotoes();
    $('#aviso').textContent = '';
    $('#salvoEstado').textContent = '';
  }

  function marcarFluxo(f) {
    document.querySelectorAll('#fluxo button').forEach((b) => {
      const on = Number(b.dataset.f) === f;
      b.classList.toggle('ativo', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function atualizarBadgeEBotoes() {
    const e = obter(sel);
    const s = status(sel, e);
    const bd = $('#diaBadge');
    bd.className = 'badge b-' + (s || 'vazio');
    bd.textContent = (s ? SIM[s] + ' ' : '') + NOME[s];
    $('#btnDescanso').textContent = e.rest ? 'Tirar descanso' : 'Marcar descanso';
    $('#btnFechar').textContent = e.closed ? 'Reabrir o dia' : 'Fechar o dia';
  }

  function lerFormulario() {
    const base = obter(sel);
    const h = Math.max(0, parseInt($('#fHoras').value, 10) || 0);
    const mi = Math.min(59, Math.max(0, parseInt($('#fMin').value, 10) || 0));
    const ativo = document.querySelector('#fluxo button.ativo');
    return Object.assign({}, base, {
      date: sel,
      text: $('#fTexto').value,
      min: h * 60 + mi,
      flow: ativo ? Number(ativo.dataset.f) : 0,
      rendeu: $('#fRendeu').value,
      travou: $('#fTravou').value,
      amanha: $('#fAmanha').value
    });
  }

  function gravar(e) {
    pendente = false;
    inicioCache = undefined;
    cache[e.date] = e;
    return DB.salvar(e).then(() => {
      $('#salvoEstado').textContent = 'Salvo';
    }).catch(() => {
      $('#salvoEstado').textContent = 'Não foi possível salvar';
    });
  }

  function aoEditar() {
    pendente = true;
    $('#salvoEstado').textContent = 'Salvando…';
    $('#aviso').textContent = '';
    clearTimeout(timer);
    timer = setTimeout(() => {
      gravar(lerFormulario()).then(atualizarTudo);
    }, 400);
  }

  function escolherDia(ds, rolar) {
    clearTimeout(timer);
    if (pendente) {
      gravar(lerFormulario());
    }
    sel = ds;
    const d = parse(ds);
    if (d.getMonth() !== mes.getMonth() || d.getFullYear() !== mes.getFullYear()) {
      mes = new Date(d.getFullYear(), d.getMonth(), 1);
    }
    desenharCalendario();
    desenharFolha();
    desenharResumo();
    if (rolar && window.matchMedia('(max-width: 991px)').matches) {
      $('#sec-dia').scrollIntoView();
    }
  }

  function atualizarTudo() {
    desenharCalendario();
    atualizarBadgeEBotoes();
    desenharResumo();
    if (!$('#semanaBox').classList.contains('d-none')) desenharSemana();
    if (vista === 'dashboard') desenharDashboard();
  }

  /* Resumo */
  function sequencia() {
    const d = new Date();
    const sHoje = status(iso(d));
    if (sHoje !== 'ok' && sHoje !== 'rest') d.setDate(d.getDate() - 1);
    let n = 0;
    for (let i = 0; i < 3650; i++) {
      const s = status(iso(d));
      if (s === 'ok') n++;
      else if (s !== 'rest') break;
      d.setDate(d.getDate() - 1);
    }
    return n;
  }

  function desenharResumo() {
    const y = mes.getFullYear(), m = mes.getMonth();
    const total = new Date(y, m + 1, 0).getDate();
    const c = { ok: 0, wip: 0, no: 0, rest: 0 };
    let soma = 0, qtd = 0;
    for (let d = 1; d <= total; d++) {
      const ds = y + '-' + pad(m + 1) + '-' + pad(d);
      const s = status(ds);
      if (s) c[s]++;
      const e = cache[ds];
      if (e && e.flow > 0) { soma += e.flow; qtd++; }
    }
    $('#stOk').textContent = c.ok;
    $('#stWip').textContent = c.wip;
    $('#stNo').textContent = c.no;
    $('#stRest').textContent = c.rest;
    $('#stFlow').textContent = qtd ? (soma / qtd).toFixed(1).replace('.', ',') + ' de 5' : '-';
    $('#stStreak').textContent = sequencia();
  }

  function desenharSemana() {
    const box = $('#semanaBox');
    box.textContent = '';
    const d = new Date();
    for (let i = 0; i < 7; i++) {
      const ds = iso(d);
      const e = obter(ds);
      const s = status(ds, e);
      const item = document.createElement('div');
      item.className = 'semana-item';
      const t = document.createElement('div');
      t.innerHTML = '<strong></strong> <span class="badge b-' + (s || 'vazio') + '"></span>';
      t.querySelector('strong').textContent = DIAS[d.getDay()].slice(0, 3) + ', ' + pad(d.getDate()) + '/' + pad(d.getMonth() + 1);
      t.querySelector('.badge').textContent = (s ? SIM[s] + ' ' : '') + NOME[s];
      item.appendChild(t);
      const info = [];
      if (e.min) info.push(fmtTempo(e.min));
      if (e.flow) info.push('fluxo ' + FLUXO[e.flow].toLowerCase());
      if (info.length) { const p = document.createElement('p'); p.textContent = info.join(', '); item.appendChild(p); }
      [['Rendeu', e.rendeu], ['Travou', e.travou], ['Amanhã', e.amanha]].forEach(([r, v]) => {
        if (v && v.trim()) { const p = document.createElement('p'); p.textContent = r + ': ' + v.trim(); item.appendChild(p); }
      });
      box.appendChild(item);
      d.setDate(d.getDate() - 1);
    }
  }

  /* Ações */
  function alternarDescanso() {
    clearTimeout(timer);
    const e = lerFormulario();
    e.rest = !e.rest;
    gravar(e).then(atualizarTudo);
  }

  function alternarFechamento() {
    clearTimeout(timer);
    const e = lerFormulario();
    if (!e.closed && !temConteudo(e)) {
      $('#aviso').textContent = 'Escreva algo na folha antes de fechar o dia.';
      return;
    }
    e.closed = !e.closed;
    if (e.closed) e.rest = false;
    gravar(e).then(atualizarTudo);
  }

  function exportar() {
    const lista = Object.keys(cache).sort().map((k) => cache[k]);
    const blob = new Blob([JSON.stringify({ app: 'diariodoconcurseiro', versao: 1, dias: lista }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'diariodoconcurseiro-' + hoje() + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  function importar(arquivo) {
    if (!arquivo) return;
    arquivo.text().then((txt) => {
      const dados = JSON.parse(txt);
      const lista = Array.isArray(dados) ? dados : dados.dias;
      if (!Array.isArray(lista)) throw new Error('formato');
      const validos = lista.filter((e) => e && /^\d{4}-\d{2}-\d{2}$/.test(e.date)).map((e) => Object.assign(vazio(e.date), e));
      inicioCache = undefined;
      return Promise.all(validos.map((e) => { cache[e.date] = e; return DB.salvar(e); })).then(() => {
        desenharFolha();
        atualizarTudo();
        $('#salvoEstado').textContent = validos.length + ' dias restaurados';
      });
    }).catch(() => {
      $('#aviso').textContent = 'Arquivo inválido. Use um backup baixado por este app.';
    });
    $('#fileImport').value = '';
  }

  /* Menu e navegação entre telas */
  function menuAberto() { return $('#menu').classList.contains('aberto'); }

  function abrirMenu() {
    $('#menu').classList.add('aberto');
    $('#menuFundo').classList.add('aberto');
    document.body.classList.add('menu-aberto');
    $('#btnMenu').setAttribute('aria-expanded', 'true');
    $('#btnFecharMenu').focus();
  }

  function fecharMenu() {
    $('#menu').classList.remove('aberto');
    $('#menuFundo').classList.remove('aberto');
    document.body.classList.remove('menu-aberto');
    $('#btnMenu').setAttribute('aria-expanded', 'false');
  }

  function mostrar(v) {
    if (pendente) { clearTimeout(timer); gravar(lerFormulario()); }
    vista = v;
    $('#viewDiario').classList.toggle('d-none', v !== 'diario');
    $('#viewDash').classList.toggle('d-none', v !== 'dashboard');
    document.body.dataset.view = v;
    document.querySelectorAll('.aba').forEach((b) => {
      const on = b.dataset.view === v;
      b.classList.toggle('ativa', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    fecharMenu();
    if (v === 'dashboard') desenharDashboard(); else { desenharCalendario(); desenharResumo(); }
    window.scrollTo(0, 0);
  }

  function ligarMenu() {
    $('#btnMenu').addEventListener('click', () => (menuAberto() ? fecharMenu() : abrirMenu()));
    $('#btnFecharMenu').addEventListener('click', fecharMenu);
    $('#menuFundo').addEventListener('click', fecharMenu);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menuAberto()) { fecharMenu(); $('#btnMenu').focus(); }
    });
    window.addEventListener('resize', () => { if (window.innerWidth >= 992) fecharMenu(); });
    document.querySelectorAll('.aba').forEach((b) => b.addEventListener('click', () => mostrar(b.dataset.view)));
    $('#menu').addEventListener('click', (e) => { if (e.target.closest('.menu-acoes button')) fecharMenu(); });
    document.querySelectorAll('#dashPeriodo button').forEach((b) => b.addEventListener('click', () => {
      periodo = Number(b.dataset.p);
      desenharDashboard();
    }));
    $('#btnVazioIr').addEventListener('click', () => mostrar('diario'));
  }

  /* Dashboard */
  const ABREV = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  const NOME_SEG = { ok: 'Feito', wip: 'Em andamento', no: 'Não fez', rest: 'Descanso', sem: 'Sem anotação' };
  const SIM_SEG = { ok: '✓', wip: '…', no: '×', rest: '–', sem: '·' };
  const tempoCurto = (m) => (m <= 0 ? '' : m < 60 ? m + 'min' : Math.floor(m / 60) + 'h' + (m % 60 ? pad(m % 60) : ''));
  const dm = (ds) => { const d = parse(ds); return pad(d.getDate()) + '/' + pad(d.getMonth() + 1); };

  function ultimosDias(n) {
    const r = [];
    const d = new Date();
    d.setDate(d.getDate() - (n - 1));
    for (let i = 0; i < n; i++) { r.push(iso(d)); d.setDate(d.getDate() + 1); }
    return r;
  }

  function melhorSequencia() {
    const chaves = Object.keys(cache).filter((k) => {
      const e = cache[k];
      return temConteudo(e) || e.rest || e.closed;
    }).sort();
    if (!chaves.length) return 0;
    const d = parse(chaves[0]);
    const fim = hoje();
    let atual = 0, melhor = 0;
    for (let i = 0; i < 4000; i++) {
      const ds = iso(d);
      if (ds > fim) break;
      const s = status(ds);
      if (s === 'ok') { atual++; if (atual > melhor) melhor = atual; }
      else if (s !== 'rest' && ds !== fim) atual = 0;
      d.setDate(d.getDate() + 1);
    }
    return melhor;
  }

  function barras(el, itens, descricao) {
    el.textContent = '';
    el.className = 'barras';
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', descricao);
    itens.forEach((it) => {
      const col = document.createElement('div');
      col.className = 'col-b';
      const v = document.createElement('span');
      v.className = 'v';
      v.textContent = it.v || '';
      const b = document.createElement('div');
      b.className = 'b ' + (it.cls || '');
      b.style.height = Math.max(2, Math.round(it.altura)) + 'px';
      const r = document.createElement('span');
      r.className = 'r';
      r.textContent = it.r || '';
      col.append(v, b, r);
      el.appendChild(col);
    });
  }

  function desenharDashboard() {
    const temDados = Object.keys(cache).some((k) => {
      const e = cache[k];
      return temConteudo(e) || e.rest || e.closed;
    });
    $('#dashVazio').classList.toggle('d-none', temDados);
    $('#dashConteudo').classList.toggle('d-none', !temDados);
    document.querySelectorAll('#dashPeriodo button').forEach((b) => {
      const on = Number(b.dataset.p) === periodo;
      b.classList.toggle('ativo', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    if (!temDados) return;

    const n = periodo;
    const ds = ultimosDias(n);
    const ents = ds.map((d) => obter(d));
    const sts = ds.map((d, i) => status(d, ents[i]));
    const mins = ents.map((e) => e.min);
    const total = mins.reduce((a, b) => a + b, 0);
    const comEstudo = mins.filter((m) => m > 0).length;
    const fluxos = ents.map((e) => e.flow).filter((f) => f > 0);
    const feitos = sts.filter((s) => s === 'ok').length;
    const uteis = sts.filter((s) => s !== 'rest').length;
    const mediaFluxo = fluxos.length ? fluxos.reduce((a, b) => a + b, 0) / fluxos.length : 0;

    /* Números principais */
    const kpis = [
      ['Tempo estudado', total ? fmtTempo(total) : '0h'],
      ['Média por dia de estudo', comEstudo ? fmtTempo(Math.round(total / comEstudo)) : '-'],
      ['Dias fechados', uteis ? feitos + ' de ' + uteis : '-'],
      ['Fluxo médio', fluxos.length ? mediaFluxo.toFixed(1).replace('.', ',') + ' de 5' : '-'],
      ['Sequência atual', sequencia() + ' dias'],
      ['Melhor sequência', melhorSequencia() + ' dias']
    ];
    const kbox = $('#kpis');
    kbox.textContent = '';
    kpis.forEach(([rotulo, valor]) => {
      const col = document.createElement('div');
      col.className = 'col-6 col-md-4 col-xl-2';
      const card = document.createElement('div');
      card.className = 'cartao kpi h-100';
      const r = document.createElement('div');
      r.className = 'rotulo';
      r.textContent = rotulo;
      const num = document.createElement('div');
      num.className = 'num';
      num.textContent = valor;
      card.append(r, num);
      col.appendChild(card);
      kbox.appendChild(col);
    });

    /* Tempo por dia */
    const maxMin = Math.max.apply(null, mins.concat([1]));
    barras($('#gHoras'), ds.map((d, i) => ({
      altura: mins[i] / maxMin * 100,
      v: n === 7 ? tempoCurto(mins[i]) : '',
      r: n === 7 ? ABREV[parse(d).getDay()] : ((n - 1 - i) % 6 === 0 ? String(parse(d).getDate()) : ''),
      cls: mins[i] > 0 ? 'd' : 'zero'
    })), 'Tempo estudado por dia: ' + ds.map((d, i) => dm(d) + ' ' + (tempoCurto(mins[i]) || 'sem registro')).join(', '));
    const iMax = mins.indexOf(Math.max.apply(null, mins));
    $('#gHorasNota').textContent = total
      ? 'Maior dia: ' + fmtTempo(mins[iMax]) + ' (' + dm(ds[iMax]) + ').'
      : 'Nenhum tempo registrado neste período.';

    /* Fluxo por dia */
    const fl = ents.map((e) => e.flow);
    barras($('#gFluxo'), ds.map((d, i) => ({
      altura: fl[i] / 5 * 100,
      v: n === 7 && fl[i] ? String(fl[i]) : '',
      r: n === 7 ? ABREV[parse(d).getDay()] : ((n - 1 - i) % 6 === 0 ? String(parse(d).getDate()) : ''),
      cls: fl[i] ? 'f' + fl[i] : 'zero'
    })), 'Fluxo por dia, de 1 a 5: ' + ds.map((d, i) => dm(d) + ' ' + (fl[i] ? FLUXO[fl[i]].toLowerCase() : 'sem registro')).join(', '));

    /* Situação dos dias */
    const cont = { ok: 0, wip: 0, no: 0, rest: 0, sem: 0 };
    sts.forEach((s) => { cont[s || 'sem']++; });
    const ordem = ['ok', 'wip', 'no', 'rest', 'sem'].filter((k) => cont[k] > 0);
    const pilha = $('#gStatus');
    pilha.textContent = '';
    pilha.className = 'pilha';
    pilha.setAttribute('role', 'img');
    pilha.setAttribute('aria-label', 'Situação dos dias: ' + ordem.map((k) => NOME_SEG[k] + ' ' + cont[k]).join(', '));
    const leg = $('#gStatusLegenda');
    leg.textContent = '';
    ordem.forEach((k) => {
      const seg = document.createElement('div');
      seg.className = 'seg s-' + k;
      seg.style.flex = cont[k] + ' 1 0';
      pilha.appendChild(seg);
      const item = document.createElement('span');
      const sw = document.createElement('span');
      sw.className = 'sw s-' + k;
      sw.style.margin = '0 6px 0 0';
      sw.textContent = SIM_SEG[k];
      item.append(sw, NOME_SEG[k] + ': ' + cont[k]);
      leg.appendChild(item);
    });

    /* Dia da semana (todos os registros) */
    const soma = [0, 0, 0, 0, 0, 0, 0];
    const qtd = [0, 0, 0, 0, 0, 0, 0];
    Object.keys(cache).forEach((k) => {
      const e = cache[k];
      if (e.min > 0) { const w = parse(k).getDay(); soma[w] += e.min; qtd[w]++; }
    });
    const medias = soma.map((s, i) => (qtd[i] ? Math.round(s / qtd[i]) : 0));
    const maxM = Math.max.apply(null, medias);
    barras($('#gSemana'), medias.map((m, i) => ({
      altura: maxM ? m / maxM * 100 : 0,
      v: tempoCurto(m),
      r: ABREV[i],
      cls: m > 0 ? (m === maxM ? 'd' : '') : 'zero'
    })), 'Média de tempo por dia da semana: ' + medias.map((m, i) => ABREV[i] + ' ' + (tempoCurto(m) || 'sem registro')).join(', '));
    $('#gSemanaNota').textContent = maxM
      ? 'Seu dia mais forte é ' + DIAS[medias.indexOf(maxM)] + ', com média de ' + fmtTempo(maxM) + '.'
      : 'Registre o tempo estudado para ver este gráfico.';

    /* O que travou */
    const travou = Object.keys(cache).sort().reverse().filter((k) => cache[k].travou && cache[k].travou.trim()).slice(0, 5);
    const lista = $('#listaTravou');
    lista.textContent = '';
    if (!travou.length) {
      const p = document.createElement('p');
      p.className = 'small text-body-secondary mb-0';
      p.textContent = 'Nada registrado em "O que travou" ainda.';
      lista.appendChild(p);
    } else {
      travou.forEach((k) => {
        const item = document.createElement('div');
        item.className = 'semana-item';
        const t = document.createElement('strong');
        t.textContent = DIAS[parse(k).getDay()].slice(0, 3) + ', ' + dm(k);
        const p = document.createElement('p');
        p.textContent = cache[k].travou.trim();
        item.append(t, p);
        lista.appendChild(item);
      });
    }
  }

  /* Início */
  function ligarEventos() {
    ['#fTexto', '#fHoras', '#fMin', '#fRendeu', '#fTravou', '#fAmanha'].forEach((s) => $(s).addEventListener('input', aoEditar));
    document.querySelectorAll('#fluxo button').forEach((b) => b.addEventListener('click', () => {
      const ja = b.classList.contains('ativo');
      marcarFluxo(ja ? 0 : Number(b.dataset.f));
      aoEditar();
    }));
    $('#btnPrev').addEventListener('click', () => { mes = new Date(mes.getFullYear(), mes.getMonth() - 1, 1); desenharCalendario(); desenharResumo(); });
    $('#btnNext').addEventListener('click', () => { mes = new Date(mes.getFullYear(), mes.getMonth() + 1, 1); desenharCalendario(); desenharResumo(); });
    $('#btnHoje').addEventListener('click', () => { mes = new Date(new Date().getFullYear(), new Date().getMonth(), 1); escolherDia(hoje(), false); });
    $('#btnDescanso').addEventListener('click', alternarDescanso);
    $('#btnFechar').addEventListener('click', alternarFechamento);
    $('#btnSemana').addEventListener('click', () => {
      const box = $('#semanaBox');
      const abrir = box.classList.contains('d-none');
      box.classList.toggle('d-none', !abrir);
      $('#btnSemana').textContent = abrir ? 'Esconder últimos 7 dias' : 'Ver últimos 7 dias';
      if (abrir) desenharSemana();
    });
    $('#btnExport').addEventListener('click', exportar);
    $('#fileImport').addEventListener('change', (ev) => { importar(ev.target.files[0]); fecharMenu(); });
    window.addEventListener('beforeunload', () => { if (timer) gravar(lerFormulario()); });
  }

  function tema() {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const lerSalvo = () => { try { return localStorage.getItem('tema'); } catch (e) { return null; } };
    const gravarSalvo = (t) => { try { localStorage.setItem('tema', t); } catch (e) { /* sem armazenamento */ } };
    const aplicar = (t) => {
      document.documentElement.setAttribute('data-bs-theme', t);
      const escuro = t === 'dark';
      const btn = $('#btnTema');
      btn.textContent = escuro ? 'Modo claro' : 'Modo escuro';
      btn.setAttribute('aria-label', escuro ? 'Mudar para o modo claro' : 'Mudar para o modo escuro');
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', escuro ? '#14231b' : '#1f6f4a');
    };
    const salvo = lerSalvo();
    aplicar(salvo === 'dark' || salvo === 'light' ? salvo : (mq.matches ? 'dark' : 'light'));
    $('#btnTema').addEventListener('click', () => {
      const novo = document.documentElement.getAttribute('data-bs-theme') === 'dark' ? 'light' : 'dark';
      aplicar(novo);
      gravarSalvo(novo);
    });
    if (mq.addEventListener) {
      mq.addEventListener('change', (e) => { if (!lerSalvo()) aplicar(e.matches ? 'dark' : 'light'); });
    }
  }

  function pwa() {
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
    let evt = null;
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      evt = e;
      $('#btnInstall').classList.remove('d-none');
    });
    $('#btnInstall').addEventListener('click', () => {
      if (!evt) return;
      evt.prompt();
      evt.userChoice.finally(() => { evt = null; $('#btnInstall').classList.add('d-none'); });
    });
  }

  tema();
  ligarEventos();
  ligarMenu();
  pwa();
  DB.todos().then((lista) => {
    (lista || []).forEach((e) => { cache[e.date] = Object.assign(vazio(e.date), e); });
  }).catch(() => {}).finally(() => {
    desenharCalendario();
    desenharFolha();
    desenharResumo();
  });
})();
