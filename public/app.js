const API = '';
const $ = (q)=>document.querySelector(q);
const $$=(q)=>Array.from(document.querySelectorAll(q));
const t = {
  fr:{
    signin:"Se connecter", signup:"Créer un compte", email:"Email", password:"Mot de passe",
    name:"Nom complet", role:"Rôle", traveler:"Voyageur", host:"Hôte", provider:"Prestataire",
    dashboard:"Tableau de bord", activities:"Activités", myActivities:"Mes activités", add:"Ajouter",
    book:"Réserver", logout:"Se déconnecter", revenue:"Rémunérations", bookings:"Réservations",
    messages:"Messagerie", admin:"Admin", language:"Langue", onboard:"Activer les paiements",
    pay:"Payer", connectNeeded:"Paiements non configurés"
  },
  en:{
    signin:"Sign in", signup:"Create account", email:"Email", password:"Password",
    name:"Full name", role:"Role", traveler:"Traveler", host:"Host", provider:"Provider",
    dashboard:"Dashboard", activities:"Activities", myActivities:"My activities", add:"Add",
    book:"Book", logout:"Log out", revenue:"Revenue", bookings:"Bookings",
    messages:"Messages", admin:"Admin", language:"Language", onboard:"Enable payments",
    pay:"Pay", connectNeeded:"Payments not configured"
  }
};
let lang = localStorage.getItem('lang')||'fr';
function i18n(k){ return (t[lang]&&t[lang][k])||k }

const state = { token:null, user:null, activities:[] };

function setLang(v){ lang=v; localStorage.setItem('lang',v); render(); }

async function api(path, opts={}){
  const headers = { 'Content-Type':'application/json', ...(state.token?{Authorization:'Bearer '+state.token}:{}) };
  const res = await fetch(API+path, { ...opts, headers, body: opts.body?JSON.stringify(opts.body):undefined });
  if(!res.ok) throw await res.json().catch(()=>({error:'http_'+res.status}));
  return res.json();
}

async function loadActivities(){
  state.activities = await api('/api/activities');
}

async function tryMe(){
  if(!state.token) return;
  const me = await api('/api/auth/me');
  state.user = me.user;
}

function logout(){
  state.token=null; state.user=null;
  localStorage.removeItem('token');
  render();
}

async function login(e){
  e&&e.preventDefault();
  const email = $('#login-email').value.trim();
  const password = $('#login-password').value.trim();
  try{
    const r = await api('/api/auth/login', { method:'POST', body:{ email,password } });
    state.token = r.token; localStorage.setItem('token', r.token); state.user=r.user;
    await loadActivities();
    render();
  }catch(err){ alert('Login error'); }
}

async function register(e){
  e&&e.preventDefault();
  const email = $('#reg-email').value.trim();
  const password = $('#reg-password').value.trim();
  const name = $('#reg-name').value.trim();
  const role = $('#reg-role').value;
  try{
    const r = await api('/api/auth/register', { method:'POST', body:{ email,password,name,role } });
    state.token = r.token; localStorage.setItem('token', r.token); state.user=r.user;
    await loadActivities();
    render();
  }catch(err){ alert('Register error: '+(err.error||'')); }
}

async function addActivity(e){
  e&&e.preventDefault();
  const title_fr = $('#act-title-fr').value.trim();
  const title_en = $('#act-title-en').value.trim();
  const price = +$('#act-price').value;
  const location = $('#act-location').value.trim();
  try{
    const r = await api('/api/activities', { method:'POST', body:{ title_fr, title_en, price, location } });
    await loadActivities(); render();
  }catch(err){ alert('Add failed'); }
}

async function book(id){
  try{
    const r = await api('/api/bookings', { method:'POST', body:{ activityId:id } });
    alert(lang==='fr'?'Réservation créée':'Booking created');
  }catch(err){ alert('Booking failed'); }
}

async function stripeOnboard(){
  try{
    const { accountId } = await api('/api/stripe/create-account', { method:'POST' });
    const { url } = await api('/api/stripe/create-onboarding-link', { method:'POST' });
    window.location = url;
  }catch(err){ alert('Stripe: configure .env'); }
}

function ActivityCard(a){
  const title = lang==='fr'?a.title_fr:a.title_en;
  return `<div class="item">
    <div>
      <div><b>${title}</b> — €${a.price}</div>
      <div class="muted">${a.location||''}</div>
    </div>
    <div>
      ${state.user?.role==='traveler' ? `<button onclick="book('${a.id}')">${i18n('book')}</button>`:''}
    </div>
  </div>`;
}

function renderHeader(){
  return `<div class="nav"><div class="nav-inner">
    <div class="logo"><div class="logo-badge">TP</div> Travel Platform</div>
    <div class="spacer"></div>
    <select class="lang" onchange="setLang(this.value)">
      <option value="fr" ${lang==='fr'?'selected':''}>FR</option>
      <option value="en" ${lang==='en'?'selected':''}>EN</option>
    </select>
    ${state.user? `<button class="ghost" onclick="logout()">${i18n('logout')}</button>`:''}
  </div></div>`;
}

function renderAuth(){
  return `<div class="container grid">
    <div class="col-6">
      <div class="card">
        <h3 class="title">${i18n('signin')}</h3>
        <form onsubmit="login(event)">
          <input id="login-email" placeholder="${i18n('email')}" type="email">
          <div style="height:10px"></div>
          <input id="login-password" placeholder="${i18n('password')}" type="password">
          <div style="height:10px"></div>
          <button>${i18n('signin')}</button>
        </form>
        <div class="muted" style="margin-top:8px">Démo: host@demo.local / Host1234. • traveler@demo.local / Traveler1234.</div>
      </div>
    </div>
    <div class="col-6">
      <div class="card">
        <h3 class="title">${i18n('signup')}</h3>
        <form onsubmit="register(event)" class="two">
          <input id="reg-name" placeholder="${i18n('name')}" required>
          <select id="reg-role">
            <option value="traveler">${i18n('traveler')}</option>
            <option value="host">${i18n('host')}</option>
            <option value="provider">${i18n('provider')}</option>
          </select>
          <input id="reg-email" placeholder="${i18n('email')}" type="email" required>
          <input id="reg-password" placeholder="${i18n('password')}" type="password" required>
          <div style="grid-column:1/-1"><button>${i18n('signup')}</button></div>
        </form>
      </div>
    </div>
  </div>`;
}

function renderTraveler(){
  return `<div class="container grid">
    <div class="col-8">
      <div class="card">
        <h3 class="title">${i18n('activities')}</h3>
        <div class="list">${state.activities.map(ActivityCard).join('')}</div>
      </div>
    </div>
    <div class="col-4">
      <div class="card">
        <h3 class="title">${i18n('dashboard')}</h3>
        <div class="muted">Bienvenue, ${state.user.name} (${i18n(state.user.role)})</div>
        <div class="muted">Vos réservations apparaitront ici.</div>
      </div>
    </div>
  </div>`;
}

function renderHost(){
  return `<div class="container grid">
    <div class="col-8">
      <div class="card">
        <h3 class="title">${i18n('myActivities')}</h3>
        <div class="list">${state.activities.filter(a=>a.hostId===state.user.id).map(ActivityCard).join('')||'<div class="muted">Aucune activité pour le moment.</div>'}</div>
      </div>
    </div>
    <div class="col-4">
      <div class="card">
        <h3 class="title">${i18n('dashboard')}</h3>
        <button onclick="stripeOnboard()">${i18n('onboard')}</button>
        <div class="muted" style="margin-top:10px">${i18n('connectNeeded')}</div>
      </div>
      <div style="height:16px"></div>
      <div class="card">
        <h3 class="title">${i18n('add')}</h3>
        <form class="two" onsubmit="addActivity(event)">
          <input id="act-title-fr" placeholder="Titre (FR)" required>
          <input id="act-title-en" placeholder="Title (EN)" required>
          <input id="act-price" placeholder="Prix (€)" type="number" min="1" required>
          <input id="act-location" placeholder="Lieu">
          <div style="grid-column:1/-1"><button>${i18n('add')}</button></div>
        </form>
      </div>
    </div>
  </div>`;
}

function renderProvider(){
  return `<div class="container grid">
    <div class="col-8">
      <div class="card"><h3 class="title">${i18n('bookings')}</h3>
        <div class="muted">Les réservations liées à vos prestations apparaîtront ici.</div>
      </div>
    </div>
    <div class="col-4">
      <div class="card"><h3 class="title">${i18n('dashboard')}</h3>
        <div class="muted">Bienvenue, ${state.user.name} (${i18n(state.user.role)})</div>
      </div>
    </div>
  </div>`;
}

function renderAdmin(){
  return `<div class="container grid">
    <div class="col-6">
      <div class="card"><h3 class="title">${i18n('admin')}</h3>
        <div class="muted">Stats et gestion (démo).</div>
        <a class="pill" href="/api/admin/stats" target="_blank">/api/admin/stats</a>
      </div>
    </div>
  </div>`;
}

function render(){
  $('#app').innerHTML = renderHeader() + (state.user
    ? (state.user.role==='traveler' ? renderTraveler()
      : state.user.role==='host' ? renderHost()
      : state.user.role==='provider' ? renderProvider()
      : renderAdmin())
    : renderAuth());
  $('#lang').value = lang;
}

// boot
(async ()=>{
  const saved = localStorage.getItem('token');
  if (saved) state.token = saved;
  try { await tryMe(); } catch {}
  try { await loadActivities(); } catch {}
  render();
})();
