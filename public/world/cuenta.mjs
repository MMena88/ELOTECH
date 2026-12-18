// Conexión con las cuentas de GUME Land. La llave es pública: cada cliente solo ve lo suyo
// y el saldo se mueve únicamente dentro de la base de datos.
const URL_CUENTAS='https://haigcbbaizoxtlwollee.supabase.co';
const LLAVE_PUBLICA='sb_publishable_pUQWdefxziCnyxHcyMxJqA_BE9wcn3u';
const MARCA='gume_world_cuenta';
const SIN_RED='No hay conexión. Revisá tu internet e intentá de nuevo.';
const AUTH={
  invalid_credentials:'El correo o la contraseña no coinciden.',
  email_not_confirmed:'Falta confirmar tu correo. Abrí el enlace que te mandamos.',
  user_already_exists:'Ese correo ya tiene cuenta. Entrá con tu contraseña.',
  email_exists:'Ese correo ya tiene cuenta. Entrá con tu contraseña.',
  weak_password:'Esa contraseña es muy fácil de adivinar. Probá con otra más larga.',
  same_password:'Esa es tu contraseña actual. Escribí una distinta.',
  email_address_invalid:'Revisá tu correo, parece que no existe.',
  email_address_not_authorized:'Todavía no podemos mandar correos a esa dirección. Escribinos por WhatsApp.',
  over_request_rate_limit:'Muchos intentos seguidos. Esperá un minuto y volvé a probar.',
  over_email_send_rate_limit:'Ya mandamos varios correos. Esperá unos minutos y volvé a probar.',
  signup_disabled:'Por ahora no estamos abriendo cuentas nuevas.',
  otp_expired:'Ese enlace ya venció. Pedí uno nuevo.',
  session_not_found:'Tu sesión terminó. Entrá otra vez.'
};
class Fallo extends Error{constructor(texto,codigo=''){super(texto);this.codigo=codigo;}}
function deAuth(e){
  if(e.name==='AuthRetryableFetchError'||e.status===0)return new Fallo(SIN_RED);
  return new Fallo(AUTH[e.code]||'No se pudo. Intentá de nuevo en un momento.',e.code==='session_not_found'?'GW401':'');
}
function deDatos(e,status){
  if(/^GW\d{3}$/.test(e.code))return new Fallo(e.message,e.code);
  if(status===401)return new Fallo(AUTH.session_not_found,'GW401');
  if(!status||/fetch/i.test(e.message))return new Fallo(SIN_RED);
  return new Fallo('No se pudo. Intentá de nuevo en un momento.');
}
// El enlace del correo vuelve con los datos después del #. Se mira antes de que la librería los limpie.
const enlace=new URLSearchParams(location.hash.slice(1));
export const vieneDeCorreo=enlace.has('access_token')||enlace.has('error_code');
const enlaceMalo=enlace.has('error_code')?AUTH[enlace.get('error_code')]||AUTH.otp_expired:'';
const recuperando=enlace.get('type')==='recovery';

let db,conexion,alSalir=()=>{};
function conectar(){
  conexion??=import('./supabase.mjs').then(({createClient})=>{
    db=createClient(URL_CUENTAS,LLAVE_PUBLICA,{auth:{storageKey:'gume_world_sesion'}});
    db.auth.onAuthStateChange(evento=>{if(evento==='SIGNED_OUT')alSalir();});
  }).catch(()=>{conexion=null;throw new Fallo(SIN_RED);});
  return conexion;
}
async function pedir(funcion,datos){
  await conectar();
  const {data,error,status}=await db.rpc(funcion,datos);
  if(!error)return data;
  const fallo=deDatos(error,status);
  if(fallo.codigo==='GW401')await db.auth.signOut({scope:'local'});
  throw fallo;
}
const marcar=v=>{try{v?localStorage.setItem(MARCA,'1'):localStorage.removeItem(MARCA);}catch{}};
const vuelta=()=>location.origin+'/world';
const estado=()=>pedir('mi_estado');
async function auth(accion){
  await conectar();
  const {data,error}=await accion(db.auth);
  if(error)throw deAuth(error);
  return data;
}

export const cuentas={
  recordada(){try{return !!localStorage.getItem(MARCA);}catch{return false;}},
  alSalir(f){alSalir=f;},
  nuevaLlave:()=>crypto.randomUUID(),
  preparar:()=>{conectar().catch(()=>{});},
  // Devuelve la granja si hay sesión, o null si se queda en la demo.
  async iniciar(){
    if(enlaceMalo){history.replaceState(null,'',location.pathname);return {aviso:enlaceMalo};}
    const {session}=await auth(a=>a.getSession());
    if(!session){marcar(false);return null;}
    if(recuperando)return {nuevaClave:true};
    marcar(true);
    return {datos:await estado(),recien:vieneDeCorreo};
  },
  async entrar({correo,clave}){await auth(a=>a.signInWithPassword({email:correo,password:clave}));marcar(true);return estado();},
  async crear({nombre,telefono,correo,clave}){
    const r=await auth(a=>a.signUp({email:correo,password:clave,options:{data:{nombre,telefono},emailRedirectTo:vuelta()}}));
    if(r.user&&!r.user.identities?.length)throw new Fallo(AUTH.user_already_exists);
    if(!r.session)return null;
    marcar(true);return estado();
  },
  recuperar:correo=>auth(a=>a.resetPasswordForEmail(correo,{redirectTo:vuelta()})),
  async nuevaClave(clave){await auth(a=>a.updateUser({password:clave}));marcar(true);return estado();},
  async salir(){marcar(false);await auth(a=>a.signOut({scope:'local'}));},
  async catalogo(){
    await conectar();
    const {data}=await db.from('productos').select('id,nombre,precio_c,semilla_c,fruta');
    return data||[];
  },
  estado,
  sembrar:(semilla,parcela)=>pedir('sembrar',{semilla,parcela}),
  regar:parcela=>pedir('regar',{parcela}),
  cosechar:parcela=>pedir('cosechar',{parcela}),
  reclamar:mision=>pedir('reclamar',{mision}),
  decorar:()=>pedir('decorar'),
  // El código promocional viaja solo si hay uno puesto; el servidor lo vuelve a revisar.
  cotizar:(items,usar,codigo)=>pedir('cotizar',{items,usar,...(codigo&&{codigo})}),
  pedir:(items,usar,clave,espera_c,codigo)=>pedir('pedir',{items,usar,clave,espera_c,...(codigo&&{codigo})}),
  golpear:()=>pedir('golpear'),
  cancelar:pedido=>pedir('cancelar_pedido',{pedido}),
  guardarPerfil:(nombre,telefono)=>pedir('guardar_perfil',{nombre,telefono}),
  panel:()=>pedir('admin_panel'),
  resolver:(pedido,accion)=>pedir('admin_resolver',{pedido,accion}),
  venta:(correo,items,usar,clave)=>pedir('admin_venta',{correo,items,usar,clave}),
  ajustes:(presupuesto_c,emision)=>pedir('admin_ajustes',{presupuesto_c,emision})
};
