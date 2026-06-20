/* ============================================
   LEADFLOW CRM v2 — APP LOGIC
   localStorage-backed, no dependencies
============================================ */

// ── DATA STORE ───────────────────────────────
const STORE_KEY = 'leadflow_v2_leads';

function getLeads() {
  try { return JSON.parse(localStorage.getItem(STORE_KEY)) || seedData(); }
  catch { return seedData(); }
}
function saveLeads(leads) { localStorage.setItem(STORE_KEY, JSON.stringify(leads)); }

function seedData() {
  const leads = [
    { id: uid(), name: 'Sarah Johnson',  email: 'sarah.j@techcorp.com',    phone: '+1 (415) 555-0101', company: 'TechCorp',     source: 'Website Contact Form', status: 'converted', notes: 'Interested in the enterprise plan. Had a great demo call.', followup: '',          createdAt: daysAgo(30) },
    { id: uid(), name: 'Michael Chen',   email: 'm.chen@designstudio.io',   phone: '+1 (312) 555-0182', company: 'Design Studio',source: 'LinkedIn',             status: 'contacted', notes: 'Reached out after seeing our portfolio. Following up on proposal.', followup: tomorrow(),   createdAt: daysAgo(14) },
    { id: uid(), name: 'Priya Patel',    email: 'priya@startupxyz.co',     phone: '+91 98765 43210',   company: 'StartupXYZ',  source: 'Google Ads',           status: 'new',       notes: 'Filled out the pricing inquiry form. Looking for startup-friendly pricing.', followup: tomorrow(), createdAt: daysAgo(2) },
    { id: uid(), name: 'Carlos Rivera',  email: 'c.rivera@globalfirm.com', phone: '+1 (212) 555-0043', company: 'Global Firm', source: 'Referral',             status: 'contacted', notes: 'Referred by Sarah Johnson. Needs custom integration.', followup: '',              createdAt: daysAgo(7) },
    { id: uid(), name: 'Emily Watson',   email: 'emily.w@brandco.com',     phone: '+44 20 7946 0958',  company: 'BrandCo',     source: 'Website Contact Form', status: 'new',       notes: 'Asked about white-label options for their agency.', followup: nextWeek(),       createdAt: daysAgo(1) },
    { id: uid(), name: 'Raj Malhotra',   email: 'raj.m@infosys.in',        phone: '+91 99999 12345',   company: 'InfoSys Ltd', source: 'Cold Outreach',        status: 'new',       notes: 'Responded to cold email. Interested in the analytics module.', followup: '',     createdAt: daysAgo(3) },
    { id: uid(), name: 'Lisa Tran',      email: 'ltran@mediagroup.com',    phone: '+1 (310) 555-0199', company: 'Media Group', source: 'LinkedIn',             status: 'converted', notes: 'Signed the contract. Full onboarding scheduled next Monday.', followup: '',      createdAt: daysAgo(45) },
    { id: uid(), name: 'David Okonkwo',  email: 'd.okonkwo@fintech.ng',    phone: '+234 80 1234 5678', company: 'FinTech NG',  source: 'Google Ads',           status: 'contacted', notes: 'Demo done. Waiting for budget approval from CFO.', followup: daysAgo(-3),        createdAt: daysAgo(10) },
  ];
  saveLeads(leads);
  return leads;
}

// ── HELPERS ──────────────────────────────────
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function daysAgo(n) { const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString().split('T')[0]; }
function tomorrow() { return daysAgo(-1); }
function nextWeek() { return daysAgo(-7); }
function fmtDate(s) {
  if (!s) return '—';
  const d = new Date(s + 'T00:00:00');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function isOverdue(s) { return s && s < daysAgo(0); }
function isSoon(s) { const diff = s ? (new Date(s) - new Date()) / 86400000 : 99; return diff >= 0 && diff <= 2; }
function esc(s) {
  return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }

// Avatar colors palette
const AVATAR_COLORS = [
  ['#FF5C35','#FFF0EC'], ['#3B82F6','#EFF6FF'], ['#10B981','#ECFDF5'],
  ['#F59E0B','#FFFBEB'], ['#8B5CF6','#F5F3FF'], ['#EC4899','#FDF2F8'],
];
function avatarStyle(name) {
  const i = name.charCodeAt(0) % AVATAR_COLORS.length;
  return AVATAR_COLORS[i];
}
function initials(name) { return name.split(' ').map(p=>p[0]).join('').slice(0,2).toUpperCase(); }

// ── VIEW MANAGEMENT ──────────────────────────
let currentView = 'dashboard';
let editingId = null;
let filterState = 'all';
let sortState = 'date-desc';
let searchQuery = '';

function switchView(view, el) {
  if (el) {
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    el.classList.add('active');
  }
  document.querySelectorAll('.view').forEach(v => { v.classList.remove('active'); v.classList.add('hidden'); });
  const target = document.getElementById('view-' + view);
  if (target) { target.classList.remove('hidden'); target.classList.add('active'); }
  currentView = view;

  const titles = { dashboard: 'Dashboard', leads: 'All Leads', new: editingId ? 'Edit Lead' : 'Add Lead', followups: 'Follow-ups' };
  document.getElementById('topbarTitle').textContent = titles[view] || 'LeadFlow';

  if (view === 'dashboard') renderDashboard();
  if (view === 'leads') { filterState = 'all'; resetChips(); applyFiltersAndSort(); }
  if (view === 'new') {
    if (!editingId) resetForm();
    document.getElementById('formTitle').textContent = editingId ? 'Edit Lead' : 'Add New Lead';
  }
  if (view === 'followups') renderFollowups();
  if (event) event.preventDefault && event.preventDefault();
}

function toggleSidebar() { document.getElementById('sidebar').classList.toggle('open'); }

// ── INIT ─────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  renderDashboard();
  updateFollowupBadge();
});

// ── DASHBOARD ────────────────────────────────
function renderDashboard() {
  const leads = getLeads();
  renderKPIs(leads);
  renderDonut(leads);
  renderBarChart(leads);
  const recent = leads.slice().sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).slice(0,5);
  renderTable('recentLeadsTable', recent, false);
  updateFollowupBadge();
}

function updateFollowupBadge() {
  const leads = getLeads();
  const count = leads.filter(l => l.followup).length;
  const badge = document.getElementById('followupBadge');
  if (badge) badge.textContent = count > 0 ? count : '';
}

function renderKPIs(leads) {
  const total     = leads.length;
  const newL      = leads.filter(l => l.status === 'new').length;
  const contacted = leads.filter(l => l.status === 'contacted').length;
  const converted = leads.filter(l => l.status === 'converted').length;
  const rate = total ? Math.round((converted / total) * 100) : 0;

  const kpis = [
    { cls:'c-orange', icon:'📊', val:total,     label:'Total Leads',    pill:'All time' },
    { cls:'c-blue',   icon:'🔵', val:newL,       label:'New Leads',      pill:'Uncontacted' },
    { cls:'c-amber',  icon:'🕐', val:contacted,  label:'In Progress',    pill:'Contacted' },
    { cls:'c-green',  icon:'✅', val:converted,  label:'Converted',      pill:`${rate}% rate` },
  ];

  document.getElementById('kpiGrid').innerHTML = kpis.map(k => `
    <div class="kpi-card ${k.cls}">
      <div class="kpi-icon-wrap">${kpiSvg(k.cls)}</div>
      <div class="kpi-num">${k.val}</div>
      <div class="kpi-label">${k.label}</div>
      <span class="kpi-pill">${k.pill}</span>
    </div>`).join('');
}

function kpiSvg(cls) {
  const svgs = {
    'c-orange': '<svg width="18" height="18" viewBox="0 0 18 18" fill="none"><rect x="1" y="10" width="3" height="7" rx="1" fill="currentColor"/><rect x="6" y="6" width="3" height="11" rx="1" fill="currentColor"/><rect x="11" y="3" width="3" height="14" rx="1" fill="currentColor"/><path d="M15 1l1.5 1.5L14 5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    'c-blue':   '<svg width="18" height="18" viewBox="0 0 18 18" fill="none"><circle cx="8" cy="6" r="3" stroke="currentColor" stroke-width="1.5"/><path d="M2 16c0-3.314 2.686-5 6-5h4c3.314 0 6 1.686 6 5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    'c-amber':  '<svg width="18" height="18" viewBox="0 0 18 18" fill="none"><circle cx="9" cy="9" r="7" stroke="currentColor" stroke-width="1.5"/><path d="M9 5v4l3 2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    'c-green':  '<svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M3 9l4.5 4.5L15 5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  };
  return svgs[cls] || '';
}

function renderDonut(leads) {
  const sources = {};
  leads.forEach(l => { sources[l.source] = (sources[l.source] || 0) + 1; });
  const colors = ['#FF5C35','#3B82F6','#10B981','#F59E0B','#8B5CF6','#EC4899'];
  const entries = Object.entries(sources);
  const total = leads.length || 1;

  const size = 130, r = 48, cx = 65, cy = 65;
  let offset = 0;
  let slices = entries.map(([src, count], i) => {
    const pct = count / total;
    const dash = pct * 2 * Math.PI * r;
    const gap = 2 * Math.PI * r - dash;
    const slice = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none"
      stroke="${colors[i % colors.length]}" stroke-width="16"
      stroke-dasharray="${dash.toFixed(2)} ${gap.toFixed(2)}"
      stroke-dashoffset="${(-offset).toFixed(2)}"
      transform="rotate(-90 ${cx} ${cy})" opacity="0.9"/>`;
    offset += dash;
    return slice;
  }).join('');

  document.getElementById('donutChart').innerHTML = `
    <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#F3F0EC" stroke-width="16"/>
      ${slices}
      <text x="${cx}" y="${cy - 5}" text-anchor="middle" fill="#1C1917" font-size="22" font-weight="800" font-family="Bricolage Grotesque">${total}</text>
      <text x="${cx}" y="${cy + 13}" text-anchor="middle" fill="#A8A29E" font-size="9" font-weight="600" letter-spacing="1">LEADS</text>
    </svg>`;

  document.getElementById('donutLegend').innerHTML = entries.map(([src, cnt], i) =>
    `<div class="legend-item"><div class="legend-dot" style="background:${colors[i%colors.length]}"></div>${src.replace('Website Contact Form','Web Form')} <strong>(${cnt})</strong></div>`
  ).join('');
}

function renderBarChart(leads) {
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(); d.setMonth(d.getMonth() - i);
    months.push({ label: d.toLocaleString('en-US',{month:'short'}), key: d.toISOString().slice(0,7) });
  }
  const counts = months.map(m => ({ ...m, count: leads.filter(l => l.createdAt?.startsWith(m.key)).length }));
  const max = Math.max(...counts.map(c=>c.count), 1);
  document.getElementById('barChart').innerHTML = counts.map(c => `
    <div class="bar-row">
      <div class="bar-label">${c.label}</div>
      <div class="bar-track"><div class="bar-fill" style="width:${(c.count/max*100).toFixed(1)}%"></div></div>
      <div class="bar-val">${c.count}</div>
    </div>`).join('');
}

// ── TABLE RENDERING ───────────────────────────
function renderTable(containerId, leads, showActions) {
  const el = document.getElementById(containerId);
  if (!leads.length) {
    el.innerHTML = `<div class="empty-state">
      <span class="empty-icon">🔍</span>
      <h4>No leads found</h4>
      <p>Try adjusting your filters or add a new lead.</p>
    </div>`;
    return;
  }

  const rows = leads.map(l => {
    const [fg, bg] = avatarStyle(l.name);
    let fuClass = 'followup-ok', fuText = fmtDate(l.followup);
    if (l.followup) {
      if (isOverdue(l.followup)) { fuClass = 'followup-overdue'; fuText = '⚠ ' + fuText; }
      else if (isSoon(l.followup)) { fuClass = 'followup-soon'; fuText = '· ' + fuText; }
    } else { fuText = '—'; }

    return `<tr onclick="openModal('${l.id}')">
      <td>
        <div class="lead-cell">
          <div class="avatar" style="background:${bg};color:${fg}">${initials(l.name)}</div>
          <div class="lead-info">
            <div class="lead-name">${esc(l.name)}</div>
            <div class="lead-email">${esc(l.email)}</div>
          </div>
        </div>
      </td>
      <td class="lead-company">${esc(l.company||'—')}</td>
      <td><span class="source-pill">${esc(l.source)}</span></td>
      <td><span class="badge badge-${l.status}"><span class="badge-dot"></span>${cap(l.status)}</span></td>
      <td><span class="${fuClass}">${fuText}</span></td>
      <td style="color:var(--text3);font-size:12px">${fmtDate(l.createdAt)}</td>
      ${showActions ? `<td onclick="event.stopPropagation()">
        <div style="display:flex;gap:4px;justify-content:flex-end">
          <button class="btn-icon" onclick="editLead('${l.id}')" title="Edit">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M9.5 1.5l3 3L4 13H1v-3L9.5 1.5z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>
          </button>
          <button class="btn-icon danger" onclick="deleteLead('${l.id}')" title="Delete">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M1 3h12M5 3V2h4v1M3 3l.8 9h6.4L11 3" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
        </div>
      </td>` : ''}
    </tr>`;
  }).join('');

  el.innerHTML = `<table>
    <thead><tr>
      <th>Lead</th><th>Company</th><th>Source</th><th>Status</th><th>Follow-up</th><th>Added</th>
      ${showActions ? '<th style="text-align:right">Actions</th>' : ''}
    </tr></thead>
    <tbody>${rows}</tbody>
  </table>`;
}

// ── FILTERING & SORTING ───────────────────────
function resetChips() {
  document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
  const allChip = document.querySelector('.chip[data-filter="all"]');
  if (allChip) allChip.classList.add('active');
}

function filterLeads(f, el) {
  filterState = f;
  document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
  el.classList.add('active');
  applyFiltersAndSort();
}
function sortLeads(s) { sortState = s; applyFiltersAndSort(); }
function handleSearch(q) { searchQuery = q.toLowerCase(); if (currentView==='leads') applyFiltersAndSort(); }

function applyFiltersAndSort() {
  let leads = getLeads();
  if (filterState !== 'all') leads = leads.filter(l => l.status === filterState);
  if (searchQuery) leads = leads.filter(l =>
    l.name.toLowerCase().includes(searchQuery) ||
    l.email.toLowerCase().includes(searchQuery) ||
    (l.company||'').toLowerCase().includes(searchQuery) ||
    l.source.toLowerCase().includes(searchQuery)
  );
  leads = sortArr(leads, sortState);
  const lc = document.getElementById('leadCount');
  if (lc) lc.textContent = `${leads.length} lead${leads.length!==1?'s':''}`;
  renderTable('allLeadsTable', leads, true);
}

function sortArr(leads, s) {
  return leads.slice().sort((a,b) => {
    if (s==='date-desc') return b.createdAt.localeCompare(a.createdAt);
    if (s==='date-asc')  return a.createdAt.localeCompare(b.createdAt);
    if (s==='name-asc')  return a.name.localeCompare(b.name);
    if (s==='status')    return a.status.localeCompare(b.status);
    return 0;
  });
}

// ── FOLLOW-UPS ───────────────────────────────
function renderFollowups() {
  const leads = getLeads().filter(l => l.followup);
  leads.sort((a,b) => a.followup.localeCompare(b.followup));
  renderTable('followupsTable', leads, true);
}

// ── ADD / EDIT LEAD ──────────────────────────
function saveLead() {
  const name   = document.getElementById('fName').value.trim();
  const email  = document.getElementById('fEmail').value.trim();
  const source = document.getElementById('fSource').value;
  const msg    = document.getElementById('formMsg');

  if (!name || !email || !source) {
    msg.className = 'form-msg error'; msg.textContent = 'Please fill in Name, Email, and Source.';
    msg.classList.remove('hidden'); return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    msg.className = 'form-msg error'; msg.textContent = 'Enter a valid email address.';
    msg.classList.remove('hidden'); return;
  }

  const leads = getLeads();
  const existing = editingId ? leads.find(l=>l.id===editingId) : null;
  const lead = {
    id: editingId || uid(),
    name, email,
    phone:   document.getElementById('fPhone').value.trim(),
    company: document.getElementById('fCompany').value.trim(),
    source,
    status:  document.getElementById('fStatus').value,
    notes:   document.getElementById('fNotes').value.trim(),
    followup:document.getElementById('fFollowup').value,
    createdAt: existing?.createdAt || daysAgo(0),
  };

  if (editingId) {
    const idx = leads.findIndex(l=>l.id===editingId);
    if (idx!==-1) leads[idx] = lead;
  } else {
    leads.push(lead);
  }

  saveLeads(leads);
  updateFollowupBadge();
  showToast(editingId ? 'Lead updated' : 'Lead added successfully', 'success');
  editingId = null;
  resetForm();
  switchView('leads', document.querySelector('[data-view="leads"]'));
}

function resetForm() {
  ['fName','fEmail','fPhone','fCompany','fNotes','fFollowup'].forEach(id=>{
    const el = document.getElementById(id); if(el) el.value='';
  });
  const src = document.getElementById('fSource'); if(src) src.value='';
  const st  = document.getElementById('fStatus'); if(st)  st.value='new';
  const msg = document.getElementById('formMsg'); if(msg) msg.classList.add('hidden');
  editingId = null;
  document.getElementById('formTitle').textContent = 'Add New Lead';
}

function editLead(id) {
  const lead = getLeads().find(l=>l.id===id);
  if (!lead) return;
  editingId = id;
  document.getElementById('fName').value    = lead.name;
  document.getElementById('fEmail').value   = lead.email;
  document.getElementById('fPhone').value   = lead.phone||'';
  document.getElementById('fCompany').value = lead.company||'';
  document.getElementById('fSource').value  = lead.source;
  document.getElementById('fStatus').value  = lead.status;
  document.getElementById('fNotes').value   = lead.notes||'';
  document.getElementById('fFollowup').value= lead.followup||'';
  switchView('new', document.querySelector('[data-view="new"]'));
  closeModal();
}

function deleteLead(id) {
  if (!confirm('Delete this lead? This cannot be undone.')) return;
  saveLeads(getLeads().filter(l=>l.id!==id));
  updateFollowupBadge();
  showToast('Lead deleted', 'info');
  closeModal();
  if (currentView==='leads')     applyFiltersAndSort();
  if (currentView==='dashboard') renderDashboard();
  if (currentView==='followups') renderFollowups();
}

// ── MODAL ─────────────────────────────────────
function openModal(id) {
  const lead = getLeads().find(l=>l.id===id);
  if (!lead) return;
  const [fg, bg] = avatarStyle(lead.name);

  let fuHtml = '—';
  if (lead.followup) {
    const cls = isOverdue(lead.followup) ? 'followup-overdue' : isSoon(lead.followup) ? 'followup-soon' : 'followup-ok';
    fuHtml = `<span class="${cls}">${isOverdue(lead.followup)?'⚠ ':''}${fmtDate(lead.followup)}</span>`;
  }

  document.getElementById('modalContent').innerHTML = `
    <div class="modal-avatar" style="background:${bg};color:${fg}">${initials(lead.name)}</div>
    <div class="modal-name">${esc(lead.name)}</div>
    <div class="modal-contact">${esc(lead.email)}${lead.phone ? ' · ' + esc(lead.phone) : ''}</div>

    <div class="status-row">
      <label>Update status</label>
      <select onchange="updateStatus('${lead.id}',this.value)">
        <option value="new"       ${lead.status==='new'       ?'selected':''}>🔵 New</option>
        <option value="contacted" ${lead.status==='contacted' ?'selected':''}>🟡 Contacted</option>
        <option value="converted" ${lead.status==='converted' ?'selected':''}>🟢 Converted</option>
      </select>
    </div>

    <div class="modal-grid">
      <div class="modal-field"><label>Company</label><p>${esc(lead.company||'—')}</p></div>
      <div class="modal-field"><label>Source</label><p>${esc(lead.source)}</p></div>
      <div class="modal-field"><label>Status</label><p><span class="badge badge-${lead.status}"><span class="badge-dot"></span>${cap(lead.status)}</span></p></div>
      <div class="modal-field"><label>Added</label><p>${fmtDate(lead.createdAt)}</p></div>
      <div class="modal-field"><label>Follow-up</label><p>${fuHtml}</p></div>
    </div>

    ${lead.notes ? `<div class="modal-notes-head">Notes</div><div class="notes-box">${esc(lead.notes)}</div>` : ''}

    <div class="modal-actions">
      <button class="btn-primary" onclick="editLead('${lead.id}')">
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M9.5 1.5l3 3L4 13H1v-3L9.5 1.5z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>
        Edit Lead
      </button>
      <button class="btn-danger" onclick="deleteLead('${lead.id}')">Delete</button>
    </div>`;

  document.getElementById('modal').classList.remove('hidden');
}

function updateStatus(id, status) {
  const leads = getLeads();
  const lead = leads.find(l=>l.id===id);
  if (lead) { lead.status = status; saveLeads(leads); }
  showToast(`Status → ${cap(status)}`, 'success');
  if (currentView==='dashboard') renderDashboard();
  if (currentView==='leads')     applyFiltersAndSort();
  // Re-render modal with updated data
  openModal(id);
}

function closeModal(e) {
  if (e && e.target !== document.getElementById('modal')) return;
  document.getElementById('modal').classList.add('hidden');
}

// ── TOAST ─────────────────────────────────────
let toastTimer;
function showToast(msg, type='info') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = `toast ${type}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.add('hidden'), 3000);
}
