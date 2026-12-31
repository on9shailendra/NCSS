// =========================================================================
// MODULE 4: BRANCHES, SITES & ACCESS SETUP (OPERATIONAL CENTERS + INCHARGE)
// =========================================================================
let sitesSetupRegionFilter = 'ALL';

function renderSitesSetupModule() {
  setHeader(
    'Branches, Sites & Access Setup',
    'Create Operational Branches (Branch Consists Of + Site/Branch Incharge Access), manage client sites & switch branches anytime'
  );
  const container = document.getElementById('main-content');
  const branches = getAllBranchesSorted();
  const permLabelMap = Object.fromEntries(BRANCH_MODULE_CATALOG.map(m => [m.id, m.label]));

  if (sitesSetupRegionFilter !== 'ALL' && !branches.some(b => b.name === sitesSetupRegionFilter)) {
    sitesSetupRegionFilter = 'ALL';
  }

  const branchCardsHtml = branches.map(b => {
    const bLower = b.name.toLowerCase();
    const bSites = (state.sites || []).filter(s => getSiteRegion(s).toLowerCase() === bLower);
    const bSiteIds = new Set(bSites.map(s => s.id));
    const bGuardsCnt = (state.personnel || []).filter(p => (p.status || 'Active') === 'Active' && p.siteId && bSiteIds.has(p.siteId)).length;
    const inchargeUser = (state.users || []).find(u => u.id === b.inchargeUserId)
      || (state.users || []).find(u => u.role === 'branch_incharge' && (u.assignedRegions || []).some(r => String(r || '').trim().toLowerCase() === bLower));
    const isActiveWs = (hqRegionFilter === b.name);

    const brMods = Array.isArray(b.modules) && b.modules.length ? b.modules : DEFAULT_BRANCH_MODULES;
    const incPerms = inchargeUser && Array.isArray(inchargeUser.permissions)
      ? inchargeUser.permissions
      : (Array.isArray(b.inchargePermissions) ? b.inchargePermissions : DEFAULT_BRANCH_INCHARGE_PERMS);

    return `
      <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-4 border ${isActiveWs ? 'border-purple-500 ring-2 ring-purple-500/25' : 'border-slate-200 dark:border-slate-800'} shadow-sm flex flex-col justify-between gap-3">
        <div class="space-y-2.5">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="px-2 py-0.5 rounded-md text-[10px] font-mono font-extrabold ${b.isHQ ? 'bg-amber-100 text-amber-900 dark:bg-gold-400/20 dark:text-gold-400' : 'bg-purple-100 text-purple-800 dark:bg-purple-500/20 dark:text-purple-300'}">${escapeHtml(b.code || 'BR')}</span>
                <h4 class="font-display text-xl font-bold uppercase text-slate-900 dark:text-white leading-none truncate">${escapeHtml(b.name)}</h4>
                ${b.isHQ ? `<span class="px-1.5 py-0.5 rounded-full text-[9px] font-extrabold bg-amber-500 text-obsidian-950 uppercase">Main HQ</span>` : ''}
                ${isActiveWs ? `<span class="px-1.5 py-0.5 rounded-full text-[9px] font-extrabold bg-emerald-500 text-white uppercase">Active View</span>` : ''}
              </div>
              <div class="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-semibold">
                ${bSites.length} Site${bSites.length === 1 ? '' : 's'} &bull; ${bGuardsCnt} Active Staff
              </div>
            </div>
          </div>

          <!-- Linked Incharge Info -->
          <div class="p-2.5 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-200/80 dark:border-slate-800 text-[11px]">
            ${inchargeUser ? `
              <div class="flex items-center justify-between gap-2">
                <div class="min-w-0">
                  <div class="font-bold text-slate-900 dark:text-white truncate">Incharge: ${escapeHtml(inchargeUser.name)}</div>
                  <div class="font-mono text-[10px] text-slate-500 truncate">${escapeHtml(inchargeUser.email)} &bull; Pass: ${escapeHtml(inchargeUser.password)}</div>
                </div>
                ${inchargeUser.accessKey ? `
                  <button type="button" onclick="copyKey('${inchargeUser.accessKey}')" title="Copy Incharge Access Key" class="px-2 py-1 rounded-lg bg-blue-100 dark:bg-blue-500/20 text-blue-800 dark:text-blue-300 font-mono text-[10px] font-bold inline-flex items-center gap-1 shrink-0 hover:bg-blue-200 transition">
                    ${escapeHtml(inchargeUser.accessKey)} <i data-lucide="copy" class="w-3 h-3"></i>
                  </button>` : ''}
              </div>
            ` : `
              <div class="flex items-center justify-between gap-2 text-slate-400">
                <span>${b.isHQ ? 'Controlled by Main HQ Admin' : 'No Branch Incharge assigned yet'}</span>
                <button type="button" onclick="openBranchModal('${b.id}')" class="text-[10.5px] font-bold text-amber-600 dark:text-gold-400 hover:underline">+ Assign</button>
              </div>
            `}
          </div>

          <!-- Branch Consists Of -->
          <div>
            <div class="text-[9.5px] font-extrabold uppercase tracking-wider text-purple-700 dark:text-purple-300 mb-1">Branch Consists Of:</div>
            <div class="flex flex-wrap gap-1">
              ${brMods.map(m => `<span class="px-1.5 py-0.5 rounded bg-purple-100/80 dark:bg-purple-500/15 text-purple-900 dark:text-purple-200 text-[9.5px] font-bold">${escapeHtml(permLabelMap[m] || m)}</span>`).join('')}
            </div>
          </div>

          <!-- Incharge Access -->
          <div>
            <div class="text-[9.5px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-gold-400 mb-1">Incharge Access:</div>
            <div class="flex flex-wrap gap-1">
              ${incPerms.length
                ? incPerms.map(m => `<span class="px-1.5 py-0.5 rounded bg-amber-100/80 dark:bg-gold-400/15 text-amber-900 dark:text-gold-400 text-[9.5px] font-bold">${escapeHtml(permLabelMap[m] || m)}</span>`).join('')
                : '<span class="text-[10px] text-slate-400">None selected</span>'}
            </div>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-1.5 pt-2.5 border-t border-slate-100 dark:border-slate-800">
          <button type="button" onclick="setHqRegionFilter(${JSON.stringify(b.name)}, 'dashboard')" class="flex-1 px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-[11px] font-extrabold shadow-xs inline-flex items-center justify-center gap-1 transition">
            <span>Switch To Branch</span> <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i>
          </button>
          <button type="button" onclick="openSiteModal(null, ${JSON.stringify(b.name)})" class="px-2.5 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-500 text-amber-900 hover:text-obsidian-950 dark:bg-gold-400/15 dark:hover:bg-gold-400 dark:text-gold-400 dark:hover:text-obsidian-950 text-[11px] font-bold transition" title="Add a new site directly in ${escapeHtml(b.name)}">+ Site</button>
          <button type="button" onclick="openBranchModal('${b.id}')" class="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-obsidian-800 hover:border-amber-400 border border-transparent text-[11px] font-bold transition">Edit</button>
          ${!b.isHQ && currentUser.role === 'admin' ? `
            <button type="button" onclick="deleteBranchPermanently('${b.id}')" class="p-1.5 rounded-xl bg-red-50 hover:bg-crimson-600 dark:bg-crimson-600/20 dark:hover:bg-crimson-600 text-crimson-600 hover:text-white dark:text-red-400 transition" title="Delete Branch">
              <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
            </button>` : ''}
        </div>
      </div>`;
  }).join('');

  const visibleSites = sitesSetupRegionFilter === 'ALL'
    ? state.sites
    : state.sites.filter(s => getSiteRegion(s).toLowerCase() === sitesSetupRegionFilter.toLowerCase());

  const rows = visibleSites.map(s => {
    const reg = getSiteRegion(s);
    const regLower = reg.toLowerCase();
    const branchIncharges = state.users
      .filter(u => u.role === 'branch_incharge' && ((u.assignedSites || []).includes(s.id) || (u.assignedRegions || []).some(r => String(r || '').trim().toLowerCase() === regLower)))
      .map(u => `<span class="px-2 py-0.5 rounded bg-purple-100 dark:bg-purple-500/20 text-purple-800 dark:text-purple-300 text-[10px] font-bold" title="Branch Incharge">${escapeHtml(u.name)} (BI)</span>`)
      .join(' ');
    const sups = state.users
      .filter(u => u.role === 'supervisor' && (u.assignedSites || []).includes(s.id))
      .map(u => `<span class="px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-500/20 text-blue-800 dark:text-blue-300 text-[10px] font-bold">${escapeHtml(u.name)} (${u.accessKey || 'ID'})</span>`)
      .join(' ');
    return `
      <tr class="border-b border-slate-100 dark:border-slate-800 text-xs">
        <td class="px-4 py-3">
          <div class="flex items-center gap-2.5">
            ${s.logo ? `<img src="${s.logo}" class="w-10 h-7 object-contain bg-white p-0.5 rounded border border-slate-200 shrink-0" />` : '<div class="w-10 h-7 rounded bg-slate-100 dark:bg-obsidian-800 flex items-center justify-center text-[9px] text-slate-400 shrink-0">N/A</div>'}
            <div>
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="font-bold text-slate-900 dark:text-white">${escapeHtml(s.name)}</span>
                <span class="px-2 py-0.5 rounded-full text-[9.5px] font-extrabold ${reg === DEFAULT_OPERATIONAL_REGION ? 'bg-amber-100 text-amber-900 dark:bg-gold-400/20 dark:text-gold-400' : 'bg-purple-100 text-purple-800 dark:bg-purple-500/20 dark:text-purple-300'}">${escapeHtml(reg)}</span>
              </div>
              <div class="text-[11px] text-slate-500">${escapeHtml(s.city)}</div>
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
        <td class="px-4 py-3"><div class="flex flex-wrap gap-1">${branchIncharges}${branchIncharges && sups ? ' ' : ''}${sups || (!branchIncharges ? '<span class="text-slate-400">Unassigned</span>' : '')}</div></td>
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

  const regionPills = [
    `<button type="button" onclick="sitesSetupRegionFilter='ALL'; renderMain();" class="px-3 py-1.5 rounded-xl text-xs font-bold transition ${sitesSetupRegionFilter==='ALL' ? 'bg-amber-500 text-obsidian-950 shadow' : 'bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'}">All Branches (${state.sites.length})</button>`,
    ...branches.map(b => {
      const cnt = state.sites.filter(s => getSiteRegion(s).toLowerCase() === b.name.toLowerCase()).length;
      return `<button type="button" onclick="sitesSetupRegionFilter=${JSON.stringify(b.name)}; renderMain();" class="px-3 py-1.5 rounded-xl text-xs font-bold transition ${sitesSetupRegionFilter===b.name ? 'bg-purple-600 text-white shadow' : 'bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-purple-400'}">${escapeHtml(b.name)} (${cnt})</button>`;
    })
  ].join('');

  container.innerHTML = `
    <!-- SECTION 1: OPERATIONAL BRANCHES / COMMAND CENTERS -->
    <div class="mb-7 space-y-3.5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 class="font-display text-2xl font-bold uppercase text-slate-900 dark:text-white leading-none">Operational Branches &amp; Centers</h3>
          <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">Create a new Branch, choose its modules &amp; Incharge Access in one place — switch between Main HQ and any Branch from the top bar anytime.</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" onclick="openBranchModal()" class="px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-extrabold shadow-md inline-flex items-center gap-1.5 transition">
            <i data-lucide="git-branch-plus" class="w-4 h-4"></i> + Create New Branch
          </button>
          <button type="button" onclick="openSiteModal()" class="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-gold-400 text-obsidian-950 text-xs font-extrabold shadow inline-flex items-center gap-1.5 transition">
            <i data-lucide="plus" class="w-4 h-4"></i> Add Client Site
          </button>
        </div>
      </div>
      <div class="grid md:grid-cols-2 xl:grid-cols-3 gap-4">${branchCardsHtml}</div>
    </div>

    <!-- SECTION 2: CLIENT SITES DIRECTORY -->
    <div class="space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-1.5">${regionPills}</div>
        <div class="text-xs text-slate-500 font-semibold">${visibleSites.length} site${visibleSites.length === 1 ? '' : 's'} shown</div>
      </div>
      <div class="bg-white dark:bg-obsidian-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead class="bg-slate-100 dark:bg-obsidian-950 text-[11px] uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th class="px-4 py-3">Site, Branch &amp; Logo</th>
                <th class="px-4 py-3">Attendance Period</th>
                <th class="px-4 py-3">Site GSTIN (Optional)</th>
                <th class="px-4 py-3">Site Manager (WA / Email)</th>
                <th class="px-4 py-3">Branch Incharge &amp; Supervisors</th>
                <th class="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody>${rows || '<tr><td colspan="6" class="px-4 py-8 text-center text-xs text-slate-400">No sites in this branch yet. Click <strong>+ Add Client Site</strong> to add one.</td></tr>'}</tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

// =========================================================================
// CREATE / EDIT / DELETE OPERATIONAL BRANCH (ALL-IN-ONE MODAL)
// =========================================================================
function regenerateBranchInchargeKey() {
  const inp = document.getElementById('branch-incharge-key');
  if (inp) inp.value = generateRandomSupKey('branch_incharge');
}

function applyBranchModPreset(preset) {
  const map = {
    full: ['dashboard', 'attendance', 'invoices', 'payment', 'site_payments', 'advance', 'guards', 'roster'],
    ops:  ['dashboard', 'attendance', 'payment', 'advance', 'guards']
  };
  const set = new Set(map[preset] || DEFAULT_BRANCH_MODULES);
  document.querySelectorAll('.branch-mod-cb').forEach(cb => { cb.checked = set.has(cb.value); });
}

function applyBranchInchargePermPreset(preset) {
  let set;
  if (preset === 'match') {
    set = new Set(Array.from(document.querySelectorAll('.branch-mod-cb:checked')).map(cb => cb.value));
  } else if (preset === 'att_only') {
    set = new Set(['dashboard', 'attendance']);
  } else {
    set = new Set(['dashboard', 'attendance', 'advance', 'payment']);
  }
  document.querySelectorAll('.branch-inc-perm-cb').forEach(cb => { cb.checked = set.has(cb.value); });
}

function openBranchModal(branchId = null) {
  const br = branchId ? getBranchById(branchId) : null;
  const linkedUser = br
    ? ((state.users || []).find(u => u.id === br.inchargeUserId)
        || (state.users || []).find(u => u.role === 'branch_incharge' && (u.assignedRegions || []).some(r => String(r || '').trim().toLowerCase() === br.name.toLowerCase())))
    : null;

  document.getElementById('branch-edit-id').value = br ? br.id : '';
  document.getElementById('branch-incharge-uid').value = linkedUser ? linkedUser.id : '';
  document.getElementById('modal-branch-title').textContent = br ? `Edit Branch — ${br.name}` : 'Create New Operational Branch';

  const nameEl = document.getElementById('branch-name');
  nameEl.value = br ? br.name : '';
  nameEl.disabled = Boolean(br && br.isHQ);
  document.getElementById('branch-code').value = br ? (br.code || '') : '';

  document.getElementById('branch-incharge-name').value = linkedUser ? linkedUser.name : (br?.inchargeName || '');
  document.getElementById('branch-incharge-email').value = linkedUser ? linkedUser.email : '';
  document.getElementById('branch-incharge-pass').value = linkedUser ? linkedUser.password : 'ncss@2026';
  document.getElementById('branch-incharge-key').value = linkedUser ? (linkedUser.accessKey || generateRandomSupKey('branch_incharge')) : generateRandomSupKey('branch_incharge');

  const activeBrMods = new Set(br && Array.isArray(br.modules) && br.modules.length ? br.modules : DEFAULT_BRANCH_MODULES);
  document.getElementById('branch-modules-checkboxes').innerHTML = BRANCH_MODULE_CATALOG.map(m => `
    <label class="flex items-start gap-2 cursor-pointer p-2 rounded-lg bg-white dark:bg-obsidian-950 border border-purple-200/80 dark:border-slate-800 hover:border-purple-400">
      <input type="checkbox" value="${m.id}" class="branch-mod-cb w-4 h-4 mt-0.5 accent-purple-600 shrink-0" ${activeBrMods.has(m.id) ? 'checked' : ''} />
      <div class="min-w-0 leading-tight">
        <div class="font-bold text-[11px] text-slate-900 dark:text-white">${escapeHtml(m.label)}</div>
        <div class="text-[9.5px] text-slate-500 mt-0.5">${escapeHtml(m.sub)}</div>
      </div>
    </label>`).join('');

  const activeIncPerms = new Set(
    linkedUser && Array.isArray(linkedUser.permissions) && linkedUser.permissions.length
      ? linkedUser.permissions
      : (br && Array.isArray(br.inchargePermissions) ? br.inchargePermissions : ['dashboard', 'attendance', 'advance', 'payment', 'invoices'])
  );
  document.getElementById('branch-incharge-perms-checkboxes').innerHTML = BRANCH_MODULE_CATALOG.map(m => `
    <label class="flex items-start gap-2 cursor-pointer p-2 rounded-lg bg-white dark:bg-obsidian-950 border border-amber-200/80 dark:border-slate-800 hover:border-amber-400">
      <input type="checkbox" value="${m.id}" class="branch-inc-perm-cb w-4 h-4 mt-0.5 accent-amber-500 shrink-0" ${activeIncPerms.has(m.id) ? 'checked' : ''} />
      <div class="min-w-0 leading-tight">
        <div class="font-bold text-[11px] text-slate-900 dark:text-white">${escapeHtml(m.label)}</div>
        <div class="text-[9.5px] text-slate-500 mt-0.5">${escapeHtml(m.sub)}</div>
      </div>
    </label>`).join('');

  openModal('modal-branch');
  safeIcons();
}

function submitBranchForm(e) {
  e.preventDefault();
  ensureStateCollections(state);
  const editId = document.getElementById('branch-edit-id').value.trim();
  const existingBr = editId ? state.branches.find(b => b.id === editId) : null;
  const oldName = existingBr ? existingBr.name : '';

  const name = existingBr?.isHQ ? existingBr.name : document.getElementById('branch-name').value.trim();
  if (!name) {
    showToast('Please enter a Branch Name.', 'error');
    return;
  }
  const dup = state.branches.find(b => b.id !== editId && b.name.toLowerCase() === name.toLowerCase());
  if (dup) {
    showToast(`Branch "${name}" already exists.`, 'error');
    return;
  }

  const code = (document.getElementById('branch-code').value.trim().toUpperCase() || deriveBranchShortCode(name));
  const modules = Array.from(document.querySelectorAll('.branch-mod-cb:checked')).map(cb => cb.value);
  const inchargePermissions = Array.from(document.querySelectorAll('.branch-inc-perm-cb:checked')).map(cb => cb.value);
  if (!modules.length) {
    showToast('Please select at least one module under "Branch Consists Of".', 'error');
    return;
  }

  const incUid = document.getElementById('branch-incharge-uid').value.trim();
  const incName = document.getElementById('branch-incharge-name').value.trim();
  const incEmail = document.getElementById('branch-incharge-email').value.trim();
  const incPass = document.getElementById('branch-incharge-pass').value.trim() || 'ncss@2026';
  const incKey = (document.getElementById('branch-incharge-key').value.trim().toUpperCase() || generateRandomSupKey('branch_incharge'));

  let finalInchargeUserId = incUid;
  if (incName && incEmail) {
    if (!inchargePermissions.length) {
      showToast('Please select at least one module under "Site / Branch Incharge Access".', 'error');
      return;
    }
    let userObj = incUid ? state.users.find(u => u.id === incUid) : null;
    if (!userObj) {
      userObj = state.users.find(u => u.email.toLowerCase() === incEmail.toLowerCase());
    }
    if (userObj) {
      userObj.name = incName;
      userObj.email = incEmail;
      userObj.password = incPass;
      if (userObj.role !== 'admin') {
        userObj.role = 'branch_incharge';
        userObj.accessKey = incKey;
        const regs = new Set((userObj.assignedRegions || []).map(r => r === oldName ? name : r));
        regs.add(name);
        userObj.assignedRegions = Array.from(regs);
        userObj.permissions = [...inchargePermissions];
      }
      finalInchargeUserId = userObj.id;
    } else {
      finalInchargeUserId = `u-br-${Date.now()}`;
      state.users.push({
        id: finalInchargeUserId,
        name: incName,
        email: incEmail,
        password: incPass,
        role: 'branch_incharge',
        accessKey: incKey,
        assignedRegions: [name],
        assignedSites: [],
        permissions: [...inchargePermissions],
        active: true
      });
    }
  } else if (incName && !incEmail) {
    showToast('Enter Incharge Login ID / Email as well to create their login (or clear Incharge Name to skip for now).', 'error');
    return;
  }

  // If branch was renamed, migrate all sites, users & active filter cleanly
  if (existingBr && oldName && oldName !== name) {
    (state.sites || []).forEach(s => {
      if (getSiteRegion(s).toLowerCase() === oldName.toLowerCase()) s.region = name;
    });
    (state.users || []).forEach(u => {
      if (Array.isArray(u.assignedRegions)) {
        u.assignedRegions = u.assignedRegions.map(r => r.toLowerCase() === oldName.toLowerCase() ? name : r);
      }
    });
    if (hqRegionFilter.toLowerCase() === oldName.toLowerCase()) hqRegionFilter = name;
    if (sitesSetupRegionFilter.toLowerCase() === oldName.toLowerCase()) sitesSetupRegionFilter = name;
  }

  const branchPayload = {
    name,
    code,
    isHQ: Boolean(existingBr?.isHQ),
    modules,
    inchargeUserId: finalInchargeUserId,
    inchargeName: incName,
    inchargePermissions
  };

  if (existingBr) {
    Object.assign(existingBr, branchPayload);
  } else {
    state.branches.push({
      id: `br-${Date.now()}`,
      ...branchPayload,
      createdAt: new Date().toISOString().slice(0, 10)
    });
  }

  recordPortalChange('Branches', `${existingBr ? 'Updated' : 'Created'} branch: ${name}${incName ? ' (Incharge: ' + incName + ')' : ''}`);
  saveState();
  closeModal('modal-branch');
  renderSidebar();
  renderMain();
  showToast(
    existingBr
      ? `Branch "${name}" & Incharge permissions updated!`
      : `New Branch "${name}" created! Switch to it anytime from the top Branch Switcher.`,
    'success'
  );
}

function deleteBranchPermanently(branchId) {
  if (!currentUser || currentUser.role !== 'admin') {
    showToast('Only Main Admin can delete a branch.', 'error');
    return;
  }
  const br = getBranchById(branchId);
  if (!br || br.isHQ) {
    showToast('Main HQ (Dehri Command) cannot be deleted.', 'error');
    return;
  }
  const bSites = (state.sites || []).filter(s => getSiteRegion(s).toLowerCase() === br.name.toLowerCase());
  const msg = bSites.length
    ? `Delete Branch "${br.name}"?

${bSites.length} site(s) in this branch will be safely moved back to "${DEFAULT_OPERATIONAL_REGION}" (no attendance/invoices will be lost).`
    : `Delete Branch "${br.name}"?`;
  if (!confirm(msg)) return;

  bSites.forEach(s => { s.region = DEFAULT_OPERATIONAL_REGION; });
  state.branches = (state.branches || []).filter(b => b.id !== br.id);
  (state.users || []).forEach(u => {
    if (Array.isArray(u.assignedRegions)) {
      u.assignedRegions = u.assignedRegions.filter(r => r.toLowerCase() !== br.name.toLowerCase());
    }
  });
  if (hqRegionFilter.toLowerCase() === br.name.toLowerCase()) hqRegionFilter = 'ALL';
  if (sitesSetupRegionFilter.toLowerCase() === br.name.toLowerCase()) sitesSetupRegionFilter = 'ALL';

  recordPortalChange('Branches', `Deleted branch: ${br.name}`);
  saveState();
  renderSidebar();
  renderMain();
  showToast(`Branch "${br.name}" removed.`, 'info');
}

function openSiteModal(siteId = null, prefillBranchName = null) {
  document.getElementById('site-edit-id').value = siteId || '';
  const logoFileInput = document.getElementById('site-logo-file-input');
  if (logoFileInput) logoFileInput.value = '';
  const supervisors = state.users.filter(u => u.role === 'supervisor');
  const regListEl = document.getElementById('site-region-options');
  if (regListEl) {
    regListEl.innerHTML = getAllOperationalRegions().map(r => `<option value="${escapeHtml(r)}"></option>`).join('');
  }

  if (siteId) {
    const s = state.sites.find(x => x.id === siteId);
    document.getElementById('modal-site-title').textContent = 'Edit Site & Supervisor Access';
    document.getElementById('site-name').value = s.name;
    document.getElementById('site-city').value = s.city;
    const regInp = document.getElementById('site-region');
    if (regInp) regInp.value = getSiteRegion(s);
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
    const regInp = document.getElementById('site-region');
    const autoBranch = prefillBranchName
      || (hqRegionFilter && hqRegionFilter !== 'ALL' ? hqRegionFilter : '')
      || (sitesSetupRegionFilter && sitesSetupRegionFilter !== 'ALL' ? sitesSetupRegionFilter : '')
      || DEFAULT_OPERATIONAL_REGION;
    if (regInp) regInp.value = autoBranch;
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

  const regionVal = (document.getElementById('site-region')?.value || '').trim() || DEFAULT_OPERATIONAL_REGION;
  const payload = {
    name,
    city,
    region: regionVal,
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

  syncBranchesRegistry(state);
  recordPortalChange('Sites', `${id ? 'Updated' : 'Added'} site: ${name} (${regionVal})`);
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
  setHeader('Staff Credentials, Branch Incharges & Access Keys', 'Create Branch Incharges with Operational Region + Module Permission Checklist, or Supervisor Access Keys');
  const container = document.getElementById('main-content');

  const permLabelMap = Object.fromEntries(BRANCH_MODULE_CATALOG.map(m => [m.id, m.label]));

  const rows = state.users.map(u => {
    const isBI = u.role === 'branch_incharge';
    const isSup = u.role === 'supervisor';
    const regBadges = isBI && (u.assignedRegions || []).length
      ? (u.assignedRegions || []).map(r => `<span class="px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-500/20 text-purple-800 dark:text-purple-300 text-[10px] font-extrabold">${escapeHtml(r)}</span>`).join(' ')
      : '';
    const allowedIds = getUserAllowedSiteIds(u);
    const siteNames = (isSup || isBI)
      ? (state.sites || []).filter(s => allowedIds.has(s.id)).map(s => s.name).join(', ') || 'None'
      : 'All Sites (All Regions)';

    const permChips = isBI
      ? (Array.isArray(u.permissions) ? u.permissions : DEFAULT_BRANCH_INCHARGE_PERMS)
          .map(pid => `<span class="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-gold-400/15 text-amber-900 dark:text-gold-400 text-[9.5px] font-bold">${escapeHtml(permLabelMap[pid] || pid)}</span>`)
          .join(' ')
      : (isSup && Array.isArray(u.permissions) && u.permissions.length
          ? u.permissions.map(pid => `<span class="px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-500/15 text-blue-800 dark:text-blue-300 text-[9.5px] font-bold">${escapeHtml(permLabelMap[pid] || pid)}</span>`).join(' ')
          : '<span class="text-[10px] text-slate-400">Standard Role Access</span>');

    const roleColor = u.role === 'admin'
      ? 'text-amber-600 dark:text-gold-400'
      : (isBI ? 'text-purple-700 dark:text-purple-300' : (u.role === 'accountant' ? 'text-emerald-600 dark:text-emerald-400' : 'text-blue-600 dark:text-blue-400'));

    return `
      <tr class="border-b border-slate-100 dark:border-slate-800 text-xs">
        <td class="px-4 py-3 font-bold">${escapeHtml(u.name)}</td>
        <td class="px-4 py-3 font-mono">${escapeHtml(u.email)}</td>
        <td class="px-4 py-3 uppercase font-extrabold ${roleColor}">${escapeHtml(getRoleDisplayName(u.role))}</td>
        <td class="px-4 py-3">
          ${(isSup || isBI) && u.accessKey ? `
            <button onclick="copyKey('${u.accessKey}')" class="px-2.5 py-1 rounded-lg bg-blue-100 dark:bg-blue-500/20 text-blue-800 dark:text-blue-300 font-mono font-bold text-[11px] inline-flex items-center gap-1.5 hover:bg-blue-200 transition" title="Click to copy Access Key">
              ${u.accessKey} <i data-lucide="copy" class="w-3 h-3"></i>
            </button>` : '<span class="text-slate-400">—</span>'}
        </td>
        <td class="px-4 py-3 max-w-xs space-y-1">
          ${regBadges ? `<div class="flex flex-wrap gap-1">${regBadges}</div>` : ''}
          <div class="text-[11px] text-slate-500 truncate" title="${escapeHtml(siteNames)}">${escapeHtml(siteNames)}</div>
          ${(isBI || (isSup && Array.isArray(u.permissions) && u.permissions.length)) ? `<div class="flex flex-wrap gap-1 pt-0.5">${permChips}</div>` : ''}
        </td>
        <td class="px-4 py-3">
          <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${u.active ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400' : 'bg-red-100 text-red-700 dark:bg-crimson-600/20 dark:text-red-300'}">${u.active ? 'Active' : 'Inactive'}</span>
        </td>
        <td class="px-4 py-3">
          <div class="flex items-center gap-1.5">
            <button onclick="openUserModal('${u.id}')" class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-obsidian-800 text-xs font-bold hover:text-amber-500">Edit / Perms</button>
            ${u.id !== currentUser.id ? `
              <button onclick="toggleUserActive('${u.id}')" class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-obsidian-800 text-xs font-bold hover:text-crimson-500">
                ${u.active ? 'Deactivate' : 'Activate'}
              </button>` : ''}
          </div>
        </td>
      </tr>`;
  }).join('');

  container.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
      <div class="text-xs text-slate-500 dark:text-slate-400">
        Assign <strong>Branch Incharge</strong> to an Operational Region (e.g. <strong>Patna Branch</strong>) and tick exact modules they can use. <strong>Final Lock/Unlock</strong> stays Admin-Only.
      </div>
      <button onclick="openUserModal()" class="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-gold-400 text-obsidian-950 text-xs font-bold shadow inline-flex items-center gap-1.5">
        <i data-lucide="key-round" class="w-4 h-4"></i> + Create Branch Incharge / Staff Login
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
              <th class="px-4 py-3">Access Key</th>
              <th class="px-4 py-3">Region, Sites &amp; Permissions</th>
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

function generateRandomSupKey(role = 'supervisor') {
  const prefix = role === 'branch_incharge' ? 'NCSS-BR' : 'NCSS-SUP';
  return `${prefix}-${Math.floor(1000 + Math.random() * 9000)}`;
}
function regenerateAccessKey() {
  const role = document.getElementById('new-user-role')?.value || 'supervisor';
  document.getElementById('new-user-key').value = generateRandomSupKey(role);
}
function copyKey(key) {
  navigator.clipboard?.writeText(key);
  showToast(`Copied Access Key: ${key}`, 'success');
}

function applyUserPermPreset(preset) {
  const map = {
    branch_full: ['dashboard', 'attendance', 'invoices', 'payment', 'site_payments', 'advance', 'guards'],
    att_only:    ['dashboard', 'attendance'],
    billing:     ['dashboard', 'invoices', 'site_payments']
  };
  const set = new Set(map[preset] || DEFAULT_BRANCH_INCHARGE_PERMS);
  document.querySelectorAll('.assign-perm-cb').forEach(cb => {
    cb.checked = set.has(cb.value);
  });
}

function openUserModal(userId = null) {
  document.getElementById('edit-user-id').value = userId || '';
  const u = userId ? state.users.find(x => x.id === userId) : null;
  const initRole = u ? u.role : 'branch_incharge';

  document.getElementById('modal-user-title').textContent = u ? 'Edit Staff, Region & Permissions' : 'Create Branch Incharge / Staff Login';
  document.getElementById('new-user-name').value = u ? u.name : '';
  document.getElementById('new-user-email').value = u ? u.email : '';
  document.getElementById('new-user-pass').value = u ? u.password : 'ncss@2026';
  document.getElementById('new-user-role').value = initRole;
  document.getElementById('new-user-key').value = u ? (u.accessKey || generateRandomSupKey(initRole)) : generateRandomSupKey(initRole);

  // 1. Operational Regions Checklist
  const allRegs = getAllOperationalRegions();
  const uRegs = new Set((u?.assignedRegions || []).map(r => String(r || '').trim()));
  const regBox = document.getElementById('assign-regions-checkboxes');
  if (regBox) {
    regBox.innerHTML = allRegs.map(r => {
      const cnt = state.sites.filter(s => getSiteRegion(s) === r).length;
      return `
        <label class="flex items-center justify-between gap-2 cursor-pointer p-2 rounded-lg bg-white dark:bg-obsidian-950 border border-purple-200 dark:border-slate-800 hover:border-purple-400">
          <span class="flex items-center gap-2 min-w-0">
            <input type="checkbox" value="${escapeHtml(r)}" class="assign-region-cb accent-purple-600" ${uRegs.has(r) ? 'checked' : ''} />
            <strong class="truncate">${escapeHtml(r)}</strong>
          </span>
          <span class="text-[10px] font-mono text-slate-500 shrink-0">${cnt} site${cnt === 1 ? '' : 's'}</span>
        </label>`;
    }).join('');
  }

  // 2. Individual Sites Checklist (tagged with Region)
  document.getElementById('assign-sites-checkboxes').innerHTML = state.sites.map(s => `
    <label class="flex items-center justify-between gap-2 cursor-pointer p-1 hover:bg-slate-100 dark:hover:bg-obsidian-800 rounded-lg">
      <span class="flex items-center gap-2 min-w-0">
        <input type="checkbox" value="${s.id}" class="assign-site-cb accent-amber-500" ${u ? ((u.assignedSites || []).includes(s.id) ? 'checked' : '') : ''} />
        <span class="truncate">${escapeHtml(s.name)} <span class="text-slate-400">(${escapeHtml(s.city)})</span></span>
      </span>
      <span class="px-1.5 py-0.5 rounded text-[9px] font-bold bg-purple-100 dark:bg-purple-500/20 text-purple-800 dark:text-purple-300 shrink-0">${escapeHtml(getSiteRegion(s))}</span>
    </label>`).join('');

  // 3. Portal Module Permission Checklist
  const activePerms = new Set(
    u
      ? (Array.isArray(u.permissions) && u.permissions.length ? u.permissions : (u.role === 'supervisor' ? ['dashboard', 'attendance'] : DEFAULT_BRANCH_INCHARGE_PERMS))
      : DEFAULT_BRANCH_INCHARGE_PERMS
  );
  const permBox = document.getElementById('assign-perms-checkboxes');
  if (permBox) {
    permBox.innerHTML = BRANCH_MODULE_CATALOG.map(m => `
      <label class="flex items-start gap-2 cursor-pointer p-2 rounded-lg bg-white dark:bg-obsidian-950 border border-amber-200/80 dark:border-slate-800 hover:border-amber-400">
        <input type="checkbox" value="${m.id}" class="assign-perm-cb w-4 h-4 mt-0.5 accent-amber-500 shrink-0" ${activePerms.has(m.id) ? 'checked' : ''} />
        <div class="min-w-0 leading-tight">
          <div class="font-bold text-[11px] text-slate-900 dark:text-white">${escapeHtml(m.label)}</div>
          <div class="text-[9.5px] text-slate-500 mt-0.5">${escapeHtml(m.sub)}</div>
        </div>
      </label>`).join('');
  }

  toggleAssignSitesBox();
  openModal('modal-user');
}

function toggleAssignSitesBox() {
  const role = document.getElementById('new-user-role').value;
  const isSup = role === 'supervisor';
  const isBI = role === 'branch_incharge';
  const showScoped = isSup || isBI;
  document.getElementById('assign-sites-box').classList.toggle('hidden', !showScoped);
  document.getElementById('access-key-field').classList.toggle('hidden', !showScoped);
  const regBox = document.getElementById('assign-regions-box');
  if (regBox) regBox.classList.toggle('hidden', !isBI);
  const permBox = document.getElementById('assign-perms-box');
  if (permBox) permBox.classList.toggle('hidden', !isBI);
  const keyLbl = document.getElementById('access-key-label');
  if (keyLbl) keyLbl.textContent = isBI ? 'Branch Key (Optional Quick Login)' : 'Supervisor Access Key';
  const sitesLbl = document.getElementById('assign-sites-label');
  if (sitesLbl) sitesLbl.textContent = isBI ? '2. Or Pick Extra Individual Site(s) (Optional)' : 'Grant Access to Site(s)';
}

function submitUserForm(e) {
  e.preventDefault();
  const editId = document.getElementById('edit-user-id').value;
  const role = document.getElementById('new-user-role').value;
  const isBI = role === 'branch_incharge';
  const isSup = role === 'supervisor';

  const assignedRegions = isBI
    ? Array.from(document.querySelectorAll('.assign-region-cb:checked')).map(cb => cb.value)
    : [];
  const assignedSites = (isSup || isBI)
    ? Array.from(document.querySelectorAll('.assign-site-cb:checked')).map(cb => cb.value)
    : state.sites.map(s => s.id);
  const permissions = isBI
    ? Array.from(document.querySelectorAll('.assign-perm-cb:checked')).map(cb => cb.value)
    : null;

  if (isBI && assignedRegions.length === 0 && assignedSites.length === 0) {
    showToast('Please tick at least one Operational Region or Site for this Branch Incharge.', 'error');
    return;
  }
  if (isBI && permissions.length === 0) {
    showToast('Please tick at least one Portal Module Permission for this Branch Incharge.', 'error');
    return;
  }

  const payload = {
    name: document.getElementById('new-user-name').value.trim(),
    email: document.getElementById('new-user-email').value.trim(),
    password: document.getElementById('new-user-pass').value.trim(),
    role,
    accessKey: (isSup || isBI) ? (document.getElementById('new-user-key').value.trim().toUpperCase() || generateRandomSupKey(role)) : '',
    assignedRegions,
    assignedSites,
    permissions
  };

  if (editId) {
    Object.assign(state.users.find(x => x.id === editId), payload);
    showToast('Staff access, region & permissions updated!', 'success');
  } else {
    state.users.push({ id: `u-${Date.now()}`, ...payload, active: true });
    showToast(
      isBI
        ? `Branch Incharge created for ${assignedRegions.join(', ') || assignedSites.length + ' site(s)'}! (${permissions.length} modules enabled)`
        : (isSup ? `Supervisor created! Access Key: ${payload.accessKey}` : 'Staff login created!'),
      'success'
    );
  }
  if (isBI && assignedRegions.length) {
    syncBranchesRegistry(state);
    const savedUid = editId || state.users[state.users.length - 1]?.id;
    assignedRegions.forEach(rn => {
      const b = getBranchByName(rn);
      if (b && !b.isHQ) {
        b.inchargeUserId = savedUid;
        b.inchargeName = payload.name;
        b.inchargePermissions = [...permissions];
      }
    });
  }
  recordPortalChange('Staff & Keys', `${editId ? 'Updated' : 'Created'} ${getRoleDisplayName(role)}: ${payload.name}`);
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
