// DEMO del sistema de administración del Edificio Buenavista 124 (igual al que está en línea).
// Los números de los espacios son los del edificio; inquilinos, rentas, pagos y gastos son INVENTADOS.
// Todo se guarda en este navegador (localStorage); en la versión real va a la base de datos de Cloudflare con candado.
window.Edificio = (function(){
  const EDIFICIO = { nombre:'Edificio Buenavista 124', direccion:'Buenavista 124, Lindavista, CDMX', tel:'55 7261 2204', pinInquilino:'0000',
    // Datos para pagar la renta que ve cada inquilino en "Mis pagos". INVENTADOS: poner los reales cuando los pase administración.
    pago:{ banco:'BBVA', titular:'Edificio Buenavista 124', clabe:'012180001234567890', efectivo:'En recepción, de lunes a viernes de 9:00 a 18:00', ejemplo:true } };
  const DIAS_PAPELERA = 30;   // lo borrado se queda en la papelera 30 días y luego se borra solo
  // WhatsApp de Marta (dueña) para que administración le escriba. Vacío = el botón no aparece.
  const WA_DUENA = '';
  const DESTINOS = [{ id:'rosa', nombre:'Rosa', wa:'5500000001' }, { id:'santiago', nombre:'Santiago', wa:'5500000002' }];
  // Temas de las notas. Marta → administración (pedir algo) y administración → Marta (avisarle o pedirle permiso).
  // campos: qué más se pregunta (local, monto, mes, concepto). ico: dibujo. sub: explicación corta.
  const TEMAS_NOTA = [
    { t:'Cobrar una renta', ico:'dinero', sub:'Alguien que debe', campos:['local'], para:'admin' },
    { t:'Falta un contrato', ico:'contrato', sub:'Firmar, renovar o entregar', campos:['local'], para:'admin' },
    { t:'Hay que arreglar algo', ico:'herramienta', sub:'Fugas, focos, chapas…', campos:['local'], para:'admin' },
    { t:'Pagar algo', ico:'recibo', sub:'Luz, agua, un proveedor', campos:['concepto', 'monto'], para:'admin' },
    { t:'Llamar a alguien', ico:'tel', sub:'Un inquilino, proveedor…', campos:['local'], para:'admin' },
    { t:'Se pagó una renta', ico:'dinero', sub:'Avísale quién ya pagó', campos:['local', 'mes', 'monto'], para:'duena' },
    { t:'Se pagó un gasto', ico:'recibo', sub:'Luz, agua, limpieza…', campos:['concepto', 'monto'], para:'duena' },
    { t:'Alguien debe', ico:'alerta', sub:'Un atraso que debe saber', campos:['local'], para:'duena' },
    { t:'Contrato', ico:'contrato', sub:'Renovación, firma, fin', campos:['local'], para:'duena' },
    { t:'Arreglo', ico:'herramienta', sub:'Lo que se arregló o falta', campos:['local', 'monto'], para:'duena' },
    { t:'Necesito su permiso', ico:'check', sub:'Algo que ella decide', campos:['monto'], para:'duena' },
    { t:'Otra cosa', ico:'nota', sub:'Cualquier otro tema', campos:['local'], para:'ambos' },
  ];
  const CONCEPTOS_NOTA = ['Luz', 'Agua', 'Limpieza', 'Sueldo', 'Mantenimiento', 'Internet', 'Predial', 'Otro'];

  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const deIso = v => { const [y, m, d] = v.split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
  const hoyIso = () => iso(new Date());
  const mesDe = v => v.slice(0, 7);
  const mesActual = () => mesDe(hoyIso());
  const sumarMeses = (mes, n) => { const d = deIso(mes + '-01'); d.setMonth(d.getMonth() + n); return iso(d).slice(0, 7); };
  const sumarDias = (v, n) => { const d = deIso(v); d.setDate(d.getDate() + n); return iso(d); };
  const diasEntre = (a, b) => Math.round((deIso(b) - deIso(a)) / 86400000);
  const nombreMes = mes => { const t = deIso(mes + '-01').toLocaleDateString('es-MX', { month:'long', year:'numeric' }); return t.charAt(0).toUpperCase() + t.slice(1); };
  const mesCorto = mes => deIso(mes + '-01').toLocaleDateString('es-MX', { month:'short' }).replace('.', '');
  const fecha = v => !v ? 'Sin fecha' : deIso(v).toLocaleDateString('es-MX', { day:'numeric', month:'short', year:'numeric' });
  const fechaCorta = v => !v ? 'Sin fecha' : deIso(v).toLocaleDateString('es-MX', { day:'numeric', month:'short' });
  const dinero = n => '$' + Math.round(n).toLocaleString('es-MX');
  const miles = n => n ? Math.round(n).toLocaleString('es-MX') : '';
  const numero = t => Number(String(t || '').replace(/[^\d]/g, '')) || 0;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  const telBonito = t => String(t).replace(/(\d{2})(\d{4})(\d{4})/, '$1 $2 $3');

  const PISOS = ['Planta baja', 'Piso 2', 'Piso 3'];
  // Los cobros se cuentan desde este mes: lo de antes no está en el sistema (no tenemos el historial de pagos).
  const INICIO_COBROS = sumarMeses(mesActual(), -5);   // en el demo: medio año de historial

  const CATEGORIAS_GASTO = ['Luz áreas comunes', 'Agua', 'Limpieza', 'Recepción (sueldo)', 'Mantenimiento', 'Internet', 'Predial', 'Otros'];
  const ESTADOS_REPORTE = { pendiente:'Pendiente', en_proceso:'En proceso', resuelto:'Resuelto' };
  const ESTADOS_INTERESADO = { nuevo:'Nuevo', contactado:'Contactado', visita:'Visita agendada', rento:'Rentó', descartado:'Descartado' };

  // ---------- Guardado (en este navegador) ----------
  // Igual que la versión en línea, pero sin servidor: todo vive en localStorage. "Cambios" sale de una bitácora local.
  const COLECCIONES_LISTA = ['espacios', 'pagos', 'gastos', 'avisos', 'reportes', 'interesados', 'notas', 'mensajes', 'paquetes', 'papelera', 'archivos', 'pendientes', 'cuadres', 'recados'];
  const CLAVE = 'demoEnLineaBV.v1', CLAVE_BITACORA = 'demoEnLineaBV.bitacora', CLAVE_ARCHIVOS = 'demoEnLineaBV.archivos';
  const SIN_INTERES = ['folio', 'papelera', 'pendientes', 'cuadres', 'notasV2'];
  // En el demo entras como Santiago (ve todo y puede "Ver como" administración o Marta).
  const YO_DEMO = { id:'admin', rol:'admin', nombre:'Santiago', verComo:true, papelera:true, email:'santiago' };
  const NOMBRES_DEMO = { santiago:{ nombre:'Santiago', rol:'admin', yo:true }, rosa:{ nombre:'Administración', rol:'admin', yo:false }, marta:{ nombre:'Marta', rol:'duena', yo:false } };
  let memoria = null, base = {}, yo = null;
  const copia = v => JSON.parse(JSON.stringify(v));
  const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const avisar = (nombre, detalle) => window.dispatchEvent(new CustomEvent(nombre, { detail:detalle }));
  const leerLS = (k, def) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? def : v; } catch(_){ return def; } };
  const escribirLS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch(_){} };

  function abrir(){
    if(memoria) return memoria;
    let st = leerLS(CLAVE, null);
    if(!st){ st = sembrar(); escribirLS(CLAVE, st); escribirLS(CLAVE_BITACORA, bitacoraEjemplo(st)); }
    COLECCIONES_LISTA.forEach(k => { if(!Array.isArray(st[k])) st[k] = []; });
    if(typeof st.folio !== 'number') st.folio = 1000;
    memoria = st; base = copia(st);
    limpiarPapelera();
    return memoria;
  }
  async function iniciar(){ abrir(); yo = YO_DEMO; return yo; }
  async function revisar(){}
  const pendientes = () => [];
  function limpiarPapelera(){
    const limite = Date.now() - DIAS_PAPELERA * 86400000;
    if(memoria.papelera.some(b => b.ts < limite)) memoria.papelera = memoria.papelera.filter(b => b.ts >= limite);
  }
  function cargar(){ return abrir(); }
  function guardar(st, silencioso){
    memoria = st;
    // Bitácora: cómo estaba cada hoja antes del cambio (igual que el servidor), para la pantalla "Cambios".
    const bit = leerLS(CLAVE_BITACORA, []), ahora = new Date().toISOString();
    Object.keys(st).filter(k => !SIN_INTERES.includes(k) && !igual(st[k], base[k])).forEach(k => bit.push({ id:bit.length + 1, fecha:ahora, por:'santiago', coleccion:k, antes:JSON.stringify(base[k] || []) }));
    const limite = new Date(Date.now() - 90 * 86400000).toISOString();
    escribirLS(CLAVE_BITACORA, bit.filter(f => f.fecha > limite));
    base = copia(st);
    escribirLS(CLAVE, st);
    avisar('edificio:guardado', 'listo');
    if(!silencioso) avisar('edificio:cambio');
  }
  // "Reiniciar" vuelve a poner los datos de ejemplo.
  async function reiniciar(){
    try { [CLAVE, CLAVE_BITACORA, CLAVE_ARCHIVOS].forEach(k => localStorage.removeItem(k)); } catch(_){}
    memoria = null; abrir(); avisar('edificio:cambio'); return memoria;
  }
  // Lo mismo que manda /api/cambios en la versión en línea.
  function cambios(dias){
    const st = abrir(), desde = new Date(Date.now() - (dias || 30) * 86400000).toISOString();
    const hoy = {}; Object.keys(st).filter(k => !SIN_INTERES.includes(k)).forEach(k => { hoy[k] = JSON.stringify(st[k]); });
    return Promise.resolve({ filas:leerLS(CLAVE_BITACORA, []).filter(f => f.fecha > desde), hoy, nombres:NOMBRES_DEMO });
  }
  const nid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  function cambiar(fn){ const st = cargar(); const r = fn(st); guardar(st); return r; }

  // ---------- Estado de cuenta ----------
  const espacio = (st, id) => st.espacios.find(e => e.id === id);
  const vence = (e, mes) => `${mes}-${pad(e.inq.diaPago)}`;
  // Meses que el inquilino debe pagar (desde que entró, máximo 12 atrás) hasta el mes actual.
  function mesesCobro(e){
    const actual = mesActual();
    // debeDesde: rentas de antes de que empezara el sistema que todavía debe (se anota en "Cambiar datos").
    let m = e.inq.debeDesde && e.inq.debeDesde < INICIO_COBROS ? e.inq.debeDesde : e.inq.inicio && mesDe(e.inq.inicio) > INICIO_COBROS ? mesDe(e.inq.inicio) : INICIO_COBROS;
    const tope = sumarMeses(actual, -11);
    if(m < tope) m = tope;
    const out = [];
    while(m <= actual){ out.push(m); m = sumarMeses(m, 1); }
    return out;
  }
  function estadoCuenta(st, id){
    const e = espacio(st, id);
    if(!e || !e.inq) return { estado:'libre' };
    if(!e.renta) return { estado:'corriente', adeudos:[], vencidos:[], diasAtraso:0, porConfirmar:null, total:0, totalVencido:0, proximo:null, sinRenta:!!e.inq.sinRenta, faltanDatos:!e.inq.sinRenta };
    const hoy = hoyIso(), actual = mesActual();
    const pagos = st.pagos.filter(p => p.espacio === id);
    const adeudos = [];
    let porConfirmar = null;
    mesesCobro(e).forEach(mes => {
      const ps = pagos.filter(p => p.periodo === mes);
      if(ps.some(p => p.estado === 'pagado')) return;
      const pc = ps.find(p => p.estado === 'por_confirmar');
      if(pc && !porConfirmar) porConfirmar = pc;   // el más viejo que avisaron (puede ser de un mes atrasado)
      const v = vence(e, mes);
      adeudos.push({ mes, monto:e.renta, vence:v, vencido: hoy > v, porConfirmar:!!pc });
    });
    const vencidos = adeudos.filter(a => a.vencido && !a.porConfirmar);
    const diasAtraso = vencidos.length ? diasEntre(vencidos[0].vence, hoy) : 0;
    let estado = 'corriente';
    if(vencidos.length) estado = 'atrasado';
    else if(adeudos.some(a => a.porConfirmar)) estado = 'por_confirmar';
    else if(adeudos.length) estado = 'pendiente';
    return {
      estado, adeudos, vencidos, diasAtraso, porConfirmar,
      total: adeudos.reduce((s, a) => s + a.monto, 0),
      totalVencido: vencidos.reduce((s, a) => s + a.monto, 0),
      proximo: estado === 'corriente' ? vence(e, sumarMeses(actual, 1)) : (adeudos[0] && adeudos[0].vence),
    };
  }
  const ETIQUETA = { corriente:'Al corriente', pendiente:'Por pagar', por_confirmar:'Pago por confirmar', atrasado:'Atrasado', libre:'Disponible' };

  // ---------- Acciones ----------
  // Corregir un pago ya anotado (mes, cantidad o forma de pago). Conserva su folio.
  // Corregir un pago: guarda cómo estaba, quién lo cambió y por qué (Santiago lo ve en "Mi control").
  function corregirPago(id, { periodo, monto, metodo }, motivo){
    return cambiar(st => {
      const p = st.pagos.find(x => x.id === id);
      if(!p) return p;
      if(p.periodo !== periodo || p.monto !== monto || p.metodo !== metodo)
        (p.cambios = p.cambios || []).push({ ts:Date.now(), fecha:hoyIso(), por:quienSoy(), antes:{ periodo:p.periodo, monto:p.monto, metodo:p.metodo }, motivo:motivo || '' });
      Object.assign(p, { periodo, monto, metodo, corregido:hoyIso() });
      return p;
    });
  }
  const quienSoy = () => (yo && yo.nombre) || 'Alguien';
  function registrarPago({ espacio:id, periodo, monto, metodo, referencia, fecha:f }){
    return cambiar(st => {
      // Si el inquilino ya había avisado, se confirma ese aviso en lugar de crear otro.
      const pc = st.pagos.find(p => p.espacio === id && p.periodo === periodo && p.estado === 'por_confirmar');
      if(pc){ Object.assign(pc, { estado:'pagado', monto, metodo, fecha:f || hoyIso(), folio:pc.folio || nuevoFolio(st) }); return pc; }
      const p = { id:nid('p'), espacio:id, periodo, monto, metodo, referencia:referencia || '', fecha:f || hoyIso(), estado:'pagado', folio:nuevoFolio(st) };
      st.pagos.push(p);
      return p;
    });
  }
  // comprobante: foto de la transferencia (imagen ya reducida, como data URL). Se queda en el pago aunque se confirme.
  function avisarPago({ espacio:id, periodo, monto, metodo, referencia, comprobante }){
    return cambiar(st => {
      const p = { id:nid('p'), espacio:id, periodo, monto, metodo, referencia:referencia || '', fecha:hoyIso(), estado:'por_confirmar', avisado:Date.now() };
      if(comprobante) p.comprobante = comprobante;
      st.pagos.push(p);
      return p;
    });
  }
  function rechazarAviso(pagoId){ return aPapelera('pago', pagoId, 'admin'); }
  function nuevoFolio(st){ st.folio = (st.folio || 1000) + 1; return 'BV-' + st.folio; }

  function agregarGasto(g){ return cambiar(st => { const x = { id:nid('g'), ...g }; st.gastos.push(x); return x; }); }
  function borrarGasto(id){ return aPapelera('gasto', id); }

  // Un aviso con "hasta" (fecha) se quita solo para los inquilinos después de ese día.
  const avisoVigente = a => !a.hasta || a.hasta >= hoyIso();
  function publicarAviso(a){ return cambiar(st => { const x = { id:nid('a'), fecha:hoyIso(), creado:Date.now(), ...a }; st.avisos.unshift(x); return x; }); }
  function borrarAviso(id){ return aPapelera('aviso', id); }

  function crearReporte(r){ return cambiar(st => { const x = { id:nid('r'), fecha:hoyIso(), creado:Date.now(), estado:'pendiente', ...r }; st.reportes.unshift(x); return x; }); }
  function estadoReporte(id, estado){ cambiar(st => { const r = st.reportes.find(x => x.id === id); if(r){ r.estado = estado; if(estado === 'resuelto') r.resuelto = hoyIso(); } }); }

  function crearNota(n){ return cambiar(st => { const x = { id:nid('n'), fecha:hoyIso(), creado:Date.now(), de:'duena', estado:'pendiente', ...n }; st.notas.unshift(x); return x; }); }
  function marcarNota(id, estado, quien, respuesta){ cambiar(st => { const n = st.notas.find(x => x.id === id); if(n){ n.estado = estado; n.hechoPor = quien; n.hechoEl = hoyIso(); n.hechoTs = Date.now(); if(respuesta) n.respuesta = respuesta; } }); }
  // Respuesta de administración a una nota de Marta (se guardan todas, en orden).
  function responderNota(id, texto, quien){ cambiar(st => { const n = st.notas.find(x => x.id === id); if(n){ n.respuestas = n.respuestas || []; n.respuestas.push({ texto, de:quien, fecha:hoyIso(), ts:Date.now() }); } }); }
  function borrarNota(id){ return aPapelera('nota', id); }
  // ---------- Papelera ----------
  // Lo que se borra no se pierde luego luego: queda 30 días en la papelera. Desde ahí se recupera o se borra para siempre.
  const COLECCIONES = { pago:'pagos', gasto:'gastos', aviso:'avisos', nota:'notas', paquete:'paquetes', reporte:'reportes', interesado:'interesados' };
  function aPapelera(tipo, id, quien, motivo){
    quien = (yo && yo.nombre) || quien;   // quién lo borró (Administración, Santiago o Marta); solo Santiago ve la papelera
    return cambiar(st => {
      st.papelera = st.papelera || [];
      if(tipo === 'conversacion'){   // id = el espacio; se van todos sus mensajes juntos
        const items = st.mensajes.filter(m => m.espacio === id);
        if(!items.length) return;
        st.mensajes = st.mensajes.filter(m => m.espacio !== id);
        st.papelera.unshift({ id:nid('b'), tipo, ref:id, items, ts:Date.now(), quien });
        return st.papelera[0].id;
      }
      const lista = st[COLECCIONES[tipo]], k = lista ? lista.findIndex(x => x.id === id) : -1;
      if(k < 0) return;
      const [item] = lista.splice(k, 1);
      st.papelera.unshift({ id:nid('b'), tipo, item, ts:Date.now(), quien, motivo:motivo || '' });
      return st.papelera[0].id;
    });
  }
  function restaurar(bid){
    cambiar(st => {
      const k = st.papelera.findIndex(b => b.id === bid);
      if(k < 0) return;
      const [b] = st.papelera.splice(k, 1);
      // Nunca duplica: si ya está de vuelta en su lugar, solo se quita de la papelera.
      if(b.tipo === 'conversacion') st.mensajes.push(...b.items.filter(m => !st.mensajes.some(x => x.id === m.id)));
      else if(!st[COLECCIONES[b.tipo]].some(x => x.id === b.item.id)) st[COLECCIONES[b.tipo]].push(b.item);
      if(b.tipo === 'aviso' || b.tipo === 'nota') st[COLECCIONES[b.tipo]].sort((x, y) => (y.creado || 0) - (x.creado || 0));
    });
  }
  function borrarParaSiempre(bid){ cambiar(st => { st.papelera = st.papelera.filter(b => b.id !== bid); }); }
  function vaciarPapelera(){ cambiar(st => { st.papelera = []; }); }

  // Mensajes entre administración y cada inquilino: una conversación por local u oficina.
  // de: 'inq' (el inquilino) o 'admin'. sobre: de qué se trata ({ tipo:'renta'|'aviso'|'falla'|'otro', id, titulo }).
  function mandarMensaje(m){ return cambiar(st => { const x = { id:nid('m'), fecha:hoyIso(), ts:Date.now(), leido:false, sobre:null, ...m }; st.mensajes.push(x); return x; }); }
  // Cuando alguien abre la conversación, lo que le mandó la otra parte queda como leído.
  function marcarLeidos(esp, lector){
    if(!cargar().mensajes.some(m => m.espacio === esp && m.de !== lector && !m.leido)) return;
    cambiar(st => st.mensajes.forEach(m => { if(m.espacio === esp && m.de !== lector) m.leido = true; }));
  }
  // Paquetes que llegan a recepción: administración los anota y al inquilino le aparece el aviso hasta que lo recoge.
  function registrarPaquete({ espacio:id, desc }){ return cambiar(st => { const x = { id:nid('q'), espacio:id, desc:desc || '', fecha:hoyIso(), ts:Date.now(), recogido:null }; st.paquetes.unshift(x); return x; }); }
  function entregarPaquete(id){ cambiar(st => { const x = st.paquetes.find(q => q.id === id); if(x){ x.recogido = Date.now(); x.recogidoFecha = hoyIso(); } }); }
  function crearInteresado(i){ return cambiar(st => { const x = { id:nid('i'), fecha:hoyIso(), creado:Date.now(), estado:'nuevo', ...i }; st.interesados.unshift(x); return x; }); }
  // Cada cambio de "cómo va" queda guardado con su fecha (historial) para saber cuándo se le escribió, cuándo vino, etc.
  function estadoInteresado(id, estado){ cambiar(st => { const x = st.interesados.find(i => i.id === id); if(x && x.estado !== estado){ x.estado = estado; (x.historial = x.historial || []).push({ estado, fecha:hoyIso(), ts:Date.now() }); } }); }

  // Contratos subidos (PDF o foto). En el demo el archivo se guarda en este navegador (en la versión real va a Cloudflare R2).
  const TIPO_EXT = { pdf:'application/pdf', jpg:'image/jpeg', jpeg:'image/jpeg', png:'image/png', webp:'image/webp', heic:'image/heic', heif:'image/heif', svg:'image/svg+xml' };
  const tipoDe = archivo => archivo.type || TIPO_EXT[(archivo.name.split('.').pop() || '').toLowerCase()] || '';
  const comoDataUrl = archivo => new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = mal; r.readAsDataURL(archivo); });
  async function subirArchivo(esp, archivo){
    if(archivo.size > 2 * 1024 * 1024) throw new Error('muy grande');   // el navegador guarda poco: en el demo, hasta 2 MB
    const id = nid('f'), tipo = tipoDe(archivo), todos = leerLS(CLAVE_ARCHIVOS, {});
    todos[id] = await comoDataUrl(archivo);
    escribirLS(CLAVE_ARCHIVOS, todos);
    cambiar(st => { (st.archivos = st.archivos || []).push({ id, espacio:esp, nombre:archivo.name, tipo, tam:archivo.size, fecha:hoyIso(), ts:Date.now() }); });
    return id;
  }
  async function leerArchivo(id){
    const url = leerLS(CLAVE_ARCHIVOS, {})[id] || (ARCHIVOS_EJEMPLO[id] && ARCHIVOS_EJEMPLO[id]());
    return url ? (await fetch(url)).blob() : null;
  }
  async function borrarArchivo(id){
    const todos = leerLS(CLAVE_ARCHIVOS, {}); delete todos[id]; escribirLS(CLAVE_ARCHIVOS, todos);
    cambiar(st => { st.archivos = (st.archivos || []).filter(a => a.id !== id); });
  }
  const archivosDe = (st, esp) => (st.archivos || []).filter(a => a.espacio === esp);

  // Los cambios a un local quedan en su historial (qué cambió, de cuánto a cuánto y quién) para "Mi control".
  const NOMBRE_CAMPO = { negocio:'Negocio', contacto:'Quién renta', tel:'WhatsApp', diaPago:'Día de pago', inicio:'Inicio del contrato', fin:'Fin del contrato', deposito:'Depósito', debeDesde:'Debe desde', notas:'Notas', cobraMarta:'La cobra Marta', renta:'Renta' };
  function anotarHistorial(e, cambios){ if(cambios.length) (e.historial = e.historial || []).push({ ts:Date.now(), fecha:hoyIso(), por:quienSoy(), cambios }); }
  function guardarInquilino(id, datos){ cambiar(st => {
    const e = espacio(st, id);
    if(datos === null){ if(e.inq) anotarHistorial(e, [{ campo:'Inquilino', antes:e.inq.negocio, despues:'Se fue (vacío)' }]); e.inq = null; return; }
    const antes = e.inq || {};
    if(!e.inq) anotarHistorial(e, [{ campo:'Inquilino', antes:'Vacío', despues:datos.negocio }]);
    else anotarHistorial(e, Object.keys(datos).filter(k => String(antes[k] ?? '') !== String(datos[k] ?? '')).map(k => ({ campo:NOMBRE_CAMPO[k] || k, antes:antes[k] ?? '', despues:datos[k] ?? '' })));
    e.inq = { ...antes, ...datos };
  }); }
  function guardarRenta(id, renta){ cambiar(st => { const e = espacio(st, id); if(e.renta !== renta) anotarHistorial(e, [{ campo:'Renta', antes:e.renta, despues:renta }]); e.renta = renta; }); }

  // Pendientes de Santiago (privados) y cuadre del efectivo que le entrega administración.
  function crearPendiente(texto){ return cambiar(st => { const x = { id:nid('t'), texto, hecho:false, creado:Date.now(), fecha:hoyIso() }; st.pendientes.unshift(x); return x; }); }
  function marcarPendiente(id){ cambiar(st => { const x = st.pendientes.find(t => t.id === id); if(x){ x.hecho = !x.hecho; x.hechoEl = x.hecho ? hoyIso() : null; } }); }
  function borrarPendiente(id){ cambiar(st => { st.pendientes = st.pendientes.filter(t => t.id !== id); }); }
  // Recados entre Santiago y Rosa (de/para: 'santiago' o 'rosa').
  function mandarRecado(de, para, texto){ return cambiar(st => { const x = { id:nid('r'), de, para, texto, fecha:hoyIso(), ts:Date.now(), leido:false, hecho:false }; st.recados.unshift(x); return x; }); }
  function leerRecados(para){ const st = cargar(); if(!st.recados.some(r => r.para === para && !r.leido)) return; cambiar(s => { s.recados.forEach(r => { if(r.para === para && !r.leido){ r.leido = true; r.leidoTs = Date.now(); } }); }); }
  // Solo quien lo escribió lo edita; se guarda cómo decía antes y se marca "editado".
  function editarRecado(id, de, texto){ cambiar(st => { const r = st.recados.find(x => x.id === id && x.de === de); if(r && r.texto !== texto){ (r.antes = r.antes || []).push({ texto:r.texto, ts:Date.now() }); r.texto = texto; r.editado = Date.now(); } }); }
  function marcarRecado(id){ cambiar(st => { const r = st.recados.find(x => x.id === id); if(r){ r.hecho = !r.hecho; r.hechoTs = r.hecho ? Date.now() : null; } }); }
  function confirmarEfectivo(mes, monto){ cambiar(st => { st.cuadres = st.cuadres.filter(c => c.id !== mes); st.cuadres.push({ id:mes, monto, fecha:hoyIso(), ts:Date.now() }); }); }


  // ---------- Datos de ejemplo (todo inventado) ----------
  // Espacios reales del edificio (mismos que la página). 'libre' = disponible para renta.
  const ESPACIOS_BASE = [
    ['lc-a','Local 1','local','Planta baja',12500], ['lc-b','Local 2','local','Planta baja',11500],
    ['lc-c','Local 3','local','Planta baja',12000], ['lc-d','Local 4','local','Planta baja',9500],
    ['of-pb-1','Oficina PB-1','oficina','Planta baja',5500,'libre'], ['of-pb-2','Oficina PB-2','oficina','Planta baja',4800],
    ['of-pb-3','Oficina PB-3','oficina','Planta baja',4200], ['of-pb-4','Oficina PB-4','oficina','Planta baja',4500],
    ['of-p2-1','Oficina 201','oficina','Piso 2',5800], ['of-p2-2','Oficina 202','oficina','Piso 2',3800],
    ['of-p2-3','Oficina 203','oficina','Piso 2',4200], ['of-p2-4','Oficina 204','oficina','Piso 2',4600],
    ['of-p2-5','Oficina 205','oficina','Piso 2',5200], ['of-p2-6','Oficina 206','oficina','Piso 2',4000],
    ['of-p2-7','Oficina 207','oficina','Piso 2',5000], ['of-p2-8','Oficina 208','oficina','Piso 2',3900],
    ['of-p2-9','Oficina 209','oficina','Piso 2',3900], ['of-p3-1','Oficina 301','oficina','Piso 3',4500,'libre'],
    ['of-p3-2','Oficina 302','oficina','Piso 3',4100], ['of-p3-3','Oficina 303','oficina','Piso 3',4300],
    ['of-p3-4','Oficina 304','oficina','Piso 3',5600], ['of-p3-5','Oficina 305','oficina','Piso 3',7500],
  ];
  // Inquilinos inventados (no son los negocios reales del edificio).
  const INQUILINOS_EJEMPLO = [
    ['Barbería Los Compadres','Javier Ortiz'], ['Uñas Bella','Karen Soto'], ['Clínica Estética Aura','Dra. Paula Ríos'], ['Abarrotes La Esquina','Don Ramón Gil'],
    null, ['Nutrición Vital','Isela Mora'], ['Despacho Contable Ruiz','C.P. Arturo Ruiz'], ['Seguros Méndez','Laura Méndez'],
    ['Consultorio Dental Sonríe','Dr. Hugo Lara'], ['Traducciones Global','Ana Becerra'], ['Psicología Integral','Mtra. Sofía Peña'], ['Agencia Pixel','Diego Salas'],
    ['Salón Glamour','Paty Robles'], ['Lic. Ramírez Abogados','Lic. Óscar Ramírez'], ['Terapia Física Movi','Fernanda Cruz'], ['Fotografía Lumen','Iván Torres'],
    ['Créditos Fácil','Marco Vega'], null, ['Coaching Meta','Daniela Fuentes'], ['Inmobiliaria Norte','Rafael Luna'],
    ['Consultorio Dr. Pérez','Dr. Carlos Pérez'], ['Estudio de Yoga Prana','Mariana Solís'],
  ];

  function notasEjemplo(){
    const hoy = hoyIso();
    return [
      { id:'n1', de:'duena', para:'rosa', tema:'Falta un contrato', espacio:'of-p2-8', texto:'Falta que Fotografía Lumen firme la renovación de su contrato.', fecha:sumarDias(hoy, -1), creado:Date.now() - 86400000, estado:'pendiente' },
      { id:'n3', de:'admin', firma:'rosa', para:'duena', tema:'Se pagó una renta', espacio:'lc-c', mes:mesActual(), monto:12000, texto:`Ya pagó Clínica Estética Aura (Local 3) la renta de ${nombreMes(mesActual()).split(' ')[0].toLowerCase()}: $12,000. Fue por transferencia.`, fecha:hoy, creado:Date.now() - 3 * 3600000, estado:'pendiente' },
      { id:'n2', de:'duena', para:'santiago', tema:'Otra cosa', espacio:'', texto:'Sube las fotos nuevas de la oficina 301 a la página.', fecha:sumarDias(hoy, -3), creado:Date.now() - 3 * 86400000, estado:'hecho', hechoPor:'admin', hechoEl:sumarDias(hoy, -2), hechoTs:Date.now() - 2 * 86400000 },
    ];
  }
  function mensajesEjemplo(){
    const hoy = hoyIso(), h = 3600000, d = 86400000, ahora = Date.now();
    const m = (id, espacio, de, texto, dias, horas, sobre, leido) => ({ id, espacio, de, texto, fecha:sumarDias(hoy, -dias), ts:ahora - dias * d - horas * h, sobre, leido });
    const renta = { tipo:'renta', titulo:'Mi renta' };
    return [
      m('m1', 'of-p2-4', 'inq', '¿Me pueden dar factura de la renta? Es para la agencia.', 6, 3, { tipo:'otro', titulo:'Otra cosa' }, true),
      m('m2', 'of-p2-4', 'admin', 'Claro. Mándenos sus datos fiscales por aquí y se la hacemos este mes.', 5, 6, null, true),
      m('m3', 'of-p2-1', 'inq', 'Enterado ✓', 8, 2, { tipo:'aviso', id:'a2', titulo:'Fumigación de áreas comunes' }, true),
      m('m4', 'of-p2-6', 'admin', 'Hola, Lic. Ramírez. Le recordamos que tiene dos meses de renta pendientes. ¿Nos confirma cuándo podría pagar?', 3, 5, renta, true),
      m('m5', 'of-p2-6', 'inq', 'Buenas tardes, disculpe la demora. Pago el viernes los dos meses.', 1, 4, renta, false),
      m('m6', 'of-p2-2', 'inq', 'Ya les mandé la transferencia de este mes, referencia SPEI 48213.', 0, 1, renta, false),
      m('m7', 'lc-a', 'inq', '¿El corte de agua del sábado también es para los locales? Abrimos desde las 9.', 0, 2, { tipo:'aviso', id:'a1', titulo:'Corte de agua programado' }, false),
    ];
  }

  function paquetesEjemplo(){
    const hoy = hoyIso(), h = 3600000, ahora = Date.now();
    return [
      { id:'q1', espacio:'lc-a', desc:'Caja mediana · Mercado Libre', fecha:hoy, ts:ahora - 2 * h, recogido:null },
      { id:'q2', espacio:'of-p2-1', desc:'Sobre', fecha:sumarDias(hoy, -1), ts:ahora - 26 * h, recogido:null },
      { id:'q3', espacio:'of-p3-4', desc:'Caja chica · Amazon', fecha:sumarDias(hoy, -3), ts:ahora - 74 * h, recogido:ahora - 70 * h, recogidoFecha:sumarDias(hoy, -3) },
    ];
  }
  // Imagen de ejemplo de un comprobante de transferencia (para el pago que ya viene "por confirmar" en el demo).
  function comprobanteEjemplo(st, p){
    const e = espacio(st, p.espacio);
    const fila = (y, a, b, grande) => `<text x="40" y="${y}" font-size="22" fill="#6b7280">${a}</text><text x="560" y="${y}" font-size="${grande ? 34 : 24}" font-weight="700" text-anchor="end" fill="#111827">${b}</text>`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="820" viewBox="0 0 600 820" font-family="Helvetica, Arial, sans-serif">
      <rect width="600" height="820" fill="#ffffff"/><rect width="600" height="130" fill="#1f3a8a"/>
      <text x="40" y="62" font-size="28" font-weight="700" fill="#ffffff">Comprobante de transferencia</text>
      <text x="40" y="100" font-size="20" fill="#c7d2fe">SPEI · EJEMPLO (no es real)</text>
      <circle cx="300" cy="200" r="34" fill="#dcfce7"/><path d="M284 200l11 11 22-22" stroke="#15803d" stroke-width="6" fill="none" stroke-linecap="round"/>
      <text x="300" y="275" font-size="24" text-anchor="middle" fill="#15803d" font-weight="700">Operación exitosa</text>
      ${fila(350, 'Monto', '$' + p.monto.toLocaleString('es-MX') + '.00', true)}
      ${fila(420, 'Fecha', fecha(p.fecha))}
      ${fila(480, 'Beneficiario', EDIFICIO.pago.titular)}
      ${fila(540, 'Cuenta CLABE', '•••• ' + EDIFICIO.pago.clabe.slice(-4))}
      ${fila(600, 'Concepto', e ? e.num : '')}
      ${fila(660, 'Referencia', (p.referencia || '').replace(/\D/g, ''))}
      ${fila(720, 'Clave de rastreo', 'MBAN0100' + (p.referencia || '0').replace(/\D/g, '') + '77')}
    </svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  // Contrato de ejemplo (imagen), para que se vea cómo abre un archivo subido.
  const contratoEjemplo = (titulo, negocio) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 600 800" font-family="Georgia, serif"><rect width="600" height="800" fill="#fff"/><text x="300" y="80" font-size="26" text-anchor="middle" font-weight="700">CONTRATO DE ARRENDAMIENTO</text><text x="300" y="115" font-size="16" text-anchor="middle" fill="#b91c1c">EJEMPLO · NO ES UN CONTRATO REAL</text><text x="60" y="180" font-size="18">${titulo}</text><text x="60" y="215" font-size="18">Arrendatario: ${negocio}</text>${Array.from({ length:14 }, (_, i) => `<rect x="60" y="${260 + i * 28}" width="${480 - (i % 3) * 60}" height="10" fill="#e5e7eb"/>`).join('')}<line x1="80" y1="720" x2="260" y2="720" stroke="#111"/><line x1="340" y1="720" x2="520" y2="720" stroke="#111"/><text x="170" y="745" font-size="14" text-anchor="middle">Arrendador</text><text x="430" y="745" font-size="14" text-anchor="middle">Arrendatario</text></svg>`);
  const ARCHIVOS_EJEMPLO = { fej1:() => contratoEjemplo('Local 3', 'Clínica Estética Aura'), fej2:() => contratoEjemplo('Oficina 201', 'Consultorio Dental Sonríe') };
  // Bitácora de ejemplo: lo que hicieron Rosa y Marta en los últimos días (para la pantalla "Cambios").
  function bitacoraEjemplo(st){
    const filas = [], hace = horas => new Date(Date.now() - horas * 3600000).toISOString();
    const sin = (lista, ids) => JSON.stringify(lista.filter(x => !ids.includes(x.id)));
    const pagados = st.pagos.filter(p => p.estado === 'pagado' && p.periodo === mesActual()).slice(-3).map(p => p.id);
    if(pagados.length === 3){
      filas.push({ coleccion:'pagos', fecha:hace(50), por:'rosa', antes:sin(st.pagos, pagados) });
      filas.push({ coleccion:'pagos', fecha:hace(26), por:'rosa', antes:sin(st.pagos, pagados.slice(1)) });
      filas.push({ coleccion:'pagos', fecha:hace(5), por:'santiago', antes:sin(st.pagos, pagados.slice(2)) });
    }
    filas.push({ coleccion:'notas', fecha:hace(24), por:'marta', antes:sin(st.notas, ['n1', 'n3']) });
    filas.push({ coleccion:'notas', fecha:hace(3), por:'rosa', antes:sin(st.notas, ['n3']) });
    const i2 = st.interesados.find(i => i.id === 'i2');
    if(i2) filas.push({ coleccion:'interesados', fecha:hace(30), por:'rosa', antes:JSON.stringify(st.interesados.map(i => i.id === 'i2' ? { ...i, estado:'contactado' } : i)) });
    filas.push({ coleccion:'paquetes', fecha:hace(2), por:'rosa', antes:sin(st.paquetes, ['q1']) });
    return filas.sort((a, b) => a.fecha < b.fecha ? -1 : 1).map((f, i) => ({ id:i + 1, ...f }));
  }
  function sembrar(){
    let semilla = 124;
    const rnd = () => (semilla = (semilla * 9301 + 49297) % 233280) / 233280;
    const hoy = hoyIso(), actual = mesActual(), diaHoy = new Date().getDate();
    const st = { espacios:[], pagos:[], gastos:[], avisos:[], reportes:[], interesados:[], papelera:[], archivos:[], pendientes:[], cuadres:[], recados:[], folio:1000 };

    ESPACIOS_BASE.forEach(([id, num, tipo, piso, renta, libre], i) => {
      const e = { id, num, tipo, piso, renta, inq:null };
      const ej = INQUILINOS_EJEMPLO[i];
      if(!libre && ej){
        const anios = 1 + Math.floor(rnd() * 4);
        const inicioMes = sumarMeses(actual, -(anios * 12 - Math.floor(rnd() * 11)));
        let fin = `${sumarMeses(inicioMes, 12 * anios)}-01`;
        if(fin <= hoy) fin = `${sumarMeses(inicioMes, 12 * (anios + 1))}-01`;
        e.inq = {
          negocio:ej[0], contacto:ej[1], tel:'55000001' + pad(i), correo:'',
          inicio:`${inicioMes}-01`, fin:sumarDias(fin, -1),
          diaPago:[1, 5, 5, 10, 15, 20, 20, 25][Math.floor(rnd() * 8)], deposito:renta, notas:'',
        };
      }
      st.espacios.push(e);
    });
    // Un par de contratos que vencen pronto, para que se vean los avisos.
    st.espacios[6].inq.fin = sumarDias(hoy, 24);
    st.espacios[15].inq.fin = sumarDias(hoy, 51);

    // Pagos de los últimos meses. La mayoría puntuales; algunos atrasados a propósito.
    const morosos = { 'of-p2-6':2, 'lc-d':1, 'of-p3-3':1 };   // meses que deben
    const avisaron = new Set(['of-p2-2']);                     // avisaron que ya pagaron (por confirmar)
    st.espacios.filter(e => e.inq).forEach(e => {
      const meses = mesesCobro(e);
      meses.forEach((mes, k) => {
        const debe = morosos[e.id] && k >= meses.length - morosos[e.id];
        if(debe) return;
        const esActual = mes === actual;
        if(esActual){
          if(avisaron.has(e.id)){
            st.pagos.push({ id:'p' + st.pagos.length, espacio:e.id, periodo:mes, monto:e.renta, metodo:'transferencia', referencia:'SPEI 48213', fecha:hoy, estado:'por_confirmar', avisado:Date.now() - 3600000 });
            return;
          }
          if(e.inq.diaPago > diaHoy && rnd() < 0.6) return;   // todavía no les toca
          if(rnd() < 0.05) return;                            // se les pasó
        }
        const retraso = rnd() < 0.2 ? Math.floor(rnd() * 9) + 1 : -Math.floor(rnd() * 3);
        let f = sumarDias(vence(e, mes), retraso);
        if(f > hoy) f = hoy;
        st.folio++;
        st.pagos.push({ id:'p' + st.pagos.length, espacio:e.id, periodo:mes, monto:e.renta, metodo: rnd() < 0.55 ? 'transferencia' : 'efectivo', referencia:'', fecha:f, estado:'pagado', folio:'BV-' + st.folio });
      });
    });

    // Gastos de los últimos 6 meses.
    for(let k = 5; k >= 0; k--){
      const mes = sumarMeses(actual, -k);
      const dia = d => `${mes}-${pad(Math.min(d, k === 0 ? diaHoy : 28))}`;
      if(k === 0 && diaHoy < 3) continue;
      st.gastos.push({ id:'g' + st.gastos.length, fecha:dia(2), categoria:'Recepción (sueldo)', concepto:'Primera quincena', monto:4800 });
      if(k > 0 || diaHoy >= 16) st.gastos.push({ id:'g' + st.gastos.length, fecha:dia(16), categoria:'Recepción (sueldo)', concepto:'Segunda quincena', monto:4800 });
      st.gastos.push({ id:'g' + st.gastos.length, fecha:dia(5), categoria:'Limpieza', concepto:'Servicio de limpieza', monto:3900 });
      st.gastos.push({ id:'g' + st.gastos.length, fecha:dia(8), categoria:'Internet', concepto:'Internet áreas comunes', monto:599 });
      if(k > 0 || diaHoy >= 12){
        st.gastos.push({ id:'g' + st.gastos.length, fecha:dia(12), categoria:'Luz áreas comunes', concepto:'CFE', monto:2400 + Math.round(rnd() * 900) });
        if(k % 2 === 0) st.gastos.push({ id:'g' + st.gastos.length, fecha:dia(14), categoria:'Agua', concepto:'Recibo bimestral', monto:2600 + Math.round(rnd() * 600) });
      }
      if(rnd() < 0.8) st.gastos.push({ id:'g' + st.gastos.length, fecha:dia(10 + Math.floor(rnd() * 15)), categoria:'Mantenimiento',
        concepto:['Cambio de focos pasillo','Plomero baño piso 2','Pintura recepción','Reparación de chapa','Impermeabilizante (parcial)'][Math.floor(rnd() * 5)], monto:600 + Math.round(rnd() * 3400) });
    }

    st.avisos = [
      { id:'a1', fecha:sumarDias(hoy, -2), creado:Date.now() - 2 * 86400000, importante:true, titulo:'Corte de agua programado',
        texto:'El sábado de 9:00 a 13:00 h no habrá agua en el edificio por mantenimiento de la cisterna. Gracias por su comprensión.' },
      { id:'a2', fecha:sumarDias(hoy, -9), creado:Date.now() - 9 * 86400000, importante:false, titulo:'Fumigación de áreas comunes', hasta:sumarDias(hoy, -2),
        texto:'El próximo martes a partir de las 19:00 h se fumigarán pasillos y escaleras. Les pedimos cerrar bien sus puertas.' },
      { id:'a3', fecha:sumarDias(hoy, -20), creado:Date.now() - 20 * 86400000, importante:false, titulo:'Recordatorio de pago de renta',
        texto:'La renta se paga en los primeros días de cada mes, según tu contrato. Puedes pagar por transferencia o en efectivo en recepción.' },
    ];
    st.reportes = [
      { id:'r1', espacio:'of-p2-4', titulo:'Fuga en el lavabo', detalle:'Gotea el lavabo del baño de la oficina.', fecha:sumarDias(hoy, -1), creado:Date.now() - 86400000, estado:'pendiente', origen:'inquilino' },
      { id:'r2', espacio:'comun', titulo:'Foco fundido en escalera', detalle:'Escalera entre planta baja y piso 2.', fecha:sumarDias(hoy, -4), creado:Date.now() - 4 * 86400000, estado:'en_proceso', origen:'admin' },
      { id:'r3', espacio:'lc-b', titulo:'Chapa de la cortina dura', detalle:'Cuesta trabajo abrir la cortina del local en la mañana.', fecha:sumarDias(hoy, -12), creado:Date.now() - 12 * 86400000, estado:'resuelto', resuelto:sumarDias(hoy, -9), origen:'inquilino' },
    ];
    st.notas = notasEjemplo();
    st.mensajes = mensajesEjemplo();
    st.paquetes = paquetesEjemplo();
    st.pagos.filter(p => p.estado === 'por_confirmar').forEach(p => { p.comprobante = comprobanteEjemplo(st, p); });
    st.interesados = [
      { id:'i1', nombre:'Gabriela Núñez', tel:'5500000201', espacio:'of-p3-1', mensaje:'¿La oficina 301 tiene baño propio? Es para consultorio de psicología.', fecha:sumarDias(hoy, -1), creado:Date.now() - 86400000, estado:'nuevo', origen:'página web' },
      { id:'i2', nombre:'Tomás Herrera', tel:'5500000202', espacio:'of-pb-1', mensaje:'Busco oficina para despacho de 2 personas.', fecha:sumarDias(hoy, -5), creado:Date.now() - 5 * 86400000, estado:'visita', origen:'Marketplace' },
      { id:'i3', nombre:'Lucía Campos', tel:'5500000203', espacio:'cualquiera', mensaje:'¿Tienen local a pie de calle disponible?', fecha:sumarDias(hoy, -11), creado:Date.now() - 11 * 86400000, estado:'contactado', origen:'letrero QR' },
    ];
    // Lo nuevo de la versión en línea: pendientes y recados de Santiago, contratos subidos y un cambio de renta.
    const h = 3600000, d = 86400000, ahora = Date.now();
    st.pendientes = [
      { id:'t1', texto:'Subir fotos nuevas de la oficina 301 a la página', hecho:false, creado:ahora - 2 * d, fecha:sumarDias(hoy, -2) },
      { id:'t2', texto:'Cobrarle a Lic. Ramírez los dos meses atrasados', hecho:false, creado:ahora - d, fecha:sumarDias(hoy, -1) },
      { id:'t3', texto:'Mandar recibos de efectivo del mes a Marta', hecho:true, hechoEl:sumarDias(hoy, -1), creado:ahora - 4 * d, fecha:sumarDias(hoy, -4) },
    ];
    st.recados = [
      { id:'rc1', de:'rosa', para:'santiago', texto:'El de la oficina 202 dice que ya transfirió, ¿lo confirmas tú?', fecha:hoy, ts:ahora - 2 * h, leido:false, hecho:false },
      { id:'rc2', de:'santiago', para:'rosa', texto:'Ya quedó el recibo del Local 3, se lo mandé por WhatsApp.', fecha:sumarDias(hoy, -1), ts:ahora - 20 * h, leido:true, hecho:true },
    ];
    st.archivos = [
      { id:'fej1', espacio:'lc-c', nombre:'Contrato Local 3 (ejemplo).svg', tipo:'image/svg+xml', tam:4200, fecha:sumarDias(hoy, -40), ts:ahora - 40 * d },
      { id:'fej2', espacio:'of-p2-1', nombre:'Contrato Oficina 201 (ejemplo).svg', tipo:'image/svg+xml', tam:4100, fecha:sumarDias(hoy, -15), ts:ahora - 15 * d },
    ];
    const e204 = st.espacios.find(e => e.id === 'of-p2-4');
    e204.historial = [{ ts:ahora - 3 * d, fecha:sumarDias(hoy, -3), por:'Administración', cambios:[{ campo:'Renta', antes:4400, despues:4600 }] }];
    return st;
  }


  return { INICIO_COBROS, EDIFICIO, iniciar, revisar, cambios, yo:() => yo, pendientes, DESTINOS, WA_DUENA, TEMAS_NOTA, CONCEPTOS_NOTA, crearNota, marcarNota, borrarNota, responderNota, mandarMensaje, marcarLeidos, registrarPaquete, entregarPaquete, aPapelera, restaurar, borrarParaSiempre, vaciarPapelera, avisoVigente, DIAS_PAPELERA, PISOS, CATEGORIAS_GASTO, ESTADOS_REPORTE, ESTADOS_INTERESADO, ETIQUETA,
    cargar, guardar, reiniciar, espacio, estadoCuenta, mesesCobro,
    registrarPago, corregirPago, crearPendiente, marcarPendiente, borrarPendiente, mandarRecado, leerRecados, marcarRecado, editarRecado, confirmarEfectivo, avisarPago, rechazarAviso, agregarGasto, borrarGasto, publicarAviso, borrarAviso,
    crearReporte, estadoReporte, crearInteresado, estadoInteresado, guardarInquilino, guardarRenta, subirArchivo, leerArchivo, borrarArchivo, archivosDe,
    util:{ iso, deIso, hoyIso, mesDe, mesActual, sumarMeses, sumarDias, diasEntre, nombreMes, mesCorto, fecha, fechaCorta, dinero, miles, numero, esc, telBonito } };
})();
