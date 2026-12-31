// =========================================================================
// MODULE 2: EDITABLE INVOICE BUILDER (SHIP TO + BUYER TO + HSN + A4 FIT)
// =========================================================================
function copyBuyerToShipTo() {
  const buyer = document.getElementById('inv-ed-to')?.value || '';
  const shipEl = document.getElementById('inv-ed-shipto');
  if (shipEl) {
    shipEl.value = buyer;
    refreshInvoicePreview();
    showToast('Copied Buyer (Bill to) address into Consignee (Ship to).', 'info');
  }
}

// Dynamic A4 Single-Page Auto-Fit Print (Strictly 1 Copy, Never Repeats!)
function triggerSinglePageA4InvoicePrint(afterResetCb = null) {
  const sheetEl = document.getElementById('invoice-a4-sheet') || document.getElementById('invoice-print-area');
  if (!sheetEl) return;
  const billNo = document.getElementById('inv-ed-billno')?.value || 'Invoice';
  ncssPrintElementOnce(sheetEl, {
    orientation: 'portrait',
    margin: '6mm',
    singlePageA4: true,
    naturalMinW: 740,
    docTitle: `NCSS_Invoice_${billNo}`,
    afterResetCb
  });
}

function buildSmartNewInvoicePayload(siteId, month, sheetOverride = null) {
  const site = state.sites.find(s => s.id === siteId);
  const prevInv = getPreviousSiteInvoice(siteId, month);
  const att = sheetOverride
    ? { found: true, sheet: sheetOverride, ...computeRankBreakdown(sheetOverride) }
    : getSiteAttendanceBreakdownForMonth(siteId, month);
  const period = getSiteAttendanceSlots(site, month);
  const dim = period.totalDays;
  const today = getTodayDate();
  const periodRef = period.periodLabel.toUpperCase().replace('–', 'TO');
  const [y, m] = month.split('-').map(Number);
  const curMonShort = new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
  const prevYM = shiftMonth(month, -1);
  const [py, pm] = prevYM.split('-').map(Number);
  const prevMonShort = new Date(py, pm - 1, 1).toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
  const otherRefDefault = period.isCustom ? `${prevMonShort}, ${curMonShort} ${y}` : `${curMonShort} ${y}`;

  const gstOn = prevInv ? Boolean(prevInv.gstApplied) : Boolean(site?.gstin);
  const prevBank = prevInv?.bank ? {
    acNo: prevInv.bank.acNo || DEFAULT_BANK.acNo,
    bankName: prevInv.bank.bankName || DEFAULT_BANK.bankName,
    ifsc: prevInv.bank.ifsc || DEFAULT_BANK.ifsc,
    pan: prevInv.bank.pan || DEFAULT_BANK.pan,
    companyGstin: prevInv.bank.companyGstin || DEFAULT_BANK.companyGstin,
    psaraNo: prevInv.bank.psaraNo || DEFAULT_BANK.psaraNo
  } : { ...DEFAULT_BANK };

  return {
    id: '',
    invoiceFormat: gstOn ? 'tally' : 'executive',
    billNo: generateNextInvoiceBillNo(gstOn, month),
    date: today.toLocaleDateString('en-GB'),
    siteId,
    month,
    monthLabel: periodRef,
    otherRef: otherRefDefault,
    daysInMonth: dim,
    shipToAddress: prevInv?.shipToAddress !== undefined ? prevInv.shipToAddress : (site ? `${site.name}\n${site.city}` : ''),
    toAddress: prevInv?.toAddress || site?.address || (site ? `${site.name}\n${site.city}` : ''),
    clientGstin: prevInv?.clientGstin !== undefined ? prevInv.clientGstin : (site?.gstin || ''),
    buyerState: prevInv?.buyerState || 'Bihar, Code : 10',
    description: `Providing Security Services at ${site?.name || 'Site'}, ${site?.city || ''} (${curMonShort}- ${y})`,
    hsnCode: prevInv?.hsnCode || '998522',
    poNo: prevInv?.poNo || '',
    payTerms: prevInv?.payTerms || '',
    deliveryNote: '',
    deliveryDate: '',
    dispatchDoc: '',
    dispatchedThrough: '',
    destination: prevInv?.destination || '',
    termsDelivery: prevInv?.termsDelivery || '',
    ssPersons: att.ssPersons,
    ssDays: att.ssDays,
    ssWage: prevInv ? (Number(prevInv.ssWage) || 0) : (site?.ssWage || 8500),
    ssShift: prevInv?.ssShift || '',
    ssRemarks: '',
    sgPersons: att.sgPersons,
    sgDays: att.sgDays,
    sgWage: prevInv ? (Number(prevInv.sgWage) || 0) : (site?.sgWage || 7000),
    sgShift: prevInv?.sgShift || '',
    sgRemarks: '',
    servicePct: prevInv ? (Number(prevInv.servicePct) || 0) : 0,
    gstApplied: gstOn,
    cgstOn: prevInv ? Boolean(prevInv.cgstOn) : true,
    cgstRate: prevInv?.cgstRate ?? 9,
    sgstOn: prevInv ? Boolean(prevInv.sgstOn) : true,
    sgstRate: prevInv?.sgstRate ?? 9,
    igstOn: prevInv ? Boolean(prevInv.igstOn) : false,
    igstRate: prevInv?.igstRate ?? 18,
    bank: prevBank,
    approved: false,
    _prevInvRef: prevInv ? { billNo: prevInv.billNo, month: prevInv.month } : null,
    _attSynced: att.found
  };
}

function updateInvoiceSmartRefUI(siteId, month, isGst, excludeId = '') {
  const banner = document.getElementById('inv-smart-ref-banner');
  const hint = document.getElementById('inv-billno-ref-hint');
  const prevInv = getPreviousSiteInvoice(siteId, month, excludeId);
  const att = getSiteAttendanceBreakdownForMonth(siteId, month);
  const lastSeqRef = getLastInvoiceReferenceByType(isGst, excludeId);

  if (hint) {
    if (lastSeqRef) {
      hint.textContent = `Prev ${isGst ? 'GST' : 'Non-GST'} Bill: ${lastSeqRef.inv.billNo} → Next #${lastSeqRef.parsed.seq + 1}`;
    } else {
      hint.textContent = `First ${isGst ? 'GST' : 'Non-GST'} invoice sequence`;
    }
  }
  if (banner) {
    const parts = [];
    if (prevInv) {
      parts.push(`<strong>Wages/Month carried</strong> from ${formatMonthLabel(prevInv.month)} (${escapeHtml(prevInv.billNo)}): S/S ₹${(Number(prevInv.ssWage)||0).toLocaleString('en-IN')}, S/G ₹${(Number(prevInv.sgWage)||0).toLocaleString('en-IN')}`);
    }
    if (att.found) {
      parts.push(`<strong>Attendance synced (${formatMonthLabel(month)}):</strong> ${att.ssPersons} S/S (${att.ssDays}d), ${att.sgPersons} S/G (${att.sgDays}d)`);
    } else {
      parts.push(`No attendance sheet found for ${formatMonthLabel(month)} (enter duties manually)`);
    }
    banner.innerHTML = parts.join(' &bull; ');
    banner.classList.remove('hidden');
  }
}

function autoFillNextInvoiceBillNo(showNotice = false) {
  const id = document.getElementById('inv-ed-id')?.value || '';
  const month = document.getElementById('inv-ed-month')?.value || ymString(getTodayDate());
  const isGst = Boolean(document.getElementById('inv-ed-gst-applied')?.checked);
  const nextNo = generateNextInvoiceBillNo(isGst, month, id);
  const billInput = document.getElementById('inv-ed-billno');
  if (billInput) billInput.value = nextNo;
  invBillNoManuallyEdited = false;
  updateInvoiceSmartRefUI(document.getElementById('inv-ed-site-id')?.value || '', month, isGst, id);
  refreshInvoicePreview();
  if (showNotice) showToast(`Invoice No. updated to next ${isGst ? 'GST' : 'Non-GST'} bill: ${nextNo}`, 'info');
}

function syncCurrentInvoiceFromAttendance(showNotice = false) {
  const siteId = document.getElementById('inv-ed-site-id')?.value || '';
  const month = document.getElementById('inv-ed-month')?.value || '';
  const att = getSiteAttendanceBreakdownForMonth(siteId, month);
  if (!att.found) {
    if (showNotice) showToast(`No attendance sheet found for ${formatMonthLabel(month)} at this site.`, 'info');
    return false;
  }
  document.getElementById('inv-ed-ss-persons').value = att.ssPersons;
  document.getElementById('inv-ed-ss-days').value = att.ssDays;
  document.getElementById('inv-ed-sg-persons').value = att.sgPersons;
  document.getElementById('inv-ed-sg-days').value = att.sgDays;
  const site = state.sites.find(s => s.id === siteId);
  if (site) {
    const period = getSiteAttendanceSlots(site, month);
    const dimSel = document.getElementById('inv-ed-days-in-month');
    if (dimSel) dimSel.value = String(Math.min(31, Math.max(24, period.totalDays)));
  }
  refreshInvoicePreview();
  if (showNotice) {
    showToast(`Synced from ${formatMonthLabel(month)} Attendance: ${att.ssPersons} S/S (${att.ssDays} duties) & ${att.sgPersons} S/G (${att.sgDays} duties).`, 'success');
  }
  return true;
}

function openInvoiceEditorFromSheet(sheetId) {
  const sheet = state.sheets.find(s => s.id === sheetId);
  const site = state.sites.find(s => s.id === sheet.siteId);
  if (!sheet || !site) return;

  const existing = state.invoices.find(i => i.siteId === site.id && i.month === sheet.month);
  if (existing) {
    openInvoiceEditorById(existing.id, sheet);
    return;
  }

  const payload = buildSmartNewInvoicePayload(site.id, sheet.month, sheet);
  populateInvoiceEditor(payload);
  openModal('modal-invoice-editor');
}

function openInvoiceForSiteAndMonth(siteId = '', month = '') {
  const accSites = getAccessibleSites();
  const targetSiteId = (siteId && siteId !== 'ALL' && accSites.some(s => s.id === siteId)) ? siteId : (accSites[0]?.id || '');
  const targetMonth = (month && month !== 'ALL') ? month : ymString(getTodayDate());
  if (!targetSiteId) {
    showToast('Please add at least one Client Site first.', 'error');
    return;
  }
  const existingInv = (state.invoices || []).find(i => i.siteId === targetSiteId && i.month === targetMonth);
  if (existingInv) {
    openInvoiceEditorById(existingInv.id);
    return;
  }
  const chk = validateAllowedCreationMonth(targetMonth, 'Invoice');
  if (!chk.ok) {
    alert(`⚠ WARNING — UPCOMING MONTH NOT ALLOWED\n\n${chk.msg}`);
    showToast(chk.msg, 'error');
    return;
  }
  const existingAtt = (state.sheets || []).find(s => s.siteId === targetSiteId && s.month === targetMonth);
  if (existingAtt) {
    openInvoiceEditorFromSheet(existingAtt.id);
    return;
  }
  const payload = buildSmartNewInvoicePayload(targetSiteId, targetMonth, null);
  populateInvoiceEditor(payload);
  openModal('modal-invoice-editor');
}

function openInvoiceEditorById(invId, freshSheet = null) {
  const inv = state.invoices.find(i => i.id === invId);
  if (!inv) return;
  const copy = JSON.parse(JSON.stringify(inv));
  // Never overwrite an already Approved & Locked invoice's duties; for Drafts, auto-sync latest site+month attendance
  if (!copy.approved) {
    const sheetToSync = freshSheet || (state.sheets || []).find(s => s.siteId === copy.siteId && s.month === copy.month) || null;
    if (sheetToSync) {
      const brk = computeRankBreakdown(sheetToSync);
      copy.ssPersons = brk.ssPersons;
      copy.ssDays = brk.ssDays;
      copy.sgPersons = brk.sgPersons;
      copy.sgDays = brk.sgDays;
    }
  }
  populateInvoiceEditor(copy);
  openModal('modal-invoice-editor');
}

function updateInvoiceFutureMonthWarning(month) {
  const warnEl = document.getElementById('inv-future-month-warning');
  const chk = validateAllowedCreationMonth(month, 'Invoice');
  if (warnEl) {
    if (!chk.ok) {
      warnEl.innerHTML = `<div class="font-extrabold uppercase text-crimson-700 dark:text-red-300 mb-0.5">⚠ Upcoming Month Blocked</div><div>${escapeHtml(chk.msg)}</div>`;
      warnEl.classList.remove('hidden');
    } else {
      warnEl.classList.add('hidden');
      warnEl.innerHTML = '';
    }
  }
  return chk;
}

function onInvoiceEditorSiteOrMonthChange() {
  const siteId = document.getElementById('inv-ed-site-id')?.value || '';
  const month = document.getElementById('inv-ed-month')?.value || '';
  const invId = document.getElementById('inv-ed-id')?.value || '';
  const chk = updateInvoiceFutureMonthWarning(month);
  if (!chk.ok) {
    showToast(chk.msg, 'error');
  }
  const isNew = !invId;
  if (isNew && siteId && month) {
    const payload = buildSmartNewInvoicePayload(siteId, month, null);
    const keepBillNo = invBillNoManuallyEdited ? (document.getElementById('inv-ed-billno')?.value || payload.billNo) : payload.billNo;
    payload.billNo = keepBillNo;
    populateInvoiceEditor(payload);
    return;
  }
  updateInvoiceSmartRefUI(siteId, month, Boolean(document.getElementById('inv-ed-gst-applied')?.checked), invId);
  refreshInvoicePreview();
}

function populateInvoiceEditor(inv) {
  const site = state.sites.find(s => s.id === inv.siteId);
  document.getElementById('inv-ed-id').value = inv.id || '';
  const siteSel = document.getElementById('inv-ed-site-id');
  if (siteSel) {
    const accSites = getAccessibleSites();
    const opts = accSites.map(s => `<option value="${s.id}">${escapeHtml(s.name)} (${escapeHtml(s.city)})</option>`);
    if (inv.siteId && !accSites.some(s => s.id === inv.siteId)) {
      const existingSite = (state.sites || []).find(s => s.id === inv.siteId);
      opts.unshift(`<option value="${escapeHtml(inv.siteId)}">${escapeHtml(existingSite ? existingSite.name : 'Archived Site')}</option>`);
    }
    siteSel.innerHTML = opts.join('');
    siteSel.value = inv.siteId || (accSites[0]?.id || '');
  }
  const invMonthEl = document.getElementById('inv-ed-month');
  invMonthEl.max = getMaxAllowedCreationMonth();
  invMonthEl.value = inv.month || ymString(getTodayDate());
  updateInvoiceFutureMonthWarning(invMonthEl.value);
  const initFmt = inv.gstApplied ? 'tally' : (inv.invoiceFormat === 'tally' ? 'tally' : 'executive');
  const fmtEl = document.getElementById('inv-ed-format');
  if (fmtEl) fmtEl.value = initFmt;
  updateInvoiceFormatButtonsUI(initFmt);
  const dimSel = document.getElementById('inv-ed-days-in-month');
  const clampedDim = Math.min(31, Math.max(24, Number(inv.daysInMonth) || 30));
  dimSel.value = String(clampedDim);
  dimSel.disabled = (currentUser.role !== 'admin');

  document.getElementById('inv-ed-billno').value = inv.billNo || '';
  document.getElementById('inv-ed-date').value = inv.date || '';
  document.getElementById('inv-ed-monthlabel').value = inv.monthLabel || '';
  document.getElementById('inv-ed-other-ref').value = inv.otherRef || '';
  document.getElementById('inv-ed-shipto').value = inv.shipToAddress !== undefined
    ? inv.shipToAddress
    : (site ? `${site.name}\n${site.city}` : (inv.toAddress || ''));
  document.getElementById('inv-ed-to').value = inv.toAddress || '';
  document.getElementById('inv-ed-client-gstin').value = inv.clientGstin || '';
  document.getElementById('inv-ed-buyer-state').value = inv.buyerState !== undefined ? inv.buyerState : 'Bihar, Code : 10';
  document.getElementById('inv-ed-desc').value = inv.description !== undefined
    ? inv.description
    : `Providing Security Services at ${site?.name || 'Site'} (${inv.monthLabel || formatBillMonth(inv.month)})`;
  document.getElementById('inv-ed-hsn').value = inv.hsnCode !== undefined ? inv.hsnCode : '998522';

  document.getElementById('inv-ed-po-no').value = inv.poNo || '';
  document.getElementById('inv-ed-pay-terms').value = inv.payTerms || '';
  document.getElementById('inv-ed-delivery-note').value = inv.deliveryNote || '';
  document.getElementById('inv-ed-delivery-date').value = inv.deliveryDate || '';
  document.getElementById('inv-ed-dispatch-doc').value = inv.dispatchDoc || '';
  document.getElementById('inv-ed-dispatched-through').value = inv.dispatchedThrough || '';
  document.getElementById('inv-ed-destination').value = inv.destination || '';
  document.getElementById('inv-ed-terms-delivery').value = inv.termsDelivery || '';


  document.getElementById('inv-ed-ss-persons').value = inv.ssPersons;
  document.getElementById('inv-ed-ss-days').value = inv.ssDays;
  document.getElementById('inv-ed-ss-wage').value = inv.ssWage;
  document.getElementById('inv-ed-ss-shift').value = inv.ssShift || '';
  document.getElementById('inv-ed-ss-remarks').value = inv.ssRemarks || '';

  document.getElementById('inv-ed-sg-persons').value = inv.sgPersons;
  document.getElementById('inv-ed-sg-days').value = inv.sgDays;
  document.getElementById('inv-ed-sg-wage').value = inv.sgWage;
  document.getElementById('inv-ed-sg-shift').value = inv.sgShift || '';
  document.getElementById('inv-ed-sg-remarks').value = inv.sgRemarks || '';

  document.getElementById('inv-ed-service-pct').value = inv.servicePct || 0;
  document.getElementById('inv-ed-gst-applied').checked = Boolean(inv.gstApplied);
  document.getElementById('inv-ed-cgst-on').checked = Boolean(inv.cgstOn);
  document.getElementById('inv-ed-cgst-rate').value = inv.cgstRate ?? 9;
  document.getElementById('inv-ed-sgst-on').checked = Boolean(inv.sgstOn);
  document.getElementById('inv-ed-sgst-rate').value = inv.sgstRate ?? 9;
  document.getElementById('inv-ed-igst-on').checked = Boolean(inv.igstOn);
  document.getElementById('inv-ed-igst-rate').value = inv.igstRate ?? 18;

  const showBankEl = document.getElementById('inv-ed-show-bank');
  if (showBankEl) showBankEl.checked = (inv.showBankDetails !== undefined ? Boolean(inv.showBankDetails) : true);
  const bk = inv.bank || DEFAULT_BANK;
  document.getElementById('inv-ed-bank-ac').value = bk.acNo || DEFAULT_BANK.acNo;
  document.getElementById('inv-ed-bank-name').value = bk.bankName || DEFAULT_BANK.bankName;
  document.getElementById('inv-ed-bank-ifsc').value = bk.ifsc || DEFAULT_BANK.ifsc;
  document.getElementById('inv-ed-bank-pan').value = bk.pan || DEFAULT_BANK.pan;
  document.getElementById('inv-ed-company-gstin').value = bk.companyGstin || DEFAULT_BANK.companyGstin;
  document.getElementById('inv-ed-psara').value = bk.psaraNo || DEFAULT_BANK.psaraNo;

  invBillNoManuallyEdited = Boolean(inv.id);
  const isAdmin = currentUser.role === 'admin';
  document.getElementById('editor-approve-btn').classList.toggle('hidden', !isAdmin);

  toggleInvoiceGstControls(false);
  updateInvoiceSmartRefUI(inv.siteId || '', inv.month || '', Boolean(inv.gstApplied), inv.id || '');
  refreshInvoicePreview(Boolean(inv.approved), inv.approvedBy || null);
}

function syncNonGstEditorFieldVisibility(isGst) {
  const showGstFields = Boolean(isGst);
  document.getElementById('inv-ed-gst-breakdown')?.classList.toggle('hidden', !showGstFields);
  document.getElementById('inv-ed-buyer-gstin-box')?.classList.toggle('hidden', !showGstFields);
  document.getElementById('inv-ed-hsn-box')?.classList.toggle('hidden', !showGstFields);
  // Hide Remarks inputs on Non-GST Bill so the Shift selector expands cleanly
  const ssRem = document.getElementById('inv-ed-ss-remarks');
  const sgRem = document.getElementById('inv-ed-sg-remarks');
  const ssRow = document.getElementById('inv-ed-ss-extra-row');
  const sgRow = document.getElementById('inv-ed-sg-extra-row');
  if (ssRem) ssRem.classList.toggle('hidden', !showGstFields);
  if (sgRem) sgRem.classList.toggle('hidden', !showGstFields);
  if (ssRow) {
    ssRow.classList.toggle('grid-cols-2', showGstFields);
    ssRow.classList.toggle('grid-cols-1', !showGstFields);
  }
  if (sgRow) {
    sgRow.classList.toggle('grid-cols-2', showGstFields);
    sgRow.classList.toggle('grid-cols-1', !showGstFields);
  }
}

function toggleInvoiceGstControls(fromUser = false) {
  const on = Boolean(document.getElementById('inv-ed-gst-applied')?.checked);
  const fmtEl = document.getElementById('inv-ed-format');
  if (fromUser) {
    // Sync 2-option Invoice Type cleanly: GST ON -> Tally GST Invoice | GST OFF -> Non-GST Normal Bill
    const targetFmt = on ? 'tally' : 'executive';
    if (fmtEl) fmtEl.value = targetFmt;
    updateInvoiceFormatButtonsUI(targetFmt);
    if (on) {
      const cg = document.getElementById('inv-ed-cgst-on');
      const sg = document.getElementById('inv-ed-sgst-on');
      const ig = document.getElementById('inv-ed-igst-on');
      if (cg && sg && ig && !cg.checked && !sg.checked && !ig.checked) {
        cg.checked = true;
        sg.checked = true;
      }
    }
  }
  syncNonGstEditorFieldVisibility(on);
  const invId = document.getElementById('inv-ed-id')?.value || '';
  const siteId = document.getElementById('inv-ed-site-id')?.value || '';
  const month = document.getElementById('inv-ed-month')?.value || ymString(getTodayDate());
  // When toggling GST ON/OFF for a new invoice, auto-switch to next sequential GST or Non-GST bill number
  if (fromUser && !invId && !invBillNoManuallyEdited) {
    const nextBill = generateNextInvoiceBillNo(on, month, '');
    const billEl = document.getElementById('inv-ed-billno');
    if (billEl) billEl.value = nextBill;
  }
  updateInvoiceSmartRefUI(siteId, month, on, invId);
}

function updateInvoiceFormatButtonsUI(fmt = 'executive') {
  const b1 = document.getElementById('inv-fmt-btn-executive');
  const b2 = document.getElementById('inv-fmt-btn-tally');
  const lbl = document.getElementById('inv-format-badge-lbl');
  const isTally = fmt === 'tally';
  if (b1) {
    b1.className = !isTally
      ? 'py-2 px-2.5 rounded-lg bg-amber-500 text-obsidian-950 shadow transition'
      : 'py-2 px-2.5 rounded-lg bg-white dark:bg-obsidian-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-amber-400 transition';
  }
  if (b2) {
    b2.className = isTally
      ? 'py-2 px-2.5 rounded-lg bg-blue-600 text-white shadow transition'
      : 'py-2 px-2.5 rounded-lg bg-white dark:bg-obsidian-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-blue-400 transition';
  }
  if (lbl) {
    lbl.textContent = isTally ? 'GST • Tally Invoice' : 'Non-GST • Normal Bill';
    lbl.className = isTally
      ? 'text-[9.5px] font-bold px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-500/20 text-blue-800 dark:text-blue-300'
      : 'text-[9.5px] font-bold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-gold-400/20 text-amber-800 dark:text-gold-400';
  }
}

function setInvoiceFormat(fmt, fromUser = true) {
  const isTally = (fmt === 'tally');
  const el = document.getElementById('inv-ed-format');
  if (el) el.value = isTally ? 'tally' : 'executive';
  const gstCb = document.getElementById('inv-ed-gst-applied');
  if (gstCb) gstCb.checked = isTally;
  if (isTally) {
    const cg = document.getElementById('inv-ed-cgst-on');
    const sg = document.getElementById('inv-ed-sgst-on');
    const ig = document.getElementById('inv-ed-igst-on');
    if (cg && sg && ig && !cg.checked && !sg.checked && !ig.checked) {
      cg.checked = true;
      sg.checked = true;
    }
  }
  updateInvoiceFormatButtonsUI(isTally ? 'tally' : 'executive');
  toggleInvoiceGstControls(fromUser);
  refreshInvoicePreview();
}

function readInvoiceEditorData() {
  const data = {
    id: document.getElementById('inv-ed-id').value,
    siteId: document.getElementById('inv-ed-site-id').value,
    month: document.getElementById('inv-ed-month').value,
    invoiceFormat: document.getElementById('inv-ed-format')?.value || 'executive',
    daysInMonth: Number(document.getElementById('inv-ed-days-in-month').value) || 30,
    billNo: document.getElementById('inv-ed-billno').value.trim(),
    date: document.getElementById('inv-ed-date').value.trim(),
    monthLabel: document.getElementById('inv-ed-monthlabel').value.trim(),
    otherRef: document.getElementById('inv-ed-other-ref').value.trim(),
    shipToAddress: document.getElementById('inv-ed-shipto').value.trim(),
    toAddress: document.getElementById('inv-ed-to').value.trim(),
    clientGstin: document.getElementById('inv-ed-client-gstin').value.trim().toUpperCase(),
    buyerState: document.getElementById('inv-ed-buyer-state').value.trim(),
    description: document.getElementById('inv-ed-desc').value.trim(),
    hsnCode: document.getElementById('inv-ed-hsn').value.trim() || '998522',
    poNo: document.getElementById('inv-ed-po-no').value.trim(),
    payTerms: document.getElementById('inv-ed-pay-terms').value.trim(),
    deliveryNote: document.getElementById('inv-ed-delivery-note').value.trim(),
    deliveryDate: document.getElementById('inv-ed-delivery-date').value.trim(),
    dispatchDoc: document.getElementById('inv-ed-dispatch-doc').value.trim(),
    dispatchedThrough: document.getElementById('inv-ed-dispatched-through').value.trim(),
    destination: document.getElementById('inv-ed-destination').value.trim(),
    termsDelivery: document.getElementById('inv-ed-terms-delivery').value.trim(),
    ssPersons: Number(document.getElementById('inv-ed-ss-persons').value) || 0,
    ssDays: Number(document.getElementById('inv-ed-ss-days').value) || 0,
    ssWage: Number(document.getElementById('inv-ed-ss-wage').value) || 0,
    ssShift: document.getElementById('inv-ed-ss-shift').value,
    ssRemarks: document.getElementById('inv-ed-ss-remarks').value.trim(),
    sgPersons: Number(document.getElementById('inv-ed-sg-persons').value) || 0,
    sgDays: Number(document.getElementById('inv-ed-sg-days').value) || 0,
    sgWage: Number(document.getElementById('inv-ed-sg-wage').value) || 0,
    sgShift: document.getElementById('inv-ed-sg-shift').value,
    sgRemarks: document.getElementById('inv-ed-sg-remarks').value.trim(),
    servicePct: Number(document.getElementById('inv-ed-service-pct').value) || 0,
    gstApplied: document.getElementById('inv-ed-gst-applied').checked,
    cgstOn: document.getElementById('inv-ed-cgst-on').checked,
    cgstRate: Number(document.getElementById('inv-ed-cgst-rate').value) || 0,
    sgstOn: document.getElementById('inv-ed-sgst-on').checked,
    sgstRate: Number(document.getElementById('inv-ed-sgst-rate').value) || 0,
    igstOn: document.getElementById('inv-ed-igst-on').checked,
    igstRate: Number(document.getElementById('inv-ed-igst-rate').value) || 0,
    showBankDetails: document.getElementById('inv-ed-show-bank') ? document.getElementById('inv-ed-show-bank').checked : true,
    bank: {
      acNo: document.getElementById('inv-ed-bank-ac').value.trim(),
      bankName: document.getElementById('inv-ed-bank-name').value.trim(),
      ifsc: document.getElementById('inv-ed-bank-ifsc').value.trim(),
      pan: document.getElementById('inv-ed-bank-pan').value.trim(),
      companyGstin: document.getElementById('inv-ed-company-gstin').value.trim().toUpperCase(),
      psaraNo: document.getElementById('inv-ed-psara').value.trim()
    }
  };
  data.totals = calcInvoiceNumbers(data);
  return data;
}

function fmtIN2(n) {
  return (Number(n) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function refreshInvoicePreview(forceApproved = null, forceApprovedBy = null, marksOverride = null, legacySigOverride = null) {
  const inv = readInvoiceEditorData();
  const existing = inv.id ? state.invoices.find(i => i.id === inv.id) : null;
  const isApproved = forceApproved !== null ? forceApproved : (existing ? existing.approved : false);
  const approvedBy = forceApprovedBy !== null ? forceApprovedBy : (existing ? existing.approvedBy : null);
  const m = marksOverride !== null
    ? normalizeMarks(marksOverride, legacySigOverride)
    : { stamp: isApproved, ceo: isApproved, accountant: false, signature: false };
  const showStamp = m.stamp;
  const showSignature = m.signature;
  const showCeo = m.ceo;
  const showAcc = m.accountant;
  const showBlankSig = Boolean(m.blankSignature);
  const showBlankCeo = Boolean(m.blankCeo);
  const showBlankAcc = Boolean(m.blankAccountant);
  const isGray = Boolean(m.grayscale);
  const t = inv.totals;

  // Update Download PDF/JPG/Direct Print & Admin Lock state (Locked once approved until Admin unlocks!)
  const isAdminRole = currentUser && currentUser.role === 'admin';
  const pBtn = document.getElementById('editor-print-btn');
  const jBtn = document.getElementById('editor-jpg-btn');
  const dpBtn = document.getElementById('editor-direct-print-btn');
  const saveDraftBtn = document.getElementById('editor-save-draft-btn');
  const approveBtn = document.getElementById('editor-approve-btn');
  const unlockBtn = document.getElementById('editor-unlock-btn');
  const lockBanner = document.getElementById('inv-locked-banner');
  const bannerUnlockBtn = document.getElementById('inv-banner-unlock-btn');
  const ctrlPanel = document.getElementById('inv-editor-controls-panel');

  if (isApproved) {
    pBtn.disabled = false;
    pBtn.className = 'px-3.5 py-2 rounded-xl bg-gold-400 hover:bg-amber-400 text-obsidian-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer';
    pBtn.innerHTML = '<i data-lucide="download" class="w-3.5 h-3.5"></i> PDF (Stamps)';
    if (jBtn) {
      jBtn.disabled = false;
      jBtn.className = 'px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer';
    }
    if (dpBtn) {
      dpBtn.disabled = false;
      dpBtn.className = 'px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer';
    }
    if (saveDraftBtn) saveDraftBtn.classList.add('hidden');
    if (approveBtn) approveBtn.classList.add('hidden');
    if (unlockBtn) unlockBtn.classList.toggle('hidden', !isAdminRole);
    if (lockBanner) lockBanner.classList.remove('hidden');
    if (bannerUnlockBtn) bannerUnlockBtn.classList.toggle('hidden', !isAdminRole);
    if (ctrlPanel) {
      ctrlPanel.querySelectorAll('input, textarea, select, button').forEach(el => {
        if (el.id === 'inv-banner-unlock-btn') return;
        if (el.type === 'hidden') return;
        el.disabled = true;
        if (el.tagName !== 'BUTTON') el.classList.add('opacity-60', 'cursor-not-allowed');
      });
    }
  } else {
    pBtn.disabled = true;
    pBtn.className = 'px-3.5 py-2 rounded-xl bg-slate-700 text-slate-400 text-xs font-bold inline-flex items-center gap-1.5 cursor-not-allowed';
    pBtn.innerHTML = '<i data-lucide="lock" class="w-3.5 h-3.5"></i> Approve to Download';
    if (jBtn) {
      jBtn.disabled = true;
      jBtn.className = 'px-3.5 py-2 rounded-xl bg-slate-700 text-slate-400 text-xs font-bold inline-flex items-center gap-1.5 cursor-not-allowed';
    }
    if (dpBtn) {
      dpBtn.disabled = true;
      dpBtn.className = 'px-3.5 py-2 rounded-xl bg-slate-700 text-slate-400 text-xs font-bold inline-flex items-center gap-1.5 cursor-not-allowed';
    }
    if (saveDraftBtn) saveDraftBtn.classList.remove('hidden');
    if (approveBtn) approveBtn.classList.toggle('hidden', !isAdminRole);
    if (unlockBtn) unlockBtn.classList.add('hidden');
    if (lockBanner) lockBanner.classList.add('hidden');
    if (ctrlPanel) {
      ctrlPanel.querySelectorAll('input, textarea, select, button').forEach(el => {
        if (el.id === 'inv-ed-days-in-month') {
          el.disabled = !isAdminRole;
          return;
        }
        el.disabled = false;
        el.classList.remove('opacity-60', 'cursor-not-allowed');
      });
    }
  }

  const buyerLinesHtml = (inv.toAddress || '').split('\n').filter(Boolean).map((l, idx) =>
    `<div class="${idx === 0 ? 'font-extrabold text-slate-950' : 'font-semibold text-slate-800'}">${escapeHtml(l)}</div>`
  ).join('');
  const shipLinesHtml = (inv.shipToAddress || inv.toAddress || '').split('\n').filter(Boolean).map((l, idx) =>
    `<div class="${idx === 0 ? 'font-extrabold text-slate-950' : 'font-semibold text-slate-800'}">${escapeHtml(l)}</div>`
  ).join('');
  const descText = (inv.description || 'Providing Security Services').replace(/\n/g, ' — ');

  const totalPersons = inv.ssPersons + inv.sgPersons;
  const totalDays = inv.ssDays + inv.sgDays;

  let taxRowsHtml = '';
  let taxRowCount = 0;
  if (inv.gstApplied) {
    if (inv.cgstOn) {
      taxRowCount++;
      taxRowsHtml += `
        <tr>
          <td colspan="2" class="px-2.5 py-1 font-bold text-center text-[10.5px]">CGST @ ${inv.cgstRate}%</td>
          <td class="px-2.5 py-1 font-mono font-bold text-right text-[11px]">${fmtRound0(t.cgstAmt)}</td>
          <td class="px-2 py-1"></td>
        </tr>`;
    }
    if (inv.sgstOn) {
      taxRowCount++;
      taxRowsHtml += `
        <tr>
          <td colspan="2" class="px-2.5 py-1 font-bold text-center text-[10.5px]">SGST @ ${inv.sgstRate}%</td>
          <td class="px-2.5 py-1 font-mono font-bold text-right text-[11px]">${fmtRound0(t.sgstAmt)}</td>
          <td class="px-2 py-1"></td>
        </tr>`;
    }
    if (inv.igstOn) {
      taxRowCount++;
      taxRowsHtml += `
        <tr>
          <td colspan="2" class="px-2.5 py-1 font-bold text-center text-[10.5px]">IGST @ ${inv.igstRate}%</td>
          <td class="px-2.5 py-1 font-mono font-bold text-right text-[11px]">${fmtRound0(t.igstAmt)}</td>
          <td class="px-2 py-1"></td>
        </tr>`;
    }
  }
  if (taxRowCount === 0) {
    taxRowCount = 1;
    taxRowsHtml = `
      <tr>
        <td colspan="2" class="px-2.5 py-1 font-bold text-center text-[10.5px] text-slate-500">GST (NOT APPLIED)</td>
        <td class="px-2.5 py-1 font-mono text-right text-[11px] text-slate-500">0.00</td>
        <td class="px-2 py-1"></td>
      </tr>`;
  }

  const roundSign = t.roundOff > 0 ? '+' : '';
  const bankRowSpan = 6 + taxRowCount;

  // Optional extra references (only rendered if user filled them in, keeping layout compact)
  const optMetaParts = [];
  if (inv.poNo) optMetaParts.push(`<span><span class="text-slate-500">PO:</span> <strong class="font-mono">${escapeHtml(inv.poNo)}</strong></span>`);
  if (inv.otherRef) optMetaParts.push(`<span><span class="text-slate-500">Ref:</span> <strong>${escapeHtml(inv.otherRef)}</strong></span>`);
  if (inv.payTerms) optMetaParts.push(`<span><span class="text-slate-500">Terms:</span> <strong>${escapeHtml(inv.payTerms)}</strong></span>`);

  if (inv.invoiceFormat === 'tally') {
    const descBlockLines = (inv.description || 'Providing Security Services').split('\n').filter(Boolean).map(l => `<div>${escapeHtml(l)}</div>`).join('');
    const activeTaxLabels = [];
    if (inv.gstApplied) {
      if (inv.igstOn) activeTaxLabels.push('IGST');
      if (inv.cgstOn) activeTaxLabels.push('CGST');
      if (inv.sgstOn) activeTaxLabels.push('SGST');
    }
    const ssWpdDisplay = t.ssPerDay > 0 ? ncssRoundHalfDown(t.ssPerDay).toLocaleString('en-IN') : '0';
    const sgWpdDisplay = t.sgPerDay > 0 ? ncssRoundHalfDown(t.sgPerDay).toLocaleString('en-IN') : '0';

    // Build Tally right-side GST rows cleanly matching the uploaded format
    const tallyTaxRows = [];
    if (inv.gstApplied) {
      const activeList = [];
      if (inv.cgstOn) activeList.push({ label: 'CGST', rate: inv.cgstRate, amt: t.cgstAmt });
      if (inv.sgstOn) activeList.push({ label: 'SGST', rate: inv.sgstRate, amt: t.sgstAmt });
      if (inv.igstOn) activeList.push({ label: 'IGST', rate: inv.igstRate, amt: t.igstAmt });
      if (activeList.length === 0) {
        tallyTaxRows.push(`
          <tr class="text-[10.5px]">
            <td class="px-1.5 py-1.5"></td>
            <td class="px-1.5 py-1.5"></td>
            <td class="px-1.5 py-1.5 text-center font-semibold">GST</td>
            <td class="px-1.5 py-1.5 text-center font-mono">0</td>
            <td class="px-1.5 py-1.5 text-center font-semibold text-slate-500">N/A</td>
            <td class="px-2 py-1.5 text-right font-mono">0.00</td>
          </tr>`);
      } else {
        activeList.forEach((tx, idx) => {
          tallyTaxRows.push(`
            <tr class="text-[10.5px]">
              <td class="px-1.5 py-1.5"></td>
              <td class="px-1.5 py-1.5"></td>
              <td class="px-1.5 py-1.5 text-center font-semibold">${idx === 0 ? 'GST' : ''}</td>
              <td class="px-1.5 py-1.5 text-center font-mono">${idx === 0 ? (inv.igstOn && !inv.cgstOn && !inv.sgstOn ? (inv.igstRate + '%') : '0') : ''}</td>
              <td class="px-1.5 py-1.5 text-center font-semibold whitespace-nowrap">${tx.label} &nbsp; ${tx.rate}%</td>
              <td class="px-2 py-1.5 text-right font-mono font-bold">${fmtRound0(tx.amt)}</td>
            </tr>`);
        });
      }
    } else {
      tallyTaxRows.push(`
        <tr class="text-[10.5px]">
          <td class="px-1.5 py-1.5"></td>
          <td class="px-1.5 py-1.5"></td>
          <td class="px-1.5 py-1.5 text-center font-semibold">GST</td>
          <td class="px-1.5 py-1.5 text-center font-mono">0</td>
          <td class="px-1.5 py-1.5 text-center font-semibold text-slate-500">NOT APPLIED</td>
          <td class="px-2 py-1.5 text-right font-mono">0.00</td>
        </tr>`);
    }

    const tallyBodyRowSpan = 5 + tallyTaxRows.length;

    document.getElementById('invoice-print-area').innerHTML = `
      <!-- Type 2: Tally Classic Grid Invoice (Matching Uploaded Physical Bill — No QR Code) -->
      <div id="invoice-a4-sheet" class="border-2 border-slate-900 bg-white text-slate-900 font-sans ${isGray ? 'ncss-grayscale-mode' : ''}">
        <!-- Top Centered Title -->
        <div class="text-center py-2 border-b border-slate-900 font-bold text-sm tracking-[0.12em] uppercase">
          ${inv.gstApplied ? 'TAX INVOICE' : 'BILL'}
        </div>

        <!-- Upper 2-Column Split: Supplier/Consignee/Buyer (Left) | Invoice Meta Grid (Right) -->
        <table class="w-full border-collapse text-slate-900 text-[10.5px] leading-snug">
          <tbody>
            <tr>
              <!-- LEFT 44%: Supplier + Consignee + Buyer -->
              <td class="w-[44%] p-0 align-top border-r border-slate-900">
                <!-- Box 1: Company / Supplier -->
                <div class="p-2 border-b border-slate-900">
                  <div class="font-extrabold uppercase text-[11px] leading-tight text-slate-950">
                    NAVJAWAN COMMANDO SECURITY SERVICE PVT. LTD. (OPC)
                  </div>
                  <div class="text-[10px] mt-0.5">RO:- Rattubigha Chowk, Dalmianagar, Dehri, Bihar-821305</div>
                  <div class="flex items-center justify-between gap-2 text-[10px] font-semibold mt-0.5">
                    <span>${inv.gstApplied ? `GST:- <span class="font-mono font-bold">${escapeHtml(inv.bank.companyGstin || '10AAECN7156K1ZG')}</span>` : ''}</span>
                    <span class="font-bold">PSARA</span>
                  </div>
                  <div class="text-[10px] font-mono">${escapeHtml(inv.bank.psaraNo || '04/2017(2)2005')}</div>
                </div>

                <!-- Box 2: Consignee (Ship to) -->
                <div class="p-2 border-b border-slate-900 min-h-[62px]">
                  <div class="text-[9.5px] text-slate-600">Consignee (Ship to)</div>
                  <div class="text-[10px] leading-snug mt-0.5">${shipLinesHtml || '<span class="text-slate-400">—</span>'}</div>
                </div>

                <!-- Box 3: Buyer (Bill to) -->
                <div class="p-2 min-h-[78px]">
                  <div class="text-[9.5px] text-slate-600">Buyer (Bill to)</div>
                  <div class="text-[10px] leading-snug mt-0.5">${buyerLinesHtml || '<span class="text-slate-400">—</span>'}</div>
                  ${inv.gstApplied && inv.clientGstin ? `<div class="text-[10px] mt-1">GSTIN/UIN : <strong class="font-mono">${escapeHtml(inv.clientGstin)}</strong></div>` : ''}
                  ${inv.buyerState ? `<div class="text-[10px]">State Name : <strong>${escapeHtml(inv.buyerState)}</strong></div>` : ''}
                </div>
              </td>

              <!-- RIGHT 56%: Tally Metadata Grid -->
              <td class="w-[56%] p-0 align-top">
                <table class="w-full h-full border-collapse text-[10px]">
                  <tbody>
                    <tr>
                      <td class="w-1/2 px-2 py-1.5 border-b border-r border-slate-900 align-top">
                        <div class="text-[9px] text-slate-600">Invoice No.</div>
                        <div class="font-bold font-mono text-[11px] text-slate-950 mt-0.5">${escapeHtml(inv.billNo)}</div>
                      </td>
                      <td class="w-1/2 px-2 py-1.5 border-b border-slate-900 align-top">
                        <div class="text-[9px] text-slate-600">Dated</div>
                        <div class="font-bold font-mono text-[11px] text-slate-950 mt-0.5">${escapeHtml(inv.date)}</div>
                      </td>
                    </tr>
                    <tr>
                      <td class="px-2 py-1 border-b border-r border-slate-900 align-top min-h-[26px]">
                        <div class="text-[9px] text-slate-600">Delivery Note</div>
                        <div class="font-semibold text-[10px] min-h-[12px]">${escapeHtml(inv.deliveryNote || '')}</div>
                      </td>
                      <td class="px-2 py-1 border-b border-slate-900 align-top">
                        <div class="text-[9px] text-slate-600">Mode/Terms of Payment</div>
                        <div class="font-semibold text-[10px] min-h-[12px]">${escapeHtml(inv.payTerms || '')}</div>
                      </td>
                    </tr>
                    <tr>
                      <td class="px-2 py-1.5 border-b border-r border-slate-900 align-top">
                        <div class="text-[9px] text-slate-600 font-semibold">Reference No. &amp; Date. INVOICE</div>
                        <div class="font-bold text-[10.5px] uppercase mt-0.5">${escapeHtml(inv.monthLabel)}</div>
                      </td>
                      <td class="px-2 py-1.5 border-b border-slate-900 align-top">
                        <div class="text-[9px] text-slate-600">Other References</div>
                        <div class="font-semibold text-[10px] mt-0.5">${escapeHtml(inv.otherRef || '')}</div>
                      </td>
                    </tr>
                    <tr>
                      <td class="px-2 py-1 border-b border-r border-slate-900 align-top">
                        <div class="text-[9px] text-slate-600">Buyer's Order No.</div>
                        <div class="font-semibold text-[10px] font-mono min-h-[12px]">${inv.poNo ? 'PO No.- ' + escapeHtml(inv.poNo) : 'PO No.-'}</div>
                      </td>
                      <td class="px-2 py-1 border-b border-slate-900 align-top">
                        <div class="text-[9px] text-slate-600">Delivery Note Date</div>
                        <div class="font-semibold text-[10px] min-h-[12px]">${escapeHtml(inv.deliveryDate || '')}</div>
                      </td>
                    </tr>
                    <tr>
                      <td class="px-2 py-1 border-b border-r border-slate-900 align-top">
                        <div class="text-[9px] text-slate-600">Dispatch Doc No.</div>
                        <div class="font-semibold text-[10px] min-h-[12px]">${escapeHtml(inv.dispatchDoc || '')}</div>
                      </td>
                      <td class="px-2 py-1 border-b border-slate-900 align-top">
                        <div class="text-[9px] text-slate-600">Destination</div>
                        <div class="font-semibold text-[10px] min-h-[12px]">${escapeHtml(inv.destination || '')}</div>
                      </td>
                    </tr>
                    <tr>
                      <td class="px-2 py-1 border-b border-r border-slate-900 align-top">
                        <div class="text-[9px] text-slate-600">Dispatched through</div>
                        <div class="font-semibold text-[10px] min-h-[12px]">${escapeHtml(inv.dispatchedThrough || '')}</div>
                      </td>
                      <td class="px-2 py-1 border-b border-slate-900 align-top"></td>
                    </tr>
                    <tr>
                      <td colspan="2" class="px-2 py-1.5 align-top min-h-[54px]">
                        <div class="text-[9px] text-slate-600 text-center">Terms of Delivery</div>
                        <div class="font-semibold text-[10px] mt-1 min-h-[34px]">${escapeHtml(inv.termsDelivery || '')}</div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>
          </tbody>
        </table>

        <!-- Main 9-Column Tally Particulars & Rate Breakdown Table -->
        <table class="ncss-tally-table w-full border-collapse text-slate-900 -mt-[1px]">
          <thead>
            <tr class="text-[9.5px] font-bold text-center bg-slate-50">
              <th class="px-1 py-1.5 w-[5%]">Sl<br/>No.</th>
              <th class="px-2 py-1.5 w-[24%]">Description of Goods</th>
              <th class="px-1.5 py-1.5 w-[10%]">HSN/SAC</th>
              <th class="px-1.5 py-1.5 w-[8%]">Rank</th>
              <th class="px-1.5 py-1.5 w-[7%]">No.'s</th>
              <th class="px-1.5 py-1.5 w-[9%]">Work Days</th>
              <th class="px-1.5 py-1.5 w-[8%]">WPD</th>
              <th class="px-1.5 py-1.5 w-[12%]">WPM</th>
              <th class="px-2 py-1.5 w-[17%]">Amount</th>
            </tr>
          </thead>
          <tbody>
            <!-- Row 1: S/S (with rowspan cells for Sl No, Description + Round Stamp, HSN/SAC) -->
            <tr class="text-[10.5px]">
              <td rowspan="${tallyBodyRowSpan}" class="px-1 py-2 text-center align-top font-mono font-semibold">1</td>
              <td rowspan="${tallyBodyRowSpan}" class="px-2 py-2 align-top text-center">
                <div class="font-bold text-[10.5px] leading-snug">${descBlockLines}</div>
                ${activeTaxLabels.length ? `<div class="mt-2 space-y-0.5 text-[10px] font-bold">${activeTaxLabels.map(lbl => `<div>${lbl}</div>`).join('')}</div>` : ''}
                ${showStamp ? `<div class="mt-3 flex justify-center"><img src="${NCSS_STAMP}" alt="N.C.S.S. Official Stamp" class="w-24 h-24 object-contain opacity-90 -rotate-6 select-none" /></div>` : (!isApproved ? `<div class="mt-4 inline-block px-2 py-0.5 rounded border border-amber-400 bg-amber-50 text-amber-800 text-[9px] font-bold uppercase">Draft</div>` : '')}
              </td>
              <td rowspan="${tallyBodyRowSpan}" class="px-1.5 py-2 text-center align-top font-mono font-semibold">${escapeHtml(inv.hsnCode || '998522')}</td>
              <td class="px-1.5 py-1.5 text-center font-bold">
                <div>S/S</div>
                ${inv.ssShift ? `<div class="text-[8px] font-normal text-slate-600">${escapeHtml(inv.ssShift)}</div>` : ''}
              </td>
              <td class="px-1.5 py-1.5 text-center font-mono font-semibold">${inv.ssPersons}</td>
              <td class="px-1.5 py-1.5 text-center font-mono font-semibold">${inv.ssDays}</td>
              <td class="px-1.5 py-1.5 text-center font-mono">${ssWpdDisplay}</td>
              <td class="px-1.5 py-1.5 text-center font-mono font-semibold">${ncssRoundHalfDown(inv.ssWage || 0).toLocaleString('en-IN')}</td>
              <td class="px-2 py-1.5 text-right font-mono font-bold">${fmtRound0(t.ssTotal)}</td>
            </tr>

            <!-- Row 2: S/G -->
            <tr class="text-[10.5px]">
              <td class="px-1.5 py-1.5 text-center font-bold">
                <div>S/G</div>
                ${inv.sgShift ? `<div class="text-[8px] font-normal text-slate-600">${escapeHtml(inv.sgShift)}</div>` : ''}
              </td>
              <td class="px-1.5 py-1.5 text-center font-mono font-semibold">${inv.sgPersons}</td>
              <td class="px-1.5 py-1.5 text-center font-mono font-semibold">${inv.sgDays}</td>
              <td class="px-1.5 py-1.5 text-center font-mono">${sgWpdDisplay}</td>
              <td class="px-1.5 py-1.5 text-center font-mono font-semibold">${ncssRoundHalfDown(inv.sgWage || 0).toLocaleString('en-IN')}</td>
              <td class="px-2 py-1.5 text-right font-mono font-bold">${fmtRound0(t.sgTotal)}</td>
            </tr>

            <!-- Row 3: Total & GROSS AMT -->
            <tr class="text-[10.5px] font-bold">
              <td class="px-1.5 py-1.5 text-center">Total</td>
              <td class="px-1.5 py-1.5 text-center font-mono">${totalPersons}</td>
              <td class="px-1.5 py-1.5 text-center font-mono">${totalDays}</td>
              <td colspan="2" class="px-1.5 py-1.5 text-center uppercase">GROSS AMT</td>
              <td class="px-2 py-1.5 text-right font-mono">${fmtRound0(t.subTotal)}</td>
            </tr>

            <!-- Row 4: SERVICE CHARGES -->
            <tr class="text-[10.5px]">
              <td class="px-1.5 py-1.5"></td>
              <td class="px-1.5 py-1.5"></td>
              <td class="px-1.5 py-1.5"></td>
              <td colspan="2" class="px-1.5 py-1.5 text-center font-bold uppercase text-[9.5px]">SERVICE CHARGES ${inv.servicePct}%</td>
              <td class="px-2 py-1.5 text-right font-mono font-semibold">${fmtRound0(t.serviceAmt)}</td>
            </tr>

            <!-- Row 5: TOTAL GR -->
            <tr class="text-[10.5px] font-bold">
              <td class="px-1.5 py-1.5"></td>
              <td class="px-1.5 py-1.5"></td>
              <td class="px-1.5 py-1.5"></td>
              <td colspan="2" class="px-1.5 py-1.5 text-center uppercase">TOTAL GR</td>
              <td class="px-2 py-1.5 text-right font-mono">${fmtRound0(t.taxableTotal)}</td>
            </tr>

            <!-- GST / CGST / SGST / IGST Rows -->
            ${tallyTaxRows.join('')}

            <!-- Final Grand Total Row -->
            <tr class="text-[11px] font-extrabold bg-slate-50/70">
              <td class="px-1 py-2"></td>
              <td class="px-2 py-2 text-right">Total</td>
              <td class="px-1.5 py-2"></td>
              <td class="px-1.5 py-2"></td>
              <td class="px-1.5 py-2"></td>
              <td class="px-1.5 py-2"></td>
              <td class="px-1.5 py-2"></td>
              <td class="px-1.5 py-2"></td>
              <td class="px-2 py-2 text-right font-mono text-[12px]">₹ ${t.grandTotal.toLocaleString('en-IN')}</td>
            </tr>
          </tbody>
        </table>

        <!-- Amount Chargeable (in words) & Company's Bank Details (NO QR CODE!) -->
        <div class="px-3 py-2 border-t border-slate-900 text-[10.5px]">
          <div class="flex items-center justify-between text-[9.5px] text-slate-600">
            <span>Amount Chargeable (in words)</span>
            <span class="italic font-semibold">E. &amp; O.E</span>
          </div>
          <div class="font-extrabold uppercase text-[11px] mt-0.5 text-slate-950">
            INR :- ${numberToIndianWords(t.grandTotal).toUpperCase()}
          </div>

          ${inv.showBankDetails !== false ? `
          <div class="mt-2.5 pt-2 border-t border-slate-300 grid grid-cols-1 sm:grid-cols-2 gap-3 text-[10px]">
            <div class="space-y-0.5">
              <div class="font-bold text-slate-700 mb-0.5">Company's Bank Details</div>
              <div class="flex gap-2"><span class="w-28 text-slate-600">Bank Name</span><span class="font-bold">: ${escapeHtml(inv.bank.bankName)}</span></div>
              <div class="flex gap-2"><span class="w-28 text-slate-600">A/c No.</span><span class="font-mono font-bold">: ${escapeHtml(inv.bank.acNo)}</span></div>
              <div class="flex gap-2"><span class="w-28 text-slate-600">Branch &amp; IFS Code</span><span class="font-mono font-bold">: ${escapeHtml(inv.bank.ifsc)}</span></div>
            </div>
            <div class="space-y-0.5 sm:text-right self-end">
              ${inv.bank.pan ? `<div><span class="text-slate-600">PAN No.:</span> <span class="font-mono font-bold">${escapeHtml(inv.bank.pan)}</span></div>` : ''}
              <div><span class="text-slate-600">Contact:</span> <span class="font-mono font-semibold">9162376522, 9097806695</span></div>
            </div>
          </div>` : `
          <div class="mt-2 pt-1.5 border-t border-slate-300 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-600">
            <div>${inv.gstApplied && inv.bank.pan ? `<span>PAN No.:</span> <span class="font-mono font-bold text-slate-900">${escapeHtml(inv.bank.pan)}</span>` : '<span>Payment payable as per agreed billing terms.</span>'}</div>
            <div><span>Contact:</span> <span class="font-mono font-semibold text-slate-900">9162376522, 9097806695</span></div>
          </div>`}
        </div>

        <!-- Bottom 3-Column Footer: Declaration | Accountant | Authorised Signatory -->
        <table class="w-full border-collapse border-t border-slate-900 text-[10px]">
          <tbody>
            <tr>
              <td class="w-[28%] p-2.5 border-r border-slate-900 align-top">
                <div class="font-bold underline text-[10px] mb-1">Declaration</div>
                <p class="text-[9.5px] leading-snug text-slate-700">
                  We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.
                </p>
              </td>
              <td class="w-[36%] p-2.5 align-bottom text-center">
                <div class="min-h-[64px] flex items-end justify-center">
                  ${showAcc ? `<img src="${NCSS_ACCOUNTANT_STAMP}" alt="Accountant Stamp" class="h-16 w-auto object-contain mx-auto select-none" />` : ''}
                </div>
                <div class="font-bold uppercase text-[10px] tracking-wider text-slate-800 border-t border-slate-700 pt-0.5 mt-1 inline-block px-5">ACCOUNTANT</div>
                <div class="text-[9px] text-slate-600">N.C.S.S. Pvt. Ltd. (OPC)</div>
              </td>
              <td class="w-[36%] p-2.5 align-bottom text-center">
                <div class="font-extrabold text-[10.5px] text-slate-900 mb-1">For N.C.S.S. Pvt. Ltd. (OPC)</div>
                <div class="flex items-end justify-center gap-3">
                  ${(showCeo || showBlankCeo) ? `
                    <div class="text-center flex-1">
                      <div class="min-h-[56px] flex items-end justify-center">
                        ${showCeo ? `<img src="${NCSS_CEO_STAMP}" alt="CEO Stamp" class="h-14 w-auto object-contain select-none" />` : ''}
                      </div>
                      <div class="font-bold text-[9.5px] text-slate-900 border-t border-slate-700 pt-0.5 mt-1 uppercase whitespace-nowrap">Chief Executive Officer</div>
                    </div>` : ''}
                  ${(showSignature || showBlankSig || (!showCeo && !showBlankCeo)) ? `
                    <div class="text-center flex-1">
                      <div class="min-h-[56px] flex items-end justify-center">
                        ${showSignature ? `<img src="${NCSS_SIGNATURE}" alt="Authorised Signatory" class="h-14 w-auto object-contain select-none" />` : ''}
                      </div>
                      <div class="font-bold text-[9.5px] text-slate-900 border-t border-slate-700 pt-0.5 mt-1 uppercase whitespace-nowrap">Authorised Signatory</div>
                    </div>` : ''}
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>`;

    safeIcons();
    return;
  }

  // Build Right-Side Summary Rows Dynamically (NEVER show same Total/Sub-Total number twice!)
  const execSummaryRows = [];
  if (!inv.gstApplied) {
    // Non-GST Normal Bill: Clean & concise — if no Service Charge, show ONLY ONE SUB-TOTAL row!
    if (t.serviceAmt > 0) {
      execSummaryRows.push(`
        <td colspan="2" class="px-2.5 py-1.5 font-bold text-center text-[10.5px] text-slate-700">SUB-TOTAL</td>
        <td class="px-2.5 py-1.5 font-mono font-bold text-right text-[11px]">${fmtRound0(t.subTotal)}</td>`);
      execSummaryRows.push(`
        <td colspan="2" class="px-2.5 py-1.5 font-bold text-center text-[10.5px] text-slate-700">SERVICE CHARGE @ ${inv.servicePct}%</td>
        <td class="px-2.5 py-1.5 font-mono font-bold text-right text-[11px]">${fmtRound0(t.serviceAmt)}</td>`);
      if (t.roundOff !== 0) {
        execSummaryRows.push(`
          <td colspan="2" class="px-2.5 py-1 font-bold text-center text-[10.5px] text-slate-600">ROUND OFF</td>
          <td class="px-2.5 py-1 font-mono font-bold text-right text-[11px]">${roundSign}${fmtRound0(t.roundOff)}</td>`);
      }
      execSummaryRows.push(`
        <td colspan="2" class="px-2.5 py-2.5 font-display text-sm font-bold text-center tracking-widest ${isGray ? 'bg-slate-200 text-slate-950' : 'bg-[#0B1120] text-[#F5B82E]'}">GRAND TOTAL</td>
        <td class="px-2.5 py-2.5 font-mono font-extrabold text-right text-sm ${isGray ? 'bg-slate-200 text-slate-950' : 'bg-[#0B1120] text-[#F5B82E]'}">₹${fmtRound0(t.grandTotal)}</td>`);
    } else {
      if (t.roundOff !== 0) {
        execSummaryRows.push(`
          <td colspan="2" class="px-2.5 py-1 font-bold text-center text-[10.5px] text-slate-600">ROUND OFF</td>
          <td class="px-2.5 py-1 font-mono font-bold text-right text-[11px]">${roundSign}${fmtRound0(t.roundOff)}</td>`);
      }
      execSummaryRows.push(`
        <td colspan="2" class="px-2.5 py-3 font-display text-sm font-bold text-center tracking-widest ${isGray ? 'bg-slate-200 text-slate-950' : 'bg-[#0B1120] text-[#F5B82E]'}">SUB-TOTAL</td>
        <td class="px-2.5 py-3 font-mono font-extrabold text-right text-base ${isGray ? 'bg-slate-200 text-slate-950' : 'bg-[#0B1120] text-[#F5B82E]'}">₹${fmtRound0(t.grandTotal)}</td>`);
    }
  } else {
    // Fallback if GST is enabled in executive format
    execSummaryRows.push(`
      <td colspan="2" class="px-2.5 py-1 font-bold text-center text-[10.5px] text-slate-700">SUB-TOTAL</td>
      <td class="px-2.5 py-1 font-mono font-bold text-right text-[11px]">${fmtRound0(t.subTotal)}</td>`);
    if (t.serviceAmt > 0) {
      execSummaryRows.push(`
        <td colspan="2" class="px-2.5 py-1 font-bold text-center text-[10.5px] text-slate-700">SERVICE CHARGE @ ${inv.servicePct}%</td>
        <td class="px-2.5 py-1 font-mono font-bold text-right text-[11px]">${fmtRound0(t.serviceAmt)}</td>`);
    }
    if (inv.cgstOn) {
      execSummaryRows.push(`
        <td colspan="2" class="px-2.5 py-1 font-bold text-center text-[10.5px]">CGST @ ${inv.cgstRate}%</td>
        <td class="px-2.5 py-1 font-mono font-bold text-right text-[11px]">${fmtRound0(t.cgstAmt)}</td>`);
    }
    if (inv.sgstOn) {
      execSummaryRows.push(`
        <td colspan="2" class="px-2.5 py-1 font-bold text-center text-[10.5px]">SGST @ ${inv.sgstRate}%</td>
        <td class="px-2.5 py-1 font-mono font-bold text-right text-[11px]">${fmtRound0(t.sgstAmt)}</td>`);
    }
    if (inv.igstOn) {
      execSummaryRows.push(`
        <td colspan="2" class="px-2.5 py-1 font-bold text-center text-[10.5px]">IGST @ ${inv.igstRate}%</td>
        <td class="px-2.5 py-1 font-mono font-bold text-right text-[11px]">${fmtRound0(t.igstAmt)}</td>`);
    }
    if (t.roundOff !== 0) {
      execSummaryRows.push(`
        <td colspan="2" class="px-2.5 py-1 font-bold text-center text-[10.5px] text-slate-600">ROUND OFF</td>
        <td class="px-2.5 py-1 font-mono font-bold text-right text-[11px]">${roundSign}${fmtRound0(t.roundOff)}</td>`);
    }
    execSummaryRows.push(`
      <td colspan="2" class="px-2.5 py-2 font-display text-sm font-bold text-center tracking-widest ${isGray ? 'bg-slate-200 text-slate-950' : 'bg-[#0B1120] text-[#F5B82E]'}">GRAND TOTAL</td>
      <td class="px-2.5 py-2 font-mono font-extrabold text-right text-sm ${isGray ? 'bg-slate-200 text-slate-950' : 'bg-[#0B1120] text-[#F5B82E]'}">₹${fmtRound0(t.grandTotal)}</td>`);
  }

  const execBankRowSpan = execSummaryRows.length;
  const execFirstRightRow = execSummaryRows[0] || '';
  const execRestRightRows = execSummaryRows.slice(1).map(r => `<tr>${r}</tr>`).join('');

  document.getElementById('invoice-print-area').innerHTML = `
    <!-- Option 1: Non-GST Normal Bill (Zero GSTIN on Top, Zero Remarks Column, Single Clean SUB-TOTAL) -->
    <div id="invoice-a4-sheet" class="border-2 border-slate-900 rounded-xl overflow-hidden shadow-sm bg-white text-slate-900 ${isGray ? 'ncss-grayscale-mode' : ''}">
      <!-- Top Compliance Ribbon -->
      <div class="${isGray ? 'bg-white text-slate-900 border-b-2 border-slate-900' : 'bg-[#0B1120] text-white border-b-[3px] border-[#D4AF37]'} px-4 py-1.5 flex items-center justify-between text-[9.5px] font-mono">
        <span class="tracking-wide ${isGray ? 'text-slate-700 font-semibold' : 'text-slate-300'}">CIN-U93000BR2014OPC022665</span>
        <span class="px-3.5 py-0.5 rounded-full ${isGray ? 'bg-slate-100 border border-slate-900 text-slate-950' : 'bg-[#D4AF37]/20 border border-[#D4AF37] text-[#F5B82E]'} font-display text-sm font-bold tracking-[0.18em]">${inv.gstApplied ? 'TAX INVOICE' : 'BILL'}</span>
        <span class="tracking-wide ${isGray ? 'text-slate-700 font-semibold' : 'text-slate-300'}">UNDER PASARA ${escapeHtml(inv.bank.psaraNo || 'BIH/10/7(2)2005')}</span>
      </div>

      <!-- Premium Single-Line Letterhead (NO GSTIN on Non-GST Bill!) -->
      <div class="px-3 py-2 ${isGray ? 'bg-white' : 'bg-gradient-to-r from-amber-50/70 via-white to-amber-50/70'} border-b-2 border-slate-900 flex items-center gap-3">
        <div class="w-20 h-20 rounded-full bg-white p-1 border-2 ${isGray ? 'border-slate-700' : 'border-[#D4AF37]'} shadow flex items-center justify-center shrink-0">
          <img src="${NCSS_LOGO}" alt="N.C.S.S." class="w-full h-full object-contain ${isGray ? 'grayscale' : ''}" />
        </div>
        <div class="flex-1 min-w-0 text-center ncss-fit-wrap">
          <h2 class="ncss-bill-title-single font-bold uppercase text-[#0B1120]">
            NAVJAWAN COMMANDO SECURITY SERVICE PVT. LTD. (OPC)
          </h2>
          <div class="w-3/4 mx-auto h-[2px] ${isGray ? 'bg-slate-400' : 'bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent'} my-1"></div>
          <p class="text-[9.5px] font-bold text-slate-700 tracking-tight">
            COMMAND OFFICE: KALIKA MARKET, NEAR PETROL PUMP, RATTUBIGHA CHOWK, DALMIANAGAR, ROHTAS (BIHAR) - 821305
          </p>
          <p class="text-[9.5px] font-semibold text-slate-800 mt-0.5">
            CONTACT: <span class="font-mono font-bold">9162376522, 9097806695, 7654611433</span> &nbsp;&bull;&nbsp;
            E-mail: <span class="font-bold text-slate-900 underline ${isGray ? 'decoration-slate-500' : 'decoration-amber-500/70'}">ncss.rkgroupdlm@gmail.com</span>
            ${inv.gstApplied && inv.bank.companyGstin ? ` &nbsp;&bull;&nbsp; GSTIN: <span class="font-mono font-bold text-slate-900">${escapeHtml(inv.bank.companyGstin)}</span>` : ''}
          </p>
        </div>
      </div>

      <!-- Compact 3-Column Party & Metadata Band: BUYER (BILL TO) | CONSIGNEE (SHIP TO) | BILL META -->
      <table class="ncss-bill-table w-full border-collapse text-slate-900 -mt-[1px]">
        <tbody>
          <tr>
            <td class="w-[36%] p-2.5 align-top bg-slate-50/50 text-[10.5px] leading-snug">
              <div class="text-[9px] font-extrabold uppercase tracking-wider ${isGray ? 'text-slate-700' : 'text-amber-700'} mb-0.5">BUYER (BILL TO)</div>
              <div class="uppercase leading-snug">${buyerLinesHtml || '<span class="text-slate-400">—</span>'}</div>
              ${(inv.gstApplied && inv.clientGstin) || inv.buyerState ? `
              <div class="mt-1.5 flex flex-wrap items-center gap-1.5">
                ${inv.gstApplied && inv.clientGstin ? `<span class="inline-block px-1.5 py-0.5 rounded ${isGray ? 'bg-slate-100 border border-slate-400 text-slate-900' : 'bg-blue-50 border border-blue-200 text-blue-900'} text-[9px] font-mono font-bold">GSTIN: ${escapeHtml(inv.clientGstin)}</span>` : ''}
                ${inv.buyerState ? `<span class="text-[9px] font-semibold text-slate-600">State: <strong class="text-slate-800">${escapeHtml(inv.buyerState)}</strong></span>` : ''}
              </div>` : ''}
            </td>
            <td class="w-[34%] p-2.5 align-top bg-white text-[10.5px] leading-snug">
              <div class="text-[9px] font-extrabold uppercase tracking-wider ${isGray ? 'text-slate-700' : 'text-indigo-700'} mb-0.5">CONSIGNEE (SHIP TO)</div>
              <div class="uppercase leading-snug">${shipLinesHtml || '<span class="text-slate-400">—</span>'}</div>
            </td>
            <td class="w-[30%] p-0 align-top bg-white">
              <table class="w-full h-full border-collapse text-[10.5px]">
                <tbody>
                  <tr>
                    <td class="px-2.5 py-1.5 border-0 border-b border-slate-800 text-center font-bold">
                      <span class="text-slate-500 uppercase text-[9px] mr-1">${inv.gstApplied ? 'Invoice No:' : 'Bill No:'}</span>
                      <span class="font-mono text-slate-950">${escapeHtml(inv.billNo)}</span>
                    </td>
                  </tr>
                  <tr>
                    <td class="px-2.5 py-1.5 border-0 border-b border-slate-800 text-center font-bold bg-slate-50/60">
                      <span class="text-slate-500 uppercase text-[9px] mr-1">Date:</span>
                      <span class="font-mono text-slate-950">${escapeHtml(inv.date)}</span>
                    </td>
                  </tr>
                  <tr>
                    <td class="px-2.5 py-1.5 border-0 text-center font-bold ${isGray ? 'bg-slate-100 text-slate-950' : 'bg-amber-50/90 text-amber-950'}">
                      ${escapeHtml(inv.monthLabel)}
                    </td>
                  </tr>
                  ${optMetaParts.length ? `
                  <tr>
                    <td class="px-2 py-1 border-0 border-t border-slate-800 text-center text-[9.5px] bg-white space-x-2">
                      ${optMetaParts.join(' &bull; ')}
                    </td>
                  </tr>` : ''}
                </tbody>
              </table>
            </td>
          </tr>
        </tbody>
      </table>

      <!-- Description of Services Strip -->
      <table class="ncss-bill-table w-full border-collapse text-slate-900 -mt-[1px]">
        <tbody>
          <tr class="bg-slate-50/90 text-[10.5px]">
            <td class="${inv.gstApplied ? 'w-[76%]' : 'w-full'} px-3 py-1.5">
              <span class="text-[9px] font-extrabold uppercase tracking-wider text-slate-500 mr-1.5">Description of Services:</span>
              <span class="font-bold text-slate-950">${escapeHtml(descText)}</span>
            </td>
            ${inv.gstApplied ? `
            <td class="w-[24%] px-3 py-1.5 text-center ${isGray ? 'bg-slate-100' : 'bg-amber-50/70'}">
              <span class="text-[9px] font-extrabold uppercase tracking-wider ${isGray ? 'text-slate-700' : 'text-amber-800'} mr-1">HSN / SAC:</span>
              <span class="font-mono font-extrabold text-slate-950 text-[11px]">${escapeHtml(inv.hsnCode || '998522')}</span>
            </td>` : ''}
          </tr>
        </tbody>
      </table>

      <!-- Main Unified 6-Column Official Bill Table (NO REMARKS Column, NO Duplicate Total/Sub-Total!) -->
      <table class="ncss-bill-table w-full border-collapse text-slate-900 -mt-[1px]">
        <tbody>
          <!-- Column Headers (6 Clean Columns) -->
          <tr class="${isGray ? 'bg-slate-200 text-slate-950' : 'bg-[#0B1120] text-white'} text-[9.5px] font-bold uppercase tracking-wider text-center">
            <th class="px-1.5 py-2 w-[12%]">NO. OF<br/>PERSONS</th>
            <th class="px-1.5 py-2 w-[13%]">RANK</th>
            <th class="px-1.5 py-2 w-[16%]">NO. OF<br/>WORK DAYS</th>
            <th class="px-1.5 py-2 w-[17%]">WAGES PER<br/>DAY (₹)</th>
            <th class="px-1.5 py-2 w-[19%]">WAGES PER<br/>MONTH (₹)</th>
            <th class="px-1.5 py-2 w-[23%]">TOTAL<br/>(Rs.)</th>
          </tr>

          <!-- Row 1: S/S -->
          <tr class="text-[11px] font-bold text-center bg-white">
            <td class="px-2 py-2.5 font-mono text-slate-900">${inv.ssPersons}</td>
            <td class="px-2 py-2.5 ${isGray ? 'bg-slate-100 text-slate-950' : 'bg-purple-50/70 text-purple-950'} leading-tight"><div>S/S</div>${inv.ssShift ? `<div class="text-[8.5px] font-semibold ${isGray ? 'text-slate-600' : 'text-purple-700'} mt-0.5">${escapeHtml(inv.ssShift)}</div>` : ''}</td>
            <td class="px-2 py-2.5 font-mono">${inv.ssDays}</td>
            <td class="px-2 py-2.5 font-mono text-slate-700">${fmtRound0(t.ssPerDay)}</td>
            <td class="px-2 py-2.5 font-mono text-slate-800">${fmtRound0(inv.ssWage)}</td>
            <td class="px-2.5 py-2.5 font-mono text-right text-slate-900">${fmtRound0(t.ssTotal)}</td>
          </tr>

          <!-- Row 2: S/G -->
          <tr class="text-[11px] font-bold text-center bg-slate-50/40">
            <td class="px-2 py-2.5 font-mono text-slate-900">${inv.sgPersons}</td>
            <td class="px-2 py-2.5 ${isGray ? 'bg-slate-50 text-slate-950' : 'bg-blue-50/70 text-blue-950'} leading-tight"><div>S/G</div>${inv.sgShift ? `<div class="text-[8.5px] font-semibold ${isGray ? 'text-slate-600' : 'text-blue-700'} mt-0.5">${escapeHtml(inv.sgShift)}</div>` : ''}</td>
            <td class="px-2 py-2.5 font-mono">${inv.sgDays}</td>
            <td class="px-2 py-2.5 font-mono text-slate-700">${fmtRound0(t.sgPerDay)}</td>
            <td class="px-2 py-2.5 font-mono text-slate-800">${fmtRound0(inv.sgWage)}</td>
            <td class="px-2.5 py-2.5 font-mono text-right text-slate-900">${fmtRound0(t.sgTotal)}</td>
          </tr>

          <!-- Row 3: Staff & Work Days Count Total -->
          <tr class="text-[11px] font-bold text-center bg-slate-100/80">
            <td class="px-2 py-1.5 font-mono">${totalPersons}</td>
            <td class="px-2 py-1.5 uppercase tracking-wide">TOTAL</td>
            <td class="px-2 py-1.5 font-mono">${totalDays}</td>
            <td class="px-2 py-1.5"></td>
            <td class="px-2 py-1.5"></td>
            <td class="px-2.5 py-1.5"></td>
          </tr>

          <!-- Bottom Split: Left = BANK DETAILS, Right = Single Clean SUB-TOTAL (No Duplicate Total!) -->
          <tr>
            <td colspan="3" rowspan="${execBankRowSpan}" class="p-3 align-middle bg-slate-50/80">
              ${inv.showBankDetails !== false ? `
              <div class="pl-2.5 border-l-[3px] ${isGray ? 'border-slate-700' : 'border-[#D4AF37]'}">
                <div class="font-display text-sm font-bold uppercase tracking-wider text-[#0B1120] mb-1.5">BANK DETAILS</div>
                <div class="space-y-0.5 text-[10.5px] font-semibold text-slate-800 leading-snug">
                  <div><span class="text-slate-500">A/C No:</span> <span class="font-mono font-bold text-slate-900">${escapeHtml(inv.bank.acNo)}</span></div>
                  <div><span class="text-slate-500">Bank:</span> <span class="font-bold">${escapeHtml(inv.bank.bankName)}</span></div>
                  <div><span class="text-slate-500">IFSC:</span> <span class="font-mono font-bold text-slate-900">${escapeHtml(inv.bank.ifsc)}</span></div>
                  ${inv.bank.pan ? `<div><span class="text-slate-500">PAN:</span> <span class="font-mono font-bold text-slate-900">${escapeHtml(inv.bank.pan)}</span></div>` : ''}
                  ${inv.gstApplied && inv.bank.companyGstin ? `<div><span class="text-slate-500">GSTIN:</span> <span class="font-mono font-bold text-slate-900">${escapeHtml(inv.bank.companyGstin)}</span></div>` : ''}
                </div>
              </div>` : `
              <div class="pl-2.5 border-l-[3px] border-slate-300 text-[10px] text-slate-600 space-y-1">
                <div class="font-bold uppercase tracking-wider text-slate-700">BILLING NOTE</div>
                <div>Certified that the above particulars are true and correct.</div>
                ${inv.gstApplied && inv.bank.companyGstin ? `<div><span class="text-slate-500">GSTIN:</span> <span class="font-mono font-bold text-slate-900">${escapeHtml(inv.bank.companyGstin)}</span></div>` : ''}
                <div class="text-[9.5px] text-slate-500 font-mono">Contact: 9162376522, 9097806695</div>
              </div>`}
            </td>
            ${execFirstRightRow}
          </tr>
          ${execRestRightRows}

          <!-- Rupees in Words -->
          <tr>
            <td colspan="6" class="px-3 py-2 text-center text-[11px] font-bold ${isGray ? 'bg-slate-100' : 'bg-gradient-to-r from-amber-50 via-amber-100/60 to-amber-50'} text-slate-900">
              <span class="uppercase text-[9.5px] tracking-wider ${isGray ? 'text-slate-700' : 'text-amber-800'} mr-1">Rupees in Words:</span>
              <span class="italic">${numberToIndianWords(t.grandTotal)}</span>
            </td>
          </tr>
        </tbody>
      </table>

      <!-- Compact Official Company Seal, Accountant Stamp, CEO Stamp & Authorized Signatory Footer -->
      <div class="px-4 py-3 flex flex-wrap items-end justify-between gap-3 bg-white min-h-[102px]">
        <div class="flex items-end gap-2.5">
          ${showStamp ? `
            <img src="${NCSS_STAMP}" alt="N.C.S.S. Official Company Stamp" class="w-24 h-24 object-contain opacity-95 -rotate-6 select-none" />` : (
            !isApproved ? `
            <div class="px-2.5 py-1 rounded-lg border border-amber-400 bg-amber-50 text-amber-800 text-[9.5px] font-bold uppercase">
              Draft • Pending Admin Approval
            </div>` : `<div class="w-20 h-16"></div>`
          )}
        </div>

        ${(showAcc || showBlankAcc) ? `
          <div class="text-center min-w-[130px]">
            <div class="h-[58px] flex items-end justify-center mb-0.5">
              ${showAcc ? `<img src="${NCSS_ACCOUNTANT_STAMP}" alt="Accountant Stamp" class="h-14 w-auto object-contain mx-auto select-none" />` : ''}
            </div>
            <div class="border-t-2 border-slate-800 pt-0.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-900">ACCOUNTANT</div>
            <div class="text-[9px] text-slate-500">N.C.S.S. Pvt. Ltd. (OPC)</div>
          </div>` : ''}

        <div class="flex items-end justify-end gap-5 flex-wrap">
          ${(showCeo || showBlankCeo) ? `
            <div class="text-center min-w-[175px]">
              <div class="h-[58px] flex items-end justify-center mb-0.5">
                ${showCeo ? `<img src="${NCSS_CEO_STAMP}" alt="Chief Executive Officer Stamp" class="h-14 w-auto object-contain mx-auto select-none" />` : ''}
              </div>
              <div class="border-t-2 border-slate-900 pt-1 text-[10.5px] font-extrabold uppercase tracking-wider text-slate-900">CHIEF EXECUTIVE OFFICER</div>
              <div class="text-[9px] text-slate-500">Navjawan Commando Security Services Pvt. Ltd. (OPC)</div>
            </div>` : ''}

          ${(showSignature || showBlankSig || (!showCeo && !showBlankCeo)) ? `
            <div class="text-center min-w-[175px]">
              <div class="h-[58px] flex items-end justify-center mb-0.5">
                ${showSignature ? `<img src="${NCSS_SIGNATURE}" alt="Authorized Signatory" class="h-14 w-auto object-contain mx-auto select-none" />` : ''}
              </div>
              <div class="border-t-2 border-slate-900 pt-1 text-[10.5px] font-extrabold uppercase tracking-wider text-slate-900">AUTHORISED SIGNATORY</div>
              <div class="text-[9px] text-slate-500">Navjawan Commando Security Services Pvt. Ltd. (OPC)</div>
            </div>` : ''}
        </div>
      </div>
    </div>`;

  safeIcons();
}

function saveInvoiceDraft(approveNow = false) {
  if (approveNow && currentUser.role !== 'admin') {
    showToast('Only Admin / Authorized Signatory can approve an invoice.', 'error');
    return;
  }
  const data = readInvoiceEditorData();
  const existingCheck = data.id ? state.invoices.find(i => i.id === data.id) : null;
  if (existingCheck && existingCheck.approved) {
    if (currentUser.role === 'admin') requestAdminUnlock('invoice', existingCheck.id);
    else showToast('This invoice is approved and locked.', 'error');
    return;
  }
  if (!data.billNo) { showToast('Please enter a Bill Number.', 'error'); return; }

  if (!data.siteId) data.siteId = state.sites[0]?.id || '';
  if (!data.month) data.month = ymString(getTodayDate());
  const monthChk = validateAllowedCreationMonth(data.month, 'Invoice');
  if (!monthChk.ok) {
    updateInvoiceFutureMonthWarning(data.month);
    alert(`⚠ WARNING — UPCOMING MONTH NOT ALLOWED\n\n${monthChk.msg}`);
    showToast(monthChk.msg, 'error');
    return;
  }
  data.savedAt = formatChangeTimestamp(new Date());

  let savedObj = null;
  if (data.id) {
    savedObj = state.invoices.find(i => i.id === data.id);
    if (savedObj) {
      Object.assign(savedObj, data);
    } else {
      data.approved = false;
      data.approvedBy = null;
      state.invoices.push(data);
      savedObj = data;
    }
  } else {
    // Only update an existing unapproved draft for same site+month; never overwrite an already Locked/Approved bill
    const dupDraft = state.invoices.find(i => i.siteId === data.siteId && i.month === data.month && !i.approved);
    if (dupDraft) {
      Object.assign(dupDraft, data, { id: dupDraft.id });
      savedObj = dupDraft;
    } else {
      data.id = `inv-${Date.now()}`;
      data.approved = false;
      data.approvedBy = null;
      state.invoices.push(data);
      savedObj = data;
    }
    document.getElementById('inv-ed-id').value = savedObj.id;
  }

  recordInvoiceSeqCounter(savedObj.billNo, Boolean(savedObj.gstApplied));
  if (approveNow) {
    savedObj.approved = true;
    savedObj.approvedBy = currentUser.name;
    savedObj.lockedAt = formatChangeTimestamp(new Date());
  }
  const savedSiteName = state.sites.find(s => s.id === savedObj.siteId)?.name || 'Site';
  recordPortalChange('Invoices', `${approveNow ? 'Approved & Locked' : 'Saved'} bill ${savedObj.billNo} (${savedSiteName} • ${formatMonthLabel(savedObj.month)})`);

  // Ensure the newly saved/locked invoice is visible if an incompatible search filter was active
  if (invFilterSite !== 'ALL' && invFilterSite !== savedObj.siteId) invFilterSite = savedObj.siteId;
  if (invFilterMonth !== 'ALL' && invFilterMonth !== savedObj.month) invFilterMonth = savedObj.month;
  if (invFilterStatus === 'draft' && savedObj.approved) invFilterStatus = 'ALL';

  saveState();
  refreshInvoicePreview(savedObj.approved, savedObj.approvedBy);
  renderSidebar();
  renderMain();
  showToast(
    approveNow
      ? `Bill ${savedObj.billNo} Saved & Locked for ${savedSiteName} (${formatMonthLabel(savedObj.month)})! Search anytime by Site + Month.`
      : `Bill ${savedObj.billNo} saved for ${savedSiteName} (${formatMonthLabel(savedObj.month)}).`,
    'success'
  );
}

function printInvoicePDF() {
  const btn = document.getElementById('editor-print-btn');
  if (btn.disabled) {
    showToast('Admin / Authorized Signatory must approve this invoice before downloading PDF.', 'error');
    return;
  }
  triggerSinglePageA4InvoicePrint();
}

function onInvoiceFilterSiteChange(val) {
  invFilterSite = val || 'ALL';
  // Keep selected month if it exists in this site's invoices, otherwise reset month to ALL so user sees all old months of that site
  if (invFilterMonth !== 'ALL' && invFilterSite !== 'ALL') {
    const hasMonthForSite = (state.invoices || []).some(i => i.siteId === invFilterSite && i.month === invFilterMonth);
    if (!hasMonthForSite) invFilterMonth = 'ALL';
  }
  renderMain();
}

function onInvoiceFilterMonthChange(val) {
  invFilterMonth = val || 'ALL';
  renderMain();
}

function runInvoiceSearch() {
  const sEl = document.getElementById('inv-filter-site');
  const mEl = document.getElementById('inv-filter-month');
  const mpEl = document.getElementById('inv-filter-month-picker');
  const stEl = document.getElementById('inv-filter-status');
  const qEl = document.getElementById('inv-search-input');

  if (sEl) invFilterSite = sEl.value || 'ALL';
  if (mEl) invFilterMonth = mEl.value || 'ALL';
  if (invFilterMonth === 'ALL' && mpEl && mpEl.value) {
    invFilterMonth = mpEl.value;
  }
  if (stEl) invFilterStatus = stEl.value || 'ALL';
  if (qEl) invSearchQuery = qEl.value || '';
  invSearchActive = true;

  const matched = getFilteredInvoicesList();
  renderMain();

  const siteLabel = invFilterSite === 'ALL' ? 'All Sites' : (state.sites.find(s => s.id === invFilterSite)?.name || 'Selected Site');
  const monthLabel = invFilterMonth === 'ALL' ? 'All Months' : formatMonthLabel(invFilterMonth);
  if (matched.length > 0) {
    showToast(`Found ${matched.length} saved invoice${matched.length === 1 ? '' : 's'} for ${siteLabel} (${monthLabel}).`, 'success');
  } else {
    showToast(`No saved invoice found for ${siteLabel} (${monthLabel}).`, 'info');
  }
}

function resetInvoiceSearch() {
  invFilterSite = 'ALL';
  invFilterMonth = 'ALL';
  invFilterStatus = 'ALL';
  invSearchQuery = '';
  invSearchActive = false;
  renderMain();
}

function getFilteredInvoicesList() {
  const allowedIds = getUserAllowedSiteIds();
  const q = (invSearchQuery || '').trim().toLowerCase();
  return (state.invoices || [])
    .filter(inv => {
      if (!allowedIds.has(inv.siteId)) return false;
      if (invFilterSite !== 'ALL' && inv.siteId !== invFilterSite) return false;
      if (invFilterMonth !== 'ALL' && (inv.month || '') !== invFilterMonth) return false;
      if (invFilterStatus === 'approved' && !inv.approved) return false;
      if (invFilterStatus === 'draft' && inv.approved) return false;
      if (q) {
        const site = state.sites.find(s => s.id === inv.siteId);
        const hay = `${inv.billNo || ''} ${site?.name || ''} ${site?.city || ''} ${inv.monthLabel || ''} ${inv.toAddress || ''} ${inv.clientGstin || ''} ${inv.description || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      const mCmp = (b.month || '').localeCompare(a.month || '');
      if (mCmp !== 0) return mCmp;
      return String(b.id || '').localeCompare(String(a.id || ''));
    });
}

function renderInvoicesModule() {
  const accSites = getAccessibleSites();
  const accSiteIds = new Set(accSites.map(s => s.id));
  if (invFilterSite !== 'ALL' && !accSiteIds.has(invFilterSite)) invFilterSite = 'ALL';

  setHeader(
    isBranchIncharge() ? `Branch Invoices & Bills (${getUserRegionSummary()})` : 'Invoices & GST Billing',
    'Search old & new invoices Site-Wise & Month-Wise, edit Type 1 / Type 2 bills, lock approved bills & print 1-Page A4 PDF'
  );
  const container = document.getElementById('main-content');
  const isAdmin = currentUser.role === 'admin';
  const allInvoices = (state.invoices || []).filter(i => accSiteIds.has(i.siteId));

  const sheetOptions = state.sheets
    .filter(sh => accSiteIds.has(sh.siteId))
    .slice()
    .sort((a, b) => b.month.localeCompare(a.month))
    .map(sh => {
      const site = state.sites.find(s => s.id === sh.siteId);
      return `<option value="${sh.id}">${site?.name || 'Site'} — ${formatMonthLabel(sh.month)} ${sh.adminApproved ? '(Approved)' : '(Open)'}</option>`;
    }).join('');

  // Build Site-Wise dropdown with saved invoice count per site
  const siteOptionsHtml = `<option value="ALL" ${invFilterSite === 'ALL' ? 'selected' : ''}>${isBranchIncharge() ? 'All My Branch Sites' : 'All Client Sites'} (${allInvoices.length} bills)</option>` +
    accSites.map(s => {
      const cnt = allInvoices.filter(i => i.siteId === s.id).length;
      return `<option value="${s.id}" ${invFilterSite === s.id ? 'selected' : ''}>${escapeHtml(s.name)} (${cnt} bill${cnt === 1 ? '' : 's'})</option>`;
    }).join('');

  // Build Month-Wise dropdown (all months from saved invoices for selected site, plus selected custom month if any)
  const siteScopedInvs = invFilterSite === 'ALL' ? allInvoices : allInvoices.filter(i => i.siteId === invFilterSite);
  const monthCountMap = {};
  siteScopedInvs.forEach(i => {
    if (i.month) monthCountMap[i.month] = (monthCountMap[i.month] || 0) + 1;
  });
  if (invFilterMonth !== 'ALL' && !monthCountMap[invFilterMonth]) {
    monthCountMap[invFilterMonth] = 0;
  }
  const uniqueInvMonths = Object.keys(monthCountMap).sort((a, b) => b.localeCompare(a));
  const monthOptionsHtml = `<option value="ALL" ${invFilterMonth === 'ALL' ? 'selected' : ''}>All Months (${siteScopedInvs.length} bills)</option>` +
    uniqueInvMonths.map(ym => {
      const cnt = monthCountMap[ym] || 0;
      return `<option value="${ym}" ${invFilterMonth === ym ? 'selected' : ''}>${formatMonthLabel(ym)} (${cnt} bill${cnt === 1 ? '' : 's'})</option>`;
    }).join('');

  const filteredInvoices = getFilteredInvoicesList();
  const filteredTotalAmt = filteredInvoices.reduce((s, inv) => s + Math.round(Number((inv.totals || calcInvoiceNumbers(inv)).grandTotal) || 0), 0);
  const filteredLockedCnt = filteredInvoices.filter(i => i.approved).length;
  const filteredDraftCnt = filteredInvoices.length - filteredLockedCnt;
  const hasAnyFilter = invFilterSite !== 'ALL' || invFilterMonth !== 'ALL' || invFilterStatus !== 'ALL' || Boolean((invSearchQuery || '').trim());

  const rows = filteredInvoices.map(inv => {
    const site = state.sites.find(s => s.id === inv.siteId);
    const t = inv.totals || calcInvoiceNumbers(inv);
    const pay = getInvoicePaymentStats(inv);
    const taxTag = inv.gstApplied
      ? [inv.cgstOn?`CGST ${inv.cgstRate}%`:'', inv.sgstOn?`SGST ${inv.sgstRate}%`:'', inv.igstOn?`IGST ${inv.igstRate}%`:''].filter(Boolean).join(' + ') || 'GST'
      : 'Non-GST';

    const payBadge = pay.status === 'Full Paid'
      ? '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">Full Paid</span>'
      : pay.status === 'Partial'
        ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-gold-400/20 dark:text-gold-400">Left: ₹${pay.balance.toLocaleString('en-IN')}</span>`
        : '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-700 dark:bg-crimson-600/20 dark:text-red-300">Unpaid</span>';

    return `
      <tr class="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50/70 dark:hover:bg-obsidian-800/40 text-xs">
        <td class="px-4 py-3">
          <div class="font-mono font-bold text-slate-900 dark:text-white">${escapeHtml(inv.billNo)}</div>
          <div class="flex items-center gap-1 mt-0.5 flex-wrap">
            <span class="inline-block px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${inv.invoiceFormat === 'tally' ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-300' : 'bg-amber-100 text-amber-800 dark:bg-gold-400/20 dark:text-gold-400'}">${inv.invoiceFormat === 'tally' ? 'GST • Tally' : 'Non-GST • Normal'}</span>
            ${inv.date ? `<span class="text-[9.5px] font-mono text-slate-400">${escapeHtml(inv.date)}</span>` : ''}
          </div>
        </td>
        <td class="px-4 py-3">
          <div class="font-bold">${escapeHtml(site?.name || 'Site')}</div>
          <div class="text-[11px] text-slate-500">${inv.month ? formatMonthLabel(inv.month) : '—'} &bull; ${inv.ssPersons} S/S, ${inv.sgPersons} S/G</div>
        </td>
        <td class="px-4 py-3">
          <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold ${inv.gstApplied ? 'bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-300' : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'}">${taxTag}</span>
        </td>
        <td class="px-4 py-3 font-mono">${inv.ssDays + inv.sgDays}d</td>
        <td class="px-4 py-3 font-mono font-bold text-amber-600 dark:text-gold-400">₹${t.grandTotal.toLocaleString('en-IN')}</td>
        <td class="px-4 py-3">
          <button type="button" onclick="openSitePaymentModal('${inv.id}','${pay.totalPaid > 0 ? 'history' : 'payment'}')" title="Open / Edit Site Payment for this bill">${payBadge}</button>
        </td>
        <td class="px-4 py-3">
          ${inv.approved
            ? '<span class="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400 inline-flex items-center gap-1"><i data-lucide="lock" class="w-2.5 h-2.5"></i> Locked ✓</span>'
            : '<span class="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-gold-400/20 dark:text-gold-400">Saved Draft</span>'}
        </td>
        <td class="px-4 py-3">
          <div class="flex items-center gap-1.5 flex-wrap">
            <button onclick="openInvoiceEditorById('${inv.id}')" class="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-gold-400 text-obsidian-950 text-[11px] font-bold inline-flex items-center gap-1">
              <i data-lucide="${inv.approved ? 'eye' : 'pencil'}" class="w-3 h-3"></i> ${inv.approved ? 'View / PDF' : 'Edit Bill'}
            </button>
            ${inv.approved ? `
              <button onclick="directPrintInvoiceById('${inv.id}')" title="1-Click Direct Print Invoice" class="px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold inline-flex items-center gap-1">
                <i data-lucide="printer" class="w-3 h-3"></i> Print
              </button>` : ''}
            ${isAdmin && inv.approved ? `
              <button onclick="requestAdminUnlock('invoice','${inv.id}')" title="Admin Unlock to Re-Edit Locked Invoice" class="px-2 py-1.5 rounded-lg bg-slate-100 dark:bg-obsidian-800 hover:bg-amber-500 hover:text-obsidian-950 text-[10.5px] font-bold inline-flex items-center gap-1 transition">
                <i data-lucide="lock-open" class="w-3 h-3"></i> Unlock
              </button>` : ''}
            ${isAdmin ? `
              <button onclick="deleteInvoice('${inv.id}')" class="p-1.5 rounded-lg text-crimson-500 hover:bg-red-50 dark:hover:bg-crimson-600/20" title="Delete Invoice"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>` : ''}
          </div>
        </td>
      </tr>`;
  }).join('');

  const selectedSiteName = invFilterSite === 'ALL' ? 'All Sites' : (state.sites.find(s => s.id === invFilterSite)?.name || 'Selected Site');
  const selectedMonthLabel = invFilterMonth === 'ALL' ? 'All Months' : formatMonthLabel(invFilterMonth);

  container.innerHTML = `
    <!-- CARD 1: SEARCH & FETCH OLD / NEW SAVED INVOICES (1. SITE → 2. MONTH → 3. SEARCH) -->
    <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-5 border-2 border-amber-300/80 dark:border-gold-400/40 shadow-sm mb-5 space-y-3.5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 class="font-display text-xl font-bold uppercase text-slate-900 dark:text-white flex items-center gap-2">
            <i data-lucide="search" class="w-5 h-5 text-amber-500 dark:text-gold-400"></i>
            Search Old &amp; Saved Invoices (Site-Wise &amp; Month-Wise)
          </h3>
          <p class="text-[11px] text-slate-500 dark:text-slate-400">Step 1: Select Client Site &rarr; Step 2: Select Month &rarr; Step 3: Click <strong>Search Invoice</strong> to fetch any saved or locked old/new bill.</p>
        </div>
        ${hasAnyFilter ? `
          <button type="button" onclick="resetInvoiceSearch()" class="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-obsidian-800 dark:hover:bg-obsidian-700 text-xs font-bold inline-flex items-center gap-1 transition">
            <i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i> Show All (${allInvoices.length})
          </button>` : ''}
      </div>

      <div class="grid sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
        <div class="lg:col-span-3">
          <label class="block text-[10px] font-extrabold uppercase text-amber-700 dark:text-gold-400 mb-1">1. Select Site</label>
          <select id="inv-filter-site" onchange="onInvoiceFilterSiteChange(this.value)" class="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-bold focus:border-amber-500 focus:outline-none">
            ${siteOptionsHtml}
          </select>
        </div>

        <div class="lg:col-span-3">
          <label class="block text-[10px] font-extrabold uppercase text-blue-700 dark:text-blue-400 mb-1">2. Select Month (Saved Bills)</label>
          <select id="inv-filter-month" onchange="onInvoiceFilterMonthChange(this.value)" class="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-bold focus:border-amber-500 focus:outline-none">
            ${monthOptionsHtml}
          </select>
        </div>

        <div class="lg:col-span-2">
          <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Or Pick Any Month</label>
          <input id="inv-filter-month-picker" type="month" value="${invFilterMonth === 'ALL' ? '' : invFilterMonth}" onchange="onInvoiceFilterMonthChange(this.value || 'ALL')" class="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-mono font-bold focus:border-amber-500 focus:outline-none" />
        </div>

        <div class="lg:col-span-2">
          <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Bill Status / No.</label>
          <input id="inv-search-input" type="text" value="${escapeHtml(invSearchQuery)}" oninput="handleSearchInput('inv', this)" onkeydown="if(event.key==='Enter'){event.preventDefault();runInvoiceSearch();}" placeholder="Invoice No. / GSTIN..." class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs focus:border-amber-500 focus:outline-none" />
        </div>

        <div class="lg:col-span-2 flex gap-1.5">
          <select id="inv-filter-status" onchange="invFilterStatus=this.value; renderMain();" title="Filter by Locked / Draft status" class="w-24 px-2 py-2.5 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-[11px] font-bold focus:border-amber-500 focus:outline-none">
            <option value="ALL" ${invFilterStatus === 'ALL' ? 'selected' : ''}>All</option>
            <option value="approved" ${invFilterStatus === 'approved' ? 'selected' : ''}>Locked</option>
            <option value="draft" ${invFilterStatus === 'draft' ? 'selected' : ''}>Draft</option>
          </select>
          <button type="button" onclick="runInvoiceSearch()" class="flex-1 px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-gold-400 hover:from-gold-400 hover:to-amber-400 text-obsidian-950 text-xs font-extrabold shadow inline-flex items-center justify-center gap-1.5 transition">
            <i data-lucide="search" class="w-3.5 h-3.5"></i> Search
          </button>
        </div>
      </div>

      <!-- Search Results Summary Strip -->
      <div class="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div class="flex flex-wrap items-center gap-2">
          <span class="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-gold-400/15 border border-amber-200 dark:border-gold-400/35 font-bold text-amber-900 dark:text-gold-400">
            Showing: ${escapeHtml(selectedSiteName)} &bull; ${escapeHtml(selectedMonthLabel)}
          </span>
          <span class="font-semibold text-slate-600 dark:text-slate-300">
            <strong>${filteredInvoices.length}</strong> Bill${filteredInvoices.length === 1 ? '' : 's'}
            (<span class="text-emerald-600 dark:text-emerald-400 font-bold">${filteredLockedCnt} Locked</span>,
             <span class="text-amber-600 dark:text-gold-400 font-bold">${filteredDraftCnt} Draft</span>)
            &bull; Total: <strong class="font-mono text-slate-900 dark:text-white">₹${filteredTotalAmt.toLocaleString('en-IN')}</strong>
          </span>
        </div>
        ${filteredInvoices.length === 1 && hasAnyFilter ? `
          <button type="button" onclick="openInvoiceEditorById('${filteredInvoices[0].id}')" class="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold shadow inline-flex items-center gap-1.5 transition">
            <i data-lucide="file-text" class="w-3.5 h-3.5"></i> Open Found Bill (${escapeHtml(filteredInvoices[0].billNo)}) →
          </button>` : ''}
      </div>
    </div>

    <!-- CARD 2: CREATE / EDIT MONTHLY INVOICE (FROM ATTENDANCE OR DIRECT OLD/NEW MONTH) -->
    <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm mb-5 flex flex-wrap items-end justify-between gap-4">
      <div class="flex-1 min-w-[240px]">
        <label class="block text-xs font-bold uppercase text-slate-500 mb-1.5">Create or Edit Monthly Invoice from Attendance Sheet</label>
        <select id="gen-inv-sheet-select" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-sm">
          ${sheetOptions || '<option value="">No monthly attendance sheets available</option>'}
        </select>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <button onclick="openInvoiceForSiteAndMonth(invFilterSite, invFilterMonth)" class="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow inline-flex items-center gap-1.5 transition" title="Create an invoice directly for any Old or New Month">
          <i data-lucide="plus" class="w-4 h-4"></i> + Old / New Bill
        </button>
        <button onclick="switchTab('site_payments')" class="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow inline-flex items-center gap-1.5 transition">
          <i data-lucide="landmark" class="w-4 h-4"></i> Site Payment Tracker
        </button>
        <button onclick="openAiScannerModal('invoice')" class="px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white text-xs font-bold shadow inline-flex items-center gap-1.5 transition">
          <i data-lucide="camera" class="w-4 h-4 text-gold-400"></i> AI Scan Bill Photo
        </button>
        <button onclick="const v=document.getElementById('gen-inv-sheet-select').value; if(v) openInvoiceEditorFromSheet(v);" class="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-gold-400 text-obsidian-950 text-xs font-bold shadow inline-flex items-center gap-1.5">
          <i data-lucide="file-pen-line" class="w-4 h-4"></i> Open Invoice Builder →
        </button>
      </div>
    </div>

    <!-- CARD 3: SAVED & LOCKED INVOICES TABLE -->
    <div class="bg-white dark:bg-obsidian-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead class="bg-slate-100 dark:bg-obsidian-950 text-[11px] uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th class="px-4 py-3">Invoice No.</th>
              <th class="px-4 py-3">Site & Month</th>
              <th class="px-4 py-3">GST / Tax</th>
              <th class="px-4 py-3">Work Days</th>
              <th class="px-4 py-3">Grand Total</th>
              <th class="px-4 py-3">Client Payment</th>
              <th class="px-4 py-3">Bill Status</th>
              <th class="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>${rows || `
            <tr>
              <td colspan="8" class="p-8 text-center text-xs text-slate-500 space-y-3">
                <div>No saved invoices found for <strong>${escapeHtml(selectedSiteName)}</strong> (${escapeHtml(selectedMonthLabel)}).</div>
                <div class="flex items-center justify-center gap-2 flex-wrap">
                  ${hasAnyFilter ? `<button type="button" onclick="resetInvoiceSearch()" class="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-obsidian-800 text-slate-700 dark:text-slate-200 font-bold">Show All Saved Bills</button>` : ''}
                  <button type="button" onclick="openInvoiceForSiteAndMonth('${invFilterSite}','${invFilterMonth}')" class="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-gold-400 text-obsidian-950 font-bold shadow inline-flex items-center gap-1.5">
                    <i data-lucide="plus" class="w-3.5 h-3.5"></i> Create Invoice for ${escapeHtml(selectedSiteName)} (${escapeHtml(selectedMonthLabel)})
                  </button>
                </div>
              </td>
            </tr>`}</tbody>
        </table>
      </div>
    </div>
  `;
}

function deleteInvoice(invId) {
  if (currentUser.role !== 'admin') return;
  if (!confirm('Delete this invoice permanently?')) return;
  const delInv = state.invoices.find(i => i.id === invId);
  state.invoices = state.invoices.filter(i => i.id !== invId);
  state.sitePayments = (state.sitePayments || []).filter(sp => sp.invoiceId !== invId);
  recordPortalChange('Invoices', `Deleted bill ${delInv?.billNo || invId}`);
  saveState();
  renderSidebar();
  renderMain();
  showToast('Invoice deleted.', 'info');
}

// =========================================================================
// MODULE 2B: SITE-WISE PAYMENT TRACKER (CLIENT RECEIVABLES & DEDUCTIONS)
// =========================================================================
let spFilterSite = 'ALL';
let spFilterMonth = 'ALL';
let spFilterStatus = 'ALL';
let spViewMode = 'bills'; // 'bills' (Client Payments & Bills — Partial/Full/Edit) | 'pnl' (Site Profit & Money Left)
let spPnlSiteId = 'ALL'; // individual siteId OR 'ALL' for side-by-side comparison
let spPnlPeriodMode = 'month'; // 'month' | 'year' | 'fy' | 'all'
let spPnlMonth = ymString(getTodayDate());
let spPnlYear = String(getTodayDate().getFullYear());
let spPnlFY = String(getTodayDate().getFullYear());

function getSitePnlPeriodKey() {
  if (spPnlPeriodMode === 'month') return spPnlMonth || ymString(getTodayDate());
  if (spPnlPeriodMode === 'year') return `YEAR:${spPnlYear || getTodayDate().getFullYear()}`;
  if (spPnlPeriodMode === 'fy') return `FY:${spPnlFY || getTodayDate().getFullYear()}`;
  return 'ALL';
}

function computeIndividualSitePnl(siteId, periodKey) {
  ensureStateCollections(state);
  const periodMeta = getSummaryPeriodMeta(periodKey);
  const allowedMonths = periodMeta.monthList ? new Set(periodMeta.monthList) : null;
  const matchMonth = (ym) => {
    if (!ym) return false;
    if (!periodKey || periodKey === 'ALL') return true;
    if (allowedMonths) return allowedMonths.has(ym);
    return ym === periodKey;
  };
  const allowedIds = getUserAllowedSiteIds();
  const matchSite = (sid) => (siteId === 'ALL' ? allowedIds.has(sid) : (sid === siteId && allowedIds.has(sid)));

  // 1. Invoices & Client Payments (including Direct Site+Month receipts without an invoice)
  const invs = (state.invoices || []).filter(i => matchSite(i.siteId) && matchMonth(i.month));
  const invIdSet = new Set((state.invoices || []).map(i => i.id));
  let billed = 0, taxable = 0, gstTotal = 0, clientDeductions = 0, received = 0, pendingFromClient = 0;
  invs.forEach(inv => {
    const t = inv.totals || calcInvoiceNumbers(inv);
    const st = getInvoicePaymentStats(inv);
    billed += st.billed;
    taxable += Math.round(Number(t.taxableTotal) || 0);
    gstTotal += Math.round(Number(t.totalGst) || 0);
    clientDeductions += st.totalDeductions;
    received += st.totalPaid;
    pendingFromClient += st.balance;
  });
  const directRecs = (state.sitePayments || []).filter(r =>
    (r.isDirect || String(r.invoiceId || '').startsWith('direct-')) &&
    !invIdSet.has(r.invoiceId) &&
    matchSite(r.siteId) &&
    matchMonth(r.month) &&
    ((r.payments || []).length > 0 || (r.deductions || []).length > 0)
  );
  directRecs.forEach(rec => {
    const st = getDirectSitePaymentStats(rec);
    billed += st.billed;
    clientDeductions += st.totalDeductions;
    received += st.totalPaid;
    pendingFromClient += st.balance;
  });

  // 2. Payment Sheets (Guard Salaries, EPF EE+ER, ESIC EE+ER — prorates multi-site combined rows fairly per site!)
  const pSheets = (state.paymentSheets || []).filter(ps => matchMonth(ps.month));
  let guardEarned = 0, guardNetPayable = 0, guardNetPaid = 0, guardNetPending = 0;
  let epfEmp = 0, epfEmployer = 0, esicEmp = 0, esicEmployer = 0, guardCount = 0;
  pSheets.forEach(ps => {
    const dim = Math.max(1, Number(ps.monthDays) || daysInMonth(ps.month));
    (ps.rows || []).forEach(row => {
      const c = computePaymentRowAmounts(row, dim);
      let share = 0;
      let exactSiteEarned = null;
      if (siteId === 'ALL') {
        share = allowedIds.has(ps.siteId) ? 1 : 0;
      } else {
        const bd = getPaymentRowSiteBreakdown(row, ps.siteId, ps.month);
        if (bd.isMultiSite && bd.totalDuties > 0) {
          const sitePart = bd.breakdown.find(b => b.siteId === siteId);
          if (sitePart) {
            const se = (c.siteEarnings || []).find(x => x.siteId === siteId);
            if (c.isSiteWiseRate && se) {
              exactSiteEarned = se.earned;
              share = c.earned > 0 ? (se.earned / c.earned) : ((Number(sitePart.days) || 0) / bd.totalDuties);
            } else {
              share = (Number(sitePart.days) || 0) / bd.totalDuties;
            }
          }
        } else {
          share = (ps.siteId === siteId) ? 1 : 0;
        }
      }
      if (share <= 0 && !exactSiteEarned) return;
      guardCount++;
      const sEarned = exactSiteEarned !== null ? exactSiteEarned : (share === 1 ? c.earned : Math.round(c.earned * share));
      const sNet = share === 1 ? c.netPayable : Math.round(c.netPayable * share);
      guardEarned += sEarned;
      guardNetPayable += sNet;
      if (row.paidStatus === 'Paid') guardNetPaid += sNet;
      else guardNetPending += sNet;
      epfEmp += share === 1 ? c.epfAmt : Math.round(c.epfAmt * share);
      epfEmployer += share === 1 ? c.employerEpfAmt : Math.round(c.employerEpfAmt * share);
      esicEmp += share === 1 ? c.esicAmt : Math.round(c.esicAmt * share);
      esicEmployer += share === 1 ? c.employerEsicAmt : Math.round(c.employerEsicAmt * share);
    });
  });

  // 3. Site Advances Given in Period
  const advs = (state.advances || []).filter(a => {
    const p = getPersonnelByPK(a.pk);
    const aSite = a.siteId || p?.siteId || '';
    return matchSite(aSite) && matchMonth(a.takenMonth);
  });
  const advancesGiven = advs.reduce((s, a) => s + (Number(a.amount) || 0), 0);

  // 4. Site-Specific External Expenses in Period
  const extExpensesList = (state.companyExpenses || []).filter(ex => {
    if (siteId === 'ALL') return Boolean(ex.siteId) && allowedIds.has(ex.siteId) && matchMonth(ex.month);
    return ex.siteId === siteId && allowedIds.has(ex.siteId) && matchMonth(ex.month);
  });
  const externalExpenses = extExpensesList.reduce((s, ex) => s + (Number(ex.amount) || 0), 0);

  const epfTotal = epfEmp + epfEmployer;
  const esicTotal = esicEmp + esicEmployer;
  const netCollectible = Math.max(0, billed - clientDeductions);

  // Cash-in-Hand Money Left = Money Received - (Guard Net Paid + Advances Given + EPF Total + ESIC Total + GST + External Expenses)
  const totalCashOutflow = guardNetPaid + advancesGiven + epfTotal + esicTotal + gstTotal + externalExpenses;
  const cashMoneyLeft = received - totalCashOutflow;

  // Billed-Basis Net Profit (Accrual — assuming 100% client collection & full guard salaries paid)
  const totalBilledCost = guardEarned + epfEmployer + esicEmployer + gstTotal + externalExpenses;
  const billedMoneyLeft = netCollectible - totalBilledCost;
  const marginPct = netCollectible > 0 ? ((billedMoneyLeft / netCollectible) * 100) : 0;

  return {
    siteId, periodKey, periodLabel: periodMeta.label,
    invoiceCount: invs.length, guardCount,
    billed, taxable, gstTotal, clientDeductions, netCollectible, received, pendingFromClient,
    guardEarned, guardNetPayable, guardNetPaid, guardNetPending, advancesGiven,
    epfEmp, epfEmployer, epfTotal,
    esicEmp, esicEmployer, esicTotal,
    externalExpenses, extExpensesList,
    totalCashOutflow, cashMoneyLeft,
    totalBilledCost, billedMoneyLeft, marginPct
  };
}

function addSiteExternalExpense() {
  if (!hasModulePermission('site_payments')) return;
  const siteId = document.getElementById('sp-exp-site')?.value || '';
  const month = document.getElementById('sp-exp-month')?.value || spPnlMonth || ymString(getTodayDate());
  const category = document.getElementById('sp-exp-category')?.value || 'Site External Expense';
  const title = (document.getElementById('sp-exp-title')?.value || '').trim();
  const amount = Math.round(Number(document.getElementById('sp-exp-amount')?.value) || 0);
  if (!siteId || siteId === 'ALL') { showToast('Please select a specific Client Site for this expense.', 'error'); return; }
  if (!title || amount <= 0) { showToast('Enter expense title and amount greater than ₹0.', 'error'); return; }

  ensureStateCollections(state);
  const siteName = state.sites.find(s => s.id === siteId)?.name || 'Site';
  state.companyExpenses.push({
    id: `sexp-${Date.now()}`,
    siteId,
    month,
    category,
    title,
    amount,
    date: getTodayDate().toLocaleDateString('en-CA'),
    addedBy: currentUser.name
  });
  recordPortalChange('Site P&L', `Added external expense "${title}" (₹${amount.toLocaleString('en-IN')}) for ${siteName} (${formatMonthLabel(month)})`);
  saveState();
  renderMain();
  showToast(`External expense ₹${amount.toLocaleString('en-IN')} added for ${siteName}!`, 'success');
}

function deleteSiteExternalExpense(expId) {
  if (!hasModulePermission('site_payments')) return;
  if (!confirm('Delete this site external expense?')) return;
  state.companyExpenses = (state.companyExpenses || []).filter(e => e.id !== expId);
  recordPortalChange('Site P&L', 'Deleted a site external expense');
  saveState();
  renderMain();
  showToast('Site expense deleted.', 'info');
}

function openSitePnlView(siteId) {
  spViewMode = 'pnl';
  spPnlSiteId = siteId || 'ALL';
  renderMain();
}

async function exportSitePnlExcel() {
  if (__ncssActiveExports.has('site_pnl_excel')) { showToast('Export already running — please wait.', 'info'); return; }
  __ncssActiveExports.add('site_pnl_excel');
  setTimeout(() => __ncssActiveExports.delete('site_pnl_excel'), 3000);
  if (!(await ncssEnsureExcelJS())) { showToast('ExcelJS failed to load. Check internet connection.', 'error'); return; }
  const pKey = getSitePnlPeriodKey();
  const periodMeta = getSummaryPeriodMeta(pKey);
  const wb = new ExcelJS.Workbook();
  wb.creator = 'N.C.S.S. Operations Portal';
  const ws = wb.addWorksheet('Site Profit & Money Left', {
    pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
  });

  const isSingleSite = spPnlSiteId !== 'ALL';
  const siteObj = isSingleSite ? state.sites.find(s => s.id === spPnlSiteId) : null;
  const titleLabel = isSingleSite
    ? `${(siteObj?.name || 'SITE').toUpperCase()} — PROFIT & MONEY LEFT (${periodMeta.label.toUpperCase()})`
    : `ALL SITES COMPARISON — PROFIT & MONEY LEFT (${periodMeta.label.toUpperCase()})`;

  const cols = 12;
  ws.mergeCells(1, 1, 1, cols);
  ws.getRow(1).height = 28;
  ws.getCell('A1').value = `NAVJAWAN COMMANDO SECURITY SERVICES — ${titleLabel}`;
  ws.getCell('A1').font = { bold: true, size: 13, color: { argb: 'FFF5B82E' } };
  ws.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0B1120' } };
  ws.getCell('A1').alignment = { vertical: 'middle', horizontal: 'center' };

  const headers = [
    isSingleSite ? 'Month' : 'Client Site',
    'Invoice Billed (₹)', 'Client Ded. (₹)', 'Money Received (₹)',
    'Guard Paid + Adv (₹)', 'Guard Earned (₹)', 'EPF Total (₹)', 'ESIC Total (₹)',
    'GST Payable (₹)', 'Ext. Expenses (₹)', 'Cash Money Left (₹)', 'Billed Profit (₹)'
  ];
  const hRow = ws.getRow(3);
  hRow.height = 24;
  headers.forEach((h, i) => {
    const c = hRow.getCell(i + 1);
    c.value = h;
    c.font = { bold: true, size: 9.5, color: { argb: 'FFFFFFFF' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
    c.alignment = { vertical: 'middle', horizontal: i === 0 ? 'left' : 'center', wrapText: true };
  });

  let rowNum = 4;
  if (isSingleSite) {
    const monthList = periodMeta.monthList
      ? periodMeta.monthList
      : (pKey !== 'ALL' ? [pKey] : collectAllSummaryMonthsAndYears().months.slice().reverse());
    monthList.forEach(ym => {
      const st = computeIndividualSitePnl(spPnlSiteId, ym);
      if (pKey === 'ALL' && st.billed === 0 && st.guardEarned === 0 && st.externalExpenses === 0) return;
      const r = ws.getRow(rowNum++);
      [formatMonthLabel(ym), st.billed, st.clientDeductions, st.received, st.guardNetPaid + st.advancesGiven, st.guardEarned, st.epfTotal, st.esicTotal, st.gstTotal, st.externalExpenses, st.cashMoneyLeft, st.billedMoneyLeft]
        .forEach((v, i) => { r.getCell(i + 1).value = v; });
    });
    const tot = computeIndividualSitePnl(spPnlSiteId, pKey);
    const tr = ws.getRow(rowNum);
    ['TOTAL', tot.billed, tot.clientDeductions, tot.received, tot.guardNetPaid + tot.advancesGiven, tot.guardEarned, tot.epfTotal, tot.esicTotal, tot.gstTotal, tot.externalExpenses, tot.cashMoneyLeft, tot.billedMoneyLeft]
      .forEach((v, i) => {
        const c = tr.getCell(i + 1);
        c.value = v;
        c.font = { bold: true };
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
      });
  } else {
    (state.sites || []).forEach(s => {
      const st = computeIndividualSitePnl(s.id, pKey);
      const r = ws.getRow(rowNum++);
      [s.name, st.billed, st.clientDeductions, st.received, st.guardNetPaid + st.advancesGiven, st.guardEarned, st.epfTotal, st.esicTotal, st.gstTotal, st.externalExpenses, st.cashMoneyLeft, st.billedMoneyLeft]
        .forEach((v, i) => { r.getCell(i + 1).value = v; });
    });
    const tot = computeIndividualSitePnl('ALL', pKey);
    const tr = ws.getRow(rowNum);
    ['ALL SITES TOTAL', tot.billed, tot.clientDeductions, tot.received, tot.guardNetPaid + tot.advancesGiven, tot.guardEarned, tot.epfTotal, tot.esicTotal, tot.gstTotal, tot.externalExpenses, tot.cashMoneyLeft, tot.billedMoneyLeft]
      .forEach((v, i) => {
        const c = tr.getCell(i + 1);
        c.value = v;
        c.font = { bold: true };
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
      });
  }

  ws.getColumn(1).width = 26;
  for (let i = 2; i <= cols; i++) ws.getColumn(i).width = 16;

  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  if (ncssDownloadBlobOnce(blob, `NCSS_Site_PnL_${isSingleSite ? (siteObj?.name || 'Site').replace(/[^a-zA-Z0-9]/g, '_') : 'All_Sites'}_${periodMeta.fileTag}.xlsx`)) {
    showToast('Site Profit & Money Left Excel downloaded!', 'success');
  }
}

function renderSitePnlViewHTML() {
  const accSites = getAccessibleSites();
  const { months, years } = collectAllSummaryMonthsAndYears();
  if (!years.includes(spPnlYear) && years.length) spPnlYear = years[0];
  if (spPnlSiteId !== 'ALL' && !accSites.some(s => s.id === spPnlSiteId)) {
    spPnlSiteId = accSites[0]?.id || 'ALL';
  }

  const periodKey = getSitePnlPeriodKey();
  const periodMeta = getSummaryPeriodMeta(periodKey);
  const stats = computeIndividualSitePnl(spPnlSiteId, periodKey);
  const selectedSiteObj = spPnlSiteId !== 'ALL' ? state.sites.find(s => s.id === spPnlSiteId) : null;
  const curYr = getTodayDate().getFullYear();
  const fyYears = [...new Set([curYr - 1, curYr, curYr + 1, ...years.map(Number).filter(Boolean)])].sort((a, b) => b - a);

  let breakdownHtml = '';
  if (spPnlSiteId === 'ALL') {
    const siteRows = accSites.map(site => {
      const s = computeIndividualSitePnl(site.id, periodKey);
      return `
        <tr class="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50/70 dark:hover:bg-obsidian-800/40 text-xs">
          <td class="px-3.5 py-2.5">
            <div class="font-bold text-slate-900 dark:text-white">${escapeHtml(site.name)}</div>
            <div class="text-[10px] text-slate-500">${escapeHtml(site.city)} &bull; ${s.invoiceCount} bill(s)</div>
          </td>
          <td class="px-2.5 py-2.5 text-right font-mono font-bold">₹${s.billed.toLocaleString('en-IN')}</td>
          <td class="px-2.5 py-2.5 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">₹${s.received.toLocaleString('en-IN')}</td>
          <td class="px-2.5 py-2.5 text-right font-mono text-blue-700 dark:text-blue-400">₹${(s.guardNetPaid + s.advancesGiven).toLocaleString('en-IN')}</td>
          <td class="px-2.5 py-2.5 text-right font-mono text-indigo-700 dark:text-indigo-400">₹${s.epfTotal.toLocaleString('en-IN')}</td>
          <td class="px-2.5 py-2.5 text-right font-mono text-purple-700 dark:text-purple-400">₹${s.esicTotal.toLocaleString('en-IN')}</td>
          <td class="px-2.5 py-2.5 text-right font-mono text-amber-700 dark:text-gold-400">₹${s.gstTotal.toLocaleString('en-IN')}</td>
          <td class="px-2.5 py-2.5 text-right font-mono text-crimson-600 dark:text-red-400">₹${s.externalExpenses.toLocaleString('en-IN')}</td>
          <td class="px-2.5 py-2.5 text-right font-mono font-extrabold ${s.cashMoneyLeft >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-crimson-600 dark:text-red-400'}">₹${s.cashMoneyLeft.toLocaleString('en-IN')}</td>
          <td class="px-2.5 py-2.5 text-right font-mono font-extrabold ${s.billedMoneyLeft >= 0 ? 'text-teal-700 dark:text-teal-300' : 'text-crimson-600 dark:text-red-400'}">₹${s.billedMoneyLeft.toLocaleString('en-IN')}</td>
          <td class="px-2.5 py-2.5 text-center whitespace-nowrap">
            <div class="inline-flex items-center gap-1">
              <button type="button" onclick="openQuickClientPaymentModal('${site.id}','${spPnlPeriodMode==='month' ? spPnlMonth : ymString(getTodayDate())}','partial')" class="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold transition" title="Record Partial Pay / Full Pay / Edit payment received from ${escapeHtml(site.name)}">+ Pay / Edit</button>
              <button type="button" onclick="spPnlSiteId='${site.id}'; renderMain();" class="px-2 py-1 rounded-lg bg-amber-500 hover:bg-gold-400 text-obsidian-950 text-[10px] font-extrabold transition">Inspect →</button>
            </div>
          </td>
        </tr>`;
    }).join('');

    breakdownHtml = `
      <div class="bg-white dark:bg-obsidian-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden mb-6">
        <div class="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 class="font-display text-xl font-bold uppercase">All Sites Side-by-Side Profit &amp; Money Left</h3>
            <p class="text-[11px] text-slate-500">${escapeHtml(periodMeta.label)} &bull; Click <strong>Inspect →</strong> on any site to view its month-by-month ledger &amp; add external expenses.</p>
          </div>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead class="bg-slate-100 dark:bg-obsidian-950 text-[10px] uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th class="px-3.5 py-2.5">Client Site</th>
                <th class="px-2.5 py-2.5 text-right">Invoiced</th>
                <th class="px-2.5 py-2.5 text-right">Got From Site</th>
                <th class="px-2.5 py-2.5 text-right">Guards Paid+Adv</th>
                <th class="px-2.5 py-2.5 text-right">EPF (EE+ER)</th>
                <th class="px-2.5 py-2.5 text-right">ESIC (EE+ER)</th>
                <th class="px-2.5 py-2.5 text-right">GST</th>
                <th class="px-2.5 py-2.5 text-right">Ext. Exp</th>
                <th class="px-2.5 py-2.5 text-right text-emerald-700 dark:text-emerald-400">Cash Money Left</th>
                <th class="px-2.5 py-2.5 text-right text-teal-700 dark:text-teal-400">Billed Profit</th>
                <th class="px-2.5 py-2.5 text-center">Detail</th>
              </tr>
            </thead>
            <tbody>${siteRows || '<tr><td colspan="11" class="p-8 text-center text-xs text-slate-500">No sites found.</td></tr>'}</tbody>
            <tfoot class="bg-amber-50/90 dark:bg-obsidian-950 border-t-2 border-slate-300 dark:border-slate-700 text-xs font-extrabold">
              <tr>
                <td class="px-3.5 py-2.5 uppercase">All Sites Total</td>
                <td class="px-2.5 py-2.5 text-right font-mono">₹${stats.billed.toLocaleString('en-IN')}</td>
                <td class="px-2.5 py-2.5 text-right font-mono text-emerald-700 dark:text-emerald-400">₹${stats.received.toLocaleString('en-IN')}</td>
                <td class="px-2.5 py-2.5 text-right font-mono text-blue-700 dark:text-blue-400">₹${(stats.guardNetPaid + stats.advancesGiven).toLocaleString('en-IN')}</td>
                <td class="px-2.5 py-2.5 text-right font-mono text-indigo-700 dark:text-indigo-400">₹${stats.epfTotal.toLocaleString('en-IN')}</td>
                <td class="px-2.5 py-2.5 text-right font-mono text-purple-700 dark:text-purple-400">₹${stats.esicTotal.toLocaleString('en-IN')}</td>
                <td class="px-2.5 py-2.5 text-right font-mono text-amber-700 dark:text-gold-400">₹${stats.gstTotal.toLocaleString('en-IN')}</td>
                <td class="px-2.5 py-2.5 text-right font-mono text-crimson-600 dark:text-red-400">₹${stats.externalExpenses.toLocaleString('en-IN')}</td>
                <td class="px-2.5 py-2.5 text-right font-mono ${stats.cashMoneyLeft >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-crimson-600 dark:text-red-400'}">₹${stats.cashMoneyLeft.toLocaleString('en-IN')}</td>
                <td class="px-2.5 py-2.5 text-right font-mono ${stats.billedMoneyLeft >= 0 ? 'text-teal-700 dark:text-teal-300' : 'text-crimson-600 dark:text-red-400'}">₹${stats.billedMoneyLeft.toLocaleString('en-IN')}</td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>`;
  } else {
    const monthList = periodMeta.monthList
      ? periodMeta.monthList
      : (spPnlPeriodMode === 'month' ? [spPnlMonth] : months.slice().reverse());
    const mRows = monthList.map(ym => {
      const m = computeIndividualSitePnl(spPnlSiteId, ym);
      const hasActivity = (m.billed > 0 || m.received > 0 || m.guardEarned > 0 || m.externalExpenses > 0);
      if (spPnlPeriodMode === 'all' && !hasActivity) return '';
      const isCur = spPnlPeriodMode === 'month' && ym === spPnlMonth;
      return `
        <tr class="border-b border-slate-100 dark:border-slate-800 text-xs ${isCur ? 'bg-amber-50/60 dark:bg-gold-400/10' : (hasActivity ? 'hover:bg-slate-50/70 dark:hover:bg-obsidian-800/40' : 'opacity-50')}">
          <td class="px-3.5 py-2.5 font-bold whitespace-nowrap">
            <button type="button" onclick="spPnlPeriodMode='month'; spPnlMonth='${ym}'; renderMain();" class="hover:text-amber-600 dark:hover:text-gold-400 hover:underline text-left">${formatMonthLabel(ym)}</button>
          </td>
          <td class="px-2.5 py-2.5 text-right font-mono font-bold">₹${m.billed.toLocaleString('en-IN')}</td>
          <td class="px-2.5 py-2.5 text-right font-mono ${m.clientDeductions > 0 ? 'text-crimson-600 dark:text-red-400' : 'text-slate-400'}">${m.clientDeductions > 0 ? '-₹' + m.clientDeductions.toLocaleString('en-IN') : '₹0'}</td>
          <td class="px-2.5 py-2.5 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">₹${m.received.toLocaleString('en-IN')}</td>
          <td class="px-2.5 py-2.5 text-right font-mono text-blue-700 dark:text-blue-400">₹${(m.guardNetPaid + m.advancesGiven).toLocaleString('en-IN')}<div class="text-[9px] text-slate-400">Earned ₹${m.guardEarned.toLocaleString('en-IN')}</div></td>
          <td class="px-2.5 py-2.5 text-right font-mono text-indigo-700 dark:text-indigo-400">₹${m.epfTotal.toLocaleString('en-IN')}</td>
          <td class="px-2.5 py-2.5 text-right font-mono text-purple-700 dark:text-purple-400">₹${m.esicTotal.toLocaleString('en-IN')}</td>
          <td class="px-2.5 py-2.5 text-right font-mono text-amber-700 dark:text-gold-400">₹${m.gstTotal.toLocaleString('en-IN')}</td>
          <td class="px-2.5 py-2.5 text-right font-mono text-crimson-600 dark:text-red-400">₹${m.externalExpenses.toLocaleString('en-IN')}</td>
          <td class="px-2.5 py-2.5 text-right font-mono font-extrabold ${m.cashMoneyLeft >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-crimson-600 dark:text-red-400'}">₹${m.cashMoneyLeft.toLocaleString('en-IN')}</td>
          <td class="px-2.5 py-2.5 text-right font-mono font-extrabold ${m.billedMoneyLeft >= 0 ? 'text-teal-700 dark:text-teal-300' : 'text-crimson-600 dark:text-red-400'}">₹${m.billedMoneyLeft.toLocaleString('en-IN')}</td>
          <td class="px-2.5 py-2.5 text-center whitespace-nowrap">
            <div class="inline-flex items-center gap-1">
              <button type="button" onclick="openQuickClientPaymentModal('${spPnlSiteId}','${ym}','partial')" class="px-2 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold" title="Add Partial Pay for ${formatMonthLabel(ym)}">Part Pay</button>
              <button type="button" onclick="openQuickClientPaymentModal('${spPnlSiteId}','${ym}','full')" class="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold" title="Mark Full Paid for ${formatMonthLabel(ym)}">Full Pay</button>
              <button type="button" onclick="openQuickClientPaymentModal('${spPnlSiteId}','${ym}','edit')" class="px-2 py-1 rounded-lg bg-amber-100 hover:bg-amber-500 text-amber-900 hover:text-obsidian-950 dark:bg-gold-400/20 dark:text-gold-400 text-[10px] font-bold" title="Edit / View Payment Entries for ${formatMonthLabel(ym)}">Edit</button>
            </div>
          </td>
        </tr>`;
    }).filter(Boolean).join('');

    breakdownHtml = `
      <div class="bg-white dark:bg-obsidian-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden mb-6">
        <div class="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 class="font-display text-xl font-bold uppercase">${escapeHtml(selectedSiteObj?.name || 'Site')} — Month-by-Month Profit &amp; Money Left</h3>
            <p class="text-[11px] text-slate-500">${escapeHtml(periodMeta.label)} &bull; Click any month name to zoom into that month.</p>
          </div>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead class="bg-slate-100 dark:bg-obsidian-950 text-[10px] uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th class="px-3.5 py-2.5">Month</th>
                <th class="px-2.5 py-2.5 text-right">Invoiced</th>
                <th class="px-2.5 py-2.5 text-right">Client Ded.</th>
                <th class="px-2.5 py-2.5 text-right">Got From Site</th>
                <th class="px-2.5 py-2.5 text-right">Guards Paid+Adv</th>
                <th class="px-2.5 py-2.5 text-right">EPF (EE+ER)</th>
                <th class="px-2.5 py-2.5 text-right">ESIC (EE+ER)</th>
                <th class="px-2.5 py-2.5 text-right">GST</th>
                <th class="px-2.5 py-2.5 text-right">Ext. Exp</th>
                <th class="px-2.5 py-2.5 text-right text-emerald-700 dark:text-emerald-400">Cash Money Left</th>
                <th class="px-2.5 py-2.5 text-right text-teal-700 dark:text-teal-400">Billed Profit</th>
                <th class="px-2.5 py-2.5 text-center">Client Payment</th>
              </tr>
            </thead>
            <tbody>${mRows || '<tr><td colspan="12" class="p-8 text-center text-xs text-slate-500">No invoices, salaries, or expenses recorded for this site in the selected period.</td></tr>'}</tbody>
            <tfoot class="bg-amber-50/90 dark:bg-obsidian-950 border-t-2 border-slate-300 dark:border-slate-700 text-xs font-extrabold">
              <tr>
                <td class="px-3.5 py-2.5 uppercase">Period Total</td>
                <td class="px-2.5 py-2.5 text-right font-mono">₹${stats.billed.toLocaleString('en-IN')}</td>
                <td class="px-2.5 py-2.5 text-right font-mono text-crimson-600 dark:text-red-400">${stats.clientDeductions > 0 ? '-₹' + stats.clientDeductions.toLocaleString('en-IN') : '₹0'}</td>
                <td class="px-2.5 py-2.5 text-right font-mono text-emerald-700 dark:text-emerald-400">₹${stats.received.toLocaleString('en-IN')}</td>
                <td class="px-2.5 py-2.5 text-right font-mono text-blue-700 dark:text-blue-400">₹${(stats.guardNetPaid + stats.advancesGiven).toLocaleString('en-IN')}</td>
                <td class="px-2.5 py-2.5 text-right font-mono text-indigo-700 dark:text-indigo-400">₹${stats.epfTotal.toLocaleString('en-IN')}</td>
                <td class="px-2.5 py-2.5 text-right font-mono text-purple-700 dark:text-purple-400">₹${stats.esicTotal.toLocaleString('en-IN')}</td>
                <td class="px-2.5 py-2.5 text-right font-mono text-amber-700 dark:text-gold-400">₹${stats.gstTotal.toLocaleString('en-IN')}</td>
                <td class="px-2.5 py-2.5 text-right font-mono text-crimson-600 dark:text-red-400">₹${stats.externalExpenses.toLocaleString('en-IN')}</td>
                <td class="px-2.5 py-2.5 text-right font-mono ${stats.cashMoneyLeft >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-crimson-600 dark:text-red-400'}">₹${stats.cashMoneyLeft.toLocaleString('en-IN')}</td>
                <td class="px-2.5 py-2.5 text-right font-mono ${stats.billedMoneyLeft >= 0 ? 'text-teal-700 dark:text-teal-300' : 'text-crimson-600 dark:text-red-400'}">₹${stats.billedMoneyLeft.toLocaleString('en-IN')}</td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>`;
  }

  const expRowsHtml = stats.extExpensesList.slice().sort((a, b) => (b.month || '').localeCompare(a.month || '')).map(ex => {
    const sName = state.sites.find(s => s.id === ex.siteId)?.name || 'Site';
    return `
      <div class="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-200 dark:border-slate-800 text-xs">
        <div class="min-w-0">
          <div class="font-bold text-slate-900 dark:text-white truncate">${escapeHtml(ex.title)}</div>
          <div class="text-[10px] text-slate-500">${escapeHtml(sName)} &bull; ${formatMonthLabel(ex.month)} &bull; <span class="font-semibold text-amber-700 dark:text-gold-400">${escapeHtml(ex.category || 'External')}</span></div>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <span class="font-mono font-extrabold text-crimson-600 dark:text-red-400">-₹${(Number(ex.amount) || 0).toLocaleString('en-IN')}</span>
          <button type="button" onclick="deleteSiteExternalExpense('${ex.id}')" class="p-1 rounded-lg text-slate-400 hover:text-crimson-600 hover:bg-red-50 dark:hover:bg-crimson-600/20" title="Delete expense"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>
        </div>
      </div>`;
  }).join('');

  return `
    <!-- Individual Site & Period Controls -->
    <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-sm mb-5 space-y-4">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div class="flex flex-wrap items-end gap-2.5">
          <div>
            <label class="block text-[10px] font-bold uppercase text-amber-700 dark:text-gold-400 mb-1">1. Select Individual Site</label>
            <select onchange="spPnlSiteId=this.value; renderMain();" class="px-3 py-2 rounded-xl bg-amber-50/70 dark:bg-obsidian-950 border border-amber-400 text-xs font-extrabold min-w-[210px]">
              <option value="ALL" ${spPnlSiteId==='ALL'?'selected':''}>${isBranchIncharge() ? 'All My Branch Sites' : 'All Sites (Side-by-Side Comparison)'}</option>
              ${accSites.map(s => `<option value="${s.id}" ${spPnlSiteId===s.id?'selected':''}>${escapeHtml(s.name)} (${escapeHtml(s.city)})</option>`).join('')}
            </select>
          </div>

          <div>
            <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">2. View Period</label>
            <div class="inline-flex rounded-xl bg-slate-100 dark:bg-obsidian-950 p-0.5 border border-slate-200 dark:border-slate-800 text-[11px] font-bold">
              <button type="button" onclick="spPnlPeriodMode='month'; renderMain();" class="px-3 py-1.5 rounded-lg ${spPnlPeriodMode==='month' ? 'bg-amber-500 text-obsidian-950 shadow' : 'text-slate-600 dark:text-slate-400'}">Month-Wise</button>
              <button type="button" onclick="spPnlPeriodMode='year'; renderMain();" class="px-3 py-1.5 rounded-lg ${spPnlPeriodMode==='year' ? 'bg-amber-500 text-obsidian-950 shadow' : 'text-slate-600 dark:text-slate-400'}">Yearly</button>
              <button type="button" onclick="spPnlPeriodMode='fy'; renderMain();" class="px-3 py-1.5 rounded-lg ${spPnlPeriodMode==='fy' ? 'bg-amber-500 text-obsidian-950 shadow' : 'text-slate-600 dark:text-slate-400'}">FY (Apr–Mar)</button>
              <button type="button" onclick="spPnlPeriodMode='all'; renderMain();" class="px-3 py-1.5 rounded-lg ${spPnlPeriodMode==='all' ? 'bg-amber-500 text-obsidian-950 shadow' : 'text-slate-600 dark:text-slate-400'}">All Time</button>
            </div>
          </div>

          ${spPnlPeriodMode === 'month' ? `
            <div>
              <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">3. Pick Month</label>
              <div class="inline-flex items-center gap-1">
                <button type="button" onclick="spPnlMonth=shiftMonth(spPnlMonth,-1); renderMain();" class="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-obsidian-800"><i data-lucide="chevron-left" class="w-3.5 h-3.5"></i></button>
                <input type="month" value="${spPnlMonth}" onchange="spPnlMonth=this.value; renderMain();" class="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-mono font-bold" />
                <button type="button" onclick="spPnlMonth=shiftMonth(spPnlMonth,1); renderMain();" class="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-obsidian-800"><i data-lucide="chevron-right" class="w-3.5 h-3.5"></i></button>
              </div>
            </div>` : ''}

          ${spPnlPeriodMode === 'year' ? `
            <div>
              <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">3. Pick Year</label>
              <select onchange="spPnlYear=this.value; renderMain();" class="px-3 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-mono font-bold">
                ${years.map(y => `<option value="${y}" ${spPnlYear===y?'selected':''}>Year ${y} (Jan–Dec)</option>`).join('')}
              </select>
            </div>` : ''}

          ${spPnlPeriodMode === 'fy' ? `
            <div>
              <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">3. Pick Financial Year</label>
              <select onchange="spPnlFY=this.value; renderMain();" class="px-3 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-mono font-bold">
                ${fyYears.map(y => `<option value="${y}" ${String(spPnlFY)===String(y)?'selected':''}>FY ${y}-${String(y+1).slice(-2)} (Apr–Mar)</option>`).join('')}
              </select>
            </div>` : ''}
        </div>

        <button type="button" onclick="exportSitePnlExcel()" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow inline-flex items-center gap-1.5">
          <i data-lucide="file-spreadsheet" class="w-4 h-4"></i> Export Site P&amp;L Excel
        </button>
      </div>
    </div>

    <!-- Financial Waterfall Banner: Exact Money Left From This Site -->
    <div class="grid lg:grid-cols-12 gap-4 mb-6">
      <div class="lg:col-span-8 bg-white dark:bg-obsidian-900 rounded-2xl p-5 border border-slate-200 dark:border-gold-400/35 shadow-sm space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div>
            <div class="text-[10px] font-extrabold uppercase tracking-wider text-amber-600 dark:text-gold-400">Site Net Profit &amp; Money Left Statement</div>
            <h3 class="font-display text-2xl font-bold uppercase leading-tight">${selectedSiteObj ? escapeHtml(selectedSiteObj.name) : 'All Client Sites Combined'}</h3>
          </div>
          <span class="px-3 py-1 rounded-full bg-slate-100 dark:bg-obsidian-800 text-[11px] font-bold text-slate-700 dark:text-slate-300">${escapeHtml(periodMeta.label)}</span>
        </div>

        <div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div class="p-3 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-200 dark:border-slate-800">
            <div class="text-[10px] font-bold uppercase text-slate-500">1. Money Invoiced</div>
            <div class="font-display text-2xl font-extrabold text-slate-900 dark:text-white font-mono">₹${stats.billed.toLocaleString('en-IN')}</div>
            <div class="text-[10px] text-slate-500 mt-0.5">${stats.invoiceCount} bill(s) &bull; Ded: -₹${stats.clientDeductions.toLocaleString('en-IN')}</div>
          </div>

          <div class="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-500/10 border-2 border-emerald-300 dark:border-emerald-500/40">
            <div class="flex items-center justify-between gap-1">
              <div class="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400">2. Money Got From Site</div>
            </div>
            <div class="font-display text-2xl font-extrabold text-emerald-700 dark:text-emerald-300 font-mono">₹${stats.received.toLocaleString('en-IN')}</div>
            <div class="text-[10px] text-slate-500 mt-0.5">Pending Due: <strong class="text-amber-600 dark:text-gold-400">₹${stats.pendingFromClient.toLocaleString('en-IN')}</strong></div>
            <div class="flex flex-wrap gap-1 mt-2">
              <button type="button" onclick="openQuickClientPaymentModal('${spPnlSiteId}','${spPnlPeriodMode==='month' ? spPnlMonth : ymString(getTodayDate())}','partial')" class="px-2 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[9.5px] font-bold transition">+ Partial Pay</button>
              <button type="button" onclick="openQuickClientPaymentModal('${spPnlSiteId}','${spPnlPeriodMode==='month' ? spPnlMonth : ymString(getTodayDate())}','full')" class="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[9.5px] font-bold transition">✓ Full Pay</button>
              <button type="button" onclick="openQuickClientPaymentModal('${spPnlSiteId}','${spPnlPeriodMode==='month' ? spPnlMonth : ymString(getTodayDate())}','edit')" class="px-2 py-1 rounded-lg bg-amber-100 hover:bg-amber-500 text-amber-900 hover:text-obsidian-950 dark:bg-gold-400/20 dark:text-gold-400 text-[9.5px] font-bold transition">✎ Edit</button>
            </div>
          </div>

          <div class="p-3 rounded-xl bg-blue-50/70 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30">
            <div class="text-[10px] font-bold uppercase text-blue-700 dark:text-blue-400">3. All Guards Salary Paid</div>
            <div class="font-display text-2xl font-extrabold text-blue-700 dark:text-blue-300 font-mono">-₹${(stats.guardNetPaid + stats.advancesGiven).toLocaleString('en-IN')}</div>
            <div class="text-[10px] text-slate-500 mt-0.5">Paid ₹${stats.guardNetPaid.toLocaleString('en-IN')} + Adv ₹${stats.advancesGiven.toLocaleString('en-IN')} (Earned ₹${stats.guardEarned.toLocaleString('en-IN')})</div>
          </div>

          <div class="p-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/30">
            <div class="text-[10px] font-bold uppercase text-indigo-700 dark:text-indigo-400">4. EPF Cut (EE + ER)</div>
            <div class="font-display text-2xl font-extrabold text-indigo-700 dark:text-indigo-300 font-mono">-₹${stats.epfTotal.toLocaleString('en-IN')}</div>
            <div class="text-[10px] text-slate-500 mt-0.5">EE: ₹${stats.epfEmp.toLocaleString('en-IN')} &bull; ER: ₹${stats.epfEmployer.toLocaleString('en-IN')}</div>
          </div>

          <div class="p-3 rounded-xl bg-purple-50/70 dark:bg-purple-500/10 border border-purple-200 dark:border-purple-500/30">
            <div class="text-[10px] font-bold uppercase text-purple-700 dark:text-purple-400">5. ESIC Cut (EE + ER)</div>
            <div class="font-display text-2xl font-extrabold text-purple-700 dark:text-purple-300 font-mono">-₹${stats.esicTotal.toLocaleString('en-IN')}</div>
            <div class="text-[10px] text-slate-500 mt-0.5">EE: ₹${stats.esicEmp.toLocaleString('en-IN')} &bull; ER: ₹${stats.esicEmployer.toLocaleString('en-IN')}</div>
          </div>

          <div class="p-3 rounded-xl bg-amber-50/80 dark:bg-gold-400/10 border border-amber-200 dark:border-gold-400/30">
            <div class="text-[10px] font-bold uppercase text-amber-800 dark:text-gold-400">6. GST &amp; External Expenses</div>
            <div class="font-display text-2xl font-extrabold text-crimson-600 dark:text-red-400 font-mono">-₹${(stats.gstTotal + stats.externalExpenses).toLocaleString('en-IN')}</div>
            <div class="text-[10px] text-slate-500 mt-0.5">GST: ₹${stats.gstTotal.toLocaleString('en-IN')} &bull; Ext. Exp: ₹${stats.externalExpenses.toLocaleString('en-IN')}</div>
          </div>
        </div>

        <div class="grid sm:grid-cols-2 gap-3 pt-2">
          <div class="p-4 rounded-2xl ${stats.cashMoneyLeft >= 0 ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white' : 'bg-gradient-to-r from-crimson-600 to-red-700 text-white'} shadow-md">
            <div class="text-[10px] font-extrabold uppercase tracking-wider opacity-90">Cash-in-Hand Money Left (Actual Received − Paid)</div>
            <div class="font-display text-3xl font-extrabold font-mono mt-1">₹${stats.cashMoneyLeft.toLocaleString('en-IN')}</div>
            <div class="text-[10.5px] opacity-90 mt-1">Received ₹${stats.received.toLocaleString('en-IN')} − Outflow ₹${stats.totalCashOutflow.toLocaleString('en-IN')}</div>
          </div>

          <div class="p-4 rounded-2xl ${stats.billedMoneyLeft >= 0 ? 'bg-gradient-to-r from-obsidian-900 to-slate-800 text-white border border-gold-400/40' : 'bg-red-50 dark:bg-crimson-600/20 text-crimson-700 dark:text-red-300 border border-red-300'} shadow-md">
            <div class="text-[10px] font-extrabold uppercase tracking-wider ${stats.billedMoneyLeft >= 0 ? 'text-gold-400' : ''}">Net Site Profit (After Full Bill Collection)</div>
            <div class="font-display text-3xl font-extrabold font-mono mt-1 ${stats.billedMoneyLeft >= 0 ? 'text-gold-400' : ''}">₹${stats.billedMoneyLeft.toLocaleString('en-IN')}</div>
            <div class="text-[10.5px] opacity-85 mt-1">Profit Margin: <strong>${stats.marginPct.toFixed(1)}%</strong> on Net Collectible ₹${stats.netCollectible.toLocaleString('en-IN')}</div>
          </div>
        </div>
      </div>

      <div class="lg:col-span-4 bg-white dark:bg-obsidian-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between gap-4">
        <div class="space-y-3">
          <div>
            <div class="text-[10px] font-extrabold uppercase tracking-wider text-crimson-600 dark:text-red-400">Site External Expenses</div>
            <h4 class="font-display text-lg font-bold uppercase">Add External Site Cost</h4>
            <p class="text-[10.5px] text-slate-500">Log petrol/travel, uniforms, local expenses, or extra site costs to get exact net money left.</p>
          </div>
          <div class="space-y-2 text-xs">
            <select id="sp-exp-site" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 font-bold">
              ${accSites.map(s => `<option value="${s.id}" ${spPnlSiteId===s.id?'selected':''}>${escapeHtml(s.name)}</option>`).join('')}
            </select>
            <div class="grid grid-cols-2 gap-2">
              <input id="sp-exp-month" type="month" value="${spPnlPeriodMode==='month' ? spPnlMonth : ymString(getTodayDate())}" class="px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 font-mono font-bold" />
              <select id="sp-exp-category" class="px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 font-semibold">
                <option value="Fuel / Travel">Fuel / Travel</option>
                <option value="Uniform / Gear">Uniform / Gear</option>
                <option value="Field Visit / Liaison">Field Visit / Liaison</option>
                <option value="Site Equipment">Site Equipment</option>
                <option value="Other External">Other External</option>
              </select>
            </div>
            <input id="sp-exp-title" type="text" placeholder="Expense reason (e.g., Night patrolling petrol)" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700" />
            <div class="flex gap-2">
              <input id="sp-exp-amount" type="number" min="1" step="1" placeholder="Amount (₹)" class="flex-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-amber-400 font-mono font-bold" />
              <button type="button" onclick="addSiteExternalExpense()" class="px-4 py-2 rounded-xl bg-crimson-600 hover:bg-crimson-700 text-white font-extrabold shadow shrink-0">+ Add</button>
            </div>
          </div>
        </div>

        <div class="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
          <div class="flex items-center justify-between text-[10.5px] font-bold uppercase text-slate-500">
            <span>Logged Expenses (${stats.extExpensesList.length})</span>
            <span class="font-mono text-crimson-600 dark:text-red-400">₹${stats.externalExpenses.toLocaleString('en-IN')}</span>
          </div>
          <div class="space-y-1.5 max-h-44 overflow-y-auto">
            ${expRowsHtml || '<div class="text-[11px] text-slate-400 text-center py-3">No external expenses logged for this site &amp; period.</div>'}
          </div>
        </div>
      </div>
    </div>

    ${breakdownHtml}
  `;
}

function getDirectSitePaymentId(siteId, month) {
  return `direct-${siteId}-${month}`;
}

function isDirectSitePaymentId(id) {
  return String(id || '').startsWith('direct-');
}

function parseDirectSitePaymentId(id) {
  const m = String(id || '').match(/^direct-(.+)-(\d{4}-\d{2})$/);
  if (!m) return { siteId: '', month: '' };
  return { siteId: m[1], month: m[2] };
}

function getSitePaymentRecord(invoiceId, createIfMissing = false, extraMeta = null) {
  ensureStateCollections(state);
  let rec = state.sitePayments.find(r => r.invoiceId === invoiceId);
  if (!rec && createIfMissing) {
    const isDir = isDirectSitePaymentId(invoiceId);
    const inv = isDir ? null : state.invoices.find(i => i.id === invoiceId);
    const parsed = isDir ? parseDirectSitePaymentId(invoiceId) : { siteId: '', month: '' };
    rec = {
      invoiceId,
      isDirect: isDir,
      siteId: extraMeta?.siteId || inv?.siteId || parsed.siteId || '',
      month: extraMeta?.month || inv?.month || parsed.month || '',
      expectedAmount: Number(extraMeta?.expectedAmount) || 0,
      manualPayStatus: '',
      deductions: [],
      payments: []
    };
    state.sitePayments.push(rec);
  }
  return rec || { invoiceId, isDirect: isDirectSitePaymentId(invoiceId), deductions: [], payments: [] };
}

function toggleSiteModalTdsConfig() {
  const cb = document.getElementById('site-tds-enabled');
  const box = document.getElementById('site-tds-config-box');
  if (cb && box) box.classList.toggle('hidden', !cb.checked);
}

function isSiteGstCompany(site) {
  if (!site) return false;
  if ((site.gstin || '').trim().length > 0) return true;
  return (state.invoices || []).some(i => i.siteId === site.id && Boolean(i.gstApplied));
}

function getSiteTdsConfig(siteOrId) {
  const site = typeof siteOrId === 'string'
    ? (state.sites || []).find(s => s.id === siteOrId)
    : siteOrId;
  const enabled = Boolean(site?.tdsEnabled);
  const rawRate = site?.tdsRate;
  const rate = (rawRate !== undefined && rawRate !== '' && rawRate !== null && !isNaN(Number(rawRate)))
    ? Math.max(0, Math.min(30, Number(rawRate)))
    : 2;
  const base = site?.tdsBase === 'gross' ? 'gross' : 'taxable';
  return { enabled, rate, base };
}

function toggleSiteTdsSetting(siteId, enabled) {
  const site = (state.sites || []).find(s => s.id === siteId);
  if (!site) return;
  site.tdsEnabled = Boolean(enabled);
  if (site.tdsRate === undefined || site.tdsRate === '' || isNaN(Number(site.tdsRate))) site.tdsRate = 2;
  if (!site.tdsBase) site.tdsBase = 'taxable';
  recordPortalChange('Site Payments', `${site.tdsEnabled ? 'Enabled' : 'Disabled'} TDS Cut (${site.tdsRate}%) for ${site.name}`);
  saveState();
  renderMain();
  showToast(`TDS Cut ${site.tdsEnabled ? 'ON (' + site.tdsRate + '%)' : 'OFF'} for ${site.name}!`, 'success');
}

function updateSiteTdsRate(siteId, val) {
  const site = (state.sites || []).find(s => s.id === siteId);
  if (!site) return;
  const num = Math.max(0, Math.min(30, Number(val) || 0));
  site.tdsRate = num;
  recordPortalChange('Site Payments', `Updated TDS Cut rate to ${num}% for ${site.name}`);
  saveState();
  renderMain();
  showToast(`TDS rate updated to ${num}% for ${site.name}.`, 'success');
}

function updateSiteTdsBase(siteId, baseVal) {
  const site = (state.sites || []).find(s => s.id === siteId);
  if (!site) return;
  site.tdsBase = baseVal === 'gross' ? 'gross' : 'taxable';
  recordPortalChange('Site Payments', `Updated TDS calculation base to ${site.tdsBase} for ${site.name}`);
  saveState();
  renderMain();
  showToast(`TDS for ${site.name} will calculate on ${site.tdsBase === 'gross' ? 'Total Bill (Incl. GST)' : 'Taxable Value (Excl. GST)'}.`, 'info');
}

function computeTdsAmountForTarget(meta, rate, base = 'taxable', fallbackGross = 0) {
  const pct = Math.max(0, Math.min(30, Number(rate) || 0));
  let basis = 0;
  if (meta && !meta.isDirect && meta.inv) {
    const t = meta.inv.totals || calcInvoiceNumbers(meta.inv);
    basis = base === 'gross'
      ? Math.round(Number(t.grandTotal) || 0)
      : Math.round(Number(t.taxableTotal || t.grandTotal) || 0);
  } else {
    basis = Math.round(Number(fallbackGross) || Number(meta?.st?.billed) || 0);
  }
  const tdsAmt = Math.round((basis * pct) / 100);
  return { basis, pct, base, tdsAmt };
}

function isTdsDeductionEntry(d) {
  return Boolean(d && (d.isAutoTds || d.category === 'TDS Deduction'));
}

function upsertAutoTdsDeduction(rec, tdsAmt, rate, basis, baseMode, dateStr) {
  if (!Array.isArray(rec.deductions)) rec.deductions = [];
  const cleanAmt = Math.max(0, Math.round(Number(tdsAmt) || 0));
  const existingIdx = rec.deductions.findIndex(d => isTdsDeductionEntry(d));
  if (cleanAmt <= 0) {
    if (existingIdx >= 0 && rec.deductions[existingIdx].isAutoTds) {
      rec.deductions.splice(existingIdx, 1);
    }
    return false;
  }
  const reasonText = `TDS @ ${rate}% on ${baseMode === 'gross' ? 'Total Bill' : 'Taxable Value'} (₹${Math.round(basis || 0).toLocaleString('en-IN')})`;
  const payload = {
    id: existingIdx >= 0 ? rec.deductions[existingIdx].id : `tds-${Date.now()}`,
    category: 'TDS Deduction',
    amount: cleanAmt,
    tdsRate: Number(rate) || 0,
    tdsBase: baseMode === 'gross' ? 'gross' : 'taxable',
    isAutoTds: true,
    reason: reasonText,
    date: dateStr || getTodayDate().toLocaleDateString('en-CA'),
    addedBy: currentUser.name
  };
  if (existingIdx >= 0) rec.deductions[existingIdx] = payload;
  else rec.deductions.push(payload);
  return true;
}

// Per-Invoice Inline TDS Controls (Directly inside Client Payment Received & Deduction Ledger)
function toggleInvoiceRowTds(targetId, checked) {
  const meta = getSitePaymentTargetMeta(targetId);
  if (!meta) return;
  const rec = getSitePaymentRecord(targetId, true, { siteId: meta.siteId, month: meta.month });
  const rateEl = document.getElementById(`sp-row-tds-rate-${targetId}`);
  const baseEl = document.getElementById(`sp-row-tds-base-${targetId}`);
  const siteCfg = getSiteTdsConfig(meta.site);
  const rate = rateEl ? Math.max(0, Math.min(30, Number(rateEl.value) || 0)) : (rec.tdsRatePref !== undefined ? Number(rec.tdsRatePref) : siteCfg.rate);
  const base = baseEl ? (baseEl.value === 'gross' ? 'gross' : 'taxable') : (rec.tdsBasePref || (meta.st.isGstInvoice ? 'taxable' : 'gross'));
  rec.tdsRatePref = rate;
  rec.tdsBasePref = base;

  if (!checked) {
    rec.deductions = (rec.deductions || []).filter(d => !isTdsDeductionEntry(d));
    recordPortalChange('Site Payments', `Removed TDS Cut on ${meta.billLabel} (${meta.site?.name || 'Site'})`);
    saveState();
    renderSidebar();
    renderMain();
    showToast(`TDS Cut removed from ${meta.billLabel}.`, 'info');
    return;
  }

  const calc = computeTdsAmountForTarget(meta, rate, base, meta.st.billed);
  const todayStr = getTodayDate().toLocaleDateString('en-CA');
  upsertAutoTdsDeduction(rec, calc.tdsAmt, rate, calc.basis, base, todayStr);
  recordPortalChange('Site Payments', `Applied ${rate}% TDS Cut (-₹${calc.tdsAmt.toLocaleString('en-IN')}) on ${meta.billLabel} (${meta.site?.name || 'Site'})`);
  saveState();
  renderSidebar();
  renderMain();
  showToast(`TDS Cut (${rate}% = -₹${calc.tdsAmt.toLocaleString('en-IN')}) applied on ${meta.billLabel}!`, 'success');
}

function updateInvoiceRowTdsRate(targetId, rawRate) {
  const meta = getSitePaymentTargetMeta(targetId);
  if (!meta) return;
  const rate = Math.max(0, Math.min(30, Number(rawRate) || 0));
  const rec = getSitePaymentRecord(targetId, true, { siteId: meta.siteId, month: meta.month });
  const baseEl = document.getElementById(`sp-row-tds-base-${targetId}`);
  const base = baseEl ? (baseEl.value === 'gross' ? 'gross' : 'taxable') : (rec.tdsBasePref || (meta.st.isGstInvoice ? 'taxable' : 'gross'));
  rec.tdsRatePref = rate;
  rec.tdsBasePref = base;

  const existingTds = (rec.deductions || []).find(isTdsDeductionEntry);
  if (existingTds) {
    const calc = computeTdsAmountForTarget(meta, rate, base, meta.st.billed);
    upsertAutoTdsDeduction(rec, calc.tdsAmt, rate, calc.basis, base, existingTds.date || getTodayDate().toLocaleDateString('en-CA'));
    recordPortalChange('Site Payments', `Updated TDS Cut to ${rate}% (-₹${calc.tdsAmt.toLocaleString('en-IN')}) on ${meta.billLabel}`);
    saveState();
    renderSidebar();
    renderMain();
    showToast(`TDS updated to ${rate}% (-₹${calc.tdsAmt.toLocaleString('en-IN')}) on ${meta.billLabel}!`, 'success');
  } else {
    saveState();
    renderMain();
  }
}

function updateInvoiceRowTdsBase(targetId, baseVal) {
  const meta = getSitePaymentTargetMeta(targetId);
  if (!meta) return;
  const base = baseVal === 'gross' ? 'gross' : 'taxable';
  const rec = getSitePaymentRecord(targetId, true, { siteId: meta.siteId, month: meta.month });
  const rateEl = document.getElementById(`sp-row-tds-rate-${targetId}`);
  const siteCfg = getSiteTdsConfig(meta.site);
  const rate = rateEl ? Math.max(0, Math.min(30, Number(rateEl.value) || 0)) : (rec.tdsRatePref !== undefined ? Number(rec.tdsRatePref) : siteCfg.rate);
  rec.tdsRatePref = rate;
  rec.tdsBasePref = base;

  const existingTds = (rec.deductions || []).find(isTdsDeductionEntry);
  if (existingTds) {
    const calc = computeTdsAmountForTarget(meta, rate, base, meta.st.billed);
    upsertAutoTdsDeduction(rec, calc.tdsAmt, rate, calc.basis, base, existingTds.date || getTodayDate().toLocaleDateString('en-CA'));
    recordPortalChange('Site Payments', `Updated TDS base (${base}) = -₹${calc.tdsAmt.toLocaleString('en-IN')} on ${meta.billLabel}`);
    saveState();
    renderSidebar();
    renderMain();
    showToast(`TDS recalculated on ${base === 'gross' ? 'Gross Total' : 'Taxable Value'}: -₹${calc.tdsAmt.toLocaleString('en-IN')}`, 'info');
  } else {
    saveState();
    renderMain();
  }
}

function updateInvoiceRowTdsExactAmt(targetId, rawAmt) {
  const meta = getSitePaymentTargetMeta(targetId);
  if (!meta) return;
  const amt = Math.max(0, Math.round(Number(rawAmt) || 0));
  const rec = getSitePaymentRecord(targetId, true, { siteId: meta.siteId, month: meta.month });
  const existingTds = (rec.deductions || []).find(isTdsDeductionEntry);
  if (!existingTds) return;
  if (amt <= 0) {
    rec.deductions = (rec.deductions || []).filter(d => !isTdsDeductionEntry(d));
    saveState();
    renderSidebar();
    renderMain();
    showToast(`TDS Cut cleared on ${meta.billLabel}.`, 'info');
    return;
  }
  const rate = existingTds.tdsRate !== undefined ? Number(existingTds.tdsRate) : (rec.tdsRatePref ?? 2);
  const base = existingTds.tdsBase || rec.tdsBasePref || 'taxable';
  const calc = computeTdsAmountForTarget(meta, rate, base, meta.st.billed);
  upsertAutoTdsDeduction(rec, amt, rate, calc.basis, base, existingTds.date || getTodayDate().toLocaleDateString('en-CA'));
  recordPortalChange('Site Payments', `Adjusted TDS Cut to -₹${amt.toLocaleString('en-IN')} on ${meta.billLabel}`);
  saveState();
  renderSidebar();
  renderMain();
  showToast(`TDS Cut set to -₹${amt.toLocaleString('en-IN')} on ${meta.billLabel}!`, 'success');
}

function getDirectSitePaymentStats(rec) {
  const billed = Math.max(0, Math.round(Number(rec?.expectedAmount) || 0));
  const deds = rec?.deductions || [];
  const tdsDeductions = deds.filter(isTdsDeductionEntry).reduce((s, d) => s + (Number(d.amount) || 0), 0);
  const otherDeductions = deds.filter(d => !isTdsDeductionEntry(d)).reduce((s, d) => s + (Number(d.amount) || 0), 0);
  const totalDeductions = tdsDeductions + otherDeductions;
  const totalPaid = (rec?.payments || []).reduce((s, pay) => s + (Number(pay.amount) || 0), 0);
  const netCollectible = billed > 0 ? Math.max(0, billed - totalDeductions) : Math.max(0, totalPaid);
  const balance = billed > 0 ? Math.max(0, netCollectible - totalPaid) : 0;
  let status = 'Unpaid';
  if (totalPaid <= 0) {
    status = 'Unpaid';
  } else if (rec?.manualPayStatus === 'Full Paid') {
    status = 'Full Paid';
  } else if (rec?.manualPayStatus === 'Partial') {
    status = 'Partial';
  } else if (billed > 0) {
    status = totalPaid >= netCollectible ? 'Full Paid' : 'Partial';
  } else {
    status = 'Full Paid';
  }
  return {
    billed, taxableAmt: billed, isGstInvoice: false,
    tdsDeductions, otherDeductions, totalDeductions,
    netCollectible, totalPaid, balance, status, rec,
    hasTdsEntry: tdsDeductions > 0
  };
}

function getInvoicePaymentStats(inv) {
  const t = inv.totals || calcInvoiceNumbers(inv);
  const billed = Math.round(Number(t.grandTotal) || 0);
  const taxableAmt = Math.round(Number(t.taxableTotal || t.grandTotal) || 0);
  const isGstInvoice = Boolean(inv.gstApplied);
  const rec = getSitePaymentRecord(inv.id, false);
  const deds = rec.deductions || [];
  const tdsDeductions = deds.filter(isTdsDeductionEntry).reduce((s, d) => s + (Number(d.amount) || 0), 0);
  const otherDeductions = deds.filter(d => !isTdsDeductionEntry(d)).reduce((s, d) => s + (Number(d.amount) || 0), 0);
  const totalDeductions = tdsDeductions + otherDeductions;
  const netCollectible = Math.max(0, billed - totalDeductions);
  const totalPaid = (rec.payments || []).reduce((s, pay) => s + (Number(pay.amount) || 0), 0);
  const balance = Math.max(0, netCollectible - totalPaid);
  let status = 'Unpaid';
  if (netCollectible === 0 || (totalPaid >= netCollectible && netCollectible > 0)) status = 'Full Paid';
  else if (totalPaid > 0) status = 'Partial';
  return {
    billed, taxableAmt, isGstInvoice,
    tdsDeductions, otherDeductions, totalDeductions,
    netCollectible, totalPaid, balance, status, rec,
    hasTdsEntry: tdsDeductions > 0
  };
}

// Unified metadata resolver for BOTH Invoice-linked & Direct Site+Month payments
function getSitePaymentTargetMeta(targetId) {
  if (isDirectSitePaymentId(targetId)) {
    const parsed = parseDirectSitePaymentId(targetId);
    const rec = getSitePaymentRecord(targetId, false);
    const siteId = rec.siteId || parsed.siteId;
    const month = rec.month || parsed.month;
    const site = state.sites.find(s => s.id === siteId);
    const st = getDirectSitePaymentStats(rec);
    return {
      isDirect: true,
      targetId,
      inv: null,
      rec,
      siteId,
      month,
      site,
      billLabel: 'Direct Client Receipt',
      st
    };
  }
  const inv = (state.invoices || []).find(i => i.id === targetId);
  if (!inv) return null;
  const site = state.sites.find(s => s.id === inv.siteId);
  const st = getInvoicePaymentStats(inv);
  return {
    isDirect: false,
    targetId,
    inv,
    rec: st.rec,
    siteId: inv.siteId,
    month: inv.month,
    site,
    billLabel: inv.billNo,
    st
  };
}

// =========================================================================
// QUICK CLIENT PAYMENT MODAL (Works for ANY Site + ANY Month — Invoice OR Direct + Auto TDS Cut!)
// =========================================================================
let spQuickSiteId = '';
let spQuickMonth = '';
let spQuickAction = 'partial'; // 'partial' | 'full' | 'edit'

function buildPaymentTdsBoxHtml(meta, isQuickModal = false, editPay = null) {
  const site = meta?.site;
  const tdsCfg = getSiteTdsConfig(site);
  const existingTds = (meta?.rec?.deductions || []).find(isTdsDeductionEntry) || null;
  const checked = existingTds ? true : Boolean(tdsCfg.enabled);
  const rate = existingTds && existingTds.tdsRate !== undefined ? Number(existingTds.tdsRate) : tdsCfg.rate;
  const base = existingTds && existingTds.tdsBase ? existingTds.tdsBase : tdsCfg.base;
  const isGst = meta ? (meta.st.isGstInvoice || isSiteGstCompany(site)) : false;
  const calc = computeTdsAmountForTarget(meta, rate, base, meta?.st?.billed || 0);
  const initTdsAmt = existingTds ? Math.round(Number(existingTds.amount) || 0) : (checked ? calc.tdsAmt : 0);

  return `
    <div class="p-3 rounded-xl bg-blue-50/80 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/35 space-y-2">
      <div class="flex items-center justify-between gap-2">
        <label class="flex items-center gap-2 cursor-pointer">
          <input id="sp-tds-apply" type="checkbox" ${checked ? 'checked' : ''} onchange="recalcPaymentModalTds(${isQuickModal ? 'true' : 'false'}, true)" class="w-4 h-4 accent-blue-600" />
          <span class="text-[11px] font-extrabold uppercase text-blue-900 dark:text-blue-300">Cut TDS Deduction on Receipt</span>
          ${isGst ? '<span class="px-1.5 py-0.5 rounded bg-blue-600 text-white text-[9px] font-extrabold">GST CO.</span>' : ''}
        </label>
        <span id="sp-tds-live-tag" class="font-mono text-[11px] font-extrabold text-crimson-600 dark:text-red-400">${checked ? '-₹' + initTdsAmt.toLocaleString('en-IN') : '₹0'}</span>
      </div>

      <div id="sp-tds-fields-wrap" class="${checked ? '' : 'hidden'} space-y-2 pt-1.5 border-t border-blue-200 dark:border-blue-500/25">
        <div class="grid grid-cols-3 gap-2">
          <div>
            <label class="block text-[9.5px] font-bold uppercase text-slate-500 mb-0.5">TDS % (Editable)</label>
            <input id="sp-tds-rate" type="number" min="0" max="30" step="0.1" value="${rate}" oninput="recalcPaymentModalTds(${isQuickModal ? 'true' : 'false'}, true)" class="w-full px-2 py-1.5 rounded-lg bg-white dark:bg-obsidian-950 border border-blue-300 dark:border-slate-700 text-xs font-mono font-extrabold" />
          </div>
          <div>
            <label class="block text-[9.5px] font-bold uppercase text-slate-500 mb-0.5">Calculate On</label>
            <select id="sp-tds-base" onchange="recalcPaymentModalTds(${isQuickModal ? 'true' : 'false'}, true)" class="w-full px-2 py-1.5 rounded-lg bg-white dark:bg-obsidian-950 border border-blue-300 dark:border-slate-700 text-[11px] font-bold">
              <option value="taxable" ${base === 'taxable' ? 'selected' : ''}>Taxable (Excl. GST)</option>
              <option value="gross" ${base === 'gross' ? 'selected' : ''}>Total Bill (Gross)</option>
            </select>
          </div>
          <div>
            <label class="block text-[9.5px] font-bold uppercase text-crimson-600 dark:text-red-400 mb-0.5">TDS Cut (₹)</label>
            <input id="sp-tds-amount" type="number" min="0" step="1" value="${initTdsAmt}" oninput="recalcPaymentModalTds(${isQuickModal ? 'true' : 'false'}, false)" class="w-full px-2 py-1.5 rounded-lg bg-white dark:bg-obsidian-950 border border-crimson-400 text-xs font-mono font-extrabold text-crimson-700 dark:text-red-300" />
          </div>
        </div>
        <div id="sp-tds-breakdown-hint" class="text-[10.5px] text-blue-900 dark:text-blue-200 leading-snug"></div>
        <label class="inline-flex items-center gap-1.5 text-[10px] font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
          <input id="sp-tds-save-site-default" type="checkbox" ${tdsCfg.enabled ? 'checked' : ''} class="accent-blue-600" />
          <span>Remember this TDS % as default for <strong>${escapeHtml(site?.name || 'this company')}</strong></span>
        </label>
      </div>
    </div>`;
}

let spActiveModalTargetId = '';
let spActiveModalEditPayId = '';

function recalcPaymentModalTds(isQuickModal = false, recalcAmountFromPct = true) {
  const targetId = isQuickModal
    ? (document.getElementById('sp-quick-target')?.value || spActiveModalTargetId)
    : spActiveModalTargetId;
  const meta = getSitePaymentTargetMeta(targetId);
  const cb = document.getElementById('sp-tds-apply');
  const wrap = document.getElementById('sp-tds-fields-wrap');
  const rateEl = document.getElementById('sp-tds-rate');
  const baseEl = document.getElementById('sp-tds-base');
  const amtEl = document.getElementById('sp-tds-amount');
  const tagEl = document.getElementById('sp-tds-live-tag');
  const hintEl = document.getElementById('sp-tds-breakdown-hint');
  if (!cb) return;

  const enabled = cb.checked;
  if (wrap) wrap.classList.toggle('hidden', !enabled);
  const rate = Math.max(0, Math.min(30, Number(rateEl?.value) || 0));
  const base = baseEl?.value === 'gross' ? 'gross' : 'taxable';

  let fallbackGross = 0;
  if (meta?.isDirect) {
    const expEl = document.getElementById(isQuickModal ? 'sp-quick-expected-amt' : 'sp-direct-expected');
    const payEl = document.getElementById('sp-pay-amount');
    fallbackGross = Number(expEl?.value) || Number(meta?.st?.billed) || Number(payEl?.value) || 0;
  }

  const calc = computeTdsAmountForTarget(meta, rate, base, fallbackGross);
  let tdsAmt = 0;
  if (enabled) {
    if (recalcAmountFromPct && amtEl) {
      tdsAmt = calc.tdsAmt;
      amtEl.value = String(tdsAmt);
    } else {
      tdsAmt = Math.max(0, Math.round(Number(amtEl?.value) || 0));
    }
  } else {
    tdsAmt = 0;
  }

  if (tagEl) tagEl.textContent = enabled ? `-₹${tdsAmt.toLocaleString('en-IN')}` : '₹0';

  if (meta && !meta.isDirect) {
    const otherDeds = meta.st.otherDeductions || 0;
    const netAfterTds = Math.max(0, meta.st.billed - otherDeds - tdsAmt);
    const editPayObj = spActiveModalEditPayId ? (meta.rec.payments || []).find(p => p.id === spActiveModalEditPayId) : null;
    const alreadyPaid = editPayObj ? Math.max(0, meta.st.totalPaid - (Number(editPayObj.amount) || 0)) : meta.st.totalPaid;
    const dueAfterTds = Math.max(0, netAfterTds - alreadyPaid);

    if (hintEl) {
      hintEl.innerHTML = `Basis (${base === 'gross' ? 'Total Bill' : 'Taxable Excl. GST'}): <strong>₹${calc.basis.toLocaleString('en-IN')}</strong> &times; ${rate}% = <strong class="text-crimson-700 dark:text-red-300">-₹${tdsAmt.toLocaleString('en-IN')}</strong> &bull; Net Due After TDS: <strong class="text-emerald-700 dark:text-emerald-300">₹${dueAfterTds.toLocaleString('en-IN')}</strong>`;
    }
    const fillBtn = document.getElementById('sp-fill-full-due-btn');
    if (fillBtn) {
      fillBtn.textContent = `Fill Full Due After TDS (₹${dueAfterTds.toLocaleString('en-IN')})`;
      fillBtn.onclick = () => {
        setSitePayQuickAmount(dueAfterTds);
        if (isQuickModal) setQuickPayType('Full Paid', false);
      };
    }
    const payType = isQuickModal ? (document.getElementById('sp-quick-paytype')?.value || 'Partial') : '';
    if (recalcAmountFromPct && ((!isQuickModal && !spActiveModalEditPayId) || (isQuickModal && payType === 'Full Paid'))) {
      const payInp = document.getElementById('sp-pay-amount');
      if (payInp && dueAfterTds > 0) payInp.value = String(dueAfterTds);
    }
  } else if (hintEl) {
    const netDir = Math.max(0, fallbackGross - tdsAmt);
    hintEl.innerHTML = fallbackGross > 0
      ? `TDS on ₹${fallbackGross.toLocaleString('en-IN')} @ ${rate}% = <strong class="text-crimson-700 dark:text-red-300">-₹${tdsAmt.toLocaleString('en-IN')}</strong> &bull; Net Bank Receipt: <strong class="text-emerald-700 dark:text-emerald-300">₹${netDir.toLocaleString('en-IN')}</strong>`
      : `Enter Expected Bill Amount or Received ₹ to auto-calculate ${rate}% TDS.`;
  }
}

let spQuickMode = 'multi';      // 'multi' (Lump-Sum Multi-Month Auto/Manual) | 'single' (Single Month / Direct Receipt)
let spMultiStrategy = 'auto';   // 'auto' (Oldest Pending First) | 'manual' (User Picks Months & Amounts)
let spMultiTotalInput = '';
let spMultiApplyTds = false;
let spMultiTdsRate = 2;
let spMultiTdsBase = 'taxable';
let spMultiAllocMap = {};       // targetId -> { selected: bool, amount: number }

function getSitePendingBillsChronological(siteId) {
  ensureStateCollections(state);
  const invs = (state.invoices || []).filter(i => i.siteId === siteId);
  const invIdSet = new Set(invs.map(i => i.id));
  const list = [];

  invs.forEach(inv => {
    const st = getInvoicePaymentStats(inv);
    if (st.balance > 0) {
      list.push({
        isDirect: false,
        targetId: inv.id,
        billNo: inv.billNo,
        month: inv.month || '',
        date: inv.date || '',
        gstApplied: Boolean(inv.gstApplied),
        inv,
        st
      });
    }
  });

  (state.sitePayments || []).forEach(rec => {
    if (!(rec.isDirect || String(rec.invoiceId || '').startsWith('direct-'))) return;
    if (invIdSet.has(rec.invoiceId)) return;
    if (rec.siteId !== siteId) return;
    const st = getDirectSitePaymentStats(rec);
    if (st.balance > 0) {
      list.push({
        isDirect: true,
        targetId: rec.invoiceId,
        billNo: 'Direct Receipt',
        month: rec.month || '',
        date: (rec.payments && rec.payments[rec.payments.length - 1]?.date) || '',
        gstApplied: false,
        inv: null,
        st
      });
    }
  });

  // Strict chronological oldest-first so oldest unpaid month clears first!
  list.sort((a, b) => {
    const mc = (a.month || '').localeCompare(b.month || '');
    if (mc !== 0) return mc;
    return String(a.billNo || '').localeCompare(String(b.billNo || ''));
  });
  return list;
}

function getMultiBillEffectiveDue(item) {
  let extraTds = 0;
  let tdsBasis = 0;
  if (spMultiApplyTds && !item.st.hasTdsEntry && !item.isDirect && item.inv) {
    const meta = getSitePaymentTargetMeta(item.targetId);
    const calc = computeTdsAmountForTarget(meta, spMultiTdsRate, spMultiTdsBase, item.st.billed);
    extraTds = calc.tdsAmt;
    tdsBasis = calc.basis;
  }
  const effectiveDue = Math.max(0, item.st.balance - extraTds);
  return { extraTds, tdsBasis, effectiveDue };
}

function initMultiMonthStateForSite(siteId) {
  const site = (state.sites || []).find(s => s.id === siteId);
  const tdsCfg = getSiteTdsConfig(site);
  spMultiApplyTds = Boolean(tdsCfg.enabled);
  spMultiTdsRate = tdsCfg.rate;
  spMultiTdsBase = tdsCfg.base;
  spMultiTotalInput = '';
  spMultiStrategy = 'auto';
  spMultiAllocMap = {};
  const pending = getSitePendingBillsChronological(siteId);
  pending.forEach(item => {
    spMultiAllocMap[item.targetId] = { selected: true, amount: 0 };
  });
}

function openQuickClientPaymentModal(prefillSiteId = '', prefillMonth = '', action = 'partial') {
  ensureStateCollections(state);
  const sites = getAccessibleSites();
  if (!sites.length) {
    showToast('Please add at least one Client Site first.', 'error');
    return;
  }
  spQuickSiteId = (prefillSiteId && prefillSiteId !== 'ALL' && sites.some(s => s.id === prefillSiteId))
    ? prefillSiteId
    : (spFilterSite !== 'ALL' && sites.some(s => s.id === spFilterSite) ? spFilterSite : sites[0].id);
  spQuickMonth = (prefillMonth && prefillMonth !== 'ALL' && /^\d{4}-\d{2}$/.test(prefillMonth))
    ? prefillMonth
    : (spFilterMonth !== 'ALL' && /^\d{4}-\d{2}$/.test(spFilterMonth) ? spFilterMonth : ymString(getTodayDate()));
  spQuickAction = action || 'partial';

  initMultiMonthStateForSite(spQuickSiteId);
  const pendingCount = getSitePendingBillsChronological(spQuickSiteId).length;
  if (action === 'multi') {
    spQuickMode = 'multi';
  } else if (action === 'edit') {
    spQuickMode = 'single';
  } else {
    spQuickMode = pendingCount >= 2 ? 'multi' : 'single';
  }

  renderQuickClientPaymentModal();
  openModal('modal-site-payment');
}

function switchQuickPaymentMode(mode) {
  spQuickMode = mode === 'multi' ? 'multi' : 'single';
  if (spQuickMode === 'multi') {
    const pending = getSitePendingBillsChronological(spQuickSiteId);
    pending.forEach(item => {
      if (!spMultiAllocMap[item.targetId]) spMultiAllocMap[item.targetId] = { selected: true, amount: 0 };
    });
  }
  renderQuickClientPaymentModal();
}

function setMultiMonthStrategy(strat) {
  spMultiStrategy = strat === 'manual' ? 'manual' : 'auto';
  if (spMultiStrategy === 'auto') {
    recomputeMultiMonthAutoSplit(false);
  }
  renderQuickClientPaymentModal();
}

function recomputeMultiMonthAutoSplit(updateDom = true) {
  const pending = getSitePendingBillsChronological(spQuickSiteId);
  let remaining = Math.max(0, Math.round(Number(spMultiTotalInput) || 0));

  pending.forEach(item => {
    if (!spMultiAllocMap[item.targetId]) spMultiAllocMap[item.targetId] = { selected: true, amount: 0 };
    const { effectiveDue } = getMultiBillEffectiveDue(item);
    if (spMultiStrategy === 'auto') {
      const alloc = Math.min(effectiveDue, remaining);
      spMultiAllocMap[item.targetId].selected = alloc > 0 || remaining > 0;
      spMultiAllocMap[item.targetId].amount = alloc;
      remaining -= alloc;
    } else {
      if (!spMultiAllocMap[item.targetId].selected) {
        spMultiAllocMap[item.targetId].amount = 0;
      }
    }
  });
  if (updateDom) updateMultiMonthLiveUI();
}

function onMultiTotalAmountInput(rawVal) {
  spMultiTotalInput = rawVal;
  if (spMultiStrategy === 'auto') {
    recomputeMultiMonthAutoSplit(true);
  } else {
    updateMultiMonthLiveUI();
  }
}

function autoSplitManualSelectedBills() {
  const pending = getSitePendingBillsChronological(spQuickSiteId);
  let remaining = Math.max(0, Math.round(Number(spMultiTotalInput) || 0));
  if (remaining <= 0) {
    showToast('Enter Total Amount Received (₹) first.', 'info');
    return;
  }
  pending.forEach(item => {
    const entry = spMultiAllocMap[item.targetId] || { selected: false, amount: 0 };
    spMultiAllocMap[item.targetId] = entry;
    if (!entry.selected) {
      entry.amount = 0;
      return;
    }
    const { effectiveDue } = getMultiBillEffectiveDue(item);
    const alloc = Math.min(effectiveDue, remaining);
    entry.amount = alloc;
    remaining -= alloc;
  });
  updateMultiMonthLiveUI();
}

function toggleMultiBillSelected(targetId, checked) {
  if (!spMultiAllocMap[targetId]) spMultiAllocMap[targetId] = { selected: Boolean(checked), amount: 0 };
  spMultiAllocMap[targetId].selected = Boolean(checked);
  if (!checked) {
    spMultiAllocMap[targetId].amount = 0;
  } else {
    const pending = getSitePendingBillsChronological(spQuickSiteId);
    const item = pending.find(x => x.targetId === targetId);
    if (item) {
      const totalAmt = Math.max(0, Math.round(Number(spMultiTotalInput) || 0));
      const alreadyAllocated = pending.reduce((s, x) => x.targetId === targetId ? s : s + (Number(spMultiAllocMap[x.targetId]?.amount) || 0), 0);
      const { effectiveDue } = getMultiBillEffectiveDue(item);
      const avail = totalAmt > 0 ? Math.max(0, totalAmt - alreadyAllocated) : effectiveDue;
      spMultiAllocMap[targetId].amount = Math.min(effectiveDue, avail);
    }
  }
  updateMultiMonthLiveUI();
}

function updateMultiBillManualAmount(targetId, rawVal) {
  const num = Math.max(0, Math.round(Number(rawVal) || 0));
  if (!spMultiAllocMap[targetId]) spMultiAllocMap[targetId] = { selected: num > 0, amount: num };
  spMultiAllocMap[targetId].amount = num;
  spMultiAllocMap[targetId].selected = num > 0;
  const totEl = document.getElementById('sp-multi-total-amt');
  const pending = getSitePendingBillsChronological(spQuickSiteId);
  const sumManual = pending.reduce((s, x) => s + (Number(spMultiAllocMap[x.targetId]?.amount) || 0), 0);
  if (totEl && (!spMultiTotalInput || Number(spMultiTotalInput) < sumManual)) {
    spMultiTotalInput = String(sumManual);
    totEl.value = spMultiTotalInput;
  }
  updateMultiMonthLiveUI();
}

function fillSingleMultiBillFull(targetId) {
  const pending = getSitePendingBillsChronological(spQuickSiteId);
  const item = pending.find(x => x.targetId === targetId);
  if (!item) return;
  const { effectiveDue } = getMultiBillEffectiveDue(item);
  spMultiStrategy = 'manual';
  spMultiAllocMap[targetId] = { selected: true, amount: effectiveDue };
  const sumManual = pending.reduce((s, x) => s + (Number(spMultiAllocMap[x.targetId]?.amount) || 0), 0);
  if (!spMultiTotalInput || Number(spMultiTotalInput) < sumManual) {
    spMultiTotalInput = String(sumManual);
  }
  renderQuickClientPaymentModal();
}

function fillAllMultiBillsFullDue() {
  const pending = getSitePendingBillsChronological(spQuickSiteId);
  const grandDue = pending.reduce((s, x) => s + getMultiBillEffectiveDue(x).effectiveDue, 0);
  spMultiTotalInput = String(grandDue);
  const totEl = document.getElementById('sp-multi-total-amt');
  if (totEl) totEl.value = spMultiTotalInput;
  spMultiStrategy = 'auto';
  recomputeMultiMonthAutoSplit(false);
  renderQuickClientPaymentModal();
}

function updateMultiMonthLiveUI() {
  const pending = getSitePendingBillsChronological(spQuickSiteId);
  const totalReceived = Math.max(0, Math.round(Number(spMultiTotalInput) || 0));
  let totalAllocated = 0;
  let totalDuesLeftAfter = 0;
  let billsTouched = 0;

  pending.forEach(item => {
    const entry = spMultiAllocMap[item.targetId] || { selected: false, amount: 0 };
    const { extraTds, effectiveDue } = getMultiBillEffectiveDue(item);
    const alloc = entry.selected ? Math.max(0, Math.round(Number(entry.amount) || 0)) : 0;
    const duesLeft = Math.max(0, effectiveDue - alloc);
    totalAllocated += alloc;
    totalDuesLeftAfter += duesLeft;
    if (alloc > 0) billsTouched++;

    const cb = document.getElementById(`sp-m-cb-${item.targetId}`);
    if (cb) cb.checked = Boolean(entry.selected);
    const inp = document.getElementById(`sp-m-amt-${item.targetId}`);
    if (inp && document.activeElement !== inp) inp.value = alloc > 0 ? String(alloc) : '0';
    const dueEl = document.getElementById(`sp-m-left-${item.targetId}`);
    if (dueEl) {
      if (alloc > 0 && duesLeft === 0) {
        dueEl.innerHTML = '<span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300 text-[10px] font-extrabold">Full Paid ✓</span>';
      } else if (alloc > 0 && duesLeft > 0) {
        dueEl.innerHTML = `<span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 dark:bg-gold-400/20 dark:text-gold-400 text-[10px] font-extrabold">Dues Left: ₹${duesLeft.toLocaleString('en-IN')}</span>`;
      } else {
        dueEl.innerHTML = `<span class="font-mono text-[10.5px] font-bold text-crimson-600 dark:text-red-400">Due ₹${effectiveDue.toLocaleString('en-IN')}</span>`;
      }
    }
    const tdsEl = document.getElementById(`sp-m-tds-${item.targetId}`);
    if (tdsEl) {
      tdsEl.textContent = extraTds > 0 ? `Auto TDS: -₹${extraTds.toLocaleString('en-IN')}` : (item.st.hasTdsEntry ? `TDS Done: -₹${item.st.tdsDeductions.toLocaleString('en-IN')}` : '');
    }
  });

  const diff = totalReceived - totalAllocated;
  const bar = document.getElementById('sp-multi-summary-bar');
  if (bar) {
    bar.innerHTML = `
      <div><span class="text-[9.5px] uppercase text-slate-500 font-bold block">Total Received</span><strong class="font-mono text-sm text-emerald-700 dark:text-emerald-400">₹${totalReceived.toLocaleString('en-IN')}</strong></div>
      <div><span class="text-[9.5px] uppercase text-slate-500 font-bold block">Adjusted (${billsTouched} Mo.)</span><strong class="font-mono text-sm text-blue-700 dark:text-blue-400">₹${totalAllocated.toLocaleString('en-IN')}</strong></div>
      <div><span class="text-[9.5px] uppercase text-slate-500 font-bold block">${diff < 0 ? 'Over-Allocated' : 'Unadjusted Cash'}</span><strong class="font-mono text-sm ${diff === 0 ? 'text-emerald-600 dark:text-emerald-400' : (diff < 0 ? 'text-crimson-600 dark:text-red-400' : 'text-amber-600 dark:text-gold-400')}">₹${Math.abs(diff).toLocaleString('en-IN')}</strong></div>
      <div><span class="text-[9.5px] uppercase text-slate-500 font-bold block">Total Dues Left</span><strong class="font-mono text-sm ${totalDuesLeftAfter > 0 ? 'text-amber-600 dark:text-gold-400' : 'text-emerald-600 dark:text-emerald-400'}">₹${totalDuesLeftAfter.toLocaleString('en-IN')}</strong></div>`;
  }

  const excessBox = document.getElementById('sp-multi-excess-box');
  if (excessBox) {
    if (diff > 0) {
      excessBox.classList.remove('hidden');
      const amtLbl = document.getElementById('sp-multi-excess-amt-lbl');
      if (amtLbl) amtLbl.textContent = `₹${diff.toLocaleString('en-IN')}`;
    } else {
      excessBox.classList.add('hidden');
    }
  }
}

function submitMultiMonthClientPayment(e) {
  e.preventDefault();
  const site = (state.sites || []).find(s => s.id === spQuickSiteId);
  if (!site) return;

  const pending = getSitePendingBillsChronological(site.id);
  const totalReceived = Math.max(0, Math.round(Number(document.getElementById('sp-multi-total-amt')?.value) || 0));
  if (totalReceived <= 0) {
    showToast('Enter Total Payment Received (₹ greater than 0).', 'error');
    return;
  }

  const payDate = document.getElementById('sp-multi-date')?.value || getTodayDate().toLocaleDateString('en-CA');
  const payMode = document.getElementById('sp-multi-mode')?.value || 'NEFT / RTGS';
  const payRef = (document.getElementById('sp-multi-ref')?.value || '').trim();
  const payNotes = (document.getElementById('sp-multi-notes')?.value || '').trim();

  const plan = [];
  let sumAllocated = 0;
  pending.forEach(item => {
    const entry = spMultiAllocMap[item.targetId];
    const amt = (entry && entry.selected) ? Math.max(0, Math.round(Number(entry.amount) || 0)) : 0;
    if (amt > 0) {
      const { extraTds, tdsBasis, effectiveDue } = getMultiBillEffectiveDue(item);
      plan.push({ item, amt, extraTds, tdsBasis, duesLeft: Math.max(0, effectiveDue - amt) });
      sumAllocated += amt;
    }
  });

  if (sumAllocated > totalReceived) {
    showToast(`Allocated amount (₹${sumAllocated.toLocaleString('en-IN')}) exceeds Total Received (₹${totalReceived.toLocaleString('en-IN')}). Please adjust.`, 'error');
    return;
  }

  const excessAmt = Math.max(0, totalReceived - sumAllocated);
  const saveExcessAsDirect = excessAmt > 0 && Boolean(document.getElementById('sp-multi-save-excess')?.checked);
  const excessMonth = document.getElementById('sp-multi-excess-month')?.value || ymString(getTodayDate());

  if (plan.length === 0 && !saveExcessAsDirect) {
    showToast('Select at least one month to adjust payment into (or switch to Single Month / Direct Receipt).', 'error');
    return;
  }

  const batchTag = `Lump-sum ₹${totalReceived.toLocaleString('en-IN')}`;
  const summaryParts = [];
  const totalParts = plan.length + (saveExcessAsDirect ? 1 : 0);

  plan.forEach((p, idx) => {
    const rec = getSitePaymentRecord(p.item.targetId, true, { siteId: site.id, month: p.item.month });
    if (p.extraTds > 0) {
      upsertAutoTdsDeduction(rec, p.extraTds, spMultiTdsRate, p.tdsBasis, spMultiTdsBase, payDate);
    }
    const isCleared = p.duesLeft === 0;
    const partNote = totalParts > 1
      ? `${batchTag} (${idx + 1}/${totalParts} • ${isCleared ? 'Full Cleared' : 'Dues Left ₹' + p.duesLeft.toLocaleString('en-IN')})${payNotes ? ' — ' + payNotes : ''}`
      : (payNotes || (isCleared ? 'Full Payment Received' : 'Partial Payment Received'));
    rec.payments.push({
      id: `rcv-${Date.now()}-${idx}`,
      amount: p.amt,
      date: payDate,
      mode: payMode,
      refNo: payRef,
      notes: partNote,
      payType: isCleared ? 'Full Paid' : 'Partial',
      addedBy: currentUser.name
    });
    if (p.item.isDirect && isCleared) rec.manualPayStatus = 'Full Paid';
    summaryParts.push(`${formatMonthLabel(p.item.month)}: ₹${p.amt.toLocaleString('en-IN')}${isCleared ? ' ✓' : ' (Due ₹' + p.duesLeft.toLocaleString('en-IN') + ')'}`);
  });

  if (saveExcessAsDirect && excessAmt > 0) {
    const dirId = getDirectSitePaymentId(site.id, excessMonth);
    const rec = getSitePaymentRecord(dirId, true, { siteId: site.id, month: excessMonth });
    rec.isDirect = true;
    rec.siteId = site.id;
    rec.month = excessMonth;
    rec.manualPayStatus = 'Partial';
    rec.payments.push({
      id: `rcv-${Date.now()}-exc`,
      amount: excessAmt,
      date: payDate,
      mode: payMode,
      refNo: payRef,
      notes: `${batchTag} — Excess balance adjusted to ${formatMonthLabel(excessMonth)}${payNotes ? ' — ' + payNotes : ''}`,
      payType: 'Partial',
      addedBy: currentUser.name
    });
    summaryParts.push(`${formatMonthLabel(excessMonth)} (Excess): ₹${excessAmt.toLocaleString('en-IN')}`);
  }

  recordPortalChange('Site Payments', `Adjusted ₹${(sumAllocated + (saveExcessAsDirect ? excessAmt : 0)).toLocaleString('en-IN')} for ${site.name} (${summaryParts.join(', ')})`);
  saveState();
  closeModal('modal-site-payment');
  renderSidebar();
  renderMain();
  showToast(`Payment Adjusted for ${site.name}! ${summaryParts.join(' | ')}`, 'success');
}

function renderQuickClientPaymentModal() {
  const site = (state.sites || []).find(s => s.id === spQuickSiteId) || state.sites[0];
  const month = spQuickMonth || ymString(getTodayDate());
  const pendingBills = getSitePendingBillsChronological(site.id);
  const totalSitePendingDue = pendingBills.reduce((s, b) => s + b.st.balance, 0);

  const modeTabsHtml = `
    <div class="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-obsidian-950 border border-slate-200 dark:border-slate-800 text-[11px] font-extrabold">
      <button type="button" onclick="switchQuickPaymentMode('multi')" class="py-2 px-2.5 rounded-lg inline-flex items-center justify-center gap-1.5 transition ${spQuickMode === 'multi' ? 'bg-gradient-to-r from-amber-500 to-gold-400 text-obsidian-950 shadow' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}">
        <i data-lucide="layers" class="w-3.5 h-3.5"></i> Multi-Month Adjust (${pendingBills.length} Pending)
      </button>
      <button type="button" onclick="switchQuickPaymentMode('single')" class="py-2 px-2.5 rounded-lg inline-flex items-center justify-center gap-1.5 transition ${spQuickMode === 'single' ? 'bg-blue-600 text-white shadow' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}">
        <i data-lucide="file-text" class="w-3.5 h-3.5"></i> Single Month / Direct Pay
      </button>
    </div>`;

  // TAB 1: MULTI-MONTH LUMP-SUM ADJUSTMENT (AUTO OLDEST-FIRST OR MANUAL)
  if (spQuickMode === 'multi') {
    document.getElementById('sp-modal-title').textContent = 'Multi-Month Payment Adjustment';
    document.getElementById('sp-modal-sub').textContent = `${site?.name || 'Site'} • Auto-adjust oldest unpaid months OR choose months manually`;

    const grandEffectiveDue = pendingBills.reduce((s, b) => s + getMultiBillEffectiveDue(b).effectiveDue, 0);
    const billsTableHtml = pendingBills.length ? `
      <div class="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div class="px-3 py-2 bg-slate-100 dark:bg-obsidian-950 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div class="text-[10.5px] font-extrabold uppercase text-slate-700 dark:text-slate-200">
            Pending Months for ${escapeHtml(site.name)} (Oldest First)
          </div>
          ${spMultiStrategy === 'manual' ? `
            <button type="button" onclick="autoSplitManualSelectedBills()" class="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold">Auto-Split Across Selected</button>` : `
            <span class="text-[10px] font-bold text-emerald-700 dark:text-emerald-400">Auto-clearing oldest unpaid month first</span>`}
        </div>
        <div class="overflow-x-auto max-h-60 overflow-y-auto">
          <table class="w-full text-left border-collapse text-[11px]">
            <thead class="bg-slate-50 dark:bg-obsidian-900 text-[9.5px] uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800 sticky top-0">
              <tr>
                <th class="px-2.5 py-2 w-8 text-center">Pick</th>
                <th class="px-2.5 py-2">Month &amp; Bill No.</th>
                <th class="px-2.5 py-2 text-right">Current Due</th>
                <th class="px-2.5 py-2 text-right">Adjust This Pay (₹)</th>
                <th class="px-2.5 py-2 text-right">After Adjust</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              ${pendingBills.map(item => {
                const entry = spMultiAllocMap[item.targetId] || { selected: true, amount: 0 };
                const { extraTds, effectiveDue } = getMultiBillEffectiveDue(item);
                const isManual = spMultiStrategy === 'manual';
                return `
                  <tr class="hover:bg-slate-50/70 dark:hover:bg-obsidian-800/40">
                    <td class="px-2.5 py-2 text-center">
                      <input id="sp-m-cb-${item.targetId}" type="checkbox" ${entry.selected ? 'checked' : ''} ${!isManual ? 'disabled' : ''} onchange="toggleMultiBillSelected('${item.targetId}', this.checked)" class="w-4 h-4 accent-amber-500 ${isManual ? 'cursor-pointer' : 'opacity-60'}" />
                    </td>
                    <td class="px-2.5 py-2">
                      <div class="font-bold text-slate-900 dark:text-white">${formatMonthLabel(item.month)}</div>
                      <div class="text-[10px] font-mono text-slate-500">${escapeHtml(item.billNo)} &bull; Paid ₹${item.st.totalPaid.toLocaleString('en-IN')}/${item.st.netCollectible.toLocaleString('en-IN')}</div>
                      <div id="sp-m-tds-${item.targetId}" class="text-[9.5px] font-bold text-blue-700 dark:text-blue-300">${extraTds > 0 ? 'Auto TDS: -₹' + extraTds.toLocaleString('en-IN') : (item.st.hasTdsEntry ? 'TDS Done: -₹' + item.st.tdsDeductions.toLocaleString('en-IN') : '')}</div>
                    </td>
                    <td class="px-2.5 py-2 text-right font-mono font-bold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                      ₹${effectiveDue.toLocaleString('en-IN')}
                      ${isManual ? `<div><button type="button" onclick="fillSingleMultiBillFull('${item.targetId}')" class="text-[9.5px] font-sans font-bold text-emerald-700 dark:text-emerald-400 hover:underline">Fill Full</button></div>` : ''}
                    </td>
                    <td class="px-2.5 py-2 text-right">
                      <input id="sp-m-amt-${item.targetId}" type="number" min="0" max="${effectiveDue}" step="1" value="${entry.amount || 0}" ${!isManual ? 'readonly' : ''} oninput="updateMultiBillManualAmount('${item.targetId}', this.value)" class="w-24 px-2 py-1 rounded-lg border font-mono font-extrabold text-right text-xs ${isManual ? 'bg-amber-50/70 dark:bg-obsidian-950 border-amber-400 text-slate-900 dark:text-gold-400' : 'bg-slate-100 dark:bg-obsidian-950 border-slate-300 dark:border-slate-700 text-emerald-700 dark:text-emerald-400'}" />
                    </td>
                    <td id="sp-m-left-${item.targetId}" class="px-2.5 py-2 text-right whitespace-nowrap"></td>
                  </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>` : `
      <div class="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/35 text-center space-y-2">
        <div class="font-bold text-emerald-800 dark:text-emerald-300">No pending / unpaid bills found for ${escapeHtml(site.name)}!</div>
        <div class="text-[11px] text-slate-600 dark:text-slate-300">All bills are already Full Paid — or switch to <strong>Single Month / Direct Pay</strong> to record an advance receipt without an invoice.</div>
        <button type="button" onclick="switchQuickPaymentMode('single')" class="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold">Open Single Month / Direct Pay →</button>
      </div>`;

    document.getElementById('sp-modal-body').innerHTML = `
      ${modeTabsHtml}

      <form onsubmit="submitMultiMonthClientPayment(event)" class="space-y-3">
        <!-- 1. Select Site & Total Amount Received -->
        <div class="grid sm:grid-cols-2 gap-3 p-3 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-200 dark:border-slate-800">
          <div>
            <label class="block text-[10px] font-bold uppercase text-amber-700 dark:text-gold-400 mb-1">1. Client Site *</label>
            <select onchange="spQuickSiteId=this.value; initMultiMonthStateForSite(this.value); renderQuickClientPaymentModal();" class="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-obsidian-900 border border-amber-400 text-xs font-bold">
              ${getAccessibleSites().map(s => {
                const pDue = getSitePendingBillsChronological(s.id).reduce((sum, x) => sum + x.st.balance, 0);
                return `<option value="${s.id}" ${s.id === spQuickSiteId ? 'selected' : ''}>${escapeHtml(s.name)} ${pDue > 0 ? '(Due ₹' + pDue.toLocaleString('en-IN') + ')' : '(Clear)'}</option>`;
              }).join('')}
            </select>
            <div class="text-[10px] text-slate-500 mt-1">Total Pending Across ${pendingBills.length} Month(s): <strong class="font-mono text-amber-700 dark:text-gold-400">₹${totalSitePendingDue.toLocaleString('en-IN')}</strong></div>
          </div>
          <div>
            <label class="block text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400 mb-1">2. Total Money Received From Client (₹) *</label>
            <input id="sp-multi-total-amt" type="number" required min="1" step="1" value="${escapeHtml(spMultiTotalInput)}" oninput="onMultiTotalAmountInput(this.value)" placeholder="e.g., 160000" class="w-full px-3 py-2 rounded-xl bg-emerald-50/70 dark:bg-obsidian-900 border-2 border-emerald-400 text-sm font-mono font-extrabold" />
            ${grandEffectiveDue > 0 ? `<button type="button" onclick="fillAllMultiBillsFullDue()" class="mt-1 px-2 py-0.5 rounded bg-emerald-100 hover:bg-emerald-600 text-emerald-800 hover:text-white dark:bg-emerald-500/20 dark:text-emerald-300 text-[10px] font-bold transition">Fill All Pending Dues (₹${grandEffectiveDue.toLocaleString('en-IN')})</button>` : ''}
          </div>
        </div>

        <!-- 2. Adjustment Method Switcher: Auto Oldest-First vs Manual Month Choice -->
        ${pendingBills.length > 0 ? `
          <div class="grid grid-cols-2 gap-2">
            <button type="button" onclick="setMultiMonthStrategy('auto')" class="p-2.5 rounded-xl border-2 text-left transition ${spMultiStrategy === 'auto' ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-500' : 'bg-white dark:bg-obsidian-950 border-slate-200 dark:border-slate-800 hover:border-amber-400'}">
              <div class="text-xs font-extrabold ${spMultiStrategy === 'auto' ? 'text-emerald-800 dark:text-emerald-300' : 'text-slate-700 dark:text-slate-200'}">⚡ Auto-Adjust (Oldest First)</div>
              <div class="text-[10px] text-slate-500 mt-0.5">Purana pending mahina pehle clear hoga, bacha paisa agle mahine me</div>
            </button>
            <button type="button" onclick="setMultiMonthStrategy('manual')" class="p-2.5 rounded-xl border-2 text-left transition ${spMultiStrategy === 'manual' ? 'bg-amber-50 dark:bg-gold-400/15 border-amber-500' : 'bg-white dark:bg-obsidian-950 border-slate-200 dark:border-slate-800 hover:border-amber-400'}">
              <div class="text-xs font-extrabold ${spMultiStrategy === 'manual' ? 'text-amber-900 dark:text-gold-400' : 'text-slate-700 dark:text-slate-200'}">✋ Choose Months Manually</div>
              <div class="text-[10px] text-slate-500 mt-0.5">Khud select karein kis mahine me kitna adjust karna hai</div>
            </button>
          </div>

          <!-- Optional Auto-TDS Toggle for GST Companies -->
          <div class="px-3 py-2 rounded-xl bg-blue-50/70 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/35 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <label class="inline-flex items-center gap-2 cursor-pointer font-bold text-blue-900 dark:text-blue-200">
              <input type="checkbox" ${spMultiApplyTds ? 'checked' : ''} onchange="spMultiApplyTds=this.checked; recomputeMultiMonthAutoSplit(false); renderQuickClientPaymentModal();" class="w-4 h-4 accent-blue-600" />
              <span>Auto-Cut TDS on pending bills (without TDS)</span>
            </label>
            ${spMultiApplyTds ? `
              <div class="inline-flex items-center gap-1.5">
                <input type="number" min="0" max="30" step="0.1" value="${spMultiTdsRate}" onchange="spMultiTdsRate=Math.max(0,Math.min(30,Number(this.value)||0)); recomputeMultiMonthAutoSplit(false); renderQuickClientPaymentModal();" class="w-14 px-1.5 py-0.5 rounded bg-white dark:bg-obsidian-900 border border-blue-300 font-mono font-bold text-center text-xs" />
                <span class="font-bold text-slate-500">% on</span>
                <select onchange="spMultiTdsBase=this.value; recomputeMultiMonthAutoSplit(false); renderQuickClientPaymentModal();" class="px-1.5 py-0.5 rounded bg-white dark:bg-obsidian-900 border border-blue-300 text-[10.5px] font-bold">
                  <option value="taxable" ${spMultiTdsBase==='taxable'?'selected':''}>Taxable</option>
                  <option value="gross" ${spMultiTdsBase==='gross'?'selected':''}>Gross</option>
                </select>
              </div>` : ''}
          </div>` : ''}

        ${billsTableHtml}

        ${pendingBills.length > 0 ? `
          <!-- Live Summary Strip -->
          <div id="sp-multi-summary-bar" class="grid grid-cols-4 gap-2 p-2.5 rounded-xl bg-slate-100 dark:bg-obsidian-950 border border-slate-200 dark:border-slate-800 text-center"></div>

          <!-- Excess Cash Box (Shown only if Received > Total Allocated) -->
          <div id="sp-multi-excess-box" class="hidden p-3 rounded-xl bg-amber-50 dark:bg-gold-400/10 border border-amber-300 dark:border-gold-400/40 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <label class="inline-flex items-center gap-2 cursor-pointer font-bold text-amber-950 dark:text-gold-400">
              <input id="sp-multi-save-excess" type="checkbox" checked class="w-4 h-4 accent-amber-500" />
              <span>Save remaining unadjusted <strong id="sp-multi-excess-amt-lbl">₹0</strong> as Direct Receipt for:</span>
            </label>
            <input id="sp-multi-excess-month" type="month" value="${ymString(getTodayDate())}" class="px-2 py-1 rounded-lg bg-white dark:bg-obsidian-900 border border-amber-400 font-mono font-bold text-xs" />
          </div>

          <!-- Payment Date, Mode, UTR & Notes -->
          <div class="grid grid-cols-3 gap-2.5">
            <div>
              <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Received Date *</label>
              <input id="sp-multi-date" type="date" required value="${getTodayDate().toLocaleDateString('en-CA')}" class="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-mono" />
            </div>
            <div>
              <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Payment Mode</label>
              <select id="sp-multi-mode" class="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-bold">
                <option value="NEFT / RTGS">NEFT / RTGS</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="UPI / QR">UPI / QR</option>
                <option value="Cheque">Cheque</option>
                <option value="Cash">Cash</option>
              </select>
            </div>
            <div>
              <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">UTR / Cheque No.</label>
              <input id="sp-multi-ref" type="text" placeholder="Same UTR for all" class="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-mono" />
            </div>
          </div>

          <div>
            <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Remarks / Notes (Optional)</label>
            <input id="sp-multi-notes" type="text" placeholder="e.g., 2 months combined payment received in SBI" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs" />
          </div>

          <div class="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button type="button" onclick="closeModal('modal-site-payment')" class="px-4 py-2 rounded-xl bg-slate-100 dark:bg-obsidian-800 text-xs font-bold">Cancel</button>
            <button type="submit" class="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-extrabold shadow">Adjust &amp; Save Payment ✓</button>
          </div>` : ''}
      </form>`;

    if (pendingBills.length > 0) updateMultiMonthLiveUI();
    safeIcons();
    return;
  }

  // TAB 2: SINGLE MONTH / DIRECT RECEIPT
  const siteInvs = (state.invoices || []).filter(i => i.siteId === site.id && i.month === month);
  const directId = getDirectSitePaymentId(site.id, month);
  const directRec = (state.sitePayments || []).find(r => r.invoiceId === directId) || null;
  const directSt = directRec ? getDirectSitePaymentStats(directRec) : null;
  const isAdmin = currentUser.role === 'admin';

  document.getElementById('sp-modal-title').textContent = 'Payment Received from Client';
  document.getElementById('sp-modal-sub').textContent = `${site?.name || 'Site'} • ${formatMonthLabel(month)} • Partial Pay / Full Pay / TDS Cut`;

  const existingEntries = [];
  siteInvs.forEach(inv => {
    const st = getInvoicePaymentStats(inv);
    (st.rec.payments || []).forEach(p => {
      existingEntries.push({ targetId: inv.id, label: inv.billNo, status: st.status, pay: p });
    });
  });
  if (directRec && (directRec.payments || []).length > 0) {
    (directRec.payments || []).forEach(p => {
      existingEntries.push({ targetId: directId, label: 'Direct Client Receipt', status: directSt.status, pay: p });
    });
  }

  const defaultTarget = siteInvs.length > 0 ? siteInvs[0].id : directId;
  spActiveModalTargetId = defaultTarget;
  spActiveModalEditPayId = '';

  const targetOpts = [
    ...siteInvs.map(inv => {
      const st = getInvoicePaymentStats(inv);
      return `<option value="${inv.id}">Invoice ${escapeHtml(inv.billNo)} (Billed ₹${st.billed.toLocaleString('en-IN')} • Paid ₹${st.totalPaid.toLocaleString('en-IN')} • Due ₹${st.balance.toLocaleString('en-IN')})</option>`;
    }),
    `<option value="${directId}" ${siteInvs.length === 0 ? 'selected' : ''}>Direct Client Payment — ${formatMonthLabel(month)} (No Invoice Needed)</option>`
  ].join('');

  const activeMeta = getSitePaymentTargetMeta(defaultTarget);
  const isDirectDefault = activeMeta ? activeMeta.isDirect : true;
  const balanceVal = activeMeta ? activeMeta.st.balance : 0;
  const prefillAmt = spQuickAction === 'full' && balanceVal > 0 ? balanceVal : '';

  const existingHtml = existingEntries.length ? `
    <div class="p-3 rounded-xl bg-amber-50/70 dark:bg-gold-400/10 border border-amber-300 dark:border-gold-400/35 space-y-2">
      <div class="flex items-center justify-between">
        <span class="text-[10px] font-extrabold uppercase text-amber-900 dark:text-gold-400">Payments Already Received (${formatMonthLabel(month)}) — Click Edit to Modify</span>
        <span class="font-mono font-extrabold text-emerald-700 dark:text-emerald-400">₹${existingEntries.reduce((s, e) => s + (Number(e.pay.amount) || 0), 0).toLocaleString('en-IN')}</span>
      </div>
      <div class="space-y-1.5 max-h-40 overflow-y-auto">
        ${existingEntries.map(e => `
          <div class="p-2 rounded-lg bg-white dark:bg-obsidian-950 border border-amber-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <div class="min-w-0">
              <div class="font-bold text-emerald-700 dark:text-emerald-400">+₹${Number(e.pay.amount || 0).toLocaleString('en-IN')} <span class="text-[10px] font-normal text-slate-500">(${escapeHtml(e.label)} • ${escapeHtml(e.pay.mode || '')})</span></div>
              <div class="text-[10px] text-slate-500 font-mono">${escapeHtml(e.pay.date || '')}${e.pay.refNo ? ' • ' + escapeHtml(e.pay.refNo) : ''}${e.pay.notes ? ' • ' + escapeHtml(e.pay.notes) : ''}</div>
            </div>
            <div class="inline-flex items-center gap-1 shrink-0">
              <button type="button" onclick="openSitePaymentModal('${e.targetId}','payment','${e.pay.id}')" class="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-gold-400 text-obsidian-950 text-[10px] font-extrabold inline-flex items-center gap-1 transition"><i data-lucide="pencil" class="w-3 h-3"></i> Edit</button>
              ${isAdmin ? `<button type="button" onclick="deleteSitePaymentEntry('${e.targetId}','payment','${e.pay.id}')" class="p-1 rounded-lg text-crimson-500 hover:bg-red-50 dark:hover:bg-crimson-600/20" title="Delete"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>` : ''}
            </div>
          </div>`).join('')}
      </div>
    </div>` : '';

  const quickInvoiceBar = siteInvs.length > 0 ? `
    <div class="grid grid-cols-4 gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-200 dark:border-slate-800 text-center">
      <div><div class="text-[9.5px] uppercase text-slate-500 font-bold">Billed</div><div class="font-mono font-bold">₹${activeMeta.st.billed.toLocaleString('en-IN')}</div></div>
      <div><div class="text-[9.5px] uppercase text-crimson-500 font-bold">TDS + Ded.</div><div class="font-mono font-bold text-crimson-600 dark:text-red-400">-₹${activeMeta.st.totalDeductions.toLocaleString('en-IN')}</div></div>
      <div><div class="text-[9.5px] uppercase text-emerald-600 font-bold">Received</div><div class="font-mono font-bold text-emerald-600 dark:text-emerald-400">₹${activeMeta.st.totalPaid.toLocaleString('en-IN')}</div></div>
      <div><div class="text-[9.5px] uppercase text-amber-600 font-bold">Left Due</div><div class="font-mono font-extrabold text-amber-600 dark:text-gold-400">₹${activeMeta.st.balance.toLocaleString('en-IN')}</div></div>
    </div>` : `
    <div class="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 text-[11px] text-blue-900 dark:text-blue-200">
      No invoice generated yet for <strong>${escapeHtml(site?.name || 'Site')} (${formatMonthLabel(month)})</strong>. Record money received directly below as <strong>Partial Pay</strong> or <strong>Full Paid</strong> (with optional TDS Cut).
    </div>`;

  document.getElementById('sp-modal-body').innerHTML = `
    ${modeTabsHtml}

    <div class="grid grid-cols-2 gap-3 p-3 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-200 dark:border-slate-800">
      <div>
        <label class="block text-[10px] font-bold uppercase text-amber-700 dark:text-gold-400 mb-1">1. Client Site *</label>
        <select onchange="spQuickSiteId=this.value; initMultiMonthStateForSite(this.value); renderQuickClientPaymentModal();" class="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-obsidian-900 border border-amber-400 text-xs font-bold">
          ${getAccessibleSites().map(s => `<option value="${s.id}" ${s.id === spQuickSiteId ? 'selected' : ''}>${escapeHtml(s.name)}${s.tdsEnabled ? ' [TDS ' + Number(s.tdsRate ?? 2) + '%]' : ''}</option>`).join('')}
        </select>
      </div>
      <div>
        <label class="block text-[10px] font-bold uppercase text-blue-600 dark:text-blue-400 mb-1">2. For Month *</label>
        <input type="month" value="${month}" onchange="spQuickMonth=this.value; renderQuickClientPaymentModal();" class="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-obsidian-900 border border-blue-400 text-xs font-mono font-bold" />
      </div>
    </div>

    ${quickInvoiceBar}
    ${existingHtml}

    <form onsubmit="submitQuickClientPayment(event)" class="space-y-3 pt-1">
      <div>
        <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">3. Link to Invoice or Direct Receipt</label>
        <select id="sp-quick-target" onchange="onQuickClientTargetChange(this.value)" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-bold">
          ${targetOpts}
        </select>
      </div>

      <div class="grid grid-cols-2 gap-2">
        <button type="button" id="sp-quick-btn-partial" onclick="setQuickPayType('Partial')" class="py-2 px-3 rounded-xl border-2 text-xs font-extrabold transition ${spQuickAction !== 'full' ? 'bg-blue-600 text-white border-blue-600 shadow' : 'bg-slate-50 dark:bg-obsidian-950 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'}">
          Partial Pay (Installment)
        </button>
        <button type="button" id="sp-quick-btn-full" onclick="setQuickPayType('Full Paid')" class="py-2 px-3 rounded-xl border-2 text-xs font-extrabold transition ${spQuickAction === 'full' ? 'bg-emerald-600 text-white border-emerald-600 shadow' : 'bg-slate-50 dark:bg-obsidian-950 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'}">
          ✓ Full Pay (Full Settlement)
        </button>
      </div>
      <input type="hidden" id="sp-quick-paytype" value="${spQuickAction === 'full' ? 'Full Paid' : 'Partial'}" />

      ${buildPaymentTdsBoxHtml(activeMeta, true, null)}

      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400 mb-1">Money Received in Bank/Cash (₹) *</label>
          <input id="sp-pay-amount" type="number" required min="1" step="any" value="${prefillAmt}" oninput="if(document.getElementById('sp-tds-apply')?.checked && isDirectSitePaymentId(document.getElementById('sp-quick-target')?.value)) recalcPaymentModalTds(true, true);" placeholder="Enter received ₹" class="w-full px-3 py-2 rounded-xl bg-emerald-50/60 dark:bg-obsidian-950 border-2 border-emerald-400 text-sm font-mono font-extrabold" />
          ${!isDirectDefault ? `<button id="sp-fill-full-due-btn" type="button" onclick="setSitePayQuickAmount(${balanceVal}); setQuickPayType('Full Paid', false);" class="mt-1 px-2 py-0.5 rounded bg-emerald-100 hover:bg-emerald-600 text-emerald-800 hover:text-white dark:bg-emerald-500/20 dark:text-emerald-300 text-[10px] font-bold transition">Fill Full Due (₹${balanceVal.toLocaleString('en-IN')})</button>` : ''}
        </div>
        <div>
          <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Received Date *</label>
          <input id="sp-pay-date" type="date" required value="${getTodayDate().toLocaleDateString('en-CA')}" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-mono" />
        </div>
      </div>

      <div id="sp-quick-expected-wrap" class="${isDirectDefault ? '' : 'hidden'}">
        <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Expected / Agreed Bill Amount for ${formatMonthLabel(month)} (Optional ₹ — helps track balance due &amp; TDS)</label>
        <input id="sp-quick-expected-amt" type="number" min="0" step="any" value="${directRec?.expectedAmount || ''}" oninput="recalcPaymentModalTds(true, true)" placeholder="Optional total bill amount" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-mono font-bold" />
      </div>

      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Payment Mode</label>
          <select id="sp-pay-mode" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-bold">
            <option value="NEFT / RTGS">NEFT / RTGS</option>
            <option value="Bank Transfer">Bank Transfer</option>
            <option value="UPI / QR">UPI / QR</option>
            <option value="Cheque">Cheque</option>
            <option value="Cash">Cash</option>
          </select>
        </div>
        <div>
          <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">UTR / Cheque / Ref No.</label>
          <input id="sp-pay-ref" type="text" placeholder="Optional reference" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-mono" />
        </div>
      </div>

      <div>
        <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Remarks / Notes</label>
        <input id="sp-pay-notes" type="text" placeholder="e.g., 1st partial payment / Final settlement for ${formatMonthLabel(month)}" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs" />
      </div>

      <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
        ${isAdmin ? `<button type="button" onclick="openSitePaymentModal(document.getElementById('sp-quick-target').value,'deduction')" class="px-3 py-2 rounded-xl bg-red-50 hover:bg-crimson-600 text-crimson-700 hover:text-white dark:bg-crimson-600/20 dark:text-red-300 text-xs font-bold transition">- Log Deduction</button>` : '<span></span>'}
        <div class="flex items-center gap-2">
          <button type="button" onclick="closeModal('modal-site-payment')" class="px-4 py-2 rounded-xl bg-slate-100 dark:bg-obsidian-800 text-xs font-bold">Cancel</button>
          <button type="submit" class="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow">Save Payment Received ✓</button>
        </div>
      </div>
    </form>
  `;
  recalcPaymentModalTds(true, true);
  safeIcons();
}

function onQuickClientTargetChange(targetId) {
  spActiveModalTargetId = targetId;
  const wrap = document.getElementById('sp-quick-expected-wrap');
  if (wrap) wrap.classList.toggle('hidden', !isDirectSitePaymentId(targetId));
  recalcPaymentModalTds(true, true);
}

function setQuickPayType(typeLabel, triggerTdsFill = true) {
  const inp = document.getElementById('sp-quick-paytype');
  if (inp) inp.value = typeLabel;
  const bPart = document.getElementById('sp-quick-btn-partial');
  const bFull = document.getElementById('sp-quick-btn-full');
  if (bPart) {
    bPart.className = `py-2 px-3 rounded-xl border-2 text-xs font-extrabold transition ${typeLabel === 'Partial' ? 'bg-blue-600 text-white border-blue-600 shadow' : 'bg-slate-50 dark:bg-obsidian-950 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'}`;
  }
  if (bFull) {
    bFull.className = `py-2 px-3 rounded-xl border-2 text-xs font-extrabold transition ${typeLabel === 'Full Paid' ? 'bg-emerald-600 text-white border-emerald-600 shadow' : 'bg-slate-50 dark:bg-obsidian-950 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'}`;
  }
  if (triggerTdsFill) recalcPaymentModalTds(true, true);
}

function applyModalTdsToRecord(rec, meta, dateStr, isQuickModal = false) {
  const cb = document.getElementById('sp-tds-apply');
  if (!cb) return 0;
  const site = meta?.site;
  const rate = Math.max(0, Math.min(30, Number(document.getElementById('sp-tds-rate')?.value) || 0));
  const base = document.getElementById('sp-tds-base')?.value === 'gross' ? 'gross' : 'taxable';
  const saveDefault = Boolean(document.getElementById('sp-tds-save-site-default')?.checked);

  if (site && saveDefault) {
    site.tdsEnabled = cb.checked;
    site.tdsRate = rate;
    site.tdsBase = base;
  }

  if (!cb.checked) {
    upsertAutoTdsDeduction(rec, 0, rate, 0, base, dateStr);
    return 0;
  }

  const fallbackGross = meta?.isDirect
    ? (Number(document.getElementById(isQuickModal ? 'sp-quick-expected-amt' : 'sp-direct-expected')?.value) || Number(rec.expectedAmount) || Number(document.getElementById('sp-pay-amount')?.value) || 0)
    : 0;
  const calc = computeTdsAmountForTarget(meta, rate, base, fallbackGross);
  const customTdsAmt = Math.max(0, Math.round(Number(document.getElementById('sp-tds-amount')?.value) || 0));
  upsertAutoTdsDeduction(rec, customTdsAmt, rate, calc.basis, base, dateStr);
  return customTdsAmt;
}

function submitQuickClientPayment(e) {
  e.preventDefault();
  const targetId = document.getElementById('sp-quick-target')?.value || '';
  const amt = Number(document.getElementById('sp-pay-amount')?.value);
  if (!targetId || isNaN(amt) || amt <= 0) {
    showToast('Enter a valid amount received (₹ greater than 0).', 'error');
    return;
  }
  const payType = document.getElementById('sp-quick-paytype')?.value || 'Partial';
  const isDir = isDirectSitePaymentId(targetId);
  const parsed = isDir ? parseDirectSitePaymentId(targetId) : { siteId: spQuickSiteId, month: spQuickMonth };
  const expAmt = Number(document.getElementById('sp-quick-expected-amt')?.value) || 0;
  const payDate = document.getElementById('sp-pay-date')?.value || getTodayDate().toLocaleDateString('en-CA');

  const rec = getSitePaymentRecord(targetId, true, {
    siteId: parsed.siteId || spQuickSiteId,
    month: parsed.month || spQuickMonth,
    expectedAmount: expAmt
  });
  if (isDir) {
    rec.isDirect = true;
    rec.siteId = parsed.siteId || spQuickSiteId;
    rec.month = parsed.month || spQuickMonth;
    if (expAmt > 0) rec.expectedAmount = expAmt;
    rec.manualPayStatus = payType;
  }

  const preMeta = getSitePaymentTargetMeta(targetId);
  const tdsCut = applyModalTdsToRecord(rec, preMeta, payDate, true);

  const site = state.sites.find(s => s.id === (rec.siteId || spQuickSiteId));
  const notesRaw = (document.getElementById('sp-pay-notes')?.value || '').trim();
  rec.payments.push({
    id: `rcv-${Date.now()}`,
    amount: Math.round(amt),
    date: payDate,
    mode: document.getElementById('sp-pay-mode')?.value || 'NEFT / RTGS',
    refNo: (document.getElementById('sp-pay-ref')?.value || '').trim(),
    notes: notesRaw || (payType === 'Full Paid' ? 'Full Payment Received' : 'Partial Payment Received'),
    payType,
    addedBy: currentUser.name
  });

  recordPortalChange('Site Payments', `Recorded ₹${Math.round(amt).toLocaleString('en-IN')}${tdsCut > 0 ? ' (TDS -₹' + tdsCut.toLocaleString('en-IN') + ')' : ''} (${payType}) from ${site?.name || 'Site'} — ${formatMonthLabel(rec.month || spQuickMonth)}`);
  saveState();
  closeModal('modal-site-payment');
  renderSidebar();
  renderMain();
  showToast(`Saved ₹${Math.round(amt).toLocaleString('en-IN')}${tdsCut > 0 ? ' + TDS Cut ₹' + tdsCut.toLocaleString('en-IN') : ''} (${payType}) for ${site?.name || 'Site'}!`, 'success');
}

function renderSitePaymentTrackerModule() {
  const accSites = getAccessibleSites();
  const accSiteIds = new Set(accSites.map(s => s.id));
  if (spFilterSite !== 'ALL' && !accSiteIds.has(spFilterSite)) spFilterSite = 'ALL';
  setHeader(
    isBranchIncharge() ? `Branch Money & Payment Tracker (${getUserRegionSummary()})` : 'Site Payment & Profit Tracker',
    'Record Client Payments (Partial / Full / Auto TDS Cut) • Download Per-Site or All-Site Official Letterhead Balance Summary'
  );
  const container = document.getElementById('main-content');
  const isAdmin = currentUser.role === 'admin';
  ensureStateCollections(state);

  const quickSitePre = spViewMode === 'pnl' ? spPnlSiteId : spFilterSite;
  const quickMonthPre = spViewMode === 'pnl'
    ? (spPnlPeriodMode === 'month' ? spPnlMonth : ymString(getTodayDate()))
    : (spFilterMonth !== 'ALL' ? spFilterMonth : ymString(getTodayDate()));

  const modeSwitcherHtml = `
    <div class="flex flex-wrap items-center justify-between gap-3 mb-5">
      <div class="inline-flex rounded-2xl bg-white dark:bg-obsidian-900 p-1.5 border border-slate-200 dark:border-slate-800 shadow-sm text-xs font-extrabold">
        <button type="button" onclick="spViewMode='bills'; renderMain();" class="px-4 py-2 rounded-xl inline-flex items-center gap-1.5 transition ${spViewMode==='bills' ? 'bg-gradient-to-r from-amber-500 to-gold-400 text-obsidian-950 shadow' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'}">
          <i data-lucide="receipt" class="w-4 h-4"></i> Client Payments &amp; Bills (Partial / Full / TDS)
        </button>
        <button type="button" onclick="spViewMode='pnl'; renderMain();" class="px-4 py-2 rounded-xl inline-flex items-center gap-1.5 transition ${spViewMode==='pnl' ? 'bg-gradient-to-r from-amber-500 to-gold-400 text-obsidian-950 shadow' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'}">
          <i data-lucide="trending-up" class="w-4 h-4"></i> Site Profit &amp; Money Left (Month / Year)
        </button>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <button type="button" onclick="openSitePayLetterheadModal('${spFilterSite}','${spFilterMonth}')" class="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-gold-400 hover:from-gold-400 hover:to-amber-400 text-obsidian-950 text-xs font-extrabold shadow-md inline-flex items-center gap-1.5 transition">
          <i data-lucide="file-text" class="w-4 h-4"></i> Letterhead Summary (PDF / JPG)
        </button>
        <button type="button" onclick="openQuickClientPaymentModal('${quickSitePre}','${quickMonthPre}','multi')" class="px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-extrabold shadow-md inline-flex items-center gap-1.5 transition" title="Adjust a combined 2-month or lump-sum client payment across pending months">
          <i data-lucide="layers" class="w-4 h-4"></i> Multi-Month Adjust
        </button>
        <button type="button" onclick="openQuickClientPaymentModal('${quickSitePre}','${quickMonthPre}','partial')" class="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-extrabold shadow-md inline-flex items-center gap-1.5 transition">
          <i data-lucide="indian-rupee" class="w-4 h-4"></i> + Payment Received from Client
        </button>
      </div>
    </div>`;

  if (spViewMode === 'pnl') {
    container.innerHTML = modeSwitcherHtml + renderSitePnlViewHTML();
    return;
  }

  const allInvoices = (state.invoices || []).filter(i => accSiteIds.has(i.siteId));
  const invIdSet = new Set(allInvoices.map(i => i.id));
  const allDirectRecs = (state.sitePayments || []).filter(r =>
    (r.isDirect || String(r.invoiceId || '').startsWith('direct-')) &&
    accSiteIds.has(r.siteId) &&
    !invIdSet.has(r.invoiceId) &&
    ((r.payments || []).length > 0 || (r.deductions || []).length > 0)
  );

  // Unified list of ledger entries: All Invoices + All Direct Site+Month Client Receipts
  const unifiedRows = [
    ...allInvoices.map(inv => ({
      isDirect: false,
      targetId: inv.id,
      billNo: inv.billNo,
      date: inv.date || '',
      siteId: inv.siteId,
      month: inv.month,
      gstApplied: Boolean(inv.gstApplied),
      st: getInvoicePaymentStats(inv)
    })),
    ...allDirectRecs.map(rec => ({
      isDirect: true,
      targetId: rec.invoiceId,
      billNo: 'Direct Receipt (No Bill)',
      date: (rec.payments && rec.payments[rec.payments.length - 1]?.date) || '',
      siteId: rec.siteId,
      month: rec.month,
      gstApplied: false,
      st: getDirectSitePaymentStats(rec)
    }))
  ].sort((a, b) => (b.month || '').localeCompare(a.month || ''));

  const uniqueMonths = [...new Set(unifiedRows.map(r => r.month).filter(Boolean))].sort((a, b) => b.localeCompare(a));

  // Filter ledger entries
  const filteredEntries = unifiedRows.filter(entry => {
    if (spFilterSite !== 'ALL' && entry.siteId !== spFilterSite) return false;
    if (spFilterMonth !== 'ALL' && entry.month !== spFilterMonth) return false;
    if (spFilterStatus !== 'ALL' && entry.st.status !== spFilterStatus) return false;
    return true;
  });

  // Global KPIs across filtered view
  let kpiBilled = 0, kpiTds = 0, kpiOtherDed = 0, kpiDeductions = 0, kpiNet = 0, kpiPaid = 0, kpiBalance = 0;
  filteredEntries.forEach(entry => {
    const s = entry.st;
    kpiBilled += s.billed;
    kpiTds += s.tdsDeductions || 0;
    kpiOtherDed += s.otherDeductions || 0;
    kpiDeductions += s.totalDeductions;
    kpiNet += s.netCollectible;
    kpiPaid += s.totalPaid;
    kpiBalance += s.balance;
  });
  const collectionPct = kpiNet > 0 ? Math.min(100, Math.round((kpiPaid / kpiNet) * 100)) : (kpiPaid > 0 ? 100 : 0);

  // Site-Wise Aggregated Summary Table (respects month filter + inline per-company TDS Cut checkbox & editable %)
  const siteSummaryRows = accSites.map(site => {
    const siteEntries = unifiedRows.filter(e => e.siteId === site.id && (spFilterMonth === 'ALL' || e.month === spFilterMonth));
    let billed = 0, tds = 0, otherDed = 0, ded = 0, net = 0, paid = 0, bal = 0;
    siteEntries.forEach(e => {
      const s = e.st;
      billed += s.billed;
      tds += s.tdsDeductions || 0;
      otherDed += s.otherDeductions || 0;
      ded += s.totalDeductions;
      net += s.netCollectible;
      paid += s.totalPaid;
      bal += s.balance;
    });
    const pct = net > 0 ? Math.min(100, Math.round((paid / net) * 100)) : (paid > 0 ? 100 : 0);
    const statusPill = siteEntries.length === 0
      ? '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-500 dark:bg-obsidian-800">No Entries</span>'
      : bal === 0 && paid > 0
        ? '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">All Clear</span>'
        : paid > 0
          ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-gold-400/20 dark:text-gold-400">Partial (${pct}%)</span>`
          : '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-700 dark:bg-crimson-600/20 dark:text-red-300">Unpaid</span>';

    const isSelected = spFilterSite === site.id;
    const isGstCo = isSiteGstCompany(site);
    const tdsCfg = getSiteTdsConfig(site);

    return `
      <tr class="border-b border-slate-100 dark:border-slate-800 text-xs ${isSelected ? 'bg-amber-50/70 dark:bg-gold-400/10' : 'hover:bg-slate-50/70 dark:hover:bg-obsidian-800/40'}">
        <td class="px-4 py-3">
          <div class="flex items-center gap-1.5 flex-wrap">
            <span class="font-bold text-slate-900 dark:text-white">${escapeHtml(site.name)}</span>
            ${isGstCo ? '<span class="px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-500/20 text-blue-800 dark:text-blue-300 text-[9px] font-extrabold">GST CO.</span>' : ''}
          </div>
          <div class="text-[10.5px] text-slate-500">${escapeHtml(site.city)} &bull; ${siteEntries.length} Record(s)</div>
        </td>
        <td class="px-4 py-3 font-mono font-bold">₹${billed.toLocaleString('en-IN')}</td>
        <td class="px-4 py-3 font-mono font-bold ${ded > 0 ? 'text-crimson-600 dark:text-red-400' : 'text-slate-400'}">
          <div>${ded > 0 ? '-₹' + ded.toLocaleString('en-IN') : '₹0'}</div>
          ${tds > 0 ? `<div class="text-[9.5px] font-sans text-blue-700 dark:text-blue-300">TDS: -₹${tds.toLocaleString('en-IN')}</div>` : ''}
          ${otherDed > 0 ? `<div class="text-[9.5px] font-sans text-crimson-500">Other: -₹${otherDed.toLocaleString('en-IN')}</div>` : ''}
        </td>
        <td class="px-4 py-3 font-mono font-bold text-slate-800 dark:text-slate-200">₹${net.toLocaleString('en-IN')}</td>
        <td class="px-4 py-3 font-mono font-bold text-emerald-600 dark:text-emerald-400">₹${paid.toLocaleString('en-IN')}</td>
        <td class="px-4 py-3 font-mono font-extrabold ${bal > 0 ? 'text-amber-600 dark:text-gold-400' : 'text-emerald-600 dark:text-emerald-400'}">₹${bal.toLocaleString('en-IN')}</td>
        <td class="px-4 py-3">${statusPill}</td>
        <td class="px-4 py-3">
          <div class="inline-flex flex-wrap items-center gap-1.5">
            <button type="button" onclick="openQuickClientPaymentModal('${site.id}','${spFilterMonth !== 'ALL' ? spFilterMonth : ymString(getTodayDate())}','partial')" class="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition">
              + Receive Pay
            </button>
            <button type="button" onclick="openSitePayLetterheadModal('${site.id}','${spFilterMonth}')" class="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-100 hover:bg-amber-500 text-amber-950 dark:bg-gold-400/20 dark:text-gold-400 dark:hover:bg-gold-400 dark:hover:text-obsidian-950 inline-flex items-center gap-1 transition" title="Download Official Letterhead Statement showing Amount Left to Pay for ${escapeHtml(site.name)}">
              <i data-lucide="file-text" class="w-3 h-3"></i> Letterhead
            </button>
            <button type="button" onclick="spFilterSite='${isSelected ? 'ALL' : site.id}'; renderMain();" class="px-2.5 py-1 rounded-lg text-[11px] font-bold ${isSelected ? 'bg-amber-500 text-obsidian-950' : 'bg-slate-100 dark:bg-obsidian-800 hover:border-amber-400 border border-transparent'}">
              ${isSelected ? 'Showing ✓' : 'View Bills'}
            </button>
            <button type="button" onclick="openSitePnlView('${site.id}')" class="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white dark:bg-blue-500/15 dark:text-blue-300 dark:hover:bg-blue-600 dark:hover:text-white transition" title="See Net Money Left & Profit for this site">
              P&amp;L →
            </button>
          </div>
        </td>
      </tr>`;
  }).join('');

  // Detailed Ledger Rows (Invoices + Direct Site Receipts) — With Inline Per-Invoice TDS Cut Tick + Editable %
  const invRowsHtml = filteredEntries.map(entry => {
    const site = state.sites.find(s => s.id === entry.siteId);
    const st = entry.st;
    const tdsCfg = getSiteTdsConfig(site);
    const existingTds = (st.rec.deductions || []).find(isTdsDeductionEntry) || null;
    const rowTdsRate = existingTds && existingTds.tdsRate !== undefined
      ? Number(existingTds.tdsRate)
      : (st.rec.tdsRatePref !== undefined ? Number(st.rec.tdsRatePref) : tdsCfg.rate);
    const rowTdsBase = (existingTds && existingTds.tdsBase)
      || st.rec.tdsBasePref
      || (entry.gstApplied ? 'taxable' : 'gross');
    const rowMeta = getSitePaymentTargetMeta(entry.targetId);
    const previewCalc = computeTdsAmountForTarget(rowMeta, rowTdsRate, rowTdsBase, st.billed);
    const activeTdsAmt = existingTds ? Math.round(Number(existingTds.amount) || 0) : 0;

    const otherDedTags = (st.rec.deductions || []).filter(d => !isTdsDeductionEntry(d)).map(d =>
      `<div class="text-[10px] text-crimson-700 dark:text-red-300 bg-red-50 dark:bg-crimson-600/15 border border-red-200 dark:border-crimson-600/30 rounded px-1.5 py-0.5 mt-1 leading-tight">
        <strong>${escapeHtml(d.category)}:</strong> -₹${Number(d.amount).toLocaleString('en-IN')}${d.reason ? ` <span class="opacity-80">(${escapeHtml(d.reason)})</span>` : ''}
      </div>`
    ).join('');

    const inlineTdsBox = st.billed > 0 ? `
      <div class="mt-1.5 p-2 rounded-xl border ${existingTds ? 'bg-blue-50/90 dark:bg-blue-500/15 border-blue-300 dark:border-blue-500/45' : 'bg-slate-50 dark:bg-obsidian-950 border-dashed border-slate-300 dark:border-slate-700'} space-y-1.5">
        <div class="flex items-center justify-between gap-1.5">
          <label class="inline-flex items-center gap-1.5 cursor-pointer font-extrabold text-[10.5px] ${existingTds ? 'text-blue-800 dark:text-blue-200' : 'text-slate-600 dark:text-slate-300'}">
            <input type="checkbox" ${existingTds ? 'checked' : ''} onchange="toggleInvoiceRowTds('${entry.targetId}', this.checked)" class="w-4 h-4 accent-blue-600 cursor-pointer" />
            <span>TDS Cut</span>
          </label>
          <div class="inline-flex items-center gap-0.5">
            <input id="sp-row-tds-rate-${entry.targetId}" type="number" min="0" max="30" step="0.1" value="${rowTdsRate}" onchange="updateInvoiceRowTdsRate('${entry.targetId}', this.value)" title="Edit TDS % for this invoice" class="w-12 px-1 py-0.5 rounded bg-white dark:bg-obsidian-900 border ${existingTds ? 'border-blue-400 text-blue-900 dark:text-blue-200' : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'} font-mono font-bold text-[10.5px] text-center" />
            <span class="text-[10px] font-bold text-slate-500">%</span>
          </div>
        </div>
        ${existingTds ? `
          <div class="flex items-center justify-between gap-1.5 pt-1 border-t border-blue-200/80 dark:border-blue-500/25">
            <select id="sp-row-tds-base-${entry.targetId}" onchange="updateInvoiceRowTdsBase('${entry.targetId}', this.value)" class="px-1 py-0.5 rounded bg-white dark:bg-obsidian-900 border border-blue-200 dark:border-blue-500/35 text-[9.5px] font-bold text-blue-800 dark:text-blue-300">
              <option value="taxable" ${rowTdsBase==='taxable'?'selected':''}>Taxable</option>
              <option value="gross" ${rowTdsBase==='gross'?'selected':''}>Gross</option>
            </select>
            <div class="inline-flex items-center gap-0.5">
              <span class="text-[10px] font-extrabold text-blue-800 dark:text-blue-300">-₹</span>
              <input type="number" min="0" step="1" value="${activeTdsAmt}" onchange="updateInvoiceRowTdsExactAmt('${entry.targetId}', this.value)" title="Exact TDS ₹ cut (editable if rounding differs)" class="w-16 px-1 py-0.5 rounded bg-white dark:bg-obsidian-900 border border-blue-400 font-mono font-extrabold text-[10.5px] text-right text-blue-900 dark:text-blue-200" />
            </div>
          </div>` : `
          <div class="flex items-center justify-between gap-1 text-[9.5px] text-slate-500 dark:text-slate-400">
            <span>Tick to cut <strong class="font-mono text-blue-700 dark:text-blue-300">-₹${previewCalc.tdsAmt.toLocaleString('en-IN')}</strong></span>
            <select id="sp-row-tds-base-${entry.targetId}" onchange="updateInvoiceRowTdsBase('${entry.targetId}', this.value)" class="px-1 py-0.5 rounded bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-slate-700 text-[9px] font-semibold">
              <option value="taxable" ${rowTdsBase==='taxable'?'selected':''}>Taxable</option>
              <option value="gross" ${rowTdsBase==='gross'?'selected':''}>Gross</option>
            </select>
          </div>`}
      </div>` : '';

    const payTags = (st.rec.payments || []).slice(-2).map(pay =>
      `<div class="text-[10px] text-emerald-700 dark:text-emerald-300 mt-0.5 font-mono">
        +₹${Number(pay.amount).toLocaleString('en-IN')} <span class="text-slate-400">(${escapeHtml(pay.date || '')} ${escapeHtml(pay.mode || '')})</span>
      </div>`
    ).join('');

    const statusBadge = st.status === 'Full Paid'
      ? '<span class="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">Full Paid ✓</span>'
      : st.status === 'Partial'
        ? '<span class="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800 dark:bg-gold-400/20 dark:text-gold-400">Partial Paid</span>'
        : '<span class="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-red-100 text-red-700 dark:bg-crimson-600/20 dark:text-red-300">Unpaid</span>';

    const showFullPaidBtn = (!entry.isDirect && st.balance > 0) || (entry.isDirect && st.status !== 'Full Paid');

    return `
      <tr class="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50/70 dark:hover:bg-obsidian-800/40 text-xs align-top">
        <td class="px-4 py-3">
          <div class="font-mono font-bold text-slate-900 dark:text-white flex items-center gap-1.5 flex-wrap">
            <span>${escapeHtml(entry.billNo)}</span>
            ${entry.gstApplied ? '<span class="px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 text-[9px] font-extrabold font-sans">GST</span>' : ''}
          </div>
          ${entry.isDirect ? '<span class="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 text-[9.5px] font-bold">Direct Client Pay</span>' : `<div class="text-[10.5px] text-slate-500 mt-0.5">${escapeHtml(entry.date || '')}</div>`}
        </td>
        <td class="px-4 py-3">
          <div class="font-bold">${escapeHtml(site?.name || 'Site')}</div>
          <div class="text-[10.5px] text-slate-500">${formatMonthLabel(entry.month)}</div>
        </td>
        <td class="px-4 py-3 font-mono font-bold">${st.billed > 0 ? '₹' + st.billed.toLocaleString('en-IN') : '<span class="text-slate-400 font-sans text-[11px]">No Bill</span>'}</td>
        <td class="px-4 py-3 min-w-[215px]">
          <div class="font-mono font-bold ${st.totalDeductions > 0 ? 'text-crimson-600 dark:text-red-400' : 'text-slate-400'}">
            ${st.totalDeductions > 0 ? '-₹' + st.totalDeductions.toLocaleString('en-IN') : '₹0'}
          </div>
          ${inlineTdsBox}
          ${otherDedTags}
        </td>
        <td class="px-4 py-3 font-mono font-bold text-slate-900 dark:text-slate-100">₹${st.netCollectible.toLocaleString('en-IN')}</td>
        <td class="px-4 py-3 min-w-[150px]">
          <div class="font-mono font-bold text-emerald-600 dark:text-emerald-400">₹${st.totalPaid.toLocaleString('en-IN')}</div>
          ${payTags}
          ${(st.rec.payments || []).length > 2 ? `<div class="text-[9.5px] text-slate-400">+${st.rec.payments.length - 2} more entries</div>` : ''}
        </td>
        <td class="px-4 py-3 font-mono font-extrabold text-sm ${st.balance > 0 ? 'text-amber-600 dark:text-gold-400' : 'text-emerald-600 dark:text-emerald-400'}">
          ₹${st.balance.toLocaleString('en-IN')}
        </td>
        <td class="px-4 py-3">${statusBadge}</td>
        <td class="px-4 py-3">
          <div class="flex flex-wrap items-center gap-1.5">
            ${showFullPaidBtn ? `
              <button type="button" onclick="markInvoiceFullPaid('${entry.targetId}')" class="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shadow-xs inline-flex items-center gap-1 transition" title="Mark as Full Paid (auto-applies TDS if ticked for this company)">
                <i data-lucide="check-check" class="w-3 h-3"></i> Full Paid
              </button>` : ''}
            <button type="button" onclick="openSitePaymentModal('${entry.targetId}','payment')" class="px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold inline-flex items-center gap-1 transition">
              <i data-lucide="plus" class="w-3 h-3"></i> Part Pay
            </button>
            ${(st.rec.payments || []).length > 0 ? `
              <button type="button" onclick="requestEditSitePayment('${entry.targetId}','${(st.rec.payments || []).length === 1 ? st.rec.payments[0].id : ''}')" class="px-2.5 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-500 text-amber-900 hover:text-obsidian-950 dark:bg-gold-400/20 dark:text-gold-400 dark:hover:bg-gold-400 dark:hover:text-obsidian-950 text-[11px] font-bold inline-flex items-center gap-1 transition" title="Edit Partial Pay or Full Pay entry">
                <i data-lucide="pencil" class="w-3 h-3"></i> Edit Pay
              </button>` : ''}
            ${isAdmin ? `
              <button type="button" onclick="openSitePaymentModal('${entry.targetId}','deduction')" class="px-2.5 py-1.5 rounded-lg bg-red-100 hover:bg-crimson-600 dark:bg-crimson-600/20 dark:hover:bg-crimson-600 text-crimson-700 hover:text-white dark:text-red-300 dark:hover:text-white border border-red-200 dark:border-crimson-600/40 text-[11px] font-bold inline-flex items-center gap-1 transition" title="Admin: Record Site Deduction (TDS / Theft / Threat / Penalty)">
                <i data-lucide="minus-circle" class="w-3 h-3"></i> Deduction
              </button>` : ''}
            <button type="button" onclick="openSitePaymentModal('${entry.targetId}','history')" class="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-obsidian-800 dark:hover:bg-obsidian-700 text-[11px] font-bold inline-flex items-center gap-1 transition">
              <i data-lucide="history" class="w-3 h-3"></i> Log (${(st.rec.payments || []).length + (st.rec.deductions || []).length})
            </button>
          </div>
        </td>
      </tr>`;
  }).join('');

  container.innerHTML = modeSwitcherHtml + `
    <!-- Top KPI Summary Cards -->
    <div class="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm">
        <div class="text-[10px] font-bold uppercase text-slate-500">Whole Billed Amount (${filteredEntries.length} Records)</div>
        <div class="font-display text-3xl font-extrabold text-slate-900 dark:text-white mt-1">₹${kpiBilled.toLocaleString('en-IN')}</div>
        <div class="text-[11px] text-slate-500 mt-1">Net Collectible: <strong>₹${kpiNet.toLocaleString('en-IN')}</strong></div>
      </div>
      <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-4 border border-red-200 dark:border-crimson-600/35 shadow-sm">
        <div class="text-[10px] font-bold uppercase text-crimson-600 dark:text-red-400">TDS Cut &amp; Site Deductions</div>
        <div class="font-display text-3xl font-extrabold text-crimson-600 dark:text-red-400 mt-1">₹${kpiDeductions.toLocaleString('en-IN')}</div>
        <div class="text-[11px] text-slate-500 mt-1">
          <span class="text-blue-700 dark:text-blue-300 font-bold">TDS: ₹${kpiTds.toLocaleString('en-IN')}</span> &bull; Other: ₹${kpiOtherDed.toLocaleString('en-IN')}
        </div>
      </div>
      <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-4 border border-emerald-200 dark:border-emerald-500/35 shadow-sm">
        <div class="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400">Total Paid by Clients</div>
        <div class="font-display text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">₹${kpiPaid.toLocaleString('en-IN')}</div>
        <div class="mt-2 h-1.5 rounded-full bg-slate-200 dark:bg-obsidian-800 overflow-hidden">
          <div class="h-full bg-emerald-500 rounded-full" style="width:${collectionPct}%"></div>
        </div>
        <div class="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 mt-1">${collectionPct}% Collected</div>
      </div>
      <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-4 border border-amber-300 dark:border-gold-400/40 shadow-sm">
        <div class="text-[10px] font-bold uppercase text-amber-700 dark:text-gold-400">Total Amount Left (Balance Due)</div>
        <div class="font-display text-3xl font-extrabold text-amber-600 dark:text-gold-400 mt-1">₹${kpiBalance.toLocaleString('en-IN')}</div>
        <div class="text-[11px] text-slate-500 mt-1">Pending payment from sites</div>
      </div>
    </div>

    <!-- Filters & Export Bar -->
    <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm mb-6 flex flex-wrap items-end justify-between gap-3">
      <div class="flex flex-wrap items-end gap-2.5">
        <div>
          <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Filter Site</label>
          <select onchange="spFilterSite=this.value; renderMain();" class="px-3 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-bold">
            <option value="ALL" ${spFilterSite==='ALL'?'selected':''}>${isBranchIncharge() ? 'All My Branch Sites' : 'All Client Sites'}</option>
            ${accSites.map(s => `<option value="${s.id}" ${spFilterSite===s.id?'selected':''}>${escapeHtml(s.name)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Filter Month</label>
          <select onchange="spFilterMonth=this.value; renderMain();" class="px-3 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-bold">
            <option value="ALL" ${spFilterMonth==='ALL'?'selected':''}>All Months</option>
            ${uniqueMonths.map(ym => `<option value="${ym}" ${spFilterMonth===ym?'selected':''}>${formatMonthLabel(ym)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Payment Status</label>
          <select onchange="spFilterStatus=this.value; renderMain();" class="px-3 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-bold">
            <option value="ALL" ${spFilterStatus==='ALL'?'selected':''}>All Status</option>
            <option value="Unpaid" ${spFilterStatus==='Unpaid'?'selected':''}>Unpaid</option>
            <option value="Partial" ${spFilterStatus==='Partial'?'selected':''}>Partial Paid</option>
            <option value="Full Paid" ${spFilterStatus==='Full Paid'?'selected':''}>Full Paid</option>
          </select>
        </div>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <button type="button" onclick="openSitePayLetterheadModal('${spFilterSite}','${spFilterMonth}')" class="px-4 py-2 rounded-xl bg-amber-500 hover:bg-gold-400 text-obsidian-950 text-xs font-extrabold shadow inline-flex items-center gap-1.5 transition">
          <i data-lucide="file-text" class="w-4 h-4"></i> Letterhead Statement (${spFilterSite==='ALL' ? 'All Sites' : 'Selected Site'})
        </button>
        <button type="button" onclick="openQuickClientPaymentModal('${spFilterSite}','${spFilterMonth !== 'ALL' ? spFilterMonth : ymString(getTodayDate())}','partial')" class="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow inline-flex items-center gap-1.5">
          <i data-lucide="plus" class="w-4 h-4"></i> + Add Client Payment
        </button>
        <button type="button" onclick="exportSitePaymentsExcel()" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow inline-flex items-center gap-1.5">
          <i data-lucide="file-spreadsheet" class="w-4 h-4"></i> Export Excel
        </button>
      </div>
    </div>

    <!-- Section 1: Site-Wise Overview -->
    <div class="bg-white dark:bg-obsidian-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden mb-6">
      <div class="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 class="font-display text-xl font-bold uppercase">Site-Wise Payment Summary</h3>
          <p class="text-[11px] text-slate-500">Click <strong>View Bills</strong> on any site to cut TDS directly on its invoices below, or click <strong>Letterhead</strong> to download official balance statement.</p>
        </div>
        <button type="button" onclick="openSitePayLetterheadModal('ALL','${spFilterMonth}')" class="px-3 py-1.5 rounded-xl bg-obsidian-900 dark:bg-gold-400 text-gold-400 dark:text-obsidian-950 text-[11px] font-extrabold inline-flex items-center gap-1.5 shadow">
          <i data-lucide="download" class="w-3.5 h-3.5"></i> All-Sites Letterhead Summary
        </button>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead class="bg-slate-100 dark:bg-obsidian-950 text-[10.5px] uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th class="px-4 py-2.5">Client Site</th>
              <th class="px-4 py-2.5">Whole Billed</th>
              <th class="px-4 py-2.5">TDS + Deductions</th>
              <th class="px-4 py-2.5">Net Payable</th>
              <th class="px-4 py-2.5">Paid by Client</th>
              <th class="px-4 py-2.5">Amount Left</th>
              <th class="px-4 py-2.5">Status</th>
              <th class="px-4 py-2.5">Actions</th>
            </tr>
          </thead>
          <tbody>${siteSummaryRows || '<tr><td colspan="8" class="p-6 text-center text-xs text-slate-500">No sites found.</td></tr>'}</tbody>
        </table>
      </div>
    </div>

    <!-- Section 2: Invoice & Client Payment Ledger -->
    <div class="bg-white dark:bg-obsidian-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
      <div class="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 class="font-display text-xl font-bold uppercase">Client Payment Received &amp; Deduction Ledger</h3>
          <p class="text-[11px] text-slate-500">Tick <strong>TDS Cut</strong> directly on any invoice row (editable %, Taxable/Gross, or exact ₹) to cut TDS instantly, or record Partial / Full Pay &amp; deductions.</p>
        </div>
        ${spFilterSite !== 'ALL' || spFilterMonth !== 'ALL' || spFilterStatus !== 'ALL'
          ? `<button type="button" onclick="spFilterSite='ALL';spFilterMonth='ALL';spFilterStatus='ALL';renderMain();" class="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-obsidian-800 text-xs font-bold">Clear Filters</button>`
          : ''}
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead class="bg-slate-100 dark:bg-obsidian-950 text-[10.5px] uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th class="px-4 py-2.5">Invoice / Receipt</th>
              <th class="px-4 py-2.5">Site & Month</th>
              <th class="px-4 py-2.5">Whole Amount</th>
              <th class="px-4 py-2.5">TDS &amp; Site Deductions</th>
              <th class="px-4 py-2.5">Net Payable</th>
              <th class="px-4 py-2.5">Paid by Client</th>
              <th class="px-4 py-2.5">Amount Left</th>
              <th class="px-4 py-2.5">Status</th>
              <th class="px-4 py-2.5">Actions (Full / Part / Edit)</th>
            </tr>
          </thead>
          <tbody>
            ${invRowsHtml || '<tr><td colspan="9" class="p-8 text-center text-xs text-slate-500">No bills or receipts match the current filter. Click <strong>+ Payment Received from Client</strong> above to log money received for any site &amp; month!</td></tr>'}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function markInvoiceFullPaid(targetId) {
  const meta = getSitePaymentTargetMeta(targetId);
  if (!meta) return;
  const { isDirect, inv, site, month, st, billLabel } = meta;
  const tdsCfg = getSiteTdsConfig(site);
  const todayStr = getTodayDate().toLocaleDateString('en-CA');

  if (isDirect) {
    const rec = getSitePaymentRecord(targetId, true, { siteId: meta.siteId, month });
    let tdsToCut = 0, tdsBasis = st.billed;
    if (tdsCfg.enabled && !st.hasTdsEntry && st.billed > 0) {
      tdsToCut = Math.round((st.billed * tdsCfg.rate) / 100);
    }
    const netBal = Math.max(0, st.balance - tdsToCut);
    if (netBal > 0 || tdsToCut > 0) {
      const msg = tdsToCut > 0
        ? `Mark ${site?.name || 'Site'} (${formatMonthLabel(month)}) as FULL PAID?\n\n• Balance Before TDS: ₹${st.balance.toLocaleString('en-IN')}\n• Auto TDS Cut (${tdsCfg.rate}%): -₹${tdsToCut.toLocaleString('en-IN')}\n• Net Cash Received Today: ₹${netBal.toLocaleString('en-IN')}`
        : `Mark ${site?.name || 'Site'} (${formatMonthLabel(month)}) as FULL PAID?\n\nThis will record remaining ₹${st.balance.toLocaleString('en-IN')} received today.`;
      if (!confirm(msg)) return;
      if (tdsToCut > 0) upsertAutoTdsDeduction(rec, tdsToCut, tdsCfg.rate, tdsBasis, tdsCfg.base, todayStr);
      if (netBal > 0) {
        rec.payments.push({
          id: `rcv-${Date.now()}`,
          amount: netBal,
          date: todayStr,
          mode: 'Bank Transfer',
          refNo: 'Full Settlement',
          notes: tdsToCut > 0 ? `Marked Full Paid (after ${tdsCfg.rate}% TDS cut)` : 'Marked Full Paid',
          payType: 'Full Paid',
          addedBy: currentUser.name
        });
      }
    } else {
      if (!confirm(`Mark Direct Payment for ${site?.name || 'Site'} (${formatMonthLabel(month)}) as FULL PAID?`)) return;
    }
    rec.manualPayStatus = 'Full Paid';
    recordPortalChange('Site Payments', `Marked ${site?.name || 'Site'} (${formatMonthLabel(month)}) Full Paid${tdsToCut > 0 ? ' (TDS -₹' + tdsToCut.toLocaleString('en-IN') + ')' : ''}`);
    saveState();
    renderSidebar();
    renderMain();
    showToast(`${site?.name || 'Site'} (${formatMonthLabel(month)}) marked FULL PAID!`, 'success');
    return;
  }

  if (st.balance <= 0) { showToast('This invoice is already Full Paid!', 'info'); return; }

  // Auto-calculate TDS if company has TDS Cut ticked ON and TDS isn't already recorded on this invoice
  let autoTdsCalc = null;
  if (tdsCfg.enabled && !st.hasTdsEntry) {
    autoTdsCalc = computeTdsAmountForTarget(meta, tdsCfg.rate, tdsCfg.base);
  }
  const tdsAmt = autoTdsCalc ? autoTdsCalc.tdsAmt : 0;
  const netCashToReceive = Math.max(0, st.balance - tdsAmt);

  const confirmMsg = tdsAmt > 0
    ? `Mark Invoice ${inv.billNo} (${site?.name || 'Site'}) as FULL PAID?\n\n• Balance Before TDS: ₹${st.balance.toLocaleString('en-IN')}\n• Auto TDS Cut (${tdsCfg.rate}% on ${tdsCfg.base === 'gross' ? 'Total Bill' : 'Taxable'} ₹${autoTdsCalc.basis.toLocaleString('en-IN')}): -₹${tdsAmt.toLocaleString('en-IN')}\n• Net Amount Received in Bank: ₹${netCashToReceive.toLocaleString('en-IN')}\n\n(Tip: Click "Part Pay" if you want to edit the TDS % or amount for this bill.)`
    : `Mark Invoice ${inv.billNo} (${site?.name || 'Site'}) as FULL PAID?\n\nThis will record ₹${st.balance.toLocaleString('en-IN')} received today.`;
  if (!confirm(confirmMsg)) return;

  const rec = getSitePaymentRecord(targetId, true);
  if (tdsAmt > 0) {
    upsertAutoTdsDeduction(rec, tdsAmt, tdsCfg.rate, autoTdsCalc.basis, tdsCfg.base, todayStr);
  }
  if (netCashToReceive > 0) {
    rec.payments.push({
      id: `rcv-${Date.now()}`,
      amount: netCashToReceive,
      date: todayStr,
      mode: 'Bank Transfer',
      refNo: 'Full Settlement',
      notes: tdsAmt > 0 ? `Marked Full Paid (after ${tdsCfg.rate}% TDS cut)` : 'Marked Full Paid',
      payType: 'Full Paid',
      addedBy: currentUser.name
    });
  }
  recordPortalChange('Site Payments', `Marked ${billLabel} (${site?.name || 'Site'}) Full Paid (Received ₹${netCashToReceive.toLocaleString('en-IN')}${tdsAmt > 0 ? ', TDS -₹' + tdsAmt.toLocaleString('en-IN') : ''})`);
  saveState();
  renderSidebar();
  renderMain();
  showToast(`${billLabel} marked FULL PAID (₹${netCashToReceive.toLocaleString('en-IN')}${tdsAmt > 0 ? ' + TDS ₹' + tdsAmt.toLocaleString('en-IN') : ''})!`, 'success');
}

let pendingSitePayEditCtx = null;

function requestEditSitePayment(targetId, payId = '') {
  const meta = getSitePaymentTargetMeta(targetId);
  if (!meta) return;
  const { site, st, billLabel, month } = meta;
  const payObj = payId ? (st.rec.payments || []).find(p => p.id === payId) : null;
  pendingSitePayEditCtx = { invoiceId: targetId, payId: payObj ? payObj.id : '' };

  const txtEl = document.getElementById('confirm-sp-edit-text');
  if (txtEl) {
    if (payObj) {
      txtEl.textContent = `${billLabel} (${site?.name || 'Site'} • ${formatMonthLabel(month)}) — ₹${Number(payObj.amount || 0).toLocaleString('en-IN')} • ${st.status} (${payObj.date || ''})`;
    } else {
      txtEl.textContent = `${billLabel} (${site?.name || 'Site'} • ${formatMonthLabel(month)}) — Total Paid: ₹${st.totalPaid.toLocaleString('en-IN')} across ${(st.rec.payments || []).length} entries (${st.status})`;
    }
  }
  openModal('modal-confirm-sp-edit');
}

function confirmAndOpenSitePaymentEdit() {
  const ctx = pendingSitePayEditCtx;
  pendingSitePayEditCtx = null;
  closeModal('modal-confirm-sp-edit');
  if (!ctx) return;
  if (ctx.payId) {
    openSitePaymentModal(ctx.invoiceId, 'payment', ctx.payId);
  } else {
    openSitePaymentModal(ctx.invoiceId, 'history');
  }
}

function setSitePayQuickAmount(val) {
  const el = document.getElementById('sp-pay-amount');
  if (el) {
    el.value = String(Math.max(0, Math.round(Number(val) || 0)));
    el.focus();
  }
}

function openSitePaymentModal(targetId, mode = 'payment', editEntryId = null) {
  const meta = getSitePaymentTargetMeta(targetId);
  if (!meta) return;
  const { isDirect, site, month, st, billLabel } = meta;
  spActiveModalTargetId = targetId;
  spActiveModalEditPayId = (mode === 'payment' && editEntryId) ? editEntryId : '';

  const isAdmin = currentUser.role === 'admin';
  if (mode === 'deduction' && !isAdmin) {
    showToast('Only Admin can add or edit site deductions.', 'error');
    mode = 'history';
  }

  const editPay = (mode === 'payment' && editEntryId)
    ? (st.rec.payments || []).find(p => p.id === editEntryId) || null
    : null;
  const editDed = (mode === 'deduction' && editEntryId)
    ? (st.rec.deductions || []).find(d => d.id === editEntryId) || null
    : null;

  document.getElementById('sp-modal-title').textContent =
    mode === 'deduction' ? (editDed ? 'Edit Site Deduction (Admin)' : 'Record Site Deduction (Admin)') :
    mode === 'history'   ? 'Payment & Deduction History' :
                           (editPay ? 'Edit Client Payment (Partial / Full)' : 'Record Client Site Payment');
  document.getElementById('sp-modal-sub').textContent =
    `${billLabel} • ${site?.name || 'Site'} • ${formatMonthLabel(month)}`;

  const summaryStrip = `
    <div class="grid grid-cols-4 gap-2 p-3 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-200 dark:border-slate-800 text-center">
      <div><div class="text-[9.5px] uppercase text-slate-500 font-bold">Billed</div><div class="font-mono font-bold text-slate-900 dark:text-white">${st.billed > 0 ? '₹' + st.billed.toLocaleString('en-IN') : 'Direct'}</div></div>
      <div><div class="text-[9.5px] uppercase text-crimson-500 font-bold">TDS + Ded.</div><div class="font-mono font-bold text-crimson-600 dark:text-red-400">-₹${st.totalDeductions.toLocaleString('en-IN')}</div></div>
      <div><div class="text-[9.5px] uppercase text-emerald-600 font-bold">Paid</div><div class="font-mono font-bold text-emerald-600 dark:text-emerald-400">₹${st.totalPaid.toLocaleString('en-IN')}</div></div>
      <div><div class="text-[9.5px] uppercase text-amber-600 font-bold">Left Due</div><div class="font-mono font-extrabold text-amber-600 dark:text-gold-400">₹${st.balance.toLocaleString('en-IN')}</div></div>
    </div>
    <div class="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-obsidian-950 border border-slate-200 dark:border-slate-800 text-[11px] font-bold">
      <button type="button" onclick="openSitePaymentModal('${targetId}','payment')" class="py-1.5 rounded-lg ${mode==='payment'?'bg-blue-600 text-white shadow':'text-slate-500'}">${editPay ? '✎ Edit Payment' : '+ Add Payment'}</button>
      <button type="button" onclick="openSitePaymentModal('${targetId}','deduction')" class="py-1.5 rounded-lg ${mode==='deduction'?'bg-crimson-600 text-white shadow':'text-slate-500'} ${!isAdmin?'opacity-50':''}">${editDed ? '✎ Edit Deduction' : '- Deduction'}</button>
      <button type="button" onclick="openSitePaymentModal('${targetId}','history')" class="py-1.5 rounded-lg ${mode==='history'?'bg-amber-500 text-obsidian-950 shadow':'text-slate-500'}">History (${(st.rec.payments||[]).length + (st.rec.deductions||[]).length})</button>
    </div>`;

  let contentHtml = '';
  if (mode === 'payment') {
    const otherPaid = editPay ? Math.max(0, st.totalPaid - (Number(editPay.amount) || 0)) : st.totalPaid;
    const fullPayTarget = st.billed > 0 ? Math.max(0, st.netCollectible - otherPaid) : 0;
    const selMode = editPay?.mode || 'NEFT / RTGS';
    const modeOpts = ['NEFT / RTGS', 'UPI / QR', 'Bank Transfer', 'Cheque', 'Cash']
      .map(m => `<option value="${m}" ${selMode === m ? 'selected' : ''}>${m}</option>`).join('');
    const curPayStatus = isDirect ? (st.rec.manualPayStatus || st.status || 'Partial') : '';

    contentHtml = `
      <form onsubmit="submitSitePaymentEntry(event, '${targetId}', '${editPay ? editPay.id : ''}')" class="space-y-3">
        ${editPay ? `
          <div class="p-3 rounded-xl bg-amber-50 dark:bg-gold-400/15 border border-amber-300 dark:border-gold-400/40 text-[11px] text-amber-900 dark:text-gold-400 flex flex-wrap items-center justify-between gap-2">
            <span><strong>Editing Payment Entry:</strong> Originally ₹${Number(editPay.amount || 0).toLocaleString('en-IN')} (${escapeHtml(editPay.date || '')}). Change to Full Pay, Partial Pay, or ₹0 to clear.</span>
            <button type="button" onclick="openSitePaymentModal('${targetId}','history')" class="px-2 py-1 rounded-lg bg-white dark:bg-obsidian-900 border border-amber-300 dark:border-gold-400/40 text-[10px] font-bold">All Entries</button>
          </div>` : ''}

        <!-- Editable TDS Cut Panel -->
        ${buildPaymentTdsBoxHtml(meta, false, editPay)}

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Amount Received in Bank/Cash (₹) *</label>
            <input id="sp-pay-amount" type="number" required min="${editPay ? '0' : '1'}" step="any" value="${editPay ? editPay.amount : (st.balance > 0 ? st.balance : '')}" placeholder="Enter amount" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-emerald-400 text-sm font-mono font-bold" />
            <div class="flex flex-wrap gap-1 mt-1.5">
              ${st.billed > 0 ? `<button id="sp-fill-full-due-btn" type="button" onclick="setSitePayQuickAmount(${fullPayTarget})" class="px-2 py-0.5 rounded bg-emerald-100 hover:bg-emerald-600 text-emerald-800 hover:text-white dark:bg-emerald-500/20 dark:text-emerald-300 text-[10px] font-bold transition">Full Pay (₹${fullPayTarget.toLocaleString('en-IN')})</button>` : ''}
              ${editPay ? `<button type="button" onclick="setSitePayQuickAmount(0)" class="px-2 py-0.5 rounded bg-red-100 hover:bg-crimson-600 text-crimson-700 hover:text-white dark:bg-crimson-600/20 dark:text-red-300 text-[10px] font-bold transition">Set ₹0 (Clear)</button>` : ''}
            </div>
          </div>
          <div>
            <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Received Date *</label>
            <input id="sp-pay-date" type="date" required value="${editPay?.date || getTodayDate().toLocaleDateString('en-CA')}" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-mono" />
          </div>
        </div>
        ${isDirect ? `
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Status (Partial / Full)</label>
              <select id="sp-direct-status" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-bold">
                <option value="Partial" ${curPayStatus === 'Partial' ? 'selected' : ''}>Partial Paid</option>
                <option value="Full Paid" ${curPayStatus === 'Full Paid' ? 'selected' : ''}>Full Paid ✓</option>
              </select>
            </div>
            <div>
              <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Expected Bill Amt (Opt. ₹)</label>
              <input id="sp-direct-expected" type="number" min="0" step="any" value="${st.rec.expectedAmount || ''}" oninput="recalcPaymentModalTds(false, true)" placeholder="Optional" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-mono font-bold" />
            </div>
          </div>` : ''}
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Payment Mode</label>
            <select id="sp-pay-mode" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-bold">
              ${modeOpts}
            </select>
          </div>
          <div>
            <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">UTR / Cheque / Ref No.</label>
            <input id="sp-pay-ref" type="text" value="${escapeHtml(editPay?.refNo || '')}" placeholder="Optional reference" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-mono" />
          </div>
        </div>
        <div>
          <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Remarks / Notes</label>
          <input id="sp-pay-notes" type="text" value="${escapeHtml(editPay?.notes || '')}" placeholder="e.g., 1st installment / Final clearance" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs" />
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" onclick="closeModal('modal-site-payment')" class="px-4 py-2 rounded-xl bg-slate-100 dark:bg-obsidian-800 text-xs font-bold">Cancel</button>
          <button type="submit" class="px-5 py-2 rounded-xl ${editPay ? 'bg-gradient-to-r from-amber-500 to-gold-400 text-obsidian-950 font-extrabold' : 'bg-emerald-600 hover:bg-emerald-700 text-white font-bold'} text-xs shadow">
            ${editPay ? 'Update Payment Entry' : 'Save Payment Received'}
          </button>
        </div>
      </form>`;
  } else if (mode === 'deduction') {
    const selCat = editDed?.category || 'Theft';
    const catOpts = ['TDS Deduction', 'Theft', 'Threat / Security Lapse', 'Short Duty / Penalty', 'Property Damage', 'Other']
      .map(c => `<option value="${c}" ${selCat === c ? 'selected' : ''}>${c}</option>`).join('');
    contentHtml = `
      <form onsubmit="submitSiteDeductionEntry(event, '${targetId}', '${editDed ? editDed.id : ''}')" class="space-y-3">
        <div class="p-3 rounded-xl bg-red-50 dark:bg-crimson-600/15 border border-red-200 dark:border-crimson-600/35 text-[11px] text-red-900 dark:text-red-200">
          Admin Deduction reduces the Net Payable by the client site (e.g., <strong>TDS Deduction</strong>, <strong>Theft</strong>, <strong>Threat / Security Lapse</strong>, or <strong>Penalty</strong>).
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Deduction Category *</label>
            <select id="sp-ded-cat" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-bold">
              ${catOpts}
            </select>
          </div>
          <div>
            <label class="block text-[10px] font-bold uppercase text-crimson-600 dark:text-red-400 mb-1">Deduction Amount (₹) *</label>
            <input id="sp-ded-amount" type="number" required min="${editDed ? '0' : '1'}" step="any" value="${editDed ? editDed.amount : ''}" placeholder="e.g., 2500" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-crimson-500 text-sm font-mono font-bold" />
          </div>
        </div>
        <div>
          <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Written Reason / Details by Admin *</label>
          <textarea id="sp-ded-reason" rows="2" required placeholder="e.g., 2% TDS deduction u/s 194C / Site penalty" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs">${escapeHtml(editDed?.reason || '')}</textarea>
        </div>
        <div>
          <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Date</label>
          <input id="sp-ded-date" type="date" value="${editDed?.date || getTodayDate().toLocaleDateString('en-CA')}" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-mono" />
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" onclick="closeModal('modal-site-payment')" class="px-4 py-2 rounded-xl bg-slate-100 dark:bg-obsidian-800 text-xs font-bold">Cancel</button>
          <button type="submit" class="px-5 py-2 rounded-xl bg-crimson-600 hover:bg-crimson-700 text-white text-xs font-bold shadow">${editDed ? 'Update Site Deduction' : 'Save Site Deduction'}</button>
        </div>
      </form>`;
  } else {
    const payList = (st.rec.payments || []).map(pay => `
      <div class="p-2.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 flex items-center justify-between gap-2">
        <div>
          <div class="font-bold text-emerald-800 dark:text-emerald-300">+₹${Number(pay.amount).toLocaleString('en-IN')} <span class="font-normal text-slate-500">(${escapeHtml(pay.mode || '')}${pay.refNo ? ' • ' + escapeHtml(pay.refNo) : ''})</span></div>
          <div class="text-[10.5px] text-slate-600 dark:text-slate-300">${escapeHtml(pay.notes || 'Payment received')} &bull; <span class="font-mono">${escapeHtml(pay.date || '')}</span> &bull; By: ${escapeHtml(pay.addedBy || 'Staff')}</div>
        </div>
        <div class="inline-flex items-center gap-1 shrink-0">
          <button type="button" onclick="requestEditSitePayment('${targetId}','${pay.id}')" class="px-2 py-1 rounded-lg bg-amber-100 hover:bg-amber-500 text-amber-900 hover:text-obsidian-950 dark:bg-gold-400/20 dark:text-gold-400 text-[10px] font-bold inline-flex items-center gap-1 transition" title="Edit this payment entry">
            <i data-lucide="pencil" class="w-3 h-3"></i> Edit
          </button>
          ${isAdmin ? `<button type="button" onclick="deleteSitePaymentEntry('${targetId}','payment','${pay.id}')" class="p-1.5 rounded-lg text-crimson-500 hover:bg-red-100 dark:hover:bg-crimson-600/20" title="Remove"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>` : ''}
        </div>
      </div>`).join('') || '<div class="text-slate-400 text-center py-2">No payments recorded yet.</div>';

    const dedList = (st.rec.deductions || []).map(d => `
      <div class="p-2.5 rounded-xl ${isTdsDeductionEntry(d) ? 'bg-blue-50/70 dark:bg-blue-500/10 border-blue-200 dark:border-blue-500/30' : 'bg-red-50/70 dark:bg-crimson-600/15 border-red-200 dark:border-crimson-600/30'} border flex items-center justify-between gap-2">
        <div>
          <div class="font-bold ${isTdsDeductionEntry(d) ? 'text-blue-800 dark:text-blue-300' : 'text-crimson-700 dark:text-red-300'}">-₹${Number(d.amount).toLocaleString('en-IN')} &bull; ${escapeHtml(d.category)}</div>
          <div class="text-[10.5px] text-slate-700 dark:text-slate-200">${escapeHtml(d.reason || '')} &bull; <span class="font-mono">${escapeHtml(d.date || '')}</span> &bull; By: ${escapeHtml(d.addedBy || 'Admin')}</div>
        </div>
        ${isAdmin ? `
          <div class="inline-flex items-center gap-1 shrink-0">
            <button type="button" onclick="openSitePaymentModal('${targetId}','deduction','${d.id}')" class="px-2 py-1 rounded-lg bg-amber-100 hover:bg-amber-500 text-amber-900 hover:text-obsidian-950 dark:bg-gold-400/20 dark:text-gold-400 text-[10px] font-bold inline-flex items-center gap-1 transition" title="Edit Deduction"><i data-lucide="pencil" class="w-3 h-3"></i> Edit</button>
            <button type="button" onclick="deleteSitePaymentEntry('${targetId}','deduction','${d.id}')" class="p-1.5 rounded-lg text-crimson-500 hover:bg-red-100 dark:hover:bg-crimson-600/20" title="Remove"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>
          </div>` : ''}
      </div>`).join('') || '<div class="text-slate-400 text-center py-2">No deductions recorded.</div>';

    contentHtml = `
      <div class="space-y-3">
        <div>
          <div class="text-[10px] font-extrabold uppercase text-emerald-700 dark:text-emerald-400 mb-1.5">Payments Received from Site (Click Edit to update Partial / Full Pay)</div>
          <div class="space-y-1.5">${payList}</div>
        </div>
        <div>
          <div class="text-[10px] font-extrabold uppercase text-crimson-600 dark:text-red-400 mb-1.5">TDS Cut &amp; Site Deductions</div>
          <div class="space-y-1.5">${dedList}</div>
        </div>
      </div>`;
  }

  document.getElementById('sp-modal-body').innerHTML = summaryStrip + contentHtml;
  if (mode === 'payment') {
    recalcPaymentModalTds(false, !editPay);
  }
  openModal('modal-site-payment');
}

function submitSitePaymentEntry(e, targetId, editEntryId = '') {
  e.preventDefault();
  const meta = getSitePaymentTargetMeta(targetId);
  if (!meta) return;
  const rawVal = Number(document.getElementById('sp-pay-amount').value);
  const amt = isNaN(rawVal) ? -1 : rawVal;
  if (!editEntryId && amt <= 0) { showToast('Enter a valid payment amount.', 'error'); return; }
  if (editEntryId && amt < 0) { showToast('Enter 0 or a valid payment amount.', 'error'); return; }

  const rec = getSitePaymentRecord(targetId, true, { siteId: meta.siteId, month: meta.month });
  if (meta.isDirect) {
    const dirSt = document.getElementById('sp-direct-status')?.value;
    const dirExp = document.getElementById('sp-direct-expected')?.value;
    if (dirSt) rec.manualPayStatus = dirSt;
    if (dirExp !== undefined && dirExp !== '') rec.expectedAmount = Math.max(0, Math.round(Number(dirExp) || 0));
  }

  const payDate = document.getElementById('sp-pay-date').value || getTodayDate().toLocaleDateString('en-CA');
  const tdsCut = applyModalTdsToRecord(rec, meta, payDate, false);

  const site = meta.site;
  const label = meta.billLabel;
  const payload = {
    amount: Math.round(amt),
    date: payDate,
    mode: document.getElementById('sp-pay-mode').value || 'Bank Transfer',
    refNo: document.getElementById('sp-pay-ref').value.trim(),
    notes: document.getElementById('sp-pay-notes').value.trim(),
    addedBy: currentUser.name
  };

  if (editEntryId) {
    if (amt === 0) {
      rec.payments = (rec.payments || []).filter(p => p.id !== editEntryId);
      recordPortalChange('Site Payments', `Cleared payment entry to ₹0 on ${label} (${site?.name || 'Site'})`);
      saveState();
      closeModal('modal-site-payment');
      renderSidebar();
      renderMain();
      showToast(`Payment entry cleared to ₹0 for ${label}!`, 'info');
      return;
    }
    const existing = (rec.payments || []).find(p => p.id === editEntryId);
    if (existing) Object.assign(existing, payload);
    recordPortalChange('Site Payments', `Edited payment to ₹${Math.round(amt).toLocaleString('en-IN')}${tdsCut > 0 ? ' (TDS -₹' + tdsCut.toLocaleString('en-IN') + ')' : ''} on ${label} (${site?.name || 'Site'})`);
    saveState();
    closeModal('modal-site-payment');
    renderSidebar();
    renderMain();
    showToast(`Payment updated to ₹${Math.round(amt).toLocaleString('en-IN')}${tdsCut > 0 ? ' (TDS Cut ₹' + tdsCut.toLocaleString('en-IN') + ')' : ''} for ${label}!`, 'success');
  } else {
    rec.payments.push({ id: `rcv-${Date.now()}`, ...payload });
    recordPortalChange('Site Payments', `Recorded ₹${Math.round(amt).toLocaleString('en-IN')}${tdsCut > 0 ? ' (TDS -₹' + tdsCut.toLocaleString('en-IN') + ')' : ''} payment for ${label} (${site?.name || 'Site'})`);
    saveState();
    closeModal('modal-site-payment');
    renderSidebar();
    renderMain();
    showToast(`Recorded ₹${Math.round(amt).toLocaleString('en-IN')}${tdsCut > 0 ? ' + TDS Cut ₹' + tdsCut.toLocaleString('en-IN') : ''} for ${label}!`, 'success');
  }
}

function submitSiteDeductionEntry(e, targetId, editEntryId = '') {
  e.preventDefault();
  if (currentUser.role !== 'admin') { showToast('Only Admin can add site deductions.', 'error'); return; }
  const meta = getSitePaymentTargetMeta(targetId);
  if (!meta) return;
  const rawVal = Number(document.getElementById('sp-ded-amount').value);
  const amt = isNaN(rawVal) ? -1 : rawVal;
  if (!editEntryId && amt <= 0) { showToast('Enter a valid deduction amount.', 'error'); return; }
  if (editEntryId && amt < 0) { showToast('Enter 0 or a valid deduction amount.', 'error'); return; }
  const cat = document.getElementById('sp-ded-cat').value || 'Other';
  const reason = document.getElementById('sp-ded-reason').value.trim();
  const rec = getSitePaymentRecord(targetId, true, { siteId: meta.siteId, month: meta.month });
  const site = meta.site;
  const label = meta.billLabel;
  const payload = {
    category: cat,
    amount: Math.round(amt),
    reason,
    date: document.getElementById('sp-ded-date').value || getTodayDate().toLocaleDateString('en-CA'),
    addedBy: currentUser.name
  };

  if (editEntryId) {
    if (amt === 0) {
      rec.deductions = (rec.deductions || []).filter(d => d.id !== editEntryId);
      recordPortalChange('Site Payments', `Cleared deduction to ₹0 on ${label} (${site?.name || 'Site'})`);
      saveState();
      closeModal('modal-site-payment');
      renderSidebar();
      renderMain();
      showToast(`Deduction cleared to ₹0 for ${label}!`, 'info');
      return;
    }
    const existing = (rec.deductions || []).find(d => d.id === editEntryId);
    if (existing) Object.assign(existing, payload);
    recordPortalChange('Site Payments', `Edited ${cat} deduction (-₹${Math.round(amt).toLocaleString('en-IN')}) on ${label} (${site?.name || 'Site'})`);
    saveState();
    closeModal('modal-site-payment');
    renderSidebar();
    renderMain();
    showToast(`Deduction updated (${cat}: -₹${Math.round(amt).toLocaleString('en-IN')}) for ${label}!`, 'success');
  } else {
    rec.deductions.push({ id: `ded-${Date.now()}`, ...payload });
    recordPortalChange('Site Payments', `Logged ${cat} deduction (-₹${Math.round(amt).toLocaleString('en-IN')}) on ${label} (${site?.name || 'Site'})`);
    saveState();
    closeModal('modal-site-payment');
    renderSidebar();
    renderMain();
    showToast(`Deduction (${cat}: -₹${Math.round(amt).toLocaleString('en-IN')}) saved for ${label}!`, 'success');
  }
}

function deleteSitePaymentEntry(targetId, kind, entryId) {
  if (currentUser.role !== 'admin') return;
  if (!confirm(`Delete this ${kind} entry permanently?`)) return;
  const rec = getSitePaymentRecord(targetId, false);
  if (!rec) return;
  if (kind === 'payment') rec.payments = (rec.payments || []).filter(x => x.id !== entryId);
  else rec.deductions = (rec.deductions || []).filter(x => x.id !== entryId);
  recordPortalChange('Site Payments', `Removed ${kind} entry from site payment ledger`);
  saveState();
  renderSidebar();
  renderMain();
  openSitePaymentModal(targetId, 'history');
  showToast(`${kind === 'payment' ? 'Payment' : 'Deduction'} entry removed.`, 'info');
}

// =========================================================================
// OFFICIAL LETTERHEAD PAYMENT & OUTSTANDING SUMMARY STUDIO (PER-SITE OR ALL SITES)
// =========================================================================
let spLhState = {
  siteId: 'ALL',
  month: 'ALL',
  status: 'ALL',
  refNo: '',
  issueDate: '',
  customSubject: '',
  note: '',
  showBank: true,
  showBillTable: true,
  marks: { stamp: true, ceo: true, accountant: false, signature: false, blankCeo: false, blankAccountant: false, blankSignature: false, grayscale: false }
};

function openSitePayLetterheadModal(prefillSiteId = 'ALL', prefillMonth = 'ALL') {
  ensureStateCollections(state);
  const today = getTodayDate();
  const dd = String(today.getDate()).padStart(2, '0');
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const yyyy = today.getFullYear();

  spLhState.siteId = prefillSiteId || 'ALL';
  spLhState.month = prefillMonth || 'ALL';
  spLhState.status = 'ALL';
  spLhState.refNo = `NCSS/ACCTS/SOA/${yyyy}/${mm}${dd}`;
  spLhState.issueDate = `${dd}-${mm}-${yyyy}`;
  spLhState.customSubject = '';
  spLhState.note = 'With reference to the security services rendered by Navjawan Commando Security Services Pvt. Ltd. (OPC), please find below the verified Statement of Account detailing billed amounts, TDS/deductions, payments received, and the balance amount left to pay. We kindly request you to release the pending balance at the earliest.';
  spLhState.showBank = true;
  spLhState.showBillTable = true;

  // Populate site dropdown
  const siteSel = document.getElementById('sp-lh-site');
  if (siteSel) {
    const accSites = getAccessibleSites();
    siteSel.innerHTML = `<option value="ALL">${isBranchIncharge() ? 'All My Branch Sites (Consolidated)' : 'All Client Sites (Consolidated Statement)'}</option>` +
      accSites.map(s => `<option value="${s.id}" ${spLhState.siteId === s.id ? 'selected' : ''}>${escapeHtml(s.name)} (${escapeHtml(s.city || '')})</option>`).join('');
    siteSel.value = spLhState.siteId;
  }

  // Populate month dropdown
  const monthsSet = new Set();
  (state.invoices || []).forEach(i => i.month && monthsSet.add(i.month));
  (state.sitePayments || []).forEach(r => r.month && monthsSet.add(r.month));
  const sortedMonths = [...monthsSet].sort((a, b) => b.localeCompare(a));
  const monthSel = document.getElementById('sp-lh-month');
  if (monthSel) {
    monthSel.innerHTML = `<option value="ALL">All Months (Full History)</option>` +
      sortedMonths.map(ym => `<option value="${ym}" ${spLhState.month === ym ? 'selected' : ''}>${formatMonthLabel(ym)}</option>`).join('');
    monthSel.value = spLhState.month;
  }

  const stSel = document.getElementById('sp-lh-status');
  if (stSel) stSel.value = spLhState.status;
  const refEl = document.getElementById('sp-lh-refno');
  if (refEl) refEl.value = spLhState.refNo;
  const dtEl = document.getElementById('sp-lh-date');
  if (dtEl) dtEl.value = spLhState.issueDate;
  const subEl = document.getElementById('sp-lh-subject');
  if (subEl) subEl.value = spLhState.customSubject;
  const noteEl = document.getElementById('sp-lh-note');
  if (noteEl) noteEl.value = spLhState.note;
  const bkEl = document.getElementById('sp-lh-show-bank');
  if (bkEl) bkEl.checked = spLhState.showBank;
  const btEl = document.getElementById('sp-lh-show-bills');
  if (btEl) btEl.checked = spLhState.showBillTable;

  syncSpLhMarks(false);
  renderSitePayLetterheadPreview();
  openModal('modal-sitepay-letterhead');
}

function syncSpLhMarks(rerender = true) {
  const blank = Boolean(document.getElementById('sp-lh-opt-blank')?.checked);
  spLhState.marks = {
    stamp: Boolean(document.getElementById('sp-lh-opt-stamp')?.checked),
    ceo: !blank && Boolean(document.getElementById('sp-lh-opt-ceo')?.checked),
    accountant: !blank && Boolean(document.getElementById('sp-lh-opt-acc')?.checked),
    signature: !blank && Boolean(document.getElementById('sp-lh-opt-sig')?.checked),
    blankCeo: blank && Boolean(document.getElementById('sp-lh-opt-ceo')?.checked),
    blankAccountant: blank && Boolean(document.getElementById('sp-lh-opt-acc')?.checked),
    blankSignature: blank && (!document.getElementById('sp-lh-opt-ceo')?.checked || Boolean(document.getElementById('sp-lh-opt-sig')?.checked)),
    grayscale: Boolean(document.getElementById('sp-lh-opt-bw')?.checked)
  };
  if (rerender) renderSitePayLetterheadPreview();
}

function getSitePayLetterheadDataset() {
  const allowedIds = getUserAllowedSiteIds();
  const allInvoices = (state.invoices || []).filter(i => allowedIds.has(i.siteId));
  const invIdSet = new Set(allInvoices.map(i => i.id));
  const allDirectRecs = (state.sitePayments || []).filter(r =>
    (r.isDirect || String(r.invoiceId || '').startsWith('direct-')) &&
    allowedIds.has(r.siteId) &&
    !invIdSet.has(r.invoiceId) &&
    ((r.payments || []).length > 0 || (r.deductions || []).length > 0)
  );

  let rows = [
    ...allInvoices.map(inv => ({
      isDirect: false,
      billNo: inv.billNo,
      date: inv.date || '',
      siteId: inv.siteId,
      month: inv.month,
      gstApplied: Boolean(inv.gstApplied),
      st: getInvoicePaymentStats(inv)
    })),
    ...allDirectRecs.map(rec => ({
      isDirect: true,
      billNo: 'Direct Receipt',
      date: (rec.payments && rec.payments[rec.payments.length - 1]?.date) || '',
      siteId: rec.siteId,
      month: rec.month,
      gstApplied: false,
      st: getDirectSitePaymentStats(rec)
    }))
  ].sort((a, b) => (a.month || '').localeCompare(b.month || ''));

  rows = rows.filter(r => {
    if (spLhState.siteId !== 'ALL' && r.siteId !== spLhState.siteId) return false;
    if (spLhState.month !== 'ALL' && r.month !== spLhState.month) return false;
    if (spLhState.status === 'PENDING' && r.st.balance <= 0) return false;
    if (spLhState.status === 'Full Paid' && r.st.status !== 'Full Paid') return false;
    return true;
  });

  const totals = { billed: 0, tds: 0, otherDed: 0, totalDed: 0, net: 0, paid: 0, balance: 0 };
  rows.forEach(r => {
    totals.billed += r.st.billed;
    totals.tds += r.st.tdsDeductions || 0;
    totals.otherDed += r.st.otherDeductions || 0;
    totals.totalDed += r.st.totalDeductions;
    totals.net += r.st.netCollectible;
    totals.paid += r.st.totalPaid;
    totals.balance += r.st.balance;
  });

  // Site-wise aggregation for All-Sites view
  const siteGroups = (state.sites || []).map(s => {
    const sr = rows.filter(r => r.siteId === s.id);
    let billed = 0, tds = 0, otherDed = 0, net = 0, paid = 0, balance = 0;
    sr.forEach(r => {
      billed += r.st.billed;
      tds += r.st.tdsDeductions || 0;
      otherDed += r.st.otherDeductions || 0;
      net += r.st.netCollectible;
      paid += r.st.totalPaid;
      balance += r.st.balance;
    });
    return { site: s, count: sr.length, billed, tds, otherDed, net, paid, balance };
  }).filter(g => spLhState.siteId === 'ALL' ? g.count > 0 : g.site.id === spLhState.siteId);

  return { rows, totals, siteGroups };
}

function renderSitePayLetterheadPreview() {
  const area = document.getElementById('sitepay-letterhead-print-area');
  if (!area) return;
  const isAll = spLhState.siteId === 'ALL';
  const site = isAll ? null : (state.sites || []).find(s => s.id === spLhState.siteId);
  const periodLbl = spLhState.month === 'ALL' ? 'All Billing Periods' : formatMonthLabel(spLhState.month);
  const { rows, totals, siteGroups } = getSitePayLetterheadDataset();
  const tdsCfg = site ? getSiteTdsConfig(site) : null;

  const subEl = document.getElementById('sp-lh-modal-sub');
  if (subEl) {
    subEl.textContent = `${isAll ? 'All Client Sites (Consolidated)' : (site?.name || 'Site')} • ${periodLbl} • Amount Left to Pay: ₹${totals.balance.toLocaleString('en-IN')}`;
  }

  const docHeading = isAll
    ? 'CONSOLIDATED PAYMENT &amp; OUTSTANDING SUMMARY'
    : 'STATEMENT OF ACCOUNT &amp; PAYMENT SUMMARY';

  const autoSubject = isAll
    ? `Consolidated Client Billing, TDS Deduction & Outstanding Payment Summary (${periodLbl})`
    : `Statement of Account & Outstanding Balance Payment — ${site?.name || 'Client Site'} (${periodLbl})`;
  const subjectText = (spLhState.customSubject || '').trim() || autoSubject;

  const addresseeHtml = isAll
    ? `<div class="mb-3 p-3 rounded-lg bg-slate-50 border border-slate-300 flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
        <div>
          <div class="text-[10px] font-bold uppercase text-slate-500">Document Scope</div>
          <div class="font-extrabold text-slate-900">All Client Sites Consolidated Ledger (${siteGroups.length} Active Site${siteGroups.length === 1 ? '' : 's'})</div>
        </div>
        <div class="text-right">
          <div class="text-[10px] font-bold uppercase text-slate-500">Period Covered</div>
          <div class="font-extrabold text-slate-900">${escapeHtml(periodLbl)}</div>
        </div>
      </div>`
    : `<div class="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div class="text-[12px] leading-snug">
          <div class="font-bold text-slate-800">To,</div>
          <div class="font-extrabold text-slate-950 uppercase">${escapeHtml(site?.managerName || 'THE SITE INCHARGE / ACCOUNTS MANAGER')}</div>
          <div class="font-bold text-slate-900">${escapeHtml(site?.name || '')}</div>
          <div class="text-[11px] text-slate-700 whitespace-pre-line">${escapeHtml(site?.address || site?.city || '')}</div>
          ${site?.gstin ? `<div class="text-[11px] font-mono font-bold text-slate-800 mt-0.5">Client GSTIN: ${escapeHtml(site.gstin)}</div>` : ''}
        </div>
        ${tdsCfg?.enabled ? `
          <div class="px-3 py-1.5 rounded-lg bg-blue-50 border border-blue-300 text-[10.5px] text-blue-900 font-bold text-right">
            <div>GST Company TDS Rule</div>
            <div class="font-mono text-xs">${tdsCfg.rate}% on ${tdsCfg.base === 'gross' ? 'Gross Total' : 'Taxable Value'}</div>
          </div>` : ''}
      </div>`;

  // Site-Wise Consolidated Table (for All Sites mode)
  const siteSummaryTableHtml = isAll ? `
    <div class="mb-4">
      <div class="text-[11px] font-extrabold uppercase tracking-wide text-slate-800 mb-1.5">A. Site-Wise Outstanding Payment Summary</div>
      <table class="w-full border-collapse text-[10.5px] ncss-bill-table">
        <thead>
          <tr class="bg-slate-900 text-white">
            <th class="px-2 py-1.5 text-center w-8">#</th>
            <th class="px-2 py-1.5 text-left">Client Site</th>
            <th class="px-2 py-1.5 text-center">Bills</th>
            <th class="px-2 py-1.5 text-right">Billed (₹)</th>
            <th class="px-2 py-1.5 text-right">TDS Cut (₹)</th>
            <th class="px-2 py-1.5 text-right">Other Ded. (₹)</th>
            <th class="px-2 py-1.5 text-right">Net Payable (₹)</th>
            <th class="px-2 py-1.5 text-right">Received (₹)</th>
            <th class="px-2 py-1.5 text-right">Left to Pay (₹)</th>
          </tr>
        </thead>
        <tbody>
          ${siteGroups.map((g, i) => `
            <tr class="${i % 2 === 1 ? 'bg-slate-50' : ''}">
              <td class="px-2 py-1.5 text-center font-mono">${i + 1}</td>
              <td class="px-2 py-1.5 font-bold">${escapeHtml(g.site.name)}${g.site.gstin ? ` <span class="text-[9px] font-mono text-slate-500">(${escapeHtml(g.site.gstin)})</span>` : ''}</td>
              <td class="px-2 py-1.5 text-center font-mono">${g.count}</td>
              <td class="px-2 py-1.5 text-right font-mono">${g.billed.toLocaleString('en-IN')}</td>
              <td class="px-2 py-1.5 text-right font-mono text-blue-800">${g.tds > 0 ? '-' + g.tds.toLocaleString('en-IN') : '0'}</td>
              <td class="px-2 py-1.5 text-right font-mono text-crimson-700">${g.otherDed > 0 ? '-' + g.otherDed.toLocaleString('en-IN') : '0'}</td>
              <td class="px-2 py-1.5 text-right font-mono font-bold">${g.net.toLocaleString('en-IN')}</td>
              <td class="px-2 py-1.5 text-right font-mono text-emerald-700 font-bold">${g.paid.toLocaleString('en-IN')}</td>
              <td class="px-2 py-1.5 text-right font-mono font-extrabold ${g.balance > 0 ? 'text-crimson-700 bg-amber-50' : 'text-emerald-700'}">${g.balance.toLocaleString('en-IN')}</td>
            </tr>`).join('') || '<tr><td colspan="9" class="px-3 py-4 text-center text-slate-500">No billing records found for the selected filter.</td></tr>'}
          <tr class="bg-slate-200 font-extrabold">
            <td colspan="2" class="px-2 py-1.5 text-right uppercase">Grand Total</td>
            <td class="px-2 py-1.5 text-center font-mono">${rows.length}</td>
            <td class="px-2 py-1.5 text-right font-mono">₹${totals.billed.toLocaleString('en-IN')}</td>
            <td class="px-2 py-1.5 text-right font-mono text-blue-900">-₹${totals.tds.toLocaleString('en-IN')}</td>
            <td class="px-2 py-1.5 text-right font-mono text-crimson-700">-₹${totals.otherDed.toLocaleString('en-IN')}</td>
            <td class="px-2 py-1.5 text-right font-mono">₹${totals.net.toLocaleString('en-IN')}</td>
            <td class="px-2 py-1.5 text-right font-mono text-emerald-800">₹${totals.paid.toLocaleString('en-IN')}</td>
            <td class="px-2 py-1.5 text-right font-mono text-crimson-700">₹${totals.balance.toLocaleString('en-IN')}</td>
          </tr>
        </tbody>
      </table>
    </div>` : '';

  // Detailed Bill-Wise Table
  const billTableHtml = spLhState.showBillTable ? `
    <div class="mb-4">
      <div class="text-[11px] font-extrabold uppercase tracking-wide text-slate-800 mb-1.5">${isAll ? 'B. Detailed Bill-Wise Payment &amp; Balance Ledger' : 'Bill-Wise Payment, TDS &amp; Outstanding Balance Details'}</div>
      <table class="w-full border-collapse text-[10px] ncss-bill-table">
        <thead>
          <tr class="bg-slate-900 text-white">
            <th class="px-1.5 py-1.5 text-center w-7">#</th>
            <th class="px-1.5 py-1.5 text-left">Invoice No. / Date</th>
            ${isAll ? '<th class="px-1.5 py-1.5 text-left">Site</th>' : ''}
            <th class="px-1.5 py-1.5 text-left">Month</th>
            <th class="px-1.5 py-1.5 text-right">Billed (₹)</th>
            <th class="px-1.5 py-1.5 text-right">TDS Cut (₹)</th>
            <th class="px-1.5 py-1.5 text-right">Other Ded. (₹)</th>
            <th class="px-1.5 py-1.5 text-right">Net Payable (₹)</th>
            <th class="px-1.5 py-1.5 text-right">Received (₹)</th>
            <th class="px-1.5 py-1.5 text-right">Amount Left (₹)</th>
            <th class="px-1.5 py-1.5 text-center">Status</th>
          </tr>
        </thead>
        <tbody>
          ${rows.map((r, idx) => {
            const st = r.st;
            const sObj = (state.sites || []).find(x => x.id === r.siteId);
            return `
              <tr class="${idx % 2 === 1 ? 'bg-slate-50' : ''}">
                <td class="px-1.5 py-1.5 text-center font-mono">${idx + 1}</td>
                <td class="px-1.5 py-1.5">
                  <div class="font-mono font-bold">${escapeHtml(r.billNo)}</div>
                  ${r.date ? `<div class="text-[9px] text-slate-500">${escapeHtml(r.date)}</div>` : ''}
                </td>
                ${isAll ? `<td class="px-1.5 py-1.5 font-semibold">${escapeHtml(sObj?.name || '')}</td>` : ''}
                <td class="px-1.5 py-1.5">${formatMonthLabel(r.month)}</td>
                <td class="px-1.5 py-1.5 text-right font-mono">${st.billed.toLocaleString('en-IN')}</td>
                <td class="px-1.5 py-1.5 text-right font-mono text-blue-800">${st.tdsDeductions > 0 ? '-' + st.tdsDeductions.toLocaleString('en-IN') : '0'}</td>
                <td class="px-1.5 py-1.5 text-right font-mono text-crimson-700">${st.otherDeductions > 0 ? '-' + st.otherDeductions.toLocaleString('en-IN') : '0'}</td>
                <td class="px-1.5 py-1.5 text-right font-mono font-bold">${st.netCollectible.toLocaleString('en-IN')}</td>
                <td class="px-1.5 py-1.5 text-right font-mono text-emerald-700 font-bold">${st.totalPaid.toLocaleString('en-IN')}</td>
                <td class="px-1.5 py-1.5 text-right font-mono font-extrabold ${st.balance > 0 ? 'text-crimson-700 bg-amber-50' : 'text-emerald-700'}">${st.balance.toLocaleString('en-IN')}</td>
                <td class="px-1.5 py-1.5 text-center font-bold">${escapeHtml(st.status)}</td>
              </tr>`;
          }).join('') || `<tr><td colspan="${isAll ? 11 : 10}" class="px-3 py-4 text-center text-slate-500">No records match the current filter.</td></tr>`}
          <tr class="bg-slate-200 font-extrabold">
            <td colspan="${isAll ? 4 : 3}" class="px-2 py-1.5 text-right uppercase">Total (${rows.length} Record${rows.length === 1 ? '' : 's'})</td>
            <td class="px-1.5 py-1.5 text-right font-mono">₹${totals.billed.toLocaleString('en-IN')}</td>
            <td class="px-1.5 py-1.5 text-right font-mono text-blue-900">-₹${totals.tds.toLocaleString('en-IN')}</td>
            <td class="px-1.5 py-1.5 text-right font-mono text-crimson-700">-₹${totals.otherDed.toLocaleString('en-IN')}</td>
            <td class="px-1.5 py-1.5 text-right font-mono">₹${totals.net.toLocaleString('en-IN')}</td>
            <td class="px-1.5 py-1.5 text-right font-mono text-emerald-800">₹${totals.paid.toLocaleString('en-IN')}</td>
            <td class="px-1.5 py-1.5 text-right font-mono text-crimson-700">₹${totals.balance.toLocaleString('en-IN')}</td>
            <td class="px-1.5 py-1.5 text-center">${totals.balance === 0 ? 'CLEAR' : 'DUE'}</td>
          </tr>
        </tbody>
      </table>
    </div>` : '';

  const bankBoxHtml = spLhState.showBank ? `
    <div class="mt-3 p-3 rounded-lg border border-slate-400 bg-slate-50 text-[11px] leading-snug">
      <div class="font-extrabold uppercase text-slate-900 mb-1 border-b border-slate-300 pb-0.5">Company Bank Details for NEFT / RTGS / Cheque Remittance</div>
      <div class="grid grid-cols-2 gap-x-4 gap-y-0.5">
        <div>Beneficiary Name: <strong>Navjawan Commando Security Services Pvt. Ltd. (OPC)</strong></div>
        <div>Bank &amp; Branch: <strong>${escapeHtml(DEFAULT_BANK.bankName)}</strong></div>
        <div>Account No.: <strong class="font-mono">${escapeHtml(DEFAULT_BANK.acNo)}</strong></div>
        <div>IFSC Code: <strong class="font-mono">${escapeHtml(DEFAULT_BANK.ifsc)}</strong></div>
        <div>PAN No.: <strong class="font-mono">${escapeHtml(DEFAULT_BANK.pan)}</strong></div>
        <div>Company GSTIN: <strong class="font-mono">${escapeHtml(DEFAULT_BANK.companyGstin)}</strong></div>
      </div>
    </div>` : '';

  const bodyInnerHtml = `
    ${addresseeHtml}

    <div class="mb-3 text-[12px]">
      <strong>Subject:</strong> <span class="underline font-bold">${escapeHtml(subjectText)}</span>
    </div>

    <p class="mb-3 text-[11.5px] leading-relaxed text-justify">
      ${escapeHtml(spLhState.note || '')}
    </p>

    <!-- Financial Highlight Box: Amount Left to Pay -->
    <div class="grid grid-cols-5 gap-2 mb-3 text-center">
      <div class="p-2 rounded border border-slate-300 bg-slate-50">
        <div class="text-[9px] font-bold uppercase text-slate-500">Total Billed</div>
        <div class="font-mono font-extrabold text-xs text-slate-900">₹${totals.billed.toLocaleString('en-IN')}</div>
      </div>
      <div class="p-2 rounded border border-blue-300 bg-blue-50">
        <div class="text-[9px] font-bold uppercase text-blue-800">TDS Deducted</div>
        <div class="font-mono font-extrabold text-xs text-blue-900">-₹${totals.tds.toLocaleString('en-IN')}</div>
      </div>
      <div class="p-2 rounded border border-slate-300 bg-slate-50">
        <div class="text-[9px] font-bold uppercase text-slate-600">Net Payable</div>
        <div class="font-mono font-extrabold text-xs text-slate-900">₹${totals.net.toLocaleString('en-IN')}</div>
      </div>
      <div class="p-2 rounded border border-emerald-300 bg-emerald-50">
        <div class="text-[9px] font-bold uppercase text-emerald-800">Total Received</div>
        <div class="font-mono font-extrabold text-xs text-emerald-800">₹${totals.paid.toLocaleString('en-IN')}</div>
      </div>
      <div class="p-2 rounded border-2 border-slate-900 bg-amber-100">
        <div class="text-[9px] font-extrabold uppercase text-slate-900">Amount Left to Pay</div>
        <div class="font-mono font-extrabold text-sm text-crimson-700">₹${totals.balance.toLocaleString('en-IN')}</div>
      </div>
    </div>

    <div class="mb-4 px-3 py-2 rounded border border-amber-400 bg-amber-50 text-[11px]">
      <strong>Total Balance Outstanding (In Words):</strong>
      <span class="font-bold text-slate-950">Rupees ${escapeHtml(numberToIndianWords(totals.balance))}</span>
      ${totals.tds > 0 ? `<span class="text-[10px] text-slate-600"> (Note: TDS deducted ₹${totals.tds.toLocaleString('en-IN')} — kindly issue Form 16A certificate upon deposit.)</span>` : ''}
    </div>

    ${siteSummaryTableHtml}
    ${billTableHtml}
    ${bankBoxHtml}

    <div class="mt-3 text-[11px] text-slate-700">
      Thanking you and assuring you of our best security services at all times.
    </div>`;

  const shellHtml = buildNCSSLetterheadShell(
    escapeHtml(spLhState.refNo || 'NCSS/ACCTS/SOA'),
    escapeHtml(spLhState.issueDate || ''),
    docHeading,
    bodyInnerHtml,
    spLhState.marks
  );

  area.className = `bg-white text-slate-900 rounded-xl shadow-xl ${spLhState.marks.grayscale ? 'ncss-grayscale-mode' : ''}`;
  area.innerHTML = shellHtml;
}

function printSitePayLetterheadPDF() {
  const el = document.getElementById('sitepay-letterhead-print-area');
  const site = spLhState.siteId === 'ALL' ? null : (state.sites || []).find(s => s.id === spLhState.siteId);
  const tag = site ? site.name : 'All_Sites';
  ncssPrintElementOnce(el, {
    orientation: 'portrait',
    margin: '6mm',
    docTitle: `NCSS_Payment_Summary_Letterhead_${tag}_${spLhState.month === 'ALL' ? 'All_Months' : spLhState.month}`
  });
}

async function downloadSitePayLetterheadJPG() {
  const el = document.getElementById('sitepay-letterhead-print-area');
  const site = spLhState.siteId === 'ALL' ? null : (state.sites || []).find(s => s.id === spLhState.siteId);
  const tag = site ? site.name.replace(/[^a-z0-9]+/gi, '_') : 'All_Sites';
  const pTag = spLhState.month === 'ALL' ? 'All_Months' : spLhState.month;
  await downloadElementAsJPG(el, `NCSS_Payment_Summary_Letterhead_${tag}_${pTag}`, { expandWidth: true, minWidth: 960 });
}

async function exportSitePaymentsExcel() {
  if (__ncssActiveExports.has('site_pay_excel')) { showToast('Export already running — please wait.', 'info'); return; }
  __ncssActiveExports.add('site_pay_excel');
  setTimeout(() => __ncssActiveExports.delete('site_pay_excel'), 3000);
  if (!(await ncssEnsureExcelJS())) { showToast('ExcelJS failed to load. Check internet connection.', 'error'); return; }
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Site Payment Tracker');
  ws.mergeCells('A1:K1');
  ws.getCell('A1').value = 'N.C.S.S. PVT. LTD. (OPC) — SITE-WISE PAYMENT, TDS & DEDUCTION TRACKER';
  ws.getCell('A1').font = { size: 13, bold: true, color: { argb: 'FFF5B82E' } };
  ws.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0B1120' } };
  ws.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getRow(1).height = 26;

  const headers = ['Invoice No.', 'Site Name', 'Month', 'Whole Billed (₹)', 'TDS Cut (₹)', 'Other Deductions (₹)', 'Deduction Reasons', 'Net Payable (₹)', 'Paid by Site (₹)', 'Amount Left (₹)', 'Status'];
  const hRow = ws.getRow(3);
  headers.forEach((h, i) => {
    const c = hRow.getCell(i + 1);
    c.value = h;
    c.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
    c.alignment = { horizontal: 'center', vertical: 'middle' };
  });

  let rowIdx = 4;
  const expInvIdSet = new Set((state.invoices || []).map(i => i.id));
  (state.invoices || []).forEach(inv => {
    if (spFilterSite !== 'ALL' && inv.siteId !== spFilterSite) return;
    if (spFilterMonth !== 'ALL' && inv.month !== spFilterMonth) return;
    const st = getInvoicePaymentStats(inv);
    if (spFilterStatus !== 'ALL' && st.status !== spFilterStatus) return;
    const site = state.sites.find(s => s.id === inv.siteId);
    const reasons = (st.rec.deductions || []).map(d => `${d.category}: ₹${d.amount} (${d.reason || ''})`).join('; ');
    const r = ws.getRow(rowIdx++);
    [inv.billNo, site?.name || 'Site', formatMonthLabel(inv.month), st.billed, st.tdsDeductions || 0, st.otherDeductions || 0, reasons || 'None', st.netCollectible, st.totalPaid, st.balance, st.status].forEach((v, i) => {
      r.getCell(i + 1).value = v;
    });
  });
  (state.sitePayments || []).forEach(rec => {
    if (!(rec.isDirect || String(rec.invoiceId || '').startsWith('direct-'))) return;
    if (expInvIdSet.has(rec.invoiceId)) return;
    if ((rec.payments || []).length === 0 && (rec.deductions || []).length === 0) return;
    if (spFilterSite !== 'ALL' && rec.siteId !== spFilterSite) return;
    if (spFilterMonth !== 'ALL' && rec.month !== spFilterMonth) return;
    const st = getDirectSitePaymentStats(rec);
    if (spFilterStatus !== 'ALL' && st.status !== spFilterStatus) return;
    const site = state.sites.find(s => s.id === rec.siteId);
    const reasons = (st.rec.deductions || []).map(d => `${d.category}: ₹${d.amount} (${d.reason || ''})`).join('; ');
    const r = ws.getRow(rowIdx++);
    ['Direct Client Receipt', site?.name || 'Site', formatMonthLabel(rec.month), st.billed, st.tdsDeductions || 0, st.otherDeductions || 0, reasons || 'None', st.netCollectible, st.totalPaid, st.balance, st.status].forEach((v, i) => {
      r.getCell(i + 1).value = v;
    });
  });
  ws.columns.forEach(col => { col.width = 17; });
  ws.getColumn(2).width = 28;
  ws.getColumn(7).width = 36;

  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  if (ncssDownloadBlobOnce(blob, `NCSS_Site_Payment_Tracker_${getTodayDate().toLocaleDateString('en-CA')}.xlsx`)) {
    showToast('Site Payment Tracker Excel (with TDS breakdown) downloaded!', 'success');
  }
}

// =========================================================================
// MODULE 3: ALL-SITE SUMMARY (CATEGORIZED EPF/ESIC/GST/SALARY + COMPANY MONEY LEFT MONTHLY & YEARLY + SEPARATE PDF/JPG)
// =========================================================================
function collectAllSummaryMonthsAndYears() {
  const monthSet = new Set();
  (state.invoices || []).forEach(i => i.month && monthSet.add(i.month));
  (state.paymentSheets || []).forEach(ps => ps.month && monthSet.add(ps.month));
  (state.advances || []).forEach(a => {
    if (a.takenMonth) monthSet.add(a.takenMonth);
    if (a.deductMonth) monthSet.add(a.deductMonth);
  });
  (state.companyExpenses || []).forEach(ex => ex.month && monthSet.add(ex.month));
  monthSet.add(ymString(getTodayDate()));
  const months = Array.from(monthSet).sort().reverse();
  const curYr = getTodayDate().getFullYear();
  const yearSet = new Set(months.map(m => m.slice(0, 4)));
  [2025, 2026, 2027, 2028, curYr, curYr + 1].forEach(y => yearSet.add(String(y)));
  const years = Array.from(yearSet).sort().reverse();
  return { months, years };
}

function expandMonthRange(fromYM, toYM) {
  if (!fromYM || !toYM) return [];
  let start = fromYM <= toYM ? fromYM : toYM;
  let end = fromYM <= toYM ? toYM : fromYM;
  const list = [];
  let cur = start;
  let guard = 0;
  while (cur <= end && guard < 60) {
    list.push(cur);
    cur = shiftMonth(cur, 1);
    guard++;
  }
  return list;
}

function getSummaryPeriodMeta(periodKey) {
  if (!periodKey || periodKey === 'ALL') {
    return { label: 'All Time (All Months)', fileTag: 'All_Months', monthList: null };
  }
  if (periodKey.startsWith('YEAR:')) {
    const yr = periodKey.slice(5);
    const list = [];
    for (let m = 1; m <= 12; m++) list.push(`${yr}-${String(m).padStart(2, '0')}`);
    return { label: `Whole Year ${yr} (Jan – Dec ${yr})`, fileTag: `Year_${yr}`, monthList: list };
  }
  if (periodKey.startsWith('FY:')) {
    const y = Number(periodKey.slice(3)) || getTodayDate().getFullYear();
    const list = expandMonthRange(`${y}-04`, `${y + 1}-03`);
    return { label: `Accounting Year FY ${y}-${String(y + 1).slice(-2)} (Apr ${y} – Mar ${y + 1})`, fileTag: `FY_${y}_${y + 1}`, monthList: list };
  }
  if (periodKey.startsWith('RANGE:')) {
    const parts = periodKey.slice(6).split(':');
    const from = parts[0] || summaryFromMonth;
    const to = parts[1] || summaryToMonth;
    const lo = from <= to ? from : to;
    const hi = from <= to ? to : from;
    const list = expandMonthRange(lo, hi);
    return {
      label: `Accounting Period (${formatMonthLabel(lo)} – ${formatMonthLabel(hi)})`,
      fileTag: `${lo}_to_${hi}`,
      monthList: list
    };
  }
  return { label: formatMonthLabel(periodKey), fileTag: periodKey, monthList: [periodKey] };
}

function getActiveTopSummaryPeriodKey() {
  if (summaryRangeMode === 'month') {
    return (summaryMonthFilter && summaryMonthFilter !== 'ALL') ? summaryMonthFilter : ymString(getTodayDate());
  }
  if (summaryRangeMode === 'year') return `YEAR:${summarySelectedYear}`;
  if (summaryRangeMode === 'fy') return `FY:${summarySelectedFY}`;
  if (summaryRangeMode === 'custom') return `RANGE:${summaryFromMonth}:${summaryToMonth}`;
  return 'ALL';
}

function getActiveBottomSummaryPeriodKey() {
  if (summaryPeriodMode === 'yearly') return `YEAR:${summarySelectedYear}`;
  if (summaryPeriodMode === 'fy') return `FY:${summarySelectedFY}`;
  if (summaryPeriodMode === 'custom') return `RANGE:${summaryFromMonth}:${summaryToMonth}`;
  return summaryProfitMonth;
}

function setSummaryAccountingPreset(fromYM, toYM) {
  summaryRangeMode = 'custom';
  summaryPeriodMode = 'custom';
  summaryFromMonth = fromYM;
  summaryToMonth = toYM;
  renderMain();
}

// Core Aggregator for any period filter: 'ALL' | 'YYYY-MM' | 'YEAR:YYYY' | 'FY:YYYY' | 'RANGE:YYYY-MM:YYYY-MM'
function computeCategorizedFinancials(periodKey, billTypeFilter = 'ALL') {
  ensureStateCollections(state);
  const matchMonth = (ym) => {
    if (!ym) return false;
    if (!periodKey || periodKey === 'ALL') return true;
    if (periodKey.startsWith('YEAR:')) return ym.startsWith(periodKey.slice(5) + '-');
    if (periodKey.startsWith('FY:')) {
      const y = Number(periodKey.slice(3));
      return ym >= `${y}-04` && ym <= `${y + 1}-03`;
    }
    if (periodKey.startsWith('RANGE:')) {
      const [a, b] = periodKey.slice(6).split(':');
      const lo = a <= b ? a : b;
      const hi = a <= b ? b : a;
      return ym >= lo && ym <= hi;
    }
    return ym === periodKey;
  };

  // 1. INVOICES, GST & SITE COLLECTIONS
  const matchedInvoices = (state.invoices || []).filter(inv => {
    if (!matchMonth(inv.month)) return false;
    if (billTypeFilter === 'GST' && !inv.gstApplied) return false;
    if (billTypeFilter === 'Non-GST' && inv.gstApplied) return false;
    return true;
  });

  let gstBillsTotal = 0, nonGstBillsTotal = 0, totalBilled = 0, totalTaxable = 0;
  let totalCgst = 0, totalSgst = 0, totalIgst = 0, totalGst = 0, totalWorkDays = 0;
  let totalClientDeductions = 0, totalSiteReceived = 0, totalSitePending = 0;
  const gstRows = [];
  const collectionRows = [];

  matchedInvoices.forEach(inv => {
    const site = state.sites.find(s => s.id === inv.siteId);
    const t = inv.totals || calcInvoiceNumbers(inv);
    const pay = getInvoicePaymentStats(inv);
    const grand = Number(t.grandTotal) || 0;
    totalBilled += grand;
    totalTaxable += Number(t.taxableTotal) || 0;
    totalWorkDays += (Number(inv.ssDays) || 0) + (Number(inv.sgDays) || 0);
    if (inv.gstApplied) gstBillsTotal += grand;
    else nonGstBillsTotal += grand;

    totalCgst += Number(t.cgstAmt) || 0;
    totalSgst += Number(t.sgstAmt) || 0;
    totalIgst += Number(t.igstAmt) || 0;
    totalGst += Number(t.totalGst) || 0;

    totalClientDeductions += pay.totalDeductions;
    totalSiteReceived += pay.totalPaid;
    totalSitePending += pay.balance;

    if (inv.gstApplied) {
      gstRows.push({
        siteName: site?.name || 'Site',
        clientGstin: inv.clientGstin || site?.gstin || '—',
        month: inv.month,
        billNo: inv.billNo,
        taxable: Number(t.taxableTotal) || 0,
        cgst: Number(t.cgstAmt) || 0,
        sgst: Number(t.sgstAmt) || 0,
        igst: Number(t.igstAmt) || 0,
        totalGst: Number(t.totalGst) || 0,
        grandTotal: grand
      });
    }
    collectionRows.push({
      siteName: site?.name || 'Site',
      month: inv.month,
      billNo: inv.billNo,
      billed: grand,
      deductions: pay.totalDeductions,
      netReceivable: pay.netCollectible,
      received: pay.totalPaid,
      pending: pay.balance,
      status: pay.status
    });
  });

  // Include Direct Site+Month Client Payments (logged without an invoice) in All-Site Summary
  const allInvIdsSet = new Set((state.invoices || []).map(i => i.id));
  (state.sitePayments || []).forEach(rec => {
    if (!(rec.isDirect || String(rec.invoiceId || '').startsWith('direct-'))) return;
    if (allInvIdsSet.has(rec.invoiceId)) return;
    if (!matchMonth(rec.month)) return;
    if ((rec.payments || []).length === 0 && (rec.deductions || []).length === 0) return;
    const st = getDirectSitePaymentStats(rec);
    const site = state.sites.find(s => s.id === rec.siteId);
    totalBilled += st.billed;
    totalClientDeductions += st.totalDeductions;
    totalSiteReceived += st.totalPaid;
    totalSitePending += st.balance;
    collectionRows.push({
      siteName: site?.name || 'Site',
      month: rec.month,
      billNo: 'Direct Receipt',
      billed: st.billed,
      deductions: st.totalDeductions,
      netReceivable: st.netCollectible,
      received: st.totalPaid,
      pending: st.balance,
      status: st.status
    });
  });

  // 2. PAYMENT SHEETS: GUARD SALARY, EPF & ESIC
  const matchedPaySheets = (state.paymentSheets || []).filter(ps => matchMonth(ps.month));
  let totalGuardEarned = 0, totalGuardNetPayable = 0, totalGuardNetPaid = 0, totalGuardNetPending = 0;
  let totalAdvRecovered = 0;
  let totalEpfEmp = 0, totalEpfEmployer = 0;
  let totalEsicEmp = 0, totalEsicEmployer = 0;
  const epfRows = [];
  const esicRows = [];
  const salaryRows = [];

  matchedPaySheets.forEach(ps => {
    const site = state.sites.find(s => s.id === ps.siteId);
    const dim = Math.max(1, Number(ps.monthDays) || daysInMonth(ps.month));
    (ps.rows || []).forEach(row => {
      const p = getPersonnelByPK(row.pk) || { name: 'Unknown', code: '—', rank: 'S/G', uan: '', esicNo: '' };
      const c = computePaymentRowAmounts(row, dim);
      totalGuardEarned += c.earned;
      totalGuardNetPayable += c.netPayable;
      if (row.paidStatus === 'Paid') {
        totalGuardNetPaid += c.netPayable;
        totalAdvRecovered += c.advanceCut;
      } else {
        totalGuardNetPending += Math.max(0, c.netPayable);
      }

      if (c.epfOn && (c.epfAmt > 0 || c.employerEpfAmt > 0)) {
        totalEpfEmp += c.epfAmt;
        totalEpfEmployer += c.employerEpfAmt;
        epfRows.push({
          name: p.name, code: p.code, uan: p.uan || '—',
          siteName: site?.name || 'Site', month: ps.month,
          earned: c.earned, basicPay: c.basicPay, empShare: c.epfAmt, companyShare: c.employerEpfAmt,
          total: c.epfAmt + c.employerEpfAmt
        });
      }
      if (c.esicOn && (c.esicAmt > 0 || c.employerEsicAmt > 0)) {
        totalEsicEmp += c.esicAmt;
        totalEsicEmployer += c.employerEsicAmt;
        esicRows.push({
          name: p.name, code: p.code, esicNo: p.esicNo || '—',
          siteName: site?.name || 'Site', month: ps.month,
          earned: c.earned, basicPay: c.basicPay, empShare: c.esicAmt, companyShare: c.employerEsicAmt,
          total: c.esicAmt + c.employerEsicAmt
        });
      }
      salaryRows.push({
        name: p.name, code: p.code, rank: p.rank,
        siteName: site?.name || 'Site', month: ps.month,
        workDays: row.workDays, earned: c.earned,
        epf: c.epfAmt, esic: c.esicAmt, advCut: c.advanceCut,
        netPayable: c.netPayable, paidStatus: row.paidStatus
      });
    });
  });

  // 3. ADVANCES ACTUALLY GIVEN IN THIS PERIOD
  const matchedAdvances = (state.advances || []).filter(a => matchMonth(a.takenMonth));
  const totalAdvancesGiven = matchedAdvances.reduce((s, a) => s + (Number(a.amount) || 0), 0);

  // 4. OTHER COMPANY / OFFICE EXPENSES IN THIS PERIOD
  const matchedExpenses = (state.companyExpenses || []).filter(ex => matchMonth(ex.month));
  const totalOtherExpenses = matchedExpenses.reduce((s, ex) => s + (Number(ex.amount) || 0), 0);

  const totalEpfCombined = totalEpfEmp + totalEpfEmployer;
  const totalEsicCombined = totalEsicEmp + totalEsicEmployer;
  const totalGstRounded = Math.round(totalGst);

  // Cash-Basis Outflow (Actual Money Spent by Company)
  const totalCashOutflow = totalGuardNetPaid + totalAdvancesGiven + totalEpfCombined + totalEsicCombined + totalGstRounded + totalOtherExpenses;
  const cashMoneyLeft = totalSiteReceived - totalCashOutflow;

  // Accrual / Billed-Basis Net Profit (When all site bills are collected & all salaries paid)
  const netReceivableAfterDed = totalBilled - totalClientDeductions;
  const totalAccrualExpenses = totalGuardEarned + totalEpfEmployer + totalEsicEmployer + totalGstRounded + totalOtherExpenses;
  const billedBasisMoneyLeft = netReceivableAfterDed - totalAccrualExpenses;

  return {
    periodKey,
    matchedInvoices,
    gstBillsTotal, nonGstBillsTotal, totalBilled, totalTaxable, totalWorkDays,
    totalCgst, totalSgst, totalIgst, totalGst: totalGstRounded, totalGstExact: totalGst,
    totalClientDeductions, totalSiteReceived, totalSitePending, netReceivableAfterDed,
    totalGuardEarned, totalGuardNetPayable, totalGuardNetPaid, totalGuardNetPending,
    totalAdvancesGiven, totalAdvRecovered,
    totalEpfEmp, totalEpfEmployer, totalEpfCombined,
    totalEsicEmp, totalEsicEmployer, totalEsicCombined,
    matchedExpenses, totalOtherExpenses,
    totalCashOutflow, cashMoneyLeft,
    totalAccrualExpenses, billedBasisMoneyLeft,
    gstRows, epfRows, esicRows, salaryRows, collectionRows
  };
}

function addCompanyExpensePrompt() {
  if (currentUser.role !== 'admin' && currentUser.role !== 'accountant') return;
  const titleEl = document.getElementById('comp-exp-title');
  const amtEl = document.getElementById('comp-exp-amount');
  const catEl = document.getElementById('comp-exp-category');
  const monEl = document.getElementById('comp-exp-month');
  const title = (titleEl?.value || '').trim();
  const amount = Math.round(Number(amtEl?.value) || 0);
  const category = catEl?.value || 'Office / Admin';
  const month = monEl?.value || summaryProfitMonth || ymString(getTodayDate());

  if (!title || amount <= 0) {
    showToast('Enter expense description and amount greater than ₹0.', 'error');
    return;
  }
  ensureStateCollections(state);
  state.companyExpenses.push({
    id: `exp-${Date.now()}`,
    month,
    category,
    title,
    amount,
    date: getTodayDate().toLocaleDateString('en-CA'),
    addedBy: currentUser.name
  });
  recordPortalChange('All-Site Summary', `Added company expense "${title}" (₹${amount.toLocaleString('en-IN')})`);
  saveState();
  renderMain();
  showToast(`Expense "${title}" (₹${amount.toLocaleString('en-IN')}) added to ${formatMonthLabel(month)}!`, 'success');
}

function deleteCompanyExpense(expId) {
  if (currentUser.role !== 'admin') { showToast('Only Admin can delete company expenses.', 'error'); return; }
  if (!confirm('Delete this company expense entry?')) return;
  state.companyExpenses = (state.companyExpenses || []).filter(e => e.id !== expId);
  recordPortalChange('All-Site Summary', 'Deleted a company expense entry');
  saveState();
  renderMain();
  showToast('Expense removed.', 'info');
}

function renderSummaryModule() {
  setHeader('All-Site Summary & Accounting', 'Categorized GST, EPF, ESIC, Guard Salary & Company Money Left (Monthly & Yearly) • Separate PDF & JPG Downloads');
  const container = document.getElementById('main-content');
  const isAdmin = currentUser.role === 'admin';

  const { months, years } = collectAllSummaryMonthsAndYears();
  if (!years.includes(summarySelectedYear) && years.length) summarySelectedYear = years[0];
  if (!months.includes(summaryProfitMonth) && months.length) summaryProfitMonth = months[0];

  const topPeriodKey = getActiveTopSummaryPeriodKey();
  const topPeriodMeta = getSummaryPeriodMeta(topPeriodKey);
  const topFin = computeCategorizedFinancials(topPeriodKey, summaryBillFilter);
  const filtered = topFin.matchedInvoices;

  const bottomPeriodKey = getActiveBottomSummaryPeriodKey();
  const bottomMeta = getSummaryPeriodMeta(bottomPeriodKey);
  const bottomLabel = bottomMeta.label;
  const netFin = computeCategorizedFinancials(bottomPeriodKey, 'ALL');

  let yearlyRowsHtml = '';
  const isMultiMonthBottom = summaryPeriodMode === 'yearly' || summaryPeriodMode === 'fy' || summaryPeriodMode === 'custom';
  if (isMultiMonthBottom && Array.isArray(bottomMeta.monthList)) {
    bottomMeta.monthList.forEach(ym => {
      const mf = computeCategorizedFinancials(ym, 'ALL');
      const hasActivity = mf.totalBilled > 0 || mf.totalSiteReceived > 0 || mf.totalGuardEarned > 0 || mf.totalAdvancesGiven > 0 || mf.totalOtherExpenses > 0;
      if (!hasActivity) return;
      const [yy, mm] = ym.split('-').map(Number);
      const mLabel = new Date(yy, mm - 1, 1).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
      const statTax = mf.totalEpfCombined + mf.totalEsicCombined + mf.totalGst;
      yearlyRowsHtml += `
        <tr class="border-b border-slate-100 dark:border-slate-800 text-xs hover:bg-slate-50/70 dark:hover:bg-obsidian-800/40">
          <td class="px-3 py-2.5 font-bold">${mLabel}</td>
          <td class="px-3 py-2.5 font-mono text-right">₹${mf.totalBilled.toLocaleString('en-IN')}</td>
          <td class="px-3 py-2.5 font-mono text-right font-bold text-emerald-600 dark:text-emerald-400">₹${mf.totalSiteReceived.toLocaleString('en-IN')}</td>
          <td class="px-3 py-2.5 font-mono text-right text-blue-600 dark:text-blue-400">₹${(mf.totalGuardNetPaid + mf.totalAdvancesGiven).toLocaleString('en-IN')}</td>
          <td class="px-3 py-2.5 font-mono text-right text-purple-600 dark:text-purple-400">₹${statTax.toLocaleString('en-IN')}</td>
          <td class="px-3 py-2.5 font-mono text-right text-slate-600 dark:text-slate-300">₹${mf.totalOtherExpenses.toLocaleString('en-IN')}</td>
          <td class="px-3 py-2.5 font-mono text-right font-extrabold ${mf.cashMoneyLeft >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-crimson-600 dark:text-red-400'}">₹${mf.cashMoneyLeft.toLocaleString('en-IN')}</td>
          <td class="px-3 py-2.5 font-mono text-right font-bold ${mf.billedBasisMoneyLeft >= 0 ? 'text-amber-600 dark:text-gold-400' : 'text-crimson-600 dark:text-red-400'}">₹${mf.billedBasisMoneyLeft.toLocaleString('en-IN')}</td>
        </tr>`;
    });
  }

  const rows = filtered.map(inv => {
    const site = state.sites.find(s => s.id === inv.siteId);
    const t = inv.totals || calcInvoiceNumbers(inv);
    const pay = getInvoicePaymentStats(inv);
    return `
      <tr class="border-b border-slate-100 dark:border-slate-800 text-xs">
        <td class="px-4 py-3 font-bold">${escapeHtml(site?.name || 'Site')}</td>
        <td class="px-4 py-3">${formatMonthLabel(inv.month)}</td>
        <td class="px-4 py-3 font-mono">${escapeHtml(inv.billNo)}</td>
        <td class="px-4 py-3"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${inv.gstApplied ? 'bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-300' : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'}">${inv.gstApplied ? 'GST' : 'Non-GST'}</span></td>
        <td class="px-4 py-3 font-mono">${inv.ssDays + inv.sgDays}d</td>
        <td class="px-4 py-3 font-mono">₹${fmt2(t.taxableTotal)}</td>
        <td class="px-4 py-3 font-mono">₹${fmt2(t.totalGst)}</td>
        <td class="px-4 py-3 font-mono font-bold text-amber-600 dark:text-gold-400">₹${t.grandTotal.toLocaleString('en-IN')}</td>
        <td class="px-4 py-3 font-mono font-bold text-emerald-600 dark:text-emerald-400">₹${pay.totalPaid.toLocaleString('en-IN')}</td>
      </tr>`;
  }).join('');

  const expRowsHtml = netFin.matchedExpenses.map(ex => `
    <div class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-200 dark:border-slate-800 text-xs">
      <div class="min-w-0">
        <span class="font-bold text-slate-900 dark:text-white">${escapeHtml(ex.title)}</span>
        <span class="ml-1.5 px-1.5 py-0.5 rounded bg-slate-200 dark:bg-obsidian-800 text-[10px] font-semibold text-slate-600 dark:text-slate-300">${escapeHtml(ex.category)}</span>
        <span class="ml-1.5 text-[10px] font-mono text-slate-400">${formatMonthLabel(ex.month)}</span>
      </div>
      <div class="flex items-center gap-2 shrink-0">
        <span class="font-mono font-bold text-crimson-600 dark:text-red-400">- ₹${(Number(ex.amount) || 0).toLocaleString('en-IN')}</span>
        ${isAdmin ? `<button type="button" onclick="deleteCompanyExpense('${ex.id}')" class="p-1 rounded text-crimson-500 hover:bg-red-50 dark:hover:bg-crimson-600/20" title="Remove"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>` : ''}
      </div>
    </div>`).join('');

  container.innerHTML = `
    <!-- Top Filter (All / Monthly / Yearly 2026,2027 / Accounting FY / Custom Range) & Export Bar -->
    <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm mb-5 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-2">
          <div class="inline-flex flex-wrap rounded-xl bg-slate-100 dark:bg-obsidian-950 border border-slate-200 dark:border-slate-800 p-1 text-xs font-bold">
            <button type="button" onclick="summaryRangeMode='all'; summaryMonthFilter='ALL'; renderMain();" class="px-2.5 py-1.5 rounded-lg transition ${summaryRangeMode==='all' ? 'bg-amber-500 text-obsidian-950 shadow' : 'text-slate-600 dark:text-slate-400'}">All Time</button>
            <button type="button" onclick="summaryRangeMode='month'; summaryPeriodMode='monthly'; if(summaryMonthFilter==='ALL') summaryMonthFilter=months[0]||ymString(getTodayDate()); summaryProfitMonth=summaryMonthFilter; renderMain();" class="px-2.5 py-1.5 rounded-lg transition ${summaryRangeMode==='month' ? 'bg-amber-500 text-obsidian-950 shadow' : 'text-slate-600 dark:text-slate-400'}">Monthly</button>
            <button type="button" onclick="summaryRangeMode='year'; summaryPeriodMode='yearly'; renderMain();" class="px-2.5 py-1.5 rounded-lg transition ${summaryRangeMode==='year' ? 'bg-amber-500 text-obsidian-950 shadow' : 'text-slate-600 dark:text-slate-400'}">Yearly (2026 / 2027)</button>
            <button type="button" onclick="summaryRangeMode='fy'; summaryPeriodMode='fy'; renderMain();" class="px-2.5 py-1.5 rounded-lg transition ${summaryRangeMode==='fy' ? 'bg-amber-500 text-obsidian-950 shadow' : 'text-slate-600 dark:text-slate-400'}">Accounting FY (Apr–Mar)</button>
            <button type="button" onclick="summaryRangeMode='custom'; summaryPeriodMode='custom'; renderMain();" class="px-2.5 py-1.5 rounded-lg transition ${summaryRangeMode==='custom' ? 'bg-amber-500 text-obsidian-950 shadow' : 'text-slate-600 dark:text-slate-400'}">Custom Accounting Range</button>
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button onclick="openSummaryExportModal('all')" class="px-3.5 py-2 rounded-xl bg-crimson-600 hover:bg-crimson-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow">
            <i data-lucide="file-down" class="w-3.5 h-3.5"></i> Download PDF
          </button>
          <button onclick="openSummaryExportModal('all', true)" class="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow">
            <i data-lucide="image" class="w-3.5 h-3.5"></i> Download JPG
          </button>
          <button onclick="exportAllSiteSummaryExcel()" class="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow">
            <i data-lucide="file-spreadsheet" class="w-3.5 h-3.5"></i> Export Excel
          </button>
        </div>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-2.5 pt-2.5 border-t border-slate-100 dark:border-slate-800">
        <div class="flex flex-wrap items-center gap-2">
          ${summaryRangeMode === 'month' ? `
            <select onchange="summaryMonthFilter=this.value; summaryProfitMonth=this.value; summarySelectedYear=this.value.slice(0,4); renderMain();" class="px-3 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-amber-400 text-xs font-bold">
              ${months.map(m => `<option value="${m}" ${summaryMonthFilter===m?'selected':''}>${formatMonthLabel(m)}</option>`).join('')}
            </select>` : ''}
          ${summaryRangeMode === 'year' ? `
            <select onchange="summarySelectedYear=this.value; renderMain();" class="px-3 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-amber-400 text-xs font-bold">
              ${years.map(y => `<option value="${y}" ${summarySelectedYear===y?'selected':''}>Whole Year ${y} (Jan – Dec ${y})</option>`).join('')}
            </select>` : ''}
          ${summaryRangeMode === 'fy' ? `
            <select onchange="summarySelectedFY=this.value; renderMain();" class="px-3 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-amber-400 text-xs font-bold">
              ${years.map(y => `<option value="${y}" ${summarySelectedFY===y?'selected':''}>FY ${y}-${String(Number(y)+1).slice(-2)} (Apr ${y} – Mar ${Number(y)+1})</option>`).join('')}
            </select>` : ''}
          ${summaryRangeMode === 'custom' ? `
            <div class="flex flex-wrap items-center gap-1.5 text-xs">
              <span class="font-bold text-slate-500">From:</span>
              <input type="month" value="${summaryFromMonth}" onchange="summaryFromMonth=this.value; renderMain();" class="px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-amber-400 font-mono font-bold text-xs" />
              <span class="font-bold text-slate-500">To:</span>
              <input type="month" value="${summaryToMonth}" onchange="summaryToMonth=this.value; renderMain();" class="px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-amber-400 font-mono font-bold text-xs" />
              <button type="button" onclick="setSummaryAccountingPreset('2026-04','2027-03')" class="px-2 py-1 rounded-lg bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 text-[10px] font-bold hover:bg-blue-100">Apr 26 – Mar 27</button>
              <button type="button" onclick="setSummaryAccountingPreset('2026-08','2027-08')" class="px-2 py-1 rounded-lg bg-purple-50 dark:bg-purple-500/15 text-purple-700 dark:text-purple-300 text-[10px] font-bold hover:bg-purple-100">Aug 26 – Aug 27</button>
              <button type="button" onclick="setSummaryAccountingPreset('2027-04','2028-03')" class="px-2 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold hover:bg-emerald-100">Apr 27 – Mar 28</button>
            </div>` : ''}
          <span class="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-gold-400/10 border border-amber-200 dark:border-gold-400/30 text-[11px] font-bold text-amber-900 dark:text-gold-400">
            Active Period: ${topPeriodMeta.label}
          </span>
        </div>

        <div class="inline-flex rounded-xl bg-slate-100 dark:bg-obsidian-950 border border-slate-200 dark:border-slate-800 p-1 text-xs font-bold">
          ${['ALL', 'GST', 'Non-GST'].map(t => `
            <button onclick="summaryBillFilter='${t}'; renderMain();" class="px-3 py-1 rounded-lg transition ${summaryBillFilter===t ? 'bg-amber-500 text-obsidian-950' : 'text-slate-500'}">${t === 'ALL' ? 'All Bills' : t + ' Only'}</button>
          `).join('')}
        </div>
      </div>
    </div>

    <!-- Original Top 4 KPI Cards (Kept Same as Before) -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 border-t-4 border-t-amber-500">
        <div class="text-[11px] uppercase text-slate-500 font-bold">Combined Billing</div>
        <div class="font-display text-3xl font-bold mt-1">₹${topFin.totalBilled.toLocaleString('en-IN')}</div>
        <div class="text-[11px] text-slate-400">${topFin.totalWorkDays} total work days</div>
      </div>
      <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 border-t-4 border-t-blue-500">
        <div class="text-[11px] uppercase text-slate-500 font-bold">GST Bills Total</div>
        <div class="font-display text-3xl font-bold text-blue-600 dark:text-blue-400 mt-1">₹${topFin.gstBillsTotal.toLocaleString('en-IN')}</div>
        <div class="text-[11px] text-slate-400">GST Tax: ₹${topFin.totalGst.toLocaleString('en-IN')}</div>
      </div>
      <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 border-t-4 border-t-emerald-500">
        <div class="text-[11px] uppercase text-slate-500 font-bold">Non-GST Bills Total</div>
        <div class="font-display text-3xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">₹${topFin.nonGstBillsTotal.toLocaleString('en-IN')}</div>
        <div class="text-[11px] text-slate-400">Received: ₹${topFin.totalSiteReceived.toLocaleString('en-IN')}</div>
      </div>
      <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 border-t-4 border-t-crimson-500">
        <div class="text-[11px] uppercase text-slate-500 font-bold">Active Sites</div>
        <div class="font-display text-3xl font-bold mt-1">${state.sites.length}</div>
        <div class="text-[11px] text-slate-400">${state.sheets.length} monthly sheets saved</div>
      </div>
    </div>

    <!-- CATEGORIZED SUMMARY CARDS (EPF, ESIC, GST, GUARD SALARY, SITE COLLECTION) — EACH WITH SEPARATE PDF & JPG DOWNLOAD -->
    <div class="mb-6">
      <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h3 class="font-display text-xl font-bold uppercase text-slate-900 dark:text-white leading-none">Categorized Summary &amp; Separate Downloads</h3>
          <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Download EPF, ESIC, GST, Guard Salary, or Site Collection individually as PDF or JPG (${topPeriodMeta.label})</p>
        </div>
      </div>
      <div class="grid sm:grid-cols-2 xl:grid-cols-5 gap-3.5">
        <!-- 1. EPF Card -->
        <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-3">
          <div>
            <div class="flex items-center justify-between">
              <span class="px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-300">EPF Summary</span>
              <i data-lucide="shield-check" class="w-4 h-4 text-indigo-500"></i>
            </div>
            <div class="font-display text-2xl font-bold text-indigo-600 dark:text-indigo-400 mt-2">₹${topFin.totalEpfCombined.toLocaleString('en-IN')}</div>
            <div class="text-[10.5px] text-slate-500 mt-1 space-y-0.5 font-mono">
              <div>Emp Share: ₹${topFin.totalEpfEmp.toLocaleString('en-IN')}</div>
              <div>Co. Share: ₹${topFin.totalEpfEmployer.toLocaleString('en-IN')}</div>
              <div>Staff Count: ${topFin.epfRows.length}</div>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button onclick="openSummaryExportModal('epf', false)" class="py-1.5 rounded-lg bg-crimson-600 hover:bg-crimson-700 text-white text-[10.5px] font-bold inline-flex items-center justify-center gap-1"><i data-lucide="file-down" class="w-3 h-3"></i> PDF</button>
            <button onclick="openSummaryExportModal('epf', true)" class="py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[10.5px] font-bold inline-flex items-center justify-center gap-1"><i data-lucide="image" class="w-3 h-3"></i> JPG</button>
          </div>
        </div>

        <!-- 2. ESIC Card -->
        <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-3">
          <div>
            <div class="flex items-center justify-between">
              <span class="px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase bg-purple-100 text-purple-800 dark:bg-purple-500/20 dark:text-purple-300">ESIC Summary</span>
              <i data-lucide="heart-pulse" class="w-4 h-4 text-purple-500"></i>
            </div>
            <div class="font-display text-2xl font-bold text-purple-600 dark:text-purple-400 mt-2">₹${topFin.totalEsicCombined.toLocaleString('en-IN')}</div>
            <div class="text-[10.5px] text-slate-500 mt-1 space-y-0.5 font-mono">
              <div>Emp Share: ₹${topFin.totalEsicEmp.toLocaleString('en-IN')}</div>
              <div>Co. Share: ₹${topFin.totalEsicEmployer.toLocaleString('en-IN')}</div>
              <div>Staff Count: ${topFin.esicRows.length}</div>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button onclick="openSummaryExportModal('esic', false)" class="py-1.5 rounded-lg bg-crimson-600 hover:bg-crimson-700 text-white text-[10.5px] font-bold inline-flex items-center justify-center gap-1"><i data-lucide="file-down" class="w-3 h-3"></i> PDF</button>
            <button onclick="openSummaryExportModal('esic', true)" class="py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[10.5px] font-bold inline-flex items-center justify-center gap-1"><i data-lucide="image" class="w-3 h-3"></i> JPG</button>
          </div>
        </div>

        <!-- 3. GST Card -->
        <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-3">
          <div>
            <div class="flex items-center justify-between">
              <span class="px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-300">GST Summary</span>
              <i data-lucide="receipt" class="w-4 h-4 text-blue-500"></i>
            </div>
            <div class="font-display text-2xl font-bold text-blue-600 dark:text-blue-400 mt-2">₹${topFin.totalGst.toLocaleString('en-IN')}</div>
            <div class="text-[10.5px] text-slate-500 mt-1 space-y-0.5 font-mono">
              <div>CGST: ₹${Math.round(topFin.totalCgst).toLocaleString('en-IN')}</div>
              <div>SGST: ₹${Math.round(topFin.totalSgst).toLocaleString('en-IN')}</div>
              <div>IGST: ₹${Math.round(topFin.totalIgst).toLocaleString('en-IN')}</div>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button onclick="openSummaryExportModal('gst', false)" class="py-1.5 rounded-lg bg-crimson-600 hover:bg-crimson-700 text-white text-[10.5px] font-bold inline-flex items-center justify-center gap-1"><i data-lucide="file-down" class="w-3 h-3"></i> PDF</button>
            <button onclick="openSummaryExportModal('gst', true)" class="py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[10.5px] font-bold inline-flex items-center justify-center gap-1"><i data-lucide="image" class="w-3 h-3"></i> JPG</button>
          </div>
        </div>

        <!-- 4. Guard Salary & Advances Card -->
        <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-3">
          <div>
            <div class="flex items-center justify-between">
              <span class="px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase bg-amber-100 text-amber-800 dark:bg-gold-400/20 dark:text-gold-400">Guard Payroll</span>
              <i data-lucide="wallet" class="w-4 h-4 text-amber-500"></i>
            </div>
            <div class="font-display text-2xl font-bold text-amber-600 dark:text-gold-400 mt-2">₹${topFin.totalGuardNetPaid.toLocaleString('en-IN')}</div>
            <div class="text-[10.5px] text-slate-500 mt-1 space-y-0.5 font-mono">
              <div>Earned: ₹${topFin.totalGuardEarned.toLocaleString('en-IN')}</div>
              <div>Adv Given: ₹${topFin.totalAdvancesGiven.toLocaleString('en-IN')}</div>
              <div>Pending Pay: ₹${topFin.totalGuardNetPending.toLocaleString('en-IN')}</div>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button onclick="openSummaryExportModal('salary', false)" class="py-1.5 rounded-lg bg-crimson-600 hover:bg-crimson-700 text-white text-[10.5px] font-bold inline-flex items-center justify-center gap-1"><i data-lucide="file-down" class="w-3 h-3"></i> PDF</button>
            <button onclick="openSummaryExportModal('salary', true)" class="py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[10.5px] font-bold inline-flex items-center justify-center gap-1"><i data-lucide="image" class="w-3 h-3"></i> JPG</button>
          </div>
        </div>

        <!-- 5. Site Collection Card -->
        <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-3">
          <div>
            <div class="flex items-center justify-between">
              <span class="px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">Site Collection</span>
              <i data-lucide="landmark" class="w-4 h-4 text-emerald-500"></i>
            </div>
            <div class="font-display text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-2">₹${topFin.totalSiteReceived.toLocaleString('en-IN')}</div>
            <div class="text-[10.5px] text-slate-500 mt-1 space-y-0.5 font-mono">
              <div>Billed: ₹${topFin.totalBilled.toLocaleString('en-IN')}</div>
              <div>Deducted: ₹${topFin.totalClientDeductions.toLocaleString('en-IN')}</div>
              <div>Pending: ₹${topFin.totalSitePending.toLocaleString('en-IN')}</div>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button onclick="openSummaryExportModal('collection', false)" class="py-1.5 rounded-lg bg-crimson-600 hover:bg-crimson-700 text-white text-[10.5px] font-bold inline-flex items-center justify-center gap-1"><i data-lucide="file-down" class="w-3 h-3"></i> PDF</button>
            <button onclick="openSummaryExportModal('collection', true)" class="py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[10.5px] font-bold inline-flex items-center justify-center gap-1"><i data-lucide="image" class="w-3 h-3"></i> JPG</button>
          </div>
        </div>
      </div>
    </div>

    <!-- Original Charts (Kept Same as Before) -->
    <div class="grid lg:grid-cols-12 gap-5 mb-6">
      <div class="lg:col-span-8 bg-white dark:bg-obsidian-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
        <h4 class="font-display text-lg font-bold uppercase mb-3">Site-Wise Billing Comparison (₹)</h4>
        <div class="overflow-x-auto pb-1">
          <div class="h-64 relative" style="min-width:${Math.max(520, (state.sites || []).length * 56)}px"><canvas id="summarySiteChart"></canvas></div>
        </div>
      </div>
      <div class="lg:col-span-4 bg-white dark:bg-obsidian-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
        <h4 class="font-display text-lg font-bold uppercase mb-3">GST vs Non-GST Split</h4>
        <div class="h-64 relative"><canvas id="summaryGstChart"></canvas></div>
      </div>
    </div>

    <!-- Original All-Site Billing Ledger -->
    <div class="bg-white dark:bg-obsidian-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden mb-6">
      <div class="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 font-display text-lg font-bold uppercase">All-Site Financial &amp; Billing Ledger</div>
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead class="bg-slate-100 dark:bg-obsidian-950 text-[11px] uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th class="px-4 py-3">Site</th>
              <th class="px-4 py-3">Month</th>
              <th class="px-4 py-3">Bill No.</th>
              <th class="px-4 py-3">Type</th>
              <th class="px-4 py-3">Work Days</th>
              <th class="px-4 py-3">Taxable</th>
              <th class="px-4 py-3">GST</th>
              <th class="px-4 py-3">Grand Total</th>
              <th class="px-4 py-3">Received</th>
            </tr>
          </thead>
          <tbody>${rows || '<tr><td colspan="9" class="p-8 text-center text-xs text-slate-500">No records found.</td></tr>'}</tbody>
        </table>
      </div>
    </div>

    <!-- ================================================================= -->
    <!-- BOTTOM SECTION: COMPANY MONEY LEFT (MONTHLY & YEARLY NET BALANCE) -->
    <!-- ================================================================= -->
    <div class="bg-white dark:bg-obsidian-900 rounded-3xl border-2 border-amber-400/60 dark:border-gold-400/45 shadow-lg overflow-hidden">
      <div class="px-5 py-4 bg-obsidian-900 text-white border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div class="flex items-center gap-2">
            <i data-lucide="piggy-bank" class="w-5 h-5 text-gold-400"></i>
            <h3 class="font-display text-2xl font-bold uppercase text-gold-400 leading-none">Company Money Left (Net Profit &amp; Cash Balance)</h3>
          </div>
          <p class="text-[11px] text-slate-300 mt-1">Site se aaya hua paisa minus Guard Salary, Advance, EPF, ESIC, GST &amp; Other Expenses &mdash; <strong>${bottomLabel}</strong></p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <div class="inline-flex flex-wrap rounded-xl bg-obsidian-950 border border-slate-700 p-0.5 text-xs font-bold">
            <button type="button" onclick="summaryPeriodMode='monthly'; renderMain();" class="px-2.5 py-1.5 rounded-lg transition ${summaryPeriodMode==='monthly' ? 'bg-gold-400 text-obsidian-950 shadow' : 'text-slate-300'}">Monthly</button>
            <button type="button" onclick="summaryPeriodMode='yearly'; renderMain();" class="px-2.5 py-1.5 rounded-lg transition ${summaryPeriodMode==='yearly' ? 'bg-gold-400 text-obsidian-950 shadow' : 'text-slate-300'}">Yearly</button>
            <button type="button" onclick="summaryPeriodMode='fy'; renderMain();" class="px-2.5 py-1.5 rounded-lg transition ${summaryPeriodMode==='fy' ? 'bg-gold-400 text-obsidian-950 shadow' : 'text-slate-300'}">FY (Apr–Mar)</button>
            <button type="button" onclick="summaryPeriodMode='custom'; renderMain();" class="px-2.5 py-1.5 rounded-lg transition ${summaryPeriodMode==='custom' ? 'bg-gold-400 text-obsidian-950 shadow' : 'text-slate-300'}">Accounting Range</button>
          </div>
          ${summaryPeriodMode === 'monthly' ? `
            <select onchange="summaryProfitMonth=this.value; renderMain();" class="px-3 py-1.5 rounded-xl bg-obsidian-950 border border-slate-700 text-white text-xs font-bold">
              ${months.map(m => `<option value="${m}" ${summaryProfitMonth===m?'selected':''}>${formatMonthLabel(m)}</option>`).join('')}
            </select>` : summaryPeriodMode === 'yearly' ? `
            <select onchange="summarySelectedYear=this.value; renderMain();" class="px-3 py-1.5 rounded-xl bg-obsidian-950 border border-slate-700 text-white text-xs font-bold">
              ${years.map(y => `<option value="${y}" ${summarySelectedYear===y?'selected':''}>Year ${y}</option>`).join('')}
            </select>` : summaryPeriodMode === 'fy' ? `
            <select onchange="summarySelectedFY=this.value; renderMain();" class="px-3 py-1.5 rounded-xl bg-obsidian-950 border border-slate-700 text-white text-xs font-bold">
              ${years.map(y => `<option value="${y}" ${summarySelectedFY===y?'selected':''}>FY ${y}-${String(Number(y)+1).slice(-2)}</option>`).join('')}
            </select>` : `
            <div class="inline-flex items-center gap-1 text-xs">
              <input type="month" value="${summaryFromMonth}" onchange="summaryFromMonth=this.value; renderMain();" class="px-2 py-1 rounded-lg bg-obsidian-950 border border-slate-700 text-white font-mono text-[11px]" />
              <span class="text-slate-400">to</span>
              <input type="month" value="${summaryToMonth}" onchange="summaryToMonth=this.value; renderMain();" class="px-2 py-1 rounded-lg bg-obsidian-950 border border-slate-700 text-white font-mono text-[11px]" />
            </div>`}
          <button type="button" onclick="openSummaryExportModal('netprofit', false)" class="px-3 py-1.5 rounded-xl bg-crimson-600 hover:bg-crimson-700 text-white text-xs font-bold inline-flex items-center gap-1"><i data-lucide="file-down" class="w-3.5 h-3.5"></i> PDF</button>
          <button type="button" onclick="openSummaryExportModal('netprofit', true)" class="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-1"><i data-lucide="image" class="w-3.5 h-3.5"></i> JPG</button>
        </div>
      </div>

      <div class="p-5 space-y-5">
        <!-- 2 Hero Balance Cards: Actual Cash Left in Hand vs Billed-Basis Net Margin -->
        <div class="grid md:grid-cols-2 gap-4">
          <div class="p-5 rounded-2xl border-2 ${netFin.cashMoneyLeft >= 0 ? 'bg-emerald-50/80 dark:bg-emerald-500/10 border-emerald-400/70' : 'bg-red-50/80 dark:bg-crimson-600/15 border-crimson-500/70'}">
            <div class="text-[11px] font-extrabold uppercase tracking-wider ${netFin.cashMoneyLeft >= 0 ? 'text-emerald-800 dark:text-emerald-300' : 'text-crimson-700 dark:text-red-300'}">Actual Company Money Left (Cash Basis &bull; ${bottomLabel})</div>
            <div class="font-display text-4xl font-extrabold mt-1 ${netFin.cashMoneyLeft >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-crimson-600 dark:text-red-400'}">
              ${netFin.cashMoneyLeft < 0 ? '- ' : ''}₹${Math.abs(netFin.cashMoneyLeft).toLocaleString('en-IN')}
            </div>
            <div class="text-[11px] text-slate-600 dark:text-slate-300 mt-1.5">
              Site Received (₹${netFin.totalSiteReceived.toLocaleString('en-IN')}) &minus; Total Paid Outflow (₹${netFin.totalCashOutflow.toLocaleString('en-IN')})
            </div>
          </div>

          <div class="p-5 rounded-2xl border-2 ${netFin.billedBasisMoneyLeft >= 0 ? 'bg-amber-50/80 dark:bg-gold-400/10 border-amber-400/70' : 'bg-red-50/80 dark:bg-crimson-600/15 border-crimson-500/70'}">
            <div class="text-[11px] font-extrabold uppercase tracking-wider text-amber-800 dark:text-gold-400">Expected Money Left Once All Site Bills Paid (${bottomLabel})</div>
            <div class="font-display text-4xl font-extrabold mt-1 ${netFin.billedBasisMoneyLeft >= 0 ? 'text-amber-700 dark:text-gold-400' : 'text-crimson-600 dark:text-red-400'}">
              ${netFin.billedBasisMoneyLeft < 0 ? '- ' : ''}₹${Math.abs(netFin.billedBasisMoneyLeft).toLocaleString('en-IN')}
            </div>
            <div class="text-[11px] text-slate-600 dark:text-slate-300 mt-1.5">
              Net Receivable (₹${netFin.netReceivableAfterDed.toLocaleString('en-IN')}) &minus; Total Accrued Expenses (₹${netFin.totalAccrualExpenses.toLocaleString('en-IN')}) &bull; Pending from Sites: ₹${netFin.totalSitePending.toLocaleString('en-IN')}
            </div>
          </div>
        </div>

        <!-- Detailed Line-by-Line Inflow vs Outflow Statement -->
        <div class="grid lg:grid-cols-12 gap-5">
          <div class="lg:col-span-7 overflow-x-auto">
            <table class="w-full text-left border-collapse text-xs border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <thead class="bg-slate-100 dark:bg-obsidian-950 text-[10.5px] uppercase text-slate-500">
                <tr>
                  <th class="px-4 py-2.5">Inflow / Expense Category</th>
                  <th class="px-4 py-2.5 text-right">Amount (₹)</th>
                </tr>
              </thead>
              <tbody>
                <tr class="border-b border-slate-100 dark:border-slate-800 bg-emerald-50/40 dark:bg-emerald-500/5">
                  <td class="px-4 py-2.5 font-bold text-emerald-700 dark:text-emerald-400">(+) Money Received from Client Sites</td>
                  <td class="px-4 py-2.5 font-mono font-extrabold text-right text-emerald-700 dark:text-emerald-400">+ ₹${netFin.totalSiteReceived.toLocaleString('en-IN')}</td>
                </tr>
                <tr class="border-b border-slate-100 dark:border-slate-800">
                  <td class="px-4 py-2 font-semibold text-slate-700 dark:text-slate-300">(-) Guard Net Salary Paid</td>
                  <td class="px-4 py-2 font-mono font-bold text-right text-crimson-600 dark:text-red-400">- ₹${netFin.totalGuardNetPaid.toLocaleString('en-IN')}</td>
                </tr>
                <tr class="border-b border-slate-100 dark:border-slate-800">
                  <td class="px-4 py-2 font-semibold text-slate-700 dark:text-slate-300">(-) Cash Advances Given to Guards</td>
                  <td class="px-4 py-2 font-mono font-bold text-right text-crimson-600 dark:text-red-400">- ₹${netFin.totalAdvancesGiven.toLocaleString('en-IN')}</td>
                </tr>
                <tr class="border-b border-slate-100 dark:border-slate-800">
                  <td class="px-4 py-2 font-semibold text-slate-700 dark:text-slate-300">(-) Total EPF Liability (Emp ₹${netFin.totalEpfEmp.toLocaleString('en-IN')} + Co. ₹${netFin.totalEpfEmployer.toLocaleString('en-IN')})</td>
                  <td class="px-4 py-2 font-mono font-bold text-right text-indigo-600 dark:text-indigo-400">- ₹${netFin.totalEpfCombined.toLocaleString('en-IN')}</td>
                </tr>
                <tr class="border-b border-slate-100 dark:border-slate-800">
                  <td class="px-4 py-2 font-semibold text-slate-700 dark:text-slate-300">(-) Total ESIC Liability (Emp ₹${netFin.totalEsicEmp.toLocaleString('en-IN')} + Co. ₹${netFin.totalEsicEmployer.toLocaleString('en-IN')})</td>
                  <td class="px-4 py-2 font-mono font-bold text-right text-purple-600 dark:text-purple-400">- ₹${netFin.totalEsicCombined.toLocaleString('en-IN')}</td>
                </tr>
                <tr class="border-b border-slate-100 dark:border-slate-800">
                  <td class="px-4 py-2 font-semibold text-slate-700 dark:text-slate-300">(-) Total GST Payable (CGST + SGST + IGST)</td>
                  <td class="px-4 py-2 font-mono font-bold text-right text-blue-600 dark:text-blue-400">- ₹${netFin.totalGst.toLocaleString('en-IN')}</td>
                </tr>
                <tr class="border-b border-slate-100 dark:border-slate-800">
                  <td class="px-4 py-2 font-semibold text-slate-700 dark:text-slate-300">(-) Other Company / Office Expenses (${netFin.matchedExpenses.length} entries)</td>
                  <td class="px-4 py-2 font-mono font-bold text-right text-crimson-600 dark:text-red-400">- ₹${netFin.totalOtherExpenses.toLocaleString('en-IN')}</td>
                </tr>
                <tr class="bg-slate-900 text-white font-extrabold text-sm">
                  <td class="px-4 py-3 uppercase tracking-wide text-gold-400">(=) Company Money Left (${bottomLabel})</td>
                  <td class="px-4 py-3 font-mono text-right ${netFin.cashMoneyLeft >= 0 ? 'text-emerald-400' : 'text-red-400'}">${netFin.cashMoneyLeft < 0 ? '- ' : ''}₹${Math.abs(netFin.cashMoneyLeft).toLocaleString('en-IN')}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- Optional Company / Office Expenses Quick Entry -->
          <div class="lg:col-span-5 bg-slate-50/70 dark:bg-obsidian-950/60 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 space-y-3">
            <div class="font-display text-base font-bold uppercase text-slate-900 dark:text-white flex items-center gap-1.5">
              <i data-lucide="plus-circle" class="w-4 h-4 text-amber-500"></i> Other Company / Office Expenses (Optional)
            </div>
            <p class="text-[11px] text-slate-500">Record office rent, uniforms, fuel, travel, or misc expenses so your <strong>Company Money Left</strong> stays 100% accurate.</p>
            <div class="grid grid-cols-2 gap-2">
              <input id="comp-exp-title" type="text" placeholder="e.g., Uniforms / Office Rent" class="col-span-2 px-3 py-2 rounded-xl bg-white dark:bg-obsidian-900 border border-slate-300 dark:border-slate-700 text-xs" />
              <input id="comp-exp-amount" type="number" min="1" placeholder="Amount (₹)" class="px-3 py-2 rounded-xl bg-white dark:bg-obsidian-900 border border-amber-400 text-xs font-mono font-bold" />
              <input id="comp-exp-month" type="month" value="${summaryProfitMonth}" class="px-2.5 py-2 rounded-xl bg-white dark:bg-obsidian-900 border border-slate-300 dark:border-slate-700 text-xs font-mono" />
              <select id="comp-exp-category" class="px-2.5 py-2 rounded-xl bg-white dark:bg-obsidian-900 border border-slate-300 dark:border-slate-700 text-xs font-semibold">
                <option value="Office / Admin">Office / Admin</option>
                <option value="Uniforms & Gear">Uniforms &amp; Gear</option>
                <option value="Travel & Fuel">Travel &amp; Fuel</option>
                <option value="Compliance / CA">Compliance / CA</option>
                <option value="Miscellaneous">Miscellaneous</option>
              </select>
              <button type="button" onclick="addCompanyExpensePrompt()" class="px-3 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-gold-400 hover:from-gold-400 hover:to-amber-400 text-obsidian-950 text-xs font-extrabold shadow">
                + Add Expense
              </button>
            </div>
            <div class="space-y-1.5 max-h-40 overflow-y-auto pt-1">
              ${expRowsHtml || '<div class="text-[11px] text-slate-400 text-center py-3">No extra office expenses recorded for this period.</div>'}
            </div>
          </div>
        </div>

        <!-- Multi-Month Breakdown Table (Shown in Yearly, Accounting FY & Custom Range Modes) -->
        ${isMultiMonthBottom ? `
          <div class="pt-2">
            <div class="font-display text-base font-bold uppercase text-slate-900 dark:text-white mb-2">${bottomLabel} — Month-by-Month Money Left Breakdown</div>
            <div class="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table class="w-full text-left border-collapse">
                <thead class="bg-slate-100 dark:bg-obsidian-950 text-[10.5px] uppercase text-slate-500">
                  <tr>
                    <th class="px-3 py-2.5">Month</th>
                    <th class="px-3 py-2.5 text-right">Billed</th>
                    <th class="px-3 py-2.5 text-right">Site Received</th>
                    <th class="px-3 py-2.5 text-right">Guard Pay + Adv</th>
                    <th class="px-3 py-2.5 text-right">EPF+ESIC+GST</th>
                    <th class="px-3 py-2.5 text-right">Other Exp</th>
                    <th class="px-3 py-2.5 text-right">Cash Left</th>
                    <th class="px-3 py-2.5 text-right">Billed Margin</th>
                  </tr>
                </thead>
                <tbody>${yearlyRowsHtml || '<tr><td colspan="8" class="p-6 text-center text-xs text-slate-400">No financial activity recorded in ' + bottomLabel + '.</td></tr>'}</tbody>
              </table>
            </div>
          </div>` : ''}
      </div>
    </div>
  `;

  const isDark = document.documentElement.classList.contains('dark');
  const textColor = isDark ? '#CBD5E1' : '#334155';
  const gridColor = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.07)';

  const siteTotals = state.sites.map(site => ({
    name: site.name.split(' ').slice(0, 2).join(' '),
    total: filtered.filter(i => i.siteId === site.id).reduce((a, b) => a + (b.totals?.grandTotal || 0), 0)
  }));

  activeCharts.siteBar = new Chart(document.getElementById('summarySiteChart'), {
    type: 'bar',
    data: {
      labels: siteTotals.map(s => s.name),
      datasets: [{ label: 'Total Billed (₹)', data: siteTotals.map(s => s.total), backgroundColor: '#F5B82E', borderRadius: 8, maxBarThickness: 28 }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      scales: {
        y: { beginAtZero: true, ticks: { color: textColor }, grid: { color: gridColor } },
        x: { ticks: { color: textColor, autoSkip: false, maxRotation: 35, font: { size: 10 } }, grid: { display: false } }
      },
      plugins: { legend: { display: false } }
    }
  });

  activeCharts.gstSplit = new Chart(document.getElementById('summaryGstChart'), {
    type: 'doughnut',
    data: {
      labels: ['GST Bills', 'Non-GST Bills'],
      datasets: [{ data: [topFin.gstBillsTotal, topFin.nonGstBillsTotal], backgroundColor: ['#3B82F6', '#10B981'], borderColor: isDark ? '#0B1120' : '#FFFFFF', borderWidth: 3 }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { position: 'bottom', labels: { color: textColor } } }
    }
  });
}

// -------------------------------------------------------------------------
// SEPARATE CATEGORIZED SUMMARY EXPORT STUDIO (PDF & JPG)
// -------------------------------------------------------------------------
function openSummaryExportModal(category = 'all', autoJpg = false) {
  activeSummaryExportCategory = category;
  const sel = document.getElementById('sum-exp-category-select');
  if (sel) sel.value = category;
  renderSummaryExportPreview(category);
  openModal('modal-summary-export');
  if (autoJpg) {
    setTimeout(() => downloadSummaryExportJPG(), 220);
  }
}

function switchSummaryExportCategory(cat) {
  activeSummaryExportCategory = cat;
  renderSummaryExportPreview(cat);
}

function renderSummaryExportPreview(category) {
  const isNetProfit = category === 'netprofit';
  const periodKey = isNetProfit ? getActiveBottomSummaryPeriodKey() : getActiveTopSummaryPeriodKey();
  const periodMeta = getSummaryPeriodMeta(periodKey);
  const periodLabel = periodMeta.label;
  const fin = computeCategorizedFinancials(periodKey, category === 'all' ? summaryBillFilter : 'ALL');

  const titles = {
    all: 'Complete All-Site Financial Summary',
    netprofit: `Company Money Left & Net Balance (${periodLabel})`,
    gst: 'GST Liability & Tax Invoice Summary',
    epf: 'EPF Statutory Contribution Summary',
    esic: 'ESIC Statutory Contribution Summary',
    salary: 'Guard Salary & Advances Summary',
    collection: 'Site Billing & Collection Summary'
  };
  document.getElementById('sum-exp-title').textContent = titles[category] || 'Summary Report';
  document.getElementById('sum-exp-sub').textContent = `Period: ${periodLabel} • Download as PDF or JPG`;

  let bodyHtml = '';

  if (category === 'epf') {
    const trs = fin.epfRows.map((r, i) => `
      <tr>
        <td class="border border-slate-300 px-2 py-1.5 text-center">${i + 1}</td>
        <td class="border border-slate-300 px-2 py-1.5 font-bold">${escapeHtml(r.name)} <span class="font-mono text-slate-500 text-[10px]">(${escapeHtml(r.code)})</span></td>
        <td class="border border-slate-300 px-2 py-1.5 font-mono text-center">${escapeHtml(r.uan)}</td>
        <td class="border border-slate-300 px-2 py-1.5">${escapeHtml(r.siteName)}</td>
        <td class="border border-slate-300 px-2 py-1.5 text-center">${formatMonthLabel(r.month)}</td>
        <td class="border border-slate-300 px-2 py-1.5 text-right font-mono font-semibold text-indigo-800">₹${(r.basicPay ?? r.earned).toLocaleString('en-IN')}</td>
        <td class="border border-slate-300 px-2 py-1.5 text-right font-mono">₹${r.empShare.toLocaleString('en-IN')}</td>
        <td class="border border-slate-300 px-2 py-1.5 text-right font-mono">₹${r.companyShare.toLocaleString('en-IN')}</td>
        <td class="border border-slate-300 px-2 py-1.5 text-right font-mono font-bold text-indigo-800">₹${r.total.toLocaleString('en-IN')}</td>
      </tr>`).join('');
    bodyHtml = `
      <div class="grid grid-cols-3 gap-3 mb-4 text-center">
        <div class="p-3 rounded-lg bg-slate-50 border border-slate-300"><div class="text-[10px] font-bold uppercase text-slate-500">Employee EPF Share</div><div class="font-display text-2xl font-bold text-slate-900">₹${fin.totalEpfEmp.toLocaleString('en-IN')}</div></div>
        <div class="p-3 rounded-lg bg-slate-50 border border-slate-300"><div class="text-[10px] font-bold uppercase text-slate-500">Employer (Company) EPF Share</div><div class="font-display text-2xl font-bold text-slate-900">₹${fin.totalEpfEmployer.toLocaleString('en-IN')}</div></div>
        <div class="p-3 rounded-lg bg-indigo-50 border border-indigo-300"><div class="text-[10px] font-bold uppercase text-indigo-700">Total EPF Payable</div><div class="font-display text-2xl font-bold text-indigo-800">₹${fin.totalEpfCombined.toLocaleString('en-IN')}</div></div>
      </div>
      <table class="w-full border-collapse text-[11px]">
        <thead class="bg-slate-900 text-white"><tr><th class="border border-slate-700 px-2 py-1.5">Sr</th><th class="border border-slate-700 px-2 py-1.5 text-left">Staff Name</th><th class="border border-slate-700 px-2 py-1.5">UAN</th><th class="border border-slate-700 px-2 py-1.5 text-left">Site</th><th class="border border-slate-700 px-2 py-1.5">Month</th><th class="border border-slate-700 px-2 py-1.5 text-right">Basic Pay</th><th class="border border-slate-700 px-2 py-1.5 text-right">Emp Share</th><th class="border border-slate-700 px-2 py-1.5 text-right">Co. Share</th><th class="border border-slate-700 px-2 py-1.5 text-right">Total EPF</th></tr></thead>
        <tbody>${trs || '<tr><td colspan="9" class="border border-slate-300 p-5 text-center text-slate-500">No EPF-enabled payroll rows in this period.</td></tr>'}</tbody>
        <tfoot><tr class="bg-indigo-50 font-extrabold"><td colspan="6" class="border border-slate-400 px-2 py-2 text-right">TOTAL EPF</td><td class="border border-slate-400 px-2 py-2 text-right font-mono">₹${fin.totalEpfEmp.toLocaleString('en-IN')}</td><td class="border border-slate-400 px-2 py-2 text-right font-mono">₹${fin.totalEpfEmployer.toLocaleString('en-IN')}</td><td class="border border-slate-400 px-2 py-2 text-right font-mono text-indigo-900">₹${fin.totalEpfCombined.toLocaleString('en-IN')}</td></tr></tfoot>
      </table>`;
  } else if (category === 'esic') {
    const trs = fin.esicRows.map((r, i) => `
      <tr>
        <td class="border border-slate-300 px-2 py-1.5 text-center">${i + 1}</td>
        <td class="border border-slate-300 px-2 py-1.5 font-bold">${escapeHtml(r.name)} <span class="font-mono text-slate-500 text-[10px]">(${escapeHtml(r.code)})</span></td>
        <td class="border border-slate-300 px-2 py-1.5 font-mono text-center">${escapeHtml(r.esicNo)}</td>
        <td class="border border-slate-300 px-2 py-1.5">${escapeHtml(r.siteName)}</td>
        <td class="border border-slate-300 px-2 py-1.5 text-center">${formatMonthLabel(r.month)}</td>
        <td class="border border-slate-300 px-2 py-1.5 text-right font-mono font-semibold text-indigo-800">₹${(r.basicPay ?? r.earned).toLocaleString('en-IN')}</td>
        <td class="border border-slate-300 px-2 py-1.5 text-right font-mono">₹${r.empShare.toLocaleString('en-IN')}</td>
        <td class="border border-slate-300 px-2 py-1.5 text-right font-mono">₹${r.companyShare.toLocaleString('en-IN')}</td>
        <td class="border border-slate-300 px-2 py-1.5 text-right font-mono font-bold text-purple-800">₹${r.total.toLocaleString('en-IN')}</td>
      </tr>`).join('');
    bodyHtml = `
      <div class="grid grid-cols-3 gap-3 mb-4 text-center">
        <div class="p-3 rounded-lg bg-slate-50 border border-slate-300"><div class="text-[10px] font-bold uppercase text-slate-500">Employee ESIC Share</div><div class="font-display text-2xl font-bold text-slate-900">₹${fin.totalEsicEmp.toLocaleString('en-IN')}</div></div>
        <div class="p-3 rounded-lg bg-slate-50 border border-slate-300"><div class="text-[10px] font-bold uppercase text-slate-500">Employer (Company) ESIC Share</div><div class="font-display text-2xl font-bold text-slate-900">₹${fin.totalEsicEmployer.toLocaleString('en-IN')}</div></div>
        <div class="p-3 rounded-lg bg-purple-50 border border-purple-300"><div class="text-[10px] font-bold uppercase text-purple-700">Total ESIC Payable</div><div class="font-display text-2xl font-bold text-purple-800">₹${fin.totalEsicCombined.toLocaleString('en-IN')}</div></div>
      </div>
      <table class="w-full border-collapse text-[11px]">
        <thead class="bg-slate-900 text-white"><tr><th class="border border-slate-700 px-2 py-1.5">Sr</th><th class="border border-slate-700 px-2 py-1.5 text-left">Staff Name</th><th class="border border-slate-700 px-2 py-1.5">ESIC No.</th><th class="border border-slate-700 px-2 py-1.5 text-left">Site</th><th class="border border-slate-700 px-2 py-1.5">Month</th><th class="border border-slate-700 px-2 py-1.5 text-right">Basic Pay</th><th class="border border-slate-700 px-2 py-1.5 text-right">Emp Share</th><th class="border border-slate-700 px-2 py-1.5 text-right">Co. Share</th><th class="border border-slate-700 px-2 py-1.5 text-right">Total ESIC</th></tr></thead>
        <tbody>${trs || '<tr><td colspan="9" class="border border-slate-300 p-5 text-center text-slate-500">No ESIC-enabled payroll rows in this period.</td></tr>'}</tbody>
        <tfoot><tr class="bg-purple-50 font-extrabold"><td colspan="6" class="border border-slate-400 px-2 py-2 text-right">TOTAL ESIC</td><td class="border border-slate-400 px-2 py-2 text-right font-mono">₹${fin.totalEsicEmp.toLocaleString('en-IN')}</td><td class="border border-slate-400 px-2 py-2 text-right font-mono">₹${fin.totalEsicEmployer.toLocaleString('en-IN')}</td><td class="border border-slate-400 px-2 py-2 text-right font-mono text-purple-900">₹${fin.totalEsicCombined.toLocaleString('en-IN')}</td></tr></tfoot>
      </table>`;
  } else if (category === 'gst') {
    const trs = fin.gstRows.map((r, i) => `
      <tr>
        <td class="border border-slate-300 px-2 py-1.5 text-center">${i + 1}</td>
        <td class="border border-slate-300 px-2 py-1.5 font-mono font-bold">${escapeHtml(r.billNo)}</td>
        <td class="border border-slate-300 px-2 py-1.5 font-bold">${escapeHtml(r.siteName)}</td>
        <td class="border border-slate-300 px-2 py-1.5 font-mono text-[10px]">${escapeHtml(r.clientGstin)}</td>
        <td class="border border-slate-300 px-2 py-1.5 text-center">${formatMonthLabel(r.month)}</td>
        <td class="border border-slate-300 px-2 py-1.5 text-right font-mono">₹${fmt2(r.taxable)}</td>
        <td class="border border-slate-300 px-2 py-1.5 text-right font-mono">₹${fmt2(r.cgst)}</td>
        <td class="border border-slate-300 px-2 py-1.5 text-right font-mono">₹${fmt2(r.sgst)}</td>
        <td class="border border-slate-300 px-2 py-1.5 text-right font-mono">₹${fmt2(r.igst)}</td>
        <td class="border border-slate-300 px-2 py-1.5 text-right font-mono font-bold text-blue-800">₹${fmt2(r.totalGst)}</td>
      </tr>`).join('');
    bodyHtml = `
      <div class="grid grid-cols-4 gap-3 mb-4 text-center">
        <div class="p-3 rounded-lg bg-slate-50 border border-slate-300"><div class="text-[10px] font-bold uppercase text-slate-500">CGST</div><div class="font-display text-xl font-bold">₹${Math.round(fin.totalCgst).toLocaleString('en-IN')}</div></div>
        <div class="p-3 rounded-lg bg-slate-50 border border-slate-300"><div class="text-[10px] font-bold uppercase text-slate-500">SGST</div><div class="font-display text-xl font-bold">₹${Math.round(fin.totalSgst).toLocaleString('en-IN')}</div></div>
        <div class="p-3 rounded-lg bg-slate-50 border border-slate-300"><div class="text-[10px] font-bold uppercase text-slate-500">IGST</div><div class="font-display text-xl font-bold">₹${Math.round(fin.totalIgst).toLocaleString('en-IN')}</div></div>
        <div class="p-3 rounded-lg bg-blue-50 border border-blue-300"><div class="text-[10px] font-bold uppercase text-blue-700">Total GST Payable</div><div class="font-display text-xl font-bold text-blue-800">₹${fin.totalGst.toLocaleString('en-IN')}</div></div>
      </div>
      <table class="w-full border-collapse text-[10.5px]">
        <thead class="bg-slate-900 text-white"><tr><th class="border border-slate-700 px-2 py-1.5">Sr</th><th class="border border-slate-700 px-2 py-1.5 text-left">Invoice No.</th><th class="border border-slate-700 px-2 py-1.5 text-left">Client Site</th><th class="border border-slate-700 px-2 py-1.5">Buyer GSTIN</th><th class="border border-slate-700 px-2 py-1.5">Month</th><th class="border border-slate-700 px-2 py-1.5 text-right">Taxable</th><th class="border border-slate-700 px-2 py-1.5 text-right">CGST</th><th class="border border-slate-700 px-2 py-1.5 text-right">SGST</th><th class="border border-slate-700 px-2 py-1.5 text-right">IGST</th><th class="border border-slate-700 px-2 py-1.5 text-right">Total GST</th></tr></thead>
        <tbody>${trs || '<tr><td colspan="10" class="border border-slate-300 p-5 text-center text-slate-500">No GST invoices found in this period.</td></tr>'}</tbody>
        <tfoot><tr class="bg-blue-50 font-extrabold"><td colspan="6" class="border border-slate-400 px-2 py-2 text-right">TOTAL GST LIABILITY</td><td class="border border-slate-400 px-2 py-2 text-right font-mono">₹${fmt2(fin.totalCgst)}</td><td class="border border-slate-400 px-2 py-2 text-right font-mono">₹${fmt2(fin.totalSgst)}</td><td class="border border-slate-400 px-2 py-2 text-right font-mono">₹${fmt2(fin.totalIgst)}</td><td class="border border-slate-400 px-2 py-2 text-right font-mono text-blue-900">₹${fmt2(fin.totalGstExact)}</td></tr></tfoot>
      </table>`;
  } else if (category === 'salary') {
    const trs = fin.salaryRows.map((r, i) => `
      <tr>
        <td class="border border-slate-300 px-2 py-1.5 text-center">${i + 1}</td>
        <td class="border border-slate-300 px-2 py-1.5 font-bold">${escapeHtml(r.name)} (${escapeHtml(r.rank)})</td>
        <td class="border border-slate-300 px-2 py-1.5">${escapeHtml(r.siteName)}</td>
        <td class="border border-slate-300 px-2 py-1.5 text-center">${formatMonthLabel(r.month)}</td>
        <td class="border border-slate-300 px-2 py-1.5 text-center font-mono">${r.workDays}</td>
        <td class="border border-slate-300 px-2 py-1.5 text-right font-mono">₹${r.earned.toLocaleString('en-IN')}</td>
        <td class="border border-slate-300 px-2 py-1.5 text-right font-mono">₹${(r.epf + r.esic).toLocaleString('en-IN')}</td>
        <td class="border border-slate-300 px-2 py-1.5 text-right font-mono text-red-700">- ₹${r.advCut.toLocaleString('en-IN')}</td>
        <td class="border border-slate-300 px-2 py-1.5 text-right font-mono font-bold text-emerald-700">₹${r.netPayable.toLocaleString('en-IN')}</td>
        <td class="border border-slate-300 px-2 py-1.5 text-center font-bold">${r.paidStatus}</td>
      </tr>`).join('');
    bodyHtml = `
      <div class="grid grid-cols-4 gap-3 mb-4 text-center">
        <div class="p-3 rounded-lg bg-slate-50 border border-slate-300"><div class="text-[10px] font-bold uppercase text-slate-500">Total Earned</div><div class="font-display text-xl font-bold">₹${fin.totalGuardEarned.toLocaleString('en-IN')}</div></div>
        <div class="p-3 rounded-lg bg-emerald-50 border border-emerald-300"><div class="text-[10px] font-bold uppercase text-emerald-700">Net Salary Paid</div><div class="font-display text-xl font-bold text-emerald-800">₹${fin.totalGuardNetPaid.toLocaleString('en-IN')}</div></div>
        <div class="p-3 rounded-lg bg-amber-50 border border-amber-300"><div class="text-[10px] font-bold uppercase text-amber-800">Advances Given</div><div class="font-display text-xl font-bold text-amber-900">₹${fin.totalAdvancesGiven.toLocaleString('en-IN')}</div></div>
        <div class="p-3 rounded-lg bg-red-50 border border-red-300"><div class="text-[10px] font-bold uppercase text-red-700">Pending Salary</div><div class="font-display text-xl font-bold text-red-800">₹${fin.totalGuardNetPending.toLocaleString('en-IN')}</div></div>
      </div>
      <table class="w-full border-collapse text-[10.5px]">
        <thead class="bg-slate-900 text-white"><tr><th class="border border-slate-700 px-2 py-1.5">Sr</th><th class="border border-slate-700 px-2 py-1.5 text-left">Guard / Supervisor</th><th class="border border-slate-700 px-2 py-1.5 text-left">Site</th><th class="border border-slate-700 px-2 py-1.5">Month</th><th class="border border-slate-700 px-2 py-1.5">Days</th><th class="border border-slate-700 px-2 py-1.5 text-right">Earned</th><th class="border border-slate-700 px-2 py-1.5 text-right">EPF+ESIC</th><th class="border border-slate-700 px-2 py-1.5 text-right">Adv Cut</th><th class="border border-slate-700 px-2 py-1.5 text-right">Net Pay</th><th class="border border-slate-700 px-2 py-1.5">Status</th></tr></thead>
        <tbody>${trs || '<tr><td colspan="10" class="border border-slate-300 p-5 text-center text-slate-500">No guard salary rows found in this period.</td></tr>'}</tbody>
      </table>`;
  } else if (category === 'collection') {
    const trs = fin.collectionRows.map((r, i) => `
      <tr>
        <td class="border border-slate-300 px-2 py-1.5 text-center">${i + 1}</td>
        <td class="border border-slate-300 px-2 py-1.5 font-bold">${escapeHtml(r.siteName)}</td>
        <td class="border border-slate-300 px-2 py-1.5 text-center">${formatMonthLabel(r.month)}</td>
        <td class="border border-slate-300 px-2 py-1.5 font-mono">${escapeHtml(r.billNo)}</td>
        <td class="border border-slate-300 px-2 py-1.5 text-right font-mono">₹${r.billed.toLocaleString('en-IN')}</td>
        <td class="border border-slate-300 px-2 py-1.5 text-right font-mono text-red-700">- ₹${r.deductions.toLocaleString('en-IN')}</td>
        <td class="border border-slate-300 px-2 py-1.5 text-right font-mono font-bold text-emerald-700">₹${r.received.toLocaleString('en-IN')}</td>
        <td class="border border-slate-300 px-2 py-1.5 text-right font-mono font-bold text-amber-800">₹${r.pending.toLocaleString('en-IN')}</td>
        <td class="border border-slate-300 px-2 py-1.5 text-center font-bold">${r.status}</td>
      </tr>`).join('');
    bodyHtml = `
      <div class="grid grid-cols-4 gap-3 mb-4 text-center">
        <div class="p-3 rounded-lg bg-slate-50 border border-slate-300"><div class="text-[10px] font-bold uppercase text-slate-500">Total Billed</div><div class="font-display text-xl font-bold">₹${fin.totalBilled.toLocaleString('en-IN')}</div></div>
        <div class="p-3 rounded-lg bg-red-50 border border-red-300"><div class="text-[10px] font-bold uppercase text-red-700">Client Deductions</div><div class="font-display text-xl font-bold text-red-800">₹${fin.totalClientDeductions.toLocaleString('en-IN')}</div></div>
        <div class="p-3 rounded-lg bg-emerald-50 border border-emerald-300"><div class="text-[10px] font-bold uppercase text-emerald-700">Total Received</div><div class="font-display text-xl font-bold text-emerald-800">₹${fin.totalSiteReceived.toLocaleString('en-IN')}</div></div>
        <div class="p-3 rounded-lg bg-amber-50 border border-amber-300"><div class="text-[10px] font-bold uppercase text-amber-800">Pending Receivable</div><div class="font-display text-xl font-bold text-amber-900">₹${fin.totalSitePending.toLocaleString('en-IN')}</div></div>
      </div>
      <table class="w-full border-collapse text-[10.5px]">
        <thead class="bg-slate-900 text-white"><tr><th class="border border-slate-700 px-2 py-1.5">Sr</th><th class="border border-slate-700 px-2 py-1.5 text-left">Site</th><th class="border border-slate-700 px-2 py-1.5">Month</th><th class="border border-slate-700 px-2 py-1.5 text-left">Bill No.</th><th class="border border-slate-700 px-2 py-1.5 text-right">Billed</th><th class="border border-slate-700 px-2 py-1.5 text-right">Deductions</th><th class="border border-slate-700 px-2 py-1.5 text-right">Received</th><th class="border border-slate-700 px-2 py-1.5 text-right">Pending</th><th class="border border-slate-700 px-2 py-1.5">Status</th></tr></thead>
        <tbody>${trs || '<tr><td colspan="9" class="border border-slate-300 p-5 text-center text-slate-500">No invoices found.</td></tr>'}</tbody>
      </table>`;
  } else if (category === 'netprofit') {
    bodyHtml = `
      <div class="grid grid-cols-2 gap-4 mb-4">
        <div class="p-4 rounded-xl border-2 ${fin.cashMoneyLeft >= 0 ? 'bg-emerald-50 border-emerald-500' : 'bg-red-50 border-red-500'}">
          <div class="text-[10px] font-extrabold uppercase text-slate-600">Actual Company Money Left (Cash in Hand)</div>
          <div class="font-display text-3xl font-extrabold ${fin.cashMoneyLeft >= 0 ? 'text-emerald-800' : 'text-red-700'} mt-1">${fin.cashMoneyLeft < 0 ? '- ' : ''}₹${Math.abs(fin.cashMoneyLeft).toLocaleString('en-IN')}</div>
          <div class="text-[10.5px] text-slate-600 mt-1">Site Received minus Paid Salaries, Advances, EPF, ESIC, GST &amp; Other Expenses</div>
        </div>
        <div class="p-4 rounded-xl border-2 bg-amber-50 border-amber-500">
          <div class="text-[10px] font-extrabold uppercase text-amber-900">Expected Net Margin (Once All Site Bills Paid)</div>
          <div class="font-display text-3xl font-extrabold text-amber-900 mt-1">${fin.billedBasisMoneyLeft < 0 ? '- ' : ''}₹${Math.abs(fin.billedBasisMoneyLeft).toLocaleString('en-IN')}</div>
          <div class="text-[10.5px] text-slate-600 mt-1">Pending from Client Sites: ₹${fin.totalSitePending.toLocaleString('en-IN')}</div>
        </div>
      </div>
      <table class="w-full border-collapse text-xs">
        <thead class="bg-slate-900 text-white"><tr><th class="border border-slate-700 px-3 py-2 text-left">Cash Flow / Expense Head</th><th class="border border-slate-700 px-3 py-2 text-right">Amount (₹)</th></tr></thead>
        <tbody>
          <tr class="bg-emerald-50 font-bold"><td class="border border-slate-300 px-3 py-2">(+) Total Money Received from Client Sites</td><td class="border border-slate-300 px-3 py-2 text-right font-mono text-emerald-800">+ ₹${fin.totalSiteReceived.toLocaleString('en-IN')}</td></tr>
          <tr><td class="border border-slate-300 px-3 py-2">(-) Guard Net Salary Paid</td><td class="border border-slate-300 px-3 py-2 text-right font-mono text-red-700">- ₹${fin.totalGuardNetPaid.toLocaleString('en-IN')}</td></tr>
          <tr><td class="border border-slate-300 px-3 py-2">(-) Cash Advances Given to Guards</td><td class="border border-slate-300 px-3 py-2 text-right font-mono text-red-700">- ₹${fin.totalAdvancesGiven.toLocaleString('en-IN')}</td></tr>
          <tr><td class="border border-slate-300 px-3 py-2">(-) EPF Total Payable (Employee ₹${fin.totalEpfEmp.toLocaleString('en-IN')} + Company ₹${fin.totalEpfEmployer.toLocaleString('en-IN')})</td><td class="border border-slate-300 px-3 py-2 text-right font-mono text-indigo-800">- ₹${fin.totalEpfCombined.toLocaleString('en-IN')}</td></tr>
          <tr><td class="border border-slate-300 px-3 py-2">(-) ESIC Total Payable (Employee ₹${fin.totalEsicEmp.toLocaleString('en-IN')} + Company ₹${fin.totalEsicEmployer.toLocaleString('en-IN')})</td><td class="border border-slate-300 px-3 py-2 text-right font-mono text-purple-800">- ₹${fin.totalEsicCombined.toLocaleString('en-IN')}</td></tr>
          <tr><td class="border border-slate-300 px-3 py-2">(-) GST Payable (CGST + SGST + IGST)</td><td class="border border-slate-300 px-3 py-2 text-right font-mono text-blue-800">- ₹${fin.totalGst.toLocaleString('en-IN')}</td></tr>
          <tr><td class="border border-slate-300 px-3 py-2">(-) Other Company / Office Expenses</td><td class="border border-slate-300 px-3 py-2 text-right font-mono text-red-700">- ₹${fin.totalOtherExpenses.toLocaleString('en-IN')}</td></tr>
          <tr class="bg-slate-900 text-white font-extrabold text-sm"><td class="border border-slate-700 px-3 py-2.5 text-[#F5B82E]">(=) COMPANY MONEY LEFT</td><td class="border border-slate-700 px-3 py-2.5 text-right font-mono text-[#F5B82E]">${fin.cashMoneyLeft < 0 ? '- ' : ''}₹${Math.abs(fin.cashMoneyLeft).toLocaleString('en-IN')}</td></tr>
        </tbody>
      </table>`;
  } else {
    // Complete Summary ('all')
    const invRows = fin.collectionRows.map((r, i) => `
      <tr>
        <td class="border border-slate-300 px-2 py-1 text-center">${i + 1}</td>
        <td class="border border-slate-300 px-2 py-1 font-bold">${escapeHtml(r.siteName)}</td>
        <td class="border border-slate-300 px-2 py-1 text-center">${formatMonthLabel(r.month)}</td>
        <td class="border border-slate-300 px-2 py-1 font-mono">${escapeHtml(r.billNo)}</td>
        <td class="border border-slate-300 px-2 py-1 text-right font-mono">₹${r.billed.toLocaleString('en-IN')}</td>
        <td class="border border-slate-300 px-2 py-1 text-right font-mono text-emerald-700">₹${r.received.toLocaleString('en-IN')}</td>
        <td class="border border-slate-300 px-2 py-1 text-right font-mono text-amber-800">₹${r.pending.toLocaleString('en-IN')}</td>
      </tr>`).join('');
    bodyHtml = `
      <div class="grid grid-cols-5 gap-2 mb-4 text-center text-[10.5px]">
        <div class="p-2.5 rounded-lg bg-amber-50 border border-amber-300"><div class="font-bold uppercase text-slate-600">Billed</div><div class="font-display text-lg font-bold">₹${fin.totalBilled.toLocaleString('en-IN')}</div></div>
        <div class="p-2.5 rounded-lg bg-emerald-50 border border-emerald-300"><div class="font-bold uppercase text-emerald-700">Received</div><div class="font-display text-lg font-bold text-emerald-800">₹${fin.totalSiteReceived.toLocaleString('en-IN')}</div></div>
        <div class="p-2.5 rounded-lg bg-blue-50 border border-blue-300"><div class="font-bold uppercase text-blue-700">GST</div><div class="font-display text-lg font-bold text-blue-800">₹${fin.totalGst.toLocaleString('en-IN')}</div></div>
        <div class="p-2.5 rounded-lg bg-indigo-50 border border-indigo-300"><div class="font-bold uppercase text-indigo-700">EPF + ESIC</div><div class="font-display text-lg font-bold text-indigo-800">₹${(fin.totalEpfCombined + fin.totalEsicCombined).toLocaleString('en-IN')}</div></div>
        <div class="p-2.5 rounded-lg bg-slate-900 text-white border border-slate-800"><div class="font-bold uppercase text-[#F5B82E]">Money Left</div><div class="font-display text-lg font-bold text-[#F5B82E]">${fin.cashMoneyLeft < 0 ? '- ' : ''}₹${Math.abs(fin.cashMoneyLeft).toLocaleString('en-IN')}</div></div>
      </div>
      <table class="w-full border-collapse text-[10.5px] mb-4">
        <thead class="bg-slate-900 text-white"><tr><th class="border border-slate-700 px-2 py-1.5">Sr</th><th class="border border-slate-700 px-2 py-1.5 text-left">Site</th><th class="border border-slate-700 px-2 py-1.5">Month</th><th class="border border-slate-700 px-2 py-1.5 text-left">Bill No.</th><th class="border border-slate-700 px-2 py-1.5 text-right">Billed</th><th class="border border-slate-700 px-2 py-1.5 text-right">Received</th><th class="border border-slate-700 px-2 py-1.5 text-right">Pending</th></tr></thead>
        <tbody>${invRows || '<tr><td colspan="7" class="border border-slate-300 p-4 text-center text-slate-500">No invoices in this period.</td></tr>'}</tbody>
      </table>
      <div class="p-3 rounded-lg bg-slate-50 border border-slate-300 grid grid-cols-3 gap-2 text-[11px]">
        <div><strong>Guard Paid + Adv:</strong> ₹${(fin.totalGuardNetPaid + fin.totalAdvancesGiven).toLocaleString('en-IN')}</div>
        <div><strong>EPF / ESIC / GST:</strong> ₹${fin.totalEpfCombined.toLocaleString('en-IN')} / ₹${fin.totalEsicCombined.toLocaleString('en-IN')} / ₹${fin.totalGst.toLocaleString('en-IN')}</div>
        <div><strong>Other Expenses:</strong> ₹${fin.totalOtherExpenses.toLocaleString('en-IN')}</div>
      </div>`;
  }

  document.getElementById('summary-print-area').innerHTML = `
    <div id="summary-export-sheet" class="border-2 border-slate-900 rounded-xl overflow-hidden bg-white text-slate-900">
      <div class="bg-[#0B1120] text-white px-5 py-3.5 flex items-center justify-between gap-4 border-b-[3px] border-[#D4AF37]">
        <div class="flex items-center gap-3">
          <img src="${NCSS_LOGO}" alt="NCSS" class="w-14 h-14 bg-white rounded-full p-1 object-contain shrink-0" />
          <div>
            <h2 class="font-display text-xl font-bold uppercase text-[#F5B82E] leading-tight">NAVJAWAN COMMANDO SECURITY SERVICES PVT. LTD. (OPC)</h2>
            <p class="text-[10px] text-slate-200">COMMAND OFFICE: KALIKA MARKET, RATTUBIGHA CHOWK, DALMIANAGAR, ROHTAS (BIHAR) - 821305</p>
            <p class="text-[10px] font-mono text-slate-300">CIN: U93000BR2014OPC022665 &bull; GSTIN: ${escapeHtml(DEFAULT_BANK.companyGstin)}</p>
          </div>
        </div>
        <div class="text-right text-[10px] font-mono text-slate-300 shrink-0">
          <div class="font-bold text-[#F5B82E] uppercase">${escapeHtml(titles[category] || 'Summary')}</div>
          <div>Generated: ${getTodayDate().toLocaleDateString('en-GB')}</div>
        </div>
      </div>
      <div class="bg-amber-100 border-b-2 border-slate-900 px-5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
        <div>REPORT: ${(titles[category] || 'Summary').toUpperCase()}</div>
        <div>PERIOD: ${periodLabel.toUpperCase()}</div>
      </div>
      <div class="p-4">${bodyHtml}</div>
      <div class="px-5 py-3 border-t border-slate-300 flex items-center justify-between text-[10px] text-slate-500 bg-slate-50">
        <span>Navjawan Commando Security Services Pvt. Ltd. (OPC) &mdash; Accounting &amp; Compliance Summary</span>
        <span class="font-bold text-slate-800 uppercase">AUTHORISED SIGNATORY</span>
      </div>
    </div>`;
}

function printSummaryExportPDF() {
  const el = document.getElementById('summary-export-sheet') || document.getElementById('summary-print-area');
  ncssPrintElementOnce(el, {
    orientation: 'portrait',
    margin: '6mm',
    docTitle: `NCSS_Summary_${activeSummaryExportCategory || 'All'}`
  });
}

async function downloadSummaryExportJPG() {
  const el = document.getElementById('summary-export-sheet') || document.getElementById('summary-print-area');
  const pKey = activeSummaryExportCategory === 'netprofit' ? getActiveBottomSummaryPeriodKey() : getActiveTopSummaryPeriodKey();
  const fname = `NCSS_Summary_${activeSummaryExportCategory}_${getSummaryPeriodMeta(pKey).fileTag}`;
  await downloadElementAsJPG(el, fname, { expandWidth: true, minWidth: 1020 });
}

async function exportAllSiteSummaryExcel() {
  if (__ncssActiveExports.has('all_sum_excel')) { showToast('Export already running — please wait.', 'info'); return; }
  __ncssActiveExports.add('all_sum_excel');
  setTimeout(() => __ncssActiveExports.delete('all_sum_excel'), 3000);
  if (!(await ncssEnsureExcelJS())) { showToast('ExcelJS failed to load. Check internet connection.', 'error'); return; }
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('All Site Summary');
  ws.mergeCells('A1:J1');
  ws.getRow(1).height = 28;
  ws.getCell('A1').value = 'NAVJAWAN COMMANDO SECURITY SERVICES PVT. LTD. — ALL-SITE FINANCIAL SUMMARY';
  ws.getCell('A1').font = { size: 14, bold: true, color: { argb: 'FFF5B82E' } };
  ws.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0B1120' } };
  ws.getCell('A1').alignment = { vertical: 'middle', horizontal: 'center' };

  const headers = ['Site', 'City', 'Month', 'Bill No', 'GST Type', 'Work Days', 'Taxable (₹)', 'GST Amt (₹)', 'Grand Total (₹)', 'Received (₹)'];
  const hRow = ws.getRow(3);
  hRow.height = 22;
  headers.forEach((h, i) => {
    const c = hRow.getCell(i + 1);
    c.value = h;
    c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
    c.alignment = { vertical: 'middle', horizontal: 'center' };
  });

  const activePeriodKey = getActiveTopSummaryPeriodKey();
  const activeMeta = getSummaryPeriodMeta(activePeriodKey);
  const allFin = computeCategorizedFinancials(activePeriodKey, summaryBillFilter);
  ws.getCell('A2').value = `Period: ${activeMeta.label}`;
  ws.getCell('A2').font = { italic: true, bold: true, size: 10 };

  allFin.matchedInvoices.forEach((inv, idx) => {
    const site = state.sites.find(s => s.id === inv.siteId);
    const t = inv.totals || calcInvoiceNumbers(inv);
    const pay = getInvoicePaymentStats(inv);
    const r = ws.getRow(4 + idx);
    [site?.name || '', site?.city || '', formatMonthLabel(inv.month), inv.billNo, inv.gstApplied ? 'GST' : 'Non-GST', inv.ssDays + inv.sgDays, Number(fmt2(t.taxableTotal)), Number(fmt2(t.totalGst)), t.grandTotal, pay.totalPaid]
      .forEach((v, cIdx) => {
        const cell = r.getCell(cIdx + 1);
        cell.value = v;
        cell.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
      });
  });

  [26, 18, 16, 20, 12, 12, 14, 14, 16, 16].forEach((w, i) => ws.getColumn(i + 1).width = w);
  const wsNet = wb.addWorksheet('Company Money Left');
  wsNet.addRow(['Category', 'Amount (₹)']);
  wsNet.addRow(['Site Money Received', allFin.totalSiteReceived]);
  wsNet.addRow(['Guard Net Salary Paid', -allFin.totalGuardNetPaid]);
  wsNet.addRow(['Cash Advances Given', -allFin.totalAdvancesGiven]);
  wsNet.addRow(['Total EPF (Emp + Co.)', -allFin.totalEpfCombined]);
  wsNet.addRow(['Total ESIC (Emp + Co.)', -allFin.totalEsicCombined]);
  wsNet.addRow(['Total GST Payable', -allFin.totalGst]);
  wsNet.addRow(['Other Company Expenses', -allFin.totalOtherExpenses]);
  wsNet.addRow(['COMPANY MONEY LEFT (CASH)', allFin.cashMoneyLeft]);
  wsNet.getColumn(1).width = 34; wsNet.getColumn(2).width = 18;

  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  if (ncssDownloadBlobOnce(blob, `NCSS_All_Site_Summary_${activeMeta.fileTag}.xlsx`)) {
    showToast('Styled All-Site Summary Excel downloaded!', 'success');
  }
}

