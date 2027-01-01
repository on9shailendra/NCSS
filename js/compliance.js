// =========================================================================
// MODULE: MONTHLY EPF ECR 2.0 GENERATOR (EXACT 11 EPFO FIELDS + 53%-85% CATEGORY % + LOCK & SYNC TO PAYMENT SHEET)
// Pulls Earned Gross + NCP Days from Payment Sheet, applies S/G / S/S / Company % (53%-85%),
// and reflects finalized EPF cut back to that month's Payment Sheet when Locked!
// =========================================================================
let ecrAddEpfManual = false;
const DEFAULT_ECR_PCT = { sg: 65, ss: 57, company: 65 };

function sanitizeEcrName(name) {
  return String(name || '')
    .replace(/[#~|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toUpperCase();
}

function sanitizeEcrUan(uan) {
  return String(uan || '').replace(/\D/g, '').slice(0, 12);
}

function getEcrPctConfig(sheet) {
  if (!sheet) return { ...DEFAULT_ECR_PCT };
  if (!sheet.epfPctConfig || typeof sheet.epfPctConfig !== 'object') {
    sheet.epfPctConfig = { ...DEFAULT_ECR_PCT };
  }
  const clampPct = (v, fb) => {
    const n = Math.round(Number(v));
    if (isNaN(n) || n < 53 || n > 85) return fb;
    return n;
  };
  sheet.epfPctConfig.sg = clampPct(sheet.epfPctConfig.sg, DEFAULT_ECR_PCT.sg);
  sheet.epfPctConfig.ss = clampPct(sheet.epfPctConfig.ss, DEFAULT_ECR_PCT.ss);
  sheet.epfPctConfig.company = clampPct(sheet.epfPctConfig.company, DEFAULT_ECR_PCT.company);
  return sheet.epfPctConfig;
}

function getEcrRowCategory(row) {
  if (!row) return 'sg';
  if (row.source === 'company' || String(row.rank || '').toUpperCase() === 'OFFICE') return 'company';
  if (String(row.rank || '').toUpperCase() === 'S/S') return 'ss';
  return 'sg';
}

function computeEpfWagesFromGrossPct(grossWages, pct, applyCap15k = true) {
  const gw = Math.max(0, Math.round(Number(grossWages) || 0));
  const p = Math.min(85, Math.max(53, Math.round(Number(pct) || 65)));
  let ew = Math.round(gw * p / 100);
  if (applyCap15k) ew = Math.min(15000, ew);
  return Math.min(gw, ew);
}

function calcEcrRowContributions(row, monthDays, applyCap15k = true) {
  const mDays = Math.max(1, Math.min(31, Math.round(Number(monthDays) || 30)));
  const ncpDays = Math.max(0, Math.min(mDays, Math.round(Number(row.ncpDays) || 0)));
  const grossWages = Math.max(0, Math.round(Number(row.grossWages) || 0));
  const epfWages = Math.max(0, Math.round(Number(row.epfWages) || 0));
  const epsExempt = Boolean(row.epsExempt);

  const epsWages = row.epsWagesManual
    ? Math.max(0, Math.round(Number(row.epsWages) || 0))
    : (epsExempt ? 0 : Math.min(15000, epfWages));

  const edliWages = row.edliWagesManual
    ? Math.max(0, Math.round(Number(row.edliWages) || 0))
    : Math.min(15000, epfWages);

  const epfContri = row.epfContriManual
    ? Math.max(0, Math.round(Number(row.epfContri) || 0))
    : Math.round(epfWages * 0.12);

  const epsContri = row.epsContriManual
    ? Math.max(0, Math.round(Number(row.epsContri) || 0))
    : (epsExempt ? 0 : Math.round(epsWages * 8.33 / 100));

  const erTotal12 = Math.round(epfWages * 0.12);
  const epfEpsDiff = row.diffContriManual
    ? Math.max(0, Math.round(Number(row.epfEpsDiff) || 0))
    : Math.max(0, erTotal12 - epsContri);

  const refund = Math.max(0, Math.round(Number(row.refund) || 0));

  return {
    ncpDays, grossWages, epfWages, epsWages, edliWages,
    epfContri, epsContri, epfEpsDiff, refund, epsExempt
  };
}

function validateEcrRow(row, monthDays) {
  const issues = [];
  const uan = sanitizeEcrUan(row.uan);
  const name = sanitizeEcrName(row.name);
  const c = calcEcrRowContributions(row, monthDays);
  if (uan.length !== 12) issues.push('UAN must be 12 digits');
  if (!name) issues.push('Member Name missing');
  if (c.grossWages < c.epfWages) issues.push('Gross Wages < EPF Wages');
  if (c.epsWages > 15000) issues.push('EPS Wages > ₹15,000 cap');
  if (c.edliWages > 15000) issues.push('EDLI Wages > ₹15,000 cap');
  if (c.ncpDays > monthDays) issues.push('NCP Days > Month Days');
  const expected12 = Math.round(c.epfWages * 0.12);
  if (c.epfContri > 0 && Math.abs(c.epfContri - expected12) > 2) {
    issues.push(`EPF 12% (${c.epfContri}) ≠ 12% of EPF Wages (${expected12})`);
  }
  if ((c.epsContri + c.epfEpsDiff) > 0 && Math.abs((c.epsContri + c.epfEpsDiff) - expected12) > 2) {
    issues.push(`EPS + Diff (${c.epsContri + c.epfEpsDiff}) ≠ 12% (${expected12})`);
  }
  return issues;
}

// Compute ECR Gross Wages & NCP Days using ECR Month Days (e.g., 26 days) vs Payment Sheet (30/31 days):
// - If worked days >= ECR Month Days (e.g., 26, 27, 28, 29, 30, 31 on 26-day ECR): NCP = 0 and Gross = Full Monthly Salary (Max Gross, e.g., ₹15,000)
// - If worked days < ECR Month Days (e.g., 20 days on 26-day ECR): NCP = mDays - workedDays and Gross = Earned Money from Payment Sheet
function resolveEcrGrossFromDuty(rawWorkDays, ecrMonthDays, fullMonthlySalary, earnedGross) {
  const mDays = Math.max(1, Math.round(Number(ecrMonthDays) || 26));
  const wd = Math.max(0, Number(rawWorkDays) || 0);
  const fullGross = Math.max(0, Math.round(Number(fullMonthlySalary) || 0));
  const earned = Math.max(0, Math.round(Number(earnedGross) || 0));
  if (wd >= mDays) {
    return {
      ncpDays: 0,
      grossWages: fullGross > 0 ? fullGross : earned,
      grossMode: fullGross > 0 ? 'full' : 'earned'
    };
  }
  return {
    ncpDays: Math.max(0, mDays - Math.round(wd)),
    grossWages: earned,
    grossMode: 'earned'
  };
}

let ecrFilterRegion = 'ALL';
let esicFilterRegion = 'ALL';

// Gather all EPF-cut employees across ALL sites & ALL operational regions (Dehri + Patna + All Branches) into ONE unified monthly file
function gatherMonthlyEpfStaffFromPayroll(month, applyCap15k = true, pctCfg = DEFAULT_ECR_PCT, overrideMonthDays = null) {
  if (typeof consolidateMultiSitePaymentSheetsForMonth === 'function') {
    consolidateMultiSitePaymentSheetsForMonth(month, { forceSyncAttendance: false, createMissingSheets: true, saveIfChanged: false });
  }
  const mDays = Math.max(1, Number(overrideMonthDays) || 26);
  const byPk = new Map();
  const disabledOnPayrollPks = new Set();

  (state.sites || []).forEach(site => {
    let ps = (state.paymentSheets || []).find(x => x.siteId === site.id && x.month === month);
    if (!ps) {
      const hasAtt = (state.sheets || []).some(sh => sh.siteId === site.id && sh.month === month && (sh.guards || []).length > 0);
      if (hasAtt) {
        ps = getOrCreatePaymentSheet(site.id, month, true);
      }
    }
    if (!ps) return;
    const psDays = Math.max(1, Number(ps.monthDays) || daysInMonth(month));

    (ps.rows || []).forEach(pRow => {
      const calc = computePaymentRowAmounts(pRow, psDays);
      if (!calc.epfOn && calc.epfAmt <= 0) {
        disabledOnPayrollPks.add(pRow.pk);
        return;
      }
      const p = getPersonnelByPK(pRow.pk) || { pk: pRow.pk, name: 'Unknown Staff', code: '', uan: '', rank: 'S/G' };
      const wd = Math.max(0, Number(pRow.workDays) || 0);
      const earnedGross = Math.max(0, Math.round(calc.earned));
      const rowMonthlySal = Math.max(0, Math.round(Number(calc.effectiveMonthlySalary) || Number(pRow.monthlySalary) || Number(p.monthlySalary) || 0));

      const bd = (typeof getPaymentRowSiteBreakdown === 'function')
        ? getPaymentRowSiteBreakdown(pRow, site.id, month)
        : { breakdown: [{ siteId: site.id, siteName: site.name, days: wd }] };
      const rowSiteNames = Array.from(new Set((bd.breakdown || []).map(b => b.siteName || site.name).filter(Boolean)));
      const rowRegions = Array.from(new Set((bd.breakdown || []).map(b => getSiteRegion(b.siteId || site.id)).filter(Boolean)));
      if (!rowSiteNames.length) rowSiteNames.push(site.name);
      if (!rowRegions.length) rowRegions.push(getSiteRegion(site));

      if (!byPk.has(pRow.pk)) {
        byPk.set(pRow.pk, {
          pk: pRow.pk,
          code: p.code || '',
          uan: sanitizeEcrUan(p.uan || ''),
          name: sanitizeEcrName(p.name || 'UNKNOWN STAFF'),
          dept: rowSiteNames.join(' + '),
          region: rowRegions.join(' + '),
          regions: [...rowRegions],
          rank: p.rank || 'S/G',
          source: 'payroll',
          rawWorkDays: wd,
          fullMonthlySalary: rowMonthlySal,
          earnedGross: earnedGross,
          sites: [...rowSiteNames]
        });
      } else {
        const agg = byPk.get(pRow.pk);
        agg.rawWorkDays += wd;
        agg.earnedGross += earnedGross;
        agg.fullMonthlySalary = Math.max(agg.fullMonthlySalary, rowMonthlySal);
        rowSiteNames.forEach(sn => {
          if (!agg.sites.includes(sn)) agg.sites.push(sn);
        });
        rowRegions.forEach(rg => {
          if (!agg.regions.includes(rg)) agg.regions.push(rg);
        });
        agg.dept = agg.sites.join(' + ');
        agg.region = agg.regions.join(' + ');
      }
    });
  });

  // Also catch any EPF-enabled guard freshly added to ANY branch's Attendance sheet (e.g. Patna) before Sync Attendance was clicked
  (state.sheets || []).forEach(sh => {
    if (sh.month !== month) return;
    const site = (state.sites || []).find(s => s.id === sh.siteId);
    if (!site) return;
    const dim = Math.max(1, getSiteAttendanceSlots(site, month).totalDays || daysInMonth(month));
    (sh.guards || []).map(resolveGuard).forEach(g => {
      if (byPk.has(g.pk) || disabledOnPayrollPks.has(g.pk)) return;
      const p = getPersonnelByPK(g.pk);
      if (!p || !p.epfEnabled) return;
      const attInfo = (typeof getGuardMonthlySiteDuties === 'function')
        ? getGuardMonthlySiteDuties(g.pk, month)
        : { totalDuties: computeGuardRow(g).totalDuties, breakdown: [{ siteId: site.id, siteName: site.name, days: computeGuardRow(g).totalDuties }] };
      const sal = Math.max(0, Math.round(Number(p.monthlySalary) || 0));
      const earned = Math.round((attInfo.totalDuties / dim) * sal);
      const sNames = Array.from(new Set(attInfo.breakdown.map(b => b.siteName || site.name)));
      const rNames = Array.from(new Set(attInfo.breakdown.map(b => getSiteRegion(b.siteId || site.id))));
      byPk.set(g.pk, {
        pk: g.pk,
        code: p.code || '',
        uan: sanitizeEcrUan(p.uan || ''),
        name: sanitizeEcrName(p.name || 'UNKNOWN STAFF'),
        dept: sNames.join(' + ') || site.name,
        region: rNames.join(' + ') || getSiteRegion(site),
        regions: rNames.length ? rNames : [getSiteRegion(site)],
        rank: p.rank || 'S/G',
        source: 'payroll',
        rawWorkDays: attInfo.totalDuties,
        fullMonthlySalary: sal,
        earnedGross: earned,
        sites: sNames.length ? sNames : [site.name]
      });
    });
  });

  const rows = [];
  byPk.forEach(item => {
    disabledOnPayrollPks.delete(item.pk);
    const resolved = resolveEcrGrossFromDuty(item.rawWorkDays, mDays, item.fullMonthlySalary, item.earnedGross);
    const grossWages = resolved.grossWages;
    const ncpDays = resolved.ncpDays;
    const cat = (String(item.rank || '').toUpperCase() === 'S/S') ? 'ss' : 'sg';
    const pct = pctCfg[cat] || DEFAULT_ECR_PCT[cat];
    const epfWages = computeEpfWagesFromGrossPct(grossWages, pct, applyCap15k);

    const epsWages = Math.min(15000, epfWages);
    const edliWages = Math.min(15000, epfWages);
    const epfContri = Math.round(epfWages * 0.12);
    const epsContri = Math.round(epsWages * 8.33 / 100);
    const epfEpsDiff = Math.max(0, epfContri - epsContri);

    rows.push({
      rowId: `ecr-${item.pk}`,
      pk: item.pk,
      code: item.code,
      uan: item.uan,
      name: item.name,
      dept: item.dept,
      region: item.region || DEFAULT_OPERATIONAL_REGION,
      rank: item.rank,
      source: 'payroll',
      rawWorkDays: Math.round(item.rawWorkDays * 10) / 10,
      fullMonthlySalary: item.fullMonthlySalary,
      earnedGross: item.earnedGross,
      grossMode: resolved.grossMode,
      ncpDays,
      grossWages,
      epfWages,
      epsWages,
      epsWagesManual: false,
      edliWages,
      edliWagesManual: false,
      epfContri,
      epfContriManual: false,
      epsContri,
      epsContriManual: false,
      epfEpsDiff,
      diffContriManual: false,
      refund: 0,
      epsExempt: false,
      userEdited: false
    });
  });

  rows._disabledOnPayrollPks = disabledOnPayrollPks;
  return rows;
}

function buildEcrRowFromOfficeStaff(emp, mDays, applyCap15k = true, pctCfg = DEFAULT_ECR_PCT) {
  const ncpDays = Math.max(0, Math.min(mDays, Math.round(Number(emp.ncpDays ?? 0))));
  const grossWages = Math.max(0, Math.round(Number(emp.grossWages ?? emp.minWages ?? 15000)));
  const companyPct = pctCfg.company || DEFAULT_ECR_PCT.company;
  let epfWages = (emp.epfWages !== undefined && emp.epfWages !== null && emp.epfWages !== '')
    ? Math.min(grossWages, Math.max(0, Math.round(Number(emp.epfWages))))
    : computeEpfWagesFromGrossPct(grossWages, companyPct, applyCap15k);
  if (applyCap15k) epfWages = Math.min(15000, epfWages);
  const epsExempt = Boolean(emp.epsExempt);
  const epsWages = epsExempt ? 0 : Math.min(15000, epfWages);
  const edliWages = Math.min(15000, epfWages);
  const epfContri = Math.round(epfWages * 0.12);
  const epsContri = epsExempt ? 0 : Math.round(epsWages * 8.33 / 100);
  const epfEpsDiff = Math.max(0, epfContri - epsContri);

  return {
    rowId: `ecr-off-${emp.id}`,
    officeId: emp.id,
    pk: '',
    code: 'OFFICE',
    uan: sanitizeEcrUan(emp.uan || ''),
    name: sanitizeEcrName(emp.name || ''),
    dept: emp.dept || 'Head Office',
    rank: 'OFFICE',
    source: 'company',
    ncpDays,
    grossWages,
    epfWages,
    epsWages,
    epsWagesManual: false,
    edliWages,
    edliWagesManual: false,
    epfContri,
    epfContriManual: false,
    epsContri,
    epsContriManual: false,
    epfEpsDiff,
    diffContriManual: false,
    refund: Math.max(0, Math.round(Number(emp.refund) || 0)),
    epsExempt,
    userEdited: false
  };
}

function getOrCreateEcrSheet(month, autoSyncIfNew = true) {
  ensureStateCollections(state);
  let sheet = state.ecrSheets.find(s => s.month === month);
  if (!sheet) {
    const mDays = 26;
    const applyCap15k = true;
    const pctCfg = { ...DEFAULT_ECR_PCT };
    const payrollRows = autoSyncIfNew ? gatherMonthlyEpfStaffFromPayroll(month, applyCap15k, pctCfg, mDays) : [];
    const officeRows = (state.ecrOfficeStaff || [])
      .filter(emp => emp.autoInclude !== false)
      .map(emp => buildEcrRowFromOfficeStaff(emp, mDays, applyCap15k, pctCfg));

    sheet = {
      id: `ecr-${month}`,
      month,
      monthDays: mDays,
      applyCap15k,
      epfPctConfig: pctCfg,
      locked: false,
      lockedBy: null,
      lockedAt: '',
      lastSyncedAt: formatChangeTimestamp(new Date()),
      lastSavedAt: '',
      rows: [...payrollRows, ...officeRows]
    };
    state.ecrSheets.push(sheet);
  } else {
    getEcrPctConfig(sheet);
  }
  return sheet;
}

// Core auto-refresh helper: pulls latest duties, earned salary & full monthly salary from Payment Sheet
// ALWAYS updates payroll wages & NCP days (never blocked by prior edits), while preserving UAN, 58+ flag & Refund.
function autoRefreshEcrFromPayroll(month, options = {}) {
  ensureStateCollections(state);
  const { onlyIfSheetExists = true } = options;
  let sheet = state.ecrSheets.find(s => s.month === month);
  if (!sheet) {
    if (onlyIfSheetExists) return { skipped: true, reason: 'no-sheet', added: 0, updated: 0, removed: 0 };
    sheet = getOrCreateEcrSheet(month, false);
  }
  if (sheet.locked) return { skipped: true, reason: 'locked', added: 0, updated: 0, removed: 0 };

  const mDays = Math.max(1, Number(sheet.monthDays) || 26);
  const cap15k = sheet.applyCap15k !== false;
  const pctCfg = getEcrPctConfig(sheet);
  const freshPayroll = gatherMonthlyEpfStaffFromPayroll(month, cap15k, pctCfg, mDays);
  const disabledPks = freshPayroll._disabledOnPayrollPks || new Set();
  let added = 0, updated = 0, removed = 0;

  // Remove payroll rows whose EPF was explicitly turned OFF on Payment Sheet
  const beforeLen = (sheet.rows || []).length;
  sheet.rows = (sheet.rows || []).filter(r => {
    if (r.source === 'payroll' && r.pk && disabledPks.has(r.pk)) return false;
    return true;
  });
  removed = beforeLen - sheet.rows.length;

  freshPayroll.forEach(freshRow => {
    const existing = sheet.rows.find(r => (r.pk && r.pk === freshRow.pk) || r.rowId === freshRow.rowId);
    if (!existing) {
      sheet.rows.push(freshRow);
      added++;
    } else {
      const keepUan = freshRow.uan || existing.uan || '';
      const keepEpsExempt = Boolean(existing.epsExempt);
      const keepRefund = Math.max(0, Math.round(Number(existing.refund) || 0));

      existing.name = freshRow.name || existing.name;
      existing.code = freshRow.code || existing.code;
      existing.uan = keepUan;
      existing.dept = freshRow.dept;
      existing.region = freshRow.region || DEFAULT_OPERATIONAL_REGION;
      existing.rank = freshRow.rank;
      existing.rawWorkDays = freshRow.rawWorkDays;
      existing.fullMonthlySalary = freshRow.fullMonthlySalary;
      existing.earnedGross = freshRow.earnedGross;
      existing.grossMode = freshRow.grossMode;
      existing.ncpDays = freshRow.ncpDays;
      existing.grossWages = freshRow.grossWages;
      existing.epfWages = freshRow.epfWages;
      existing.epsExempt = keepEpsExempt;
      existing.refund = keepRefund;
      existing.epsWagesManual = false;
      existing.edliWagesManual = false;
      existing.epfContriManual = false;
      existing.epsContriManual = false;
      existing.diffContriManual = false;

      const c = calcEcrRowContributions(existing, mDays, cap15k);
      existing.epsWages = c.epsWages;
      existing.edliWages = c.edliWages;
      existing.epfContri = c.epfContri;
      existing.epsContri = c.epsContri;
      existing.epfEpsDiff = c.epfEpsDiff;
      updated++;
    }
  });

  (state.ecrOfficeStaff || []).filter(emp => emp.autoInclude !== false).forEach(emp => {
    const exists = sheet.rows.some(r => r.officeId === emp.id || (emp.uan && sanitizeEcrUan(r.uan) === sanitizeEcrUan(emp.uan)));
    if (!exists) {
      sheet.rows.push(buildEcrRowFromOfficeStaff(emp, mDays, cap15k, pctCfg));
      added++;
    }
  });

  sheet.lastSyncedAt = formatChangeTimestamp(new Date());
  return { skipped: false, added, updated, removed };
}

function syncEcrFromMonthlyPayroll(month = ecrSelectedMonth, showNotice = true) {
  const sheet = getOrCreateEcrSheet(month, false);
  if (sheet.locked) { showToast('This EPF ECR sheet is locked. Unlock as Admin to refresh.', 'error'); return; }
  const hadDirty = ecrDirtyCount > 0;
  if (hadDirty) ensureDirtySnapshot('ecr');
  const res = autoRefreshEcrFromPayroll(month, { onlyIfSheetExists: false });
  if (hadDirty) {
    ecrDirtyCount++;
  } else {
    sheet.lastSavedAt = formatChangeTimestamp(new Date());
    saveState();
  }
  renderMain();
  if (showNotice) {
    showToast(
      `Refreshed ${formatMonthLabel(month)} EPF ECR (${sheet.monthDays}d rule): ${res.updated} updated, ${res.added} added${res.removed ? `, ${res.removed} removed` : ''}.`,
      'success'
    );
  }
}

function updateEcrCategoryPct(category, rawVal) {
  const sheet = getOrCreateEcrSheet(ecrSelectedMonth, true);
  if (sheet.locked) { showToast('ECR is locked! Unlock as Admin first.', 'error'); return; }
  ensureDirtySnapshot('ecr');
  const pctCfg = getEcrPctConfig(sheet);
  const pct = Math.min(85, Math.max(53, Math.round(Number(rawVal) || 65)));
  pctCfg[category] = pct;

  const mDays = Math.max(1, Number(sheet.monthDays) || daysInMonth(sheet.month));
  const cap15k = sheet.applyCap15k !== false;
  let count = 0;

  sheet.rows.forEach(r => {
    if (getEcrRowCategory(r) !== category) return;
    const newEpf = computeEpfWagesFromGrossPct(r.grossWages, pct, cap15k);
    r.epfWages = newEpf;
    r.epsWagesManual = false;
    r.edliWagesManual = false;
    r.epfContriManual = false;
    r.epsContriManual = false;
    r.diffContriManual = false;
    const c = calcEcrRowContributions(r, mDays, cap15k);
    r.epsWages = c.epsWages;
    r.edliWages = c.edliWages;
    r.epfContri = c.epfContri;
    r.epsContri = c.epsContri;
    r.epfEpsDiff = c.epfEpsDiff;
    count++;
  });

  ecrDirtyCount++;
  renderMain();
  const catNames = { sg: 'Guard (S/G)', ss: 'Supervisor (S/S)', company: 'Company Employee' };
  showToast(`${catNames[category] || category} EPF Wages set to ${pct}% of Gross (${count} staff updated).`, 'success');
}

function changeEcrMonth(newMonth) {
  if (!newMonth || newMonth === ecrSelectedMonth) return;
  guardUnsavedChanges(`switch ECR to ${formatMonthLabel(newMonth)}`, () => {
    ecrSelectedMonth = newMonth;
    renderMain();
  });
}

function shiftEcrMonth(delta) {
  changeEcrMonth(shiftMonth(ecrSelectedMonth, delta));
}

function toggleEcrCap15k(checked) {
  const sheet = getOrCreateEcrSheet(ecrSelectedMonth, true);
  if (sheet.locked) { showToast('ECR is locked! Unlock as Admin first.', 'error'); return; }
  ensureDirtySnapshot('ecr');
  sheet.applyCap15k = Boolean(checked);
  const mDays = Math.max(1, Number(sheet.monthDays) || daysInMonth(ecrSelectedMonth));
  sheet.rows.forEach(r => {
    if (sheet.applyCap15k && Number(r.epfWages) > 15000) {
      r.epfWages = 15000;
      r.epsWagesManual = false;
      r.edliWagesManual = false;
      r.epfContriManual = false;
      r.epsContriManual = false;
      r.diffContriManual = false;
      const c = calcEcrRowContributions(r, mDays, true);
      r.epsWages = c.epsWages;
      r.edliWages = c.edliWages;
      r.epfContri = c.epfContri;
      r.epsContri = c.epsContri;
      r.epfEpsDiff = c.epfEpsDiff;
    }
  });
  ecrDirtyCount++;
  renderMain();
}

function updateEcrMonthDays(val) {
  const sheet = getOrCreateEcrSheet(ecrSelectedMonth, true);
  if (sheet.locked) { showToast('ECR is locked! Unlock as Admin first.', 'error'); return; }
  ensureDirtySnapshot('ecr');
  sheet.monthDays = Math.max(24, Math.min(31, parseInt(val, 10) || 26));
  const res = autoRefreshEcrFromPayroll(ecrSelectedMonth, { onlyIfSheetExists: true });
  sheet.rows.forEach(r => {
    if (Number(r.ncpDays) > sheet.monthDays) r.ncpDays = sheet.monthDays;
  });
  ecrDirtyCount++;
  renderMain();
  showToast(`EPF Month Days set to ${sheet.monthDays}d (${res.updated} site staff recalculated: ≥${sheet.monthDays}d = Full Gross, <${sheet.monthDays}d = Earned).`, 'info');
}

// Precision per-cell editor: Gross Wages stays what you type and auto-computes EPF Wages via selected 53%-85% category %
function updateEcrCell(rowId, field, rawValue) {
  const sheet = getOrCreateEcrSheet(ecrSelectedMonth, true);
  if (sheet.locked) { showToast('ECR is locked! Unlock as Admin first.', 'error'); return; }
  ensureDirtySnapshot('ecr');
  const row = sheet.rows.find(r => r.rowId === rowId);
  if (!row) return;

  const mDays = Math.max(1, Number(sheet.monthDays) || daysInMonth(sheet.month));
  const cap15k = sheet.applyCap15k !== false;
  const pctCfg = getEcrPctConfig(sheet);
  row.userEdited = true;

  if (field === 'uan') {
    row.uan = sanitizeEcrUan(rawValue);
    if (row.pk) {
      const p = getPersonnelByPK(row.pk);
      if (p) p.uan = row.uan;
    } else if (row.officeId) {
      const off = (state.ecrOfficeStaff || []).find(x => x.id === row.officeId);
      if (off) off.uan = row.uan;
    }
  } else if (field === 'name') {
    row.name = sanitizeEcrName(rawValue);
  } else if (field === 'grossWages') {
    const gw = Math.max(0, Math.round(Number(rawValue) || 0));
    row.grossWages = gw;
    const cat = getEcrRowCategory(row);
    row.epfWages = computeEpfWagesFromGrossPct(gw, pctCfg[cat], cap15k);
    row.epsWagesManual = false;
    row.edliWagesManual = false;
    row.epfContriManual = false;
    row.epsContriManual = false;
    row.diffContriManual = false;
  } else if (field === 'epfWages') {
    let ew = Math.max(0, Math.round(Number(rawValue) || 0));
    if (cap15k && ew > 15000) ew = 15000;
    row.epfWages = ew;
    if ((Number(row.grossWages) || 0) < ew) row.grossWages = ew;
    row.epsWagesManual = false;
    row.edliWagesManual = false;
    row.epfContriManual = false;
    row.epsContriManual = false;
    row.diffContriManual = false;
  } else if (field === 'epsWages') {
    row.epsWages = Math.min(15000, Math.max(0, Math.round(Number(rawValue) || 0)));
    row.epsWagesManual = true;
    row.epsContriManual = false;
    row.diffContriManual = false;
  } else if (field === 'edliWages') {
    row.edliWages = Math.min(15000, Math.max(0, Math.round(Number(rawValue) || 0)));
    row.edliWagesManual = true;
  } else if (field === 'epfContri') {
    row.epfContri = Math.max(0, Math.round(Number(rawValue) || 0));
    row.epfContriManual = true;
  } else if (field === 'epsContri') {
    row.epsContri = Math.max(0, Math.round(Number(rawValue) || 0));
    row.epsContriManual = true;
    if (!row.diffContriManual) {
      const er12 = Math.round((Number(row.epfWages) || 0) * 0.12);
      row.epfEpsDiff = Math.max(0, er12 - row.epsContri);
    }
  } else if (field === 'epfEpsDiff') {
    row.epfEpsDiff = Math.max(0, Math.round(Number(rawValue) || 0));
    row.diffContriManual = true;
  } else if (field === 'ncpDays') {
    row.ncpDays = Math.max(0, Math.min(mDays, Math.round(Number(rawValue) || 0)));
  } else if (field === 'refund') {
    row.refund = Math.max(0, Math.round(Number(rawValue) || 0));
  } else if (field === 'epsExempt') {
    row.epsExempt = Boolean(rawValue);
    row.epsWagesManual = false;
    row.epsContriManual = false;
    row.diffContriManual = false;
  }

  const c = calcEcrRowContributions(row, mDays, cap15k);
  row.epsWages = c.epsWages;
  row.edliWages = c.edliWages;
  row.epfContri = c.epfContri;
  row.epsContri = c.epsContri;
  row.epfEpsDiff = c.epfEpsDiff;

  ecrDirtyCount++;
  renderMain();
}

function recalcEcrRowFormula(rowId) {
  const sheet = getOrCreateEcrSheet(ecrSelectedMonth, true);
  if (sheet.locked) { showToast('ECR is locked! Unlock as Admin first.', 'error'); return; }
  ensureDirtySnapshot('ecr');
  const row = sheet.rows.find(r => r.rowId === rowId);
  if (!row) return;
  const mDays = Math.max(1, Number(sheet.monthDays) || daysInMonth(sheet.month));
  const cap15k = sheet.applyCap15k !== false;
  const pctCfg = getEcrPctConfig(sheet);
  const cat = getEcrRowCategory(row);
  row.epfWages = computeEpfWagesFromGrossPct(row.grossWages, pctCfg[cat], cap15k);
  row.epsWagesManual = false;
  row.edliWagesManual = false;
  row.epfContriManual = false;
  row.epsContriManual = false;
  row.diffContriManual = false;
  const c = calcEcrRowContributions(row, mDays, cap15k);
  row.epsWages = c.epsWages;
  row.edliWages = c.edliWages;
  row.epfContri = c.epfContri;
  row.epsContri = c.epsContri;
  row.epfEpsDiff = c.epfEpsDiff;
  ecrDirtyCount++;
  renderMain();
  showToast(`Recalculated ${row.name} @ ${pctCfg[cat]}% of Gross Wages.`, 'info');
}

function removeEcrRow(rowId) {
  const sheet = getOrCreateEcrSheet(ecrSelectedMonth, true);
  if (sheet.locked) { showToast('ECR is locked! Unlock as Admin first.', 'error'); return; }
  const row = sheet.rows.find(r => r.rowId === rowId);
  if (!row) return;
  if (!confirm(`Remove "${row.name}" from ${formatMonthLabel(ecrSelectedMonth)} EPF ECR?`)) return;
  ensureDirtySnapshot('ecr');
  sheet.rows = sheet.rows.filter(r => r.rowId !== rowId);
  if (row.officeId) {
    const removeFuture = confirm(`Also stop auto-including "${row.name}" (Company Staff) in future months?`);
    if (removeFuture) {
      state.ecrOfficeStaff = (state.ecrOfficeStaff || []).filter(x => x.id !== row.officeId);
    }
  }
  ecrDirtyCount++;
  renderMain();
  showToast(`${row.name} removed from ${formatMonthLabel(ecrSelectedMonth)} ECR.`, 'info');
}

function saveEcrSheetChanges(silent = false) {
  const sheet = getOrCreateEcrSheet(ecrSelectedMonth, true);
  const nowLabel = formatChangeTimestamp(new Date());
  sheet.lastSavedAt = nowLabel;
  sheet.lastSavedBy = currentUser ? currentUser.name : 'Staff';
  ecrDirtyCount = 0;
  recordPortalChange('EPF ECR', `Saved ${formatMonthLabel(ecrSelectedMonth)} ECR (${sheet.rows.length} employees)`);
  saveState();
  if (!silent) {
    renderMain();
    showToast(`${formatMonthLabel(ecrSelectedMonth)} EPF ECR saved & synced to cloud!`, 'success');
  }
}

// Lock EPF ECR & Push Exact Employee EPF Cut + EPF Wages Directly to That Month's Payment Sheet
function syncLockedEcrToPaymentSheets(sheet) {
  if (!sheet) return { updatedGuards: 0, updatedSheets: 0 };
  const mDays = Math.max(1, Number(sheet.monthDays) || daysInMonth(sheet.month));
  const cap15k = sheet.applyCap15k !== false;
  const monthPaySheets = (state.paymentSheets || []).filter(ps => ps.month === sheet.month);
  let updatedGuards = 0;
  const touchedSheetIds = new Set();

  (sheet.rows || []).forEach(r => {
    if (!r.pk) return; // Office/company staff not on site payment sheets
    const c = calcEcrRowContributions(r, mDays, cap15k);

    // Find all payment sheet rows for this guard PK in this month
    const matches = [];
    monthPaySheets.forEach(ps => {
      const pRow = (ps.rows || []).find(x => x.pk === r.pk);
      if (pRow) matches.push({ ps, pRow });
    });

    if (!matches.length) {
      // Ensure payment sheet exists for guard's primary site if attendance exists
      const p = getPersonnelByPK(r.pk);
      if (p && p.siteId) {
        const ps = getOrCreatePaymentSheet(p.siteId, sheet.month, true);
        const pRow = ps ? (ps.rows || []).find(x => x.pk === r.pk) : null;
        if (pRow) matches.push({ ps, pRow });
      }
    }
    if (!matches.length) return;

    // If guard worked at multiple sites in same month, apply full locked EPF cut to highest-duty site to prevent double cut
    matches.sort((a, b) => (Number(b.pRow.workDays) || 0) - (Number(a.pRow.workDays) || 0));
    matches.forEach((m, idx) => {
      m.pRow.epfEnabled = true;
      if (idx === 0) {
        m.pRow.basicPay = c.epfWages;
        m.pRow.epfOverride = c.epfContri;
        m.pRow.epfSyncedFromEcr = true;
      } else {
        m.pRow.epfOverride = 0;
        m.pRow.epfSyncedFromEcr = true;
      }
      touchedSheetIds.add(m.ps.id);
    });
    updatedGuards++;
  });

  return { updatedGuards, updatedSheets: touchedSheetIds.size };
}

function lockEcrAndSyncToPaymentSheet() {
  const sheet = getOrCreateEcrSheet(ecrSelectedMonth, true);
  if (sheet.locked) { showToast('This EPF ECR sheet is already locked.', 'info'); return; }
  if (!(sheet.rows || []).length) { showToast('No employees in this month\'s ECR to lock.', 'error'); return; }

  const res = buildEcrFileContent(ecrSelectedMonth);
  const mDays = Math.max(1, Number(sheet.monthDays) || daysInMonth(ecrSelectedMonth));
  const siteStaffCount = sheet.rows.filter(r => Boolean(r.pk)).length;
  const totEe = sheet.rows.reduce((s, r) => s + calcEcrRowContributions(r, mDays, sheet.applyCap15k !== false).epfContri, 0);

  let msg = `LOCK EPF ECR & REFLECT ON PAYMENT SHEET (${formatMonthLabel(ecrSelectedMonth)})?\n\n`;
  msg += `• Total ECR Members: ${sheet.rows.length} (${siteStaffCount} Site Staff)\n`;
  msg += `• Total Employee EPF 12% Cut: ₹${totEe.toLocaleString('en-IN')}\n\n`;
  msg += `Confirm karne par:\n1. Yeh EPF ECR sheet LOCK ho jayegi.\n2. Sabhi site staff ka exact EPF 12% cut aur EPF Wages automatically ${formatMonthLabel(ecrSelectedMonth)} ki Payment Sheet mein update ho jayega!`;
  if (res.warnings.length > 0) {
    msg += `\n\n⚠ Warning: ${res.warnings.length} validation warning(s) hain (e.g., ${res.warnings[0]}). Phir bhi lock karein?`;
  }
  if (!confirm(msg)) return;

  const nowLabel = formatChangeTimestamp(new Date());
  sheet.locked = true;
  sheet.lockedBy = currentUser ? currentUser.name : 'Admin';
  sheet.lockedAt = nowLabel;
  sheet.lastSavedAt = nowLabel;
  sheet.lastSavedBy = sheet.lockedBy;

  const syncStats = syncLockedEcrToPaymentSheets(sheet);
  state.lastPaymentSavedAt = nowLabel;
  ecrDirtyCount = 0;

  recordPortalChange('EPF ECR', `Locked ${formatMonthLabel(ecrSelectedMonth)} ECR & reflected EPF cut on Payment Sheet (${syncStats.updatedGuards} staff)`);
  saveState();
  renderMain();
  showToast(`EPF ECR Locked! ${syncStats.updatedGuards} guard(s) ka exact EPF cut ${formatMonthLabel(ecrSelectedMonth)} ki Payment Sheet mein reflect ho gaya!`, 'success');
}

// ---- Modal 20: Add Company Employee / Existing Guard to ECR ----
function openEcrAddEmployeeModal() {
  const sheet = getOrCreateEcrSheet(ecrSelectedMonth, true);
  if (sheet.locked) { showToast('ECR is locked! Unlock as Admin first.', 'error'); return; }
  const mDays = Math.max(1, Number(sheet.monthDays) || daysInMonth(ecrSelectedMonth));
  const pctCfg = getEcrPctConfig(sheet);
  ecrAddEpfManual = false;
  document.getElementById('ecr-add-modal-sub').textContent = `Target Month: ${formatMonthLabel(ecrSelectedMonth)} (${mDays} days) — Company Staff EPF @ ${pctCfg.company}% of Gross`;
  document.getElementById('ecr-emp-mdays-lbl').textContent = mDays;
  document.getElementById('ecr-emp-name').value = '';
  document.getElementById('ecr-emp-uan').value = '';
  document.getElementById('ecr-emp-dept').value = 'Head Office';
  document.getElementById('ecr-emp-ncp').value = 0;
  document.getElementById('ecr-emp-ncp').max = mDays;
  document.getElementById('ecr-emp-gross').value = 15000;
  document.getElementById('ecr-emp-epf').value = computeEpfWagesFromGrossPct(15000, pctCfg.company, sheet.applyCap15k !== false);
  document.getElementById('ecr-emp-refund').value = 0;
  document.getElementById('ecr-emp-eps-exempt').checked = false;
  document.getElementById('ecr-emp-auto-future').checked = true;
  document.getElementById('ecr-existing-search').value = '';
  filterEcrExistingGuardSelect('');
  switchEcrAddMode('company');
  previewEcrAddModalCalc();
  openModal('modal-ecr-add-emp');
}

function switchEcrAddMode(mode) {
  const isCompany = (mode === 'company');
  document.getElementById('ecr-add-panel-company').classList.toggle('hidden', !isCompany);
  document.getElementById('ecr-add-panel-existing').classList.toggle('hidden', isCompany);
  document.getElementById('ecr-add-tab-company').className = isCompany
    ? 'py-2 rounded-lg bg-amber-500 text-obsidian-950 shadow transition'
    : 'py-2 rounded-lg text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition';
  document.getElementById('ecr-add-tab-existing').className = !isCompany
    ? 'py-2 rounded-lg bg-blue-600 text-white shadow transition'
    : 'py-2 rounded-lg text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition';
}

function previewEcrAddModalCalc(sourceField = '') {
  const sheet = getOrCreateEcrSheet(ecrSelectedMonth, true);
  const mDays = Math.max(1, Number(sheet.monthDays) || daysInMonth(ecrSelectedMonth));
  const pctCfg = getEcrPctConfig(sheet);
  const ncp = Math.max(0, Math.min(mDays, Math.round(Number(document.getElementById('ecr-emp-ncp')?.value) || 0)));
  const grossWages = Math.max(0, Math.round(Number(document.getElementById('ecr-emp-gross')?.value) || 0));
  const epfEl = document.getElementById('ecr-emp-epf');
  if (sourceField === 'gross' && !ecrAddEpfManual && epfEl) {
    epfEl.value = computeEpfWagesFromGrossPct(grossWages, pctCfg.company, sheet.applyCap15k !== false);
  }
  let epfWages = Math.max(0, Math.round(Number(epfEl?.value) || 0));
  if (epfWages > grossWages) epfWages = grossWages;
  const epsExempt = Boolean(document.getElementById('ecr-emp-eps-exempt')?.checked);
  const epsWages = epsExempt ? 0 : Math.min(15000, epfWages);
  const eeEpf = Math.round(epfWages * 0.12);
  const erEps = epsExempt ? 0 : Math.round(epsWages * 8.33 / 100);
  const erDiff = Math.max(0, eeEpf - erEps);
  const box = document.getElementById('ecr-add-calc-preview');
  if (box) {
    box.innerHTML = `Gross: ₹${grossWages.toLocaleString('en-IN')} | EPF (${pctCfg.company}%): ₹${epfWages.toLocaleString('en-IN')} | EE 12%: ₹${eeEpf.toLocaleString('en-IN')} | EPS 8.33%: ₹${erEps.toLocaleString('en-IN')} | Diff 3.67%: ₹${erDiff.toLocaleString('en-IN')} | NCP: ${ncp}d`;
  }
}

function filterEcrExistingGuardSelect(q) {
  const sheet = getOrCreateEcrSheet(ecrSelectedMonth, true);
  const alreadyPks = new Set(sheet.rows.map(r => r.pk).filter(Boolean));
  const term = (q || '').trim().toLowerCase();
  const list = (state.personnel || []).filter(p => {
    if (alreadyPks.has(p.pk)) return false;
    if (!term) return true;
    return `${p.name || ''} ${p.code || ''} ${p.uan || ''}`.toLowerCase().includes(term);
  });
  const sel = document.getElementById('ecr-existing-select');
  if (!sel) return;
  sel.innerHTML = list.length
    ? list.map(p => {
        const sName = state.sites.find(s => s.id === p.siteId)?.name || 'Unassigned';
        return `<option value="${p.pk}">${escapeHtml(p.name)} (${escapeHtml(p.code || '—')}) • ${escapeHtml(sName)} • UAN: ${escapeHtml(p.uan || 'Not Set')}</option>`;
      }).join('')
    : '<option value="">All matching staff are already in this month\'s ECR</option>';
}

function submitAddExistingGuardToEcr() {
  const sheet = getOrCreateEcrSheet(ecrSelectedMonth, true);
  if (sheet.locked) { showToast('ECR is locked! Unlock as Admin first.', 'error'); return; }
  const pk = document.getElementById('ecr-existing-select')?.value;
  if (!pk) { showToast('Select a guard/supervisor first.', 'error'); return; }
  const p = getPersonnelByPK(pk);
  if (!p) return;
  ensureDirtySnapshot('ecr');
  const mDays = Math.max(1, Number(sheet.monthDays) || daysInMonth(ecrSelectedMonth));
  const cap15k = sheet.applyCap15k !== false;
  const pctCfg = getEcrPctConfig(sheet);

  if (document.getElementById('ecr-existing-enable-epf')?.checked) {
    p.epfEnabled = true;
  }

  let rawWorkDays = mDays;
  let fullMonthlySalary = Math.max(0, Math.round(Number(p.monthlySalary) || 0));
  let earnedGross = fullMonthlySalary;
  const ps = (state.paymentSheets || []).find(x => x.month === ecrSelectedMonth && (x.rows || []).some(r => r.pk === pk));
  if (ps) {
    const pr = ps.rows.find(r => r.pk === pk);
    if (pr) {
      const psDays = Math.max(1, Number(ps.monthDays) || daysInMonth(ecrSelectedMonth));
      rawWorkDays = Math.max(0, Number(pr.workDays) || 0);
      fullMonthlySalary = Math.max(0, Math.round(Number(pr.monthlySalary) || fullMonthlySalary));
      const c = computePaymentRowAmounts(pr, psDays);
      earnedGross = Math.max(0, Math.round(c.earned));
    }
  }
  const resolved = resolveEcrGrossFromDuty(rawWorkDays, mDays, fullMonthlySalary, earnedGross);
  const grossWages = resolved.grossWages;
  const cat = (String(p.rank || '').toUpperCase() === 'S/S') ? 'ss' : 'sg';
  const epfWages = computeEpfWagesFromGrossPct(grossWages, pctCfg[cat], cap15k);
  const epsWages = Math.min(15000, epfWages);
  const edliWages = Math.min(15000, epfWages);
  const epfContri = Math.round(epfWages * 0.12);
  const epsContri = Math.round(epsWages * 8.33 / 100);
  const epfEpsDiff = Math.max(0, epfContri - epsContri);
  const sName = state.sites.find(s => s.id === p.siteId)?.name || 'Site Staff';

  sheet.rows.push({
    rowId: `ecr-${p.pk}`,
    pk: p.pk,
    code: p.code || '',
    uan: sanitizeEcrUan(p.uan || ''),
    name: sanitizeEcrName(p.name),
    dept: sName,
    rank: p.rank || 'S/G',
    source: 'payroll',
    rawWorkDays,
    fullMonthlySalary,
    earnedGross,
    grossMode: resolved.grossMode,
    ncpDays: resolved.ncpDays,
    grossWages,
    epfWages,
    epsWages,
    epsWagesManual: false,
    edliWages,
    edliWagesManual: false,
    epfContri,
    epfContriManual: false,
    epsContri,
    epsContriManual: false,
    epfEpsDiff,
    diffContriManual: false,
    refund: 0,
    epsExempt: false,
    userEdited: true
  });
  ecrDirtyCount++;
  closeModal('modal-ecr-add-emp');
  renderMain();
  showToast(`${p.name} added to ${formatMonthLabel(ecrSelectedMonth)} ECR @ ${pctCfg[cat]}%!`, 'success');
}

function submitAddCompanyEmpToEcr(e) {
  e.preventDefault();
  const sheet = getOrCreateEcrSheet(ecrSelectedMonth, true);
  if (sheet.locked) { showToast('ECR is locked! Unlock as Admin first.', 'error'); return; }
  const name = sanitizeEcrName(document.getElementById('ecr-emp-name').value);
  const uan = sanitizeEcrUan(document.getElementById('ecr-emp-uan').value);
  const dept = (document.getElementById('ecr-emp-dept').value || 'Head Office').trim();
  const mDays = Math.max(1, Number(sheet.monthDays) || daysInMonth(ecrSelectedMonth));
  const pctCfg = getEcrPctConfig(sheet);
  const ncpDays = Math.max(0, Math.min(mDays, Math.round(Number(document.getElementById('ecr-emp-ncp').value) || 0)));
  const grossWages = Math.max(0, Math.round(Number(document.getElementById('ecr-emp-gross').value) || 0));
  let epfWages = Math.min(grossWages, Math.max(0, Math.round(Number(document.getElementById('ecr-emp-epf').value) || 0)));
  const refund = Math.max(0, Math.round(Number(document.getElementById('ecr-emp-refund').value) || 0));
  const epsExempt = Boolean(document.getElementById('ecr-emp-eps-exempt').checked);
  const autoFuture = Boolean(document.getElementById('ecr-emp-auto-future').checked);

  if (!name) { showToast('Employee name is required.', 'error'); return; }
  if (uan && uan.length !== 12) {
    if (!confirm(`UAN "${uan}" is ${uan.length} digits (EPFO requires 12 digits). Add anyway and fix later?`)) return;
  }

  ensureDirtySnapshot('ecr');
  const empId = `off-${Date.now()}`;
  const empObj = {
    id: empId,
    name,
    uan,
    dept,
    ncpDays,
    grossWages,
    epfWages,
    refund,
    epsExempt,
    autoInclude: autoFuture
  };

  if (autoFuture) {
    ensureStateCollections(state);
    state.ecrOfficeStaff.push(empObj);
  }

  const newRow = buildEcrRowFromOfficeStaff(empObj, mDays, sheet.applyCap15k !== false, pctCfg);
  newRow.userEdited = true;
  sheet.rows.push(newRow);

  ecrDirtyCount++;
  closeModal('modal-ecr-add-emp');
  renderMain();
  showToast(`${name} (${dept}) added to ${formatMonthLabel(ecrSelectedMonth)} ECR${autoFuture ? ' & saved for future months' : ''}!`, 'success');
}

// ---- Build Exact Official EPFO ECR 2.0 #~# Text Content ----
function buildEcrFileContent(month = ecrSelectedMonth) {
  const sheet = getOrCreateEcrSheet(month, true);
  const mDays = Math.max(1, Number(sheet.monthDays) || daysInMonth(month));
  const lines = [];
  const warnings = [];
  const seenUans = new Set();

  sheet.rows.forEach((row, idx) => {
    const c = calcEcrRowContributions(row, mDays, sheet.applyCap15k !== false);
    const uan = sanitizeEcrUan(row.uan);
    const name = sanitizeEcrName(row.name);
    const rowIssues = validateEcrRow(row, mDays);
    if (uan.length === 12) {
      if (seenUans.has(uan)) rowIssues.push(`Duplicate UAN (${uan})`);
      seenUans.add(uan);
    }
    if (rowIssues.length) {
      warnings.push(`Row #${idx + 1} (${name || 'Unnamed'}): ${rowIssues.join(', ')}`);
    }
    const cols = [
      uan,
      name,
      c.grossWages,
      c.epfWages,
      c.epsWages,
      c.edliWages,
      c.epfContri,
      c.epsContri,
      c.epfEpsDiff,
      c.ncpDays,
      c.refund
    ];
    lines.push(cols.join('#~#'));
  });

  return {
    text: lines.join('\r\n'),
    lineCount: lines.length,
    warnings
  };
}

function openEcrPreviewModal() {
  const res = buildEcrFileContent(ecrSelectedMonth);
  document.getElementById('ecr-preview-sub').textContent = `${formatMonthLabel(ecrSelectedMonth)} • ${res.lineCount} Employee Record(s) • Official EPFO #~# Delimited Format`;
  document.getElementById('ecr-raw-text-box').textContent = res.text || '(No EPF employees in this month yet)';
  const warnBox = document.getElementById('ecr-preview-warnings');
  if (res.warnings.length) {
    warnBox.innerHTML = `<div class="font-extrabold uppercase text-[11px] mb-1">⚠ EPFO Pre-Upload Warnings (${res.warnings.length}) — Fix before uploading to EPFO Portal:</div>` +
      res.warnings.map(w => `<div class="font-mono text-[11px]">&bull; ${escapeHtml(w)}</div>`).join('');
    warnBox.classList.remove('hidden');
  } else {
    warnBox.classList.add('hidden');
  }
  openModal('modal-ecr-preview');
}

function copyEcrRawText() {
  const txt = document.getElementById('ecr-raw-text-box')?.textContent || '';
  if (!txt) return;
  navigator.clipboard.writeText(txt).then(() => showToast('ECR #~# text copied to clipboard!', 'success'));
}

function downloadEcrTxtFile() {
  const res = buildEcrFileContent(ecrSelectedMonth);
  if (res.lineCount === 0) {
    showToast('No employees in this month\'s ECR sheet to download.', 'error');
    return;
  }
  if (res.warnings.length > 0) {
    const previewList = res.warnings.slice(0, 6).join('\n• ');
    const proceed = confirm(
      `EPFO VALIDATION WARNING (${res.warnings.length} issue${res.warnings.length > 1 ? 's' : ''}):\n\n• ${previewList}${res.warnings.length > 6 ? '\n...and more' : ''}\n\nEPFO Unified Portal rejects rows with missing/invalid UAN or formula mismatches.\nDo you still want to download the .TXT file?`
    );
    if (!proceed) return;
  }
  const blob = new Blob([res.text], { type: 'text/plain;charset=utf-8' });
  if (ncssDownloadBlobOnce(blob, `NCSS_EPF_ECR_${ecrSelectedMonth}.txt`)) {
    showToast(`Official EPFO ECR file (NCSS_EPF_ECR_${ecrSelectedMonth}.txt) downloaded (${res.lineCount} members)!`, 'success');
  }
}

async function exportEcrExcel() {
  if (__ncssActiveExports.has('ecr_excel')) { showToast('Export already running — please wait.', 'info'); return; }
  __ncssActiveExports.add('ecr_excel');
  setTimeout(() => __ncssActiveExports.delete('ecr_excel'), 3000);
  if (!(await ncssEnsureExcelJS())) { showToast('ExcelJS failed to load. Check internet connection.', 'error'); return; }
  const sheet = getOrCreateEcrSheet(ecrSelectedMonth, true);
  const mDays = Math.max(1, Number(sheet.monthDays) || daysInMonth(ecrSelectedMonth));
  if (!sheet.rows.length) { showToast('No EPF employees to export.', 'error'); return; }

  const wb = new ExcelJS.Workbook();
  wb.creator = 'N.C.S.S. Operations Portal';
  const ws = wb.addWorksheet('EPF ECR Sheet', {
    pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
  });

  const totalCols = 13;
  ws.mergeCells(1, 1, 1, totalCols);
  ws.mergeCells(2, 1, 2, totalCols);
  ws.getRow(1).height = 28;
  ws.getRow(2).height = 22;

  ws.getCell('A1').value = 'NAVJAWAN COMMANDO SECURITY SERVICES PVT. LTD. (OPC) — MONTHLY EPF ECR WORKSHEET';
  ws.getCell('A1').font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFF5B82E' } };
  ws.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0B1120' } };
  ws.getCell('A1').alignment = { vertical: 'middle', horizontal: 'center' };

  ws.getCell('A2').value = `WAGE MONTH: ${formatMonthLabel(ecrSelectedMonth).toUpperCase()}  |  CONSOLIDATED ALL-COMPANY EPF MEMBERS (${sheet.rows.length})  |  EXACT 11 EPFO FIELDS`;
  ws.getCell('A2').font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FF0F172A' } };
  ws.getCell('A2').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
  ws.getCell('A2').alignment = { vertical: 'middle', horizontal: 'center' };

  const headers = [
    'Sr.', 'Site / Dept', 'UAN (12-Digit)', 'MEMBER NAME',
    'GROSS WAGES', 'EPF WAGES', 'EPS WAGES', 'EDLI WAGES',
    'EPF CONTRI (12%)', 'EPS CONTRI (8.33%)', 'EPF-EPS DIFF (3.67%)',
    'NCP DAYS', 'REFUND OF ADV.'
  ];
  const hRow = ws.getRow(4);
  hRow.height = 26;
  headers.forEach((h, i) => {
    const c = hRow.getCell(i + 1);
    c.value = h;
    c.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FFFFFFFF' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
    c.alignment = { vertical: 'middle', horizontal: (i === 1 || i === 3) ? 'left' : 'center', wrapText: true };
    c.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'medium' }, right: { style: 'thin' } };
  });

  let totGross = 0, totEpfW = 0, totEpsW = 0, totEdliW = 0, totEeEpf = 0, totErEps = 0, totErDiff = 0, totNcp = 0, totRef = 0;

  sheet.rows.forEach((r, idx) => {
    const c = calcEcrRowContributions(r, mDays, sheet.applyCap15k !== false);
    totGross += c.grossWages; totEpfW += c.epfWages; totEpsW += c.epsWages; totEdliW += c.edliWages;
    totEeEpf += c.epfContri; totErEps += c.epsContri; totErDiff += c.epfEpsDiff; totNcp += c.ncpDays; totRef += c.refund;

    const row = ws.getRow(5 + idx);
    row.height = 20;
    const vals = [
      idx + 1, r.dept || 'Head Office', sanitizeEcrUan(r.uan), sanitizeEcrName(r.name),
      c.grossWages, c.epfWages, c.epsWages, c.edliWages,
      c.epfContri, c.epsContri, c.epfEpsDiff, c.ncpDays, c.refund
    ];
    vals.forEach((v, ci) => {
      const cell = row.getCell(ci + 1);
      cell.value = v;
      if (ci === 2) cell.numFmt = '@';
      cell.font = { name: 'Calibri', size: 10, bold: (ci === 3 || ci === 8 || ci === 9 || ci === 10) };
      cell.alignment = { vertical: 'middle', horizontal: (ci === 1 || ci === 3) ? 'left' : (ci >= 4 && ci <= 10 ? 'right' : 'center') };
      cell.border = { top: { style: 'thin', color: { argb: 'FFCBD5E1' } }, left: { style: 'thin', color: { argb: 'FFCBD5E1' } }, bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } }, right: { style: 'thin', color: { argb: 'FFCBD5E1' } } };
    });
  });

  const sumNum = 5 + sheet.rows.length;
  const sRow = ws.getRow(sumNum);
  sRow.height = 24;
  ws.mergeCells(sumNum, 1, sumNum, 4);
  sRow.getCell(1).value = `TOTAL (${sheet.rows.length} EPF MEMBERS)`;
  sRow.getCell(1).alignment = { vertical: 'middle', horizontal: 'right' };
  [totGross, totEpfW, totEpsW, totEdliW, totEeEpf, totErEps, totErDiff, totNcp, totRef].forEach((v, i) => {
    const cell = sRow.getCell(5 + i);
    cell.value = v;
    cell.alignment = { vertical: 'middle', horizontal: i < 7 ? 'right' : 'center' };
  });
  for (let col = 1; col <= totalCols; col++) {
    const cell = sRow.getCell(col);
    cell.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FF0F172A' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
    cell.border = { top: { style: 'medium' }, left: { style: 'thin' }, bottom: { style: 'medium' }, right: { style: 'thin' } };
  }

  const ac1 = totEeEpf + totErDiff;
  const ac10 = totErEps;
  const ac2 = totEpfW > 0 ? Math.max(500, Math.round(totEpfW * 0.005)) : 0;
  const ac21 = Math.round(totEdliW * 0.005);
  const grandChallan = ac1 + ac10 + ac2 + ac21;

  const summaryLines = [
    ['A/c 1 (Employee EPF 12% + Employer Diff 3.67%)', ac1],
    ['A/c 10 (Employer Pension EPS 8.33%)', ac10],
    ['A/c 2 (EPF Admin Charges @ 0.50%, Min ₹500)', ac2],
    ['A/c 21 (EDLI Employer Contribution @ 0.50%)', ac21],
    ['ESTIMATED TOTAL EPFO CHALLAN PAYABLE (₹)', grandChallan]
  ];
  summaryLines.forEach((sl, idx) => {
    const rNum = sumNum + 2 + idx;
    ws.mergeCells(rNum, 1, rNum, 4);
    ws.getCell(rNum, 1).value = sl[0];
    ws.getCell(rNum, 1).font = { bold: idx === summaryLines.length - 1, size: 10 };
    ws.getCell(rNum, 5).value = sl[1];
    ws.getCell(rNum, 5).font = { bold: true, size: 10.5 };
    ws.getCell(rNum, 5).alignment = { horizontal: 'right' };
  });

  [5, 22, 16, 26, 13, 12, 12, 12, 14, 14, 15, 10, 12].forEach((w, i) => ws.getColumn(i + 1).width = w);

  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  if (ncssDownloadBlobOnce(blob, `NCSS_EPF_ECR_${ecrSelectedMonth}.xlsx`)) {
    showToast(`EPF ECR Excel (NCSS_EPF_ECR_${ecrSelectedMonth}.xlsx) downloaded!`, 'success');
  }
}

function renderEcrGeneratorPage() {
  setHeader('EPF ECR Generator (Month-Wise)', 'Category-wise 53%–85% EPF Wages from Gross • Lock ECR to reflect exact EPF cut directly on Payment Sheet');
  const container = document.getElementById('main-content');
  const sheet = getOrCreateEcrSheet(ecrSelectedMonth, true);
  const mDays = Math.max(1, Number(sheet.monthDays) || daysInMonth(ecrSelectedMonth));
  const cap15k = sheet.applyCap15k !== false;
  const pctCfg = getEcrPctConfig(sheet);
  const isLocked = Boolean(sheet.locked);
  const isAdmin = currentUser && currentUser.role === 'admin';
  const pctRange = Array.from({ length: 33 }, (_, i) => 53 + i); // 53% .. 85%

  const q = (ecrSearchQuery || '').trim().toLowerCase();
  const allRows = sheet.rows || [];
  const uanCounts = {};
  allRows.forEach(r => {
    const u = sanitizeEcrUan(r.uan);
    if (u.length === 12) uanCounts[u] = (uanCounts[u] || 0) + 1;
  });

  const getEcrRowRegion = (r) => {
    if (r.source === 'company') return 'Head Office';
    if (r.region) return r.region;
    if (r.pk) {
      const p = getPersonnelByPK(r.pk);
      if (p?.siteId) return getSiteRegion(p.siteId);
    }
    return DEFAULT_OPERATIONAL_REGION;
  };
  const ecrRegionCounts = {};
  allRows.forEach(r => {
    const regStr = getEcrRowRegion(r);
    regStr.split(' + ').forEach(rg => {
      const k = rg.trim() || DEFAULT_OPERATIONAL_REGION;
      ecrRegionCounts[k] = (ecrRegionCounts[k] || 0) + 1;
    });
  });

  const filteredRows = allRows.filter(r => {
    if (ecrFilterSource !== 'ALL' && r.source !== ecrFilterSource) return false;
    if (ecrFilterRegion !== 'ALL') {
      const rowRegs = getEcrRowRegion(r).split(' + ').map(x => x.trim());
      if (!rowRegs.includes(ecrFilterRegion)) return false;
    }
    if (!q) return true;
    return `${r.name || ''} ${r.uan || ''} ${r.dept || ''} ${getEcrRowRegion(r)} ${r.code || ''}`.toLowerCase().includes(q);
  });

  let totGross = 0, totEpfW = 0, totEpsW = 0, totEdliW = 0, totEeEpf = 0, totErEps = 0, totErDiff = 0, totNcp = 0, totRef = 0;
  let validCount = 0, issueCount = 0, siteEmpCount = 0, companyEmpCount = 0;

  allRows.forEach(r => {
    const c = calcEcrRowContributions(r, mDays, cap15k);
    totGross += c.grossWages; totEpfW += c.epfWages; totEpsW += c.epsWages; totEdliW += c.edliWages;
    totEeEpf += c.epfContri; totErEps += c.epsContri; totErDiff += c.epfEpsDiff; totNcp += c.ncpDays; totRef += c.refund;
    if (r.source === 'company') companyEmpCount++; else siteEmpCount++;
    const iss = validateEcrRow(r, mDays);
    const u = sanitizeEcrUan(r.uan);
    if (u.length === 12 && uanCounts[u] > 1) iss.push('Duplicate UAN');
    if (iss.length) issueCount++; else validCount++;
  });

  const ac1 = totEeEpf + totErDiff;
  const ac10 = totErEps;
  const ac2 = totEpfW > 0 ? Math.max(500, Math.round(totEpfW * 0.005)) : 0;
  const ac21 = Math.round(totEdliW * 0.005);
  const grandChallan = ac1 + ac10 + ac2 + ac21;
  const dis = isLocked ? 'disabled' : '';
  const disCls = isLocked ? 'opacity-70 cursor-not-allowed' : '';

  const rowsHtml = filteredRows.map((r, idx) => {
    const c = calcEcrRowContributions(r, mDays, cap15k);
    const u = sanitizeEcrUan(r.uan);
    const issues = validateEcrRow(r, mDays);
    if (u.length === 12 && uanCounts[u] > 1) issues.push('Duplicate UAN');
    const hasErr = issues.length > 0;
    const rowBg = hasErr
      ? 'bg-red-50/50 dark:bg-crimson-600/10'
      : (r.source === 'company' ? 'bg-amber-50/35 dark:bg-gold-400/5' : '');
    const effPct = c.grossWages > 0 ? Math.round((c.epfWages / c.grossWages) * 100) : 0;

    return `
      <tr class="border-b border-slate-100 dark:border-slate-800/80 hover:bg-slate-50/70 dark:hover:bg-obsidian-800/40 ${rowBg}">
        <td class="px-2 py-2 text-center font-mono text-[11px] text-slate-500">${idx + 1}</td>
        <td class="sticky-col bg-white dark:bg-obsidian-900 px-2.5 py-2 border-r border-slate-200 dark:border-slate-800 min-w-[215px]">
          <input type="text" value="${escapeHtml(r.name)}" ${dis} onchange="updateEcrCell('${r.rowId}','name',this.value)" class="w-full px-2 py-1 rounded-lg bg-slate-50 dark:bg-obsidian-950 border border-slate-200 dark:border-slate-700 text-xs font-bold uppercase focus:border-amber-500 focus:outline-none ${disCls}" />
          <div class="flex items-center gap-1.5 mt-1 flex-wrap">
            <span class="px-1.5 py-0.5 rounded text-[9.5px] font-extrabold ${r.source === 'company' ? 'bg-amber-100 text-amber-800 dark:bg-gold-400/20 dark:text-gold-400' : (String(r.rank||'').toUpperCase()==='S/S' ? 'bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300' : 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300')}">${r.source === 'company' ? 'COMPANY' : escapeHtml(r.rank || 'S/G')}</span>
            <span class="px-1.5 py-0.5 rounded text-[9px] font-bold ${getEcrRowRegion(r) === DEFAULT_OPERATIONAL_REGION ? 'bg-amber-100/80 text-amber-900 dark:bg-gold-400/15 dark:text-gold-400' : 'bg-purple-100 text-purple-800 dark:bg-purple-500/20 dark:text-purple-300'}">${escapeHtml(getEcrRowRegion(r))}</span>
            <span class="text-[10px] text-slate-500 truncate max-w-[110px]" title="${escapeHtml(r.dept || '')}">${escapeHtml(r.dept || 'Head Office')}</span>
            <span class="text-[9px] font-mono text-indigo-600 dark:text-indigo-400 font-bold">(${effPct}%)</span>
          </div>
          ${hasErr ? `<div class="mt-1 text-[9.5px] font-bold text-crimson-600 dark:text-red-400">⚠ ${escapeHtml(issues.join(' • '))}</div>` : ''}
        </td>
        <td class="px-1.5 py-2 min-w-[132px]">
          <input type="text" maxlength="12" value="${escapeHtml(u)}" ${dis} placeholder="12-digit UAN" onchange="updateEcrCell('${r.rowId}','uan',this.value)" class="w-full px-2 py-1.5 rounded-lg font-mono text-xs font-bold ${u.length === 12 && uanCounts[u] === 1 ? 'bg-emerald-50/70 dark:bg-obsidian-950 border border-emerald-300 dark:border-emerald-500/40 text-emerald-900 dark:text-emerald-300' : 'bg-red-50 dark:bg-crimson-600/20 border border-red-400 text-crimson-700 dark:text-red-300'} focus:outline-none ${disCls}" />
        </td>
        <td class="px-1.5 py-2 text-right">
          <input type="number" min="0" step="1" value="${c.grossWages}" ${dis} onchange="updateEcrCell('${r.rowId}','grossWages',this.value)" class="w-20 px-1.5 py-1.5 rounded-lg bg-amber-50/60 dark:bg-obsidian-950 border border-amber-400 text-xs font-mono font-bold text-right ${disCls}" />
          ${r.source === 'payroll' && r.rawWorkDays !== undefined ? `<div class="text-[9px] font-mono mt-0.5 ${r.grossMode === 'full' ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-700 dark:text-gold-400'}" title="Payment Sheet Duties: ${r.rawWorkDays}d | Full Gross: ₹${(r.fullMonthlySalary||0).toLocaleString('en-IN')} | Earned: ₹${(r.earnedGross||0).toLocaleString('en-IN')}">${r.rawWorkDays}d • ${r.grossMode === 'full' ? 'Full' : 'Earned'}</div>` : ''}
        </td>
        <td class="px-1.5 py-2 text-right">
          <input type="number" min="0" step="1" value="${c.epfWages}" ${dis} onchange="updateEcrCell('${r.rowId}','epfWages',this.value)" class="w-20 px-1.5 py-1.5 rounded-lg bg-indigo-50/70 dark:bg-obsidian-950 border border-indigo-300 dark:border-indigo-500/40 text-xs font-mono font-bold text-right text-indigo-900 dark:text-indigo-300 ${disCls}" />
        </td>
        <td class="px-1.5 py-2 text-right">
          <input type="number" min="0" max="15000" step="1" value="${c.epsWages}" ${dis} onchange="updateEcrCell('${r.rowId}','epsWages',this.value)" class="w-20 px-1.5 py-1.5 rounded-lg bg-white dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-mono text-right ${disCls}" />
        </td>
        <td class="px-1.5 py-2 text-right">
          <input type="number" min="0" max="15000" step="1" value="${c.edliWages}" ${dis} onchange="updateEcrCell('${r.rowId}','edliWages',this.value)" class="w-20 px-1.5 py-1.5 rounded-lg bg-white dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-mono text-right ${disCls}" />
        </td>
        <td class="px-1.5 py-2 text-right">
          <input type="number" min="0" step="1" value="${c.epfContri}" ${dis} onchange="updateEcrCell('${r.rowId}','epfContri',this.value)" class="w-[72px] px-1.5 py-1.5 rounded-lg bg-emerald-50/70 dark:bg-obsidian-950 border border-emerald-300 dark:border-emerald-500/40 text-xs font-mono font-bold text-right text-emerald-800 dark:text-emerald-300 ${disCls}" />
        </td>
        <td class="px-1.5 py-2 text-right">
          <input type="number" min="0" step="1" value="${c.epsContri}" ${dis} onchange="updateEcrCell('${r.rowId}','epsContri',this.value)" class="w-[72px] px-1.5 py-1.5 rounded-lg bg-blue-50/70 dark:bg-obsidian-950 border border-blue-300 dark:border-blue-500/40 text-xs font-mono font-bold text-right text-blue-800 dark:text-blue-300 ${disCls}" />
        </td>
        <td class="px-1.5 py-2 text-right">
          <input type="number" min="0" step="1" value="${c.epfEpsDiff}" ${dis} onchange="updateEcrCell('${r.rowId}','epfEpsDiff',this.value)" class="w-16 px-1.5 py-1.5 rounded-lg bg-purple-50/70 dark:bg-obsidian-950 border border-purple-300 dark:border-purple-500/40 text-xs font-mono font-bold text-right text-purple-800 dark:text-purple-300 ${disCls}" />
        </td>
        <td class="px-1.5 py-2 text-center">
          <input type="number" min="0" max="${mDays}" step="1" value="${c.ncpDays}" ${dis} onchange="updateEcrCell('${r.rowId}','ncpDays',this.value)" class="w-14 px-1 py-1.5 rounded-lg bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-mono font-bold text-center ${disCls}" />
        </td>
        <td class="px-1.5 py-2 text-right">
          <input type="number" min="0" step="1" value="${c.refund}" ${dis} onchange="updateEcrCell('${r.rowId}','refund',this.value)" class="w-14 px-1 py-1.5 rounded-lg bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-mono text-right ${disCls}" />
        </td>
        <td class="px-1.5 py-2 text-center">
          <div class="flex items-center justify-center gap-1">
            <label title="EPS Exempt (Age 58+ / Non-EPS member)" class="inline-flex items-center gap-0.5 text-[10px] font-bold text-slate-500 ${isLocked ? 'opacity-60' : 'cursor-pointer'}">
              <input type="checkbox" ${c.epsExempt ? 'checked' : ''} ${dis} onchange="updateEcrCell('${r.rowId}','epsExempt',this.checked)" class="accent-amber-500" />
              <span>58+</span>
            </label>
            ${!isLocked ? `
              <button type="button" onclick="recalcEcrRowFormula('${r.rowId}')" title="Recalculate EPF Wages (${pctCfg[getEcrRowCategory(r)]}% of Gross) & EPFO contributions" class="p-1 rounded-lg text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-500/20 transition">
                <i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i>
              </button>
              <button type="button" onclick="removeEcrRow('${r.rowId}')" title="Remove from this month's ECR" class="p-1 rounded-lg text-crimson-500 hover:bg-red-50 dark:hover:bg-crimson-600/20 transition">
                <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
              </button>` : '<span class="text-[10px] text-amber-600 dark:text-gold-400" title="Locked">🔒</span>'}
          </div>
        </td>
      </tr>`;
  }).join('');

  container.innerHTML = `
    <!-- Locked Banner (When Finalized & Reflected to Payment Sheet) -->
    ${isLocked ? `
      <div class="mb-4 p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 border-2 border-emerald-400 dark:border-emerald-500/50 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div class="flex items-center gap-3 text-xs text-emerald-950 dark:text-emerald-200">
          <div class="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
            <i data-lucide="lock" class="w-4 h-4"></i>
          </div>
          <div>
            <div class="font-extrabold uppercase tracking-wide">EPF ECR Locked &amp; Synced to ${formatMonthLabel(ecrSelectedMonth)} Payment Sheet ✓</div>
            <div class="text-[11px] opacity-90 mt-0.5">Locked by <strong>${escapeHtml(sheet.lockedBy || 'Admin')}</strong> (${escapeHtml(sheet.lockedAt || '')}) &bull; Exact Employee EPF 12% cut is reflected in Payment Sheet. Download .TXT / Excel anytime.</div>
          </div>
        </div>
        ${isAdmin ? `
          <button type="button" onclick="requestAdminUnlock('ecr','${sheet.id}')" class="px-4 py-2 rounded-xl bg-amber-500 hover:bg-gold-400 text-obsidian-950 text-xs font-extrabold shadow inline-flex items-center gap-1.5 transition">
            <i data-lucide="lock-open" class="w-3.5 h-3.5"></i> Unlock to Edit (Admin)
          </button>` : ''}
      </div>` : ''}

    <!-- Top Control & Export Bar -->
    <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-sm mb-5 space-y-4">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div class="flex flex-wrap items-end gap-2">
          <button type="button" onclick="shiftEcrMonth(-1)" class="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-obsidian-800 dark:hover:bg-obsidian-700 text-xs font-bold" title="Previous Month">
            <i data-lucide="chevron-left" class="w-4 h-4"></i>
          </button>
          <div>
            <div class="text-[10px] font-bold uppercase text-slate-400 leading-none mb-1">Wage Month (All-Company)</div>
            <input type="month" value="${ecrSelectedMonth}" onchange="changeEcrMonth(this.value)" class="px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-obsidian-950 border border-amber-400 text-xs font-mono font-extrabold text-slate-900 dark:text-gold-400 focus:outline-none" />
          </div>
          <button type="button" onclick="shiftEcrMonth(1)" class="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-obsidian-800 dark:hover:bg-obsidian-700 text-xs font-bold" title="Next Month">
            <i data-lucide="chevron-right" class="w-4 h-4"></i>
          </button>

          <div class="ml-1">
            <div class="text-[10px] font-bold uppercase text-slate-400 leading-none mb-1">Month Days</div>
            <select ${dis} onchange="updateEcrMonthDays(this.value)" class="px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-mono font-bold ${disCls}">
              ${[24,25,26,27,28,29,30,31].map(d => `<option value="${d}" ${mDays === d ? 'selected' : ''}>${d} Days</option>`).join('')}
            </select>
          </div>

          <!-- Separate 53% to 85% EPF Wages Percentage Selectors (Guard S/G, Supervisor S/S, Company Employee) -->
          <div class="ml-1">
            <div class="text-[10px] font-bold uppercase text-blue-600 dark:text-blue-400 leading-none mb-1">Guard (S/G) EPF %</div>
            <select ${dis} onchange="updateEcrCategoryPct('sg', this.value)" title="Set Guard (S/G) EPF Wages as % of Earned Gross (53%–85%)" class="px-2.5 py-1.5 rounded-xl bg-blue-50 dark:bg-obsidian-950 border border-blue-400 text-xs font-mono font-extrabold text-blue-800 dark:text-blue-300 ${disCls}">
              ${pctRange.map(p => `<option value="${p}" ${pctCfg.sg === p ? 'selected' : ''}>${p}%</option>`).join('')}
            </select>
          </div>

          <div>
            <div class="text-[10px] font-bold uppercase text-purple-600 dark:text-purple-400 leading-none mb-1">Supervisor (S/S) %</div>
            <select ${dis} onchange="updateEcrCategoryPct('ss', this.value)" title="Set Supervisor (S/S) EPF Wages as % of Earned Gross (53%–85%)" class="px-2.5 py-1.5 rounded-xl bg-purple-50 dark:bg-obsidian-950 border border-purple-400 text-xs font-mono font-extrabold text-purple-800 dark:text-purple-300 ${disCls}">
              ${pctRange.map(p => `<option value="${p}" ${pctCfg.ss === p ? 'selected' : ''}>${p}%</option>`).join('')}
            </select>
          </div>

          <div>
            <div class="text-[10px] font-bold uppercase text-amber-700 dark:text-gold-400 leading-none mb-1">Company Emp %</div>
            <select ${dis} onchange="updateEcrCategoryPct('company', this.value)" title="Set Company / Office Employee EPF Wages as % of Earned Gross (53%–85%)" class="px-2.5 py-1.5 rounded-xl bg-amber-50 dark:bg-obsidian-950 border border-amber-400 text-xs font-mono font-extrabold text-amber-900 dark:text-gold-400 ${disCls}">
              ${pctRange.map(p => `<option value="${p}" ${pctCfg.company === p ? 'selected' : ''}>${p}%</option>`).join('')}
            </select>
          </div>

          <label class="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-200 dark:border-slate-800 ${isLocked ? 'opacity-60' : 'cursor-pointer'} text-xs font-bold">
            <input type="checkbox" ${cap15k ? 'checked' : ''} ${dis} onchange="toggleEcrCap15k(this.checked)" class="w-4 h-4 accent-amber-500" />
            <span>₹15,000 Cap</span>
          </label>
        </div>

        <!-- Action Buttons -->
        <div class="flex flex-wrap items-center gap-2">
          ${!isLocked ? `
            ${ecrDirtyCount > 0 ? `
              <button type="button" onclick="saveEcrSheetChanges()" class="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-gold-400 hover:from-gold-400 hover:to-amber-400 text-obsidian-950 text-xs font-extrabold shadow-md ring-2 ring-amber-400/50 inline-flex items-center gap-1.5 transition">
                <i data-lucide="save" class="w-3.5 h-3.5"></i> Save ECR (${ecrDirtyCount} unsaved)
              </button>
              <button type="button" onclick="discardUnsavedChanges('ecr')" class="px-3 py-2 rounded-xl bg-red-50 hover:bg-crimson-600 dark:bg-crimson-600/20 dark:hover:bg-crimson-600 text-crimson-700 hover:text-white dark:text-red-300 dark:hover:text-white border border-red-300 dark:border-crimson-600/40 text-xs font-bold inline-flex items-center gap-1 transition">
                <i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i> Undo
              </button>` : `
              <button type="button" onclick="saveEcrSheetChanges()" class="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition">
                <i data-lucide="check-circle-2" class="w-3.5 h-3.5"></i> ${sheet.lastSavedAt ? 'Saved (' + sheet.lastSavedAt + ')' : 'Save ECR'}
              </button>`}

            <button type="button" onclick="lockEcrAndSyncToPaymentSheet()" title="Finalize & Lock this month's EPF ECR and reflect exact EPF 12% cut on Payment Sheet" class="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold shadow inline-flex items-center gap-1.5 transition">
              <i data-lucide="lock" class="w-3.5 h-3.5"></i> Lock &amp; Sync to Payment Sheet
            </button>

            <button type="button" onclick="syncEcrFromMonthlyPayroll('${ecrSelectedMonth}', true)" title="Pull latest duties, Full/Earned Gross Wages & EPF toggles from Payment Sheet" class="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold shadow inline-flex items-center gap-1.5 transition">
              <i data-lucide="refresh-cw" class="w-3.5 h-3.5"></i> Refresh From Payment Sheet
            </button>

            <button type="button" onclick="openEcrAddEmployeeModal()" class="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition">
              <i data-lucide="user-plus" class="w-3.5 h-3.5"></i> + Add Employee
            </button>` : ''}

          <button type="button" onclick="openEcrPreviewModal()" class="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition">
            <i data-lucide="eye" class="w-3.5 h-3.5 text-gold-400"></i> Preview #~#
          </button>

          <button type="button" onclick="exportEcrExcel()" class="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1.5 transition">
            <i data-lucide="file-spreadsheet" class="w-3.5 h-3.5"></i> Excel
          </button>

          <button type="button" onclick="downloadEcrTxtFile()" class="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-gold-400 hover:from-gold-400 hover:to-amber-400 text-obsidian-950 text-xs font-extrabold shadow-md inline-flex items-center gap-1.5 transition">
            <i data-lucide="download" class="w-4 h-4"></i> Download EPFO .TXT
          </button>
        </div>
      </div>

      <!-- Search & Source Filter Strip -->
      <div class="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-2">
          <div class="relative w-64">
            <i data-lucide="search" class="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5 pointer-events-none"></i>
            <input id="ecr-search-input" type="text" value="${escapeHtml(ecrSearchQuery)}" oninput="handleSearchInput('ecr', this)" placeholder="Search Name, UAN, Site..." class="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-200 dark:border-slate-700 text-xs focus:border-amber-500 focus:outline-none" />
          </div>
          <div class="inline-flex rounded-xl bg-slate-100 dark:bg-obsidian-950 p-0.5 border border-slate-200 dark:border-slate-800 text-[11px] font-bold">
            <button type="button" onclick="ecrFilterSource='ALL'; renderMain()" class="px-2.5 py-1 rounded-lg ${ecrFilterSource === 'ALL' ? 'bg-amber-500 text-obsidian-950' : 'text-slate-600 dark:text-slate-400'}">All (${allRows.length})</button>
            <button type="button" onclick="ecrFilterSource='payroll'; renderMain()" class="px-2.5 py-1 rounded-lg ${ecrFilterSource === 'payroll' ? 'bg-blue-600 text-white' : 'text-slate-600 dark:text-slate-400'}">Site Staff (${siteEmpCount})</button>
            <button type="button" onclick="ecrFilterSource='company'; renderMain()" class="px-2.5 py-1 rounded-lg ${ecrFilterSource === 'company' ? 'bg-purple-600 text-white' : 'text-slate-600 dark:text-slate-400'}">Company Staff (${companyEmpCount})</button>
          </div>
          <select onchange="ecrFilterRegion=this.value; renderMain()" title="Inspect a specific region (Download .TXT always combines ALL regions together)" class="px-2.5 py-1.5 rounded-xl bg-purple-50 dark:bg-obsidian-950 border border-purple-300 dark:border-purple-500/40 text-[11px] font-bold text-purple-900 dark:text-purple-300">
            <option value="ALL" ${ecrFilterRegion==='ALL'?'selected':''}>All Regions Combined (${allRows.length})</option>
            ${Object.entries(ecrRegionCounts).map(([rg, cnt]) => `<option value="${escapeHtml(rg)}" ${ecrFilterRegion===rg?'selected':''}>${escapeHtml(rg)} (${cnt})</option>`).join('')}
          </select>
        </div>
        <div class="text-[11px] font-semibold ${issueCount > 0 ? 'text-crimson-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'}">
          ${issueCount > 0
            ? `⚠ ${issueCount} employee(s) need attention (12-digit UAN or wage/formula check) &bull; ${validCount} ready`
            : `✓ All ${validCount} employee record(s) validated & ready for EPFO Unified Portal upload`}
        </div>
      </div>
    </div>

    <!-- EPFO Challan KPI Summary Cards -->
    <div class="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-5">
      <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm">
        <div class="text-[10px] font-bold uppercase text-slate-500">Total EPF Members</div>
        <div class="font-display text-3xl font-bold text-slate-900 dark:text-white mt-0.5">${allRows.length}</div>
        <div class="text-[10px] text-slate-500 mt-0.5">${siteEmpCount} Site &bull; ${companyEmpCount} Office</div>
      </div>
      <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm">
        <div class="text-[10px] font-bold uppercase text-indigo-600 dark:text-indigo-400">Total EPF Wages</div>
        <div class="font-display text-2xl font-bold text-indigo-700 dark:text-indigo-300 mt-0.5 font-mono">₹${totEpfW.toLocaleString('en-IN')}</div>
        <div class="text-[10px] text-slate-500 mt-0.5">Gross: ₹${totGross.toLocaleString('en-IN')}</div>
      </div>
      <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm">
        <div class="text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-400">A/c 1 (EE 12% + Diff)</div>
        <div class="font-display text-2xl font-bold text-emerald-700 dark:text-emerald-300 mt-0.5 font-mono">₹${ac1.toLocaleString('en-IN')}</div>
        <div class="text-[10px] text-slate-500 mt-0.5">EE: ₹${totEeEpf.toLocaleString('en-IN')} + Diff: ₹${totErDiff.toLocaleString('en-IN')}</div>
      </div>
      <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm">
        <div class="text-[10px] font-bold uppercase text-blue-600 dark:text-blue-400">A/c 10 (EPS 8.33%)</div>
        <div class="font-display text-2xl font-bold text-blue-700 dark:text-blue-300 mt-0.5 font-mono">₹${ac10.toLocaleString('en-IN')}</div>
        <div class="text-[10px] text-slate-500 mt-0.5">A/c 2: ₹${ac2} &bull; A/c 21: ₹${ac21}</div>
      </div>
      <div class="col-span-2 lg:col-span-1 bg-gradient-to-br from-amber-50 to-amber-100/70 dark:from-gold-400/15 dark:to-obsidian-900 rounded-2xl p-4 border border-amber-300 dark:border-gold-400/40 shadow-sm">
        <div class="text-[10px] font-extrabold uppercase text-amber-800 dark:text-gold-400">Est. Total EPFO Challan</div>
        <div class="font-display text-2xl font-bold text-slate-950 dark:text-gold-400 mt-0.5 font-mono">₹${grandChallan.toLocaleString('en-IN')}</div>
        <div class="text-[10px] text-amber-900/80 dark:text-slate-300 mt-0.5">A/c 1 + 10 + 2 + 21 (Due 15th)</div>
      </div>
    </div>

    <!-- Consolidated Editable EPFO ECR Table (Exact 11 Official Fields Only) -->
    <div class="bg-white dark:bg-obsidian-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
      <div class="px-4 py-3 bg-slate-50 dark:bg-obsidian-950 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div class="font-bold text-slate-700 dark:text-slate-200">
          Exact 11 EPFO ECR 2.0 Columns — <span class="text-amber-700 dark:text-gold-400">${formatMonthLabel(ecrSelectedMonth)}</span>
          <span class="ml-2 text-[10px] font-mono text-slate-500">[S/G: ${pctCfg.sg}% &bull; S/S: ${pctCfg.ss}% &bull; Company: ${pctCfg.company}%]</span>
        </div>
        <div class="text-slate-500 dark:text-slate-400">
          <strong>Rule (${mDays}d EPF):</strong> Duties &ge; ${mDays}d &rarr; <strong>Full Gross</strong> (0 NCP) &bull; Duties &lt; ${mDays}d &rarr; <strong>Earned Gross</strong> &bull; Auto-updates when Payment Sheet is saved.
        </div>
      </div>

      <div id="ecr-table-scroll" class="overflow-x-auto">
        <table class="w-full border-collapse text-left">
          <thead class="bg-slate-100 dark:bg-obsidian-950 border-b border-slate-200 dark:border-slate-800 text-[10px] uppercase font-bold text-slate-600 dark:text-slate-300">
            <tr>
              <th class="px-2 py-2.5 text-center">#</th>
              <th class="sticky-col bg-slate-100 dark:bg-obsidian-950 px-2.5 py-2.5 border-r border-slate-200 dark:border-slate-800">Member Name &amp; Site/Dept</th>
              <th class="px-1.5 py-2.5">UAN (12-Digit)</th>
              <th class="px-1.5 py-2.5 text-right text-amber-700 dark:text-gold-400">Gross Wages</th>
              <th class="px-1.5 py-2.5 text-right text-indigo-700 dark:text-indigo-400">EPF Wages</th>
              <th class="px-1.5 py-2.5 text-right">EPS Wages</th>
              <th class="px-1.5 py-2.5 text-right">EDLI Wages</th>
              <th class="px-1.5 py-2.5 text-right text-emerald-700 dark:text-emerald-400">EPF 12% (EE)</th>
              <th class="px-1.5 py-2.5 text-right text-blue-700 dark:text-blue-400">EPS 8.33% (ER)</th>
              <th class="px-1.5 py-2.5 text-right text-purple-700 dark:text-purple-400">Diff 3.67% (ER)</th>
              <th class="px-1.5 py-2.5 text-center">NCP Days</th>
              <th class="px-1.5 py-2.5 text-right">Refund</th>
              <th class="px-1.5 py-2.5 text-center">58+ / ↻ / Del</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml || `
              <tr>
                <td colspan="13" class="p-10 text-center">
                  <div class="text-sm font-bold text-slate-700 dark:text-slate-200">No EPF-enabled employees found for ${formatMonthLabel(ecrSelectedMonth)}</div>
                  <p class="text-xs text-slate-500 mt-1 mb-4">Turn ON "EPF" in Payment Sheet / Guard Directory and click <strong>Sync From Payment Sheet</strong>, or add your company staff using <strong>+ Add Employee</strong>.</p>
                  <div class="flex items-center justify-center gap-2">
                    <button type="button" onclick="syncEcrFromMonthlyPayroll('${ecrSelectedMonth}', true)" class="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold">↻ Sync From Payment Sheet</button>
                    <button type="button" onclick="openEcrAddEmployeeModal()" class="px-4 py-2 rounded-xl bg-amber-500 hover:bg-gold-400 text-obsidian-950 text-xs font-extrabold">+ Add Employee</button>
                  </div>
                </td>
              </tr>`}
          </tbody>
          ${allRows.length ? `
          <tfoot class="bg-amber-50/90 dark:bg-obsidian-950 border-t-2 border-slate-300 dark:border-slate-700 font-bold text-xs">
            <tr>
              <td colspan="3" class="px-3 py-2.5 text-right uppercase text-slate-700 dark:text-slate-300">Monthly Totals (${allRows.length} Staff):</td>
              <td class="px-2 py-2.5 text-right font-mono">₹${totGross.toLocaleString('en-IN')}</td>
              <td class="px-2 py-2.5 text-right font-mono text-indigo-700 dark:text-indigo-300">₹${totEpfW.toLocaleString('en-IN')}</td>
              <td class="px-2 py-2.5 text-right font-mono">₹${totEpsW.toLocaleString('en-IN')}</td>
              <td class="px-2 py-2.5 text-right font-mono">₹${totEdliW.toLocaleString('en-IN')}</td>
              <td class="px-2 py-2.5 text-right font-mono text-emerald-700 dark:text-emerald-300">₹${totEeEpf.toLocaleString('en-IN')}</td>
              <td class="px-2 py-2.5 text-right font-mono text-blue-700 dark:text-blue-300">₹${totErEps.toLocaleString('en-IN')}</td>
              <td class="px-2 py-2.5 text-right font-mono text-purple-700 dark:text-purple-300">₹${totErDiff.toLocaleString('en-IN')}</td>
              <td class="px-2 py-2.5 text-center font-mono">${totNcp}</td>
              <td class="px-2 py-2.5 text-right font-mono">₹${totRef.toLocaleString('en-IN')}</td>
              <td class="px-2 py-2.5"></td>
            </tr>
          </tfoot>` : ''}
        </table>
      </div>
    </div>
  `;
}

// =========================================================================
// MODULE 10: OFFICIAL ESIC EMPLOYER PORTAL EXCEL GENERATOR (MONTH-WISE)
// Fetches Earned Wages & Paid Days directly from Payment Sheet across all sites
// Exact 6 Official ESIC MC_Template Columns + Challan (0.75% EE + 3.25% ER)
// =========================================================================
const ESIC_REASON_CODES = [
  { code: 0,  label: '0 — Working / NA' },
  { code: 1,  label: '1 — On Leave' },
  { code: 2,  label: '2 — Left Service' },
  { code: 3,  label: '3 — Retired' },
  { code: 4,  label: '4 — Out of Coverage (>₹21k)' },
  { code: 5,  label: '5 — Expired' },
  { code: 6,  label: '6 — Non Implemented Area' },
  { code: 7,  label: '7 — Immediate Employer' },
  { code: 8,  label: '8 — Suspension of Work' },
  { code: 9,  label: '9 — Strike / Lockout' },
  { code: 10, label: '10 — Retrenchment' },
  { code: 11, label: '11 — No Work' },
  { code: 12, label: '12 — Not This Employer' },
  { code: 13, label: '13 — Duplicate IP' }
];
const ESIC_LWD_REQUIRED_CODES = new Set([2, 3, 5, 10]);

function sanitizeEsicIp(raw) {
  return String(raw || '').replace(/\D/g, '').slice(0, 10);
}

function sanitizeEsicName(raw) {
  return String(raw || '')
    .toUpperCase()
    .replace(/[^A-Z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatEsicLwd(isoOrDmy) {
  const s = String(isoOrDmy || '').trim();
  if (!s) return '';
  // YYYY-MM-DD -> DD-MM-YYYY (exact ESIC Employer Portal format)
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return `${m[3]}-${m[2]}-${m[1]}`;
  // DD-MM-YYYY or DD/MM/YYYY -> DD-MM-YYYY
  m = s.match(/^(\d{2})[-\/](\d{2})[-\/](\d{4})$/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  return s;
}

function esicLwdToIso(dmy) {
  const s = String(dmy || '').trim();
  if (!s) return '';
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return s;
  m = s.match(/^(\d{2})[-\/](\d{2})[-\/](\d{4})$/);
  if (m) return `${m[3]}-${m[2]}-${m[1]}`;
  return '';
}

function calcEsicRowContributions(row, maxDays = 31) {
  const paidDays = Math.max(0, Math.min(maxDays, Math.round(Number(row.paidDays) || 0)));
  const earnedWages = paidDays === 0 ? 0 : Math.max(0, Math.round(Number(row.earnedWages) || 0));
  let reasonCode = Math.max(0, Math.min(13, parseInt(row.reasonCode, 10) || 0));
  if (paidDays > 0 && reasonCode !== 0) reasonCode = 0;
  const lastWorkingDay = ESIC_LWD_REQUIRED_CODES.has(reasonCode) ? formatEsicLwd(row.lastWorkingDay || '') : '';
  const rates = getPayrollRates();
  const eeRate = rates.esicRate || 0.75;
  const erRate = rates.employerEsicRate || 3.25;
  const eeEsic = earnedWages > 0 ? Math.ceil(Number(((earnedWages * eeRate) / 100).toFixed(6))) : 0;
  const erEsic = earnedWages > 0 ? Math.ceil(Number(((earnedWages * erRate) / 100).toFixed(6))) : 0;
  return {
    paidDays,
    earnedWages,
    reasonCode,
    lastWorkingDay,
    eeEsic,
    erEsic,
    totalEsic: eeEsic + erEsic
  };
}

function validateEsicRow(row, maxDays = 31) {
  const issues = [];
  const ip = sanitizeEsicIp(row.ipNumber);
  const name = sanitizeEsicName(row.name);
  const c = calcEsicRowContributions(row, maxDays);

  if (ip.length !== 10) issues.push('10-digit IP No. required');
  if (!name) issues.push('IP Name missing');
  if (c.paidDays < 0 || c.paidDays > maxDays) issues.push(`Days must be 0–${maxDays}`);
  if (c.paidDays === 0) {
    if (c.reasonCode < 1 || c.reasonCode > 13) issues.push('Reason Code (1–13) required for 0 days');
    if (ESIC_LWD_REQUIRED_CODES.has(c.reasonCode) && !/^\d{2}\/\d{2}\/\d{4}$/.test(c.lastWorkingDay)) {
      issues.push('Last Working Day (DD/MM/YYYY) required');
    }
  } else {
    if (c.earnedWages <= 0) issues.push('Earned Wages is ₹0 for paid days > 0');
  }
  return issues;
}

function gatherMonthlyEsicStaffFromPayroll(month) {
  if (typeof consolidateMultiSitePaymentSheetsForMonth === 'function') {
    consolidateMultiSitePaymentSheetsForMonth(month, { forceSyncAttendance: false, createMissingSheets: true, saveIfChanged: false });
  }
  const calDays = daysInMonth(month);
  const byPk = new Map();
  const disabledOnPayrollPks = new Set();

  (state.sites || []).forEach(site => {
    let ps = (state.paymentSheets || []).find(x => x.siteId === site.id && x.month === month);
    if (!ps) {
      const hasAtt = (state.sheets || []).some(sh => sh.siteId === site.id && sh.month === month && (sh.guards || []).length > 0);
      if (hasAtt) {
        ps = getOrCreatePaymentSheet(site.id, month, true);
      }
    }
    if (!ps) return;
    const psDays = Math.max(1, Number(ps.monthDays) || calDays);

    (ps.rows || []).forEach(pRow => {
      const calc = computePaymentRowAmounts(pRow, psDays);
      if (!calc.esicOn && calc.esicAmt <= 0) {
        disabledOnPayrollPks.add(pRow.pk);
        return;
      }
      const p = getPersonnelByPK(pRow.pk) || { pk: pRow.pk, name: 'Unknown Staff', code: '', esicNo: '', rank: 'S/G', leaveDate: '', status: 'Active' };
      const wd = Math.max(0, Number(pRow.workDays) || 0);
      const earnedWages = Math.max(0, Math.round(calc.earned));

      const bd = (typeof getPaymentRowSiteBreakdown === 'function')
        ? getPaymentRowSiteBreakdown(pRow, site.id, month)
        : { breakdown: [{ siteId: site.id, siteName: site.name, days: wd }] };
      const rowSiteNames = Array.from(new Set((bd.breakdown || []).map(b => b.siteName || site.name).filter(Boolean)));
      const rowRegions = Array.from(new Set((bd.breakdown || []).map(b => getSiteRegion(b.siteId || site.id)).filter(Boolean)));
      if (!rowSiteNames.length) rowSiteNames.push(site.name);
      if (!rowRegions.length) rowRegions.push(getSiteRegion(site));

      if (!byPk.has(pRow.pk)) {
        byPk.set(pRow.pk, {
          pk: pRow.pk,
          code: p.code || '',
          ipNumber: sanitizeEsicIp(p.esicNo || ''),
          name: sanitizeEsicName(p.name || 'UNKNOWN STAFF'),
          dept: rowSiteNames.join(' + '),
          region: rowRegions.join(' + '),
          regions: [...rowRegions],
          rank: p.rank || 'S/G',
          source: 'payroll',
          rawWorkDays: wd,
          earnedWages: earnedWages,
          leaveDate: p.leaveDate || '',
          status: p.status || 'Active',
          sites: [...rowSiteNames]
        });
      } else {
        const agg = byPk.get(pRow.pk);
        agg.rawWorkDays += wd;
        agg.earnedWages += earnedWages;
        rowSiteNames.forEach(sn => {
          if (!agg.sites.includes(sn)) agg.sites.push(sn);
        });
        rowRegions.forEach(rg => {
          if (!agg.regions.includes(rg)) agg.regions.push(rg);
        });
        agg.dept = agg.sites.join(' + ');
        agg.region = agg.regions.join(' + ');
      }
    });
  });

  // Also catch any ESIC-enabled guard freshly added to ANY branch's Attendance sheet (e.g. Patna) before Sync Attendance was clicked
  (state.sheets || []).forEach(sh => {
    if (sh.month !== month) return;
    const site = (state.sites || []).find(s => s.id === sh.siteId);
    if (!site) return;
    const dim = Math.max(1, getSiteAttendanceSlots(site, month).totalDays || calDays);
    (sh.guards || []).map(resolveGuard).forEach(g => {
      if (byPk.has(g.pk) || disabledOnPayrollPks.has(g.pk)) return;
      const p = getPersonnelByPK(g.pk);
      if (!p || !p.esicEnabled) return;
      const attInfo = (typeof getGuardMonthlySiteDuties === 'function')
        ? getGuardMonthlySiteDuties(g.pk, month)
        : { totalDuties: computeGuardRow(g).totalDuties, breakdown: [{ siteId: site.id, siteName: site.name, days: computeGuardRow(g).totalDuties }] };
      const sal = Math.max(0, Math.round(Number(p.monthlySalary) || 0));
      const earned = Math.round((attInfo.totalDuties / dim) * sal);
      const sNames = Array.from(new Set(attInfo.breakdown.map(b => b.siteName || site.name)));
      const rNames = Array.from(new Set(attInfo.breakdown.map(b => getSiteRegion(b.siteId || site.id))));
      byPk.set(g.pk, {
        pk: g.pk,
        code: p.code || '',
        ipNumber: sanitizeEsicIp(p.esicNo || ''),
        name: sanitizeEsicName(p.name || 'UNKNOWN STAFF'),
        dept: sNames.join(' + ') || site.name,
        region: rNames.join(' + ') || getSiteRegion(site),
        regions: rNames.length ? rNames : [getSiteRegion(site)],
        rank: p.rank || 'S/G',
        source: 'payroll',
        rawWorkDays: attInfo.totalDuties,
        earnedWages: earned,
        leaveDate: p.leaveDate || '',
        status: p.status || 'Active',
        sites: sNames.length ? sNames : [site.name]
      });
    });
  });

  const rows = [];
  byPk.forEach(item => {
    disabledOnPayrollPks.delete(item.pk);
    const paidDays = Math.max(0, Math.min(calDays, Math.round(item.rawWorkDays)));
    const earnedWages = paidDays === 0 ? 0 : Math.max(0, Math.round(item.earnedWages));
    let reasonCode = 0;
    let lastWorkingDay = '';
    if (paidDays === 0) {
      if (item.status === 'Left Site' || item.leaveDate) {
        reasonCode = 2; // Left Service
        lastWorkingDay = formatEsicLwd(item.leaveDate || '');
      } else {
        reasonCode = 1; // On Leave
      }
    }
    rows.push({
      rowId: `esic-${item.pk}`,
      pk: item.pk,
      code: item.code,
      ipNumber: item.ipNumber,
      name: item.name,
      dept: item.dept,
      region: item.region || DEFAULT_OPERATIONAL_REGION,
      rank: item.rank,
      source: 'payroll',
      rawWorkDays: Math.round(item.rawWorkDays * 10) / 10,
      paidDays,
      earnedWages,
      reasonCode,
      lastWorkingDay,
      userEdited: false
    });
  });

  rows._disabledOnPayrollPks = disabledOnPayrollPks;
  return rows;
}

function buildEsicRowFromOfficeStaff(emp, calDays) {
  const paidDays = Math.max(0, Math.min(calDays, Math.round(Number(emp.paidDays ?? calDays))));
  const earnedWages = paidDays === 0 ? 0 : Math.max(0, Math.round(Number(emp.earnedWages ?? 15000)));
  const reasonCode = paidDays === 0 ? Math.max(1, Math.min(13, parseInt(emp.reasonCode, 10) || 1)) : 0;
  const lastWorkingDay = ESIC_LWD_REQUIRED_CODES.has(reasonCode) ? formatEsicLwd(emp.lastWorkingDay || '') : '';
  return {
    rowId: `esic-off-${emp.id}`,
    officeId: emp.id,
    pk: '',
    code: 'OFFICE',
    ipNumber: sanitizeEsicIp(emp.ipNumber || ''),
    name: sanitizeEsicName(emp.name || ''),
    dept: emp.dept || 'Head Office',
    rank: 'OFFICE',
    source: 'company',
    paidDays,
    earnedWages,
    reasonCode,
    lastWorkingDay,
    userEdited: false
  };
}

function getOrCreateEsicSheet(month, autoSyncIfNew = true) {
  ensureStateCollections(state);
  let sheet = state.esicSheets.find(s => s.month === month);
  if (!sheet) {
    const calDays = daysInMonth(month);
    const payrollRows = autoSyncIfNew ? gatherMonthlyEsicStaffFromPayroll(month) : [];
    const officeRows = (state.esicOfficeStaff || [])
      .filter(emp => emp.autoInclude !== false)
      .map(emp => buildEsicRowFromOfficeStaff(emp, calDays));

    sheet = {
      id: `esic-${month}`,
      month,
      monthDays: calDays,
      locked: false,
      lockedBy: null,
      lockedAt: '',
      lastSyncedAt: formatChangeTimestamp(new Date()),
      lastSavedAt: '',
      rows: [...payrollRows, ...officeRows]
    };
    state.esicSheets.push(sheet);
  }
  return sheet;
}

function autoRefreshEsicFromPayroll(month, options = {}) {
  ensureStateCollections(state);
  const { onlyIfSheetExists = true } = options;
  let sheet = state.esicSheets.find(s => s.month === month);
  if (!sheet) {
    if (onlyIfSheetExists) return { skipped: true, reason: 'no-sheet', added: 0, updated: 0, removed: 0 };
    sheet = getOrCreateEsicSheet(month, false);
  }
  if (sheet.locked) return { skipped: true, reason: 'locked', added: 0, updated: 0, removed: 0 };

  const calDays = daysInMonth(month);
  sheet.monthDays = calDays;
  const freshPayroll = gatherMonthlyEsicStaffFromPayroll(month);
  const disabledPks = freshPayroll._disabledOnPayrollPks || new Set();
  let added = 0, updated = 0, removed = 0;

  const beforeLen = (sheet.rows || []).length;
  sheet.rows = (sheet.rows || []).filter(r => {
    if (r.source === 'payroll' && r.pk && disabledPks.has(r.pk)) return false;
    return true;
  });
  removed = beforeLen - sheet.rows.length;

  freshPayroll.forEach(freshRow => {
    const existing = sheet.rows.find(r => (r.pk && r.pk === freshRow.pk) || r.rowId === freshRow.rowId);
    if (!existing) {
      sheet.rows.push(freshRow);
      added++;
    } else {
      existing.name = freshRow.name || existing.name;
      existing.code = freshRow.code || existing.code;
      existing.ipNumber = freshRow.ipNumber || existing.ipNumber || '';
      existing.dept = freshRow.dept;
      existing.region = freshRow.region || DEFAULT_OPERATIONAL_REGION;
      existing.rank = freshRow.rank;
      existing.rawWorkDays = freshRow.rawWorkDays;
      existing.paidDays = freshRow.paidDays;
      existing.earnedWages = freshRow.earnedWages;
      if (freshRow.paidDays > 0) {
        existing.reasonCode = 0;
        existing.lastWorkingDay = '';
      } else if (!existing.reasonCode || existing.reasonCode === 0) {
        existing.reasonCode = freshRow.reasonCode;
        existing.lastWorkingDay = existing.lastWorkingDay || freshRow.lastWorkingDay;
      }
      updated++;
    }
  });

  (state.esicOfficeStaff || []).filter(emp => emp.autoInclude !== false).forEach(emp => {
    const exists = sheet.rows.some(r => r.officeId === emp.id || (emp.ipNumber && sanitizeEsicIp(r.ipNumber) === sanitizeEsicIp(emp.ipNumber)));
    if (!exists) {
      sheet.rows.push(buildEsicRowFromOfficeStaff(emp, calDays));
      added++;
    }
  });

  sheet.lastSyncedAt = formatChangeTimestamp(new Date());
  return { skipped: false, added, updated, removed };
}

function syncEsicFromMonthlyPayroll(month = esicSelectedMonth, showNotice = true) {
  const sheet = getOrCreateEsicSheet(month, false);
  if (sheet.locked) { showToast('This ESIC sheet is locked. Unlock as Admin to refresh.', 'error'); return; }
  const hadDirty = esicDirtyCount > 0;
  if (hadDirty) ensureDirtySnapshot('esic');
  const res = autoRefreshEsicFromPayroll(month, { onlyIfSheetExists: false });
  if (hadDirty) {
    esicDirtyCount++;
  } else {
    sheet.lastSavedAt = formatChangeTimestamp(new Date());
    saveState();
  }
  renderMain();
  if (showNotice) {
    showToast(
      `Refreshed ${formatMonthLabel(month)} ESIC Return from Payment Sheet: ${res.updated} updated, ${res.added} added${res.removed ? `, ${res.removed} removed` : ''}.`,
      'success'
    );
  }
}

function changeEsicMonth(newMonth) {
  if (!newMonth || newMonth === esicSelectedMonth) return;
  guardUnsavedChanges(`switch ESIC to ${formatMonthLabel(newMonth)}`, () => {
    esicSelectedMonth = newMonth;
    renderMain();
  });
}

function shiftEsicMonth(delta) {
  changeEsicMonth(shiftMonth(esicSelectedMonth, delta));
}

function updateEsicCell(rowId, field, rawValue) {
  const sheet = getOrCreateEsicSheet(esicSelectedMonth, true);
  if (sheet.locked) { showToast('ESIC Return is locked! Unlock as Admin first.', 'error'); return; }
  ensureDirtySnapshot('esic');
  const row = sheet.rows.find(r => r.rowId === rowId);
  if (!row) return;
  const calDays = daysInMonth(sheet.month);
  row.userEdited = true;

  if (field === 'ipNumber') {
    row.ipNumber = sanitizeEsicIp(rawValue);
    if (row.pk) {
      const p = getPersonnelByPK(row.pk);
      if (p) p.esicNo = row.ipNumber;
    } else if (row.officeId) {
      const off = (state.esicOfficeStaff || []).find(x => x.id === row.officeId);
      if (off) off.ipNumber = row.ipNumber;
    }
  } else if (field === 'name') {
    row.name = sanitizeEsicName(rawValue);
  } else if (field === 'paidDays') {
    const d = Math.max(0, Math.min(calDays, Math.round(Number(rawValue) || 0)));
    row.paidDays = d;
    if (d === 0) {
      row.earnedWages = 0;
      if (!row.reasonCode || Number(row.reasonCode) === 0) row.reasonCode = 1;
    } else {
      row.reasonCode = 0;
      row.lastWorkingDay = '';
    }
  } else if (field === 'earnedWages') {
    const w = Math.max(0, Math.round(Number(rawValue) || 0));
    row.earnedWages = (Number(row.paidDays) || 0) === 0 ? 0 : w;
  } else if (field === 'reasonCode') {
    const code = Math.max(0, Math.min(13, parseInt(rawValue, 10) || 0));
    row.reasonCode = code;
    if (code > 0) {
      row.paidDays = 0;
      row.earnedWages = 0;
    }
    if (!ESIC_LWD_REQUIRED_CODES.has(code)) {
      row.lastWorkingDay = '';
    }
  } else if (field === 'lastWorkingDay') {
    row.lastWorkingDay = formatEsicLwd(rawValue);
  }

  esicDirtyCount++;
  renderMain();
}

function removeEsicRow(rowId) {
  const sheet = getOrCreateEsicSheet(esicSelectedMonth, true);
  if (sheet.locked) { showToast('ESIC Return is locked! Unlock as Admin first.', 'error'); return; }
  const row = sheet.rows.find(r => r.rowId === rowId);
  if (!row) return;
  if (!confirm(`Remove "${row.name}" from ${formatMonthLabel(esicSelectedMonth)} ESIC Return?`)) return;
  ensureDirtySnapshot('esic');
  sheet.rows = sheet.rows.filter(r => r.rowId !== rowId);
  if (row.officeId) {
    const removeFuture = confirm(`Also stop auto-including "${row.name}" (Company Staff) in future ESIC months?`);
    if (removeFuture) {
      state.esicOfficeStaff = (state.esicOfficeStaff || []).filter(x => x.id !== row.officeId);
    }
  }
  esicDirtyCount++;
  renderMain();
  showToast(`${row.name} removed from ${formatMonthLabel(esicSelectedMonth)} ESIC Return.`, 'info');
}

function saveEsicSheetChanges(silent = false) {
  const sheet = getOrCreateEsicSheet(esicSelectedMonth, true);
  const nowLabel = formatChangeTimestamp(new Date());
  sheet.lastSavedAt = nowLabel;
  sheet.lastSavedBy = currentUser ? currentUser.name : 'Staff';
  esicDirtyCount = 0;
  recordPortalChange('ESIC Excel', `Saved ${formatMonthLabel(esicSelectedMonth)} ESIC Return (${sheet.rows.length} IPs)`);
  saveState();
  if (!silent) {
    renderMain();
    showToast(`${formatMonthLabel(esicSelectedMonth)} ESIC Return saved & synced to cloud!`, 'success');
  }
}

function syncLockedEsicToPaymentSheets(sheet) {
  if (!sheet) return { updatedGuards: 0, updatedSheets: 0 };
  const calDays = daysInMonth(sheet.month);
  const monthPaySheets = (state.paymentSheets || []).filter(ps => ps.month === sheet.month);
  let updatedGuards = 0;
  const touchedSheetIds = new Set();

  (sheet.rows || []).forEach(r => {
    if (!r.pk) return;
    const c = calcEsicRowContributions(r, calDays);
    const matches = [];
    monthPaySheets.forEach(ps => {
      const pRow = (ps.rows || []).find(x => x.pk === r.pk);
      if (pRow) matches.push({ ps, pRow });
    });
    if (!matches.length) {
      const p = getPersonnelByPK(r.pk);
      if (p && p.siteId) {
        const ps = getOrCreatePaymentSheet(p.siteId, sheet.month, true);
        const pRow = ps ? (ps.rows || []).find(x => x.pk === r.pk) : null;
        if (pRow) matches.push({ ps, pRow });
      }
    }
    if (!matches.length) return;
    matches.sort((a, b) => (Number(b.pRow.workDays) || 0) - (Number(a.pRow.workDays) || 0));
    matches.forEach((m, idx) => {
      m.pRow.esicEnabled = true;
      if (idx === 0) {
        m.pRow.esicOverride = c.eeEsic;
        m.pRow.esicSyncedFromSheet = true;
      } else {
        m.pRow.esicOverride = 0;
        m.pRow.esicSyncedFromSheet = true;
      }
      touchedSheetIds.add(m.ps.id);
    });
    updatedGuards++;
  });

  return { updatedGuards, updatedSheets: touchedSheetIds.size };
}

function lockEsicAndSyncToPaymentSheet() {
  const sheet = getOrCreateEsicSheet(esicSelectedMonth, true);
  if (sheet.locked) { showToast('This ESIC Return is already locked.', 'info'); return; }
  if (!(sheet.rows || []).length) { showToast('No employees in this month\'s ESIC sheet to lock.', 'error'); return; }

  const calDays = daysInMonth(esicSelectedMonth);
  const build = buildEsicUploadRows(esicSelectedMonth);
  const siteStaffCount = sheet.rows.filter(r => Boolean(r.pk)).length;
  const totEe = sheet.rows.reduce((s, r) => s + calcEsicRowContributions(r, calDays).eeEsic, 0);

  let msg = `LOCK ESIC RETURN & REFLECT ON PAYMENT SHEET (${formatMonthLabel(esicSelectedMonth)})?\n\n`;
  msg += `• Total ESIC IPs: ${sheet.rows.length} (${siteStaffCount} Site Staff)\n`;
  msg += `• Total Employee ESIC 0.75% Cut: ₹${totEe.toLocaleString('en-IN')}\n\n`;
  msg += `Confirm karne par:\n1. Yeh ESIC Return LOCK ho jayegi.\n2. Sabhi site staff ka exact ESIC 0.75% cut automatically ${formatMonthLabel(esicSelectedMonth)} ki Payment Sheet mein reflect ho jayega!`;
  if (build.warnings.length > 0) {
    msg += `\n\n⚠ Warning: ${build.warnings.length} validation warning(s) hain (e.g., ${build.warnings[0]}). Phir bhi lock karein?`;
  }
  if (!confirm(msg)) return;

  const nowLabel = formatChangeTimestamp(new Date());
  sheet.locked = true;
  sheet.lockedBy = currentUser ? currentUser.name : 'Admin';
  sheet.lockedAt = nowLabel;
  sheet.lastSavedAt = nowLabel;
  sheet.lastSavedBy = sheet.lockedBy;

  const syncStats = syncLockedEsicToPaymentSheets(sheet);
  state.lastPaymentSavedAt = nowLabel;
  esicDirtyCount = 0;

  recordPortalChange('ESIC Excel', `Locked ${formatMonthLabel(esicSelectedMonth)} ESIC Return & synced cut to Payment Sheet (${syncStats.updatedGuards} staff)`);
  saveState();
  renderMain();
  showToast(`ESIC Return Locked! ${syncStats.updatedGuards} guard(s) ka exact ESIC cut ${formatMonthLabel(esicSelectedMonth)} ki Payment Sheet mein reflect ho gaya!`, 'success');
}

// ---- Modal 22: Add Company Staff / Existing Guard to ESIC ----
function openEsicAddEmployeeModal() {
  const sheet = getOrCreateEsicSheet(esicSelectedMonth, true);
  if (sheet.locked) { showToast('ESIC Return is locked! Unlock as Admin first.', 'error'); return; }
  const calDays = daysInMonth(esicSelectedMonth);
  document.getElementById('esic-add-modal-sub').textContent = `Target Month: ${formatMonthLabel(esicSelectedMonth)} (${calDays} days) — ESIC calculated on Earned Wages`;
  document.getElementById('esic-emp-mdays-lbl').textContent = calDays;
  document.getElementById('esic-emp-name').value = '';
  document.getElementById('esic-emp-ip').value = '';
  document.getElementById('esic-emp-dept').value = 'Head Office';
  document.getElementById('esic-emp-days').value = calDays;
  document.getElementById('esic-emp-days').max = calDays;
  document.getElementById('esic-emp-wages').value = 15000;
  document.getElementById('esic-emp-reason').value = '0';
  document.getElementById('esic-emp-lwd').value = '';
  document.getElementById('esic-emp-auto-future').checked = true;
  document.getElementById('esic-existing-search').value = '';
  filterEsicExistingGuardSelect('');
  switchEsicAddMode('company');
  previewEsicAddModalCalc();
  openModal('modal-esic-add-emp');
}

function switchEsicAddMode(mode) {
  const isCompany = (mode === 'company');
  document.getElementById('esic-add-panel-company').classList.toggle('hidden', !isCompany);
  document.getElementById('esic-add-panel-existing').classList.toggle('hidden', isCompany);
  document.getElementById('esic-add-tab-company').className = isCompany
    ? 'py-2 rounded-lg bg-purple-600 text-white shadow transition'
    : 'py-2 rounded-lg text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition';
  document.getElementById('esic-add-tab-existing').className = !isCompany
    ? 'py-2 rounded-lg bg-blue-600 text-white shadow transition'
    : 'py-2 rounded-lg text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition';
}

function previewEsicAddModalCalc() {
  const calDays = daysInMonth(esicSelectedMonth);
  const paidDays = Math.max(0, Math.min(calDays, Math.round(Number(document.getElementById('esic-emp-days')?.value) || 0)));
  const wages = paidDays === 0 ? 0 : Math.max(0, Math.round(Number(document.getElementById('esic-emp-wages')?.value) || 0));
  const rates = getPayrollRates();
  const ee = wages > 0 ? Math.ceil(Number(((wages * (rates.esicRate || 0.75)) / 100).toFixed(6))) : 0;
  const er = wages > 0 ? Math.ceil(Number(((wages * (rates.employerEsicRate || 3.25)) / 100).toFixed(6))) : 0;
  const box = document.getElementById('esic-add-calc-preview');
  if (box) {
    box.innerHTML = `Paid Days: ${paidDays}/${calDays}d | Earned Wages: ₹${wages.toLocaleString('en-IN')} | EE ${rates.esicRate}%: ₹${ee} | ER ${rates.employerEsicRate}%: ₹${er} | Total 4%: ₹${ee + er}`;
  }
}

function filterEsicExistingGuardSelect(q) {
  const sheet = getOrCreateEsicSheet(esicSelectedMonth, true);
  const alreadyPks = new Set(sheet.rows.map(r => r.pk).filter(Boolean));
  const term = (q || '').trim().toLowerCase();
  const list = (state.personnel || []).filter(p => {
    if (alreadyPks.has(p.pk)) return false;
    if (!term) return true;
    return `${p.name || ''} ${p.code || ''} ${p.esicNo || ''}`.toLowerCase().includes(term);
  });
  const sel = document.getElementById('esic-existing-select');
  if (!sel) return;
  sel.innerHTML = list.length
    ? list.map(p => {
        const sName = state.sites.find(s => s.id === p.siteId)?.name || 'Unassigned';
        return `<option value="${p.pk}">${escapeHtml(p.name)} (${escapeHtml(p.code || '—')}) • ${escapeHtml(sName)} • IP: ${escapeHtml(p.esicNo || 'Not Set')}</option>`;
      }).join('')
    : '<option value="">All matching staff are already in this month\'s ESIC sheet</option>';
}

function submitAddExistingGuardToEsic() {
  const sheet = getOrCreateEsicSheet(esicSelectedMonth, true);
  if (sheet.locked) { showToast('ESIC Return is locked! Unlock as Admin first.', 'error'); return; }
  const pk = document.getElementById('esic-existing-select')?.value;
  if (!pk) { showToast('Select a guard/supervisor first.', 'error'); return; }
  const p = getPersonnelByPK(pk);
  if (!p) return;
  ensureDirtySnapshot('esic');
  const calDays = daysInMonth(esicSelectedMonth);

  if (document.getElementById('esic-existing-enable-flag')?.checked) {
    p.esicEnabled = true;
  }

  let rawWorkDays = calDays;
  let earnedWages = Math.max(0, Math.round(Number(p.monthlySalary) || 0));
  const ps = (state.paymentSheets || []).find(x => x.month === esicSelectedMonth && (x.rows || []).some(r => r.pk === pk));
  if (ps) {
    const pr = ps.rows.find(r => r.pk === pk);
    if (pr) {
      const psDays = Math.max(1, Number(ps.monthDays) || calDays);
      rawWorkDays = Math.max(0, Number(pr.workDays) || 0);
      const c = computePaymentRowAmounts(pr, psDays);
      earnedWages = Math.max(0, Math.round(c.earned));
    }
  }
  const paidDays = Math.max(0, Math.min(calDays, Math.round(rawWorkDays)));
  const sName = state.sites.find(s => s.id === p.siteId)?.name || 'Site Staff';

  sheet.rows.push({
    rowId: `esic-${p.pk}`,
    pk: p.pk,
    code: p.code || '',
    ipNumber: sanitizeEsicIp(p.esicNo || ''),
    name: sanitizeEsicName(p.name),
    dept: sName,
    rank: p.rank || 'S/G',
    source: 'payroll',
    rawWorkDays: Math.round(rawWorkDays * 10) / 10,
    paidDays,
    earnedWages: paidDays === 0 ? 0 : earnedWages,
    reasonCode: paidDays === 0 ? (p.leaveDate ? 2 : 1) : 0,
    lastWorkingDay: paidDays === 0 && p.leaveDate ? formatEsicLwd(p.leaveDate) : '',
    userEdited: false
  });

  esicDirtyCount++;
  closeModal('modal-esic-add-emp');
  renderMain();
  showToast(`Added ${p.name} to ${formatMonthLabel(esicSelectedMonth)} ESIC Return! Click Save ESIC.`, 'success');
}

function submitAddCompanyEmpToEsic(e) {
  e.preventDefault();
  const sheet = getOrCreateEsicSheet(esicSelectedMonth, true);
  if (sheet.locked) { showToast('ESIC Return is locked! Unlock as Admin first.', 'error'); return; }
  const calDays = daysInMonth(esicSelectedMonth);
  const name = sanitizeEsicName(document.getElementById('esic-emp-name').value);
  const ipNumber = sanitizeEsicIp(document.getElementById('esic-emp-ip').value);
  const dept = (document.getElementById('esic-emp-dept').value || 'Head Office').trim();
  const paidDays = Math.max(0, Math.min(calDays, Math.round(Number(document.getElementById('esic-emp-days').value) || 0)));
  const earnedWages = paidDays === 0 ? 0 : Math.max(0, Math.round(Number(document.getElementById('esic-emp-wages').value) || 0));
  let reasonCode = parseInt(document.getElementById('esic-emp-reason').value, 10) || 0;
  if (paidDays > 0) reasonCode = 0;
  else if (reasonCode === 0) reasonCode = 1;
  const lastWorkingDay = ESIC_LWD_REQUIRED_CODES.has(reasonCode) ? formatEsicLwd(document.getElementById('esic-emp-lwd').value || '') : '';
  const autoFuture = Boolean(document.getElementById('esic-emp-auto-future').checked);

  if (!name) { showToast('Please enter employee name (alphabets & space).', 'error'); return; }
  if (ipNumber && ipNumber.length !== 10) { showToast('ESIC IP Number must be exactly 10 digits.', 'error'); return; }

  ensureDirtySnapshot('esic');
  const empId = `esic-emp-${Date.now()}`;
  const empObj = {
    id: empId,
    name,
    ipNumber,
    dept,
    paidDays,
    earnedWages,
    reasonCode,
    lastWorkingDay,
    autoInclude: autoFuture
  };
  if (autoFuture) {
    ensureStateCollections(state);
    state.esicOfficeStaff.push(empObj);
  }
  sheet.rows.push(buildEsicRowFromOfficeStaff(empObj, calDays));
  esicDirtyCount++;
  closeModal('modal-esic-add-emp');
  renderMain();
  showToast(`Added ${name} (${dept}) to ${formatMonthLabel(esicSelectedMonth)} ESIC Return! Click Save ESIC.`, 'success');
}

// ---- Official 6-Column ESIC Portal Upload Builder ----
const ESIC_PORTAL_HEADERS = [
  'IP Number (10 Digits)',
  'IP Name ( Only alphabets and space )',
  'No of Days for which wages paid/payable during the month',
  'Total Monthly Wages',
  'Reason Code for Zero workings days(numeric only; provide 0 for all other reasons- Click on the link for reference)',
  'Last Working Day ( Format DD/MM/YYYY  or DD-MM-YYYY)'
];

function buildEsicUploadRows(month = esicSelectedMonth) {
  const sheet = getOrCreateEsicSheet(month, true);
  const calDays = daysInMonth(month);
  const rows = [];
  const warnings = [];
  const seenIps = new Set();

  (sheet.rows || []).forEach((r, idx) => {
    const c = calcEsicRowContributions(r, calDays);
    const ip = sanitizeEsicIp(r.ipNumber);
    const name = sanitizeEsicName(r.name);
    const rowIssues = validateEsicRow(r, calDays);
    if (ip.length === 10) {
      if (seenIps.has(ip)) rowIssues.push(`Duplicate IP Number (${ip})`);
      seenIps.add(ip);
    }
    if (c.earnedWages > 21000) {
      warnings.push(`Row ${idx + 1} (${name || 'Staff'}): Earned Wages ₹${c.earnedWages.toLocaleString('en-IN')} > ₹21,000 (allowed only mid-contribution period)`);
    }
    if (rowIssues.length) {
      warnings.push(`Row ${idx + 1} (${name || 'Unnamed'}): ${rowIssues.join(', ')}`);
    }
    rows.push({
      ipNumber: ip,
      ipName: name,
      paidDays: c.paidDays,
      totalWages: c.earnedWages,
      reasonCode: c.paidDays === 0 ? c.reasonCode : 0,
      lastWorkingDay: c.lastWorkingDay,
      dept: r.dept || 'Head Office',
      source: r.source || 'payroll',
      eeEsic: c.eeEsic,
      erEsic: c.erEsic,
      totalEsic: c.totalEsic,
      hasError: rowIssues.length > 0
    });
  });

  return { rows, warnings, count: rows.length };
}

function openEsicPreviewModal() {
  const res = buildEsicUploadRows(esicSelectedMonth);
  document.getElementById('esic-preview-sub').textContent = `${formatMonthLabel(esicSelectedMonth)} • ${res.count} IP(s) • Exact 6 Official ESIC MC_Template Columns`;
  const warnBox = document.getElementById('esic-preview-warnings');
  if (res.warnings.length) {
    warnBox.innerHTML = `<div class="font-bold uppercase text-[10px]">⚠ ESIC Portal Validation Warnings (${res.warnings.length}):</div>` +
      res.warnings.map(w => `<div>• ${escapeHtml(w)}</div>`).join('');
    warnBox.classList.remove('hidden');
  } else {
    warnBox.classList.add('hidden');
    warnBox.innerHTML = '';
  }
  const wrap = document.getElementById('esic-preview-table-wrap');
  if (!res.rows.length) {
    wrap.innerHTML = '<div class="p-8 text-center text-slate-400 font-semibold">No ESIC employees in this month yet.</div>';
  } else {
    wrap.innerHTML = `
      <table class="w-full text-left border-collapse text-[11px]">
        <thead class="bg-slate-900 text-white text-[10px]">
          <tr>
            ${ESIC_PORTAL_HEADERS.map(h => `<th class="px-2.5 py-2 border border-slate-700 font-bold">${escapeHtml(h)}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${res.rows.map(r => `
            <tr class="border-b border-slate-200 dark:border-slate-800 ${r.hasError ? 'bg-red-50/70 dark:bg-crimson-600/15' : 'bg-white dark:bg-obsidian-950'}">
              <td class="px-2.5 py-1.5 font-mono font-bold border-r border-slate-200 dark:border-slate-800">${escapeHtml(r.ipNumber || 'MISSING')}</td>
              <td class="px-2.5 py-1.5 font-semibold border-r border-slate-200 dark:border-slate-800">${escapeHtml(r.ipName)}</td>
              <td class="px-2.5 py-1.5 text-center font-mono border-r border-slate-200 dark:border-slate-800">${r.paidDays}</td>
              <td class="px-2.5 py-1.5 text-right font-mono font-bold border-r border-slate-200 dark:border-slate-800">${r.totalWages}</td>
              <td class="px-2.5 py-1.5 text-center font-mono border-r border-slate-200 dark:border-slate-800">${r.reasonCode}</td>
              <td class="px-2.5 py-1.5 text-center font-mono">${escapeHtml(r.lastWorkingDay || '')}</td>
            </tr>`).join('')}
        </tbody>
      </table>`;
  }
  openModal('modal-esic-preview');
}

async function copyEsicTsvText() {
  const res = buildEsicUploadRows(esicSelectedMonth);
  if (!res.rows.length) { showToast('No ESIC data to copy.', 'error'); return; }
  const lines = [
    ESIC_PORTAL_HEADERS.join('\t'),
    ...res.rows.map(r => [r.ipNumber, r.ipName, r.paidDays, r.totalWages, r.reasonCode, r.lastWorkingDay].join('\t'))
  ];
  try {
    await navigator.clipboard.writeText(lines.join('\n'));
    showToast('Copied exact 6-column ESIC table — paste directly into Excel MC_Template!', 'success');
  } catch (e) {
    showToast('Copy failed. Please download the .XLSX or .CSV file directly.', 'error');
  }
}

function downloadEsicCsvFile() {
  const res = buildEsicUploadRows(esicSelectedMonth);
  if (!res.rows.length) { showToast('No employees in this month\'s ESIC sheet.', 'error'); return; }
  const esc = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csvLines = [
    ESIC_PORTAL_HEADERS.map(esc).join(','),
    ...res.rows.map(r => [r.ipNumber, r.ipName, r.paidDays, r.totalWages, r.reasonCode, r.lastWorkingDay].map(esc).join(','))
  ];
  const blob = new Blob([csvLines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  if (ncssDownloadBlobOnce(blob, `NCSS_ESIC_Portal_Upload_${esicSelectedMonth}.csv`)) {
    showToast(`ESIC CSV (NCSS_ESIC_Portal_Upload_${esicSelectedMonth}.csv) downloaded!`, 'success');
  }
}

// 1. STRICT ESIC EMPLOYER PORTAL UPLOAD EXCEL (.XLSX — Exact 6 Columns, Sheet1 Only, No Extra Rows)
async function downloadEsicPortalExcel() {
  if (__ncssActiveExports.has('esic_portal_excel')) { showToast('Export already running — please wait.', 'info'); return; }
  __ncssActiveExports.add('esic_portal_excel');
  setTimeout(() => __ncssActiveExports.delete('esic_portal_excel'), 3000);
  const res = buildEsicUploadRows(esicSelectedMonth);
  if (!res.rows.length) {
    showToast('No employees in this month\'s ESIC sheet. Sync from Payment Sheet or Add Employee first.', 'error');
    return;
  }
  if (res.warnings.length > 0) {
    const proceed = confirm(
      `⚠ ${res.warnings.length} ESIC Portal Validation Warning(s) found:\n\n` +
      res.warnings.slice(0, 6).join('\n') +
      (res.warnings.length > 6 ? `\n...and ${res.warnings.length - 6} more.` : '') +
      '\n\nESIC Portal rejects invalid IP Numbers or missing zero-day Reason Codes. Download Excel anyway?'
    );
    if (!proceed) { openEsicPreviewModal(); return; }
  }
  if (!(await ncssEnsureExcelJS())) {
    showToast('ExcelJS failed to load. Downloading CSV instead.', 'info');
    downloadEsicCsvFile();
    return;
  }

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Sheet1');
  ws.columns = [
    { width: 22 },
    { width: 32 },
    { width: 22 },
    { width: 20 },
    { width: 28 },
    { width: 24 }
  ];

  // Row 1: Exact Official 6 ESIC Headers (NO logo, NO merged title, NO footer totals)
  const hRow = ws.getRow(1);
  hRow.height = 36;
  ESIC_PORTAL_HEADERS.forEach((h, i) => {
    const cell = hRow.getCell(i + 1);
    cell.value = h;
    cell.font = { name: 'Calibri', size: 10, bold: true };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD9E1F2' } };
    cell.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
  });

  // Row 2+: Pure ESIC Upload Data Rows
  // CRITICAL ESIC PORTAL FIX: Leave Col F (Last Working Day) truly NULL/empty when blank — NEVER write "" (empty string) or ESIC throws "Invalid Date Format"!
  res.rows.forEach((r, idx) => {
    const row = ws.getRow(2 + idx);
    row.height = 20;
    const lwdClean = formatEsicLwd(r.lastWorkingDay || '');
    const vals = [
      String(r.ipNumber || ''),
      String(r.ipName || ''),
      Number(r.paidDays) || 0,
      Number(r.totalWages) || 0,
      Number(r.reasonCode) || 0,
      lwdClean ? lwdClean : null
    ];
    vals.forEach((val, ci) => {
      const cell = row.getCell(ci + 1);
      cell.font = { name: 'Calibri', size: 10 };
      cell.alignment = { vertical: 'middle', horizontal: ci === 1 ? 'left' : 'center' };
      cell.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
      if (val !== null) {
        cell.value = val;
        if (ci === 0 || ci === 5) cell.numFmt = '@'; // Keep 10-digit IP & DD-MM-YYYY as text
        else if (ci === 2 || ci === 3 || ci === 4) cell.numFmt = '0';
      }
    });
  });

  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  if (ncssDownloadBlobOnce(blob, `NCSS_ESIC_Portal_Upload_${esicSelectedMonth}.xlsx`)) {
    showToast(`ESIC Portal Upload Excel (NCSS_ESIC_Portal_Upload_${esicSelectedMonth}.xlsx) downloaded!`, 'success');
  }
}

// 2. MANAGEMENT ESIC CHALLAN & RECONCILIATION SUMMARY EXCEL (With Logo, 0.75% EE + 3.25% ER + Total 4%)
async function exportEsicChallanSummaryExcel() {
  if (__ncssActiveExports.has('esic_challan_excel')) { showToast('Export already running — please wait.', 'info'); return; }
  __ncssActiveExports.add('esic_challan_excel');
  setTimeout(() => __ncssActiveExports.delete('esic_challan_excel'), 3000);
  const res = buildEsicUploadRows(esicSelectedMonth);
  if (!res.rows.length) { showToast('No ESIC rows to export.', 'error'); return; }
  if (!(await ncssEnsureExcelJS())) { showToast('ExcelJS library failed to load. Check internet connection.', 'error'); return; }

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('ESIC Challan Summary');
  ws.mergeCells('A1:J1');
  ws.getCell('A1').value = 'NAVJAWAN COMMANDO SECURITY SERVICE PVT. LTD. (OPC)';
  ws.getCell('A1').font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
  ws.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0B1120' } };
  ws.getCell('A1').alignment = { vertical: 'middle', horizontal: 'center' };
  ws.getRow(1).height = 28;

  ws.mergeCells('A2:J2');
  ws.getCell('A2').value = `MONTHLY ESIC CONTRIBUTION & CHALLAN SUMMARY — ${formatMonthLabel(esicSelectedMonth).toUpperCase()}`;
  ws.getCell('A2').font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF4C1D95' } };
  ws.getCell('A2').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3E8FF' } };
  ws.getCell('A2').alignment = { vertical: 'middle', horizontal: 'center' };
  ws.getRow(2).height = 22;

  try {
    const logoImg = wb.addImage({ base64: NCSS_LOGO, extension: 'png' });
    ws.addImage(logoImg, { tl: { col: 0.1, row: 0.1 }, ext: { width: 42, height: 42 } });
  } catch (e) {}

  const headers = ['#', 'IP Number (10 Digits)', 'IP Name', 'Site / Dept', 'Paid Days', 'Earned Wages (₹)', 'Employee 0.75% (₹)', 'Employer 3.25% (₹)', 'Reason Code', 'Last Working Day'];
  const hRow = ws.getRow(4);
  hRow.height = 24;
  headers.forEach((h, i) => {
    const c = hRow.getCell(i + 1);
    c.value = h;
    c.font = { bold: true, size: 9.5, color: { argb: 'FFFFFFFF' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
    c.alignment = { vertical: 'middle', horizontal: i === 2 || i === 3 ? 'left' : 'center', wrapText: true };
    c.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'medium' }, right: { style: 'thin' } };
  });

  let totDays = 0, totWages = 0, totEe = 0, totErRow = 0;
  res.rows.forEach((r, idx) => {
    totDays += r.paidDays;
    totWages += r.totalWages;
    totEe += r.eeEsic;
    totErRow += r.erEsic;
    const row = ws.getRow(5 + idx);
    row.height = 20;
    const vals = [idx + 1, r.ipNumber, r.ipName, r.dept, r.paidDays, r.totalWages, r.eeEsic, r.erEsic, r.reasonCode, r.lastWorkingDay];
    vals.forEach((v, ci) => {
      const cell = row.getCell(ci + 1);
      cell.value = v;
      cell.font = { name: 'Calibri', size: 9.5, bold: ci === 5 || ci === 6 };
      cell.alignment = { vertical: 'middle', horizontal: ci === 2 || ci === 3 ? 'left' : (ci >= 5 && ci <= 7 ? 'right' : 'center') };
      if (ci === 1 || ci === 9) cell.numFmt = '@';
      cell.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
    });
  });

  const rates = getPayrollRates();
  const challanEr = totWages > 0 ? Math.ceil(Number(((totWages * (rates.employerEsicRate || 3.25)) / 100).toFixed(6))) : 0;
  const grandChallan = totEe + challanEr;

  const tRow = ws.getRow(5 + res.rows.length);
  tRow.height = 24;
  const tVals = ['', '', `TOTAL (${res.rows.length} IPs)`, '', totDays, totWages, totEe, challanEr, '', ''];
  tVals.forEach((v, ci) => {
    const cell = tRow.getCell(ci + 1);
    cell.value = v;
    cell.font = { bold: true, size: 10 };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFDE68A' } };
    cell.alignment = { vertical: 'middle', horizontal: ci >= 5 && ci <= 7 ? 'right' : 'center' };
    cell.border = { top: { style: 'medium' }, left: { style: 'thin' }, bottom: { style: 'medium' }, right: { style: 'thin' } };
  });

  const sStart = 7 + res.rows.length;
  [
    ['Total Earned Wages (ESIC Eligible)', totWages],
    [`Employee Share (${rates.esicRate || 0.75}% — sum of individual rounded-up shares)`, totEe],
    [`Employer Share (${rates.employerEsicRate || 3.25}% of Total Wages, rounded up)`, challanEr],
    ['TOTAL ESTIMATED ESIC CHALLAN PAYABLE (Due 15th of Next Month)', grandChallan]
  ].forEach((pair, i) => {
    const sr = ws.getRow(sStart + i);
    ws.mergeCells(`B${sStart + i}:F${sStart + i}`);
    sr.getCell(2).value = pair[0];
    sr.getCell(2).font = { bold: i === 3, size: 10 };
    sr.getCell(7).value = pair[1];
    sr.getCell(7).font = { bold: true, size: 10 };
    sr.getCell(7).alignment = { horizontal: 'right' };
    if (i === 3) {
      sr.getCell(2).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1FAE5' } };
      sr.getCell(7).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1FAE5' } };
    }
  });

  ws.columns = [
    { width: 5 }, { width: 16 }, { width: 26 }, { width: 22 }, { width: 10 },
    { width: 16 }, { width: 16 }, { width: 16 }, { width: 12 }, { width: 15 }
  ];

  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  if (ncssDownloadBlobOnce(blob, `NCSS_ESIC_Challan_Summary_${esicSelectedMonth}.xlsx`)) {
    showToast(`ESIC Challan Summary Excel downloaded!`, 'success');
  }
}

function renderEsicGeneratorPage() {
  setHeader('ESIC Excel Generator (Month-Wise)', 'Fetches Earned Wages & Paid Days directly from Payment Sheet • Official 6-Column ESIC Portal MC_Template Excel');
  const container = document.getElementById('main-content');
  const sheet = getOrCreateEsicSheet(esicSelectedMonth, true);
  const calDays = daysInMonth(esicSelectedMonth);
  const isLocked = Boolean(sheet.locked);
  const isAdmin = currentUser && currentUser.role === 'admin';
  const rates = getPayrollRates();

  const q = (esicSearchQuery || '').trim().toLowerCase();
  const allRows = sheet.rows || [];
  const ipCounts = {};
  allRows.forEach(r => {
    const ip = sanitizeEsicIp(r.ipNumber);
    if (ip.length === 10) ipCounts[ip] = (ipCounts[ip] || 0) + 1;
  });

  const getEsicRowRegion = (r) => {
    if (r.source === 'company') return 'Head Office';
    if (r.region) return r.region;
    if (r.pk) {
      const p = getPersonnelByPK(r.pk);
      if (p?.siteId) return getSiteRegion(p.siteId);
    }
    return DEFAULT_OPERATIONAL_REGION;
  };
  const esicRegionCounts = {};
  allRows.forEach(r => {
    const regStr = getEsicRowRegion(r);
    regStr.split(' + ').forEach(rg => {
      const k = rg.trim() || DEFAULT_OPERATIONAL_REGION;
      esicRegionCounts[k] = (esicRegionCounts[k] || 0) + 1;
    });
  });

  const filteredRows = allRows.filter(r => {
    if (esicFilterSource !== 'ALL' && r.source !== esicFilterSource) return false;
    if (esicFilterRegion !== 'ALL') {
      const rowRegs = getEsicRowRegion(r).split(' + ').map(x => x.trim());
      if (!rowRegs.includes(esicFilterRegion)) return false;
    }
    if (!q) return true;
    return `${r.name || ''} ${r.ipNumber || ''} ${r.dept || ''} ${getEsicRowRegion(r)} ${r.code || ''}`.toLowerCase().includes(q);
  });

  let totDays = 0, totWages = 0, totEeEsic = 0, totErRowSum = 0;
  let validCount = 0, issueCount = 0, siteEmpCount = 0, companyEmpCount = 0;

  allRows.forEach(r => {
    const c = calcEsicRowContributions(r, calDays);
    totDays += c.paidDays;
    totWages += c.earnedWages;
    totEeEsic += c.eeEsic;
    totErRowSum += c.erEsic;
    if (r.source === 'company') companyEmpCount++; else siteEmpCount++;
    const iss = validateEsicRow(r, calDays);
    const ip = sanitizeEsicIp(r.ipNumber);
    if (ip.length === 10 && ipCounts[ip] > 1) iss.push('Duplicate IP');
    if (iss.length) issueCount++; else validCount++;
  });

  const challanErEsic = totWages > 0 ? Math.ceil(Number(((totWages * (rates.employerEsicRate || 3.25)) / 100).toFixed(6))) : 0;
  const grandChallan = totEeEsic + challanErEsic;
  const dis = isLocked ? 'disabled' : '';
  const disCls = isLocked ? 'opacity-70 cursor-not-allowed' : '';

  const rowsHtml = filteredRows.map((r, idx) => {
    const c = calcEsicRowContributions(r, calDays);
    const ip = sanitizeEsicIp(r.ipNumber);
    const issues = validateEsicRow(r, calDays);
    if (ip.length === 10 && ipCounts[ip] > 1) issues.push('Duplicate IP');
    const hasErr = issues.length > 0;
    const rowBg = hasErr
      ? 'bg-red-50/50 dark:bg-crimson-600/10'
      : (r.source === 'company' ? 'bg-purple-50/35 dark:bg-purple-500/5' : '');
    const needsLwd = ESIC_LWD_REQUIRED_CODES.has(c.reasonCode);
    const over21k = c.earnedWages > 21000;

    return `
      <tr class="border-b border-slate-100 dark:border-slate-800/80 hover:bg-slate-50/70 dark:hover:bg-obsidian-800/40 ${rowBg}">
        <td class="px-2 py-2 text-center font-mono text-[11px] text-slate-500">${idx + 1}</td>
        <td class="sticky-col bg-white dark:bg-obsidian-900 px-2.5 py-2 border-r border-slate-200 dark:border-slate-800 min-w-[220px]">
          <input type="text" value="${escapeHtml(r.name)}" ${dis} onchange="updateEsicCell('${r.rowId}','name',this.value)" class="w-full px-2 py-1 rounded-lg bg-slate-50 dark:bg-obsidian-950 border border-slate-200 dark:border-slate-700 text-xs font-bold uppercase focus:border-purple-500 focus:outline-none ${disCls}" />
          <div class="flex items-center gap-1.5 mt-1 flex-wrap">
            <span class="px-1.5 py-0.5 rounded text-[9.5px] font-extrabold ${r.source === 'company' ? 'bg-amber-100 text-amber-800 dark:bg-gold-400/20 dark:text-gold-400' : (String(r.rank||'').toUpperCase()==='S/S' ? 'bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300' : 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300')}">${r.source === 'company' ? 'COMPANY' : escapeHtml(r.rank || 'S/G')}</span>
            <span class="px-1.5 py-0.5 rounded text-[9px] font-bold ${getEsicRowRegion(r) === DEFAULT_OPERATIONAL_REGION ? 'bg-amber-100/80 text-amber-900 dark:bg-gold-400/15 dark:text-gold-400' : 'bg-purple-100 text-purple-800 dark:bg-purple-500/20 dark:text-purple-300'}">${escapeHtml(getEsicRowRegion(r))}</span>
            <span class="text-[10px] text-slate-500 truncate max-w-[115px]" title="${escapeHtml(r.dept || '')}">${escapeHtml(r.dept || 'Head Office')}</span>
          </div>
          ${hasErr ? `<div class="mt-1 text-[9.5px] font-bold text-crimson-600 dark:text-red-400">⚠ ${escapeHtml(issues.join(' • '))}</div>` : ''}
          ${over21k ? `<div class="mt-0.5 text-[9.5px] font-bold text-amber-700 dark:text-gold-400">Note: Wages &gt; ₹21,000 (mid-period check)</div>` : ''}
        </td>
        <td class="px-1.5 py-2 min-w-[130px]">
          <input type="text" maxlength="10" value="${escapeHtml(ip)}" ${dis} placeholder="10-digit IP No." onchange="updateEsicCell('${r.rowId}','ipNumber',this.value)" class="w-full px-2 py-1.5 rounded-lg font-mono text-xs font-bold ${ip.length === 10 && ipCounts[ip] === 1 ? 'bg-emerald-50/70 dark:bg-obsidian-950 border border-emerald-300 dark:border-emerald-500/40 text-emerald-900 dark:text-emerald-300' : 'bg-red-50 dark:bg-crimson-600/20 border border-red-400 text-crimson-700 dark:text-red-300'} focus:outline-none ${disCls}" />
        </td>
        <td class="px-1.5 py-2 text-center">
          <input type="number" min="0" max="${calDays}" step="1" value="${c.paidDays}" ${dis} onchange="updateEsicCell('${r.rowId}','paidDays',this.value)" class="w-16 px-1.5 py-1.5 rounded-lg bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-mono font-bold text-center ${disCls}" />
          <div class="text-[9px] text-slate-400 mt-0.5 font-mono">/${calDays}d</div>
        </td>
        <td class="px-1.5 py-2 text-right">
          <input type="number" min="0" step="1" value="${c.earnedWages}" ${dis || c.paidDays === 0 ? 'disabled' : ''} onchange="updateEsicCell('${r.rowId}','earnedWages',this.value)" class="w-24 px-2 py-1.5 rounded-lg bg-purple-50/70 dark:bg-obsidian-950 border border-purple-400 text-xs font-mono font-bold text-right text-purple-950 dark:text-purple-200 ${disCls} ${c.paidDays === 0 ? 'opacity-60' : ''}" />
        </td>
        <td class="px-2 py-2 text-right font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
          ₹${c.eeEsic.toLocaleString('en-IN')}
        </td>
        <td class="px-2 py-2 text-right font-mono text-xs font-bold text-blue-700 dark:text-blue-400 whitespace-nowrap">
          ₹${c.erEsic.toLocaleString('en-IN')}
        </td>
        <td class="px-1.5 py-2 min-w-[165px]">
          <select ${dis} onchange="updateEsicCell('${r.rowId}','reasonCode',this.value)" class="w-full px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-obsidian-950 border ${c.paidDays === 0 && c.reasonCode === 0 ? 'border-red-400 bg-red-50' : 'border-slate-300 dark:border-slate-700'} text-[11px] font-semibold ${disCls}">
            ${ESIC_REASON_CODES.map(opt => `<option value="${opt.code}" ${c.reasonCode === opt.code ? 'selected' : ''}>${escapeHtml(opt.label)}</option>`).join('')}
          </select>
        </td>
        <td class="px-1.5 py-2 text-center min-w-[130px]">
          <input type="date" value="${escapeHtml(esicLwdToIso(c.lastWorkingDay))}" ${dis || !needsLwd ? 'disabled' : ''} onchange="updateEsicCell('${r.rowId}','lastWorkingDay',this.value)" title="${needsLwd ? 'Required for Reason Code 2/3/5/10' : 'Only enabled for Reason Code 2 (Left), 3 (Retired), 5 (Expired), or 10 (Retrenchment)'}" class="w-full px-1.5 py-1.5 rounded-lg bg-slate-50 dark:bg-obsidian-950 border ${needsLwd && !c.lastWorkingDay ? 'border-red-400 bg-red-50' : 'border-slate-300 dark:border-slate-700'} text-[11px] font-mono ${(!needsLwd || isLocked) ? 'opacity-50 cursor-not-allowed' : ''}" />
        </td>
        <td class="px-2 py-2 text-center">
          ${!isLocked ? `
            <button type="button" onclick="removeEsicRow('${r.rowId}')" title="Remove from this month's ESIC Return" class="p-1.5 rounded-lg text-crimson-500 hover:bg-red-50 dark:hover:bg-crimson-600/20 transition">
              <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
            </button>` : '<span class="text-[11px] text-emerald-600 dark:text-emerald-400" title="Locked">🔒</span>'}
        </td>
      </tr>`;
  }).join('');

  container.innerHTML = `
    <!-- Locked Banner -->
    ${isLocked ? `
      <div class="mb-4 p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 border-2 border-emerald-400 dark:border-emerald-500/50 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div class="flex items-center gap-3 text-xs text-emerald-950 dark:text-emerald-200">
          <div class="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
            <i data-lucide="lock" class="w-4 h-4"></i>
          </div>
          <div>
            <div class="font-extrabold uppercase tracking-wide">ESIC Return Locked &amp; Synced to ${formatMonthLabel(esicSelectedMonth)} Payment Sheet ✓</div>
            <div class="text-[11px] opacity-90 mt-0.5">Locked by <strong>${escapeHtml(sheet.lockedBy || 'Admin')}</strong> (${escapeHtml(sheet.lockedAt || '')}) &bull; Exact Employee ESIC 0.75% cut is reflected on Payment Sheet. Download ESIC Excel / Challan anytime.</div>
          </div>
        </div>
        ${isAdmin ? `
          <button type="button" onclick="requestAdminUnlock('esic','${sheet.id}')" class="px-4 py-2 rounded-xl bg-amber-500 hover:bg-gold-400 text-obsidian-950 text-xs font-extrabold shadow inline-flex items-center gap-1.5 transition">
            <i data-lucide="lock-open" class="w-3.5 h-3.5"></i> Unlock to Edit (Admin)
          </button>` : ''}
      </div>` : ''}

    <!-- Top Control & Export Bar -->
    <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-sm mb-5 space-y-4">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div class="flex flex-wrap items-end gap-2">
          <button type="button" onclick="shiftEsicMonth(-1)" class="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-obsidian-800 dark:hover:bg-obsidian-700 text-xs font-bold" title="Previous Month">
            <i data-lucide="chevron-left" class="w-4 h-4"></i>
          </button>
          <div>
            <div class="text-[10px] font-bold uppercase text-purple-600 dark:text-purple-400 leading-none mb-1">Contribution Month (All-Company)</div>
            <input type="month" value="${esicSelectedMonth}" onchange="changeEsicMonth(this.value)" class="px-3 py-1.5 rounded-xl bg-purple-50 dark:bg-obsidian-950 border border-purple-400 text-xs font-mono font-extrabold text-slate-900 dark:text-purple-300 focus:outline-none" />
          </div>
          <button type="button" onclick="shiftEsicMonth(1)" class="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-obsidian-800 dark:hover:bg-obsidian-700 text-xs font-bold" title="Next Month">
            <i data-lucide="chevron-right" class="w-4 h-4"></i>
          </button>
          <div class="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-obsidian-950 border border-slate-200 dark:border-slate-800 text-[11px] font-mono font-bold text-slate-600 dark:text-slate-300">
            Calendar Days: ${calDays}d
          </div>
        </div>

        <!-- Action Buttons -->
        <div class="flex flex-wrap items-center gap-2">
          ${!isLocked ? `
            ${esicDirtyCount > 0 ? `
              <button type="button" onclick="saveEsicSheetChanges()" class="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-gold-400 hover:from-gold-400 hover:to-amber-400 text-obsidian-950 text-xs font-extrabold shadow-md ring-2 ring-amber-400/50 inline-flex items-center gap-1.5 transition">
                <i data-lucide="save" class="w-3.5 h-3.5"></i> Save ESIC (${esicDirtyCount} unsaved)
              </button>
              <button type="button" onclick="discardUnsavedChanges('esic')" class="px-3 py-2 rounded-xl bg-red-50 hover:bg-crimson-600 dark:bg-crimson-600/20 dark:hover:bg-crimson-600 text-crimson-700 hover:text-white dark:text-red-300 dark:hover:text-white border border-red-300 dark:border-crimson-600/40 text-xs font-bold inline-flex items-center gap-1 transition">
                <i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i> Undo
              </button>` : `
              <button type="button" onclick="saveEsicSheetChanges()" class="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition">
                <i data-lucide="check-circle-2" class="w-3.5 h-3.5"></i> ${sheet.lastSavedAt ? 'Saved (' + sheet.lastSavedAt + ')' : 'Save ESIC'}
              </button>`}

            <button type="button" onclick="lockEsicAndSyncToPaymentSheet()" title="Finalize & Lock this month's ESIC Return and reflect exact ESIC 0.75% cut on Payment Sheet" class="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold shadow inline-flex items-center gap-1.5 transition">
              <i data-lucide="lock" class="w-3.5 h-3.5"></i> Lock &amp; Sync to Payment Sheet
            </button>

            <button type="button" onclick="syncEsicFromMonthlyPayroll('${esicSelectedMonth}', true)" title="Pull latest Paid Days, Earned Wages & ESIC toggles from Payment Sheet" class="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold shadow inline-flex items-center gap-1.5 transition">
              <i data-lucide="refresh-cw" class="w-3.5 h-3.5"></i> Fetch From Payment Sheet
            </button>

            <button type="button" onclick="openEsicAddEmployeeModal()" class="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition">
              <i data-lucide="user-plus" class="w-3.5 h-3.5"></i> + Add Employee
            </button>` : ''}

          <button type="button" onclick="openEsicPreviewModal()" class="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition">
            <i data-lucide="eye" class="w-3.5 h-3.5 text-gold-400"></i> Preview 6-Col
          </button>

          <button type="button" onclick="exportEsicChallanSummaryExcel()" title="Formatted N.C.S.S. Management Report with Logo & 0.75% + 3.25% Challan Summary" class="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1.5 transition">
            <i data-lucide="bar-chart-2" class="w-3.5 h-3.5"></i> Challan Summary
          </button>

          <button type="button" onclick="downloadEsicPortalExcel()" title="Official 6-column ESIC Portal Upload Excel (MC_Template Format)" class="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-gold-400 hover:from-gold-400 hover:to-amber-400 text-obsidian-950 text-xs font-extrabold shadow-md inline-flex items-center gap-1.5 transition">
            <i data-lucide="download" class="w-4 h-4"></i> Download ESIC Portal .XLSX
          </button>
        </div>
      </div>

      <!-- Search & Source Filter Strip -->
      <div class="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-2">
          <div class="relative w-64">
            <i data-lucide="search" class="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5 pointer-events-none"></i>
            <input id="esic-search-input" type="text" value="${escapeHtml(esicSearchQuery)}" oninput="handleSearchInput('esic', this)" placeholder="Search Name, 10-digit IP, Site..." class="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-200 dark:border-slate-700 text-xs focus:border-purple-500 focus:outline-none" />
          </div>
          <div class="inline-flex rounded-xl bg-slate-100 dark:bg-obsidian-950 p-0.5 border border-slate-200 dark:border-slate-800 text-[11px] font-bold">
            <button type="button" onclick="esicFilterSource='ALL'; renderMain()" class="px-2.5 py-1 rounded-lg ${esicFilterSource === 'ALL' ? 'bg-purple-600 text-white' : 'text-slate-600 dark:text-slate-400'}">All (${allRows.length})</button>
            <button type="button" onclick="esicFilterSource='payroll'; renderMain()" class="px-2.5 py-1 rounded-lg ${esicFilterSource === 'payroll' ? 'bg-blue-600 text-white' : 'text-slate-600 dark:text-slate-400'}">Site Staff (${siteEmpCount})</button>
            <button type="button" onclick="esicFilterSource='company'; renderMain()" class="px-2.5 py-1 rounded-lg ${esicFilterSource === 'company' ? 'bg-amber-500 text-obsidian-950' : 'text-slate-600 dark:text-slate-400'}">Company Staff (${companyEmpCount})</button>
          </div>
          <select onchange="esicFilterRegion=this.value; renderMain()" title="Inspect a specific region (Download ESIC .XLSX always combines ALL regions together)" class="px-2.5 py-1.5 rounded-xl bg-purple-50 dark:bg-obsidian-950 border border-purple-300 dark:border-purple-500/40 text-[11px] font-bold text-purple-900 dark:text-purple-300">
            <option value="ALL" ${esicFilterRegion==='ALL'?'selected':''}>All Regions Combined (${allRows.length})</option>
            ${Object.entries(esicRegionCounts).map(([rg, cnt]) => `<option value="${escapeHtml(rg)}" ${esicFilterRegion===rg?'selected':''}>${escapeHtml(rg)} (${cnt})</option>`).join('')}
          </select>
        </div>
        <div class="text-[11px] font-semibold ${issueCount > 0 ? 'text-crimson-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'}">
          ${issueCount > 0
            ? `⚠ ${issueCount} IP(s) need attention (10-digit IP No. or 0-day Reason Code) &bull; ${validCount} ready`
            : `✓ All ${validCount} IP record(s) validated & ready for ESIC Employer Portal upload`}
        </div>
      </div>
    </div>

    <!-- ESIC Challan KPI Summary Cards -->
    <div class="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-5">
      <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm">
        <div class="text-[10px] font-bold uppercase text-slate-500">Total ESIC IPs</div>
        <div class="font-display text-3xl font-bold text-slate-900 dark:text-white mt-0.5">${allRows.length}</div>
        <div class="text-[10px] text-slate-500 mt-0.5">${siteEmpCount} Site &bull; ${companyEmpCount} Office</div>
      </div>
      <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm">
        <div class="text-[10px] font-bold uppercase text-purple-600 dark:text-purple-400">Total Earned Wages</div>
        <div class="font-display text-2xl font-bold text-purple-700 dark:text-purple-300 mt-0.5 font-mono">₹${totWages.toLocaleString('en-IN')}</div>
        <div class="text-[10px] text-slate-500 mt-0.5">Total Paid Days: ${totDays}d</div>
      </div>
      <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm">
        <div class="text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-400">Employee Share (${rates.esicRate || 0.75}%)</div>
        <div class="font-display text-2xl font-bold text-emerald-700 dark:text-emerald-300 mt-0.5 font-mono">₹${totEeEsic.toLocaleString('en-IN')}</div>
        <div class="text-[10px] text-slate-500 mt-0.5">Rounded up per IP</div>
      </div>
      <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm">
        <div class="text-[10px] font-bold uppercase text-blue-600 dark:text-blue-400">Employer Share (${rates.employerEsicRate || 3.25}%)</div>
        <div class="font-display text-2xl font-bold text-blue-700 dark:text-blue-300 mt-0.5 font-mono">₹${challanErEsic.toLocaleString('en-IN')}</div>
        <div class="text-[10px] text-slate-500 mt-0.5">Row-wise sum: ₹${totErRowSum.toLocaleString('en-IN')}</div>
      </div>
      <div class="col-span-2 lg:col-span-1 bg-gradient-to-br from-purple-50 to-indigo-100/70 dark:from-purple-500/15 dark:to-obsidian-900 rounded-2xl p-4 border border-purple-300 dark:border-purple-500/40 shadow-sm">
        <div class="text-[10px] font-extrabold uppercase text-purple-800 dark:text-purple-300">Est. Total ESIC Challan</div>
        <div class="font-display text-2xl font-bold text-slate-950 dark:text-gold-400 mt-0.5 font-mono">₹${grandChallan.toLocaleString('en-IN')}</div>
        <div class="text-[10px] text-purple-900/80 dark:text-slate-300 mt-0.5">Total 4.00% (Due 15th)</div>
      </div>
    </div>

    <!-- Consolidated Editable ESIC Table (Official 6 Portal Columns + Live 0.75% / 3.25% Preview) -->
    <div class="bg-white dark:bg-obsidian-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
      <div class="px-4 py-3 bg-slate-50 dark:bg-obsidian-950 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div class="font-bold text-slate-700 dark:text-slate-200">
          Official ESIC Monthly Contribution Return (6 MC_Template Columns) — <span class="text-purple-700 dark:text-purple-400">${formatMonthLabel(esicSelectedMonth)}</span>
        </div>
        <div class="text-slate-500 dark:text-slate-400">
          <strong>Base:</strong> Actual Earned Money &amp; Paid Days fetched from Payment Sheet &bull; <strong>Auto-updates</strong> when Payment Sheet is saved.
        </div>
      </div>

      <div id="esic-table-scroll" class="overflow-x-auto">
        <table class="w-full border-collapse text-left">
          <thead class="bg-slate-100 dark:bg-obsidian-950 border-b border-slate-200 dark:border-slate-800 text-[10px] uppercase font-bold text-slate-600 dark:text-slate-300">
            <tr>
              <th class="px-2 py-2.5 text-center">#</th>
              <th class="sticky-col bg-slate-100 dark:bg-obsidian-950 px-2.5 py-2.5 border-r border-slate-200 dark:border-slate-800">IP Name (Alphabets Only) &amp; Site</th>
              <th class="px-1.5 py-2.5">IP Number (10-Digit)</th>
              <th class="px-1.5 py-2.5 text-center">Paid Days</th>
              <th class="px-1.5 py-2.5 text-right text-purple-700 dark:text-purple-400">Earned Wages (₹)</th>
              <th class="px-2 py-2.5 text-right text-emerald-700 dark:text-emerald-400">EE 0.75%</th>
              <th class="px-2 py-2.5 text-right text-blue-700 dark:text-blue-400">ER 3.25%</th>
              <th class="px-1.5 py-2.5">Reason Code (0 Days)</th>
              <th class="px-1.5 py-2.5 text-center">Last Working Day</th>
              <th class="px-2 py-2.5 text-center">Del</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml || `
              <tr>
                <td colspan="10" class="p-10 text-center">
                  <div class="text-sm font-bold text-slate-700 dark:text-slate-200">No ESIC-enabled employees found for ${formatMonthLabel(esicSelectedMonth)}</div>
                  <p class="text-xs text-slate-500 mt-1 mb-4">Turn ON "ESIC" in Payment Sheet / Guard Directory and click <strong>Fetch From Payment Sheet</strong>, or add your company staff using <strong>+ Add Employee</strong>.</p>
                  <div class="flex items-center justify-center gap-2">
                    <button type="button" onclick="syncEsicFromMonthlyPayroll('${esicSelectedMonth}', true)" class="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold">↻ Fetch From Payment Sheet</button>
                    <button type="button" onclick="openEsicAddEmployeeModal()" class="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold">+ Add Employee</button>
                  </div>
                </td>
              </tr>`}
          </tbody>
          ${allRows.length ? `
          <tfoot class="bg-purple-50/90 dark:bg-obsidian-950 border-t-2 border-slate-300 dark:border-slate-700 font-bold text-xs">
            <tr>
              <td colspan="3" class="px-3 py-2.5 text-right uppercase text-slate-700 dark:text-slate-300">Monthly Totals (${allRows.length} IPs):</td>
              <td class="px-2 py-2.5 text-center font-mono">${totDays}d</td>
              <td class="px-2 py-2.5 text-right font-mono text-purple-700 dark:text-purple-300">₹${totWages.toLocaleString('en-IN')}</td>
              <td class="px-2 py-2.5 text-right font-mono text-emerald-700 dark:text-emerald-300">₹${totEeEsic.toLocaleString('en-IN')}</td>
              <td class="px-2 py-2.5 text-right font-mono text-blue-700 dark:text-blue-300">₹${challanErEsic.toLocaleString('en-IN')}</td>
              <td colspan="3" class="px-2 py-2.5 text-right font-mono text-slate-700 dark:text-gold-400">Est. Challan: ₹${grandChallan.toLocaleString('en-IN')}</td>
            </tr>
          </tfoot>` : ''}
        </table>
      </div>
    </div>
  `;
}

function setHeader(title, subtitle) {
  const tEl = document.getElementById('page-title');
  const sEl = document.getElementById('page-subtitle');
  if (tEl) { tEl.textContent = title; tEl.title = title; }
  if (sEl) { sEl.textContent = subtitle; sEl.title = subtitle; }
}
function openModal(id) {
  document.getElementById(id).classList.remove('hidden');
  safeIcons();
}
function closeModal(id) {
  document.getElementById(id).classList.add('hidden');
}
function safeIcons(rootEl = null) {
  try {
    if (typeof lucide === 'undefined' || !lucide.createIcons) return;
    if (rootEl && rootEl.querySelector) {
      if (!rootEl.querySelector('[data-lucide]')) return;
      lucide.createIcons({ root: rootEl });
    } else {
      lucide.createIcons();
    }
  } catch (e) {
    try { if (typeof lucide !== 'undefined' && lucide.createIcons) lucide.createIcons(); } catch (e2) {}
  }
}
function applySavedTheme() {
  let saved = 'light';
  try { saved = localStorage.getItem('ncss_theme_v2') || 'light'; } catch (e) {}
  document.documentElement.classList.toggle('dark', saved === 'dark');
}
function toggleTheme() {
  const isDark = document.documentElement.classList.toggle('dark');
  try { localStorage.setItem('ncss_theme_v2', isDark ? 'dark' : 'light'); } catch (e) {}
  if (currentUser && (activeTab === 'summary' || activeTab === 'dashboard' || activeTab === 'pnl')) renderMain();
}
function showToast(msg, type = 'info') {
  const box = document.getElementById('toast-container');
  const cls = {
    info: 'bg-obsidian-900 border-amber-400/60 text-amber-200',
    success: 'bg-obsidian-900 border-emerald-500/60 text-emerald-300',
    error: 'bg-obsidian-900 border-crimson-600/70 text-red-300'
  }[type];
  const el = document.createElement('div');
  el.className = `pointer-events-auto px-4 py-3 rounded-xl border shadow-xl text-xs font-bold transition ${cls}`;
  el.textContent = msg;
  box.appendChild(el);
  setTimeout(() => el.remove(), 3800);
}


