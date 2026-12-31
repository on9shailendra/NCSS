// =========================================================================
// MODULE 1: SITE-WISE MONTHLY ATTENDANCE (S/S + S/G + NEW AUTO-COPY + PDF/EXCEL)
// =========================================================================
function renderAttendanceModule() {
  const container = document.getElementById('main-content');
  const allAccessibleSites = getAccessibleSites('ALL_RAW');
  const sites = getAccessibleSites();

  // LEVEL 1: SITES CARDS
  if (!selectedSiteId) {
    setHeader(
      isBranchIncharge() ? `Branch Attendance (${getUserRegionSummary()})` : 'Site-Wise Attendance',
      'Select any site to Create New Month (Auto-Copy S/S & S/G), View Old Months, or Export PDF/Excel'
    );

    const cards = sites.map(site => {
      const siteSheets = getSiteSheetsSorted(site.id);
      const latest = siteSheets[0];
      const b = latest ? computeRankBreakdown(latest) : { ssPersons: 0, sgPersons: 0 };
      const assignedSups = state.users
        .filter(u => u.role === 'supervisor' && (u.assignedSites || []).includes(site.id))
        .map(u => u.name.split(' ').slice(0, 2).join(' '));

      return `
        <div onclick="openSiteAttendance('${site.id}')" class="group cursor-pointer bg-white dark:bg-obsidian-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 hover:border-amber-400 dark:hover:border-gold-400 shadow-sm hover:shadow-lg transition flex flex-col justify-between gap-4">
          <div>
            <div class="flex items-start justify-between gap-2 mb-3">
              ${site.logo
                ? `<div class="w-16 h-10 rounded-xl bg-white p-1 border border-slate-200 flex items-center justify-center overflow-hidden"><img src="${site.logo}" alt="${site.name}" class="max-w-full max-h-full object-contain" /></div>`
                : `<div class="w-11 h-11 rounded-xl bg-amber-100 dark:bg-gold-400/15 text-amber-600 dark:text-gold-400 flex items-center justify-center shrink-0"><i data-lucide="map-pin" class="w-5 h-5"></i></div>`}
              <div class="flex items-center gap-1.5">
                <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold ${site.gstin ? 'bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-300' : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'}">${site.gstin ? 'GSTIN' : 'No GSTIN'}</span>
                ${currentUser.role === 'admin' ? `<button type="button" onclick="event.stopPropagation(); openSiteModal('${site.id}')" title="Edit Site Name & Details" class="p-1.5 rounded-lg bg-slate-100 dark:bg-obsidian-800 hover:bg-amber-500 hover:text-obsidian-950 text-slate-600 dark:text-slate-300 transition"><i data-lucide="pencil" class="w-3.5 h-3.5"></i></button><button type="button" onclick="event.stopPropagation(); deleteSitePermanently('${site.id}')" title="Admin Only: Remove Site" class="p-1.5 rounded-lg bg-red-50 dark:bg-crimson-600/20 hover:bg-crimson-600 hover:text-white text-crimson-600 dark:text-red-400 transition"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>` : ''}
              </div>
            </div>
            <h3 class="font-display text-xl font-bold uppercase text-slate-900 dark:text-white group-hover:text-amber-600 dark:group-hover:text-gold-400 transition">${site.name}</h3>
            <p class="text-xs text-slate-500 mt-0.5">${site.city} &bull; ${siteSheets.length} Month(s)</p>
            <div class="mt-1.5 flex items-center gap-1.5 flex-wrap">
              <span class="px-2 py-0.5 rounded-md text-[10px] font-extrabold ${getSiteRegion(site) === DEFAULT_OPERATIONAL_REGION ? 'bg-amber-100 text-amber-900 dark:bg-gold-400/20 dark:text-gold-400' : 'bg-purple-100 text-purple-800 dark:bg-purple-500/20 dark:text-purple-300'}">
                ${escapeHtml(getSiteRegion(site))}
              </span>
              <span class="px-2 py-0.5 rounded-md text-[10px] font-bold ${getSiteAttendanceStartDay(site) > 1 ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30' : 'bg-slate-100 text-slate-600 dark:bg-obsidian-800 dark:text-slate-400'}">
                ${formatAttendanceCycleBadge(site)}
              </span>
            </div>
            <p class="text-[11px] text-slate-400 mt-1 truncate">Sup: ${assignedSups.join(', ') || 'Unassigned'}</p>
          </div>
          <div class="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <div class="flex items-center justify-between text-xs">
              <span class="text-slate-500">Deployed Staff:</span>
              <span class="font-bold"><span class="text-purple-600 dark:text-purple-400">${b.ssPersons} S/S</span> &bull; <span class="text-blue-600 dark:text-blue-400">${b.sgPersons} S/G</span></span>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-[11px] font-semibold text-slate-500">${latest ? formatMonthLabel(latest.month) : 'No sheets yet'}</span>
              <span class="text-xs font-bold text-amber-600 dark:text-gold-400 inline-flex items-center gap-1">Open <i data-lucide="chevron-right" class="w-4 h-4"></i></span>
            </div>
          </div>
        </div>`;
    }).join('');

    const newInqCount = (liveInquiries || []).filter(q => (q.status || 'New') === 'New').length;
    const inqBanner = (currentUser.role === 'admin' || currentUser.role === 'accountant') && newInqCount > 0 ? `
      <div class="mb-5 p-4 rounded-2xl bg-gradient-to-r from-amber-50 to-red-50 dark:from-gold-400/15 dark:to-crimson-600/15 border border-amber-300 dark:border-gold-400/40 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-crimson-600 text-white flex items-center justify-center shrink-0"><i data-lucide="bell-ring" class="w-5 h-5"></i></div>
          <div>
            <div class="font-bold text-sm text-slate-900 dark:text-white">${newInqCount} New Website Inquir${newInqCount === 1 ? 'y' : 'ies'} Waiting</div>
            <div class="text-xs text-slate-600 dark:text-slate-300">Someone submitted a query on your public website contact form.</div>
          </div>
        </div>
        <button onclick="switchTab('inquiries')" class="px-4 py-2 rounded-xl bg-crimson-600 hover:bg-crimson-700 text-white text-xs font-bold shadow inline-flex items-center gap-1.5">
          Address Queries <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i>
        </button>
      </div>` : '';

    container.innerHTML = `
      ${inqBanner}
      <div class="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h3 class="font-display text-2xl font-bold uppercase">Select Site for Monthly Attendance</h3>
          <p class="text-xs text-slate-500 dark:text-slate-400">Open <strong>MGCPL Sone Bridge</strong> to test Auto-Copy New Month & Editable Bill (exact match to your sample), or <strong>PowerGrid</strong> to test 3-day lock!</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button onclick="openAiScannerModal('attendance')" class="px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white text-xs font-bold shadow inline-flex items-center gap-1.5 transition">
            <i data-lucide="sparkles" class="w-4 h-4 text-gold-400"></i> AI Scan Attendance Photo
          </button>
          ${currentUser.role === 'admin' ? `
            <button onclick="openSiteModal(null, hqRegionFilter !== 'ALL' ? hqRegionFilter : null)" class="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-gold-400 text-obsidian-950 text-xs font-bold shadow inline-flex items-center gap-1.5">
              <i data-lucide="plus" class="w-4 h-4"></i> ${hqRegionFilter !== 'ALL' ? 'Add Site in ' + escapeHtml(hqRegionFilter) : 'Add New Site'}
            </button>` : ''}
        </div>
      </div>
      ${isFullCompanyRole() ? (() => {
        const regs = getAllOperationalRegions();
        return `
          <div class="flex flex-wrap items-center gap-1.5 mb-4">
            <span class="text-[10.5px] font-extrabold uppercase text-slate-400 mr-1">Region:</span>
            <button type="button" onclick="setHqRegionFilter('ALL')" class="px-3 py-1 rounded-xl text-xs font-bold transition ${hqRegionFilter==='ALL' ? 'bg-amber-500 text-obsidian-950 shadow' : 'bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'}">All Regions (${allAccessibleSites.length})</button>
            ${regs.map(r => {
              const cnt = allAccessibleSites.filter(s => getSiteRegion(s) === r).length;
              return `<button type="button" onclick="setHqRegionFilter(${JSON.stringify(r)})" class="px-3 py-1 rounded-xl text-xs font-bold transition ${hqRegionFilter===r ? 'bg-purple-600 text-white shadow' : 'bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-purple-400'}">${escapeHtml(r)} (${cnt})</button>`;
            }).join('')}
          </div>`;
      })() : ''}
      <div class="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">${cards || '<p class="text-sm text-slate-500">No sites in this region / assigned to your account.</p>'}</div>
    `;
    return;
  }

  // LEVEL 2 & 3: INSIDE SITE MONTHLY ATTENDANCE
  const site = state.sites.find(s => s.id === selectedSiteId);
  const siteSheets = getSiteSheetsSorted(selectedSiteId);
  if (!selectedMonth && siteSheets.length > 0) selectedMonth = siteSheets[0].month;
  const currentSheet = siteSheets.find(sh => sh.month === selectedMonth) || null;
  const isAdmin = currentUser.role === 'admin';
  const isSupervisor = currentUser.role === 'supervisor';

  const activePeriodInfo = currentSheet ? getSiteAttendanceSlots(site, currentSheet.month) : null;
  setHeader(site.name, `${site.city} • ${formatAttendanceCycleBadge(site)}${activePeriodInfo ? ' (' + activePeriodInfo.periodLabel + ')' : ''}${site.gstin ? ' • GSTIN: ' + site.gstin : ''}`);

  const monthPills = siteSheets.map(sh => {
    const isSel = sh.month === selectedMonth;
    const badge = sh.adminApproved ? '✓' : sh.supervisorVerified ? '•' : '○';
    const pInfo = getSiteAttendanceSlots(site, sh.month);
    return `
      <button onclick="selectMonthSheet('${sh.month}')" class="px-3.5 py-2 rounded-xl text-xs font-bold transition inline-flex items-center gap-1.5 ${
        isSel
          ? 'bg-amber-500 text-obsidian-950 shadow-md'
          : 'bg-white dark:bg-obsidian-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-amber-400'
      }">
        <span>${badge}</span>
        <span>${formatMonthLabel(sh.month)}</span>
        ${pInfo.isCustom ? `<span class="text-[10px] font-mono ${isSel ? 'opacity-80' : 'text-indigo-600 dark:text-indigo-400'}">(${pInfo.shortPeriod})</span>` : ''}
      </button>`;
  }).join('');

  let sheetHTML = '';
  if (!currentSheet) {
    sheetHTML = `
      <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-10 text-center border border-dashed border-slate-300 dark:border-slate-700">
        <i data-lucide="calendar-plus" class="w-10 h-10 text-amber-500 mx-auto mb-3"></i>
        <h4 class="font-display text-xl font-bold uppercase">No Monthly Attendance Sheet Found</h4>
        <p class="text-xs text-slate-500 mt-1 mb-4">Create a new monthly sheet to start marking S/S & S/G attendance.</p>
        <button onclick="openCreateNewMonthModal()" class="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-gold-400 text-obsidian-950 text-xs font-bold shadow">+ Create New Month</button>
      </div>`;
  } else {
    const period = getSiteAttendanceSlots(site, currentSheet.month);
    const totalDays = period.totalDays;
    const brk = computeRankBreakdown(currentSheet);
    const today = getTodayDate();
    const lockStart = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 3);

    // Sort S/S (Supervisors) first, then S/G (Guards) — just like the official bill!
    const sortedGuards = currentSheet.guards.map(resolveGuard).sort((a, b) => {
      const ra = (a.rank || 'S/G') === 'S/S' ? 0 : 1;
      const rb = (b.rank || 'S/G') === 'S/S' ? 0 : 1;
      return ra - rb;
    });

    let dayHeaders = '';
    period.slots.forEach((slot, sIdx) => {
      const d = slot.day;
      const locked = Boolean(currentSheet.adminApproved) || (isSupervisor && isDateLockedForSupervisor(currentSheet.month, d, site));
      const isBoundary = period.isCustom && sIdx > 0 && period.slots[sIdx - 1].isPrevMonth && !slot.isPrevMonth;
      const prevTint = slot.isPrevMonth ? 'bg-indigo-50/70 dark:bg-indigo-500/10' : '';
      const bdr = isBoundary ? 'border-l-2 border-indigo-400 dark:border-gold-400' : '';
      dayHeaders += `
        <th class="px-1 py-2 text-center text-[10px] font-bold ${prevTint} ${bdr} ${locked ? 'text-slate-400 dark:text-slate-600' : 'text-slate-700 dark:text-slate-200'}" title="${slot.label} ${slot.year}">
          ${period.isCustom ? `<div class="text-[8px] font-extrabold uppercase ${slot.isPrevMonth ? 'text-indigo-600 dark:text-indigo-300' : 'text-amber-600 dark:text-gold-400'} leading-none mb-0.5">${slot.monthShort}</div>` : ''}
          <div>${d}</div>
          ${locked ? '<div class="text-[8px] text-crimson-500">🔒</div>' : ''}
        </th>`;
    });

    const rowsHTML = sortedGuards.map(g => {
      const r = computeGuardRow(g);
      const rank = g.rank || 'S/G';
      let dayCells = '';
      period.slots.forEach((slot, sIdx) => {
        const d = slot.day;
        const val = g.days[d] || '';
        const locked = Boolean(currentSheet.adminApproved) || (isSupervisor && isDateLockedForSupervisor(currentSheet.month, d, site));
        const cls = val ? `att-${val}` : 'att-empty';
        const isBoundary = period.isCustom && sIdx > 0 && period.slots[sIdx - 1].isPrevMonth && !slot.isPrevMonth;
        const prevTint = slot.isPrevMonth ? 'bg-indigo-50/35 dark:bg-indigo-500/5' : '';
        const bdr = isBoundary ? 'border-l-2 border-indigo-300 dark:border-gold-400/50' : '';
        dayCells += `
          <td class="px-0.5 py-1.5 text-center align-middle ${prevTint} ${bdr}">
            <div id="att-cell-${g.pk}-${d}" onclick="${locked ? `handleLockedAttendanceClick('${currentSheet.id}')` : `cycleAttendanceCell('${currentSheet.id}','${g.pk}',${d})`}"
              onmouseenter="showCellHoverTip(event,'${currentSheet.id}','${g.pk}',${d},${locked ? 'true' : 'false'})"
              onmousemove="positionHoverTip(event)"
              onmouseleave="hideHoverTip()"
              class="att-cell ${cls} ${locked ? 'att-locked' : ''}">
              ${val || '·'}
            </div>
          </td>`;
      });

      return `
        <tr class="border-b border-slate-100 dark:border-slate-800/80 hover:bg-slate-50/70 dark:hover:bg-obsidian-800/40">
          <td class="sticky-col bg-white dark:bg-obsidian-900 px-3 py-2.5 border-r border-slate-200 dark:border-slate-800 min-w-[230px]">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <button type="button" onclick="openGuardLedgerModal('${g.pk}')" title="Click to view full Guard Details, Advance & Salary Ledger" class="font-bold text-xs text-slate-900 dark:text-white hover:text-amber-600 dark:hover:text-gold-400 hover:underline text-left truncate block max-w-[165px] transition">${g.name}</button>
                <div class="flex items-center gap-1.5 mt-1 flex-wrap">
                  <span class="px-1.5 py-0.5 rounded text-[10px] font-extrabold ${rank === 'S/S' ? 'bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300' : 'bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'}">${rank}</span>
                  <span class="text-[10px] font-mono text-slate-500">${g.code}</span>
                  <span id="att-row-status-${g.pk}" class="px-1.5 py-0.5 rounded text-[10px] font-bold ${g.status === 'Active' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400' : 'bg-red-100 text-red-700 dark:bg-crimson-600/20 dark:text-red-300'}">${g.status}</span>
                </div>
              </div>
              <div class="flex items-center gap-1 shrink-0">
                ${(!currentSheet.adminApproved && g.status !== 'Left Site') ? `
                  <button type="button" onclick="markSingleGuardFullPresent('${currentSheet.id}','${g.pk}')" title="Mark Full Present (P) for ${escapeHtml(g.name)} (then click any date for Absent)" class="px-1.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-600 dark:bg-emerald-500/15 dark:hover:bg-emerald-600 text-emerald-700 hover:text-white dark:text-emerald-300 dark:hover:text-white border border-emerald-300 dark:border-emerald-500/40 text-[10px] font-extrabold transition">
                    All P
                  </button>` : ''}
                <button onclick="openGuardModal('${site.id}','${currentSheet.month}','${g.pk}')" title="Edit Details & Pay" class="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-obsidian-800">
                  <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
                </button>
                ${isAdmin ? `
                  <button onclick="deleteGuardFromMonth('${currentSheet.id}','${g.pk}')" title="Admin Only: Delete from this month (Old months safe)" class="p-1.5 rounded-lg text-crimson-500 hover:bg-red-50 dark:hover:bg-crimson-600/20">
                    <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                  </button>` : ''}
              </div>
            </div>
          </td>
          ${dayCells}
          <td id="att-row-p-${g.pk}" class="px-2 py-2 text-center font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">${r.P}</td>
          <td id="att-row-ot-${g.pk}" class="px-2 py-2 text-center font-mono text-xs font-bold text-amber-600 dark:text-gold-400">${r.OT}</td>
          <td id="att-row-a-${g.pk}" class="px-2 py-2 text-center font-mono text-xs font-bold text-crimson-600 dark:text-red-400">${r.A}</td>
          <td id="att-row-duties-${g.pk}" class="px-2.5 py-2 text-center font-mono text-xs font-extrabold text-slate-900 dark:text-white bg-slate-50 dark:bg-obsidian-950">${r.totalDuties}</td>
        </tr>`;
    }).join('');

    sheetHTML = `
      <!-- Lock Info & Approval / Create Invoice Controls -->
      <div class="grid lg:grid-cols-12 gap-4 mb-4">
        <div class="lg:col-span-6 p-4 rounded-2xl border ${
          isSupervisor
            ? 'bg-amber-50 dark:bg-gold-400/10 border-amber-300 dark:border-gold-400/35 text-amber-900 dark:text-amber-200'
            : 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-300 dark:border-emerald-500/35 text-emerald-900 dark:text-emerald-200'
        } text-xs flex items-start gap-3">
          <i data-lucide="${isSupervisor ? 'lock' : 'shield-check'}" class="w-5 h-5 shrink-0 mt-0.5"></i>
          <div>
            ${isSupervisor
              ? `<strong>3-Day Auto-Lock (Supervisor):</strong> Sirf <strong>${lockStart.toLocaleDateString('en-IN',{day:'2-digit',month:'short'})}</strong> se <strong>${today.toLocaleDateString('en-IN',{day:'2-digit',month:'short'})}</strong> tak ki dates editable hain. Guard/Supervisor delete sirf Admin kar sakta hai.`
              : (isBranchIncharge()
                  ? `<strong>Branch Incharge Access (${escapeHtml(getSiteRegion(site))}):</strong> Aap kisi bhi date ki attendance create, mark aur <strong>Branch Verify / Approve</strong> kar sakte hain. <strong>Final Lock, Unlock &amp; Delete</strong> sirf Main Dehri HQ (Admin) ke paas hai.`
                  : `<strong>Admin Full Access:</strong> Kisi bhi date ko edit kar sakte hain, resigned S/S ya S/G ko current month se delete kar sakte hain, aur <strong>Create / Edit Invoice</strong> se custom monthly wage & GST bill bana sakte hain.`)}
          </div>
        </div>

        <div class="lg:col-span-6 p-4 rounded-2xl bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div class="text-xs space-y-1">
            <div class="flex items-center gap-1.5">
              <span class="w-2 h-2 rounded-full ${currentSheet.supervisorVerified ? 'bg-emerald-500' : 'bg-amber-400'}"></span>
              <span>Supervisor Verify: <strong>${currentSheet.supervisorVerified ? 'Verified' : 'Pending'}</strong></span>
            </div>
            <div class="flex items-center gap-1.5">
              <span class="w-2 h-2 rounded-full ${currentSheet.adminApproved ? 'bg-emerald-500' : 'bg-slate-400'}"></span>
              <span>Admin Approve: <strong>${currentSheet.adminApproved ? 'Approved' : 'Pending'}</strong></span>
            </div>
          </div>
          <div class="flex flex-wrap gap-2">
            ${!currentSheet.supervisorVerified ? `
              <button onclick="verifySheetSupervisor('${currentSheet.id}')" class="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition">${isBranchIncharge() ? 'Branch Approve (Verify)' : 'Verify Month'}</button>` : ''}
            ${isAdmin && !currentSheet.adminApproved ? `
              <button onclick="approveSheetAdmin('${currentSheet.id}')" class="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1 transition"><i data-lucide="lock" class="w-3.5 h-3.5"></i> Admin Approve &amp; Final Lock</button>` : ''}
            ${isAdmin && currentSheet.adminApproved ? `
              <button onclick="requestAdminUnlock('attendance','${currentSheet.id}')" class="px-3 py-2 rounded-xl bg-amber-500 hover:bg-gold-400 text-obsidian-950 text-xs font-extrabold inline-flex items-center gap-1 shadow transition"><i data-lucide="lock-open" class="w-3.5 h-3.5"></i> Unlock to Edit</button>` : ''}
            ${hasModulePermission('invoices') ? `
              <button onclick="openInvoiceEditorFromSheet('${currentSheet.id}')" class="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-gold-400 hover:from-gold-400 hover:to-amber-400 text-obsidian-950 text-xs font-bold shadow inline-flex items-center gap-1.5 transition">
                <i data-lucide="file-pen-line" class="w-3.5 h-3.5"></i> Create / Edit Invoice →
              </button>` : ''}
          </div>
        </div>
      </div>

      <!-- Spreadsheet Card -->
      <div class="bg-white dark:bg-obsidian-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div class="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div class="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
            <span class="px-2 py-1 rounded att-P">P (1)</span>
            <span class="px-2 py-1 rounded att-2P">2P (2)</span>
            <span class="px-2 py-1 rounded att-A">A (0)</span>
            <span class="px-2 py-1 rounded att-L">L (0)</span>
            <span class="px-2 py-1 rounded att-LS">LS</span>
            <div id="att-last-edit-pill" class="relative group ml-1">
              <span class="cursor-default px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-obsidian-950 border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-600 dark:text-slate-300 inline-flex items-center gap-1">
                <i data-lucide="user-check" class="w-3 h-3 text-amber-500"></i>
                ${currentSheet.lastEditedBy ? `Edited by: ${escapeHtml(currentSheet.lastEditedBy.split(' ').slice(0,2).join(' '))}` : 'No edits logged yet'}
              </span>
              <div class="hidden group-hover:block absolute left-0 top-8 w-72 bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-gold-400/40 rounded-xl shadow-2xl p-3 z-[80] text-[11px] font-normal text-left">
                <div class="font-extrabold uppercase text-[10px] text-amber-600 dark:text-gold-400 mb-1">Sheet Change Details</div>
                <div><span class="text-slate-500">Last Edited By:</span> <strong>${escapeHtml(currentSheet.lastEditedBy || 'Not yet edited')}</strong> ${currentSheet.lastEditedRole ? `<span class="uppercase text-[9px] px-1.5 py-0.5 rounded bg-amber-100 dark:bg-gold-400/20 text-amber-800 dark:text-gold-400 font-bold">${escapeHtml(currentSheet.lastEditedRole)}</span>` : ''}</div>
                ${currentSheet.lastEditedAction ? `<div class="mt-0.5"><span class="text-slate-500">Change:</span> ${escapeHtml(currentSheet.lastEditedAction)}</div>` : ''}
                ${currentSheet.lastEditedAt ? `<div class="mt-0.5 font-mono text-[10px] text-slate-400">${escapeHtml(currentSheet.lastEditedAt)}</div>` : ''}
                <div class="mt-2 pt-1.5 border-t border-slate-100 dark:border-slate-800 text-[10px] text-slate-500 space-y-0.5">
                  <div>Verified By: <strong>${escapeHtml(currentSheet.supervisorVerifiedBy || 'Pending')}</strong></div>
                  <div>Approved By: <strong>${escapeHtml(currentSheet.adminApprovedBy || 'Pending')}</strong></div>
                </div>
              </div>
            </div>
          </div>

          <!-- Explicit Save Attendance + Add Staff + Export Buttons -->
          <div class="flex flex-wrap items-center gap-2">
            <div id="att-save-bar" class="inline-flex items-center gap-2">
              ${(attendanceDirtyMap[currentSheet.id] || 0) > 0
                ? `<button onclick="saveAttendanceChanges('${currentSheet.id}')" class="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-gold-400 hover:from-gold-400 hover:to-amber-400 text-obsidian-950 text-xs font-extrabold shadow-md ring-2 ring-amber-400/50 inline-flex items-center gap-1.5 transition">
                    <i data-lucide="save" class="w-3.5 h-3.5"></i> Save Attendance (${attendanceDirtyMap[currentSheet.id]} unsaved)
                   </button>
                   <button onclick="discardUnsavedChanges('attendance')" title="Undo all unsaved attendance edits" class="px-3 py-2 rounded-xl bg-red-50 hover:bg-crimson-600 dark:bg-crimson-600/20 dark:hover:bg-crimson-600 text-crimson-700 hover:text-white dark:text-red-300 dark:hover:text-white border border-red-300 dark:border-crimson-600/40 text-xs font-bold inline-flex items-center gap-1 transition">
                    <i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i> Undo
                   </button>`
                : `<button onclick="saveAttendanceChanges('${currentSheet.id}')" class="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition">
                    <i data-lucide="check-circle-2" class="w-3.5 h-3.5"></i> ${currentSheet.lastSavedAt ? 'Saved (' + currentSheet.lastSavedAt + ')' : 'Save Attendance'}
                   </button>`}
            </div>
            ${!currentSheet.adminApproved ? `
            <button type="button" onclick="markAllGuardsFullPresent('${currentSheet.id}')" title="Mark Full Present (P) for every active guard at once — then tap any cell to mark Absent (A)" class="px-3 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold shadow-sm inline-flex items-center gap-1.5 transition">
              <i data-lucide="check-check" class="w-3.5 h-3.5"></i> Mark All Full Present (P)
            </button>
            <button onclick="openGuardModal('${site.id}','${currentSheet.month}',null,'S/G')" class="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5">
              <i data-lucide="user-plus" class="w-3.5 h-3.5"></i> + Add Guard (S/G)
            </button>
            <button onclick="openGuardModal('${site.id}','${currentSheet.month}',null,'S/S')" class="px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold inline-flex items-center gap-1.5">
              <i data-lucide="shield-plus" class="w-3.5 h-3.5"></i> + Add Supervisor (S/S)
            </button>` : `<span class="px-3 py-2 rounded-xl bg-amber-100 dark:bg-gold-400/15 border border-amber-300 dark:border-gold-400/40 text-amber-900 dark:text-gold-400 text-xs font-bold inline-flex items-center gap-1.5"><i data-lucide="lock" class="w-3.5 h-3.5"></i> Approved & Locked</span>`}
            <button onclick="directPrintAttendance('${currentSheet.id}')" class="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-gold-400 dark:hover:bg-amber-400 text-white dark:text-obsidian-950 text-xs font-bold inline-flex items-center gap-1.5 shadow transition">
              <i data-lucide="printer" class="w-3.5 h-3.5"></i> Direct Print
            </button>
            <button onclick="requestAttendanceDownload('${currentSheet.id}', 'pdf')" class="px-3 py-2 rounded-xl bg-crimson-600 hover:bg-crimson-700 text-white text-xs font-bold inline-flex items-center gap-1.5">
              <i data-lucide="file-down" class="w-3.5 h-3.5"></i> PDF
            </button>
            <button onclick="requestAttendanceDownload('${currentSheet.id}', 'jpg')" class="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-1.5">
              <i data-lucide="image" class="w-3.5 h-3.5"></i> JPG
            </button>
            <button onclick="requestAttendanceDownload('${currentSheet.id}', 'excel')" class="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5">
              <i data-lucide="file-spreadsheet" class="w-3.5 h-3.5"></i> Excel
            </button>
            ${(isAdmin && !isSupervisor) ? `
              <button onclick="deleteMonthlyAttendanceSheet('${currentSheet.id}')" title="Admin Only: Delete this entire monthly attendance sheet" class="px-3 py-2 rounded-xl bg-red-100 hover:bg-crimson-600 dark:bg-crimson-600/20 dark:hover:bg-crimson-600 text-crimson-700 hover:text-white dark:text-red-300 dark:hover:text-white border border-red-300 dark:border-crimson-600/40 text-xs font-bold inline-flex items-center gap-1.5 transition">
                <i data-lucide="trash-2" class="w-3.5 h-3.5"></i> Delete Sheet
              </button>` : ''}
          </div>
        </div>

        <div id="attendance-table-scroll" class="overflow-x-auto">
          <table class="w-full border-collapse text-left">
            <thead class="bg-slate-100 dark:bg-obsidian-950 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th class="sticky-col bg-slate-100 dark:bg-obsidian-950 px-3 py-2.5 text-xs font-bold uppercase text-slate-600 dark:text-slate-300 border-r border-slate-200 dark:border-slate-800">Staff Details (S/S & S/G)</th>
                ${dayHeaders}
                <th class="px-2 py-2 text-center text-[10px] font-bold uppercase text-emerald-600">P</th>
                <th class="px-2 py-2 text-center text-[10px] font-bold uppercase text-amber-600">2P</th>
                <th class="px-2 py-2 text-center text-[10px] font-bold uppercase text-crimson-600">A</th>
                <th class="px-2.5 py-2 text-center text-[10px] font-bold uppercase bg-slate-200/60 dark:bg-obsidian-900">Duties</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHTML || `<tr><td colspan="${totalDays + 5}" class="p-8 text-center text-xs text-slate-500">No guards or supervisors in this month. Use <strong>+ Add Guard (S/G)</strong> or <strong>+ Add Supervisor (S/S)</strong> above.</td></tr>`}
            </tbody>
          </table>
        </div>

        <!-- Live S/S & S/G Totals Bar -->
        <div class="p-4 bg-slate-50 dark:bg-obsidian-950 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
          <div><div class="text-[10px] uppercase text-slate-500 font-bold">Supervisors (S/S)</div><div id="att-tot-ss" class="font-display text-2xl font-bold text-purple-600 dark:text-purple-400">${brk.ssPersons} <span class="text-xs font-sans text-slate-400">(${brk.ssDays}d)</span></div></div>
          <div><div class="text-[10px] uppercase text-slate-500 font-bold">Guards (S/G)</div><div id="att-tot-sg" class="font-display text-2xl font-bold text-blue-600 dark:text-blue-400">${brk.sgPersons} <span class="text-xs font-sans text-slate-400">(${brk.sgDays}d)</span></div></div>
          <div><div class="text-[10px] uppercase text-slate-500 font-bold">Present (P)</div><div id="att-tot-p" class="font-display text-2xl font-bold text-emerald-600">${brk.P}</div></div>
          <div><div class="text-[10px] uppercase text-slate-500 font-bold">Overtime (2P)</div><div id="att-tot-ot" class="font-display text-2xl font-bold text-amber-600 dark:text-gold-400">${brk.OT}</div></div>
          <div class="col-span-2 sm:col-span-1"><div class="text-[10px] uppercase text-slate-500 font-bold">Total Work Days</div><div id="att-tot-duties" class="font-display text-2xl font-bold text-slate-900 dark:text-white">${brk.totalDuties}</div></div>
        </div>
      </div>`;
  }

  container.innerHTML = `
    <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-sm mb-5 space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-3">
          <button onclick="backToSitesList()" class="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-obsidian-800 dark:hover:bg-obsidian-700 text-xs font-bold inline-flex items-center gap-1.5">
            <i data-lucide="arrow-left" class="w-4 h-4"></i> All Sites
          </button>
          ${site.logo ? `<img src="${site.logo}" alt="${site.name}" class="h-10 w-auto bg-white p-1 rounded-lg border border-slate-200 hidden sm:block" />` : ''}
          <div>
            <div class="flex items-center gap-2 flex-wrap">
              <h3 class="font-display text-2xl font-bold uppercase leading-none">${site.name}</h3>
              <span class="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${getSiteAttendanceStartDay(site) > 1 ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/35' : 'bg-slate-100 text-slate-600 dark:bg-obsidian-800 dark:text-slate-300'}">${formatAttendanceCycleBadge(site)}</span>
            </div>
            <p class="text-xs text-slate-500 mt-0.5">${site.city}${activePeriodInfo ? ` &bull; Period: <strong class="text-slate-700 dark:text-slate-200">${activePeriodInfo.periodLabel}</strong> (${activePeriodInfo.totalDays} days)` : ''}${site.gstin ? ' &bull; GSTIN: <span class="font-mono">' + site.gstin + '</span>' : ''}</p>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          ${isAdmin ? `
            <button onclick="openSiteModal('${site.id}')" class="px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-obsidian-800 dark:hover:bg-obsidian-700 border border-slate-200 dark:border-slate-700 text-xs font-bold inline-flex items-center gap-1.5">
              <i data-lucide="pencil" class="w-3.5 h-3.5 text-amber-600 dark:text-gold-400"></i> Edit Site
            </button>
            <button onclick="deleteSitePermanently('${site.id}')" class="px-3.5 py-2.5 rounded-xl bg-red-50 hover:bg-crimson-600 dark:bg-crimson-600/20 dark:hover:bg-crimson-600 text-crimson-700 hover:text-white dark:text-red-300 dark:hover:text-white border border-red-300 dark:border-crimson-600/40 text-xs font-bold inline-flex items-center gap-1.5 transition">
              <i data-lucide="trash-2" class="w-3.5 h-3.5"></i> Remove Site
            </button>` : ''}
          ${(isAdmin || currentUser.role === 'accountant') && currentSheet ? `
            <button onclick="openSendUpdatesFor('${site.id}','${currentSheet.month}')" class="px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5">
              <i data-lucide="send" class="w-3.5 h-3.5"></i> Send Updates
            </button>` : ''}
          <button onclick="openAiScannerModal('attendance', '${site.id}', '${currentSheet ? currentSheet.month : ymString(getTodayDate())}')" class="px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white text-xs font-bold shadow-md inline-flex items-center gap-1.5 transition">
            <i data-lucide="camera" class="w-4 h-4 text-gold-400"></i> AI Scan Photo
          </button>
          <button onclick="openCreateNewMonthModal()" class="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-gold-400 hover:from-gold-400 hover:to-amber-400 text-obsidian-950 text-xs font-bold shadow-md inline-flex items-center gap-1.5">
            <i data-lucide="calendar-plus" class="w-4 h-4"></i> + Create Month (New / Old)
          </button>
        </div>
      </div>

      <div class="pt-3 border-t border-slate-100 dark:border-slate-800">
        <div class="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">View Old & Active Monthly Sheets (${siteSheets.length}):</div>
        <div class="flex flex-wrap gap-2">${monthPills || '<span class="text-xs text-slate-400">No monthly sheets created yet.</span>'}</div>
      </div>
    </div>
    ${sheetHTML}
  `;
}

function openSiteAttendance(siteId) {
  selectedSiteId = siteId;
  const sheets = getSiteSheetsSorted(siteId);
  selectedMonth = sheets.length ? sheets[0].month : null;
  savePortalSession();
  renderMain();
}
function backToSitesList() {
  guardUnsavedChanges('go back to All Sites', () => {
    selectedSiteId = null;
    selectedMonth = null;
    savePortalSession();
    renderMain();
  });
}
function selectMonthSheet(ym) {
  if (ym === selectedMonth) return;
  guardUnsavedChanges(`switch to ${formatMonthLabel(ym)}`, () => {
    selectedMonth = ym;
    savePortalSession();
    renderMain();
  });
}

function openCreateNewMonthModal() {
  const siteSheets = getSiteSheetsSorted(selectedSiteId);
  const latest = siteSheets[0];
  const maxYM = getMaxAllowedCreationMonth();
  const inp = document.getElementById('new-month-input');
  inp.max = maxYM;
  let suggested = latest ? shiftMonth(latest.month, 1) : ymString(getTodayDate());
  if (suggested > maxYM) suggested = maxYM;
  inp.value = suggested;

  const srcSel = document.getElementById('new-month-source-select');
  const opts = siteSheets.map(sh => `<option value="${sh.id}">Copy Active Staff from ${formatMonthLabel(sh.month)} (${sh.guards.filter(g => g.status === 'Active').length} Active)</option>`);
  opts.push('<option value="NONE">Start Empty (0 Staff — add manually)</option>');
  srcSel.innerHTML = opts.join('');
  if (siteSheets.length > 0) srcSel.value = siteSheets[0].id;
  else srcSel.value = 'NONE';

  updateNewMonthPreview();
  openModal('modal-new-month');
}

function quickPickMonthPreset(preset) {
  const siteSheets = getSiteSheetsSorted(selectedSiteId);
  const inp = document.getElementById('new-month-input');
  const maxYM = getMaxAllowedCreationMonth();
  if (preset === 'old') {
    const earliest = siteSheets.length ? siteSheets[siteSheets.length - 1] : null;
    inp.value = earliest ? shiftMonth(earliest.month, -1) : shiftMonth(ymString(getTodayDate()), -1);
  } else if (preset === 'current') {
    inp.value = ymString(getTodayDate());
  } else if (preset === 'next') {
    const latest = siteSheets[0];
    let cand = latest ? shiftMonth(latest.month, 1) : maxYM;
    if (cand > maxYM) {
      cand = maxYM;
      showToast(`Maximum 1 mahina aage (${formatMonthLabel(maxYM)}) tak ka hi Attendance bana sakte hain.`, 'error');
    }
    inp.value = cand;
  }
  updateNewMonthPreview();
}

function updateNewMonthPreview() {
  const ym = document.getElementById('new-month-input').value;
  const srcId = document.getElementById('new-month-source-select').value;
  const preview = document.getElementById('auto-copy-preview');
  const submitBtn = document.querySelector('#modal-new-month button[type="submit"]');
  if (!ym) {
    preview.className = 'p-3.5 rounded-xl bg-amber-50 dark:bg-gold-400/10 border border-amber-300 dark:border-gold-400/35 text-xs text-amber-900 dark:text-amber-200 leading-relaxed';
    preview.innerHTML = 'Select any past, current, or next (+1) month above.';
    if (submitBtn) { submitBtn.disabled = false; submitBtn.classList.remove('opacity-50', 'cursor-not-allowed'); }
    return;
  }
  const chk = validateAllowedCreationMonth(ym, 'Attendance');
  if (!chk.ok) {
    preview.className = 'p-3.5 rounded-xl bg-red-50 dark:bg-crimson-600/20 border-2 border-red-400 dark:border-crimson-500 text-xs text-red-800 dark:text-red-200 leading-relaxed font-semibold';
    preview.innerHTML = `<div class="font-extrabold uppercase text-crimson-700 dark:text-red-300 mb-1">⚠ Upcoming Month Blocked</div><div>${escapeHtml(chk.msg)}</div>`;
    if (submitBtn) { submitBtn.disabled = true; submitBtn.classList.add('opacity-50', 'cursor-not-allowed'); }
    return;
  }
  preview.className = 'p-3.5 rounded-xl bg-amber-50 dark:bg-gold-400/10 border border-amber-300 dark:border-gold-400/35 text-xs text-amber-900 dark:text-amber-200 leading-relaxed';
  if (submitBtn) { submitBtn.disabled = false; submitBtn.classList.remove('opacity-50', 'cursor-not-allowed'); }

  const exists = state.sheets.find(sh => sh.siteId === selectedSiteId && sh.month === ym);
  if (exists) {
    preview.innerHTML = `<strong>Already Exists:</strong> <strong>${formatMonthLabel(ym)}</strong> sheet pehle se bani hui hai. Submit karne par wahi sheet khul jayegi.`;
    return;
  }
  const pInfo = getSiteAttendanceSlots(selectedSiteId, ym);
  const periodLine = `<div class="mt-1.5 pt-1.5 border-t border-amber-300/60 dark:border-gold-400/25 font-mono text-[11px]">Attendance Period: <strong>${pInfo.periodLabel}</strong> (${pInfo.totalDays} days)</div>`;
  const isOldMonth = ym < ymString(getTodayDate());
  const tag = isOldMonth
    ? '<span class="px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-500/20 text-blue-800 dark:text-blue-300 font-bold text-[10px] uppercase mr-1">Old / Past Month</span>'
    : '<span class="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 font-bold text-[10px] uppercase mr-1">Active / New Month</span>';

  if (srcId === 'NONE') {
    preview.innerHTML = `${tag}<strong>${formatMonthLabel(ym)}</strong> blank sheet create hogi (0 staff). Aap baad mein S/S aur S/G add kar sakte hain.${periodLine}`;
    return;
  }
  const source = state.sheets.find(sh => sh.id === srcId);
  if (source) {
    const active = source.guards.filter(g => g.status === 'Active');
    const ssCount = active.filter(g => (g.rank || 'S/G') === 'S/S').length;
    const sgCount = active.filter(g => (g.rank || 'S/G') === 'S/G').length;
    const skipped = source.guards.length - active.length;
    preview.innerHTML = `${tag}<strong>${formatMonthLabel(ym)}</strong> sheet mein <strong>${formatMonthLabel(source.month)}</strong> ke <strong>${ssCount} S/S</strong> aur <strong>${sgCount} S/G</strong> copy ho jayenge ${skipped > 0 ? `(<em>${skipped} Left Site skip</em>)` : ''}.${periodLine}`;
  } else {
    preview.innerHTML = `${tag}Yeh <strong>${formatMonthLabel(ym)}</strong> ki pehli monthly sheet hogi.${periodLine}`;
  }
}

function submitCreateNewMonth(e) {
  e.preventDefault();
  const ym = document.getElementById('new-month-input').value;
  const srcId = document.getElementById('new-month-source-select').value;
  if (!ym) return;
  const chk = validateAllowedCreationMonth(ym, 'Attendance');
  if (!chk.ok) {
    alert(`⚠ WARNING — UPCOMING MONTH NOT ALLOWED\n\n${chk.msg}`);
    showToast(chk.msg, 'error');
    return;
  }
  const exists = state.sheets.find(sh => sh.siteId === selectedSiteId && sh.month === ym);
  if (exists) {
    showToast(`${formatMonthLabel(ym)} already exists! Opening that sheet.`, 'info');
    selectedMonth = ym;
    closeModal('modal-new-month');
    renderMain();
    return;
  }
  const source = srcId && srcId !== 'NONE' ? state.sheets.find(sh => sh.id === srcId) : null;
  const copied = source
    ? source.guards.map(resolveGuard).filter(g => g.status === 'Active').map(g => ({
        id: g.pk, pk: g.pk, code: g.code, name: g.name, rank: g.rank || 'S/G',
        phone: g.phone, status: 'Active', days: {}, cellMeta: {}
      }))
    : [];
  const siteName = state.sites.find(s => s.id === selectedSiteId)?.name || 'Site';
  const nowLabel = formatChangeTimestamp(new Date());
  state.sheets.push({
    id: `sh-${selectedSiteId}-${ym}`,
    siteId: selectedSiteId, month: ym,
    supervisorVerified: false, supervisorVerifiedBy: null,
    adminApproved: false, adminApprovedBy: null,
    lastEditedBy: currentUser.name,
    lastEditedRole: currentUser.role,
    lastEditedAt: nowLabel,
    lastEditedAction: `Created ${formatMonthLabel(ym)} sheet (${copied.length} staff copied)`,
    guards: copied
  });
  recordPortalChange('Attendance', `Created ${formatMonthLabel(ym)} sheet for ${siteName}`);
  saveState();
  selectedMonth = ym;
  closeModal('modal-new-month');
  renderMain();
  showToast(`${formatMonthLabel(ym)} created! ${copied.length} staff added.`, 'success');
}

function deleteMonthlyAttendanceSheet(sheetId) {
  if (!currentUser || currentUser.role !== 'admin' || currentUser.role === 'supervisor') { showToast('Access Denied: Supervisors cannot delete attendance sheets.', 'error'); return; }
  const sheet = state.sheets.find(s => s.id === sheetId);
  if (!sheet) return;
  const site = state.sites.find(s => s.id === sheet.siteId);
  const siteName = site ? site.name : 'Site';
  const monthLabel = formatMonthLabel(sheet.month);
  if (!confirm(`DELETE ENTIRE ATTENDANCE SHEET?

Site: ${siteName}
Month: ${monthLabel}
Staff rows in this sheet: ${(sheet.guards || []).length}

This will permanently delete the whole ${monthLabel} attendance sheet for ${siteName}. Other months & Guard Directory profiles will remain safe.`)) return;

  state.sheets = state.sheets.filter(s => s.id !== sheetId);
  delete attendanceDirtyMap[sheetId];
  recordPortalChange('Attendance', `Deleted whole ${monthLabel} sheet of ${siteName}`);
  saveState();

  const remaining = getSiteSheetsSorted(sheet.siteId);
  selectedMonth = remaining.length ? remaining[0].month : null;
  renderMain();
  showToast(`Deleted entire ${monthLabel} attendance sheet for ${siteName}.`, 'info');
}

function showCellHoverTip(ev, sheetId, guardPk, day, locked) {
  const sheet = state.sheets.find(s => s.id === sheetId);
  const g = sheet?.guards.find(x => (x.pk || x.id) === guardPk);
  const val = g?.days?.[day] || '';
  const meta = g?.cellMeta?.[day];
  const slot = sheet ? getSiteAttendanceSlots(sheet.siteId, sheet.month).slots.find(sl => sl.day === Number(day)) : null;
  const dayLabel = slot ? `${slot.label} ${slot.year}` : `Day ${day}`;
  if (meta) {
    showHoverTip(ev, `
      <div class="font-bold text-gold-400">${escapeHtml(dayLabel)} &bull; Marked: ${escapeHtml(val || 'Cleared')}</div>
      <div class="mt-0.5">Changed by: <strong class="text-white">${escapeHtml(meta.by)}</strong> <span class="uppercase text-[9px] px-1.5 py-0.5 rounded bg-gold-400/20 text-gold-400 font-bold">${escapeHtml(meta.role)}</span></div>
      <div class="text-[10px] text-slate-400 font-mono mt-0.5">${escapeHtml(meta.at)}</div>
    `);
  } else if (locked) {
    showHoverTip(ev, `<div class="font-bold text-red-400">${escapeHtml(dayLabel)} — Locked for Supervisor</div><div class="text-slate-300">Older than 3 days or Admin Approved.</div>`);
  } else if (val) {
    showHoverTip(ev, `<div class="font-bold text-slate-200">${escapeHtml(dayLabel)}: ${escapeHtml(val)}</div><div class="text-[10px] text-slate-400">Click to change • Editor will be tracked</div>`);
  }
}

function markAllGuardsFullPresent(sheetId) {
  const sheet = state.sheets.find(s => s.id === sheetId);
  if (!sheet) return;
  if (sheet.adminApproved) {
    handleLockedAttendanceClick(sheetId); return;
  }
  const site = state.sites.find(s => s.id === sheet.siteId);
  const period = getSiteAttendanceSlots(site, sheet.month);
  const isSup = currentUser && currentUser.role === 'supervisor';
  const editableSlots = period.slots.filter(sl => !(isSup && isDateLockedForSupervisor(sheet.month, sl.day, site)));
  const activeGuards = (sheet.guards || []).filter(rawG => (resolveGuard(rawG).status || 'Active') !== 'Left Site');

  if (!activeGuards.length) {
    showToast('No active guards in this attendance sheet.', 'error');
    return;
  }
  if (!editableSlots.length) {
    showToast('No unlocked/editable dates available to mark in this month.', 'error');
    return;
  }

  const confirmMsg = `Mark FULL PRESENT (P) for all ${activeGuards.length} active guard(s) across ${editableSlots.length} editable day(s) of ${formatMonthLabel(sheet.month)}?\n\nAfterwards, you can click any individual block to mark Absent (A), Overtime (2P), or Leave (L).`;
  if (!confirm(confirmMsg)) return;

  ensureDirtySnapshot('attendance');
  const editedNow = formatChangeTimestamp(new Date());
  let markedCells = 0;

  activeGuards.forEach(g => {
    if (!g.days) g.days = {};
    if (!g.cellMeta) g.cellMeta = {};
    editableSlots.forEach(sl => {
      const d = sl.day;
      if (g.days[d] !== 'P') {
        g.days[d] = 'P';
        g.cellMeta[d] = {
          by: currentUser.name,
          role: currentUser.role,
          at: editedNow,
          val: 'P'
        };
        markedCells++;
      }
    });
  });

  if (markedCells === 0) {
    showToast('All editable dates for active guards are already marked Present (P).', 'info');
    return;
  }

  sheet.lastEditedBy = currentUser.name;
  sheet.lastEditedRole = currentUser.role;
  sheet.lastEditedAt = editedNow;
  sheet.lastEditedAction = `Marked All Full Present (P) for ${activeGuards.length} staff (${markedCells} cells)`;
  attendanceDirtyMap[sheetId] = (attendanceDirtyMap[sheetId] || 0) + 1;
  renderMain();
  showToast(`Marked Full Present (P) for ${activeGuards.length} staff! Click any cell for Absent (A), then click Save Attendance.`, 'success');
}

function markSingleGuardFullPresent(sheetId, guardId) {
  const sheet = state.sheets.find(s => s.id === sheetId);
  if (!sheet) return;
  if (sheet.adminApproved) {
    handleLockedAttendanceClick(sheetId); return;
  }
  const g = (sheet.guards || []).find(x => (x.pk || x.id) === guardId);
  if (!g) return;
  const resolved = resolveGuard(g);
  const site = state.sites.find(s => s.id === sheet.siteId);
  const period = getSiteAttendanceSlots(site, sheet.month);
  const isSup = currentUser && currentUser.role === 'supervisor';
  const editableSlots = period.slots.filter(sl => !(isSup && isDateLockedForSupervisor(sheet.month, sl.day, site)));
  if (!editableSlots.length) {
    showToast('No unlocked/editable dates available for Supervisor in this month.', 'error');
    return;
  }

  ensureDirtySnapshot('attendance');
  if (!g.days) g.days = {};
  if (!g.cellMeta) g.cellMeta = {};
  const editedNow = formatChangeTimestamp(new Date());
  let count = 0;

  editableSlots.forEach(sl => {
    const d = sl.day;
    if (g.days[d] !== 'P') {
      g.days[d] = 'P';
      g.cellMeta[d] = {
        by: currentUser.name,
        role: currentUser.role,
        at: editedNow,
        val: 'P'
      };
      count++;
    }
  });

  if (count === 0) {
    showToast(`${resolved.name} is already marked Present (P) on all editable days.`, 'info');
    return;
  }
  g.status = 'Active';
  sheet.lastEditedBy = currentUser.name;
  sheet.lastEditedRole = currentUser.role;
  sheet.lastEditedAt = editedNow;
  sheet.lastEditedAction = `Marked Full Present (P) for ${resolved.name} (${count} days)`;
  attendanceDirtyMap[sheetId] = (attendanceDirtyMap[sheetId] || 0) + 1;
  renderMain();
  showToast(`${resolved.name} marked Full Present (P) for ${count} day(s)! Click any cell for Absent (A).`, 'success');
}

function cycleAttendanceCell(sheetId, guardId, day) {
  const sheet = state.sheets.find(s => s.id === sheetId);
  if (!sheet) return;
  if (sheet.adminApproved) {
    handleLockedAttendanceClick(sheetId); return;
  }
  if (currentUser.role === 'supervisor' && isDateLockedForSupervisor(sheet.month, day, sheet.siteId)) {
    notifyLockedCell(); return;
  }
  const g = sheet.guards.find(x => (x.pk || x.id) === guardId);
  if (!g) return;
  ensureDirtySnapshot('attendance');
  if (!g.days) g.days = {};
  if (!g.cellMeta) g.cellMeta = {};
  const order = ['', 'P', '2P', 'A', 'L', 'LS'];
  const next = order[(order.indexOf(g.days[day] || '') + 1) % order.length];
  if (next === '') delete g.days[day];
  else g.days[day] = next;
  const hasAnyLS = Object.values(g.days).includes('LS');
  if (next === 'LS') {
    g.status = 'Left Site';
  } else if (!hasAnyLS && g.status === 'Left Site') {
    g.status = 'Active';
  }

  const slot = getSiteAttendanceSlots(sheet.siteId, sheet.month).slots.find(sl => sl.day === Number(day));
  const dayLabel = slot ? slot.label : `Day ${day}`;
  const editedNow = formatChangeTimestamp(new Date());
  g.cellMeta[day] = {
    by: currentUser.name,
    role: currentUser.role,
    at: editedNow,
    val: next || 'Cleared'
  };
  sheet.lastEditedBy = currentUser.name;
  sheet.lastEditedRole = currentUser.role;
  sheet.lastEditedAt = editedNow;
  sheet.lastEditedAction = `Marked ${g.name} (${dayLabel}) -> ${next || 'Cleared'}`;

  // IN-PLACE DOM UPDATE — Keeps horizontal scrollbar & cursor 100% locked in place!
  const cellEl = document.getElementById(`att-cell-${guardId}-${day}`);
  if (cellEl) {
    const cls = next ? `att-${next}` : 'att-empty';
    cellEl.className = `att-cell ${cls}`;
    cellEl.textContent = next || '·';
  }

  // Update row counters in-place
  const r = computeGuardRow(g);
  const pEl = document.getElementById(`att-row-p-${guardId}`);
  const otEl = document.getElementById(`att-row-ot-${guardId}`);
  const aEl = document.getElementById(`att-row-a-${guardId}`);
  const dEl = document.getElementById(`att-row-duties-${guardId}`);
  const stEl = document.getElementById(`att-row-status-${guardId}`);
  if (pEl) pEl.textContent = r.P;
  if (otEl) otEl.textContent = r.OT;
  if (aEl) aEl.textContent = r.A;
  if (dEl) dEl.textContent = r.totalDuties;
  if (stEl) {
    if (g.status === 'Left Site') {
      stEl.textContent = 'Left Site';
      stEl.className = 'px-1.5 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-700 dark:bg-crimson-600/20 dark:text-red-300';
    } else {
      stEl.textContent = 'Active';
      stEl.className = 'px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400';
    }
  }

  // Update sheet footer totals in-place
  const brk = computeRankBreakdown(sheet);
  const totSs = document.getElementById('att-tot-ss');
  const totSg = document.getElementById('att-tot-sg');
  const totP = document.getElementById('att-tot-p');
  const totOt = document.getElementById('att-tot-ot');
  const totDut = document.getElementById('att-tot-duties');
  if (totSs) totSs.innerHTML = `${brk.ssPersons} <span class="text-xs font-sans text-slate-400">(${brk.ssDays}d)</span>`;
  if (totSg) totSg.innerHTML = `${brk.sgPersons} <span class="text-xs font-sans text-slate-400">(${brk.sgDays}d)</span>`;
  if (totP) totP.textContent = brk.P;
  if (totOt) totOt.textContent = brk.OT;
  if (totDut) totDut.textContent = brk.totalDuties;

  // Refresh sheet's Last Edited By hover pill in-place
  const lastEditPill = document.getElementById('att-last-edit-pill');
  if (lastEditPill) {
    const shortBy = (sheet.lastEditedBy || '').split(' ').slice(0, 2).join(' ');
    const span = lastEditPill.querySelector('span');
    if (span) span.innerHTML = `<i data-lucide="user-check" class="w-3 h-3 text-amber-500"></i> Edited by: ${escapeHtml(shortBy)}`;
    const pop = lastEditPill.querySelector('div');
    if (pop) {
      pop.innerHTML = `
        <div class="font-extrabold uppercase text-[10px] text-amber-600 dark:text-gold-400 mb-1">Sheet Change Details</div>
        <div><span class="text-slate-500">Last Edited By:</span> <strong>${escapeHtml(sheet.lastEditedBy)}</strong> <span class="uppercase text-[9px] px-1.5 py-0.5 rounded bg-amber-100 dark:bg-gold-400/20 text-amber-800 dark:text-gold-400 font-bold">${escapeHtml(sheet.lastEditedRole)}</span></div>
        <div class="mt-0.5"><span class="text-slate-500">Change:</span> ${escapeHtml(sheet.lastEditedAction)}</div>
        <div class="mt-0.5 font-mono text-[10px] text-slate-400">${escapeHtml(sheet.lastEditedAt)}</div>
        <div class="mt-2 pt-1.5 border-t border-slate-100 dark:border-slate-800 text-[10px] text-slate-500 space-y-0.5">
          <div>Verified By: <strong>${escapeHtml(sheet.supervisorVerifiedBy || 'Pending')}</strong></div>
          <div>Approved By: <strong>${escapeHtml(sheet.adminApprovedBy || 'Pending')}</strong></div>
        </div>`;
    }
  }

  // Mark unsaved edits & highlight Save Attendance button live
  attendanceDirtyMap[sheetId] = (attendanceDirtyMap[sheetId] || 0) + 1;
  refreshAttendanceSaveBar(sheetId);
}

function refreshAttendanceSaveBar(sheetId) {
  const bar = document.getElementById('att-save-bar');
  const sheet = state.sheets.find(s => s.id === sheetId);
  if (!bar || !sheet) return;
  const dirty = attendanceDirtyMap[sheetId] || 0;
  if (dirty > 0) {
    bar.innerHTML = `
      <button onclick="saveAttendanceChanges('${sheetId}')" class="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-gold-400 hover:from-gold-400 hover:to-amber-400 text-obsidian-950 text-xs font-extrabold shadow-md ring-2 ring-amber-400/50 inline-flex items-center gap-1.5 transition">
        <i data-lucide="save" class="w-3.5 h-3.5"></i> Save Attendance (${dirty} unsaved)
      </button>
      <button onclick="discardUnsavedChanges('attendance')" title="Undo all unsaved attendance edits" class="px-3 py-2 rounded-xl bg-red-50 hover:bg-crimson-600 dark:bg-crimson-600/20 dark:hover:bg-crimson-600 text-crimson-700 hover:text-white dark:text-red-300 dark:hover:text-white border border-red-300 dark:border-crimson-600/40 text-xs font-bold inline-flex items-center gap-1 transition">
        <i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i> Undo
      </button>`;
  } else {
    bar.innerHTML = `
      <button onclick="saveAttendanceChanges('${sheetId}')" class="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition">
        <i data-lucide="check-circle-2" class="w-3.5 h-3.5"></i> ${sheet.lastSavedAt ? 'Saved (' + sheet.lastSavedAt + ')' : 'Save Attendance'}
      </button>`;
  }
  safeIcons();
}

function saveAttendanceChanges(sheetId, silent = false) {
  const sheet = state.sheets.find(s => s.id === sheetId);
  if (!sheet) return;
  const nowStr = formatChangeTimestamp(new Date());
  sheet.lastSavedAt = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  sheet.lastEditedBy = currentUser.name;
  sheet.lastEditedRole = currentUser.role;
  sheet.lastEditedAt = nowStr;
  const siteN = state.sites.find(s => s.id === sheet.siteId)?.name || 'Site';
  recordPortalChange('Attendance', `Saved ${formatMonthLabel(sheet.month)} attendance (${siteN})`);

  // Reflect updated attendance duties (COMBINED across all sites in this month!) onto Payment Sheets
  let syncedRows = 0;
  sheet.guards.map(resolveGuard).forEach(g => {
    const attInfo = getGuardMonthlySiteDuties(g.pk, sheet.month);
    const matchingPs = (state.paymentSheets || []).find(x => x.month === sheet.month && (x.rows || []).some(r => r.pk === g.pk));
    if (matchingPs && !matchingPs.adminApproved) {
      const row = matchingPs.rows.find(r => r.pk === g.pk);
      if (row && row.paidStatus !== 'Paid') {
        row.siteBreakdown = attInfo.breakdown;
        if (!row.workDaysManualOverride) {
          row.workDays = attInfo.totalDuties;
          row.esicOverride = null;
        }
        syncedRows++;
      }
    }
  });
  if (typeof consolidateMultiSitePaymentSheetsForMonth === 'function') {
    consolidateMultiSitePaymentSheetsForMonth(sheet.month, { forceSyncAttendance: false, createMissingSheets: false, saveIfChanged: false });
  }

  // Also reflect updated attendance/earned duties directly into unlocked EPF ECR & ESIC sheets for this month
  const ecrSyncRes = (typeof autoRefreshEcrFromPayroll === 'function')
    ? autoRefreshEcrFromPayroll(sheet.month, { onlyIfSheetExists: true })
    : { skipped: true, updated: 0, added: 0 };
  if (typeof autoRefreshEsicFromPayroll === 'function') {
    autoRefreshEsicFromPayroll(sheet.month, { onlyIfSheetExists: true });
  }

  attendanceDirtyMap[sheetId] = 0;
  saveState();
  captureCleanSnapshots('attendance');
  refreshAttendanceSaveBar(sheetId);
  if (!silent) {
    const ecrNote = (!ecrSyncRes.skipped && (ecrSyncRes.updated > 0 || ecrSyncRes.added > 0))
      ? ' & EPF ECR updated!'
      : '!';
    showToast(
      syncedRows > 0
        ? `Attendance saved & ${syncedRows} staff duties synced to Payment Sheet${ecrNote}`
        : `Attendance saved to database for ${formatMonthLabel(sheet.month)}${ecrNote}`,
      'success'
    );
  }
}

function notifyLockedCell() {
  showToast('Locked! Supervisors can only edit attendance within 3 days (and before Admin approval).', 'error');
}

let cachedAvailableGuardsForModal = [];

function filterExistingGuardDropdown(query = '') {
  const q = (query || '').trim().toLowerCase();
  const filtered = cachedAvailableGuardsForModal.filter(p => {
    if (!q) return true;
    const sName = state.sites.find(s => s.id === p.siteId)?.name || '';
    return `${p.name} ${p.code} ${p.rank} ${sName}`.toLowerCase().includes(q);
  });
  const sel = document.getElementById('guard-existing-select');
  if (!sel) return;
  sel.innerHTML = filtered.length
    ? filtered.map(p => {
        const sName = state.sites.find(s => s.id === p.siteId)?.name || 'Unassigned';
        return `<option value="${p.pk}">${p.name} (${p.rank} • ${p.code} • ${sName})</option>`;
      }).join('')
    : '<option value="">No matching guard found</option>';
}

function openGuardModal(siteId, month, guardPk = null, defaultRank = 'S/G', contextMode = 'attendance') {
  document.getElementById('guard-context-mode').value = contextMode;
  document.getElementById('guard-context-site').value = siteId || (state.sites[0]?.id || '');
  document.getElementById('guard-context-month').value = month || ymString(getTodayDate());
  document.getElementById('guard-edit-pk').value = guardPk || '';

  const modalSites = getAccessibleSites();
  document.getElementById('guard-primary-site').innerHTML = (modalSites.length ? modalSites : state.sites)
    .map(s => `<option value="${s.id}">${escapeHtml(s.name)} (${escapeHtml(getSiteRegion(s))})</option>`).join('');

  const pickerBox = document.getElementById('guard-existing-picker-box');
  const subLine = document.getElementById('guard-modal-sub');

  if (guardPk) {
    pickerBox.classList.add('hidden');
    const master = getPersonnelByPK(guardPk);
    const sheet = (siteId && month) ? state.sheets.find(s => s.siteId === siteId && s.month === month) : null;
    const attEntry = sheet ? sheet.guards.find(x => (x.pk || x.id) === guardPk) : null;
    const g = master || attEntry || {};

    document.getElementById('modal-guard-title').textContent = 'Edit Guard / Supervisor & Pay Details';
    subLine.textContent = 'Changes sync automatically across Attendance, Advance & Payment ledgers.';
    document.getElementById('guard-name').value = g.name || '';
    document.getElementById('guard-rank').value = g.rank || 'S/G';
    document.getElementById('guard-code').value = g.code || '';
    document.getElementById('guard-primary-site').value = g.siteId || siteId || (state.sites[0]?.id || '');
    document.getElementById('guard-status').value = (attEntry?.status) || g.status || 'Active';
    document.getElementById('guard-salary').value = g.monthlySalary ?? '';
    document.getElementById('guard-basicpay').value = g.basicPay ?? g.minWages ?? g.monthlySalary ?? '';
    document.getElementById('guard-start-salary').value = g.startingSalary ?? g.monthlySalary ?? '';
    document.getElementById('guard-minwages').value = g.minWages ?? '';
    document.getElementById('guard-join-date').value = g.joinDate || '';
    document.getElementById('guard-leave-date').value = g.leaveDate || '';
    document.getElementById('guard-epf-enabled').checked = Boolean(g.epfEnabled);
    document.getElementById('guard-esic-enabled').checked = Boolean(g.esicEnabled);
    document.getElementById('guard-uan').value = g.uan || '';
    document.getElementById('guard-esic-no').value = g.esicNo || '';
    document.getElementById('guard-phone').value = g.phone || '';
    document.getElementById('guard-bank-name').value = g.bankName || '';
    document.getElementById('guard-bankac').value = g.bankAc || '';
    document.getElementById('guard-bank-ifsc').value = g.bankIfsc || '';
    document.getElementById('guard-upi').value = g.upi || '';
    document.getElementById('guard-education').value = g.education || '';
    document.getElementById('guard-pan').value = g.pan || '';
    document.getElementById('guard-aadhaar').value = g.aadhaar || '';
    document.getElementById('guard-char-status').value = g.charCertStatus || '';
    document.getElementById('guard-char-no').value = g.charCertNo || '';
    document.getElementById('guard-father').value = g.fatherName || '';
    document.getElementById('guard-dob').value = g.dob || '';
    document.getElementById('guard-blood').value = g.bloodGroup || '';
    document.getElementById('guard-prior-paid').value = g.priorPaidSalary || 0;
  } else {
    document.getElementById('modal-guard-title').textContent =
      contextMode === 'payment' ? 'Call or Add Guard to Payment Sheet' :
      contextMode === 'master'  ? 'Register New Guard / Supervisor' :
      (defaultRank === 'S/S' ? 'Add Site Supervisor (S/S)' : 'Add Security Guard (S/G)');
    subLine.textContent = 'Search an existing guard by name or add a new guard below.';

    if (contextMode === 'attendance' || contextMode === 'payment') {
      let existingIds = new Set();
      if (contextMode === 'attendance') {
        const sh = state.sheets.find(s => s.siteId === siteId && s.month === month);
        if (sh) sh.guards.forEach(x => existingIds.add(x.pk || x.id));
      } else if (contextMode === 'payment') {
        const ps = getOrCreatePaymentSheet(siteId, month, false);
        if (ps) ps.rows.forEach(r => existingIds.add(r.pk));
      }
      cachedAvailableGuardsForModal = getAccessiblePersonnel().filter(p => !existingIds.has(p.pk));
      if (cachedAvailableGuardsForModal.length > 0) {
        pickerBox.classList.remove('hidden');
        const filterEl = document.getElementById('guard-existing-filter');
        if (filterEl) filterEl.value = '';
        filterExistingGuardDropdown('');
      } else {
        pickerBox.classList.add('hidden');
      }
    } else {
      pickerBox.classList.add('hidden');
    }

    document.getElementById('guard-name').value = '';
    document.getElementById('guard-rank').value = defaultRank;
    document.getElementById('guard-code').value = generateNextStaffId(defaultRank);
    document.getElementById('guard-primary-site').value = siteId || (state.sites[0]?.id || '');
    document.getElementById('guard-status').value = 'Active';
    const defSal = defaultRank === 'S/S' ? 12000 : 9500;
    const defMin = defaultRank === 'S/S' ? 11000 : 9000;
    document.getElementById('guard-salary').value = defSal;
    document.getElementById('guard-basicpay').value = defMin;
    document.getElementById('guard-start-salary').value = defSal;
    document.getElementById('guard-minwages').value = defMin;
    document.getElementById('guard-join-date').value = getTodayDate().toLocaleDateString('en-CA');
    document.getElementById('guard-leave-date').value = '';
    document.getElementById('guard-epf-enabled').checked = false;
    document.getElementById('guard-esic-enabled').checked = false;
    document.getElementById('guard-uan').value = '';
    document.getElementById('guard-esic-no').value = '';
    document.getElementById('guard-phone').value = '';
    document.getElementById('guard-bank-name').value = '';
    document.getElementById('guard-bankac').value = '';
    document.getElementById('guard-bank-ifsc').value = '';
    document.getElementById('guard-upi').value = '';
    document.getElementById('guard-education').value = '';
    document.getElementById('guard-pan').value = '';
    document.getElementById('guard-aadhaar').value = '';
    document.getElementById('guard-char-status').value = '';
    document.getElementById('guard-char-no').value = '';
    document.getElementById('guard-father').value = '';
    document.getElementById('guard-dob').value = '';
    document.getElementById('guard-blood').value = '';
    document.getElementById('guard-prior-paid').value = 0;
  }
  openModal('modal-guard');
}

function attachExistingPersonnelToContext() {
  const pk = document.getElementById('guard-existing-select').value;
  const mode = document.getElementById('guard-context-mode').value;
  const siteId = document.getElementById('guard-context-site').value;
  const month = document.getElementById('guard-context-month').value;
  const master = getPersonnelByPK(pk);
  if (!master) { showToast('Please select a guard first.', 'error'); return; }

  if (mode === 'attendance') {
    const sheet = state.sheets.find(s => s.siteId === siteId && s.month === month);
    if (!sheet) return;
    if (sheet.guards.some(x => (x.pk || x.id) === pk)) {
      showToast(`${master.name} is already in this attendance sheet.`, 'info');
      return;
    }
    sheet.guards.push({
      id: pk, pk: pk, code: master.code, name: master.name,
      rank: master.rank, phone: master.phone, status: 'Active', days: {}
    });
    saveState();
    closeModal('modal-guard');
    renderMain();
    showToast(`${master.name} added to ${formatMonthLabel(month)} attendance!`, 'success');
  } else if (mode === 'payment') {
    const existingOtherPs = (state.paymentSheets || []).find(x => x.month === month && (x.rows || []).some(r => r.pk === pk));
    if (existingOtherPs) {
      const exSiteName = state.sites.find(s => s.id === existingOtherPs.siteId)?.name || 'another site';
      showToast(`${master.name} already has a combined ${formatMonthLabel(month)} payment ledger under ${exSiteName} (multi-site duties are combined into one row).`, 'info');
      return;
    }
    const ps = getOrCreatePaymentSheet(siteId, month, true);
    const attInfo = getGuardMonthlySiteDuties(pk, month);
    const advInfo = getScheduledAdvanceForMonth(pk, month);
    ps.rows.push({
      pk,
      workDays: attInfo.totalDuties,
      siteBreakdown: attInfo.breakdown.length ? attInfo.breakdown : [{ siteId, siteName: state.sites.find(s => s.id === siteId)?.name || 'Site', days: attInfo.totalDuties }],
      workDaysManualOverride: false,
      minWages: master.minWages || 0,
      monthlySalary: master.monthlySalary || 0,
      basicPay: (master.basicPay !== undefined && master.basicPay !== null && master.basicPay !== '') ? Number(master.basicPay) : (master.minWages || master.monthlySalary || 0),
      epfEnabled: Boolean(master.epfEnabled),
      esicEnabled: Boolean(master.esicEnabled),
      epfOverride: null,
      esicOverride: null,
      advanceCut: advInfo.totalDue,
      advanceManualOverride: false,
      dressDed: 0,
      insuranceDed: 100,
      regDed: 0,
      otherDed: 0,
      paidStatus: 'Pending',
      paidDate: '',
      paidMode: 'Bank Transfer'
    });
    saveState();
    closeModal('modal-guard');
    renderMain();
    showToast(`${master.name} added to ${formatMonthLabel(month)} Payment Sheet (Adv/Dues: ₹${advInfo.totalDue})!`, 'success');
  }
}

function submitGuardForm(e) {
  e.preventDefault();
  const mode = document.getElementById('guard-context-mode').value || 'attendance';
  const siteId = document.getElementById('guard-context-site').value;
  const month = document.getElementById('guard-context-month').value;
  const editPk = document.getElementById('guard-edit-pk').value;

  const curSal = Number(document.getElementById('guard-salary').value) || 0;
  const basicPayRaw = document.getElementById('guard-basicpay').value;
  const startSalRaw = document.getElementById('guard-start-salary').value;
  const minW = Number(document.getElementById('guard-minwages').value) || 0;
  const payload = {
    name: document.getElementById('guard-name').value.trim(),
    rank: document.getElementById('guard-rank').value,
    code: document.getElementById('guard-code').value.trim(),
    siteId: document.getElementById('guard-primary-site').value || siteId,
    phone: document.getElementById('guard-phone').value.trim(),
    monthlySalary: curSal,
    basicPay: basicPayRaw !== '' ? Math.max(0, Number(basicPayRaw) || 0) : (minW || curSal),
    startingSalary: startSalRaw !== '' ? (Number(startSalRaw) || 0) : curSal,
    minWages: minW,
    joinDate: document.getElementById('guard-join-date').value || '',
    leaveDate: document.getElementById('guard-leave-date').value || '',
    epfEnabled: document.getElementById('guard-epf-enabled').checked,
    esicEnabled: document.getElementById('guard-esic-enabled').checked,
    uan: document.getElementById('guard-uan').value.trim(),
    esicNo: document.getElementById('guard-esic-no').value.trim(),
    fatherName: document.getElementById('guard-father').value.trim(),
    dob: document.getElementById('guard-dob').value || '',
    bloodGroup: document.getElementById('guard-blood').value.trim().toUpperCase(),
    priorPaidSalary: Number(document.getElementById('guard-prior-paid').value) || 0,
    bankName: document.getElementById('guard-bank-name').value.trim(),
    bankAc: document.getElementById('guard-bankac').value.trim(),
    bankIfsc: document.getElementById('guard-bank-ifsc').value.trim().toUpperCase(),
    upi: document.getElementById('guard-upi').value.trim(),
    education: document.getElementById('guard-education').value.trim(),
    pan: document.getElementById('guard-pan').value.trim().toUpperCase(),
    aadhaar: document.getElementById('guard-aadhaar').value.trim(),
    charCertStatus: document.getElementById('guard-char-status').value,
    charCertNo: document.getElementById('guard-char-no').value.trim(),
    status: document.getElementById('guard-status').value
  };

  if (editPk) {
    let master = getPersonnelByPK(editPk);
    if (master) Object.assign(master, payload);
    else state.personnel.push({ pk: editPk, ...payload });

    if (siteId && month) {
      const sh = state.sheets.find(s => s.siteId === siteId && s.month === month);
      const attRow = sh?.guards.find(x => (x.pk || x.id) === editPk);
      if (attRow) {
        attRow.name = payload.name;
        attRow.rank = payload.rank;
        attRow.code = payload.code;
        attRow.phone = payload.phone;
        attRow.status = payload.status;
      }
    }
    showToast(`${payload.name} updated across all ledgers!`, 'success');
  } else {
    const newPk = mintNextPK();
    const masterRec = { pk: newPk, ...payload, priorEpfEmp: 0, priorEpfCompany: 0, priorEsicEmp: 0, priorEsicCompany: 0, docs: {} };
    state.personnel.push(masterRec);
    recordStaffIdCounter(payload.code, payload.rank);

    if (mode === 'attendance' && siteId && month) {
      const sheet = state.sheets.find(s => s.siteId === siteId && s.month === month);
      if (sheet) {
        sheet.guards.push({
          id: newPk, pk: newPk, code: payload.code, name: payload.name,
          rank: payload.rank, phone: payload.phone, status: payload.status, days: {}
        });
      }
    } else if (mode === 'payment' && siteId && month) {
      const ps = getOrCreatePaymentSheet(siteId, month, true);
      ps.rows.push({
        pk: newPk,
        workDays: 0,
        minWages: payload.minWages,
        monthlySalary: payload.monthlySalary,
        basicPay: payload.basicPay,
        epfEnabled: payload.epfEnabled,
        esicEnabled: payload.esicEnabled,
        epfOverride: null,
        esicOverride: null,
        advanceCut: 0,
        advanceManualOverride: false,
        dressDed: 0,
        insuranceDed: 100,
        regDed: 0,
        otherDed: 0,
        paidStatus: 'Pending',
        paidDate: '',
        paidMode: 'Bank Transfer'
      });
    }
    showToast(`${payload.name} (${payload.rank}) saved with Pay Details!`, 'success');
  }

  recordPortalChange('Guard Directory', `${editPk ? 'Updated' : 'Added'} ${payload.name} (${payload.rank})`);
  saveState();
  closeModal('modal-guard');
  renderMain();
}

function deleteGuardFromMonth(sheetId, guardPk) {
  if (currentUser.role !== 'admin') { showToast('Only Admin can delete staff!', 'error'); return; }
  const sheet = state.sheets.find(s => s.id === sheetId);
  if (sheet?.adminApproved) { requestAdminUnlock('attendance', sheetId); return; }
  const rawG = sheet?.guards.find(g => (g.pk || g.id) === guardPk);
  if (!rawG) return;
  const g = resolveGuard(rawG);
  if (!confirm(`Remove ${g.name} (${g.rank}) from ${formatMonthLabel(sheet.month)}?\n\nNote: Old months ('View Old') & Guard Ledger remain completely safe.`)) return;
  sheet.guards = sheet.guards.filter(x => (x.pk || x.id) !== guardPk);
  saveState();
  renderMain();
  showToast(`${g.name} removed from ${formatMonthLabel(sheet.month)}.`, 'info');
}

function verifySheetSupervisor(sheetId) {
  const sh = state.sheets.find(s => s.id === sheetId);
  if (!sh) return;
  sh.supervisorVerified = true;
  sh.supervisorVerifiedBy = currentUser.name;
  sh.lastEditedBy = currentUser.name;
  sh.lastEditedRole = currentUser.role;
  sh.lastEditedAt = formatChangeTimestamp(new Date());
  sh.lastEditedAction = 'Verified monthly attendance';
  recordPortalChange('Attendance', `Verified ${formatMonthLabel(sh.month)} attendance`);
  saveState();
  renderMain();
  showToast(`Step 1 Done: Verified by ${currentUser.name}.`, 'success');
}

function approveSheetAdmin(sheetId) {
  if (currentUser.role !== 'admin') return;
  const sh = state.sheets.find(s => s.id === sheetId);
  if (!sh) return;
  sh.supervisorVerified = true;
  if (!sh.supervisorVerifiedBy) sh.supervisorVerifiedBy = currentUser.name;
  sh.adminApproved = true;
  sh.adminApprovedBy = currentUser.name;
  sh.lastEditedBy = currentUser.name;
  sh.lastEditedRole = currentUser.role;
  sh.lastEditedAt = formatChangeTimestamp(new Date());
  sh.lastEditedAction = 'Approved monthly attendance';
  recordPortalChange('Attendance', `Approved ${formatMonthLabel(sh.month)} attendance`);
  saveState();
  renderMain();
  showToast(`Admin Approved! Click "Create / Edit Invoice →" to prepare the bill.`, 'success');
}

// =========================================================================
// FORMATTED ATTENDANCE EXPORTS: EXCELJS (WITH LOGOS & COLORS) + PDF MODAL
// =========================================================================
let pendingDownloadContext = null;
let lastAttendanceModalMarks = null;
let lastPaymentModalMarks = null;

function syncStampBlankPair(checkedId, otherId) {
  const el = document.getElementById(checkedId);
  const other = document.getElementById(otherId);
  if (el && el.checked && other) other.checked = false;
}

function normalizeMarks(a, b, c, d) {
  const isSup = currentUser && currentUser.role === 'supervisor';
  let res;
  if (a && typeof a === 'object') {
    res = {
      stamp: Boolean(a.stamp),
      signature: Boolean(a.signature),
      ceo: Boolean(a.ceo),
      accountant: Boolean(a.accountant),
      blankSignature: Boolean(a.blankSignature),
      blankCeo: Boolean(a.blankCeo),
      blankAccountant: Boolean(a.blankAccountant),
      fieldOfficer: Boolean(a.fieldOfficer),
      supervisorSign: Boolean(a.supervisorSign),
      projectManager: Boolean(a.projectManager),
      grayscale: Boolean(a.grayscale)
    };
  } else {
    res = {
      stamp: Boolean(a),
      signature: Boolean(b),
      ceo: Boolean(c),
      accountant: Boolean(d),
      blankSignature: false,
      blankCeo: false,
      blankAccountant: false,
      fieldOfficer: false,
      supervisorSign: false,
      projectManager: false,
      grayscale: false
    };
  }
  // Hard security rule: Supervisor can NEVER include any official stamp/seal/signatory
  if (isSup) {
    res.stamp = false;
    res.signature = false;
    res.ceo = false;
    res.accountant = false;
    res.blankSignature = false;
    res.blankCeo = false;
    res.blankAccountant = false;
    res.projectManager = false;
  }
  return res;
}

function openDownloadOptionsModal(title, desc, contextObj) {
  pendingDownloadContext = contextObj;
  const isSup = currentUser && currentUser.role === 'supervisor';
  const t = contextObj?.type || '';
  const isAttendance = (t === 'attendance');
  const allowStamps = !isSup && (contextObj?.allowOfficialStamps !== false);

  document.getElementById('dl-stamp-title').textContent = title;
  document.getElementById('dl-stamp-desc').innerHTML = isSup
    ? 'Select <strong>Field Officer (Left)</strong> and/or <strong>Supervisor (Right)</strong> blank signature line(s) for signing.'
    : desc;

  // Never expose stamp preview images in Supervisor session
  document.getElementById('dl-stamp-img-preview').src = allowStamps ? NCSS_STAMP : '';
  document.getElementById('dl-sig-img-preview').src = allowStamps ? NCSS_SIGNATURE : '';
  document.getElementById('dl-ceo-img-preview').src = allowStamps ? NCSS_CEO_STAMP : '';
  document.getElementById('dl-acc-img-preview').src = allowStamps ? NCSS_ACCOUNTANT_STAMP : '';

  const attDesigBox = document.getElementById('dl-att-designations-box');
  const attDesigGrid = document.getElementById('dl-att-desig-grid');
  const pmCard = document.getElementById('dl-card-project-manager');
  const stampsGrid = document.getElementById('dl-official-stamps-grid');
  const blankOfficialBox = document.getElementById('dl-blank-official-box');
  const lockedNote = document.getElementById('dl-stamps-locked-note');
  const presetStampsBtn = document.getElementById('dl-preset-stamps-btn');
  const presetBlankOffBtn = document.getElementById('dl-preset-blank-official-btn');
  const presetFoPmBtn = document.getElementById('dl-preset-fopm-btn');
  const presetFoPmLbl = document.getElementById('dl-preset-fopm-label');

  if (attDesigBox) attDesigBox.classList.toggle('hidden', !isAttendance);
  if (pmCard) pmCard.classList.toggle('hidden', isSup);
  if (attDesigGrid) {
    attDesigGrid.className = isSup ? 'grid grid-cols-2 gap-3' : 'grid grid-cols-3 gap-2.5';
  }
  if (stampsGrid) stampsGrid.classList.toggle('hidden', !allowStamps);
  if (blankOfficialBox) blankOfficialBox.classList.toggle('hidden', isSup);
  // Hide stamp-locked note completely for Supervisor so no stamp option is shown at all
  if (lockedNote) lockedNote.classList.toggle('hidden', allowStamps || isSup);
  if (presetStampsBtn) presetStampsBtn.classList.toggle('hidden', isAttendance || isSup || !allowStamps);
  if (presetBlankOffBtn) presetBlankOffBtn.classList.toggle('hidden', isSup);
  if (presetFoPmBtn) presetFoPmBtn.classList.toggle('hidden', !isAttendance);
  if (presetFoPmLbl) {
    presetFoPmLbl.textContent = isSup ? 'Field Officer + Supervisor Only' : 'Field Officer + Project Mgr Only';
  }

  // Smart default pre-selections by role & document type
  document.getElementById('dl-opt-field-officer').checked = isAttendance;
  const supSignEl = document.getElementById('dl-opt-supervisor-sign');
  if (supSignEl) supSignEl.checked = isAttendance && isSup;
  document.getElementById('dl-opt-project-manager').checked = isAttendance && !isSup;
  document.getElementById('dl-opt-stamp').checked = allowStamps && !isAttendance;
  document.getElementById('dl-opt-ceo').checked = allowStamps && (t === 'invoice' || t === 'reqletter' || t === 'payment');
  document.getElementById('dl-opt-accountant').checked = allowStamps && (t === 'invoice' || t === 'payment');
  document.getElementById('dl-opt-sig').checked = allowStamps && (t === 'guarddoc');
  const bCeo = document.getElementById('dl-opt-blank-ceo');
  const bAcc = document.getElementById('dl-opt-blank-accountant');
  const bSig = document.getElementById('dl-opt-blank-sig');
  if (bCeo) bCeo.checked = false;
  if (bAcc) bAcc.checked = false;
  if (bSig) bSig.checked = false;
  const gsEl = document.getElementById('dl-opt-grayscale');
  if (gsEl) gsEl.checked = false;

  openModal('modal-download-stamp');
}

function describeMarkChoice(marksArg, sigLegacy) {
  const m = normalizeMarks(marksArg, sigLegacy);
  const parts = [];
  if (m.fieldOfficer) parts.push('Field Officer (Left)');
  if (m.supervisorSign) parts.push('Supervisor (Blank Line)');
  if (m.projectManager) parts.push('Project Manager (Right)');
  if (m.stamp) parts.push('Company Seal');
  if (m.ceo) parts.push('CEO Stamp');
  if (m.accountant) parts.push('Accountant Stamp');
  if (m.signature) parts.push('Auth. Signatory');
  if (m.blankCeo) parts.push('CEO (Blank Line)');
  if (m.blankAccountant) parts.push('Accountant (Blank Line)');
  if (m.blankSignature) parts.push('Auth. Signatory (Blank Line)');
  const base = parts.length ? 'WITH ' + parts.join(' + ') : 'Plain Copy (No Stamps/Signs)';
  return m.grayscale ? `${base} [Grayscale B&W]` : base;
}

function executeAttendanceBlankPreset() {
  const isSup = currentUser && currentUser.role === 'supervisor';
  executePresetDownload({
    stamp: false,
    ceo: false,
    accountant: false,
    signature: false,
    blankCeo: false,
    blankAccountant: false,
    blankSignature: false,
    fieldOfficer: true,
    supervisorSign: isSup,
    projectManager: !isSup
  });
}

function executePresetDownload(baseOpts) {
  const grayscale = Boolean(document.getElementById('dl-opt-grayscale')?.checked);
  executeDownloadWithOptions({ ...baseOpts, grayscale });
}

function executeSelectedDownloadOptions() {
  const ctx = pendingDownloadContext || {};
  const isSup = currentUser && currentUser.role === 'supervisor';
  const isAttendance = (ctx.type === 'attendance');
  const allowStamps = !isSup && (ctx.allowOfficialStamps !== false);
  executeDownloadWithOptions({
    stamp: allowStamps && Boolean(document.getElementById('dl-opt-stamp')?.checked),
    ceo: allowStamps && Boolean(document.getElementById('dl-opt-ceo')?.checked),
    accountant: allowStamps && Boolean(document.getElementById('dl-opt-accountant')?.checked),
    signature: allowStamps && Boolean(document.getElementById('dl-opt-sig')?.checked),
    blankCeo: !isSup && Boolean(document.getElementById('dl-opt-blank-ceo')?.checked),
    blankAccountant: !isSup && Boolean(document.getElementById('dl-opt-blank-accountant')?.checked),
    blankSignature: !isSup && Boolean(document.getElementById('dl-opt-blank-sig')?.checked),
    fieldOfficer: isAttendance && Boolean(document.getElementById('dl-opt-field-officer')?.checked),
    supervisorSign: isAttendance && Boolean(document.getElementById('dl-opt-supervisor-sign')?.checked),
    projectManager: !isSup && isAttendance && Boolean(document.getElementById('dl-opt-project-manager')?.checked),
    grayscale: Boolean(document.getElementById('dl-opt-grayscale')?.checked)
  });
}

// =========================================================================
// UNIVERSAL SINGLE-COPY PRINT + SINGLE-DOWNLOAD DEDUP ENGINE + JPG EXPORTER
// =========================================================================
let __ncssPrintInProgress = false;
let __ncssJpgInProgress = false;
let __ncssDownloadModalBusy = false;
const __ncssRecentDownloads = new Map();
const __ncssActiveExports = new Set();

// Guarantees any file download executes strictly ONCE per command (blocks duplicate clicks / double-fires)
function ncssTriggerSingleDownload(href, filename, isBlobUrl = false) {
  const cleanFile = String(filename || 'NCSS_Document');
  const now = Date.now();
  const lastTs = __ncssRecentDownloads.get(cleanFile) || 0;
  if (now - lastTs < 2500) {
    if (isBlobUrl && href) {
      try { URL.revokeObjectURL(href); } catch (_) {}
    }
    return false;
  }
  __ncssRecentDownloads.set(cleanFile, now);
  if (__ncssRecentDownloads.size > 40) {
    for (const [k, ts] of __ncssRecentDownloads.entries()) {
      if (now - ts > 10000) __ncssRecentDownloads.delete(k);
    }
  }
  const a = document.createElement('a');
  a.href = href;
  a.download = cleanFile;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  if (isBlobUrl && href) {
    setTimeout(() => { try { URL.revokeObjectURL(href); } catch (_) {} }, 4000);
  }
  return true;
}

function ncssDownloadBlobOnce(blob, filename) {
  const cleanFile = String(filename || 'NCSS_Document');
  const now = Date.now();
  if (now - (__ncssRecentDownloads.get(cleanFile) || 0) < 2500) {
    return false;
  }
  const url = URL.createObjectURL(blob);
  return ncssTriggerSingleDownload(url, cleanFile, true);
}

// Copies any live <canvas> (e.g. QR codes / charts) into <img> inside cloned print DOM
function ncssPreserveCanvasesInClone(sourceEl, cloneEl) {
  const srcCanvases = sourceEl.querySelectorAll('canvas');
  const dstCanvases = cloneEl.querySelectorAll('canvas');
  srcCanvases.forEach((sc, idx) => {
    const dc = dstCanvases[idx];
    if (!dc) return;
    try {
      const img = document.createElement('img');
      img.src = sc.toDataURL('image/png');
      img.className = dc.className;
      img.style.cssText = dc.style.cssText;
      img.width = sc.width;
      img.height = sc.height;
      dc.replaceWith(img);
    } catch (_) {}
  });
}

// Universal Single-Copy Print Engine:
// Clones ONLY the target document into #ncss-print-root (position: static) while hiding the rest of <body>
// via display:none so the browser prints strictly 1 clean copy — NEVER 10 repeated pages!
function ncssPrintElementOnce(sourceEl, opts = {}) {
  if (!sourceEl) return;
  if (__ncssPrintInProgress) {
    showToast('Print dialog is already opening — please wait.', 'info');
    return;
  }
  const root = document.getElementById('ncss-print-root');
  if (!root) return;

  __ncssPrintInProgress = true;
  const orientation = opts.orientation === 'landscape' ? 'landscape' : 'portrait';
  const margin = opts.margin || (orientation === 'landscape' ? '5mm' : '6mm');
  const prevTitle = document.title;
  if (opts.docTitle) {
    document.title = String(opts.docTitle).replace(/[\\/:*?"<>|]+/g, '_');
  }

  // Enforce exact @page orientation & margin
  let dynStyle = document.getElementById('ncss-dynamic-page-size');
  if (!dynStyle) {
    dynStyle = document.createElement('style');
    dynStyle.id = 'ncss-dynamic-page-size';
    document.head.appendChild(dynStyle);
  }
  dynStyle.textContent = `@media print { @page { size: A4 ${orientation}; margin: ${margin}; } }`;

  // Prepare clean isolated clone
  const clone = sourceEl.cloneNode(true);
  clone.removeAttribute('id');
  clone.querySelectorAll('.no-print').forEach(el => el.remove());
  clone.querySelectorAll('.overflow-x-auto, .overflow-y-auto, .overflow-hidden').forEach(el => {
    el.style.overflow = 'visible';
    el.style.maxHeight = 'none';
  });
  ncssPreserveCanvasesInClone(sourceEl, clone);
  if (opts.grayscale) clone.classList.add('ncss-grayscale-mode');

  // Render off-screen briefly to measure true natural width/height for exact A4 auto-fit
  root.innerHTML = '';
  root.style.display = 'block';
  root.style.position = 'fixed';
  root.style.left = '-99999px';
  root.style.top = '0';
  root.style.visibility = 'hidden';
  root.style.pointerEvents = 'none';

  if (opts.singlePageA4) {
    const isLand = orientation === 'landscape';
    const targetW = isLand ? 1050 : 736;
    const targetH = isLand ? 714 : 1022;
    const measureW = Math.max(targetW, opts.naturalMinW || targetW);

    const frame = document.createElement('div');
    frame.className = 'ncss-print-single-frame';
    clone.style.boxSizing = 'border-box';
    clone.style.width = `${measureW}px`;
    clone.style.maxWidth = 'none';
    clone.style.overflow = 'visible';
    clone.style.margin = '0px';
    clone.style.borderRadius = '0';
    clone.style.boxShadow = 'none';
    clone.style.transform = '';
    frame.appendChild(clone);
    root.appendChild(frame);

    // Measure FULL outer border-box dimensions (offsetWidth/offsetHeight + getBoundingClientRect include borders!)
    const rect1 = clone.getBoundingClientRect();
    const naturalW = Math.max(measureW, clone.offsetWidth || 0, Math.ceil(rect1.width || 0), (clone.scrollWidth || 0) + 6);
    clone.style.width = `${naturalW}px`;
    const rect2 = clone.getBoundingClientRect();
    const naturalH = Math.max(clone.offsetHeight || 0, Math.ceil(rect2.height || 0), (clone.scrollHeight || 0) + 8);

    const scaleX = (targetW - 4) / naturalW;
    const scaleY = naturalH > 0 ? ((targetH - 12) / naturalH) : 1;
    const scale = Math.max(0.45, Math.min(1, scaleX, scaleY));

    clone.style.transformOrigin = 'top left';
    clone.style.transform = scale < 0.999 ? `scale(${scale.toFixed(4)})` : '';
    frame.style.width = `${Math.ceil(naturalW * scale) + 4}px`;
    frame.style.height = `${Math.min(targetH, Math.ceil(naturalH * scale) + 12)}px`;
  } else if (opts.multiPageReqLetter) {
    const PRINT_W = 736;
    const MAX_A4_H = 1036;
    clone.style.width = `${PRINT_W}px`;
    clone.style.maxWidth = `${PRINT_W}px`;
    clone.style.margin = '0 auto';
    clone.style.padding = '0';
    clone.style.boxShadow = 'none';
    clone.style.border = 'none';
    root.appendChild(clone);

    const pages = Array.from(clone.querySelectorAll('.req-page-break'));
    pages.forEach(pg => {
      const inner = pg.querySelector('.req-page-inner') || pg.firstElementChild;
      pg.style.width = `${PRINT_W}px`;
      pg.style.maxWidth = `${PRINT_W}px`;
      pg.style.margin = '0';
      pg.style.padding = '0';
      pg.style.overflow = 'visible';
      if (inner) {
        inner.style.boxSizing = 'border-box';
        inner.style.width = `${PRINT_W}px`;
        inner.style.maxWidth = `${PRINT_W}px`;
        inner.style.transform = '';
        inner.style.transformOrigin = 'top left';
        inner.style.borderRadius = '0';
        inner.style.boxShadow = 'none';
        const r = inner.getBoundingClientRect();
        const naturalH = Math.max(inner.offsetHeight || 0, Math.ceil(r.height || 0), (inner.scrollHeight || 0) + 8);
        if (naturalH > MAX_A4_H) {
          const ratio = Math.max(0.65, Math.min(0.99, (MAX_A4_H - 12) / naturalH));
          inner.style.width = `${Math.round(PRINT_W / ratio)}px`;
          inner.style.maxWidth = `${Math.round(PRINT_W / ratio)}px`;
          inner.style.transform = `scale(${ratio.toFixed(4)})`;
          pg.style.height = `${Math.min(MAX_A4_H, Math.ceil(naturalH * ratio) + 10)}px`;
        } else {
          pg.style.height = 'auto';
        }
      }
    });
  } else {
    clone.style.width = '100%';
    clone.style.maxWidth = 'none';
    clone.style.margin = '0';
    clone.style.padding = opts.padding || '0px';
    clone.style.boxShadow = 'none';
    clone.style.borderRadius = '0';
    root.appendChild(clone);
  }

  // Clear temporary off-screen inline styles so @media print CSS controls #ncss-print-root cleanly
  root.removeAttribute('style');

  document.documentElement.classList.add('ncss-printing-active');
  document.body.classList.add('ncss-printing-active');

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    window.removeEventListener('afterprint', cleanup);
    window.removeEventListener('focus', onFocusCleanup);
    document.documentElement.classList.remove('ncss-printing-active');
    document.body.classList.remove('ncss-printing-active');
    root.innerHTML = '';
    root.removeAttribute('style');
    const st = document.getElementById('ncss-dynamic-page-size');
    if (st) st.remove();
    document.title = prevTitle;
    if (typeof opts.afterResetCb === 'function') {
      try { opts.afterResetCb(); } catch (_) {}
    }
    setTimeout(() => { __ncssPrintInProgress = false; }, 500);
  };
  const onFocusCleanup = () => {
    setTimeout(cleanup, 300);
  };

  window.addEventListener('afterprint', cleanup, { once: true });

  setTimeout(() => {
    try {
      window.print();
    } finally {
      window.addEventListener('focus', onFocusCleanup, { once: true });
      setTimeout(() => {
        if (!window.matchMedia || !window.matchMedia('print').matches) {
          cleanup();
        }
      }, 1500);
    }
  }, 110);
}

async function downloadElementAsJPG(targetEl, fileBaseName, opts = {}) {
  if (!targetEl) { showToast('Nothing to capture for JPG.', 'error'); return; }
  if (!(await ncssEnsureHtml2Canvas())) {
    showToast('JPG generator (html2canvas) failed to load. Check internet connection.', 'error');
    return;
  }
  if (__ncssJpgInProgress && !opts._batchPass) {
    showToast('JPG download is already in progress — please wait.', 'info');
    return;
  }
  if (!opts._batchPass) __ncssJpgInProgress = true;
  showToast('Generating high-resolution JPG image...', 'info');
  const prevStyle = targetEl.getAttribute('style') || '';
  const cleanName = String(fileBaseName || 'NCSS_Document').replace(/[^a-zA-Z0-9_-]/g, '_');

  try {
    if (opts.expandWidth) {
      targetEl.style.width = `${Math.max(targetEl.scrollWidth + 24, opts.minWidth || 980)}px`;
      targetEl.style.maxWidth = 'none';
    }
    await new Promise(r => setTimeout(r, 90));

    const canvas = await html2canvas(targetEl, {
      scale: opts.scale || 2,
      backgroundColor: '#ffffff',
      useCORS: true,
      allowTaint: true,
      logging: false,
      scrollX: 0,
      scrollY: -window.scrollY,
      windowWidth: Math.max(targetEl.scrollWidth + 40, document.documentElement.clientWidth)
    });

    if (opts.grayscale) {
      try {
        const c2d = canvas.getContext('2d');
        const imgData = c2d.getImageData(0, 0, canvas.width, canvas.height);
        const d = imgData.data;
        for (let p = 0; p < d.length; p += 4) {
          const lum = Math.round(0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2]);
          d[p] = d[p + 1] = d[p + 2] = lum;
        }
        c2d.putImageData(imgData, 0, 0);
      } catch (gsErr) { console.warn('Canvas grayscale fallback:', gsErr); }
    }

    const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
    const outFilename = `${cleanName}${opts.grayscale ? '_Grayscale' : ''}.jpg`;
    if (ncssTriggerSingleDownload(dataUrl, outFilename, false)) {
      showToast(`${outFilename} downloaded!`, 'success');
    }
  } catch (err) {
    console.error('JPG export error:', err);
    showToast('Could not generate JPG image. Try PDF Print instead.', 'error');
  } finally {
    if (prevStyle) targetEl.setAttribute('style', prevStyle);
    else targetEl.removeAttribute('style');
    if (!opts._batchPass) {
      setTimeout(() => { __ncssJpgInProgress = false; }, 800);
    }
  }
}

async function downloadAttendanceModalJPG() {
  const el = document.getElementById('attendance-a4-sheet') || document.querySelector('#attendance-print-area > div') || document.getElementById('attendance-print-area');
  const sheet = state.sheets.find(s => s.siteId === selectedSiteId && s.month === selectedMonth);
  const site = state.sites.find(s => s.id === (sheet?.siteId || selectedSiteId));
  const fname = `NCSS_Attendance_${site?.name || 'Site'}_${sheet?.month || ymString(getTodayDate())}`;
  await downloadElementAsJPG(el, fname, { expandWidth: true, minWidth: 1120, grayscale: Boolean(lastAttendanceModalMarks?.grayscale) });
}

async function downloadPaymentModalJPG() {
  const el = document.querySelector('#payment-print-area > div') || document.getElementById('payment-print-area');
  const fname = (typeof getActivePaymentPrintFilename === 'function')
    ? getActivePaymentPrintFilename()
    : `NCSS_PaymentSheet_${paySelectedMonth}`;
  const isLand = (typeof payPrintModalState !== 'undefined' && payPrintModalState?.orientation === 'landscape');
  await downloadElementAsJPG(el, fname, { expandWidth: true, minWidth: isLand ? 1140 : 800, grayscale: Boolean(lastPaymentModalMarks?.grayscale) });
}

async function downloadReqLetterAsJPG(grayscale = false) {
  if (__ncssJpgInProgress) {
    showToast('JPG download is already in progress — please wait.', 'info');
    return;
  }
  const area = document.getElementById('req-letter-print-area');
  if (!area) return;
  __ncssJpgInProgress = true;
  try {
    const pages = Array.from(area.querySelectorAll('.req-page-break'));
    const base = `NCSS_RequestLetter_${activeReqLetterDraft?.companyName || 'Client'}_${activeReqLetterDraft?.refNo || ''}`;
    if (pages.length > 1) {
      for (let idx = 0; idx < pages.length; idx++) {
        const target = pages[idx].querySelector('.req-page-inner') || pages[idx];
        await downloadElementAsJPG(target, `${base}_Page_${idx + 1}`, { scale: 2, expandWidth: true, minWidth: 820, grayscale, _batchPass: true });
        await new Promise(r => setTimeout(r, 250));
      }
    } else {
      const target = (pages[0] && pages[0].querySelector('.req-page-inner')) || pages[0] || area;
      await downloadElementAsJPG(target, base, { scale: 2, expandWidth: true, minWidth: 820, grayscale, _batchPass: true });
    }
  } finally {
    setTimeout(() => { __ncssJpgInProgress = false; }, 800);
  }
}

function triggerReqLetterFitToA4Print(afterResetCb = null) {
  const area = document.getElementById('req-letter-print-area');
  if (!area) return;
  const pages = Array.from(area.querySelectorAll('.req-page-break'));
  if (!pages.length) return;
  const docTitle = `NCSS_RequestLetter_${activeReqLetterDraft?.companyName || 'Client'}_${activeReqLetterDraft?.refNo || ''}`;
  ncssPrintElementOnce(area, {
    orientation: 'portrait',
    margin: '6mm',
    multiPageReqLetter: true,
    docTitle,
    afterResetCb
  });
}

// 1-CLICK DIRECT PRINT: ATTENDANCE (Supervisor only gets Field Officer / Supervisor blank lines — never stamps)
function directPrintAttendance(sheetId) {
  const sheet = state.sheets.find(s => s.id === sheetId);
  if (!sheet) return;
  const isSup = currentUser && currentUser.role === 'supervisor';
  const allowStamps = !isSup && (currentUser.role === 'admin' || Boolean(sheet.adminApproved));
  openDownloadOptionsModal(
    'Print Attendance Sheet (1-Page A4)',
    isSup
      ? 'Choose <strong>Field Officer (Left)</strong> and/or <strong>Supervisor (Right)</strong> blank signature line(s) before printing.'
      : 'Choose whether to add <strong>Field Officer (Left Side)</strong>, <strong>Supervisor</strong>, <strong>Project Manager (Right Side)</strong>, or official <strong>N.C.S.S. Stamps</strong> before printing.',
    { type: 'attendance', sheetId, format: 'print', allowOfficialStamps: allowStamps }
  );
}

// 1-CLICK DIRECT PRINT: INVOICE (FROM EDITOR OR FROM INVOICES TABLE)
function directPrintCurrentInvoice() {
  const btn = document.getElementById('editor-print-btn');
  if (btn && btn.disabled) {
    showToast('Admin must approve this invoice before Direct Print.', 'error');
    return;
  }
  refreshInvoicePreview(null, null, { stamp: true, ceo: true, accountant: false, signature: false });
  setTimeout(() => {
    triggerSinglePageA4InvoicePrint(() => refreshInvoicePreview());
  }, 120);
}

function directPrintInvoiceById(invId) {
  const inv = state.invoices.find(i => i.id === invId);
  if (!inv) return;
  if (!inv.approved) {
    showToast('Please approve this invoice before Direct Print.', 'error');
    return;
  }
  openInvoiceEditorById(invId);
  setTimeout(() => {
    directPrintCurrentInvoice();
  }, 180);
}

// =========================================================================
// BILINGUAL (HINGLISH + ENGLISH) ADMIN UNLOCK CONFIRMATION FLOW
// =========================================================================
function handleLockedAttendanceClick(sheetId) {
  const sheet = state.sheets.find(s => s.id === sheetId);
  if (sheet && sheet.adminApproved && currentUser && currentUser.role === 'admin') {
    requestAdminUnlock('attendance', sheetId);
  } else {
    notifyLockedCell();
  }
}

function requestAdminUnlock(type, id) {
  if (!currentUser || currentUser.role !== 'admin') {
    showToast('Only Admin can unlock an approved sheet!', 'error');
    return;
  }
  pendingUnlockTarget = { type, id };
  const labels = {
    attendance:  { en: 'Attendance Sheet',         hi: 'Attendance Sheet' },
    invoice:     { en: 'Invoice / Bill',           hi: 'Invoice / Bill' },
    payment:     { en: 'Payment Sheet',            hi: 'Payment Sheet' },
    payment_all: { en: 'All Site Payment Sheets',  hi: 'Sabhi Sites ki Payment Sheets' },
    ecr:         { en: 'EPF ECR Sheet',            hi: 'EPF ECR Sheet' },
    esic:        { en: 'ESIC Return Sheet',        hi: 'ESIC Return Sheet' }
  }[type] || { en: 'Record', hi: 'Record' };

  let detailTag = '';
  if (type === 'attendance') {
    const sh = state.sheets.find(s => s.id === id);
    const st = state.sites.find(s => s.id === sh?.siteId);
    if (sh) detailTag = ` (${st?.name || 'Site'} — ${formatMonthLabel(sh.month)})`;
  } else if (type === 'invoice') {
    const inv = state.invoices.find(i => i.id === id);
    if (inv) detailTag = ` (${inv.billNo || formatMonthLabel(inv.month)})`;
  } else if (type === 'payment') {
    const ps = state.paymentSheets.find(x => x.id === id);
    const st = state.sites.find(s => s.id === ps?.siteId);
    if (ps) detailTag = ` (${st?.name || 'Site'} — ${formatMonthLabel(ps.month)})`;
  } else if (type === 'payment_all') {
    const cnt = (state.paymentSheets || []).filter(x => x.month === id && x.adminApproved).length;
    detailTag = ` (${formatMonthLabel(id)} — ${cnt} Site${cnt === 1 ? '' : 's'})`;
  } else if (type === 'ecr') {
    const es = (state.ecrSheets || []).find(x => x.id === id);
    if (es) detailTag = ` (${formatMonthLabel(es.month)})`;
  } else if (type === 'esic') {
    const es = (state.esicSheets || []).find(x => x.id === id);
    if (es) detailTag = ` (${formatMonthLabel(es.month)})`;
  }

  document.getElementById('unlock-modal-title').textContent = `Unlock Approved ${labels.en}?`;
  document.getElementById('unlock-modal-hinglish').textContent =
    `Yeh ${labels.hi}${detailTag} Admin dwara approve aur lock ki ja chuki hai. Kya aap sach mein ise unlock karke dobara edit karna chahte hain?`;
  document.getElementById('unlock-modal-english').textContent =
    `This ${labels.en}${detailTag} is already approved and locked. Do you really want to unlock it and allow editing again?`;

  openModal('modal-admin-unlock');
}

function confirmAdminUnlockAction() {
  if (!pendingUnlockTarget || currentUser.role !== 'admin') {
    closeModal('modal-admin-unlock');
    return;
  }
  const { type, id } = pendingUnlockTarget;
  pendingUnlockTarget = null;
  closeModal('modal-admin-unlock');

  if (type === 'attendance') {
    const sh = state.sheets.find(s => s.id === id);
    if (!sh) return;
    sh.adminApproved = false;
    sh.adminApprovedBy = null;
    sh.lastEditedBy = currentUser.name;
    sh.lastEditedRole = currentUser.role;
    sh.lastEditedAt = formatChangeTimestamp(new Date());
    sh.lastEditedAction = 'Unlocked approved attendance for re-editing';
    const sName = state.sites.find(s => s.id === sh.siteId)?.name || 'Site';
    recordPortalChange('Attendance', `Unlocked ${formatMonthLabel(sh.month)} attendance (${sName}) for editing`);
    saveState();
    renderMain();
    showToast('Attendance unlocked! Ab aap dobara edit kar sakte hain.', 'success');
  } else if (type === 'invoice') {
    const inv = state.invoices.find(i => i.id === id);
    if (!inv) return;
    inv.approved = false;
    inv.approvedBy = null;
    recordPortalChange('Invoices', `Unlocked approved bill ${inv.billNo} for re-editing`);
    saveState();
    refreshInvoicePreview(false, null);
    renderMain();
    showToast(`Bill ${inv.billNo} unlocked! Ab aap dobara edit karke Save & Approve kar sakte hain.`, 'success');
  } else if (type === 'payment') {
    const ps = state.paymentSheets.find(x => x.id === id);
    if (!ps) return;
    ps.adminApproved = false;
    ps.adminApprovedBy = null;
    ps.lockedAt = '';
    const sName = state.sites.find(s => s.id === ps.siteId)?.name || 'Site';
    recordPortalChange('Payment Sheet', `Unlocked ${formatMonthLabel(ps.month)} payment sheet (${sName}) for editing`);
    saveState();
    renderMain();
    showToast('Payment Sheet unlocked! Ab aap dobara edit kar sakte hain.', 'success');
  } else if (type === 'payment_all') {
    const targets = (state.paymentSheets || []).filter(x => x.month === id && x.adminApproved);
    if (!targets.length) return;
    targets.forEach(ps => {
      ps.adminApproved = false;
      ps.adminApprovedBy = null;
      ps.lockedAt = '';
    });
    recordPortalChange('Payment Sheet', `Unlocked ALL ${targets.length} site payment sheets for ${formatMonthLabel(id)}`);
    saveState();
    renderMain();
    showToast(`All ${targets.length} Payment Sheets for ${formatMonthLabel(id)} unlocked! Ab aap edit kar sakte hain.`, 'success');
  } else if (type === 'ecr') {
    const es = (state.ecrSheets || []).find(x => x.id === id);
    if (!es) return;
    es.locked = false;
    es.lockedBy = null;
    es.lockedAt = '';
    recordPortalChange('EPF ECR', `Unlocked ${formatMonthLabel(es.month)} EPF ECR for editing`);
    saveState();
    renderMain();
    showToast(`EPF ECR (${formatMonthLabel(es.month)}) unlocked! Edit karke dobara Lock & Sync kar sakte hain.`, 'success');
  } else if (type === 'esic') {
    const es = (state.esicSheets || []).find(x => x.id === id);
    if (!es) return;
    es.locked = false;
    es.lockedBy = null;
    es.lockedAt = '';
    recordPortalChange('ESIC Excel', `Unlocked ${formatMonthLabel(es.month)} ESIC Return for editing`);
    saveState();
    renderMain();
    showToast(`ESIC Return (${formatMonthLabel(es.month)}) unlocked! Edit karke dobara Lock & Sync kar sakte hain.`, 'success');
  }
}

function requestAttendanceDownload(sheetId, format) {
  const sheet = state.sheets.find(s => s.id === sheetId);
  if (!sheet) return;
  const titles = { pdf: 'Download Attendance PDF', jpg: 'Download Attendance JPG Image', excel: 'Download Attendance Excel', print: 'Print Attendance Sheet' };
  const isSup = currentUser && currentUser.role === 'supervisor';
  const allowStamps = !isSup && (currentUser.role === 'admin' || Boolean(sheet.adminApproved));
  openDownloadOptionsModal(
    titles[format] || 'Download Attendance',
    isSup
      ? 'Select <strong>Field Officer (Left)</strong> and/or <strong>Supervisor (Right)</strong> blank signature line(s) for signing.'
      : 'Select <strong>Field Officer (Left Side)</strong>, <strong>Supervisor</strong>, <strong>Project Manager (Right Side)</strong> (blank space to sign), or any official <strong>N.C.S.S. Stamp / Signatory</strong>.',
    { type: 'attendance', sheetId, format, allowOfficialStamps: allowStamps }
  );
}

function requestInvoiceDownload(format = 'pdf') {
  const btn = document.getElementById('editor-print-btn');
  if (btn.disabled) {
    showToast('Admin / Authorized Signatory must approve this invoice before downloading PDF or JPG.', 'error');
    return;
  }
  openDownloadOptionsModal(
    format === 'jpg' ? 'Download Approved Invoice (JPG Image)' : 'Download Approved Invoice (1-Page A4 PDF)',
    'Choose which official stamps to include: <strong>Company Seal</strong>, <strong>CEO Stamp</strong>, <strong>Accountant Stamp</strong>, or <strong>Authorized Signatory</strong>.',
    { type: 'invoice', format }
  );
}

function executeDownloadWithOptions(marksOrStamp, legacySig) {
  if (__ncssDownloadModalBusy) return;
  const ctx = pendingDownloadContext;
  if (!ctx) return;
  __ncssDownloadModalBusy = true;
  setTimeout(() => { __ncssDownloadModalBusy = false; }, 900);
  const m = normalizeMarks(marksOrStamp, legacySig);
  closeModal('modal-download-stamp');
  pendingDownloadContext = null;

  if (ctx.type === 'invoice') {
    refreshInvoicePreview(null, null, m);
    if (ctx.format === 'jpg') {
      setTimeout(async () => {
        const sheetEl = document.getElementById('invoice-a4-sheet') || document.getElementById('invoice-print-area');
        const billNo = document.getElementById('inv-ed-billno')?.value || 'Invoice';
        await downloadElementAsJPG(sheetEl, `NCSS_Invoice_${billNo}`, { scale: 2.2, grayscale: m.grayscale });
        refreshInvoicePreview();
      }, 150);
    } else {
      setTimeout(() => {
        triggerSinglePageA4InvoicePrint(() => refreshInvoicePreview());
      }, 150);
    }
  } else if (ctx.type === 'attendance') {
    if (ctx.format === 'pdf') {
      openAttendancePDFModal(ctx.sheetId, m);
    } else if (ctx.format === 'print') {
      openAttendancePDFModal(ctx.sheetId, m, false, false, true);
    } else if (ctx.format === 'jpg') {
      openAttendancePDFModal(ctx.sheetId, m, false, true);
    } else {
      exportFormattedAttendanceExcel(ctx.sheetId, m);
    }
  } else if (ctx.type === 'payment') {
    const layoutOpts = ctx.layoutOpts || null;
    if (ctx.format === 'pdf') {
      openPaymentPDFModal(ctx.siteId, ctx.month, m, false, false, layoutOpts);
    } else if (ctx.format === 'jpg') {
      openPaymentPDFModal(ctx.siteId, ctx.month, m, false, true, layoutOpts);
    } else {
      exportPaymentSheetExcel(ctx.siteId, ctx.month, m, false, layoutOpts);
    }
  } else if (ctx.type === 'guarddoc') {
    renderGuardDocPreview(m);
    const gdEl = document.getElementById('guard-doc-print-area');
    if (gdEl) gdEl.classList.toggle('ncss-grayscale-mode', m.grayscale);
    if (ctx.format === 'jpg') {
      setTimeout(async () => {
        const p = getPersonnelByPK(activeGuardDocPk);
        await downloadElementAsJPG(gdEl, `NCSS_${activeGuardDocType}_${p?.name || 'Guard'}`, { scale: 2, grayscale: m.grayscale });
        if (gdEl) gdEl.classList.remove('ncss-grayscale-mode');
        renderGuardDocPreview();
      }, 150);
    } else {
      setTimeout(() => {
        const p = getPersonnelByPK(activeGuardDocPk);
        ncssPrintElementOnce(gdEl, {
          orientation: 'portrait',
          margin: '6mm',
          grayscale: m.grayscale,
          docTitle: `NCSS_${activeGuardDocType}_${p?.name || 'Guard'}`,
          afterResetCb: () => {
            if (gdEl) gdEl.classList.remove('ncss-grayscale-mode');
            renderGuardDocPreview();
          }
        });
      }, 120);
    }
  } else if (ctx.type === 'reqletter') {
    renderReqLetterPreview(m);
    const rlEl = document.getElementById('req-letter-print-area');
    if (rlEl) rlEl.classList.toggle('ncss-grayscale-mode', m.grayscale);
    if (ctx.format === 'jpg') {
      setTimeout(async () => {
        await downloadReqLetterAsJPG(m.grayscale);
        if (rlEl) rlEl.classList.remove('ncss-grayscale-mode');
        renderReqLetterPreview();
      }, 160);
    } else {
      setTimeout(() => {
        triggerReqLetterFitToA4Print(() => {
          if (rlEl) rlEl.classList.remove('ncss-grayscale-mode');
          renderReqLetterPreview();
        });
      }, 100);
    }
  }
}

async function exportFormattedAttendanceExcel(sheetId, marksArg = false, legacySig = false) {
  if (__ncssActiveExports.has('att_excel')) { showToast('Export already running — please wait.', 'info'); return; }
  __ncssActiveExports.add('att_excel');
  setTimeout(() => __ncssActiveExports.delete('att_excel'), 3000);
  const m = normalizeMarks(marksArg, legacySig);
  if (!(await ncssEnsureExcelJS())) {
    showToast('ExcelJS library failed to load. Check internet connection.', 'error');
    return;
  }
  const sheet = state.sheets.find(s => s.id === sheetId);
  const site = state.sites.find(s => s.id === sheet.siteId);
  const period = getSiteAttendanceSlots(site, sheet.month);
  const totalDays = period.totalDays;
  const brk = computeRankBreakdown(sheet);
  const sorted = sheet.guards.map(resolveGuard).sort((a, b) => ((a.rank || 'S/G') === 'S/S' ? 0 : 1) - ((b.rank || 'S/G') === 'S/S' ? 0 : 1));

  const wb = new ExcelJS.Workbook();
  wb.creator = 'N.C.S.S. Operations Portal';
  const ws = wb.addWorksheet('Monthly Attendance', {
    pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 1 }
  });

  // No Shift column on Attendance Sheet: Sr, ID, Name, Rank + Days + P, 2P, A, L, Total Duties
  const totalCols = 4 + totalDays + 5;

  ws.mergeCells(1, 1, 1, totalCols);
  ws.mergeCells(2, 1, 2, totalCols);
  ws.mergeCells(3, 1, 3, totalCols);
  ws.mergeCells(4, 1, 4, totalCols);

  ws.getRow(1).height = 28;
  ws.getRow(2).height = 18;
  ws.getRow(3).height = 18;
  ws.getRow(4).height = 24;

  const isGray = Boolean(m.grayscale);
  const c1 = ws.getCell('A1');
  c1.value = 'NAVJAWAN COMMANDO SECURITY SERVICES PVT. LTD. (OPC)';
  c1.font = { name: 'Calibri', size: 16, bold: true, color: { argb: isGray ? 'FF000000' : 'FFF5B82E' } };
  c1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: isGray ? 'FFFFFFFF' : 'FF0B1120' } };
  c1.alignment = { vertical: 'middle', horizontal: 'center' };

  const c2 = ws.getCell('A2');
  c2.value = 'COMMAND OFFICE: KALIKA MARKET, NEAR PETROL PUMP, RATTUBIGHA CHOWK, DALMIANAGAR, ROHTAS (BIHAR) - 821305';
  c2.font = { name: 'Calibri', size: 9, color: { argb: isGray ? 'FF334155' : 'FFE2E8F0' } };
  c2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: isGray ? 'FFFFFFFF' : 'FF0B1120' } };
  c2.alignment = { vertical: 'middle', horizontal: 'center' };

  const c3 = ws.getCell('A3');
  c3.value = 'CIN: U93000BR2014OPC022665  |  UNDER PSARA BIH/10/7(2)2005  |  ISO 45001:2018  |  E-mail: ncss.rkgroupdlm@gmail.com';
  c3.font = { name: 'Calibri', size: 9, bold: true, color: { argb: isGray ? 'FF475569' : 'FFCBD5E1' } };
  c3.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: isGray ? 'FFFFFFFF' : 'FF0B1120' } };
  c3.alignment = { vertical: 'middle', horizontal: 'center' };
  if (isGray) {
    for (let colI = 1; colI <= totalCols; colI++) {
      ws.getCell(1, colI).border = { top: { style: 'medium', color: { argb: 'FF1E293B' } } };
      ws.getCell(3, colI).border = { bottom: { style: 'thin', color: { argb: 'FF475569' } } };
    }
  }

  const c4 = ws.getCell('A4');
  c4.value = `MONTHLY ATTENDANCE SHEET  —  SITE: ${site.name.toUpperCase()} (${site.city.toUpperCase()})  |  ${formatMonthLabel(sheet.month).toUpperCase()} (${period.periodLabel.toUpperCase()})${site.gstin ? '  |  GSTIN: ' + site.gstin : ''}`;
  c4.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF0F172A' } };
  c4.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: isGray ? 'FFF1F5F9' : 'FFFEF3C7' } };
  c4.alignment = { vertical: 'middle', horizontal: 'center' };
  if (isGray) {
    for (let colI = 1; colI <= totalCols; colI++) {
      ws.getCell(4, colI).border = { top: { style: 'thin', color: { argb: 'FF334155' } }, bottom: { style: 'medium', color: { argb: 'FF1E293B' } } };
    }
  }

  // Embed Official N.C.S.S. Logo (Top Left)
  try {
    const ncssImgId = wb.addImage({ base64: NCSS_LOGO, extension: 'png' });
    ws.addImage(ncssImgId, { tl: { col: 0.15, row: 0.15 }, ext: { width: 62, height: 55 } });
  } catch (err) { console.warn('NCSS Logo embed warning:', err); }

  // Embed Client Site Logo (Top Right) if available
  if (site.logo && (site.logo.startsWith('data:image/png') || site.logo.startsWith('data:image/jpeg'))) {
    try {
      const ext = site.logo.startsWith('data:image/jpeg') ? 'jpeg' : 'png';
      const siteImgId = wb.addImage({ base64: site.logo, extension: ext });
      ws.addImage(siteImgId, { tl: { col: totalCols - 4.2, row: 0.15 }, ext: { width: 92, height: 52 } });
    } catch (err) { console.warn('Site Logo embed warning:', err); }
  }

  ws.getRow(5).height = 8;

  // Table Header Row (Row 6 — NO Shift column, ordered by Site Attendance Cycle)
  const headerVals = ['Sr.', 'Staff ID', 'Personnel Name', 'Rank'];
  period.slots.forEach(sl => headerVals.push(period.isCustom ? `${sl.day}
${sl.monthShort}` : sl.day));
  headerVals.push('P', '2P', 'A', 'L', 'Total Duties');

  const headerRow = ws.getRow(6);
  headerRow.height = period.isCustom ? 30 : 24;
  headerVals.forEach((val, idx) => {
    const cell = headerRow.getCell(idx + 1);
    cell.value = val;
    const isPrevSlotCol = period.isCustom && idx >= 4 && idx < 4 + totalDays && period.slots[idx - 4]?.isPrevMonth;
    cell.font = { name: 'Calibri', size: period.isCustom && idx >= 4 && idx < 4 + totalDays ? 8.5 : 10, bold: true, color: { argb: isGray ? 'FF0F172A' : 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: isGray ? (isPrevSlotCol ? 'FFCBD5E1' : 'FFE2E8F0') : (isPrevSlotCol ? 'FF312E81' : 'FF1E293B') } };
    cell.alignment = { vertical: 'middle', horizontal: idx === 2 ? 'left' : 'center', wrapText: true };
    cell.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'medium' }, right: { style: 'thin' } };
  });

  const colorMap = isGray ? {
    'P':  { bg: 'FFFFFFFF', fg: 'FF0F172A' },
    '2P': { bg: 'FFE2E8F0', fg: 'FF0F172A' },
    'A':  { bg: 'FFF1F5F9', fg: 'FF334155' },
    'L':  { bg: 'FFF8FAFC', fg: 'FF475569' },
    'LS': { bg: 'FFE2E8F0', fg: 'FF475569' }
  } : {
    'P':  { bg: 'FFD1FAE5', fg: 'FF065F46' },
    '2P': { bg: 'FFFEF3C7', fg: 'FF92400E' },
    'A':  { bg: 'FFFEE2E2', fg: 'FF991B1B' },
    'L':  { bg: 'FFDBEAFE', fg: 'FF1E40AF' },
    'LS': { bg: 'FFE2E8F0', fg: 'FF475569' }
  };

  sorted.forEach((g, rIdx) => {
    const rowNum = 7 + rIdx;
    const row = ws.getRow(rowNum);
    row.height = 20;
    const stats = computeGuardRow(g);
    const rank = g.rank || 'S/G';

    const vals = [rIdx + 1, g.code, g.name, rank];
    period.slots.forEach(sl => vals.push(g.days[sl.day] || ''));
    vals.push(stats.P, stats.OT, stats.A, stats.L, stats.totalDuties);

    vals.forEach((v, cIdx) => {
      const cell = row.getCell(cIdx + 1);
      cell.value = v;
      cell.font = { name: 'Calibri', size: 10, bold: (cIdx === 2 || cIdx === 3 || cIdx === vals.length - 1), color: { argb: 'FF0F172A' } };
      cell.alignment = { vertical: 'middle', horizontal: cIdx === 2 ? 'left' : 'center' };
      cell.border = { top: { style: 'thin', color: { argb: isGray ? 'FF94A3B8' : 'FFCBD5E1' } }, left: { style: 'thin', color: { argb: isGray ? 'FF94A3B8' : 'FFCBD5E1' } }, bottom: { style: 'thin', color: { argb: isGray ? 'FF94A3B8' : 'FFCBD5E1' } }, right: { style: 'thin', color: { argb: isGray ? 'FF94A3B8' : 'FFCBD5E1' } } };

      if (cIdx === 3) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: isGray ? (rank === 'S/S' ? 'FFE2E8F0' : 'FFF8FAFC') : (rank === 'S/S' ? 'FFF3E8FF' : 'FFE0F2FE') } };
        cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: isGray ? 'FF0F172A' : (rank === 'S/S' ? 'FF6B21A8' : 'FF075985') } };
      } else if (cIdx >= 4 && cIdx < 4 + totalDays && colorMap[v]) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colorMap[v].bg } };
        cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: colorMap[v].fg } };
      } else if (cIdx === vals.length - 1) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
      }
    });
  });

  const sumRowNum = 7 + sorted.length;
  const sumRow = ws.getRow(sumRowNum);
  sumRow.height = 24;
  ws.mergeCells(sumRowNum, 1, sumRowNum, 4 + totalDays);
  const sumLabel = sumRow.getCell(1);
  sumLabel.value = `TOTAL DEPLOYMENT: ${brk.ssPersons} S/S (${brk.ssDays} Work Days)  +  ${brk.sgPersons} S/G (${brk.sgDays} Work Days)  =  ${brk.totalPersons} PERSONNEL`;
  sumLabel.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };
  sumLabel.alignment = { vertical: 'middle', horizontal: 'right' };

  const sumTail = [brk.P, brk.OT, brk.A, brk.L, brk.totalDuties];
  for (let c = 1; c <= totalCols; c++) {
    const cell = sumRow.getCell(c);
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: isGray ? 'FFE2E8F0' : 'FFFEF3C7' } };
    cell.border = { top: { style: 'medium' }, left: { style: 'thin' }, bottom: { style: 'medium' }, right: { style: 'thin' } };
  }
  sumTail.forEach((v, i) => {
    const cell = sumRow.getCell(5 + totalDays + i);
    cell.value = v;
    cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF0F172A' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
  });

  // Legend row directly below totals
  const legendRow = sumRowNum + 1;
  ws.getRow(legendRow).height = 18;
  ws.mergeCells(legendRow, 1, legendRow, totalCols);
  ws.getCell(legendRow, 1).value = 'Legend: P = Present (1) | 2P = Overtime (2) | A = Absent (0) | L = Leave (0) | LS = Left Site';
  ws.getCell(legendRow, 1).font = { name: 'Calibri', size: 9.5, italic: true, color: { argb: 'FF475569' } };
  ws.getCell(legendRow, 1).alignment = { vertical: 'middle', horizontal: 'left' };

  const hasAnyFooterSign = Boolean(m.fieldOfficer || m.supervisorSign || m.projectManager || m.stamp || m.accountant || m.ceo || m.signature || m.blankAccountant || m.blankCeo || m.blankSignature);
  if (hasAnyFooterSign) {
    // Reserve 3 clean blank rows above designations for manual signing / stamps
    ws.getRow(sumRowNum + 2).height = 18;
    ws.getRow(sumRowNum + 3).height = 18;
    ws.getRow(sumRowNum + 4).height = 18;

    const sigRow = sumRowNum + 5;
    ws.getRow(sigRow).height = 20;

    // LEFT SIDE OF PAPER: Field Officer (only if selected) — empty space above to sign
    if (m.fieldOfficer) {
      ws.mergeCells(sigRow, 1, sigRow, 7);
      for (let c = 1; c <= 7; c++) {
        ws.getCell(sigRow, c).border = { top: { style: 'thin', color: { argb: 'FF334155' } } };
      }
      ws.getCell(sigRow, 1).value = 'FIELD OFFICER';
      ws.getCell(sigRow, 1).font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };
      ws.getCell(sigRow, 1).alignment = { vertical: 'middle', horizontal: 'center' };
    }

    // RIGHT / CENTER: Supervisor Blank Signature Line (only if selected)
    if (m.supervisorSign) {
      const supStart = m.projectManager ? Math.max(9, Math.floor(totalCols / 2) - 3) : (totalCols - 6);
      const supEnd = m.projectManager ? Math.min(totalCols - 8, supStart + 6) : totalCols;
      ws.mergeCells(sigRow, supStart, sigRow, supEnd);
      for (let c = supStart; c <= supEnd; c++) {
        ws.getCell(sigRow, c).border = { top: { style: 'thin', color: { argb: 'FF334155' } } };
      }
      ws.getCell(sigRow, supStart).value = 'SUPERVISOR';
      ws.getCell(sigRow, supStart).font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };
      ws.getCell(sigRow, supStart).alignment = { vertical: 'middle', horizontal: 'center' };
    }

    // RIGHT SIDE OF PAPER: Project Manager (only if selected & non-Supervisor) — empty space above to sign
    if (m.projectManager) {
      const pmStart = totalCols - 6;
      ws.mergeCells(sigRow, pmStart, sigRow, totalCols);
      for (let c = pmStart; c <= totalCols; c++) {
        ws.getCell(sigRow, c).border = { top: { style: 'thin', color: { argb: 'FF334155' } } };
      }
      ws.getCell(sigRow, pmStart).value = 'PROJECT MANAGER';
      ws.getCell(sigRow, pmStart).font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };
      ws.getCell(sigRow, pmStart).alignment = { vertical: 'middle', horizontal: 'center' };
    }

    // Official Stamps (centered if right blank line exists, else right-aligned)
    const stampAnchorCol = (m.projectManager || m.supervisorSign) ? Math.max(10, Math.floor(totalCols / 2) - 4) : (totalCols - 12);
    if (m.stamp) {
      try {
        const stampId = wb.addImage({ base64: NCSS_STAMP, extension: 'png' });
        ws.addImage(stampId, { tl: { col: Math.max(8, stampAnchorCol), row: sumRowNum + 1.3 }, ext: { width: 72, height: 64 } });
      } catch (err) {}
    }
    if (m.accountant) {
      try {
        const accId = wb.addImage({ base64: NCSS_ACCOUNTANT_STAMP, extension: 'png' });
        ws.addImage(accId, { tl: { col: Math.max(11, stampAnchorCol + 3.5), row: sumRowNum + 1.3 }, ext: { width: 86, height: 58 } });
      } catch (err) {}
    }
    if (m.ceo) {
      try {
        const ceoId = wb.addImage({ base64: NCSS_CEO_STAMP, extension: 'png' });
        ws.addImage(ceoId, { tl: { col: Math.max(15, stampAnchorCol + 7.2), row: sumRowNum + 1.3 }, ext: { width: 106, height: 56 } });
      } catch (err) {}
    } else if (m.signature) {
      try {
        const sigId = wb.addImage({ base64: NCSS_SIGNATURE, extension: 'png' });
        ws.addImage(sigId, { tl: { col: Math.max(15, stampAnchorCol + 7.2), row: sumRowNum + 1.4 }, ext: { width: 98, height: 58 } });
      } catch (err) {}
    }
    if (m.blankAccountant && !m.accountant) {
      const accStart = Math.max(9, Math.floor(totalCols / 2) - 5);
      const accEnd = Math.min(totalCols - 9, accStart + 5);
      try { ws.mergeCells(sigRow, accStart, sigRow, accEnd); } catch (e) {}
      for (let c = accStart; c <= accEnd; c++) ws.getCell(sigRow, c).border = { top: { style: 'thin', color: { argb: 'FF334155' } } };
      ws.getCell(sigRow, accStart).value = 'ACCOUNTANT';
      ws.getCell(sigRow, accStart).font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };
      ws.getCell(sigRow, accStart).alignment = { vertical: 'middle', horizontal: 'center' };
    }
    if ((m.ceo || m.signature || m.blankCeo || m.blankSignature) && !m.projectManager) {
      const authStart = Math.max(10, totalCols - 8);
      try { ws.mergeCells(sigRow, authStart, sigRow, totalCols); } catch (e) {}
      for (let c = authStart; c <= totalCols; c++) ws.getCell(sigRow, c).border = { top: { style: 'thin', color: { argb: 'FF334155' } } };
      const wantCeoOnly = (m.ceo || m.blankCeo) && !(m.signature || m.blankSignature);
      ws.getCell(sigRow, authStart).value = wantCeoOnly ? 'CHIEF EXECUTIVE OFFICER' : 'AUTHORISED SIGNATORY — N.C.S.S.';
      ws.getCell(sigRow, authStart).font = { name: 'Calibri', size: 10, bold: true };
      ws.getCell(sigRow, authStart).alignment = { vertical: 'middle', horizontal: 'center' };
    }
  }

  ws.getColumn(1).width = 5;
  ws.getColumn(2).width = 13;
  ws.getColumn(3).width = 25;
  ws.getColumn(4).width = 7;
  for (let d = 1; d <= totalDays; d++) ws.getColumn(4 + d).width = 4.2;
  ws.getColumn(5 + totalDays).width = 6;
  ws.getColumn(6 + totalDays).width = 6;
  ws.getColumn(7 + totalDays).width = 6;
  ws.getColumn(8 + totalDays).width = 6;
  ws.getColumn(9 + totalDays).width = 12;

  ws.views = [{ state: 'frozen', xSplit: 4, ySplit: 6 }];

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  if (ncssDownloadBlobOnce(blob, `NCSS_${site.name.replace(/[^a-zA-Z0-9]/g, '_')}_${sheet.month}_Attendance${isGray ? '_Grayscale' : ''}${(m.stamp || m.ceo || m.accountant) ? '_Stamped' : ''}.xlsx`)) {
    showToast(`Attendance Excel downloaded ${describeMarkChoice(m)}!`, 'success');
  }
}

function openAttendancePDFModal(sheetId, marksArg = false, legacySig = false, autoJpg = false, autoDirectPrint = false) {
  const m = normalizeMarks(marksArg, legacySig);
  lastAttendanceModalMarks = m;
  const isGray = Boolean(m.grayscale);
  const sheet = state.sheets.find(s => s.id === sheetId);
  const site = state.sites.find(s => s.id === sheet.siteId);
  const period = getSiteAttendanceSlots(site, sheet.month);
  const totalDays = period.totalDays;
  const brk = computeRankBreakdown(sheet);
  const sorted = sheet.guards.map(resolveGuard).sort((a, b) => ((a.rank || 'S/G') === 'S/S' ? 0 : 1) - ((b.rank || 'S/G') === 'S/S' ? 0 : 1));

  let dayTh = '';
  period.slots.forEach(sl => {
    const bgStyle = isGray
      ? (sl.isPrevMonth ? 'background:#e2e8f0;color:#0f172a;' : 'background:#f1f5f9;color:#0f172a;')
      : (sl.isPrevMonth ? 'background:#312e81;' : '');
    dayTh += `<th class="ncss-att-mark-cell border border-slate-700 text-[8.5px] font-bold" style="${bgStyle}">${period.isCustom ? `<div class="text-[7px] opacity-80 leading-none">${sl.monthShort}</div>` : ''}<div>${sl.day}</div></th>`;
  });

  const bodyRows = sorted.map((g, i) => {
    const r = computeGuardRow(g);
    const rank = g.rank || 'S/G';
    let cells = '';
    period.slots.forEach(sl => {
      const v = String(g.days[sl.day] || '').trim();
      const bg = isGray
        ? (v === '2P' ? '#e2e8f0' : v === 'A' ? '#f1f5f9' : v === 'LS' ? '#e2e8f0' : (sl.isPrevMonth ? '#f8fafc' : '#ffffff'))
        : (v === 'P' ? '#d1fae5' : v === '2P' ? '#fef3c7' : v === 'A' ? '#fee2e2' : v === 'L' ? '#dbeafe' : (sl.isPrevMonth ? '#eef2ff' : '#ffffff'));
      const col = isGray
        ? (v === 'P' || v === '2P' ? '#0f172a' : '#475569')
        : (v === 'P' ? '#065f46' : v === '2P' ? '#92400e' : v === 'A' ? '#991b1b' : v === 'L' ? '#1e40af' : '#64748b');
      cells += `<td class="ncss-att-mark-cell border border-slate-400 text-[9px] font-bold" style="background:${bg};color:${col};">${v}</td>`;
    });
    const rankBg = isGray ? (rank === 'S/S' ? '#e2e8f0' : '#f8fafc') : (rank === 'S/S' ? '#f3e8ff' : '#e0f2fe');
    return `
      <tr>
        <td class="border border-slate-400 px-1.5 py-1 text-center align-middle text-[10px]">${i + 1}</td>
        <td class="border border-slate-400 px-1.5 py-1 align-middle font-mono text-[9px] whitespace-nowrap">${g.code}</td>
        <td class="border border-slate-400 px-2 py-1 align-middle font-bold text-[10px] whitespace-nowrap">${g.name}</td>
        <td class="border border-slate-400 px-1.5 py-1 text-center align-middle text-[10px] font-bold text-slate-900" style="background:${rankBg}">${rank}</td>
        ${cells}
        <td class="border border-slate-400 px-1.5 py-1 text-center align-middle text-[10px] font-bold ${isGray ? 'text-slate-900' : 'text-emerald-700'}">${r.P}</td>
        <td class="border border-slate-400 px-1.5 py-1 text-center align-middle text-[10px] font-bold ${isGray ? 'text-slate-800' : 'text-amber-700'}">${r.OT}</td>
        <td class="border border-slate-400 px-1.5 py-1 text-center align-middle text-[10px] font-bold ${isGray ? 'text-slate-600' : 'text-red-700'}">${r.A}</td>
        <td class="border border-slate-400 px-1.5 py-1 text-center align-middle text-[10px] font-extrabold bg-slate-100 text-slate-950">${r.totalDuties}</td>
      </tr>`;
  }).join('');

  document.getElementById('attendance-print-area').innerHTML = `
    <div id="attendance-a4-sheet" class="border-2 border-slate-900 rounded-xl overflow-hidden bg-white text-slate-900 ${isGray ? 'ncss-grayscale-mode' : ''}">
      <!-- Company Header: White Background & Black/Grey Text in Grayscale Mode -->
      <div class="${isGray ? 'bg-white text-slate-950 border-b-2 border-slate-900' : 'bg-slate-900 text-white'} px-4 py-3 flex items-center justify-between gap-4">
        <div class="flex items-center gap-3">
          <img src="${NCSS_LOGO}" alt="NCSS" class="w-12 h-12 bg-white rounded-full p-1 object-contain shrink-0 ${isGray ? 'border border-slate-400 grayscale' : ''}" />
          <div>
            <h2 class="font-display text-xl font-bold uppercase ${isGray ? 'text-slate-950' : 'text-amber-400'} leading-tight">NAVJAWAN COMMANDO SECURITY SERVICES PVT. LTD. (OPC)</h2>
            <p class="text-[9.5px] ${isGray ? 'text-slate-700 font-semibold' : 'text-slate-200'}">COMMAND OFFICE: KALIKA MARKET, NEAR PETROL PUMP, RATTUBIGHA CHOWK, DALMIANAGAR, ROHTAS (BIHAR) - 821305</p>
            <p class="text-[9.5px] font-mono ${isGray ? 'text-slate-600 font-semibold' : 'text-slate-300'}">CIN: U93000BR2014OPC022665 &bull; UNDER PSARA BIH/10/7(2)2005 &bull; CONTACT: 9162376522, 9097806695</p>
          </div>
        </div>
        ${site.logo ? `<div class="bg-white p-1 rounded-lg shrink-0 ${isGray ? 'border border-slate-300' : ''}"><img src="${site.logo}" alt="${site.name}" class="h-10 w-auto object-contain ${isGray ? 'grayscale' : ''}" /></div>` : ''}
      </div>

      <div class="${isGray ? 'bg-slate-100 border-b-2 border-slate-900 text-slate-950' : 'bg-amber-100 border-y-2 border-slate-900 text-slate-900'} px-4 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
        <div>SITE: ${site.name.toUpperCase()} (${site.city.toUpperCase()})${site.gstin ? ` &bull; GSTIN: ${site.gstin}` : ''}</div>
        <div>MONTHLY ATTENDANCE: ${formatMonthLabel(sheet.month).toUpperCase()}${period.isCustom ? ` (${period.periodLabel.toUpperCase()})` : ''}</div>
      </div>

      <div class="p-2.5 overflow-x-auto">
        <table class="ncss-att-print-table w-full border-collapse">
          <thead class="${isGray ? 'bg-slate-200 text-slate-950' : 'bg-slate-800 text-white'}">
            <tr>
              <th class="border border-slate-700 px-1.5 py-1.5 text-center text-[9px]">Sr</th>
              <th class="border border-slate-700 px-1.5 py-1.5 text-center text-[9px]">ID</th>
              <th class="border border-slate-700 px-2 py-1.5 text-left text-[9px]">Personnel Name</th>
              <th class="border border-slate-700 px-1.5 py-1.5 text-center text-[9px]">Rank</th>
              ${dayTh}
              <th class="border border-slate-700 px-1.5 py-1.5 text-center text-[9px]">P</th>
              <th class="border border-slate-700 px-1.5 py-1.5 text-center text-[9px]">2P</th>
              <th class="border border-slate-700 px-1.5 py-1.5 text-center text-[9px]">A</th>
              <th class="border border-slate-700 px-1.5 py-1.5 text-center text-[9px]">Duties</th>
            </tr>
          </thead>
          <tbody>${bodyRows}</tbody>
          <tfoot>
            <tr class="${isGray ? 'bg-slate-100 text-slate-950' : 'bg-amber-50'} font-bold text-[10px]">
              <td colspan="${4 + totalDays}" class="border border-slate-700 px-3 py-1.5 text-right">
                TOTAL: ${brk.ssPersons} S/S (${brk.ssDays} Work Days) + ${brk.sgPersons} S/G (${brk.sgDays} Work Days) = ${brk.totalPersons} Personnel
              </td>
              <td class="border border-slate-700 px-1.5 py-1.5 text-center">${brk.P}</td>
              <td class="border border-slate-700 px-1.5 py-1.5 text-center">${brk.OT}</td>
              <td class="border border-slate-700 px-1.5 py-1.5 text-center">${brk.A}</td>
              <td class="border border-slate-700 px-1.5 py-1.5 text-center font-extrabold">${brk.totalDuties}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      <div class="px-5 py-3 border-t border-slate-300 text-[11px] space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2 text-[10px]">
          <div class="font-bold text-slate-700">Legend: P = Present (1) &bull; 2P = Overtime (2) &bull; A = Absent (0) &bull; L = Leave (0) &bull; LS = Left Site</div>
          <div class="text-slate-500">Official Monthly Attendance Sheet &mdash; N.C.S.S. Pvt. Ltd. (OPC)</div>
        </div>
        ${(m.fieldOfficer || m.supervisorSign || m.projectManager || m.stamp || m.accountant || m.ceo || m.signature || m.blankAccountant || m.blankCeo || m.blankSignature) ? `
          <div class="flex items-end justify-between gap-6 pt-1 w-full">
            <!-- LEFT SIDE OF PAPER: Field Officer (Only if Selected — Blank Space to Sign) -->
            <div class="flex items-end justify-start min-w-[155px]">
              ${m.fieldOfficer ? `
                <div class="text-center min-w-[150px]">
                  <div class="h-[54px]"></div>
                  <div class="font-bold text-slate-900 border-t border-slate-800 pt-1 text-[10.5px] uppercase tracking-wide">FIELD OFFICER</div>
                  <div class="text-[9px] text-slate-500">Signature &amp; Date</div>
                </div>` : ''}
            </div>

            <!-- CENTER: Optional Supervisor Blank Line, Official Stamps & Blank Official Sign Lines -->
            ${((m.supervisorSign && m.projectManager) || m.stamp || m.accountant || m.blankAccountant || m.ceo || m.blankCeo || m.signature || m.blankSignature) ? `
              <div class="flex items-end justify-center gap-6 flex-wrap">
                ${(m.supervisorSign && m.projectManager) ? `
                  <div class="text-center min-w-[140px]">
                    <div class="h-[54px]"></div>
                    <div class="font-bold text-slate-900 border-t border-slate-800 pt-1 text-[10.5px] uppercase tracking-wide">SUPERVISOR</div>
                    <div class="text-[9px] text-slate-500">Signature &amp; Date</div>
                  </div>` : ''}
                ${m.stamp ? `<img src="${NCSS_STAMP}" alt="N.C.S.S. Official Stamp" class="w-20 h-20 object-contain opacity-95 -rotate-3 shrink-0" />` : ''}
                ${(m.accountant || m.blankAccountant) ? `
                  <div class="text-center min-w-[135px]">
                    <div class="h-[56px] flex items-end justify-center mb-0.5 overflow-hidden">
                      ${m.accountant ? `<img src="${NCSS_ACCOUNTANT_STAMP}" alt="Accountant Stamp" class="h-12 max-h-[52px] max-w-[135px] w-auto object-contain mx-auto" />` : ''}
                    </div>
                    <div class="text-[10px] font-bold text-slate-800 border-t border-slate-700 pt-0.5 uppercase">ACCOUNTANT</div>
                    <div class="text-[8.5px] text-slate-500">N.C.S.S. Pvt. Ltd. (OPC)</div>
                  </div>` : ''}
                ${(m.ceo || m.blankCeo) ? `
                  <div class="text-center min-w-[155px]">
                    <div class="h-[56px] flex items-end justify-center mb-0.5 overflow-hidden">
                      ${m.ceo ? `<img src="${NCSS_CEO_STAMP}" alt="CEO Stamp" class="h-12 max-h-[52px] max-w-[150px] w-auto object-contain mx-auto" />` : ''}
                    </div>
                    <div class="text-[10px] font-bold text-slate-900 border-t border-slate-800 pt-0.5 uppercase">CHIEF EXECUTIVE OFFICER</div>
                    <div class="text-[8.5px] text-slate-500">N.C.S.S. Pvt. Ltd. (OPC)</div>
                  </div>` : ''}
                ${(m.signature || m.blankSignature) ? `
                  <div class="text-center min-w-[155px]">
                    <div class="h-[56px] flex items-end justify-center mb-0.5 overflow-hidden">
                      ${m.signature ? `<img src="${NCSS_SIGNATURE}" alt="Authorized Signatory" class="h-12 max-h-[52px] max-w-[150px] w-auto object-contain mx-auto" />` : ''}
                    </div>
                    <div class="text-[10px] font-bold text-slate-900 border-t border-slate-800 pt-0.5 uppercase">AUTHORISED SIGNATORY</div>
                    <div class="text-[8.5px] text-slate-500">N.C.S.S. Pvt. Ltd. (OPC)</div>
                  </div>` : ''}
              </div>` : ''}

            <!-- RIGHT SIDE OF PAPER: Supervisor OR Project Manager (Blank Space to Sign) -->
            <div class="flex items-end justify-end min-w-[155px]">
              ${m.projectManager ? `
                <div class="text-center min-w-[155px]">
                  <div class="h-[54px]"></div>
                  <div class="font-bold text-slate-900 border-t border-slate-800 pt-1 text-[10.5px] uppercase tracking-wide">PROJECT MANAGER</div>
                  <div class="text-[9px] text-slate-500">Signature &amp; Date</div>
                </div>` : (m.supervisorSign ? `
                <div class="text-center min-w-[155px]">
                  <div class="h-[54px]"></div>
                  <div class="font-bold text-slate-900 border-t border-slate-800 pt-1 text-[10.5px] uppercase tracking-wide">SUPERVISOR</div>
                  <div class="text-[9px] text-slate-500">Signature &amp; Date</div>
                </div>` : '')}
            </div>
          </div>` : ''}
      </div>
    </div>`;

  openModal('modal-attendance-pdf');
  if (autoJpg) {
    setTimeout(() => {
      const el = document.getElementById('attendance-a4-sheet') || document.getElementById('attendance-print-area');
      downloadElementAsJPG(el, `NCSS_Attendance_${site.name}_${sheet.month}`, { expandWidth: true, minWidth: 1120, grayscale: isGray });
    }, 200);
  } else if (autoDirectPrint) {
    setTimeout(() => {
      printAttendancePDF();
    }, 160);
  }
}

// Strict Single-Page A4 Landscape Auto-Fit Print for Attendance Sheet (Strictly 1 Copy, Never Repeats!)
function printAttendancePDF() {
  const sheetEl = document.getElementById('attendance-a4-sheet') || document.getElementById('attendance-print-area');
  if (!sheetEl) return;
  const sheet = state.sheets.find(s => s.siteId === selectedSiteId && s.month === selectedMonth);
  const site = state.sites.find(s => s.id === (sheet?.siteId || selectedSiteId));
  const docTitle = `NCSS_Attendance_${site?.name || 'Site'}_${sheet?.month || ymString(getTodayDate())}`;
  ncssPrintElementOnce(sheetEl, {
    orientation: 'landscape',
    margin: '5mm',
    singlePageA4: true,
    naturalMinW: 1120,
    grayscale: Boolean(lastAttendanceModalMarks?.grayscale),
    docTitle
  });
}

