// =========================================================================
// EXECUTIVE REDESIGN ENGINE: COMPACT SIDEBAR + MOBILE QUICK BAR + CTRL+K
// =========================================================================
let cmdPaletteSelectedIdx = 0;
let cmdPaletteItems = [];
let invStoreFilterSite = 'ALL';
let invStoreFilterStatus = 'ALL';
let invStoreSearch = '';
let pnlSelectedMonth = ymString(getTodayDate());
let pnlSortBy = 'profit';
let auditFilterRole = 'ALL';
let auditFilterModule = 'ALL';
let auditSearchQuery = '';
let alertsFilterLevel = 'ALL';

function toggleCompactSidebar() {
  const sb = document.getElementById('portal-sidebar');
  if (!sb) return;
  const collapsed = sb.classList.toggle('sidebar-collapsed');
  try { localStorage.setItem('ncss_sidebar_compact_v1', collapsed ? '1' : '0'); } catch (e) {}
}
function applySavedCompactSidebar() {
  const sb = document.getElementById('portal-sidebar');
  if (!sb) return;
  let saved = '0';
  try { saved = localStorage.getItem('ncss_sidebar_compact_v1') || '0'; } catch (e) {}
  sb.classList.toggle('sidebar-collapsed', saved === '1');
}

function renderMobileBottomNav() {
  const nav = document.getElementById('mobile-bottom-nav');
  if (!nav || !currentUser) return;
  const candidates = [
    { id: 'dashboard',     label: isBranchIncharge() ? 'Branch' : 'Command', icon: 'layout-dashboard' },
    { id: 'attendance',    label: 'Attendance', icon: 'calendar-check' },
    { id: 'invoices',      label: 'Invoices',   icon: 'file-text' },
    { id: 'payment',       label: 'Payroll',    icon: 'wallet' },
    { id: 'site_payments', label: 'Money',      icon: 'landmark' },
    { id: 'advance',       label: 'Advance',    icon: 'hand-coins' },
    { id: 'roster',        label: 'Roster',     icon: 'calendar-clock' }
  ];
  const activeBr = getActiveAdminBranch();
  const brModSet = activeBr && Array.isArray(activeBr.modules) && activeBr.modules.length ? new Set(activeBr.modules) : null;
  const btns = candidates.filter(c => hasModulePermission(c.id) && (!brModSet || brModSet.has(c.id))).slice(0, 4);
  if (btns.length < 4) {
    btns.push({ action: 'openComplianceDrawer()', label: 'Alerts', icon: 'bell' });
  }
  btns.push({ action: 'openCommandPalette()', label: 'Jump', icon: 'search' });

  nav.classList.remove('grid-cols-2', 'grid-cols-3', 'grid-cols-4', 'grid-cols-5');
  const colCls = { 2: 'grid-cols-2', 3: 'grid-cols-3', 4: 'grid-cols-4', 5: 'grid-cols-5' }[btns.length] || 'grid-cols-5';
  nav.classList.add(colCls);
  nav.innerHTML = btns.map(b => {
    const isAct = b.id && activeTab === b.id;
    const clickJs = b.id ? `switchTab('${b.id}')` : b.action;
    return `
      <button type="button" onclick="${clickJs}" class="flex flex-col items-center justify-center py-1 rounded-xl transition ${isAct ? 'text-amber-600 dark:text-gold-400 bg-amber-50 dark:bg-gold-400/15 font-extrabold' : 'text-slate-500 dark:text-slate-400 font-semibold'}">
        <i data-lucide="${b.icon}" class="w-4 h-4 mb-0.5"></i>
        <span class="text-[9.5px] leading-none truncate">${b.label}</span>
      </button>`;
  }).join('');
}

// Animated KPI Count-Up Helper
function animateKpiCounters() {
  document.querySelectorAll('[data-countup]').forEach(el => {
    const target = Number(el.getAttribute('data-countup')) || 0;
    const prefix = el.getAttribute('data-prefix') || '';
    const suffix = el.getAttribute('data-suffix') || '';
    const isNeg = target < 0;
    const absTarget = Math.abs(target);
    const dur = 520;
    const t0 = performance.now();
    function step(now) {
      const p = Math.min(1, (now - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      const val = Math.round(absTarget * eased);
      el.textContent = `${isNeg ? '-' : ''}${prefix}${val.toLocaleString('en-IN')}${suffix}`;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  });
}

// Parse DD/MM/YYYY or YYYY-MM-DD safely
function parseFlexibleDate(str) {
  if (!str) return null;
  const s = String(str).trim();
  let m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (m) return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}

// =========================================================================
// LIVE COMMAND PALETTE (CTRL + K)
// =========================================================================
function openCommandPalette() {
  if (!currentUser) return;
  openModal('modal-command-palette');
  const inp = document.getElementById('cmd-palette-input');
  if (inp) {
    inp.value = '';
    setTimeout(() => inp.focus(), 40);
  }
  renderCommandPaletteResults('');
}

function buildCommandPaletteCatalog() {
  const isFin = isFullCompanyRole();
  const canOpenLedger = isFin || hasModulePermission('guards') || hasModulePermission('payment');
  const items = [];

  // 1. Modules (strictly permission-checked!)
  const allMods = [
    { id: 'dashboard',      title: isBranchIncharge() ? 'Branch Dashboard' : 'Command Dashboard', sub: 'Live KPIs, Analytics Charts & Site Readiness', icon: 'layout-dashboard' },
    { id: 'attendance',     title: 'Site-Wise Attendance', sub: 'Monthly S/S & S/G Sheets, PDF/Excel Export', icon: 'calendar-check' },
    { id: 'roster',         title: 'Shift Roster (Opt-In Sites)', sub: '8h/12h Timings, 7/15-Day Shift Change Reminder & Live Sync', icon: 'calendar-clock' },
    { id: 'invoices',       title: 'Invoices & Bills', sub: 'GST & Non-GST Editable Invoice Builder', icon: 'file-text' },
    { id: 'payment',        title: 'Payment Sheet (Payroll)', sub: 'Monthly Guard Salaries, EPF/ESIC & Payout Slips', icon: 'wallet' },
    { id: 'advance',        title: 'Advance Payment Ledger', sub: 'Record & Track Monthly Guard Advances', icon: 'hand-coins' },
    { id: 'site_payments',  title: 'Site Payment Tracker', sub: 'Client Receipts, Deductions & Balances', icon: 'landmark' },
    { id: 'guards',         title: 'Guard Directory', sub: 'Master Personnel Registry, KYC & Letters', icon: 'users' },
    { id: 'pnl',            title: 'Multi-Site Monthly P&L Sheet', sub: 'Site-by-Site Revenue, Salary, EPF/ESIC & Margin %', icon: 'trending-up' },
    { id: 'inventory',      title: 'Uniform & Kit Store', sub: 'Guard Uniform, Boots, Torch & Salary Recovery', icon: 'shirt' },
    { id: 'ecr',            title: 'EPF ECR Generator', sub: 'Unified All-Regions EPFO #~# Text File Export', icon: 'file-code-2' },
    { id: 'esic',           title: 'ESIC Excel Generator', sub: 'Unified All-Regions ESIC MC_Template Export', icon: 'file-spreadsheet' },
    { id: 'summary',        title: 'All-Site Summary & Charts', sub: 'Consolidated Billing, Statutory & Net Cash Summary', icon: 'bar-chart-3' },
    { id: 'audit',          title: 'Audit Trail & Activity Feed', sub: 'Complete Timeline of Portal Edits & Approvals', icon: 'scroll-text' },
    { id: 'request_letter', title: 'Request Letter & Proposal Pack', sub: 'One-Page Letter & Financial Quotation Builder', icon: 'mail-plus' },
    { id: 'send_updates',   title: 'Send Updates (WhatsApp & Email)', sub: 'Share Site Reports to Client Managers', icon: 'send' },
    { id: 'sites',          title: 'Sites, Regions & Access Setup', sub: 'Add/Edit Client Sites, Regions, Logos & Cycles', icon: 'building-2' },
    { id: 'users',          title: 'Staff, Branch Incharges & Keys', sub: 'Manage Admin, Branch Incharge, Accountant & Supervisor Keys', icon: 'key-round' }
  ];
  allMods.filter(m => hasModulePermission(m.id)).forEach(m => {
    items.push({ title: m.title, sub: m.sub, icon: m.icon, cat: 'Module', run: () => switchTab(m.id) });
  });

  // 2. Quick Actions
  items.push(
    { title: 'Open Compliance & Expiry Alerts', sub: 'Check overdue bills, attendance & guard KYC', icon: 'bell', cat: 'Action', run: () => openComplianceDrawer() },
    { title: 'Toggle Dark / Light Theme', sub: 'Switch portal visual theme', icon: 'sun-moon', cat: 'Action', run: () => toggleTheme() }
  );
  if (hasModulePermission('attendance') || hasModulePermission('invoices')) {
    items.push({ title: 'Scan Photo with AI Scanner', sub: 'Extract Attendance or Invoice from Photo', icon: 'sparkles', cat: 'Action', run: () => openAiScannerModal(hasModulePermission('attendance') ? 'attendance' : 'invoice') });
  }
  if (hasModulePermission('advance')) {
    items.push({ title: 'Record Guard Advance Payment', sub: 'Add new monthly advance deduction', icon: 'plus-circle', cat: 'Action', run: () => openAdvanceModal() });
  }
  if (hasModulePermission('inventory')) {
    items.push({ title: 'Issue Uniform / Kit Item to Guard', sub: 'Record shirt/boots/torch issue & deduction', icon: 'shirt', cat: 'Action', run: () => openUniformIssueModal() });
  }
  if (isFin) {
    items.push({ title: 'Download Full JSON Database Backup', sub: 'Save complete local backup file', icon: 'hard-drive-download', cat: 'Action', run: () => exportPortalJsonBackup() });
  }

  // 3. Accessible Sites
  const accSites = getAccessibleSites();
  const accSiteIds = new Set(accSites.map(s => s.id));
  if (hasModulePermission('attendance')) {
    accSites.forEach(s => {
      items.push({
        title: s.name,
        sub: `${getSiteRegion(s)} • ${s.city || ''} • Open Attendance`,
        icon: 'map-pin',
        cat: 'Site',
        run: () => { activeTab = 'attendance'; renderSidebar(); openSiteAttendance(s.id); }
      });
    });
  }

  // 4. Accessible Guards
  getAccessiblePersonnel().forEach(p => {
    const sName = (state.sites.find(x => x.id === p.siteId)?.name) || 'Unassigned';
    items.push({
      title: `${p.name} (${p.rank || 'S/G'})`,
      sub: `${p.code || ''} • ${sName} • ${p.status || 'Active'}`,
      icon: 'user',
      cat: 'Guard',
      run: () => {
        if (canOpenLedger) openGuardLedgerModal(p.pk);
        else if (hasModulePermission('attendance')) { activeTab = 'attendance'; renderSidebar(); if (p.siteId) openSiteAttendance(p.siteId); }
      }
    });
  });

  // 5. Invoices (Scoped strictly to accessible sites if user has invoices permission)
  if (hasModulePermission('invoices')) {
    (state.invoices || []).filter(inv => accSiteIds.has(inv.siteId)).forEach(inv => {
      const sName = (state.sites.find(x => x.id === inv.siteId)?.name) || 'Site';
      const st = getInvoicePaymentStats(inv);
      items.push({
        title: `${inv.billNo || 'Draft Bill'} — ${sName}`,
        sub: `${formatMonthLabel(inv.month)} • ₹${st.billed.toLocaleString('en-IN')} • ${st.status}`,
        icon: 'receipt',
        cat: 'Invoice',
        run: () => openInvoiceEditorById(inv.id)
      });
    });
  }
  return items;
}

function renderCommandPaletteResults(query) {
  const q = String(query || '').trim().toLowerCase();
  const catalog = buildCommandPaletteCatalog();
  cmdPaletteItems = q
    ? catalog.filter(it => (it.title + ' ' + it.sub + ' ' + it.cat).toLowerCase().includes(q)).slice(0, 18)
    : catalog.slice(0, 14);
  cmdPaletteSelectedIdx = 0;

  const box = document.getElementById('cmd-palette-results');
  if (!box) return;
  if (!cmdPaletteItems.length) {
    box.innerHTML = `<div class="py-10 text-center text-slate-400 font-semibold">No matching guards, sites, invoices, or modules for "${escapeHtml(query)}".</div>`;
    return;
  }
  const catColors = {
    Module: 'bg-amber-100 text-amber-800 dark:bg-gold-400/20 dark:text-gold-400',
    Action: 'bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-300',
    Site: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300',
    Guard: 'bg-purple-100 text-purple-800 dark:bg-purple-500/20 dark:text-purple-300',
    Invoice: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-300'
  };
  box.innerHTML = cmdPaletteItems.map((it, idx) => `
    <button type="button" data-cmd-idx="${idx}" onclick="executeCommandPaletteItem(${idx})" onmouseenter="cmdPaletteSelectedIdx=${idx}; highlightCommandPaletteRow()" class="cmd-pal-row w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left transition ${idx === 0 ? 'bg-amber-50 dark:bg-gold-400/15 ring-1 ring-amber-400/60' : 'hover:bg-slate-100 dark:hover:bg-obsidian-800'}">
      <div class="flex items-center gap-3 min-w-0">
        <div class="w-8 h-8 rounded-lg bg-slate-100 dark:bg-obsidian-950 border border-slate-200 dark:border-slate-800 flex items-center justify-center shrink-0 text-amber-600 dark:text-gold-400">
          <i data-lucide="${it.icon}" class="w-4 h-4"></i>
        </div>
        <div class="min-w-0">
          <div class="font-bold text-slate-900 dark:text-white truncate">${escapeHtml(it.title)}</div>
          <div class="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">${escapeHtml(it.sub)}</div>
        </div>
      </div>
      <span class="px-2 py-0.5 rounded-full text-[9.5px] font-extrabold uppercase shrink-0 ${catColors[it.cat] || 'bg-slate-200 text-slate-700'}">${it.cat}</span>
    </button>`).join('');
  safeIcons();
}

function highlightCommandPaletteRow() {
  document.querySelectorAll('.cmd-pal-row').forEach((el, idx) => {
    if (idx === cmdPaletteSelectedIdx) {
      el.classList.add('bg-amber-50', 'dark:bg-gold-400/15', 'ring-1', 'ring-amber-400/60');
      el.scrollIntoView({ block: 'nearest' });
    } else {
      el.classList.remove('bg-amber-50', 'dark:bg-gold-400/15', 'ring-1', 'ring-amber-400/60');
    }
  });
}

function executeCommandPaletteItem(idx) {
  const it = cmdPaletteItems[idx];
  closeModal('modal-command-palette');
  if (it && typeof it.run === 'function') it.run();
}

function handleCommandPaletteKeydown(e) {
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    if (cmdPaletteItems.length) {
      cmdPaletteSelectedIdx = (cmdPaletteSelectedIdx + 1) % cmdPaletteItems.length;
      highlightCommandPaletteRow();
    }
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    if (cmdPaletteItems.length) {
      cmdPaletteSelectedIdx = (cmdPaletteSelectedIdx - 1 + cmdPaletteItems.length) % cmdPaletteItems.length;
      highlightCommandPaletteRow();
    }
  } else if (e.key === 'Enter') {
    e.preventDefault();
    if (cmdPaletteItems[cmdPaletteSelectedIdx]) executeCommandPaletteItem(cmdPaletteSelectedIdx);
  } else if (e.key === 'Escape') {
    e.preventDefault();
    closeModal('modal-command-palette');
  }
}

window.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    if (currentUser) {
      e.preventDefault();
      openCommandPalette();
    }
  }
});

// =========================================================================
// COMPLIANCE & EXPIRY ALERTS ENGINE (BELL DRAWER)
// =========================================================================
function computeComplianceAlerts() {
  ensureStateCollections(state);
  const alerts = [];
  const today = getTodayDate();
  const role = currentUser?.role || 'supervisor';
  const isFin = (role === 'admin' || role === 'accountant');
  const accSites = getAccessibleSites();
  const accSiteIds = new Set(accSites.map(s => s.id));

  // 1. Company PSARA Renewal (Admin & Accountant)
  if (isFin) {
    const psaraExpStr = state.complianceMeta?.psaraExpiry || '';
    if (psaraExpStr) {
      const expD = parseFlexibleDate(psaraExpStr);
      if (expD) {
        const diff = Math.ceil((expD - today) / 86400000);
        if (diff <= 90) {
          alerts.push({
            level: diff <= 30 ? 'critical' : 'warning',
            category: 'PSARA License',
            title: diff < 0 ? `PSARA License EXPIRED (${Math.abs(diff)} days ago)` : `PSARA License Renewal in ${diff} days`,
            detail: `License ${DEFAULT_BANK.psaraNo} • Expiry: ${psaraExpStr}`,
            actionLabel: 'Update Date',
            actionJs: "document.getElementById('alerts-psara-date')?.focus()"
          });
        }
      }
    }

    // 2. Statutory Filing Due Dates (EPF ECR 15th, ESIC 15th, GST GSTR-1 11th & GSTR-3B 20th)
    const dNum = today.getDate();
    const prevMonthLbl = formatMonthLabel(shiftMonth(ymString(today), -1));
    if (dNum >= 8 && dNum <= 16) {
      const epfDiff = 15 - dNum;
      alerts.push({
        level: epfDiff <= 2 ? 'critical' : 'warning',
        category: 'EPF / ESIC Due',
        title: epfDiff < 0 ? `EPF ECR & ESIC Overdue (${prevMonthLbl})` : (epfDiff === 0 ? `EPF ECR & ESIC Filing Due TODAY!` : `EPF ECR & ESIC Due in ${epfDiff} days (15th)`),
        detail: `Generate & upload ECR .txt & ESIC Excel for ${prevMonthLbl} to avoid penalty.`,
        actionLabel: 'Open EPF ECR',
        actionJs: "closeModal('drawer-compliance-alerts'); switchTab('ecr')"
      });
    }
    if (dNum >= 7 && dNum <= 21) {
      const gstTarget = dNum <= 11 ? 11 : 20;
      const gstForm = gstTarget === 11 ? 'GSTR-1' : 'GSTR-3B';
      const gDiff = gstTarget - dNum;
      if (gDiff <= 4) {
        alerts.push({
          level: gDiff <= 1 ? 'critical' : 'warning',
          category: 'GST Filing',
          title: gDiff < 0 ? `${gstForm} Due Date Passed (${prevMonthLbl})` : `${gstForm} Filing Due in ${gDiff} day(s) (${gstTarget}th)`,
          detail: `Verify GST invoices for ${prevMonthLbl} in All-Site Summary / Invoices.`,
          actionLabel: 'View Invoices',
          actionJs: "closeModal('drawer-compliance-alerts'); switchTab('invoices')"
        });
      }
    }

    // 3. Overdue Client Invoices (30+ Days Unpaid / Partial)
    (state.invoices || []).filter(inv => accSiteIds.has(inv.siteId)).forEach(inv => {
      const st = getInvoicePaymentStats(inv);
      if (st.balance <= 0) return;
      const invDate = parseFlexibleDate(inv.date) || new Date(Number((inv.month || '2026-01').split('-')[0]), Number((inv.month || '2026-01').split('-')[1]), 1);
      const ageDays = Math.floor((today - invDate) / 86400000);
      if (ageDays >= 30) {
        const site = state.sites.find(s => s.id === inv.siteId);
        alerts.push({
          level: ageDays >= 60 ? 'critical' : 'warning',
          category: 'Overdue Invoice',
          title: `${site ? site.name : 'Client'} — ₹${st.balance.toLocaleString('en-IN')} Overdue (${ageDays}d)`,
          detail: `Bill ${inv.billNo} (${formatMonthLabel(inv.month)}) • Status: ${st.status}`,
          actionLabel: 'WhatsApp Remind',
          actionJs: `openWhatsAppReminderForInvoice('${inv.id}')`
        });
      }
    });
  }

  // 4. Site Contract Expiries
  accSites.forEach(s => {
    const cExp = state.complianceMeta?.contractExpiries?.[s.id] || s.contractExpiry || '';
    if (cExp) {
      const d = parseFlexibleDate(cExp);
      if (d) {
        const diff = Math.ceil((d - today) / 86400000);
        if (diff <= 45) {
          alerts.push({
            level: diff <= 15 ? 'critical' : 'warning',
            category: 'Site Contract',
            title: diff < 0 ? `${s.name} Agreement EXPIRED` : `${s.name} Contract expires in ${diff}d`,
            detail: `Expiry date: ${cExp} • Prepare renewal proposal / request letter.`,
            actionLabel: isFin ? 'Request Letter' : 'Open Site',
            actionJs: isFin ? "closeModal('drawer-compliance-alerts'); switchTab('request_letter')" : `closeModal('drawer-compliance-alerts'); activeTab='attendance'; openSiteAttendance('${s.id}')`
          });
        }
      }
    }
  });

  // 5. Guard KYC & Compliance Gaps (Police Verification / UAN / ESIC / Bank)
  const activeGuards = (state.personnel || []).filter(p => (p.status || 'Active') === 'Active' && (isFin || !p.siteId || accSiteIds.has(p.siteId)));
  let missingChar = 0, missingBank = 0, missingUan = 0;
  const gapSamples = [];
  activeGuards.forEach(p => {
    const gaps = [];
    if (!p.characterCertStatus) { missingChar++; gaps.push('Police/Char Cert'); }
    if (isFin && (!p.bankAc || !p.bankIfsc)) { missingBank++; gaps.push('Bank/IFSC'); }
    if (isFin && p.epfEnabled && !p.uan) { missingUan++; gaps.push('UAN'); }
    if (gaps.length && gapSamples.length < 5) {
      gapSamples.push({ p, gaps });
    }
  });
  if (missingUan > 0) {
    alerts.push({
      level: 'critical',
      category: 'EPF UAN Missing',
      title: `${missingUan} EPF-enabled guard(s) missing 12-digit UAN`,
      detail: 'Required before generating monthly EPFO ECR .txt file.',
      actionLabel: 'Fix in Directory',
      actionJs: "closeModal('drawer-compliance-alerts'); switchTab('guards')"
    });
  }
  if (missingChar > 0) {
    alerts.push({
      level: 'warning',
      category: 'Police Verification',
      title: `${missingChar} active guard(s) missing Police / Character Certificate`,
      detail: `Sample: ${gapSamples.filter(g => g.gaps.includes('Police/Char Cert')).slice(0,3).map(g => g.p.name).join(', ')}`,
      actionLabel: isFin ? 'Guard Directory' : 'View Attendance',
      actionJs: isFin ? "closeModal('drawer-compliance-alerts'); switchTab('guards')" : "closeModal('drawer-compliance-alerts'); switchTab('attendance')"
    });
  }
  if (missingBank > 0 && isFin) {
    alerts.push({
      level: 'warning',
      category: 'Bank Details',
      title: `${missingBank} active guard(s) missing Bank A/c or IFSC`,
      detail: 'Needed for instant SBI Saral / NEFT salary disbursement.',
      actionLabel: 'Update KYC',
      actionJs: "closeModal('drawer-compliance-alerts'); switchTab('guards')"
    });
  }

  // 6. Pending Attendance Today Check
  const currYM = ymString(today);
  const tDay = today.getDate();
  const unmarkedSites = [];
  accSites.forEach(s => {
    const sh = (state.sheets || []).find(x => x.siteId === s.id && x.month === currYM);
    if (!sh || !(sh.guards || []).some(g => g.days && g.days[tDay])) {
      unmarkedSites.push(s);
    }
  });
  if (unmarkedSites.length > 0) {
    alerts.push({
      level: 'warning',
      category: 'Today Attendance',
      title: `${unmarkedSites.length} site(s) pending today's attendance (${tDay} ${today.toLocaleDateString('en-US',{month:'short'})})`,
      detail: unmarkedSites.slice(0, 4).map(s => s.name).join(', ') + (unmarkedSites.length > 4 ? '...' : ''),
      actionLabel: 'Mark Now',
      actionJs: `closeModal('drawer-compliance-alerts'); activeTab='attendance'; renderSidebar(); openSiteAttendance('${unmarkedSites[0].id}')`
    });
  }

  // 7. Shift Roster Rotation Reminders (Only for Sites with Shift Roster Enabled & 7/15-day cycle)
  getRosterEnabledSites().forEach(s => {
    const info = getSiteShiftRotationStatus(s.id, currYM);
    if (info.reminderDays > 0 && info.daysSince >= info.reminderDays) {
      alerts.push({
        level: info.daysSince >= info.reminderDays + 3 ? 'critical' : 'warning',
        category: 'Shift Change Due',
        title: `${s.name}: Shift Rotation Due (${info.daysSince}d since last change)`,
        detail: `Cycle: Every ${info.reminderDays} days • Pattern: ${info.shiftMode === '8hr' ? '8 Hrs' : (info.shiftMode === 'custom' ? 'Custom' : '12 Hrs')}`,
        actionLabel: 'Open Shift Roster',
        actionJs: `closeModal('drawer-compliance-alerts'); rosterSelectedSiteId='${s.id}'; rosterSelectedMonth='${currYM}'; switchTab('roster')`
      });
    }
  });

  return alerts;
}

function updateComplianceAlertsBadge() {
  if (!currentUser) return;
  const alerts = computeComplianceAlerts();
  const cnt = alerts.length;
  const hasCrit = alerts.some(a => a.level === 'critical');
  ['desktop-alerts-badge', 'mobile-alerts-badge'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    if (cnt > 0) {
      el.textContent = cnt > 99 ? '99+' : String(cnt);
      el.classList.remove('hidden');
      el.classList.toggle('bg-crimson-600', hasCrit);
      el.classList.toggle('bg-amber-500', !hasCrit);
    } else {
      el.classList.add('hidden');
    }
  });
}

function openComplianceDrawer() {
  openModal('drawer-compliance-alerts');
  renderComplianceDrawerBody();
}

function saveComplianceExpiryDates() {
  ensureStateCollections(state);
  const psaraEl = document.getElementById('alerts-psara-date');
  if (psaraEl) state.complianceMeta.psaraExpiry = psaraEl.value;
  document.querySelectorAll('[data-contract-site]').forEach(inp => {
    const sid = inp.getAttribute('data-contract-site');
    if (sid) state.complianceMeta.contractExpiries[sid] = inp.value;
  });
  recordPortalChange('Compliance', 'Updated PSARA / Site Contract expiry dates');
  saveState();
  updateComplianceAlertsBadge();
  renderComplianceDrawerBody();
  showToast('Compliance & Contract expiry dates saved!', 'success');
}

function renderComplianceDrawerBody() {
  const box = document.getElementById('alerts-drawer-body');
  if (!box) return;
  const allAlerts = computeComplianceAlerts();
  const filtered = alertsFilterLevel === 'ALL' ? allAlerts : allAlerts.filter(a => a.level === alertsFilterLevel);
  const critCount = allAlerts.filter(a => a.level === 'critical').length;
  const warnCount = allAlerts.filter(a => a.level === 'warning').length;
  const isAdmin = currentUser?.role === 'admin';
  const subEl = document.getElementById('alerts-drawer-sub');
  if (subEl) subEl.textContent = `${critCount} Critical • ${warnCount} Warnings • Auto-monitored live`;

  box.innerHTML = `
    <div class="flex items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
      <div class="flex gap-1.5">
        <button type="button" onclick="alertsFilterLevel='ALL'; renderComplianceDrawerBody()" class="px-2.5 py-1 rounded-lg font-bold ${alertsFilterLevel==='ALL' ? 'bg-amber-500 text-obsidian-950' : 'bg-slate-100 dark:bg-obsidian-800 text-slate-600 dark:text-slate-300'}">All (${allAlerts.length})</button>
        <button type="button" onclick="alertsFilterLevel='critical'; renderComplianceDrawerBody()" class="px-2.5 py-1 rounded-lg font-bold ${alertsFilterLevel==='critical' ? 'bg-crimson-600 text-white' : 'bg-red-50 dark:bg-crimson-600/15 text-crimson-700 dark:text-red-300'}">Critical (${critCount})</button>
        <button type="button" onclick="alertsFilterLevel='warning'; renderComplianceDrawerBody()" class="px-2.5 py-1 rounded-lg font-bold ${alertsFilterLevel==='warning' ? 'bg-amber-500 text-obsidian-950' : 'bg-amber-50 dark:bg-gold-400/10 text-amber-800 dark:text-gold-400'}">Warnings (${warnCount})</button>
      </div>
    </div>

    ${filtered.length === 0 ? `
      <div class="p-6 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-center space-y-1.5">
        <i data-lucide="check-circle-2" class="w-8 h-8 text-emerald-600 dark:text-emerald-400 mx-auto"></i>
        <div class="font-bold text-emerald-900 dark:text-emerald-200">All Clear! Zero active alerts in this filter.</div>
      </div>
    ` : filtered.map(a => `
      <div class="p-3.5 rounded-2xl border ${a.level === 'critical'
        ? 'bg-red-50/80 dark:bg-crimson-600/15 border-red-300 dark:border-crimson-600/45'
        : 'bg-amber-50/80 dark:bg-gold-400/10 border-amber-300 dark:border-gold-400/35'} space-y-2">
        <div class="flex items-start justify-between gap-2">
          <div>
            <span class="inline-block px-2 py-0.5 rounded-full text-[9.5px] font-extrabold uppercase mb-1 ${a.level === 'critical' ? 'bg-crimson-600 text-white' : 'bg-amber-500 text-obsidian-950'}">${escapeHtml(a.category)}</span>
            <div class="font-bold text-slate-900 dark:text-white leading-snug">${escapeHtml(a.title)}</div>
            <div class="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">${escapeHtml(a.detail)}</div>
          </div>
        </div>
        ${a.actionLabel ? `
          <div class="flex justify-end">
            <button type="button" onclick="${a.actionJs}" class="px-3 py-1.5 rounded-lg bg-obsidian-900 hover:bg-obsidian-800 dark:bg-gold-400 dark:hover:bg-amber-400 text-white dark:text-obsidian-950 text-[11px] font-extrabold transition">${escapeHtml(a.actionLabel)} →</button>
          </div>` : ''}
      </div>
    `).join('')}

    ${isAdmin ? `
      <details class="mt-4 p-3.5 rounded-2xl bg-slate-50 dark:bg-obsidian-950 border border-slate-200 dark:border-slate-800">
        <summary class="font-extrabold uppercase text-[11px] text-amber-700 dark:text-gold-400 cursor-pointer flex items-center justify-between">
          <span>Manage PSARA &amp; Site Contract Expiry Dates</span>
          <span class="text-[10px] text-slate-400 font-normal">Click to Edit</span>
        </summary>
        <div class="mt-3 space-y-2.5">
          <div>
            <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">N.C.S.S. PSARA License Expiry Date</label>
            <input id="alerts-psara-date" type="date" value="${escapeHtml(state.complianceMeta?.psaraExpiry || '')}" class="w-full px-3 py-2 rounded-xl bg-white dark:bg-obsidian-900 border border-slate-300 dark:border-slate-700 font-mono text-xs" />
          </div>
          <div class="space-y-2 max-h-48 overflow-y-auto pr-1">
            ${(state.sites || []).map(s => `
              <div class="flex items-center justify-between gap-2">
                <span class="font-semibold text-slate-700 dark:text-slate-300 truncate flex-1">${escapeHtml(s.name)}</span>
                <input type="date" data-contract-site="${s.id}" value="${escapeHtml(state.complianceMeta?.contractExpiries?.[s.id] || '')}" class="px-2.5 py-1.5 rounded-lg bg-white dark:bg-obsidian-900 border border-slate-300 dark:border-slate-700 font-mono text-[11px]" />
              </div>
            `).join('')}
          </div>
          <button type="button" onclick="saveComplianceExpiryDates()" class="w-full py-2 rounded-xl bg-gradient-to-r from-amber-500 to-gold-400 text-obsidian-950 font-extrabold text-xs shadow">Save Expiry Dates</button>
        </div>
      </details>
    ` : ''}
  `;
  safeIcons();
}

// =========================================================================
// 1-CLICK WHATSAPP REMINDER ENGINE
// =========================================================================
function openWhatsAppReminderForInvoice(invId) {
  const inv = (state.invoices || []).find(i => i.id === invId);
  if (!inv) { showToast('Invoice not found.', 'error'); return; }
  const site = state.sites.find(s => s.id === inv.siteId) || {};
  const st = getInvoicePaymentStats(inv);
  const bank = inv.bank || DEFAULT_BANK;
  const phone = String(site.managerWhatsapp || '').replace(/[^0-9]/g, '');
  const msg =
`Namaste ${site.managerName || 'Sir / Madam'},

Gentle payment reminder from *Navjawan Commando Security Services Pvt. Ltd. (OPC)* regarding our security services invoice for *${site.name || 'your site'}*:

• Invoice No: *${inv.billNo}*
• Billing Period: *${formatMonthLabel(inv.month)}*
• Total Billed: *₹${st.billed.toLocaleString('en-IN')}*
• Pending Balance: *₹${st.balance.toLocaleString('en-IN')}*

*Bank Details for NEFT / RTGS:*
A/C Name: Navjawan Commando Security Services Pvt. Ltd. (OPC)
Bank: ${bank.bankName}
A/C No: ${bank.acNo}
IFSC: ${bank.ifsc}

Kindly arrange to process the pending payment at your earliest convenience. Please ignore if already remitted.

Regards,
*N.C.S.S. Accounts & Command Office*
+91 9097806695`;

  document.getElementById('wa-rem-title').textContent = `Payment Reminder — ${site.name || 'Client'}`;
  document.getElementById('wa-rem-sub').textContent = `Invoice ${inv.billNo} • Pending ₹${st.balance.toLocaleString('en-IN')}`;
  document.getElementById('wa-rem-phone').value = phone;
  document.getElementById('wa-rem-msg').value = msg;
  openModal('modal-whatsapp-reminder');
}

function openWhatsAppReminderForGuard(pk, customText = '') {
  const p = getPersonnelByPK(pk);
  if (!p) return;
  const phone = String(p.phone || '').replace(/[^0-9]/g, '');
  const fullPhone = phone.length === 10 ? '91' + phone : phone;
  const bal = getGuardLedgerBalance(pk);
  const msg = customText ||
`Namaste ${p.name} (${p.code}),

Update from *N.C.S.S. Pvt. Ltd. (OPC)*:
• Rank: ${p.rank || 'S/G'}
• Pending Advance Balance: ₹${Math.max(0, bal.pendingAdvance).toLocaleString('en-IN')}
• Total Net Salary Paid (Portal): ₹${Math.max(0, bal.totalNetPaid).toLocaleString('en-IN')}

For any clarification, contact N.C.S.S. Command Office (+91 9097806695).`;

  document.getElementById('wa-rem-title').textContent = `Guard WhatsApp Update — ${p.name}`;
  document.getElementById('wa-rem-sub').textContent = `${p.code} • ${p.rank || 'S/G'}`;
  document.getElementById('wa-rem-phone').value = fullPhone;
  document.getElementById('wa-rem-msg').value = msg;
  openModal('modal-whatsapp-reminder');
}

function copyWhatsAppReminderText() {
  const msg = document.getElementById('wa-rem-msg')?.value || '';
  if (!msg) return;
  navigator.clipboard?.writeText(msg).then(() => showToast('WhatsApp message copied!', 'success')).catch(() => showToast('Select & copy text manually.', 'info'));
}

function launchWhatsAppReminder() {
  const rawPhone = (document.getElementById('wa-rem-phone')?.value || '').replace(/[^0-9]/g, '');
  const msg = document.getElementById('wa-rem-msg')?.value || '';
  const phone = rawPhone.length === 10 ? '91' + rawPhone : rawPhone;
  const url = phone
    ? `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`
    : `https://wa.me/?text=${encodeURIComponent(msg)}`;
  window.open(url, '_blank');
  recordPortalChange('WhatsApp Engine', `Opened WhatsApp reminder (${document.getElementById('wa-rem-title')?.textContent || 'Reminder'})`);
  saveState();
  closeModal('modal-whatsapp-reminder');
}

// =========================================================================
// FINANCIAL & OPERATIONAL METRICS ENGINE (SHARED BY DASHBOARD & MULTI-SITE P&L)
// =========================================================================
function computeSiteMonthPnL(siteId, ym) {
  const invs = (state.invoices || []).filter(i => i.siteId === siteId && (ym === 'ALL' || i.month === ym));
  let revenueExGst = 0, totalBilled = 0, totalGst = 0, collected = 0, pending = 0;
  invs.forEach(inv => {
    const t = inv.totals || calcInvoiceNumbers(inv);
    revenueExGst += Math.round(Number(t.taxableValue || t.subTotal) || 0);
    totalGst += Math.round(Number(t.totalGst) || 0);
    const st = getInvoicePaymentStats(inv);
    totalBilled += st.billed;
    collected += st.totalPaid;
    pending += st.balance;
  });
  // Direct client receipts without invoice
  (state.sitePayments || []).forEach(sp => {
    if (isDirectSitePaymentId(sp.invoiceId) && sp.siteId === siteId && (ym === 'ALL' || sp.month === ym)) {
      const st = getDirectSitePaymentStats(sp);
      collected += st.totalPaid;
    }
  });

  const pSheets = (state.paymentSheets || []).filter(ps => ps.siteId === siteId && (ym === 'ALL' || ps.month === ym));
  let earnedSalary = 0, empEpf = 0, empEsic = 0, dressRecovered = 0, guardCount = 0;
  pSheets.forEach(ps => {
    const dim = Math.max(1, Number(ps.monthDays) || daysInMonth(ps.month));
    (ps.rows || []).forEach(r => {
      const c = computePaymentRowAmounts(r, dim);
      earnedSalary += c.earned;
      empEpf += c.employerEpfAmt;
      empEsic += c.employerEsicAmt;
      dressRecovered += c.dressDed;
      guardCount += 1;
    });
  });

  // Fallback estimate from Attendance if Payment Sheet not yet generated
  if (pSheets.length === 0) {
    const attSheets = (state.sheets || []).filter(sh => sh.siteId === siteId && (ym === 'ALL' || sh.month === ym));
    attSheets.forEach(sh => {
      const dim = Math.max(1, daysInMonth(sh.month));
      (sh.guards || []).forEach(g => {
        const p = getPersonnelByPK(g.pk || g.id);
        const r = computeGuardRow(g);
        if (p && r.totalDuties > 0) {
          earnedSalary += Math.round((r.totalDuties / dim) * (Number(p.monthlySalary) || 0));
          guardCount += 1;
        }
      });
    });
  }

  // Company-borne uniform kit costs issued to guards at this site during period
  const kitExpense = (state.uniformInventory || []).filter(k => {
    if (k.recoveryMode !== 'Company Free Issue') return false;
    const p = getPersonnelByPK(k.pk);
    if (!p || p.siteId !== siteId) return false;
    if (ym !== 'ALL' && k.issueDate && !String(k.issueDate).startsWith(ym)) return false;
    return true;
  }).reduce((s, k) => s + ((Number(k.qty) || 1) * (Number(k.unitCost) || 0)), 0);

  const totalCost = earnedSalary + empEpf + empEsic + kitExpense;
  const baseRevenue = revenueExGst > 0 ? revenueExGst : totalBilled;
  const netProfit = baseRevenue - totalCost;
  const marginPct = baseRevenue > 0 ? Number(((netProfit / baseRevenue) * 100).toFixed(1)) : 0;

  return {
    siteId, ym, revenueExGst, totalGst, totalBilled, collected, pending,
    earnedSalary, empEpf, empEsic, kitExpense, dressRecovered,
    totalCost, netProfit, marginPct, guardCount
  };
}

// =========================================================================
// NEW MODULE A1 & A2: EXECUTIVE COMMAND DASHBOARD + ANALYTICS CHARTS
// =========================================================================
function renderCommandDashboardPage() {
  const container = document.getElementById('main-content');
  const role = currentUser.role;
  const isBI = isBranchIncharge();
  const isSup = (role === 'supervisor');
  const showFinance = isFullCompanyRole() || (isBI && (hasModulePermission('invoices') || hasModulePermission('payment') || hasModulePermission('site_payments') || hasModulePermission('advance')));
  const today = getTodayDate();
  const currYM = ymString(today);
  const tDay = today.getDate();
  const allUserSites = getAccessibleSites('ALL_RAW');
  const accSites = getAccessibleSites();
  const accSiteIds = new Set(accSites.map(s => s.id));
  const activeRegionLabel = isBI ? getUserRegionSummary() : (hqRegionFilter === 'ALL' ? 'All Regions' : hqRegionFilter);

  setHeader(
    isBI ? `Branch Command Dashboard — ${activeRegionLabel}` : (isSup ? 'Site Command Center' : 'Executive Command Dashboard'),
    isBI ? `Live ${activeRegionLabel} ledger, attendance, billing & collections`
         : (isSup ? 'Live deployment readiness, daily attendance & site compliance monitor'
                  : 'Live N.C.S.S. tactical operations, analytics charts, collections & profitability')
  );

  // Compute Core Live Metrics (Strictly scoped to accSites!)
  const scopedPeople = isFullCompanyRole() ? getAccessiblePersonnel(hqRegionFilter) : getAccessiblePersonnel();
  const activePersonnel = scopedPeople.filter(p => (p.status || 'Active') === 'Active');
  const ssCount = activePersonnel.filter(p => p.rank === 'S/S').length;
  const sgCount = activePersonnel.filter(p => (p.rank || 'S/G') !== 'S/S').length;

  let todayPresent = 0, todayExpected = 0;
  const siteComplianceArr = [];
  accSites.forEach(s => {
    const sh = (state.sheets || []).find(x => x.siteId === s.id && x.month === currYM);
    const guards = sh ? (sh.guards || []).filter(g => (g.status || 'Active') !== 'Left Site') : [];
    let markedDays = 0;
    let presentTodaySite = 0;
    if (guards.length > 0) {
      for (let d = 1; d <= tDay; d++) {
        if (guards.some(g => g.days && g.days[d])) markedDays++;
      }
      guards.forEach(g => {
        const v = g.days?.[tDay];
        if (v === 'P' || v === '2P') presentTodaySite++;
      });
      todayPresent += presentTodaySite;
      todayExpected += guards.length;
    }
    const compPct = tDay > 0 ? Math.round((markedDays / tDay) * 100) : 0;
    siteComplianceArr.push({ site: s, guardsCount: guards.length, presentToday: presentTodaySite, compPct, hasSheet: Boolean(sh) });
  });
  const todayPresentPct = todayExpected > 0 ? Math.round((todayPresent / todayExpected) * 100) : 0;

  // Financial KPIs (Strictly scoped to accSites — Dehri HQ All Regions OR selected Region OR Branch Incharge's branch!)
  let totalPendingCollection = 0, totalCollectedAll = 0, overdue30Amt = 0, overdueCount = 0;
  let currMonthProfit = 0, currMonthRev = 0, totalPendingAdvances = 0;
  if (showFinance) {
    (state.invoices || []).filter(inv => accSiteIds.has(inv.siteId)).forEach(inv => {
      const st = getInvoicePaymentStats(inv);
      totalCollectedAll += st.totalPaid;
      totalPendingCollection += st.balance;
      if (st.balance > 0) {
        const invDate = parseFlexibleDate(inv.date) || today;
        if (Math.floor((today - invDate) / 86400000) >= 30) {
          overdue30Amt += st.balance;
          overdueCount++;
        }
      }
    });
    accSites.forEach(s => {
      const pnl = computeSiteMonthPnL(s.id, currYM);
      currMonthRev += pnl.revenueExGst;
      currMonthProfit += pnl.netProfit;
    });
    const activePnlMonth = currMonthRev > 0 ? currYM : shiftMonth(currYM, -1);
    if (activePnlMonth !== currYM) {
      currMonthRev = 0; currMonthProfit = 0;
      accSites.forEach(s => {
        const pnl = computeSiteMonthPnL(s.id, activePnlMonth);
        currMonthRev += pnl.revenueExGst;
        currMonthProfit += pnl.netProfit;
      });
    }
    scopedPeople.forEach(p => {
      const b = getGuardLedgerBalance(p.pk);
      if (b.pendingAdvanceBalance > 0) totalPendingAdvances += b.pendingAdvanceBalance;
    });
  }

  const alerts = computeComplianceAlerts();
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good Morning' : (hour < 17 ? 'Good Afternoon' : 'Good Evening');
  const liveTimeStr = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });

  container.innerHTML = `
    <div class="space-y-6">
      <!-- TACTICAL OBSIDIAN + GOLD COMMAND HERO -->
      <div class="ncss-hero-mesh rounded-3xl p-5 sm:p-7 text-white border border-gold-400/35 shadow-2xl relative overflow-hidden">
        <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-5 relative z-10">
          <div class="space-y-1.5">
            <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold-400/15 border border-gold-400/40 text-gold-400 text-[10.5px] font-extrabold uppercase tracking-wider">
              <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              ${escapeHtml(activeRegionLabel)} • ${escapeHtml(getRoleDisplayName(role).toUpperCase())} • ${liveTimeStr}
            </div>
            <h1 class="font-display text-3xl sm:text-4xl font-bold uppercase tracking-wide leading-tight">
              ${greeting}, <span class="text-gold-400">${escapeHtml(currentUser.name || 'User')}</span>
            </h1>
            <p class="text-xs sm:text-sm text-slate-300 max-w-2xl">
              Monitoring <strong>${accSites.length}</strong> client site(s) in <strong>${escapeHtml(activeRegionLabel)}</strong> and <strong>${activePersonnel.length}</strong> active personnel (${ssCount} S/S, ${sgCount} S/G).
              Press <kbd class="px-1.5 py-0.5 rounded bg-white/10 border border-white/20 text-[10px] font-mono text-gold-400">Ctrl+K</kbd> anytime to jump anywhere in 1 second.
            </p>
            ${isFullCompanyRole() ? (() => {
              const regs = getAllOperationalRegions();
              return `
                <div class="flex flex-wrap items-center gap-1.5 pt-2">
                  <span class="text-[10px] font-extrabold uppercase text-slate-400 mr-1">Operational Center:</span>
                  <button type="button" onclick="setHqRegionFilter('ALL')" class="px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${hqRegionFilter==='ALL' ? 'bg-gold-400 text-obsidian-950 shadow' : 'bg-white/10 hover:bg-white/20 text-slate-200 border border-white/15'}">All Regions (${allUserSites.length})</button>
                  ${regs.map(r => {
                    const cnt = allUserSites.filter(s => getSiteRegion(s) === r).length;
                    return `<button type="button" onclick="setHqRegionFilter(${JSON.stringify(r)})" class="px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${hqRegionFilter===r ? 'bg-purple-500 text-white shadow' : 'bg-white/10 hover:bg-white/20 text-slate-200 border border-white/15'}">${escapeHtml(r)} (${cnt})</button>`;
                  }).join('')}
                </div>`;
            })() : ''}
          </div>
          <div class="flex flex-wrap gap-2 shrink-0">
            ${hasModulePermission('attendance') ? `
              <button type="button" onclick="switchTab('attendance')" class="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-gold-400 hover:from-gold-400 hover:to-amber-400 text-obsidian-950 text-xs font-extrabold shadow-lg inline-flex items-center gap-1.5 transition">
                <i data-lucide="calendar-check" class="w-4 h-4"></i> Mark Attendance
              </button>` : ''}
            ${hasModulePermission('invoices') ? `
              <button type="button" onclick="switchTab('invoices')" class="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 transition">
                <i data-lucide="file-plus-2" class="w-4 h-4 text-emerald-400"></i> Invoices
              </button>` : ''}
            ${hasModulePermission('advance') ? `
              <button type="button" onclick="openAdvanceModal()" class="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 transition">
                <i data-lucide="hand-coins" class="w-4 h-4 text-amber-300"></i> Record Advance
              </button>` : ''}
            ${hasModulePermission('site_payments') && isBI ? `
              <button type="button" onclick="switchTab('site_payments')" class="px-3.5 py-2.5 rounded-xl bg-emerald-600/85 hover:bg-emerald-600 border border-emerald-400/40 text-white text-xs font-bold inline-flex items-center gap-1.5 transition">
                <i data-lucide="landmark" class="w-4 h-4"></i> Money Received
              </button>` : ''}
            ${isFullCompanyRole() ? `
              <button type="button" onclick="openAiScannerModal('attendance')" class="px-3.5 py-2.5 rounded-xl bg-blue-600/80 hover:bg-blue-600 border border-blue-400/40 text-white text-xs font-bold inline-flex items-center gap-1.5 transition">
                <i data-lucide="sparkles" class="w-4 h-4"></i> AI Scan
              </button>` : `
              <button type="button" onclick="openComplianceDrawer()" class="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 transition">
                <i data-lucide="bell" class="w-4 h-4 text-gold-400"></i> View Alerts
              </button>`}
          </div>
        </div>
      </div>

      <!-- LIVE ANIMATED KPI CARDS -->
      <div class="grid grid-cols-2 ${!showFinance ? 'lg:grid-cols-3' : 'lg:grid-cols-5'} gap-3.5">
        <div onclick="switchTab('${hasModulePermission('guards') ? 'guards' : 'attendance'}')" class="cursor-pointer ncss-glass ncss-kpi-card rounded-2xl p-4 border-l-4 border-l-amber-500">
          <div class="flex items-center justify-between text-[10.5px] font-extrabold uppercase text-slate-500 dark:text-slate-400">
            <span>Active Strength</span>
            <i data-lucide="users" class="w-4 h-4 text-amber-500"></i>
          </div>
          <div class="font-display text-3xl font-bold text-slate-900 dark:text-white mt-1.5" data-countup="${activePersonnel.length}">${activePersonnel.length}</div>
          <div class="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-semibold">${ssCount} S/S &bull; ${sgCount} S/G &bull; ${accSites.length} Sites</div>
        </div>

        <div onclick="switchTab('attendance')" class="cursor-pointer ncss-glass ncss-kpi-card rounded-2xl p-4 border-l-4 border-l-emerald-500">
          <div class="flex items-center justify-between text-[10.5px] font-extrabold uppercase text-slate-500 dark:text-slate-400">
            <span>Today Present %</span>
            <i data-lucide="activity" class="w-4 h-4 text-emerald-500"></i>
          </div>
          <div class="font-display text-3xl font-bold text-emerald-600 dark:text-emerald-400 mt-1.5" data-countup="${todayPresentPct}" data-suffix="%">${todayPresentPct}%</div>
          <div class="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-semibold">${todayPresent} / ${todayExpected || activePersonnel.length} marked today</div>
        </div>

        ${showFinance ? `
          <div onclick="if(hasModulePermission('site_payments')) switchTab('site_payments')" class="cursor-pointer ncss-glass ncss-kpi-card rounded-2xl p-4 border-l-4 border-l-crimson-500">
            <div class="flex items-center justify-between text-[10.5px] font-extrabold uppercase text-slate-500 dark:text-slate-400">
              <span>Pending Collection</span>
              <i data-lucide="landmark" class="w-4 h-4 text-crimson-500"></i>
            </div>
            <div class="font-display text-3xl font-bold text-crimson-600 dark:text-red-400 mt-1.5" data-countup="${Math.round(totalPendingCollection)}" data-prefix="₹">₹${Math.round(totalPendingCollection).toLocaleString('en-IN')}</div>
            <div class="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-semibold">${overdueCount} bill(s) 30+ days overdue</div>
          </div>

          <div onclick="if(hasModulePermission('pnl')) switchTab('pnl'); else if(hasModulePermission('site_payments')) switchTab('site_payments')" class="cursor-pointer ncss-glass ncss-kpi-card rounded-2xl p-4 border-l-4 border-l-blue-500">
            <div class="flex items-center justify-between text-[10.5px] font-extrabold uppercase text-slate-500 dark:text-slate-400">
              <span>Est. Monthly Margin</span>
              <i data-lucide="trending-up" class="w-4 h-4 text-blue-500"></i>
            </div>
            <div class="font-display text-3xl font-bold ${currMonthProfit >= 0 ? 'text-blue-600 dark:text-blue-400' : 'text-crimson-600 dark:text-red-400'} mt-1.5" data-countup="${Math.round(currMonthProfit)}" data-prefix="₹">₹${Math.round(currMonthProfit).toLocaleString('en-IN')}</div>
            <div class="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-semibold">Click for Site-Wise P&amp;L →</div>
          </div>

          <div onclick="if(hasModulePermission('advance')) switchTab('advance')" class="cursor-pointer ncss-glass ncss-kpi-card rounded-2xl p-4 border-l-4 border-l-purple-500 col-span-2 lg:col-span-1">
            <div class="flex items-center justify-between text-[10.5px] font-extrabold uppercase text-slate-500 dark:text-slate-400">
              <span>Pending Advances</span>
              <i data-lucide="hand-coins" class="w-4 h-4 text-purple-500"></i>
            </div>
            <div class="font-display text-3xl font-bold text-purple-600 dark:text-purple-400 mt-1.5" data-countup="${Math.round(totalPendingAdvances)}" data-prefix="₹">₹${Math.round(totalPendingAdvances).toLocaleString('en-IN')}</div>
            <div class="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-semibold">Auto-deducted in payroll</div>
          </div>
        ` : `
          <div onclick="openComplianceDrawer()" class="cursor-pointer ncss-glass ncss-kpi-card rounded-2xl p-4 border-l-4 border-l-crimson-500 col-span-2 lg:col-span-1">
            <div class="flex items-center justify-between text-[10.5px] font-extrabold uppercase text-slate-500 dark:text-slate-400">
              <span>Active Alerts</span>
              <i data-lucide="bell-ring" class="w-4 h-4 text-crimson-500"></i>
            </div>
            <div class="font-display text-3xl font-bold text-crimson-600 dark:text-red-400 mt-1.5" data-countup="${alerts.length}">${alerts.length}</div>
            <div class="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-semibold">Tap to view pending items</div>
          </div>
        `}
      </div>

      <!-- INTERACTIVE VISUAL ANALYTICS CHARTS (A2) -->
      ${showFinance ? `
        <div class="grid lg:grid-cols-12 gap-4">
          <!-- Chart 1: Revenue vs Salary vs Net Profit (6 Months) -->
          <div class="lg:col-span-5 ncss-glass rounded-2xl p-5 flex flex-col">
            <div class="flex items-center justify-between mb-3">
              <div>
                <h3 class="font-display text-lg font-bold uppercase text-slate-900 dark:text-white leading-none">Revenue vs. Salary vs. Profit</h3>
                <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">6-Month Financial Trend (Ex-GST Revenue &amp; Net Margin)</p>
              </div>
              ${hasModulePermission('pnl') ? `<button type="button" onclick="switchTab('pnl')" class="text-[11px] font-bold text-amber-600 dark:text-gold-400 hover:underline">Full P&amp;L →</button>` : ''}
            </div>
            <div class="relative h-60 flex-1"><canvas id="dash-chart-trend"></canvas></div>
          </div>

          <!-- Chart 2: Site-Wise Attendance Compliance Gauge (Auto-Scaled Scrollable — Zero Bar Collapse!) -->
          <div class="lg:col-span-4 ncss-glass rounded-2xl p-5 flex flex-col">
            <div class="flex items-center justify-between gap-2 mb-3">
              <div class="min-w-0">
                <h3 class="font-display text-lg font-bold uppercase text-slate-900 dark:text-white leading-none">Attendance Compliance</h3>
                <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">${formatMonthLabel(currYM)} Daily Marking %${siteComplianceArr.length > 8 ? ' • Scroll to view all ' + siteComplianceArr.length : ' by Site'}</p>
              </div>
              <span class="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-[10px] font-extrabold shrink-0">${siteComplianceArr.length} Sites &bull; Live</span>
            </div>
            <div class="max-h-[268px] overflow-y-auto pr-1 flex-1">
              <div class="relative w-full" style="height:${Math.max(225, siteComplianceArr.length * 28 + 34)}px"><canvas id="dash-chart-att"></canvas></div>
            </div>
          </div>

          <!-- Chart 3: Client Collection Health Donut -->
          <div class="lg:col-span-3 ncss-glass rounded-2xl p-5 flex flex-col">
            <div class="mb-3">
              <h3 class="font-display text-lg font-bold uppercase text-slate-900 dark:text-white leading-none">Client Collections</h3>
              <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Collected vs Pending vs Overdue</p>
            </div>
            <div class="relative h-60 flex-1"><canvas id="dash-chart-donut"></canvas></div>
          </div>
        </div>
      ` : `
        <div class="ncss-glass rounded-2xl p-5">
          <div class="flex items-center justify-between mb-3">
            <div>
              <h3 class="font-display text-lg font-bold uppercase text-slate-900 dark:text-white leading-none">My Sites Attendance Compliance</h3>
              <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">${formatMonthLabel(currYM)} Daily Attendance Reporting Progress</p>
            </div>
          </div>
          <div class="max-h-[300px] overflow-y-auto pr-1">
            <div class="relative w-full" style="height:${Math.max(220, siteComplianceArr.length * 28 + 34)}px"><canvas id="dash-chart-att"></canvas></div>
          </div>
        </div>
      `}

      <!-- SITE READINESS GRID + ALERTS & ACTIVITY PULSE -->
      <div class="grid lg:grid-cols-12 gap-4">
        <div class="lg:col-span-8 ncss-glass rounded-2xl p-5 space-y-3.5">
          <div class="flex items-center justify-between">
            <div>
              <h3 class="font-display text-xl font-bold uppercase text-slate-900 dark:text-white leading-none">Live Site Operations Matrix</h3>
              <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Instant status across all ${accSites.length} active deployment sites</p>
            </div>
            <button type="button" onclick="switchTab('attendance')" class="px-3 py-1.5 rounded-xl bg-amber-100 dark:bg-gold-400/15 text-amber-900 dark:text-gold-400 text-xs font-bold">All Sites →</button>
          </div>
          <div class="grid sm:grid-cols-2 gap-3">
            ${siteComplianceArr.map(item => {
              const s = item.site;
              const sitePendingInvs = showFinance ? (state.invoices || []).filter(i => i.siteId === s.id && getInvoicePaymentStats(i).balance > 0) : [];
              const sitePendingAmt = sitePendingInvs.reduce((sum, i) => sum + getInvoicePaymentStats(i).balance, 0);
              const latestPendingInv = sitePendingInvs[0];
              return `
                <div class="p-4 rounded-2xl bg-slate-50/90 dark:bg-obsidian-950/80 border border-slate-200 dark:border-slate-800 hover:border-amber-400 transition flex flex-col justify-between gap-3">
                  <div class="flex items-start justify-between gap-2">
                    <div class="min-w-0">
                      <div class="font-bold text-sm text-slate-900 dark:text-white truncate">${escapeHtml(s.name)}</div>
                      <div class="text-[11px] text-slate-500 truncate"><span class="font-bold text-purple-600 dark:text-purple-300">${escapeHtml(getSiteRegion(s))}</span> &bull; ${escapeHtml(s.city || '')}</div>
                    </div>
                    <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${item.compPct >= 80 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300' : (item.compPct >= 40 ? 'bg-amber-100 text-amber-800 dark:bg-gold-400/20 dark:text-gold-400' : 'bg-red-100 text-crimson-700 dark:bg-crimson-600/20 dark:text-red-300')}">${item.compPct}% Marked</span>
                  </div>
                  <div class="w-full h-1.5 rounded-full bg-slate-200 dark:bg-obsidian-800 overflow-hidden">
                    <div class="h-full rounded-full ${item.compPct >= 80 ? 'bg-emerald-500' : (item.compPct >= 40 ? 'bg-amber-500' : 'bg-crimson-500')}" style="width:${Math.min(100, item.compPct)}%"></div>
                  </div>
                  <div class="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300">
                    <span>Today: <strong>${item.presentToday}/${item.guardsCount}</strong> Present</span>
                    ${showFinance ? `<span class="${sitePendingAmt > 0 ? 'text-crimson-600 dark:text-red-400 font-bold' : 'text-emerald-600 dark:text-emerald-400 font-bold'}">${sitePendingAmt > 0 ? 'Due ₹' + sitePendingAmt.toLocaleString('en-IN') : 'All Cleared'}</span>` : ''}
                  </div>
                  <div class="flex flex-wrap gap-1.5 pt-1 border-t border-slate-200/70 dark:border-slate-800">
                    <button type="button" onclick="activeTab='attendance'; renderSidebar(); openSiteAttendance('${s.id}')" class="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-gold-400 text-obsidian-950 text-[10.5px] font-extrabold">Attendance</button>
                    ${s.shiftRosterEnabled ? `<button type="button" onclick="rosterSelectedSiteId='${s.id}'; rosterSelectedMonth='${currYM}'; switchTab('roster')" class="px-2.5 py-1 rounded-lg bg-blue-100 hover:bg-blue-600 text-blue-800 hover:text-white dark:bg-blue-500/20 dark:text-blue-300 text-[10.5px] font-bold transition">Shift Roster</button>` : ''}
                    ${showFinance && latestPendingInv ? `<button type="button" onclick="openWhatsAppReminderForInvoice('${latestPendingInv.id}')" class="px-2.5 py-1 rounded-lg bg-emerald-100 hover:bg-emerald-600 text-emerald-800 hover:text-white dark:bg-emerald-500/20 dark:text-emerald-300 text-[10.5px] font-bold transition">WhatsApp Remind</button>` : ''}
                  </div>
                </div>`;
            }).join('')}
          </div>
        </div>

        <!-- RIGHT COLUMN: COMPLIANCE ALERTS PULSE + RECENT ACTIVITY -->
        <div class="lg:col-span-4 space-y-4">
          <div class="ncss-glass rounded-2xl p-5 space-y-3">
            <div class="flex items-center justify-between">
              <h3 class="font-display text-lg font-bold uppercase text-slate-900 dark:text-white leading-none flex items-center gap-1.5">
                <i data-lucide="shield-alert" class="w-4 h-4 text-amber-500"></i> Priority Alerts (${alerts.length})
              </h3>
              <button type="button" onclick="openComplianceDrawer()" class="text-[11px] font-bold text-amber-600 dark:text-gold-400 hover:underline">View All</button>
            </div>
            <div class="space-y-2 max-h-56 overflow-y-auto pr-1">
              ${alerts.length === 0
                ? `<div class="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 text-xs font-semibold">Zero pending alerts! Operations running smoothly.</div>`
                : alerts.slice(0, 4).map(a => `
                  <div class="p-2.5 rounded-xl border text-xs ${a.level === 'critical' ? 'bg-red-50 dark:bg-crimson-600/15 border-red-200 dark:border-crimson-600/40' : 'bg-amber-50 dark:bg-gold-400/10 border-amber-200 dark:border-gold-400/30'}">
                    <div class="font-bold text-slate-900 dark:text-white leading-snug">${escapeHtml(a.title)}</div>
                    <div class="text-[10.5px] text-slate-500 dark:text-slate-300 mt-0.5 truncate">${escapeHtml(a.detail)}</div>
                  </div>`).join('')}
            </div>
          </div>

          ${hasModulePermission('audit') ? `
            <div class="ncss-glass rounded-2xl p-5 space-y-3">
              <div class="flex items-center justify-between">
                <h3 class="font-display text-lg font-bold uppercase text-slate-900 dark:text-white leading-none flex items-center gap-1.5">
                  <i data-lucide="activity" class="w-4 h-4 text-blue-500"></i> Recent Activity Feed
                </h3>
                <button type="button" onclick="switchTab('audit')" class="text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:underline">Full Audit →</button>
              </div>
              <div class="space-y-2 max-h-52 overflow-y-auto pr-1 text-xs">
                ${(state.changeLog || []).slice(0, 5).map(c => `
                  <div class="p-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-200/70 dark:border-slate-800">
                    <div class="flex items-center justify-between gap-2">
                      <span class="font-bold text-[11px] truncate">${escapeHtml(c.by)}</span>
                      <span class="text-[9.5px] font-mono text-slate-400 shrink-0">${escapeHtml(c.at)}</span>
                    </div>
                    <div class="text-[11px] text-slate-600 dark:text-slate-300 truncate mt-0.5">${escapeHtml(c.action)}</div>
                  </div>
                `).join('') || '<div class="text-slate-400 text-center py-4">No recent changes logged yet.</div>'}
              </div>
            </div>
          ` : ''}
        </div>
      </div>
    </div>`;

  animateKpiCounters();

  // Render Interactive Chart.js Analytics
  const isDark = document.documentElement.classList.contains('dark');
  const txtClr = isDark ? '#CBD5E1' : '#334155';
  const gridClr = isDark ? 'rgba(51,65,85,0.45)' : 'rgba(203,213,225,0.65)';

  if (typeof Chart !== 'undefined') {
    // Chart 2: Attendance Compliance Gauge (Dynamic Spacing + Scrollable — Zero Overlap!)
    const attCanvas = document.getElementById('dash-chart-att');
    if (attCanvas) {
      activeCharts.dashAtt = new Chart(attCanvas, {
        type: 'bar',
        data: {
          labels: siteComplianceArr.map(x => x.site.name.length > 21 ? x.site.name.slice(0, 20) + '…' : x.site.name),
          datasets: [{
            label: 'Marked %',
            data: siteComplianceArr.map(x => x.compPct),
            backgroundColor: siteComplianceArr.map(x => x.compPct >= 80 ? '#10B981' : (x.compPct >= 40 ? '#F5B82E' : '#EF4444')),
            borderRadius: 6,
            maxBarThickness: 15,
            barPercentage: 0.72,
            categoryPercentage: 0.78,
            minBarLength: 5
          }]
        },
        options: {
          indexAxis: 'y',
          responsive: true,
          maintainAspectRatio: false,
          animation: { duration: 280 },
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                title: (items) => {
                  const idx = items?.[0]?.dataIndex ?? 0;
                  return siteComplianceArr[idx]?.site?.name || '';
                },
                label: (ctx) => {
                  const item = siteComplianceArr[ctx.dataIndex];
                  return ` ${ctx.raw}% Marked • Today: ${item?.presentToday || 0}/${item?.guardsCount || 0} Present`;
                }
              }
            }
          },
          scales: {
            x: { min: 0, max: 100, ticks: { color: txtClr, font: { size: 10 }, callback: v => v + '%' }, grid: { color: gridClr } },
            y: { ticks: { color: txtClr, autoSkip: false, font: { size: 10, weight: 'bold' } }, grid: { display: false } }
          }
        }
      });
    }

    if (showFinance) {
      // Chart 1: 6-Month Revenue vs Salary vs Profit
      const months6 = [];
      for (let i = 5; i >= 0; i--) months6.push(shiftMonth(currYM, -i));
      const revArr = [], salArr = [], profArr = [];
      months6.forEach(ym => {
        let r = 0, sCost = 0, pNet = 0;
        accSites.forEach(site => {
          const p = computeSiteMonthPnL(site.id, ym);
          r += p.revenueExGst;
          sCost += p.totalCost;
          pNet += p.netProfit;
        });
        revArr.push(r); salArr.push(sCost); profArr.push(pNet);
      });
      const trendCanvas = document.getElementById('dash-chart-trend');
      if (trendCanvas) {
        activeCharts.dashTrend = new Chart(trendCanvas, {
          type: 'bar',
          data: {
            labels: months6.map(ym => {
              const [y, m] = ym.split('-').map(Number);
              return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'short' });
            }),
            datasets: [
              { label: 'Revenue (Ex-GST)', data: revArr, backgroundColor: 'rgba(59,130,246,0.78)', borderRadius: 6 },
              { label: 'Payroll + EPF/ESIC', data: salArr, backgroundColor: 'rgba(245,184,46,0.82)', borderRadius: 6 },
              { label: 'Net Profit', data: profArr, type: 'line', borderColor: '#10B981', backgroundColor: '#10B981', tension: 0.35, borderWidth: 2.5, pointRadius: 4 }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { labels: { color: txtClr, boxWidth: 10, font: { size: 10 } } } },
            scales: {
              x: { ticks: { color: txtClr, autoSkip: false, maxRotation: 30, font: { size: 10 } }, grid: { display: false } },
              y: { ticks: { color: txtClr, callback: v => '₹' + Math.round(v / 1000) + 'k' }, grid: { color: gridClr } }
            }
          }
        });
      }

      // Chart 3: Collection Health Donut
      const donutCanvas = document.getElementById('dash-chart-donut');
      const normalPending = Math.max(0, totalPendingCollection - overdue30Amt);
      if (donutCanvas) {
        activeCharts.dashDonut = new Chart(donutCanvas, {
          type: 'doughnut',
          data: {
            labels: ['Collected', 'Pending (<30d)', 'Overdue (30d+)'],
            datasets: [{
              data: [Math.round(totalCollectedAll), Math.round(normalPending), Math.round(overdue30Amt)],
              backgroundColor: ['#10B981', '#F5B82E', '#EF4444'],
              borderWidth: 0,
              hoverOffset: 6
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '66%',
            plugins: {
              legend: { position: 'bottom', labels: { color: txtClr, boxWidth: 10, font: { size: 10 } } }
            }
          }
        });
      }
    }
  }
}


// =========================================================================
// SITE-OPT-IN MONTHLY SHIFT ROSTER ENGINE (8h/12h TIMING + 7/15-DAY REMINDER + LIVE ADMIN/SUPERVISOR SYNC)
// =========================================================================
let rosterSelectedSiteId = '';
let rosterSelectedMonth = ymString(getTodayDate());
let rosterSearchQuery = '';

const ROSTER_SLOT_PRESETS = {
  '12hr': [
    { slot: 'Day Shift', hours: '12 Hrs', timing: '08:00 AM - 08:00 PM' },
    { slot: 'Night Shift', hours: '12 Hrs', timing: '08:00 PM - 08:00 AM' },
    { slot: 'Weekly Off', hours: 'Off', timing: 'Rest / Reliever' }
  ],
  '8hr': [
    { slot: 'Morning (Shift A)', hours: '8 Hrs', timing: '06:00 AM - 02:00 PM' },
    { slot: 'Afternoon (Shift B)', hours: '8 Hrs', timing: '02:00 PM - 10:00 PM' },
    { slot: 'Night (Shift C)', hours: '8 Hrs', timing: '10:00 PM - 06:00 AM' },
    { slot: 'Weekly Off', hours: 'Off', timing: 'Rest / Reliever' }
  ],
  'custom': [
    { slot: 'Day Shift', hours: '12 Hrs', timing: '07:00 AM - 07:00 PM' },
    { slot: 'Night Shift', hours: '12 Hrs', timing: '07:00 PM - 07:00 AM' },
    { slot: 'Morning (Shift A)', hours: '8 Hrs', timing: '06:00 AM - 02:00 PM' },
    { slot: 'Afternoon (Shift B)', hours: '8 Hrs', timing: '02:00 PM - 10:00 PM' },
    { slot: 'Night (Shift C)', hours: '8 Hrs', timing: '10:00 PM - 06:00 AM' },
    { slot: '24 Hrs Duty', hours: '24 Hrs', timing: '08:00 AM - 08:00 AM (24h)' },
    { slot: 'Weekly Off', hours: 'Off', timing: 'Rest / Reliever' },
    { slot: 'Custom Shift', hours: 'Custom', timing: '09:00 AM - 06:00 PM' }
  ]
};

function toggleSiteModalRosterConfig() {
  const cb = document.getElementById('site-roster-enabled');
  const box = document.getElementById('site-roster-config-box');
  if (cb && box) box.classList.toggle('hidden', !cb.checked);
}

function getRosterEnabledSites() {
  return getAccessibleSites().filter(s => Boolean(s.shiftRosterEnabled));
}

function getRosterKey(siteId, ym) {
  return `${siteId}__${ym}`;
}

function getOrInitMonthlyRoster(siteId, ym, createIfMissing = false) {
  ensureStateCollections(state);
  const key = getRosterKey(siteId, ym);
  let obj = state.shiftRosters[key];
  const site = state.sites.find(s => s.id === siteId) || {};
  if (!obj) {
    const fresh = {
      siteId,
      month: ym,
      shiftMode: site.shiftRosterMode || '12hr',
      reminderDays: site.shiftRosterReminderDays !== undefined ? Number(site.shiftRosterReminderDays) : 15,
      lastRotatedDate: `${ym}-01`,
      removedPks: [],
      entries: {},
      lastSavedBy: '',
      lastSavedRole: '',
      lastSavedAt: '',
      revision: 0
    };
    if (createIfMissing) {
      state.shiftRosters[key] = fresh;
    }
    return fresh;
  }
  if (!obj.entries || typeof obj.entries !== 'object') obj.entries = {};
  if (!Array.isArray(obj.removedPks)) obj.removedPks = [];
  if (!obj.shiftMode) obj.shiftMode = site.shiftRosterMode || '12hr';
  if (obj.reminderDays === undefined || obj.reminderDays === null) {
    obj.reminderDays = site.shiftRosterReminderDays !== undefined ? Number(site.shiftRosterReminderDays) : 15;
  }
  if (!obj.lastRotatedDate) obj.lastRotatedDate = `${ym}-01`;
  return obj;
}

function getSiteShiftRotationStatus(siteId, ym) {
  const r = getOrInitMonthlyRoster(siteId, ym, false);
  const reminderDays = Number(r.reminderDays) || 0;
  const lastD = parseFlexibleDate(r.lastRotatedDate) || parseFlexibleDate(`${ym}-01`) || getTodayDate();
  const today = getTodayDate();
  const daysSince = Math.max(0, Math.floor((today - lastD) / 86400000));
  const daysLeft = reminderDays > 0 ? Math.max(0, reminderDays - daysSince) : null;
  const isDue = reminderDays > 0 && daysSince >= reminderDays;
  const isSoon = reminderDays > 0 && !isDue && daysLeft <= 2;
  const nextDateObj = new Date(lastD.getFullYear(), lastD.getMonth(), lastD.getDate() + reminderDays);
  const nextDateStr = reminderDays > 0 ? nextDateObj.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Off';
  return { reminderDays, shiftMode: r.shiftMode, lastRotatedDate: r.lastRotatedDate, daysSince, daysLeft, isDue, isSoon, nextDateStr };
}

function countDueShiftRotations() {
  const currYM = ymString(getTodayDate());
  return getRosterEnabledSites().filter(s => getSiteShiftRotationStatus(s.id, currYM).isDue).length;
}

// Pull ALL Active Guards (S/G) and Supervisors (S/S) of that Site for that Month
function getActiveStaffForSiteMonthRoster(siteId, ym) {
  const roster = getOrInitMonthlyRoster(siteId, ym, false);
  const removedSet = new Set(roster.removedPks || []);
  const staffMap = new Map();

  // 1. Pull from this site + month's Attendance Sheet first (active personnel for that month)
  const attSheet = (state.sheets || []).find(sh => sh.siteId === siteId && sh.month === ym);
  if (attSheet && Array.isArray(attSheet.guards)) {
    attSheet.guards.forEach(g => {
      const rg = resolveGuard(g);
      const status = rg.status || 'Active';
      if (status === 'Left Site') return;
      if (!staffMap.has(rg.pk)) {
        staffMap.set(rg.pk, {
          pk: rg.pk,
          code: rg.code || '',
          name: rg.name || 'Unnamed',
          rank: rg.rank || 'S/G',
          phone: rg.phone || '',
          status: 'Active',
          source: 'Attendance'
        });
      }
    });
  }

  // 2. Merge active Master Personnel assigned to this site (so newly joined active staff also appear)
  (state.personnel || []).forEach(p => {
    if (p.siteId !== siteId) return;
    if ((p.status || 'Active') !== 'Active') return;
    if (!staffMap.has(p.pk)) {
      staffMap.set(p.pk, {
        pk: p.pk,
        code: p.code || '',
        name: p.name || 'Unnamed',
        rank: p.rank || 'S/G',
        phone: p.phone || '',
        status: 'Active',
        source: 'Directory'
      });
    }
  });

  // 3. Also include any manually added personnel already stored in roster.entries (unless removed)
  Object.keys(roster.entries || {}).forEach(pk => {
    if (removedSet.has(pk) || staffMap.has(pk)) return;
    const p = getPersonnelByPK(pk);
    if (p && (p.status || 'Active') === 'Active') {
      staffMap.set(pk, {
        pk: p.pk,
        code: p.code || '',
        name: p.name || 'Unnamed',
        rank: p.rank || 'S/G',
        phone: p.phone || '',
        status: 'Active',
        source: 'Added'
      });
    }
  });

  const allStaff = Array.from(staffMap.values());
  const activeList = allStaff
    .filter(x => !removedSet.has(x.pk))
    .sort((a, b) => {
      // Supervisors (S/S) first, then Guards (S/G) alphabetically
      if (a.rank === 'S/S' && b.rank !== 'S/S') return -1;
      if (a.rank !== 'S/S' && b.rank === 'S/S') return 1;
      return a.name.localeCompare(b.name);
    });
  const removedList = Array.from(removedSet)
    .map(pk => {
      const fromMap = staffMap.get(pk);
      if (fromMap) return fromMap;
      const p = getPersonnelByPK(pk);
      return p ? { pk: p.pk, code: p.code || '', name: p.name, rank: p.rank || 'S/G', phone: p.phone || '' } : null;
    })
    .filter(Boolean);

  return { activeList, removedList };
}

function getDefaultRosterEntryForIndex(shiftMode, rank, idx) {
  const presets = ROSTER_SLOT_PRESETS[shiftMode] || ROSTER_SLOT_PRESETS['12hr'];
  const workingPresets = presets.filter(p => p.hours !== 'Off');
  const pick = workingPresets[idx % Math.max(1, workingPresets.length)] || { slot: 'Day Shift', hours: '12 Hrs', timing: '08:00 AM - 08:00 PM' };
  return {
    shiftHours: pick.hours,
    shiftSlot: pick.slot,
    timing: pick.timing,
    post: rank === 'S/S' ? 'Site Supervision / Patrol' : 'Main Gate',
    notes: ''
  };
}

function markRosterDirty() {
  ensureDirtySnapshot('roster');
  rosterDirtyCount += 1;
  const badge = document.getElementById('roster-unsaved-badge');
  if (badge) {
    badge.textContent = `${rosterDirtyCount} Unsaved Change${rosterDirtyCount === 1 ? '' : 's'} — Click Save`;
    badge.classList.remove('hidden');
  }
  const saveBtn = document.getElementById('roster-save-btn');
  if (saveBtn) saveBtn.classList.add('ring-2', 'ring-amber-300', 'animate-pulse');
}

function updateRosterMetaField(siteId, ym, field, val) {
  ensureDirtySnapshot('roster');
  const r = getOrInitMonthlyRoster(siteId, ym, true);
  if (field === 'reminderDays') {
    r.reminderDays = Number(val) || 0;
    const site = state.sites.find(s => s.id === siteId);
    if (site) site.shiftRosterReminderDays = r.reminderDays;
  } else if (field === 'shiftMode') {
    r.shiftMode = val;
    const site = state.sites.find(s => s.id === siteId);
    if (site) site.shiftRosterMode = val;
  } else {
    r[field] = val;
  }
  markRosterDirty();
  renderShiftRosterPage();
}

function updateRosterGuardField(siteId, ym, pk, field, val, idx = 0) {
  ensureDirtySnapshot('roster');
  const r = getOrInitMonthlyRoster(siteId, ym, true);
  const p = getPersonnelByPK(pk);
  if (!r.entries[pk]) {
    r.entries[pk] = getDefaultRosterEntryForIndex(r.shiftMode, p?.rank || 'S/G', idx);
  }
  r.entries[pk][field] = val;

  // Auto-sync timing & hours when user changes shiftSlot or shiftHours
  if (field === 'shiftSlot') {
    const allPresets = [...ROSTER_SLOT_PRESETS['12hr'], ...ROSTER_SLOT_PRESETS['8hr'], ...ROSTER_SLOT_PRESETS['custom']];
    const match = (ROSTER_SLOT_PRESETS[r.shiftMode] || []).find(x => x.slot === val) || allPresets.find(x => x.slot === val);
    if (match) {
      r.entries[pk].shiftHours = match.hours;
      r.entries[pk].timing = match.timing;
    }
    markRosterDirty();
    renderShiftRosterPage();
    return;
  }
  if (field === 'shiftHours') {
    if (val === '8 Hrs' && !r.entries[pk].timing.includes('02:00') && !r.entries[pk].timing.includes('10:00') && !r.entries[pk].timing.includes('06:00')) {
      r.entries[pk].shiftSlot = 'Morning (Shift A)';
      r.entries[pk].timing = '06:00 AM - 02:00 PM';
    } else if (val === '12 Hrs') {
      if (r.entries[pk].shiftSlot.includes('Night')) {
        r.entries[pk].shiftSlot = 'Night Shift';
        r.entries[pk].timing = '08:00 PM - 08:00 AM';
      } else {
        r.entries[pk].shiftSlot = 'Day Shift';
        r.entries[pk].timing = '08:00 AM - 08:00 PM';
      }
    } else if (val === '24 Hrs') {
      r.entries[pk].shiftSlot = '24 Hrs Duty';
      r.entries[pk].timing = '08:00 AM - 08:00 AM (24h)';
    } else if (val === 'Off') {
      r.entries[pk].shiftSlot = 'Weekly Off';
      r.entries[pk].timing = 'Rest / Reliever';
    }
    markRosterDirty();
    renderShiftRosterPage();
    return;
  }
  markRosterDirty();
}

function applyShiftPatternToAll(siteId, ym) {
  ensureDirtySnapshot('roster');
  const r = getOrInitMonthlyRoster(siteId, ym, true);
  const { activeList } = getActiveStaffForSiteMonthRoster(siteId, ym);
  activeList.forEach((g, idx) => {
    const cur = r.entries[g.pk] || {};
    const def = getDefaultRosterEntryForIndex(r.shiftMode, g.rank, idx);
    r.entries[g.pk] = {
      ...def,
      post: cur.post || def.post,
      notes: cur.notes || ''
    };
  });
  markRosterDirty();
  renderShiftRosterPage();
  showToast(`Applied ${r.shiftMode === '8hr' ? '8 Hrs (3-Shift)' : '12 Hrs (Day/Night)'} pattern to all ${activeList.length} active staff! Click Save to sync.`, 'info');
}

function rotateAllShiftsNow(siteId, ym) {
  ensureDirtySnapshot('roster');
  const r = getOrInitMonthlyRoster(siteId, ym, true);
  const { activeList } = getActiveStaffForSiteMonthRoster(siteId, ym);
  const mode = r.shiftMode === '8hr' ? '8hr' : '12hr';
  const cycle = (ROSTER_SLOT_PRESETS[mode] || ROSTER_SLOT_PRESETS['12hr']).filter(x => x.hours !== 'Off');

  activeList.forEach((g, idx) => {
    const cur = r.entries[g.pk] || getDefaultRosterEntryForIndex(r.shiftMode, g.rank, idx);
    if (cur.shiftHours === 'Off' || cur.shiftSlot === 'Weekly Off') return;
    const curPos = cycle.findIndex(c => c.slot === cur.shiftSlot);
    const nextPreset = cycle[(curPos >= 0 ? curPos + 1 : 0) % cycle.length];
    r.entries[g.pk] = {
      ...cur,
      shiftHours: nextPreset.hours,
      shiftSlot: nextPreset.slot,
      timing: nextPreset.timing
    };
  });
  r.lastRotatedDate = getTodayDate().toLocaleDateString('en-CA');
  markRosterDirty();
  renderShiftRosterPage();
  showToast('All guard & supervisor shifts rotated & reminder timer reset! Click "Save & Sync" so Admin & Supervisor see it.', 'success');
}

function markShiftRotationDone(siteId, ym) {
  ensureDirtySnapshot('roster');
  const r = getOrInitMonthlyRoster(siteId, ym, true);
  r.lastRotatedDate = getTodayDate().toLocaleDateString('en-CA');
  markRosterDirty();
  saveShiftRosterChanges(false);
}

function deleteGuardFromShiftRoster(siteId, ym, pk) {
  const p = getPersonnelByPK(pk);
  const gName = p ? p.name : 'this guard';
  if (!confirm(`Remove ${gName} from ${formatMonthLabel(ym)} Shift Roster?\n\n(Note: This only removes them from this month's shift roster — their Guard Directory & Attendance records stay safe.)`)) return;
  ensureDirtySnapshot('roster');
  const r = getOrInitMonthlyRoster(siteId, ym, true);
  if (!r.removedPks.includes(pk)) r.removedPks.push(pk);
  delete r.entries[pk];
  markRosterDirty();
  renderShiftRosterPage();
  showToast(`${gName} removed from this month's roster. Click "Save & Sync" to confirm.`, 'info');
}

function restoreGuardToShiftRoster(siteId, ym, pk) {
  ensureDirtySnapshot('roster');
  const r = getOrInitMonthlyRoster(siteId, ym, true);
  r.removedPks = (r.removedPks || []).filter(x => x !== pk);
  const p = getPersonnelByPK(pk);
  if (!r.entries[pk]) {
    r.entries[pk] = getDefaultRosterEntryForIndex(r.shiftMode, p?.rank || 'S/G', Object.keys(r.entries).length);
  }
  markRosterDirty();
  renderShiftRosterPage();
  showToast(`${p ? p.name : 'Guard'} restored to Shift Roster. Click Save to sync.`, 'success');
}

function addExistingGuardToShiftRoster(siteId, ym) {
  const sel = document.getElementById('roster-add-guard-select');
  if (!sel || !sel.value) { showToast('Select a guard/supervisor first.', 'error'); return; }
  const pk = sel.value;
  ensureDirtySnapshot('roster');
  const r = getOrInitMonthlyRoster(siteId, ym, true);
  r.removedPks = (r.removedPks || []).filter(x => x !== pk);
  const p = getPersonnelByPK(pk);
  r.entries[pk] = getDefaultRosterEntryForIndex(r.shiftMode, p?.rank || 'S/G', Object.keys(r.entries).length);
  markRosterDirty();
  renderShiftRosterPage();
  showToast(`Added ${p ? p.name : 'Staff'} to ${formatMonthLabel(ym)} Shift Roster. Click Save to sync!`, 'success');
}

function quickEnableShiftRosterForSite(siteId) {
  if (currentUser?.role !== 'admin') { showToast('Only Admin can enable Shift Roster for a site.', 'error'); return; }
  const site = state.sites.find(s => s.id === siteId);
  if (!site) return;
  site.shiftRosterEnabled = true;
  if (!site.shiftRosterMode) site.shiftRosterMode = '12hr';
  if (site.shiftRosterReminderDays === undefined) site.shiftRosterReminderDays = 15;
  rosterSelectedSiteId = siteId;
  recordPortalChange('Shift Roster', `Enabled Shift Roster for site: ${site.name}`);
  saveState();
  renderSidebar();
  renderShiftRosterPage();
  showToast(`Shift Roster enabled for ${site.name}!`, 'success');
}

function saveShiftRosterChanges(silent = false) {
  const siteId = rosterSelectedSiteId;
  const ym = rosterSelectedMonth;
  if (!siteId || !ym) return;
  const site = state.sites.find(s => s.id === siteId);
  const r = getOrInitMonthlyRoster(siteId, ym, true);
  const { activeList } = getActiveStaffForSiteMonthRoster(siteId, ym);
  // Persist concrete entries for every visible active guard & supervisor
  activeList.forEach((g, idx) => {
    if (!r.entries[g.pk]) {
      r.entries[g.pk] = getDefaultRosterEntryForIndex(r.shiftMode, g.rank, idx);
    }
  });
  r.lastSavedBy = currentUser ? currentUser.name : 'Staff';
  r.lastSavedRole = currentUser ? currentUser.role : 'admin';
  r.lastSavedAt = formatChangeTimestamp(new Date());
  r.revision = (Number(r.revision) || 0) + 1;

  rosterDirtyCount = 0;
  recordPortalChange('Shift Roster', `Saved ${formatMonthLabel(ym)} Shift Roster (${r.shiftMode}, ${activeList.length} staff) for ${site ? site.name : 'Site'}`);
  saveState();
  updateComplianceAlertsBadge();
  renderSidebar();
  if (!silent) {
    renderShiftRosterPage();
    showToast(`Shift Roster saved & synced live to Admin & Supervisors!`, 'success');
  }
}

function printShiftRoster() {
  const el = document.getElementById('roster-print-area');
  ncssPrintElementOnce(el, {
    orientation: 'landscape',
    margin: '6mm',
    docTitle: `NCSS_Shift_Roster_${rosterSelectedMonth || ''}`
  });
}

function switchRosterSiteOrMonth(newSiteId, newMonth) {
  const doSwitch = () => {
    if (newSiteId) rosterSelectedSiteId = newSiteId;
    if (newMonth) rosterSelectedMonth = newMonth;
    renderShiftRosterPage();
  };
  if (rosterDirtyCount > 0) {
    guardUnsavedChanges('switch site or month', doSwitch);
  } else {
    doSwitch();
  }
}

function renderShiftRosterPage() {
  ensureStateCollections(state);
  setHeader('Site-Wise Monthly Shift Roster', 'Active Guards & Supervisors • 8h/12h Shift Timings • 7/15-Day Shift Change Reminders • Live Admin ↔ Supervisor Sync');
  const container = document.getElementById('main-content');
  const enabledSites = getRosterEnabledSites();
  const isAdmin = currentUser?.role === 'admin';

  // Empty state if no sites have Shift Roster opted in yet
  if (!enabledSites.length) {
    const allSites = getAccessibleSites();
    container.innerHTML = `
      <div class="ncss-glass rounded-3xl p-6 sm:p-8 max-w-3xl mx-auto text-center space-y-4">
        <div class="w-14 h-14 rounded-2xl bg-amber-100 dark:bg-gold-400/15 text-amber-600 dark:text-gold-400 flex items-center justify-center mx-auto">
          <i data-lucide="calendar-clock" class="w-7 h-7"></i>
        </div>
        <h3 class="font-display text-2xl font-bold uppercase text-slate-900 dark:text-white">No Site Has Shift Roster Enabled Yet</h3>
        <p class="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-xl mx-auto">
          Shift Roster is opt-in per site (not forced on every site). ${isAdmin
            ? 'Enable Shift Roster on any specific site below, or tick <strong>"Enable Shift Roster"</strong> when creating/editing a site.'
            : 'Ask Admin to enable Shift Roster on your assigned site(s) if shift planning is required there.'}
        </p>
        ${isAdmin ? `
          <div class="pt-2 space-y-2 text-left max-w-xl mx-auto">
            <div class="text-[10.5px] font-extrabold uppercase text-slate-500">Quick-Enable Shift Roster for a Site:</div>
            <div class="grid sm:grid-cols-2 gap-2.5">
              ${allSites.map(s => `
                <div class="p-3 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                  <div class="min-w-0">
                    <div class="font-bold text-xs truncate">${escapeHtml(s.name)}</div>
                    <div class="text-[10px] text-slate-500 truncate">${escapeHtml(s.city || '')}</div>
                  </div>
                  <button type="button" onclick="quickEnableShiftRosterForSite('${s.id}')" class="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-gold-400 text-obsidian-950 text-[11px] font-extrabold shrink-0 transition">Enable</button>
                </div>
              `).join('')}
            </div>
            <div class="pt-3 text-center">
              <button type="button" onclick="openSiteModal()" class="px-4 py-2.5 rounded-xl bg-obsidian-900 dark:bg-gold-400 text-white dark:text-obsidian-950 text-xs font-extrabold inline-flex items-center gap-1.5">
                <i data-lucide="plus" class="w-4 h-4"></i> Add New Site with Shift Roster
              </button>
            </div>
          </div>
        ` : ''}
      </div>`;
    safeIcons();
    return;
  }

  if (!rosterSelectedSiteId || !enabledSites.some(s => s.id === rosterSelectedSiteId)) {
    rosterSelectedSiteId = enabledSites[0].id;
  }
  const site = enabledSites.find(s => s.id === rosterSelectedSiteId);
  const ym = rosterSelectedMonth || ymString(getTodayDate());
  const roster = getOrInitMonthlyRoster(site.id, ym, false);
  const rotInfo = getSiteShiftRotationStatus(site.id, ym);
  const { activeList, removedList } = getActiveStaffForSiteMonthRoster(site.id, ym);
  const presets = ROSTER_SLOT_PRESETS[roster.shiftMode] || ROSTER_SLOT_PRESETS['12hr'];
  const slotOptions = Array.from(new Set([
    ...presets.map(p => p.slot),
    'Day Shift', 'Night Shift', 'Morning (Shift A)', 'Afternoon (Shift B)', 'Night (Shift C)', '24 Hrs Duty', 'Weekly Off', 'Custom Shift'
  ]));

  const q = rosterSearchQuery.trim().toLowerCase();
  const visibleList = q
    ? activeList.filter(g => (g.name + ' ' + g.code + ' ' + g.rank + ' ' + (g.phone || '')).toLowerCase().includes(q))
    : activeList;

  // KPI Breakdown
  let ssCnt = 0, sgCnt = 0, h12Cnt = 0, h8Cnt = 0, nightCnt = 0, offCnt = 0;
  activeList.forEach((g, idx) => {
    if (g.rank === 'S/S') ssCnt++; else sgCnt++;
    const e = roster.entries[g.pk] || getDefaultRosterEntryForIndex(roster.shiftMode, g.rank, idx);
    if (e.shiftHours === '12 Hrs') h12Cnt++;
    else if (e.shiftHours === '8 Hrs') h8Cnt++;
    else if (e.shiftHours === 'Off') offCnt++;
    if (String(e.shiftSlot || '').toLowerCase().includes('night')) nightCnt++;
  });

  // Other active guards across portal available to add to this roster
  const activePkSet = new Set(activeList.map(x => x.pk));
  const addableGuards = (state.personnel || []).filter(p => (p.status || 'Active') === 'Active' && !activePkSet.has(p.pk));

  container.innerHTML = `
    <div class="space-y-4">
      <!-- SHIFT CHANGE REMINDER BANNER (7-DAY / 15-DAY ROTATION ALERT) -->
      ${rotInfo.isDue ? `
        <div class="p-4 rounded-2xl bg-red-50 dark:bg-crimson-600/20 border-2 border-crimson-500 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg">
          <div class="flex items-start gap-3">
            <div class="w-10 h-10 rounded-xl bg-crimson-600 text-white flex items-center justify-center shrink-0 shadow">
              <i data-lucide="bell-ring" class="w-5 h-5 animate-bounce"></i>
            </div>
            <div>
              <div class="text-xs font-extrabold uppercase text-crimson-700 dark:text-red-300">Shift Change Reminder Due (${rotInfo.reminderDays}-Day Cycle)</div>
              <div class="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                It has been <strong>${rotInfo.daysSince} days</strong> since last shift rotation (${escapeHtml(rotInfo.lastRotatedDate)}) at <strong>${escapeHtml(site.name)}</strong>. Time to rotate Day/Night shifts!
              </div>
            </div>
          </div>
          <div class="flex flex-wrap gap-2 shrink-0">
            <button type="button" onclick="rotateAllShiftsNow('${site.id}','${ym}')" class="px-3.5 py-2 rounded-xl bg-crimson-600 hover:bg-crimson-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow">
              <i data-lucide="refresh-cw" class="w-3.5 h-3.5"></i> Auto-Rotate Shifts Now
            </button>
            <button type="button" onclick="markShiftRotationDone('${site.id}','${ym}')" class="px-3 py-2 rounded-xl bg-white dark:bg-obsidian-900 border border-crimson-400 text-crimson-700 dark:text-red-300 text-xs font-bold">
              Mark Done (Reset Timer)
            </button>
          </div>
        </div>
      ` : (rotInfo.isSoon ? `
        <div class="p-3.5 rounded-2xl bg-amber-50 dark:bg-gold-400/15 border border-amber-400 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div class="flex items-center gap-2 text-amber-900 dark:text-gold-400 font-bold">
            <i data-lucide="clock-alert" class="w-4 h-4 shrink-0"></i>
            <span>Upcoming Shift Change Reminder: Next ${rotInfo.reminderDays}-day rotation due in <strong>${rotInfo.daysLeft} day(s)</strong> (${rotInfo.nextDateStr}).</span>
          </div>
          <button type="button" onclick="rotateAllShiftsNow('${site.id}','${ym}')" class="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-gold-400 text-obsidian-950 text-[11px] font-extrabold">Rotate Early</button>
        </div>
      ` : '')}

      <!-- TOP CONTROL BAR (OPT-IN SITES + MONTH + SHIFT MODE + 7/15d REMINDER + SAVE/SYNC) -->
      <div class="ncss-glass rounded-2xl p-4 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex flex-wrap items-center gap-2">
            <div>
              <label class="block text-[9.5px] font-extrabold uppercase text-slate-400 mb-0.5">Roster-Enabled Site (${enabledSites.length})</label>
              <select onchange="switchRosterSiteOrMonth(this.value, null)" class="px-3 py-2 rounded-xl bg-white dark:bg-obsidian-950 border border-amber-400 text-xs font-bold">
                ${enabledSites.map(s => `<option value="${s.id}" ${s.id === site.id ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="block text-[9.5px] font-extrabold uppercase text-slate-400 mb-0.5">Roster Month</label>
              <input type="month" value="${ym}" onchange="switchRosterSiteOrMonth(null, this.value)" class="px-3 py-2 rounded-xl bg-white dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-mono font-bold" />
            </div>
            <div>
              <label class="block text-[9.5px] font-extrabold uppercase text-slate-400 mb-0.5">Site Shift Pattern</label>
              <select onchange="updateRosterMetaField('${site.id}','${ym}','shiftMode',this.value)" class="px-3 py-2 rounded-xl bg-white dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-bold">
                <option value="12hr" ${roster.shiftMode==='12hr'?'selected':''}>12 Hrs (Day / Night)</option>
                <option value="8hr" ${roster.shiftMode==='8hr'?'selected':''}>8 Hrs (3 Shifts A/B/C)</option>
                <option value="custom" ${roster.shiftMode==='custom'?'selected':''}>Custom Timings</option>
              </select>
            </div>
            <div>
              <label class="block text-[9.5px] font-extrabold uppercase text-slate-400 mb-0.5">Change Reminder</label>
              <select onchange="updateRosterMetaField('${site.id}','${ym}','reminderDays',this.value)" class="px-3 py-2 rounded-xl bg-white dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-bold">
                <option value="7" ${Number(roster.reminderDays)===7?'selected':''}>Every 7 Days</option>
                <option value="15" ${Number(roster.reminderDays)===15?'selected':''}>Every 15 Days</option>
                <option value="0" ${Number(roster.reminderDays)===0?'selected':''}>Reminder Off</option>
              </select>
            </div>
            <div>
              <label class="block text-[9.5px] font-extrabold uppercase text-slate-400 mb-0.5">Last Rotated Date</label>
              <input type="date" value="${escapeHtml(roster.lastRotatedDate || '')}" onchange="updateRosterMetaField('${site.id}','${ym}','lastRotatedDate',this.value)" class="px-2.5 py-2 rounded-xl bg-white dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-mono" />
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <button type="button" onclick="applyShiftPatternToAll('${site.id}','${ym}')" class="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-obsidian-800 dark:hover:bg-obsidian-700 text-xs font-bold inline-flex items-center gap-1.5">
              <i data-lucide="wand-2" class="w-3.5 h-3.5 text-amber-600 dark:text-gold-400"></i> Auto-Assign ${roster.shiftMode==='8hr'?'8h':'12h'}
            </button>
            <button type="button" onclick="rotateAllShiftsNow('${site.id}','${ym}')" class="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow">
              <i data-lucide="repeat" class="w-3.5 h-3.5"></i> Rotate Shifts
            </button>
            <button type="button" onclick="printShiftRoster()" class="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-1.5">
              <i data-lucide="printer" class="w-3.5 h-3.5"></i> Print
            </button>
            <button id="roster-save-btn" type="button" onclick="saveShiftRosterChanges(false)" class="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-gold-400 hover:from-gold-400 hover:to-amber-400 text-obsidian-950 text-xs font-extrabold inline-flex items-center gap-1.5 shadow-md ${rosterDirtyCount > 0 ? 'ring-2 ring-amber-300 animate-pulse' : ''}">
              <i data-lucide="save" class="w-4 h-4"></i> Save &amp; Sync Live
            </button>
          </div>
        </div>

        <!-- LIVE SYNC STATUS + UNSAVED BADGE + QUICK SEARCH & ADD GUARD -->
        <div class="pt-2.5 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5 text-xs">
          <div class="flex flex-wrap items-center gap-2">
            <span id="roster-unsaved-badge" class="${rosterDirtyCount > 0 ? '' : 'hidden'} px-2.5 py-1 rounded-full bg-crimson-600 text-white text-[10.5px] font-extrabold">
              ${rosterDirtyCount} Unsaved Change${rosterDirtyCount === 1 ? '' : 's'} — Click Save
            </span>
            ${roster.lastSavedBy ? `
              <span class="px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/35 text-emerald-800 dark:text-emerald-300 text-[10.5px] font-bold inline-flex items-center gap-1.5">
                <span class="w-2 h-2 rounded-full bg-emerald-500"></span>
                Last Saved by <strong>${escapeHtml(roster.lastSavedBy)}</strong> (${escapeHtml((roster.lastSavedRole || '').toUpperCase())}) • ${escapeHtml(roster.lastSavedAt)}
              </span>
            ` : `<span class="text-[11px] text-slate-500">Not saved yet — edits sync instantly to Admin &amp; Supervisor once you click <strong>Save &amp; Sync Live</strong>.</span>`}
            ${rotInfo.reminderDays > 0 && !rotInfo.isDue ? `
              <span class="px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-500/15 text-blue-800 dark:text-blue-300 text-[10.5px] font-bold">
                Next ${rotInfo.reminderDays}d Rotation: ${rotInfo.nextDateStr} (${rotInfo.daysLeft}d left)
              </span>` : ''}
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <input type="text" value="${escapeHtml(rosterSearchQuery)}" oninput="rosterSearchQuery=this.value; renderShiftRosterPage()" placeholder="Filter guard / ID..." class="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs w-40" />
            ${addableGuards.length > 0 ? `
              <div class="flex items-center gap-1">
                <select id="roster-add-guard-select" class="px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs max-w-[190px]">
                  <option value="">+ Add Guard to Roster...</option>
                  ${addableGuards.map(p => `<option value="${p.pk}">${escapeHtml(p.name)} (${p.rank || 'S/G'} • ${p.code})</option>`).join('')}
                </select>
                <button type="button" onclick="addExistingGuardToShiftRoster('${site.id}','${ym}')" class="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold">Add</button>
              </div>
            ` : ''}
            ${isAdmin ? `<button type="button" onclick="openSiteModal('${site.id}')" class="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-obsidian-800 text-[11px] font-bold">Site Settings</button>` : ''}
          </div>
        </div>
      </div>

      <!-- KPI STRIP -->
      <div class="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
        <div class="ncss-glass rounded-2xl p-3 text-center">
          <div class="text-[9.5px] font-bold uppercase text-slate-500">Active Staff</div>
          <div class="font-display text-2xl font-bold text-slate-900 dark:text-white">${activeList.length}</div>
        </div>
        <div class="ncss-glass rounded-2xl p-3 text-center">
          <div class="text-[9.5px] font-bold uppercase text-purple-600 dark:text-purple-400">Supervisors (S/S)</div>
          <div class="font-display text-2xl font-bold text-purple-600 dark:text-purple-400">${ssCnt}</div>
        </div>
        <div class="ncss-glass rounded-2xl p-3 text-center">
          <div class="text-[9.5px] font-bold uppercase text-blue-600 dark:text-blue-400">Guards (S/G)</div>
          <div class="font-display text-2xl font-bold text-blue-600 dark:text-blue-400">${sgCnt}</div>
        </div>
        <div class="ncss-glass rounded-2xl p-3 text-center">
          <div class="text-[9.5px] font-bold uppercase text-amber-600 dark:text-gold-400">12 Hrs Shift</div>
          <div class="font-display text-2xl font-bold text-amber-600 dark:text-gold-400">${h12Cnt}</div>
        </div>
        <div class="ncss-glass rounded-2xl p-3 text-center">
          <div class="text-[9.5px] font-bold uppercase text-emerald-600 dark:text-emerald-400">8 Hrs Shift</div>
          <div class="font-display text-2xl font-bold text-emerald-600 dark:text-emerald-400">${h8Cnt}</div>
        </div>
        <div class="ncss-glass rounded-2xl p-3 text-center">
          <div class="text-[9.5px] font-bold uppercase text-indigo-600 dark:text-indigo-400">Night / Off</div>
          <div class="font-display text-2xl font-bold text-indigo-600 dark:text-indigo-400">${nightCnt} <span class="text-sm text-slate-400">/ ${offCnt}</span></div>
        </div>
      </div>

      <!-- REMOVED GUARDS RESTORE STRIP (IF ANY GUARD WAS DELETED FROM THIS MONTH'S ROSTER) -->
      ${removedList.length > 0 ? `
        <div class="p-3 rounded-2xl bg-slate-100 dark:bg-obsidian-900 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span class="font-bold text-slate-600 dark:text-slate-300">Removed from ${formatMonthLabel(ym)} Roster (${removedList.length}):</span>
          <div class="flex flex-wrap gap-1.5">
            ${removedList.map(rg => `
              <button type="button" onclick="restoreGuardToShiftRoster('${site.id}','${ym}','${rg.pk}')" class="px-2.5 py-1 rounded-lg bg-white dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 hover:border-emerald-500 text-[11px] font-bold inline-flex items-center gap-1 transition">
                <i data-lucide="rotate-ccw" class="w-3 h-3 text-emerald-600"></i> Restore ${escapeHtml(rg.name)}
              </button>`).join('')}
          </div>
        </div>
      ` : ''}

      <!-- SHIFT ROSTER TABLE (PRINT-READY) -->
      <div id="roster-print-area" class="ncss-glass rounded-2xl overflow-hidden">
        <div class="px-5 py-3.5 bg-obsidian-900 text-white flex flex-wrap items-center justify-between gap-2">
          <div>
            <div class="font-display text-lg font-bold uppercase text-gold-400">N.C.S.S. Shift Roster — ${escapeHtml(site.name)} (${formatMonthLabel(ym)})</div>
            <div class="text-[11px] text-slate-300">
              ${escapeHtml(site.city || '')} &bull; Pattern: <strong>${roster.shiftMode === '8hr' ? '8 Hours (3 Shifts)' : (roster.shiftMode === 'custom' ? 'Custom Timings' : '12 Hours (Day/Night)')}</strong>
              &bull; Reminder: <strong>${rotInfo.reminderDays > 0 ? 'Every ' + rotInfo.reminderDays + ' Days' : 'Off'}</strong>
              ${roster.lastSavedBy ? ` &bull; Synced by ${escapeHtml(roster.lastSavedBy)}` : ''}
            </div>
          </div>
          <div class="text-xs font-mono text-gold-400 font-bold">Total Active: ${activeList.length} (${ssCnt} S/S, ${sgCnt} S/G)</div>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-xs">
            <thead class="bg-slate-100 dark:bg-obsidian-950 text-[10.5px] uppercase text-slate-500 font-bold border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th class="px-3 py-3 text-left">#</th>
                <th class="px-3 py-3 text-left">Guard / Supervisor Details</th>
                <th class="px-3 py-3 text-left">Shift Hours</th>
                <th class="px-3 py-3 text-left">Shift Slot</th>
                <th class="px-3 py-3 text-left">Exact Timing</th>
                <th class="px-3 py-3 text-left">Duty Post / Gate</th>
                <th class="px-3 py-3 text-left">Remarks</th>
                <th class="no-print px-3 py-3 text-center">Delete</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-200 dark:divide-slate-800">
              ${visibleList.map((g, idx) => {
                const entry = roster.entries[g.pk] || getDefaultRosterEntryForIndex(roster.shiftMode, g.rank, idx);
                const isSupRank = g.rank === 'S/S';
                return `
                  <tr class="hover:bg-slate-50 dark:hover:bg-obsidian-950/60">
                    <td class="px-3 py-2.5 font-mono text-slate-400">${idx + 1}</td>
                    <td class="px-3 py-2.5 min-w-[185px]">
                      <div class="flex items-center gap-1.5">
                        <span class="font-bold text-slate-900 dark:text-white">${escapeHtml(g.name)}</span>
                        <span class="px-1.5 py-0.5 rounded text-[9.5px] font-extrabold ${isSupRank ? 'bg-purple-100 text-purple-800 dark:bg-purple-500/20 dark:text-purple-300' : 'bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-300'}">${escapeHtml(g.rank)}</span>
                      </div>
                      <div class="text-[10.5px] text-slate-500 font-mono mt-0.5">
                        ${escapeHtml(g.code)}${g.phone ? ' • ' + escapeHtml(g.phone) : ''}
                      </div>
                    </td>
                    <td class="px-3 py-2.5">
                      <select onchange="updateRosterGuardField('${site.id}','${ym}','${g.pk}','shiftHours',this.value,${idx})" class="px-2 py-1.5 rounded-lg bg-amber-50/70 dark:bg-obsidian-950 border border-amber-300 dark:border-slate-700 font-extrabold text-xs">
                        <option value="12 Hrs" ${entry.shiftHours==='12 Hrs'?'selected':''}>12 Hrs</option>
                        <option value="8 Hrs" ${entry.shiftHours==='8 Hrs'?'selected':''}>8 Hrs</option>
                        <option value="24 Hrs" ${entry.shiftHours==='24 Hrs'?'selected':''}>24 Hrs</option>
                        <option value="Off" ${entry.shiftHours==='Off'?'selected':''}>Off</option>
                        <option value="Custom" ${entry.shiftHours==='Custom'?'selected':''}>Custom</option>
                      </select>
                    </td>
                    <td class="px-3 py-2.5">
                      <select onchange="updateRosterGuardField('${site.id}','${ym}','${g.pk}','shiftSlot',this.value,${idx})" class="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 font-bold text-xs">
                        ${slotOptions.map(sl => `<option value="${escapeHtml(sl)}" ${entry.shiftSlot===sl?'selected':''}>${escapeHtml(sl)}</option>`).join('')}
                      </select>
                    </td>
                    <td class="px-3 py-2.5">
                      <input type="text" value="${escapeHtml(entry.timing || '')}" onchange="updateRosterGuardField('${site.id}','${ym}','${g.pk}','timing',this.value,${idx})" placeholder="e.g., 08:00 AM - 08:00 PM" class="w-40 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 font-mono text-[11px] font-semibold" />
                    </td>
                    <td class="px-3 py-2.5">
                      <input type="text" value="${escapeHtml(entry.post || '')}" onchange="updateRosterGuardField('${site.id}','${ym}','${g.pk}','post',this.value,${idx})" placeholder="Main Gate / Tower" class="w-36 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs" />
                    </td>
                    <td class="px-3 py-2.5">
                      <input type="text" value="${escapeHtml(entry.notes || '')}" onchange="updateRosterGuardField('${site.id}','${ym}','${g.pk}','notes',this.value,${idx})" placeholder="Reliever / Notes" class="w-32 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs" />
                    </td>
                    <td class="no-print px-3 py-2.5 text-center">
                      <button type="button" onclick="deleteGuardFromShiftRoster('${site.id}','${ym}','${g.pk}')" title="Delete guard from this month's roster" class="p-1.5 rounded-lg bg-red-50 hover:bg-crimson-600 dark:bg-crimson-600/20 dark:hover:bg-crimson-600 text-crimson-700 hover:text-white dark:text-red-300 dark:hover:text-white border border-red-200 dark:border-crimson-600/40 transition">
                        <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                      </button>
                    </td>
                  </tr>`;
              }).join('') || `<tr><td colspan="8" class="px-4 py-10 text-center text-slate-400 font-semibold">No active guards or supervisors found for ${escapeHtml(site.name)} in ${formatMonthLabel(ym)}. Add active staff via Guard Directory, Attendance, or "+ Add Guard" above.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    </div>`;
  safeIcons();
}

// =========================================================================
// NEW MODULE B3: UNIFORM, KIT & EQUIPMENT INVENTORY TRACKER
// =========================================================================
function openUniformIssueModal(prefillPk = null) {
  const sel = document.getElementById('uni-pk');
  if (sel) {
    sel.innerHTML = (state.personnel || []).map(p => {
      const sName = state.sites.find(s => s.id === p.siteId)?.name || 'Unassigned';
      return `<option value="${p.pk}" ${p.pk === prefillPk ? 'selected' : ''}>${escapeHtml(p.name)} (${p.code}) — ${escapeHtml(sName)}</option>`;
    }).join('');
  }
  document.getElementById('uni-item').value = 'Full Uniform Set (Shirt + Pant)';
  document.getElementById('uni-date').value = getTodayDate().toLocaleDateString('en-CA');
  document.getElementById('uni-qty').value = '1';
  document.getElementById('uni-cost').value = '850';
  document.getElementById('uni-recovery').value = 'Salary Deduction';
  document.getElementById('uni-notes').value = '';
  openModal('modal-uniform-issue');
}

function submitUniformIssueForm(e) {
  e.preventDefault();
  ensureStateCollections(state);
  const pk = document.getElementById('uni-pk').value;
  const p = getPersonnelByPK(pk);
  const rec = {
    id: 'kit-' + Date.now(),
    pk,
    item: document.getElementById('uni-item').value.trim(),
    issueDate: document.getElementById('uni-date').value,
    qty: Math.max(1, Number(document.getElementById('uni-qty').value) || 1),
    unitCost: Math.max(0, Number(document.getElementById('uni-cost').value) || 0),
    recoveryMode: document.getElementById('uni-recovery').value,
    status: 'Issued',
    deductionSynced: false,
    notes: document.getElementById('uni-notes').value.trim(),
    issuedBy: currentUser?.name || 'Admin'
  };
  state.uniformInventory.unshift(rec);
  recordPortalChange('Uniform & Kit Store', `Issued ${rec.qty}x ${rec.item} (₹${rec.qty * rec.unitCost}) to ${p ? p.name : pk}`);
  saveState();
  closeModal('modal-uniform-issue');
  showToast(`Kit item issued to ${p ? p.name : 'guard'}!`, 'success');
  if (activeTab === 'inventory') renderUniformInventoryPage();
}

function updateUniformStatus(kitId, newStatus) {
  const item = (state.uniformInventory || []).find(k => k.id === kitId);
  if (!item) return;
  item.status = newStatus;
  if (newStatus === 'Returned') item.returnDate = getTodayDate().toLocaleDateString('en-CA');
  recordPortalChange('Uniform & Kit Store', `Marked kit "${item.item}" as ${newStatus}`);
  saveState();
  renderUniformInventoryPage();
  showToast(`Updated kit status to ${newStatus}.`, 'success');
}

function syncUniformDeductionToPayroll(kitId) {
  const item = (state.uniformInventory || []).find(k => k.id === kitId);
  if (!item) return;
  const p = getPersonnelByPK(item.pk);
  if (!p || !p.siteId) { showToast('Guard must be assigned to a site first.', 'error'); return; }
  const ym = ymString(getTodayDate());
  const ps = getOrCreatePaymentSheet(p.siteId, ym, true);
  if (!ps) { showToast('Could not locate/create current month Payment Sheet.', 'error'); return; }
  let row = (ps.rows || []).find(r => r.pk === item.pk);
  if (!row) {
    row = {
      pk: p.pk, workDays: 0, minWages: p.minWages || 0, monthlySalary: p.monthlySalary || 0,
      basicPay: p.basicPay ?? p.minWages ?? p.monthlySalary ?? 0,
      epfEnabled: Boolean(p.epfEnabled), esicEnabled: Boolean(p.esicEnabled),
      epfOverride: null, esicOverride: null, advanceCut: 0, advanceManualOverride: false,
      dressDed: 0, insuranceDed: 100, regDed: 0, otherDed: 0, paidStatus: 'Pending', paidDate: '', paidMode: 'Bank Transfer'
    };
    ps.rows.push(row);
  }
  const amt = (Number(item.qty) || 1) * (Number(item.unitCost) || 0);
  row.dressDed = (Number(row.dressDed) || 0) + amt;
  item.deductionSynced = true;
  item.syncedMonth = ym;
  recordPortalChange('Uniform & Kit Store', `Synced ₹${amt} uniform deduction for ${p.name} to ${formatMonthLabel(ym)} Payment Sheet`);
  saveState();
  renderUniformInventoryPage();
  showToast(`Added ₹${amt.toLocaleString('en-IN')} to ${p.name}'s ${formatMonthLabel(ym)} Payment Sheet (Dress Deduction)!`, 'success');
}

function deleteUniformItem(kitId) {
  if (!confirm('Remove this kit record?')) return;
  state.uniformInventory = (state.uniformInventory || []).filter(k => k.id !== kitId);
  recordPortalChange('Uniform & Kit Store', 'Deleted a uniform kit record');
  saveState();
  renderUniformInventoryPage();
}

function renderUniformInventoryPage() {
  ensureStateCollections(state);
  setHeader('Uniform, Kit & Equipment Store', 'Guard-wise issue register for uniforms, boots, torches, ID cards & automatic salary recovery');
  const container = document.getElementById('main-content');
  const all = state.uniformInventory || [];
  const q = invStoreSearch.trim().toLowerCase();

  const filtered = all.filter(k => {
    const p = getPersonnelByPK(k.pk) || {};
    if (invStoreFilterSite !== 'ALL' && p.siteId !== invStoreFilterSite) return false;
    if (invStoreFilterStatus !== 'ALL' && k.status !== invStoreFilterStatus) return false;
    if (q && !(String(p.name || '') + ' ' + String(p.code || '') + ' ' + String(k.item || '')).toLowerCase().includes(q)) return false;
    return true;
  });

  const totalValue = all.reduce((s, k) => s + (Number(k.qty || 1) * Number(k.unitCost || 0)), 0);
  const pendingRecovery = all.filter(k => k.recoveryMode === 'Salary Deduction' && !k.deductionSynced && k.status !== 'Returned')
    .reduce((s, k) => s + (Number(k.qty || 1) * Number(k.unitCost || 0)), 0);
  const activeKits = all.filter(k => k.status === 'Issued').length;
  const returnedKits = all.filter(k => k.status === 'Returned').length;

  container.innerHTML = `
    <div class="space-y-5">
      <!-- KPI Strip -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div class="ncss-glass rounded-2xl p-4 border-l-4 border-l-amber-500">
          <div class="text-[10px] font-extrabold uppercase text-slate-500">Total Kit Value Issued</div>
          <div class="font-display text-3xl font-bold mt-1">₹${totalValue.toLocaleString('en-IN')}</div>
        </div>
        <div class="ncss-glass rounded-2xl p-4 border-l-4 border-l-crimson-500">
          <div class="text-[10px] font-extrabold uppercase text-slate-500">Pending Salary Recovery</div>
          <div class="font-display text-3xl font-bold text-crimson-600 dark:text-red-400 mt-1">₹${pendingRecovery.toLocaleString('en-IN')}</div>
        </div>
        <div class="ncss-glass rounded-2xl p-4 border-l-4 border-l-blue-500">
          <div class="text-[10px] font-extrabold uppercase text-slate-500">Active Kits on Field</div>
          <div class="font-display text-3xl font-bold text-blue-600 dark:text-blue-400 mt-1">${activeKits}</div>
        </div>
        <div class="ncss-glass rounded-2xl p-4 border-l-4 border-l-emerald-500">
          <div class="text-[10px] font-extrabold uppercase text-slate-500">Returned to Store</div>
          <div class="font-display text-3xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">${returnedKits}</div>
        </div>
      </div>

      <!-- Controls -->
      <div class="ncss-glass rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-2">
          <input type="text" value="${escapeHtml(invStoreSearch)}" oninput="invStoreSearch=this.value; renderUniformInventoryPage()" placeholder="Search guard or kit item..." class="px-3 py-2 rounded-xl bg-white dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs w-52" />
          <select onchange="invStoreFilterSite=this.value; renderUniformInventoryPage()" class="px-3 py-2 rounded-xl bg-white dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-bold">
            <option value="ALL">All Sites</option>
            ${(state.sites || []).map(s => `<option value="${s.id}" ${invStoreFilterSite===s.id?'selected':''}>${escapeHtml(s.name)}</option>`).join('')}
          </select>
          <select onchange="invStoreFilterStatus=this.value; renderUniformInventoryPage()" class="px-3 py-2 rounded-xl bg-white dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-bold">
            <option value="ALL" ${invStoreFilterStatus==='ALL'?'selected':''}>All Statuses</option>
            <option value="Issued" ${invStoreFilterStatus==='Issued'?'selected':''}>Issued</option>
            <option value="Returned" ${invStoreFilterStatus==='Returned'?'selected':''}>Returned</option>
            <option value="Damaged / Lost" ${invStoreFilterStatus==='Damaged / Lost'?'selected':''}>Damaged / Lost</option>
          </select>
        </div>
        <button type="button" onclick="openUniformIssueModal()" class="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-gold-400 text-obsidian-950 text-xs font-extrabold shadow inline-flex items-center gap-1.5">
          <i data-lucide="plus-circle" class="w-4 h-4"></i> Issue Uniform / Kit Item
        </button>
      </div>

      <!-- Table -->
      <div class="ncss-glass rounded-2xl overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-xs">
            <thead class="bg-slate-100 dark:bg-obsidian-950 text-[10.5px] uppercase text-slate-500 font-bold border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th class="px-4 py-3 text-left">Guard &amp; Site</th>
                <th class="px-4 py-3 text-left">Kit Item &amp; Date</th>
                <th class="px-4 py-3 text-center">Qty</th>
                <th class="px-4 py-3 text-right">Total Cost</th>
                <th class="px-4 py-3 text-left">Recovery Mode</th>
                <th class="px-4 py-3 text-center">Status</th>
                <th class="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-200 dark:divide-slate-800">
              ${filtered.map(k => {
                const p = getPersonnelByPK(k.pk) || { name: 'Unknown Guard', code: '', siteId: '' };
                const siteName = state.sites.find(s => s.id === p.siteId)?.name || 'Unassigned';
                const total = (Number(k.qty) || 1) * (Number(k.unitCost) || 0);
                const badgeCls = k.status === 'Returned'
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                  : (k.status === 'Damaged / Lost' ? 'bg-red-100 text-crimson-700 dark:bg-crimson-600/20 dark:text-red-300' : 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300');
                return `
                  <tr class="hover:bg-slate-50 dark:hover:bg-obsidian-950/60">
                    <td class="px-4 py-2.5">
                      <div class="font-bold text-slate-900 dark:text-white">${escapeHtml(p.name)}</div>
                      <div class="text-[10.5px] text-slate-500">${escapeHtml(p.code)} • ${escapeHtml(siteName)}</div>
                    </td>
                    <td class="px-4 py-2.5">
                      <div class="font-semibold">${escapeHtml(k.item)}</div>
                      <div class="text-[10.5px] font-mono text-slate-400">Issued: ${escapeHtml(k.issueDate || '')}${k.notes ? ' • ' + escapeHtml(k.notes) : ''}</div>
                    </td>
                    <td class="px-4 py-2.5 text-center font-mono font-bold">${k.qty}</td>
                    <td class="px-4 py-2.5 text-right font-mono font-bold">₹${total.toLocaleString('en-IN')}</td>
                    <td class="px-4 py-2.5">
                      <div class="font-semibold">${escapeHtml(k.recoveryMode)}</div>
                      ${k.deductionSynced ? `<span class="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">✓ Synced to ${escapeHtml(k.syncedMonth || 'Payroll')}</span>` : ''}
                    </td>
                    <td class="px-4 py-2.5 text-center">
                      <span class="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${badgeCls}">${escapeHtml(k.status)}</span>
                    </td>
                    <td class="px-4 py-2.5 text-right whitespace-nowrap space-x-1">
                      ${k.recoveryMode === 'Salary Deduction' && !k.deductionSynced && k.status !== 'Returned' ? `
                        <button type="button" onclick="syncUniformDeductionToPayroll('${k.id}')" class="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-gold-400 text-obsidian-950 text-[10.5px] font-extrabold">Sync Payroll</button>` : ''}
                      ${k.status === 'Issued' ? `
                        <button type="button" onclick="updateUniformStatus('${k.id}','Returned')" class="px-2 py-1 rounded-lg bg-emerald-100 hover:bg-emerald-600 text-emerald-800 hover:text-white dark:bg-emerald-500/20 dark:text-emerald-300 text-[10.5px] font-bold">Return</button>` : ''}
                      <button type="button" onclick="deleteUniformItem('${k.id}')" class="px-2 py-1 rounded-lg bg-red-50 hover:bg-crimson-600 text-crimson-700 hover:text-white dark:bg-crimson-600/20 dark:text-red-300 text-[10.5px] font-bold">Del</button>
                    </td>
                  </tr>`;
              }).join('') || `<tr><td colspan="7" class="px-4 py-10 text-center text-slate-400">No uniform or kit records yet. Click "Issue Uniform / Kit Item" to start tracking.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    </div>`;
  safeIcons();
}

// =========================================================================
// NEW MODULE B6: MULTI-SITE MONTHLY PROFIT & LOSS (P&L) SHEET
// =========================================================================
function printMultiSitePnL() {
  const el = document.getElementById('pnl-print-area');
  ncssPrintElementOnce(el, {
    orientation: 'landscape',
    margin: '6mm',
    docTitle: `NCSS_MultiSite_PnL_${pnlSelectedMonth || ''}`
  });
}

async function exportMultiSitePnLExcel() {
  if (__ncssActiveExports.has('multi_pnl_excel')) { showToast('Export already running — please wait.', 'info'); return; }
  __ncssActiveExports.add('multi_pnl_excel');
  setTimeout(() => __ncssActiveExports.delete('multi_pnl_excel'), 3000);
  if (!(await ncssEnsureExcelJS())) { showToast('ExcelJS failed to load. Check internet connection.', 'error'); return; }
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Multi-Site PnL');
  const mLbl = pnlSelectedMonth === 'ALL' ? 'All Months' : formatMonthLabel(pnlSelectedMonth);
  ws.addRow([`N.C.S.S. Pvt. Ltd. (OPC) — Multi-Site Profit & Loss Report (${mLbl})`]);
  ws.addRow(['Site Name', 'Revenue (Ex-GST)', 'Total Billed (Incl GST)', 'Collected', 'Guard Salary', 'Employer EPF (12%)', 'Employer ESIC (3.25%)', 'Kit/Direct Cost', 'Total Cost', 'Net Profit', 'Margin %']);
  ws.getRow(1).font = { bold: true, size: 13 };
  ws.getRow(2).font = { bold: true };
  (state.sites || []).forEach(s => {
    const p = computeSiteMonthPnL(s.id, pnlSelectedMonth);
    ws.addRow([s.name, p.revenueExGst, p.totalBilled, p.collected, p.earnedSalary, p.empEpf, p.empEsic, p.kitExpense, p.totalCost, p.netProfit, `${p.marginPct}%`]);
  });
  ws.columns.forEach(col => { col.width = 18; });
  ws.getColumn(1).width = 30;
  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  if (ncssDownloadBlobOnce(blob, `NCSS_MultiSite_PnL_${pnlSelectedMonth}.xlsx`)) {
    showToast('Multi-Site P&L Excel downloaded!', 'success');
  }
}

function renderMultiSitePnLPage() {
  setHeader('Multi-Site Monthly Profit & Loss (P&L)', 'Exact site-by-site margin breakdown: Client Revenue − Guard Salary − Employer EPF/ESIC − Kit Cost');
  const container = document.getElementById('main-content');
  const rows = (state.sites || []).map(s => ({ site: s, ...computeSiteMonthPnL(s.id, pnlSelectedMonth) }));

  if (pnlSortBy === 'profit') rows.sort((a, b) => b.netProfit - a.netProfit);
  else if (pnlSortBy === 'margin') rows.sort((a, b) => b.marginPct - a.marginPct);
  else rows.sort((a, b) => b.revenueExGst - a.revenueExGst);

  const totRev = rows.reduce((s, r) => s + r.revenueExGst, 0);
  const totSal = rows.reduce((s, r) => s + r.earnedSalary, 0);
  const totStat = rows.reduce((s, r) => s + r.empEpf + r.empEsic, 0);
  const totKit = rows.reduce((s, r) => s + r.kitExpense, 0);
  const totCost = rows.reduce((s, r) => s + r.totalCost, 0);
  const totProfit = totRev - totCost;
  const avgMargin = totRev > 0 ? ((totProfit / totRev) * 100).toFixed(1) : '0.0';

  container.innerHTML = `
    <div class="space-y-5">
      <!-- Controls -->
      <div class="ncss-glass rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-2">
          <input type="month" value="${pnlSelectedMonth === 'ALL' ? ymString(getTodayDate()) : pnlSelectedMonth}" onchange="pnlSelectedMonth=this.value; renderMultiSitePnLPage()" class="px-3 py-2 rounded-xl bg-white dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-mono font-bold" />
          <button type="button" onclick="pnlSelectedMonth=(pnlSelectedMonth==='ALL'?ymString(getTodayDate()):'ALL'); renderMultiSitePnLPage()" class="px-3 py-2 rounded-xl text-xs font-bold border transition ${pnlSelectedMonth==='ALL' ? 'bg-amber-500 text-obsidian-950 border-amber-500' : 'bg-slate-100 dark:bg-obsidian-800 border-slate-300 dark:border-slate-700'}">All Months</button>
          <select onchange="pnlSortBy=this.value; renderMultiSitePnLPage()" class="px-3 py-2 rounded-xl bg-white dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-bold">
            <option value="profit" ${pnlSortBy==='profit'?'selected':''}>Sort: Highest Net Profit</option>
            <option value="margin" ${pnlSortBy==='margin'?'selected':''}>Sort: Highest Margin %</option>
            <option value="revenue" ${pnlSortBy==='revenue'?'selected':''}>Sort: Highest Revenue</option>
          </select>
        </div>
        <div class="flex gap-2">
          <button type="button" onclick="exportMultiSitePnLExcel()" class="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5">
            <i data-lucide="file-spreadsheet" class="w-4 h-4"></i> Export Excel
          </button>
          <button type="button" onclick="printMultiSitePnL()" class="px-3.5 py-2 rounded-xl bg-gold-400 hover:bg-amber-400 text-obsidian-950 text-xs font-extrabold inline-flex items-center gap-1.5">
            <i data-lucide="printer" class="w-4 h-4"></i> Print PDF
          </button>
        </div>
      </div>

      <!-- KPI Strip -->
      <div class="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div class="ncss-glass rounded-2xl p-4 border-l-4 border-l-blue-500">
          <div class="text-[10px] font-bold uppercase text-slate-500">Total Revenue (Ex-GST)</div>
          <div class="font-display text-2xl font-bold text-blue-600 dark:text-blue-400 mt-1">₹${totRev.toLocaleString('en-IN')}</div>
        </div>
        <div class="ncss-glass rounded-2xl p-4 border-l-4 border-l-amber-500">
          <div class="text-[10px] font-bold uppercase text-slate-500">Guard Payroll</div>
          <div class="font-display text-2xl font-bold mt-1">₹${totSal.toLocaleString('en-IN')}</div>
        </div>
        <div class="ncss-glass rounded-2xl p-4 border-l-4 border-l-purple-500">
          <div class="text-[10px] font-bold uppercase text-slate-500">Employer EPF + ESIC</div>
          <div class="font-display text-2xl font-bold text-purple-600 dark:text-purple-400 mt-1">₹${totStat.toLocaleString('en-IN')}</div>
        </div>
        <div class="ncss-glass rounded-2xl p-4 border-l-4 ${totProfit >= 0 ? 'border-l-emerald-500' : 'border-l-crimson-500'}">
          <div class="text-[10px] font-bold uppercase text-slate-500">Total Net Profit</div>
          <div class="font-display text-2xl font-bold ${totProfit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-crimson-600 dark:text-red-400'} mt-1">₹${totProfit.toLocaleString('en-IN')}</div>
        </div>
        <div class="ncss-glass rounded-2xl p-4 border-l-4 border-l-gold-400 col-span-2 lg:col-span-1">
          <div class="text-[10px] font-bold uppercase text-slate-500">Overall Margin %</div>
          <div class="font-display text-2xl font-bold text-amber-600 dark:text-gold-400 mt-1">${avgMargin}%</div>
        </div>
      </div>

      <!-- Chart -->
      <div class="ncss-glass rounded-2xl p-5">
        <h3 class="font-display text-lg font-bold uppercase mb-3">Site-Wise Profitability Comparison (${pnlSelectedMonth === 'ALL' ? 'All Months' : formatMonthLabel(pnlSelectedMonth)})</h3>
        <div class="overflow-x-auto pb-1">
          <div class="relative h-64" style="min-width:${Math.max(560, rows.length * 68)}px"><canvas id="pnl-bar-chart"></canvas></div>
        </div>
      </div>

      <!-- Detailed Site P&L Table -->
      <div id="pnl-print-area" class="ncss-glass rounded-2xl overflow-hidden">
        <div class="px-5 py-3.5 bg-obsidian-900 text-white flex items-center justify-between">
          <div class="font-display text-lg font-bold uppercase text-gold-400">Site-Wise P&amp;L Statement — ${pnlSelectedMonth === 'ALL' ? 'All Months Consolidated' : formatMonthLabel(pnlSelectedMonth)}</div>
          <span class="text-[11px] font-mono text-slate-300">Revenue Ex-GST − Direct Costs</span>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-xs">
            <thead class="bg-slate-100 dark:bg-obsidian-950 text-[10px] uppercase text-slate-500 font-bold border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th class="px-4 py-3 text-left">Client Site</th>
                <th class="px-3 py-3 text-right">Rev (Ex-GST)</th>
                <th class="px-3 py-3 text-right">Collected</th>
                <th class="px-3 py-3 text-right">Guard Salary</th>
                <th class="px-3 py-3 text-right">Emp EPF+ESIC</th>
                <th class="px-3 py-3 text-right">Kit Cost</th>
                <th class="px-3 py-3 text-right">Net Profit</th>
                <th class="px-4 py-3 text-left">Margin %</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-200 dark:divide-slate-800">
              ${rows.map(r => {
                const barW = Math.min(100, Math.max(0, Math.abs(r.marginPct) * 2.5));
                const mColor = r.marginPct >= 15 ? 'text-emerald-600 dark:text-emerald-400' : (r.marginPct >= 5 ? 'text-amber-600 dark:text-gold-400' : 'text-crimson-600 dark:text-red-400');
                const barBg = r.marginPct >= 15 ? 'bg-emerald-500' : (r.marginPct >= 5 ? 'bg-amber-500' : 'bg-crimson-500');
                return `
                  <tr class="hover:bg-slate-50 dark:hover:bg-obsidian-950/60">
                    <td class="px-4 py-3">
                      <div class="font-bold text-slate-900 dark:text-white">${escapeHtml(r.site.name)}</div>
                      <div class="text-[10px] text-slate-500">${escapeHtml(r.site.city || '')}</div>
                    </td>
                    <td class="px-3 py-3 text-right font-mono font-bold text-blue-600 dark:text-blue-400">₹${r.revenueExGst.toLocaleString('en-IN')}</td>
                    <td class="px-3 py-3 text-right font-mono text-emerald-600 dark:text-emerald-400">₹${r.collected.toLocaleString('en-IN')}</td>
                    <td class="px-3 py-3 text-right font-mono">₹${r.earnedSalary.toLocaleString('en-IN')}</td>
                    <td class="px-3 py-3 text-right font-mono text-purple-600 dark:text-purple-400">₹${(r.empEpf + r.empEsic).toLocaleString('en-IN')}</td>
                    <td class="px-3 py-3 text-right font-mono">₹${r.kitExpense.toLocaleString('en-IN')}</td>
                    <td class="px-3 py-3 text-right font-mono font-extrabold ${mColor}">₹${r.netProfit.toLocaleString('en-IN')}</td>
                    <td class="px-4 py-3 min-w-[130px]">
                      <div class="flex items-center justify-between text-[11px] font-extrabold ${mColor}">
                        <span>${r.marginPct}%</span>
                        <span class="text-[9.5px] font-normal text-slate-400">${r.marginPct >= 15 ? 'Healthy' : (r.marginPct >= 5 ? 'Tight' : 'Review')}</span>
                      </div>
                      <div class="w-full h-1.5 rounded-full bg-slate-200 dark:bg-obsidian-800 mt-1 overflow-hidden">
                        <div class="h-full rounded-full ${barBg}" style="width:${barW}%"></div>
                      </div>
                    </td>
                  </tr>`;
              }).join('')}
            </tbody>
            <tfoot class="bg-slate-100 dark:bg-obsidian-950 font-extrabold border-t-2 border-slate-300 dark:border-slate-700">
              <tr>
                <td class="px-4 py-3 uppercase">Total All Sites</td>
                <td class="px-3 py-3 text-right font-mono">₹${totRev.toLocaleString('en-IN')}</td>
                <td class="px-3 py-3 text-right font-mono">₹${rows.reduce((s,r)=>s+r.collected,0).toLocaleString('en-IN')}</td>
                <td class="px-3 py-3 text-right font-mono">₹${totSal.toLocaleString('en-IN')}</td>
                <td class="px-3 py-3 text-right font-mono">₹${totStat.toLocaleString('en-IN')}</td>
                <td class="px-3 py-3 text-right font-mono">₹${totKit.toLocaleString('en-IN')}</td>
                <td class="px-3 py-3 text-right font-mono ${totProfit>=0?'text-emerald-600 dark:text-emerald-400':'text-crimson-600 dark:text-red-400'}">₹${totProfit.toLocaleString('en-IN')}</td>
                <td class="px-4 py-3 font-mono">${avgMargin}%</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>`;

  safeIcons();
  if (typeof Chart !== 'undefined') {
    const isDark = document.documentElement.classList.contains('dark');
    const txtClr = isDark ? '#CBD5E1' : '#334155';
    const gridClr = isDark ? 'rgba(51,65,85,0.45)' : 'rgba(203,213,225,0.65)';
    const canvas = document.getElementById('pnl-bar-chart');
    if (canvas) {
      activeCharts.pnlBar = new Chart(canvas, {
        type: 'bar',
        data: {
          labels: rows.map(r => r.site.name.length > 20 ? r.site.name.slice(0, 19) + '…' : r.site.name),
          datasets: [
            { label: 'Revenue (Ex-GST)', data: rows.map(r => r.revenueExGst), backgroundColor: 'rgba(59,130,246,0.75)', borderRadius: 6 },
            { label: 'Total Direct Cost', data: rows.map(r => r.totalCost), backgroundColor: 'rgba(245,184,46,0.8)', borderRadius: 6 },
            { label: 'Net Profit', data: rows.map(r => r.netProfit), backgroundColor: rows.map(r => r.netProfit >= 0 ? 'rgba(16,185,129,0.88)' : 'rgba(239,68,68,0.88)'), borderRadius: 6 }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { labels: { color: txtClr } } },
          scales: {
            x: { ticks: { color: txtClr }, grid: { display: false } },
            y: { ticks: { color: txtClr, callback: v => '₹' + Math.round(v / 1000) + 'k' }, grid: { color: gridClr } }
          }
        }
      });
    }
  }
}

// =========================================================================
// NEW MODULE B5: DEDICATED AUDIT TRAIL & ACTIVITY FEED
// =========================================================================
function exportAuditLogCsv() {
  const logs = state.changeLog || [];
  const rows = [['Timestamp', 'User', 'Role', 'Module', 'Action']];
  logs.forEach(c => rows.push([c.at || '', c.by || '', c.role || '', c.module || '', c.action || '']));
  const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  if (ncssDownloadBlobOnce(blob, `NCSS_Audit_Trail_${getTodayDate().toLocaleDateString('en-CA')}.csv`)) {
    showToast('Audit Trail CSV exported!', 'success');
  }
}

function renderAuditTrailPage() {
  setHeader('Audit Trail & Activity Feed', 'Complete chronological history of edits, approvals, unlocks & exports by Admin, Accountant & Supervisors');
  const container = document.getElementById('main-content');
  const logs = state.changeLog || [];
  const modules = [...new Set(logs.map(l => l.module).filter(Boolean))];
  const q = auditSearchQuery.trim().toLowerCase();

  const filtered = logs.filter(c => {
    if (auditFilterRole !== 'ALL' && c.role !== auditFilterRole) return false;
    if (auditFilterModule !== 'ALL' && c.module !== auditFilterModule) return false;
    if (q && !(String(c.by) + ' ' + String(c.action) + ' ' + String(c.module)).toLowerCase().includes(q)) return false;
    return true;
  });

  const roleColors = {
    admin: 'bg-amber-100 text-amber-800 dark:bg-gold-400/20 dark:text-gold-400',
    supervisor: 'bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-300',
    accountant: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
  };

  container.innerHTML = `
    <div class="space-y-5">
      <div class="ncss-glass rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-2">
          <input type="text" value="${escapeHtml(auditSearchQuery)}" oninput="auditSearchQuery=this.value; renderAuditTrailPage()" placeholder="Search user, action or module..." class="px-3 py-2 rounded-xl bg-white dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs w-56" />
          <select onchange="auditFilterRole=this.value; renderAuditTrailPage()" class="px-3 py-2 rounded-xl bg-white dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-bold">
            <option value="ALL" ${auditFilterRole==='ALL'?'selected':''}>All Roles</option>
            <option value="admin" ${auditFilterRole==='admin'?'selected':''}>Admin</option>
            <option value="accountant" ${auditFilterRole==='accountant'?'selected':''}>Accountant</option>
            <option value="supervisor" ${auditFilterRole==='supervisor'?'selected':''}>Supervisor</option>
          </select>
          <select onchange="auditFilterModule=this.value; renderAuditTrailPage()" class="px-3 py-2 rounded-xl bg-white dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-bold">
            <option value="ALL" ${auditFilterModule==='ALL'?'selected':''}>All Modules</option>
            ${modules.map(m => `<option value="${escapeHtml(m)}" ${auditFilterModule===m?'selected':''}>${escapeHtml(m)}</option>`).join('')}
          </select>
        </div>
        <div class="flex items-center gap-2">
          <span class="text-xs font-bold text-slate-500">${filtered.length} events</span>
          <button type="button" onclick="exportAuditLogCsv()" class="px-3.5 py-2 rounded-xl bg-obsidian-900 hover:bg-obsidian-800 dark:bg-gold-400 dark:hover:bg-amber-400 text-white dark:text-obsidian-950 text-xs font-extrabold inline-flex items-center gap-1.5">
            <i data-lucide="download" class="w-3.5 h-3.5"></i> Export CSV
          </button>
        </div>
      </div>

      <div class="ncss-glass rounded-2xl p-5 space-y-2.5">
        ${filtered.length === 0 ? `
          <div class="py-12 text-center text-slate-400 font-semibold">No matching audit log events recorded yet.</div>
        ` : filtered.map(c => `
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-200 dark:border-slate-800">
            <div class="flex items-start gap-3 min-w-0">
              <div class="w-2.5 h-2.5 rounded-full bg-amber-500 mt-1.5 shrink-0"></div>
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="font-bold text-xs text-slate-900 dark:text-white">${escapeHtml(c.by)}</span>
                  <span class="px-2 py-0.5 rounded-full text-[9.5px] font-extrabold uppercase ${roleColors[c.role] || 'bg-slate-200 text-slate-700'}">${escapeHtml(c.role || 'staff')}</span>
                  <span class="px-2 py-0.5 rounded bg-slate-200/80 dark:bg-obsidian-800 text-[10px] font-bold text-slate-700 dark:text-slate-300">${escapeHtml(c.module)}</span>
                </div>
                <div class="text-xs text-slate-700 dark:text-slate-300 mt-1">${escapeHtml(c.action)}</div>
              </div>
            </div>
            <div class="text-[11px] font-mono text-slate-400 shrink-0 pl-5 sm:pl-0">${escapeHtml(c.at)}</div>
          </div>
        `).join('')}
      </div>
    </div>`;
  safeIcons();
}

window.addEventListener('DOMContentLoaded', async () => {
  applySavedTheme();
  safeIcons();
  if (!isSupabaseConfigured()) {
    restorePortalSessionIfAny();
  } else {
    await initSupabaseCloud();
    restorePortalSessionIfAny();
  }
});
