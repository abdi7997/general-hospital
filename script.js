// Shared JS for multi-page site with requested fields
const defaultStock = {'A+':5,'A-':2,'B+':4,'B-':1,'AB+':2,'AB-':1,'O+':8,'O-':3};
const STORE_KEY = 'bb_multi_v2';
function uid(){ return 'id_'+Math.random().toString(36).slice(2,9); }
function todayISO(){ return new Date().toISOString(); }
function addDaysISO(days){ const d=new Date(); d.setDate(d.getDate()+days); return d.toISOString(); }

function loadState(){ try{ const raw = localStorage.getItem(STORE_KEY); if(!raw) return {donors:[],stock: {...defaultStock}, messages: []}; return JSON.parse(raw); }catch(e){ return {donors:[],stock: {...defaultStock}, messages: []}; } }
function saveState(s){ localStorage.setItem(STORE_KEY, JSON.stringify(s)); }
let state = loadState();
function ensureStock(){ for(const k of Object.keys(defaultStock)) if(!(k in state.stock)) state.stock[k]=0; }
ensureStock();

// Navigation toggle
document.addEventListener('click', e=>{
  if(e.target.matches('.nav-toggle')) {
    document.querySelector('.nav').classList.toggle('open');
  }
});

// Render stock anywhere with #stockGrid or #stockGridPage
function renderStock(selector='#stockGrid', totalTargetId=null){
  const container = document.querySelector(selector);
  if(!container) return;
  container.innerHTML='';
  let total=0;
  for(const [type,qty] of Object.entries(state.stock)){
    total+=Number(qty);
    const div = document.createElement('div'); div.className='stock';
    const left = document.createElement('div'); left.className='blood-type '+(type.includes('AB')?'AB':(type.startsWith('A')?'A':(type.startsWith('B')?'B':'O'))); left.textContent=type;
    const right = document.createElement('div'); right.innerHTML=`<div style="font-weight:800">${qty} <small style="color:#64748b">units</small></div><small>Type ${type}</small>`;
    div.appendChild(left); div.appendChild(right); container.appendChild(div);
  }
  if(totalTargetId){
    const el = document.getElementById(totalTargetId);
    if(el) el.textContent = total;
  }
  // also update home total if exists
  const homeTotal = document.getElementById('totalUnitsHome');
  if(homeTotal) homeTotal.textContent = total;
  const pageTotal = document.getElementById('totalUnitsPage');
  if(pageTotal) pageTotal.textContent = total;
  const donorsTotal = document.getElementById('totalUnitsDonors');
  if(donorsTotal) donorsTotal.textContent = total;
  return total;
}

// Render donors table function
function renderDonorTable(q=''){
  const tbody = document.querySelector('#donorTablePage tbody');
  if(!tbody) return;
  tbody.innerHTML = '';
  const list = state.donors.slice().reverse().filter(d=> {
    if(!q) return true;
    return (d.name||'').toLowerCase().includes(q) || (d.blood||'').toLowerCase().includes(q) || (d.email||'').toLowerCase().includes(q);
  });
  for(const d of list){
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${escapeHtml(d.name)}</td><td>${d.age||'—'}</td><td>${d.gender||'—'}</td><td><strong>${d.blood}</strong></td><td>${d.units||1}</td><td>${escapeHtml(d.storage||'—')}</td><td>${d.regDate ? (new Date(d.regDate)).toLocaleString() : '—'}</td><td>${d.expiryDate ? (new Date(d.expiryDate)).toLocaleDateString() : '—'}</td><td>${escapeHtml(d.email||'—')}</td><td><button class="btn outline" onclick="deleteDonor('${d.id}')">Delete</button></td>`;
    tbody.appendChild(tr);
  }
}

// Delete donor
function deleteDonor(id){
  if(!confirm('Ma hubtaa?')) return;
  const donor = state.donors.find(d=>d.id===id);
  if(donor){
    # Optionally decrease stock by donor.units when deleting
    state.stock[donor.blood] = Math.max(0, (Number(state.stock[donor.blood]||0) - Number(donor.units||1)));
  }
  state.donors = state.donors.filter(d=>d.id!==id);
  saveState(state); renderDonorTable(); renderStock('#stockGridPage');
}

// Count by type
function countByType(type){
  if(!type) return 0;
  return state.donors.reduce((acc,d)=> acc + (d.blood===type ? Number(d.units||1) : 0), 0);
}

// Escape helper
function escapeHtml(s){ return String(s).replace(/[&<>\"]/g, m=> ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m])); }

// DOM ready
document.addEventListener('DOMContentLoaded', ()=>{
  renderStock('#stockGrid');
  renderStock('#stockGridPage');
  renderStock('#stockGrid', 'totalUnitsHome');
  renderStock('#stockGridPage', 'totalUnitsPage');
  renderStock('#stockGridPage', 'totalUnitsDonors');
  // Messages
  const messagesList = document.getElementById('messagesList');
  if(messagesList){
    messagesList.innerHTML='';
    state.messages.forEach(m=>{
      const li = document.createElement('li'); li.textContent = m.name + ' — ' + m.email + ' : ' + m.message;
      messagesList.appendChild(li);
    });
  }

  // Contact form
  const contactForm = document.getElementById('contactForm');
  if(contactForm){
    contactForm.addEventListener('submit', (e)=>{
      e.preventDefault();
      const m = {id: uid(), name: document.getElementById('c_name').value.trim(), email: document.getElementById('c_email').value.trim(), message: document.getElementById('c_message').value.trim(), date: new Date().toISOString()};
      state.messages.push(m); saveState(state);
      alert('Fariinta waa la diiwaan geliyey. Mahadsanid!');
      contactForm.reset();
      location.reload();
    });
    document.getElementById('contactClear').addEventListener('click', ()=> contactForm.reset());
  }

  # Donor form on donate page
  const donorFormPage = document.getElementById('donorFormPage');
  if(donorFormPage){
    donorFormPage.addEventListener('submit', (e)=>{
      e.preventDefault();
      const units = Number(document.getElementById('p_units').value) || 1;
      const donor = {
        id: uid(),
        name: document.getElementById('p_name').value.trim(),
        age: document.getElementById('p_age').value,
        gender: '—',
        blood: document.getElementById('p_blood').value,
        email: document.getElementById('p_email').value,
        storage: document.getElementById('p_storage').value.trim(),
        units: units,
        regDate: new Date().toISOString(),
        expiryDate: addDaysISO(42) // default 42 days shelf-life
      };
      state.donors.push(donor);
      state.stock[donor.blood] = (Number(state.stock[donor.blood]||0) + Number(units));
      saveState(state); alert('Dhiig-bixiye la diiwaangeliyey.'); donorFormPage.reset();
      renderStock('#stockGridPage'); renderDonorTable();
    });
    document.getElementById('donorClear').addEventListener('click', ()=> donorFormPage.reset());
  }

  // Request form
  const requestFormPage = document.getElementById('requestFormPage');
  if(requestFormPage){
    requestFormPage.addEventListener('submit', (e)=>{
      e.preventDefault();
      const patient = document.getElementById('r_patient').value.trim();
      const blood = document.getElementById('r_blood').value;
      const units = Number(document.getElementById('r_units').value);
      if((state.stock[blood]||0) < units){ alert('Ma jiraan unugyo ku filan.'); return; }
      state.stock[blood] = Number(state.stock[blood]) - units; saveState(state); alert('Codsiga waa la diiwaangeliyey.'); requestFormPage.reset(); renderStock('#stockGridPage'); renderDonorTable();
    });
    document.getElementById('resetStock')?.addEventListener('click', ()=>{
      if(confirm('Reset kaydka tusaale?')){ state.stock = {...defaultStock}; saveState(state); renderStock('#stockGridPage'); }
    });
  }

  // Search donors
  const searchDonor = document.getElementById('searchDonor');
  if(searchDonor){
    searchDonor.addEventListener('input', ()=> renderDonorTable(searchDonor.value.trim().toLowerCase()));
    document.getElementById('clearSearch').addEventListener('click', ()=>{ searchDonor.value=''; renderDonorTable(); });
  }

  // Count by type
  document.getElementById('countType')?.addEventListener('click', ()=>{
    const sel = document.getElementById('typeSearch').value;
    if(!sel){ alert('Fadlan dooro nooca dhiigga.'); return; }
    const cnt = countByType(sel);
    alert(`Tirada unugyada ee ${sel}: ${cnt}`);
  });

  renderDonorTable();
});

// expose state for debugging
window._bb = { state };
