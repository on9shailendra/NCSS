// =========================================================================
// MODULE 6: DEDICATED PAYMENT SHEET, MONTHLY ADVANCE & GUARD DIRECTORY
//           (Internal PK hidden from UI • Direct Name Click • Optional EPF/ESIC)
// =========================================================================
function renderGlobalGuardSearch(query) {
  const box = document.getElementById('global-guard-results');
  if (!box) return;
  const q = (query || '').trim().toLowerCase();
  if (!q) {
    box.classList.add('hidden');
    box.innerHTML = '';
    return;
  }
  const matches = getAccessiblePersonnel().filter(p => {
    const sName = state.sites.find(s => s.id === p.siteId)?.name || '';
    return `${p.name} ${p.code} ${p.rank} ${p.phone || ''} ${sName}`.toLowerCase().includes(q);
  }).slice(0, 8);

  if (!matches.length) {
    box.innerHTML = '<div class="p-3 text-xs text-slate-400 text-center">No guard found matching that name.</div>';
    box.classList.remove('hidden');
    return;
  }
  box.innerHTML = matches.map(p => {
    const sName = state.sites.find(s => s.id === p.siteId)?.name || 'Unassigned';
    const bal = getGuardLedgerBalance(p.pk);
    return `
      <button type="button" onclick="document.getElementById('global-guard-results').classList.add('hidden'); document.getElementById('global-guard-search').value=''; openGuardLedgerModal('${p.pk}')"
        class="w-full text-left px-3.5 py-2.5 hover:bg-amber-50 dark:hover:bg-obsidian-800 border-b border-slate-100 dark:border-slate-800 last:border-0 flex items-center justify-between gap-2 transition">
        <div class="min-w-0">
          <div class="font-bold text-xs text-slate-900 dark:text-white truncate">${p.name}</div>
          <div class="text-[10px] text-slate-500 truncate">${p.rank} &bull; ${p.code} &bull; ${sName}</div>
        </div>
        <div class="text-right shrink-0">
          <div class="font-mono text-[11px] font-bold text-amber-600 dark:text-gold-400">₹${(p.monthlySalary || 0).toLocaleString('en-IN')}</div>
          ${bal.pendingAdvanceBalance > 0 ? `<div class="text-[9px] font-bold text-crimson-500">Adv Bal ₹${bal.pendingAdvanceBalance}</div>` : '<div class="text-[9px] text-emerald-500">Clear</div>'}
        </div>
      </button>`;
  }).join('');
  box.classList.remove('hidden');
}

document.addEventListener('click', (e) => {
  const box = document.getElementById('global-guard-results');
  const inp = document.getElementById('global-guard-search');
  if (box && inp && !box.contains(e.target) && e.target !== inp) {
    box.classList.add('hidden');
  }
});

function getAttendanceDutiesForPK(siteId, month, pk) {
  const sh = state.sheets.find(s => s.siteId === siteId && s.month === month);
  if (!sh) return 0;
  const g = sh.guards.find(x => (x.pk || x.id) === pk);
  return g ? computeGuardRow(g).totalDuties : 0;
}

function getOrCreatePaymentSheet(siteId, month, createIfMissing = true) {
  if (siteId === 'ALL') return null;
  let ps = state.paymentSheets.find(x => x.siteId === siteId && x.month === month);
  if (!ps && createIfMissing) {
    const attSheet = state.sheets.find(s => s.siteId === siteId && s.month === month);
    const rows = [];
    if (attSheet) {
      attSheet.guards.map(resolveGuard).forEach(g => {
        const p = getPersonnelByPK(g.pk) || g;
        const attInfo = getGuardMonthlySiteDuties(g.pk, month);
        const existingOther = (state.paymentSheets || []).find(x => x.month === month && (x.rows || []).some(r => r.pk === g.pk));
        if (existingOther) return; // Already combined into another site's payment sheet for this month
        const canonicalSite = resolveCanonicalPaySiteForGuard(g.pk, month, attInfo.breakdown, []);
        if (attInfo.isMultiSite && canonicalSite && canonicalSite !== siteId) return; // Belongs to canonical site's combined row
        const advInfo = getScheduledAdvanceForMonth(g.pk, month);
        rows.push({
          pk: g.pk,
          workDays: attInfo.totalDuties,
          siteBreakdown: attInfo.breakdown,
          workDaysManualOverride: false,
          minWages: p.minWages || 0,
          monthlySalary: p.monthlySalary || 0,
          basicPay: (p.basicPay !== undefined && p.basicPay !== null && p.basicPay !== '') ? Number(p.basicPay) : (p.minWages || p.monthlySalary || 0),
          epfEnabled: Boolean(p.epfEnabled),
          esicEnabled: Boolean(p.esicEnabled),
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
      });
    }
    ps = {
      id: `pay-${siteId}-${month}`,
      siteId,
      month,
      monthDays: getSiteAttendanceSlots(siteId, month).totalDays,
      rows
    };
    state.paymentSheets.push(ps);
    saveState();
  }
  return ps;
}

function syncPaymentSheetFromAttendanceAndAdvances(siteId, month, silent = false) {
  if (siteId === 'ALL') {
    let skippedLocked = 0;
    getAccessibleSites().forEach(s => {
      const existingPs = state.paymentSheets.find(x => x.siteId === s.id && x.month === month);
      if (existingPs && existingPs.adminApproved) {
        skippedLocked++;
        return;
      }
      syncPaymentSheetFromAttendanceAndAdvances(s.id, month, true);
    });
    consolidateMultiSitePaymentSheetsForMonth(month, { forceSyncAttendance: true, createMissingSheets: true, saveIfChanged: false });
    saveState();
    renderMain();
    showToast(
      skippedLocked > 0
        ? `Synced & combined multi-site duties (${formatMonthLabel(month)}). Skipped ${skippedLocked} locked site(s).`
        : `Synced Attendance, Multi-Site Duties & Advances for ALL sites (${formatMonthLabel(month)})!`,
      'success'
    );
    return;
  }
  const ps = getOrCreatePaymentSheet(siteId, month, true);
  if (ps && ps.adminApproved) {
    if (!silent) isPaymentSheetLockedGuard(ps.id);
    return;
  }
  const attSheet = state.sheets.find(s => s.siteId === siteId && s.month === month);
  let addedCount = 0;

  if (attSheet) {
    attSheet.guards.map(resolveGuard).forEach(g => {
      const p = getPersonnelByPK(g.pk) || g;
      const attInfo = getGuardMonthlySiteDuties(g.pk, month);
      const advInfo = getScheduledAdvanceForMonth(g.pk, month);

      // Check if guard already has a combined ledger row on another site for this month
      const otherPs = (state.paymentSheets || []).find(x => x.month === month && x.id !== ps.id && (x.rows || []).some(r => r.pk === g.pk));
      if (otherPs) {
        if (!otherPs.adminApproved) {
          const otherRow = otherPs.rows.find(r => r.pk === g.pk);
          if (otherRow && otherRow.paidStatus !== 'Paid') {
            otherRow.workDays = attInfo.totalDuties;
            otherRow.siteBreakdown = attInfo.breakdown;
            otherRow.workDaysManualOverride = false;
            otherRow.esicOverride = null;
          }
        }
        return;
      }

      const canonicalSite = resolveCanonicalPaySiteForGuard(g.pk, month, attInfo.breakdown, []);
      if (attInfo.isMultiSite && canonicalSite && canonicalSite !== siteId) {
        // Ensure canonical site owns the combined ledger row
        const canPs = getOrCreatePaymentSheet(canonicalSite, month, true);
        if (canPs && !canPs.adminApproved) {
          let canRow = canPs.rows.find(r => r.pk === g.pk);
          if (!canRow) {
            canPs.rows.push({
              pk: g.pk,
              workDays: attInfo.totalDuties,
              siteBreakdown: attInfo.breakdown,
              workDaysManualOverride: false,
              minWages: p.minWages || 0,
              monthlySalary: p.monthlySalary || 0,
              basicPay: (p.basicPay !== undefined && p.basicPay !== null && p.basicPay !== '') ? Number(p.basicPay) : (p.minWages || p.monthlySalary || 0),
              epfEnabled: Boolean(p.epfEnabled),
              esicEnabled: Boolean(p.esicEnabled),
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
          } else if (canRow.paidStatus !== 'Paid') {
            canRow.workDays = attInfo.totalDuties;
            canRow.siteBreakdown = attInfo.breakdown;
            canRow.workDaysManualOverride = false;
            canRow.esicOverride = null;
          }
        }
        return;
      }

      let row = ps.rows.find(r => r.pk === g.pk);
      if (!row) {
        ps.rows.push({
          pk: g.pk,
          workDays: attInfo.totalDuties,
          siteBreakdown: attInfo.breakdown,
          workDaysManualOverride: false,
          minWages: p.minWages || 0,
          monthlySalary: p.monthlySalary || 0,
          basicPay: (p.basicPay !== undefined && p.basicPay !== null && p.basicPay !== '') ? Number(p.basicPay) : (p.minWages || p.monthlySalary || 0),
          epfEnabled: Boolean(p.epfEnabled),
          esicEnabled: Boolean(p.esicEnabled),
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
        addedCount++;
      } else {
        if (row.paidStatus !== 'Paid') {
          row.workDays = attInfo.totalDuties;
          row.siteBreakdown = attInfo.breakdown;
          row.workDaysManualOverride = false;
          row.esicOverride = null;
          if (!row.advanceManualOverride) row.advanceCut = advInfo.totalDue;
        }
      }
    });
  }

  consolidateMultiSitePaymentSheetsForMonth(month, { forceSyncAttendance: true, createMissingSheets: false, saveIfChanged: false });

  ps.rows.forEach(row => {
    if (row.paidStatus === 'Paid') return;
    const advInfo = getScheduledAdvanceForMonth(row.pk, month);
    if (!row.advanceManualOverride) row.advanceCut = advInfo.totalDue;
  });

  if (typeof autoRefreshEcrFromPayroll === 'function') {
    autoRefreshEcrFromPayroll(month, { onlyIfSheetExists: true });
  }
  if (typeof autoRefreshEsicFromPayroll === 'function') {
    autoRefreshEsicFromPayroll(month, { onlyIfSheetExists: true });
  }

  saveState();
  if (!silent) {
    renderMain();
    showToast(`Synced Attendance & Combined Multi-Site Duties for ${formatMonthLabel(month)} (${addedCount} new staff added) & refreshed EPF ECR.`, 'success');
  }
}

// Instant Hover Tooltip + Inline No-Print Site-Wise Monthly Salary Editor for Multi-Site Guards
let __ncssPinnedDutyTip = false;
const payExpandedSiteWageRows = new Set();

function toggleMultiSiteWageBox(psId, pk) {
  hideHoverTip();
  __ncssPinnedDutyTip = false;
  const key = `${psId}__${pk}`;
  if (payExpandedSiteWageRows.has(key)) payExpandedSiteWageRows.delete(key);
  else payExpandedSiteWageRows.add(key);
  renderMain();
}

function updatePaymentRowSiteSalary(psId, pk, targetSiteId, val) {
  if (isPaymentSheetLockedGuard(psId)) return;
  const ps = state.paymentSheets.find(x => x.id === psId);
  const row = ps?.rows.find(r => r.pk === pk);
  if (!ps || !row) return;
  ensureDirtySnapshot('payment');
  const bd = getPaymentRowSiteBreakdown(row, ps.siteId, ps.month);
  if (!Array.isArray(row.siteBreakdown) || row.siteBreakdown.length < 2) {
    row.siteBreakdown = bd.breakdown;
  }
  if (!row.siteSalaries || typeof row.siteSalaries !== 'object') {
    row.siteSalaries = {};
    row.siteBreakdown.forEach(b => {
      row.siteSalaries[b.siteId] = Math.max(0, Number(row.monthlySalary) || 0);
    });
  }
  row.siteSalaries[targetSiteId] = Math.max(0, Number(val) || 0);
  row.esicOverride = null; // Auto-recalculate ESIC on updated combined earned money
  payExpandedSiteWageRows.add(`${psId}__${pk}`);
  paymentDirtyCount++;
  renderMain();
}

function resetPaymentRowSiteSalaries(psId, pk) {
  if (isPaymentSheetLockedGuard(psId)) return;
  const ps = state.paymentSheets.find(x => x.id === psId);
  const row = ps?.rows.find(r => r.pk === pk);
  if (!ps || !row) return;
  ensureDirtySnapshot('payment');
  delete row.siteSalaries;
  row.esicOverride = null;
  paymentDirtyCount++;
  renderMain();
  showToast('Reset to single monthly salary rate across all sites.', 'info');
}

function showMultiSiteDutyTip(ev, psId, pk, isClick = false) {
  if (ev && isClick) ev.stopPropagation();
  const ps = (state.paymentSheets || []).find(x => x.id === psId);
  const row = ps?.rows.find(r => r.pk === pk);
  if (!ps || !row) return;
  const p = getPersonnelByPK(pk) || { name: 'Guard' };
  const info = getPaymentRowSiteBreakdown(row, ps.siteId, ps.month);
  if (!info.breakdown.length) return;
  const dim = Math.max(1, Number(ps.monthDays) || daysInMonth(ps.month));
  const c = computePaymentRowAmounts(row, dim);

  const linesHtml = info.breakdown.map(b => {
    const se = (c.siteEarnings || []).find(x => x.siteId === b.siteId);
    const rateBit = c.isSiteWiseRate && se
      ? `<span class="text-[10px] text-slate-300 font-normal ml-1.5">(@ ₹${se.salary.toLocaleString('en-IN')}/mo &rarr; <strong class="text-emerald-300">₹${se.earned.toLocaleString('en-IN')}</strong>)</span>`
      : '';
    return `
      <div class="flex items-center justify-between gap-3 py-0.5 border-b border-slate-700/60 last:border-0">
        <span class="text-slate-200 font-medium">${escapeHtml(b.siteName)}</span>
        <span class="font-mono font-extrabold text-gold-400 whitespace-nowrap">= ${b.days}d${rateBit}</span>
      </div>`;
  }).join('');

  const manualNote = (Number(row.workDays) !== info.totalDuties)
    ? `<div class="text-[9.5px] text-amber-300 mt-1">Sheet Days: ${row.workDays} (manually edited)</div>`
    : '';

  const html = `
    <div class="space-y-1 min-w-[225px]">
      <div class="text-[10px] font-extrabold uppercase tracking-wider text-gold-400 border-b border-gold-400/30 pb-1">
        ${escapeHtml(p.name)} &bull; ${formatMonthLabel(ps.month)}
      </div>
      <div class="text-[11px]">${linesHtml}</div>
      <div class="flex items-center justify-between gap-3 pt-1 border-t border-gold-400/40 text-[11px] font-extrabold text-emerald-300">
        <span>Total Combined</span>
        <span class="font-mono">${info.totalDuties}d &bull; ₹${c.earned.toLocaleString('en-IN')}</span>
      </div>
      ${manualNote}
      <div class="text-[9.5px] text-slate-400 pt-0.5">Click <strong>₹ Site Wages</strong> below name to set different salaries per site</div>
    </div>`;

  if (isClick) __ncssPinnedDutyTip = true;
  showHoverTip(ev, html);
}

function hideMultiSiteDutyTip() {
  if (__ncssPinnedDutyTip) return;
  hideHoverTip();
}

document.addEventListener('click', () => {
  if (__ncssPinnedDutyTip) {
    __ncssPinnedDutyTip = false;
    hideHoverTip();
  }
});

// -------------------------------------------------------------------------
// DEDICATED PAGE A: PAYMENT SHEET (SALARY, OPTIONAL EPF/ESIC, ADV BALANCE & DUES)
// -------------------------------------------------------------------------
function renderPaymentSheetPage() {
  const accSites = getAccessibleSites();
  const accSiteIds = new Set(accSites.map(s => s.id));
  if (paySelectedSite !== 'ALL' && !accSiteIds.has(paySelectedSite)) {
    paySelectedSite = 'ALL';
  }
  setHeader(
    isBranchIncharge() ? `Branch Payment Sheet (${getUserRegionSummary()})` : 'Payment Sheet (Monthly Payroll)',
    'Manage guard salaries, optional per-person EPF & ESIC, Advance Balance, Pending Dues & net payout'
  );
  const container = document.getElementById('main-content');
  const isAdmin = currentUser.role === 'admin';
  const rates = getPayrollRates();

  const siteOptions = `<option value="ALL" ${paySelectedSite==='ALL'?'selected':''}>${isBranchIncharge() ? 'All My Branch Sites (' + accSites.length + ')' : 'All Sites (Consolidated)'}</option>` +
    accSites.map(s => `<option value="${s.id}" ${paySelectedSite===s.id?'selected':''}>${s.name} (${s.city})</option>`).join('');

  let entries = [];
  let activeSheetObj = null;

  // Combine multi-site duties cleanly ONLY when not mid-edit (prevents lag & cloud echo during live typing)
  if (paymentDirtyCount === 0) {
    consolidateMultiSitePaymentSheetsForMonth(paySelectedMonth, {
      forceSyncAttendance: false,
      createMissingSheets: (paySelectedSite === 'ALL'),
      saveIfChanged: true
    });
  }

  if (paySelectedSite === 'ALL') {
    const seenPks = new Set();
    accSites.forEach(s => {
      const ps = state.paymentSheets.find(x => x.siteId === s.id && x.month === paySelectedMonth);
      if (ps) {
        ps.rows.forEach(row => {
          if (seenPks.has(row.pk)) return;
          seenPks.add(row.pk);
          entries.push({ psId: ps.id, siteId: s.id, monthDays: ps.monthDays, row });
        });
      }
    });
  } else {
    activeSheetObj = getOrCreatePaymentSheet(paySelectedSite, paySelectedMonth, true);
    activeSheetObj.rows.forEach(row => entries.push({ psId: activeSheetObj.id, siteId: paySelectedSite, monthDays: activeSheetObj.monthDays, row }));
  }

  // Filter by guard name if search active
  const q = (paySearchQuery || '').trim().toLowerCase();
  if (q) {
    entries = entries.filter(e => {
      const p = getPersonnelByPK(e.row.pk) || {};
      return `${p.name || ''} ${p.code || ''} ${p.rank || ''}`.toLowerCase().includes(q);
    });
  }

  // Auto-sync non-overridden advance cuts ONLY for Unpaid salary rows (never touch already-Paid rows!)
  entries.forEach(e => {
    if (!e.row.advanceManualOverride && e.row.paidStatus !== 'Paid') {
      e.row.advanceCut = getScheduledAdvanceForMonth(e.row.pk, paySelectedMonth).totalDue;
    }
  });

  let totEarned = 0, totEpf = 0, totEsic = 0, totAdvCut = 0, totDress = 0, totIns = 0, totReg = 0, totOther = 0, totExtraCharges = 0, totNet = 0, paidCount = 0;

  const rowsHtml = entries.map(e => {
    const { psId, siteId, monthDays, row } = e;
    const psObjForRow = state.paymentSheets.find(x => x.id === psId);
    const rowLocked = Boolean(psObjForRow?.adminApproved);
    const p = getPersonnelByPK(row.pk) || { pk: row.pk, name: 'Unknown Staff', code: '—', rank: 'S/G', siteId };
    const sName = state.sites.find(s => s.id === siteId)?.name || '';
    const c = computePaymentRowAmounts(row, monthDays);
    const advInfo = getScheduledAdvanceForMonth(row.pk, paySelectedMonth);
    const remainingDuesAfterCut = Math.max(0, advInfo.totalDue - c.advanceCut);

    totEarned += c.earned;
    totEpf += c.epfAmt;
    totEsic += c.esicAmt;
    totAdvCut += c.advanceCut;
    totDress += c.dressDed;
    totIns += c.insuranceDed;
    totReg += c.regDed;
    totOther += c.otherDed;
    totExtraCharges += c.extraChargesTotal;
    totNet += c.netPayable;
    if (row.paidStatus === 'Paid') paidCount++;

    return `
      <tr class="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50/70 dark:hover:bg-obsidian-800/40 text-xs">
        <td class="px-3.5 py-2.5 min-w-[225px] align-top">
          <button type="button" onclick="openGuardLedgerModal('${p.pk}')" title="Click for full Guard Details, Attendance & Balance Ledger" class="font-bold text-slate-900 dark:text-white hover:text-amber-600 dark:hover:text-gold-400 hover:underline text-left block transition">${p.name}</button>
          <div class="flex items-center gap-1.5 mt-0.5 flex-wrap">
            <span class="px-1.5 py-0.5 rounded text-[9px] font-extrabold ${p.rank==='S/S' ? 'bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300' : 'bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'}">${p.rank}</span>
            <span class="font-mono text-[10px] text-slate-500">${p.code}</span>
            ${(() => {
              const bd = getPaymentRowSiteBreakdown(row, siteId, paySelectedMonth);
              if (bd.isMultiSite) {
                const isOpen = payExpandedSiteWageRows.has(`${psId}__${row.pk}`);
                return `<button type="button"
                    onmouseenter="showMultiSiteDutyTip(event,'${psId}','${row.pk}')"
                    onmousemove="positionHoverTip(event)"
                    onmouseleave="hideMultiSiteDutyTip()"
                    onclick="toggleMultiSiteWageBox('${psId}','${row.pk}')"
                    class="no-print inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-amber-100 hover:bg-amber-500 text-amber-900 hover:text-obsidian-950 dark:bg-gold-400/20 dark:hover:bg-gold-400 dark:text-gold-400 dark:hover:text-obsidian-950 border border-amber-300 dark:border-gold-400/45 text-[9.5px] font-extrabold transition cursor-pointer"
                    aria-label="Multi-site duty breakdown">
                    <span class="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full bg-amber-500 dark:bg-gold-400 text-obsidian-950 text-[9px] font-black leading-none">i</span>
                    <span>${bd.siteCount} Sites</span>
                  </button>
                  <button type="button"
                    onclick="toggleMultiSiteWageBox('${psId}','${row.pk}')"
                    title="Enter different monthly salary for each site (hidden while printing)"
                    class="no-print inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9.5px] font-extrabold border transition ${
                      c.isSiteWiseRate
                        ? 'bg-emerald-100 hover:bg-emerald-600 text-emerald-800 hover:text-white dark:bg-emerald-500/20 dark:text-emerald-300 border-emerald-400'
                        : (isOpen
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white dark:bg-indigo-500/15 dark:text-indigo-300 border-indigo-300 dark:border-indigo-500/40')
                    }">
                    <span>${c.isSiteWiseRate ? '₹ Split Rate ✓' : (isOpen ? '₹ Hide Wages' : '₹ Site Wages')}</span>
                  </button>`;
              }
              return paySelectedSite === 'ALL' ? `<span class="text-[10px] text-slate-400">&bull; ${escapeHtml(sName)}</span>` : '';
            })()}
          </div>
          ${(() => {
            const bd = getPaymentRowSiteBreakdown(row, siteId, paySelectedMonth);
            const isOpen = payExpandedSiteWageRows.has(`${psId}__${row.pk}`);
            if (!bd.isMultiSite || !isOpen) return '';
            const dimVal = Math.max(1, Number(monthDays) || 30);
            const baseSalVal = Math.max(0, Number(row.monthlySalary) || 0);
            const siteRowsHtml = bd.breakdown.map(b => {
              const rawS = row.siteSalaries ? row.siteSalaries[b.siteId] : undefined;
              const curSal = (rawS !== undefined && rawS !== null && rawS !== '') ? Math.max(0, Number(rawS) || 0) : baseSalVal;
              const partEarned = Math.round(((Number(b.days) || 0) / dimVal) * curSal);
              return `
                <div class="flex items-center justify-between gap-1.5 py-1 border-b border-amber-200/60 dark:border-slate-800 last:border-0">
                  <div class="min-w-0 flex-1">
                    <div class="text-[10px] font-bold text-slate-800 dark:text-slate-200 truncate" title="${escapeHtml(b.siteName)}">${escapeHtml(b.siteName)}</div>
                    <div class="text-[9px] font-mono text-slate-500">${b.days}d / ${dimVal}d &rarr; <strong class="text-emerald-700 dark:text-emerald-400">₹${partEarned.toLocaleString('en-IN')}</strong></div>
                  </div>
                  <div class="flex items-center gap-0.5 shrink-0">
                    <span class="text-[9.5px] text-slate-400 font-bold">₹</span>
                    <input type="number" min="0" step="any" value="${curSal}" ${rowLocked ? 'disabled' : ''}
                      onchange="updatePaymentRowSiteSalary('${psId}','${row.pk}','${b.siteId}',this.value)"
                      title="Monthly salary at ${escapeHtml(b.siteName)} (₹/month)"
                      class="w-16 px-1.5 py-1 rounded-md bg-white dark:bg-obsidian-900 border border-amber-400 dark:border-gold-400/50 text-right font-mono font-bold text-[10.5px] text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none" />
                  </div>
                </div>`;
            }).join('');
            return `
              <div class="no-print mt-2 p-2 rounded-xl bg-amber-50/90 dark:bg-obsidian-950 border border-amber-300 dark:border-gold-400/40 shadow-xs space-y-1">
                <div class="flex items-center justify-between gap-1 pb-1 border-b border-amber-200 dark:border-slate-800">
                  <span class="text-[9px] font-extrabold uppercase tracking-wider text-amber-900 dark:text-gold-400">Per-Site Monthly Salary (Not Printed)</span>
                  ${c.isSiteWiseRate && !rowLocked ? `<button type="button" onclick="resetPaymentRowSiteSalaries('${psId}','${row.pk}')" class="text-[9px] font-bold text-crimson-600 dark:text-red-400 hover:underline">Reset</button>` : ''}
                </div>
                ${siteRowsHtml}
                <div class="flex items-center justify-between pt-1 text-[10px] font-extrabold text-emerald-700 dark:text-emerald-400">
                  <span>Earned (${row.workDays}d):</span>
                  <span class="font-mono">₹${c.earned.toLocaleString('en-IN')}</span>
                </div>
              </div>`;
          })()}
        </td>
        <td class="px-2 py-2 text-center align-top">
          <input type="number" min="0" max="62" step="0.5" value="${row.workDays}" ${rowLocked ? 'disabled' : ''} onchange="updatePaymentRowField('${psId}','${row.pk}','workDays',this.value)"
            class="w-14 px-1.5 py-1.5 rounded-lg bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-center font-mono font-bold text-xs focus:border-amber-500 focus:outline-none" />
        </td>
        <td class="px-2 py-2 text-center align-top">
          ${c.isSiteWiseRate ? `
            <button type="button" onclick="toggleMultiSiteWageBox('${psId}','${row.pk}')" title="Per-site salaries active — click to edit below guard name"
              class="w-20 px-1.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-400 text-center transition hover:bg-emerald-100">
              <div class="font-mono font-extrabold text-[11px] text-emerald-800 dark:text-emerald-300">₹${c.effectiveMonthlySalary.toLocaleString('en-IN')}</div>
              <div class="no-print text-[8.5px] font-bold text-emerald-700 dark:text-emerald-400 leading-tight">Split Rate ✎</div>
            </button>` : `
            <input type="number" min="0" step="any" value="${row.monthlySalary}" ${rowLocked ? 'disabled' : ''} onchange="updatePaymentRowField('${psId}','${row.pk}','monthlySalary',this.value)" title="Monthly / Gross Salary (₹)"
              class="w-20 px-1.5 py-1.5 rounded-lg bg-amber-50/70 dark:bg-obsidian-950 border border-amber-400 text-right font-mono font-bold text-xs focus:border-amber-500 focus:outline-none" />`}
        </td>
        <td class="px-2.5 py-2 text-right font-mono font-bold text-slate-900 dark:text-white whitespace-nowrap align-top">
          <div>₹${c.earned.toLocaleString('en-IN')}</div>
          ${c.isSiteWiseRate ? `<div class="no-print text-[8.5px] font-sans font-bold text-emerald-600 dark:text-emerald-400">Site-wise calc</div>` : ''}
        </td>

        <!-- Editable Basic Pay (Screen Only — Hidden While Printing!) -->
        <td class="no-print px-2 py-2 text-center">
          <input type="number" min="0" step="any" value="${c.basicPay}" ${rowLocked ? 'disabled' : ''} onchange="updatePaymentRowField('${psId}','${row.pk}','basicPay',this.value)" title="Basic Pay (₹) — EPF Base (ESIC is calculated on Earned Money)"
            class="w-20 px-1.5 py-1.5 rounded-lg bg-indigo-50/80 dark:bg-indigo-500/10 border border-indigo-400 dark:border-indigo-500/50 text-right font-mono font-bold text-xs text-indigo-900 dark:text-indigo-200 focus:border-indigo-500 focus:outline-none" />
        </td>

        <!-- Optional EPF per person (Admin can disable for any guard) -->
        <td class="px-2 py-2 text-center whitespace-nowrap">
          <div class="inline-flex flex-col items-center gap-1">
            <label class="inline-flex items-center gap-1 cursor-pointer text-[10px] font-bold ${c.epfOn ? 'text-blue-700 dark:text-blue-400' : 'text-slate-400'}">
              <input type="checkbox" ${c.epfOn ? 'checked' : ''} ${(!isAdmin || rowLocked) ? 'disabled' : ''} onchange="togglePaymentRowStatutory('${psId}','${row.pk}','epfEnabled',this.checked)" class="w-3.5 h-3.5 accent-blue-600" />
              <span>${c.epfOn ? 'ON' : 'Off'}</span>
            </label>
            ${c.epfOn ? `
              <input type="number" min="0" step="any" value="${c.epfAmt}" ${rowLocked ? 'disabled' : ''} onchange="updatePaymentRowStatutoryOverride('${psId}','${row.pk}','epfOverride',this.value)"
                class="w-16 px-1.5 py-1 rounded-md bg-blue-50/70 dark:bg-blue-500/10 border border-blue-300 dark:border-blue-500/40 text-right font-mono text-[11px] font-bold text-blue-800 dark:text-blue-300" />
              ${row.epfSyncedFromEcr ? '<span class="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-[8.5px] font-extrabold tracking-tight" title="Synced directly from Locked EPF ECR">ECR ✓</span>' : ''}` : '<span class="text-[10px] text-slate-400">—</span>'}
          </div>
        </td>

        <!-- Optional ESIC per person (Admin can disable for any guard) -->
        <td class="px-2 py-2 text-center whitespace-nowrap">
          <div class="inline-flex flex-col items-center gap-1">
            <label class="inline-flex items-center gap-1 cursor-pointer text-[10px] font-bold ${c.esicOn ? 'text-purple-700 dark:text-purple-400' : 'text-slate-400'}">
              <input type="checkbox" ${c.esicOn ? 'checked' : ''} ${(!isAdmin || rowLocked) ? 'disabled' : ''} onchange="togglePaymentRowStatutory('${psId}','${row.pk}','esicEnabled',this.checked)" class="w-3.5 h-3.5 accent-purple-600" />
              <span>${c.esicOn ? 'ON' : 'Off'}</span>
            </label>
            ${c.esicOn ? `
              <input type="number" min="0" step="any" value="${c.esicAmt}" ${rowLocked ? 'disabled' : ''} onchange="updatePaymentRowStatutoryOverride('${psId}','${row.pk}','esicOverride',this.value)"
                class="w-16 px-1.5 py-1 rounded-md bg-purple-50/70 dark:bg-purple-500/10 border border-purple-300 dark:border-purple-500/40 text-right font-mono text-[11px] font-bold text-purple-800 dark:text-purple-300" />
              ${row.esicSyncedFromSheet ? '<span class="px-1.5 py-0.5 rounded bg-purple-100 dark:bg-purple-500/20 text-purple-700 dark:text-purple-300 text-[8.5px] font-extrabold tracking-tight" title="Synced directly from Locked ESIC Return">ESIC ✓</span>' : ''}` : '<span class="text-[10px] text-slate-400">—</span>'}
          </div>
        </td>

        <!-- Crystal-Clear Advance Balance (Taken) & Pending Dues -->
        <td class="px-2.5 py-2 whitespace-nowrap">
          <div class="space-y-1 text-[10px]">
            <div class="flex items-center justify-between gap-2">
              <span class="text-slate-500 font-semibold">Adv. Balance:</span>
              <span class="font-mono font-bold ${advInfo.scheduledThisMonth > 0 ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400'}">₹${advInfo.scheduledThisMonth.toLocaleString('en-IN')}</span>
            </div>
            <div class="flex items-center justify-between gap-2">
              <span class="text-slate-500 font-semibold">Prev. Dues:</span>
              <span class="font-mono font-bold ${advInfo.carryForward > 0 ? 'text-amber-600 dark:text-gold-400' : 'text-slate-400'}">₹${advInfo.carryForward.toLocaleString('en-IN')}</span>
            </div>
          </div>
        </td>

        <!-- Editable Advance Cut from Salary -->
        <td class="px-2 py-2 text-center">
          <div class="inline-flex flex-col items-end">
            <div class="flex items-center gap-1">
              <input type="number" min="0" step="any" value="${c.advanceCut}" ${rowLocked ? 'disabled' : ''} onchange="updatePaymentRowField('${psId}','${row.pk}','advanceCut',this.value)"
                class="w-20 px-1.5 py-1.5 rounded-lg bg-red-50/70 dark:bg-crimson-600/10 border border-red-300 dark:border-crimson-600/50 text-right font-mono font-bold text-xs text-crimson-700 dark:text-red-300 focus:border-crimson-500 focus:outline-none" />
              ${row.advanceManualOverride ? `<button type="button" onclick="resetRowAdvanceToDue('${psId}','${row.pk}')" title="Reset to total due ₹${advInfo.totalDue}" class="p-1 rounded bg-slate-200 dark:bg-obsidian-800 text-slate-600 dark:text-slate-300 hover:text-amber-500"><i data-lucide="rotate-ccw" class="w-3 h-3"></i></button>` : ''}
            </div>
            ${(advInfo.totalDue <= 0 && c.advanceCut <= 0)
              ? `<div class="text-[9px] text-slate-400 mt-0.5">No Dues</div>`
              : (row.paidStatus === 'Paid'
                  ? (remainingDuesAfterCut > 0
                      ? `<div class="text-[9px] font-mono font-bold text-amber-600 dark:text-gold-400 mt-0.5">Paid • Bal: ₹${remainingDuesAfterCut}</div>`
                      : `<div class="text-[9px] font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">✓ Cleared (Paid)</div>`)
                  : (remainingDuesAfterCut > 0
                      ? `<div class="text-[9px] font-mono font-bold text-crimson-600 dark:text-red-400 mt-0.5" title="Advance clears only after Pay Slip is marked Paid (Cash/Cheque/Bank)">Pending Pay • Bal: ₹${remainingDuesAfterCut}</div>`
                      : `<div class="text-[9px] font-bold text-amber-600 dark:text-gold-400 mt-0.5" title="Advance clears only after Pay Slip is marked Paid (Cash/Cheque/Bank)">⏳ Pending Pay (Not Cleared)</div>`))}
          </div>
        </td>

        <!-- Editable Guard-Wise Dress, Insurance (₹100/mo fixed default), Registration & Other Charge -->
        <td class="px-1.5 py-2 text-center">
          <input type="number" min="0" step="any" value="${c.dressDed}" ${rowLocked ? 'disabled' : ''} onchange="updatePaymentRowField('${psId}','${row.pk}','dressDed',this.value)" title="Dress Charge (₹)"
            class="w-16 px-1.5 py-1.5 rounded-lg bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-right font-mono font-semibold text-xs focus:border-amber-500 focus:outline-none" />
        </td>
        <td class="px-1.5 py-2 text-center">
          <input type="number" min="0" step="any" value="${c.insuranceDed}" ${rowLocked ? 'disabled' : ''} onchange="updatePaymentRowField('${psId}','${row.pk}','insuranceDed',this.value)" title="Insurance Charge (Default ₹100/month — editable per guard)"
            class="w-16 px-1.5 py-1.5 rounded-lg bg-teal-50/70 dark:bg-teal-500/10 border border-teal-300 dark:border-teal-500/40 text-right font-mono font-bold text-xs text-teal-800 dark:text-teal-300 focus:border-teal-500 focus:outline-none" />
        </td>
        <td class="px-1.5 py-2 text-center">
          <input type="number" min="0" step="any" value="${c.regDed}" ${rowLocked ? 'disabled' : ''} onchange="updatePaymentRowField('${psId}','${row.pk}','regDed',this.value)" title="Registration Charge (₹)"
            class="w-16 px-1.5 py-1.5 rounded-lg bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-right font-mono font-semibold text-xs focus:border-amber-500 focus:outline-none" />
        </td>
        <td class="px-1.5 py-2 text-center">
          <input type="number" min="0" step="any" value="${c.otherDed}" ${rowLocked ? 'disabled' : ''} onchange="updatePaymentRowField('${psId}','${row.pk}','otherDed',this.value)" title="Other Charge (₹)"
            class="w-16 px-1.5 py-1.5 rounded-lg bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-right font-mono font-semibold text-xs focus:border-amber-500 focus:outline-none" />
        </td>

        <td class="px-3 py-2 text-right font-mono font-extrabold text-sm whitespace-nowrap ${c.netPayable >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-crimson-600 dark:text-red-400'}">
          ₹${c.netPayable.toLocaleString('en-IN')}
        </td>
        <td class="px-2.5 py-2 text-center whitespace-nowrap">
          <div class="inline-flex flex-col items-center gap-1">
            <div class="inline-flex items-center gap-1">
              <button type="button" onclick="openGuardPayModal('${psId}','${row.pk}')" title="Open Guard Payment Slip: Pay via Bank (SBI Saral / UPI), Cash, or Already Paid" class="px-2.5 py-1 rounded-full text-[10px] font-bold transition inline-flex items-center gap-1 ${row.paidStatus==='Paid' ? 'bg-emerald-100 hover:bg-emerald-200 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/40' : 'bg-gradient-to-r from-amber-500 to-gold-400 hover:from-gold-400 hover:to-amber-400 text-obsidian-950 shadow-sm'}">
                ${row.paidStatus === 'Paid' ? `✓ Paid${row.paidMode ? ' (' + escapeHtml(row.paidMode.split(' ')[0]) + ')' : ''}` : 'Pay / Slip →'}
              </button>
              ${(isAdmin && !rowLocked) ? `<button type="button" onclick="removePaymentSheetRow('${psId}','${row.pk}')" title="Remove from this Payment Sheet" class="p-1.5 rounded-lg text-crimson-500 hover:bg-red-50 dark:hover:bg-crimson-600/20"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>` : (rowLocked ? '<span class="text-[11px] text-emerald-600 dark:text-emerald-400" title="Payment Sheet Locked">🔒</span>' : '')}
            </div>
            ${p.bankAc ? `<span class="text-[9px] font-mono text-blue-600 dark:text-blue-400" title="${escapeHtml(p.bankName || 'Bank')} • ${escapeHtml(p.bankIfsc || '')}">🏦 ${escapeHtml(maskSensitiveNumber(p.bankAc))}</span>` : '<span class="text-[9px] text-slate-400">No Bank Linked</span>'}
          </div>
        </td>
      </tr>`;
  }).join('');

  const activeMonthDays = activeSheetObj ? activeSheetObj.monthDays : daysInMonth(paySelectedMonth);
  const monthSheetsForLock = (paySelectedSite === 'ALL')
    ? state.paymentSheets.filter(x => x.month === paySelectedMonth && (x.rows || []).length > 0)
    : (activeSheetObj ? [activeSheetObj] : []);
  const lockedMonthSheets = monthSheetsForLock.filter(x => Boolean(x.adminApproved));
  const unlockedMonthSheets = monthSheetsForLock.filter(x => !x.adminApproved);
  const isSingleLocked = Boolean(paySelectedSite !== 'ALL' && activeSheetObj && activeSheetObj.adminApproved);
  const isAllSitesAllLocked = Boolean(paySelectedSite === 'ALL' && monthSheetsForLock.length > 0 && unlockedMonthSheets.length === 0);

  container.innerHTML = `
    <!-- Payment Sheet Locked Banner (Single Site OR All Sites Locked) -->
    ${(isSingleLocked || isAllSitesAllLocked) ? `
      <div class="mb-4 p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 border-2 border-emerald-400 dark:border-emerald-500/50 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div class="flex items-center gap-3 text-xs text-emerald-950 dark:text-emerald-200">
          <div class="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
            <i data-lucide="lock" class="w-4 h-4"></i>
          </div>
          <div>
            <div class="font-extrabold uppercase tracking-wide">
              ${isSingleLocked
                ? `Payment Sheet Locked (${escapeHtml(state.sites.find(s => s.id === paySelectedSite)?.name || 'Site')} — ${formatMonthLabel(paySelectedMonth)}) ✓`
                : `All ${lockedMonthSheets.length} Site Payment Sheets Locked for ${formatMonthLabel(paySelectedMonth)} ✓`}
            </div>
            <div class="text-[11px] opacity-90 mt-0.5">
              ${isSingleLocked
                ? `Approved &amp; Locked by <strong>${escapeHtml(activeSheetObj.adminApprovedBy || 'Admin')}</strong>${activeSheetObj.lockedAt ? ' (' + escapeHtml(activeSheetObj.lockedAt) + ')' : ''} &bull; All fields are protected from accidental edits. Download PDF / JPG / Excel anytime.`
                : `All sites for ${formatMonthLabel(paySelectedMonth)} are locked &amp; protected from accidental edits. Unlock any site or all sites as Admin to edit.`}
            </div>
          </div>
        </div>
        ${isAdmin ? `
          <button type="button" onclick="${isSingleLocked ? `requestAdminUnlock('payment','${activeSheetObj.id}')` : `requestAdminUnlock('payment_all','${paySelectedMonth}')`}" class="px-4 py-2 rounded-xl bg-amber-500 hover:bg-gold-400 text-obsidian-950 text-xs font-extrabold shadow inline-flex items-center gap-1.5 transition">
            <i data-lucide="lock-open" class="w-3.5 h-3.5"></i> ${isSingleLocked ? 'Unlock to Edit (Admin)' : 'Unlock All Sites (Admin)'}
          </button>` : ''}
      </div>` : ''}

    <!-- Payment Sheet Controls Bar -->
    <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-sm mb-5 space-y-4">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div class="flex flex-wrap items-end gap-2.5">
          <div>
            <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Client Site</label>
            <select id="pay-site-select" onchange="changePaymentSiteOrMonth('site', this.value)" class="px-3 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-bold">
              ${siteOptions}
            </select>
          </div>
          <div>
            <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Salary Month</label>
            <input id="pay-month-select" type="month" value="${paySelectedMonth}" onchange="changePaymentSiteOrMonth('month', this.value)" class="px-3 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-mono font-bold" />
          </div>
          <div>
            <label class="block text-[10px] font-bold uppercase text-amber-600 dark:text-gold-400 mb-1">Load / Show</label>
            <button type="button" onclick="loadPaymentSiteAndShowSummary()" title="Load selected site or All Sites payment summary directly" class="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-gold-400 hover:from-gold-400 hover:to-amber-400 text-obsidian-950 text-xs font-extrabold shadow inline-flex items-center gap-1.5 transition">
              <i data-lucide="search" class="w-3.5 h-3.5"></i> Show Summary
            </button>
          </div>
          ${paySelectedSite !== 'ALL' ? `
            <div>
              <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Month Days</label>
              <select ${isSingleLocked ? 'disabled' : ''} onchange="updatePaymentSheetMonthDays('${activeSheetObj.id}', this.value)" class="px-2.5 py-2 rounded-xl bg-amber-50 dark:bg-obsidian-950 border border-amber-400 text-xs font-mono font-bold ${isSingleLocked ? 'opacity-60 cursor-not-allowed' : ''}">
                ${[24,25,26,27,28,29,30,31].map(d => `<option value="${d}" ${Number(activeMonthDays)===d?'selected':''}>${d} Days</option>`).join('')}
              </select>
            </div>` : ''}
          <div>
            <label class="block text-[10px] font-bold uppercase text-blue-600 dark:text-blue-400 mb-1">EPF %</label>
            <input type="number" min="0" max="25" step="0.5" value="${rates.epfRate}" ${!isAdmin ? 'disabled' : ''} onchange="updateGlobalPayrollRate('epfRate', this.value)" class="w-16 px-2 py-2 rounded-xl bg-blue-50/60 dark:bg-obsidian-950 border border-blue-300 dark:border-blue-500/40 text-xs font-mono font-bold text-center" />
          </div>
          <div>
            <label class="block text-[10px] font-bold uppercase text-purple-600 dark:text-purple-400 mb-1">ESIC %</label>
            <input type="number" min="0" max="10" step="0.05" value="${rates.esicRate}" ${!isAdmin ? 'disabled' : ''} onchange="updateGlobalPayrollRate('esicRate', this.value)" class="w-16 px-2 py-2 rounded-xl bg-purple-50/60 dark:bg-obsidian-950 border border-purple-300 dark:border-purple-500/40 text-xs font-mono font-bold text-center" />
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <button onclick="savePaymentSheetChanges()" class="${paymentDirtyCount > 0
            ? 'px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-gold-400 hover:from-gold-400 hover:to-amber-400 text-obsidian-950 text-xs font-extrabold shadow-md ring-2 ring-amber-400/50 inline-flex items-center gap-1.5 transition'
            : 'px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition'}">
            <i data-lucide="${paymentDirtyCount > 0 ? 'save' : 'check-circle-2'}" class="w-3.5 h-3.5"></i>
            ${paymentDirtyCount > 0 ? `Save Payment Sheet (${paymentDirtyCount} edits)` : (state.lastPaymentSavedAt ? `Saved (${state.lastPaymentSavedAt})` : 'Save Payment Sheet')}
          </button>
          ${paySelectedSite !== 'ALL' && !isSingleLocked ? `
            <button onclick="openGuardModal('${paySelectedSite}','${paySelectedMonth}',null,'S/G','payment')" class="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5">
              <i data-lucide="user-plus" class="w-3.5 h-3.5"></i> + Call / Add Guard
            </button>` : ''}
          ${!isSingleLocked && !isAllSitesAllLocked ? `
            <button onclick="syncPaymentSheetFromAttendanceAndAdvances('${paySelectedSite}','${paySelectedMonth}')" class="px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-obsidian-800 hover:bg-slate-800 text-white dark:text-gold-400 border border-slate-700 text-xs font-bold inline-flex items-center gap-1.5">
              <i data-lucide="refresh-cw" class="w-3.5 h-3.5"></i> Sync Attendance
            </button>` : ''}
          ${paySelectedSite !== 'ALL' && activeSheetObj && isAdmin && !activeSheetObj.adminApproved ? `
            <button type="button" onclick="approvePaymentSheetAdmin('${activeSheetObj.id}')" class="px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow">
              <i data-lucide="lock" class="w-3.5 h-3.5"></i> Lock Payment Sheet
            </button>` : ''}
          ${paySelectedSite !== 'ALL' && activeSheetObj && activeSheetObj.adminApproved ? `
            <span class="px-3 py-2 rounded-xl bg-emerald-100 dark:bg-emerald-500/20 border border-emerald-300 dark:border-emerald-500/40 text-emerald-900 dark:text-emerald-300 text-xs font-extrabold inline-flex items-center gap-1.5">
              <i data-lucide="lock" class="w-3.5 h-3.5"></i> Locked
            </span>
            ${isAdmin ? `<button type="button" onclick="requestAdminUnlock('payment','${activeSheetObj.id}')" class="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-gold-400 text-obsidian-950 text-xs font-extrabold inline-flex items-center gap-1.5 shadow"><i data-lucide="lock-open" class="w-3.5 h-3.5"></i> Unlock to Edit</button>` : ''}` : ''}
          ${paySelectedSite === 'ALL' && isAdmin && unlockedMonthSheets.length > 0 ? `
            <button type="button" onclick="lockAllPaymentSheetsForMonth('${paySelectedMonth}')" class="px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow">
              <i data-lucide="lock" class="w-3.5 h-3.5"></i> Lock All Sites (${unlockedMonthSheets.length})
            </button>` : ''}
          ${paySelectedSite === 'ALL' && lockedMonthSheets.length > 0 ? `
            <span class="px-3 py-2 rounded-xl bg-emerald-100 dark:bg-emerald-500/20 border border-emerald-300 dark:border-emerald-500/40 text-emerald-900 dark:text-emerald-300 text-xs font-extrabold inline-flex items-center gap-1.5">
              <i data-lucide="lock" class="w-3.5 h-3.5"></i> ${lockedMonthSheets.length}/${monthSheetsForLock.length} Locked
            </span>
            ${isAdmin ? `<button type="button" onclick="requestAdminUnlock('payment_all','${paySelectedMonth}')" class="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-gold-400 text-obsidian-950 text-xs font-extrabold inline-flex items-center gap-1.5 shadow"><i data-lucide="lock-open" class="w-3.5 h-3.5"></i> Unlock All</button>` : ''}` : ''}
          <button onclick="requestPaymentDownload('GST_ONLY','${paySelectedMonth}','pdf',{layout:'gst_bank',scope:'GST_ONLY'})" title="All GST Sites Together (Portrait): Rank, Bank A/C & IFSC, Monthly Wages, Rate, Days, EPFO Cut, ESIC Cut, Total Amount & Signature/Remark (No Advance, No UAN, No Basic Pay)" class="px-3 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-gold-400 hover:from-gold-400 hover:to-amber-400 text-obsidian-950 text-xs font-extrabold shadow inline-flex items-center gap-1.5 transition">
            <i data-lucide="building-2" class="w-3.5 h-3.5"></i> GST Bank Sheet
          </button>
          <button onclick="requestPaymentDownload('ALL','${paySelectedMonth}','pdf',{layout:'signature_register',scope:'ALL'})" title="All Sites (GST + Non-GST) Salary Distribution Sheet with Guard Signature & Remark columns" class="px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow inline-flex items-center gap-1.5 transition">
            <i data-lucide="pen-line" class="w-3.5 h-3.5"></i> All-Site Sign Sheet
          </button>
          <button onclick="requestPaymentDownload('${paySelectedSite}','${paySelectedMonth}','pdf',{layout:'combined_full',scope:'${paySelectedSite}'})" title="Open Payment Sheet Print Studio (Switch Layouts, Scope & Signature/Remark)" class="px-3 py-2 rounded-xl bg-crimson-600 hover:bg-crimson-700 text-white text-xs font-bold inline-flex items-center gap-1.5">
            <i data-lucide="file-down" class="w-3.5 h-3.5"></i> PDF / Layouts
          </button>
          <button onclick="requestPaymentDownload('${paySelectedSite}','${paySelectedMonth}','jpg',{layout:'combined_full',scope:'${paySelectedSite}'})" class="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-1.5">
            <i data-lucide="image" class="w-3.5 h-3.5"></i> JPG
          </button>
          <button onclick="requestPaymentDownload('${paySelectedSite}','${paySelectedMonth}','excel',{layout:'combined_full',scope:'${paySelectedSite}'})" class="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5">
            <i data-lucide="file-spreadsheet" class="w-3.5 h-3.5"></i> Excel
          </button>
          <button onclick="exportSbiBulkPayoutCSV('${paySelectedSite}','${paySelectedMonth}')" title="Export Bank Bulk Salary CSV for SBI Corporate / YONO Business Saral Upload" class="px-3 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow">
            <i data-lucide="landmark" class="w-3.5 h-3.5 text-gold-400"></i> SBI Bank Bulk CSV
          </button>
        </div>
      </div>

      <div class="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <input id="pay-search-input" type="text" value="${paySearchQuery}" oninput="handleSearchInput('pay', this)" placeholder="Search guard by name on this sheet..." class="px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs min-w-[230px] focus:border-amber-500 focus:outline-none" />
        <div class="text-[11px] text-slate-500 dark:text-slate-400">
          Click any <strong>Guard Name</strong> for full profile &bull; <strong>EPF</strong> is on <strong>Basic Pay</strong> &bull; <strong>ESIC (${rates.esicRate}%)</strong> is on <strong>Earned Money</strong> of that month
        </div>
      </div>
    </div>

    <!-- KPI Strip -->
    <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-5">
      <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 border-t-4 border-t-blue-500">
        <div class="text-[10px] uppercase text-slate-500 font-bold">Total Earned Salary</div>
        <div class="font-display text-2xl font-bold text-blue-600 dark:text-blue-400 mt-0.5">₹${totEarned.toLocaleString('en-IN')}</div>
        <div class="text-[10px] text-slate-400">${entries.length} staff (${paidCount} Paid)</div>
      </div>
      <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 border-t-4 border-t-indigo-500">
        <div class="text-[10px] uppercase text-slate-500 font-bold">EPF Deducted</div>
        <div class="font-display text-2xl font-bold text-indigo-600 dark:text-indigo-400 mt-0.5">₹${totEpf.toLocaleString('en-IN')}</div>
        <div class="text-[10px] text-slate-400">${rates.epfRate}% of Basic Pay</div>
      </div>
      <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 border-t-4 border-t-purple-500">
        <div class="text-[10px] uppercase text-slate-500 font-bold">ESIC Deducted</div>
        <div class="font-display text-2xl font-bold text-purple-600 dark:text-purple-400 mt-0.5">₹${totEsic.toLocaleString('en-IN')}</div>
        <div class="text-[10px] text-slate-400">${rates.esicRate}% of Earned Money</div>
      </div>
      <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 border-t-4 border-t-crimson-500">
        <div class="text-[10px] uppercase text-slate-500 font-bold">Advance Cut</div>
        <div class="font-display text-2xl font-bold text-crimson-600 dark:text-red-400 mt-0.5">- ₹${totAdvCut.toLocaleString('en-IN')}</div>
        <div class="text-[10px] text-slate-400">Auto-balanced to ledger</div>
      </div>
      <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 border-t-4 border-t-teal-500">
        <div class="text-[10px] uppercase text-slate-500 font-bold">Dress / Ins / Reg / Oth</div>
        <div class="font-display text-2xl font-bold text-teal-600 dark:text-teal-400 mt-0.5">- ₹${totExtraCharges.toLocaleString('en-IN')}</div>
        <div class="text-[9.5px] text-slate-400 truncate" title="Dress ₹${totDress} • Insurance ₹${totIns} • Reg ₹${totReg} • Other ₹${totOther}">D:₹${totDress} &bull; I:₹${totIns} &bull; R:₹${totReg} &bull; O:₹${totOther}</div>
      </div>
      <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 border-t-4 border-t-emerald-500">
        <div class="text-[10px] uppercase text-slate-500 font-bold">Net Payable</div>
        <div class="font-display text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">₹${totNet.toLocaleString('en-IN')}</div>
        <div class="text-[10px] text-slate-400">Final hand payout</div>
      </div>
    </div>

    ${paymentDirtyCount > 0 ? `
      <div class="mb-4 px-4 py-2.5 rounded-xl bg-amber-50 dark:bg-gold-400/15 border border-amber-300 dark:border-gold-400/40 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900 dark:text-gold-400 font-semibold">
        <span>You have <strong>${paymentDirtyCount} unsaved edit(s)</strong> on this Payment Sheet. Click <strong>Save Payment Sheet</strong> to save or <strong>Undo / Don't Save</strong> to revert.</span>
        <div class="inline-flex items-center gap-2">
          <button onclick="discardUnsavedChanges('payment')" class="px-3 py-1 rounded-lg bg-red-100 hover:bg-crimson-600 hover:text-white text-crimson-700 border border-red-300 font-bold transition">Undo / Don't Save</button>
          <button onclick="savePaymentSheetChanges()" class="px-3 py-1 rounded-lg bg-amber-500 hover:bg-gold-400 text-obsidian-950 font-extrabold">Save Now</button>
        </div>
      </div>` : ''}
    <!-- Direct Site-Wise Payment Summary Strip (Before Guard Payment Rows) -->
    ${(() => {
      if (!payShowSiteSummary || entries.length === 0) return '';
      const bySite = {};
      entries.forEach(e => {
        if (!bySite[e.siteId]) bySite[e.siteId] = { siteId: e.siteId, staff: 0, paid: 0, days: 0, earned: 0, adv: 0, charges: 0, net: 0 };
        const s = bySite[e.siteId];
        const c = computePaymentRowAmounts(e.row, e.monthDays);
        s.staff += 1;
        if (e.row.paidStatus === 'Paid') s.paid += 1;
        s.days += (Number(e.row.workDays) || 0);
        s.earned += c.earned;
        s.adv += c.advanceCut;
        s.charges += c.extraChargesTotal;
        s.net += c.netPayable;
      });
      const siteCards = Object.values(bySite).map(st => {
        const siteObj = state.sites.find(x => x.id === st.siteId);
        const psForSite = state.paymentSheets.find(x => x.siteId === st.siteId && x.month === paySelectedMonth);
        const sLocked = Boolean(psForSite?.adminApproved);
        return `
          <tr class="border-b border-slate-100 dark:border-slate-800 hover:bg-amber-50/40 dark:hover:bg-obsidian-800/40 text-xs">
            <td class="px-3.5 py-2 font-bold text-slate-900 dark:text-white">
              <span>${escapeHtml(siteObj?.name || 'Site')}</span>
              ${sLocked ? '<span class="ml-1.5 px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 text-[9px] font-extrabold">🔒 LOCKED</span>' : ''}
            </td>
            <td class="px-3 py-2 text-center font-mono">${st.staff} <span class="text-[10px] text-emerald-600 dark:text-emerald-400">(${st.paid} Paid)</span></td>
            <td class="px-3 py-2 text-center font-mono">${st.days}d</td>
            <td class="px-3 py-2 text-right font-mono">₹${st.earned.toLocaleString('en-IN')}</td>
            <td class="px-3 py-2 text-right font-mono text-crimson-600 dark:text-red-400">- ₹${st.adv.toLocaleString('en-IN')}</td>
            <td class="px-3 py-2 text-right font-mono text-teal-600 dark:text-teal-400">- ₹${st.charges.toLocaleString('en-IN')}</td>
            <td class="px-3 py-2 text-right font-mono font-extrabold text-emerald-600 dark:text-emerald-400">₹${st.net.toLocaleString('en-IN')}</td>
            <td class="px-3 py-2 text-right whitespace-nowrap">
              <div class="inline-flex items-center gap-1.5">
                ${isAdmin && psForSite ? (sLocked
                  ? `<button type="button" onclick="requestAdminUnlock('payment','${psForSite.id}')" class="px-2 py-1 rounded-lg bg-amber-100 hover:bg-amber-500 hover:text-obsidian-950 text-amber-900 text-[10px] font-bold transition">🔓 Unlock</button>`
                  : `<button type="button" onclick="approvePaymentSheetAdmin('${psForSite.id}')" class="px-2 py-1 rounded-lg bg-emerald-100 hover:bg-emerald-600 hover:text-white dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 text-[10px] font-bold transition">🔒 Lock</button>`) : ''}
                ${paySelectedSite === 'ALL'
                  ? `<button type="button" onclick="paySelectedSite='${st.siteId}'; renderMain();" class="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-600 hover:text-white dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 text-[10px] font-bold transition">Open Site</button>`
                  : `<button type="button" onclick="paySelectedSite='ALL'; loadPaymentSiteAndShowSummary();" class="px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-500 hover:text-obsidian-950 text-amber-900 text-[10px] font-bold transition">Show All Sites</button>`}
              </div>
            </td>
          </tr>`;
      }).join('');
      return `
        <div class="bg-white dark:bg-obsidian-900 rounded-2xl border border-amber-300 dark:border-gold-400/35 shadow-sm overflow-hidden mb-5">
          <div class="px-4 py-2.5 bg-amber-50/80 dark:bg-gold-400/10 border-b border-amber-200 dark:border-gold-400/25 flex items-center justify-between gap-2">
            <div class="text-xs font-extrabold uppercase text-amber-900 dark:text-gold-400 inline-flex items-center gap-1.5">
              <i data-lucide="layers" class="w-3.5 h-3.5"></i>
              Payment Summary Overview — ${paySelectedSite === 'ALL' ? 'All Sites Combined' : escapeHtml(state.sites.find(s=>s.id===paySelectedSite)?.name || 'Site')} (${formatMonthLabel(paySelectedMonth)})
            </div>
            <button type="button" onclick="payShowSiteSummary=false; renderMain();" class="text-[10px] font-bold text-slate-500 hover:text-slate-900 dark:hover:text-white">Hide Summary</button>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead class="bg-slate-50 dark:bg-obsidian-950 text-[10px] uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th class="px-3.5 py-2">Site Name</th>
                  <th class="px-3 py-2 text-center">Guards</th>
                  <th class="px-3 py-2 text-center">Work Days</th>
                  <th class="px-3 py-2 text-right">Earned</th>
                  <th class="px-3 py-2 text-right">Adv. Cut</th>
                  <th class="px-3 py-2 text-right">Charges</th>
                  <th class="px-3 py-2 text-right">Net Payable</th>
                  <th class="px-3 py-2 text-right">Quick View</th>
                </tr>
              </thead>
              <tbody>${siteCards}</tbody>
            </table>
          </div>
        </div>`;
    })()}

    <!-- Payment Sheet Table -->
    <div class="bg-white dark:bg-obsidian-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
      <div id="payment-table-scroll" class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead class="bg-slate-100 dark:bg-obsidian-950 text-[10px] uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th class="px-3.5 py-3">Guard / Supervisor Name</th>
              <th class="px-2 py-3 text-center">Days</th>
              <th class="px-2 py-3 text-center" title="Monthly Gross Salary (₹)">Gross / Monthly Sal.</th>
              <th class="px-2.5 py-3 text-right" title="Pro-rated Earned Gross Salary (reflected in EPF ECR Gross Wages)">Earned (Gross)</th>
              <th class="no-print px-2 py-3 text-center text-indigo-700 dark:text-indigo-400" title="EPF Base (Screen Only — Never Printed)">Basic Pay (₹)</th>
              <th class="px-2 py-3 text-center" title="Calculated as % of Basic Pay">EPF (Basic)</th>
              <th class="px-2 py-3 text-center text-purple-700 dark:text-purple-400" title="Calculated as 0.75% of Earned Money of that month (rounded up)">ESIC (Earned)</th>
              <th class="px-2.5 py-3">Adv. Balance & Dues</th>
              <th class="px-2 py-3 text-center">Adv. Cut (₹)</th>
              <th class="px-1.5 py-3 text-center">Dress (₹)</th>
              <th class="px-1.5 py-3 text-center text-teal-700 dark:text-teal-400" title="Fixed ₹100/month default — editable guard-wise">Insurance (₹)</th>
              <th class="px-1.5 py-3 text-center">Reg. (₹)</th>
              <th class="px-1.5 py-3 text-center">Other Chg (₹)</th>
              <th class="px-3 py-3 text-right">Net Payable</th>
              <th class="px-2.5 py-3 text-center">Action</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml || `<tr><td colspan="15" class="p-10 text-center text-xs text-slate-500">No guards in this month's payment sheet yet. Click <strong>Sync Attendance</strong> or <strong>+ Call / Add Guard</strong> above!</td></tr>`}
          </tbody>
        </table>
      </div>
    </div>
    ${(() => {
      if (paySelectedSite === 'ALL') return '';
      const combinedElsewhere = [];
      (state.paymentSheets || []).forEach(ps => {
        if (ps.month !== paySelectedMonth || ps.siteId === paySelectedSite) return;
        (ps.rows || []).forEach(r => {
          const bd = getPaymentRowSiteBreakdown(r, ps.siteId, paySelectedMonth);
          const here = bd.breakdown.find(b => b.siteId === paySelectedSite && b.days > 0);
          if (here) {
            const gObj = getPersonnelByPK(r.pk) || { name: 'Guard', code: '' };
            const hostSite = state.sites.find(s => s.id === ps.siteId)?.name || 'Other Site';
            combinedElsewhere.push({ pk: r.pk, name: gObj.name, hereDays: here.days, totalDays: r.workDays, hostSiteId: ps.siteId, hostSite, breakdown: bd.breakdown });
          }
        });
      });
      if (!combinedElsewhere.length) return '';
      return `
        <div class="no-print mt-4 p-3.5 rounded-2xl bg-amber-50/80 dark:bg-gold-400/10 border border-amber-300 dark:border-gold-400/35 text-xs space-y-1.5">
          <div class="font-extrabold text-amber-900 dark:text-gold-400 flex items-center justify-between gap-2 flex-wrap">
            <span class="inline-flex items-center gap-1.5"><span class="inline-flex items-center justify-center w-4 h-4 rounded-full bg-amber-500 text-obsidian-950 text-[10px] font-black">i</span> Multi-Site Guards Combined Into One Monthly Ledger (${combinedElsewhere.length})</span>
            <button type="button" onclick="paySelectedSite='ALL'; renderMain();" class="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-gold-400 text-obsidian-950 text-[10.5px] font-extrabold transition">View All Sites Combined →</button>
          </div>
          <div class="flex flex-wrap gap-2">
            ${combinedElsewhere.map(x => `
              <button type="button" onclick="paySelectedSite='${x.hostSiteId}'; renderMain();" class="px-2.5 py-1 rounded-lg bg-white dark:bg-obsidian-950 border border-amber-200 dark:border-slate-700 text-[11px] text-slate-700 dark:text-slate-200 hover:border-amber-500 transition text-left">
                <strong>${escapeHtml(x.name)}</strong>: ${x.hereDays}d here &rarr; Combined <strong>${x.totalDays}d</strong> in <span class="text-amber-700 dark:text-gold-400 font-bold">${escapeHtml(x.hostSite)}</span>
              </button>`).join('')}
          </div>
        </div>`;
    })()}
  `;
}

function changePaymentSiteOrMonth(kind, newVal) {
  const prevSite = paySelectedSite;
  const prevMonth = paySelectedMonth;
  guardUnsavedChanges(
    kind === 'site' ? 'switch site' : 'change salary month',
    () => {
      if (kind === 'site') paySelectedSite = newVal;
      else paySelectedMonth = newVal;
      renderMain();
    },
    () => {
      const sEl = document.getElementById('pay-site-select');
      const mEl = document.getElementById('pay-month-select');
      if (sEl) sEl.value = prevSite;
      if (mEl) mEl.value = prevMonth;
    }
  );
}

function loadPaymentSiteAndShowSummary() {
  const selSite = document.getElementById('pay-site-select');
  const selMonth = document.getElementById('pay-month-select');
  if (selSite) paySelectedSite = selSite.value;
  if (selMonth) paySelectedMonth = selMonth.value;
  payShowSiteSummary = true;
  const accSites = getAccessibleSites();
  const targetSites = paySelectedSite === 'ALL' ? accSites : accSites.filter(s => s.id === paySelectedSite);
  let newlyHydrated = 0;
  targetSites.forEach(s => {
    const exists = state.paymentSheets.find(x => x.siteId === s.id && x.month === paySelectedMonth);
    const hasAtt = (state.sheets || []).some(sh => sh.siteId === s.id && sh.month === paySelectedMonth && (sh.guards || []).length > 0);
    if (!exists && (hasAtt || paySelectedSite !== 'ALL')) {
      getOrCreatePaymentSheet(s.id, paySelectedMonth, true);
      newlyHydrated++;
    }
  });
  if (newlyHydrated > 0) saveState();
  renderMain();
  showToast(`Loaded payment summary for ${paySelectedSite === 'ALL' ? 'All Sites' : (state.sites.find(s=>s.id===paySelectedSite)?.name || 'Site')} (${formatMonthLabel(paySelectedMonth)})!`, 'success');
}

function savePaymentSheetChanges(silent = false) {
  // Sync master personnel salary, min wages, EPF & ESIC preferences from active payment sheets
  (state.paymentSheets || []).forEach(ps => {
    (ps.rows || []).forEach(row => {
      const master = getPersonnelByPK(row.pk);
      if (master) {
        master.monthlySalary = Number(row.monthlySalary) || 0;
        master.minWages = Number(row.minWages) || 0;
        if (row.basicPay !== undefined && row.basicPay !== null && row.basicPay !== '') {
          master.basicPay = Math.max(0, Number(row.basicPay) || 0);
        }
        master.epfEnabled = Boolean(row.epfEnabled);
        master.esicEnabled = Boolean(row.esicEnabled);
      }
    });
  });
  // Auto-reflect saved Payment Sheet duties/salaries/EPF/ESIC toggles into unlocked EPF ECR & ESIC sheets
  let ecrSyncedMonths = 0;
  if (typeof autoRefreshEcrFromPayroll === 'function') {
    const ecrMonths = new Set((state.ecrSheets || []).filter(s => !s.locked).map(s => s.month));
    ecrMonths.forEach(m => {
      const r = autoRefreshEcrFromPayroll(m, { onlyIfSheetExists: true });
      if (!r.skipped && (r.updated > 0 || r.added > 0 || r.removed > 0)) ecrSyncedMonths++;
    });
  }
  if (typeof autoRefreshEsicFromPayroll === 'function') {
    const esicMonths = new Set((state.esicSheets || []).filter(s => !s.locked).map(s => s.month));
    esicMonths.forEach(m => {
      const r = autoRefreshEsicFromPayroll(m, { onlyIfSheetExists: true });
      if (!r.skipped && (r.updated > 0 || r.added > 0 || r.removed > 0)) ecrSyncedMonths++;
    });
  }
  state.lastPaymentSavedAt = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  recordPortalChange('Payment Sheet', `Saved payment sheet (${formatMonthLabel(paySelectedMonth)})`);
  paymentDirtyCount = 0;
  saveState();
  captureCleanSnapshots('payment');
  if (!silent) {
    renderMain();
    showToast(
      ecrSyncedMonths > 0
        ? 'Payment Sheet saved & EPF ECR wages/duties automatically refreshed!'
        : 'Payment Sheet changes saved to database & Guard Ledgers updated!',
      'success'
    );
  }
}

function updateGlobalPayrollRate(field, val) {
  if (currentUser.role !== 'admin') return;
  ensureDirtySnapshot('payment');
  if (!state.payrollConfig) state.payrollConfig = { epfRate: 12, employerEpfRate: 12, esicRate: 0.75, employerEsicRate: 3.25 };
  state.payrollConfig[field] = Math.max(0, Number(val) || 0);
  paymentDirtyCount++;
  renderMain();
  showToast(`Default ${field === 'epfRate' ? 'EPF' : 'ESIC'} rate changed to ${state.payrollConfig[field]}%. Click Save Payment Sheet to save.`, 'info');
}

function togglePaymentRowStatutory(psId, pk, field, checked) {
  if (isPaymentSheetLockedGuard(psId)) return;
  if (currentUser.role !== 'admin') return;
  const ps = state.paymentSheets.find(x => x.id === psId);
  const row = ps?.rows.find(r => r.pk === pk);
  if (!row) return;
  ensureDirtySnapshot('payment');
  row[field] = Boolean(checked);
  if (!checked) {
    if (field === 'epfEnabled') row.epfOverride = null;
    if (field === 'esicEnabled') row.esicOverride = null;
  }
  paymentDirtyCount++;
  renderMain();
}

function updatePaymentRowStatutoryOverride(psId, pk, field, val) {
  if (isPaymentSheetLockedGuard(psId)) return;
  const ps = state.paymentSheets.find(x => x.id === psId);
  const row = ps?.rows.find(r => r.pk === pk);
  if (!row) return;
  ensureDirtySnapshot('payment');
  row[field] = Math.max(0, Number(val) || 0);
  paymentDirtyCount++;
  renderMain();
}

function isPaymentSheetLockedGuard(psId) {
  const ps = state.paymentSheets.find(x => x.id === psId);
  if (ps && ps.adminApproved) {
    if (currentUser && currentUser.role === 'admin') requestAdminUnlock('payment', psId);
    else showToast('This Payment Sheet is approved & locked by Admin.', 'error');
    return true;
  }
  return false;
}

function approvePaymentSheetAdmin(psId) {
  if (!currentUser || currentUser.role !== 'admin') {
    showToast('Only Admin can lock a Payment Sheet.', 'error');
    return;
  }
  const ps = state.paymentSheets.find(x => x.id === psId);
  if (!ps) return;
  const sName = state.sites.find(s => s.id === ps.siteId)?.name || 'Site';
  if (!confirm(`LOCK PAYMENT SHEET (${sName} — ${formatMonthLabel(ps.month)})?\n\nLock karne ke baad is sheet mein koi accidental edit nahi ho sakega. Dobara edit karne ke liye Admin Unlock karna hoga.`)) {
    return;
  }
  savePaymentSheetChanges(true);
  ps.adminApproved = true;
  ps.adminApprovedBy = currentUser.name;
  ps.lockedAt = formatChangeTimestamp(new Date());
  recordPortalChange('Payment Sheet', `Approved & Locked ${formatMonthLabel(ps.month)} payment sheet (${sName})`);
  saveState();
  renderMain();
  showToast(`Payment Sheet (${sName} — ${formatMonthLabel(ps.month)}) Locked!`, 'success');
}

function lockAllPaymentSheetsForMonth(month) {
  if (!currentUser || currentUser.role !== 'admin') {
    showToast('Only Admin can lock Payment Sheets.', 'error');
    return;
  }
  const targets = (state.paymentSheets || []).filter(x => x.month === month && !x.adminApproved && (x.rows || []).length > 0);
  if (!targets.length) {
    showToast(`All site Payment Sheets for ${formatMonthLabel(month)} are already locked.`, 'info');
    return;
  }
  if (!confirm(`LOCK ALL ${targets.length} SITE PAYMENT SHEETS FOR ${formatMonthLabel(month).toUpperCase()}?\n\nLock karne ke baad sabhi site salary sheets protect ho jayengi. Dobara edit karne ke liye Admin Unlock karna hoga.`)) {
    return;
  }
  savePaymentSheetChanges(true);
  const nowLabel = formatChangeTimestamp(new Date());
  targets.forEach(ps => {
    ps.adminApproved = true;
    ps.adminApprovedBy = currentUser.name;
    ps.lockedAt = nowLabel;
  });
  recordPortalChange('Payment Sheet', `Approved & Locked ALL ${targets.length} site payment sheets for ${formatMonthLabel(month)}`);
  saveState();
  renderMain();
  showToast(`Locked ${targets.length} site Payment Sheet(s) for ${formatMonthLabel(month)}!`, 'success');
}

function updatePaymentSheetMonthDays(psId, val) {
  if (isPaymentSheetLockedGuard(psId)) return;
  const ps = state.paymentSheets.find(x => x.id === psId);
  if (!ps) return;
  ensureDirtySnapshot('payment');
  ps.monthDays = Math.min(31, Math.max(24, Number(val) || 30));
  (ps.rows || []).forEach(r => { r.esicOverride = null; });
  paymentDirtyCount++;
  renderMain();
}

function updatePaymentRowField(psId, pk, field, val) {
  if (isPaymentSheetLockedGuard(psId)) return;
  const ps = state.paymentSheets.find(x => x.id === psId);
  const row = ps?.rows.find(r => r.pk === pk);
  if (!row) return;
  ensureDirtySnapshot('payment');
  const num = Math.max(0, Number(val) || 0);
  row[field] = num;
  if (field === 'advanceCut') row.advanceManualOverride = true;
  if (field === 'basicPay') {
    row.epfOverride = null;
  }
  if (field === 'workDays') {
    row.workDaysManualOverride = true;
  }
  if (field === 'workDays' || field === 'monthlySalary') {
    row.esicOverride = null;
  }
  paymentDirtyCount++;
  renderMain();
}

function resetRowAdvanceToDue(psId, pk) {
  if (isPaymentSheetLockedGuard(psId)) return;
  const ps = state.paymentSheets.find(x => x.id === psId);
  const row = ps?.rows.find(r => r.pk === pk);
  if (!row) return;
  ensureDirtySnapshot('payment');
  row.advanceManualOverride = false;
  row.advanceCut = getScheduledAdvanceForMonth(pk, ps.month).totalDue;
  paymentDirtyCount++;
  renderMain();
  showToast('Advance cut reset to scheduled balance. Click Save Payment Sheet to persist.', 'info');
}

// =========================================================================
// SECURE MASKING + GUARD PAYMENT SLIP & PAYOUT CHANNEL ENGINE
// (Bank / SBI Corporate Saral / UPI Deep Link & QR / Cash / Already Paid)
// =========================================================================
let activePayModalCtx = null;

function maskSensitiveNumber(val, showLast = 4, showFirst = 0) {
  const s = String(val || '').trim();
  if (!s) return '—';
  if (s.length <= showLast + showFirst) return s;
  const start = showFirst > 0 ? s.slice(0, showFirst) : '';
  const end = s.slice(-showLast);
  const midLen = Math.max(4, s.length - showLast - showFirst);
  return `${start}${'•'.repeat(Math.min(midLen, 8))}${end}`;
}

function toggleGuardSensitiveReveal() {
  const grid = document.getElementById('guard-kyc-bank-grid');
  const lbl = document.getElementById('kyc-reveal-btn-label');
  if (!grid) return;
  const nowRevealed = grid.dataset.revealed !== 'true';
  grid.dataset.revealed = nowRevealed ? 'true' : 'false';
  grid.querySelectorAll('.kyc-sensitive').forEach(el => {
    el.textContent = nowRevealed ? (el.dataset.raw || '—') : (el.dataset.masked || '—');
  });
  if (lbl) lbl.textContent = nowRevealed ? 'Hide / Mask Numbers' : 'Show Full Numbers';
}

async function copyTextSecure(text, label = 'Value') {
  if (!text) { showToast(`No ${label} available to copy.`, 'error'); return; }
  try {
    await navigator.clipboard.writeText(String(text));
    showToast(`${label} copied to clipboard!`, 'success');
  } catch (e) {
    const ta = document.createElement('textarea');
    ta.value = String(text);
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    showToast(`${label} copied!`, 'success');
  }
}

function buildGuardUpiDeepLink(p, amount, monthLabel) {
  const upi = String(p?.upi || '').trim();
  if (!upi || !upi.includes('@') || amount <= 0) return '';
  const params = new URLSearchParams({
    pa: upi,
    pn: p.name || 'NCSS Guard',
    am: String(Math.round(amount)),
    cu: 'INR',
    tn: `NCSS Salary ${monthLabel}`
  });
  return `upi://pay?${params.toString()}`;
}

function openGuardPayModal(psId, pk) {
  const ps = state.paymentSheets.find(x => x.id === psId);
  const row = ps?.rows.find(r => r.pk === pk);
  if (!ps || !row) return;
  const p = getPersonnelByPK(pk) || { pk, name: 'Guard', code: '—', rank: 'S/G' };
  const site = state.sites.find(s => s.id === ps.siteId);
  const dim = Math.max(1, Number(ps.monthDays) || daysInMonth(ps.month));
  const c = computePaymentRowAmounts(row, dim);
  const monthLabel = formatMonthLabel(ps.month);
  const isLocked = Boolean(ps.adminApproved);
  const upiLink = buildGuardUpiDeepLink(p, Math.max(0, c.netPayable), monthLabel);
  const hasBank = Boolean(p.bankAc && p.bankIfsc);
  const copyAllPayload = [
    `Beneficiary: ${p.name} (${p.code})`,
    `Bank: ${p.bankName || '—'}`,
    `Account No: ${p.bankAc || '—'}`,
    `IFSC: ${p.bankIfsc || '—'}`,
    `Amount: ₹${Math.max(0, c.netPayable)}`,
    `Narration: NCSS Salary ${monthLabel}`
  ].join('\n');

  activePayModalCtx = { psId, pk, guardName: p.name, month: ps.month };

  document.getElementById('payguard-modal-title').textContent = `Salary Payment Slip — ${p.name}`;
  document.getElementById('payguard-modal-sub').textContent = `${p.code} • ${p.rank} • ${site?.name || 'Site'} • ${monthLabel}`;

  const paidStatusBanner = row.paidStatus === 'Paid' ? `
    <div class="no-print p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 border-2 border-emerald-400/70 flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-2.5">
        <div class="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0"><i data-lucide="check-circle-2" class="w-5 h-5"></i></div>
        <div>
          <div class="font-extrabold text-sm text-emerald-800 dark:text-emerald-300">Salary Marked PAID (${escapeHtml(row.paidMode || 'Paid')})</div>
          <div class="text-[11px] text-emerald-700 dark:text-emerald-200 font-mono">
            Date: ${escapeHtml(row.paidDate || '—')}${row.paidRef ? ' &bull; Ref/UTR: ' + escapeHtml(row.paidRef) : ''}${row.paidBy ? ' &bull; By: ' + escapeHtml(row.paidBy) : ''}
          </div>
        </div>
      </div>
      ${!isLocked ? `<button type="button" onclick="markGuardPaymentStatus('${psId}','${pk}','Pending')" class="px-3 py-1.5 rounded-xl bg-white dark:bg-obsidian-900 border border-red-300 dark:border-crimson-600/50 text-crimson-600 dark:text-red-300 text-xs font-bold hover:bg-crimson-600 hover:text-white transition">Revert to Pending</button>` : '<span class="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 text-[10px] font-bold">Sheet Locked</span>'}
    </div>` : '';

  const payoutChannelsHtml = !isLocked ? `
    <!-- 3 PAYMENT CHANNELS: BANK (SBI CORPORATE SARAL / UPI) • CASH • ALREADY PAID -->
    <div class="no-print grid md:grid-cols-12 gap-3.5">
      <!-- OPTION 1: PAY VIA LINKED BANK ACCOUNT (SBI CORPORATE SARAL / YONO BUSINESS / UPI) -->
      <div class="md:col-span-7 p-4 rounded-2xl bg-blue-50/70 dark:bg-blue-500/10 border-2 border-blue-300 dark:border-blue-500/40 space-y-3">
        <div class="flex items-center justify-between gap-2">
          <div class="font-display text-base font-bold uppercase text-blue-900 dark:text-blue-300 flex items-center gap-1.5">
            <i data-lucide="landmark" class="w-4 h-4"></i> 1. Pay via Linked Bank Account
          </div>
          <button type="button" onclick="closeModal('modal-pay-guard'); openGuardModal('${ps.siteId}','${ps.month}','${pk}','${p.rank}','master')" class="text-[10px] font-bold text-blue-700 dark:text-blue-300 hover:underline">Edit Bank A/C</button>
        </div>

        ${p.bankAc ? `
          <div class="p-3 rounded-xl bg-white dark:bg-obsidian-950 border border-blue-200 dark:border-slate-800 space-y-1.5 text-[11px]">
            <div class="flex items-center justify-between gap-2">
              <span class="text-slate-500">Bank Name:</span>
              <strong class="text-slate-900 dark:text-white">${escapeHtml(p.bankName || 'Not Specified')}</strong>
            </div>
            <div class="flex items-center justify-between gap-2">
              <span class="text-slate-500">Account No.:</span>
              <div class="flex items-center gap-1.5">
                <strong class="font-mono text-blue-700 dark:text-blue-400">${escapeHtml(p.bankAc)}</strong>
                <button type="button" onclick="copyTextSecure('${escapeHtml(p.bankAc)}','Account No.')" class="px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-500/20 text-blue-800 dark:text-blue-300 text-[9.5px] font-bold">Copy</button>
              </div>
            </div>
            <div class="flex items-center justify-between gap-2">
              <span class="text-slate-500">IFSC Code:</span>
              <div class="flex items-center gap-1.5">
                <strong class="font-mono text-slate-900 dark:text-white">${escapeHtml(p.bankIfsc || 'Missing IFSC')}</strong>
                ${p.bankIfsc ? `<button type="button" onclick="copyTextSecure('${escapeHtml(p.bankIfsc)}','IFSC Code')" class="px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-500/20 text-blue-800 dark:text-blue-300 text-[9.5px] font-bold">Copy</button>` : ''}
              </div>
            </div>
            <div class="flex items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
              <span class="text-slate-500">Amount to Transfer:</span>
              <div class="flex items-center gap-1.5">
                <strong class="font-mono text-sm text-emerald-600 dark:text-emerald-400">₹${Math.max(0, c.netPayable).toLocaleString('en-IN')}</strong>
                <button type="button" onclick="copyTextSecure('${Math.max(0, c.netPayable)}','Amount')" class="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 text-[9.5px] font-bold">Copy</button>
              </div>
            </div>
          </div>

          <!-- Official Secure Bank Launch Buttons (Opens Official HTTPS Bank Site in New Tab) -->
          <div class="grid sm:grid-cols-2 gap-2">
            <a href="https://yonobusiness.sbi/" target="_blank" rel="noopener noreferrer" onclick="copyTextSecure(${JSON.stringify(copyAllPayload)},'Bank Transfer Details')" class="py-2 px-3 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 shadow transition text-center">
              <i data-lucide="external-link" class="w-3.5 h-3.5 text-gold-400"></i> SBI YONO Business (Saral)
            </a>
            <a href="https://corp.onlinesbi.sbi/" target="_blank" rel="noopener noreferrer" onclick="copyTextSecure(${JSON.stringify(copyAllPayload)},'Bank Transfer Details')" class="py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-obsidian-800 text-white text-[11px] font-bold inline-flex items-center justify-center gap-1.5 border border-slate-700 transition text-center">
              <i data-lucide="shield-check" class="w-3.5 h-3.5 text-emerald-400"></i> SBI Corporate OnlineSBI
            </a>
          </div>
          <div class="text-[10px] text-blue-900/80 dark:text-blue-200/80 leading-snug">
            <strong>Secure Channel:</strong> Clicking above copies the guard's A/C, IFSC &amp; Amount and opens official <strong>HTTPS SBI Banking</strong> directly. Your bank password &amp; OTP are NEVER entered on this portal.
          </div>
        ` : `
          <div class="p-3 rounded-xl bg-amber-50 dark:bg-gold-400/10 border border-amber-300 dark:border-gold-400/40 text-[11px] text-amber-900 dark:text-amber-200">
            No bank account saved for <strong>${escapeHtml(p.name)}</strong> yet. Click <strong>Edit Bank A/C</strong> above to link their Bank Name, Account No. &amp; IFSC.
          </div>
        `}

        ${upiLink ? `
          <div class="p-2.5 rounded-xl bg-white dark:bg-obsidian-950 border border-indigo-200 dark:border-indigo-500/35 flex items-center justify-between gap-3">
            <div class="space-y-1 min-w-0">
              <div class="text-[10px] font-extrabold uppercase text-indigo-700 dark:text-indigo-300">Instant UPI Pay (${escapeHtml(p.upi)})</div>
              <div class="text-[10px] text-slate-500">Scan QR on phone or tap Pay via UPI App (Amount ₹${Math.max(0, c.netPayable).toLocaleString('en-IN')} auto-filled).</div>
              <a href="${upiLink}" class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[10.5px] font-bold">
                <i data-lucide="smartphone" class="w-3 h-3"></i> Open UPI App
              </a>
            </div>
            <canvas id="payguard-upi-qr" class="w-20 h-20 rounded-lg border border-slate-200 bg-white p-0.5 shrink-0"></canvas>
          </div>` : ''}

        <div class="pt-2 border-t border-blue-200 dark:border-blue-500/30 space-y-2">
          <input id="payguard-bank-utr" type="text" value="${escapeHtml(row.paidRef || '')}" placeholder="Enter Bank UTR / SBI Ref No. after transfer (Optional)" class="w-full px-3 py-2 rounded-xl bg-white dark:bg-obsidian-950 border border-blue-300 dark:border-slate-700 text-xs font-mono" />
          <button type="button" onclick="markGuardPaymentStatus('${psId}','${pk}','Paid','Bank (SBI Saral)', document.getElementById('payguard-bank-utr').value)" class="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow inline-flex items-center justify-center gap-1.5 transition">
            <i data-lucide="check-circle-2" class="w-4 h-4"></i> Confirm Paid via Bank Account ✓
          </button>
        </div>
      </div>

      <!-- OPTIONS 2, 3 & 4: PAY VIA CASH • PAY VIA CHEQUE • ALREADY PAID -->
      <div class="md:col-span-5 flex flex-col gap-2.5">
        <!-- OPTION 2: CASH -->
        <div class="p-3.5 rounded-2xl bg-amber-50/70 dark:bg-gold-400/10 border border-amber-300 dark:border-gold-400/35 space-y-2">
          <div class="font-display text-base font-bold uppercase text-amber-900 dark:text-gold-400 flex items-center gap-1.5">
            <i data-lucide="banknote" class="w-4 h-4"></i> 2. Pay via Cash
          </div>
          <input id="payguard-cash-note" type="text" placeholder="Cash voucher / handover note (Optional)" class="w-full px-3 py-1.5 rounded-xl bg-white dark:bg-obsidian-950 border border-amber-300 dark:border-slate-700 text-xs" />
          <button type="button" onclick="markGuardPaymentStatus('${psId}','${pk}','Paid','Cash', document.getElementById('payguard-cash-note').value)" class="w-full py-2 rounded-xl bg-gradient-to-r from-amber-500 to-gold-400 hover:from-gold-400 hover:to-amber-400 text-obsidian-950 text-xs font-extrabold shadow inline-flex items-center justify-center gap-1.5 transition">
            <i data-lucide="check" class="w-4 h-4"></i> Mark Paid via Cash ✓
          </button>
        </div>

        <!-- OPTION 3: CHEQUE -->
        <div class="p-3.5 rounded-2xl bg-purple-50/70 dark:bg-purple-500/10 border border-purple-300 dark:border-purple-500/35 space-y-2">
          <div class="font-display text-base font-bold uppercase text-purple-900 dark:text-purple-300 flex items-center gap-1.5">
            <i data-lucide="file-check-2" class="w-4 h-4"></i> 3. Pay via Cheque
          </div>
          <input id="payguard-cheque-note" type="text" value="${row.paidMode === 'Cheque' ? escapeHtml(row.paidRef || '') : ''}" placeholder="Enter Cheque No. / Bank & Date (e.g., Chq #452109)" class="w-full px-3 py-1.5 rounded-xl bg-white dark:bg-obsidian-950 border border-purple-300 dark:border-slate-700 text-xs font-mono" />
          <button type="button" onclick="markGuardPaymentStatus('${psId}','${pk}','Paid','Cheque', document.getElementById('payguard-cheque-note').value)" class="w-full py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold shadow inline-flex items-center justify-center gap-1.5 transition">
            <i data-lucide="check" class="w-4 h-4"></i> Mark Paid via Cheque ✓
          </button>
        </div>

        <!-- OPTION 4: ALREADY PAID -->
        <div class="p-3.5 rounded-2xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-800 space-y-2">
          <div class="font-display text-base font-bold uppercase text-slate-800 dark:text-white flex items-center gap-1.5">
            <i data-lucide="badge-check" class="w-4 h-4 text-emerald-500"></i> 4. Already Paid
          </div>
          <input id="payguard-already-ref" type="text" placeholder="Optional Ref / Remarks (e.g., Paid on 2nd)" class="w-full px-3 py-1.5 rounded-xl bg-white dark:bg-obsidian-900 border border-slate-300 dark:border-slate-700 text-xs" />
          <button type="button" onclick="markGuardPaymentStatus('${psId}','${pk}','Paid','Already Paid', document.getElementById('payguard-already-ref').value)" class="w-full py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-700 text-white text-xs font-extrabold shadow inline-flex items-center justify-center gap-1.5 transition">
            <i data-lucide="check-check" class="w-4 h-4"></i> Turn to Paid (Already Paid) ✓
          </button>
        </div>
      </div>
    </div>` : '';

  // OFFICIAL PRINTABLE / JPG SALARY SLIP PREVIEW
  const slipHtml = `
    <div id="guard-payslip-print-area" class="bg-white text-slate-900 rounded-xl border-2 border-slate-900 overflow-hidden">
      <div class="bg-[#0B1120] text-white px-4 py-3 flex items-center justify-between gap-3 border-b-[3px] border-[#D4AF37]">
        <div class="flex items-center gap-2.5">
          <img src="${NCSS_LOGO}" alt="NCSS" class="w-12 h-12 bg-white rounded-full p-0.5 object-contain shrink-0" />
          <div>
            <div class="font-display text-lg font-bold uppercase text-[#F5B82E] leading-tight">NAVJAWAN COMMANDO SECURITY SERVICES PVT. LTD. (OPC)</div>
            <div class="text-[9.5px] text-slate-300">KALIKA MARKET, RATTUBIGHA CHOWK, DALMIANAGAR, ROHTAS (BIHAR) - 821305</div>
          </div>
        </div>
        <div class="text-right text-[10px] font-mono shrink-0">
          <div class="font-bold text-[#F5B82E] uppercase">SALARY PAY SLIP</div>
          <div class="text-slate-200">${monthLabel.toUpperCase()}</div>
        </div>
      </div>

      <div class="p-4 space-y-3 text-[11px]">
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 p-2.5 rounded-lg bg-slate-50 border border-slate-300">
          <div><span class="text-slate-500 block text-[9.5px]">Employee Name</span><strong>${escapeHtml(p.name)}</strong></div>
          <div><span class="text-slate-500 block text-[9.5px]">Staff ID &amp; Rank</span><strong class="font-mono">${escapeHtml(p.code)} (${escapeHtml(p.rank)})</strong></div>
          <div><span class="text-slate-500 block text-[9.5px]">Deployment Site</span><strong>${escapeHtml(site?.name || 'Site')}</strong></div>
          <div><span class="text-slate-500 block text-[9.5px]">Duties Worked</span><strong class="font-mono">${row.workDays} / ${dim} Days</strong></div>
          <div><span class="text-slate-500 block text-[9.5px]">Bank Name</span><strong>${escapeHtml(p.bankName || '—')}</strong></div>
          <div><span class="text-slate-500 block text-[9.5px]">Bank Account No.</span><strong class="font-mono">${escapeHtml(p.bankAc ? maskSensitiveNumber(p.bankAc) : '—')}</strong></div>
          <div><span class="text-slate-500 block text-[9.5px]">IFSC Code</span><strong class="font-mono">${escapeHtml(p.bankIfsc || '—')}</strong></div>
          <div><span class="text-slate-500 block text-[9.5px]">Payment Status</span><strong class="${row.paidStatus==='Paid' ? 'text-emerald-700' : 'text-amber-700'}">${escapeHtml(row.paidStatus)}${row.paidMode && row.paidStatus==='Paid' ? ' (' + escapeHtml(row.paidMode) + ')' : ''}</strong></div>
        </div>

        <table class="w-full border-collapse text-[11px]">
          <thead class="bg-slate-800 text-white">
            <tr>
              <th class="border border-slate-700 px-2.5 py-1.5 text-left">Earnings</th>
              <th class="border border-slate-700 px-2.5 py-1.5 text-right">Amount (₹)</th>
              <th class="border border-slate-700 px-2.5 py-1.5 text-left">Deductions</th>
              <th class="border border-slate-700 px-2.5 py-1.5 text-right">Amount (₹)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td class="border border-slate-300 px-2.5 py-1.5">Monthly Salary Rate</td>
              <td class="border border-slate-300 px-2.5 py-1.5 text-right font-mono">₹${(c.effectiveMonthlySalary || Number(row.monthlySalary) || 0).toLocaleString('en-IN')}</td>
              <td class="border border-slate-300 px-2.5 py-1.5">EPF Deduction</td>
              <td class="border border-slate-300 px-2.5 py-1.5 text-right font-mono">₹${c.epfAmt.toLocaleString('en-IN')}</td>
            </tr>
            <tr>
              <td class="border border-slate-300 px-2.5 py-1.5 font-bold">Earned Salary (${row.workDays}/${dim}d)</td>
              <td class="border border-slate-300 px-2.5 py-1.5 text-right font-mono font-bold">₹${c.earned.toLocaleString('en-IN')}</td>
              <td class="border border-slate-300 px-2.5 py-1.5">ESIC Deduction</td>
              <td class="border border-slate-300 px-2.5 py-1.5 text-right font-mono">₹${c.esicAmt.toLocaleString('en-IN')}</td>
            </tr>
            <tr>
              <td class="border border-slate-300 px-2.5 py-1.5 text-slate-500">Daily Wage Rate</td>
              <td class="border border-slate-300 px-2.5 py-1.5 text-right font-mono">₹${Math.round((c.effectiveMonthlySalary || Number(row.monthlySalary) || 0) / Math.max(1, dim)).toLocaleString('en-IN')}/day</td>
              <td class="border border-slate-300 px-2.5 py-1.5 text-red-700 font-semibold">Advance Deduction</td>
              <td class="border border-slate-300 px-2.5 py-1.5 text-right font-mono text-red-700 font-bold">₹${c.advanceCut.toLocaleString('en-IN')}</td>
            </tr>
            <tr>
              <td class="border border-slate-300 px-2.5 py-1.5 text-slate-400"></td>
              <td class="border border-slate-300 px-2.5 py-1.5"></td>
              <td class="border border-slate-300 px-2.5 py-1.5">Dress Charge</td>
              <td class="border border-slate-300 px-2.5 py-1.5 text-right font-mono">₹${c.dressDed.toLocaleString('en-IN')}</td>
            </tr>
            <tr>
              <td class="border border-slate-300 px-2.5 py-1.5 text-slate-400"></td>
              <td class="border border-slate-300 px-2.5 py-1.5"></td>
              <td class="border border-slate-300 px-2.5 py-1.5">Insurance (Monthly)</td>
              <td class="border border-slate-300 px-2.5 py-1.5 text-right font-mono">₹${c.insuranceDed.toLocaleString('en-IN')}</td>
            </tr>
            <tr>
              <td class="border border-slate-300 px-2.5 py-1.5 text-slate-400"></td>
              <td class="border border-slate-300 px-2.5 py-1.5"></td>
              <td class="border border-slate-300 px-2.5 py-1.5">Registration Charge</td>
              <td class="border border-slate-300 px-2.5 py-1.5 text-right font-mono">₹${c.regDed.toLocaleString('en-IN')}</td>
            </tr>
            <tr>
              <td class="border border-slate-300 px-2.5 py-1.5 text-slate-400"></td>
              <td class="border border-slate-300 px-2.5 py-1.5"></td>
              <td class="border border-slate-300 px-2.5 py-1.5">Other Charge</td>
              <td class="border border-slate-300 px-2.5 py-1.5 text-right font-mono">₹${c.otherDed.toLocaleString('en-IN')}</td>
            </tr>
            <tr class="bg-amber-50 font-extrabold text-xs">
              <td colspan="2" class="border border-slate-400 px-2.5 py-2">NET PAYABLE SALARY</td>
              <td colspan="2" class="border border-slate-400 px-2.5 py-2 text-right font-mono text-emerald-800 text-sm">₹${c.netPayable.toLocaleString('en-IN')}</td>
            </tr>
          </tbody>
        </table>

        <div class="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-600 pt-1">
          <div><strong>In Words:</strong> Rupees ${numberToIndianWords(Math.max(0, c.netPayable))}</div>
          ${row.paidRef ? `<div class="font-mono"><strong>Ref / UTR:</strong> ${escapeHtml(row.paidRef)}</div>` : ''}
        </div>
      </div>
    </div>`;

  const advClearBanner = c.advanceCut > 0 ? (row.paidStatus === 'Paid'
    ? `<div class="no-print px-3.5 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-300 dark:border-emerald-500/40 text-[11px] font-bold text-emerald-800 dark:text-emerald-300">✓ Advance Cut of ₹${c.advanceCut.toLocaleString('en-IN')} is CLEARED because this salary Pay Slip is marked Paid (${escapeHtml(row.paidMode || 'Paid')}).</div>`
    : `<div class="no-print px-3.5 py-2.5 rounded-xl bg-amber-50 dark:bg-gold-400/10 border border-amber-300 dark:border-gold-400/40 text-[11px] font-bold text-amber-900 dark:text-gold-400">⏳ Advance Cut of ₹${c.advanceCut.toLocaleString('en-IN')} is NOT cleared yet — it will automatically clear once you mark this Pay Slip as Paid (Cash / Cheque / Bank).</div>`) : '';

  document.getElementById('payguard-modal-body').innerHTML = `${paidStatusBanner}${advClearBanner}${payoutChannelsHtml}${slipHtml}`;
  openModal('modal-pay-guard');

  // Render scannable UPI QR if guard has UPI ID and QRious is loaded
  if (upiLink && typeof QRious !== 'undefined') {
    const qrCanvas = document.getElementById('payguard-upi-qr');
    if (qrCanvas) {
      new QRious({ element: qrCanvas, value: upiLink, size: 120, level: 'M' });
    }
  }
}

function markGuardPaymentStatus(psId, pk, status, mode = '', refNote = '') {
  if (isPaymentSheetLockedGuard(psId)) return;
  const ps = state.paymentSheets.find(x => x.id === psId);
  const row = ps?.rows.find(r => r.pk === pk);
  if (!ps || !row) return;
  const p = getPersonnelByPK(pk);

  if (status === 'Paid') {
    row.paidStatus = 'Paid';
    row.paidMode = mode || 'Paid';
    row.paidRef = String(refNote || '').trim();
    row.paidDate = getTodayDate().toLocaleDateString('en-CA');
    row.paidBy = currentUser ? currentUser.name : 'Admin';
  } else {
    row.paidStatus = 'Pending';
    row.paidMode = '';
    row.paidRef = '';
    row.paidDate = '';
    row.paidBy = '';
  }

  const sName = state.sites.find(s => s.id === ps.siteId)?.name || 'Site';
  recordPortalChange('Payment Sheet', `${status === 'Paid' ? 'Paid' : 'Reverted'} ${p?.name || 'Guard'} (${mode || 'Pending'}) — ${sName}`);
  saveState();
  paymentDirtyCount = 0;
  renderMain();
  openGuardPayModal(psId, pk);
  const advMsg = (Number(row.advanceCut) || 0) > 0
    ? (status === 'Paid' ? ` Advance ₹${Number(row.advanceCut).toLocaleString('en-IN')} cleared!` : ` Advance ₹${Number(row.advanceCut).toLocaleString('en-IN')} returned to Pending Dues.`)
    : '';
  showToast(
    status === 'Paid'
      ? `${p?.name || 'Guard'} marked PAID via ${mode || 'Payment'} & saved!${advMsg}`
      : `${p?.name || 'Guard'} reverted to Pending.${advMsg}`,
    status === 'Paid' ? 'success' : 'info'
  );
}

function printGuardPayslipPDF() {
  const el = document.getElementById('guard-payslip-print-area');
  ncssPrintElementOnce(el, {
    orientation: 'portrait',
    margin: '6mm',
    singlePageA4: true,
    naturalMinW: 740,
    docTitle: `NCSS_PaySlip_${activePayModalCtx?.guardName || 'Guard'}_${activePayModalCtx?.month || paySelectedMonth}`
  });
}

async function downloadGuardPayslipJPG() {
  const el = document.getElementById('guard-payslip-print-area');
  const fname = `NCSS_PaySlip_${activePayModalCtx?.guardName || 'Guard'}_${activePayModalCtx?.month || paySelectedMonth}`;
  await downloadElementAsJPG(el, fname, { scale: 2.2 });
}

// SBI CORPORATE / YONO BUSINESS SARAL BULK PAYOUT CSV EXPORT
function exportSbiBulkPayoutCSV(siteId, month) {
  consolidateMultiSitePaymentSheetsForMonth(month, {
    forceSyncAttendance: false,
    createMissingSheets: (siteId === 'ALL'),
    saveIfChanged: false
  });
  const allowedIds = getUserAllowedSiteIds();
  const sheetsToRead = siteId === 'ALL'
    ? state.paymentSheets.filter(ps => ps.month === month && allowedIds.has(ps.siteId))
    : [getOrCreatePaymentSheet(siteId, month, true)].filter(Boolean);

  const bankRows = [];
  const seenPks = new Set();
  let skippedNoBank = 0;
  sheetsToRead.forEach(ps => {
    const site = state.sites.find(s => s.id === ps.siteId);
    const dim = Math.max(1, Number(ps.monthDays) || daysInMonth(month));
    (ps.rows || []).forEach(row => {
      if (seenPks.has(row.pk)) return;
      seenPks.add(row.pk);
      const p = getPersonnelByPK(row.pk);
      if (!p) return;
      const c = computePaymentRowAmounts(row, dim);
      if (c.netPayable <= 0) return;
      if (!p.bankAc) { skippedNoBank++; return; }
      const ifsc = String(p.bankIfsc || '').trim().toUpperCase();
      const txnType = ifsc.startsWith('SBIN') ? 'SBI_INTRA' : 'NEFT';
      bankRows.push([
        bankRows.length + 1,
        p.name,
        p.bankName || (ifsc.startsWith('SBIN') ? 'State Bank of India' : ''),
        `'${p.bankAc}`,
        ifsc,
        txnType,
        c.netPayable,
        `NCSS Salary ${formatMonthLabel(month)} - ${site?.name || ''}`,
        p.code,
        p.phone || '',
        row.paidStatus || 'Pending'
      ]);
    });
  });

  if (!bankRows.length) {
    showToast('No guards with linked Bank Account numbers found for this month. Add Bank A/C & IFSC in Guard Directory first.', 'error');
    return;
  }

  const headers = ['Sr No', 'Beneficiary Name', 'Bank Name', 'Account Number', 'IFSC Code', 'Transfer Mode', 'Net Amount (INR)', 'Narration', 'Staff ID', 'Mobile', 'Portal Status'];
  const escCsv = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csvText = [headers.map(escCsv).join(','), ...bankRows.map(r => r.map(escCsv).join(','))].join('\n');

  const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
  if (ncssDownloadBlobOnce(blob, `NCSS_SBI_Saral_Bulk_Salary_${month}.csv`)) {
    showToast(`SBI Bank Bulk CSV downloaded (${bankRows.length} staff${skippedNoBank ? `, ${skippedNoBank} skipped without Bank A/C` : ''})! Upload inside SBI YONO Business / Corporate.`, 'success');
  }
}

function togglePaymentRowPaid(psId, pk) {
  if (isPaymentSheetLockedGuard(psId)) return;
  const ps = state.paymentSheets.find(x => x.id === psId);
  const row = ps?.rows.find(r => r.pk === pk);
  if (!row) return;
  ensureDirtySnapshot('payment');
  if (row.paidStatus === 'Paid') {
    row.paidStatus = 'Pending';
    row.paidDate = '';
  } else {
    row.paidStatus = 'Paid';
    row.paidDate = getTodayDate().toLocaleDateString('en-CA');
  }
  paymentDirtyCount++;
  renderMain();
}

function removePaymentSheetRow(psId, pk) {
  if (isPaymentSheetLockedGuard(psId)) return;
  if (currentUser.role !== 'admin') return;
  const ps = state.paymentSheets.find(x => x.id === psId);
  const p = getPersonnelByPK(pk);
  if (!ps || !confirm(`Remove ${p?.name || 'this guard'} from ${formatMonthLabel(ps.month)} Payment Sheet?`)) return;
  ensureDirtySnapshot('payment');
  ps.rows = ps.rows.filter(r => r.pk !== pk);
  paymentDirtyCount++;
  renderMain();
  showToast(`${p?.name || 'Guard'} removed. Click Save Payment Sheet to confirm.`, 'info');
}

// -------------------------------------------------------------------------
// DEDICATED PAGE B: ADVANCE PAYMENT (MONTHLY-WISE PER-PERSON SYSTEM)
// -------------------------------------------------------------------------
function renderAdvancePaymentPage() {
  const accSites = getAccessibleSites();
  const accSiteIds = new Set(accSites.map(s => s.id));
  const accPeople = getAccessiblePersonnel();
  const accPkSet = new Set(accPeople.map(p => p.pk));
  if (advFilterSite !== 'ALL' && !accSiteIds.has(advFilterSite)) advFilterSite = 'ALL';

  setHeader(
    isBranchIncharge() ? `Branch Advance Payment (${getUserRegionSummary()})` : 'Advance Payment (Monthly Per-Person)',
    'Track monthly advances per guard — automatically carried forward for deduction in upcoming month salary'
  );
  const container = document.getElementById('main-content');
  const isAdmin = currentUser.role === 'admin';
  const q = (advSearchQuery || '').trim().toLowerCase();

  // Compute overall KPIs
  let monthGivenTotal = 0, globalPendingDues = 0, guardsWithAdvanceThisMonth = 0, totalRecovered = 0;
  (state.advances || []).forEach(a => {
    if (!accPkSet.has(a.pk) && !accSiteIds.has(a.siteId)) return;
    if (advSelectedMonth === 'ALL' || a.takenMonth === advSelectedMonth) {
      if (advFilterSite === 'ALL' || a.siteId === advFilterSite) monthGivenTotal += (Number(a.amount) || 0);
    }
  });
  accPeople.forEach(p => {
    if (advFilterSite !== 'ALL' && p.siteId !== advFilterSite) return;
    const bal = getGuardLedgerBalance(p.pk);
    globalPendingDues += Math.max(0, bal.pendingAdvanceBalance);
    totalRecovered += bal.totalAdvanceCut;
  });

  // Build Per-Person Monthly View OR Transactions Log View
  let tableContentHtml = '';

  if (advViewMode === 'person') {
    const people = accPeople.filter(p => {
      if (advFilterSite !== 'ALL' && p.siteId !== advFilterSite) return false;
      if (q) {
        const sName = state.sites.find(s => s.id === p.siteId)?.name || '';
        if (!`${p.name} ${p.code} ${p.rank} ${sName}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });

    const personRowObjs = [];
    people.forEach(p => {
      const sName = state.sites.find(s => s.id === p.siteId)?.name || 'Unassigned';
      const bal = getGuardLedgerBalance(p.pk);
      const monthAdvs = (state.advances || []).filter(a => a.pk === p.pk && (advSelectedMonth === 'ALL' || a.takenMonth === advSelectedMonth));
      const monthTaken = monthAdvs.reduce((s, a) => s + (Number(a.amount) || 0), 0);
      if (monthTaken > 0) guardsWithAdvanceThisMonth++;
      if (advOnlyTaken && monthTaken <= 0) return;

      const latestAdvForGuard = monthAdvs.length ? monthAdvs[monthAdvs.length - 1] : null;
      const deductMonths = Array.from(new Set(monthAdvs.map(a => formatMonthLabel(a.deductMonth)))).join(', ');
      const entryChips = monthAdvs.map(a => {
        const isZero = (Number(a.amount) || 0) === 0;
        return `
        <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md ${isZero ? 'bg-slate-100 dark:bg-obsidian-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700' : 'bg-blue-50 dark:bg-blue-500/15 text-blue-800 dark:text-blue-300 border-blue-200 dark:border-blue-500/30'} text-[10px] font-mono border">
          ₹${Number(a.amount).toLocaleString('en-IN')}${isZero ? ' (Zeroed)' : ''} (${(a.date || '').slice(5)})
          <button type="button" onclick="requestEditAdvance('${a.id}')" title="Update / Re-Edit this Advance" class="px-1 rounded bg-amber-100 dark:bg-gold-400/20 text-amber-800 dark:text-gold-400 hover:bg-amber-500 hover:text-obsidian-950 font-sans font-bold ml-0.5 transition">✎ Edit</button>
        </span>`;
      }).join(' ');

      personRowObjs.push({
        sortKey: (monthTaken > 0 ? 2 : (bal.pendingAdvanceBalance > 0 ? 1 : 0)),
        html: `
          <tr class="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50/70 dark:hover:bg-obsidian-800/40 text-xs">
            <td class="px-4 py-3">
              <button type="button" onclick="openGuardLedgerModal('${p.pk}')" title="Click for full Guard Details" class="font-bold text-slate-900 dark:text-white hover:text-amber-600 dark:hover:text-gold-400 hover:underline text-left block transition">${p.name}</button>
              <div class="text-[10px] text-slate-500 mt-0.5">
                <span class="font-bold ${p.rank==='S/S'?'text-purple-600 dark:text-purple-400':'text-blue-600 dark:text-blue-400'}">${p.rank}</span> &bull; ${p.code} &bull; ${sName}
              </div>
            </td>
            <td class="px-3.5 py-3">
              <div class="font-mono font-extrabold ${monthTaken > 0 ? 'text-crimson-600 dark:text-red-400' : 'text-slate-400'}">₹${monthTaken.toLocaleString('en-IN')}</div>
              ${entryChips ? `<div class="flex flex-wrap gap-1 mt-1">${entryChips}</div>` : '<div class="text-[10px] text-slate-400">No advance this month</div>'}
            </td>
            <td class="px-3.5 py-3 text-xs font-semibold text-blue-600 dark:text-blue-400 whitespace-nowrap">
              ${deductMonths || (advSelectedMonth !== 'ALL' ? `<span class="text-slate-400 font-normal">${formatMonthLabel(shiftMonth(advSelectedMonth, 1))}</span>` : '<span class="text-slate-400 font-normal">—</span>')}
            </td>
            <td class="px-3.5 py-3 font-mono text-slate-700 dark:text-slate-300 whitespace-nowrap">
              ₹${bal.totalAdvanceTaken.toLocaleString('en-IN')}
            </td>
            <td class="px-3.5 py-3 whitespace-nowrap">
              <div class="font-mono font-bold text-emerald-600 dark:text-emerald-400">₹${bal.totalAdvanceCut.toLocaleString('en-IN')}</div>
              ${bal.scheduledAdvanceCut > 0 ? `<div class="text-[9.5px] font-semibold text-amber-600 dark:text-gold-400 mt-0.5" title="Queued in Unpaid Payment Sheet — will clear only when salary is marked Paid">⏳ ₹${bal.scheduledAdvanceCut.toLocaleString('en-IN')} in Unpaid Sal.</div>` : ''}
              ${bal.directHistoricalAdvanceCut > 0 ? `<div class="text-[9px] text-slate-400 mt-0.5" title="Direct advance cuts typed on older Payment Sheets (isolated to those old months — does not reduce current month advance)">+₹${bal.directHistoricalAdvanceCut.toLocaleString('en-IN')} old-sheet direct</div>` : ''}
            </td>
            <td class="px-3.5 py-3 font-mono font-extrabold whitespace-nowrap ${bal.pendingAdvanceBalance > 0 ? 'text-amber-600 dark:text-gold-400' : 'text-emerald-600 dark:text-emerald-400'}">
              ₹${bal.pendingAdvanceBalance.toLocaleString('en-IN')}
              ${bal.pendingAdvanceBalance <= 0 && bal.totalAdvanceTaken > 0 ? '<div class="text-[9px] font-sans font-bold text-emerald-600 dark:text-emerald-400">✓ Cleared</div>' : ''}
            </td>
            <td class="px-3.5 py-3 text-right whitespace-nowrap">
              <div class="inline-flex items-center gap-1.5">
                ${latestAdvForGuard ? `
                  <button type="button" onclick="requestEditAdvance('${latestAdvForGuard.id}')" title="Update / Re-Edit Advance" class="px-2.5 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-500 text-amber-900 hover:text-obsidian-950 dark:bg-gold-400/20 dark:text-gold-400 text-[11px] font-bold inline-flex items-center gap-1 transition">
                    <i data-lucide="pencil" class="w-3 h-3"></i> Update
                  </button>` : ''}
                <button type="button" onclick="openAdvanceModal(null,'${p.pk}')" class="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold inline-flex items-center gap-1">
                  <i data-lucide="plus" class="w-3 h-3"></i> Give Advance
                </button>
                <button type="button" onclick="openGuardLedgerModal('${p.pk}')" class="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-obsidian-800 hover:text-amber-500 text-[11px] font-bold">
                  Details
                </button>
              </div>
            </td>
          </tr>`
      });
    });
    const personRows = personRowObjs.sort((a, b) => b.sortKey - a.sortKey).map(x => x.html).join('');

    tableContentHtml = `
      <div class="bg-white dark:bg-obsidian-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead class="bg-slate-100 dark:bg-obsidian-950 text-[10px] uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th class="px-4 py-3">Guard / Supervisor Name</th>
                <th class="px-3.5 py-3">${advSelectedMonth === 'ALL' ? 'Total Advances' : formatMonthLabel(advSelectedMonth) + ' Advance'}</th>
                <th class="px-3.5 py-3">Deduct Salary Month</th>
                <th class="px-3.5 py-3">Lifetime Taken</th>
                <th class="px-3.5 py-3">Cleared (Paid Sal.)</th>
                <th class="px-3.5 py-3">Pending Dues Bal.</th>
                <th class="px-3.5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>${personRows || '<tr><td colspan="7" class="p-8 text-center text-xs text-slate-500">No guards match your search.</td></tr>'}</tbody>
          </table>
        </div>
      </div>`;
  } else {
    const uniqTakenPks = new Set((state.advances || [])
      .filter(a => (Number(a.amount) || 0) > 0 && (advSelectedMonth === 'ALL' || a.takenMonth === advSelectedMonth) && (advFilterSite === 'ALL' || a.siteId === advFilterSite))
      .map(a => a.pk));
    guardsWithAdvanceThisMonth = uniqTakenPks.size;
    // Itemized All Transactions Log
    const filtered = (state.advances || []).filter(a => {
      if (!accPkSet.has(a.pk) && !accSiteIds.has(a.siteId)) return false;
      if (advSelectedMonth !== 'ALL' && a.takenMonth !== advSelectedMonth && a.deductMonth !== advSelectedMonth) return false;
      if (advFilterSite !== 'ALL' && a.siteId !== advFilterSite) return false;
      if (q) {
        const p = getPersonnelByPK(a.pk) || {};
        if (!`${p.name || ''} ${p.code || ''} ${a.remarks || ''}`.toLowerCase().includes(q)) return false;
      }
      return true;
    }).sort((a, b) => (b.date || '').localeCompare(a.date || ''));

    const logRows = filtered.map(a => {
      const p = getPersonnelByPK(a.pk) || { pk: a.pk, name: 'Unknown', code: '—', rank: 'S/G' };
      const sName = state.sites.find(s => s.id === (a.siteId || p.siteId))?.name || '—';
      const bal = getGuardLedgerBalance(a.pk);
      return `
        <tr class="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50/70 dark:hover:bg-obsidian-800/40 text-xs">
          <td class="px-4 py-3">
            <button type="button" onclick="openGuardLedgerModal('${a.pk}')" class="font-bold text-slate-900 dark:text-white hover:text-amber-600 dark:hover:text-gold-400 hover:underline text-left block">${p.name}</button>
            <div class="text-[10px] text-slate-500">${p.rank} &bull; ${p.code} &bull; ${sName}</div>
          </td>
          <td class="px-3.5 py-3 whitespace-nowrap">
            <div class="font-semibold">${formatMonthLabel(a.takenMonth)}</div>
            <div class="text-[10px] font-mono text-slate-400">${a.date}</div>
          </td>
          <td class="px-3.5 py-3 whitespace-nowrap">
            <div class="font-bold text-blue-600 dark:text-blue-400">${formatMonthLabel(a.deductMonth)}</div>
            ${(() => {
              if ((Number(a.amount) || 0) <= 0) return '';
              const cs = getAdvanceEntryClearStatus(a.pk, a.deductMonth);
              if (cs.status === 'Cleared') {
                return '<span class="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 text-[9px] font-bold">✓ Cleared (' + formatMonthLabel(a.deductMonth) + ' Paid)</span>';
              }
              if (cs.status === 'Partial') {
                return '<span class="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-500/20 text-blue-800 dark:text-blue-300 text-[9px] font-bold">Partial Cut (Bal ₹' + cs.remaining.toLocaleString('en-IN') + ')</span>';
              }
              return '<span class="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-amber-100 dark:bg-gold-400/20 text-amber-900 dark:text-gold-400 text-[9px] font-bold">⏳ Pending ' + formatMonthLabel(a.deductMonth) + ' Salary</span>';
            })()}
          </td>
          <td class="px-3.5 py-3 font-mono font-extrabold ${(Number(a.amount) || 0) === 0 ? 'text-slate-400' : 'text-crimson-600 dark:text-red-400'}">₹${Number(a.amount).toLocaleString('en-IN')}${(Number(a.amount) || 0) === 0 ? ' <span class="text-[9px] font-sans uppercase px-1.5 py-0.5 rounded bg-slate-100 dark:bg-obsidian-800 text-slate-500">Zeroed</span>' : ''}</td>
          <td class="px-3.5 py-3 font-mono font-bold ${bal.pendingAdvanceBalance > 0 ? 'text-amber-600 dark:text-gold-400' : 'text-emerald-600 dark:text-emerald-400'}">₹${bal.pendingAdvanceBalance.toLocaleString('en-IN')}</td>
          <td class="px-3.5 py-3 text-[11px] text-slate-500"><strong>${a.mode}</strong> &bull; ${a.remarks || '—'}</td>
          <td class="px-3 py-3 text-right whitespace-nowrap">
            <div class="inline-flex items-center gap-1">
              <button type="button" onclick="requestEditAdvance('${a.id}')" title="Update / Re-Edit Advance" class="px-2 py-1 rounded-lg bg-amber-100 hover:bg-amber-500 text-amber-900 hover:text-obsidian-950 dark:bg-gold-400/20 dark:text-gold-400 text-[10px] font-bold inline-flex items-center gap-1 transition"><i data-lucide="pencil" class="w-3 h-3"></i> Update</button>
              ${isAdmin ? `<button type="button" onclick="deleteAdvance('${a.id}')" title="Delete Advance" class="p-1.5 rounded-lg text-crimson-500 hover:bg-red-50 dark:hover:bg-crimson-600/20"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>` : ''}
            </div>
          </td>
        </tr>`;
    }).join('');

    tableContentHtml = `
      <div class="bg-white dark:bg-obsidian-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead class="bg-slate-100 dark:bg-obsidian-950 text-[10px] uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th class="px-4 py-3">Guard / Supervisor Name</th>
                <th class="px-3.5 py-3">Advance Taken</th>
                <th class="px-3.5 py-3">Deduct In Month</th>
                <th class="px-3.5 py-3">Amount (₹)</th>
                <th class="px-3.5 py-3">Total Pending Bal.</th>
                <th class="px-3.5 py-3">Mode & Remarks</th>
                <th class="px-3 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>${logRows || '<tr><td colspan="7" class="p-8 text-center text-xs text-slate-500">No advance transactions match this filter.</td></tr>'}</tbody>
          </table>
        </div>
      </div>`;
  }

  container.innerHTML = `
    <!-- Advance KPI Cards -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
      <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 border-t-4 border-t-blue-500">
        <div class="text-[10px] uppercase text-slate-500 font-bold">${advSelectedMonth === 'ALL' ? 'All Advances Given' : formatMonthLabel(advSelectedMonth) + ' Advances'}</div>
        <div class="font-display text-3xl font-bold text-blue-600 dark:text-blue-400 mt-0.5">₹${monthGivenTotal.toLocaleString('en-IN')}</div>
        <div class="text-[10px] text-slate-400">Auto-deducts in upcoming month</div>
      </div>
      <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 border-t-4 border-t-amber-500">
        <div class="text-[10px] uppercase text-slate-500 font-bold">Total Pending Dues</div>
        <div class="font-display text-3xl font-bold text-amber-600 dark:text-gold-400 mt-0.5">₹${globalPendingDues.toLocaleString('en-IN')}</div>
        <div class="text-[10px] text-slate-400">Unrecovered advance balance</div>
      </div>
      <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 border-t-4 border-t-emerald-500">
        <div class="text-[10px] uppercase text-slate-500 font-bold">Recovered via Salary</div>
        <div class="font-display text-3xl font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">₹${totalRecovered.toLocaleString('en-IN')}</div>
        <div class="text-[10px] text-slate-400">Only from Paid Pay Slips (Cash/Cheque/Bank)</div>
      </div>
      <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 border-t-4 border-t-crimson-500">
        <div class="text-[10px] uppercase text-slate-500 font-bold">Staff With Advance</div>
        <div class="font-display text-3xl font-bold mt-0.5">${guardsWithAdvanceThisMonth}</div>
        <div class="text-[10px] text-slate-400">In selected period</div>
      </div>
    </div>

    <!-- Monthly Filter & Per-Person / Log Switcher -->
    <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm mb-5 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-2">
          <div class="inline-flex rounded-xl bg-slate-100 dark:bg-obsidian-950 border border-slate-200 dark:border-slate-800 p-1 text-xs font-bold">
            <button onclick="advViewMode='person'; renderMain();" class="px-3 py-1.5 rounded-lg transition ${advViewMode==='person' ? 'bg-amber-500 text-obsidian-950 shadow' : 'text-slate-500'}">Per-Person Monthly</button>
            <button onclick="advViewMode='log'; renderMain();" class="px-3 py-1.5 rounded-lg transition ${advViewMode==='log' ? 'bg-amber-500 text-obsidian-950 shadow' : 'text-slate-500'}">All Entries Log</button>
          </div>
          <input type="month" value="${advSelectedMonth === 'ALL' ? ymString(getTodayDate()) : advSelectedMonth}" onchange="advSelectedMonth=this.value; renderMain();" class="px-3 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-mono font-bold" />
          <button onclick="advSelectedMonth = (advSelectedMonth==='ALL' ? ymString(getTodayDate()) : 'ALL'); renderMain();" class="px-3 py-2 rounded-xl text-xs font-bold border transition ${advSelectedMonth==='ALL' ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 dark:bg-obsidian-950 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'}">
            ${advSelectedMonth==='ALL' ? 'Showing All Months' : 'All Months'}
          </button>
          <select onchange="advFilterSite=this.value; renderMain();" class="px-3 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-bold">
            <option value="ALL" ${advFilterSite==='ALL'?'selected':''}>${isBranchIncharge() ? 'All My Branch Sites' : 'All Sites'}</option>
            ${accSites.map(s => `<option value="${s.id}" ${advFilterSite===s.id?'selected':''}>${s.name}</option>`).join('')}
          </select>
          <button type="button" onclick="advOnlyTaken=!advOnlyTaken; advViewMode='person'; renderMain();" class="px-3 py-2 rounded-xl text-xs font-bold border inline-flex items-center gap-1.5 transition ${advOnlyTaken ? 'bg-crimson-600 text-white border-crimson-600 shadow' : 'bg-slate-50 dark:bg-obsidian-950 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-amber-400'}">
            <i data-lucide="filter" class="w-3.5 h-3.5"></i>
            ${advOnlyTaken ? `Showing Only Advance Taken (${guardsWithAdvanceThisMonth})` : `Only Advance Taken (${guardsWithAdvanceThisMonth})`}
          </button>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button onclick="saveAdvanceChanges()" class="${advanceDirtyCount > 0
            ? 'px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-gold-400 hover:from-gold-400 hover:to-amber-400 text-obsidian-950 text-xs font-extrabold shadow-md ring-2 ring-amber-400/50 inline-flex items-center gap-1.5 transition'
            : 'px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition'}">
            <i data-lucide="${advanceDirtyCount > 0 ? 'save' : 'check-circle-2'}" class="w-3.5 h-3.5"></i>
            ${advanceDirtyCount > 0 ? `Save & Sync to Payment (${advanceDirtyCount} unsaved)` : (state.lastAdvanceSavedAt ? `Saved & Synced (${state.lastAdvanceSavedAt})` : 'Save & Sync to Payment')}
          </button>
          <button onclick="openAdvanceModal()" class="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow inline-flex items-center gap-1.5">
            <i data-lucide="plus" class="w-4 h-4"></i> + Record Monthly Advance
          </button>
          <button type="button" onclick="openAdvanceDownloadModal()" class="px-3.5 py-2 rounded-xl bg-crimson-600 hover:bg-crimson-700 text-white text-xs font-bold shadow inline-flex items-center gap-1.5">
            <i data-lucide="download" class="w-3.5 h-3.5"></i> Download Sheet (PDF / JPG / Excel)
          </button>
        </div>
      </div>
      <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
        <input id="adv-search-input" type="text" value="${advSearchQuery}" oninput="handleSearchInput('adv', this)" placeholder="Search guard directly by name or staff ID..." class="px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs min-w-[250px] focus:border-amber-500 focus:outline-none" />
        <span class="text-[11px] text-slate-500">Click <strong>Update</strong> to re-edit any advance &bull; Use <strong>Download Sheet</strong> for current or any other month.</span>
      </div>
    </div>

    ${(() => {
      const lastAdv = lastAddedAdvanceId ? (state.advances || []).find(a => a.id === lastAddedAdvanceId) : null;
      if (!lastAdv) return '';
      const lp = getPersonnelByPK(lastAdv.pk);
      return `
        <div class="mb-4 px-4 py-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-300 dark:border-emerald-500/40 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-900 dark:text-emerald-200 font-semibold">
          <span><strong>Last Added Advance:</strong> ₹${Number(lastAdv.amount).toLocaleString('en-IN')} for <strong>${escapeHtml(lp?.name || 'Guard')}</strong> (${formatMonthLabel(lastAdv.takenMonth)} &rarr; Deduct in ${formatMonthLabel(lastAdv.deductMonth)})</span>
          <div class="inline-flex items-center gap-2">
            <button type="button" onclick="requestEditAdvance('${lastAdv.id}')" class="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-gold-400 text-obsidian-950 font-extrabold inline-flex items-center gap-1 shadow">
              <i data-lucide="pencil" class="w-3.5 h-3.5"></i> Update / Re-Edit This Advance
            </button>
            <button type="button" onclick="lastAddedAdvanceId=null; renderMain();" class="px-2 py-1 text-slate-500 hover:text-slate-900 dark:hover:text-white font-bold">&times;</button>
          </div>
        </div>`;
    })()}

    ${advanceDirtyCount > 0 ? `
      <div class="mb-4 px-4 py-2.5 rounded-xl bg-amber-50 dark:bg-gold-400/15 border border-amber-300 dark:border-gold-400/40 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900 dark:text-gold-400 font-semibold">
        <span>You have <strong>${advanceDirtyCount} unsaved advance change(s)</strong>. Save to sync with Payment Sheet, or click <strong>Undo / Don't Save</strong> to revert.</span>
        <div class="inline-flex items-center gap-2">
          <button onclick="discardUnsavedChanges('advance')" class="px-3 py-1 rounded-lg bg-red-100 hover:bg-crimson-600 hover:text-white text-crimson-700 border border-red-300 font-bold transition">Undo / Don't Save</button>
          <button onclick="saveAdvanceChanges()" class="px-3 py-1 rounded-lg bg-amber-500 hover:bg-gold-400 text-obsidian-950 font-extrabold">Save & Reflect Now</button>
        </div>
      </div>` : ''}
    ${tableContentHtml}
  `;
}

function syncAdvancesToUnpaidPaymentSheets() {
  // Sync advances into every UNPAID salary row of every matching Payment Sheet (including same month or prev unpaid month!)
  (state.paymentSheets || []).forEach(ps => {
    (ps.rows || []).forEach(row => {
      if (!row.advanceManualOverride && row.paidStatus !== 'Paid') {
        row.advanceCut = getScheduledAdvanceForMonth(row.pk, ps.month).totalDue;
      }
    });
  });
}

function saveAdvanceChanges(silent = false) {
  syncAdvancesToUnpaidPaymentSheets();
  state.lastAdvanceSavedAt = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  recordPortalChange('Advances', 'Saved monthly advances & synced to unpaid Payment Sheets');
  advanceDirtyCount = 0;
  saveState();
  captureCleanSnapshots('advance');
  if (!silent) {
    renderMain();
    showToast('Advances saved & synced to unpaid Payment Sheets! (Clears only after Pay Slip is marked Paid)', 'success');
  }
}

function filterAdvanceGuardDropdown(query = '') {
  const q = (query || '').trim().toLowerCase();
  const sel = document.getElementById('adv-pk');
  if (!sel) return;
  const curVal = sel.value;
  const list = getAccessiblePersonnel().filter(p => {
    if (!q) return true;
    const sName = state.sites.find(s => s.id === p.siteId)?.name || '';
    return `${p.name} ${p.code} ${p.rank} ${sName}`.toLowerCase().includes(q);
  });
  sel.innerHTML = list.length
    ? list.map(p => {
        const sName = state.sites.find(s => s.id === p.siteId)?.name || 'Unassigned';
        return `<option value="${p.pk}">${p.name} (${p.rank} • ${p.code} • ${sName})</option>`;
      }).join('')
    : '<option value="">No matching guard found</option>';
  if (list.some(p => p.pk === curVal)) sel.value = curVal;
  updateAdvanceGuardInfo();
}

function openAdvanceModal(advId = null, prefillPk = null) {
  document.getElementById('adv-edit-id').value = advId || '';
  const filterEl = document.getElementById('adv-guard-filter');
  if (filterEl) filterEl.value = '';
  filterAdvanceGuardDropdown('');
  const pkSel = document.getElementById('adv-pk');

  const zeroTip = document.getElementById('adv-zero-tip');
  if (advId) {
    const a = state.advances.find(x => x.id === advId);
    document.getElementById('modal-adv-title').textContent = 'Edit Advance Payment';
    if (zeroTip) zeroTip.classList.remove('hidden');
    pkSel.value = a.pk;
    document.getElementById('adv-taken-month').value = a.takenMonth;
    document.getElementById('adv-deduct-month').value = a.deductMonth;
    document.getElementById('adv-amount').value = a.amount;
    document.getElementById('adv-date').value = a.date || getTodayDate().toLocaleDateString('en-CA');
    document.getElementById('adv-mode').value = a.mode || 'Cash';
    document.getElementById('adv-remarks').value = a.remarks || '';
  } else {
    const baseYM = (advSelectedMonth && advSelectedMonth !== 'ALL') ? advSelectedMonth : ymString(getTodayDate());
    document.getElementById('modal-adv-title').textContent = 'Record Monthly Advance';
    if (zeroTip) zeroTip.classList.add('hidden');
    if (prefillPk) pkSel.value = prefillPk;
    const selPk = pkSel.value;
    document.getElementById('adv-taken-month').value = baseYM;
    document.getElementById('adv-deduct-month').value = getSuggestedUnpaidDeductMonth(selPk, baseYM);
    document.getElementById('adv-amount').value = '';
    document.getElementById('adv-date').value = getTodayDate().toLocaleDateString('en-CA');
    document.getElementById('adv-mode').value = 'Cash';
    document.getElementById('adv-remarks').value = '';
  }
  updateAdvanceGuardInfo();
  openModal('modal-advance');
}

function autoSetDeductMonth() {
  const taken = document.getElementById('adv-taken-month').value;
  const pk = document.getElementById('adv-pk')?.value || '';
  const editId = document.getElementById('adv-edit-id')?.value || '';
  if (taken && !editId) {
    document.getElementById('adv-deduct-month').value = getSuggestedUnpaidDeductMonth(pk, taken);
  }
  updateAdvanceDeductStatusHint();
}

function quickPickAdvanceDeductMonth(mode) {
  const pk = document.getElementById('adv-pk')?.value || '';
  const taken = document.getElementById('adv-taken-month')?.value || ymString(getTodayDate());
  const dedEl = document.getElementById('adv-deduct-month');
  if (!dedEl) return;
  if (mode === 'unpaid') dedEl.value = getSuggestedUnpaidDeductMonth(pk, taken);
  else if (mode === 'prev') dedEl.value = shiftMonth(taken, -1);
  else if (mode === 'same') dedEl.value = taken;
  else if (mode === 'next') dedEl.value = shiftMonth(taken, 1);
  updateAdvanceDeductStatusHint();
}

function updateAdvanceDeductStatusHint() {
  const box = document.getElementById('adv-deduct-status-hint');
  const pk = document.getElementById('adv-pk')?.value || '';
  const deductYM = document.getElementById('adv-deduct-month')?.value || '';
  if (!box) return;
  if (!pk || !deductYM) {
    box.classList.add('hidden');
    return;
  }
  const paidAlready = isGuardSalaryPaidForMonth(pk, deductYM);
  const lbl = formatMonthLabel(deductYM);
  if (paidAlready) {
    const nextUnpaid = shiftMonth(deductYM, 1);
    box.className = 'px-3 py-2 rounded-xl bg-red-50 dark:bg-crimson-600/20 border border-red-300 dark:border-crimson-500/50 text-[11px] font-semibold text-crimson-700 dark:text-red-300 leading-snug';
    box.innerHTML = `⚠ <strong>${lbl}</strong> ki salary pehle hi <strong>PAID</strong> mark ho chuki hai! Paid month se advance cut nahi hoga — kripya agla Unpaid month (e.g., <strong>${formatMonthLabel(nextUnpaid)}</strong>) select karein.`;
  } else {
    box.className = 'px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-300 dark:border-emerald-500/40 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 leading-snug';
    box.innerHTML = `✓ <strong>${lbl}</strong> ki salary abhi <strong>Pending (Unpaid)</strong> hai — yeh advance seedha <strong>${lbl}</strong> ki salary se cut hoga (bhale hi 25 ke baad ya agle mahine ki 5 tak liya ho).`;
  }
}

function updateAdvanceGuardInfo() {
  const pk = document.getElementById('adv-pk').value;
  const p = getPersonnelByPK(pk);
  const hint = document.getElementById('adv-guard-balance-hint');
  if (!p) { hint.textContent = ''; updateAdvanceDeductStatusHint(); return; }
  const bal = getGuardLedgerBalance(pk);
  const site = state.sites.find(s => s.id === p.siteId);
  const cycleStr = site && getSiteAttendanceStartDay(site) > 1 ? ` • Cycle: ${formatAttendanceCycleBadge(site)}` : '';
  hint.textContent = `Salary: ₹${(p.monthlySalary || 0).toLocaleString('en-IN')}/mo • Pending Advance Dues: ₹${bal.pendingAdvanceBalance.toLocaleString('en-IN')}${cycleStr}`;
  // For new advance entry, smartly auto-suggest guard's latest unpaid salary month
  const editId = document.getElementById('adv-edit-id')?.value || '';
  if (!editId) {
    const taken = document.getElementById('adv-taken-month')?.value || ymString(getTodayDate());
    const dedEl = document.getElementById('adv-deduct-month');
    if (dedEl && taken) dedEl.value = getSuggestedUnpaidDeductMonth(pk, taken);
  }
  updateAdvanceDeductStatusHint();
}

function setAdvanceAmountToZero() {
  const amtEl = document.getElementById('adv-amount');
  const remEl = document.getElementById('adv-remarks');
  if (amtEl) {
    amtEl.value = '0';
    amtEl.focus();
  }
  if (remEl && !remEl.value.trim()) {
    remEl.value = 'Set to ₹0 (Cleared / Mistake)';
  }
}

function submitAdvanceForm(e) {
  e.preventDefault();
  const editId = document.getElementById('adv-edit-id').value;
  const pk = document.getElementById('adv-pk').value;
  const p = getPersonnelByPK(pk);
  if (!p) { showToast('Please select a valid guard.', 'error'); return; }

  const parsedAmt = Number(document.getElementById('adv-amount').value);
  const safeAmt = (isNaN(parsedAmt) || parsedAmt < 0) ? 0 : Math.round(parsedAmt);

  const payload = {
    pk,
    siteId: p.siteId || (state.sites[0]?.id || ''),
    takenMonth: document.getElementById('adv-taken-month').value,
    deductMonth: document.getElementById('adv-deduct-month').value,
    amount: safeAmt,
    date: document.getElementById('adv-date').value,
    mode: document.getElementById('adv-mode').value,
    remarks: document.getElementById('adv-remarks').value.trim()
  };

  if (payload.amount > 0 && isGuardSalaryPaidForMonth(pk, payload.deductMonth)) {
    const nextM = shiftMonth(payload.deductMonth, 1);
    const proceedPaid = confirm(
      `⚠ ${p.name} ki ${formatMonthLabel(payload.deductMonth)} ki salary ALREADY PAID mark ho chuki hai!\n\n` +
      `Paid month ki salary se yeh advance cut nahi hoga.\n` +
      `OK dabayein agar aap phir bhi save karna chahte hain (ya Cancel karke ${formatMonthLabel(nextM)} choose karein).`
    );
    if (!proceedPaid) return;
  }

  ensureDirtySnapshot('advance');
  if (editId) {
    Object.assign(state.advances.find(x => x.id === editId), payload);
    lastAddedAdvanceId = editId;
    showToast(
      payload.amount === 0
        ? `Advance for ${p.name} set to ₹0! Click "Save & Sync to Payment" to update Payment Sheet.`
        : `Advance updated to ₹${payload.amount.toLocaleString('en-IN')} for ${p.name} (Deduct: ${formatMonthLabel(payload.deductMonth)}).`,
      'success'
    );
  } else {
    const newId = `adv-${Date.now()}`;
    state.advances.push({ id: newId, ...payload });
    lastAddedAdvanceId = newId;
    showToast(`₹${payload.amount.toLocaleString('en-IN')} advance added for ${p.name} — will cut from ${formatMonthLabel(payload.deductMonth)} salary!`, 'success');
  }

  // Reflect immediately into unpaid target Payment Sheet rows in memory
  syncAdvancesToUnpaidPaymentSheets();
  advanceDirtyCount++;
  closeModal('modal-advance');
  renderMain();
}

function requestEditAdvance(advId) {
  const a = (state.advances || []).find(x => x.id === advId);
  if (!a) return;
  const p = getPersonnelByPK(a.pk);
  pendingAdvanceEditId = advId;
  const txtEl = document.getElementById('confirm-adv-edit-text');
  if (txtEl) {
    txtEl.textContent = `${p?.name || 'Guard'} — ₹${Number(a.amount || 0).toLocaleString('en-IN')} (${formatMonthLabel(a.takenMonth)} • Deduct in ${formatMonthLabel(a.deductMonth)})`;
  }
  openModal('modal-confirm-adv-edit');
}

function confirmAndOpenAdvanceEdit() {
  const id = pendingAdvanceEditId;
  pendingAdvanceEditId = null;
  closeModal('modal-confirm-adv-edit');
  if (id) openAdvanceModal(id);
}

function openAdvanceDownloadModal() {
  advDownloadAllMonths = (advSelectedMonth === 'ALL');
  advDownloadMonth = advSelectedMonth === 'ALL' ? ymString(getTodayDate()) : advSelectedMonth;
  const picker = document.getElementById('adv-dl-month-picker');
  if (picker) picker.value = advDownloadMonth;
  const onlyChk = document.getElementById('adv-dl-only-taken');
  if (onlyChk) onlyChk.checked = true;
  renderAdvanceDownloadPreview();
  openModal('modal-advance-pdf');
}

function getAdvanceDownloadDataset() {
  const ym = advDownloadAllMonths ? 'ALL' : (document.getElementById('adv-dl-month-picker')?.value || advDownloadMonth || ymString(getTodayDate()));
  const onlyTaken = Boolean(document.getElementById('adv-dl-only-taken')?.checked);
  const siteId = advFilterSite || 'ALL';
  const siteLabel = siteId === 'ALL' ? 'All Sites' : (state.sites.find(s => s.id === siteId)?.name || 'Site');
  const periodLabel = ym === 'ALL' ? 'All Months Combined' : formatMonthLabel(ym);

  const rows = [];
  getAccessiblePersonnel().forEach(p => {
    if (siteId !== 'ALL' && p.siteId !== siteId) return;
    const mAdvs = (state.advances || []).filter(a => a.pk === p.pk && (ym === 'ALL' || a.takenMonth === ym));
    const monthAmt = mAdvs.reduce((s, a) => s + (Number(a.amount) || 0), 0);
    if (onlyTaken && monthAmt <= 0) return;
    const bal = getGuardLedgerBalance(p.pk);
    const sName = state.sites.find(s => s.id === p.siteId)?.name || '—';
    rows.push({
      name: p.name,
      code: p.code,
      rank: p.rank,
      siteName: sName,
      monthAmt,
      dates: mAdvs.map(a => `${a.date} (₹${Number(a.amount).toLocaleString('en-IN')})`).join(', ') || '—',
      deductMonths: Array.from(new Set(mAdvs.map(a => formatMonthLabel(a.deductMonth)))).join(', ') || '—',
      lifetimeTaken: bal.totalAdvanceTaken,
      cutInSalary: bal.totalAdvanceCut,
      pendingBal: bal.pendingAdvanceBalance
    });
  });
  rows.sort((a, b) => b.monthAmt - a.monthAmt);
  return { ym, onlyTaken, siteId, siteLabel, periodLabel, rows };
}

function renderAdvanceDownloadPreview() {
  const allBtn = document.getElementById('adv-dl-all-btn');
  if (allBtn) {
    allBtn.className = `px-2.5 py-1.5 rounded-lg border text-xs font-bold transition ${advDownloadAllMonths ? 'bg-blue-600 text-white border-blue-600' : 'bg-obsidian-950 text-slate-300 border-slate-700'}`;
    allBtn.textContent = advDownloadAllMonths ? 'Showing All Months' : 'All Months';
  }
  const ds = getAdvanceDownloadDataset();
  const totMonth = ds.rows.reduce((s, r) => s + r.monthAmt, 0);
  const totPending = ds.rows.reduce((s, r) => s + Math.max(0, r.pendingBal), 0);

  const subEl = document.getElementById('adv-dl-sub');
  if (subEl) subEl.textContent = `${ds.periodLabel} • ${ds.siteLabel} • ${ds.rows.length} staff • Total Given: ₹${totMonth.toLocaleString('en-IN')}`;

  const trs = ds.rows.map((r, i) => `
    <tr>
      <td class="border border-slate-300 px-2 py-1.5 text-center">${i + 1}</td>
      <td class="border border-slate-300 px-2 py-1.5 font-bold">${escapeHtml(r.name)} <span class="font-mono text-[10px] text-slate-500">(${escapeHtml(r.rank)} • ${escapeHtml(r.code)})</span></td>
      <td class="border border-slate-300 px-2 py-1.5">${escapeHtml(r.siteName)}</td>
      <td class="border border-slate-300 px-2 py-1.5 text-right font-mono font-bold text-red-700">₹${r.monthAmt.toLocaleString('en-IN')}</td>
      <td class="border border-slate-300 px-2 py-1.5 text-[10px] font-mono">${escapeHtml(r.dates)}</td>
      <td class="border border-slate-300 px-2 py-1.5 text-center text-[10.5px] font-semibold text-blue-800">${escapeHtml(r.deductMonths)}</td>
      <td class="border border-slate-300 px-2 py-1.5 text-right font-mono font-bold text-amber-800">₹${r.pendingBal.toLocaleString('en-IN')}</td>
    </tr>`).join('');

  document.getElementById('advance-print-area').innerHTML = `
    <div id="advance-export-sheet" class="border-2 border-slate-900 rounded-xl overflow-hidden bg-white text-slate-900">
      <div class="bg-[#0B1120] text-white px-5 py-3.5 flex items-center justify-between gap-4 border-b-[3px] border-[#D4AF37]">
        <div class="flex items-center gap-3">
          <img src="${NCSS_LOGO}" alt="NCSS" class="w-12 h-12 bg-white rounded-full p-1 object-contain shrink-0" />
          <div>
            <h2 class="font-display text-xl font-bold uppercase text-[#F5B82E] leading-tight">NAVJAWAN COMMANDO SECURITY SERVICES PVT. LTD. (OPC)</h2>
            <p class="text-[10px] text-slate-200">COMMAND OFFICE: KALIKA MARKET, RATTUBIGHA CHOWK, DALMIANAGAR, ROHTAS (BIHAR) - 821305</p>
          </div>
        </div>
        <div class="text-right text-[10px] font-mono text-slate-300 shrink-0">
          <div class="font-bold text-[#F5B82E] uppercase">MONTHLY ADVANCE SHEET</div>
          <div>Date: ${getTodayDate().toLocaleDateString('en-GB')}</div>
        </div>
      </div>
      <div class="bg-amber-100 border-b-2 border-slate-900 px-5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
        <div>SITE: ${escapeHtml(ds.siteLabel.toUpperCase())} ${ds.onlyTaken ? '(ONLY ADVANCE TAKEN)' : '(ALL STAFF)'}</div>
        <div>PERIOD: ${ds.periodLabel.toUpperCase()}</div>
      </div>
      <div class="p-4">
        <div class="grid grid-cols-3 gap-3 mb-4 text-center text-xs">
          <div class="p-2.5 rounded-lg bg-blue-50 border border-blue-300"><div class="text-[10px] font-bold uppercase text-blue-800">Staff Count</div><div class="font-display text-xl font-bold">${ds.rows.length}</div></div>
          <div class="p-2.5 rounded-lg bg-red-50 border border-red-300"><div class="text-[10px] font-bold uppercase text-red-800">Advance Given (${ds.periodLabel})</div><div class="font-display text-xl font-bold text-red-700">₹${totMonth.toLocaleString('en-IN')}</div></div>
          <div class="p-2.5 rounded-lg bg-amber-50 border border-amber-300"><div class="text-[10px] font-bold uppercase text-amber-800">Total Pending Dues Bal.</div><div class="font-display text-xl font-bold text-amber-800">₹${totPending.toLocaleString('en-IN')}</div></div>
        </div>
        <table class="w-full border-collapse text-[11px]">
          <thead class="bg-slate-900 text-white">
            <tr>
              <th class="border border-slate-700 px-2 py-1.5">Sr</th>
              <th class="border border-slate-700 px-2 py-1.5 text-left">Guard / Supervisor</th>
              <th class="border border-slate-700 px-2 py-1.5 text-left">Site</th>
              <th class="border border-slate-700 px-2 py-1.5 text-right">Advance (₹)</th>
              <th class="border border-slate-700 px-2 py-1.5 text-left">Entry Date(s)</th>
              <th class="border border-slate-700 px-2 py-1.5 text-center">Deduct Month</th>
              <th class="border border-slate-700 px-2 py-1.5 text-right">Pending Bal.</th>
            </tr>
          </thead>
          <tbody>
            ${trs || '<tr><td colspan="7" class="border border-slate-300 p-6 text-center text-slate-500">No advance records found for this month / filter.</td></tr>'}
          </tbody>
          ${ds.rows.length ? `
            <tfoot>
              <tr class="bg-slate-100 font-extrabold">
                <td colspan="3" class="border border-slate-300 px-2 py-2 text-right uppercase">Grand Total</td>
                <td class="border border-slate-300 px-2 py-2 text-right font-mono text-red-700">₹${totMonth.toLocaleString('en-IN')}</td>
                <td colspan="2" class="border border-slate-300 px-2 py-2"></td>
                <td class="border border-slate-300 px-2 py-2 text-right font-mono text-amber-800">₹${totPending.toLocaleString('en-IN')}</td>
              </tr>
            </tfoot>` : ''}
        </table>
      </div>
      <div class="px-5 py-3 border-t border-slate-300 flex items-center justify-between text-[10px] text-slate-500 bg-slate-50">
        <span>Navjawan Commando Security Services Pvt. Ltd. (OPC) &mdash; Monthly Advance Ledger</span>
        <span class="font-bold text-slate-800 uppercase">AUTHORISED SIGNATORY</span>
      </div>
    </div>`;
}

function printAdvancePDF() {
  const el = document.getElementById('advance-export-sheet') || document.getElementById('advance-print-area');
  const ds = getAdvanceDownloadDataset();
  ncssPrintElementOnce(el, {
    orientation: 'portrait',
    margin: '6mm',
    docTitle: `NCSS_Advance_Sheet_${ds.ym === 'ALL' ? 'AllMonths' : ds.ym}_${ds.siteLabel}`
  });
}

async function downloadAdvanceModalJPG() {
  const ds = getAdvanceDownloadDataset();
  const el = document.getElementById('advance-export-sheet') || document.getElementById('advance-print-area');
  const fname = `NCSS_Advance_Sheet_${ds.ym === 'ALL' ? 'AllMonths' : ds.ym}_${ds.siteLabel}`;
  await downloadElementAsJPG(el, fname, { expandWidth: true, minWidth: 1020 });
}

async function exportAdvanceSheetExcelFromModal() {
  if (__ncssActiveExports.has('adv_excel')) { showToast('Export already running — please wait.', 'info'); return; }
  __ncssActiveExports.add('adv_excel');
  setTimeout(() => __ncssActiveExports.delete('adv_excel'), 3000);
  if (!(await ncssEnsureExcelJS())) { showToast('ExcelJS failed to load. Check internet connection.', 'error'); return; }
  const ds = getAdvanceDownloadDataset();
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Advance Sheet');
  ws.mergeCells('A1:G1');
  ws.getRow(1).height = 28;
  ws.getCell('A1').value = `NAVJAWAN COMMANDO SECURITY SERVICES — ADVANCE SHEET (${ds.periodLabel.toUpperCase()})`;
  ws.getCell('A1').font = { size: 13, bold: true, color: { argb: 'FFF5B82E' } };
  ws.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0B1120' } };
  ws.getCell('A1').alignment = { vertical: 'middle', horizontal: 'center' };

  ws.getCell('A2').value = `Site: ${ds.siteLabel} | Filter: ${ds.onlyTaken ? 'Only Advance Taken' : 'All Staff'}`;
  ws.getCell('A2').font = { italic: true, bold: true, size: 10 };

  const headers = ['Sr', 'Guard / Supervisor', 'Site', 'Advance Given (₹)', 'Entry Date(s)', 'Deduct Month', 'Pending Dues Bal. (₹)'];
  const hRow = ws.getRow(4);
  hRow.height = 22;
  headers.forEach((h, i) => {
    const c = hRow.getCell(i + 1);
    c.value = h;
    c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
    c.alignment = { vertical: 'middle', horizontal: 'center' };
  });

  let totMonth = 0, totPending = 0;
  ds.rows.forEach((r, idx) => {
    totMonth += r.monthAmt;
    totPending += Math.max(0, r.pendingBal);
    const row = ws.getRow(5 + idx);
    [idx + 1, `${r.name} (${r.rank} • ${r.code})`, r.siteName, r.monthAmt, r.dates, r.deductMonths, r.pendingBal]
      .forEach((v, cIdx) => {
        const cell = row.getCell(cIdx + 1);
        cell.value = v;
        cell.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
      });
  });

  const totRow = ws.getRow(5 + ds.rows.length);
  totRow.getCell(3).value = 'GRAND TOTAL';
  totRow.getCell(3).font = { bold: true };
  totRow.getCell(4).value = totMonth;
  totRow.getCell(4).font = { bold: true };
  totRow.getCell(7).value = totPending;
  totRow.getCell(7).font = { bold: true };

  [6, 30, 22, 18, 28, 18, 20].forEach((w, i) => ws.getColumn(i + 1).width = w);

  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  if (ncssDownloadBlobOnce(blob, `NCSS_Advance_Sheet_${ds.ym === 'ALL' ? 'AllMonths' : ds.ym}.xlsx`)) {
    showToast(`Advance Sheet Excel downloaded for ${ds.periodLabel}!`, 'success');
  }
}

function deleteAdvance(advId) {
  if (currentUser.role !== 'admin') return;
  const a = state.advances.find(x => x.id === advId);
  const p = a ? getPersonnelByPK(a.pk) : null;
  if (!a || !confirm(`Delete ₹${a.amount} advance record for ${p?.name || 'this guard'}?`)) return;
  ensureDirtySnapshot('advance');
  state.advances = state.advances.filter(x => x.id !== advId);

  advanceDirtyCount++;
  renderMain();
  showToast('Advance removed. Click "Save & Sync to Payment" to update database & Payment Sheet.', 'info');
}

// -------------------------------------------------------------------------
// DEDICATED PAGE C: GUARD DIRECTORY (SEARCH BY NAME, CLICK NAME FOR FULL DETAILS)
// -------------------------------------------------------------------------
function deleteGuardPermanently(pk) {
  if (currentUser.role !== 'admin') { showToast('Only Admin can permanently delete a guard!', 'error'); return; }
  const p = getPersonnelByPK(pk);
  if (!p) return;
  if (!confirm(`PERMANENTLY DELETE GUARD DETAILS?\n\nName: ${p.name} (${p.rank})\nStaff ID: ${p.code}\n\nThis will permanently delete this guard's full profile, HR documents, attendance rows, advance records, and salary rows across the entire portal.\n\nClick OK to delete permanently.`)) return;

  state.personnel = (state.personnel || []).filter(x => x.pk !== pk);
  (state.sheets || []).forEach(sh => {
    sh.guards = (sh.guards || []).filter(g => (g.pk || g.id) !== pk);
  });
  (state.paymentSheets || []).forEach(ps => {
    ps.rows = (ps.rows || []).filter(r => r.pk !== pk);
  });
  state.advances = (state.advances || []).filter(a => a.pk !== pk);

  recordPortalChange('Guard Directory', `Deleted guard permanently: ${p.name} (${p.code})`);
  saveState();
  closeModal('modal-guard-ledger');
  renderMain();
  showToast(`Guard "${p.name}" and all linked records deleted permanently.`, 'info');
}

function renderGuardDirectoryPage() {
  setHeader('Guard & Supervisor Directory', 'Search any guard directly by name • Click any name to view complete details, advances & salary history');
  const container = document.getElementById('main-content');

  const accPeople = getAccessiblePersonnel();
  const q = (masterSearchQuery || '').trim().toLowerCase();
  const list = accPeople.filter(p => {
    if (!q) return true;
    const sName = state.sites.find(s => s.id === p.siteId)?.name || '';
    return `${p.name} ${p.code} ${p.rank} ${p.phone || ''} ${p.pan || ''} ${p.aadhaar || ''} ${p.bankName || ''} ${p.bankAc || ''} ${p.education || ''} ${sName}`.toLowerCase().includes(q);
  });

  const rowsHtml = list.map(p => {
    const sName = state.sites.find(s => s.id === p.siteId)?.name || 'Unassigned';
    const bal = getGuardLedgerBalance(p.pk);
    return `
      <tr class="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50/70 dark:hover:bg-obsidian-800/40 text-xs">
        <td class="px-4 py-3">
          <button type="button" onclick="openGuardLedgerModal('${p.pk}')" class="font-bold text-slate-900 dark:text-white hover:text-amber-600 dark:hover:text-gold-400 hover:underline text-left block transition">${p.name}</button>
          <div class="text-[10px] text-slate-500 font-mono">${p.code} ${p.phone ? '&bull; ' + p.phone : ''}</div>
        </td>
        <td class="px-3 py-3">
          <span class="px-2 py-0.5 rounded text-[10px] font-extrabold ${p.rank==='S/S' ? 'bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300' : 'bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'}">${p.rank}</span>
        </td>
        <td class="px-3 py-3 text-slate-600 dark:text-slate-300">${sName}</td>
        <td class="px-3 py-3 font-mono">₹${(p.minWages || 0).toLocaleString('en-IN')}</td>
        <td class="px-3 py-3 font-mono font-bold text-amber-700 dark:text-gold-400">₹${(p.monthlySalary || 0).toLocaleString('en-IN')}</td>
        <td class="px-3 py-3 text-[10px] font-bold">
          <div class="flex flex-wrap gap-1">
            <span class="px-1.5 py-0.5 rounded ${p.epfEnabled ? 'bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-300' : 'bg-slate-100 text-slate-400 dark:bg-obsidian-800'}">EPF ${p.epfEnabled ? '✓' : '—'}</span>
            <span class="px-1.5 py-0.5 rounded ${p.esicEnabled ? 'bg-purple-100 text-purple-800 dark:bg-purple-500/20 dark:text-purple-300' : 'bg-slate-100 text-slate-400 dark:bg-obsidian-800'}">ESIC ${p.esicEnabled ? '✓' : '—'}</span>
            ${p.bankAc ? `<span class="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300" title="${escapeHtml(p.bankName || 'Bank')} • ${maskSensitiveNumber(p.bankAc)}">Bank ✓</span>` : ''}
            ${p.aadhaar ? `<span class="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-gold-400/20 dark:text-gold-400" title="Aadhaar: ${maskSensitiveNumber(p.aadhaar)}">KYC ✓</span>` : ''}
            ${p.charCertStatus ? `<span class="px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-300" title="${escapeHtml(p.charCertStatus)}">Char. ✓</span>` : ''}
          </div>
          ${p.education ? `<div class="text-[9.5px] text-slate-400 font-normal mt-0.5">${escapeHtml(p.education)}</div>` : ''}
        </td>
        <td class="px-3 py-3 font-mono font-extrabold ${bal.pendingAdvanceBalance > 0 ? 'text-amber-600 dark:text-gold-400' : 'text-emerald-600 dark:text-emerald-400'}">₹${bal.pendingAdvanceBalance.toLocaleString('en-IN')}</td>
        <td class="px-3 py-3 text-right whitespace-nowrap">
          <div class="inline-flex items-center gap-1.5">
            <button type="button" onclick="openGuardModal('${p.siteId}','${paySelectedMonth}','${p.pk}','${p.rank}','master')" class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-obsidian-800 hover:border-amber-400 border border-transparent text-[11px] font-bold">Edit Pay</button>
            <button type="button" onclick="openAdvanceModal(null,'${p.pk}')" class="px-2.5 py-1 rounded-lg bg-blue-100 dark:bg-blue-500/20 text-blue-800 dark:text-blue-300 text-[11px] font-bold">+ Adv</button>
            <button type="button" onclick="openGuardLedgerModal('${p.pk}')" class="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-gold-400 text-obsidian-950 text-[11px] font-bold">Full Details</button>
            ${currentUser.role === 'admin' ? `<button type="button" onclick="deleteGuardPermanently('${p.pk}')" title="Admin Only: Permanently delete whole guard detail" class="p-1.5 rounded-lg bg-red-50 hover:bg-crimson-600 dark:bg-crimson-600/20 dark:hover:bg-crimson-600 text-crimson-600 hover:text-white dark:text-red-400 dark:hover:text-white transition"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>` : ''}
          </div>
        </td>
      </tr>`;
  }).join('');

  container.innerHTML = `
    <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm mb-5 flex flex-wrap items-center justify-between gap-3">
      <div class="flex-1 min-w-[260px]">
        <input id="master-search-input" type="text" value="${masterSearchQuery}" oninput="handleSearchInput('master', this)" placeholder="Search guard directly by name, staff ID, phone, or site..." class="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-semibold focus:border-amber-500 focus:outline-none" />
      </div>
      <div class="flex items-center gap-3">
        <span class="text-xs text-slate-500 font-semibold">${list.length} / ${accPeople.length} Staff</span>
        <button onclick="openGuardModal(getAccessibleSites()[0]?.id, paySelectedMonth, null, 'S/G', 'master')" class="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-gold-400 text-obsidian-950 text-xs font-bold shadow inline-flex items-center gap-1.5">
          <i data-lucide="user-plus" class="w-4 h-4"></i> + Add Guard / Supervisor
        </button>
      </div>
    </div>

    <div class="bg-white dark:bg-obsidian-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead class="bg-slate-100 dark:bg-obsidian-950 text-[10px] uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th class="px-4 py-3">Guard / Supervisor Name</th>
              <th class="px-3 py-3">Rank</th>
              <th class="px-3 py-3">Primary Site</th>
              <th class="px-3 py-3">Min. Wages</th>
              <th class="px-3 py-3">Monthly Salary</th>
              <th class="px-3 py-3">EPF / ESIC / KYC &amp; Bank</th>
              <th class="px-3 py-3">Pending Dues</th>
              <th class="px-3 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>${rowsHtml || '<tr><td colspan="8" class="p-8 text-center text-xs text-slate-500">No guards match your search.</td></tr>'}</tbody>
        </table>
      </div>
    </div>
  `;
}

// -------------------------------------------------------------------------
// FULL GUARD DETAILS, EPF/ESIC CONTRIBUTIONS, CAREER PAYOUT & HR DOCUMENTS
// -------------------------------------------------------------------------
function openGuardLedgerModal(pk) {
  const p = getPersonnelByPK(pk);
  if (!p) { showToast('Personnel record not found.', 'error'); return; }
  const sName = state.sites.find(s => s.id === p.siteId)?.name || 'Unassigned';
  const bal = getGuardLedgerBalance(pk);
  const isAdmin = currentUser.role === 'admin';
  const docs = p.docs || {};
  const tenure = computeTenureLabel(p.joinDate, p.status === 'Left Site' ? p.leaveDate : '');
  const rates = getPayrollRates();

  document.getElementById('ledger-modal-title').textContent = `${p.name} (${p.rank})`;
  document.getElementById('ledger-modal-sub').textContent = `Staff ID: ${p.code}  •  Site: ${sName}  •  Joined: ${formatDisplayDate(p.joinDate)} (${tenure})  •  Status: ${p.status}`;

  const advRows = bal.advances.map(a => `
    <tr class="border-b border-slate-100 dark:border-slate-800">
      <td class="px-3 py-2 font-mono">${a.date}</td>
      <td class="px-3 py-2">${formatMonthLabel(a.takenMonth)}</td>
      <td class="px-3 py-2 font-bold text-blue-600 dark:text-blue-400">${formatMonthLabel(a.deductMonth)}</td>
      <td class="px-3 py-2 font-mono font-bold text-crimson-600 dark:text-red-400">₹${Number(a.amount).toLocaleString('en-IN')}</td>
      <td class="px-3 py-2">${a.mode}</td>
      <td class="px-3 py-2 text-slate-500">${a.remarks || '—'}</td>
    </tr>`).join('') || '<tr><td colspan="6" class="p-4 text-center text-slate-400">No advances taken.</td></tr>';

  const payRows = bal.paymentHistory.map(r => {
    const siteN = state.sites.find(s => s.id === r.siteId)?.name || '';
    return `
      <tr class="border-b border-slate-100 dark:border-slate-800">
        <td class="px-3 py-2 font-bold">${formatMonthLabel(r.month)}</td>
        <td class="px-3 py-2">${siteN}</td>
        <td class="px-3 py-2 font-mono text-center">${r.workDays}/${r.monthDays}</td>
        <td class="px-3 py-2 font-mono text-right">₹${r.earned.toLocaleString('en-IN')}</td>
        <td class="px-3 py-2 font-mono text-right text-blue-600 dark:text-blue-400">${r.epfAmt ? `₹${r.epfAmt} <span class="text-[9px] text-slate-400">(+₹${r.employerEpfAmt} Co.)</span>` : '—'}</td>
        <td class="px-3 py-2 font-mono text-right text-purple-600 dark:text-purple-400">${r.esicAmt ? `₹${r.esicAmt} <span class="text-[9px] text-slate-400">(+₹${r.employerEsicAmt} Co.)</span>` : '—'}</td>
        <td class="px-3 py-2 font-mono text-right text-crimson-600 dark:text-red-400">- ₹${r.advanceCut.toLocaleString('en-IN')}</td>
        <td class="px-3 py-2 font-mono text-right text-teal-600 dark:text-teal-400" title="Dress ₹${r.dressDed} • Ins ₹${r.insuranceDed} • Reg ₹${r.regDed} • Other ₹${r.otherDed}">- ₹${(r.extraChargesTotal || 0).toLocaleString('en-IN')}</td>
        <td class="px-3 py-2 font-mono text-right font-bold text-emerald-600 dark:text-emerald-400">₹${r.netPayable.toLocaleString('en-IN')}</td>
        <td class="px-3 py-2 text-center"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${r.paidStatus==='Paid' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400' : 'bg-amber-100 text-amber-800 dark:bg-gold-400/20 dark:text-gold-400'}">${r.paidStatus}</span></td>
      </tr>`;
  }).join('') || '<tr><td colspan="10" class="p-4 text-center text-slate-400">No salary payment records yet.</td></tr>';

  const attRows = bal.attendanceHistory.map(a => {
    const siteN = state.sites.find(s => s.id === a.siteId)?.name || '';
    return `
      <tr class="border-b border-slate-100 dark:border-slate-800">
        <td class="px-3 py-2 font-bold">${formatMonthLabel(a.month)}</td>
        <td class="px-3 py-2">${siteN}</td>
        <td class="px-3 py-2 font-mono text-center text-emerald-600">${a.P}</td>
        <td class="px-3 py-2 font-mono text-center text-amber-600">${a.OT}</td>
        <td class="px-3 py-2 font-mono text-center text-crimson-600">${a.A}</td>
        <td class="px-3 py-2 font-mono text-center font-extrabold">${a.totalDuties}</td>
      </tr>`;
  }).join('') || '<tr><td colspan="6" class="p-4 text-center text-slate-400">No attendance sheets found.</td></tr>';

  const idReady = Boolean(docs.idcard?.savedByAdmin);
  const apReady = Boolean(docs.appointment?.savedByAdmin);
  const exReady = Boolean(docs.experience?.savedByAdmin);

  document.getElementById('ledger-modal-body').innerHTML = `
    <!-- Official N.C.S.S. HR Documents Bar (ID Card, Appointment Letter, Experience Letter) -->
    <div class="p-4 rounded-2xl bg-gradient-to-r from-slate-900 via-obsidian-900 to-slate-900 text-white border border-gold-400/40 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div class="font-display text-base font-bold uppercase tracking-wider text-gold-400">Official N.C.S.S. Guard Documents (Letterhead & ID Card)</div>
          <div class="text-[11px] text-slate-300">Admin can customize & save each document as required — once saved, PDF download unlocks immediately.</div>
        </div>
        ${p.status === 'Left Site' ? '<span class="px-2.5 py-1 rounded-full bg-red-500/20 border border-red-400/40 text-red-200 text-[10px] font-bold uppercase">Guard Left — Ready for Experience Letter</span>' : ''}
      </div>

      <div class="grid sm:grid-cols-3 gap-2.5">
        <button type="button" onclick="openGuardDocStudio('${p.pk}','idcard')" class="p-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 hover:border-gold-400 text-left transition flex items-center justify-between gap-2">
          <div>
            <div class="font-bold text-xs text-white flex items-center gap-1.5"><i data-lucide="id-card" class="w-4 h-4 text-gold-400"></i> Guard ID Card</div>
            <div class="text-[10px] mt-0.5 ${idReady ? 'text-emerald-300 font-semibold' : 'text-amber-300'}">${idReady ? '✓ Ready to Download PDF' : (isAdmin ? 'Click to Edit & Enable' : 'Pending Admin Setup')}</div>
          </div>
          <i data-lucide="chevron-right" class="w-4 h-4 text-slate-400 shrink-0"></i>
        </button>

        <button type="button" onclick="openGuardDocStudio('${p.pk}','appointment')" class="p-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 hover:border-gold-400 text-left transition flex items-center justify-between gap-2">
          <div>
            <div class="font-bold text-xs text-white flex items-center gap-1.5"><i data-lucide="file-signature" class="w-4 h-4 text-blue-300"></i> Appointment Letter</div>
            <div class="text-[10px] mt-0.5 ${apReady ? 'text-emerald-300 font-semibold' : 'text-amber-300'}">${apReady ? '✓ Ready on NCSS Letterhead' : (isAdmin ? 'Click to Edit & Enable' : 'Pending Admin Setup')}</div>
          </div>
          <i data-lucide="chevron-right" class="w-4 h-4 text-slate-400 shrink-0"></i>
        </button>

        <button type="button" onclick="openGuardDocStudio('${p.pk}','experience')" class="p-3 rounded-xl ${p.status==='Left Site' ? 'bg-amber-500/20 border-gold-400' : 'bg-white/10 border-white/15'} hover:bg-white/15 border hover:border-gold-400 text-left transition flex items-center justify-between gap-2">
          <div>
            <div class="font-bold text-xs text-white flex items-center gap-1.5"><i data-lucide="award" class="w-4 h-4 text-emerald-300"></i> Experience Letter</div>
            <div class="text-[10px] mt-0.5 ${exReady ? 'text-emerald-300 font-semibold' : 'text-amber-300'}">${exReady ? '✓ Ready on NCSS Letterhead' : (isAdmin ? 'For Leaving Guard (Edit)' : 'Pending Admin Setup')}</div>
          </div>
          <i data-lucide="chevron-right" class="w-4 h-4 text-slate-400 shrink-0"></i>
        </button>
      </div>
    </div>

    <!-- Guard Profile, Tenure & Pay Strip -->
    <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
      <div class="flex flex-wrap gap-x-5 gap-y-2">
        <div><span class="text-slate-500">Joined:</span> <strong class="font-mono">${formatDisplayDate(p.joinDate)}</strong> <span class="text-[10px] text-amber-600 dark:text-gold-400 font-bold">(${tenure})</span></div>
        ${p.leaveDate ? `<div><span class="text-slate-500">Left:</span> <strong class="font-mono text-crimson-600 dark:text-red-400">${formatDisplayDate(p.leaveDate)}</strong></div>` : ''}
        <div><span class="text-slate-500">Starting Pay:</span> <strong class="font-mono">₹${(p.startingSalary || p.monthlySalary || 0).toLocaleString('en-IN')}/mo</strong></div>
        <div><span class="text-slate-500">Current Salary:</span> <strong class="font-mono text-amber-600 dark:text-gold-400">₹${(p.monthlySalary || 0).toLocaleString('en-IN')}/mo</strong></div>
        <div><span class="text-slate-500">Min. Wages:</span> <strong class="font-mono">₹${(p.minWages || 0).toLocaleString('en-IN')}</strong></div>
        <div><span class="text-slate-500">Phone:</span> <strong class="font-mono">${p.phone || '—'}</strong></div>
        <div><span class="text-slate-500">Qualification:</span> <strong>${escapeHtml(p.education || '—')}</strong></div>
        <div><span class="text-slate-500">Character Cert.:</span> <strong class="${p.charCertStatus ? 'text-emerald-600 dark:text-emerald-400' : ''}">${escapeHtml(p.charCertStatus || 'Not Submitted')}${p.charCertNo ? ' (' + escapeHtml(p.charCertNo) + ')' : ''}</strong></div>
      </div>
      ${(currentUser.role === 'admin' || currentUser.role === 'accountant') ? `
        <div class="flex flex-wrap gap-2">
          <button onclick="closeModal('modal-guard-ledger'); openGuardModal('${p.siteId}','${paySelectedMonth}','${p.pk}','${p.rank}','master')" class="px-3 py-1.5 rounded-lg bg-slate-200 dark:bg-obsidian-800 font-bold">Edit Profile & Pay</button>
          <button onclick="closeModal('modal-guard-ledger'); openAdvanceModal(null,'${p.pk}')" class="px-3 py-1.5 rounded-lg bg-blue-600 text-white font-bold">+ Give Advance</button>
          ${isAdmin ? `<button onclick="deleteGuardPermanently('${p.pk}')" class="px-3 py-1.5 rounded-lg bg-crimson-600 hover:bg-crimson-700 text-white font-bold inline-flex items-center gap-1"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i> Delete Guard</button>` : ''}
        </div>` : ''}
    </div>

    <!-- KYC & LINKED BANK ACCOUNT DETAILS (SENSITIVE IDs MASKED BY DEFAULT FOR SECURITY) -->
    <div class="p-3.5 rounded-2xl bg-blue-50/60 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 space-y-2.5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="text-[11px] font-extrabold uppercase tracking-wider text-blue-800 dark:text-blue-300 flex items-center gap-1.5">
          <i data-lucide="shield-check" class="w-4 h-4"></i> Linked Bank Account &amp; KYC Verification (Masked for Privacy)
        </div>
        <button type="button" onclick="toggleGuardSensitiveReveal('${p.pk}')" class="px-2.5 py-1 rounded-lg bg-white dark:bg-obsidian-900 border border-blue-300 dark:border-blue-500/40 text-[10.5px] font-bold text-blue-700 dark:text-blue-300 inline-flex items-center gap-1 hover:bg-blue-600 hover:text-white transition">
          <i data-lucide="eye" class="w-3 h-3"></i> <span id="kyc-reveal-btn-label">Show Full Numbers</span>
        </button>
      </div>
      <div id="guard-kyc-bank-grid" data-revealed="false" class="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-[11px]">
        <div class="p-2.5 rounded-xl bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-slate-800">
          <div class="text-[9.5px] uppercase font-bold text-slate-400">Bank Name &amp; A/C No.</div>
          <div class="font-bold text-slate-900 dark:text-white mt-0.5">${escapeHtml(p.bankName || 'Not Linked')}</div>
          <div class="font-mono font-bold text-blue-700 dark:text-blue-400 flex items-center justify-between gap-1 mt-0.5">
            <span class="kyc-sensitive" data-masked="${escapeHtml(maskSensitiveNumber(p.bankAc))}" data-raw="${escapeHtml(p.bankAc || '—')}">${escapeHtml(maskSensitiveNumber(p.bankAc))}</span>
            ${p.bankAc ? `<button type="button" onclick="copyTextSecure('${escapeHtml(p.bankAc)}','Account No.')" class="text-[9.5px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-obsidian-800 hover:bg-amber-400 hover:text-obsidian-950">Copy</button>` : ''}
          </div>
        </div>
        <div class="p-2.5 rounded-xl bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-slate-800">
          <div class="text-[9.5px] uppercase font-bold text-slate-400">IFSC Code &amp; UPI ID</div>
          <div class="font-mono font-bold text-slate-900 dark:text-white flex items-center justify-between gap-1 mt-0.5">
            <span>${escapeHtml(p.bankIfsc || '—')}</span>
            ${p.bankIfsc ? `<button type="button" onclick="copyTextSecure('${escapeHtml(p.bankIfsc)}','IFSC Code')" class="text-[9.5px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-obsidian-800 hover:bg-amber-400 hover:text-obsidian-950">Copy</button>` : ''}
          </div>
          <div class="font-mono text-[10px] text-slate-500 truncate mt-0.5">UPI: ${escapeHtml(p.upi || '—')}</div>
        </div>
        <div class="p-2.5 rounded-xl bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-slate-800">
          <div class="text-[9.5px] uppercase font-bold text-slate-400">PAN Card No.</div>
          <div class="font-mono font-bold text-slate-900 dark:text-white mt-0.5">
            <span class="kyc-sensitive" data-masked="${escapeHtml(maskSensitiveNumber(p.pan, 4, 2))}" data-raw="${escapeHtml(p.pan || '—')}">${escapeHtml(maskSensitiveNumber(p.pan, 4, 2))}</span>
          </div>
          <div class="text-[10px] text-slate-500 mt-0.5">Edu: ${escapeHtml(p.education || '—')}</div>
        </div>
        <div class="p-2.5 rounded-xl bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-slate-800">
          <div class="text-[9.5px] uppercase font-bold text-slate-400">Aadhaar Card No.</div>
          <div class="font-mono font-bold text-slate-900 dark:text-white mt-0.5">
            <span class="kyc-sensitive" data-masked="${escapeHtml(maskSensitiveNumber(p.aadhaar))}" data-raw="${escapeHtml(p.aadhaar || '—')}">${escapeHtml(maskSensitiveNumber(p.aadhaar))}</span>
          </div>
          <div class="text-[10px] ${p.charCertStatus ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-slate-400'} mt-0.5 truncate">Char: ${escapeHtml(p.charCertStatus || 'Not Submitted')}</div>
        </div>
      </div>
    </div>

    <!-- COMPANY TOTAL PAYOUT (JOINING TO TILL DATE) + EPF & ESIC CONTRIBUTION SUMMARY -->
    <div class="grid md:grid-cols-2 gap-3.5">
      <!-- Total Company Payout Card -->
      <div class="p-4 rounded-2xl bg-gradient-to-br from-amber-50 to-white dark:from-gold-400/10 dark:to-obsidian-950 border border-amber-300 dark:border-gold-400/35 space-y-2.5">
        <div class="flex items-center justify-between">
          <div class="text-[11px] font-extrabold uppercase tracking-wider text-amber-800 dark:text-gold-400">Company Total Payout (Joining → Till Date)</div>
          <span class="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-gold-400/20 text-amber-900 dark:text-gold-400 text-[10px] font-bold">${tenure}</span>
        </div>
        <div class="font-display text-3xl font-extrabold text-slate-900 dark:text-white">
          ₹${bal.careerCompanyTotalPaid.toLocaleString('en-IN')}
          <span class="text-[11px] font-sans font-semibold text-slate-500">total paid by N.C.S.S.</span>
        </div>
        <div class="grid grid-cols-2 gap-2 pt-1.5 border-t border-amber-200/70 dark:border-slate-800 text-[11px]">
          <div><span class="text-slate-500">Starting Pay Rate:</span><div class="font-mono font-bold">₹${(p.startingSalary || p.monthlySalary || 0).toLocaleString('en-IN')}/mo</div></div>
          <div><span class="text-slate-500">Gross Salary Paid:</span><div class="font-mono font-bold">₹${bal.careerGrossSalary.toLocaleString('en-IN')}</div></div>
          <div><span class="text-slate-500">Co. EPF + ESIC Share:</span><div class="font-mono font-bold text-indigo-600 dark:text-indigo-400">₹${bal.careerCompanyStatutory.toLocaleString('en-IN')}</div></div>
          <div><span class="text-slate-500">Portal Net Disbursed:</span><div class="font-mono font-bold text-emerald-600 dark:text-emerald-400">₹${bal.totalNetPaid.toLocaleString('en-IN')}</div></div>
        </div>
      </div>

      <!-- EPF & ESIC Contributions Breakdown Card -->
      <div class="p-4 rounded-2xl bg-gradient-to-br from-blue-50/80 to-white dark:from-blue-500/10 dark:to-obsidian-950 border border-blue-200 dark:border-blue-500/30 space-y-2.5">
        <div class="flex items-center justify-between flex-wrap gap-1">
          <div class="text-[11px] font-extrabold uppercase tracking-wider text-blue-800 dark:text-blue-300">EPF & ESIC Contributions (Guard + Company)</div>
          <div class="flex gap-1 text-[10px] font-bold">
            <span class="px-2 py-0.5 rounded-full ${p.epfEnabled ? 'bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-300' : 'bg-slate-200 text-slate-500 dark:bg-obsidian-800'}">EPF ${p.epfEnabled ? 'Active' : 'Off'}</span>
            <span class="px-2 py-0.5 rounded-full ${p.esicEnabled ? 'bg-purple-100 text-purple-800 dark:bg-purple-500/20 dark:text-purple-300' : 'bg-slate-200 text-slate-500 dark:bg-obsidian-800'}">ESIC ${p.esicEnabled ? 'Active' : 'Off'}</span>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-2.5 text-[11px]">
          <div class="p-2.5 rounded-xl bg-white dark:bg-obsidian-900 border border-blue-200/70 dark:border-slate-800 space-y-1">
            <div class="font-bold text-blue-700 dark:text-blue-400 flex items-center justify-between">
              <span>EPF Contribution</span>
              <span class="font-mono text-[9px] text-slate-400">${p.uan || 'No UAN'}</span>
            </div>
            <div class="flex justify-between"><span class="text-slate-500">Guard (${rates.epfRate}%):</span><strong class="font-mono">₹${bal.totalEpfEmp.toLocaleString('en-IN')}</strong></div>
            <div class="flex justify-between"><span class="text-slate-500">Company (${rates.employerEpfRate}%):</span><strong class="font-mono">₹${bal.totalEpfCompany.toLocaleString('en-IN')}</strong></div>
            <div class="flex justify-between pt-1 border-t border-slate-100 dark:border-slate-800 text-blue-800 dark:text-blue-300"><span>Total EPF:</span><strong class="font-mono">₹${bal.totalEpfCombined.toLocaleString('en-IN')}</strong></div>
          </div>

          <div class="p-2.5 rounded-xl bg-white dark:bg-obsidian-900 border border-purple-200/70 dark:border-slate-800 space-y-1">
            <div class="font-bold text-purple-700 dark:text-purple-400 flex items-center justify-between">
              <span>ESIC Contribution</span>
              <span class="font-mono text-[9px] text-slate-400">${p.esicNo || 'No ESIC'}</span>
            </div>
            <div class="flex justify-between"><span class="text-slate-500">Guard (${rates.esicRate}%):</span><strong class="font-mono">₹${bal.totalEsicEmp.toLocaleString('en-IN')}</strong></div>
            <div class="flex justify-between"><span class="text-slate-500">Company (${rates.employerEsicRate}%):</span><strong class="font-mono">₹${bal.totalEsicCompany.toLocaleString('en-IN')}</strong></div>
            <div class="flex justify-between pt-1 border-t border-slate-100 dark:border-slate-800 text-purple-800 dark:text-purple-300"><span>Total ESIC:</span><strong class="font-mono">₹${bal.totalEsicCombined.toLocaleString('en-IN')}</strong></div>
          </div>
        </div>
      </div>
    </div>

    <!-- Cross-Ledger Balance KPIs (Advances & Net Paid) -->
    <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <div class="p-3.5 rounded-xl bg-red-50/70 dark:bg-crimson-600/10 border border-red-200 dark:border-crimson-600/30">
        <div class="text-[10px] uppercase font-bold text-slate-500">Total Advance Taken</div>
        <div class="font-display text-2xl font-bold text-crimson-600 dark:text-red-400">₹${bal.totalAdvanceTaken.toLocaleString('en-IN')}</div>
      </div>
      <div class="p-3.5 rounded-xl bg-blue-50/70 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30">
        <div class="text-[10px] uppercase font-bold text-slate-500">Advance Cleared (Paid)</div>
        <div class="font-display text-2xl font-bold text-blue-600 dark:text-blue-400">₹${bal.totalAdvanceCut.toLocaleString('en-IN')}</div>
        ${bal.scheduledAdvanceCut > 0 ? `<div class="text-[9.5px] text-amber-600 dark:text-gold-400 font-semibold">⏳ ₹${bal.scheduledAdvanceCut.toLocaleString('en-IN')} pending pay</div>` : ''}
      </div>
      <div class="p-3.5 rounded-xl bg-amber-50 dark:bg-gold-400/10 border border-amber-300 dark:border-gold-400/35">
        <div class="text-[10px] uppercase font-bold text-slate-500">Pending Dues Balance</div>
        <div class="font-display text-2xl font-bold text-amber-700 dark:text-gold-400">₹${bal.pendingAdvanceBalance.toLocaleString('en-IN')}</div>
      </div>
      <div class="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30">
        <div class="text-[10px] uppercase font-bold text-slate-500">Total Net Salary Paid</div>
        <div class="font-display text-2xl font-bold text-emerald-600 dark:text-emerald-400">₹${bal.totalNetPaid.toLocaleString('en-IN')}</div>
      </div>
    </div>

    <!-- Payment History -->
    <div>
      <h4 class="font-display text-base font-bold uppercase mb-2 text-amber-700 dark:text-gold-400">Salary Payment & EPF/ESIC Ledger</h4>
      <div class="rounded-xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead class="bg-slate-100 dark:bg-obsidian-950 text-[10px] uppercase text-slate-500">
            <tr><th class="px-3 py-2">Month</th><th class="px-3 py-2">Site</th><th class="px-3 py-2 text-center">Days</th><th class="px-3 py-2 text-right">Earned</th><th class="px-3 py-2 text-right">EPF (Guard + Co.)</th><th class="px-3 py-2 text-right">ESIC (Guard + Co.)</th><th class="px-3 py-2 text-right">Adv. Cut</th><th class="px-3 py-2 text-right">Dress/Ins/Reg/Oth</th><th class="px-3 py-2 text-right">Net</th><th class="px-3 py-2 text-center">Status</th></tr>
          </thead>
          <tbody>${payRows}</tbody>
        </table>
      </div>
    </div>

    <!-- Advance History -->
    <div>
      <h4 class="font-display text-base font-bold uppercase mb-2 text-blue-700 dark:text-blue-400">Advance Payment Ledger</h4>
      <div class="rounded-xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead class="bg-slate-100 dark:bg-obsidian-950 text-[10px] uppercase text-slate-500">
            <tr><th class="px-3 py-2">Date</th><th class="px-3 py-2">Taken Month</th><th class="px-3 py-2">Deduct In</th><th class="px-3 py-2">Amount</th><th class="px-3 py-2">Mode</th><th class="px-3 py-2">Remarks</th></tr>
          </thead>
          <tbody>${advRows}</tbody>
        </table>
      </div>
    </div>

    <!-- Attendance History -->
    <div>
      <h4 class="font-display text-base font-bold uppercase mb-2 text-emerald-700 dark:text-emerald-400">Attendance History</h4>
      <div class="rounded-xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead class="bg-slate-100 dark:bg-obsidian-950 text-[10px] uppercase text-slate-500">
            <tr><th class="px-3 py-2">Month</th><th class="px-3 py-2">Site</th><th class="px-3 py-2 text-center">P</th><th class="px-3 py-2 text-center">2P</th><th class="px-3 py-2 text-center">A</th><th class="px-3 py-2 text-center">Total Duties</th></tr>
          </thead>
          <tbody>${attRows}</tbody>
        </table>
      </div>
    </div>
  `;

  openModal('modal-guard-ledger');
}

// -------------------------------------------------------------------------
// OFFICIAL N.C.S.S. GUARD DOCUMENT STUDIO (ID CARD, APPOINTMENT, EXPERIENCE)
// -------------------------------------------------------------------------
let activeGuardDocPk = null;
let activeGuardDocType = 'appointment'; // 'idcard' | 'appointment' | 'experience'
let activeGuardDocDraft = {};

function openGuardDocStudio(pk, docType = 'appointment') {
  activeGuardDocPk = pk;
  activeGuardDocType = docType;
  loadGuardDocDraft();
  renderGuardDocForm();
  renderGuardDocPreview();
  openModal('modal-guard-doc');
}

function switchGuardDocType(docType) {
  activeGuardDocType = docType;
  loadGuardDocDraft();
  renderGuardDocForm();
  renderGuardDocPreview();
}

function loadGuardDocDraft() {
  const p = getPersonnelByPK(activeGuardDocPk);
  if (!p) return;
  if (!p.docs) p.docs = {};
  const site = state.sites.find(s => s.id === p.siteId);
  const siteCode = (site?.name || 'SITE').replace(/[^A-Za-z]/g, '').slice(0, 4).toUpperCase() || 'SITE';
  const todayStr = getTodayDate().toLocaleDateString('en-GB').replace(/\/20(\d\d)$/, '/$1');

  const desigDefault = p.rank === 'S/S' ? 'Security/Supervisor' : 'Security/Guard';
  const dailyBasic = Math.round((Number(p.monthlySalary) || 9500) / 30);

  if (activeGuardDocType === 'appointment') {
    const saved = p.docs.appointment || {};
    activeGuardDocDraft = {
      savedByAdmin: Boolean(saved.savedByAdmin),
      savedBy: saved.savedBy || '',
      refNo: saved.refNo || generateNextDocRefNo('appointment', siteCode),
      issueDate: saved.issueDate || todayStr,
      empName: saved.empName || p.name.toUpperCase(),
      dob: saved.dob || formatDisplayDate(p.dob),
      fatherName: saved.fatherName || (p.fatherName || '').toUpperCase(),
      aadhaarNote: saved.aadhaarNote || '',
      lin: saved.lin || 'N/A',
      uan: saved.uan || p.uan || 'N/A',
      designation: saved.designation || desigDefault,
      empType: saved.empType || 'Regular',
      skillCategory: saved.skillCategory || (p.rank === 'S/S' ? 'Skilled' : 'Un Skilled'),
      joinDate: saved.joinDate || formatDisplayDate(p.joinDate || getTodayDate().toLocaleDateString('en-CA')),
      wagesBasic: saved.wagesBasic || `Basic- Rs. ${dailyBasic}/- per day (₹${(p.monthlySalary || 0).toLocaleString('en-IN')}/month)`,
      otherAllowance: saved.otherAllowance || `As per ${site?.name || 'Site'} Rule`,
      socialSecurity: saved.socialSecurity || (p.epfEnabled || p.esicEnabled ? 'Applicable as State rules (EPF / ESIC)' : 'Applicable as State rules'),
      duties: saved.duties || 'To look after in & out of Man & Materials on site.',
      maternityBenefit: saved.maternityBenefit || 'N/A',
      otherInfo: saved.otherInfo || 'Nil'
    };
  } else if (activeGuardDocType === 'experience') {
    const saved = p.docs.experience || {};
    activeGuardDocDraft = {
      savedByAdmin: Boolean(saved.savedByAdmin),
      savedBy: saved.savedBy || '',
      refNo: saved.refNo || generateNextDocRefNo('experience', siteCode),
      issueDate: saved.issueDate || todayStr,
      empName: saved.empName || p.name.toUpperCase(),
      fatherName: saved.fatherName || (p.fatherName || '').toUpperCase(),
      staffCode: saved.staffCode || p.code,
      designation: saved.designation || desigDefault,
      siteName: saved.siteName || (site ? `${site.name}, ${site.city}` : 'Assigned Client Site'),
      joinDate: saved.joinDate || formatDisplayDate(p.joinDate),
      leaveDate: saved.leaveDate || formatDisplayDate(p.leaveDate || getTodayDate().toLocaleDateString('en-CA')),
      showSalary: saved.showSalary !== undefined ? Boolean(saved.showSalary) : true,
      lastSalary: saved.lastSalary || `₹${(p.monthlySalary || 0).toLocaleString('en-IN')} per month`,
      conductRemarks: saved.conductRemarks || 'During his/her tenure with Navjawan Commando Security Services Pvt. Ltd., he/she was found to be disciplined, honest, punctual, and dedicated towards security duties. His/her character and conduct were exemplary. We wish him/her every success in future endeavors.'
    };
  } else {
    // ID Card
    const saved = p.docs.idcard || {};
    const nextYr = new Date(getTodayDate().getFullYear() + 1, getTodayDate().getMonth(), getTodayDate().getDate()).toLocaleDateString('en-GB');
    activeGuardDocDraft = {
      savedByAdmin: Boolean(saved.savedByAdmin),
      savedBy: saved.savedBy || '',
      photo: saved.photo || p.photo || '',
      empName: saved.empName || p.name.toUpperCase(),
      staffCode: saved.staffCode || p.code,
      designation: saved.designation || (p.rank === 'S/S' ? 'SECURITY SUPERVISOR (S/S)' : 'SECURITY GUARD (S/G)'),
      siteName: saved.siteName || (site?.name || 'HEAD OFFICE DEPLOYMENT'),
      joinDate: saved.joinDate || formatDisplayDate(p.joinDate),
      validUpto: saved.validUpto || nextYr,
      dob: saved.dob || formatDisplayDate(p.dob),
      fatherName: saved.fatherName || (p.fatherName || ''),
      bloodGroup: saved.bloodGroup || p.bloodGroup || 'O+',
      phone: saved.phone || p.phone || '',
      address: saved.address || p.address || 'Rohtas, Bihar'
    };
  }
}

function updateGuardDocField(key, value) {
  activeGuardDocDraft[key] = value;
  renderGuardDocPreview();
}

function handleGuardPhotoUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    activeGuardDocDraft.photo = ev.target.result;
    renderGuardDocForm();
    renderGuardDocPreview();
  };
  reader.readAsDataURL(file);
}

function renderGuardDocForm() {
  const p = getPersonnelByPK(activeGuardDocPk);
  if (!p) return;
  const isAdmin = currentUser.role === 'admin';
  const d = activeGuardDocDraft;

  // Update switcher tabs
  ['idcard', 'appointment', 'experience'].forEach(t => {
    const btn = document.getElementById(`gdoc-tab-${t}`);
    if (!btn) return;
    btn.className = t === activeGuardDocType
      ? 'px-2.5 py-1.5 rounded-lg bg-amber-500 text-obsidian-950 font-bold shadow transition'
      : 'px-2.5 py-1.5 rounded-lg text-slate-300 hover:text-white transition';
  });

  const titles = {
    idcard: `Official Guard ID Card — ${p.name}`,
    appointment: `Appointment Letter (NCSS Letterhead) — ${p.name}`,
    experience: `Experience & Relieving Letter (NCSS Letterhead) — ${p.name}`
  };
  document.getElementById('gdoc-studio-title').textContent = titles[activeGuardDocType];
  document.getElementById('gdoc-save-btn').classList.toggle('hidden', !isAdmin);

  // Status banner & Download button lock
  const banner = document.getElementById('gdoc-status-banner');
  const dlBtn = document.getElementById('gdoc-download-btn');
  const jpgBtn = document.getElementById('gdoc-jpg-btn');
  if (d.savedByAdmin) {
    banner.className = 'p-3 rounded-xl text-xs font-semibold bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-300 dark:border-emerald-500/35 text-emerald-800 dark:text-emerald-300';
    banner.innerHTML = `✓ Saved & Approved by Admin (${d.savedBy || 'Admin'}). Ready to Download PDF or JPG anytime.`;
    dlBtn.disabled = false;
    dlBtn.className = 'px-3.5 py-2 rounded-xl bg-gold-400 hover:bg-amber-400 text-obsidian-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer';
    dlBtn.innerHTML = '<i data-lucide="download" class="w-3.5 h-3.5"></i> Download / Print PDF';
    if (jpgBtn) {
      jpgBtn.disabled = false;
      jpgBtn.className = 'px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer';
    }
  } else {
    banner.className = 'p-3 rounded-xl text-xs font-semibold bg-amber-50 dark:bg-gold-400/15 border border-amber-300 dark:border-gold-400/40 text-amber-900 dark:text-gold-400';
    banner.innerHTML = isAdmin
      ? 'Draft Mode: Review & edit details below, then click <strong>Save & Unlock Download</strong> to enable PDF & JPG download.'
      : 'Locked: Admin must configure and save this document first before download is enabled.';
    dlBtn.disabled = true;
    dlBtn.className = 'px-3.5 py-2 rounded-xl bg-slate-700 text-slate-400 text-xs font-bold inline-flex items-center gap-1.5 cursor-not-allowed';
    dlBtn.innerHTML = '<i data-lucide="lock" class="w-3.5 h-3.5"></i> Save as Admin to Download';
    if (jpgBtn) {
      jpgBtn.disabled = true;
      jpgBtn.className = 'px-3.5 py-2 rounded-xl bg-slate-700 text-slate-400 text-xs font-bold inline-flex items-center gap-1.5 cursor-not-allowed';
    }
  }

  const dis = !isAdmin ? 'disabled' : '';
  const inpCls = 'w-full px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs focus:border-amber-500 focus:outline-none';
  const esc = s => String(s ?? '').replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');

  let formHtml = '';
  if (activeGuardDocType === 'appointment') {
    formHtml = `
      <div class="grid grid-cols-2 gap-2.5">
        <div><label class="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">Reference No.</label><input ${dis} type="text" value="${esc(d.refNo)}" oninput="updateGuardDocField('refNo',this.value)" class="${inpCls} font-mono font-bold" /></div>
        <div><label class="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">Letter Date</label><input ${dis} type="text" value="${esc(d.issueDate)}" oninput="updateGuardDocField('issueDate',this.value)" class="${inpCls} font-mono" /></div>
      </div>
      <div class="grid grid-cols-2 gap-2.5">
        <div><label class="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">A. Name of Employee</label><input ${dis} type="text" value="${esc(d.empName)}" oninput="updateGuardDocField('empName',this.value)" class="${inpCls} font-bold" /></div>
        <div><label class="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">B. Date of Birth</label><input ${dis} type="text" value="${esc(d.dob)}" oninput="updateGuardDocField('dob',this.value)" placeholder="DD-MM-YYYY" class="${inpCls} font-mono" /></div>
      </div>
      <div class="grid grid-cols-2 gap-2.5">
        <div><label class="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">C. Father's / Mother's Name</label><input ${dis} type="text" value="${esc(d.fatherName)}" oninput="updateGuardDocField('fatherName',this.value)" class="${inpCls}" /></div>
        <div><label class="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">D. Aadhaar No. (After Consent)</label><input ${dis} type="text" value="${esc(d.aadhaarNote)}" oninput="updateGuardDocField('aadhaarNote',this.value)" placeholder="Enter after employee consent" class="${inpCls} font-mono" /></div>
      </div>
      <div class="grid grid-cols-2 gap-2.5">
        <div><label class="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">E. Labour ID No. (LIN)</label><input ${dis} type="text" value="${esc(d.lin)}" oninput="updateGuardDocField('lin',this.value)" class="${inpCls} font-mono" /></div>
        <div><label class="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">F. Universal Account No. (UAN)</label><input ${dis} type="text" value="${esc(d.uan)}" oninput="updateGuardDocField('uan',this.value)" class="${inpCls} font-mono" /></div>
      </div>
      <div class="grid grid-cols-3 gap-2">
        <div><label class="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">G. Designation</label><input ${dis} type="text" value="${esc(d.designation)}" oninput="updateGuardDocField('designation',this.value)" class="${inpCls}" /></div>
        <div><label class="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">H. Employment Type</label><input ${dis} type="text" value="${esc(d.empType)}" oninput="updateGuardDocField('empType',this.value)" class="${inpCls}" /></div>
        <div><label class="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">I. Skill Category</label><input ${dis} type="text" value="${esc(d.skillCategory)}" oninput="updateGuardDocField('skillCategory',this.value)" class="${inpCls}" /></div>
      </div>
      <div class="grid grid-cols-2 gap-2.5">
        <div><label class="block text-[10px] font-bold uppercase text-amber-700 dark:text-gold-400 mb-0.5">J. Date of Joining</label><input ${dis} type="text" value="${esc(d.joinDate)}" oninput="updateGuardDocField('joinDate',this.value)" placeholder="DD-MM-YYYY" class="${inpCls} font-mono font-bold border-amber-400" /></div>
        <div><label class="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">K. Wages / Basic / DA</label><input ${dis} type="text" value="${esc(d.wagesBasic)}" oninput="updateGuardDocField('wagesBasic',this.value)" class="${inpCls}" /></div>
      </div>
      <div><label class="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">L. Other Allowances / Accommodation</label><input ${dis} type="text" value="${esc(d.otherAllowance)}" oninput="updateGuardDocField('otherAllowance',this.value)" class="${inpCls}" /></div>
      <div><label class="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">M. Social Security (EPFO / ESIC)</label><input ${dis} type="text" value="${esc(d.socialSecurity)}" oninput="updateGuardDocField('socialSecurity',this.value)" class="${inpCls}" /></div>
      <div><label class="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">N. Broad Nature of Duties</label><input ${dis} type="text" value="${esc(d.duties)}" oninput="updateGuardDocField('duties',this.value)" class="${inpCls}" /></div>
      <div class="grid grid-cols-2 gap-2.5">
        <div><label class="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">O. Code on Social Security (Ch. VI)</label><input ${dis} type="text" value="${esc(d.maternityBenefit)}" oninput="updateGuardDocField('maternityBenefit',this.value)" class="${inpCls}" /></div>
        <div><label class="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">P. Any Other Information</label><input ${dis} type="text" value="${esc(d.otherInfo)}" oninput="updateGuardDocField('otherInfo',this.value)" class="${inpCls}" /></div>
      </div>`;
  } else if (activeGuardDocType === 'experience') {
    formHtml = `
      <div class="grid grid-cols-2 gap-2.5">
        <div><label class="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">Reference No.</label><input ${dis} type="text" value="${esc(d.refNo)}" oninput="updateGuardDocField('refNo',this.value)" class="${inpCls} font-mono font-bold" /></div>
        <div><label class="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">Issue Date</label><input ${dis} type="text" value="${esc(d.issueDate)}" oninput="updateGuardDocField('issueDate',this.value)" class="${inpCls} font-mono" /></div>
      </div>
      <div class="grid grid-cols-2 gap-2.5">
        <div><label class="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">Guard / Employee Name</label><input ${dis} type="text" value="${esc(d.empName)}" oninput="updateGuardDocField('empName',this.value)" class="${inpCls} font-bold" /></div>
        <div><label class="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">Father's / Mother's Name</label><input ${dis} type="text" value="${esc(d.fatherName)}" oninput="updateGuardDocField('fatherName',this.value)" class="${inpCls}" /></div>
      </div>
      <div class="grid grid-cols-2 gap-2.5">
        <div><label class="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">Staff ID</label><input ${dis} type="text" value="${esc(d.staffCode)}" oninput="updateGuardDocField('staffCode',this.value)" class="${inpCls} font-mono" /></div>
        <div><label class="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">Designation</label><input ${dis} type="text" value="${esc(d.designation)}" oninput="updateGuardDocField('designation',this.value)" class="${inpCls}" /></div>
      </div>
      <div><label class="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">Deployed Site(s)</label><input ${dis} type="text" value="${esc(d.siteName)}" oninput="updateGuardDocField('siteName',this.value)" class="${inpCls}" /></div>
      <div class="grid grid-cols-2 gap-2.5">
        <div><label class="block text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-400 mb-0.5">Date of Joining</label><input ${dis} type="text" value="${esc(d.joinDate)}" oninput="updateGuardDocField('joinDate',this.value)" placeholder="DD-MM-YYYY" class="${inpCls} font-mono font-bold" /></div>
        <div><label class="block text-[10px] font-bold uppercase text-crimson-600 dark:text-red-400 mb-0.5">Date of Leaving / Relieving</label><input ${dis} type="text" value="${esc(d.leaveDate)}" oninput="updateGuardDocField('leaveDate',this.value)" placeholder="DD-MM-YYYY" class="${inpCls} font-mono font-bold border-crimson-500/60" /></div>
      </div>
      <div class="p-2.5 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-200 dark:border-slate-800 space-y-2">
        <label class="flex items-center gap-2 text-xs font-semibold cursor-pointer">
          <input ${dis} type="checkbox" ${d.showSalary ? 'checked' : ''} onchange="updateGuardDocField('showSalary',this.checked)" class="accent-amber-500" />
          <span>Include Last Drawn Salary on Experience Letter</span>
        </label>
        <input ${dis} type="text" value="${esc(d.lastSalary)}" oninput="updateGuardDocField('lastSalary',this.value)" class="${inpCls}" />
      </div>
      <div>
        <label class="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">Conduct & Character Remarks</label>
        <textarea ${dis} rows="4" oninput="updateGuardDocField('conductRemarks',this.value)" class="${inpCls}">${esc(d.conductRemarks)}</textarea>
      </div>`;
  } else {
    // ID Card Form
    formHtml = `
      <div class="p-3 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
        <div class="flex items-center gap-3">
          <div class="w-12 h-14 rounded-lg bg-white border border-slate-300 overflow-hidden flex items-center justify-center text-[10px] text-slate-400 shrink-0">
            ${d.photo ? `<img src="${d.photo}" class="w-full h-full object-cover" />` : 'Photo'}
          </div>
          <div>
            <div class="text-xs font-bold">Passport Photo (Optional)</div>
            <div class="text-[10px] text-slate-500">Shown on front of N.C.S.S. ID Card</div>
          </div>
        </div>
        ${isAdmin ? `
          <label class="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-gold-400 text-obsidian-950 text-xs font-bold cursor-pointer shrink-0">
            Upload Photo
            <input type="file" accept="image/png,image/jpeg" onchange="handleGuardPhotoUpload(event)" class="hidden" />
          </label>` : ''}
      </div>
      <div class="grid grid-cols-2 gap-2.5">
        <div><label class="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">Full Name</label><input ${dis} type="text" value="${esc(d.empName)}" oninput="updateGuardDocField('empName',this.value)" class="${inpCls} font-bold" /></div>
        <div><label class="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">Staff ID</label><input ${dis} type="text" value="${esc(d.staffCode)}" oninput="updateGuardDocField('staffCode',this.value)" class="${inpCls} font-mono font-bold" /></div>
      </div>
      <div class="grid grid-cols-2 gap-2.5">
        <div><label class="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">Designation</label><input ${dis} type="text" value="${esc(d.designation)}" oninput="updateGuardDocField('designation',this.value)" class="${inpCls}" /></div>
        <div><label class="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">Assigned Site</label><input ${dis} type="text" value="${esc(d.siteName)}" oninput="updateGuardDocField('siteName',this.value)" class="${inpCls}" /></div>
      </div>
      <div class="grid grid-cols-2 gap-2.5">
        <div><label class="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">Date of Joining</label><input ${dis} type="text" value="${esc(d.joinDate)}" oninput="updateGuardDocField('joinDate',this.value)" class="${inpCls} font-mono" /></div>
        <div><label class="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">Valid Upto</label><input ${dis} type="text" value="${esc(d.validUpto)}" oninput="updateGuardDocField('validUpto',this.value)" class="${inpCls} font-mono" /></div>
      </div>
      <div class="grid grid-cols-3 gap-2">
        <div><label class="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">DOB</label><input ${dis} type="text" value="${esc(d.dob)}" oninput="updateGuardDocField('dob',this.value)" class="${inpCls} font-mono" /></div>
        <div><label class="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">Blood Group</label><input ${dis} type="text" value="${esc(d.bloodGroup)}" oninput="updateGuardDocField('bloodGroup',this.value)" class="${inpCls} font-bold text-center" /></div>
        <div><label class="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">Mobile</label><input ${dis} type="text" value="${esc(d.phone)}" oninput="updateGuardDocField('phone',this.value)" class="${inpCls} font-mono" /></div>
      </div>
      <div><label class="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">Father's / Mother's Name</label><input ${dis} type="text" value="${esc(d.fatherName)}" oninput="updateGuardDocField('fatherName',this.value)" class="${inpCls}" /></div>
      <div><label class="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">Address</label><input ${dis} type="text" value="${esc(d.address)}" oninput="updateGuardDocField('address',this.value)" class="${inpCls}" /></div>`;
  }

  document.getElementById('gdoc-form-fields').innerHTML = formHtml;
  safeIcons();
}

// Authentic Official N.C.S.S. Letterhead Wrapper (Zero Clipping • Full Name • Stamp + Authorized Signature)
function buildNCSSLetterheadShell(refNo, issueDate, docHeading, bodyInnerHtml, marksArg, legacySig) {
  const m = normalizeMarks(marksArg, legacySig);
  return `
    <div class="relative bg-white text-slate-900 border border-slate-300 rounded-lg overflow-hidden flex flex-col justify-between min-h-[820px]">
      <!-- Subtle Centered Crest Watermark -->
      <img src="${NCSS_LOGO}" alt="" class="pointer-events-none select-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[330px] opacity-[0.09] z-0" />

      <div class="relative z-10">
        <!-- Official N.C.S.S. Top Letterhead (Auto-Fit Container Query — Never Clips!) -->
        <div class="px-4 pt-4 pb-3 border-b-2 border-slate-800 flex items-center gap-3">
          <img src="${NCSS_LOGO}" alt="N.C.S.S." class="w-[72px] h-[72px] object-contain shrink-0" />
          <div class="flex-1 min-w-0 ncss-fit-wrap">
            <div class="flex flex-wrap items-center justify-between gap-1 text-[9.5px] sm:text-[10px] font-extrabold text-[#C8102E] tracking-tight">
              <span>CIN-U93000BR2014OPC022665</span>
              <span>GSTN10AAECN7156K1ZG</span>
              <span>UNDER PASARA BIH/10/7(2)2005</span>
            </div>
            <div class="text-center my-1.5 overflow-visible">
              <h2 class="ncss-lh-title uppercase">NAVJAWAN COMMANDO SECURITY SERVICES PVT. LTD. (OPC)</h2>
            </div>
            <div class="text-right text-[10px] font-extrabold text-[#C8102E]">
              ISO: - OHSAS 18001:2007
            </div>
          </div>
        </div>

        <!-- Reference No. & Date Bar -->
        <div class="px-6 pt-3 pb-2 flex items-center justify-between text-xs text-slate-900">
          <div>Reference No.- <strong class="font-mono">${refNo}</strong></div>
          <div>Date:- <strong class="font-mono">${issueDate}</strong></div>
        </div>

        <!-- Document Title -->
        <div class="text-center mt-2 mb-5">
          <h3 class="text-xl font-extrabold text-slate-950 underline decoration-2 underline-offset-4">${docHeading}</h3>
        </div>

        <!-- Body Content -->
        <div class="px-7 pb-6 text-[12.5px] leading-relaxed text-slate-900">
          ${bodyInnerHtml}
        </div>
      </div>

      <!-- Authorised Signatory + Stamp + Exact Official Letterhead Footer -->
      <div class="relative z-10 mt-auto">
        <div class="px-7 pb-4 flex flex-wrap items-end justify-between gap-4">
          <div class="flex items-end">
            ${m.stamp ? `<img src="${NCSS_STAMP}" alt="N.C.S.S. Official Stamp" class="w-24 h-24 object-contain opacity-95 -rotate-6 select-none" />` : '<div class="w-20 h-16"></div>'}
          </div>
          ${(m.accountant || m.blankAccountant) ? `
            <div class="text-center min-w-[135px]">
              <div class="h-[66px] flex items-end justify-center mb-1">
                ${m.accountant ? `<img src="${NCSS_ACCOUNTANT_STAMP}" alt="Accountant Stamp" class="h-16 w-auto object-contain mx-auto select-none" />` : ''}
              </div>
              <div class="text-[11px] font-extrabold text-slate-900 border-t border-slate-800 pt-1 uppercase">Accountant</div>
              <div class="text-[10px] font-semibold text-slate-600">N.C.S.S. Pvt. Ltd. (OPC)</div>
            </div>` : ''}
          <div class="flex items-end justify-end gap-5 flex-wrap">
            ${(m.ceo || m.blankCeo) ? `
              <div class="text-center min-w-[195px]">
                <div class="h-[66px] flex items-end justify-center mb-1">
                  ${m.ceo ? `<img src="${NCSS_CEO_STAMP}" alt="CEO Stamp" class="h-16 w-auto object-contain mx-auto select-none" />` : ''}
                </div>
                <div class="text-xs font-extrabold text-slate-900 border-t border-slate-800 pt-1 uppercase">Chief Executive Officer</div>
                <div class="text-[11px] font-bold text-slate-800">Navjawan Commando Security</div>
                <div class="text-[11px] font-bold text-slate-800">Services Pvt. Ltd. (OPC)</div>
              </div>` : ''}
            ${(m.signature || m.blankSignature || (!m.ceo && !m.blankCeo)) ? `
              <div class="text-center min-w-[195px]">
                <div class="h-[66px] flex items-end justify-center mb-1">
                  ${m.signature ? `<img src="${NCSS_SIGNATURE}" alt="Authorized Signatory" class="h-16 w-auto object-contain mx-auto select-none" />` : ''}
                </div>
                <div class="text-xs font-extrabold text-slate-900 border-t border-slate-800 pt-1 uppercase">Authorised Signatory</div>
                <div class="text-[11px] font-bold text-slate-800">Navjawan Commando Security</div>
                <div class="text-[11px] font-bold text-slate-800">Services Pvt. Ltd. (OPC)</div>
              </div>` : ''}
          </div>
        </div>

        <!-- Exact Official Footer from N.C.S.S. Letterhead -->
        <div class="mx-4 border-t-2 border-slate-800 py-3 px-2 text-center space-y-0.5">
          <div class="text-[10px] font-extrabold text-slate-900 uppercase">COMMAND OFFICE- KALKA MARKET, NEAR PETROL PUMP, RATTUBIGHA CHOWK, DALMIANAGAR, ROHTAS (BIHAR), 821305</div>
          <div class="text-[10px] font-extrabold text-slate-900 uppercase">PATNA- KANKAR BAGH, NEAR BHUTNATH CHAURAHA (BIHAR)</div>
          <div class="text-[10.5px] font-extrabold text-slate-900">CONTACT- <span class="text-[#C8102E] font-mono">+91 9097806695, 9162376522</span></div>
          <div class="text-[11px] font-extrabold text-[#00A651]">ncss.rkgroupdlm@gmail.com</div>
        </div>
      </div>
    </div>`;
}

function renderGuardDocPreview(marksOverride = null, legacySigOverride = null) {
  const d = activeGuardDocDraft;
  const m = marksOverride !== null
    ? normalizeMarks(marksOverride, legacySigOverride)
    : { stamp: Boolean(d.savedByAdmin), signature: Boolean(d.savedByAdmin), ceo: false, accountant: false };
  const showStamp = m.stamp;
  const showSignature = m.signature;
  const area = document.getElementById('guard-doc-print-area');
  if (!area) return;

  if (activeGuardDocType === 'appointment') {
    const items = [
      ['A.', 'Name of employee:', d.empName],
      ['B.', 'Date of birth:', d.dob],
      ['C.', "Father's / Mother's name:", d.fatherName || '—'],
      ['D.', 'Aadhaar number (after obtaining consent):', d.aadhaarNote || '____________________________'],
      ['E.', 'Labour Identification Number (LIN) of the establishment:', d.lin],
      ['F.', 'Universal Account Number (UAN):', d.uan],
      ['G.', 'Designation:', d.designation],
      ['H.', 'Type of Employment:', d.empType],
      ['I.', 'Category of skill:', d.skillCategory],
      ['J.', 'Date of joining:', d.joinDate],
      ['K.', 'Wages/Basic/Pay and Dearness Allowance:', d.wagesBasic],
      ['L.', 'Other allowance including accommodation whichever is/are applicable:', d.otherAllowance],
      ['M.', "Applicability of social security [Employees' Provident Fund Organization (EPFO) / ESIC]:", d.socialSecurity],
      ['N.', 'Broad Nature of duties to be performed:', d.duties],
      ['O.', 'Benefits available under chapter VI (Maternity Benefit) of Code on Social Security 2020:', d.maternityBenefit],
      ['P.', 'Any other information:', d.otherInfo]
    ];
    const rowsHtml = items.map(([ltr, lbl, val]) => `
      <div class="flex items-baseline gap-2.5 py-1">
        <span class="font-bold w-5 shrink-0">${ltr}</span>
        <div class="flex-1"><span>${lbl}</span> <strong class="text-slate-950 ml-1">${val}</strong></div>
      </div>`).join('');
    area.innerHTML = buildNCSSLetterheadShell(d.refNo, d.issueDate, 'Appointment Letter', rowsHtml, showStamp, showSignature);
  } else if (activeGuardDocType === 'experience') {
    const bodyHtml = `
      <div class="text-center font-bold uppercase tracking-widest text-xs text-slate-700 mb-5">TO WHOMSOEVER IT MAY CONCERN</div>
      <p class="mb-4 text-justify leading-7">
        This is to certify that <strong>${d.empName}</strong>${d.fatherName ? `, S/o / D/o <strong>${d.fatherName}</strong>` : ''}
        (Staff ID: <strong class="font-mono">${d.staffCode}</strong>), was employed with
        <strong>Navjawan Commando Security Services Pvt. Ltd. (OPC)</strong> as a <strong>${d.designation}</strong>
        and was deployed at <strong>${d.siteName}</strong>.
      </p>
      <div class="my-5 rounded-xl border border-slate-300 bg-slate-50/80 p-4 space-y-2 text-xs">
        <div class="grid grid-cols-2 gap-2">
          <div><span class="text-slate-600">Employee Name:</span> <strong>${d.empName}</strong></div>
          <div><span class="text-slate-600">Staff ID:</span> <strong class="font-mono">${d.staffCode}</strong></div>
          <div><span class="text-slate-600">Designation:</span> <strong>${d.designation}</strong></div>
          <div><span class="text-slate-600">Deployed Site:</span> <strong>${d.siteName}</strong></div>
          <div><span class="text-slate-600">Date of Joining:</span> <strong class="font-mono text-emerald-800">${d.joinDate}</strong></div>
          <div><span class="text-slate-600">Date of Leaving:</span> <strong class="font-mono text-red-800">${d.leaveDate}</strong></div>
          ${d.showSalary ? `<div class="col-span-2"><span class="text-slate-600">Last Drawn Salary:</span> <strong class="font-mono">${d.lastSalary}</strong></div>` : ''}
        </div>
      </div>
      <p class="mb-4 text-justify leading-7">${d.conductRemarks}</p>
      <p class="text-justify leading-7">
        He/She has been relieved from his/her duties with effect from <strong>${d.leaveDate}</strong> and all company dues/formalities have been settled.
      </p>`;
    area.innerHTML = buildNCSSLetterheadShell(d.refNo, d.issueDate, 'Experience & Relieving Letter', bodyHtml, showStamp, showSignature);
  } else {
    // Upgraded Official N.C.S.S. Front & Back Security Personnel ID Card
    // Larger clear company name, slightly larger balanced logo, premium executive formatting!
    const avatarFallback = `
      <div class="w-full h-full bg-slate-100 flex flex-col items-center justify-center text-slate-400">
        <svg xmlns="http://www.w3.org/2000/svg" class="w-11 h-11" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
        <span class="text-[9px] font-bold uppercase mt-0.5">Photo</span>
      </div>`;

    area.innerHTML = `
      <div class="py-4">
        <div class="text-center text-xs font-bold uppercase tracking-wider text-slate-500 mb-4 no-print">Official N.C.S.S. Security Personnel Identity Card (Front & Back)</div>
        <div class="flex flex-wrap items-stretch justify-center gap-6">
          <!-- FRONT SIDE -->
          <div class="w-[330px] rounded-2xl border-2 border-slate-900 overflow-hidden shadow-xl bg-white flex flex-col justify-between">
            <div>
              <!-- Prominent Header with Larger Logo & Clearly Readable Company Name -->
              <div class="bg-[#0B1120] text-white px-3.5 py-3 border-b-[3px] border-[#D4AF37]">
                <div class="flex items-center gap-3">
                  <div class="w-14 h-14 rounded-full bg-white p-1 border-2 border-[#D4AF37] shadow-sm flex items-center justify-center shrink-0">
                    <img src="${NCSS_LOGO}" alt="N.C.S.S." class="w-full h-full object-contain" />
                  </div>
                  <div class="flex-1 min-w-0 text-left">
                    <div class="font-display text-[19px] font-extrabold uppercase tracking-wide text-[#F5B82E] leading-[1.08]">NAVJAWAN COMMANDO</div>
                    <div class="font-display text-[12.5px] font-bold uppercase tracking-wide text-white leading-tight mt-0.5">SECURITY SERVICES PVT. LTD.</div>
                    <div class="text-[8.5px] font-mono text-slate-300 mt-0.5">PSARA BIH/10/7(2)2005 &bull; ISO 45001</div>
                  </div>
                </div>
              </div>
              <div class="bg-[#C8102E] text-white text-center py-1 text-[10px] font-extrabold uppercase tracking-[0.22em]">OFFICIAL IDENTITY CARD</div>

              <!-- Guard Photo & Identity Details -->
              <div class="px-4 pt-4 pb-3 text-center">
                <div class="w-24 h-28 mx-auto rounded-xl border-2 border-[#D4AF37] overflow-hidden shadow-md mb-2.5 bg-white">
                  ${d.photo ? `<img src="${d.photo}" class="w-full h-full object-cover" />` : avatarFallback}
                </div>
                <div class="font-display text-xl font-extrabold uppercase text-slate-950 leading-tight">${d.empName}</div>
                <div class="inline-block mt-1 px-3 py-0.5 rounded-full bg-[#0B1120] text-[#F5B82E] text-[10px] font-bold uppercase tracking-wider">${d.designation}</div>

                <div class="mt-3.5 text-left text-[11.5px] space-y-1.5 border-t border-slate-200 pt-3">
                  <div class="flex justify-between gap-2"><span class="text-slate-500 font-semibold">Staff ID:</span><strong class="font-mono text-slate-950">${d.staffCode}</strong></div>
                  <div class="flex justify-between gap-2"><span class="text-slate-500 font-semibold shrink-0">Deployed Site:</span><strong class="text-slate-950 text-right truncate">${d.siteName}</strong></div>
                  <div class="flex justify-between gap-2"><span class="text-slate-500 font-semibold">Date of Joining:</span><strong class="font-mono text-slate-950">${d.joinDate}</strong></div>
                  <div class="flex justify-between gap-2"><span class="text-slate-500 font-semibold">Valid Upto:</span><strong class="font-mono text-[#C8102E]">${d.validUpto}</strong></div>
                </div>
              </div>
            </div>

            <!-- Card Front Footer with Stamp & Authorized Signature -->
            <div class="px-4 pb-3 pt-2 flex items-end justify-between border-t border-slate-200 bg-slate-50 min-h-[68px]">
              <div class="text-left">
                <div class="h-8"></div>
                <div class="text-[8.5px] font-bold text-slate-600 border-t border-slate-400 pt-0.5">HOLDER SIGNATURE</div>
              </div>
              <div class="flex items-end gap-1.5">
                ${showStamp ? `<img src="${NCSS_STAMP}" alt="Stamp" class="w-12 h-12 object-contain opacity-95 -rotate-6" />` : ''}
                <div class="text-right">
                  ${showSignature ? `<img src="${NCSS_SIGNATURE}" alt="Signature" class="h-10 w-auto object-contain ml-auto mb-0.5" />` : '<div class="h-8"></div>'}
                  <div class="text-[8.5px] font-extrabold text-slate-900 border-t border-slate-700 pt-0.5">AUTH. SIGNATORY</div>
                </div>
              </div>
            </div>
          </div>

          <!-- BACK SIDE -->
          <div class="w-[330px] rounded-2xl border-2 border-slate-900 overflow-hidden shadow-xl bg-white flex flex-col justify-between">
            <div>
              <div class="bg-[#0B1120] text-[#F5B82E] px-4 py-2.5 text-center font-display text-sm font-bold uppercase tracking-widest border-b-[3px] border-[#D4AF37]">
                PERSONAL & EMERGENCY DETAILS
              </div>
              <div class="p-4 text-[11.5px] space-y-2.5">
                <div class="flex justify-between border-b border-slate-100 pb-1.5"><span class="text-slate-500 font-semibold">Father's Name:</span><strong class="text-right text-slate-900">${d.fatherName || '—'}</strong></div>
                <div class="flex justify-between border-b border-slate-100 pb-1.5"><span class="text-slate-500 font-semibold">Date of Birth:</span><strong class="font-mono text-slate-900">${d.dob}</strong></div>
                <div class="flex justify-between border-b border-slate-100 pb-1.5"><span class="text-slate-500 font-semibold">Blood Group:</span><strong class="text-[#C8102E] font-extrabold">${d.bloodGroup}</strong></div>
                <div class="flex justify-between border-b border-slate-100 pb-1.5"><span class="text-slate-500 font-semibold">Emergency Mobile:</span><strong class="font-mono text-slate-900">${d.phone || '—'}</strong></div>
                <div>
                  <div class="text-slate-500 font-semibold mb-0.5">Residential Address:</div>
                  <div class="font-bold text-slate-800 leading-snug">${d.address || '—'}</div>
                </div>
              </div>
              <div class="mx-4 mb-3 p-3 rounded-xl bg-amber-50 border border-amber-300 text-[9.5px] text-slate-700 leading-relaxed">
                <strong>INSTRUCTIONS:</strong> This identity card is the property of <strong>Navjawan Commando Security Services Pvt. Ltd. (OPC)</strong>. Must be worn on duty and returned immediately upon leaving service. If found, please return to Command Office.
              </div>
            </div>

            <div class="p-3.5 bg-[#0B1120] text-white text-center space-y-0.5 border-t-[3px] border-[#D4AF37]">
              <div class="font-display text-[12px] font-bold text-[#F5B82E] uppercase tracking-wide">NAVJAWAN COMMANDO SECURITY SERVICES PVT. LTD.</div>
              <div class="text-[8.5px] text-slate-200 leading-tight">Kalika Market, Rattubigha Chowk, Dalmianagar, Rohtas (Bihar) - 821305</div>
              <div class="text-[8.5px] text-slate-300">Patna Branch: Kankar Bagh, Near Bhutnath Chauraha</div>
              <div class="text-[9.5px] font-mono font-bold text-amber-300 pt-0.5">24x7 Control: +91 9097806695, 9162376522</div>
            </div>
          </div>
        </div>
      </div>`;
  }
}

function saveCurrentGuardDoc() {
  if (currentUser.role !== 'admin') {
    showToast('Only Admin can save and unlock official guard documents.', 'error');
    return;
  }
  const p = getPersonnelByPK(activeGuardDocPk);
  if (!p) return;
  if (!p.docs) p.docs = {};
  activeGuardDocDraft.savedByAdmin = true;
  activeGuardDocDraft.savedBy = currentUser.name;
  activeGuardDocDraft.savedAt = getTodayDate().toLocaleDateString('en-GB');
  p.docs[activeGuardDocType] = { ...activeGuardDocDraft };
  if (activeGuardDocType === 'appointment' || activeGuardDocType === 'experience') recordDocRefCounter(activeGuardDocType, activeGuardDocDraft.refNo);

  // Sync helpful profile metadata back to Guard Master cleanly
  if (activeGuardDocType === 'idcard' && activeGuardDocDraft.photo) p.photo = activeGuardDocDraft.photo;
  if (activeGuardDocDraft.fatherName) p.fatherName = activeGuardDocDraft.fatherName;
  if (activeGuardDocDraft.bloodGroup) p.bloodGroup = activeGuardDocDraft.bloodGroup;
  if (activeGuardDocDraft.address) p.address = activeGuardDocDraft.address;
  if (activeGuardDocDraft.uan && activeGuardDocDraft.uan !== 'N/A') p.uan = activeGuardDocDraft.uan;

  saveState();
  renderGuardDocForm();
  renderGuardDocPreview();
  // Refresh background Guard Details modal too so badges update to "Ready"
  openGuardLedgerModal(activeGuardDocPk);
  openModal('modal-guard-doc');
  const labels = { idcard: 'Guard ID Card', appointment: 'Appointment Letter', experience: 'Experience Letter' };
  showToast(`${labels[activeGuardDocType]} saved for ${p.name}! PDF Download unlocked.`, 'success');
}

function requestGuardDocDownload(format = 'pdf') {
  if (!activeGuardDocDraft.savedByAdmin) {
    showToast('Admin must save this document first before downloading PDF or JPG.', 'error');
    return;
  }
  const labels = { idcard: 'Guard ID Card', appointment: 'Appointment Letter', experience: 'Experience Letter' };
  openDownloadOptionsModal(
    `Download ${labels[activeGuardDocType]} (${format.toUpperCase()})`,
    'Choose which official stamps to include: <strong>Company Seal</strong>, <strong>CEO Stamp</strong>, <strong>Accountant Stamp</strong>, or <strong>Authorized Signatory</strong>.',
    { type: 'guarddoc', docType: activeGuardDocType, format }
  );
}

// -------------------------------------------------------------------------
// PAYMENT SHEET DYNAMIC COLUMN PRINT & EXPORT STUDIO (PORTRAIT, NO BASIC PAY!)
// Every optional column (Bank Details, Rate, EPF, ESIC, Advance, Dress,
// Insurance, Reg. Fee, Other, Signature, Remark) can be ticked ON / OFF
// across ALL scopes (All Sites, GST Only, Non-GST Only, or any Single Site).
// -------------------------------------------------------------------------
const PAY_PRINT_TOGGLE_DEFS = [
  { key: 'bankDetails', label: 'Bank Details' },
  { key: 'rate',        label: 'Rate/Day' },
  { key: 'epf',         label: 'EPF' },
  { key: 'esic',        label: 'ESIC' },
  { key: 'advance',     label: 'Advance' },
  { key: 'dress',       label: 'Dress' },
  { key: 'insurance',   label: 'Insurance' },
  { key: 'reg',         label: 'Reg. Fee' },
  { key: 'other',       label: 'Other' },
  { key: 'signature',   label: 'Signature' },
  { key: 'remark',      label: 'Remark' }
];

const PAY_PRINT_PRESET_COLS = {
  gst_bank: {
    bankDetails: true,
    rate: true,
    epf: true,
    esic: true,
    advance: false,
    dress: false,
    insurance: false,
    reg: false,
    other: false,
    signature: true,
    remark: true
  },
  combined_full: {
    bankDetails: false,
    rate: false,
    epf: true,
    esic: true,
    advance: true,
    dress: true,
    insurance: true,
    reg: false,
    other: true,
    signature: true,
    remark: false
  },
  signature_register: {
    bankDetails: false,
    rate: false,
    epf: true,
    esic: true,
    advance: true,
    dress: true,
    insurance: true,
    reg: false,
    other: true,
    signature: true,
    remark: true
  }
};

function getPresetPaymentCols(layoutKey = 'combined_full') {
  const base = PAY_PRINT_PRESET_COLS[layoutKey] || PAY_PRINT_PRESET_COLS.combined_full;
  return { ...base };
}

let payPrintModalState = {
  layout: 'combined_full', // 'gst_bank' | 'combined_full' | 'signature_register'
  scope: 'ALL',            // 'ALL' | 'GST_ONLY' | 'NON_GST_ONLY' | '<siteId>'
  month: ymString(getTodayDate()),
  orientation: 'portrait', // 'portrait' (default) | 'landscape'
  groupBySite: true,
  cols: getPresetPaymentCols('combined_full')
};

function isSiteGstEligible(siteOrId, month = '') {
  const site = typeof siteOrId === 'string'
    ? (state.sites || []).find(s => s.id === siteOrId)
    : siteOrId;
  if (!site) return false;
  if (String(site.gstin || '').trim()) return true;
  if (month && (state.invoices || []).some(i => i.siteId === site.id && i.month === month && Boolean(i.gstApplied))) return true;
  if ((state.invoices || []).some(i => i.siteId === site.id && Boolean(i.gstApplied))) return true;
  return false;
}

function getPaymentScopeDisplayLabel(scope, month = '') {
  if (scope === 'GST_ONLY') return 'ALL GST SITES';
  if (scope === 'NON_GST_ONLY') return 'NON-GST SITES';
  if (scope === 'ALL') return 'ALL SITES (GST + NON-GST)';
  const site = (state.sites || []).find(s => s.id === scope);
  return site ? `${site.name.toUpperCase()}${site.city ? ' (' + site.city.toUpperCase() + ')' : ''}` : 'ALL SITES';
}

function getActivePaymentPrintFilename() {
  const st = payPrintModalState;
  const layoutTag = st.layout === 'gst_bank' ? 'GST_Bank_Sheet' : (st.layout === 'signature_register' ? 'AllSite_Signature_Sheet' : 'Combined_Payment_Sheet');
  const scopeTag = st.scope === 'GST_ONLY' ? 'All_GST_Sites' : (st.scope === 'NON_GST_ONLY' ? 'Non_GST_Sites' : (st.scope === 'ALL' ? 'All_Sites' : ((state.sites.find(s => s.id === st.scope)?.name || 'Site').replace(/[^a-zA-Z0-9]/g, '_'))));
  return `NCSS_${layoutTag}_${scopeTag}_${st.month || paySelectedMonth}`;
}

function computeDynamicPaymentRowNet(r, cols) {
  return r.earned
    - (cols.epf ? r.epfAmt : 0)
    - (cols.esic ? r.esicAmt : 0)
    - (cols.advance ? r.advanceCut : 0)
    - (cols.dress ? r.dressDed : 0)
    - (cols.insurance ? r.insuranceDed : 0)
    - (cols.reg ? r.regDed : 0)
    - (cols.other ? r.otherDed : 0);
}

function requestPaymentDownload(siteId, month, format, layoutOpts = null) {
  const titles = { pdf: 'Download / Print Payment Sheet', jpg: 'Download Payment Sheet JPG Image', excel: 'Download Payment Sheet Excel' };
  openDownloadOptionsModal(
    titles[format] || 'Download Payment Sheet',
    'Choose which official stamps to include: <strong>Company Seal</strong>, <strong>CEO Stamp</strong>, <strong>Accountant Stamp</strong>, or <strong>Authorized Signatory</strong>.',
    { type: 'payment', siteId, month, format, layoutOpts }
  );
}

function gatherPaymentExportRows(scope, month, options = {}) {
  const isMultiScope = (scope === 'ALL' || scope === 'GST_ONLY' || scope === 'NON_GST_ONLY');
  consolidateMultiSitePaymentSheetsForMonth(month, {
    forceSyncAttendance: false,
    createMissingSheets: isMultiScope,
    saveIfChanged: false
  });

  const allowedIds = getUserAllowedSiteIds();
  const accSites = getAccessibleSites();
  const siteOrderMap = new Map(accSites.map((s, idx) => [s.id, idx]));

  let sheetsToRead = [];
  if (isMultiScope) {
    sheetsToRead = (state.paymentSheets || []).filter(ps => {
      if (ps.month !== month || !allowedIds.has(ps.siteId)) return false;
      const site = (state.sites || []).find(s => s.id === ps.siteId);
      if (!site) return false;
      const isGst = isSiteGstEligible(site, month);
      if (scope === 'GST_ONLY') return isGst;
      if (scope === 'NON_GST_ONLY') return !isGst;
      return true;
    });
    sheetsToRead.sort((a, b) => (siteOrderMap.get(a.siteId) ?? 999) - (siteOrderMap.get(b.siteId) ?? 999));
  } else {
    const single = getOrCreatePaymentSheet(scope, month, true);
    if (single) sheetsToRead = [single];
  }

  const list = [];
  const seenPks = new Set();

  sheetsToRead.forEach(ps => {
    const site = (state.sites || []).find(s => s.id === ps.siteId);
    const isGst = isSiteGstEligible(site, month);
    const dim = Math.max(1, Number(ps.monthDays) || daysInMonth(month));
    (ps.rows || []).forEach(row => {
      if (seenPks.has(row.pk)) return;
      seenPks.add(row.pk);
      const p = getPersonnelByPK(row.pk) || { pk: row.pk, name: 'Unknown', code: '—', rank: 'S/G' };
      const c = computePaymentRowAmounts(row, dim);
      const advInfo = getScheduledAdvanceForMonth(row.pk, month);
      const monthlyWages = c.effectiveMonthlySalary || Number(row.monthlySalary) || 0;
      const dailyRate = dim > 0 ? Math.round(monthlyWages / dim) : 0;

      list.push({
        pk: row.pk,
        code: p.code || '—',
        name: p.name || 'Unknown',
        rank: p.rank || 'S/G',
        siteId: ps.siteId,
        siteName: site?.name || '',
        isGstSite: isGst,
        bankName: p.bankName || '',
        bankAc: p.bankAc || '',
        bankIfsc: (p.bankIfsc || '').toUpperCase(),
        workDays: Number(row.workDays) || 0,
        monthDays: dim,
        monthlySalary: monthlyWages,
        dailyRate,
        earned: c.earned,
        epfAmt: c.epfAmt,
        esicAmt: c.esicAmt,
        advBalance: advInfo.scheduledThisMonth,
        prevDues: advInfo.carryForward,
        advanceCut: c.advanceCut,
        dressDed: c.dressDed,
        insuranceDed: c.insuranceDed,
        regDed: c.regDed,
        otherDed: c.otherDed,
        extraChargesTotal: c.extraChargesTotal,
        netPayable: c.netPayable,
        paidStatus: row.paidStatus || 'Pending',
        paidMode: row.paidMode || ''
      });
    });
  });

  if (options.groupBySite) {
    list.sort((a, b) => {
      const sa = siteOrderMap.get(a.siteId) ?? 999;
      const sb = siteOrderMap.get(b.siteId) ?? 999;
      if (sa !== sb) return sa - sb;
      return String(a.name || '').localeCompare(String(b.name || ''));
    });
  }
  return list;
}

function setPaymentModalLayout(newLayout) {
  payPrintModalState.layout = newLayout;
  payPrintModalState.cols = getPresetPaymentCols(newLayout);
  if (newLayout === 'gst_bank') {
    payPrintModalState.scope = 'GST_ONLY';
  } else if (newLayout === 'signature_register') {
    payPrintModalState.scope = 'ALL';
  } else if (newLayout === 'combined_full') {
    if (payPrintModalState.scope === 'GST_ONLY') payPrintModalState.scope = 'ALL';
  }
  renderPaymentPDFModalContent();
}

function setPaymentModalScope(newScope) {
  payPrintModalState.scope = newScope || 'ALL';
  renderPaymentPDFModalContent();
}

function setPaymentModalOrientation(orient) {
  payPrintModalState.orientation = (orient === 'landscape') ? 'landscape' : 'portrait';
  renderPaymentPDFModalContent();
}

function togglePaymentModalColumn(colKey, checked) {
  if (!payPrintModalState.cols) payPrintModalState.cols = getPresetPaymentCols(payPrintModalState.layout);
  payPrintModalState.cols[colKey] = Boolean(checked);
  renderPaymentPDFModalContent();
}

function togglePaymentModalOption(key, checked) {
  payPrintModalState[key] = Boolean(checked);
  renderPaymentPDFModalContent();
}

function exportCurrentPaymentModalExcel() {
  exportPaymentSheetExcel(
    payPrintModalState.scope,
    payPrintModalState.month,
    lastPaymentModalMarks || false,
    false,
    { ...payPrintModalState, cols: { ...(payPrintModalState.cols || getPresetPaymentCols(payPrintModalState.layout)) } }
  );
}

function buildDynamicPaymentExcelColumns(cols) {
  const c = cols || getPresetPaymentCols('combined_full');
  const colDefs = [
    { key: 'sr',      header: 'Sr.',          width: 4.5, align: 'center', isNum: false },
    { key: 'name',    header: 'Guard Name',   width: 22,  align: 'left',   isNum: false },
    { key: 'rank',    header: 'Rank',         width: 6.5, align: 'center', isNum: false }
  ];
  if (c.bankDetails) {
    colDefs.push(
      { key: 'bankAc',   header: 'Bank Account No.', width: 18, align: 'center', isNum: false, isText: true },
      { key: 'bankIfsc', header: 'IFSC Code',        width: 13, align: 'center', isNum: false }
    );
  }
  colDefs.push({ key: 'monthly', header: 'Monthly Wages (₹)', width: 12, align: 'right', isNum: true, sumField: null });
  if (c.rate) colDefs.push({ key: 'rate', header: 'Rate (₹)', width: 9, align: 'right', isNum: true, sumField: null });
  colDefs.push(
    { key: 'days',   header: 'Days',       width: 8.5, align: 'center', isNum: false },
    { key: 'earned', header: 'Earned (₹)', width: 11,  align: 'right',  isNum: true, sumKey: 'earned' }
  );
  if (c.epf)       colDefs.push({ key: 'epf',       header: 'EPF (₹)',       width: 9.5, align: 'right', isNum: true, sumKey: 'epf' });
  if (c.esic)      colDefs.push({ key: 'esic',      header: 'ESIC (₹)',      width: 9.5, align: 'right', isNum: true, sumKey: 'esic' });
  if (c.advance)   colDefs.push({ key: 'advance',   header: 'Adv. Cut (₹)',  width: 10,  align: 'right', isNum: true, sumKey: 'advance', isRed: true });
  if (c.dress)     colDefs.push({ key: 'dress',     header: 'Dress (₹)',     width: 8.5, align: 'right', isNum: true, sumKey: 'dress' });
  if (c.insurance) colDefs.push({ key: 'insurance', header: 'Insurance (₹)', width: 9.5, align: 'right', isNum: true, sumKey: 'insurance' });
  if (c.reg)       colDefs.push({ key: 'reg',       header: 'Reg. Fee (₹)',  width: 9.5, align: 'right', isNum: true, sumKey: 'reg' });
  if (c.other)     colDefs.push({ key: 'other',     header: 'Other (₹)',     width: 9,   align: 'right', isNum: true, sumKey: 'other' });
  colDefs.push({ key: 'net', header: 'Net Payable (₹)', width: 12.5, align: 'right', isNum: true, sumKey: 'net', isNet: true });
  if (c.signature) colDefs.push({ key: 'signature', header: 'Guard Signature', width: 18, align: 'center', isNum: false });
  if (c.remark)    colDefs.push({ key: 'remark',    header: 'Remark',          width: 16, align: 'center', isNum: false });
  return colDefs;
}

async function exportPaymentSheetExcel(siteId, month, marksArg = false, legacySig = false, layoutOpts = null) {
  if (__ncssActiveExports.has('pay_excel')) { showToast('Export already running — please wait.', 'info'); return; }
  __ncssActiveExports.add('pay_excel');
  setTimeout(() => __ncssActiveExports.delete('pay_excel'), 3000);
  const m = normalizeMarks(marksArg, legacySig);
  if (!(await ncssEnsureExcelJS())) { showToast('ExcelJS failed to load. Check internet connection.', 'error'); return; }

  const layout = layoutOpts?.layout || (siteId === 'GST_ONLY' ? 'gst_bank' : 'combined_full');
  const scope = layoutOpts?.scope || siteId || 'ALL';
  const orientation = layoutOpts?.orientation === 'landscape' ? 'landscape' : 'portrait';
  const groupBySite = layoutOpts?.groupBySite !== false;
  const cols = layoutOpts?.cols ? { ...layoutOpts.cols } : getPresetPaymentCols(layout);

  const rows = gatherPaymentExportRows(scope, month, { groupBySite });
  const isSingleSite = (scope !== 'ALL' && scope !== 'GST_ONLY' && scope !== 'NON_GST_ONLY');
  const site = isSingleSite ? state.sites.find(s => s.id === scope) : null;
  const siteLabel = getPaymentScopeDisplayLabel(scope, month);
  const isGray = Boolean(m.grayscale);

  const colDefs = buildDynamicPaymentExcelColumns(cols);
  const totalCols = colDefs.length;

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(layout === 'gst_bank' ? 'GST Payment Sheet' : 'Salary Payment Sheet', {
    pageSetup: { paperSize: 9, orientation, fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: 0.25, right: 0.25, top: 0.3, bottom: 0.3, header: 0.15, footer: 0.15 } }
  });

  const titleBanner = `SALARY PAYMENT SHEET${!cols.advance ? ' (WITHOUT ADVANCE)' : ''} — ${siteLabel}  |  ${formatMonthLabel(month).toUpperCase()}`;
  ws.mergeCells(1, 1, 1, totalCols);
  ws.mergeCells(2, 1, 2, totalCols);
  ws.mergeCells(3, 1, 3, totalCols);
  ws.getRow(1).height = 24;
  ws.getRow(2).height = 16;
  ws.getRow(3).height = 20;

  ws.getCell('A1').value = 'NAVJAWAN COMMANDO SECURITY SERVICES PVT. LTD. (OPC)';
  ws.getCell('A1').font = { name: 'Calibri', size: 14, bold: true, color: { argb: isGray ? 'FF000000' : 'FFF5B82E' } };
  ws.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: isGray ? 'FFFFFFFF' : 'FF0B1120' } };
  ws.getCell('A1').alignment = { vertical: 'middle', horizontal: 'center' };

  ws.getCell('A2').value = 'CIN: U93000BR2014OPC022665  |  UNDER PSARA BIH/10/7(2)2005  |  DALMIANAGAR, ROHTAS (BIHAR)';
  ws.getCell('A2').font = { name: 'Calibri', size: 8.5, color: { argb: isGray ? 'FF334155' : 'FFE2E8F0' } };
  ws.getCell('A2').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: isGray ? 'FFFFFFFF' : 'FF0B1120' } };
  ws.getCell('A2').alignment = { vertical: 'middle', horizontal: 'center' };

  ws.getCell('A3').value = titleBanner;
  ws.getCell('A3').font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };
  ws.getCell('A3').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: isGray ? 'FFF1F5F9' : 'FFFEF3C7' } };
  ws.getCell('A3').alignment = { vertical: 'middle', horizontal: 'center' };

  try {
    const logoId = wb.addImage({ base64: NCSS_LOGO, extension: 'png' });
    ws.addImage(logoId, { tl: { col: 0.1, row: 0.1 }, ext: { width: 48, height: 42 } });
  } catch (e) {}
  if (site?.logo && (site.logo.startsWith('data:image/png') || site.logo.startsWith('data:image/jpeg'))) {
    try {
      const ext = site.logo.startsWith('data:image/jpeg') ? 'jpeg' : 'png';
      const sImg = wb.addImage({ base64: site.logo, extension: ext });
      ws.addImage(sImg, { tl: { col: totalCols - 1.5, row: 0.1 }, ext: { width: 72, height: 40 } });
    } catch (e) {}
  }

  const hRow = ws.getRow(4);
  hRow.height = 22;
  colDefs.forEach((cd, i) => {
    const c = hRow.getCell(i + 1);
    c.value = cd.header;
    c.font = { bold: true, size: 9, color: { argb: isGray ? 'FF0F172A' : 'FFFFFFFF' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: isGray ? 'FFE2E8F0' : 'FF1E293B' } };
    c.alignment = { vertical: 'middle', horizontal: cd.key === 'name' ? 'left' : 'center', wrapText: true };
    c.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'medium' }, right: { style: 'thin' } };
  });

  const totals = { earned: 0, epf: 0, esic: 0, advance: 0, dress: 0, insurance: 0, reg: 0, other: 0, net: 0 };

  rows.forEach((r, idx) => {
    const rowNet = computeDynamicPaymentRowNet(r, cols);
    totals.earned += r.earned;
    totals.epf += r.epfAmt;
    totals.esic += r.esicAmt;
    totals.advance += r.advanceCut;
    totals.dress += r.dressDed;
    totals.insurance += r.insuranceDed;
    totals.reg += r.regDed;
    totals.other += r.otherDed;
    totals.net += rowNet;

    const valMap = {
      sr: idx + 1,
      name: r.name,
      rank: r.rank,
      bankAc: r.bankAc ? String(r.bankAc) : '—',
      bankIfsc: r.bankIfsc || '—',
      monthly: r.monthlySalary,
      rate: r.dailyRate,
      days: `${r.workDays}/${r.monthDays}`,
      earned: r.earned,
      epf: r.epfAmt,
      esic: r.esicAmt,
      advance: r.advanceCut,
      dress: r.dressDed,
      insurance: r.insuranceDed,
      reg: r.regDed,
      other: r.otherDed,
      net: rowNet,
      signature: '',
      remark: ''
    };

    const row = ws.getRow(5 + idx);
    row.height = (cols.signature || cols.remark) ? 23 : 18;
    colDefs.forEach((cd, cIdx) => {
      const cell = row.getCell(cIdx + 1);
      cell.value = valMap[cd.key];
      cell.font = { size: cd.key === 'name' ? 11 : 9.5, bold: (cd.key === 'name' || cd.isNet || cd.key === 'earned') };
      cell.alignment = { vertical: 'middle', horizontal: cd.align };
      cell.border = { top: { style: 'thin', color: { argb: 'FFCBD5E1' } }, left: { style: 'thin', color: { argb: 'FFCBD5E1' } }, bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } }, right: { style: 'thin', color: { argb: 'FFCBD5E1' } } };
      if (cd.isText) cell.numFmt = '@';
      if (cd.isRed && r.advanceCut > 0) cell.font = { size: 9.5, bold: true, color: { argb: 'FFB91C1C' } };
      if (cd.isNet) cell.font = { size: 10, bold: true, color: { argb: 'FF047857' } };
    });
  });

  const sumRowNum = 5 + rows.length;
  const sumRow = ws.getRow(sumRowNum);
  sumRow.height = 22;
  const firstSumIdx = colDefs.findIndex(cd => cd.key === 'earned');
  if (firstSumIdx > 0) {
    ws.mergeCells(sumRowNum, 1, sumRowNum, firstSumIdx);
    sumRow.getCell(1).value = `TOTAL (${rows.length} STAFF)`;
    sumRow.getCell(1).alignment = { vertical: 'middle', horizontal: 'right' };
  }
  colDefs.forEach((cd, i) => {
    const cell = sumRow.getCell(i + 1);
    if (cd.sumKey) {
      cell.value = totals[cd.sumKey];
      cell.alignment = { vertical: 'middle', horizontal: 'right' };
    }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: isGray ? 'FFE2E8F0' : 'FFFEF3C7' } };
    cell.border = { top: { style: 'medium' }, left: { style: 'thin' }, bottom: { style: 'medium' }, right: { style: 'thin' } };
    cell.font = { bold: true, size: 9.5, color: cd.isNet ? { argb: 'FF047857' } : (cd.isRed ? { argb: 'FFB91C1C' } : { argb: 'FF0F172A' }) };
  });

  if (m.stamp) {
    try {
      const stId = wb.addImage({ base64: NCSS_STAMP, extension: 'png' });
      ws.addImage(stId, { tl: { col: Math.max(0, totalCols - 6.2), row: sumRowNum + 0.5 }, ext: { width: 76, height: 68 } });
    } catch (e) {}
  }
  if (m.accountant) {
    try {
      const acId = wb.addImage({ base64: NCSS_ACCOUNTANT_STAMP, extension: 'png' });
      ws.addImage(acId, { tl: { col: Math.max(0, totalCols - 4.1), row: sumRowNum + 0.5 }, ext: { width: 88, height: 58 } });
    } catch (e) {}
  }
  if (m.ceo) {
    try {
      const ceId = wb.addImage({ base64: NCSS_CEO_STAMP, extension: 'png' });
      ws.addImage(ceId, { tl: { col: Math.max(0, totalCols - 2.1), row: sumRowNum + 0.5 }, ext: { width: 110, height: 54 } });
    } catch (e) {}
  } else if (m.signature) {
    try {
      const sgId = wb.addImage({ base64: NCSS_SIGNATURE, extension: 'png' });
      ws.addImage(sgId, { tl: { col: Math.max(0, totalCols - 2.1), row: sumRowNum + 0.5 }, ext: { width: 102, height: 62 } });
    } catch (e) {}
  }

  colDefs.forEach((cd, i) => ws.getColumn(i + 1).width = cd.width);
  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const lTag = layout === 'gst_bank' ? 'GST_Sheet' : (layout === 'signature_register' ? 'Signature_Sheet' : 'Payment_Sheet');
  if (ncssDownloadBlobOnce(blob, `NCSS_${lTag}_${month}${(m.stamp || m.ceo || m.accountant) ? '_Stamped' : ''}.xlsx`)) {
    showToast(`Payment Sheet Excel downloaded (${orientation.toUpperCase()} • Selected Columns)!`, 'success');
  }
}

function openPaymentPDFModal(siteId, month, marksArg = false, legacySig = false, autoJpg = false, layoutOpts = null) {
  const m = normalizeMarks(marksArg, legacySig);
  lastPaymentModalMarks = m;

  const initLayout = layoutOpts?.layout || (siteId === 'GST_ONLY' ? 'gst_bank' : 'combined_full');
  const initCols = layoutOpts?.cols ? { ...layoutOpts.cols } : getPresetPaymentCols(initLayout);

  payPrintModalState = {
    layout: initLayout,
    scope: layoutOpts?.scope || siteId || 'ALL',
    month: month || paySelectedMonth,
    orientation: layoutOpts?.orientation || 'portrait',
    groupBySite: layoutOpts?.groupBySite !== false,
    cols: initCols
  };

  renderPaymentPDFModalContent();
  openModal('modal-payment-pdf');

  if (autoJpg) {
    setTimeout(() => {
      const el = document.querySelector('#payment-print-area > div') || document.getElementById('payment-print-area');
      const isLand = payPrintModalState.orientation === 'landscape';
      downloadElementAsJPG(el, getActivePaymentPrintFilename(), { expandWidth: true, minWidth: isLand ? 1140 : 800, grayscale: Boolean(m.grayscale) });
    }, 220);
  }
}

function renderPaymentPDFModalContent() {
  const st = payPrintModalState;
  if (!st.cols) st.cols = getPresetPaymentCols(st.layout);
  const cols = st.cols;
  const m = lastPaymentModalMarks || normalizeMarks(false, false);
  const isGray = Boolean(m.grayscale);
  const isPortrait = st.orientation !== 'landscape';
  const accSites = getAccessibleSites();
  const gstSitesCnt = accSites.filter(s => isSiteGstEligible(s, st.month)).length;
  const nonGstSitesCnt = accSites.length - gstSitesCnt;

  // 1. Render Live Presets + Scope + Orientation + Full Dynamic Column Checkboxes (no-print)
  const tb = document.getElementById('payment-pdf-toolbar');
  if (tb) {
    const colChecksHtml = PAY_PRINT_TOGGLE_DEFS.map(def => {
      const on = Boolean(cols[def.key]);
      return `
        <label class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border cursor-pointer text-[11px] font-bold transition select-none ${
          on
            ? 'bg-amber-100 border-amber-500 text-amber-950 shadow-xs'
            : 'bg-white border-slate-300 text-slate-500 hover:border-slate-400'
        }">
          <input type="checkbox" ${on ? 'checked' : ''} onchange="togglePaymentModalColumn('${def.key}', this.checked)" class="w-3.5 h-3.5 accent-amber-600 cursor-pointer" />
          <span>${def.label}</span>
        </label>`;
    }).join('');

    tb.innerHTML = `
      <div class="space-y-2.5">
        <!-- Row 1: Quick Presets + Sites Scope + Portrait/Landscape -->
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mr-0.5">Quick Preset:</span>
            <button type="button" onclick="setPaymentModalLayout('gst_bank')" class="px-2.5 py-1.5 rounded-xl text-xs font-extrabold border transition ${st.layout==='gst_bank' ? 'bg-amber-500 text-obsidian-950 border-amber-600 shadow' : 'bg-white text-slate-700 border-slate-300 hover:border-amber-400'}">
              1. GST Bank Sheet
            </button>
            <button type="button" onclick="setPaymentModalLayout('combined_full')" class="px-2.5 py-1.5 rounded-xl text-xs font-extrabold border transition ${st.layout==='combined_full' ? 'bg-blue-600 text-white border-blue-700 shadow' : 'bg-white text-slate-700 border-slate-300 hover:border-blue-400'}">
              2. Combined / Non-GST
            </button>
            <button type="button" onclick="setPaymentModalLayout('signature_register')" class="px-2.5 py-1.5 rounded-xl text-xs font-extrabold border transition ${st.layout==='signature_register' ? 'bg-purple-600 text-white border-purple-700 shadow' : 'bg-white text-slate-700 border-slate-300 hover:border-purple-400'}">
              3. All-Site Sign &amp; Remark
            </button>
          </div>

          <div class="flex flex-wrap items-center gap-2 text-xs">
            <div class="flex items-center gap-1.5">
              <span class="text-[10px] font-extrabold uppercase text-slate-500">Sites:</span>
              <select onchange="setPaymentModalScope(this.value)" class="px-2.5 py-1.5 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-900 focus:border-amber-500 focus:outline-none">
                <option value="ALL" ${st.scope==='ALL'?'selected':''}>All Sites — GST + Non-GST (${accSites.length})</option>
                <option value="GST_ONLY" ${st.scope==='GST_ONLY'?'selected':''}>All GST Sites Only (${gstSitesCnt})</option>
                <option value="NON_GST_ONLY" ${st.scope==='NON_GST_ONLY'?'selected':''}>Non-GST Sites Only (${nonGstSitesCnt})</option>
                ${accSites.map(s => `<option value="${s.id}" ${st.scope===s.id?'selected':''}>${escapeHtml(s.name)} (${isSiteGstEligible(s, st.month) ? 'GST' : 'Non-GST'})</option>`).join('')}
              </select>
            </div>

            <div class="inline-flex rounded-xl bg-white p-0.5 border border-slate-300 text-[11px] font-bold">
              <button type="button" onclick="setPaymentModalOrientation('portrait')" class="px-2.5 py-1 rounded-lg transition ${isPortrait ? 'bg-slate-900 text-gold-400' : 'text-slate-600'}">Portrait</button>
              <button type="button" onclick="setPaymentModalOrientation('landscape')" class="px-2.5 py-1 rounded-lg transition ${!isPortrait ? 'bg-slate-900 text-gold-400' : 'text-slate-600'}">Landscape</button>
            </div>
          </div>
        </div>

        <!-- Row 2: Dynamic Column Checkboxes (Works across GST, Non-GST, All Sites & Single Site!) -->
        <div class="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-200">
          <span class="text-[10px] font-extrabold uppercase tracking-wider text-slate-600 mr-1">Columns (Tick = Show):</span>
          ${colChecksHtml}
        </div>
      </div>`;
  }

  // 2. Gather Scoped Rows
  const rows = gatherPaymentExportRows(st.scope, st.month, { groupBySite: st.groupBySite });
  const isSingleSite = (st.scope !== 'ALL' && st.scope !== 'GST_ONLY' && st.scope !== 'NON_GST_ONLY');
  const site = isSingleSite ? state.sites.find(s => s.id === st.scope) : null;
  const scopeTitle = getPaymentScopeDisplayLabel(st.scope, st.month);

  const totals = { earned: 0, epf: 0, esic: 0, advance: 0, dress: 0, insurance: 0, reg: 0, other: 0, net: 0 };
  const rowCellPy = (st.layout === 'signature_register') ? 'py-1.5' : 'py-1';
  const sigBoxH = (st.layout === 'signature_register') ? 'h-8' : 'h-7';

  // 3. Build Single Unified Dynamic Table (ZERO Basic Pay, ZERO UAN, ZERO Site Name under Guard Name!)
  const thCls = isGray ? 'bg-slate-200 text-slate-950' : 'bg-slate-800 text-white';
  const preEarnedColsCount = 5 + (cols.bankDetails ? 1 : 0) + (cols.rate ? 1 : 0);
  const totalColCount = preEarnedColsCount + 2
    + (cols.epf ? 1 : 0) + (cols.esic ? 1 : 0) + (cols.advance ? 1 : 0)
    + (cols.dress ? 1 : 0) + (cols.insurance ? 1 : 0) + (cols.reg ? 1 : 0) + (cols.other ? 1 : 0)
    + (cols.signature ? 1 : 0) + (cols.remark ? 1 : 0);

  const theadHtml = `
    <thead class="${thCls} text-[8.5px]">
      <tr>
        <th class="border border-slate-700 px-1 py-1">Sr</th>
        <th class="border border-slate-700 px-1.5 py-1 text-left">Guard Name</th>
        <th class="border border-slate-700 px-1 py-1">Rank</th>
        ${cols.bankDetails ? `<th class="border border-slate-700 px-1 py-1 text-left">Bank A/C &amp; IFSC</th>` : ''}
        <th class="border border-slate-700 px-1 py-1 text-right">Monthly</th>
        ${cols.rate ? `<th class="border border-slate-700 px-1 py-1 text-right">Rate</th>` : ''}
        <th class="border border-slate-700 px-1 py-1">Days</th>
        <th class="border border-slate-700 px-1 py-1 text-right">Earned</th>
        ${cols.epf ? `<th class="border border-slate-700 px-1 py-1 text-right">EPF</th>` : ''}
        ${cols.esic ? `<th class="border border-slate-700 px-1 py-1 text-right">ESIC</th>` : ''}
        ${cols.advance ? `<th class="border border-slate-700 px-1 py-1 text-right">Adv.</th>` : ''}
        ${cols.dress ? `<th class="border border-slate-700 px-1 py-1 text-right">Dress</th>` : ''}
        ${cols.insurance ? `<th class="border border-slate-700 px-1 py-1 text-right">Ins.</th>` : ''}
        ${cols.reg ? `<th class="border border-slate-700 px-1 py-1 text-right">Reg.</th>` : ''}
        ${cols.other ? `<th class="border border-slate-700 px-1 py-1 text-right">Other</th>` : ''}
        <th class="border border-slate-700 px-1 py-1 text-right">Net Pay</th>
        ${cols.signature ? `<th class="border border-slate-700 px-1 py-1 text-center w-20">Signature</th>` : ''}
        ${cols.remark ? `<th class="border border-slate-700 px-1 py-1 text-center w-16">Remark</th>` : ''}
      </tr>
    </thead>`;

  const tbodyHtml = rows.length ? rows.map((r, i) => {
    const rowNet = computeDynamicPaymentRowNet(r, cols);
    totals.earned += r.earned;
    totals.epf += r.epfAmt;
    totals.esic += r.esicAmt;
    totals.advance += r.advanceCut;
    totals.dress += r.dressDed;
    totals.insurance += r.insuranceDed;
    totals.reg += r.regDed;
    totals.other += r.otherDed;
    totals.net += rowNet;

    return `
      <tr>
        <td class="border border-slate-400 px-1 ${rowCellPy} text-center text-[9px]">${i + 1}</td>
        <td class="border border-slate-400 px-1.5 ${rowCellPy} text-[11px] font-bold text-slate-950 leading-tight">${escapeHtml(r.name)}</td>
        <td class="border border-slate-400 px-1 ${rowCellPy} text-center text-[8.5px] font-bold">${escapeHtml(r.rank)}</td>
        ${cols.bankDetails ? `
          <td class="border border-slate-400 px-1 ${rowCellPy} text-[8px] font-mono leading-tight whitespace-nowrap">
            <div class="font-bold text-slate-900">${r.bankAc ? escapeHtml(r.bankAc) : '—'}</div>
            <div class="text-slate-600">${r.bankIfsc ? escapeHtml(r.bankIfsc) : '—'}</div>
          </td>` : ''}
        <td class="border border-slate-400 px-1 ${rowCellPy} text-right font-mono text-[8.5px] whitespace-nowrap">₹${r.monthlySalary.toLocaleString('en-IN')}</td>
        ${cols.rate ? `<td class="border border-slate-400 px-1 ${rowCellPy} text-right font-mono text-[8.5px] whitespace-nowrap">₹${r.dailyRate.toLocaleString('en-IN')}</td>` : ''}
        <td class="border border-slate-400 px-1 ${rowCellPy} text-center font-mono text-[8.5px] font-bold whitespace-nowrap">${r.workDays}/${r.monthDays}</td>
        <td class="border border-slate-400 px-1 ${rowCellPy} text-right font-mono text-[9px] font-bold whitespace-nowrap">₹${r.earned.toLocaleString('en-IN')}</td>
        ${cols.epf ? `<td class="border border-slate-400 px-1 ${rowCellPy} text-right font-mono text-[8.5px] whitespace-nowrap">${r.epfAmt ? '₹' + r.epfAmt.toLocaleString('en-IN') : '—'}</td>` : ''}
        ${cols.esic ? `<td class="border border-slate-400 px-1 ${rowCellPy} text-right font-mono text-[8.5px] whitespace-nowrap">${r.esicAmt ? '₹' + r.esicAmt.toLocaleString('en-IN') : '—'}</td>` : ''}
        ${cols.advance ? `<td class="border border-slate-400 px-1 ${rowCellPy} text-right font-mono text-[8.5px] font-bold text-red-700 whitespace-nowrap">${r.advanceCut ? '-₹' + r.advanceCut.toLocaleString('en-IN') : '—'}</td>` : ''}
        ${cols.dress ? `<td class="border border-slate-400 px-1 ${rowCellPy} text-right font-mono text-[8.5px] whitespace-nowrap">${r.dressDed ? '₹' + r.dressDed.toLocaleString('en-IN') : '—'}</td>` : ''}
        ${cols.insurance ? `<td class="border border-slate-400 px-1 ${rowCellPy} text-right font-mono text-[8.5px] whitespace-nowrap">${r.insuranceDed ? '₹' + r.insuranceDed.toLocaleString('en-IN') : '—'}</td>` : ''}
        ${cols.reg ? `<td class="border border-slate-400 px-1 ${rowCellPy} text-right font-mono text-[8.5px] whitespace-nowrap">${r.regDed ? '₹' + r.regDed.toLocaleString('en-IN') : '—'}</td>` : ''}
        ${cols.other ? `<td class="border border-slate-400 px-1 ${rowCellPy} text-right font-mono text-[8.5px] whitespace-nowrap">${r.otherDed ? '₹' + r.otherDed.toLocaleString('en-IN') : '—'}</td>` : ''}
        <td class="border border-slate-400 px-1 ${rowCellPy} text-right font-mono text-[9.5px] font-extrabold text-emerald-700 whitespace-nowrap">₹${rowNet.toLocaleString('en-IN')}</td>
        ${cols.signature ? `<td class="border border-slate-400 px-1 ${rowCellPy} ${sigBoxH}"></td>` : ''}
        ${cols.remark ? `<td class="border border-slate-400 px-1 ${rowCellPy} ${sigBoxH}"></td>` : ''}
      </tr>`;
  }).join('') : `<tr><td colspan="${totalColCount}" class="border border-slate-400 p-4 text-center text-xs text-slate-500">No guards found for ${scopeTitle} in ${formatMonthLabel(st.month)}.</td></tr>`;

  const tfootHtml = `
    <tfoot>
      <tr class="bg-amber-50 font-bold text-[9px]">
        <td colspan="${preEarnedColsCount}" class="border border-slate-700 px-1.5 py-1.5 text-right">TOTAL (${rows.length} STAFF)</td>
        <td class="border border-slate-700 px-1 py-1.5 text-right font-mono whitespace-nowrap">₹${totals.earned.toLocaleString('en-IN')}</td>
        ${cols.epf ? `<td class="border border-slate-700 px-1 py-1.5 text-right font-mono whitespace-nowrap">₹${totals.epf.toLocaleString('en-IN')}</td>` : ''}
        ${cols.esic ? `<td class="border border-slate-700 px-1 py-1.5 text-right font-mono whitespace-nowrap">₹${totals.esic.toLocaleString('en-IN')}</td>` : ''}
        ${cols.advance ? `<td class="border border-slate-700 px-1 py-1.5 text-right font-mono text-red-700 whitespace-nowrap">-₹${totals.advance.toLocaleString('en-IN')}</td>` : ''}
        ${cols.dress ? `<td class="border border-slate-700 px-1 py-1.5 text-right font-mono whitespace-nowrap">₹${totals.dress.toLocaleString('en-IN')}</td>` : ''}
        ${cols.insurance ? `<td class="border border-slate-700 px-1 py-1.5 text-right font-mono whitespace-nowrap">₹${totals.insurance.toLocaleString('en-IN')}</td>` : ''}
        ${cols.reg ? `<td class="border border-slate-700 px-1 py-1.5 text-right font-mono whitespace-nowrap">₹${totals.reg.toLocaleString('en-IN')}</td>` : ''}
        ${cols.other ? `<td class="border border-slate-700 px-1 py-1.5 text-right font-mono whitespace-nowrap">₹${totals.other.toLocaleString('en-IN')}</td>` : ''}
        <td class="border border-slate-700 px-1 py-1.5 text-right font-mono font-extrabold text-emerald-700 whitespace-nowrap">₹${totals.net.toLocaleString('en-IN')}</td>
        ${cols.signature ? `<td class="border border-slate-700 px-1 py-1.5"></td>` : ''}
        ${cols.remark ? `<td class="border border-slate-700 px-1 py-1.5"></td>` : ''}
      </tr>
    </tfoot>`;

  const sheetSubtitle = `SALARY PAYMENT SHEET${!cols.advance ? ' (NO ADVANCE)' : ''}: ${scopeTitle}`;

  document.getElementById('payment-print-area').innerHTML = `
    <div class="${isPortrait ? 'max-w-[794px]' : 'max-w-[1120px]'} mx-auto border-2 border-slate-900 rounded-lg overflow-hidden bg-white text-slate-900 ${isGray ? 'ncss-grayscale-mode' : ''}">
      <div class="${isGray ? 'bg-white text-slate-950 border-b-2 border-slate-900' : 'bg-[#0B1120] text-white border-b-2 border-[#D4AF37]'} px-3 py-2 flex items-center justify-between gap-2.5">
        <div class="flex items-center gap-2.5 min-w-0">
          <img src="${NCSS_LOGO}" alt="NCSS" class="w-11 h-11 bg-white rounded-full p-0.5 object-contain shrink-0 ${isGray ? 'border border-slate-400 grayscale' : ''}" />
          <div class="min-w-0">
            <h2 class="font-display text-lg font-bold uppercase ${isGray ? 'text-slate-950' : 'text-[#F5B82E]'} leading-tight">NAVJAWAN COMMANDO SECURITY SERVICES PVT. LTD.</h2>
            <p class="text-[9px] ${isGray ? 'text-slate-700 font-semibold' : 'text-slate-200'} leading-tight">KALIKA MARKET, RATTUBIGHA CHOWK, DALMIANAGAR, ROHTAS (BIHAR) - 821305</p>
            <p class="text-[8.5px] font-mono ${isGray ? 'text-slate-600 font-semibold' : 'text-slate-300'} leading-tight">CIN: U93000BR2014OPC022665 &bull; PSARA BIH/10/7(2)2005</p>
          </div>
        </div>
        ${site?.logo ? `<div class="bg-white p-1 rounded shrink-0 ${isGray ? 'border border-slate-300' : ''}"><img src="${site.logo}" alt="${escapeHtml(site.name)}" class="h-9 w-auto object-contain ${isGray ? 'grayscale' : ''}" /></div>` : ''}
      </div>
      <div class="${isGray ? 'bg-slate-100 text-slate-950' : 'bg-amber-100'} border-b border-slate-900 px-3 py-1 flex flex-wrap items-center justify-between gap-2 text-[10.5px] font-bold">
        <div>${escapeHtml(sheetSubtitle)}</div>
        <div>MONTH: ${formatMonthLabel(st.month).toUpperCase()} &bull; STAFF: ${rows.length}</div>
      </div>
      <div class="p-1.5 overflow-x-auto">
        <table class="w-full border-collapse">
          ${theadHtml}
          <tbody>${tbodyHtml}</tbody>
          ${tfootHtml}
        </table>
      </div>
      <div class="px-3 py-2.5 flex items-end justify-between gap-3 border-t border-slate-300 text-[10px]">
        <div class="min-w-0">
          <div class="font-bold text-slate-700">Total Net Disbursement in Words:</div>
          <div class="italic font-semibold text-slate-800">Rupees ${numberToIndianWords(Math.max(0, totals.net))}</div>
        </div>
        <div class="flex flex-wrap items-end gap-3 shrink-0">
          ${m.stamp ? `<img src="${NCSS_STAMP}" alt="N.C.S.S. Official Stamp" class="w-16 h-16 object-contain opacity-95 -rotate-3" />` : ''}
          ${(m.accountant || m.blankAccountant) ? `
            <div class="text-center min-w-[100px]">
              <div class="h-11 flex items-end justify-center mb-0.5">
                ${m.accountant ? `<img src="${NCSS_ACCOUNTANT_STAMP}" alt="Accountant Stamp" class="h-11 w-auto object-contain mx-auto" />` : ''}
              </div>
              <div class="text-[9px] font-bold text-slate-900 border-t border-slate-800 pt-0.5 uppercase">ACCOUNTANT</div>
            </div>` : ''}
          ${(m.ceo || m.blankCeo) ? `
            <div class="text-center min-w-[125px]">
              <div class="h-11 flex items-end justify-center mb-0.5">
                ${m.ceo ? `<img src="${NCSS_CEO_STAMP}" alt="CEO Stamp" class="h-11 w-auto object-contain mx-auto" />` : ''}
              </div>
              <div class="text-[9px] font-bold text-slate-900 border-t border-slate-800 pt-0.5 uppercase">CHIEF EXECUTIVE OFFICER</div>
            </div>` : ''}
          ${(m.signature || m.blankSignature || (!m.ceo && !m.blankCeo)) ? `
            <div class="text-center min-w-[125px]">
              <div class="h-11 flex items-end justify-center mb-0.5">
                ${m.signature ? `<img src="${NCSS_SIGNATURE}" alt="Authorized Signatory" class="h-11 w-auto object-contain mx-auto" />` : ''}
              </div>
              <div class="text-[9px] font-bold text-slate-900 border-t border-slate-800 pt-0.5 uppercase">AUTHORISED SIGNATORY</div>
            </div>` : ''}
        </div>
      </div>
    </div>`;

  safeIcons();
}

function printPaymentPDF() {
  const el = document.querySelector('#payment-print-area > div') || document.getElementById('payment-print-area');
  const orient = (payPrintModalState && payPrintModalState.orientation === 'landscape') ? 'landscape' : 'portrait';
  ncssPrintElementOnce(el, {
    orientation: orient,
    margin: '4mm',
    grayscale: Boolean(lastPaymentModalMarks?.grayscale),
    docTitle: getActivePaymentPrintFilename()
  });
}
