// Portal de inquilinos: saldo, avisar pago, recibos, avisos del edificio, reportar fallas y datos del contrato.
(function(){
  const E = window.Edificio, U = E.util, I = window.UI;
  const { ic, est, toast, $ } = I;
  const CLAVE_SESION = 'demoAdminBV.inquilino';
  const CLAVE_VISTOS = 'demoAdminBV.avisosVistos';
  let miId = null;
  const WA_ADMIN = 'https://wa.me/52' + E.EDIFICIO.tel.replace(/\D/g, '');

  // ---------- Entrar ----------
  function llenarSelector(){
    const st = E.cargar();
    $('#selEsp').innerHTML = '<option value="">Elige tu espacio</option>' + st.espacios.filter(e => e.inq)
      .map(e => `<option value="${e.id}">${e.num} · ${U.esc(e.inq.negocio)}</option>`).join('');
  }
  llenarSelector();
  $('#formEntrar').addEventListener('submit', ev => {
    ev.preventDefault();
    if(!$('#selEsp').value) return;
    if($('#pinInq').value !== E.EDIFICIO.pinInquilino){ $('#pinError').hidden = false; $('#pinInq').value = ''; return; }
    try { sessionStorage.setItem(CLAVE_SESION, $('#selEsp').value); } catch(_){}
    entrar($('#selEsp').value);
  });
  function entrar(id){
    const e = E.espacio(E.cargar(), id);
    if(!e || !e.inq) return;
    miId = id;
    $('#acceso').hidden = true; $('#app').hidden = false;
    pintar();
  }
  $('#salir').addEventListener('click', () => { try { sessionStorage.removeItem(CLAVE_SESION); } catch(_){} location.reload(); });
  const irA = I.pestanas(nombre => { if(nombre === 'avisos') marcarVistos(); pintar(); });
  document.querySelectorAll('[data-ir]').forEach(b => b.addEventListener('click', () => irA(b.dataset.ir)));

  function pintar(){
    if(!miId) return;
    const st = E.cargar();
    const e = E.espacio(st, miId);
    if(!e || !e.inq){ try { sessionStorage.removeItem(CLAVE_SESION); } catch(_){} location.reload(); return; }
    const c = E.estadoCuenta(st, miId);
    $('#marcaNegocio').textContent = e.inq.negocio;
    $('#marcaEsp').textContent = e.num + ' · Buenavista 124';
    const waTxt = encodeURIComponent(`Hola, soy ${e.inq.contacto} de ${e.inq.negocio} (${e.num}). `);
    $('#waAdmin2').href = `${WA_ADMIN}?text=${waTxt}`;
    pintarInicio(st, e, c); pintarPagos(st, e, c); pintarAvisos(st); pintarReportes(st, e); pintarContrato(e); pintarMensajes(st);
  }

  // ---------- Inicio ----------
  function pintarInicio(st, e, c){
    const primerNombre = e.inq.contacto.replace(/^(Dr\.|Dra\.|Lic\.|Mtra\.|C\.P\.|Don)\s+/, '').split(' ')[0];
    let saldo;
    if(c.estado === 'corriente') saldo = `<small>Tu renta</small><b>Al corriente</b><small>Próximo pago: ${U.fecha(c.proximo)} · ${U.dinero(e.renta)}</small>${est('corriente', 'Todo en orden')}`;
    else if(c.estado === 'por_confirmar') saldo = `<small>Avisaste un pago de</small><b>${U.dinero(c.porConfirmar.monto)}</b><small>Administración lo está revisando</small>${est('por_confirmar', 'Por confirmar')}`;
    else if(c.estado === 'atrasado') saldo = `<small>Saldo pendiente</small><b>${U.dinero(c.total)}</b><small>Venció el ${U.fecha(c.vencidos[0].vence)}</small>${est('atrasado', `${c.diasAtraso} ${c.diasAtraso === 1 ? 'día' : 'días'} de atraso`)}`;
    else saldo = `<small>Renta de ${U.nombreMes(c.adeudos[0].mes).split(' ')[0].toLowerCase()}</small><b>${U.dinero(c.total)}</b><small>Pagar a más tardar el ${U.fecha(c.adeudos[0].vence)}</small>${est('pendiente', 'Por pagar')}`;
    $('#hero').innerHTML = `<div><h2>Hola, ${U.esc(primerNombre)}</h2><p>${U.esc(e.inq.negocio)} · ${e.num}, ${e.piso.toLowerCase()}</p></div><div class="saldo">${saldo}</div>`;
    const recientes = avisosVisibles(st).slice(0, 2);
    $('#avisosInicio').innerHTML = recientes.length ? recientes.map(a => tarjetaAviso(a, st)).join('') : '<div class="vacio">No hay avisos.</div>';
    // Paquetes que esperan en recepción
    const paq = st.paquetes.filter(q => q.espacio === miId && !q.recogido);
    const cuando = q => { const d = U.diasEntre(q.fecha, U.hoyIso()); return (d <= 0 ? 'hoy' : d === 1 ? 'ayer' : 'el ' + U.fechaCorta(q.fecha)) + ' a las ' + new Date(q.ts).toLocaleTimeString('es-MX', { hour:'numeric', minute:'2-digit' }); };
    $('#paqInicio').innerHTML = paq.length ? `<div class="paq-aviso"><span class="paq-ico">📦</span><div><b>${paq.length === 1 ? 'Tienes un paquete en recepción' : `Tienes ${paq.length} paquetes en recepción`}</b>${paq.map(q => `<span>${q.desc ? U.esc(q.desc) + ' · ' : ''}llegó ${cuando(q)}</span>`).join('')}</div></div>` : '';
    const nuevos = st.mensajes.filter(m => m.espacio === miId && m.de === 'admin' && !m.leido);
    $('#msjInicio').innerHTML = nuevos.length ? `<button class="msj-nuevo" type="button" data-ir="mensajes"><b>💬 Administración te escribió</b><span>"${U.esc(nuevos[nuevos.length - 1].texto)}"</span><em>Ver mensaje →</em></button>` : '';
    const vistos = leerVistos();
    const sinLeer = avisosVisibles(st).filter(a => !vistos.has(a.id)).length;
    $('#bAvisos').hidden = !sinLeer; $('#bAvisos').textContent = sinLeer;
  }
  const CLAVE_QUITADOS = 'demoAdminBV.avisosQuitados';
  let verQuitados = false;
  function leerQuitados(){ try { return new Set(JSON.parse(localStorage.getItem(CLAVE_QUITADOS + '.' + miId)) || []); } catch(_){ return new Set(); } }
  function ponerQuitado(id, quitar){
    const q = leerQuitados(); quitar ? q.add(id) : q.delete(id);
    try { localStorage.setItem(CLAVE_QUITADOS + '.' + miId, JSON.stringify([...q])); } catch(_){}
    pintar();
  }
  // Los borrados para siempre ya no se ven ni en "Avisos que quitaste". Los vencidos se van solos para todos.
  const CLAVE_BORRADOS = 'demoAdminBV.avisosBorrados';
  function leerBorrados(){ try { return new Set(JSON.parse(localStorage.getItem(CLAVE_BORRADOS + '.' + miId)) || []); } catch(_){ return new Set(); } }
  function borrarParaSiempre(ids){
    const b = leerBorrados(), q = leerQuitados();
    ids.forEach(id => { b.add(id); q.delete(id); });
    try { localStorage.setItem(CLAVE_BORRADOS + '.' + miId, JSON.stringify([...b])); localStorage.setItem(CLAVE_QUITADOS + '.' + miId, JSON.stringify([...q])); } catch(_){}
    pintar();
  }
  const vivos = st => { const b = leerBorrados(); return st.avisos.filter(a => E.avisoVigente(a) && !b.has(a.id)); };
  const avisosVisibles = st => { const q = leerQuitados(); return vivos(st).filter(a => !q.has(a.id)); };
  function tarjetaAviso(a, st, quitado){
    const mias = st.mensajes.filter(m => m.espacio === miId && m.de === 'inq' && m.sobre && m.sobre.tipo === 'aviso' && m.sobre.id === a.id);
    if(quitado) return `<div class="tarjeta quitado"><h4>${U.esc(a.titulo)}</h4><div class="meta">${U.fecha(a.fecha)}</div>
      <div class="acc"><button class="btn btn-borde btn-chico" type="button" data-mostrar-aviso="${a.id}">Volver a mostrar</button><button class="btn btn-texto" type="button" data-borrar-aviso="${a.id}" style="color:var(--rojo)">Borrar para siempre</button></div></div>`;
    return `<div class="tarjeta ${a.importante ? 'importante' : ''}"><button class="quitar-aviso" type="button" data-quitar-aviso="${a.id}" aria-label="Quitar este aviso" title="Quitar">${ic('cerrar')}</button><h4>${U.esc(a.titulo)}${!leerVistos().has(a.id) ? '<span class="nueva-tag">NUEVO</span>' : ''}</h4>
    <div class="meta">${U.fecha(a.fecha)}${a.importante ? ' · importante' : ''}</div><p>${U.esc(a.texto)}</p>
    ${mias.length ? `<p class="ya-resp">✓ Le respondiste a administración: "${U.esc(mias[mias.length - 1].texto)}"</p>` : ''}
    <div class="acc">${mias.length ? '' : `<button class="btn btn-borde btn-chico" type="button" data-enterado="${a.id}">👍 Enterado</button>`}<button class="btn btn-borde btn-chico" type="button" data-resp-aviso="${a.id}">${mias.length ? 'Escribir algo más' : 'Responder o preguntar'}</button></div></div>`;
  }
  function leerVistos(){ try { return new Set(JSON.parse(localStorage.getItem(CLAVE_VISTOS + '.' + miId)) || []); } catch(_){ return new Set(); } }
  function marcarVistos(){ try { localStorage.setItem(CLAVE_VISTOS + '.' + miId, JSON.stringify(E.cargar().avisos.map(a => a.id))); } catch(_){} }

  // ---------- Pagos ----------
  let fotoComprobante = null;   // la foto que eligió (ya reducida) mientras llena "Ya pagué"
  document.addEventListener('click', ev => {
    const b = ev.target.closest('[data-copiar]');
    if(b) I.copiar(b.dataset.copiar).then(ok => toast(ok ? 'Copiado ✓ Ya lo puedes pegar en tu app del banco' : 'No se pudo copiar; escríbelo a mano'));
  });
  function pintarPagos(st, e, c){
    const pendientes = c.adeudos.filter(a => !a.porConfirmar);
    const meses = pendientes.length ? pendientes.map(a => a.mes) : [U.sumarMeses(U.mesActual(), 1)];
    const cont = $('#yaPagueCampos');
    if(c.estado === 'por_confirmar' && !pendientes.length){
      cont.innerHTML = `<div class="vacio">${ic('reloj')} Ya avisaste tu pago de ${U.dinero(c.porConfirmar.monto)}. En cuanto administración lo confirme, aquí aparece tu recibo.</div>`;
    } else {
      cont.innerHTML = `<div class="campos">
        <div class="campo"><label for="ypMes">Mes que pagaste</label><select id="ypMes">${meses.map(m => `<option value="${m}">${U.nombreMes(m)}</option>`).join('')}</select></div>
        <div class="campo"><label for="ypMonto">Monto</label><input class="pesos" id="ypMonto" type="text" inputmode="numeric" autocomplete="off" value="${U.miles(e.renta)}"></div>
        <div class="campo"><label for="ypMetodo">¿Cómo pagaste?</label><select id="ypMetodo"><option value="transferencia">Transferencia</option><option value="efectivo">Efectivo en recepción</option></select></div>
        <div class="campo"><label for="ypRef">Referencia o folio</label><input id="ypRef" placeholder="Ej. SPEI 123456"></div>
        <div class="campo ancho"><label>Foto del comprobante <span class="opc">(si pagaste por transferencia)</span></label>
          <label class="subir-foto"><input id="ypFoto" type="file" accept="image/*" hidden>${fotoComprobante ? 'Cambiar foto' : '📷 Subir foto o captura'}</label>
          ${fotoComprobante ? `<div class="foto-vista"><img src="${fotoComprobante}" alt="Comprobante"><button type="button" class="btn btn-texto" data-quitar-foto>Quitar</button></div>` : ''}</div>
      </div><div class="dlg-acc"><button class="btn btn-main" type="submit">Avisar que ya pagué</button></div>`;
      $('#ypFoto').addEventListener('change', async ev => {
        const f = ev.target.files[0];
        if(!f) return;
        try { fotoComprobante = await I.leerFoto(f); } catch(_){ toast('No se pudo leer esa imagen. Prueba con una captura de pantalla.'); return; }
        pintarPagos(E.cargar(), E.espacio(E.cargar(), miId), E.estadoCuenta(E.cargar(), miId));
      });
      const q = cont.querySelector('[data-quitar-foto]');
      if(q) q.addEventListener('click', () => { fotoComprobante = null; pintar(); });
    }
    // Datos para pagar (con botón de copiar). El concepto es su número de local u oficina, para que administración sepa de quién es.
    const P = E.EDIFICIO.pago;
    $('#comoPagar').innerHTML = `
      <div class="pago-dato"><small>Banco</small><b>${U.esc(P.banco)}</b></div>
      <div class="pago-dato"><small>A nombre de</small><b>${U.esc(P.titular)}</b></div>
      <div class="pago-dato"><small>CLABE</small><b class="clabe">${P.clabe.replace(/(\d{4})(?=\d)/g, '$1 ')}</b><button type="button" class="btn btn-borde btn-chico" data-copiar="${P.clabe}">Copiar</button></div>
      <div class="pago-dato destacado"><small>En el concepto escribe</small><b>${e.num}</b><button type="button" class="btn btn-borde btn-chico" data-copiar="${e.num}">Copiar</button></div>
      <div class="pago-dato"><small>En efectivo</small><b>${U.esc(P.efectivo)}</b></div>
      ${P.ejemplo ? '<p class="nota-ej">Datos de ejemplo para el demo.</p>' : ''}`;
    const pagos = st.pagos.filter(p => p.espacio === miId).sort((a, b) => b.periodo.localeCompare(a.periodo));
    $('#tablaMisPagos').innerHTML = `<thead><tr><th>Mes</th><th>Estado</th><th class="num">Monto</th><th></th></tr></thead><tbody>${
      c.adeudos.filter(a => !a.porConfirmar).map(a => `<tr><td>${U.nombreMes(a.mes)}</td><td>${est(a.vencido ? 'atrasado' : 'pendiente', a.vencido ? 'Vencido' : 'Por pagar')}<span class="sub">Vence ${U.fechaCorta(a.vence)}</span></td><td class="num">${U.dinero(a.monto)}</td><td></td></tr>`).join('') +
      pagos.map(p => `<tr><td>${U.nombreMes(p.periodo)}</td><td>${p.estado === 'pagado' ? est('pagado', 'Pagado') + `<span class="sub">${U.fechaCorta(p.fecha)} · ${p.metodo}</span>` : est('por_confirmar', 'Por confirmar') + (p.comprobante ? '<span class="sub">Comprobante enviado</span>' : '')}</td>
        <td class="num">${U.dinero(p.monto)}</td><td>${p.estado === 'pagado' ? `<div class="acc"><button class="btn btn-borde btn-chico" type="button" data-recibo="${p.id}">Recibo</button></div>` : ''}</td></tr>`).join('')
    }</tbody>`;
    $('#tablaMisPagos').querySelectorAll('[data-recibo]').forEach(b => b.addEventListener('click', () => {
      const p = E.cargar().pagos.find(x => x.id === b.dataset.recibo); if(p) I.recibo(p);
    }));
  }
  $('#formYaPague').addEventListener('submit', ev => {
    ev.preventDefault();
    const mes = $('#ypMes'), monto = U.numero(($('#ypMonto') || {}).value);
    if(!mes || !(monto > 0)){ $('#ypErr').textContent = 'Revisa el monto.'; $('#ypErr').hidden = false; return; }
    $('#ypErr').hidden = true;
    E.avisarPago({ espacio:miId, periodo:mes.value, monto, metodo:$('#ypMetodo').value, referencia:$('#ypRef').value.trim(), comprobante:fotoComprobante });
    fotoComprobante = null;
    toast('Listo, avisamos a administración. Te llegará tu recibo cuando lo confirmen.');
  });

  // ---------- Avisos ----------
  function pintarAvisos(st){
    const vis = avisosVisibles(st), q = leerQuitados(), quitados = vivos(st).filter(a => q.has(a.id));
    $('#listaAvisos').innerHTML = (vis.length ? vis.map(a => tarjetaAviso(a, st)).join('') : `<div class="vacio">${quitados.length ? 'Ya quitaste todos los avisos.' : 'No hay avisos.'}</div>`) +
      (quitados.length ? `<button class="btn btn-texto ver-quitados" type="button" data-ver-quitados>${verQuitados ? 'Ocultar' : 'Ver'} avisos que quitaste (${quitados.length})</button>` +
        (verQuitados ? quitados.map(a => tarjetaAviso(a, st, true)).join('') + (quitados.length > 1 ? `<button class="btn btn-texto" type="button" data-borrar-todos style="color:var(--rojo)">Borrar todos para siempre</button>` : '') : '') : '');
  }

  // ---------- Mensajes con administración ----------
  // Paso 1: el tema (con opciones según el tema). Paso 2: el mensaje. Una falla también queda como reporte en "Reportar falla".
  const CATS = [
    { tipo:'renta', ico:'dinero', titulo:'Mi renta', sub:'Pagos, saldo, datos para transferir',
      sug:['Ya pagué, les mando mi comprobante', 'Voy a pagar unos días después', '¿Me confirman cuánto debo?', '¿Me pasan los datos para transferir?'] },
    { tipo:'falla', ico:'herramienta', titulo:'Una falla', sub:'Agua, luz, puerta, limpieza…' },
    { tipo:'evento', ico:'reloj', titulo:'Algo que va a pasar', sub:'Visitas, mudanza, trabajos, cierre' },
    { tipo:'contrato', ico:'contrato', titulo:'Mi contrato', sub:'Renovar, cambios, dudas',
      sug:['Quiero renovar mi contrato', 'No voy a renovar', 'Quiero cambiarme de oficina', 'Tengo una duda de mi contrato'] },
    { tipo:'otro', ico:'mas', titulo:'Otra cosa', sub:'Cualquier otra duda o comentario' },
  ];
  const FALLAS = ['Agua o fuga', 'Luz o contactos', 'Puerta o chapa', 'Baño', 'Limpieza', 'Internet', 'Otra'];
  const EVENTOS = ['Visita o proveedor', 'Mudanza o meter muebles', 'Trabajos en mi oficina', 'Voy a cerrar unos días', 'Otra cosa'];
  let tema = null;          // tipo elegido en el paso 1
  let respAviso = null;     // si está respondiendo un aviso del edificio
  let det = { falla:'', donde:'mio', urgente:false, evento:'', cuando:'' };
  const enMensajes = () => !$('[data-vista="mensajes"]').hidden;
  const cat = t => CATS.find(c => c.tipo === t);
  const chips = (lista, actual, attr) => `<div class="temas">${lista.map(x => `<button type="button" ${attr}="${U.esc(x)}" aria-pressed="${x === actual}">${U.esc(x)}</button>`).join('')}</div>`;

  function pintarMensajes(st){
    if(enMensajes()) E.marcarLeidos(miId, 'inq');
    const ms = st.mensajes.filter(m => m.espacio === miId).sort((a, b) => a.ts - b.ts);
    const chat = $('#chatInq');
    chat.innerHTML = ms.length ? ms.map(m => I.burbuja(m, 'inq')).join('') : '<p class="chat-vacio">Aquí verás tus mensajes con administración.</p>';
    chat.scrollTop = chat.scrollHeight;
    pintarNuevo();
    const sinLeer = enMensajes() ? 0 : ms.filter(m => m.de === 'admin' && !m.leido).length;
    ['#bMsj', '#bMsj2'].forEach(x => { $(x).hidden = !sinLeer; $(x).textContent = sinLeer; });
  }
  function pintarNuevo(){
    $('#respAviso').innerHTML = respAviso ? `<div class="resp-a">${ic('megafono')}<span>Respondes al aviso <b>${U.esc(respAviso.titulo)}</b></span><button type="button" class="btn btn-texto" data-sin-aviso>Quitar</button></div>` : '';
    $('#sobreInq').innerHTML = CATS.map(c => `<button type="button" class="cat" data-cat="${c.tipo}" aria-pressed="${tema === c.tipo}"><span class="cat-ico">${ic(c.ico)}</span><span><b>${c.titulo}</b><small>${c.sub}</small></span></button>`).join('');
    const c = cat(tema);
    let h = '';
    if(c && c.sug) h = `<p class="det-lbl">Puedes empezar con:</p>${chips(c.sug, '', 'data-sug')}`;
    if(tema === 'renta') h += `<p class="det-nota">¿Ya pagaste? Avísalo en <button type="button" class="btn-texto" data-ir-pagos>Mis pagos → Ya pagué</button> y sube tu comprobante.</p>`;
    if(tema === 'falla') h = `<p class="det-lbl">¿Qué falla?</p>${chips(FALLAS, det.falla, 'data-falla')}
      <p class="det-lbl">¿Dónde?</p><div class="temas"><button type="button" data-donde="mio" aria-pressed="${det.donde === 'mio'}">En mi ${miEsp().tipo === 'local' ? 'local' : 'oficina'}</button><button type="button" data-donde="comun" aria-pressed="${det.donde === 'comun'}">Áreas comunes</button></div>
      <label class="check urgente"><input type="checkbox" data-urgente ${det.urgente ? 'checked' : ''}> Es urgente</label>`;
    if(tema === 'evento') h = `<p class="det-lbl">¿Qué va a pasar?</p>${chips(EVENTOS, det.evento, 'data-evento')}
      <div class="campo" style="margin-top:.8rem"><label for="msjCuando">¿Cuándo?</label><input id="msjCuando" type="date" value="${det.cuando}"></div>`;
    $('#msjDetalle').innerHTML = h ? `<div class="detalle">${h}</div>` : '';
    $('#msjTxt').placeholder = { renta:'Ej. Esta semana pago, el viernes les mando el comprobante.', falla:'Cuéntanos qué pasa y desde cuándo.',
      evento:'Ej. El sábado viene un proveedor a instalar internet, de 10 a 12.', contrato:'Escribe tu duda o lo que necesitas.' }[tema] || 'Escribe aquí tu mensaje';
  }
  const miEsp = () => E.espacio(E.cargar(), miId);
  function escribir(nuevoTema, aviso){
    tema = nuevoTema; respAviso = aviso || null;
    irA('mensajes');
    $('#formMsj').scrollIntoView({ behavior:'smooth', block:'start' });
    $('#msjTxt').focus({ preventScroll:true });
  }
  // Clics dentro del formulario (tema, opciones, sugerencias)
  $('#formMsj').addEventListener('click', ev => {
    const b = ev.target.closest('button'); if(!b) return;
    if(b.dataset.cat){ tema = b.dataset.cat; det = { falla:'', donde:'mio', urgente:false, evento:'', cuando:'' }; pintarNuevo(); }
    else if(b.dataset.sug){ $('#msjTxt').value = b.dataset.sug; $('#msjTxt').focus(); }
    else if(b.dataset.falla){ det.falla = b.dataset.falla; pintarNuevo(); }
    else if(b.dataset.donde){ det.donde = b.dataset.donde; pintarNuevo(); }
    else if(b.dataset.evento){ det.evento = b.dataset.evento; pintarNuevo(); }
    else if('sinAviso' in b.dataset){ respAviso = null; pintarNuevo(); }
    else if('irPagos' in b.dataset){ irA('pagos'); }
  });
  $('#formMsj').addEventListener('change', ev => {
    if(ev.target.matches('[data-urgente]')) det.urgente = ev.target.checked;
    if(ev.target.id === 'msjCuando') det.cuando = ev.target.value;
  });
  $('#formMsj').addEventListener('submit', ev => {
    ev.preventDefault();
    let texto = $('#msjTxt').value.trim();
    // Si eligió la falla o lo que va a pasar, el mensaje se puede mandar aunque no escriba nada.
    if(!texto && tema === 'falla' && det.falla) texto = `Reporto una falla: ${det.falla.toLowerCase()}.`;
    if(!texto && tema === 'evento' && det.evento) texto = `Les aviso: ${det.evento.toLowerCase()}.`;
    if(!texto){ $('#msjErr').hidden = false; return; }
    $('#msjErr').hidden = true;
    const cuando = det.cuando ? U.fechaCorta(det.cuando) : '';
    let sobre = null, extra = '';
    if(respAviso) sobre = { tipo:'aviso', id:respAviso.id, titulo:respAviso.titulo };
    else if(tema === 'renta') sobre = { tipo:'renta', titulo:'Mi renta' };
    else if(tema === 'contrato') sobre = { tipo:'contrato', titulo:'Mi contrato' };
    else if(tema === 'evento') sobre = { tipo:'evento', titulo:[det.evento || 'Aviso', cuando].filter(Boolean).join(' · ') };
    else if(tema === 'falla'){
      sobre = { tipo:'falla', titulo:[det.falla || 'Falla', det.donde === 'comun' ? 'áreas comunes' : '', det.urgente ? 'urgente' : ''].filter(Boolean).join(' · ') };
      E.crearReporte({ titulo:(det.falla && det.falla !== 'Otra' ? det.falla : texto.slice(0, 50)) + (det.urgente ? ' (urgente)' : ''),
        espacio:det.donde === 'comun' ? 'comun' : miId, detalle:texto, origen:'inquilino', de:miId });
      extra = ' También quedó en "Mis reportes".';
    }
    if(cuando && tema === 'evento') texto += ` (${cuando})`;
    $('#msjTxt').value = '';
    tema = null; respAviso = null; det = { falla:'', donde:'mio', urgente:false, evento:'', cuando:'' };
    E.mandarMensaje({ espacio:miId, de:'inq', texto, sobre });
    toast('Mensaje enviado. Administración te contesta aquí.' + extra);
  });
  document.addEventListener('click', ev => {
    const t = ev.target;
    const a = id => E.cargar().avisos.find(x => x.id === id);
    const ent = t.closest('[data-enterado]'), resp = t.closest('[data-resp-aviso]'), ir = t.closest('#msjInicio [data-ir]');
    if(ent){ const x = a(ent.dataset.enterado); if(x){ E.mandarMensaje({ espacio:miId, de:'inq', texto:'Enterado ✓', sobre:{ tipo:'aviso', id:x.id, titulo:x.titulo } }); toast('Listo, administración ya sabe que lo leíste ✓'); } }
    if(resp){ const x = a(resp.dataset.respAviso); if(x) escribir(null, x); }
    if(t.closest('[data-preguntar-renta]')) escribir('renta');
    if(ir) irA('mensajes');
    const qa = t.closest('[data-quitar-aviso]'), ma = t.closest('[data-mostrar-aviso]');
    if(qa){ ponerQuitado(qa.dataset.quitarAviso, true); toast('Aviso quitado. Lo puedes volver a ver abajo, en "Avisos que quitaste".'); }
    if(ma){ ponerQuitado(ma.dataset.mostrarAviso, false); }
    if(t.closest('[data-ver-quitados]')){ verQuitados = !verQuitados; pintar(); }
    const ba = t.closest('[data-borrar-aviso]');
    if(ba && confirm('¿Borrar este aviso para siempre? Ya no lo vas a volver a ver.')){ borrarParaSiempre([ba.dataset.borrarAviso]); toast('Aviso borrado para siempre'); }
    if(t.closest('[data-borrar-todos]') && confirm('¿Borrar para siempre todos los avisos que quitaste?')){ borrarParaSiempre([...leerQuitados()]); verQuitados = false; toast('Listo, se borraron para siempre'); }
  });

  // ---------- Reportes ----------
  function pintarReportes(st, e){
    const sel = $('#rDonde');
    if(!sel.options.length) sel.innerHTML = `<option value="${e.id}">Mi ${e.tipo === 'local' ? 'local' : 'oficina'} (${e.num})</option><option value="comun">Áreas comunes (pasillos, escaleras, baños)</option>`;
    const mios = st.reportes.filter(r => r.espacio === miId || (r.origen === 'inquilino' && r.de === miId));
    $('#misReportes').innerHTML = mios.length ? mios.map(r => `<div class="tarjeta"><div class="tarjeta-top"><div><h4>${U.esc(r.titulo)}</h4><div class="meta">${U.fechaCorta(r.fecha)}${r.espacio === 'comun' ? ' · áreas comunes' : ''}</div></div>
      ${est(r.estado === 'pendiente' ? 'pendiente_r' : r.estado, r.estado === 'pendiente' ? 'Recibido' : E.ESTADOS_REPORTE[r.estado])}</div>${r.detalle ? `<p>${U.esc(r.detalle)}</p>` : ''}</div>`).join('')
      : '<div class="vacio">No has hecho reportes.</div>';
  }
  $('#formReporte').addEventListener('submit', ev => {
    ev.preventDefault();
    const titulo = $('#rTit').value.trim();
    if(!titulo){ $('#rErr').hidden = false; return; }
    $('#rErr').hidden = true;
    E.crearReporte({ titulo, espacio:$('#rDonde').value, detalle:$('#rDet').value.trim(), origen:'inquilino', de:miId });
    $('#formReporte').reset();
    toast('Reporte enviado a administración');
  });

  // ---------- Contrato ----------
  function pintarContrato(e){
    const dias = U.diasEntre(U.hoyIso(), e.inq.fin);
    $('#contratoSub').textContent = `${e.num} · ${e.piso}`;
    $('#fichaContrato').innerHTML = `
      <div><small>Inicio</small><b>${U.fecha(e.inq.inicio)}</b></div>
      <div><small>Vence</small><b>${U.fecha(e.inq.fin)}</b>${dias <= 60 ? ` <span class="est est-pendiente">en ${dias} días</span>` : ''}</div>
      <div><small>Renta mensual</small><b>${U.dinero(e.renta)}</b></div>
      <div><small>Día de pago</small><b>Día ${e.inq.diaPago} de cada mes</b></div>
      <div><small>Depósito en garantía</small><b>${U.dinero(e.inq.deposito)}</b></div>
      <div><small>Titular</small><b>${U.esc(e.inq.contacto)}</b></div>`;
  }

  // Cambios hechos por administración (pagos confirmados, avisos nuevos, reportes resueltos) se ven al instante.
  let avisosConocidos = new Set(E.cargar().avisos.map(a => a.id));
  let msjConocidos = new Set(E.cargar().mensajes.map(m => m.id));
  let paqConocidos = new Set(E.cargar().paquetes.map(q => q.id));
  window.addEventListener('storage', ev => {
    if(ev.key !== 'demoAdminBV.v1') return;
    const st = E.cargar();
    st.avisos.filter(a => !avisosConocidos.has(a.id)).forEach(a => toast('Nuevo aviso: ' + a.titulo));
    avisosConocidos = new Set(st.avisos.map(a => a.id));
    if(miId) st.mensajes.filter(m => !msjConocidos.has(m.id) && m.espacio === miId && m.de === 'admin').forEach(m => toast('💬 Administración: ' + m.texto));
    msjConocidos = new Set(st.mensajes.map(m => m.id));
    if(miId && st.paquetes.some(q => !paqConocidos.has(q.id) && q.espacio === miId)) toast('📦 Llegó un paquete para ti. Está en recepción.');
    paqConocidos = new Set(st.paquetes.map(q => q.id));
    if(!miId) llenarSelector();
    pintar();
  });
  window.addEventListener('edificio:cambio', pintar);

  try { const s = sessionStorage.getItem(CLAVE_SESION); if(s) entrar(s); } catch(_){}
})();
