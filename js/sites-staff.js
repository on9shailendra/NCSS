// =========================================================================
// MODULE 4: SITES & ACCESS SETUP (OPTIONAL RATES, GSTIN, LOGO, ASSIGN SUPERVISORS)
// =========================================================================
function renderSitesSetupModule() {
  setHeader('Sites & Supervisor Access Setup', 'Add client sites with optional GSTIN, optional monthly wages, site logo, and assign Supervisor Access Keys');
  const container = document.getElementById('main-content');

  const rows = state.sites.map(s => {
    const sups = state.users
      .filter(u => u.role === 'supervisor' && (u.assignedSites || []).includes(s.id))
      .map(u => `<span class="px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-500/20 text-blue-800 dark:text-blue-300 text-[10px] font-bold">${u.name} (${u.accessKey || 'ID'})</span>`)
      .join(' ');
    return `
      <tr class="border-b border-slate-100 dark:border-slate-800 text-xs">
        <td class="px-4 py-3">
          <div class="flex items-center gap-2.5">
            ${s.logo ? `<img src="${s.logo}" class="w-10 h-7 object-contain bg-white p-0.5 rounded border border-slate-200 shrink-0" />` : '<div class="w-10 h-7 rounded bg-slate-100 dark:bg-obsidian-800 flex items-center justify-center text-[9px] text-slate-400 shrink-0">N/A</div>'}
            <div>
              <div class="font-bold text-slate-900 dark:text-white">${s.name}</div>
              <div class="text-[11px] text-slate-500">${s.city}</div>
            </div>
          </div>
        </td>
        <td class="px-4 py-3 space-y-1">
          <div><span class="px-2.5 py-1 rounded-full text-[10px] font-bold ${getSiteAttendanceStartDay(s) > 1 ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-300' : 'bg-slate-100 text-slate-600 dark:bg-obsidian-800 dark:text-slate-300'}">${formatAttendanceCycleBadge(s)}</span></div>
          <div>${s.shiftRosterEnabled
            ? `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9.5px] font-extrabold bg-amber-100 text-amber-900 dark:bg-gold-400/20 dark:text-gold-400">Roster ON • ${s.shiftRosterMode === '8hr' ? '8h' : (s.shiftRosterMode === 'custom' ? 'Custom' : '12h')}${Number(s.shiftRosterReminderDays) > 0 ? ' • ' + s.shiftRosterReminderDays + 'd Rem' : ''}</span>`
            : `<span class="text-[10px] text-slate-400">No Shift Roster</span>`}</div>
        </td>
        <td class="px-4 py-3 font-mono text-[11px] space-y-1">
          <div>${s.gstin || '<span class="text-slate-400">Optional / Not Set</span>'}</div>
          ${s.tdsEnabled ? `<div><span class="px-2 py-0.5 rounded-full text-[9.5px] font-extrabold bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-300 font-sans">TDS Cut: ${Number(s.tdsRate ?? 2)}% (${s.tdsBase === 'gross' ? 'Gross' : 'Taxable'})</span></div>` : ''}
        </td>
        <td class="px-4 py-3 text-[11px]">
          ${(s.managerName || s.managerWhatsapp || s.managerEmail)
            ? `<div class="font-bold text-slate-800 dark:text-slate-200">${s.managerName || 'Site Manager'}</div>
               <div class="font-mono text-[10px] text-emerald-600 dark:text-emerald-400">${s.managerWhatsapp ? 'WA: ' + s.managerWhatsapp : ''}</div>
               <div class="text-[10px] text-blue-600 dark:text-blue-400 truncate max-w-[170px]">${s.managerEmail || ''}</div>`
            : '<span class="text-slate-400">Not added (Optional)</span>'}
        </td>
        <td class="px-4 py-3"><div class="flex flex-wrap gap-1">${sups || '<span class="text-slate-400">Unassigned</span>'}</div></td>
        <td class="px-4 py-3">
          <div class="flex items-center gap-1.5 flex-wrap">
            <button onclick="openSiteModal('${s.id}')" class="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-obsidian-800 hover:border-amber-400 border border-transparent text-xs font-bold">Edit / Assign</button>
            ${currentUser.role === 'admin' ? `
              <button onclick="deleteSitePermanently('${s.id}')" class="px-3 py-1.5 rounded-lg bg-red-50 hover:bg-crimson-600 dark:bg-crimson-600/20 dark:hover:bg-crimson-600 text-crimson-700 hover:text-white dark:text-red-300 dark:hover:text-white border border-red-300 dark:border-crimson-600/40 text-xs font-bold inline-flex items-center gap-1 transition">
                <i data-lucide="trash-2" class="w-3.5 h-3.5"></i> Remove Site
              </button>` : ''}
          </div>
        </td>
      </tr>`;
  }).join('');

  container.innerHTML = `
    <div class="flex justify-end mb-4">
      <button onclick="openSiteModal()" class="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-gold-400 text-obsidian-950 text-xs font-bold shadow inline-flex items-center gap-1.5">
        <i data-lucide="plus" class="w-4 h-4"></i> Add Client Site
      </button>
    </div>
    <div class="bg-white dark:bg-obsidian-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead class="bg-slate-100 dark:bg-obsidian-950 text-[11px] uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th class="px-4 py-3">Site & Logo</th>
              <th class="px-4 py-3">Attendance Period</th>
              <th class="px-4 py-3">Site GSTIN (Optional)</th>
              <th class="px-4 py-3">Site Manager (WA / Email)</th>
              <th class="px-4 py-3">Assigned Supervisors</th>
              <th class="px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </div>
  `;
}

function openSiteModal(siteId = null) {
  document.getElementById('site-edit-id').value = siteId || '';
  const logoFileInput = document.getElementById('site-logo-file-input');
  if (logoFileInput) logoFileInput.value = '';
  const supervisors = state.users.filter(u => u.role === 'supervisor');

  if (siteId) {
    const s = state.sites.find(x => x.id === siteId);
    document.getElementById('modal-site-title').textContent = 'Edit Site & Supervisor Access';
    document.getElementById('site-name').value = s.name;
    document.getElementById('site-city').value = s.city;
    document.getElementById('site-address').value = (s.address || '').replace(/\n/g, ', ');
    document.getElementById('site-gstin').value = s.gstin || '';
    const tEn = document.getElementById('site-tds-enabled');
    if (tEn) tEn.checked = Boolean(s.tdsEnabled);
    const tRate = document.getElementById('site-tds-rate');
    if (tRate) tRate.value = (s.tdsRate !== undefined && s.tdsRate !== '' && !isNaN(Number(s.tdsRate))) ? String(s.tdsRate) : '2';
    const tBase = document.getElementById('site-tds-base');
    if (tBase) tBase.value = s.tdsBase === 'gross' ? 'gross' : 'taxable';
    toggleSiteModalTdsConfig();
    document.getElementById('site-ss-wage').value = s.ssWage || '';
    document.getElementById('site-sg-wage').value = s.sgWage || '';
    document.getElementById('site-mgr-name').value = s.managerName || '';
    document.getElementById('site-mgr-whatsapp').value = s.managerWhatsapp || '';
    document.getElementById('site-mgr-email').value = s.managerEmail || '';
    document.getElementById('site-att-start-day').value = String(getSiteAttendanceStartDay(s));
    updateSitePeriodPreview();
    const rEn = document.getElementById('site-roster-enabled');
    if (rEn) rEn.checked = Boolean(s.shiftRosterEnabled);
    const rMode = document.getElementById('site-roster-shift-mode');
    if (rMode) rMode.value = s.shiftRosterMode || '12hr';
    const rRem = document.getElementById('site-roster-reminder-days');
    if (rRem) rRem.value = String(s.shiftRosterReminderDays !== undefined ? s.shiftRosterReminderDays : 15);
    toggleSiteModalRosterConfig();
    document.getElementById('site-logo-data').value = s.logo || '';
    updateSiteLogoPreview(s.logo || '');

    document.getElementById('site-assign-supervisors').innerHTML = supervisors.map(u => `
      <label class="flex items-center justify-between gap-2 cursor-pointer p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-obsidian-800">
        <span class="flex items-center gap-2">
          <input type="checkbox" value="${u.id}" class="site-sup-cb accent-amber-500" ${(u.assignedSites || []).includes(siteId) ? 'checked' : ''} />
          <strong>${u.name}</strong>
        </span>
        <span class="font-mono text-[10px] text-blue-600 dark:text-blue-400">Key: ${u.accessKey || 'N/A'}</span>
      </label>`).join('') || '<p class="text-slate-400">No supervisors created yet. Create one in Staff & Access Keys.</p>';
  } else {
    document.getElementById('modal-site-title').textContent = 'Add Client Site';
    document.getElementById('site-name').value = '';
    document.getElementById('site-city').value = '';
    document.getElementById('site-address').value = '';
    document.getElementById('site-gstin').value = '';
    const tEn = document.getElementById('site-tds-enabled');
    if (tEn) tEn.checked = false;
    const tRate = document.getElementById('site-tds-rate');
    if (tRate) tRate.value = '2';
    const tBase = document.getElementById('site-tds-base');
    if (tBase) tBase.value = 'taxable';
    toggleSiteModalTdsConfig();
    document.getElementById('site-ss-wage').value = '';
    document.getElementById('site-sg-wage').value = '';
    document.getElementById('site-mgr-name').value = '';
    document.getElementById('site-mgr-whatsapp').value = '';
    document.getElementById('site-mgr-email').value = '';
    document.getElementById('site-att-start-day').value = '1';
    updateSitePeriodPreview();
    const rEn = document.getElementById('site-roster-enabled');
    if (rEn) rEn.checked = false;
    const rMode = document.getElementById('site-roster-shift-mode');
    if (rMode) rMode.value = '12hr';
    const rRem = document.getElementById('site-roster-reminder-days');
    if (rRem) rRem.value = '15';
    toggleSiteModalRosterConfig();
    document.getElementById('site-logo-data').value = '';
    updateSiteLogoPreview('');

    document.getElementById('site-assign-supervisors').innerHTML = supervisors.map(u => `
      <label class="flex items-center justify-between gap-2 cursor-pointer p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-obsidian-800">
        <span class="flex items-center gap-2">
          <input type="checkbox" value="${u.id}" class="site-sup-cb accent-amber-500" />
          <strong>${u.name}</strong>
        </span>
        <span class="font-mono text-[10px] text-blue-600 dark:text-blue-400">Key: ${u.accessKey || 'N/A'}</span>
      </label>`).join('') || '<p class="text-slate-400">No supervisors created yet.</p>';
  }
  openModal('modal-site');
}

function updateSitePeriodPreview() {
  const box = document.getElementById('site-att-period-preview');
  const sel = document.getElementById('site-att-start-day');
  if (!box || !sel) return;
  const startDay = Number(sel.value) || 1;
  const sampleYM = ymString(getTodayDate());
  const sample = getSiteAttendanceSlots({ attendanceStartDay: startDay }, sampleYM);
  if (startDay === 1) {
    box.innerHTML = `Standard monthly sheet. Example for <strong>${formatMonthLabel(sampleYM)}</strong>: <strong>${sample.periodLabel}</strong> (${sample.totalDays} days).`;
  } else {
    box.innerHTML = `Custom site cycle! When you select <strong>${formatMonthLabel(sampleYM)}</strong>, slots will auto-build from <strong>${sample.periodLabel}</strong> (${sample.totalDays} days).`;
  }
}

function updateSiteLogoPreview(dataUri) {
  const box = document.getElementById('site-logo-preview-box');
  const removeBtn = document.getElementById('site-logo-remove-btn');
  const uploadLbl = document.getElementById('site-logo-upload-label');
  if (dataUri) {
    box.innerHTML = `<img src="${dataUri}" class="max-w-full max-h-full object-contain" />`;
    if (removeBtn) removeBtn.classList.remove('hidden');
    if (uploadLbl) uploadLbl.textContent = 'Change Logo';
  } else {
    box.textContent = 'No Logo';
    if (removeBtn) removeBtn.classList.add('hidden');
    if (uploadLbl) uploadLbl.textContent = 'Upload PNG/JPG';
  }
  safeIcons();
}

function removeSiteLogo() {
  const hiddenEl = document.getElementById('site-logo-data');
  const fileInp = document.getElementById('site-logo-file-input');
  if (hiddenEl) hiddenEl.value = '';
  if (fileInp) fileInp.value = '';
  updateSiteLogoPreview('');
  showToast('Site logo removed! Click "Save Site" to update permanently.', 'info');
}

function handleSiteLogoUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    document.getElementById('site-logo-data').value = ev.target.result;
    updateSiteLogoPreview(ev.target.result);
  };
  reader.readAsDataURL(file);
}

function submitSiteForm(e) {
  e.preventDefault();
  const id = document.getElementById('site-edit-id').value;
  const name = document.getElementById('site-name').value.trim();
  const city = document.getElementById('site-city').value.trim();
  const addrRaw = document.getElementById('site-address').value.trim();
  const ssRaw = document.getElementById('site-ss-wage').value.trim();
  const sgRaw = document.getElementById('site-sg-wage').value.trim();

  const payload = {
    name,
    city,
    address: addrRaw ? addrRaw.split(',').map(x => x.trim()).join('\n') : `THE SITE INCHARGE\n${name.toUpperCase()}\n${city.toUpperCase()}`,
    gstin: document.getElementById('site-gstin').value.trim().toUpperCase(),
    tdsEnabled: Boolean(document.getElementById('site-tds-enabled')?.checked),
    tdsRate: Math.max(0, Math.min(30, Number(document.getElementById('site-tds-rate')?.value ?? 2) || 0)),
    tdsBase: document.getElementById('site-tds-base')?.value === 'gross' ? 'gross' : 'taxable',
    ssWage: ssRaw ? Number(ssRaw) : null,
    sgWage: sgRaw ? Number(sgRaw) : null,
    managerName: document.getElementById('site-mgr-name').value.trim(),
    managerWhatsapp: document.getElementById('site-mgr-whatsapp').value.trim(),
    managerEmail: document.getElementById('site-mgr-email').value.trim(),
    attendanceStartDay: Math.min(28, Math.max(1, Number(document.getElementById('site-att-start-day')?.value) || 1)),
    shiftRosterEnabled: Boolean(document.getElementById('site-roster-enabled')?.checked),
    shiftRosterMode: document.getElementById('site-roster-shift-mode')?.value || '12hr',
    shiftRosterReminderDays: Number(document.getElementById('site-roster-reminder-days')?.value ?? 15),
    logo: document.getElementById('site-logo-data').value || ''
  };

  let targetSiteId = id;
  if (id) {
    Object.assign(state.sites.find(s => s.id === id), payload);
  } else {
    targetSiteId = `site-${Date.now()}`;
    state.sites.push({ id: targetSiteId, ...payload });
    state.users.filter(u => u.role === 'admin' || u.role === 'accountant').forEach(u => {
      if (!u.assignedSites.includes(targetSiteId)) u.assignedSites.push(targetSiteId);
    });
  }

  // Sync Supervisor site assignments directly from checkboxes!
  const checkedSupIds = Array.from(document.querySelectorAll('.site-sup-cb:checked')).map(cb => cb.value);
  state.users.filter(u => u.role === 'supervisor').forEach(u => {
    u.assignedSites = (u.assignedSites || []).filter(sid => sid !== targetSiteId);
    if (checkedSupIds.includes(u.id)) u.assignedSites.push(targetSiteId);
  });

  recordPortalChange('Sites', `${id ? 'Updated' : 'Added'} site: ${name}`);
  saveState();
  closeModal('modal-site');
  renderSidebar();
  renderMain();
  showToast(`${name} saved${payload.shiftRosterEnabled ? ' (Shift Roster Enabled)' : ''} & permissions synced!`, 'success');
}

function deleteSitePermanently(siteId) {
  if (currentUser.role !== 'admin') { showToast('Only Admin can remove a site!', 'error'); return; }
  const site = state.sites.find(s => s.id === siteId);
  if (!site) return;
  const shCount = (state.sheets || []).filter(sh => sh.siteId === siteId).length;
  const payCount = (state.paymentSheets || []).filter(ps => ps.siteId === siteId).length;
  const invCount = (state.invoices || []).filter(inv => inv.siteId === siteId).length;
  if (!confirm(`PERMANENTLY REMOVE SITE: "${site.name}" (${site.city})?

This will remove:
• ${shCount} monthly attendance sheet(s)
• ${payCount} payment sheet(s)
• ${invCount} invoice(s)

Note: Guards in the Guard Directory will be kept safely as 'Unassigned'.

Click OK to remove this site permanently.`)) return;

  state.sites = state.sites.filter(s => s.id !== siteId);
  (state.users || []).forEach(u => {
    u.assignedSites = (u.assignedSites || []).filter(sid => sid !== siteId);
  });
  (state.personnel || []).forEach(per => {
    if (per.siteId === siteId) per.siteId = '';
  });
  const removedSheetIds = (state.sheets || []).filter(sh => sh.siteId === siteId).map(sh => sh.id);
  removedSheetIds.forEach(sid => delete attendanceDirtyMap[sid]);
  state.sheets = (state.sheets || []).filter(sh => sh.siteId !== siteId);
  state.paymentSheets = (state.paymentSheets || []).filter(ps => ps.siteId !== siteId);
  state.invoices = (state.invoices || []).filter(inv => inv.siteId !== siteId);
  if (state.shiftRosters && typeof state.shiftRosters === 'object') {
    Object.keys(state.shiftRosters).forEach(k => {
      if (k === siteId || k.startsWith(siteId + '__')) delete state.shiftRosters[k];
    });
  }

  if (selectedSiteId === siteId) { selectedSiteId = null; selectedMonth = null; }
  if (paySelectedSite === siteId) paySelectedSite = state.sites[0]?.id || 'ALL';
  if (sendUpdSiteId === siteId) sendUpdSiteId = state.sites[0]?.id || '';

  recordPortalChange('Sites', `Removed site: ${site.name}`);
  saveState();
  renderMain();
  showToast(`Site "${site.name}" removed permanently.`, 'info');
}

// =========================================================================
// MODULE 5: STAFF CREDENTIALS & SUPERVISOR ACCESS KEYS (ADMIN ONLY)
// =========================================================================
function renderUsersModule() {
  setHeader('Staff Credentials & Access Keys', 'Create Supervisors with unique Access Keys, assign sites, or revoke access in one click');
  const container = document.getElementById('main-content');

  const rows = state.users.map(u => {
    const siteNames = u.role === 'supervisor'
      ? (u.assignedSites || []).map(sid => state.sites.find(s => s.id === sid)?.name).filter(Boolean).join(', ') || 'None'
      : 'All Sites';
    return `
      <tr class="border-b border-slate-100 dark:border-slate-800 text-xs">
        <td class="px-4 py-3 font-bold">${u.name}</td>
        <td class="px-4 py-3 font-mono">${u.email}</td>
        <td class="px-4 py-3 uppercase font-bold text-amber-600 dark:text-gold-400">${u.role}</td>
        <td class="px-4 py-3">
          ${u.role === 'supervisor' && u.accessKey ? `
            <button onclick="copyKey('${u.accessKey}')" class="px-2.5 py-1 rounded-lg bg-blue-100 dark:bg-blue-500/20 text-blue-800 dark:text-blue-300 font-mono font-bold text-[11px] inline-flex items-center gap-1.5 hover:bg-blue-200 transition" title="Click to copy Access Key">
              ${u.accessKey} <i data-lucide="copy" class="w-3 h-3"></i>
            </button>` : '<span class="text-slate-400">—</span>'}
        </td>
        <td class="px-4 py-3 text-slate-500 max-w-xs truncate">${siteNames}</td>
        <td class="px-4 py-3">
          <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${u.active ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400' : 'bg-red-100 text-red-700 dark:bg-crimson-600/20 dark:text-red-300'}">${u.active ? 'Active' : 'Inactive'}</span>
        </td>
        <td class="px-4 py-3">
          <div class="flex items-center gap-1.5">
            <button onclick="openUserModal('${u.id}')" class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-obsidian-800 text-xs font-bold hover:text-amber-500">Edit / Sites</button>
            ${u.id !== currentUser.id ? `
              <button onclick="toggleUserActive('${u.id}')" class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-obsidian-800 text-xs font-bold hover:text-crimson-500">
                ${u.active ? 'Deactivate' : 'Activate'}
              </button>` : ''}
          </div>
        </td>
      </tr>`;
  }).join('');

  container.innerHTML = `
    <div class="flex justify-end mb-4">
      <button onclick="openUserModal()" class="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-gold-400 text-obsidian-950 text-xs font-bold shadow inline-flex items-center gap-1.5">
        <i data-lucide="key-round" class="w-4 h-4"></i> + Create Supervisor Key / Staff Login
      </button>
    </div>
    <div class="bg-white dark:bg-obsidian-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead class="bg-slate-100 dark:bg-obsidian-950 text-[11px] uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th class="px-4 py-3">Staff Name</th>
              <th class="px-4 py-3">Login ID</th>
              <th class="px-4 py-3">Role</th>
              <th class="px-4 py-3">Supervisor Access Key</th>
              <th class="px-4 py-3">Assigned Sites</th>
              <th class="px-4 py-3">Status</th>
              <th class="px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </div>
  `;
}

function generateRandomSupKey() {
  return `NCSS-SUP-${Math.floor(1000 + Math.random() * 9000)}`;
}
function regenerateAccessKey() {
  document.getElementById('new-user-key').value = generateRandomSupKey();
}
function copyKey(key) {
  navigator.clipboard?.writeText(key);
  showToast(`Copied Access Key: ${key}`, 'success');
}

function openUserModal(userId = null) {
  document.getElementById('edit-user-id').value = userId || '';
  const u = userId ? state.users.find(x => x.id === userId) : null;

  document.getElementById('modal-user-title').textContent = u ? 'Edit Staff & Site Access' : 'Create Staff Login & Key';
  document.getElementById('new-user-name').value = u ? u.name : '';
  document.getElementById('new-user-email').value = u ? u.email : '';
  document.getElementById('new-user-pass').value = u ? u.password : 'ncss@2026';
  document.getElementById('new-user-role').value = u ? u.role : 'supervisor';
  document.getElementById('new-user-key').value = u ? (u.accessKey || generateRandomSupKey()) : generateRandomSupKey();

  document.getElementById('assign-sites-checkboxes').innerHTML = state.sites.map(s => `
    <label class="flex items-center gap-2 cursor-pointer p-1">
      <input type="checkbox" value="${s.id}" class="assign-site-cb accent-amber-500" ${u ? ((u.assignedSites || []).includes(s.id) ? 'checked' : '') : ''} />
      <span>${s.name} (${s.city})</span>
    </label>`).join('');

  toggleAssignSitesBox();
  openModal('modal-user');
}

function toggleAssignSitesBox() {
  const isSup = document.getElementById('new-user-role').value === 'supervisor';
  document.getElementById('assign-sites-box').classList.toggle('hidden', !isSup);
  document.getElementById('access-key-field').classList.toggle('hidden', !isSup);
}

function submitUserForm(e) {
  e.preventDefault();
  const editId = document.getElementById('edit-user-id').value;
  const role = document.getElementById('new-user-role').value;
  const assigned = role === 'supervisor'
    ? Array.from(document.querySelectorAll('.assign-site-cb:checked')).map(cb => cb.value)
    : state.sites.map(s => s.id);

  const payload = {
    name: document.getElementById('new-user-name').value.trim(),
    email: document.getElementById('new-user-email').value.trim(),
    password: document.getElementById('new-user-pass').value.trim(),
    role,
    accessKey: role === 'supervisor' ? (document.getElementById('new-user-key').value.trim().toUpperCase() || generateRandomSupKey()) : '',
    assignedSites: assigned
  };

  if (editId) {
    Object.assign(state.users.find(x => x.id === editId), payload);
    showToast('Staff access & key updated!', 'success');
  } else {
    state.users.push({ id: `u-${Date.now()}`, ...payload, active: true });
    showToast(
      role === 'supervisor'
        ? `Supervisor created! Access Key: ${payload.accessKey}`
        : 'Staff login created!',
      'success'
    );
  }
  recordPortalChange('Staff & Keys', `${editId ? 'Updated' : 'Created'} ${role}: ${payload.name}`);
  saveState();
  closeModal('modal-user');
  renderMain();
}

function toggleUserActive(uid) {
  const u = state.users.find(x => x.id === uid);
  if (!u) return;
  u.active = !u.active;
  recordPortalChange('Staff & Keys', `Marked ${u.name} as ${u.active ? 'Active' : 'Inactive'}`);
  saveState();
  renderMain();
  showToast(`${u.name} marked ${u.active ? 'Active' : 'Inactive'}.`, 'info');
}


