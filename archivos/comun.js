// Piezas que usan el panel de administración y el portal de inquilinos: ventanas, avisos, recibos e íconos.
window.UI = (function(){
  const E = window.Edificio, U = E.util;
  const $ = s => document.querySelector(s);

  const ICONOS = {
    casa:'<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/>',
    edificio:'<rect x="5" y="3" width="14" height="18" rx="1.5"/><path d="M9 7h1M14 7h1M9 11h1M14 11h1M9 15h1M14 15h1M11 21v-3h2v3"/>',
    dinero:'<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6.5 9.5v.01M17.5 14.5v.01"/>',
    grafica:'<path d="M3 20h18"/><path d="M6 16v-5M11 16V7M16 16v-8"/>',
    contrato:'<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/><path d="M10 13h6M10 17h4"/>',
    persona:'<circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>',
    herramienta:'<path d="M14.5 6.5a4 4 0 0 0-5.3 5.3L4 17l3 3 5.2-5.2a4 4 0 0 0 5.3-5.3l-2.5 2.5-2.5-.5-.5-2.5z"/>',
    megafono:'<path d="M4 10v4h3l7 4V6L7 10z"/><path d="M17.5 9a4 4 0 0 1 0 6"/>',
    ajustes:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
    flecha:'<path d="M9 6l6 6-6 6"/>',
    alerta:'<path d="M12 4 2.5 20h19z"/><path d="M12 10v4M12 17v.01"/>',
    check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    reloj:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    tel:'<path d="M5 4h3.5l1.7 4.3-2.2 1.4a11 11 0 0 0 6.3 6.3l1.4-2.2L20 15.5V19a1.5 1.5 0 0 1-1.6 1.5A16.5 16.5 0 0 1 3.5 5.6 1.5 1.5 0 0 1 5 4Z"/>',
    recibo:'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
    salir:'<path d="M15 4h4v16h-4"/><path d="M10 8l-4 4 4 4M6 12h10"/>',
    cerrar:'<path d="M6 6l12 12M18 6 6 18"/>',
    mas:'<path d="M12 5v14M5 12h14"/>',
  };
  const ic = (n, cls) => `<svg class="ico${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true">${ICONOS[n] || ''}</svg>`;
  const est = (clave, texto) => `<span class="est est-${clave}">${U.esc(texto)}</span>`;

  // Ventana única que se rellena según lo que se abre.
  function dialogo(html, alAbrir){
    let d = $('#dlg');
    if(!d){
      d = document.createElement('dialog');
      d.id = 'dlg';
      d.innerHTML = '<div class="dlg" id="dlgBody"></div>';
      document.body.appendChild(d);
      d.addEventListener('click', e => { if(e.target === d || e.target.closest('[data-cerrar]')) d.close(); });
    }
    $('#dlgBody').innerHTML = `<button class="cerrar" type="button" data-cerrar aria-label="Cerrar">${ic('cerrar')}</button>` + html;
    if(!d.open) d.showModal();
    $('#dlgBody').scrollTop = 0;
    if(alAbrir) alAbrir($('#dlgBody'), d);
    return d;
  }
  const cerrarDialogo = () => { const d = $('#dlg'); if(d && d.open) d.close(); };

  let tToast;
  // accion (opcional): { txt:'Deshacer', fn } pone un botón en el aviso, por ejemplo para recuperar lo que se acaba de borrar.
  function toast(txt, accion){
    let t = $('#toast');
    if(!t){ t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = txt;
    if(accion){
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'toast-acc'; b.textContent = accion.txt;
      b.addEventListener('click', () => { t.classList.remove('ver'); accion.fn(); });
      t.appendChild(b);
    }
    t.classList.add('ver');
    clearTimeout(tToast);
    tToast = setTimeout(() => t.classList.remove('ver'), accion ? 7000 : 4500);
  }

  // Cantidad con letra, como en los recibos de México: 16000 → "Dieciséis mil pesos 00/100 M.N."
  function conLetra(monto){
    const UNI = ['cero','uno','dos','tres','cuatro','cinco','seis','siete','ocho','nueve','diez','once','doce','trece','catorce','quince','dieciséis','diecisiete','dieciocho','diecinueve',
      'veinte','veintiuno','veintidós','veintitrés','veinticuatro','veinticinco','veintiséis','veintisiete','veintiocho','veintinueve'];
    const DEC = ['','','','treinta','cuarenta','cincuenta','sesenta','setenta','ochenta','noventa'];
    const CEN = ['','ciento','doscientos','trescientos','cuatrocientos','quinientos','seiscientos','setecientos','ochocientos','novecientos'];
    const d2 = n => n < 30 ? UNI[n] : DEC[Math.floor(n / 10)] + (n % 10 ? ' y ' + UNI[n % 10] : '');
    const d3 = n => n === 100 ? 'cien' : [CEN[Math.floor(n / 100)], n % 100 ? d2(n % 100) : ''].filter(Boolean).join(' ');
    const corto = t => t.replace(/veintiuno$/, 'veintiún').replace(/uno$/, 'un');   // "veintiún mil", "treinta y un pesos"
    function texto(n){
      if(n === 0) return 'cero';
      const mill = Math.floor(n / 1e6), mil = Math.floor(n / 1000) % 1000, resto = n % 1000;
      return [
        mill ? (mill === 1 ? 'un millón' : corto(texto(mill)) + ' millones') : '',
        mil ? (mil === 1 ? 'mil' : corto(d3(mil)) + ' mil') : '',
        resto ? d3(resto) : '',
      ].filter(Boolean).join(' ');
    }
    const pesos = Math.floor(monto), cent = Math.round((monto - pesos) * 100);
    const t = corto(texto(pesos)) + (pesos % 1e6 === 0 && pesos ? ' de' : '');
    return `${t.charAt(0).toUpperCase() + t.slice(1)} ${pesos === 1 ? 'peso' : 'pesos'} ${String(cent).padStart(2, '0')}/100 M.N.`;
  }

  // Hoja del recibo: la misma se ve en la ventana y se imprime sola en tamaño carta.
  function hojaRecibo(pago){
    const st = E.cargar(), e = E.espacio(st, pago.espacio) || { num:'' }, inq = e.inq || {};
    const pesos = n => '$' + Number(n).toLocaleString('es-MX', { minimumFractionDigits:2, maximumFractionDigits:2 });
    const fila = (k, v) => v ? `<tr><th>${k}</th><td>${v}</td></tr>` : '';
    return `<div class="rc">
      <div class="rc-top">
        <div class="rc-edif"><img src="archivos/logo.svg" alt=""><div><b>${E.EDIFICIO.nombre}</b><span>${E.EDIFICIO.direccion}</span><span>Tel. ${E.EDIFICIO.tel} · buenavista124.com</span></div></div>
        <div class="rc-folio"><small>Recibo de pago</small><b>${pago.folio || '—'}</b><span>${U.fecha(pago.fecha)}</span></div>
      </div>
      <div class="rc-monto"><small>Recibimos la cantidad de</small><b>${pesos(pago.monto)} <i>MXN</i></b><span>(${conLetra(pago.monto)})</span></div>
      <table class="rc-datos">
        ${fila('Recibimos de', U.esc(inq.contacto || inq.negocio || ''))}
        ${inq.negocio && inq.negocio !== inq.contacto ? fila('Negocio', U.esc(inq.negocio)) : ''}
        ${fila('Espacio', e.num)}
        ${fila('Concepto', 'Renta de ' + U.nombreMes(pago.periodo).toLowerCase())}
        ${fila('Forma de pago', pago.metodo === 'transferencia' ? 'Transferencia' : pago.metodo === 'efectivo' ? 'Efectivo' : U.esc(pago.metodo))}
        ${fila('Referencia', U.esc(pago.referencia || ''))}
        ${fila('Fecha de pago', U.fecha(pago.fecha))}
      </table>
      <div class="rc-firma"><span></span>Recibió · Administración ${E.EDIFICIO.nombre}</div>
      <p class="rc-pie">Este recibo ampara únicamente el pago de renta indicado arriba. Consérvelo para cualquier aclaración.</p>
    </div>`;
  }

  // Recibo de un pago: se ve en la ventana; "Guardar PDF" imprime solo la hoja (sin el resto de la página).
  function recibo(pago){
    const st = E.cargar(), e = E.espacio(st, pago.espacio) || { num:'' }, inq = e.inq || {};
    const wa = inq.tel ? `https://wa.me/52${inq.tel}?text=${encodeURIComponent(`Hola ${inq.contacto || ''}, le confirmamos su pago de renta de ${U.nombreMes(pago.periodo).toLowerCase()} (${e.num}) por ${U.dinero(pago.monto)}. Folio ${pago.folio}. ¡Gracias! — Administración ${E.EDIFICIO.nombre}`)}` : '';
    const html = `
      <h3>Recibo de pago</h3>
      <p class="sub">Así queda la hoja. Para el PDF, toca "Guardar PDF o imprimir" y luego "Guardar en Archivos" o "Compartir".</p>
      <div class="rc-marco">${hojaRecibo(pago)}</div>
      <div class="dlg-acc">
        ${wa ? `<a class="btn btn-wa" target="_blank" rel="noopener" href="${wa}">Avisarle por WhatsApp</a>` : ''}
        <button class="btn btn-main" type="button" data-imprimir>${ic('recibo')} Guardar PDF o imprimir</button>
      </div>`;
    dialogo(html, body => body.querySelector('[data-imprimir]').addEventListener('click', () => imprimirRecibo(pago)));
  }
  function imprimirRecibo(pago){
    let hoja = $('#hojaRecibo');
    if(!hoja){ hoja = document.createElement('div'); hoja.id = 'hojaRecibo'; document.body.appendChild(hoja); }
    hoja.innerHTML = hojaRecibo(pago);
    cerrarDialogo();   // la ventana abierta se imprimiría encima
    document.documentElement.classList.add('imprimiendo');
    const titulo = document.title;
    document.title = `Recibo ${pago.folio || ''} · ${E.EDIFICIO.nombre}`;   // nombre sugerido del PDF
    let listo = false;
    const fin = () => { if(listo) return; listo = true; document.documentElement.classList.remove('imprimiendo'); document.title = titulo; recibo(pago); };
    window.addEventListener('afterprint', fin, { once:true });
    const img = hoja.querySelector('img');
    const ir = () => { window.print(); setTimeout(fin, 1500); };   // por si el navegador no avisa al terminar
    if(img && !img.complete){ img.onload = img.onerror = ir; } else ir();
  }

  // Pestañas con su vista
  function pestanas(alCambiar){
    document.querySelectorAll('[data-tab]').forEach(t => t.addEventListener('click', () => irA(t.dataset.tab)));
    // Cada pestaña recuerda hasta dónde bajaste.
    const posiciones = {};
    let actual = (document.querySelector('[data-tab][aria-selected="true"]') || {}).dataset?.tab;
    function irA(nombre){
      if(actual) posiciones[actual] = window.scrollY;
      actual = nombre;
      document.querySelectorAll('[data-tab]').forEach(x => x.setAttribute('aria-selected', String(x.dataset.tab === nombre)));
      document.querySelectorAll('[data-vista]').forEach(v => v.hidden = v.dataset.vista !== nombre);
      if(alCambiar) alCambiar(nombre);
      window.scrollTo({ top:posiciones[nombre] || 0, left:0, behavior:'instant' });
    }
    return irA;
  }

  // Campos de dinero: ponen comas mientras escribes (12500 → 12,500) sin mover el cursor.
  document.addEventListener('input', ev => {
    const el = ev.target;
    if(!el.classList || !el.classList.contains('pesos')) return;
    const antes = el.value.slice(0, el.selectionStart).replace(/[^\d]/g, '').length;
    const limpio = el.value.replace(/[^\d]/g, '').replace(/^0+(?=\d)/, '').slice(0, 9);
    el.value = limpio ? Number(limpio).toLocaleString('es-MX') : '';
    let pos = 0, vistos = 0;
    while(pos < el.value.length && vistos < antes){ if(/\d/.test(el.value[pos])) vistos++; pos++; }
    el.setSelectionRange(pos, pos);
  });

  // Mensajes entre administración e inquilinos: globos como de chat.
  // Los tuyos van a la derecha; los de la otra persona, a la izquierda.
  function etiquetaSobre(sb){
    if(!sb) return '';
    const t = U.esc(sb.titulo || '');
    if(sb.tipo === 'aviso') return 'Aviso: ' + t;                                   // respuesta a un aviso del edificio
    if(sb.tipo === 'falla') return t && t !== 'Una falla' ? 'Falla: ' + t : 'Una falla';
    if(sb.tipo === 'evento') return 'Va a pasar: ' + t;
    return { renta:'Renta', contrato:'Contrato' }[sb.tipo] || '';
  }
  function burbuja(m, yoSoy, nombreOtro){
    const d = U.diasEntre(m.fecha, U.hoyIso());
    const hora = new Date(m.ts).toLocaleTimeString('es-MX', { hour:'numeric', minute:'2-digit' });
    const cuando = (d <= 0 ? 'hoy' : d === 1 ? 'ayer' : U.fechaCorta(m.fecha)) + ', ' + hora;
    const quien = m.de === yoSoy ? 'Tú' : nombreOtro || (m.de === 'admin' ? 'Administración' : 'Inquilino');
    const tag = etiquetaSobre(m.sobre);
    return `<div class="burbuja ${m.de === yoSoy ? 'mia' : 'suya'}">${tag ? `<span class="sobre">${tag}</span>` : ''}<p>${U.esc(m.texto)}</p><small>${quien} · ${cuando}</small></div>`;
  }

  // Foto que sube alguien (comprobante, etc.): se achica a máximo 1100 px y se guarda como JPEG, para que no pese.
  function leerFoto(archivo, max = 1100){
    return new Promise((ok, mal) => {
      const lector = new FileReader();
      lector.onerror = mal;
      lector.onload = () => {
        const img = new Image();
        img.onerror = mal;
        img.onload = () => {
          const k = Math.min(1, max / Math.max(img.width, img.height));
          const c = document.createElement('canvas');
          c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          ok(c.toDataURL('image/jpeg', 0.72));
        };
        img.src = lector.result;
      };
      lector.readAsDataURL(archivo);
    });
  }

  // Copiar texto (CLABE, concepto…). En http sin candado el navegador no deja usar el portapapeles moderno: se usa el método viejo.
  function copiar(texto){
    const viejo = () => {
      const t = document.createElement('textarea');
      t.value = texto; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select(); t.setSelectionRange(0, texto.length);
      let listo = false; try { listo = document.execCommand('copy'); } catch(_){}
      t.remove(); return listo;
    };
    if(navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(texto).then(() => true, viejo);
    return Promise.resolve(viejo());
  }

  return { ic, est, dialogo, cerrarDialogo, toast, recibo, conLetra, pestanas, burbuja, etiquetaSobre, leerFoto, copiar, $ };
})();
