// Panel de administración, versión fácil: una pantalla a la vez, frases claras y botones grandes.
(function(){
  const E = window.Edificio, U = E.util, I = window.UI;
  const { ic, dialogo, cerrarDialogo, toast, $ } = I;

  // Íconos extra para las categorías de gastos.
  const EXTRA = {
    foco:'<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3Z"/>',
    gota:'<path d="M12 3.5s6 6.4 6 10.8a6 6 0 0 1-12 0C6 9.9 12 3.5 12 3.5Z"/>',
    escoba:'<path d="M14 3 9.5 12"/><path d="M6 12h8l2 9H4z"/><path d="M8 16v5M12 16v5"/>',
    wifi:'<path d="M2.5 9a14 14 0 0 1 19 0"/><path d="M5.5 12.5a9.5 9.5 0 0 1 13 0"/><path d="M8.6 16a5 5 0 0 1 6.8 0"/><circle cx="12" cy="19.2" r=".8"/>',
    lupa:'<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    nota:'<path d="M5 4h14v11l-5 5H5z"/><path d="M14 20v-5h5"/><path d="M8 8h8M8 11h6"/>',
    casa:'<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/>',
    basura:'<path d="M4 7h16"/><path d="M9 7V4.5h6V7"/><path d="M6 7l1 13h10l1-13"/><path d="M10 11v6M14 11v6"/>',
    caja:'<path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9"/><path d="M7.8 5.2l8.5 4.6"/>',
    foto:'<rect x="3" y="5" width="18" height="15" rx="2"/><circle cx="12" cy="12.5" r="3.5"/><path d="M8.5 5l1.5-2h4l1.5 2"/>',
    chat:'<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v9a1.5 1.5 0 0 1-1.5 1.5H10l-4.5 4v-4h0A1.5 1.5 0 0 1 4 14.5z"/><path d="M8 9h8M8 12h5"/>',
    clip:'<path d="M20.5 11.5 12 20a5 5 0 0 1-7-7l8.5-8.5a3.3 3.3 0 0 1 4.7 4.7L9.7 17.7a1.7 1.7 0 0 1-2.4-2.4L15 7.6"/>',
    wa:'<path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3Z"/><path d="M8.8 8.6c.3 2.9 2.7 5.4 5.6 5.9l1.1-1.2 1.9.8-.5 1.8c-4.4.4-8.6-3.8-8.3-8.2l1.8-.5.8 1.9z"/>',
  };
  const ix = n => EXTRA[n] ? `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${EXTRA[n]}</svg>` : ic(n);
  const ICONO_CAT = { 'Luz áreas comunes':'foco', 'Agua':'gota', 'Limpieza':'escoba', 'Recepción (sueldo)':'persona', 'Mantenimiento':'herramienta', 'Internet':'wifi', 'Predial':'contrato', 'Otros':'mas' };

  const ocupados = st => st.espacios.filter(e => e.inq);
  const waLink = (tel, txt) => `https://wa.me/52${tel}?text=${encodeURIComponent(txt)}`;
  const mesNombre = mes => U.nombreMes(mes).split(' ')[0].toLowerCase();
  const cobradoMes = (st, mes) => st.pagos.filter(p => p.estado === 'pagado' && p.periodo === mes).reduce((s, p) => s + p.monto, 0);
  const gastosDe = (st, mes) => st.gastos.filter(g => U.mesDe(g.fecha) === mes);
  const sumaGastos = (st, mes) => gastosDe(st, mes).reduce((s, g) => s + g.monto, 0);
  const esperado = st => ocupados(st).reduce((s, e) => s + e.renta, 0);
  const diasContrato = e => e.inq.fin ? U.diasEntre(U.hoyIso(), e.inq.fin) : Infinity;   // sin fecha = no se avisa
  const nombreLugar = (st, id) => id === 'comun' ? 'Áreas comunes' : id === 'cualquiera' ? 'cualquier espacio' : (E.espacio(st, id) || {}).num || id;
  const volver = (a = 'inicio', txt = 'Regresar al inicio') => esDuena()
    ? `<button class="volver volver-fuerte" type="button" data-ir="${a}">${ix('casa')} ${txt}</button>`
    : `<button class="volver" type="button" data-ir="${a}">${ic('flecha')} ${txt}</button>`;
  const hace = f => { const d = U.diasEntre(f, U.hoyIso()); return d <= 0 ? 'hoy' : d === 1 ? 'ayer' : `hace ${d} días`; };

  // Cómo se ve el estado de cada inquilino, en palabras.
  const cuandoPaga = c => { const d = U.diasEntre(U.hoyIso(), c.adeudos[0].vence); return d <= 0 ? 'Paga hoy' : d === 1 ? 'Paga mañana' : `Paga en ${d} días`; };
  function estadoTexto(e, c){
    switch(c.estado){
      case 'corriente': return c.cobraMarta ? { cls:'gris', ico:'persona', corto:'La cobra Marta', largo:'La cobra Marta directamente' } : c.sinRenta ? { cls:'verde', ico:'check', corto:'No paga renta', largo:'No paga renta' } : c.faltanDatos ? { cls:'gris', ico:'contrato', corto:'Faltan datos', largo:'Falta saber cuánto paga' } : { cls:'verde', ico:'check', corto:'Al corriente', largo:'No debe nada' };
      case 'pendiente': return { cls:'ambar', ico:'reloj', corto:cuandoPaga(c), largo:`${cuandoPaga(c)} (${U.fechaCorta(c.adeudos[0].vence)}) · ${U.dinero(c.total)}` };
      case 'por_confirmar': return { cls:'indigo', ico:'dinero', corto:'Revisa su pago', largo:`Avisó que te pagó ${U.dinero(c.porConfirmar.monto)} por ${c.porConfirmar.metodo}. ¿Ya te llegó?` };
      case 'atrasado': return { cls:'rojo', ico:'alerta', corto:`Debe ${U.dinero(c.totalVencido)}`, largo:`Debe ${U.dinero(c.totalVencido)} · ${c.diasAtraso} ${c.diasAtraso === 1 ? 'día' : 'días'} de retraso` };
      default: return { cls:'gris', ico:'edificio', corto:'Vacío', largo: e.renta ? `Vacío · se renta en ${U.dinero(e.renta)}` : 'Falta saber si está libre y en cuánto se renta' };
    }
  }
  const recordatorioTxt = (e, c) => `Hola ${e.inq.contacto}, le saludamos de la administración del ${E.EDIFICIO.nombre}. Le recordamos que su renta de ${e.num} por ${U.dinero(c.estado === 'atrasado' ? c.totalVencido : c.total)} ${c.estado === 'atrasado' ? 'está pendiente desde el ' + U.fecha(c.vencidos[0].vence) : 'vence el ' + U.fecha(c.adeudos[0].vence)}. Si ya pagó, por favor envíenos su comprobante. ¡Gracias!`;

  // ---------- Acceso, letra y navegación ----------
  // Quién eres lo dice el candado de Cloudflare (tu correo); el servidor manda tu rol. Ya no hay PIN.
  // "Ver como Marta" (solo para quien tiene permiso) cambia la vista en este aparato, no los permisos del servidor.
  // Quién entró: la dueña (ve todo y manda notas) o administración (Rosa o Santiago).
  let yo = null;
  const esDuena = () => yo && yo.rol === 'duena';
  const veoPapelera = () => !!(yo && yo.papelera);
  // "La cobra Marta directo": en la vista de administración no sale como pendiente; Santiago y Marta sí la ven.
  const ecOriginal = E.estadoCuenta;
  E.estadoCuenta = (st, id) => {
    const e = E.espacio(st, id);
    if(e && e.inq && e.inq.cobraMarta && yo && !esDuena() && !veoPapelera()) return { estado:'corriente', adeudos:[], vencidos:[], diasAtraso:0, porConfirmar:null, total:0, totalVencido:0, proximo:null, cobraMarta:true };
    return ecOriginal(st, id);
  };   // solo Santiago (en su vista); lo que borran los demás le llega a él
  const preg = t => veoPapelera() ? t : t.replace('¿Mandar ', '¿Borrar ').replace(' a la papelera', '');   // a quien no ve la papelera no se le menciona
  const NAV = {
    duena:[['inicio', 'casa', 'Inicio'], ['pagos', 'dinero', 'Pagos'], ['gastos', 'grafica', 'Ganancias'], ['edificio', 'edificio', 'Locales'], ['notas', 'nota', 'Notas']],
    admin:[['inicio', 'casa', 'Inicio'], ['pagos', 'dinero', 'Pagos'], ['mensajes', 'chat', 'Mensajes'], ['edificio', 'edificio', 'Edificio'], ['notas', 'nota', 'Notas']],
    jefe:[['inicio', 'casa', 'Inicio'], ['pagos', 'dinero', 'Pagos'], ['gastos', 'grafica', 'Ganancias'], ['edificio', 'edificio', 'Edificio'], ['control', 'alerta', 'Control'], ['cambios', 'reloj', 'Cambios']],   // Santiago
  };
  const COMO_DUENA = { id:'duena', rol:'duena', nombre:'Marta', saludo:'Marta' };
  let yoReal = null;
  // Quien tiene "verComo" (Santiago) escoge arriba cómo ver el portal: todo (su vista), como administración (lo que ve Rosa) o como Marta.
  // Solo cambia la pantalla en este aparato; los permisos del servidor siguen siendo los suyos.
  const VISTAS = [['', 'Yo'], ['admin', 'Administración'], ['duena', 'Marta']];
  const vistaGuardada = () => { try { return sessionStorage.getItem('enLineaBV.vista') || ''; } catch(_){ return ''; } };
  function entrar(usuario){
    yoReal = usuario;
    const v = usuario.verComo ? vistaGuardada() : '';
    yo = v === 'duena' ? COMO_DUENA : v === 'admin' ? { ...usuario, nombre:'Administración', papelera:false } : usuario;
    document.body.classList.toggle('modo-duena', esDuena());
    $('.barra .marca small').textContent = esDuena() ? (yoReal.rol === 'duena' ? 'Dueña' : 'Vista de Marta') : v === 'admin' ? 'Vista de administración' : 'Administración';
    if(usuario.verComo && !$('#vistas')){
      $('.barra').insertAdjacentHTML('afterend', `<div class="vistas" id="vistas"><div class="wrap"><span>Ver como:</span>${VISTAS.map(([k, t]) => `<button type="button" data-vista="${k}" aria-pressed="${k === v}">${t}</button>`).join('')}</div></div>`);
      $('#vistas').addEventListener('click', ev => { const b = ev.target.closest('[data-vista]'); if(b && b.dataset.vista !== v) ponerVista(b.dataset.vista); });
    }
    document.body.classList.toggle('jefe', veoPapelera());
    $('.nav-abajo').innerHTML = NAV[veoPapelera() ? 'jefe' : yo.rol].map(([p, i, t]) => `<button type="button" data-nav="${p}">${ix(i)}${t}<span class="num-nav" data-num-nav="${p}" hidden></span></button>`).join('');
    $('#btnLetra').hidden = !esDuena();
    if(esDuena()) ponerLetra(true); else document.documentElement.classList.remove('letra-grande');
    $('#acceso').hidden = true; $('#app').hidden = false;
    irA(location.hash.slice(1) || 'inicio', true);
    let vista = false; try { vista = localStorage.getItem('demoAdminBV.bienvenida') === '1'; } catch(_){}
    if(esDuena() && !vista) setTimeout(bienvenida, 350);
    return true;
  }
  function ponerVista(k){
    try { sessionStorage.setItem('enLineaBV.vista', k); } catch(_){}
    location.hash = ''; location.reload();
  }
  // Salir: cierra la sesión del candado de Cloudflare.
  const salir = () => { location.href = 'index.html'; };   // demo: regresa a escoger quién entra
  $('#salir').addEventListener('click', salir);

  function ponerLetra(grande){
    document.documentElement.classList.toggle('letra-grande', grande);
    $('#btnLetra').setAttribute('aria-pressed', String(grande));
    try { localStorage.setItem('demoAdminBV.letra', grande ? '1' : '0'); } catch(_){}
  }
  try { ponerLetra(localStorage.getItem('demoAdminBV.letra') === '1'); } catch(_){}
  $('#btnLetra').addEventListener('click', () => ponerLetra(!document.documentElement.classList.contains('letra-grande')));

  let actual = 'inicio';
  const PANTALLAS = { cambios:pCambios, recados:pRecados, control:pControl, notas:pNotas, inicio:pInicio, pagos:pPagos, anotar:pAnotar, edificio:pEdificio, gastos:pGastos, avisos:pAvisos, arreglos:pArreglos, interesados:pInteresados, contratos:pContratos, mensajes:pMensajes, paquetes:pPaquetes, papelera:pPapelera };
  // Cada pantalla recuerda hasta dónde bajaste. Al regresar al inicio (o con "atrás") vuelves al mismo lugar;
  // las pantallas nuevas abren desde arriba.
  const posiciones = {};
  const irArriba = y => window.scrollTo({ top:y, left:0, behavior:'instant' });
  function irA(nombre, sinHistorial, restaurar){
    if(!PANTALLAS[nombre]) nombre = 'inicio';
    if(esDuena() && ['anotar', 'mensajes', 'paquetes', 'papelera', 'recados'].includes(nombre)) nombre = 'inicio';
    if(['papelera', 'control', 'cambios'].includes(nombre) && !veoPapelera()) nombre = 'inicio';
    if(!$('#app').hidden && actual) posiciones[actual] = window.scrollY;
    actual = nombre;
    document.querySelectorAll('[data-p]').forEach(s => { s.hidden = s.dataset.p !== nombre; if(s.hidden) s.innerHTML = ''; });
    document.querySelectorAll('[data-nav]').forEach(b => b.setAttribute('aria-current', String(b.dataset.nav === (nombre === 'recados' ? 'notas' : nombre))));
    if(!sinHistorial && location.hash.slice(1) !== nombre) history.pushState(null, '', '#' + nombre);
    pintar();
    irArriba((restaurar || nombre === 'inicio') ? (posiciones[nombre] || 0) : 0);
  }
  if('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.addEventListener('popstate', () => { if(!$('#app').hidden) irA(location.hash.slice(1) || 'inicio', true, true); });
  document.addEventListener('click', ev => {
    const b = ev.target.closest('[data-ir]');
    if(b){ ev.preventDefault(); if(b.dataset.filtro) filtros[b.dataset.ir] = b.dataset.filtro; if(b.dataset.quien) anotar = { id:b.dataset.quien }; irA(b.dataset.ir); }
    const n = ev.target.closest('[data-nav]');
    if(n) irA(n.dataset.nav);
  });
  const filtros = { notas:'pendientes', pagos:'todos', edificio:'todos', vistaEdificio:'estado', arreglos:'pendientes', interesados:'activos' };

  function pintar(){
    if($('#app').hidden) return;
    const st = E.cargar();
    const s = document.querySelector(`[data-p="${actual}"]`);
    s.innerHTML = PANTALLAS[actual](st);
    if(ENLACES[actual]) ENLACES[actual](s, st);
    enlazarNotas(s);
    const nNotas = esDuena() ? st.notas.filter(n => n.de === 'admin' && n.estado !== 'hecho').length : st.notas.filter(n => n.de === 'duena' && n.estado === 'pendiente').length + recadosNuevos(st);
    const b = document.querySelector('[data-num-nav="notas"]');
    if(b){ b.hidden = !nNotas; b.textContent = nNotas; }
    const nMsj = esDuena() ? 0 : sinLeerInq(st), bm = document.querySelector('[data-num-nav="mensajes"]');
    if(bm){ bm.hidden = !nMsj; bm.textContent = nMsj; }
  }
  const ENLACES = {};

  // ---------- INICIO ----------
  function pInicio(st){
    if(esDuena()) return pInicioDuena(st);
    const h = new Date().getHours();
    const saludo = h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
    const mes = U.mesActual();
    const cobrado = cobradoMes(st, mes), esp = esperado(st);
    const cuentas = ocupados(st).map(e => ({ e, c:E.estadoCuenta(st, e.id) }));
    const deben = cuentas.filter(x => x.c.estado === 'atrasado');
    const libres = st.espacios.filter(e => !e.inq).length;
    const alCorriente = cuentas.filter(x => x.c.estado === 'corriente').length;

    // "Necesita tu atención": agrupado por tema, con los datos completos a la vista y botones del mismo estilo.
    const grupos = [];
    const grupo = (ico, t, ir, items) => { if(items.length) grupos.push({ ico, t, ir, items }); };
    const bot = (txt, attrs, principal) => `<button class="atn-b${principal ? ' prin' : ''}" type="button" ${attrs}>${txt}</button>`;
    const enlace = (txt, href) => `<a class="atn-b" href="${href}" target="_blank" rel="noopener">${txt}</a>`;
    grupo('dinero', 'Pagos por revisar', 'pagos', st.pagos.filter(p => p.estado === 'por_confirmar').map(p => ({ p, e:E.espacio(st, p.espacio) })).filter(x => x.e && x.e.inq).map(({ p, e }) => ({
      cod:codigo(e), t:e.inq.negocio, monto:U.dinero(p.monto),
      d:`Avisó que pagó la renta de ${mesNombre(p.periodo)} por ${p.metodo}${p.referencia ? ' · ' + p.referencia : ''}.`,
      m:`${e.num} · ${hace(p.fecha)}${p.comprobante ? ' · mandó comprobante' : ''}`,
      acc:bot(`${ic('check')} Sí llegó`, `data-confirmar="${p.id}"`, true) + (p.comprobante ? bot(`${ix('foto')} Comprobante`, `data-comprobante="${p.id}"`) : '') + bot('No llegó', `data-rechazar="${p.id}"`) })));
    grupo('chat', 'Mensajes sin contestar', 'mensajes', conversaciones(st).filter(x => x.sinLeer).map(x => { const m = x.ms.filter(y => y.de === 'inq').pop(); return {
      cod:codigo(x.e), t:x.e.inq.negocio, d:`"${m.texto}"`,
      m:`${x.e.num}${I.etiquetaSobre(m.sobre) ? ' · ' + I.etiquetaSobre(m.sobre).replace(/&amp;/g, '&') : ''} · ${hace(m.fecha)}`,
      acc:bot(`${ix('chat')} Contestar`, `data-chat="${x.e.id}"`, true) }; }));
    grupo('alerta', 'Rentas atrasadas', 'pagos', deben.sort((a, b) => b.c.diasAtraso - a.c.diasAtraso).map(({ e, c }) => ({
      cod:codigo(e), t:e.inq.negocio, monto:U.dinero(c.totalVencido),
      d:`Debe ${c.vencidos.length === 1 ? 'la renta de ' + mesNombre(c.vencidos[0].mes) : c.vencidos.length + ' meses: ' + c.vencidos.map(v => mesNombre(v.mes)).join(', ')}.`,
      m:`${e.num} · ${e.inq.contacto} · ${c.diasAtraso} ${c.diasAtraso === 1 ? 'día' : 'días'} de atraso`,
      acc:bot(`${ic('dinero')} Ya pagó`, `data-ir="anotar" data-quien="${e.id}"`, true) + bot(`${ix('chat')} Recordarle`, `data-recordar="${e.id}"`) + enlace(`${ic('tel')} Llamar`, `tel:+52${e.inq.tel}`) })));
    grupo('contrato', 'Contratos por vencer', 'contratos', ocupados(st).filter(e => diasContrato(e) >= 0 && diasContrato(e) <= 30).sort((a, b) => diasContrato(a) - diasContrato(b)).map(e => ({
      cod:codigo(e), t:e.inq.negocio, d:`Su contrato se acaba en ${diasContrato(e)} ${diasContrato(e) === 1 ? 'día' : 'días'}.`,
      m:`${e.num} · vence el ${U.fecha(e.inq.fin)} · renta ${U.dinero(e.renta)}`,
      acc:bot(`${ic('contrato')} Ver contrato`, 'data-ir="contratos"', true) })));
    grupo('herramienta', 'Arreglos sin atender', 'arreglos', st.reportes.filter(r => r.estado === 'pendiente').map(r => { const e = E.espacio(st, r.espacio); return {
      cod:e ? codigo(e) : ix('herramienta'), t:r.titulo, d:r.detalle || '',
      m:`${nombreLugar(st, r.espacio)}${e && e.inq ? ' · ' + e.inq.negocio : ''} · ${hace(r.fecha)} · ${r.origen === 'inquilino' ? 'lo reportó el inquilino' : 'lo anotó administración'}`,
      acc:bot(`${ix('herramienta')} Ver arreglo`, 'data-ir="arreglos"', true) }; }));
    grupo('persona', 'Gente que quiere rentar', 'interesados', st.interesados.filter(i => i.estado === 'nuevo').map(i => ({
      cod:ix('persona'), t:i.nombre, d:i.mensaje ? `"${i.mensaje}"` : '',
      m:`Le interesa ${nombreLugar(st, i.espacio)} · llegó por ${i.origen || 'otro'} · ${hace(i.fecha)}`,
      acc:bot('Dar seguimiento', 'data-ir="interesados"', true) + (i.tel ? enlace(`${ix('wa')} Escribirle`, waLink(i.tel, `Hola ${i.nombre}, le escribimos del ${E.EDIFICIO.nombre}. `)) : '') })));
    const totalAt = grupos.reduce((n, G) => n + G.items.length, 0);
    const atencion = grupos.length ? `<div class="atn">${grupos.map(G => `<section class="atn-g">
        <div class="atn-h"><span class="atn-hi">${ix(G.ico)}</span><b>${G.t}</b><span class="atn-n">${G.items.length}</span>${G.items.length > 3 ? `<button class="atn-ver" type="button" data-ir="${G.ir}">Ver todos</button>` : ''}</div>
        ${G.items.slice(0, 3).map(it => `<div class="atn-i"><span class="atn-cod">${it.cod}</span><div class="atn-txt">
          <div class="atn-t"><b>${U.esc(it.t)}</b>${it.monto ? `<span class="atn-m">${it.monto}</span>` : ''}</div>
          ${it.d ? `<p>${U.esc(it.d)}</p>` : ''}<small>${U.esc(it.m)}</small></div>
          <div class="atn-acc">${it.acc}</div></div>`).join('')}</section>`).join('')}</div>`
      : `<div class="todo-bien">${ic('check')} Todo está en orden. No hay pendientes.</div>`;

    const nPagos = deben.length + cuentas.filter(x => x.c.estado === 'por_confirmar').length;
    const nArreglos = st.reportes.filter(r => r.estado === 'pendiente').length;
    const nInt = st.interesados.filter(i => i.estado === 'nuevo').length;
    const nCont = ocupados(st).filter(e => diasContrato(e) <= 60).length;
    const tile = (ir, ico, color, t, s, n, extra = '') => `<button type="button" data-ir="${ir}" ${extra}>${n ? `<span class="num">${n}</span>` : ''}<span class="circ ${color}">${ix(ico)}</span><b>${t}</b><small>${s}</small></button>`;

    return `
      <h1 class="saludo">${saludo}</h1>
      <p class="fecha-hoy">${cap(new Date().toLocaleDateString('es-MX', { weekday:'long', day:'numeric', month:'long' }))}</p>
      ${avisosArriba(st)}
      <div class="mes-card">
        <h2>Cómo va ${mesNombre(mes)}</h2>
        <p class="mes-frase">${mes < E.INICIO_COBROS ? `Ya anotaste <b>${U.dinero(cobrado)}</b> de ${U.dinero(esp)}. Anota aquí los pagos de ${mesNombre(mes)} que ya te hicieron (botón "Anotar un pago").` : `Ya cobraste <b>${U.dinero(cobrado)}</b> de ${U.dinero(esp)} de renta.`}</p>
        <div class="barra-grande"><i style="width:${Math.min(100, cobrado / esp * 100)}%"></i></div>
        <div class="hechos">
          <button class="hecho verde" type="button" data-ir="pagos" data-filtro="corriente">${ic('check')}<span><b>${alCorriente}</b>${mes < E.INICIO_COBROS ? 'al corriente' : 'ya pagaron'}</span></button>
          <button class="hecho rojo" type="button" data-ir="pagos" data-filtro="atrasado">${ic('alerta')}<span><b>${deben.length}</b>${deben.length === 1 ? 'te debe' : 'te deben'}</span></button>
          <button class="hecho ambar" type="button" data-ir="pagos" data-filtro="pendiente">${ic('reloj')}<span><b>${cuentas.filter(x => x.c.estado === 'pendiente').length}</b>pagan pronto</span></button>
          <button class="hecho gris" type="button" data-ir="pagos" data-filtro="libre">${ic('edificio')}<span><b>${libres}</b>${libres === 1 ? 'vacío' : 'vacíos'}</span></button>
        </div>
      </div>

      ${veoPapelera() ? "" : maximoCard(st)}

      <h2 class="seccion-t">Necesita tu atención${totalAt ? ` <span class="atn-total">${totalAt}</span>` : ''}</h2>
      ${atencion}

      <h2 class="seccion-t">¿Qué quieres hacer?</h2>
      <div class="mosaico">
        ${tile('anotar', 'dinero', '', 'Anotar un pago', 'Cuando alguien te paga la renta', 0, 'class="grande"')}
        <button type="button" class="grande" data-gasto style="background:linear-gradient(135deg,#B47A35,#9a6527)"><span class="circ">${ix('recibo')}</span><b>Anotar un gasto</b><small style="color:#f6e6d0">Luz, agua, limpieza, sueldos…</small></button>
        ${tile('pagos', 'recibo', 'c-verde', '¿Quién ya pagó?', 'Rentas de ' + mesNombre(mes), nPagos)}
        ${tile('edificio', 'edificio', 'c-indigo', 'Locales y oficinas', `${ocupados(st).length} rentados, ${libres} vacíos`, 0)}
        ${tile('gastos', 'grafica', 'c-ambar', 'Gastos y ganancias', 'Cuánto entra y cuánto sale', 0)}
        ${tile('mensajes', 'chat', 'c-indigo', 'Mensajes de inquilinos', 'Contesta lo que te escriben', sinLeerInq(st))}
        ${tile('paquetes', 'caja', 'c-ambar', 'Paquetes', 'Avisa cuando llega uno', st.paquetes.filter(q => !q.recogido).length)}
        ${tile('avisos', 'megafono', 'c-indigo', 'Mandar un aviso', 'A todos los inquilinos', 0)}
        ${tile('arreglos', 'herramienta', 'c-rojo', 'Arreglos pendientes', 'Fugas, focos, chapas…', nArreglos)}
        ${tile('interesados', 'persona', 'c-verde', 'Gente que quiere rentar', 'Para darles seguimiento', nInt)}
        ${tile('contratos', 'contrato', 'c-gris', 'Contratos', 'Cuándo se vence cada uno', nCont)}
        ${tile('notas', 'nota', 'c-ambar', 'Notas', `Con Marta y con ${recadoOtroNombre()}`, st.notas.filter(n => n.de === 'duena' && n.estado === 'pendiente').length + recadosNuevos(st))}
        ${veoPapelera() ? tile('papelera', 'basura', 'c-gris', 'Papelera', st.papelera.length ? `${st.papelera.length} ${st.papelera.length === 1 ? 'cosa borrada' : 'cosas borradas'}` : 'Lo que se borra queda aquí 30 días', 0) : ''}
      </div>
      <p class="pie-demo"><button type="button" data-actualizar>🔄 Buscar actualizaciones</button><br>Entraste como ${U.esc(yoReal ? yoReal.email : '')}</p>`;
  }
  ENLACES.inicio = s => {
    enlazarConfirmar(s);
    s.querySelector('[data-gasto]').addEventListener('click', anotarGasto);
  };
  const cap = t => t.charAt(0).toUpperCase() + t.slice(1);

  function enlazarConfirmar(s){
    s.querySelectorAll('[data-confirmar]').forEach(b => b.addEventListener('click', ev => {
      ev.stopPropagation();
      const p = E.cargar().pagos.find(x => x.id === b.dataset.confirmar);
      if(!p) return;
      const pago = E.registrarPago({ espacio:p.espacio, periodo:p.periodo, monto:p.monto, metodo:p.metodo, referencia:p.referencia });
      avisarPagoInq(pago);
      toast('Pago confirmado ✓ Le avisamos al inquilino'); I.recibo(pago);
    }));
    s.querySelectorAll('[data-rechazar]').forEach(b => b.addEventListener('click', ev => {
      ev.stopPropagation();
      const p = E.cargar().pagos.find(x => x.id === b.dataset.rechazar);
      if(p && confirm('¿Seguro que el dinero no llegó? Se quitará el aviso, seguirá apareciendo como pendiente y le escribiremos al inquilino.')){
        const bid = E.rechazarAviso(p.id);
        E.mandarMensaje({ espacio:p.espacio, de:'admin', sobre:RENTA, texto:`Revisamos y todavía no nos llega su pago de ${mesNombre(p.periodo)} por ${U.dinero(p.monto)}. ¿Nos puede mandar su comprobante por aquí? Gracias.` });
        borrado(bid, 'Aviso quitado. Le escribimos al inquilino.');
      }
    }));
  }

  // ---------- ¿QUIÉN YA PAGÓ? (agrupado por color) ----------
  const GRUPOS = [
    { k:'atrasado', cls:'rojo', ico:'alerta', titulo:'Te deben', sub:'Ya se les pasó la fecha. Hasta arriba, el que lleva más días.', vacio:'Nadie te debe. ¡Muy bien!' },
    { k:'por_confirmar', cls:'indigo', ico:'dinero', titulo:'Revisa si te llegó el dinero', sub:'Avisaron desde su portal que ya te pagaron. Confirma que sí llegó.', vacio:'No hay pagos por revisar.' },
    { k:'pendiente', cls:'ambar', ico:'reloj', titulo:'Les toca pagar pronto', sub:'Todavía están a tiempo. Hasta arriba, el que paga primero.', vacio:'Nadie tiene pago pendiente este mes.' },
    { k:'corriente', cls:'verde', ico:'check', titulo:'Al corriente', sub:'No deben nada este mes.', vacio:'Todavía nadie ha pagado este mes.' },
    { k:'libre', cls:'gris', ico:'edificio', titulo:'Vacíos', sub:'Locales y oficinas sin rentar.', vacio:'No hay espacios vacíos.' },
  ];
  const pagoDelMes = (st, e) => st.pagos.find(p => p.espacio === e.id && p.periodo === U.mesActual() && p.estado === 'pagado');
  function agrupar(st){
    const g = { atrasado:[], por_confirmar:[], pendiente:[], corriente:[], libre:[] };
    st.espacios.forEach(e => { const c = E.estadoCuenta(st, e.id); g[c.estado].push({ e, c }); });
    g.atrasado.sort((a, b) => b.c.diasAtraso - a.c.diasAtraso);
    g.pendiente.sort((a, b) => a.c.adeudos[0].vence.localeCompare(b.c.adeudos[0].vence));
    g.corriente.sort((a, b) => ((pagoDelMes(st, b.e) || {}).fecha || '').localeCompare((pagoDelMes(st, a.e) || {}).fecha || ''));
    return g;
  }
  const totalGrupo = (st, k, items) => items.reduce((s, x) => s + (k === 'atrasado' ? x.c.totalVencido : k === 'pendiente' ? x.c.total : k === 'por_confirmar' ? x.c.porConfirmar.monto : k === 'corriente' ? ((pagoDelMes(st, x.e) || {}).monto || x.e.renta) : 0), 0);

  function fila(st, e, c){
    if(esDuena()) return filaDuena(st, e, c);
    let dato = '', sub = '', acc = '';
    if(c.estado === 'atrasado'){
      dato = U.dinero(c.totalVencido); sub = `${c.diasAtraso} ${c.diasAtraso === 1 ? 'día' : 'días'} de retraso · desde el ${U.fechaCorta(c.vencidos[0].vence)}`;
      const pc = c.porConfirmar;
      if(pc) sub += ` · avisó que pagó ${mesNombre(pc.periodo)}`;
      acc = (pc ? `${pc.comprobante ? `<button class="btn btn-borde" type="button" data-comprobante="${pc.id}">${ix('foto')} Comprobante</button>` : ''}<button class="btn btn-verde" type="button" data-confirmar="${pc.id}">${ic('check')} Sí llegó lo de ${mesNombre(pc.periodo)}</button>` : '') + `<button class="btn btn-verde" type="button" data-ir="anotar" data-quien="${e.id}">${ic('dinero')} Ya pagó</button><a class="btn btn-wa" target="_blank" rel="noopener" href="${waLink(e.inq.tel, recordatorioTxt(e, c))}">${ix('wa')} Recordarle</a>`;
    } else if(c.estado === 'por_confirmar'){
      dato = U.dinero(c.porConfirmar.monto); sub = `Avisó que te pagó por ${c.porConfirmar.metodo}. ¿Ya te llegó?`;
      acc = `${c.porConfirmar.comprobante ? `<button class="btn btn-borde" type="button" data-comprobante="${c.porConfirmar.id}">${ix('foto')} Comprobante</button>` : ''}<button class="btn btn-verde" type="button" data-confirmar="${c.porConfirmar.id}">${ic('check')} Sí me llegó</button><button class="btn btn-borde" type="button" data-rechazar="${c.porConfirmar.id}">No me llegó</button>`;
    } else if(c.estado === 'pendiente'){
      dato = cuandoPaga(c); sub = `${U.fechaCorta(c.adeudos[0].vence)} · ${U.dinero(c.total)}`;
      acc = `<button class="btn btn-borde" type="button" data-ir="anotar" data-quien="${e.id}">${ic('dinero')} Ya pagó</button>`;
    } else if(c.estado === 'corriente'){
      const p = pagoDelMes(st, e);
      dato = U.dinero(p ? p.monto : e.renta); sub = p ? `Pagó el ${U.fechaCorta(p.fecha)} · ${p.metodo}` : 'Al corriente';
      if(p) acc = `<button class="btn btn-borde" type="button" data-recibo="${p.id}">${ic('recibo')} Recibo</button><button class="btn btn-borde" type="button" data-corregir="${p.id}">Corregir</button><button class="btn-borrar" type="button" data-papelera="pago:${p.id}" title="Borrar" aria-label="Borrar">${ix('basura')}</button>`;
    } else {
      const n = st.interesados.filter(i => i.espacio === e.id && !['rento', 'descartado'].includes(i.estado)).length;
      dato = U.dinero(e.renta); sub = `al mes${n ? ` · ${n} ${n === 1 ? 'persona interesada' : 'personas interesadas'}` : ''}`;
      acc = `<button class="btn btn-borde" type="button" data-rentar="${e.id}">${ic('mas')} Rentárselo a alguien</button>`;
    }
    return `<div class="fila ${c.estado}" data-ficha="${e.id}">
      <div class="f-quien"><b>${e.inq ? U.esc(e.inq.negocio) : e.num}</b><small>${e.inq ? `${e.num} · ${U.esc(e.inq.contacto)}` : e.piso}</small></div>
      <div class="f-dato"><b>${dato}</b><small>${sub}</small></div>
      ${acc ? `<div class="f-acc">${acc}</div>` : ''}</div>`;
  }
  const cuarto = ({ e, c }) => { const t = estadoTexto(e, c); return `<button class="cuarto ${c.estado}" type="button" data-ficha="${e.id}"><span class="n">${e.num}</span><b>${e.inq ? U.esc(e.inq.negocio) : 'Vacío'}</b><span class="e">${ic(t.ico)} ${t.corto}</span></button>`; };

  // Cuadros de colores arriba (tocar uno muestra solo ese grupo) y los grupos debajo.
  function tablero(st, filtro, modo){
    const g = agrupar(st);
    const total = st.espacios.length;
    const semaforo = '';   // la barra de colores se quitó: Marta prefiere solo los cuadros
    const chips = semaforo + `<div class="resumen-g">${GRUPOS.map(G => `<button type="button" class="chip-g ${G.cls}" data-grupo="${G.k}" aria-pressed="${filtro === G.k}">${ic(G.ico)}<b>${g[G.k].length}</b><span>${esDuena() && G.k === 'por_confirmar' ? 'Avisaron que ya pagaron' : G.titulo}</span></button>`).join('')}</div>`;
    const ver = GRUPOS.filter(G => filtro === G.k || (filtro === 'todos' && g[G.k].length));
    return chips + (filtro !== 'todos' ? `<button class="volver ver-todos" type="button" data-grupo="todos">${ic('flecha')} Ver todos los grupos</button>` : '') +
      ver.map(G => {
        const items = g[G.k], total = totalGrupo(st, G.k, items);
        const tit = esDuena() && G.k === 'por_confirmar' ? 'Avisaron que ya pagaron' : G.titulo, sub = esDuena() && G.k === 'por_confirmar' ? 'Rosa está revisando que el dinero sí haya llegado.' : G.sub;
        return `<section class="grupo ${G.cls}">
          <div class="grupo-h"><span class="g-ico">${ic(G.ico)}</span><div class="g-txt"><h2>${tit} <span class="g-num">${items.length}</span></h2><small>${sub}</small></div>${total ? `<b class="g-total">${U.dinero(total)}</b>` : ''}</div>
          <div class="grupo-b ${modo === 'cuartos' ? 'cuartos' : ''}">${items.length ? items.map(x => modo === 'cuartos' ? cuarto(x) : fila(st, x.e, x.c)).join('') : `<p class="g-vacio">${G.vacio}</p>`}</div></section>`;
      }).join('');
  }
  function enlazarTablero(s, clave){
    s.querySelectorAll('[data-grupo]').forEach(b => b.addEventListener('click', () => {
      filtros[clave] = filtros[clave] === b.dataset.grupo ? 'todos' : b.dataset.grupo;
      pintar(); window.scrollTo(0, 0);
    }));
    s.querySelectorAll('[data-rentar]').forEach(b => b.addEventListener('click', ev => { ev.stopPropagation(); editarInquilino(b.dataset.rentar); }));
    enlazarTarjetas(s);
  }

  // Con las flechas se ven las rentas de meses pasados (quién pagó y quién debe ese mes).
  let mesPagos = U.mesActual();
  const navMesPagos = () => `<div class="meses-nav"><button class="btn btn-borde" type="button" data-mpag="-1" aria-label="Mes anterior" ${mesPagos <= U.sumarMeses(U.mesActual(), -12) ? 'disabled' : ''}>←</button><span class="mes">${U.nombreMes(mesPagos)}</span><button class="btn btn-borde" type="button" data-mpag="1" aria-label="Mes siguiente" ${mesPagos >= U.mesActual() ? 'disabled' : ''}>→</button></div>`;
  function pMesPasado(st, mes){
    const pagoDe = e => st.pagos.find(x => x.espacio === e.id && x.periodo === mes && x.estado === 'pagado');
    const filas = ocupados(st).map(e => {
      const p = pagoDe(e), c = E.estadoCuenta(st, e.id);
      const k = p ? 'pago' : e.inq.sinRenta ? 'sincobro' : e.inq.cobraMarta ? 'marta' : c.adeudos.some(a => a.mes === mes) ? 'debe' : 'sinanotar';
      return { e, p, k };
    });
    const de = k => filas.filter(x => x.k === k).sort((a, b) => a.e.num.localeCompare(b.e.num, 'es', { numeric:true }));
    const cobrado = de('pago').reduce((t, x) => t + x.p.monto, 0), deben = de('debe').reduce((t, x) => t + x.e.renta, 0);
    const admin = !esDuena();
    const fila = (x, dato, sub, acc, color) => `<div class="gasto"><span class="circ" style="background:var(--${color}-bg);color:var(--${color})">${ic(color === 'verde' ? 'check' : color === 'rojo' ? 'alerta' : 'dinero')}</span><div><b>${U.esc(x.e.inq.negocio)}</b><span>${x.e.num} · ${sub}</span></div><span class="m">${dato}</span>${acc ? `<span class="dos-btn">${acc}</span>` : ''}</div>`;
    const anotarBtn = x => admin ? `<button class="btn btn-borde btn-chico" type="button" data-anotar-mes="${x.e.id}|${mes}">Anotar pago</button>` : '';
    const grupo = (t, sub, items, html) => items.length ? `<h2 class="seccion-t">${t} <small style="font-size:.9rem;color:var(--ink-faint)">(${items.length})</small></h2>${sub ? `<p class="sub">${sub}</p>` : ''}<div class="lista-g">${items.map(html).join('')}</div>` : '';
    return `${volver()}
      <h1 class="titulo">Rentas de ${mesNombre(mes)}</h1>
      ${navMesPagos()}
      <div class="resumen-mes">
        <div class="rm v"><b>${de('pago').length}</b><span>al corriente</span></div>
        <div class="rm r"><b>${de('debe').length}</b><span>${de('debe').length === 1 ? 'debe' : 'deben'}</span></div>
        ${de('sinanotar').length ? `<div class="rm g"><b>${de('sinanotar').length}</b><span>sin anotar</span></div>` : ''}
      </div>
      <p class="bajada">Se cobró <b>${U.dinero(cobrado)}</b> de ${mesNombre(mes)}${deben ? ` · deben <b>${U.dinero(deben)}</b>` : ''}.</p>
      ${!de('debe').length && !de('sinanotar').length ? `<div class="todo-bien">${ic('check')} En ${mesNombre(mes)} todos están al corriente.</div>` : ''}
      <div class="mes-pasado">
      ${grupo('Te deben', admin ? 'Cuando te paguen, toca "Anotar pago": ya sale el mes escogido.' : '', de('debe'), x => fila(x, U.dinero(x.e.renta), 'Debe este mes', anotarBtn(x), 'rojo'))}
      ${grupo('Al corriente', 'Ya pagaron este mes.', de('pago'), x => fila(x, U.dinero(x.p.monto), `Pagó el ${U.fechaCorta(x.p.fecha)} · ${x.p.metodo}`, `<button class="btn btn-borde btn-chico" type="button" data-recibo="${x.p.id}">Recibo</button>${admin ? `<button class="btn btn-borde btn-chico" type="button" data-corregir="${x.p.id}">Corregir</button>` : ''}`, 'verde'))}
      ${grupo('Sin pago anotado', admin ? `Si pagaron ${mesNombre(mes)}, anótalo. Si lo deben, márcalo en su ficha ("Cambiar datos" → "¿Debe rentas de antes…?").` : 'Todavía no se anota si pagaron este mes.', de('sinanotar'), x => fila(x, x.e.renta ? U.dinero(x.e.renta) : '—', x.e.renta ? 'Sin anotar' : 'Falta saber su renta', anotarBtn(x), 'ambar'))}
      ${grupo('No pagan renta', '', de('sincobro'), x => fila(x, '—', 'No se le cobra renta', '', 'verde'))}
      ${grupo('La cobra Marta', '', de('marta'), x => fila(x, x.e.renta ? U.dinero(x.e.renta) : '—', 'La cobra Marta directamente', '', 'ambar'))}
      </div>`;
  }
  function pPagos(st){
    if(esDuena()) return pPagosDuena(st);
    if(mesPagos !== U.mesActual()) return pMesPasado(st, mesPagos);
    const lista = ocupados(st), pagaron = lista.filter(e => E.estadoCuenta(st, e.id).estado === 'corriente').length;
    return `${volver()}
      <h1 class="titulo">Rentas de ${mesNombre(U.mesActual())}</h1>
      ${navMesPagos()}
      <p class="bajada">Ya pagaron <b>${pagaron}</b> de ${lista.length}. Toca un cuadro para ver solo ese grupo.</p>
      ${tablero(st, filtros.pagos, 'filas')}
      ${pagosAnotados(st)}`;
  }
  // Los últimos pagos anotados, de cualquier mes, para revisarlos y corregir si hubo un error.
  function pagosAnotados(st){
    const num = p => Number(String(p.folio || '').replace(/\D/g, '')) || 0;
    const ps = st.pagos.filter(p => p.estado === 'pagado').sort((a, b) => num(b) - num(a) || b.fecha.localeCompare(a.fecha)).slice(0, 20);
    if(!ps.length) return '';
    return `<h2 class="seccion-t">Pagos anotados</h2><p class="sub">Los últimos, el más nuevo hasta arriba. Si alguno quedó mal (otro mes u otra cantidad), toca <b>Corregir</b>.</p>
      <div class="lista-g">${ps.map(p => { const e = E.espacio(st, p.espacio) || { num:p.espacio }; return `<div class="gasto"><span class="circ" style="background:var(--verde-bg);color:var(--verde)">${ic('check')}</span><div><b>${U.esc(e.inq ? e.inq.negocio : e.num)} · renta de ${U.nombreMes(p.periodo).toLowerCase()}</b><span>${e.num} · ${U.dinero(p.monto)} · ${p.metodo} · ${p.folio || ''}</span><span>Anotado el ${U.fechaCorta(p.fecha)}${p.fecha === U.hoyIso() ? ' (hoy)' : ''}</span></div><span class="dos-btn"><button class="btn btn-borde btn-chico" type="button" data-recibo="${p.id}">Recibo</button><button class="btn btn-borde btn-chico" type="button" data-corregir="${p.id}">Corregir</button></span></div>`; }).join('')}</div>`;
  }
  ENLACES.pagos = s => {
    s.querySelectorAll('[data-mpag]').forEach(b => b.addEventListener('click', () => { mesPagos = U.sumarMeses(mesPagos, Number(b.dataset.mpag)); pintar(); window.scrollTo(0, 0); }));
    const pasado = s.querySelector('.mes-pasado');
    if(pasado){
      pasado.querySelectorAll('[data-recibo]').forEach(b => b.addEventListener('click', () => { const p = E.cargar().pagos.find(x => x.id === b.dataset.recibo); if(p) I.recibo(p); }));
      pasado.querySelectorAll('[data-anotar-mes]').forEach(b => b.addEventListener('click', () => { const [id, mes] = b.dataset.anotarMes.split('|'); anotar = { id, mes, otro:true }; irA('anotar'); }));
      return;
    }
    if(!esDuena()) return enlazarTablero(s, 'pagos');
    s.querySelectorAll('[data-seg]').forEach(b => b.addEventListener('click', () => { filtros.pagos = b.dataset.seg; pintar(); }));
    s.querySelectorAll('[data-ficha]').forEach(c => c.addEventListener('click', ev => { if(ev.target.closest('button,a')) return; ficha(c.dataset.ficha); }));
  };
  function enlazarTarjetas(s){
    enlazarConfirmar(s);
    s.querySelectorAll('[data-recibo]').forEach(b => b.addEventListener('click', ev => { ev.stopPropagation(); const p = E.cargar().pagos.find(x => x.id === b.dataset.recibo); if(p) I.recibo(p); }));
    s.querySelectorAll('[data-ficha]').forEach(c => c.addEventListener('click', ev => { if(ev.target.closest('button,a')) return; ficha(c.dataset.ficha); }));
    s.querySelectorAll('.persona a, .fila a').forEach(a => a.addEventListener('click', ev => ev.stopPropagation()));
  }

  // ---------- ANOTAR UN PAGO ----------
  let anotar = { id:null };
  function pAnotar(st){
    if(!anotar.id || !E.espacio(st, anotar.id) || !E.espacio(st, anotar.id).inq){
      const lista = ocupados(st).filter(e => e.renta && !e.inq.sinRenta).map(e => ({ e, c:E.estadoCuenta(st, e.id) }))
        .sort((a, b) => (b.c.total > 0) - (a.c.total > 0) || a.e.num.localeCompare(b.e.num));
      return `${volver()}
        <span class="paso-num">Paso 1 de 2</span>
        <h1 class="titulo">¿Quién te pagó?</h1>
        <p class="bajada">Toca el negocio. Primero salen los que deben.</p>
        <div class="campo" style="margin-bottom:1rem"><label for="buscar">Buscar por nombre o número</label><input id="buscar" type="search" placeholder="Ej. Pixel o 204"></div>
        <div class="elegir" id="elegirQuien">${lista.map(({ e, c }) => `<button type="button" data-elegir="${e.id}" data-txt="${U.esc((e.inq.negocio + ' ' + e.num + ' ' + e.inq.contacto).toLowerCase())}">
          <b>${U.esc(e.inq.negocio)}</b><span>${e.num} · ${U.esc(e.inq.contacto)}</span>
          ${c.total ? `<span class="debe">${c.estado === 'por_confirmar' ? 'Dice que ya pagó' : 'Debe ' + U.dinero(c.total)}</span>` : '<span style="color:var(--verde);font-weight:600">Al corriente</span>'}</button>`).join('')}</div>`;
    }
    const e = E.espacio(st, anotar.id), c = E.estadoCuenta(st, anotar.id);
    // Lo que debe y, si este mes todavía no está pagado, también este mes (así se anotan los pagos de octubre aunque los cobros empiecen en noviembre).
    const pagados = new Set(st.pagos.filter(p => p.espacio === e.id && p.estado === 'pagado').map(p => p.periodo));
    const meses = [...new Set([...(pagados.has(U.mesActual()) ? [] : [U.mesActual()]), ...c.adeudos.map(a => a.mes)])];
    if(!meses.length){ let m = U.sumarMeses(U.mesActual(), 1); while(pagados.has(m)) m = U.sumarMeses(m, 1); meses.push(m); }
    // "Otro mes": un pago atrasado de antes del sistema (p. ej. octubre) o uno adelantado. Nunca un mes que ya está pagado.
    const otros = []; for(let k = -12; k <= 3; k++){ const m = U.sumarMeses(U.mesActual(), k); if(!pagados.has(m) && !meses.includes(m)) otros.push(m); }
    if(anotar.otro && otros.includes(anotar.mes)) meses.push(anotar.mes);
    meses.sort();
    if(!anotar.mes || !meses.includes(anotar.mes)) anotar.mes = meses[0];
    if(!anotar.metodo) anotar.metodo = 'efectivo';
    return `<button class="volver" type="button" data-cambiar>${ic('flecha')} Elegir a otra persona</button>
      <span class="paso-num">Paso 2 de 2</span>
      <h1 class="titulo">${U.esc(e.inq.negocio)}</h1>
      <p class="bajada">${e.num} · ${U.esc(e.inq.contacto)} · ${estadoTexto(e, c).largo}</p>
      <form id="fAnotar" novalidate>
        <div class="caja-g"><h3>¿De qué mes es el pago?</h3>
          <div class="opciones-g">${meses.map(m => `<button type="button" data-mes="${m}" aria-pressed="${m === anotar.mes}">${U.nombreMes(m)}</button>`).join('')}</div>
          ${otros.length ? `<div class="campo" style="margin-top:.8rem"><label for="otroMes">¿Es de otro mes? (uno atrasado o adelantado)</label><select id="otroMes"><option value="">Escoge otro mes…</option>${otros.filter(m => !meses.includes(m)).map(m => `<option value="${m}">${U.nombreMes(m)}</option>`).join('')}</select></div>` : ''}</div>
        <div class="caja-g"><h3>¿Cuánto pagó?</h3>
          <div class="campo"><label for="monto">Cantidad en pesos</label><input class="monto-g pesos" id="monto" type="text" inputmode="numeric" autocomplete="off" value="${anotar.monto || U.miles(e.renta)}"></div></div>
        <div class="caja-g"><h3>¿Cómo pagó?</h3>
          <div class="opciones-g"><button type="button" data-met="efectivo" aria-pressed="${anotar.metodo === 'efectivo'}">${ic('dinero')} Efectivo</button><button type="button" data-met="transferencia" aria-pressed="${anotar.metodo === 'transferencia'}">${ic('tel')} Transferencia</button></div>
          <div class="campo" style="margin-top:1rem" ${anotar.metodo === 'transferencia' ? '' : 'hidden'} id="campoRef"><label for="ref">Número de la transferencia (si lo tienes)</label><input id="ref"></div></div>
        <p class="error" id="errAnotar" hidden>Escribe cuánto pagó.</p>
        <button class="btn btn-verde boton-final" type="submit">${ic('check')} Guardar pago de <span id="mesBoton">${U.nombreMes(anotar.mes).toUpperCase()}</span></button>
      </form>`;
  }
  ENLACES.anotar = s => {
    const buscar = s.querySelector('#buscar');
    if(buscar){
      buscar.addEventListener('input', () => { const q = buscar.value.trim().toLowerCase(); s.querySelectorAll('[data-elegir]').forEach(b => b.hidden = q && !b.dataset.txt.includes(q)); });
      s.querySelectorAll('[data-elegir]').forEach(b => b.addEventListener('click', () => { anotar = { id:b.dataset.elegir }; pintar(); window.scrollTo(0, 0); }));
      return;
    }
    s.querySelector('[data-cambiar]').addEventListener('click', () => { anotar = { id:null }; pintar(); });
    s.querySelectorAll('[data-mes]').forEach(b => b.addEventListener('click', () => { anotar.mes = b.dataset.mes; s.querySelectorAll('[data-mes]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); s.querySelector('#mesBoton').textContent = U.nombreMes(anotar.mes).toUpperCase(); }));
    s.querySelector('#monto').addEventListener('input', ev => { anotar.monto = ev.target.value; });
    const otroMes = s.querySelector('#otroMes');
    if(otroMes) otroMes.addEventListener('change', () => { if(otroMes.value){ anotar.mes = otroMes.value; anotar.otro = true; pintar(); } });
    s.querySelectorAll('[data-met]').forEach(b => b.addEventListener('click', () => {
      anotar.metodo = b.dataset.met;
      s.querySelectorAll('[data-met]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      s.querySelector('#campoRef').hidden = anotar.metodo !== 'transferencia';
    }));
    s.querySelector('#fAnotar').addEventListener('submit', ev => {
      ev.preventDefault();
      const monto = U.numero(s.querySelector('#monto').value);
      if(!(monto > 0)){ s.querySelector('#errAnotar').hidden = false; return; }
      const id = anotar.id;
      const p = E.registrarPago({ espacio:id, periodo:anotar.mes, monto, metodo:anotar.metodo, referencia:(s.querySelector('#ref').value || '').trim() });
      anotar = { id:null };
      avisarPagoInq(p);
      irA('pagos');
      toast(`Pago guardado: ${E.espacio(E.cargar(), id).inq.negocio} · ${U.dinero(monto)}`);
      I.recibo(p);
    });
  };

  // ---------- LOCALES Y OFICINAS ----------
  function pEdificio(st){
    if(esDuena()) return pEdificioDuena(st);
    const porPiso = filtros.vistaEdificio === 'piso';
    return `${volver()}
      <h1 class="titulo">Locales y oficinas</h1>
      <p class="bajada">${ocupados(st).filter(e => !e.inq.sinRenta).length} rentados${ocupados(st).some(e => e.inq.sinRenta) ? `, ${ocupados(st).filter(e => e.inq.sinRenta).length} sin cobro` : ''} y ${st.espacios.length - ocupados(st).length} vacíos. Toca uno para ver todo sobre él.</p>
      <div class="pestanas-g"><button type="button" data-vista="estado" aria-pressed="${!porPiso}">Por cómo van</button><button type="button" data-vista="piso" aria-pressed="${porPiso}">Por piso</button></div>
      ${porPiso ? `<div class="colores"><span><i style="background:var(--rojo)"></i>Debe</span><span><i style="background:var(--indigo)"></i>Revisa su pago</span><span><i style="background:var(--ambar)"></i>Paga pronto</span><span><i style="background:var(--verde)"></i>Ya pagó</span><span><i style="background:var(--line-strong)"></i>Vacío</span></div>` +
        E.PISOS.map(piso => {
          const esps = st.espacios.filter(e => e.piso === piso);
          return `<div class="piso-g"><h3>${piso}<small>${esps.filter(e => e.inq).length} de ${esps.length} rentados</small></h3><div class="cuartos">${esps.map(e => cuarto({ e, c:E.estadoCuenta(st, e.id) })).join('')}</div></div>`;
        }).join('')
      : tablero(st, filtros.edificio, 'cuartos')}`;
  }
  ENLACES.edificio = s => {
    if(esDuena()){
      s.querySelectorAll('[data-ficha]').forEach(b => b.addEventListener('click', () => ficha(b.dataset.ficha)));
      s.querySelectorAll('[data-marta]').forEach(b => b.addEventListener('click', () => { filtros.marta = b.dataset.marta; pintar(); }));
      return;
    }
    s.querySelectorAll('[data-vista]').forEach(b => b.addEventListener('click', () => { filtros.vistaEdificio = b.dataset.vista; pintar(); }));
    s.querySelectorAll('.cuarto[data-ficha]').forEach(b => b.addEventListener('click', () => ficha(b.dataset.ficha)));
    s.querySelectorAll('[data-grupo]').forEach(b => b.addEventListener('click', () => { filtros.edificio = filtros.edificio === b.dataset.grupo ? 'todos' : b.dataset.grupo; pintar(); window.scrollTo(0, 0); }));
  };

  function ficha(id){
    const st = E.cargar(), e = E.espacio(st, id);
    if(esDuena()) return fichaDuena(st, e);
    if(!e.inq){
      const ints = st.interesados.filter(i => i.espacio === id && !['descartado', 'rento'].includes(i.estado));
      dialogo(`<h3>${e.num} está vacío</h3><p class="sub">${e.piso} · se renta en ${U.dinero(e.renta)} al mes</p>
        ${ints.length ? `<p><b>${ints.length} ${ints.length === 1 ? 'persona quiere' : 'personas quieren'} rentarlo:</b></p><div class="lista-g">${ints.map(i => `<div class="persona"><span class="icono-est c-verde">${ic('persona')}</span><div class="nom">${U.esc(i.nombre)}<small>${hace(i.fecha)} · ${U.esc(i.origen || '')}</small></div><div class="que">${U.esc(i.mensaje || '')}</div></div>`).join('')}</div>` : '<p class="sub">Todavía nadie ha preguntado por él.</p>'}
        <div class="dlg-acc"><button class="btn btn-main" type="button" data-nuevo>${ic('mas')} Rentárselo a alguien</button></div>`,
        b => b.querySelector('[data-nuevo]').addEventListener('click', () => editarInquilino(id)));
      return;
    }
    const c = E.estadoCuenta(st, id), t = estadoTexto(e, c), q = e.inq;
    const pagos = st.pagos.filter(p => p.espacio === id && p.estado === 'pagado').sort((a, b) => b.periodo.localeCompare(a.periodo)).slice(0, 8);
    dialogo(`
      <h3>${U.esc(q.negocio)}</h3><p class="sub">${e.num} · ${e.piso}</p>
      <div class="persona" style="box-shadow:none;background:var(--surface-2);margin-bottom:1rem"><span class="icono-est c-${t.cls}">${ic(t.ico)}</span><div class="nom" style="grid-row:span 2">${t.largo}</div></div>
      <div class="ficha">
        <div><small>Quién renta</small><b>${U.esc(q.contacto)}</b></div>
        <div><small>Teléfono</small><b>${U.telBonito(q.tel)}</b></div>
        <div><small>Renta</small><b>${U.dinero(e.renta)} al mes</b></div>
        <div><small>Paga el día</small><b>${q.diaPago} de cada mes</b></div>
        <div><small>Contrato hasta</small><b>${U.fecha(q.fin)}</b></div>
        <div><small>Depósito</small><b>${U.dinero(q.deposito)}</b></div>
      </div>
      ${q.notas ? `<div class="aviso-ficha">${ix('nota')}<span>${U.esc(q.notas)}</span></div>` : ''}
      <div class="opciones-g" style="margin-bottom:1rem">
        <button type="button" data-anotar style="border-color:var(--verde);color:var(--verde)">${ic('dinero')} Anotar pago</button>
        <button type="button" data-chat="${id}">${ix('chat')} Mensaje</button>
        <a class="btn btn-borde" style="flex:1 1 9rem;min-height:3.6rem" href="tel:+52${q.tel}">${ic('tel')} Llamar</a>
        <a class="btn btn-wa" style="flex:1 1 9rem;min-height:3.6rem" target="_blank" rel="noopener" href="${c.total ? waLink(q.tel, recordatorioTxt(e, c)) : waLink(q.tel, `Hola ${q.contacto}, le saludamos de la administración del ${E.EDIFICIO.nombre}. `)}">${ix('wa')} WhatsApp</a>
      </div>
      <h3 style="font-size:1.1rem;margin:.6rem 0">Últimos pagos</h3>
      <div class="lista-g">${pagos.length ? pagos.map(p => `<div class="gasto"><span class="circ" style="background:var(--verde-bg);color:var(--verde)">${ic('check')}</span><div><b>${U.nombreMes(p.periodo)}</b><span>Pagó el ${U.fechaCorta(p.fecha)} · ${p.metodo}</span></div><span class="m">${U.dinero(p.monto)}</span><span class="dos-btn">${p.comprobante ? `<button class="btn btn-borde btn-chico" type="button" data-comprobante="${p.id}">Comprobante</button>` : ''}<button class="btn btn-borde btn-chico" type="button" data-recibo="${p.id}">Recibo</button><button class="btn btn-borde btn-chico" type="button" data-corregir="${p.id}">Corregir</button><button class="btn-borrar" type="button" data-papelera="pago:${p.id}" title="Borrar" aria-label="Borrar">${ix('basura')}</button></span></div>`).join('') : '<p class="sub">Todavía no hay pagos.</p>'}</div>
      <div class="dlg-acc"><button class="btn btn-borde" type="button" data-editar>Cambiar datos</button></div>`,
      b => {
        b.querySelector('[data-anotar]').addEventListener('click', () => { cerrarDialogo(); anotar = { id }; irA('anotar'); });
        b.querySelector('[data-editar]').addEventListener('click', () => editarInquilino(id));
        b.querySelectorAll('[data-recibo]').forEach(x => x.addEventListener('click', () => { const p = E.cargar().pagos.find(y => y.id === x.dataset.recibo); if(p) I.recibo(p); }));
      });
  }

  function editarInquilino(id){
    const st = E.cargar(), e = E.espacio(st, id);
    const q = e.inq || { negocio:'', contacto:'', tel:'', inicio:U.hoyIso(), fin:U.sumarDias(U.hoyIso(), 364), diaPago:5, deposito:e.renta };
    dialogo(`<h3>${e.inq ? 'Cambiar datos' : 'Nuevo inquilino'}</h3><p class="sub">${e.num} · ${e.piso}</p>
      <form id="fInq" novalidate><div class="campos">
        <div class="campo ancho"><label for="qNeg">Nombre del negocio</label><input id="qNeg" value="${U.esc(q.negocio)}"></div>
        <div class="campo"><label for="qCon">Quién renta</label><input id="qCon" value="${U.esc(q.contacto)}"></div>
        <div class="campo"><label for="qTel">WhatsApp (10 números)</label><input id="qTel" type="tel" inputmode="numeric" value="${U.esc(q.tel)}"></div>
        <div class="campo"><label for="qRenta">Renta al mes</label><input class="pesos" id="qRenta" type="text" inputmode="numeric" autocomplete="off" value="${U.miles(e.renta)}"></div>
        <div class="campo"><label for="qDia">Día en que paga</label><input id="qDia" type="number" inputmode="numeric" min="1" max="28" value="${q.diaPago}"></div>
        <div class="campo"><label for="qIni">Empezó a rentar</label><input id="qIni" type="date" value="${q.inicio}"></div>
        <div class="campo"><label for="qFin">Contrato hasta</label><input id="qFin" type="date" value="${q.fin}"></div>
        <div class="campo ancho"><label for="qDep">Depósito</label><input class="pesos" id="qDep" type="text" inputmode="numeric" autocomplete="off" value="${U.miles(q.deposito)}"></div>
        <div class="campo ancho"><label for="qDesde">¿Debe rentas de antes de ${U.nombreMes(E.INICIO_COBROS).toLowerCase()}?</label><select id="qDesde">
          <option value="">No, no debe nada de antes</option>
          ${Array.from({ length:12 }, (_, k) => U.sumarMeses(E.INICIO_COBROS, -(k + 1))).map(m => `<option value="${m}" ${q.debeDesde === m ? 'selected' : ''}>Sí, desde ${U.nombreMes(m).toLowerCase()}</option>`).join('')}
        </select></div>
        ${veoPapelera() ? `<label class="campo ancho check-linea"><input id="qMarta" type="checkbox" ${q.cobraMarta ? 'checked' : ''}> La cobra Marta directo (en administración no sale como pendiente)</label>` : ''}
        <div class="campo ancho"><label for="qNotas">Notas <span class="opc">(por ejemplo, un aumento de renta que viene)</span></label><textarea id="qNotas" rows="2">${U.esc(q.notas || '')}</textarea></div>
      </div><p class="error" id="qErr" hidden>Falta el nombre del negocio o quién renta, o el WhatsApp no tiene 10 números.</p>
      <button class="btn btn-main boton-final" type="submit">Guardar</button>
      ${e.inq ? '<div class="dlg-acc"><button class="btn btn-borde" type="button" data-baja style="color:var(--rojo)">Se fue, dejar el espacio vacío</button></div>' : ''}</form>`,
      b => {
        b.querySelector('#fInq').addEventListener('submit', ev => {
          ev.preventDefault();
          const v = s => b.querySelector(s).value.trim();
          const tel = v('#qTel').replace(/\D/g, '').slice(-10);
          if(!v('#qNeg') || !v('#qCon') || (tel && tel.length < 10)){ b.querySelector('#qErr').hidden = false; return; }
          E.guardarRenta(id, U.numero(v('#qRenta')) || e.renta);
          E.guardarInquilino(id, { negocio:v('#qNeg'), contacto:v('#qCon'), tel, diaPago:Math.min(28, Math.max(1, Number(v('#qDia')) || 5)), inicio:v('#qIni'), fin:v('#qFin'), deposito:U.numero(v('#qDep')), debeDesde:v('#qDesde'), notas:v('#qNotas'), ...(b.querySelector('#qMarta') ? { cobraMarta:b.querySelector('#qMarta').checked } : {}) });
          toast('Datos guardados ✓'); ficha(id);
        });
        const baja = b.querySelector('[data-baja]');
        if(baja) baja.addEventListener('click', () => { if(confirm(`¿${e.inq.negocio} ya se fue? ${e.num} quedará vacío. Sus pagos anteriores no se borran.`)){ E.guardarInquilino(id, null); cerrarDialogo(); toast(`${e.num} ahora está vacío`); } });
      });
  }

  // ---------- GASTOS Y GANANCIAS ----------
  let mesGastos = U.mesActual();
  function pGastos(st){
    if(esDuena()) return pGananciasDuena(st);
    if(veoPapelera()) return pGananciasDuena(st, true);   // Santiago: las gráficas de Marta más el botón de anotar gasto
    const ing = cobradoMes(st, mesGastos), gas = sumaGastos(st, mesGastos), queda = ing - gas;
    const meses = []; for(let k = 5; k >= 0; k--) meses.push(U.sumarMeses(U.mesActual(), -k));
    const datos = meses.map(m => ({ m, ing:cobradoMes(st, m), gas:sumaGastos(st, m) }));
    const max = Math.max(...datos.map(d => Math.max(d.ing, d.gas)), 1);
    const lista = gastosDe(st, mesGastos).sort((a, b) => b.fecha.localeCompare(a.fecha));
    return `${volver()}
      <h1 class="titulo">Gastos y ganancias</h1>
      <div class="meses-nav"><button class="btn btn-borde" type="button" data-mes="-1" aria-label="Mes anterior">←</button><span class="mes">${U.nombreMes(mesGastos)}</span><button class="btn btn-borde" type="button" data-mes="1" aria-label="Mes siguiente" ${mesGastos >= U.mesActual() ? 'disabled' : ''}>→</button></div>
      <p class="frase-mes">${cap(mesNombre(mesGastos))}: ingresos <b class="v">${U.dinero(ing)}</b> · gastos <b class="a">${U.dinero(gas)}</b><br>${queda >= 0 ? 'Ganancia' : 'Pérdida'}: <b class="i">${U.dinero(Math.abs(queda))}</b></p>
      ${esDuena() ? '' : `<button class="btn btn-main boton-final" type="button" data-gasto style="margin:0 0 1rem;background:var(--ambar)">${ic('mas')} Anotar un gasto</button>`}
      <div class="caja-g"><h3>Los últimos 6 meses</h3>
        <div class="graf">${datos.map(d => `<div class="col"><b>$${Math.round((d.ing - d.gas) / 1000)}k</b><div class="pila"><i style="height:${d.ing / max * 100}%;background:var(--verde)"></i><i style="height:${d.gas / max * 100}%;background:var(--ambar)"></i></div><small style="${d.m === mesGastos ? 'font-weight:700;color:var(--ink)' : ''}">${U.mesCorto(d.m)}</small></div>`).join('')}</div>
        <div class="leyenda-g"><span><i style="background:var(--verde)"></i>Ingresos</span><span><i style="background:var(--ambar)"></i>Gastos</span></div></div>
      <h2 class="seccion-t">En qué se gastó</h2>
      <div class="lista-g">${lista.length ? lista.map(g => `<div class="gasto"><span class="circ">${ix(ICONO_CAT[g.categoria] || 'mas')}</span><div><b>${U.esc(g.concepto)}</b><span>${g.categoria} · ${U.fechaCorta(g.fecha)}</span></div><span class="m">${U.dinero(g.monto)}</span>${esDuena() ? '' : `<button class="btn btn-texto" type="button" data-borrar="${g.id}" style="color:var(--rojo)">Borrar</button>`}</div>`).join('') : '<div class="todo-bien">No hay gastos anotados este mes.</div>'}</div>`;
  }
  ENLACES.gastos = s => {
    s.querySelectorAll('[data-ver-mes]').forEach(b => b.addEventListener('click', () => { mesGastos = b.dataset.verMes; pintar(); }));
    s.querySelectorAll('[data-mes]').forEach(b => b.addEventListener('click', () => { const n = U.sumarMeses(mesGastos, Number(b.dataset.mes)); if(n <= U.mesActual()){ mesGastos = n; pintar(); } }));
    const bg = s.querySelector('[data-gasto]'); if(bg) bg.addEventListener('click', anotarGasto);
    s.querySelectorAll('[data-borrar]').forEach(b => b.addEventListener('click', () => { if(confirm(preg('¿Mandar este gasto a la papelera?'))){ borrado(E.borrarGasto(b.dataset.borrar), 'Gasto enviado a la papelera.'); } }));
  };
  function anotarGasto(){
    let cat = null;
    dialogo(`<h3>Anotar un gasto</h3><p class="sub">Toca en qué se gastó.</p>
      <form id="fGasto" novalidate>
        <div class="cats">${E.CATEGORIAS_GASTO.map(c => `<button type="button" data-cat="${c}" aria-pressed="false">${ix(ICONO_CAT[c] || 'mas')}${c.replace(' (sueldo)', '')}</button>`).join('')}</div>
        <div class="campos" style="margin-top:1rem">
          <div class="campo ancho"><label for="gMonto">¿Cuánto fue?</label><input class="monto-g pesos" id="gMonto" type="text" inputmode="numeric" autocomplete="off" placeholder="0"></div>
          <div class="campo ancho"><label for="gCon">Nota (opcional)</label><input id="gCon" placeholder="Ej. Recibo de luz de septiembre"></div>
          <div class="campo ancho"><label for="gFecha">¿Cuándo?</label><input id="gFecha" type="date" value="${U.hoyIso()}" max="${U.hoyIso()}"></div>
        </div>
        <p class="error" id="gErr" hidden>Toca en qué se gastó y escribe cuánto fue.</p>
        <button class="btn btn-main boton-final" type="submit">Guardar gasto</button></form>`,
      b => {
        b.querySelectorAll('[data-cat]').forEach(x => x.addEventListener('click', () => { cat = x.dataset.cat; b.querySelectorAll('[data-cat]').forEach(y => y.setAttribute('aria-pressed', String(y === x))); }));
        b.querySelector('#fGasto').addEventListener('submit', ev => {
          ev.preventDefault();
          const monto = U.numero(b.querySelector('#gMonto').value);
          if(!cat || !(monto > 0)){ b.querySelector('#gErr').hidden = false; return; }
          const f = b.querySelector('#gFecha').value || U.hoyIso();
          E.agregarGasto({ categoria:cat, concepto:b.querySelector('#gCon').value.trim() || cat, monto, fecha:f });
          mesGastos = U.mesDe(f);
          cerrarDialogo(); toast(`Gasto guardado: ${U.dinero(monto)} ✓`);
          if(actual !== 'gastos') irA('gastos');
        });
      });
  }

  // ---------- MANDAR UN AVISO ----------
  const PLANTILLAS = [
    ['Corte de agua', 'Corte de agua programado', 'El ___ de ___ a ___ h no habrá agua en el edificio por mantenimiento. Gracias por su comprensión.'],
    ['Corte de luz', 'Corte de luz programado', 'El ___ de ___ a ___ h no habrá luz en el edificio por trabajos de CFE. Gracias por su comprensión.'],
    ['Fumigación', 'Fumigación de áreas comunes', 'El ___ a partir de las ___ h se fumigarán pasillos y escaleras. Les pedimos cerrar bien sus puertas.'],
    ['Pago de renta', 'Recordatorio de pago de renta', 'Les recordamos que la renta se paga en los primeros días del mes, según su contrato. Pueden pagar por transferencia o en efectivo en recepción.'],
    ['Junta', 'Junta de inquilinos', 'Los invitamos a una junta el ___ a las ___ h en recepción para platicar temas del edificio.'],
  ];
  let avisoImportante = false;
  function pAvisos(st){
    const vigentes = st.avisos.filter(E.avisoVigente), vencidos = st.avisos.filter(a => !E.avisoVigente(a));
    const tarjetaAvisoAdmin = a => `<div class="tarjeta ${a.importante ? 'importante' : ''} ${E.avisoVigente(a) ? '' : 'vencido'}" style="border-radius:18px;padding:1.1rem 1.2rem"><div class="tarjeta-top"><div><h4 style="font-size:1.05rem">${U.esc(a.titulo)}</h4><div class="meta">${U.fecha(a.fecha)}${a.importante ? ' · importante' : ''}${a.hasta ? (E.avisoVigente(a) ? ' · se quita solo después del ' : ' · venció el ') + U.fechaCorta(a.hasta) : ''}</div></div><button class="btn btn-texto" type="button" data-quitar="${a.id}" style="color:var(--rojo)">${ix('basura')} Borrar</button></div><p>${U.esc(a.texto)}</p>${respuestasAviso(st, a)}</div>`;
    return `${volver()}
      <h1 class="titulo">Mandar un aviso</h1>
      <p class="bajada">Todos los inquilinos lo verán en su portal.</p>
      <form class="caja-g" id="fAviso" novalidate>
        <h3>¿Qué les quieres avisar?</h3>
        <p style="margin:-.3rem 0 .6rem;color:var(--ink-soft)">Puedes empezar con un ejemplo y cambiarlo:</p>
        <div class="plantillas">${PLANTILLAS.map((p, k) => `<button type="button" data-pl="${k}">${p[0]}</button>`).join('')}</div>
        <div class="campos">
          <div class="campo ancho"><label for="aTit">Título</label><input id="aTit" placeholder="Ej. Corte de agua el sábado"></div>
          <div class="campo ancho"><label for="aTxt">Mensaje</label><textarea id="aTxt" placeholder="Escribe aquí el aviso"></textarea></div>
          <div class="campo"><label for="aHasta">Mostrar hasta <span class="opc">(opcional)</span></label><input id="aHasta" type="date" min="${U.hoyIso()}"><small class="ayuda">Después de ese día se les quita solo a los inquilinos.</small></div>
        </div>
        <div class="opciones-g" style="margin-top:1rem"><button type="button" data-imp="0" aria-pressed="${!avisoImportante}">Aviso normal</button><button type="button" data-imp="1" aria-pressed="${avisoImportante}">${ic('alerta')} Importante</button></div>
        <p class="error" id="aErr" hidden>Escribe el título y el mensaje.</p>
        <button class="btn btn-main boton-final" type="submit">${ic('megafono')} Publicar aviso</button>
      </form>
      <h2 class="seccion-t">Avisos publicados</h2>
      <div class="tarjetas">${vigentes.length ? vigentes.map(tarjetaAvisoAdmin).join('') : '<div class="todo-bien">No hay avisos publicados.</div>'}</div>
      ${vencidos.length ? `<h2 class="seccion-t">Ya vencieron <span class="opc">· los inquilinos ya no los ven</span></h2><div class="tarjetas">${vencidos.map(tarjetaAvisoAdmin).join('')}</div>` : ''}`;
  }
  ENLACES.avisos = s => {
    s.querySelectorAll('[data-pl]').forEach(b => b.addEventListener('click', () => { const p = PLANTILLAS[b.dataset.pl]; s.querySelector('#aTit').value = p[1]; s.querySelector('#aTxt').value = p[2]; s.querySelector('#aTxt').focus(); }));
    s.querySelectorAll('[data-imp]').forEach(b => b.addEventListener('click', () => { avisoImportante = b.dataset.imp === '1'; s.querySelectorAll('[data-imp]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); }));
    s.querySelector('#fAviso').addEventListener('submit', ev => {
      ev.preventDefault();
      const titulo = s.querySelector('#aTit').value.trim(), texto = s.querySelector('#aTxt').value.trim();
      if(!titulo || !texto){ s.querySelector('#aErr').hidden = false; return; }
      E.publicarAviso({ titulo, texto, importante:avisoImportante, hasta:s.querySelector('#aHasta').value || null });
      avisoImportante = false;
      toast('Aviso publicado ✓ Ya lo ven los inquilinos');
    });
    s.querySelectorAll('[data-quitar]').forEach(b => b.addEventListener('click', () => { if(confirm(preg('¿Mandar este aviso a la papelera? Los inquilinos dejarán de verlo.'))){ borrado(E.borrarAviso(b.dataset.quitar), 'Aviso enviado a la papelera.'); } }));
  };

  // ---------- MENSAJES CON INQUILINOS ----------
  // Cada local u oficina tiene su conversación con administración (como un chat).
  const RENTA = { tipo:'renta', titulo:'Mi renta' };
  const RAPIDAS_INQ = ['Recibido, gracias 👍', 'Sí, ya nos llegó su pago ✓', 'Ya lo estamos revisando', 'En un momento le confirmo', 'Sí, también aplica para su espacio'];
  function conversaciones(st){
    const por = {};
    st.mensajes.forEach(m => { (por[m.espacio] = por[m.espacio] || []).push(m); });
    return Object.keys(por).map(id => {
      const ms = por[id].sort((a, b) => a.ts - b.ts);
      return { e:E.espacio(st, id), ms, ultimo:ms[ms.length - 1], sinLeer:ms.filter(m => m.de === 'inq' && !m.leido).length };
    }).filter(c => c.e && c.e.inq).sort((a, b) => (b.sinLeer > 0) - (a.sinLeer > 0) || b.ultimo.ts - a.ultimo.ts);
  }
  const sinLeerInq = st => conversaciones(st).filter(c => c.sinLeer).length;
  const numCorto = e => e.tipo === 'local' ? 'L' + e.num.replace(/\D/g, '') : e.num.replace(/^Oficina\s*/, '');
  const avisarPagoInq = p => E.mandarMensaje({ espacio:p.espacio, de:'admin', sobre:RENTA,
    texto:`Recibimos su pago de ${mesNombre(p.periodo)} por ${U.dinero(p.monto)} ✓ Su recibo ya está en "Mis pagos". ¡Gracias!` });

  function pMensajes(st){
    const cs = conversaciones(st);
    return `${volver()}
      <h1 class="titulo">Mensajes</h1>
      <p class="bajada">Lo que les escriben los inquilinos desde su portal. Toca uno para contestar.</p>
      <button class="btn btn-main boton-ancho" type="button" data-nuevo-msj>${ix('chat')} Escribirle a un inquilino</button>
      <div class="lista-g">${cs.length ? cs.map(c => `<button type="button" class="conv${c.sinLeer ? ' nueva' : ''}" data-chat="${c.e.id}">
          <span class="conv-av">${U.esc(numCorto(c.e))}</span>
          <span class="conv-txt"><b>${U.esc(c.e.inq.negocio)}</b><small>${c.e.num}${I.etiquetaSobre(c.ultimo.sobre) ? ' · ' + I.etiquetaSobre(c.ultimo.sobre) : ''}</small><span>${c.ultimo.de === 'admin' ? 'Tú: ' : ''}${U.esc(c.ultimo.texto)}</span></span>
          <span class="conv-der"><small>${hace(c.ultimo.fecha)}</small>${c.sinLeer ? `<i>${c.sinLeer}</i>` : ''}</span></button>`).join('')
        : '<div class="todo-bien">Todavía no hay mensajes.</div>'}</div>`;
  }
  ENLACES.mensajes = s => s.querySelector('[data-nuevo-msj]').addEventListener('click', () => {
    const st = E.cargar();
    dialogo(`<h3>¿A quién le escribes?</h3><p class="sub">Le llega a su portal de inquilino.</p>
      <div class="lista-g">${ocupados(st).map(e => `<button type="button" class="conv" data-chat="${e.id}"><span class="conv-av">${U.esc(numCorto(e))}</span><span class="conv-txt"><b>${U.esc(e.inq.negocio)}</b><small>${e.num} · ${U.esc(e.inq.contacto)}</small></span></button>`).join('')}</div>`);
  });

  function abrirChat(id, borrador = ''){
    const e0 = E.espacio(E.cargar(), id);
    if(!e0 || !e0.inq) return;
    E.marcarLeidos(id, 'admin');
    const st = E.cargar(), e = E.espacio(st, id), c = E.estadoCuenta(st, id);
    const ms = st.mensajes.filter(m => m.espacio === id).sort((a, b) => a.ts - b.ts);
    const debe = c.estado === 'atrasado' || c.estado === 'pendiente';
    let sobre = null;
    dialogo(`<div data-chat-de="${id}"><h3>${U.esc(e.inq.negocio)}</h3><p class="sub">${e.num} · ${U.esc(e.inq.contacto)} · ${estadoTexto(e, c).corto}</p>
      <div class="chat">${ms.length ? ms.map(m => I.burbuja(m, 'admin', e.inq.contacto)).join('') : '<p class="chat-vacio">Todavía no se han escrito. Escríbele algo abajo.</p>'}</div>
      <form id="fChat" novalidate>
        <div class="temas rapidas">${debe ? `<button type="button" data-recordar>${ic('dinero')} Recordarle su renta</button>` : ''}${RAPIDAS_INQ.map(r => `<button type="button" data-rapida="${U.esc(r)}">${U.esc(r)}</button>`).join('')}</div>
        <div class="campo"><label for="chTxt">Tu mensaje</label><textarea id="chTxt" placeholder="Escribe aquí o toca una respuesta rápida">${U.esc(borrador)}</textarea></div>
        <p class="error" id="chErr" hidden>Escribe un mensaje.</p>
        <button class="btn btn-main boton-final" type="submit">Enviar mensaje</button>
        <a class="btn btn-wa boton-ancho" style="margin-top:.7rem" target="_blank" rel="noopener" href="${waLink(e.inq.tel, `Hola ${e.inq.contacto}, le saludamos de la administración del ${E.EDIFICIO.nombre}. `)}">${ix('wa')} Mejor por WhatsApp</a>
        <button class="btn btn-texto borrar-conv" type="button" data-papelera="conversacion:${id}">${ix('basura')} Borrar esta conversación</button>
      </form></div>`,
      b => {
        const txt = b.querySelector('#chTxt'), chat = b.querySelector('.chat');
        chat.scrollTop = chat.scrollHeight;
        b.querySelectorAll('[data-rapida]').forEach(x => x.addEventListener('click', () => { txt.value = x.dataset.rapida; sobre = null; }));
        const r = b.querySelector('[data-recordar]');
        if(r) r.addEventListener('click', () => { txt.value = recordatorioTxt(e, c); sobre = RENTA; });
        b.querySelector('#fChat').addEventListener('submit', ev => {
          ev.preventDefault();
          const t = txt.value.trim();
          if(!t){ b.querySelector('#chErr').hidden = false; return; }
          E.mandarMensaje({ espacio:id, de:'admin', texto:t, sobre });
          toast(`Mensaje enviado a ${e.inq.negocio} ✓`);
          abrirChat(id);
        });
      });
  }
  // "Recordarle": abre la conversación con el inquilino con el recordatorio de renta ya escrito.
  document.addEventListener('click', ev => {
    const b = ev.target.closest('[data-recordar]');
    if(!b || esDuena() || b.closest('#dlgBody')) return;
    ev.preventDefault(); ev.stopPropagation();
    const st = E.cargar(), e = E.espacio(st, b.dataset.recordar);
    abrirChat(e.id, recordatorioTxt(e, E.estadoCuenta(st, e.id)));
  }, true);
  // Botones "Contestar" o "Mensaje" (en cualquier pantalla o ventana).
  document.addEventListener('click', ev => {
    const b = ev.target.closest('[data-chat]');
    if(!b || esDuena()) return;
    ev.preventDefault(); ev.stopPropagation();
    abrirChat(b.dataset.chat);
  }, true);
  // Debajo de cada aviso publicado: quién respondió.
  function respuestasAviso(st, a){
    const rs = st.mensajes.filter(m => m.de === 'inq' && m.sobre && m.sobre.tipo === 'aviso' && m.sobre.id === a.id);
    if(!rs.length) return '';
    return `<div class="resp-aviso"><b>${ix('chat')} ${rs.length} ${rs.length === 1 ? 'respondió' : 'respondieron'}</b>${rs.map(m => `<button type="button" data-chat="${m.espacio}"><span>${U.esc((E.espacio(st, m.espacio).inq || {}).negocio || '')}:</span> ${U.esc(m.texto)}${m.leido ? '' : ' <i>nuevo</i>'}</button>`).join('')}</div>`;
  }

  // ---------- COMPROBANTES DE PAGO ----------
  // La foto que mandó el inquilino al avisar que pagó. Si el pago sigue por confirmar, desde aquí mismo se confirma.
  function verComprobante(pagoId){
    const st = E.cargar(), p = st.pagos.find(x => x.id === pagoId);
    if(!p || !p.comprobante) return;
    const e = E.espacio(st, p.espacio);
    dialogo(`<h3>Comprobante de ${U.esc(e.inq ? e.inq.negocio : e.num)}</h3>
      <p class="sub">${e.num} · ${U.nombreMes(p.periodo)} · ${U.dinero(p.monto)} por ${p.metodo}${p.referencia ? ' · ' + U.esc(p.referencia) : ''}</p>
      <a class="comp-img" href="${p.comprobante}" target="_blank" rel="noopener"><img src="${p.comprobante}" alt="Comprobante de pago"></a>
      <p class="sub" style="text-align:center;margin-top:.4rem">Revisa en tu banco que sí haya llegado.</p>
      ${p.estado === 'por_confirmar' ? `<div class="acc-comp"><button type="button" class="btn btn-verde" data-confirmar="${p.id}">${ic('check')} Sí me llegó</button><button type="button" class="btn btn-borde" data-rechazar="${p.id}">No me llegó</button></div>`
        : `<p class="todo-bien" style="margin-top:.8rem">${ic('check')} Pago confirmado el ${U.fechaCorta(p.fecha)}</p>`}`,
      b => enlazarConfirmar(b));
  }
  document.addEventListener('click', ev => {
    const b = ev.target.closest('[data-comprobante]');
    if(!b || esDuena()) return;
    ev.preventDefault(); ev.stopPropagation();
    verComprobante(b.dataset.comprobante);
  }, true);

  // ---------- PAQUETES ----------
  // Recepción anota el paquete y al inquilino le aparece "Tienes un paquete en recepción" hasta que lo recoge.
  const TIPOS_PAQUETE = ['Sobre', 'Caja chica', 'Caja mediana', 'Caja grande', 'Mercado Libre', 'Amazon', 'Comida'];
  const horaDe = ts => new Date(ts).toLocaleTimeString('es-MX', { hour:'numeric', minute:'2-digit' });
  function pPaquetes(st){
    const esperan = st.paquetes.filter(q => !q.recogido), entregados = st.paquetes.filter(q => q.recogido).slice(0, 8);
    const quien = q => { const e = E.espacio(st, q.espacio); return `<b>${U.esc(e.inq ? e.inq.negocio : e.num)}</b><small>${e.num}${q.desc ? ' · ' + U.esc(q.desc) : ''}</small>`; };
    return `${volver()}
      <h1 class="titulo">Paquetes</h1>
      <p class="bajada">Cuando llegue un paquete para un inquilino, anótalo aquí y le aparece el aviso en su portal.</p>
      <button class="btn btn-main boton-final" type="button" data-llego style="margin:0 0 1.2rem">${ix('caja')} Llegó un paquete</button>
      <h2 class="seccion-t">En recepción (${esperan.length})</h2>
      <div class="lista-g">${esperan.length ? esperan.map(q => `<div class="paq-fila"><span class="circ c-ambar">${ix('caja')}</span><div class="paq-txt">${quien(q)}<small>Llegó ${hace(q.fecha)}, ${horaDe(q.ts)}</small></div><span class="dos-btn"><button class="btn btn-verde" type="button" data-entregar="${q.id}">${ic('check')} Ya lo recogió</button><button class="btn-borrar" type="button" data-papelera="paquete:${q.id}" title="Borrar" aria-label="Borrar">${ix('basura')}</button></span></div>`).join('')
        : `<div class="todo-bien">${ic('check')} No hay paquetes esperando.</div>`}</div>
      ${entregados.length ? `<h2 class="seccion-t">Ya los recogieron</h2><div class="lista-g">${entregados.map(q => `<div class="paq-fila hecho-paq"><span class="circ c-verde">${ic('check')}</span><div class="paq-txt">${quien(q)}<small>Recogido ${hace(q.recogidoFecha)}, ${horaDe(q.recogido)}</small></div><button class="btn-borrar" type="button" data-papelera="paquete:${q.id}" title="Borrar" aria-label="Borrar">${ix('basura')}</button></div>`).join('')}</div>` : ''}`;
  }
  ENLACES.paquetes = s => {
    s.querySelector('[data-llego]').addEventListener('click', llegoPaquete);
    s.querySelectorAll('[data-entregar]').forEach(b => b.addEventListener('click', () => { E.entregarPaquete(b.dataset.entregar); toast('Listo, paquete entregado ✓'); }));
  };
  function llegoPaquete(){
    const st = E.cargar();
    dialogo(`<h3>Llegó un paquete</h3><p class="sub">Al inquilino le aparece el aviso en su portal.</p>
      <form id="fPaq" novalidate>
        <div class="campo"><label for="pqEsp">¿Para quién?</label><select id="pqEsp"><option value="">Elige el local u oficina</option>${ocupados(st).map(e => `<option value="${e.id}">${e.num} · ${U.esc(e.inq.negocio)}</option>`).join('')}</select></div>
        <p style="margin:1rem 0 .5rem;font-weight:600">¿Qué es? <span style="font-weight:400;color:var(--ink-faint)">(opcional)</span></p>
        <div class="temas">${TIPOS_PAQUETE.map(t => `<button type="button" data-tipo="${t}" aria-pressed="false">${t}</button>`).join('')}</div>
        <div class="campo" style="margin-top:.8rem"><label for="pqDesc">Nota</label><input id="pqDesc" placeholder="Ej. Caja mediana de Mercado Libre"></div>
        <p class="error" id="pqErr" hidden>Elige para quién es.</p>
        <button class="btn btn-main boton-final" type="submit">${ix('caja')} Avisarle</button>
      </form>`,
      b => {
        const desc = b.querySelector('#pqDesc');
        b.querySelectorAll('[data-tipo]').forEach(x => x.addEventListener('click', () => {
          const on = x.getAttribute('aria-pressed') !== 'true';
          x.setAttribute('aria-pressed', String(on));
          desc.value = [...b.querySelectorAll('[data-tipo][aria-pressed="true"]')].map(y => y.dataset.tipo).join(' · ');
        }));
        b.querySelector('#fPaq').addEventListener('submit', ev => {
          ev.preventDefault();
          const id = b.querySelector('#pqEsp').value;
          if(!id){ b.querySelector('#pqErr').hidden = false; return; }
          E.registrarPaquete({ espacio:id, desc:desc.value.trim() });
          cerrarDialogo(); toast(`Listo, le avisamos a ${E.espacio(E.cargar(), id).inq.negocio} 📦`);
        });
      });
  }

  // ---------- PAPELERA ----------
  // Todo lo que se borra (pagos, gastos, avisos, notas, paquetes, arreglos, interesados, conversaciones) pasa por aquí.
  const PREGUNTA_BORRAR = {
    pago:'¿Mandar este pago a la papelera? Ese mes volverá a aparecer como pendiente.',
    paquete:'¿Mandar este paquete a la papelera?',
    reporte:'¿Mandar este arreglo a la papelera?',
    interesado:'¿Mandar a esta persona a la papelera?',
    conversacion:'¿Mandar toda esta conversación a la papelera? El inquilino también dejará de verla.',
  };
  document.addEventListener('click', ev => {
    const b = ev.target.closest('[data-papelera]');
    if(!b || esDuena()) return;
    ev.preventDefault(); ev.stopPropagation();
    const [tipo, id] = b.dataset.papelera.split(':');
    if(!confirm(preg(PREGUNTA_BORRAR[tipo] || '¿Mandar esto a la papelera?'))) return;
    let motivo = '';
    if(tipo === 'pago' && !veoPapelera()){
      motivo = (prompt('¿Por qué lo borras? (se le avisa a Santiago)') || '').trim();
      if(!motivo){ toast('Para borrar un pago hay que escribir por qué.'); return; }
    }
    if(b.closest('#dlg')) cerrarDialogo();
    borrado(E.aPapelera(tipo, id, yo.id, motivo), 'Enviado a la papelera.');
  }, true);
  // "Corregir" un pago (en Pagos o en la ficha): cambiar el mes, la cantidad o la forma de pago sin perder su folio.
  document.addEventListener('click', ev => {
    const b = ev.target.closest('[data-corregir]');
    if(!b || esDuena()) return;
    ev.preventDefault(); ev.stopPropagation();
    corregirPago(b.dataset.corregir);
  }, true);
  function corregirPago(pid){
    const st = E.cargar(), p = st.pagos.find(x => x.id === pid);
    if(!p) return;
    const e = E.espacio(st, p.espacio) || { num:p.espacio };
    const ocupados = new Set(st.pagos.filter(x => x.espacio === p.espacio && x.estado === 'pagado' && x.id !== pid).map(x => x.periodo));
    const meses = []; for(let k = -12; k <= 3; k++){ const m = U.sumarMeses(U.mesActual(), k); if(!ocupados.has(m)) meses.push(m); }
    if(!meses.includes(p.periodo)){ meses.push(p.periodo); meses.sort(); }
    dialogo(`<h3>Corregir pago</h3><p class="sub">${U.esc(e.inq ? e.inq.negocio : e.num)} · ${e.num} · ${p.folio || ''}</p>
      <form id="fCorr" novalidate><div class="campos">
        <div class="campo ancho"><label for="cMes">¿De qué mes es el pago?</label><select id="cMes">${meses.map(m => `<option value="${m}" ${m === p.periodo ? 'selected' : ''}>${U.nombreMes(m)}</option>`).join('')}</select></div>
        <div class="campo"><label for="cMonto">¿Cuánto pagó?</label><input class="pesos" id="cMonto" type="text" inputmode="numeric" autocomplete="off" value="${U.miles(p.monto)}"></div>
        <div class="campo"><label for="cMet">¿Cómo pagó?</label><select id="cMet"><option value="efectivo" ${p.metodo === 'efectivo' ? 'selected' : ''}>Efectivo</option><option value="transferencia" ${p.metodo === 'transferencia' ? 'selected' : ''}>Transferencia</option></select></div>
        <div class="campo ancho"><label for="cMot">¿Por qué lo corriges?${veoPapelera() ? ' <span class="opc">(opcional)</span>' : ''}</label><input id="cMot" placeholder="Ej. Me equivoqué de mes"></div>
      </div><p class="error" id="cErr" hidden>Escribe cuánto pagó.</p><p class="error" id="cErrMot" hidden>Escribe por qué lo corriges (se le avisa a Santiago).</p>
      <button class="btn btn-main boton-final" type="submit">Guardar cambios</button>
      <div class="dlg-acc"><button class="btn btn-borde" type="button" data-papelera="pago:${p.id}" style="color:var(--rojo)">Borrar este pago</button></div></form>`,
      b => b.querySelector('#fCorr').addEventListener('submit', ev => {
        ev.preventDefault();
        const monto = U.numero(b.querySelector('#cMonto').value);
        if(!(monto > 0)){ b.querySelector('#cErr').hidden = false; return; }
        const motivo = b.querySelector('#cMot').value.trim();
        if(!motivo && !veoPapelera()){ b.querySelector('#cErrMot').hidden = false; return; }
        const q = E.corregirPago(pid, { periodo:b.querySelector('#cMes').value, monto, metodo:b.querySelector('#cMet').value }, motivo);
        toast(`Pago corregido: ${U.nombreMes(q.periodo)} · ${U.dinero(q.monto)} ✓`);
        pintar(); I.recibo(q);
      }));
  }
  // Después de borrar sale "Deshacer" unos segundos; si no, se recupera desde la Papelera.
  function borrado(bid, txt){
    if(!veoPapelera()){ toast(/papelera/.test(txt) ? 'Borrado ✓' : txt); return; }   // sin "Deshacer": solo Santiago recupera desde su papelera
    toast(txt, bid ? { txt:'Deshacer', fn:() => { E.restaurar(bid); toast('Listo, se recuperó ✓'); } } : null);
  }
  const ICONO_BORRADO = { pago:'dinero', gasto:'recibo', aviso:'megafono', nota:'nota', paquete:'caja', reporte:'herramienta', interesado:'persona', conversacion:'chat' };
  function queEs(st, b){
    const x = b.item || {}, neg = id => { const e = E.espacio(st, id); return e ? (e.inq ? e.inq.negocio + ' · ' + e.num : e.num) : ''; };
    switch(b.tipo){
      case 'pago': return [`Pago de ${U.nombreMes(x.periodo).toLowerCase()} · ${U.dinero(x.monto)}`, neg(x.espacio) + (x.estado === 'por_confirmar' ? ' · aviso de pago' : '')];
      case 'gasto': return [`Gasto: ${x.concepto} · ${U.dinero(x.monto)}`, `${x.categoria} · ${U.fechaCorta(x.fecha)}`];
      case 'aviso': return [`Aviso: ${x.titulo}`, `Publicado el ${U.fechaCorta(x.fecha)}`];
      case 'nota': return [`Nota de Marta: ${x.tema}`, x.texto];
      case 'paquete': return [`Paquete${x.desc ? ': ' + x.desc : ''}`, neg(x.espacio)];
      case 'reporte': return [`Arreglo: ${x.titulo}`, nombreLugar(st, x.espacio)];
      case 'interesado': return [`Interesado: ${x.nombre}`, `Le interesaba ${nombreLugar(st, x.espacio)}`];
      case 'conversacion': return [`Conversación con ${neg(b.ref)}`, `${b.items.length} ${b.items.length === 1 ? 'mensaje' : 'mensajes'}`];
    }
    return ['', ''];
  }
  function pPapelera(st){
    const lista = st.papelera;
    const quedan = b => Math.max(1, E.DIAS_PAPELERA - Math.floor((Date.now() - b.ts) / 86400000));
    return `${volver()}
      <h1 class="titulo">Papelera</h1>
      <p class="bajada">Lo que borras se queda aquí ${E.DIAS_PAPELERA} días por si te equivocaste. Después se borra solo.</p>
      ${lista.length ? `<button class="btn btn-borde vaciar" type="button" data-vaciar>${ix('basura')} Vaciar papelera (${lista.length})</button>` : ''}
      <div class="lista-g">${lista.length ? lista.map(b => { const [t, sub] = queEs(st, b); return `<div class="borrado"><span class="circ c-gris">${ix(ICONO_BORRADO[b.tipo] || 'basura')}</span>
          <div class="borrado-txt"><b>${U.esc(t)}</b><small>${U.esc(sub || '')}</small>${b.motivo ? `<small>Motivo: ${U.esc(b.motivo)}</small>` : ''}<small>Lo borró ${U.esc({ admin:'Administración', duena:'Marta' }[b.quien] || b.quien || 'alguien')} ${hace(U.iso(new Date(b.ts)))} · se borra solo en ${quedan(b)} ${quedan(b) === 1 ? 'día' : 'días'}</small></div>
          <div class="borrado-acc"><button class="btn btn-borde" type="button" data-restaurar="${b.id}">Recuperar</button><button class="btn btn-texto" type="button" data-para-siempre="${b.id}" style="color:var(--rojo)">Borrar para siempre</button></div></div>`; }).join('')
        : `<div class="todo-bien">${ic('check')} La papelera está vacía.</div>`}</div>`;
  }
  ENLACES.papelera = s => {
    s.querySelectorAll('[data-restaurar]').forEach(b => b.addEventListener('click', () => { E.restaurar(b.dataset.restaurar); toast('Recuperado ✓ Ya está otra vez en su lugar'); }));
    s.querySelectorAll('[data-para-siempre]').forEach(b => b.addEventListener('click', () => { if(confirm('¿Borrar para siempre? Ya no se va a poder recuperar.')){ E.borrarParaSiempre(b.dataset.paraSiempre); toast('Borrado para siempre'); } }));
    const v = s.querySelector('[data-vaciar]');
    if(v) v.addEventListener('click', () => { if(confirm('¿Vaciar la papelera? Todo se borra para siempre y ya no se puede recuperar.')){ E.vaciarPapelera(); toast('Papelera vacía'); } });
  };

  // ---------- RECADOS entre Santiago y Rosa (Marta no los ve) ----------
  // Quién soy lo decide el correo con que entré (aunque Santiago esté "viendo como administración").
  // Santiago "viendo como administración" ve exactamente lo de Rosa, pero solo para ver (no manda ni marca nada a nombre de ella).
  const vistaPrevia = () => !!(yoReal && yoReal.papelera && !veoPapelera() && !esDuena());
  const recadoYo = () => yoReal && yoReal.papelera && !vistaPrevia() ? 'santiago' : 'rosa';
  const recadoOtro = () => recadoYo() === 'santiago' ? 'rosa' : 'santiago';
  const NOMBRE_RECADO = { santiago:'Santiago', rosa:'Rosa' };
  const recadoOtroNombre = () => NOMBRE_RECADO[recadoOtro()];
  const recadosNuevos = st => (st.recados || []).filter(x => x.para === recadoYo() && !x.leido).length;
  // Notas: dos pestañas, con Marta y entre Santiago y Rosa.
  function pestanasNotas(st, actual){
    const nL = st.notas.filter(n => n.de === 'duena' && n.estado === 'pendiente').length, nR = recadosNuevos(st);
    return `<div class="pestanas-g"><button type="button" data-ir="notas" aria-pressed="${actual === 'notas'}">Con Marta${nL ? ` (${nL})` : ''}</button><button type="button" data-ir="recados" aria-pressed="${actual === 'recados'}">Con ${recadoOtroNombre()}${nR ? ` (${nR})` : ''}</button></div>`;
  }
  // Todo lo nuevo (notas de Marta y de Santiago/Rosa) junto, hasta arriba del inicio.
  function avisosArriba(st){
    const r = recadosCard(st), n = notasParaMi(st);
    if(!r && !n) return '';
    const total = recadosNuevos(st) + st.notas.filter(x => x.de === 'duena' && x.estado === 'pendiente').length;
    return `<section class="avisos-top"><h2 class="avisos-tit">${ix('alerta')} Avisos <span>${total}</span></h2>${r}${n}</section>`;
  }
  function recadosCard(st){
    const nuevos = (st.recados || []).filter(x => x.para === recadoYo() && !x.leido);
    if(!nuevos.length) return '';
    return `<button class="recado-card" type="button" data-ir="recados">
      <div class="rcd-top">${ix('chat')}<b>${nuevos.length === 1 ? `Nota nueva de ${recadoOtroNombre()}` : `${nuevos.length} notas nuevas de ${recadoOtroNombre()}`}</b></div>
      ${nuevos.slice(0, 3).map(x => `<p>“${U.esc(x.texto.length > 120 ? x.texto.slice(0, 120) + '…' : x.texto)}”</p>`).join('')}
      <span class="rcd-ver">Ver y contestar ${ic('flecha')}</span></button>`;
  }
  function pRecados(st){
    const yoR = recadoYo(), otro = recadoOtroNombre();
    const lista = (st.recados || []).slice().sort((a, b) => b.ts - a.ts);
    const abiertos = lista.filter(x => !x.hecho), hechos = lista.filter(x => x.hecho);
    const item = x => { const mio = x.de === yoR; return `<div class="recado ${mio ? 'mio' : 'suyo'} ${!mio && !x.leido ? 'nuevo' : ''} ${x.hecho ? 'hecho' : ''}">
        <div class="rd-top"><b>${mio ? `Tú → ${otro}` : `${otro} → tú`}</b><small>${hace(x.fecha)}${x.editado ? ' · editado' : ''}${mio ? (x.leido ? ' · ya lo vio' : ' · todavía no lo ve') : ''}</small></div>
        <p>${U.esc(x.texto)}</p>
        <div class="rd-acc" ${vistaPrevia() ? 'hidden' : ''}><button class="btn btn-borde btn-chico" type="button" data-recado-hecho="${x.id}">${x.hecho ? 'Regresar a pendiente' : `${ic('check')} Ya quedó`}</button>${mio ? `<button class="btn btn-borde btn-chico" type="button" data-recado-editar="${x.id}">Editar</button>` : ''}</div></div>`; };
    return `${volver()}
      <h1 class="titulo">Notas</h1>
      ${pestanasNotas(st, 'recados')}
      <p class="bajada">Lo que se piden o se avisan entre ${yoR === 'santiago' ? 'tú y Rosa' : 'tú y Santiago'}. Marta no las ve.</p>
      ${vistaPrevia() ? `<div class="aviso-ficha">${ix('nota')}<span>Así lo ve Rosa. Para escribirle, regresa a <b>"Yo"</b> arriba.</span></div>` : ''}
      <form id="fRecado" class="recado-nuevo" ${vistaPrevia() ? 'hidden' : ''}><label class="sr" for="rTxt">Nota para ${otro}</label><textarea id="rTxt" rows="3" placeholder="Escríbele a ${otro}…"></textarea>
        <button class="btn btn-main boton-final" type="submit">${ix('chat')} Mandar a ${otro}</button></form>
      <h2 class="seccion-t">Pendientes (${abiertos.length})</h2>
      <div class="lista-g">${abiertos.length ? abiertos.map(item).join('') : `<div class="todo-bien">${ic('check')} No hay notas pendientes.</div>`}</div>
      ${hechos.length ? `<details class="detalle-gastos"><summary>Ya quedaron (${hechos.length})</summary><div class="lista-g" style="margin-top:.6rem">${hechos.map(item).join('')}</div></details>` : ''}`;
  }
  ENLACES.recados = s => {
    if(!vistaPrevia()) setTimeout(() => E.leerRecados(recadoYo()), 1500);   // al abrir la pantalla, los que te mandaron quedan como vistos
    s.querySelector('#fRecado').addEventListener('submit', ev => { ev.preventDefault(); const t = s.querySelector('#rTxt').value.trim(); if(!t) return; E.mandarRecado(recadoYo(), recadoOtro(), t); toast(`Nota mandada a ${recadoOtroNombre()} ✓`); });
    s.querySelectorAll('[data-recado-hecho]').forEach(b => b.addEventListener('click', () => E.marcarRecado(b.dataset.recadoHecho)));
    s.querySelectorAll('[data-recado-editar]').forEach(b => b.addEventListener('click', () => {
      const x = (E.cargar().recados || []).find(r => r.id === b.dataset.recadoEditar);
      if(!x) return;
      dialogo(`<h3>Editar nota</h3><p class="sub">Para ${recadoOtroNombre()}. Le va a salir como "editado".</p>
        <form id="fEdRec"><textarea id="erTxt" rows="4" style="width:100%;font:inherit;padding:.8rem;border-radius:14px;border:1.5px solid var(--line)">${U.esc(x.texto)}</textarea>
        <button class="btn btn-main boton-final" type="submit" style="margin-top:.8rem">Guardar cambios</button></form>`,
        d => d.querySelector('#fEdRec').addEventListener('submit', ev => { ev.preventDefault(); const t = d.querySelector('#erTxt').value.trim(); if(!t) return; E.editarRecado(x.id, recadoYo(), t); cerrarDialogo(); toast('Nota editada ✓'); }));
    }));
  };

  // ---------- CAMBIOS (solo Santiago): todo lo que se hizo en los tres portales, sacado de la bitácora del servidor ----------
  let cambiosCache = null, cambiosFiltro = 'todos';
  const VISTO_CAMBIOS = 'enLineaBV.cambiosVisto';
  function quienCambio(por, nombres){
    const u = nombres[por];
    if(u) return u.yo ? { k:'yo', t:'Tú' } : u.rol === 'duena' ? { k:'marta', t:'Marta' } : { k:'rosa', t:'Rosa' };
    return { k:'sistema', t:'Ajuste directo' };
  }
  // Compara cómo estaba una hoja antes y después de un cambio y lo dice en palabras.
  function describirCambio(col, A, B, st){
    const out = [], idx = l => new Map((Array.isArray(l) ? l : []).filter(x => x && x.id).map(x => [x.id, x]));
    const a = idx(A), b = idx(B);
    const neg = id => { const e = E.espacio(st, id); return e ? (e.inq ? `${e.inq.negocio} (${e.num})` : e.num) : (id === 'comun' ? 'áreas comunes' : id || ''); };
    const corto = t => { t = String(t || ''); return t.length > 90 ? t.slice(0, 90) + '…' : t; };
    const mes = m => m ? U.nombreMes(m).toLowerCase() : '';
    const nuevos = [...b.values()].filter(x => !a.has(x.id)), idos = [...a.values()].filter(x => !b.has(x.id)), cambiados = [...b.values()].filter(x => a.has(x.id) && JSON.stringify(a.get(x.id)) !== JSON.stringify(x));
    const add = (ico, cls, t) => out.push({ ico, cls, t });
    if(col === 'pagos'){
      nuevos.forEach(p => add('dinero', 'v', p.estado === 'pagado' ? `Anotó el pago ${p.folio || ''} de ${neg(p.espacio)}: renta de ${mes(p.periodo)}, ${U.dinero(p.monto)} en ${p.metodo}` : `${neg(p.espacio)} avisó que pagó ${U.dinero(p.monto)} (${mes(p.periodo)})`));
      idos.forEach(p => add('basura', 'r', `Borró el pago ${p.folio || ''} de ${neg(p.espacio)} (${mes(p.periodo)}, ${U.dinero(p.monto)})`));
      cambiados.forEach(p => { const o = a.get(p.id);
        if(o.estado !== p.estado && p.estado === 'pagado') add('check', 'v', `Confirmó el pago de ${neg(p.espacio)} (${U.dinero(p.monto)})`);
        const d = [o.periodo !== p.periodo ? `mes ${mes(o.periodo)} → ${mes(p.periodo)}` : '', o.monto !== p.monto ? `${U.dinero(o.monto)} → ${U.dinero(p.monto)}` : '', o.metodo !== p.metodo ? `${o.metodo} → ${p.metodo}` : ''].filter(Boolean).join(', ');
        if(d) add('dinero', 'a', `Corrigió el pago ${p.folio || ''} de ${neg(p.espacio)}: ${d}${(p.cambios || []).length ? ` · motivo: "${corto(p.cambios[p.cambios.length - 1].motivo)}"` : ''}`); });
    } else if(col === 'gastos'){
      nuevos.forEach(g => add('recibo', 'a', `Anotó un gasto: ${g.concepto || g.categoria} · ${U.dinero(g.monto)}`));
      idos.forEach(g => add('basura', 'r', `Borró el gasto ${g.concepto || g.categoria} (${U.dinero(g.monto)})`));
      cambiados.forEach(g => add('recibo', 'a', `Cambió el gasto ${g.concepto || g.categoria}`));
    } else if(col === 'archivos'){
      nuevos.forEach(x => add('contrato', 'i', `Subió el contrato "${x.nombre}" de ${neg(x.espacio)}`));
      idos.forEach(x => add('basura', 'r', `Borró el archivo "${x.nombre}" de ${neg(x.espacio)}`));
    } else if(col === 'notas'){
      const quienN = n => n.de === 'duena' ? 'Marta' : n.firma === 'santiago' ? 'Santiago' : 'Rosa';
      nuevos.forEach(n => add('nota', 'i', `Nota de ${quienN(n)} para ${n.de === 'duena' ? (n.para === 'santiago' ? 'Santiago' : 'Rosa') : 'Marta'}: "${corto(n.texto)}"`));
      idos.forEach(n => add('basura', 'r', `Borró la nota "${corto(n.texto)}"`));
      cambiados.forEach(n => { const o = a.get(n.id);
        if(o.estado !== n.estado && n.estado === 'hecho') add('check', 'v', `Marcó como hecha la nota "${corto(n.texto)}"`);
        if((n.respuestas || []).length > (o.respuestas || []).length) add('nota', 'i', `Respondió la nota "${corto(n.texto)}": "${corto(n.respuestas[n.respuestas.length - 1].texto)}"`); });
    } else if(col === 'recados'){
      const nom = k => k === 'santiago' ? 'Santiago' : 'Rosa';
      nuevos.forEach(x => add('chat', 'i', `Nota de ${nom(x.de)} para ${nom(x.para)}: "${corto(x.texto)}"`));
      cambiados.forEach(x => { const o = a.get(x.id);
        if(o.texto !== x.texto) add('chat', 'a', `Editó su nota: "${corto(x.texto)}"`);
        if(o.hecho !== x.hecho && x.hecho) add('check', 'v', `Marcó como "ya quedó": "${corto(x.texto)}"`); });
    } else if(col === 'espacios'){
      const NOM = { negocio:'negocio', contacto:'quién renta', tel:'WhatsApp', diaPago:'día de pago', inicio:'inicio de contrato', fin:'fin de contrato', deposito:'depósito', debeDesde:'debe desde', notas:'notas', cobraMarta:'la cobra Marta' };
      const val = (k, v) => v === undefined || v === null || v === '' ? '—' : ['deposito'].includes(k) ? U.dinero(Number(v)) : k === 'debeDesde' ? mes(v) : v === true ? 'sí' : v === false ? 'no' : corto(v);
      cambiados.forEach(e => { const o = a.get(e.id), lugar = e.inq ? `${e.inq.negocio} (${e.num})` : e.num;
        if(o.renta !== e.renta) add('edificio', 'a', `Cambió la renta de ${lugar}: ${U.dinero(o.renta)} → ${U.dinero(e.renta)}`);
        if(!o.inq && e.inq) add('persona', 'v', `Rentó ${e.num} a ${e.inq.negocio}`);
        else if(o.inq && !e.inq) add('persona', 'r', `${o.inq.negocio} dejó ${e.num} (quedó vacío)`);
        else if(o.inq && e.inq){ const d = Object.keys(NOM).filter(k => String(o.inq[k] ?? '') !== String(e.inq[k] ?? '')).map(k => `${NOM[k]}: ${val(k, o.inq[k])} → ${val(k, e.inq[k])}`);
          if(d.length) add('edificio', 'i', `Cambió datos de ${lugar}: ${d.join(' · ')}`); } });
    } else if(col === 'avisos'){
      nuevos.forEach(x => add('megafono', 'i', `Publicó el aviso "${corto(x.titulo)}"`)); idos.forEach(x => add('basura', 'r', `Quitó el aviso "${corto(x.titulo)}"`));
    } else if(col === 'reportes'){
      nuevos.forEach(x => add('herramienta', 'a', `Anotó un arreglo: "${corto(x.titulo)}"`));
      cambiados.forEach(x => { const o = a.get(x.id); if(o.estado !== x.estado) add('herramienta', x.estado === 'resuelto' ? 'v' : 'a', `Arreglo "${corto(x.titulo)}": ${E.ESTADOS_REPORTE[o.estado] || o.estado} → ${E.ESTADOS_REPORTE[x.estado] || x.estado}`); });
      idos.forEach(x => add('basura', 'r', `Borró el arreglo "${corto(x.titulo)}"`));
    } else if(col === 'interesados'){
      nuevos.forEach(x => add('persona', 'i', `Anotó a alguien que quiere rentar: ${x.nombre}`));
      cambiados.forEach(x => { const o = a.get(x.id); if(o.estado !== x.estado) add('persona', 'i', `${x.nombre}: ${E.ESTADOS_INTERESADO[o.estado] || o.estado} → ${E.ESTADOS_INTERESADO[x.estado] || x.estado}`); });
      idos.forEach(x => add('basura', 'r', `Borró a ${x.nombre} de los interesados`));
    } else if(col === 'mensajes'){
      nuevos.filter(m => !/Recibimos su pago/.test(m.texto)).forEach(m => add('chat', 'i', `${m.de === 'admin' ? `Mensaje para ${neg(m.espacio)}` : `Mensaje de ${neg(m.espacio)}`}: "${corto(m.texto)}"`));
    } else if(col === 'paquetes'){
      nuevos.forEach(x => add('caja', 'i', `Llegó un paquete para ${neg(x.espacio)}`));
      cambiados.forEach(x => { const o = a.get(x.id); if(!o.entregado && x.entregado) add('caja', 'v', `Se entregó el paquete de ${neg(x.espacio)}`); });
    }
    return out;
  }
  function armarCambios(d, st){
    const porHoja = {};
    d.filas.forEach(f => (porHoja[f.coleccion] = porHoja[f.coleccion] || []).push(f));
    const lista = [];
    Object.entries(porHoja).forEach(([col, filas]) => filas.forEach((f, i) => {
      let A = null, B = null;
      try { A = f.antes ? JSON.parse(f.antes) : []; B = JSON.parse(i + 1 < filas.length ? filas[i + 1].antes : d.hoy[col]); } catch(_){ return; }
      const q = quienCambio(f.por, d.nombres), ts = new Date(f.fecha).getTime();
      describirCambio(col, A, B, st).forEach(c => lista.push({ ...c, ts, q }));
    }));
    return lista.sort((x, y) => y.ts - x.ts);
  }
  function pCambios(st){
    return `${volver()}
      <h1 class="titulo">Cambios</h1>
      <p class="bajada">Todo lo que se ha hecho en los portales (administración, Marta y el tuyo), del más nuevo al más viejo. Solo lo ves tú.</p>
      <div class="pestanas-g filtros-cambios">${[['todos', 'Todos'], ['rosa', 'Rosa'], ['marta', 'Marta'], ['yo', 'Tú'], ['sistema', 'Ajustes']].map(([k, t]) => `<button type="button" data-fc="${k}" aria-pressed="${cambiosFiltro === k}">${t}</button>`).join('')}</div>
      <div id="listaCambios"><p class="sub">Cargando…</p></div>`;
  }
  function pintarCambios(s){
    const caja = s.querySelector('#listaCambios'); if(!caja || !cambiosCache) return;
    const visto = (() => { try { return Number(localStorage.getItem(VISTO_CAMBIOS)) || 0; } catch(_){ return 0; } })();
    const l = cambiosCache.filter(c => cambiosFiltro === 'todos' || c.q.k === cambiosFiltro);
    if(!l.length){ caja.innerHTML = `<div class="todo-bien">${ic('check')} No hay cambios en los últimos 30 días.</div>`; return; }
    let dia = '', html = '';
    l.forEach(c => {
      const d = new Date(c.ts), f = U.iso(d), et = f === U.hoyIso() ? 'Hoy' : f === U.sumarDias(U.hoyIso(), -1) ? 'Ayer' : cap(d.toLocaleDateString('es-MX', { weekday:'long', day:'numeric', month:'long' }));
      if(et !== dia){ html += `${dia ? '</div>' : ''}<h2 class="seccion-t">${et}</h2><div class="lista-g">`; dia = et; }
      html += `<div class="cambio c-${c.cls} ${c.ts > visto && c.q.k !== 'yo' ? 'nuevo' : ''}"><span class="cb-ico">${ix(c.ico)}</span><div><b>${U.esc(c.t)}</b><small><span class="cb-quien q-${c.q.k}">${c.q.t}</span> · ${d.toLocaleTimeString('es-MX', { hour:'numeric', minute:'2-digit' })}${c.ts > visto && c.q.k !== 'yo' ? ' · <b>nuevo</b>' : ''}</small></div></div>`;
    });
    caja.innerHTML = html + '</div>';
  }
  ENLACES.cambios = s => {
    s.querySelectorAll('[data-fc]').forEach(b => b.addEventListener('click', () => { cambiosFiltro = b.dataset.fc; s.querySelectorAll('[data-fc]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); pintarCambios(s); }));
    if(cambiosCache) pintarCambios(s);
    E.cambios(30).then(d => {   // demo: la bitácora vive en este navegador
      cambiosCache = armarCambios(d, E.cargar());
      if(actual === 'cambios') pintarCambios(s);
      setTimeout(() => { try { localStorage.setItem(VISTO_CAMBIOS, String(Date.now())); } catch(_){} }, 4000);
    }).catch(() => { const c = s.querySelector('#listaCambios'); if(c && !cambiosCache) c.innerHTML = '<p class="sub">No se pudieron traer los cambios. Revisa tu internet.</p>'; });
  };

  // ---------- MI CONTROL (solo Santiago): quién debe, mis pendientes, cambios de los demás, efectivo y recibos ----------
  const VISTO_CONTROL = 'enLineaBV.controlVisto';
  const vistoControl = () => { try { return Number(localStorage.getItem(VISTO_CONTROL)) || 0; } catch(_){ return 0; } };
  // Todo lo que cambiaron otros (corregir/borrar pagos, cambiar datos o rentas), del más nuevo al más viejo.
  function movimientos(st){
    const out = [], neg = id => { const e = E.espacio(st, id); return e ? (e.inq ? `${e.inq.negocio} (${e.num})` : e.num) : id; };
    const fmt = (campo, v) => /renta|depósito/i.test(campo) && v !== '' && !isNaN(v) ? U.dinero(Number(v)) : /debe desde/i.test(campo) && v ? U.nombreMes(v) : v === true ? 'sí' : v === false ? 'no' : v === '' ? '—' : String(v);
    st.pagos.forEach(p => (p.cambios || []).forEach(c => {
      const dif = [c.antes.periodo !== p.periodo ? `mes ${U.nombreMes(c.antes.periodo).toLowerCase()} → ${U.nombreMes(p.periodo).toLowerCase()}` : '', c.antes.monto !== p.monto ? `${U.dinero(c.antes.monto)} → ${U.dinero(p.monto)}` : '', c.antes.metodo !== p.metodo ? `${c.antes.metodo} → ${p.metodo}` : ''].filter(Boolean).join(' · ');
      out.push({ ts:c.ts, por:c.por, cls:'ambar', t:`Corrigió el pago ${p.folio || ''} de ${neg(p.espacio)}`, d:dif || 'cambió el pago', motivo:c.motivo });
    }));
    st.papelera.filter(b => b.tipo === 'pago' || b.tipo === 'gasto').forEach(b => out.push({ ts:b.ts, por:{ admin:'Administración', duena:'Marta' }[b.quien] || b.quien, cls:'rojo',
      t:b.tipo === 'pago' ? `Borró el pago ${b.item.folio || ''} de ${neg(b.item.espacio)}` : `Borró el gasto "${b.item.concepto}"`,
      d:b.tipo === 'pago' ? `${U.nombreMes(b.item.periodo)} · ${U.dinero(b.item.monto)} · ${b.item.metodo}` : U.dinero(b.item.monto), motivo:b.motivo }));
    st.espacios.forEach(e => (e.historial || []).forEach(h => out.push({ ts:h.ts, por:h.por, cls:'indigo', t:`Cambió datos de ${e.inq ? e.inq.negocio + ' (' + e.num + ')' : e.num}`,
      d:h.cambios.map(c => `${c.campo}: ${fmt(c.campo, c.antes)} → ${fmt(c.campo, c.despues)}`).join(' · ') })));
    return out.filter(m => m.ts > Date.now() - 60 * 86400000).sort((a, b) => b.ts - a.ts);
  }
  // Números de recibo que no aparecen (ni en pagos ni en la papelera).
  function foliosFaltantes(st){
    const hay = new Set([...st.pagos.map(p => p.folio), ...st.papelera.filter(b => b.tipo === 'pago').map(b => b.item.folio)].filter(Boolean));
    const out = []; for(let n = 1001; n <= (st.folio || 1000); n++) if(!hay.has('BV-' + n)) out.push('BV-' + n);
    return out;
  }
  const debenTodos = st => ocupados(st).map(e => ({ e, c:E.estadoCuenta(st, e.id) })).filter(x => x.c.totalVencido > 0).sort((a, b) => b.c.diasAtraso - a.c.diasAtraso);
  function controlCard(st){
    const deben = debenTodos(st), tareas = (st.pendientes || []).filter(t => !t.hecho).length;
    const nuevos = movimientos(st).filter(m => m.ts > vistoControl() && m.por !== 'Santiago').length;
    const faltan = foliosFaltantes(st).length;
    const fila = (ico, txt, alerta) => `<li class="${alerta ? 'cc-alerta' : ''}">${ix(ico)}<span>${txt}</span></li>`;
    return `<button class="control-card" type="button" data-ir="control">
      <div class="cc-top"><b>Mi control</b><span>Solo lo ves tú ${ic('flecha')}</span></div>
      <ul>${fila('alerta', deben.length ? `<b>${deben.length}</b> deben · ${U.dinero(deben.reduce((t, x) => t + x.c.totalVencido, 0))}` : 'Nadie debe', deben.length)}
        ${fila('nota', tareas ? `<b>${tareas}</b> ${tareas === 1 ? 'pendiente tuyo' : 'pendientes tuyos'}` : 'Sin pendientes', false)}
        ${fila('chat', nuevos ? `<b>${nuevos}</b> ${nuevos === 1 ? 'cambio nuevo' : 'cambios nuevos'} de los demás` : 'Sin cambios nuevos', nuevos)}
        ${faltan ? fila('recibo', `<b>${faltan}</b> ${faltan === 1 ? 'recibo no aparece' : 'recibos no aparecen'}`, true) : ''}</ul>
    </button>`;
  }
  function pControl(st){
    const mes = U.mesActual(), deben = debenTodos(st), visto = vistoControl();
    const pronto = ocupados(st).map(e => ({ e, c:E.estadoCuenta(st, e.id) })).filter(x => x.c.estado === 'pendiente');
    const msg = `Hola Rosa. Para cobrar:\n${deben.map(({ e, c }) => `• ${e.inq.negocio} (${e.num}): ${c.vencidos.length} ${c.vencidos.length === 1 ? 'renta' : 'rentas'}, ${U.dinero(c.totalVencido)} (${c.vencidos.map(a => `${U.nombreMes(a.mes).toLowerCase().replace(/ de \d+$/, '')}, desde el ${U.fechaCorta(a.vence)}`).join('; ')})`).join('\n')}\n¿Me avisas cuando paguen? Gracias.`;
    const tareas = st.pendientes || [], abiertas = tareas.filter(t => !t.hecho), hechas = tareas.filter(t => t.hecho);
    const movs = movimientos(st);
    const faltan = foliosFaltantes(st);
    return `${volver()}
      <h1 class="titulo">Mi control</h1>
      <p class="bajada">Solo lo ves tú. Rosa y Marta no tienen esta pantalla.</p>
      <button class="btn btn-borde boton-final" type="button" data-ir="recados" style="margin-bottom:.4rem">${ix('chat')} Notas con Rosa${recadosNuevos(st) ? ` · <b>${recadosNuevos(st)} nuevas</b>` : ''}</button>

      <h2 class="seccion-t">Falta que paguen</h2>
      ${deben.length ? `<div class="lista-g">${deben.map(({ e, c }) => `<div class="deudor" data-ficha="${e.id}">
          <div class="dd-top"><b>${U.esc(e.inq.negocio)}</b><span>${U.dinero(c.totalVencido)}</span></div>
          <small>${e.num} · paga el día ${e.inq.diaPago} de cada mes · debe <b>${c.vencidos.length} ${c.vencidos.length === 1 ? 'renta' : 'rentas'}</b>${e.inq.cobraMarta ? ' · la cobra Marta' : ''}</small>
          <ul>${c.vencidos.map(a => `<li><span>${cap(U.nombreMes(a.mes).toLowerCase())}</span><span>se tenía que pagar el ${U.fechaCorta(a.vence)} · ${U.diasEntre(a.vence, U.hoyIso())} días</span><b>${U.dinero(a.monto)}</b></li>`).join('')}</ul>
        </div>`).join('')}</div>
        <a class="btn btn-wa boton-final" style="margin-top:.8rem" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(msg)}">${ix('wa')} Mandarle la lista a Rosa</a>` : `<div class="todo-bien">${ic('check')} Nadie debe.</div>`}
      ${pronto.length ? `<p class="sub" style="margin-top:.6rem">Además, ${pronto.length} todavía están a tiempo este mes (${U.dinero(pronto.reduce((t, x) => t + x.c.total, 0))}).</p>` : ''}

      <h2 class="seccion-t">Mis pendientes</h2>
      <form id="fTarea" class="tarea-nueva"><input id="tTxt" placeholder="Escribe algo que no se te deba olvidar" autocomplete="off"><button class="btn btn-main" type="submit">${ic('mas')} Agregar</button></form>
      <div class="lista-g">${abiertas.length ? abiertas.map(t => `<div class="tarea"><button class="t-check" type="button" data-tarea="${t.id}" aria-label="Marcar como hecho"></button><div><b>${U.esc(t.texto)}</b><small>${U.fechaCorta(t.fecha)}</small></div><button class="btn-borrar" type="button" data-borrar-tarea="${t.id}" aria-label="Borrar">${ix('basura')}</button></div>`).join('') : `<p class="sub">No tienes pendientes. También me los puedes dictar a mí y yo los agrego aquí.</p>`}</div>
      ${hechas.length ? `<details class="detalle-gastos"><summary>Ya hechos (${hechas.length})</summary><div class="lista-g" style="margin-top:.6rem">${hechas.map(t => `<div class="tarea hecha"><button class="t-check on" type="button" data-tarea="${t.id}" aria-label="Regresar a pendiente">${ic('check')}</button><div><b>${U.esc(t.texto)}</b><small>Hecho el ${U.fechaCorta(t.hechoEl || t.fecha)}</small></div><button class="btn-borrar" type="button" data-borrar-tarea="${t.id}" aria-label="Borrar">${ix('basura')}</button></div>`).join('')}</div></details>` : ''}

      <button class="btn btn-borde boton-final" type="button" data-ir="cambios" style="margin-top:1.4rem">${ic('reloj')} Ver todo lo que se ha hecho en los portales</button>

      <h2 class="seccion-t">Recibos</h2>
      ${faltan.length ? `<div class="aviso-ficha">${ix('recibo')}<span>No aparecen estos números de recibo: <b>${faltan.join(', ')}</b>. Puede ser un pago que se borró hace más de 30 días. Pregúntale a Rosa.</span></div>` : `<div class="todo-bien">${ic('check')} Todos los recibos del BV-1001 al BV-${st.folio} están (ninguno falta).</div>`}`;
  }
  ENLACES.control = s => {
    try { localStorage.setItem(VISTO_CONTROL, String(Date.now())); } catch(_){}
    s.querySelector('#fTarea').addEventListener('submit', ev => { ev.preventDefault(); const t = s.querySelector('#tTxt').value.trim(); if(t){ E.crearPendiente(t); toast('Agregado ✓'); } });
    s.querySelectorAll('[data-tarea]').forEach(b => b.addEventListener('click', () => E.marcarPendiente(b.dataset.tarea)));
    s.querySelectorAll('[data-borrar-tarea]').forEach(b => b.addEventListener('click', () => { if(confirm('¿Borrar este pendiente?')) E.borrarPendiente(b.dataset.borrarTarea); }));
    s.querySelectorAll('[data-ficha]').forEach(c => c.addEventListener('click', () => ficha(c.dataset.ficha)));
  };

  // ---------- ARREGLOS PENDIENTES ----------
  function pArreglos(st){
    if(esDuena()) return pAvisosDuena(st);
    const pend = st.reportes.filter(r => r.estado !== 'resuelto'), listos = st.reportes.filter(r => r.estado === 'resuelto');
    const ver = filtros.arreglos === 'pendientes' ? pend : listos;
    return `${volver()}
      <h1 class="titulo">Arreglos pendientes</h1>
      <p class="bajada">Lo que reportan los inquilinos y lo que anotas tú.</p>
      <button class="btn btn-main boton-final" type="button" data-nuevo style="margin:0 0 1rem">${ic('mas')} Anotar algo que hay que arreglar</button>
      <div class="pestanas-g"><button type="button" data-f="pendientes" aria-pressed="${filtros.arreglos === 'pendientes'}">Por arreglar (${pend.length})</button><button type="button" data-f="listos" aria-pressed="${filtros.arreglos === 'listos'}">Ya arreglados (${listos.length})</button></div>
      <div class="lista-g">${ver.length ? ver.map(r => {
        const esp = E.espacio(st, r.espacio);
        const t = r.estado === 'pendiente' ? { cls:'rojo', ico:'alerta', txt:'Sin atender' } : r.estado === 'en_proceso' ? { cls:'ambar', ico:'reloj', txt:'Ya se está arreglando' } : { cls:'verde', ico:'check', txt:'Arreglado el ' + U.fechaCorta(r.resuelto || r.fecha) };
        return `<div class="persona"><span class="icono-est c-${t.cls}">${ic(t.ico)}</span>
          <div class="nom">${U.esc(r.titulo)}<small>${nombreLugar(st, r.espacio)}${esp && esp.inq ? ' · ' + U.esc(esp.inq.negocio) : ''} · ${hace(r.fecha)} · ${r.origen === 'inquilino' ? 'lo reportó el inquilino' : 'lo anotó administración'}</small></div>
          <div class="que"><b>${t.txt}</b>${r.detalle ? ' · ' + U.esc(r.detalle) : ''}</div>
          ${r.estado !== 'resuelto' ? `<div class="acc">${r.estado === 'pendiente' ? `<button class="btn btn-borde" type="button" data-est="${r.id}" data-v="en_proceso">${ic('reloj')} Ya se está arreglando</button>` : ''}<button class="btn btn-verde" type="button" data-est="${r.id}" data-v="resuelto">${ic('check')} Ya quedó</button></div>` : ''}
          <div class="acc" style="margin-top:0;justify-content:flex-end"><button class="btn btn-texto" type="button" data-papelera="reporte:${r.id}" style="color:var(--ink-faint)">${ix('basura')} Borrar</button></div></div>`;
      }).join('') : `<div class="todo-bien">${ic('check')} ${filtros.arreglos === 'pendientes' ? 'No hay nada por arreglar.' : 'Todavía no hay arreglos terminados.'}</div>`}</div>`;
  }
  ENLACES.arreglos = (s, st) => {
    if(esDuena()) return;
    s.querySelectorAll('[data-f]').forEach(b => b.addEventListener('click', () => { filtros.arreglos = b.dataset.f; pintar(); }));
    s.querySelectorAll('[data-est]').forEach(b => b.addEventListener('click', () => { E.estadoReporte(b.dataset.est, b.dataset.v); toast(b.dataset.v === 'resuelto' ? '¡Listo, arreglado! ✓' : 'Anotado: ya se está arreglando'); }));
    s.querySelector('[data-nuevo]').addEventListener('click', () => {
      dialogo(`<h3>¿Qué hay que arreglar?</h3><p class="sub">Para que no se olvide.</p>
        <form id="fRep" novalidate><div class="campos">
          <div class="campo ancho"><label for="rTit">¿Qué pasa?</label><input id="rTit" placeholder="Ej. Se fundió el foco del pasillo"></div>
          <div class="campo ancho"><label for="rEsp">¿Dónde?</label><select id="rEsp"><option value="comun">Áreas comunes (pasillos, escaleras, baños)</option>${st.espacios.map(e => `<option value="${e.id}">${e.num}${e.inq ? ' · ' + U.esc(e.inq.negocio) : ''}</option>`).join('')}</select></div>
          <div class="campo ancho"><label for="rDet">Más detalles (opcional)</label><textarea id="rDet"></textarea></div>
        </div><p class="error" id="rErr" hidden>Escribe qué pasa.</p>
        <button class="btn btn-main boton-final" type="submit">Guardar</button></form>`,
        b => b.querySelector('#fRep').addEventListener('submit', ev => {
          ev.preventDefault();
          const titulo = b.querySelector('#rTit').value.trim();
          if(!titulo){ b.querySelector('#rErr').hidden = false; return; }
          E.crearReporte({ titulo, espacio:b.querySelector('#rEsp').value, detalle:b.querySelector('#rDet').value.trim(), origen:'admin' });
          cerrarDialogo(); filtros.arreglos = 'pendientes'; toast('Anotado ✓');
        }));
    });
  };

  // ---------- GENTE QUE QUIERE RENTAR ----------
  const ESTADOS_INT = [['nuevo', 'Nuevo'], ['contactado', 'Ya le escribí'], ['visita', 'Va a venir a ver'], ['rento', 'Rentó'], ['descartado', 'Ya no le interesó']];
  function pInteresados(st){
    if(esDuena()) return pAvisosDuena(st);
    const activos = st.interesados.filter(i => !['rento', 'descartado'].includes(i.estado));
    const ver = filtros.interesados === 'activos' ? activos : st.interesados;
    return `${volver()}
      <h1 class="titulo">Gente que quiere rentar</h1>
      <p class="bajada">Personas que preguntaron por un local u oficina. Anota cómo va cada una.</p>
      <button class="btn btn-main boton-final" type="button" data-nuevo style="margin:0 0 1rem">${ic('mas')} Anotar a alguien que preguntó</button>
      <div class="pestanas-g"><button type="button" data-f="activos" aria-pressed="${filtros.interesados === 'activos'}">En seguimiento (${activos.length})</button><button type="button" data-f="todos" aria-pressed="${filtros.interesados === 'todos'}">Todos (${st.interesados.length})</button></div>
      <div class="lista-g">${ver.length ? ver.map(i => {
        const esp = E.espacio(st, i.espacio);
        const txt = `Hola ${i.nombre}, le escribimos del ${E.EDIFICIO.nombre} sobre ${esp ? 'la ' + esp.num.toLowerCase() : 'los espacios en renta'}. ${esp ? `La renta es de ${U.dinero(esp.renta)} al mes. ` : ''}¿Le gustaría venir a verla?`;
        return `<div class="persona"><span class="icono-est c-${i.estado === 'nuevo' ? 'indigo' : i.estado === 'rento' ? 'verde' : i.estado === 'descartado' ? 'gris' : 'ambar'}">${ic('persona')}</span>
          <div class="nom">${U.esc(i.nombre)}<small>Le interesa ${nombreLugar(st, i.espacio)} · llegó por ${U.esc(i.origen || 'otro')} · ${hace(i.fecha)}</small></div>
          <div class="que">${i.mensaje ? `"${U.esc(i.mensaje)}"` : ''}</div>
          ${(i.historial || []).length ? `<div class="hist-int">${i.historial.slice(-3).map(h => `<span>${(ESTADOS_INT.find(([k]) => k === h.estado) || [, h.estado])[1]} · ${hace(h.fecha)}</span>`).join('')}</div>` : ''}
          <div class="acc"><a class="btn btn-wa" target="_blank" rel="noopener" href="${waLink(i.tel, txt)}">${ix('wa')} Escribirle</a></div>
          <div class="acc" style="margin-top:0"><div class="pestanas-g" style="margin:0">${ESTADOS_INT.map(([k, v]) => `<button type="button" data-int="${i.id}" data-v="${k}" aria-pressed="${i.estado === k}" style="min-height:2.6rem;font-size:.92rem">${v}</button>`).join('')}</div></div>
          <div class="acc" style="margin-top:0;justify-content:flex-end"><button class="btn btn-texto" type="button" data-papelera="interesado:${i.id}" style="color:var(--ink-faint)">${ix('basura')} Borrar</button></div></div>`;
      }).join('') : '<div class="todo-bien">No hay nadie en seguimiento.</div>'}</div>`;
  }
  ENLACES.interesados = (s, st) => {
    if(esDuena()) return;
    s.querySelectorAll('[data-f]').forEach(b => b.addEventListener('click', () => { filtros.interesados = b.dataset.f; pintar(); }));
    s.querySelectorAll('[data-int]').forEach(b => b.addEventListener('click', () => { E.estadoInteresado(b.dataset.int, b.dataset.v); toast('Anotado ✓'); }));
    s.querySelector('[data-nuevo]').addEventListener('click', () => {
      dialogo(`<h3>¿Quién preguntó?</h3><p class="sub">Alguien que llamó, vino a recepción o escribió por Marketplace.</p>
        <form id="fInt" novalidate><div class="campos">
          <div class="campo"><label for="iNom">Nombre</label><input id="iNom"></div>
          <div class="campo"><label for="iTel">WhatsApp</label><input id="iTel" type="tel" inputmode="numeric"></div>
          <div class="campo"><label for="iEsp">¿Qué le interesa?</label><select id="iEsp"><option value="cualquiera">Cualquier espacio</option>${st.espacios.filter(e => !e.inq).map(e => `<option value="${e.id}">${e.num}</option>`).join('')}</select></div>
          <div class="campo"><label for="iOri">¿Cómo se enteró?</label><select id="iOri"><option>recepción</option><option>página web</option><option>letrero QR</option><option>Marketplace</option><option>recomendación</option></select></div>
          <div class="campo ancho"><label for="iMsg">Notas</label><textarea id="iMsg" placeholder="¿Qué busca? ¿Para qué negocio?"></textarea></div>
        </div><p class="error" id="iErr" hidden>Escribe el nombre y el WhatsApp.</p>
        <button class="btn btn-main boton-final" type="submit">Guardar</button></form>`,
        b => b.querySelector('#fInt').addEventListener('submit', ev => {
          ev.preventDefault();
          const nombre = b.querySelector('#iNom').value.trim(), tel = b.querySelector('#iTel').value.replace(/\D/g, '').slice(-10);
          if(!nombre || tel.length < 10){ b.querySelector('#iErr').hidden = false; return; }
          E.crearInteresado({ nombre, tel, espacio:b.querySelector('#iEsp').value, origen:b.querySelector('#iOri').value, mensaje:b.querySelector('#iMsg').value.trim() });
          cerrarDialogo(); toast('Anotado ✓');
        }));
    });
  };

  // ---------- CONTRATOS ----------
  function pContratos(st){
    if(esDuena()) return pAvisosDuena(st);
    const lista = ocupados(st).sort((a, b) => a.inq.fin.localeCompare(b.inq.fin));
    return `${volver()}
      <h1 class="titulo">Contratos</h1>
      <p class="bajada">Primero salen los que se acaban antes.</p>
      <div class="lista-g">${lista.map(e => {
        const d = diasContrato(e);
        const t = !e.inq.fin ? { cls:'ambar', ico:'contrato', txt:e.inq.sinRenta ? 'No tiene contrato' : 'Falta anotar el contrato' } : d < 0 ? { cls:'rojo', ico:'alerta', txt:`Se venció hace ${-d} días` } : d <= 60 ? { cls:'ambar', ico:'reloj', txt:`Se acaba en ${d} días` } : { cls:'verde', ico:'check', txt:'Vigente' };
        const nueva = Math.round(e.renta * 1.05 / 50) * 50;
        return `<div class="persona"><span class="icono-est c-${t.cls}">${ic(t.ico)}</span>
          <div class="nom">${U.esc(e.inq.negocio)}<small>${e.num} · renta ${U.dinero(e.renta)}</small></div>
          <div class="que"><b>${t.txt}</b>${e.inq.fin ? ` · vence el ${U.fecha(e.inq.fin)}` : ''}</div>
          <div class="acc"><button class="btn btn-borde btn-chico" type="button" data-archivos="${e.id}">${ix('clip')} ${(n => n ? `Contrato (${n} ${n === 1 ? 'archivo' : 'archivos'})` : 'Subir contrato')(E.archivosDe(st, e.id).length)}</button></div>
          ${d <= 60 ? `<div class="acc"><a class="btn btn-wa" target="_blank" rel="noopener" href="${waLink(e.inq.tel, `Hola ${e.inq.contacto}, le escribimos de la administración del ${E.EDIFICIO.nombre}. Su contrato de ${e.num} vence el ${U.fecha(e.inq.fin)}. ¿Le interesa renovarlo? Con gusto lo platicamos.`)}">${ix('wa')} Preguntarle si renueva</a><button class="btn btn-verde" type="button" data-renovar="${e.id}" data-nueva="${nueva}">${ic('contrato')} Renovar 1 año</button></div>` : ''}</div>`;
      }).join('')}</div>`;
  }
  // Archivos del contrato de un espacio: ver, subir (PDF o foto) y borrar.
  const pesoTxt = b => b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
  function archivosContrato(id){
    const st = E.cargar(), e = E.espacio(st, id), lista = E.archivosDe(st, id);
    dialogo(`<h3>Contrato</h3><p class="sub">${U.esc(e.inq.negocio)} · ${e.num}</p>
      ${lista.length ? `<div class="archivos">${lista.map(a => `<div class="archivo">
        <span class="arch-ico">${ix(a.tipo.startsWith('image/') ? 'foto' : 'clip')}</span>
        <div><b>${U.esc(a.nombre)}</b><small>Subido el ${U.fecha(a.fecha)} · ${pesoTxt(a.tam)}</small></div>
        <span class="dos-btn"><button class="btn btn-borde btn-chico" type="button" data-ver="${a.id}">Ver</button><button class="btn-borrar" type="button" data-quitar="${a.id}" title="Borrar" aria-label="Borrar">${ix('basura')}</button></span>
      </div>`).join('')}</div>` : '<p class="sub">Todavía no hay archivos. Sube el contrato firmado en PDF o tómale fotos.</p>'}
      <label class="btn btn-verde boton-final subir-arch">${ix('clip')} Subir contrato (PDF o foto)
        <input type="file" accept="application/pdf,image/*" multiple hidden></label>
      <p class="sub" style="margin-top:.6rem">Se guarda en internet: lo pueden abrir desde cualquier celular o compu de la administración. Hasta 20 MB por archivo.</p>`,
      body => {
        body.querySelector('input[type=file]').addEventListener('change', async ev => {
          const files = [...ev.target.files];
          if(!files.length) return;
          try { for(const f of files) await E.subirArchivo(id, f); toast(files.length === 1 ? 'Contrato guardado ✓' : `${files.length} archivos guardados ✓`); }
          catch(err){ toast(err.message === 'muy grande' ? 'El archivo pesa más de 20 MB' : err.message === 'tipo' ? 'Solo se pueden subir PDF o fotos' : 'No se pudo subir. Revisa tu internet.'); }
          archivosContrato(id);
        });
        body.querySelectorAll('[data-ver]').forEach(b => b.addEventListener('click', async () => {
          let blob = null;
          try { blob = await E.leerArchivo(b.dataset.ver); } catch(_){}
          if(!blob){ toast('No se pudo abrir el archivo. Revisa tu internet.'); return; }
          const url = URL.createObjectURL(blob), a = lista.find(x => x.id === b.dataset.ver);
          dialogo(`<h3>${U.esc(a.nombre)}</h3>
            ${a.tipo.startsWith('image/') ? `<img class="arch-vista" src="${url}" alt="Contrato">` : `<iframe class="arch-vista arch-pdf" src="${url}" title="Contrato"></iframe>`}
            <div class="dlg-acc"><a class="btn btn-borde" href="${url}" target="_blank" rel="noopener" download="${U.esc(a.nombre)}">Abrir o descargar</a><button class="btn btn-borde" type="button" data-regresar>Regresar</button></div>`,
            vb => vb.querySelector('[data-regresar]').addEventListener('click', () => { URL.revokeObjectURL(url); archivosContrato(id); }));
        }));
        body.querySelectorAll('[data-quitar]').forEach(b => b.addEventListener('click', async () => {
          if(!confirm('¿Borrar este archivo del contrato? No se puede recuperar.')) return;
          try { await E.borrarArchivo(b.dataset.quitar); toast('Archivo borrado'); } catch(_){ toast('No se pudo borrar. Revisa tu internet.'); }
          archivosContrato(id);
        }));
      });
  }
  ENLACES.contratos = s => esDuena() ? null : (s.querySelectorAll('[data-archivos]').forEach(b => b.addEventListener('click', () => archivosContrato(b.dataset.archivos))), s.querySelectorAll('[data-renovar]').forEach(b => b.addEventListener('click', () => {
    const e = E.espacio(E.cargar(), b.dataset.renovar), nueva = Number(b.dataset.nueva);
    const nuevoFin = U.sumarDias(e.inq.fin, 365);
    dialogo(`<h3>Renovar contrato</h3><p class="sub">${U.esc(e.inq.negocio)} · ${e.num}</p>
      <p>El contrato quedará hasta el <b>${U.fecha(nuevoFin)}</b>.</p>
      <div class="campo"><label for="rRenta">Renta nueva al mes (hoy paga ${U.dinero(e.renta)}; con 5% más sería ${U.dinero(nueva)})</label><input class="monto-g pesos" id="rRenta" type="text" inputmode="numeric" autocomplete="off" value="${U.miles(nueva)}"></div>
      <div class="opciones-g" style="margin-top:.8rem"><button type="button" data-igual>Dejar la misma renta</button></div>
      <button class="btn btn-verde boton-final" type="button" data-ok>${ic('check')} Renovar</button>`,
      body => {
        body.querySelector('[data-igual]').addEventListener('click', () => { body.querySelector('#rRenta').value = e.renta; });
        body.querySelector('[data-ok]').addEventListener('click', () => {
          E.guardarRenta(e.id, U.numero(body.querySelector('#rRenta').value) || e.renta);
          E.guardarInquilino(e.id, { fin:nuevoFin });
          cerrarDialogo(); toast(`Contrato renovado hasta ${U.fecha(nuevoFin)} ✓`);
        });
      });
  })));


  // =================== VERSIÓN DE LA DUEÑA ===================
  const nombreDe = id => (E.DESTINOS.find(d => d.id === id) || { nombre:id === 'duena' ? 'Marta' : id === 'admin' ? 'Administración' : id }).nombre;
  const COLOR_PERSONA = { rosa:'#8268A6', santiago:'#5966B3' };

  // Círculo que se llena con lo cobrado del mes.
  function dona(valor, total, sub = 'cobrado'){
    const r = 52, C = 2 * Math.PI * r, pct = total ? Math.min(1, valor / total) : 0;
    return `<svg class="dona" viewBox="0 0 130 130" aria-hidden="true">
      <circle cx="65" cy="65" r="${r}" fill="none" stroke="#ECE5D8" stroke-width="16"/>
      <circle cx="65" cy="65" r="${r}" fill="none" stroke="#2f8a6b" stroke-width="16" stroke-linecap="round" stroke-dasharray="${(C * pct).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 65 65)"/>
      <text x="65" y="62" text-anchor="middle" class="dona-pct">${Math.round(pct * 100)}%</text>
      <text x="65" y="82" text-anchor="middle" class="dona-sub">${sub}</text></svg>`;
  }
  const waPersona = d => d.wa ? `https://wa.me/52${d.wa}?text=${encodeURIComponent('Hola ' + d.nombre + ', ')}` : '';

  // "¿Cuánto puedes ganar?": lo que se cobra hoy contra lo máximo si todo lo que tiene precio estuviera rentado, y por qué no se llega.
  function maximoCard(st){
    const pagan = ocupados(st).filter(e => e.renta && !e.inq.sinRenta);
    const hoy = pagan.reduce((s, e) => s + e.renta, 0);
    const vacios = st.espacios.filter(e => !e.inq && e.renta);
    const faltan = vacios.reduce((s, e) => s + e.renta, 0);
    const sinCobro = ocupados(st).filter(e => e.inq.sinRenta);
    const faltaRenta = ocupados(st).filter(e => !e.renta && !e.inq.sinRenta);   // sí pagan, pero no sabemos cuánto
    const sinDatos = st.espacios.filter(e => !e.inq && !e.renta);
    const max = hoy + faltan, pct = max ? Math.round(hoy / max * 100) : 100;
    const nombres = l => l.map(e => e.num.replace('Oficina ', '')).join(', ').replace(/, ([^,]*)$/, ' y $1');
    const cuantos = (l, uno, varios) => `${l.length} ${l.length === 1 ? uno : varios}`;
    const razones = [
      vacios.length && `<li><span class="mx-ico c-gris">${ic('edificio')}</span><div><b>${cuantos(vacios, 'espacio vacío', 'espacios vacíos')}</b>
        <small>${vacios.map(e => `<span class="nw">${e.num} · ${U.dinero(e.renta)}</span>`).join('<br>')}</small></div><span class="mx-m">−${U.dinero(faltan)}</span></li>`,
    ].filter(Boolean).join('');
    return `<div class="max-card">
      <h2>¿Cuánto puedes ganar?</h2>
      <div class="mx-dos">
        <div><small>Hoy se cobra al mes</small><b class="verde-t">${U.dinero(hoy)}</b><span>${pagan.length} pagan renta</span></div>
        <div><small>Si todo estuviera rentado</small><b>${U.dinero(max)}</b><span>al mes</span></div>
      </div>
      <div class="mx-barra" role="img" aria-label="Se cobra el ${pct}% de lo máximo"><i style="width:${pct}%"></i></div>
      <p class="mx-frase">Se cobra el <b>${pct}%</b> de lo máximo.${faltan ? ` Faltan <b>${U.dinero(faltan)}</b> al mes (${U.dinero(faltan * 12)} al año).` : ''}</p>
      ${razones ? `<h3>¿Por qué no llegas al máximo?</h3><ul class="mx-lista">${razones}</ul>` : ''}
      <p class="mx-pie">Es la renta, antes de gastos (luz, limpieza, sueldos…).</p>
    </div>`;
  }
  function pInicioDuena(st){
    const h = new Date().getHours();
    const saludo = h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
    const mes = U.mesActual(), g = agrupar(st);
    const cobrado = cobradoMes(st, mes), esp = esperado(st);
    const queda = cobrado - sumaGastos(st, mes);
    const nCont = ocupados(st).filter(e => diasContrato(e) <= 60).length;
    const nInt = st.interesados.filter(i => i.estado === 'nuevo').length;
    const arreglos = st.reportes.filter(r => r.estado !== 'resuelto').length;
    const maxDeuda = Math.max(...g.atrasado.map(x => x.c.totalVencido), 1);
    const totalDeben = g.atrasado.reduce((s, x) => s + x.c.totalVencido, 0);
    return `
      <h1 class="saludo">${saludo}, ${yo.nombre} 👋</h1>
      <p class="fecha-hoy">${cap(new Date().toLocaleDateString('es-MX', { weekday:'long', day:'numeric', month:'long' }))}</p>
      ${(t => t ? `<section class="avisos-top"><h2 class="avisos-tit">${ix('alerta')} Avisos</h2>${t}</section>` : '')(notasParaMarta(st))}

      <div class="mes-card mes-dona">
        ${dona(cobrado, esp)}
        <div class="mes-datos">
          <span class="etq">Ingresos de ${mesNombre(mes)}</span>
          <b class="grande verde-t">${U.dinero(cobrado)}</b>
          <span class="etq">de ${U.dinero(esp)} de renta</span>
        </div>
        <p class="mes-como">${ic('check')} Cada vez que Rosa o Santiago anotan un pago, aquí se suma solo.</p>
      </div>


      ${g.atrasado.length ? `<div class="debe-card">
        <div class="debe-top"><span class="dib-grande">${ic('alerta')}</span><div><h2>¿Quién te debe?</h2><small>Entre todos: <b>${U.dinero(totalDeben)}</b></small></div></div>
        <div class="barras-deuda">${g.atrasado.map(({ e, c }) => `
          <div class="deuda">
            <div class="d-top"><b>${U.esc(e.inq.negocio)}</b><span>${U.dinero(c.totalVencido)}</span></div>
            <div class="d-barra"><i style="width:${Math.max(8, c.totalVencido / maxDeuda * 100)}%"></i></div>
            <div class="d-pie"><span class="dias">${ic('reloj')} ${c.diasAtraso} ${c.diasAtraso === 1 ? 'día' : 'días'}</span><span>${e.num}</span>
              <button class="btn-avisar" type="button" data-nota-para="rosa" data-nota-tema="Cobrar una renta" data-nota-esp="${e.id}" data-nota-txt="Cóbrale a ${U.esc(e.inq.negocio)} (${e.num}), debe ${U.dinero(c.totalVencido)}.">${ix('nota')} Avisarle a Rosa</button></div>
          </div>`).join('')}</div>
      </div>` : `<div class="todo-bien grande-bien">${ic('check')} Nadie te debe. ¡Todo al corriente!</div>`}

      <button class="ganancia-card" type="button" data-ir="gastos">
        <span class="dib-grande" style="background:var(--indigo-soft);color:var(--indigo)">${ix('grafica')}</span>
        <span class="gc-txt"><small>¿Cómo va el negocio?</small><b>Ganancias y gráficas</b><span class="gc-ver">Ver ${ic('flecha')}</span></span>
      </button>
      ${avisosDuena(st, 4)}
      <p class="pie-demo"><button type="button" data-actualizar>🔄 Buscar actualizaciones</button><br><button type="button" data-bienvenida>Ver la bienvenida otra vez</button><br>${yoReal && yoReal.verComo ? '' : '<button type="button" data-salir>Cerrar sesión</button>'}</p>`;
  }
  // Botones grandes para mandar nota (con WhatsApp de quien lo tenga).
  function botonesNota(){
    return `<div class="notas-botones">${E.DESTINOS.map(d => `<div class="nota-btn${d.wa ? ' con-wa' : ''}" style="--c:${COLOR_PERSONA[d.id]}">
      <button type="button" class="nota-main" data-nota-para="${d.id}"><span class="avatar-n">${d.nombre[0]}</span><span><b>Nota a ${d.nombre}</b><small>Pídele algo o avísale</small></span></button>
      ${d.wa ? `<a class="nota-wa" href="${waPersona(d)}" target="_blank" rel="noopener">${ix('wa')} WhatsApp</a>` : ''}</div>`).join('')}</div>`;
  }
  ENLACES.inicio = (orig => (s, st) => {
    if(!esDuena()) return orig(s, st);
    const bv = s.querySelector('[data-bienvenida]');
    if(bv) bv.addEventListener('click', bienvenida);
    const sl = s.querySelector('[data-salir]');
    if(sl) sl.addEventListener('click', () => $('#salir').click());
  })(ENLACES.inicio);

  function filaDuena(st, e, c){
    const t = estadoTexto(e, c);
    let dato = t.corto, sub = '', acc = '';
    if(c.estado === 'atrasado'){ dato = U.dinero(c.totalVencido); sub = `${c.diasAtraso} días de retraso`;
      acc = `<button class="btn btn-borde" type="button" data-nota-para="rosa" data-nota-tema="Cobrar una renta" data-nota-esp="${e.id}" data-nota-txt="Cóbrale a ${U.esc(e.inq.negocio)} (${e.num}), debe ${U.dinero(c.totalVencido)}.">${ix('nota')} Avisarle a Rosa</button>`; }
    else if(c.estado === 'por_confirmar'){ dato = U.dinero(c.porConfirmar.monto); sub = 'Avisó que ya pagó. Rosa lo está revisando.'; }
    else if(c.estado === 'pendiente'){ dato = cuandoPaga(c); sub = `${U.fechaCorta(c.adeudos[0].vence)} · ${U.dinero(c.total)}`; }
    else if(c.estado === 'corriente'){ const p = pagoDelMes(st, e); dato = U.dinero(p ? p.monto : e.renta); sub = p ? `Pagó el ${U.fechaCorta(p.fecha)}` : ''; }
    else { dato = U.dinero(e.renta); sub = 'al mes'; }
    return `<div class="fila fila-duena ${c.estado}" data-ficha="${e.id}">
      <span class="f-ico c-${t.cls}">${ic(t.ico)}</span>
      <div class="f-quien"><b>${e.inq ? U.esc(e.inq.negocio) : e.num}</b><small>${e.inq ? e.num : e.piso}</small></div>
      <div class="f-dato"><b>${dato}</b><small>${sub}</small></div>
      ${acc ? `<div class="f-acc">${acc}</div>` : ''}</div>`;
  }

  function fichaDuena(st, e){
    if(!e.inq){
      const n = st.interesados.filter(i => i.espacio === e.id && !['rento', 'descartado'].includes(i.estado)).length;
      dialogo(`<h3>${e.num} está vacío</h3><p class="sub">${e.piso} · se renta en ${U.dinero(e.renta)} al mes</p>
        <p>${n ? `${n} ${n === 1 ? 'persona ha preguntado' : 'personas han preguntado'} por él.` : 'Todavía nadie ha preguntado por él.'}</p>
        <button class="btn btn-main boton-final" type="button" data-nota-para="santiago" data-nota-tema="Otra cosa" data-nota-esp="${e.id}" data-nota-txt="Hay que anunciar ${e.num} para rentarla.">${ix('nota')} Mandar nota sobre este espacio</button>`);
      return;
    }
    const c = E.estadoCuenta(st, e.id), t = estadoTexto(e, c), q = e.inq, archs = E.archivosDe(st, e.id);
    dialogo(`<h3>${U.esc(q.negocio)}</h3><p class="sub">${e.num} · ${e.piso}</p>
      <div class="persona" style="box-shadow:none;background:var(--surface-2);margin-bottom:1rem"><span class="icono-est c-${t.cls}">${ic(t.ico)}</span><div class="nom" style="grid-row:span 2">${t.largo}</div></div>
      <div class="ficha">
        <div><small>Quién renta</small><b>${U.esc(q.contacto)}</b></div>
        <div><small>Renta</small><b>${U.dinero(e.renta)} al mes</b></div>
        <div><small>Paga el día</small><b>${q.diaPago} de cada mes</b></div>
        <div><small>Contrato hasta</small><b>${U.fecha(q.fin)}</b></div>
      </div>
      <h3 style="font-size:1.1rem;margin:.4rem 0 0">Contrato</h3>
      ${archs.length ? `<div class="archivos">${archs.map(a => `<div class="archivo"><span class="arch-ico">${ix(a.tipo.startsWith('image/') ? 'foto' : 'clip')}</span><div><b>${U.esc(a.nombre)}</b><small>Subido el ${U.fecha(a.fecha)}</small></div><span class="dos-btn"><button class="btn btn-borde btn-chico" type="button" data-ver-arch="${a.id}">Ver</button></span></div>`).join('')}</div>` : '<p class="sub" style="margin:.3rem 0 1rem">Rosa todavía no sube el contrato.</p>'}
      <div class="opciones-g">
        <a class="btn btn-borde" style="flex:1 1 9rem;min-height:3.6rem" href="tel:+52${q.tel}">${ic('tel')} Llamar</a>
        <a class="btn btn-wa" style="flex:1 1 9rem;min-height:3.6rem" target="_blank" rel="noopener" href="${waLink(q.tel, `Hola ${q.contacto}, `)}">${ix('wa')} WhatsApp</a>
      </div>
      <button class="btn btn-main boton-final" type="button" data-nota-para="rosa" data-nota-tema="Otra cosa" data-nota-esp="${e.id}" data-nota-txt="Sobre ${U.esc(q.negocio)} (${e.num}): ">${ix('nota')} Mandar nota sobre este local</button>`,
      b => b.querySelectorAll('[data-ver-arch]').forEach(x => x.addEventListener('click', () => verArchivo(archs.find(a => a.id === x.dataset.verArch), () => fichaDuena(E.cargar(), e)))));
  }
  // Abre un archivo del contrato (solo para ver). "Regresar" vuelve a donde estabas.
  async function verArchivo(a, regresar){
    if(!a) return;
    let blob = null;
    try { blob = await E.leerArchivo(a.id); } catch(_){}
    if(!blob){ toast('No se pudo abrir el archivo. Revisa tu internet.'); return; }
    const url = URL.createObjectURL(blob);
    dialogo(`<h3>${U.esc(a.nombre)}</h3>
      ${a.tipo.startsWith('image/') ? `<img class="arch-vista" src="${url}" alt="Contrato">` : `<iframe class="arch-vista arch-pdf" src="${url}" title="Contrato"></iframe>`}
      <div class="dlg-acc"><a class="btn btn-borde" href="${url}" target="_blank" rel="noopener" download="${U.esc(a.nombre)}">Abrir o descargar</a><button class="btn btn-borde" type="button" data-regresar>Regresar</button></div>`,
      vb => vb.querySelector('[data-regresar]').addEventListener('click', () => { URL.revokeObjectURL(url); regresar(); }));
  }



  // ---------- Pagos de Marta: tres secciones, una a la vez ----------
  const SECCIONES_PAGO = [
    { k:'atrasado', cls:'rojo', ico:'alerta', t:'Deben', expl:'Ya se les pasó la fecha de pago. Hasta arriba, el que lleva más días.' },
    { k:'pendiente', cls:'ambar', ico:'reloj', t:'Por pagar', expl:'Todavía están a tiempo. Hasta arriba, el que paga primero.' },
    { k:'corriente', cls:'verde', ico:'check', t:'Al corriente', expl:'No deben nada este mes.' },
  ];
  function pPagosDuena(st){
    if(mesPagos !== U.mesActual()) return pMesPasado(st, mesPagos);
    const g = agrupar(st);
    const grupos = { atrasado:g.atrasado, pendiente:[...g.por_confirmar, ...g.pendiente], corriente:g.corriente };
    let sel = filtros.pagos;
    if(sel === 'por_confirmar') sel = 'pendiente';
    if(!grupos[sel]) sel = g.atrasado.length ? 'atrasado' : 'pendiente';
    const S = SECCIONES_PAGO.find(x => x.k === sel), items = grupos[sel];
    const total = items.reduce((a, x) => a + (sel === 'atrasado' ? x.c.totalVencido : sel === 'corriente' ? ((pagoDelMes(st, x.e) || {}).monto || x.e.renta) : x.c.total), 0);
    return `${volver()}
      <h1 class="titulo">Rentas de ${mesNombre(U.mesActual())}</h1>
      ${navMesPagos()}
      <div class="seg" role="tablist">${SECCIONES_PAGO.map(x => `<button type="button" class="seg-${x.cls}" data-seg="${x.k}" aria-pressed="${x.k === sel}">${ic(x.ico)}<span>${x.t}</span><b>${grupos[x.k].length}</b></button>`).join('')}</div>
      <div class="seg-expl seg-${S.cls}">${ic(S.ico)}<div><b>${S.t}: ${items.length} ${items.length === 1 ? 'negocio' : 'negocios'}${total ? ` · ${U.dinero(total)}` : ''}</b><span>${S.expl}</span></div></div>
      <div class="card-lista">${items.length ? items.map(x => filaDuena(st, x.e, x.c)).join('') : `<p class="g-vacio" style="padding:1rem 0">${sel === 'atrasado' ? '¡Nadie te debe! 🎉' : 'Nadie en esta sección.'}</p>`}</div>`;
  }

  // ---------- Locales de Marta: primero los vacíos, luego el edificio por piso ----------
  // Locales de Marta: arriba los colores con su significado (y sirven de filtro); abajo cada piso en orden de número,
  // un renglón por espacio con su estado escrito en palabras, no solo con colores.
  const ESTADOS_MARTA = [
    { k:'corriente', cls:'verde', t:'Al corriente', chip:'Al corriente' },
    { k:'pendiente', cls:'ambar', t:'Por pagar', chip:'Por pagar' },
    { k:'atrasado', cls:'rojo', t:'Deben', chip:'Debe' },
    { k:'libre', cls:'gris', t:'Vacíos', chip:'Vacío' },
  ];
  const grupoMarta = c => c.estado === 'por_confirmar' || c.faltanDatos ? 'pendiente' : c.estado;
  const codigo = e => e.tipo === 'local' ? 'L' + e.num.replace(/\D/g, '') : e.num.replace(/^Oficina\s*/, '');
  function filaEspacio(st, e){
    const c = E.estadoCuenta(st, e.id), g = ESTADOS_MARTA.find(x => x.k === grupoMarta(c));
    let detalle;
    if(!e.inq) detalle = e.renta ? `Se renta en ${U.dinero(e.renta)} al mes` : 'Falta saber si está libre';
    else if(c.sinRenta) detalle = 'No se le cobra renta';
    else if(c.faltanDatos) detalle = 'Sí paga; falta saber cuánto';
    else if(c.estado === 'atrasado') detalle = `Debe ${U.dinero(c.totalVencido)} · ${c.diasAtraso} ${c.diasAtraso === 1 ? 'día' : 'días'}`;
    else if(c.estado === 'por_confirmar') detalle = 'Avisó que ya pagó';
    else if(c.estado === 'pendiente') detalle = `Le toca el ${U.fechaCorta(c.adeudos[0].vence)}`;
    else { const p = pagoDelMes(st, e); detalle = p ? `Pagó el ${U.fechaCorta(p.fecha)}` : 'Al corriente'; }
    return `<button class="esp-fila ${g.cls}" type="button" data-ficha="${e.id}">
      <span class="ef-cod">${codigo(e)}</span>
      <span class="ef-txt"><span class="ef-chip">${g.chip}</span><b>${e.inq ? U.esc(e.inq.negocio) : e.num}</b><small>${e.inq ? e.num + ' · ' : ''}${detalle}</small></span></button>`;
  }
  function pEdificioDuena(st){
    const f = ESTADOS_MARTA.some(x => x.k === filtros.marta) ? filtros.marta : 'todos';
    const cuenta = k => st.espacios.filter(e => grupoMarta(E.estadoCuenta(st, e.id)) === k).length;
    const pasa = e => f === 'todos' || grupoMarta(E.estadoCuenta(st, e.id)) === f;
    const pisos = E.PISOS.map(piso => {
      const todos = st.espacios.filter(e => e.piso === piso), ver = todos.filter(pasa);
      if(!ver.length) return '';
      const locales = todos.filter(e => e.tipo === 'local').length, oficinas = todos.length - locales;
      return `<section class="piso-l"><h2>${piso}<small>${[locales ? `${locales} ${locales === 1 ? 'local' : 'locales'}` : '', oficinas ? `${oficinas} ${oficinas === 1 ? 'oficina' : 'oficinas'}` : ''].filter(Boolean).join(' · ')}</small></h2>
        <div class="esp-lista">${ver.map(e => filaEspacio(st, e)).join('')}</div></section>`;
    }).join('');
    return `${volver()}
      <h1 class="titulo">Mis locales y oficinas</h1>
      <p class="bajada">Cada color dice cómo va cada espacio. Toca un color para ver solo esos, o toca un espacio para ver quién está.</p>
      <div class="ley-filtro">
        <button type="button" data-marta="todos" aria-pressed="${f === 'todos'}"><b>${st.espacios.length}</b><span>Todos</span></button>
        ${ESTADOS_MARTA.map(x => `<button type="button" class="${x.cls}" data-marta="${x.k}" aria-pressed="${f === x.k}"><i></i><b>${cuenta(x.k)}</b><span>${x.t}</span></button>`).join('')}
      </div>
      ${f !== 'todos' ? `<p class="filtro-activo">Viendo solo: <b>${ESTADOS_MARTA.find(x => x.k === f).t}</b> <button type="button" class="btn-texto" data-marta="todos">Ver todos</button></p>` : ''}
      ${pisos || `<div class="todo-bien">${ic('check')} No hay espacios en este grupo.</div>`}`;
  }

  // ---------- Gráficas y avisos de Marta ----------
  const COLOR_CAT = { 'Luz áreas comunes':'#E0A82E', 'Agua':'#4F9BD9', 'Limpieza':'#5FA36A', 'Recepción (sueldo)':'#8268A6', 'Mantenimiento':'#D0643F', 'Internet':'#5966B3', 'Predial':'#8A7F6D', 'Otros':'#B9AE9D' };
  const NOMBRE_CAT = { 'Luz áreas comunes':'Luz', 'Recepción (sueldo)':'Sueldo de recepción' };
  function gastosPorCat(st, mes){
    return E.CATEGORIAS_GASTO.map(c => ({ c, v:gastosDe(st, mes).filter(g => g.categoria === c).reduce((s, g) => s + g.monto, 0) })).filter(x => x.v).sort((a, b) => b.v - a.v);
  }
  // Pastel (dona) con un color por categoría de gasto.
  function pastel(datos, tam){
    const total = datos.reduce((s, x) => s + x.v, 0);
    const r = 48, C = 2 * Math.PI * r;
    let acum = 0;
    const arcos = total ? datos.map(x => { const largo = x.v / total * C; const a = `<circle cx="60" cy="60" r="${r}" fill="none" stroke="${COLOR_CAT[x.c] || '#999'}" stroke-width="${tam === 'mini' ? 20 : 22}" stroke-dasharray="${largo.toFixed(2)} ${(C - largo).toFixed(2)}" stroke-dashoffset="${(-acum).toFixed(2)}" transform="rotate(-90 60 60)"/>`; acum += largo; return a; }).join('')
      : `<circle cx="60" cy="60" r="${r}" fill="none" stroke="#ECE5D8" stroke-width="20"/>`;
    return `<svg class="pastel ${tam || ''}" viewBox="0 0 120 120" aria-hidden="true">${arcos}${tam === 'mini' ? '' : `<text x="60" y="57" text-anchor="middle" class="dona-sub">gastos</text><text x="60" y="76" text-anchor="middle" class="pastel-total">${U.dinero(total)}</text>`}</svg>`;
  }
  // Avisos cortitos: contratos, gente que quiere rentar y arreglos. Solo quién y qué.
  function listaAvisos(st){
    const out = [];
    ocupados(st).filter(e => diasContrato(e) <= 60).sort((a, b) => a.inq.fin.localeCompare(b.inq.fin)).forEach(e => { const d = diasContrato(e); out.push({ ico:'contrato', cls:'c-ambar', t:d < 0 ? `El contrato de ${e.inq.negocio} ya se venció` : `El contrato de ${e.inq.negocio} vence en ${d} días`, esp:e.id, tema:'Falta un contrato', nota:`Hay que renovar el contrato de ${e.inq.negocio} (${e.num}).` }); });
    st.interesados.filter(i => !['rento', 'descartado'].includes(i.estado)).forEach(i => out.push({ ico:'persona', cls:'c-verde', t:`${i.nombre} quiere rentar ${i.espacio === 'cualquiera' ? 'un espacio' : 'la ' + nombreLugar(st, i.espacio)}`, esp:i.espacio === 'cualquiera' ? '' : i.espacio, tema:'Llamar a alguien', nota:`Dale seguimiento a ${i.nombre}, quiere rentar.` }));
    st.reportes.filter(r => r.estado !== 'resuelto').forEach(r => out.push({ ico:'herramienta', cls:'c-rojo', t:`Por arreglar: ${r.titulo} (${nombreLugar(st, r.espacio)})`, esp:r.espacio === 'comun' ? '' : r.espacio, tema:'Hay que arreglar algo', nota:`Hay que arreglar: ${r.titulo} (${nombreLugar(st, r.espacio)}).` }));
    return out;
  }
  function avisosDuena(st, max){
    const av = listaAvisos(st);
    if(!av.length) return '';
    const ver = max ? av.slice(0, max) : av;
    return `<section class="avisos-duena">
      <h2 class="seccion-t">Avisos <span class="g-num">${av.length}</span></h2>
      <p class="av-nota">Rosa y Santiago se encargan. Si quieres, avísales.</p>
      <div class="av-lista">${ver.map(a => `<div class="av"><span class="av-ico ${a.cls}">${ix(a.ico)}</span><span class="av-t">${U.esc(a.t)}</span>
        <button class="av-btn" type="button" data-nota-para="rosa" data-nota-tema="${a.tema}" data-nota-esp="${a.esp}" data-nota-txt="${U.esc(a.nota)}" aria-label="Avisarle a Rosa">${ix('nota')}</button></div>`).join('')}</div>
      ${max && av.length > max ? `<button class="btn btn-borde" type="button" data-ir="contratos" style="width:100%;margin-top:.6rem">Ver los ${av.length} avisos</button>` : ''}
    </section>`;
  }
  function pAvisosDuena(st){
    return `${volver()}<h1 class="titulo">Avisos</h1><p class="bajada">Contratos, gente que quiere rentar y arreglos. De esto se encargan Rosa y Santiago.</p>
      ${avisosDuena(st) || `<div class="todo-bien">${ic('check')} No hay avisos.</div>`}`;
  }

  // Marta: cómo va el cobro de cada mes (desde un mes antes de que empezara el sistema). Verde = cobrado, rojo = lo que deben de ese mes, ámbar = falta que les toque.
  function cobroPorMes(st){
    const desde = U.sumarMeses(E.INICIO_COBROS, -1), meses = [];
    for(let k = 5; k >= 0; k--){ const m = U.sumarMeses(U.mesActual(), -k); if(m >= desde) meses.push(m); }
    const filas = meses.map(m => {
      let deben = 0, pronto = 0;
      ocupados(st).forEach(e => {
        if(!e.renta || e.inq.sinRenta) return;
        const a = E.estadoCuenta(st, e.id).adeudos.find(x => x.mes === m);
        if(a && !a.porConfirmar){ if(a.vencido) deben += e.renta; else pronto += e.renta; }
      });
      return { m, cob:cobradoMes(st, m), deben, pronto };
    });
    const max = Math.max(...filas.map(f => f.cob + f.deben + f.pronto), 1);
    return `<div class="caja-g cobro-mes"><h3>¿Cómo va el cobro de cada mes?</h3>
      ${filas.map(f => `<div class="cm-fila"><div class="cm-top"><b>${cap(mesNombre(f.m))}</b><span>${U.dinero(f.cob)} cobrado</span></div>
        <div class="cm-barra">${[['v', f.cob], ['r', f.deben], ['a', f.pronto]].filter(x => x[1] > 0).map(([c, v]) => `<i class="${c}" style="flex:${v}"></i>`).join('')}${f.cob + f.deben + f.pronto < max ? `<i style="flex:${max - f.cob - f.deben - f.pronto};background:transparent"></i>` : ''}</div>
        <small>${[f.deben ? `<span class="r">deben ${U.dinero(f.deben)}</span>` : '', f.pronto ? `<span class="a">falta que les toque ${U.dinero(f.pronto)}</span>` : '', !f.deben && !f.pronto ? '<span class="v">todo cobrado</span>' : ''].filter(Boolean).join(' · ')}</small></div>`).join('')}
      <div class="leyenda-g"><span><i style="background:var(--verde)"></i>Cobrado</span><span><i style="background:var(--rojo)"></i>Deben</span><span><i style="background:var(--ambar)"></i>Les toca pronto</span></div>
    </div>`;
  }
  // Marta: contratos que se vencen en los próximos 3 meses (o que ya se vencieron).
  function contratosPorVencer(st){
    const l = ocupados(st).filter(e => e.inq.fin && diasContrato(e) <= 90).sort((a, b) => a.inq.fin.localeCompare(b.inq.fin));
    return `<div class="caja-g"><h3>Contratos que se vencen pronto</h3>${l.length ? `<div class="lista-g">${l.map(e => { const d = diasContrato(e); return `<div class="gasto"><span class="circ" style="background:var(--${d < 0 ? 'rojo' : 'ambar'}-bg);color:var(--${d < 0 ? 'rojo' : 'ambar'})">${ic('contrato')}</span><div><b>${U.esc(e.inq.negocio)}</b><span>${e.num} · ${d < 0 ? `se venció hace ${-d} días` : `vence el ${U.fecha(e.inq.fin)}`}</span></div></div>`; }).join('')}</div>` : `<div class="todo-bien">${ic('check')} Ningún contrato se vence en los próximos 3 meses.</div>`}</div>`;
  }
  function pGananciasDuena(st, conGasto){
    const ing = cobradoMes(st, mesGastos), gas = sumaGastos(st, mesGastos), queda = ing - gas;
    const cats = gastosPorCat(st, mesGastos);
    const meses = []; for(let k = 5; k >= 0; k--) meses.push(U.sumarMeses(U.mesActual(), -k));
    const datos = meses.map(m => ({ m, q:cobradoMes(st, m) - sumaGastos(st, m) }));
    const maxQ = Math.max(...datos.map(d => Math.abs(d.q)), 1);
    const de100 = ing ? Math.round(queda / ing * 100) : 0;
    return `${volver()}
      <h1 class="titulo">Ganancias</h1>
      ${conGasto ? `<button class="btn btn-main boton-final" type="button" data-gasto style="margin:0 0 1rem;background:var(--ambar)">${ic('mas')} Anotar un gasto</button>` : ''}
      <div class="meses-nav"><button class="btn btn-borde" type="button" data-mes="-1" aria-label="Mes anterior">←</button><span class="mes">${U.nombreMes(mesGastos)}</span><button class="btn btn-borde" type="button" data-mes="1" aria-label="Mes siguiente" ${mesGastos >= U.mesActual() ? 'disabled' : ''}>→</button></div>

      <div class="tres-g">
        <div class="tg verde"><span class="tg-ico">${ix('dinero')}</span><small>Ingresos</small><b>${U.dinero(ing)}</b><em>rentas cobradas</em></div>
        <div class="tg ambar"><span class="tg-ico">${ix('recibo')}</span><small>Gastos</small><b>${U.dinero(gas)}</b><em>luz, agua, sueldos…</em></div>
        <div class="tg indigo"><span class="tg-ico">${ix('grafica')}</span><small>Ganancia</small><b>${U.dinero(queda)}</b><em>lo que te queda</em></div>
      </div>

      ${cobroPorMes(st)}

      <div class="caja-g cien">
        <h3>De cada $100 que entran, ¿cuánto te queda?</h3>
        <p class="sub" style="margin:-.2rem 0 .7rem">La parte azul es lo que te queda; la naranja, lo que se va en gastos (luz, agua, sueldos…). Si no se anotan gastos, te queda todo.</p>
        <div class="cien-barra"><i class="q" style="flex:${Math.max(de100, 0)}">$${Math.max(de100, 0)} de ganancia</i><i class="g" style="flex:${100 - Math.max(de100, 0)}">$${100 - Math.max(de100, 0)}</i></div>
        <div class="leyenda-g"><span><i style="background:var(--indigo)"></i>Ganancia</span><span><i style="background:var(--ambar)"></i>Gastos</span></div>
      </div>

      <div class="caja-g">
        <h3>¿En qué se fueron los gastos?</h3>
        ${cats.length ? `<div class="pastel-wrap">${pastel(cats)}
          <ul class="cats-lista">${cats.map(x => `<li><span class="cl-ico" style="background:${COLOR_CAT[x.c]}">${ix(ICONO_CAT[x.c] || 'mas')}</span><span class="cl-n">${NOMBRE_CAT[x.c] || x.c}<small>${Math.round(x.v / gas * 100)}% de lo gastado</small></span><b>${U.dinero(x.v)}</b></li>`).join('')}</ul></div>`
          : `<div class="todo-bien">${ic('check')} No hay gastos este mes.</div>`}
      </div>

      <div class="caja-g">
        <h3>Ganancia de cada mes</h3>
        <div class="barras-q">${datos.map(d => `<div class="bq ${d.m === mesGastos ? 'actual' : ''}" data-ver-mes="${d.m}"><b>$${Math.round(d.q / 1000)}k</b><i style="height:${Math.max(4, Math.abs(d.q) / maxQ * 100)}%;${d.q < 0 ? 'background:var(--rojo)' : ''}"></i><small>${U.mesCorto(d.m)}</small></div>`).join('')}</div>
      </div>

      <div class="caja-g ocupacion">
        <h3>¿Cuántos espacios están rentados?</h3>
        <div class="ocup">${dona(ocupados(st).length, st.espacios.length, 'rentados')}<p><b>${ocupados(st).length} de ${st.espacios.length}</b> están rentados.<br>${st.espacios.length - ocupados(st).length} están vacíos.</p></div>
      </div>
      ${maximoCard(st)}
      ${contratosPorVencer(st)}

      <details class="detalle-gastos"><summary>Ver cada gasto (${gastosDe(st, mesGastos).length})</summary>
        <div class="lista-g" style="margin-top:.8rem">${gastosDe(st, mesGastos).sort((a, b) => b.fecha.localeCompare(a.fecha)).map(g => `<div class="gasto"><span class="circ" style="background:${COLOR_CAT[g.categoria]}22;color:${COLOR_CAT[g.categoria]}">${ix(ICONO_CAT[g.categoria] || 'mas')}</span><div><b>${U.esc(g.concepto)}</b><span>${U.fechaCorta(g.fecha)}</span></div><span class="m">${U.dinero(g.monto)}</span></div>`).join('')}</div>
      </details>`;
  }


  // ---------- Bienvenida de Marta: 3 pasos con dibujos, la primera vez que entra ----------
  const PASOS_BIENVENIDA = [
    { cls:'c-verde', dib:`<svg viewBox="0 0 120 120" class="bv-dib"><circle cx="60" cy="60" r="44" fill="none" stroke="#ECE5D8" stroke-width="16"/><circle cx="60" cy="60" r="44" fill="none" stroke="#2f8a6b" stroke-width="16" stroke-linecap="round" stroke-dasharray="180 277" transform="rotate(-90 60 60)"/><text x="60" y="68" text-anchor="middle" font-family="Fraunces,serif" font-size="26" font-weight="600" fill="#1E2738">65%</text></svg>`,
      t:'Aquí ves cuánto ha entrado', p:'El círculo verde se va llenando con lo que te han pagado de renta este mes.' },
    { cls:'c-rojo', dib:`<div class="bv-barras"><i style="width:90%"></i><i style="width:60%"></i><i style="width:35%"></i></div>`,
      t:'Aquí ves quién te debe', p:'Los que se atrasan salen en rojo, con cuánto deben y cuántos días llevan. Con un toque le avisas a Rosa.' },
    { cls:'c-morado', dib:`<div class="bv-notas"><span style="background:#8268A6">R</span><span style="background:#5966B3">S</span></div>`,
      t:'Aquí les pides cosas', p:'En "Notas" le escribes a Rosa o a Santiago. Te avisa cuando ya lo hicieron.' },
  ];
  function bienvenida(){
    let i = 0;
    const pintarPaso = body => {
      const p = PASOS_BIENVENIDA[i], ultimo = i === PASOS_BIENVENIDA.length - 1;
      body.querySelector('.bv-cont').innerHTML = `
        <div class="bv-ilus ${p.cls}">${p.dib}</div>
        <span class="bv-num">Paso ${i + 1} de ${PASOS_BIENVENIDA.length}</span>
        <h3>${p.t}</h3><p>${p.p}</p>
        <div class="bv-puntos">${PASOS_BIENVENIDA.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>
        <button class="btn btn-main boton-final" type="button" data-bv-sig>${ultimo ? '¡Empezar!' : 'Siguiente →'}</button>
        ${ultimo ? '' : '<button class="bv-saltar" type="button" data-bv-fin>Saltar</button>'}`;
      body.querySelector('[data-bv-sig]').addEventListener('click', () => { if(ultimo) terminar(); else { i++; pintarPaso(body); } });
      const sal = body.querySelector('[data-bv-fin]'); if(sal) sal.addEventListener('click', terminar);
    };
    const terminar = () => { try { localStorage.setItem('demoAdminBV.bienvenida', '1'); } catch(_){} cerrarDialogo(); };
    dialogo(`<div class="bienvenida"><p class="bv-hola">¡Hola, ${yo.nombre}! 👋</p><div class="bv-cont"></div></div>`, body => {
      body.closest('dialog').classList.add('dlg-bienvenida');
      pintarPaso(body);
    });
    const d = document.querySelector('#dlg');
    d.addEventListener('close', () => { d.classList.remove('dlg-bienvenida'); try { localStorage.setItem('demoAdminBV.bienvenida', '1'); } catch(_){} }, { once:true });
  }

  // =================== NOTAS ===================
  // ---------- NOTAS entre Marta y administración ----------
  // Marta le pide cosas a Rosa o a Santiago; administración le avisa a Marta (pagos, contratos, arreglos) o le pide permiso.
  const temaDe = t => E.TEMAS_NOTA.find(x => x.t === t);
  const firmaDe = n => n.firma ? nombreDe(n.firma) : 'Administración';
  function tarjetaNota(n){
    const st = E.cargar();
    const hecha = n.estado === 'hecho';
    const lugar = n.espacio ? nombreLugar(st, n.espacio) : '';
    const deMarta = n.de === 'duena';
    const soyAutor = deMarta === esDuena();
    let color, avatar, titulo, estado;
    if(deMarta){
      color = COLOR_PERSONA[n.para] || '#5966B3';
      avatar = soyAutor ? nombreDe(n.para)[0] : 'M';
      titulo = soyAutor ? 'Para ' + (destinoWa(n.para) ? `<a class="nombre-wa" href="${destinoWa(n.para)}" target="_blank" rel="noopener">${nombreDe(n.para)}</a>` : nombreDe(n.para)) : `De Marta para ${nombreDe(n.para)}`;
      estado = hecha ? (soyAutor ? nombreDe(n.hechoPor) + ' ya lo hizo' : 'Hecho') : (soyAutor ? 'Pendiente' : 'Por hacer');
    } else {
      color = COLOR_PERSONA[n.firma] || '#B47A35';
      avatar = soyAutor ? 'M' : firmaDe(n)[0];
      titulo = soyAutor ? `Para Marta${n.firma ? ' · la mandó ' + firmaDe(n) : ''}` : `De ${firmaDe(n)}`;
      estado = hecha ? (soyAutor ? 'Marta ya la vio' : 'Vista') : (soyAutor ? 'Sin ver' : 'Nueva');
    }
    const datos = [n.monto ? U.dinero(n.monto) : '', n.mes ? U.nombreMes(n.mes) : '', n.concepto || ''].filter(Boolean);
    const quien = r => r.de === 'duena' ? 'Marta' : 'Administración', yoSoy = esDuena() ? 'Marta' : 'Administración';
    const acc = [];
    if(!soyAutor && !hecha) acc.push(`<button class="btn btn-verde" type="button" data-hecha="${n.id}">${ic('check')} ${deMarta ? 'Ya lo hice' : 'Enterada'}</button>`);
    if(!soyAutor) acc.push(`<button class="btn btn-borde" type="button" data-responder="${n.id}">${ix('nota')} Responder</button>`);
    if(!soyAutor && deMarta && E.WA_DUENA) acc.push(`<a class="btn btn-wa" target="_blank" rel="noopener" href="https://wa.me/52${E.WA_DUENA}?text=${encodeURIComponent('Hola Marta, sobre tu nota "' + n.tema + '": ')}">${ix('wa')} WhatsApp a Marta</a>`);
    if(!soyAutor && !deMarta && n.firma && destinoWa(n.firma)) acc.push(`<a class="btn btn-wa" target="_blank" rel="noopener" href="${destinoWa(n.firma)}">${ix('wa')} WhatsApp a ${firmaDe(n)}</a>`);
    if(soyAutor || hecha) acc.push(`<button class="btn btn-texto" type="button" data-borrar-nota="${n.id}" style="color:var(--ink-faint)">${ix('basura')} Borrar</button>`);
    return `<div class="nota ${hecha ? 'hecha' : ''} ${deMarta ? '' : 'de-admin'}" style="--c:${color}">
      <div class="nota-top"><span class="avatar-n">${avatar}</span>
        <div><b>${titulo} · ${U.esc(n.tema)}</b><small>${hace(n.fecha)}${lugar ? ' · ' + lugar : ''}</small></div>
        <span class="est ${hecha ? 'est-pagado' : deMarta ? 'est-pendiente' : 'est-por_confirmar'}">${estado}</span></div>
      ${datos.length ? `<div class="nota-datos">${datos.map(d => `<span>${U.esc(d)}</span>`).join('')}</div>` : ''}
      <p>${U.esc(n.texto)}</p>
      ${n.respuesta ? `<p class="resp">${ix('nota')} ${U.esc(n.respuesta)}</p>` : ''}
      ${(n.respuestas || []).map(r => `<div class="respuesta"><b>${ix('nota')} ${quien(r) === yoSoy ? 'Respondiste' : quien(r) === 'Marta' ? 'Marta respondió' : 'Te respondió administración'} · ${hace(r.fecha)}</b><span>${U.esc(r.texto)}</span></div>`).join('')}
      ${acc.length ? `<div class="acc">${acc.join('')}</div>` : ''}</div>`;
  }
  const destinoWa = id => { const d = E.DESTINOS.find(x => x.id === id); return d ? waPersona(d) : ''; };
  const notasParaMi = st => {
    const mias = st.notas.filter(n => n.de === 'duena' && n.estado === 'pendiente');
    return mias.length ? `<div class="notas-aviso"><h2 class="seccion-t" style="margin-top:0">${ix('nota')} Marta les pidió</h2><div class="lista-g">${mias.map(tarjetaNota).join('')}</div></div>` : '';
  };
  // Aviso corto en el inicio de Marta cuando administración le manda una nota.
  const notasParaMarta = st => {
    const nuevas = st.notas.filter(n => n.de === 'admin' && n.estado !== 'hecho');
    if(!nuevas.length) return '';
    return `<button class="nota-aviso-l" type="button" data-ir="notas"><span class="nal-ico">${ix('nota')}</span><span><b>${nuevas.length === 1 ? `${firmaDe(nuevas[0])} te mandó una nota` : `Tienes ${nuevas.length} notas de administración`}</b><small>${U.esc(nuevas[0].texto)}</small></span></button>`;
  };
  function pNotas(st){
    if(esDuena()) return pNotasDuena(st);
    const deMarta = st.notas.filter(n => n.de === 'duena'), aMarta = st.notas.filter(n => n.de === 'admin');
    const pend = deMarta.filter(n => n.estado === 'pendiente'), hechas = deMarta.filter(n => n.estado === 'hecho');
    const f = ['pendientes', 'mandadas', 'hechas'].includes(filtros.notas) ? filtros.notas : 'pendientes';
    const ver = f === 'mandadas' ? aMarta : f === 'hechas' ? hechas : pend;
    const sinVer = aMarta.filter(n => n.estado !== 'hecho').length;
    return `${volver()}
      <h1 class="titulo">Notas</h1>
      ${pestanasNotas(st, 'notas')}
      <p class="bajada">Lo que Marta les pide y lo que ustedes le avisan a ella.</p>
      <button class="nota-nueva" type="button" data-nota-para="duena"><span class="avatar-n">M</span><span><b>Escribirle una nota a Marta</b><small>Avisarle de un pago, un contrato, un arreglo o pedirle permiso</small></span><span class="nn-mas">${ic('mas')}</span></button>
      <div class="pestanas-g tres"><button type="button" data-fn="pendientes" aria-pressed="${f === 'pendientes'}">Marta pidió (${pend.length})</button><button type="button" data-fn="mandadas" aria-pressed="${f === 'mandadas'}">Le mandaron (${aMarta.length})</button><button type="button" data-fn="hechas" aria-pressed="${f === 'hechas'}">Ya hechas (${hechas.length})</button></div>
      ${f === 'mandadas' && sinVer ? `<p class="sub" style="margin:-.3rem 0 .8rem">${sinVer} ${sinVer === 1 ? 'nota' : 'notas'} sin ver por Marta todavía.</p>` : ''}
      <div class="lista-g">${ver.length ? ver.map(tarjetaNota).join('') : `<div class="todo-bien">${ic('check')} ${f === 'hechas' ? 'Todavía no hay notas hechas.' : f === 'mandadas' ? 'Todavía no le han mandado notas a Marta.' : 'Marta no les ha pedido nada pendiente.'}</div>`}</div>`;
  }
  function pNotasDuena(st){
    const mias = st.notas.filter(n => n.de === 'duena'), deAdmin = st.notas.filter(n => n.de === 'admin');
    const nuevas = deAdmin.filter(n => n.estado !== 'hecho'), vistas = deAdmin.filter(n => n.estado === 'hecho');
    const pend = mias.filter(n => n.estado === 'pendiente'), hechas = mias.filter(n => n.estado === 'hecho');
    const ver = filtros.notas === 'hechas' ? hechas : pend;
    return `${volver()}
      <h1 class="titulo">Notas</h1>
      ${nuevas.length ? `<section class="notas-admin"><h2 class="seccion-t">${ix('nota')} Te escribió administración</h2><div class="lista-g">${nuevas.map(tarjetaNota).join('')}</div></section>` : ''}
      <p class="bajada">Pídele algo a Rosa o a Santiago.</p>
      ${botonesNota()}
      <section class="enviadas">
        <h2 class="seccion-t">Notas que ya mandaste</h2>
        <div class="pestanas-g"><button type="button" data-fn="pendientes" aria-pressed="${filtros.notas !== 'hechas'}">⏳ Pendientes (${pend.length})</button><button type="button" data-fn="hechas" aria-pressed="${filtros.notas === 'hechas'}">✓ Ya hechas (${hechas.length})</button></div>
        ${ver.length ? `<div class="carrusel">${ver.map(tarjetaNota).join('')}</div>${ver.length > 1 ? '<p class="desliza">Desliza con el dedo para ver más →</p>' : ''}`
          : `<div class="todo-bien">${ic('check')} ${filtros.notas === 'hechas' ? 'Todavía no han terminado ninguna.' : 'No tienes notas pendientes.'}</div>`}
      </section>
      ${vistas.length ? `<details class="leidas"><summary>Notas de administración que ya viste (${vistas.length})</summary><div class="lista-g">${vistas.map(tarjetaNota).join('')}</div></details>` : ''}`;
  }
  ENLACES.notas = s => s.querySelectorAll('[data-fn]').forEach(b => b.addEventListener('click', () => { filtros.notas = b.dataset.fn; pintar(); }));

  const RESPUESTAS_RAPIDAS = ['Ya quedó ✓', 'Lo veo hoy', 'Lo veo mañana', 'Ya lo estoy viendo', 'Necesito que me expliques un poco más'];
  const RESPUESTAS_MARTA = ['Enterada, gracias ✓', 'Sí, adelante', 'Mejor espérame', 'Llámame por favor', 'Lo platicamos en persona'];
  function responder(id){
    const n = E.cargar().notas.find(x => x.id === id);
    if(!n) return;
    const aMarta = !esDuena(), rapidas = aMarta ? RESPUESTAS_RAPIDAS : RESPUESTAS_MARTA;
    dialogo(`<h3>${aMarta ? 'Responder a Marta' : 'Responder a ' + firmaDe(n)}</h3><p class="sub">Sobre: ${U.esc(n.tema)} · "${U.esc(n.texto)}"</p>
      <form id="fResp" novalidate>
        <div class="temas" style="margin-bottom:1rem">${rapidas.map(r => `<button type="button" data-rapida="${U.esc(r)}">${U.esc(r)}</button>`).join('')}</div>
        <div class="campo"><label for="rTxt">Tu respuesta</label><textarea id="rTxt" placeholder="Escribe aquí o toca una respuesta rápida"></textarea></div>
        ${n.estado === 'hecho' ? '' : `<label class="check" style="margin-top:.8rem"><input type="checkbox" id="rHecho"> ${aMarta ? 'Marcar la nota como hecha' : 'Marcar como vista'}</label>`}
        <p class="error" id="rErr" hidden>Escribe una respuesta.</p>
        <button class="btn btn-main boton-final" type="submit">Mandar respuesta</button></form>`,
      b => {
        const txt = b.querySelector('#rTxt'), hecho = b.querySelector('#rHecho');
        b.querySelectorAll('[data-rapida]').forEach(x => x.addEventListener('click', () => { txt.value = x.dataset.rapida; if(hecho && /^(Ya quedó|Enterada)/.test(x.dataset.rapida)) hecho.checked = true; }));
        b.querySelector('#fResp').addEventListener('submit', ev => {
          ev.preventDefault();
          const t = txt.value.trim();
          if(!t){ b.querySelector('#rErr').hidden = false; return; }
          E.responderNota(id, t, yo.id);
          if(hecho && hecho.checked) E.marcarNota(id, 'hecho', yo.id);
          cerrarDialogo(); toast(aMarta ? 'Respuesta enviada a Marta ✓' : 'Respuesta enviada a administración ✓');
        });
      });
  }
  function enlazarNotas(s){
    s.querySelectorAll('[data-responder]').forEach(b => b.addEventListener('click', ev => { ev.stopPropagation(); responder(b.dataset.responder); }));
    s.querySelectorAll('[data-hecha]').forEach(b => b.addEventListener('click', ev => { ev.stopPropagation(); E.marcarNota(b.dataset.hecha, 'hecho', yo.id); toast(esDuena() ? 'Listo, administración verá que ya la viste ✓' : '¡Listo! Marta verá que ya quedó ✓'); }));
    s.querySelectorAll('[data-borrar-nota]').forEach(b => b.addEventListener('click', ev => { ev.stopPropagation(); if(confirm(esDuena() ? '¿Borrar esta nota?' : preg('¿Mandar esta nota a la papelera?'))){ borrado(E.borrarNota(b.dataset.borrarNota), esDuena() ? 'Nota borrada.' : 'Nota enviada a la papelera.'); } }));
  }
  document.addEventListener('click', ev => {
    if(!ev.target.closest('[data-actualizar]')) return;
    toast('Buscando cambios…');
    E.revisar().then(() => toast('Ya tienes lo más nuevo ✓'));
  });
  // Botones "Nota a Rosa", "Avisarle a Rosa", "Escribirle una nota a Marta", etc. (en cualquier pantalla o ventana).
  document.addEventListener('click', ev => {
    const b = ev.target.closest('[data-nota-para]');
    if(!b) return;
    ev.preventDefault(); ev.stopPropagation();
    escribirNota({ para:b.dataset.notaPara, tema:b.dataset.notaTema || '', espacio:b.dataset.notaEsp || '', texto:b.dataset.notaTxt || '' });
  }, true);

  // Escribir una nota, en tres pasos: 1) para quién / quién la manda, 2) de qué se trata (con sus datos), 3) la nota.
  // Con los datos que elijas se escribe sola una nota de ejemplo; si la cambias a mano, ya no se toca.
  function escribirNota(pre){
    const st = E.cargar();
    const aMarta = pre.para === 'duena';
    let persona = aMarta ? (yoReal && yoReal.papelera ? 'santiago' : 'rosa') : (pre.para || 'rosa');   // quién la manda (siempre quien entró) o para quién (Marta)
    const temas = E.TEMAS_NOTA.filter(t => t.para === 'ambos' || t.para === (aMarta ? 'duena' : 'admin'));
    let tema = temas.find(t => t.t === pre.tema) || null;
    const v = { local:pre.espacio || '', mes:U.mesActual(), monto:'', concepto:'' };
    let aMano = !!pre.texto;
    const meses = [-2, -1, 0, 1].map(k => U.sumarMeses(U.mesActual(), k));
    dialogo(`<h3>${aMarta ? 'Nota para Marta' : 'Mandar una nota'}</h3><p class="sub">${aMarta ? 'Le llega a su celular, en "Notas".' : 'Le llega al entrar a su panel.'}</p>
      <form id="fNota" novalidate>
        ${aMarta ? `<p class="sub" style="margin:0 0 .6rem">La firma: <b>${persona === 'santiago' ? 'Santiago' : 'Rosa'}</b></p>` : `<p class="paso-lbl"><span>1</span>¿Para quién?</p>
        <div class="opciones-g">${E.DESTINOS.map(d => `<button type="button" data-persona="${d.id}" aria-pressed="${d.id === persona}">${d.nombre}</button>`).join('')}</div>`}
        <p class="paso-lbl"><span>2</span>¿De qué se trata?</p>
        <div class="temas-nota">${temas.map(t => `<button type="button" class="tema-n" data-tema="${t.t}" aria-pressed="${!!tema && tema.t === t.t}"><span class="cat-ico">${ix(t.ico)}</span><span><b>${t.t}</b><small>${t.sub}</small></span></button>`).join('')}</div>
        <div id="nCampos"></div>
        <p class="paso-lbl"><span>3</span>Escribe la nota</p>
        <div class="campo"><label class="sr" for="nTxt">La nota</label><textarea id="nTxt" placeholder="${aMarta ? 'Ej. Ya pagó el Local 3 la renta de octubre.' : 'Ej. Falta que firmen el contrato de la oficina 208'}">${U.esc(pre.texto)}</textarea></div>
        <p class="error" id="nErr" hidden>Escribe la nota.</p>
        <button class="btn btn-main boton-final" type="submit">${ix('nota')} ${aMarta ? 'Mandar nota a Marta' : 'Mandar nota'}</button>
      </form>`,
      b => {
        const txt = b.querySelector('#nTxt');
        const esp = () => v.local && v.local !== 'comun' ? E.espacio(E.cargar(), v.local) : null;
        const quien = () => { const e = esp(); return v.local === 'comun' ? 'las áreas comunes' : e ? (e.inq ? `${e.inq.negocio} (${e.num})` : e.num) : '___'; };
        const pesos = () => U.numero(v.monto) ? ': ' + U.dinero(U.numero(v.monto)) : '';
        const ARTICULO = { Luz:'la luz', Agua:'el agua', Limpieza:'la limpieza', Sueldo:'el sueldo', Mantenimiento:'el mantenimiento', Internet:'el internet', Predial:'el predial' };
        const queCosa = () => ARTICULO[v.concepto] || 'un gasto';
        function sugerido(){
          if(!tema) return '';
          const mes = U.nombreMes(v.mes).split(' ')[0].toLowerCase(), e = esp(), c = e && e.inq ? E.estadoCuenta(E.cargar(), e.id) : null;
          switch(tema.t){
            case 'Se pagó una renta': return `Ya pagó ${quien()} la renta de ${mes}${pesos()}.`;
            case 'Se pagó un gasto': return `Se pagó ${queCosa()}${pesos()}.`;
            case 'Alguien debe': return c && c.totalVencido ? `${quien()} debe ${U.dinero(c.totalVencido)} (${c.diasAtraso} días de atraso).` : `${quien()} tiene un atraso.`;
            case 'Contrato': return `Sobre el contrato de ${quien()}: `;
            case 'Arreglo': return `Sobre un arreglo en ${quien()}${pesos() ? ' (costó' + pesos().slice(1) + ')' : ''}: `;
            case 'Necesito su permiso': return `¿Me autoriza ${U.numero(v.monto) ? 'gastar ' + U.dinero(U.numero(v.monto)) + ' en ' : ''}`;
            case 'Cobrar una renta': return `Hay que cobrarle a ${quien()}.`;
            case 'Falta un contrato': return `Falta el contrato de ${quien()}.`;
            case 'Hay que arreglar algo': return `Hay que arreglar algo en ${quien()}: `;
            case 'Pagar algo': return `Hay que pagar ${v.concepto ? queCosa() : ''}${pesos()}.`;
            case 'Llamar a alguien': return v.local ? `Llama a ${quien()}.` : 'Llama a ';
          }
          return '';
        }
        const ponerSugerido = () => { if(!aMano){ txt.value = sugerido(); } };
        function pintarCampos(){
          const campos = tema ? tema.campos : [];
          let h = '';
          if(campos.includes('local')) h += `<div class="campo"><label for="nEsp">¿Sobre qué local u oficina?</label><select id="nEsp"><option value="">Ninguno en especial</option>${E.cargar().espacios.map(e => `<option value="${e.id}" ${e.id === v.local ? 'selected' : ''}>${e.num}${e.inq ? ' · ' + U.esc(e.inq.negocio) : ' · vacío'}</option>`).join('')}<option value="comun" ${v.local === 'comun' ? 'selected' : ''}>Áreas comunes</option></select></div>`;
          if(campos.includes('mes')) h += `<div class="campo"><label for="nMes">¿De qué mes?</label><select id="nMes">${meses.map(m => `<option value="${m}" ${m === v.mes ? 'selected' : ''}>${U.nombreMes(m)}</option>`).join('')}</select></div>`;
          if(campos.includes('concepto')) h += `<p class="det-lbl">¿De qué?</p><div class="temas">${E.CONCEPTOS_NOTA.map(c => `<button type="button" data-concepto="${c}" aria-pressed="${c === v.concepto}">${c}</button>`).join('')}</div>`;
          if(campos.includes('monto')) h += `<div class="campo"><label for="nMonto">¿Cuánto? <span class="opc">(si aplica)</span></label><input class="pesos" id="nMonto" type="text" inputmode="numeric" autocomplete="off" placeholder="$0" value="${v.monto}"></div>`;
          const cont = b.querySelector('#nCampos');
          cont.innerHTML = h ? `<div class="detalle campos-nota">${h}</div>` : '';
          const sel = cont.querySelector('#nEsp');
          if(sel) sel.addEventListener('change', () => {
            v.local = sel.value;
            // Si es "Se pagó una renta", pone la renta de ese local como cantidad.
            const e = esp();
            if(tema && tema.t === 'Se pagó una renta' && e){ v.monto = U.miles(e.renta); const m = cont.querySelector('#nMonto'); if(m) m.value = v.monto; }
            ponerSugerido();
          });
          const mes = cont.querySelector('#nMes'); if(mes) mes.addEventListener('change', () => { v.mes = mes.value; ponerSugerido(); });
          const monto = cont.querySelector('#nMonto'); if(monto) monto.addEventListener('input', () => { v.monto = monto.value; ponerSugerido(); });
          cont.querySelectorAll('[data-concepto]').forEach(x => x.addEventListener('click', () => { v.concepto = x.dataset.concepto; cont.querySelectorAll('[data-concepto]').forEach(y => y.setAttribute('aria-pressed', String(y === x))); ponerSugerido(); }));
        }
        b.querySelectorAll('[data-persona]').forEach(x => x.addEventListener('click', () => { persona = x.dataset.persona; b.querySelectorAll('[data-persona]').forEach(y => y.setAttribute('aria-pressed', String(y === x))); }));
        b.querySelectorAll('[data-tema]').forEach(x => x.addEventListener('click', () => {
          tema = temaDe(x.dataset.tema);
          b.querySelectorAll('[data-tema]').forEach(y => y.setAttribute('aria-pressed', String(y === x)));
          pintarCampos(); ponerSugerido();
        }));
        txt.addEventListener('input', () => { aMano = txt.value.trim() !== '' && txt.value !== sugerido(); });
        pintarCampos();
        b.querySelector('#fNota').addEventListener('submit', ev => {
          ev.preventDefault();
          const texto = txt.value.trim();
          if(!texto || /___/.test(texto)){ b.querySelector('#nErr').textContent = /___/.test(texto) ? 'Elige el local u oficina, o cambia el "___" de la nota.' : 'Escribe la nota.'; b.querySelector('#nErr').hidden = false; return; }
          const campos = tema ? tema.campos : [];
          E.crearNota({ de:aMarta ? 'admin' : 'duena', para:aMarta ? 'duena' : persona, firma:aMarta ? persona : undefined, tema:tema ? tema.t : 'Otra cosa', texto,
            espacio:v.local, mes:campos.includes('mes') ? v.mes : undefined, monto:U.numero(v.monto) || undefined, concepto:v.concepto || undefined });
          cerrarDialogo(); toast(aMarta ? 'Nota enviada a Marta ✓' : `Nota enviada a ${nombreDe(persona)} ✓`);
        });
      });
  }

  // ---------- En vivo: lo que hacen los inquilinos desde su portal ----------
  const firmas = () => { const st = E.cargar(); return new Set([...st.pagos.map(p => p.id), ...st.reportes.map(r => r.id), ...st.notas.map(n => n.id + n.estado), ...st.notas.flatMap(n => (n.respuestas || []).map(r => n.id + 'r' + r.ts)), ...(st.mensajes || []).map(m => m.id)]); };
  let conocidos = firmas();
  window.addEventListener('edificio:remoto', () => {
    const st = E.cargar();
    st.pagos.filter(p => !conocidos.has(p.id) && p.estado === 'por_confirmar').forEach(p => toast(`${E.espacio(st, p.espacio).inq.negocio} avisó que te pagó ${U.dinero(p.monto)}`));
    st.reportes.filter(r => !conocidos.has(r.id) && r.origen === 'inquilino').forEach(r => toast(`Nuevo arreglo reportado: ${r.titulo}`));
    if(yo) st.notas.filter(n => !conocidos.has(n.id + n.estado)).forEach(n => {
      if(!esDuena() && n.de === 'duena' && n.estado === 'pendiente') toast(`📌 Nota nueva de Marta para ${nombreDe(n.para)}: ${n.tema}`);
      if(esDuena() && n.de === 'duena' && n.estado === 'hecho') toast(`✓ ${nombreDe(n.hechoPor)} ya hizo: ${n.tema}`);
      if(esDuena() && n.de === 'admin' && n.estado === 'pendiente') toast(`📝 Nota nueva de ${firmaDe(n)}: ${n.tema}`);
      if(!esDuena() && n.de === 'admin' && n.estado === 'hecho') toast(`✓ Marta ya vio tu nota: ${n.tema}`);
    });
    if(yo) st.notas.forEach(n => (n.respuestas || []).filter(r => !conocidos.has(n.id + 'r' + r.ts) && r.de !== yo.id).forEach(r => toast(esDuena() ? `💬 Te respondieron: ${r.texto}` : `💬 Marta respondió: ${r.texto}`)));
    if(yo && !esDuena()) st.mensajes.filter(m => !conocidos.has(m.id) && m.de === 'inq').forEach(m => toast(`💬 ${(E.espacio(st, m.espacio).inq || {}).negocio}: ${m.texto}`));
    conocidos = firmas();
    pintar();
    // Si tienes abierta la conversación con ese inquilino, se actualiza sin borrar lo que estabas escribiendo.
    const abierta = document.querySelector('#dlg[open] [data-chat-de]');
    if(abierta) abrirChat(abierta.dataset.chatDe, (document.querySelector('#chTxt') || {}).value || '');
  });
  window.addEventListener('edificio:cambio', () => { conocidos = firmas(); pintar(); });

  // Estado del guardado (arriba): "Guardando…", "Guardado ✓" o "Sin conexión".
  const TXT_GUARDADO = { guardando:'Guardando…', listo:'Guardado ✓', error:'Sin conexión · se guardará al volver' };
  window.addEventListener('edificio:guardado', ev => { const g = $('#guardado'); if(g){ g.dataset.s = ev.detail; g.textContent = TXT_GUARDADO[ev.detail] || ''; } });
  window.addEventListener('edificio:sinpermiso', () => toast('Tu sesión se cerró. Vuelve a entrar.'));
  entrar(E.yo());
})();
