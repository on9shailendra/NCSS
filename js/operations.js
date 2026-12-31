// =========================================================================
// MODULE 7: OFFICIAL N.C.S.S. REQUEST LETTER STUDIO (ONE-PAGE + FULL PACK)
//           Built directly from NCSS REQ LTR ONE PAGE.docx & REQ LET FULL.docx
// =========================================================================
const NCSS_54_PROJECT_SITES = [
  [1,'ROYAL RESIDENCY','PATHAR KI MASJID PATNA','10'],
  [2,'VZSHI KUNJ LTD','SAGUNA MORE DANAPUR PATNA','18'],
  [3,'VISION CLASSES HOUSE','KANKARBAGH PATNA','05'],
  [4,'VISION CLASSES NEW BUILDING','KANKARBAGH PATNA','13'],
  [5,'VISION CLASSES MAIN BRANCH','KANKARBAGH PATNA','08'],
  [6,'RAJGOPAL APARTMENT','CITY PATNA','04'],
  [7,'RAMSGATE RESIDENCY','ASHIYANA PATNA','04'],
  [8,'OM PLACE','BY PASS JAGANPURA PATNA','10'],
  [9,'PARVILA APARTMENT','PATTHAR KI MASJID PATNA','08'],
  [10,'MAA JAGDAMBE PAPER MILL','KARMALEE CHOWK PATNA','15'],
  [11,'J P HOSPITAL PATNA','KUMHRAR PATNA','12'],
  [12,'ANOKHEE KIDS SCHOOL','KUMHRAR PATNA','06'],
  [13,'CITY LIFE','DAKBANGLA CHOWRAHA PATNA','12'],
  [14,'PUSHYAM RESTAURANT','DEHRI-ON-SONE','02'],
  [15,'HOTEL KAMDHENU','DEHRI-ON-SONE','04'],
  [16,'KASHYAP APARTMENT','KANKARBAGH PATNA','06'],
  [17,'DOON APARTMENT','PUNAICHAK PATNA','10'],
  [18,'CGWB MER','NORTH EASTERN PATNA','10'],
  [19,'NMCH','JAMUHAR, SASARAM, ROHTAS','10'],
  [20,'HUGS FASHION','118, BORING CANAL ROAD, PATNA','100'],
  [21,'MGCPL PVT LTD','BARUN, AURANGABAD','80'],
  [22,'ATEL PVT LTD','SRIRAMPUR, BALLIA, UP','60'],
  [23,'ERA INFRA. TEC LTD','NPGC, ANKORHA','35'],
  [24,'THERMAX LIMITED','NPGC, ANKORHA','20'],
  [25,'BEEJ NIGAM','KUDRA, ROHTAS','30'],
  [26,'P. K. POLY. COLLEGE','SANTHUA, AURANGABAD','08'],
  [27,'MGCPL PVT LTD','BIHTA, BIHAR','30'],
  [28,'ATEL LLP PVT LTD','BARUN, AURANGABAD','100'],
  [29,'SHUBHAM RICE MILLS','ARA, BIHAR','10'],
  [30,'MAHAJAN RICE MILLS','NOKHA, ROHTAS','12'],
  [31,'MAHILA COLLEGE','DALMIANAGAR','06'],
  [32,'HOTEL RUDRAKSH','DEHRI-ON-SONE','04'],
  [33,'PUSHYAM RESTAURANT (UNIT 2)','DEHRI-ON-SONE','02'],
  [34,'HOTEL KAMDHENU (ANNEX)','DEHRI-ON-SONE','04'],
  [35,'KASHYAP APARTMENT (PHASE 2)','KANKARBAGH PATNA','06'],
  [36,'DOON APARTMENT (WING B)','PUNAICHAK PATNA','10'],
  [37,'CGWB MER (FIELD OFFICE)','NORTH EASTERN PATNA','10'],
  [38,'JLN COLLEGE','DEHRI ON SONE','08'],
  [39,'JRS INTERNATIONAL','BAGADIYA CAMPUS','05'],
  [40,'ASHOKA BUILDCON LTD','PANAGARH (WB)','40'],
  [41,'NAGAR PARISHAD','DEHRI ON SONE, DALMIANAGAR','15'],
  [42,'NAGAR PARISHAD','AURANGABAD','25'],
  [43,'SAAK INFRATECH PVT. LTD','SON NAGAR, AURANGABAD','10'],
  [44,'RENAULT DUSTER LTD','SASARAM','05'],
  [45,'M G CONTRACTORS PVT LTD','SYED RAJA DFCC PRO','20'],
  [46,'M G CONTRACTORS PVT LTD','SHIVSAGAR SASARAM DFCC PRO','15'],
  [47,'J P HOSPITAL (UNIT 2)','PATNA','10'],
  [48,'MAHAYOGI PILOT BABA DHAM','SASARAM','10'],
  [49,'BOSS DIAGNOSIS CENTER','DEHRI ON SONE','10'],
  [50,'JAGJIWAN COLLEGE','DEHRI ON SONE','03'],
  [51,'RSK PUBLIC SCHOOL','BMP KATAR','02'],
  [52,'SUNRISING SCHOOL','NEW DILIYAN','02'],
  [53,'DENTAL CLINIC DR MG GUPTA','DEHRI ON SONE','02'],
  [54,'AMBE ARISH PVT LTD','DEHRI ON SONE','10']
];

const DEFAULT_FULL_RATES = [
  { leftEnabled: true, leftLabel: 'Man Security Guard', leftVal: '', rightEnabled: true, rightLabel: 'Ex-Man Security Guard', rightVal: '' },
  { leftEnabled: true, leftLabel: 'Man Security Supervisor', leftVal: '', rightEnabled: true, rightLabel: 'Ex-Man Security Supervisor', rightVal: '' },
  { leftEnabled: true, leftLabel: 'Gunman D.B.', leftVal: '', rightEnabled: true, rightLabel: 'Ex-Gunman D.B.', rightVal: '' },
  { leftEnabled: true, leftLabel: 'Gunman S.B.', leftVal: '', rightEnabled: true, rightLabel: 'Ex-Gunman S.B.', rightVal: '' },
  { leftEnabled: true, leftLabel: 'Horse Guard', leftVal: '', rightEnabled: true, rightLabel: 'Dog S/G', rightVal: '' },
  { leftEnabled: true, leftLabel: 'Sweeper', leftVal: '', rightEnabled: true, rightLabel: 'Ex-P.S.O.', rightVal: '' },
  { leftEnabled: true, leftLabel: 'Office Boy', leftVal: '', rightEnabled: true, rightLabel: 'Bouncer', rightVal: '' }
];

const DEFAULT_REQ_FACILITIES = [
  '100% STATUTORY COMPLIANCE — GST, EPFO & ESIC FACILITIES PROVIDED.',
  'PAYMENT WILL BE PAID BY BANK A/C OR CHEQUE ONLY.',
  'PENSION SCHEME **'
];

const DEFAULT_QUOTATION_BASIC = {
  sgSemi: '',
  ssSkilled: '',
  gunmen: '',
  cook: '',
  sweeper: '',
  highSkilled: ''
};

const DEFAULT_QUOTATION_COLS = [
  { key: 'sgSemi',      enabled: true, title: 'Security Guard',  sub: '(Semi-Skilled w/o Arms)', daily: '' },
  { key: 'ssSkilled',   enabled: true, title: 'Sec. Supervisor', sub: '(Skilled)',               daily: '' },
  { key: 'gunmen',      enabled: true, title: 'Gunmen',          sub: '(With Arms)',             daily: '' },
  { key: 'cook',        enabled: true, title: 'Cook',            sub: '(Kitchen)',               daily: '' },
  { key: 'sweeper',     enabled: true, title: 'Sweeper',         sub: '(Broomer)',               daily: '' },
  { key: 'highSkilled', enabled: true, title: 'H/Skilled',       sub: '(Comp)',                  daily: '' }
];

const DEFAULT_QUOTATION_ITEMS = [
  { id: 'epf',      group: 'B', enabled: true, label: 'Statutory Obligations — Employer EPF',        mode: 'pct_gross',      rate: 12,    baseAmount: 0 },
  { id: 'wc',       group: 'B', enabled: true, label: 'W/C Policy',                                  mode: 'pct_gross',      rate: 2,     baseAmount: 0 },
  { id: 'esic',     group: 'B', enabled: true, label: 'ESIC (Employer Share)',                       mode: 'pct_gross',      rate: 3.25,  baseAmount: 0 },
  { id: 'grat',     group: 'B', enabled: true, label: 'Gratuity',                                    mode: 'pct_gross',      rate: 4.81,  baseAmount: 0 },
  { id: 'bonus',    group: 'B', enabled: true, label: 'Bonus @ 8.33% of Rs. 7,000',                  mode: 'pct_fixed_base', rate: 8.33,  baseAmount: 7000 },
  { id: 'hra',      group: 'C', enabled: true, label: 'Allowances — House Rent (HRA) as applicable', mode: 'pct_gross',      rate: 15,    baseAmount: 0 },
  { id: 'wash',     group: 'C', enabled: true, label: 'Uniform Outfit & Washing Allowance',          mode: 'pct_gross',      rate: 3,     baseAmount: 0 },
  { id: 'reliever', group: 'E', enabled: true, label: 'Reliever Charge (1/6th of Total D)',          mode: 'pct_sumD',       rate: 15.39, baseAmount: 0 },
  { id: 'service',  group: 'G', enabled: true, label: 'Service Charge on (F)',                       mode: 'pct_subF',       rate: 2,     baseAmount: 0 }
];

const DEFAULT_QUOTATION_SETTINGS = {
  workDays: 26,
  dailyLabel: 'Basic Wages plus VDA (Per Day)',
  grossLabel: 'Gross Wages for 26 Days',
  showDailyRow: true,
  showGrossRow: true,
  showSumDRow: true,
  showSubFRow: true,
  showGrandHRow: true,
  showGstNote: true,
  gstNote: 'GST IS APPLICABLE: 18% EXTRA ON TOTAL BILLING.',
  footerNote1: 'Wherever the State Minimum Wages are higher than the above wages, the higher wages shall stand protected and would be payable.',
  footerNote2: 'Bonus is mandatory as per the Payment of Bonus Act, 1956 as amended (calculated on minimum wage base of Rs. 7,000). Security guards are allowed a day of rest after a continuous period of six days work every week. Overtime beyond 48 hrs/week is payable at double the ordinary wage rate. Rates are negotiable.'
};

let reqPortfolioSearch = '';
let reqEditorOpenPanels = { facilities: false, rates: false, sites: false, quote: false };
let reqSplitPercent = 43; // Resizable split width (%) between Editor (left) & Preview (right)

function setReqSplitPercent(pct) {
  reqSplitPercent = Math.max(28, Math.min(64, Math.round(Number(pct) || 43)));
  const wrap = document.getElementById('req-workbench-split');
  if (wrap) wrap.style.setProperty('--req-split-pct', `${reqSplitPercent}%`);
  const slider = document.getElementById('req-split-slider');
  if (slider) slider.value = String(reqSplitPercent);
  const lbl = document.getElementById('req-split-pct-label');
  if (lbl) lbl.textContent = `${reqSplitPercent}% / ${100 - reqSplitPercent}%`;
}

function initReqSplitDrag(ev) {
  const wrap = document.getElementById('req-workbench-split');
  const resizer = document.getElementById('req-split-resizer');
  if (!wrap || window.innerWidth < 1024) return;
  ev.preventDefault();
  if (resizer) resizer.classList.add('dragging');
  document.body.style.userSelect = 'none';
  document.body.style.cursor = 'col-resize';

  const onMove = (moveEv) => {
    const clientX = moveEv.touches ? moveEv.touches[0].clientX : moveEv.clientX;
    const rect = wrap.getBoundingClientRect();
    if (!rect.width) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setReqSplitPercent(pct);
  };
  const onUp = () => {
    if (resizer) resizer.classList.remove('dragging');
    document.body.style.userSelect = '';
    document.body.style.cursor = '';
    window.removeEventListener('mousemove', onMove);
    window.removeEventListener('mouseup', onUp);
    window.removeEventListener('touchmove', onMove);
    window.removeEventListener('touchend', onUp);
  };
  window.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup', onUp);
  window.addEventListener('touchmove', onMove, { passive: false });
  window.addEventListener('touchend', onUp);
}

function scrollToReqPreviewPage(pageKey) {
  const pane = document.getElementById('req-preview-pane');
  const target = document.querySelector(`#req-letter-print-area [data-req-page="${pageKey}"]`);
  if (!target) return;
  if (pane && pane.scrollHeight > pane.clientHeight + 10) {
    const paneRect = pane.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    const nextTop = pane.scrollTop + (targetRect.top - paneRect.top) - 52;
    pane.scrollTo({ top: Math.max(0, nextTop), behavior: 'smooth' });
  } else {
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function onReqEditorPanelToggle(panelKey, isOpen, pageKey) {
  reqEditorOpenPanels[panelKey] = isOpen;
  if (isOpen && pageKey) {
    setTimeout(() => scrollToReqPreviewPage(pageKey), 60);
  }
}

function getDefaultReqPortfolioSites() {
  if (state && Array.isArray(state.reqPortfolioSites) && state.reqPortfolioSites.length > 0) {
    return JSON.parse(JSON.stringify(state.reqPortfolioSites));
  }
  return NCSS_54_PROJECT_SITES.map(s => ({
    name: String(s[1] || ''),
    location: String(s[2] || ''),
    strength: String(s[3] || '')
  }));
}

function ensureReqLetterDraftDefaults(draft) {
  if (!draft) return draft;
  if (!Array.isArray(draft.facilitiesList) || !draft.facilitiesList.length) {
    draft.facilitiesList = [...DEFAULT_REQ_FACILITIES];
  } else {
    // Ensure legacy accidental insurance line is removed if still present from older saved copies
    draft.facilitiesList = draft.facilitiesList.filter(line => !/accidental\s+insurance/i.test(String(line || '')));
    if (!draft.facilitiesList.length) draft.facilitiesList = [...DEFAULT_REQ_FACILITIES];
  }
  if (!Array.isArray(draft.fullRates) || !draft.fullRates.length) {
    draft.fullRates = JSON.parse(JSON.stringify(DEFAULT_FULL_RATES));
  } else {
    draft.fullRates = draft.fullRates.map((r, i) => ({
      leftEnabled: r.leftEnabled !== false,
      leftLabel: r.leftLabel ?? (DEFAULT_FULL_RATES[i]?.leftLabel || ''),
      leftVal: r.leftVal ?? '',
      rightEnabled: r.rightEnabled !== false,
      rightLabel: r.rightLabel ?? (DEFAULT_FULL_RATES[i]?.rightLabel || ''),
      rightVal: r.rightVal ?? ''
    }));
  }
  if (typeof draft.termsRateNote !== 'string') {
    draft.termsRateNote = '*Note: GST is applicable @ 18% extra. Service charges @ 10% of the total bill amount are chargeable. Aforementioned monthly / service charges are negotiable.';
  }
  if (!Array.isArray(draft.portfolioSites) || !draft.portfolioSites.length) {
    draft.portfolioSites = getDefaultReqPortfolioSites();
  }
  if (!Array.isArray(draft.quoteCols) || !draft.quoteCols.length) {
    const legacyBasic = draft.quoteBasic || DEFAULT_QUOTATION_BASIC;
    draft.quoteCols = DEFAULT_QUOTATION_COLS.map(c => ({
      ...c,
      daily: legacyBasic[c.key] ?? ''
    }));
  } else {
    draft.quoteCols = draft.quoteCols.map(c => ({
      key: c.key || `col_${Math.random().toString(36).slice(2, 6)}`,
      enabled: c.enabled !== false,
      title: c.title ?? '',
      sub: c.sub ?? '',
      daily: c.daily ?? ''
    }));
  }
  if (!Array.isArray(draft.quoteItems) || !draft.quoteItems.length) {
    draft.quoteItems = JSON.parse(JSON.stringify(DEFAULT_QUOTATION_ITEMS));
  } else {
    draft.quoteItems = draft.quoteItems.map(it => ({
      id: it.id || `qi_${Math.random().toString(36).slice(2, 6)}`,
      group: it.group || 'C',
      enabled: it.enabled !== false,
      label: it.label ?? '',
      mode: it.mode || 'pct_gross',
      rate: it.rate !== undefined && it.rate !== null && it.rate !== '' ? Number(it.rate) : 0,
      baseAmount: it.baseAmount !== undefined && it.baseAmount !== null && it.baseAmount !== '' ? Number(it.baseAmount) : 0
    }));
  }
  draft.quoteSettings = { ...DEFAULT_QUOTATION_SETTINGS, ...(draft.quoteSettings || {}) };
  return draft;
}

function buildFreshReqLetterDraft(format = 'onepage', onePagePreset = 'deployment') {
  const today = getTodayDate();
  const isFull = format === 'full';
  const isIntro = onePagePreset === 'intro';

  return {
    id: '',
    format, // 'onepage' | 'full'
    onePagePreset, // 'deployment' | 'intro'
    refNo: generateNextDocRefNo('request'),
    date: today.toLocaleDateString('en-GB'),
    recipientDesignation: 'HR / Site Incharge',
    companyName: 'BRBCL, KHERA, NABINAGAR',
    companyAddress: 'AURANGABAD, BIHAR',
    projectShortName: 'BRBCL Project',
    subject: isFull
      ? 'Proposal for Professional Security and Outsourcing Services'
      : (isIntro
          ? 'Expression of Interest for Providing Comprehensive Security Services'
          : 'Request for deployment of Security Guards at BRBCL Project'),
    // One-Page Deployment Preset fields (from NCSS REQ LTR ONE PAGE.docx p.1)
    depOpening: 'With reference to your letter regarding the requirement for deployment of ex-servicemen / trained security personnel at your project site, we are pleased to submit our willingness to provide suitable manpower for the same.',
    depBody: 'We, Navjawan Commando Security Services Pvt. Ltd. (OPC), are a professionally managed security organization specializing in deployment of trained and disciplined guards for industrial, commercial, and infrastructure projects. We understand your requirement for personnel with good physical fitness, discipline, basic computer knowledge, and preference for licensed personnel, and we confirm that we can meet these criteria.',
    depAssurances: [
      'Medically and physically fit',
      'Properly verified with service records',
      'Disciplined, reliable, and duty-oriented',
      'Capable of handling site & access control security responsibilities efficiently'
    ],
    depClosing: 'We request you to kindly grant us the opportunity to deploy security guards at your esteemed project as per your requirement and terms. We are ready to proceed immediately upon receiving your confirmation or further instructions.\nPlease feel free to contact us for any additional information or clarification.',
    signatoryName: 'Shailendra Kumar Singh',
    signatoryDesignation: 'CEO',
    signatoryPhone: '9097806695',
    signatoryEmail: 'ncss.rkgroupdlm@gmail.com',

    // One-Page Intro & Benefits Preset fields (from NCSS REQ LTR ONE PAGE.docx p.2)
    introGreetingCompany: 'Bhartiya Rail Bijlee Company Limited',
    introPara1: "I hope this letter finds you in good health and high spirits. I am writing to express our interest in providing security services from Navjawan Commando Security Services Pvt. Ltd. (O.P.C). As a highly experienced security service provider, we are confident in our ability to meet your company's security needs and contribute to its overall safety and protection.",
    introPara2: 'Allow me to introduce our company, Navjawan Commando Security Services Pvt. Ltd. (O.P.C), which has been operating successfully in the security industry for over 13 years. We have a strong track record of delivering comprehensive security solutions to a wide range of clients, including corporations, institutions, housekeeping, construction sites, industrial units, government, and semi-government organizations.',
    introPara3: 'We understand that security is of utmost importance for every organization, and we are dedicated to creating a safe environment for your employees, customers, and assets. Our team of trained security professionals possesses extensive expertise in risk assessment, threat prevention, access control, emergency response, and surveillance technologies.',
    introClosing: 'I kindly request an opportunity to meet with you to further discuss your security requirements and how our services can best align with your needs. Please feel free to contact or email us to schedule a meeting at your convenience.',

    // Full Proposal Pack fields (from REQ LET FULL.docx)
    fullProposalP1: 'It is with great interest that Navjawan Commando Security Services Private Limited (OPC) submits this proposal to provide comprehensive security and outsourcing solutions for your esteemed organization. Based on our extensive experience, we are confident that our specialized skills and proven track record make us the ideal partner to manage your security requirements.',
    fullProposalP2: 'We appreciate the opportunity to discuss your security framework. While modern facilities utilize advanced surveillance systems, the evolving landscape of compliance regulations demands a higher standard of operational readiness for both staff and premises.',
    fullProposalClosing: 'I plan to visit your facility soon to conduct a detailed final analysis. During this time, I would appreciate a meeting with you to finalize our strategic plan, discuss costs, and conclude the formal contract.',
    includeCoverTech: true,
    includeTermsRates: true,
    includeSitesPortfolio: true,
    includeFinancialQuote: true,
    facilitiesList: [...DEFAULT_REQ_FACILITIES],
    termsRateNote: '*Note: GST is applicable @ 18% extra. Service charges @ 10% of the total bill amount are chargeable. Aforementioned monthly / service charges are negotiable.',
    rateValidityPeriod: '01/04/2026 TO 30/09/2026',
    rateAreaLabel: "AREA 'C' — 8 HOURS",
    fullRates: JSON.parse(JSON.stringify(DEFAULT_FULL_RATES)),
    portfolioSites: getDefaultReqPortfolioSites(),
    quoteBasic: { ...DEFAULT_QUOTATION_BASIC },
    quoteCols: JSON.parse(JSON.stringify(DEFAULT_QUOTATION_COLS)),
    quoteItems: JSON.parse(JSON.stringify(DEFAULT_QUOTATION_ITEMS)),
    quoteSettings: { ...DEFAULT_QUOTATION_SETTINGS }
  };
}

function selectReqLetterFormat(fmt) {
  if (!activeReqLetterDraft) {
    activeReqLetterDraft = buildFreshReqLetterDraft(fmt);
  } else {
    activeReqLetterDraft.format = fmt;
    if (fmt === 'full') {
      const fresh = buildFreshReqLetterDraft('full');
      Object.assign(activeReqLetterDraft, {
        fullProposalP1: activeReqLetterDraft.fullProposalP1 || fresh.fullProposalP1,
        fullProposalP2: activeReqLetterDraft.fullProposalP2 || fresh.fullProposalP2,
        fullProposalClosing: activeReqLetterDraft.fullProposalClosing || fresh.fullProposalClosing,
        includeCoverTech: activeReqLetterDraft.includeCoverTech ?? true,
        includeTermsRates: activeReqLetterDraft.includeTermsRates ?? true,
        includeSitesPortfolio: activeReqLetterDraft.includeSitesPortfolio ?? true,
        includeFinancialQuote: activeReqLetterDraft.includeFinancialQuote ?? true,
        rateValidityPeriod: activeReqLetterDraft.rateValidityPeriod || fresh.rateValidityPeriod,
        rateAreaLabel: activeReqLetterDraft.rateAreaLabel || fresh.rateAreaLabel
      });
      ensureReqLetterDraftDefaults(activeReqLetterDraft);
    }
    if (fmt === 'full' && activeReqLetterDraft.subject.toLowerCase().includes('deployment')) {
      activeReqLetterDraft.subject = 'Proposal for Professional Security and Outsourcing Services';
    }
  }
  renderRequestLetterPage();
}

function switchOnePagePreset(preset) {
  if (!activeReqLetterDraft) activeReqLetterDraft = buildFreshReqLetterDraft('onepage', preset);
  activeReqLetterDraft.format = 'onepage';
  activeReqLetterDraft.onePagePreset = preset;
  const fresh = buildFreshReqLetterDraft('onepage', preset);
  activeReqLetterDraft.subject = fresh.subject;
  renderRequestLetterPage();
}

function renderRequestLetterPage() {
  const prevEditorScroll = document.getElementById('req-editor-pane')?.scrollTop || 0;
  const prevPreviewScroll = document.getElementById('req-preview-pane')?.scrollTop || 0;
  ensureStateCollections(state);
  setHeader('Official Request Letter Studio', 'Choose One-Page Request Letter or Full Multi-Page Corporate Proposal on official N.C.S.S. letterhead');
  if (!activeReqLetterDraft) {
    activeReqLetterDraft = buildFreshReqLetterDraft('onepage', 'deployment');
  }
  // Ensure backwards compatibility if loading an older saved letter
  const baseDefaults = buildFreshReqLetterDraft(activeReqLetterDraft.format || 'onepage', activeReqLetterDraft.onePagePreset || 'deployment');
  activeReqLetterDraft = ensureReqLetterDraftDefaults({ ...baseDefaults, ...activeReqLetterDraft });
  const d = activeReqLetterDraft;
  const isFull = d.format === 'full';
  const esc = s => String(s ?? '').replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
  const inpCls = 'w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs focus:border-amber-500 focus:outline-none';

  const savedRows = (state.requestLetters || []).slice().reverse().map(rl => `
    <tr class="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50/70 dark:hover:bg-obsidian-800/40 text-xs">
      <td class="px-4 py-2.5 font-mono font-bold text-amber-700 dark:text-gold-400 whitespace-nowrap">${rl.refNo}</td>
      <td class="px-4 py-2.5 whitespace-nowrap">
        <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${(rl.format||'onepage')==='full' ? 'bg-purple-100 text-purple-800 dark:bg-purple-500/20 dark:text-purple-300' : 'bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-300'}">
          ${(rl.format||'onepage')==='full' ? 'Full Proposal Pack' : 'One-Page Letter'}
        </span>
      </td>
      <td class="px-4 py-2.5 font-mono whitespace-nowrap">${rl.date}</td>
      <td class="px-4 py-2.5">
        <div class="font-bold text-slate-900 dark:text-white">${rl.companyName || 'Untitled Company'}</div>
        <div class="text-[10px] text-slate-500 truncate max-w-xs">${rl.subject}</div>
      </td>
      <td class="px-4 py-2.5 text-right whitespace-nowrap">
        <div class="inline-flex items-center gap-1.5">
          <button onclick="loadSavedReqLetter('${rl.id}')" class="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-gold-400 text-obsidian-950 text-[11px] font-bold">Open / Edit</button>
          ${currentUser.role === 'admin' ? `<button onclick="deleteSavedReqLetter('${rl.id}')" class="p-1.5 rounded-lg text-crimson-500 hover:bg-red-50 dark:hover:bg-crimson-600/20" title="Delete"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>` : ''}
        </div>
      </td>
    </tr>`).join('');

  // Dynamic left editor section based on One-Page vs Full Format
  let specificEditorHtml = '';
  if (!isFull) {
    const isIntro = d.onePagePreset === 'intro';
    specificEditorHtml = `
      <div class="p-2.5 rounded-xl bg-blue-50/70 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 space-y-2">
        <div class="text-[10px] font-bold uppercase text-blue-800 dark:text-blue-300">One-Page Letter Style (From Your Uploaded Format)</div>
        <div class="grid grid-cols-2 gap-1.5 text-[11px] font-bold">
          <button type="button" onclick="switchOnePagePreset('deployment')" class="py-1.5 px-2 rounded-lg transition ${!isIntro ? 'bg-blue-600 text-white shadow' : 'bg-white dark:bg-obsidian-900 text-slate-600 dark:text-slate-300'}">Deployment Request</button>
          <button type="button" onclick="switchOnePagePreset('intro')" class="py-1.5 px-2 rounded-lg transition ${isIntro ? 'bg-blue-600 text-white shadow' : 'bg-white dark:bg-obsidian-900 text-slate-600 dark:text-slate-300'}">Company Intro & Benefits</button>
        </div>
      </div>

      ${!isIntro ? `
        <div>
          <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Opening Paragraph</label>
          <textarea rows="3" oninput="updateReqLetterField('depOpening',this.value)" class="${inpCls}">${esc(d.depOpening)}</textarea>
        </div>
        <div>
          <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Company Capability Paragraph</label>
          <textarea rows="3" oninput="updateReqLetterField('depBody',this.value)" class="${inpCls}">${esc(d.depBody)}</textarea>
        </div>
        <div>
          <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Assurance Bullet Points (One per line)</label>
          <textarea rows="4" oninput="updateReqLetterField('depAssurances', this.value.split('\\n').filter(Boolean))" class="${inpCls}">${esc((d.depAssurances || []).join('\n'))}</textarea>
        </div>
        <div>
          <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Closing Request</label>
          <textarea rows="3" oninput="updateReqLetterField('depClosing',this.value)" class="${inpCls}">${esc(d.depClosing)}</textarea>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <div><label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Signatory Name</label><input type="text" value="${esc(d.signatoryName)}" oninput="updateReqLetterField('signatoryName',this.value)" class="${inpCls}" /></div>
          <div><label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Designation</label><input type="text" value="${esc(d.signatoryDesignation)}" oninput="updateReqLetterField('signatoryDesignation',this.value)" class="${inpCls}" /></div>
          <div><label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Contact No.</label><input type="text" value="${esc(d.signatoryPhone)}" oninput="updateReqLetterField('signatoryPhone',this.value)" class="${inpCls} font-mono" /></div>
          <div><label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Email</label><input type="text" value="${esc(d.signatoryEmail)}" oninput="updateReqLetterField('signatoryEmail',this.value)" class="${inpCls}" /></div>
        </div>
      ` : `
        <div>
          <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Greeting Company / Project Name</label>
          <input type="text" value="${esc(d.introGreetingCompany)}" oninput="updateReqLetterField('introGreetingCompany',this.value)" class="${inpCls} font-bold" />
        </div>
        <div>
          <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Paragraph 1 (Expression of Interest)</label>
          <textarea rows="3" oninput="updateReqLetterField('introPara1',this.value)" class="${inpCls}">${esc(d.introPara1)}</textarea>
        </div>
        <div>
          <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Paragraph 2 (13+ Years Introduction)</label>
          <textarea rows="3" oninput="updateReqLetterField('introPara2',this.value)" class="${inpCls}">${esc(d.introPara2)}</textarea>
        </div>
        <div>
          <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Paragraph 3 (Expertise & Safety)</label>
          <textarea rows="3" oninput="updateReqLetterField('introPara3',this.value)" class="${inpCls}">${esc(d.introPara3)}</textarea>
        </div>
        <div>
          <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Closing Meeting Request</label>
          <textarea rows="2" oninput="updateReqLetterField('introClosing',this.value)" class="${inpCls}">${esc(d.introClosing)}</textarea>
        </div>
      `}
    `;
  } else {
    // FULL MULTI-PAGE PROPOSAL PACK CONTROLS
    const pSites = d.portfolioSites || [];
    const sq = (reqPortfolioSearch || '').trim().toLowerCase();
    const filteredSiteEntries = pSites
      .map((s, idx) => ({ s, idx }))
      .filter(({ s }) => !sq || `${s.name} ${s.location} ${s.strength}`.toLowerCase().includes(sq));

    const sitesEditorRowsHtml = filteredSiteEntries.map(({ s, idx }) => `
      <div class="grid grid-cols-12 gap-1 items-center bg-white dark:bg-obsidian-900 p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-[10.5px]">
        <span class="col-span-1 text-center font-mono font-bold text-slate-400">${idx + 1}</span>
        <input type="text" value="${esc(s.name)}" oninput="updateReqPortfolioSite(${idx},'name',this.value)" placeholder="Site Name" class="col-span-5 px-1.5 py-1 rounded bg-slate-50 dark:bg-obsidian-950 border border-slate-200 dark:border-slate-700 font-bold uppercase text-[10px]" />
        <input type="text" value="${esc(s.location)}" oninput="updateReqPortfolioSite(${idx},'location',this.value)" placeholder="Location" class="col-span-4 px-1.5 py-1 rounded bg-slate-50 dark:bg-obsidian-950 border border-slate-200 dark:border-slate-700 uppercase text-[10px]" />
        <input type="text" value="${esc(s.strength)}" oninput="updateReqPortfolioSite(${idx},'strength',this.value)" placeholder="Str." class="col-span-1 px-1 py-1 rounded bg-slate-50 dark:bg-obsidian-950 border border-slate-200 dark:border-slate-700 font-mono font-bold text-center text-[10px]" />
        <button type="button" onclick="removeReqPortfolioSite(${idx})" title="Remove Site" class="col-span-1 text-crimson-500 hover:bg-red-50 dark:hover:bg-crimson-600/20 rounded py-1 font-extrabold">&times;</button>
      </div>`).join('');

    // Page 3 Monthly Charges rows (editable + tick/untick show/hide!)
    const rateInputsHtml = (d.fullRates || DEFAULT_FULL_RATES).map((r, idx) => `
      <div class="grid grid-cols-2 gap-1.5 text-[10.5px]">
        <div class="flex items-center gap-1 bg-white dark:bg-obsidian-900 px-1.5 py-1 rounded-lg border ${r.leftEnabled !== false ? 'border-slate-200 dark:border-slate-800' : 'border-dashed border-slate-300 opacity-50'}">
          <input type="checkbox" ${r.leftEnabled !== false ? 'checked' : ''} onchange="updateFullReqRate(${idx},'leftEnabled',this.checked,true)" title="Tick to show / Untick to hide" class="accent-amber-500 shrink-0" />
          <input type="text" value="${esc(r.leftLabel)}" oninput="updateFullReqRate(${idx},'leftLabel',this.value)" class="min-w-0 flex-1 bg-transparent text-[10.5px] text-slate-700 dark:text-slate-200 focus:outline-none" />
          <input type="text" value="${esc(r.leftVal)}" placeholder="Rs." oninput="updateFullReqRate(${idx},'leftVal',this.value)" class="w-14 text-right font-mono font-bold bg-amber-50/70 dark:bg-obsidian-950 px-1 py-0.5 rounded focus:outline-none text-amber-700 dark:text-gold-400" />
        </div>
        <div class="flex items-center gap-1 bg-white dark:bg-obsidian-900 px-1.5 py-1 rounded-lg border ${r.rightEnabled !== false ? 'border-slate-200 dark:border-slate-800' : 'border-dashed border-slate-300 opacity-50'}">
          <input type="checkbox" ${r.rightEnabled !== false ? 'checked' : ''} onchange="updateFullReqRate(${idx},'rightEnabled',this.checked,true)" title="Tick to show / Untick to hide" class="accent-amber-500 shrink-0" />
          <input type="text" value="${esc(r.rightLabel)}" oninput="updateFullReqRate(${idx},'rightLabel',this.value)" class="min-w-0 flex-1 bg-transparent text-[10.5px] text-slate-700 dark:text-slate-200 focus:outline-none" />
          <input type="text" value="${esc(r.rightVal)}" placeholder="Rs." oninput="updateFullReqRate(${idx},'rightVal',this.value)" class="w-14 text-right font-mono font-bold bg-amber-50/70 dark:bg-obsidian-950 px-1 py-0.5 rounded focus:outline-none text-amber-700 dark:text-gold-400" />
        </div>
      </div>`).join('');

    // Page 5 Financial Quotation — Designation Columns Editor (Tick/Untick + Edit Title/Sub/Daily Rate)
    const qCols = d.quoteCols || [];
    const qColsEditorHtml = qCols.map((col, idx) => `
      <div class="flex items-center gap-1.5 bg-white dark:bg-obsidian-900 p-1.5 rounded-lg border ${col.enabled ? 'border-emerald-200 dark:border-emerald-500/30' : 'border-dashed border-slate-300 dark:border-slate-700 opacity-55'} text-[10.5px]">
        <input type="checkbox" ${col.enabled ? 'checked' : ''} onchange="updateFullQuoteCol(${idx},'enabled',this.checked,true)" title="Tick to show this column / Untick to hide" class="accent-emerald-600 shrink-0" />
        <input type="text" value="${esc(col.title)}" oninput="updateFullQuoteCol(${idx},'title',this.value)" placeholder="Role Title" class="w-24 px-1.5 py-1 rounded bg-slate-50 dark:bg-obsidian-950 border border-slate-200 dark:border-slate-700 font-bold text-[10px]" />
        <input type="text" value="${esc(col.sub)}" oninput="updateFullQuoteCol(${idx},'sub',this.value)" placeholder="(Subtitle)" class="flex-1 min-w-0 px-1.5 py-1 rounded bg-slate-50 dark:bg-obsidian-950 border border-slate-200 dark:border-slate-700 text-[10px]" />
        <input type="number" step="any" value="${esc(col.daily)}" oninput="updateFullQuoteCol(${idx},'daily',this.value)" placeholder="Daily ₹" class="w-20 px-1.5 py-1 rounded bg-amber-50/80 dark:bg-obsidian-950 border border-amber-400 font-mono font-bold text-right text-[10.5px]" />
        ${qCols.length > 1 ? `<button type="button" onclick="removeFullQuoteCol(${idx})" title="Remove Column" class="px-1.5 py-0.5 text-crimson-500 hover:bg-red-50 dark:hover:bg-crimson-600/20 rounded font-extrabold">&times;</button>` : ''}
      </div>`).join('');

    // Page 5 Financial Quotation — Every Line Item Editor (Statutory, Allowances, Reliever, Service Charge — Tick/Untick + Edit All!)
    const qItems = d.quoteItems || [];
    const qSet = d.quoteSettings || DEFAULT_QUOTATION_SETTINGS;
    const groupLabels = { B: 'B: Statutory', C: 'C: Allowance', E: 'E: Reliever', G: 'G: Service Chg' };
    const qItemsEditorHtml = qItems.map((it, idx) => `
      <div class="p-2 rounded-lg bg-white dark:bg-obsidian-900 border ${it.enabled ? 'border-slate-200 dark:border-slate-700' : 'border-dashed border-slate-300 dark:border-slate-700 opacity-55'} space-y-1.5 text-[10.5px]">
        <div class="flex items-center gap-1.5">
          <input type="checkbox" ${it.enabled ? 'checked' : ''} onchange="updateFullQuoteItem(${idx},'enabled',this.checked,true)" title="Tick to include & show / Untick to hide & exclude from total" class="w-3.5 h-3.5 accent-emerald-600 shrink-0" />
          <span class="px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase shrink-0 ${it.group==='B'?'bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-300':it.group==='C'?'bg-amber-100 text-amber-800 dark:bg-gold-400/20 dark:text-gold-400':it.group==='E'?'bg-purple-100 text-purple-800 dark:bg-purple-500/20 dark:text-purple-300':'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'}">${groupLabels[it.group] || it.group}</span>
          <input type="text" value="${esc(it.label)}" oninput="updateFullQuoteItem(${idx},'label',this.value)" placeholder="Row Description" class="flex-1 min-w-0 px-1.5 py-1 rounded bg-slate-50 dark:bg-obsidian-950 border border-slate-200 dark:border-slate-700 font-semibold text-[10.5px]" />
          <button type="button" onclick="removeFullQuoteItem(${idx})" title="Delete Row" class="px-1.5 py-0.5 text-crimson-500 hover:bg-red-50 dark:hover:bg-crimson-600/20 rounded font-extrabold">&times;</button>
        </div>
        <div class="flex flex-wrap items-center gap-1.5 pl-5">
          <select onchange="updateFullQuoteItem(${idx},'group',this.value,true)" class="px-1.5 py-1 rounded bg-slate-50 dark:bg-obsidian-950 border border-slate-200 dark:border-slate-700 text-[10px] font-bold">
            <option value="B" ${it.group==='B'?'selected':''}>Sec B (Statutory)</option>
            <option value="C" ${it.group==='C'?'selected':''}>Sec C (Allowance)</option>
            <option value="E" ${it.group==='E'?'selected':''}>Sec E (Reliever)</option>
            <option value="G" ${it.group==='G'?'selected':''}>Sec G (Service Chg)</option>
          </select>
          <select onchange="updateFullQuoteItem(${idx},'mode',this.value,true)" class="px-1.5 py-1 rounded bg-slate-50 dark:bg-obsidian-950 border border-slate-200 dark:border-slate-700 text-[10px] font-semibold">
            <option value="pct_gross" ${it.mode==='pct_gross'?'selected':''}>% of Gross (A)</option>
            <option value="pct_fixed_base" ${it.mode==='pct_fixed_base'?'selected':''}>% of Base ₹</option>
            <option value="fixed" ${it.mode==='fixed'?'selected':''}>Fixed ₹ / Month</option>
            <option value="pct_sumD" ${it.mode==='pct_sumD'?'selected':''}>% of Sum Total (D)</option>
            <option value="pct_subF" ${it.mode==='pct_subF'?'selected':''}>% of Sub-Total (F)</option>
          </select>
          <div class="flex items-center gap-1">
            <span class="text-[9.5px] text-slate-500 font-bold">${it.mode==='fixed'?'₹':'%'}</span>
            <input type="number" step="any" min="0" value="${esc(it.rate)}" oninput="updateFullQuoteItem(${idx},'rate',this.value)" class="w-16 px-1.5 py-1 rounded bg-amber-50 dark:bg-obsidian-950 border border-amber-400 font-mono font-bold text-right text-[10.5px]" />
          </div>
          ${it.mode === 'pct_fixed_base' ? `
            <div class="flex items-center gap-1">
              <span class="text-[9.5px] text-slate-500 font-bold">Base ₹</span>
              <input type="number" step="any" min="0" value="${esc(it.baseAmount)}" oninput="updateFullQuoteItem(${idx},'baseAmount',this.value)" class="w-16 px-1.5 py-1 rounded bg-blue-50 dark:bg-obsidian-950 border border-blue-300 font-mono font-bold text-right text-[10.5px]" />
            </div>` : ''}
        </div>
      </div>`).join('');

    specificEditorHtml = `
      <!-- Include / Exclude Sections of Full Request Letter -->
      <div class="p-3 rounded-xl bg-purple-50/70 dark:bg-purple-500/10 border border-purple-200 dark:border-purple-500/30 space-y-2">
        <div class="text-[10px] font-bold uppercase text-purple-800 dark:text-purple-300">Sections Included in Full Proposal PDF</div>
        <div class="grid grid-cols-2 gap-1.5 text-[11px] font-semibold">
          <label class="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" ${d.includeCoverTech?'checked':''} onchange="updateReqLetterField('includeCoverTech',this.checked); renderRequestLetterPage();" class="accent-purple-600" /> Cover + Technical Info</label>
          <label class="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" ${d.includeTermsRates?'checked':''} onchange="updateReqLetterField('includeTermsRates',this.checked); renderRequestLetterPage();" class="accent-purple-600" /> Terms, Rates & Conditions</label>
          <label class="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" ${d.includeSitesPortfolio?'checked':''} onchange="updateReqLetterField('includeSitesPortfolio',this.checked); renderRequestLetterPage();" class="accent-purple-600" /> ${pSites.length} Project Sites Table</label>
          <label class="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" ${d.includeFinancialQuote?'checked':''} onchange="updateReqLetterField('includeFinancialQuote',this.checked); renderRequestLetterPage();" class="accent-purple-600" /> Financial Quotation</label>
        </div>
      </div>

      <div>
        <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Proposal Opening Paragraph</label>
        <textarea rows="3" oninput="updateReqLetterField('fullProposalP1',this.value)" class="${inpCls}">${esc(d.fullProposalP1)}</textarea>
      </div>
      <div>
        <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Security Framework & Compliance Paragraph</label>
        <textarea rows="2" oninput="updateReqLetterField('fullProposalP2',this.value)" class="${inpCls}">${esc(d.fullProposalP2)}</textarea>
      </div>
      <div>
        <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Closing Meeting Note</label>
        <textarea rows="2" oninput="updateReqLetterField('fullProposalClosing',this.value)" class="${inpCls}">${esc(d.fullProposalClosing)}</textarea>
      </div>

      <!-- Editable Facilities Provided (Page 1 — Includes GST/EPFO/ESIC, No Accidental Insurance) -->
      <details ${reqEditorOpenPanels.facilities ? 'open' : ''} ontoggle="onReqEditorPanelToggle('facilities',this.open,'cover')" class="p-3 rounded-xl bg-teal-50/70 dark:bg-teal-500/10 border border-teal-200 dark:border-teal-500/30 text-xs">
        <summary class="font-bold uppercase text-[10px] text-teal-800 dark:text-teal-300 cursor-pointer">Page 1: Facilities Provided (GST / EPFO / ESIC)</summary>
        <div class="mt-2 space-y-1.5">
          <textarea rows="3" oninput="updateReqLetterField('facilitiesList', this.value.split('\\n').map(x=>x.trim()).filter(Boolean))" class="${inpCls} uppercase font-semibold">${esc((d.facilitiesList || DEFAULT_REQ_FACILITIES).join('\n'))}</textarea>
          <div class="text-[10px] text-slate-500">One facility per line (shown in FACILITIES PROVIDED box on Page 1).</div>
        </div>
      </details>

      <!-- Editable Project Sites Portfolio Table (Add New Site / Edit / Delete / Import Active Sites) -->
      <details ${reqEditorOpenPanels.sites ? 'open' : ''} ontoggle="onReqEditorPanelToggle('sites',this.open,'sites')" class="p-3 rounded-xl bg-blue-50/70 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 text-xs">
        <summary class="font-bold uppercase text-[10px] text-blue-800 dark:text-blue-300 cursor-pointer flex items-center justify-between">
          <span>Page 4: Project Sites Table (${pSites.length} Sites) — Add / Edit / Remove</span>
        </summary>
        <div class="space-y-2.5 mt-2.5">
          <!-- Quick Add New Site Form -->
          <div class="p-2.5 rounded-xl bg-white dark:bg-obsidian-950 border border-blue-300 dark:border-blue-500/40 space-y-2">
            <div class="text-[10px] font-extrabold uppercase text-blue-700 dark:text-blue-300">+ Add New Site to Portfolio Table</div>
            <div class="grid grid-cols-12 gap-1.5">
              <input id="req-new-site-name" type="text" placeholder="Project / Site Name *" class="col-span-5 px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-obsidian-900 border border-slate-300 dark:border-slate-700 text-[11px] font-bold uppercase" />
              <input id="req-new-site-loc" type="text" placeholder="Location *" class="col-span-4 px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-obsidian-900 border border-slate-300 dark:border-slate-700 text-[11px] uppercase" />
              <input id="req-new-site-str" type="text" placeholder="Str." class="col-span-3 px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-obsidian-900 border border-slate-300 dark:border-slate-700 text-[11px] font-mono font-bold text-center" />
            </div>
            <div class="flex flex-wrap items-center gap-1.5">
              <button type="button" onclick="addReqPortfolioSite()" class="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[10.5px] font-bold shadow transition">+ Add Site</button>
              <button type="button" onclick="importPortalSitesToReqPortfolio()" class="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold transition">+ Import Portal Sites</button>
              <button type="button" onclick="resetReqPortfolioSites()" class="px-2.5 py-1.5 rounded-lg bg-slate-200 dark:bg-obsidian-800 hover:bg-slate-300 text-slate-700 dark:text-slate-300 text-[10px] font-bold transition">Reset Default 54</button>
            </div>
          </div>

          <input type="text" value="${esc(reqPortfolioSearch)}" oninput="reqPortfolioSearch=this.value; renderRequestLetterPage();" placeholder="Search site in table..." class="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-[11px]" />

          <div class="max-h-60 overflow-y-auto space-y-1 pr-0.5">
            ${sitesEditorRowsHtml || '<div class="text-center text-[11px] text-slate-400 py-3">No matching sites found.</div>'}
          </div>
        </div>
      </details>

      <!-- Editable Page 3 Monthly Charges (Tick/Untick Show/Hide + Edit Labels & Rates) -->
      <details ${reqEditorOpenPanels.rates ? 'open' : ''} ontoggle="onReqEditorPanelToggle('rates',this.open,'terms')" class="p-3 rounded-xl bg-amber-50/70 dark:bg-gold-400/5 border border-amber-200 dark:border-gold-400/25 text-xs">
        <summary class="font-bold uppercase text-[10px] text-amber-800 dark:text-gold-400 cursor-pointer">Page 3: Monthly Charges (Tick/Untick & Edit Rates)</summary>
        <div class="space-y-1.5 mt-2.5">
          ${rateInputsHtml}
          <div class="pt-1.5">
            <label class="block text-[9.5px] font-bold uppercase text-slate-500 mb-0.5">Terms Table Footnote (GST / Service Charge Note)</label>
            <textarea rows="2" oninput="updateReqLetterField('termsRateNote',this.value)" class="${inpCls} text-[10.5px]">${esc(d.termsRateNote)}</textarea>
          </div>
        </div>
      </details>

      <!-- Editable Financial Quotation (EVERY Field Editable + Tick/Untick to Show/Hide Any Row or Column!) -->
      <details ${reqEditorOpenPanels.quote ? 'open' : ''} ontoggle="onReqEditorPanelToggle('quote',this.open,'quote')" class="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-xs">
        <summary class="font-bold uppercase text-[10px] text-emerald-800 dark:text-emerald-300 cursor-pointer">Page 5: Financial Quotation — Edit Every Field & Tick/Untick</summary>
        <div class="space-y-3 mt-2.5">
          <div class="grid grid-cols-3 gap-2">
            <div><label class="block text-[9px] font-bold text-slate-500">Area & Shift Label</label><input type="text" value="${esc(d.rateAreaLabel)}" oninput="updateReqLetterField('rateAreaLabel',this.value)" class="${inpCls}" /></div>
            <div><label class="block text-[9px] font-bold text-slate-500">Valid Period</label><input type="text" value="${esc(d.rateValidityPeriod)}" oninput="updateReqLetterField('rateValidityPeriod',this.value)" class="${inpCls} font-mono" /></div>
            <div><label class="block text-[9px] font-bold text-slate-500">Work Days (e.g. 26/30)</label><input type="number" min="1" max="31" value="${esc(qSet.workDays)}" oninput="updateFullQuoteSetting('workDays',Number(this.value)||26)" class="${inpCls} font-mono font-bold text-center" /></div>
          </div>

          <!-- 1. Designation Columns (Tick/Untick to Show/Hide + Daily Rate) -->
          <div class="space-y-1.5">
            <div class="flex items-center justify-between">
              <span class="text-[10px] font-extrabold uppercase text-emerald-800 dark:text-emerald-300">1. Designations & Daily Basic+VDA (Untick to Hide Column)</span>
              <button type="button" onclick="addFullQuoteCol()" class="px-2 py-0.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold">+ Add Col</button>
            </div>
            <div class="space-y-1">${qColsEditorHtml}</div>
          </div>

          <!-- 2. Base & Summary Row Visibility + Labels -->
          <div class="p-2 rounded-lg bg-white dark:bg-obsidian-950 border border-slate-200 dark:border-slate-800 space-y-1.5 text-[10.5px]">
            <div class="text-[9.5px] font-extrabold uppercase text-slate-500">2. Base & Total Rows (Tick / Untick)</div>
            <div class="grid grid-cols-2 gap-1.5">
              <label class="flex items-center gap-1.5 cursor-pointer font-semibold"><input type="checkbox" ${qSet.showDailyRow?'checked':''} onchange="updateFullQuoteSetting('showDailyRow',this.checked,true)" class="accent-emerald-600" /> Row A: Basic+VDA Daily</label>
              <label class="flex items-center gap-1.5 cursor-pointer font-semibold"><input type="checkbox" ${qSet.showGrossRow?'checked':''} onchange="updateFullQuoteSetting('showGrossRow',this.checked,true)" class="accent-emerald-600" /> Gross Wages (${qSet.workDays}d)</label>
              <label class="flex items-center gap-1.5 cursor-pointer font-semibold"><input type="checkbox" ${qSet.showSumDRow?'checked':''} onchange="updateFullQuoteSetting('showSumDRow',this.checked,true)" class="accent-emerald-600" /> Row D: Sum Total</label>
              <label class="flex items-center gap-1.5 cursor-pointer font-semibold"><input type="checkbox" ${qSet.showSubFRow?'checked':''} onchange="updateFullQuoteSetting('showSubFRow',this.checked,true)" class="accent-emerald-600" /> Row F: Sub-Total</label>
              <label class="flex items-center gap-1.5 cursor-pointer font-semibold"><input type="checkbox" ${qSet.showGrandHRow?'checked':''} onchange="updateFullQuoteSetting('showGrandHRow',this.checked,true)" class="accent-emerald-600" /> Row H: Grand Total</label>
              <label class="flex items-center gap-1.5 cursor-pointer font-semibold"><input type="checkbox" ${qSet.showGstNote?'checked':''} onchange="updateFullQuoteSetting('showGstNote',this.checked,true)" class="accent-emerald-600" /> GST Extra Line</label>
            </div>
            <div class="grid grid-cols-2 gap-1.5 pt-1">
              <input type="text" value="${esc(qSet.dailyLabel)}" oninput="updateFullQuoteSetting('dailyLabel',this.value)" placeholder="Row A Label" class="px-2 py-1 rounded bg-slate-50 dark:bg-obsidian-900 border border-slate-200 dark:border-slate-700 text-[10px]" />
              <input type="text" value="${esc(qSet.grossLabel)}" oninput="updateFullQuoteSetting('grossLabel',this.value)" placeholder="Gross Label" class="px-2 py-1 rounded bg-slate-50 dark:bg-obsidian-900 border border-slate-200 dark:border-slate-700 text-[10px]" />
            </div>
          </div>

          <!-- 3. Statutory, Allowances, Reliever & Service Charge Rows (Every Field Editable + Tick/Untick!) -->
          <div class="space-y-1.5">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[10px] font-extrabold uppercase text-emerald-800 dark:text-emerald-300">3. Statutory, Allowances, Reliever & Service Charge</span>
              <div class="flex items-center gap-1">
                <button type="button" onclick="addFullQuoteItem('C')" class="px-2 py-0.5 rounded bg-amber-500 hover:bg-gold-400 text-obsidian-950 text-[10px] font-bold">+ Allowance / Row</button>
                <button type="button" onclick="resetFullQuoteDefaults()" class="px-2 py-0.5 rounded bg-slate-200 dark:bg-obsidian-800 text-slate-700 dark:text-slate-300 text-[10px] font-bold">Reset</button>
              </div>
            </div>
            <div class="space-y-1.5 max-h-72 overflow-y-auto pr-0.5">${qItemsEditorHtml}</div>
            <p class="text-[10px] text-slate-500">Untick any checkbox to hide that row/rate from the quotation and automatically exclude it from Grand Total!</p>
          </div>

          <!-- 4. Editable GST & Footer Notes -->
          <div class="space-y-1.5 pt-1 border-t border-emerald-200 dark:border-emerald-500/30">
            <div>
              <label class="block text-[9.5px] font-bold uppercase text-crimson-600 dark:text-red-400 mb-0.5">GST Notice Line</label>
              <input type="text" value="${esc(qSet.gstNote)}" oninput="updateFullQuoteSetting('gstNote',this.value)" class="${inpCls} font-bold text-[10.5px]" />
            </div>
            <div>
              <label class="block text-[9.5px] font-bold uppercase text-slate-500 mb-0.5">Footer Note 1</label>
              <textarea rows="2" oninput="updateFullQuoteSetting('footerNote1',this.value)" class="${inpCls} text-[10.5px]">${esc(qSet.footerNote1)}</textarea>
            </div>
            <div>
              <label class="block text-[9.5px] font-bold uppercase text-slate-500 mb-0.5">Footer Note 2</label>
              <textarea rows="2" oninput="updateFullQuoteSetting('footerNote2',this.value)" class="${inpCls} text-[10.5px]">${esc(qSet.footerNote2)}</textarea>
            </div>
          </div>
        </div>
      </details>
    `;
  }

  document.getElementById('main-content').innerHTML = `
    <!-- Step 1: Prominent 2-Option Format Selector (One-Page vs Full Multi-Page) -->
    <div class="no-print grid sm:grid-cols-2 gap-3 mb-5">
      <button type="button" onclick="selectReqLetterFormat('onepage')" class="text-left p-4 rounded-2xl border-2 transition flex items-start gap-3.5 ${
        !isFull
          ? 'bg-amber-50 dark:bg-gold-400/15 border-amber-500 dark:border-gold-400 shadow-md'
          : 'bg-white dark:bg-obsidian-900 border-slate-200 dark:border-slate-800 hover:border-amber-400'
      }">
        <div class="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${!isFull ? 'bg-amber-500 text-obsidian-950' : 'bg-slate-100 dark:bg-obsidian-800 text-slate-500'}">
          <i data-lucide="file-text" class="w-5 h-5"></i>
        </div>
        <div class="min-w-0">
          <div class="flex items-center gap-2">
            <span class="font-display text-lg font-bold uppercase text-slate-900 dark:text-white">One-Page Request Letter</span>
            ${!isFull ? '<span class="px-2 py-0.5 rounded-full text-[9px] font-extrabold bg-amber-500 text-obsidian-950 uppercase">Selected</span>' : ''}
          </div>
          <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Compact 1-page formal request on N.C.S.S. letterhead (Deployment Request OR Company Intro & Benefits).</p>
        </div>
      </button>

      <button type="button" onclick="selectReqLetterFormat('full')" class="text-left p-4 rounded-2xl border-2 transition flex items-start gap-3.5 ${
        isFull
          ? 'bg-purple-50 dark:bg-purple-500/15 border-purple-500 shadow-md'
          : 'bg-white dark:bg-obsidian-900 border-slate-200 dark:border-slate-800 hover:border-purple-400'
      }">
        <div class="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${isFull ? 'bg-purple-600 text-white' : 'bg-slate-100 dark:bg-obsidian-800 text-slate-500'}">
          <i data-lucide="files" class="w-5 h-5"></i>
        </div>
        <div class="min-w-0">
          <div class="flex items-center gap-2">
            <span class="font-display text-lg font-bold uppercase text-slate-900 dark:text-white">Full Request Letter (Multi-Page Pack)</span>
            ${isFull ? '<span class="px-2 py-0.5 rounded-full text-[9px] font-extrabold bg-purple-600 text-white uppercase">Selected</span>' : ''}
          </div>
          <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Complete corporate dossier: Cover & Tech Info + Proposal Letter + Terms & Charges + Editable Sites Table + Editable Financial Quotation.</p>
        </div>
      </button>
    </div>

    <!-- Action Bar -->
    <div class="no-print bg-white dark:bg-obsidian-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm mb-5 flex flex-wrap items-center justify-between gap-3">
      <div>
        <div class="font-display text-lg font-bold uppercase text-slate-900 dark:text-white">
          ${isFull ? 'Full Multi-Page Security Proposal Pack' : 'Single-Page Official Request Letter'}
        </div>
        <div class="text-[11px] text-slate-500">Ref No. auto-increments from previous request letters (<span class="font-mono font-bold">${d.refNo}</span>).</div>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <button onclick="createNewReqLetter('${d.format}')" class="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5">
          <i data-lucide="file-plus" class="w-3.5 h-3.5"></i> + New Letter
        </button>
        <button onclick="saveCurrentReqLetter()" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5">
          <i data-lucide="save" class="w-3.5 h-3.5"></i> Save Letter
        </button>
        <button onclick="requestReqLetterDownload('jpg')" class="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow inline-flex items-center gap-1.5">
          <i data-lucide="image" class="w-3.5 h-3.5"></i> Download JPG
        </button>
        <button onclick="requestReqLetterDownload('pdf')" class="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-gold-400 hover:from-gold-400 hover:to-amber-400 text-obsidian-950 text-xs font-extrabold shadow inline-flex items-center gap-1.5">
          <i data-lucide="download" class="w-3.5 h-3.5"></i> Download PDF (Choose Stamps)
        </button>
      </div>
    </div>

    <!-- Dual-Pane Width Slider & Quick Page Jump Bar -->
    <div class="no-print bg-white dark:bg-obsidian-900 rounded-2xl px-4 py-2.5 border border-slate-200 dark:border-slate-800 shadow-sm mb-3 flex flex-wrap items-center justify-between gap-3">
      <div class="flex flex-wrap items-center gap-2 text-[11px]">
        <span class="font-extrabold uppercase text-amber-700 dark:text-gold-400 inline-flex items-center gap-1">
          <i data-lucide="sliders-horizontal" class="w-3.5 h-3.5"></i> Editor / Preview Split:
        </span>
        <input id="req-split-slider" type="range" min="28" max="64" value="${reqSplitPercent}" oninput="setReqSplitPercent(this.value)" class="w-28 sm:w-36 accent-amber-500 cursor-pointer" title="Slide to resize Editor vs Preview width" />
        <span id="req-split-pct-label" class="font-mono font-bold text-slate-600 dark:text-slate-300 w-16">${reqSplitPercent}% / ${100 - reqSplitPercent}%</span>
        <div class="hidden sm:inline-flex items-center gap-1">
          <button type="button" onclick="setReqSplitPercent(35)" class="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-obsidian-800 hover:bg-amber-500 hover:text-obsidian-950 text-[10px] font-bold transition">35/65</button>
          <button type="button" onclick="setReqSplitPercent(45)" class="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-obsidian-800 hover:bg-amber-500 hover:text-obsidian-950 text-[10px] font-bold transition">45/55</button>
          <button type="button" onclick="setReqSplitPercent(55)" class="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-obsidian-800 hover:bg-amber-500 hover:text-obsidian-950 text-[10px] font-bold transition">55/45</button>
        </div>
      </div>

      ${isFull ? `
        <div class="flex flex-wrap items-center gap-1.5 text-[10.5px] font-bold">
          <span class="text-slate-400 uppercase text-[9.5px] mr-0.5">Jump Preview:</span>
          ${d.includeCoverTech ? `<button type="button" onclick="scrollToReqPreviewPage('cover')" class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-obsidian-800 hover:bg-amber-500 hover:text-obsidian-950 transition">P1: Cover</button>` : ''}
          <button type="button" onclick="scrollToReqPreviewPage('letter')" class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-obsidian-800 hover:bg-amber-500 hover:text-obsidian-950 transition">P2: Letter</button>
          ${d.includeTermsRates ? `<button type="button" onclick="scrollToReqPreviewPage('terms')" class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-obsidian-800 hover:bg-amber-500 hover:text-obsidian-950 transition">P3: Terms</button>` : ''}
          ${d.includeSitesPortfolio ? `<button type="button" onclick="scrollToReqPreviewPage('sites')" class="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 hover:bg-blue-600 hover:text-white transition">P4: Sites</button>` : ''}
          ${d.includeFinancialQuote ? `<button type="button" onclick="scrollToReqPreviewPage('quote')" class="px-2.5 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-600 hover:text-white transition">P5: Financial Quotation</button>` : ''}
        </div>` : `
        <div class="text-[10.5px] font-semibold text-slate-500">Both panes scroll independently &bull; Drag center bar or use slider</div>`}
    </div>

    <!-- Split Editor + Live Official Preview (Independent Scroll + Draggable Divider!) -->
    <div id="req-workbench-split" style="--req-split-pct: ${reqSplitPercent}%" class="flex flex-col lg:flex-row gap-4 lg:gap-0 mb-6">
      <div id="req-editor-pane" class="no-print bg-white dark:bg-obsidian-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3.5">
        <div class="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
          <span class="text-[10.5px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-gold-400">1. Edit Fields (Scrolls Separately)</span>
          ${isFull && d.includeFinancialQuote ? `<button type="button" onclick="reqEditorOpenPanels.quote=true; renderRequestLetterPage(); setTimeout(()=>scrollToReqPreviewPage('quote'),80);" class="px-2 py-0.5 rounded-lg bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 text-[10px] font-bold hover:bg-emerald-600 hover:text-white transition">Edit Quotation →</button>` : ''}
        </div>
        <div class="grid grid-cols-2 gap-2.5">
          <div>
            <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Reference No. (Auto)</label>
            <div class="flex gap-1">
              <input type="text" value="${esc(d.refNo)}" oninput="updateReqLetterField('refNo',this.value)" class="${inpCls} font-mono font-bold" />
              <button type="button" onclick="updateReqLetterField('refNo', generateNextDocRefNo('request')); renderRequestLetterPage();" title="Generate Next Ref No." class="px-2.5 rounded-xl bg-slate-200 dark:bg-obsidian-800 text-xs font-bold"><i data-lucide="refresh-cw" class="w-3.5 h-3.5"></i></button>
            </div>
          </div>
          <div>
            <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Date</label>
            <input type="text" value="${esc(d.date)}" oninput="updateReqLetterField('date',this.value)" class="${inpCls} font-mono" />
          </div>
        </div>

        <div class="grid grid-cols-2 gap-2.5">
          <div>
            <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Recipient / To Dept.</label>
            <input type="text" value="${esc(d.recipientDesignation)}" oninput="updateReqLetterField('recipientDesignation',this.value)" placeholder="e.g., HR / Site Incharge" class="${inpCls}" />
          </div>
          <div>
            <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Project / Short Name</label>
            <input type="text" value="${esc(d.projectShortName)}" oninput="updateReqLetterField('projectShortName',this.value)" placeholder="e.g., BRBCL Project" class="${inpCls}" />
          </div>
        </div>

        <div>
          <label class="block text-[10px] font-bold uppercase text-amber-700 dark:text-gold-400 mb-1">Target Company / Organization Name *</label>
          <input type="text" value="${esc(d.companyName)}" oninput="updateReqLetterField('companyName',this.value)" placeholder="e.g., BRBCL, KHERA, NABINAGAR" class="${inpCls} font-bold border-amber-400" />
        </div>

        <div>
          <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Company Address / District, State</label>
          <textarea rows="2" oninput="updateReqLetterField('companyAddress',this.value)" placeholder="Full address, District, State" class="${inpCls}">${esc(d.companyAddress)}</textarea>
        </div>

        <div>
          <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Subject</label>
          <input type="text" value="${esc(d.subject)}" oninput="updateReqLetterField('subject',this.value)" class="${inpCls} font-semibold" />
        </div>

        ${specificEditorHtml}
      </div>

      <!-- DRAGGABLE VERTICAL RESIZER HANDLE (Desktop) -->
      <div id="req-split-resizer" class="no-print hidden lg:flex" onmousedown="initReqSplitDrag(event)" ontouchstart="initReqSplitDrag(event)" title="Drag left/right to resize Editor & Preview">
        <div class="req-resizer-bar w-1 h-16 rounded-full bg-slate-300 dark:bg-slate-700 transition-all"></div>
      </div>

      <!-- RIGHT: Live Official Letterhead / Multi-Page Preview (Independent Scroll!) -->
      <div id="req-preview-pane" class="bg-slate-200/80 dark:bg-obsidian-900/60 rounded-2xl p-3 sm:p-5 border border-slate-300 dark:border-slate-800 overflow-x-auto">
        <div id="req-letter-print-area" class="space-y-5"></div>
      </div>
    </div>

    <!-- Saved Request Letters History -->
    <div class="no-print bg-white dark:bg-obsidian-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
      <div class="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
        <h4 class="font-display text-lg font-bold uppercase">Saved Request Letters (${(state.requestLetters || []).length})</h4>
        <span class="text-[11px] text-slate-500">Auto-numbered sequentially from previous letters</span>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead class="bg-slate-100 dark:bg-obsidian-950 text-[10px] uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
            <tr><th class="px-4 py-2.5">Ref No.</th><th class="px-4 py-2.5">Format</th><th class="px-4 py-2.5">Date</th><th class="px-4 py-2.5">Target Company & Subject</th><th class="px-4 py-2.5 text-right">Action</th></tr>
          </thead>
          <tbody>${savedRows || '<tr><td colspan="5" class="p-6 text-center text-xs text-slate-400">No request letters saved yet.</td></tr>'}</tbody>
        </table>
      </div>
    </div>
  `;

  renderReqLetterPreview();
  const edEl = document.getElementById('req-editor-pane');
  if (edEl && prevEditorScroll > 0) edEl.scrollTop = prevEditorScroll;
  const pvEl = document.getElementById('req-preview-pane');
  if (pvEl && prevPreviewScroll > 0) pvEl.scrollTop = prevPreviewScroll;
}

function updateReqLetterField(key, value) {
  if (!activeReqLetterDraft) return;
  activeReqLetterDraft[key] = value;
  renderReqLetterPreview();
}

function updateFullReqRate(idx, field, value, rerenderEditor = false) {
  if (!activeReqLetterDraft) return;
  ensureReqLetterDraftDefaults(activeReqLetterDraft);
  if (!activeReqLetterDraft.fullRates[idx]) return;
  activeReqLetterDraft.fullRates[idx][field] = value;
  if (rerenderEditor) renderRequestLetterPage();
  else renderReqLetterPreview();
}

// --- Project Sites Portfolio Editor Actions ---
function addReqPortfolioSite() {
  if (!activeReqLetterDraft) return;
  ensureReqLetterDraftDefaults(activeReqLetterDraft);
  const nameEl = document.getElementById('req-new-site-name');
  const locEl = document.getElementById('req-new-site-loc');
  const strEl = document.getElementById('req-new-site-str');
  const name = (nameEl?.value || '').trim().toUpperCase();
  const location = (locEl?.value || '').trim().toUpperCase();
  const strength = (strEl?.value || '').trim() || '10';
  if (!name) {
    showToast('Please enter the Project / Site Name first.', 'error');
    nameEl?.focus();
    return;
  }
  activeReqLetterDraft.portfolioSites.push({ name, location: location || 'BIHAR', strength });
  state.reqPortfolioSites = JSON.parse(JSON.stringify(activeReqLetterDraft.portfolioSites));
  saveState();
  reqEditorOpenPanels.sites = true;
  renderRequestLetterPage();
  showToast(`Added "${name}" to Project Sites Table (#${activeReqLetterDraft.portfolioSites.length})!`, 'success');
}

function updateReqPortfolioSite(idx, field, value) {
  if (!activeReqLetterDraft) return;
  ensureReqLetterDraftDefaults(activeReqLetterDraft);
  if (!activeReqLetterDraft.portfolioSites[idx]) return;
  activeReqLetterDraft.portfolioSites[idx][field] = value;
  state.reqPortfolioSites = JSON.parse(JSON.stringify(activeReqLetterDraft.portfolioSites));
  renderReqLetterPreview();
}

function removeReqPortfolioSite(idx) {
  if (!activeReqLetterDraft) return;
  ensureReqLetterDraftDefaults(activeReqLetterDraft);
  const rem = activeReqLetterDraft.portfolioSites[idx];
  if (!rem) return;
  activeReqLetterDraft.portfolioSites.splice(idx, 1);
  state.reqPortfolioSites = JSON.parse(JSON.stringify(activeReqLetterDraft.portfolioSites));
  saveState();
  reqEditorOpenPanels.sites = true;
  renderRequestLetterPage();
  showToast(`Removed "${rem.name}" from Project Sites Table.`, 'info');
}

function importPortalSitesToReqPortfolio() {
  if (!activeReqLetterDraft) return;
  ensureReqLetterDraftDefaults(activeReqLetterDraft);
  const existingNames = new Set(activeReqLetterDraft.portfolioSites.map(s => String(s.name || '').trim().toUpperCase()));
  let added = 0;
  (state.sites || []).forEach(st => {
    const nm = String(st.name || '').trim().toUpperCase();
    if (!nm || existingNames.has(nm)) return;
    const staffCount = (state.personnel || []).filter(p => p.siteId === st.id && p.status === 'Active').length;
    activeReqLetterDraft.portfolioSites.push({
      name: nm,
      location: String(st.city || 'BIHAR').trim().toUpperCase(),
      strength: String(staffCount || 10).padStart(2, '0')
    });
    existingNames.add(nm);
    added++;
  });
  if (added > 0) {
    state.reqPortfolioSites = JSON.parse(JSON.stringify(activeReqLetterDraft.portfolioSites));
    saveState();
    reqEditorOpenPanels.sites = true;
    renderRequestLetterPage();
    showToast(`Imported ${added} active portal site(s) into Request Letter table!`, 'success');
  } else {
    showToast('All active portal sites are already present in the table.', 'info');
  }
}

function resetReqPortfolioSites() {
  if (!activeReqLetterDraft) return;
  if (!confirm('Reset Project Sites table back to the default 54 projects?')) return;
  const defaults = NCSS_54_PROJECT_SITES.map(s => ({ name: String(s[1]), location: String(s[2]), strength: String(s[3]) }));
  activeReqLetterDraft.portfolioSites = defaults;
  state.reqPortfolioSites = JSON.parse(JSON.stringify(defaults));
  saveState();
  reqEditorOpenPanels.sites = true;
  renderRequestLetterPage();
  showToast('Project Sites table reset to default 54 projects.', 'info');
}

// --- Financial Quotation Fully-Editable Actions ---
function updateFullQuoteCol(idx, field, value, rerenderEditor = false) {
  if (!activeReqLetterDraft) return;
  ensureReqLetterDraftDefaults(activeReqLetterDraft);
  if (!activeReqLetterDraft.quoteCols[idx]) return;
  activeReqLetterDraft.quoteCols[idx][field] = value;
  // Keep legacy quoteBasic in sync
  const col = activeReqLetterDraft.quoteCols[idx];
  if (field === 'daily' && activeReqLetterDraft.quoteBasic && col.key in activeReqLetterDraft.quoteBasic) {
    activeReqLetterDraft.quoteBasic[col.key] = value;
  }
  if (rerenderEditor) {
    reqEditorOpenPanels.quote = true;
    renderRequestLetterPage();
  } else {
    renderReqLetterPreview();
  }
}

function addFullQuoteCol() {
  if (!activeReqLetterDraft) return;
  ensureReqLetterDraftDefaults(activeReqLetterDraft);
  activeReqLetterDraft.quoteCols.push({
    key: `col_${Date.now()}`,
    enabled: true,
    title: 'Custom Role',
    sub: '(8 Hrs)',
    daily: ''
  });
  reqEditorOpenPanels.quote = true;
  renderRequestLetterPage();
}

function removeFullQuoteCol(idx) {
  if (!activeReqLetterDraft) return;
  ensureReqLetterDraftDefaults(activeReqLetterDraft);
  if (activeReqLetterDraft.quoteCols.length <= 1) return;
  activeReqLetterDraft.quoteCols.splice(idx, 1);
  reqEditorOpenPanels.quote = true;
  renderRequestLetterPage();
}

function updateFullQuoteItem(idx, field, value, rerenderEditor = false) {
  if (!activeReqLetterDraft) return;
  ensureReqLetterDraftDefaults(activeReqLetterDraft);
  const item = activeReqLetterDraft.quoteItems[idx];
  if (!item) return;
  if (field === 'rate' || field === 'baseAmount') {
    item[field] = value === '' ? 0 : (Number(value) || 0);
  } else {
    item[field] = value;
  }
  if (rerenderEditor) {
    reqEditorOpenPanels.quote = true;
    renderRequestLetterPage();
  } else {
    renderReqLetterPreview();
  }
}

function addFullQuoteItem(group = 'C') {
  if (!activeReqLetterDraft) return;
  ensureReqLetterDraftDefaults(activeReqLetterDraft);
  activeReqLetterDraft.quoteItems.push({
    id: `qi_${Date.now()}`,
    group,
    enabled: true,
    label: 'Custom Allowance / Charge',
    mode: 'pct_gross',
    rate: 5,
    baseAmount: 0
  });
  reqEditorOpenPanels.quote = true;
  renderRequestLetterPage();
}

function removeFullQuoteItem(idx) {
  if (!activeReqLetterDraft) return;
  ensureReqLetterDraftDefaults(activeReqLetterDraft);
  activeReqLetterDraft.quoteItems.splice(idx, 1);
  reqEditorOpenPanels.quote = true;
  renderRequestLetterPage();
}

function updateFullQuoteSetting(field, value, rerenderEditor = false) {
  if (!activeReqLetterDraft) return;
  ensureReqLetterDraftDefaults(activeReqLetterDraft);
  const prevDays = activeReqLetterDraft.quoteSettings.workDays;
  activeReqLetterDraft.quoteSettings[field] = value;
  if (field === 'workDays' && activeReqLetterDraft.quoteSettings.grossLabel === `Gross Wages for ${prevDays} Days`) {
    activeReqLetterDraft.quoteSettings.grossLabel = `Gross Wages for ${value} Days`;
  }
  if (rerenderEditor) {
    reqEditorOpenPanels.quote = true;
    renderRequestLetterPage();
  } else {
    renderReqLetterPreview();
  }
}

function resetFullQuoteDefaults() {
  if (!activeReqLetterDraft) return;
  if (!confirm('Reset Financial Quotation columns, rows & rates back to default?')) return;
  activeReqLetterDraft.quoteCols = JSON.parse(JSON.stringify(DEFAULT_QUOTATION_COLS));
  activeReqLetterDraft.quoteItems = JSON.parse(JSON.stringify(DEFAULT_QUOTATION_ITEMS));
  activeReqLetterDraft.quoteSettings = { ...DEFAULT_QUOTATION_SETTINGS };
  reqEditorOpenPanels.quote = true;
  renderRequestLetterPage();
  showToast('Financial Quotation reset to defaults.', 'info');
}

function updateFullQuoteBasic(colKey, value) {
  if (!activeReqLetterDraft) return;
  ensureReqLetterDraftDefaults(activeReqLetterDraft);
  if (!activeReqLetterDraft.quoteBasic) activeReqLetterDraft.quoteBasic = { ...DEFAULT_QUOTATION_BASIC };
  activeReqLetterDraft.quoteBasic[colKey] = value;
  const found = activeReqLetterDraft.quoteCols.find(c => c.key === colKey);
  if (found) found.daily = value;
  renderReqLetterPreview();
}

function createNewReqLetter(fmt = 'onepage') {
  activeReqLetterDraft = buildFreshReqLetterDraft(fmt, activeReqLetterDraft?.onePagePreset || 'deployment');
  renderRequestLetterPage();
  showToast(`New ${fmt === 'full' ? 'Full Proposal Pack' : 'One-Page Request Letter'} ready (${activeReqLetterDraft.refNo})`, 'info');
}

function loadSavedReqLetter(id) {
  const found = (state.requestLetters || []).find(x => x.id === id);
  if (!found) return;
  activeReqLetterDraft = ensureReqLetterDraftDefaults(JSON.parse(JSON.stringify(found)));
  renderRequestLetterPage();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function saveCurrentReqLetter() {
  if (!activeReqLetterDraft) return;
  if (!activeReqLetterDraft.companyName.trim()) {
    showToast('Please enter the Target Company Name before saving.', 'error');
    return;
  }
  ensureStateCollections(state);
  ensureReqLetterDraftDefaults(activeReqLetterDraft);
  if (Array.isArray(activeReqLetterDraft.portfolioSites) && activeReqLetterDraft.portfolioSites.length > 0) {
    state.reqPortfolioSites = JSON.parse(JSON.stringify(activeReqLetterDraft.portfolioSites));
  }
  if (activeReqLetterDraft.id) {
    const idx = state.requestLetters.findIndex(x => x.id === activeReqLetterDraft.id);
    if (idx >= 0) state.requestLetters[idx] = JSON.parse(JSON.stringify(activeReqLetterDraft));
    else state.requestLetters.push(JSON.parse(JSON.stringify(activeReqLetterDraft)));
  } else {
    activeReqLetterDraft.id = `req-${Date.now()}`;
    state.requestLetters.push(JSON.parse(JSON.stringify(activeReqLetterDraft)));
  }
  recordDocRefCounter('request', activeReqLetterDraft.refNo);
  saveState();
  renderRequestLetterPage();
  showToast(`Request Letter (${activeReqLetterDraft.refNo}) saved to database!`, 'success');
}

function deleteSavedReqLetter(id) {
  if (currentUser.role !== 'admin') return;
  if (!confirm('Delete this saved Request Letter?')) return;
  state.requestLetters = (state.requestLetters || []).filter(x => x.id !== id);
  if (activeReqLetterDraft?.id === id) activeReqLetterDraft = buildFreshReqLetterDraft();
  saveState();
  renderRequestLetterPage();
  showToast('Request Letter deleted.', 'info');
}

function computeQuoteColDynamic(dailyStr, qItems, qSet) {
  const dailyRaw = parseFloat(dailyStr);
  if (!dailyRaw || isNaN(dailyRaw) || dailyRaw <= 0) return null;
  const daily = ncssRoundHalfDown(dailyRaw);
  const workDays = Math.max(1, Number(qSet?.workDays) || 26);
  const gross = ncssRoundHalfDown(daily * workDays);
  const itemValues = {};

  let sumBC = 0;
  (qItems || []).forEach(it => {
    if (!it.enabled || (it.group !== 'B' && it.group !== 'C')) return;
    const rate = Number(it.rate) || 0;
    let val = 0;
    if (it.mode === 'pct_gross') val = gross * (rate / 100);
    else if (it.mode === 'pct_fixed_base') val = (Number(it.baseAmount) || 0) * (rate / 100);
    else if (it.mode === 'fixed') val = rate;
    else val = gross * (rate / 100);
    const roundedVal = ncssRoundHalfDown(val);
    itemValues[it.id] = roundedVal;
    sumBC += roundedVal;
  });

  const sumD = ncssRoundHalfDown(gross + sumBC);

  let sumE = 0;
  (qItems || []).forEach(it => {
    if (!it.enabled || it.group !== 'E') return;
    const rate = Number(it.rate) || 0;
    let val = 0;
    if (it.mode === 'pct_sumD') val = sumD * (rate / 100);
    else if (it.mode === 'pct_gross') val = gross * (rate / 100);
    else if (it.mode === 'pct_fixed_base') val = (Number(it.baseAmount) || 0) * (rate / 100);
    else if (it.mode === 'fixed') val = rate;
    else val = sumD * (rate / 100);
    const roundedVal = ncssRoundHalfDown(val);
    itemValues[it.id] = roundedVal;
    sumE += roundedVal;
  });

  const subF = ncssRoundHalfDown(sumD + sumE);

  let sumG = 0;
  (qItems || []).forEach(it => {
    if (!it.enabled || it.group !== 'G') return;
    const rate = Number(it.rate) || 0;
    let val = 0;
    if (it.mode === 'pct_subF') val = subF * (rate / 100);
    else if (it.mode === 'pct_sumD') val = sumD * (rate / 100);
    else if (it.mode === 'pct_gross') val = gross * (rate / 100);
    else if (it.mode === 'pct_fixed_base') val = (Number(it.baseAmount) || 0) * (rate / 100);
    else if (it.mode === 'fixed') val = rate;
    else val = subF * (rate / 100);
    const roundedVal = ncssRoundHalfDown(val);
    itemValues[it.id] = roundedVal;
    sumG += roundedVal;
  });

  const grandH = ncssRoundHalfDown(subF + sumG);
  return { daily, workDays, gross, itemValues, sumD, subF, grandH };
}

function formatQuoteItemPctBadge(it) {
  const r = Number(it.rate) || 0;
  if (it.mode === 'fixed') return `₹${ncssRoundHalfDown(r).toLocaleString('en-IN')}`;
  return `${Number.isInteger(r) ? r.toFixed(2) : r}%`;
}

function formatReqRateValue(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  const cleaned = s.replace(/,/g, '');
  if (/^-?\d+(\.\d+)?$/.test(cleaned)) {
    return ncssRoundHalfDown(parseFloat(cleaned)).toLocaleString('en-IN');
  }
  return s;
}

function renderReqLetterPreview(marksOverride = null, legacySigOverride = null) {
  const area = document.getElementById('req-letter-print-area');
  const d = activeReqLetterDraft;
  if (!area || !d) return;
  ensureReqLetterDraftDefaults(d);
  const m = marksOverride !== null
    ? normalizeMarks(marksOverride, legacySigOverride)
    : { stamp: true, ceo: true, accountant: false, signature: false };

  const addrHtml = (d.companyAddress || '').split('\n').map(l => `<div>${escapeHtml(l)}</div>`).join('');

  // =====================================================================
  // FORMAT 1: ONE-PAGE REQUEST LETTER (Fits cleanly on 1 A4 page)
  // =====================================================================
  if ((d.format || 'onepage') !== 'full') {
    if (d.onePagePreset === 'intro') {
      const bodyHtml = `
        <div class="flex items-start justify-between gap-4 mb-3 text-[12px]">
          <div>
            <div class="font-bold">Dear Sir,</div>
            <div class="font-extrabold text-[#1B4F8A] uppercase mt-0.5">${escapeHtml(d.introGreetingCompany || d.companyName)}</div>
            <div class="text-[11px] text-slate-600">${addrHtml}</div>
          </div>
          <div class="text-right font-mono text-[11px] font-bold whitespace-nowrap">DATE: ${escapeHtml(d.date)}</div>
        </div>
        <p class="mb-2.5 text-justify text-[11.5px] leading-5">${escapeHtml(d.introPara1)}</p>
        <p class="mb-2.5 text-justify text-[11.5px] leading-5">${escapeHtml(d.introPara2)}</p>
        <p class="mb-2.5 text-justify text-[11.5px] leading-5">${escapeHtml(d.introPara3)}</p>
        <div class="my-2.5">
          <div class="font-bold text-[11.5px] text-slate-900 mb-1">By partnering with Navjawan Commando Security Services Pvt. Ltd. (O.P.C), you can expect:</div>
          <ul class="list-disc pl-5 space-y-1 text-[11px] leading-snug text-slate-800">
            <li><strong>Trained Security Personnel:</strong> Highly trained, licensed, and experienced guards — Security Guard, Armed Guard, Horse Guard, Bouncer, Ex-Servicemen, and Lady Guards.</li>
            <li><strong>State-of-the-Art Technology:</strong> Advanced CCTV surveillance, access control systems, and intrusion detection support.</li>
            <li><strong>24/7 Availability:</strong> Round-the-clock security coverage with constant vigilance and immediate incident response.</li>
            <li><strong>Mobile Patrol Services:</strong> Random interval mobile patrolling for an added layer of asset & perimeter safety.</li>
            <li><strong>Licences & Statutory Compliance:</strong> PSARA, ISO, GST, EPFO, ESIC, MSME, and Labour Licence fully maintained.</li>
            <li><strong>Excellent Customer Service:</strong> Dedicated client coordination, open communication, and prompt responsiveness.</li>
          </ul>
        </div>
        <p class="mt-2.5 text-justify text-[11.5px] leading-5">${escapeHtml(d.introClosing)}</p>
        <div class="mt-2 text-[11.5px] font-bold text-slate-900">${escapeHtml(d.projectShortName || d.companyName)} — ${escapeHtml(d.companyAddress)}</div>
        <p class="mt-2 text-[11.5px] font-semibold">Thank you for your attention. Sincerely,</p>
      `;
      area.innerHTML = `<div class="req-page-break" data-req-page="letter"><div class="req-page-inner">${buildNCSSLetterheadShell(d.refNo, d.date, 'Request Letter', bodyHtml, m)}</div></div>`;
    } else {
      // Concise Deployment Request (Exact structure from NCSS REQ LTR ONE PAGE.docx p.1)
      const bullets = (d.depAssurances || []).map(b => `<li>${escapeHtml(b)}</li>`).join('');
      const closingHtml = (d.depClosing || '').split('\n').map(p => `<p class="mb-2 text-justify leading-6">${escapeHtml(p)}</p>`).join('');
      const bodyHtml = `
        <div class="mb-4 text-[12.5px] leading-snug">
          <div class="font-bold">To,</div>
          <div class="font-bold text-slate-900">${escapeHtml(d.recipientDesignation || 'HR / Site Incharge')}</div>
          <div class="font-extrabold text-slate-950 uppercase">${escapeHtml(d.companyName || '[Target Company Name]')}</div>
          <div class="text-slate-700 uppercase">${addrHtml}</div>
        </div>

        <div class="mb-4 p-2.5 rounded-lg bg-slate-50 border-l-4 border-[#1B4F8A] text-[12.5px]">
          <strong>Subject:</strong> <span class="font-bold underline">${escapeHtml(d.subject)}</span>
        </div>

        <p class="mb-3 font-semibold">Dear Sir,</p>
        <p class="mb-3 text-justify leading-6">${escapeHtml(d.depOpening)}</p>
        <p class="mb-3 text-justify leading-6">${escapeHtml(d.depBody)}</p>

        <div class="my-3">
          <div class="font-bold text-slate-900 mb-1.5">We hereby assure you that the security personnel deployed by us will be:</div>
          <ul class="list-disc pl-6 space-y-1 text-[12px] font-semibold text-slate-800">${bullets}</ul>
        </div>

        ${closingHtml}

        <div class="mt-4 pt-2 text-[12px] leading-relaxed">
          <div class="font-semibold">Thanking you,</div>
          <div class="font-bold mt-1">Yours faithfully,</div>
          <div class="font-extrabold text-[#1B4F8A]">For Navjawan Commando Security Services Pvt. Ltd. (OPC)</div>
          <div class="mt-2 grid grid-cols-2 gap-x-4 gap-y-0.5 text-[11px] max-w-md bg-slate-50 p-2.5 rounded-lg border border-slate-200">
            <div><span class="text-slate-500">Name:</span> <strong>${escapeHtml(d.signatoryName || 'Shailendra Kumar Singh')}</strong></div>
            <div><span class="text-slate-500">Designation:</span> <strong>${escapeHtml(d.signatoryDesignation || 'CEO')}</strong></div>
            <div><span class="text-slate-500">Contact No.:</span> <strong class="font-mono">${escapeHtml(d.signatoryPhone || '9097806695')}</strong></div>
            <div><span class="text-slate-500">Email:</span> <strong>${escapeHtml(d.signatoryEmail || 'ncss.rkgroupdlm@gmail.com')}</strong></div>
          </div>
        </div>
      `;
      area.innerHTML = `<div class="req-page-break" data-req-page="letter"><div class="req-page-inner">${buildNCSSLetterheadShell(d.refNo, d.date, 'Request Letter', bodyHtml, m)}</div></div>`;
    }
    return;
  }

  // =====================================================================
  // FORMAT 2: FULL MULTI-PAGE REQUEST LETTER / PROPOSAL PACK (REQ LET FULL.docx)
  // =====================================================================
  const pages = [];

  // PAGE 1: Cover Emblem (Single-Line Title with OPC!) + Technical Information Table + Facilities (GST/EPFO/ESIC)
  if (d.includeCoverTech) {
    const facListHtml = (d.facilitiesList || DEFAULT_REQ_FACILITIES)
      .map(f => `<li>${escapeHtml(f)}</li>`).join('');

    pages.push(`
      <div class="req-page-break" data-req-page="cover">
        <div class="req-page-inner bg-white text-slate-900 border-2 border-slate-900 rounded-xl overflow-hidden shadow-md p-5 sm:p-6 flex flex-col justify-between min-h-[960px]">
          <div>
            <div class="text-center border-b-2 border-[#D4AF37] pb-3 mb-3.5">
              <div class="text-[10.5px] font-extrabold tracking-[0.25em] text-[#C8102E] uppercase">A COMPLETE MANPOWER SOLUTION</div>
              <div class="my-2 flex flex-col items-center justify-center w-full">
                <div class="w-24 h-24 rounded-full bg-white p-1.5 border-[3px] border-[#D4AF37] shadow-lg flex items-center justify-center">
                  <img src="${NCSS_LOGO}" alt="N.C.S.S." class="w-full h-full object-contain" />
                </div>
                <div class="ncss-fit-wrap text-center mt-2">
                  <div class="ncss-req-cover-title uppercase text-[#0B1120]">NAVJAWAN COMMANDO SECURITY SERVICES PVT. LTD. (OPC)</div>
                </div>
                <div class="text-[10.5px] font-extrabold tracking-[0.18em] text-amber-700 uppercase mt-0.5">THE TOTAL PROTECTION SOLUTION</div>
              </div>
              <div class="inline-block mt-1 px-4 py-1 rounded-full bg-[#0B1120] text-[#F5B82E] text-[11px] font-bold uppercase tracking-wider">
                Prepared For: ${escapeHtml(d.companyName || 'Client Organization')}
              </div>
            </div>

            <div class="text-center mb-2.5">
              <h3 class="font-display text-lg font-bold uppercase tracking-widest text-[#1B4F8A] underline underline-offset-4">TECHNICAL INFORMATION</h3>
            </div>

            <table class="w-full border-collapse border border-slate-800 text-[11px]">
              <thead class="bg-[#0B1120] text-[#F5B82E] uppercase text-[10px]">
                <tr>
                  <th class="border border-slate-800 px-3 py-1.5 text-left w-[38%]">DESCRIPTION</th>
                  <th class="border border-slate-800 px-3 py-1.5 text-left">DETAIL</th>
                </tr>
              </thead>
              <tbody>
                <tr><td class="border border-slate-400 px-3 py-1.5 font-bold bg-slate-50">NAME OF THE AGENCY</td><td class="border border-slate-400 px-3 py-1.5 font-extrabold">NAVJAWAN COMMANDO SECURITY SERVICES PVT. LTD. (OPC)</td></tr>
                <tr><td class="border border-slate-400 px-3 py-1.5 font-bold bg-slate-50">CIN / REGISTRATION</td><td class="border border-slate-400 px-3 py-1.5 font-mono font-bold">U93000BR2014OPC022665</td></tr>
                <tr><td class="border border-slate-400 px-3 py-1.5 font-bold bg-slate-50">PASARA LICENCE</td><td class="border border-slate-400 px-3 py-1.5 font-mono font-bold">04 / BI. NI. SU. A. / 2017 (BIH/10/7(2)2005)</td></tr>
                <tr><td class="border border-slate-400 px-3 py-1.5 font-bold bg-slate-50">LABOUR LICENCE NO.</td><td class="border border-slate-400 px-3 py-1.5 font-mono font-bold">RH-1834</td></tr>
                <tr><td class="border border-slate-400 px-3 py-1.5 font-bold bg-slate-50">PAN</td><td class="border border-slate-400 px-3 py-1.5 font-mono font-bold">AAECN7156K</td></tr>
                <tr><td class="border border-slate-400 px-3 py-1.5 font-bold bg-slate-50">GSTN</td><td class="border border-slate-400 px-3 py-1.5 font-mono font-bold">10AAECN7156K1ZG</td></tr>
                <tr><td class="border border-slate-400 px-3 py-1.5 font-bold bg-slate-50">EPF REGISTRATION</td><td class="border border-slate-400 px-3 py-1.5 font-mono font-bold">BRPAT1082138000</td></tr>
                <tr><td class="border border-slate-400 px-3 py-1.5 font-bold bg-slate-50">ESIC REGISTRATION</td><td class="border border-slate-400 px-3 py-1.5 font-mono font-bold">42001571310001018</td></tr>
                <tr><td class="border border-slate-400 px-3 py-1.5 font-bold bg-slate-50">MSME / UDYAM REGISTRATION</td><td class="border border-slate-400 px-3 py-1.5 font-mono font-bold">UDYAM-BR-28-0000152</td></tr>
                <tr><td class="border border-slate-400 px-3 py-1.5 font-bold bg-slate-50">I.S.O. CERTIFICATION</td><td class="border border-slate-400 px-3 py-1.5 font-mono font-bold">OHSAS: 18001:2007 / ISO 45001:2018</td></tr>
                <tr><td class="border border-slate-400 px-3 py-1.5 font-bold bg-slate-50">PERSONNEL INFORMATION</td><td class="border border-slate-400 px-3 py-1.5 font-semibold">EX-INDIAN ARMY / EXP. CERT. / TECHNICAL CERTIFICATES</td></tr>
                <tr><td class="border border-slate-400 px-3 py-1.5 font-bold bg-slate-50">WORK ORDERS</td><td class="border border-slate-400 px-3 py-1.5 font-semibold">ENCLOSURES ATTACHED</td></tr>
              </tbody>
            </table>

            <div class="mt-3 p-3 rounded-xl bg-amber-50 border border-amber-300 text-[10.5px] space-y-1">
              <div class="font-extrabold text-amber-950 uppercase">FACILITIES PROVIDED:</div>
              <ol class="list-decimal pl-5 font-semibold text-slate-800 space-y-0.5">${facListHtml}</ol>
              <div class="text-[9.5px] italic text-slate-600 pt-0.5"><strong>NOTE:</strong> Required statutory documents will be displayed / submitted as per requirement.</div>
            </div>
          </div>

          <div class="mt-3 pt-2.5 border-t-2 border-slate-800 text-center text-[9.5px] font-bold text-slate-700">
            COMMAND OFFICE: KALIKA MARKET, NEAR PETROL PUMP, RATTUBIGHA CHOWK, DALMIANAGAR, ROHTAS (BIHAR) - 821305 &bull; PATNA: KANKARBAGH, NEAR BHUTNATH CHAURAHA &bull; +91 9097806695, 9162376522
          </div>
        </div>
      </div>
    `);
  }

  // PAGE 2: Official Proposal Request Letter on N.C.S.S. Letterhead
  const propBodyHtml = `
    <div class="mb-4 text-[12.5px] leading-snug">
      <div class="font-bold">To,</div>
      <div class="font-bold text-slate-900">${escapeHtml(d.recipientDesignation || 'HR / Authorised Signatory')}</div>
      <div class="font-extrabold text-slate-950 uppercase">${escapeHtml(d.companyName || '[Target Company Name]')}</div>
      <div class="text-slate-700 uppercase">${addrHtml}</div>
    </div>

    <div class="mb-4 p-2.5 rounded-lg bg-slate-50 border-l-4 border-[#1B4F8A] text-[12.5px]">
      <strong>Subject:</strong> <span class="font-bold underline">${escapeHtml(d.subject)}</span>
    </div>

    <p class="mb-3 font-semibold">Dear Sir,</p>
    <p class="mb-3 text-justify leading-6">${escapeHtml(d.fullProposalP1)}</p>
    <p class="mb-3 text-justify leading-6">${escapeHtml(d.fullProposalP2)}</p>

    <div class="my-3.5">
      <div class="font-bold text-slate-900 mb-1.5">To ensure you meet and exceed these mandates, we offer a versatile range of services, including:</div>
      <ul class="list-disc pl-6 space-y-1.5 text-[12px] leading-relaxed">
        <li><strong>On-Site Security Officers:</strong> Highly trained personnel with "SO" (Security Officer) designations, specifically prepared for high-stakes environments.</li>
        <li><strong>Executive Protection:</strong> Professional bodyguards trained to maintain a low profile while ensuring the maximum safety of key officials.</li>
        <li><strong>Regulatory Compliance:</strong> Our team is expert at aligning local operations with statutory & government security guidelines, successfully serving high-tech, industrial, and public-sector organizations.</li>
      </ul>
    </div>

    <p class="mb-3 text-justify leading-6">${escapeHtml(d.fullProposalClosing)}</p>
    <p class="mt-4 font-semibold">Thank you for your time and for considering <strong>Navjawan Commando Security Services Pvt. Ltd. (OPC)</strong> as your security partner. We look forward to a successful collaboration.</p>
    <p class="mt-2 font-bold">Yours Sincerely,</p>
  `;
  pages.push(`<div class="req-page-break" data-req-page="letter"><div class="req-page-inner">${buildNCSSLetterheadShell(d.refNo, d.date, 'Service Proposal & Request Letter', propBodyHtml, m)}</div></div>`);

  // PAGE 3: Terms & Conditions + Monthly Charges Table + General Conditions
  if (d.includeTermsRates) {
    const leftEnabledRates = (d.fullRates || DEFAULT_FULL_RATES).filter(r => r.leftEnabled !== false);
    const rightEnabledRates = (d.fullRates || DEFAULT_FULL_RATES).filter(r => r.rightEnabled !== false);
    const maxRateRows = Math.max(leftEnabledRates.length, rightEnabledRates.length);
    let rateRowsHtml = '';
    for (let i = 0; i < maxRateRows; i++) {
      const L = leftEnabledRates[i];
      const R = rightEnabledRates[i];
      rateRowsHtml += `
        <tr>
          <td class="border border-slate-500 px-2.5 py-1.5 font-semibold">${L ? escapeHtml(L.leftLabel) : ''}</td>
          <td class="border border-slate-500 px-2.5 py-1.5 font-mono text-right font-bold">${L ? (L.leftVal ? 'Rs. ' + escapeHtml(formatReqRateValue(L.leftVal)) + '/-' : 'Rs. ________/-') : ''}</td>
          <td class="border border-slate-500 px-2.5 py-1.5 font-semibold">${R ? escapeHtml(R.rightLabel) : ''}</td>
          <td class="border border-slate-500 px-2.5 py-1.5 font-mono text-right font-bold">${R ? (R.rightVal ? 'Rs. ' + escapeHtml(formatReqRateValue(R.rightVal)) + '/-' : 'Rs. ________/-') : ''}</td>
        </tr>`;
    }

    pages.push(`
      <div class="req-page-break" data-req-page="terms">
        <div class="req-page-inner bg-white text-slate-900 border border-slate-300 rounded-xl shadow-md p-5 sm:p-6 space-y-3 text-[10.5px] leading-relaxed">
        <div class="text-center border-b-2 border-slate-900 pb-2">
          <div class="font-display text-lg font-bold uppercase text-[#1B4F8A]">TERMS AND CONDITIONS</div>
          <div class="text-[10px] font-semibold text-slate-500">NAVJAWAN COMMANDO SECURITY SERVICES PVT. LTD. (OPC) &bull; Ref: ${escapeHtml(d.refNo)}</div>
        </div>

        <div class="space-y-1.5 text-justify">
          <p><strong>1. Personnel Selection & Deployment:</strong> We provide highly trained personnel, primarily Ex-Servicemen from the Indian Army, CRPF, and CISF, all under 55 years of age. Each individual is vetted for physical fitness, honesty, and integrity, and is capable of handling security & firearm duties. Qualified civilian candidates meeting military physical standards are also deployed. Dedicated supervisory staff is provided for groups of three or more guards. All personnel are positioned within 15 days of contract execution.</p>
          <p><strong>2. Uniform & Discipline:</strong> The company provides a standardized, professional uniform for all personnel. Security staff remain in full uniform on duty and maintain the highest standards of grooming, discipline, and professional conduct.</p>
          <p><strong>3. Working Hours & Administration:</strong> Personnel perform 8 hours of duty per day, six days a week, with shifts scheduled per client requirements. Sunday is a rest day; duties performed on Sundays or public holidays incur additional charges. Short-term absences are managed via overtime; long-term absences are covered by prompt replacement.</p>
          <p><strong>4. Billing & Payment Terms:</strong> Monthly invoices are submitted by the 3rd of each month. Payments must be cleared by the 7th so employee salaries are disbursed by the 10th via Bank Transfer, Draft, or Cheque in favor of "Navjawan Commando Security Services Private Limited".</p>
          <p><strong>5. Liability for Loss or Damage:</strong> The company shall not be held liable for any loss or damage suffered by the client unless directly attributed to willful negligence or complicity of deployed personnel as proven by a joint investigation.</p>
          <p><strong>6. Contract Tenure & Termination:</strong> Standard contract duration is one year with automatic renewal upon mutual agreement. Either party may terminate by providing one month's written notice or payment in lieu thereof.</p>
        </div>

        ${maxRateRows > 0 ? `
          <div>
            <div class="font-bold text-xs uppercase text-slate-900 mb-1.5">Monthly Charges for Security Services (8 Hours Shift):</div>
            <table class="w-full border-collapse border border-slate-700 text-[10.5px]">
              <thead class="bg-slate-900 text-white">
                <tr>
                  <th class="border border-slate-700 px-2.5 py-1.5 text-left">a) Civilian Personnel (8 Hrs)</th>
                  <th class="border border-slate-700 px-2.5 py-1.5 text-right w-[18%]">Monthly Rate</th>
                  <th class="border border-slate-700 px-2.5 py-1.5 text-left">b) Ex-Servicemen / Special (8 Hrs)</th>
                  <th class="border border-slate-700 px-2.5 py-1.5 text-right w-[18%]">Monthly Rate</th>
                </tr>
              </thead>
              <tbody>${rateRowsHtml}</tbody>
            </table>
            ${d.termsRateNote ? `<div class="mt-1.5 text-[10px] font-semibold text-slate-700">${escapeHtml(d.termsRateNote)}</div>` : ''}
          </div>` : ''}

        <div class="pt-1 border-t border-slate-300 space-y-1 text-[10.5px] text-justify">
          <div class="font-bold text-xs uppercase text-[#1B4F8A]">General Conditions:</div>
          <p><strong>• Identification:</strong> Official N.C.S.S. identity cards are issued to all deployed personnel and displayed at all times on duty.</p>
          <p><strong>• Logistics & Accommodation:</strong> The Client provides suitable free accommodation with clean water, electricity, lavatory facilities, and site operational/seasonal gear.</p>
          <p><strong>• Postings & Replacements:</strong> Routine transfers are managed administratively; upon written intimation of any misconduct or unsatisfactory performance, replacement is provided within 24–48 hours.</p>
          <p><strong>• Non-Solicitation:</strong> The Client agrees not to directly employ any N.C.S.S. personnel during deployment or within six (6) months following termination.</p>
          <p><strong>• Security Deposit & 30-Day Notice:</strong> Refundable security deposit equal to one (1) month's service charges upon commencement; 30 days' written notice required for termination.</p>
        </div>
        </div>
      </div>
    `);
  }

  // PAGE 4+: Editable Project Sites Deployment Portfolio (Auto-balances & Auto-paginates when new sites added!)
  if (d.includeSitesPortfolio) {
    const allPortfolioSites = (d.portfolioSites || []).map((s, idx) => ({
      no: idx + 1,
      name: s.name || '',
      location: s.location || '',
      strength: s.strength || ''
    }));
    const SITES_PER_PAGE = 60;
    const totalChunks = Math.max(1, Math.ceil(allPortfolioSites.length / SITES_PER_PAGE));

    for (let pIdx = 0; pIdx < totalChunks; pIdx++) {
      const chunk = allPortfolioSites.slice(pIdx * SITES_PER_PAGE, (pIdx + 1) * SITES_PER_PAGE);
      const half = Math.ceil(chunk.length / 2);
      const leftSites = chunk.slice(0, half);
      const rightSites = chunk.slice(half);
      let siteGridRows = '';
      for (let i = 0; i < half; i++) {
        const L = leftSites[i];
        const R = rightSites[i];
        siteGridRows += `
          <tr class="${i % 2 === 0 ? 'bg-white' : 'bg-slate-50'}">
            <td class="border border-slate-400 px-1 py-1 text-center font-mono font-semibold">${L ? L.no : ''}</td>
            <td class="border border-slate-400 px-1.5 py-1 font-bold">${L ? escapeHtml(L.name) : ''}</td>
            <td class="border border-slate-400 px-1.5 py-1">${L ? escapeHtml(L.location) : ''}</td>
            <td class="border border-slate-400 px-1 py-1 text-center font-mono font-bold">${L ? escapeHtml(L.strength) : ''}</td>
            <td class="border border-slate-400 px-1 py-1 text-center font-mono font-semibold bg-slate-100">${R ? R.no : ''}</td>
            <td class="border border-slate-400 px-1.5 py-1 font-bold">${R ? escapeHtml(R.name) : ''}</td>
            <td class="border border-slate-400 px-1.5 py-1">${R ? escapeHtml(R.location) : ''}</td>
            <td class="border border-slate-400 px-1 py-1 text-center font-mono font-bold">${R ? escapeHtml(R.strength) : ''}</td>
          </tr>`;
      }

      pages.push(`
        <div class="req-page-break" data-req-page="sites">
          <div class="req-page-inner bg-white text-slate-900 border-2 border-slate-900 rounded-xl shadow-md p-4 sm:p-5 flex flex-col justify-between min-h-[980px]">
            <div class="flex-1 flex flex-col">
              <div class="text-center border-b-2 border-[#D4AF37] pb-2 mb-3">
                <div class="font-display text-lg font-bold uppercase text-[#1B4F8A]">POSITION OF MANPOWER SECURITY &amp; HOUSEKEEPING AT VARIOUS SITES (${allPortfolioSites.length} PROJECTS${totalChunks > 1 ? ` — PART ${pIdx + 1}/${totalChunks}` : ''})</div>
                <div class="text-[10.5px] font-bold text-slate-600">NAVJAWAN COMMANDO SECURITY SERVICES PVT. LTD. (OPC) &bull; PROVEN DEPLOYMENT TRACK RECORD</div>
              </div>
              <table class="w-full flex-1 border-collapse text-[9.5px] leading-snug">
                <thead class="bg-[#0B1120] text-[#F5B82E] uppercase text-[9.5px]">
                  <tr>
                    <th class="border border-slate-700 px-1 py-1.5 w-[4.5%]">No</th>
                    <th class="border border-slate-700 px-1.5 py-1.5 text-left w-[22.5%]">Project Site</th>
                    <th class="border border-slate-700 px-1.5 py-1.5 text-left w-[17.5%]">Location</th>
                    <th class="border border-slate-700 px-1 py-1.5 w-[5.5%]">Str.</th>
                    <th class="border border-slate-700 px-1 py-1.5 w-[4.5%]">No</th>
                    <th class="border border-slate-700 px-1.5 py-1.5 text-left w-[22.5%]">Project Site</th>
                    <th class="border border-slate-700 px-1.5 py-1.5 text-left w-[17.5%]">Location</th>
                    <th class="border border-slate-700 px-1 py-1.5 w-[5.5%]">Str.</th>
                  </tr>
                </thead>
                <tbody>${siteGridRows}</tbody>
              </table>
            </div>
            <div class="mt-3 pt-2 border-t border-slate-400 flex items-center justify-between text-[9.5px] font-bold text-slate-600">
              <span>NAVJAWAN COMMANDO SECURITY SERVICES PVT. LTD. (OPC) &bull; MSME: UDYAM-BR-28-0000152</span>
              <span>Total Projects Listed: ${allPortfolioSites.length}</span>
            </div>
          </div>
        </div>
      `);
    }
  }

  // PAGE 5: Fully Editable & Toggleable Financial Quotation Breakup
  if (d.includeFinancialQuote) {
    const qSet = d.quoteSettings || DEFAULT_QUOTATION_SETTINGS;
    const qItems = d.quoteItems || DEFAULT_QUOTATION_ITEMS;
    const activeCols = (d.quoteCols || DEFAULT_QUOTATION_COLS).filter(c => c.enabled !== false);
    const colsToShow = activeCols.length ? activeCols : [DEFAULT_QUOTATION_COLS[0]];
    const computedCols = colsToShow.map(col => computeQuoteColDynamic(col.daily, qItems, qSet));

    const cellVal = (c, fn) => c ? fn(c) : '';
    const qRow = (sl, label, pct, fn, rowCls = '', cellTextCls = '') => `
      <tr class="${rowCls}">
        <td class="border border-slate-500 px-1.5 py-1.5 text-center font-bold ${cellTextCls}">${escapeHtml(sl)}</td>
        <td class="border border-slate-500 px-2 py-1.5 ${rowCls ? 'font-bold' : ''} ${cellTextCls}">${escapeHtml(label)}</td>
        <td class="border border-slate-500 px-1.5 py-1.5 text-center font-mono whitespace-nowrap ${cellTextCls}">${escapeHtml(pct)}</td>
        ${computedCols.map(c => `<td class="border border-slate-500 px-1.5 py-1.5 text-right font-mono ${rowCls ? 'font-bold' : ''} ${cellTextCls}">${cellVal(c, fn)}</td>`).join('')}
      </tr>`;

    const enabledB = qItems.filter(it => it.enabled && it.group === 'B');
    const enabledC = qItems.filter(it => it.enabled && it.group === 'C');
    const enabledE = qItems.filter(it => it.enabled && it.group === 'E');
    const enabledG = qItems.filter(it => it.enabled && it.group === 'G');

    let quoteBodyRows = '';
    if (qSet.showDailyRow) {
      quoteBodyRows += qRow('A', qSet.dailyLabel || 'Basic Wages plus VDA (Per Day)', 'Daily', c => fmtRound0(c.daily));
    }
    if (qSet.showGrossRow) {
      quoteBodyRows += qRow(qSet.showDailyRow ? '' : 'A', qSet.grossLabel || `Gross Wages for ${qSet.workDays || 26} Days`, `${qSet.workDays || 26}d`, c => fmtRound0(c.gross), 'bg-slate-100');
    }
    enabledB.forEach((it, idx) => {
      quoteBodyRows += qRow(idx === 0 ? 'B' : '', it.label, formatQuoteItemPctBadge(it), c => fmtRound0(c.itemValues[it.id] || 0));
    });
    enabledC.forEach((it, idx) => {
      quoteBodyRows += qRow(idx === 0 ? 'C' : '', it.label, formatQuoteItemPctBadge(it), c => fmtRound0(c.itemValues[it.id] || 0));
    });
    if (qSet.showSumDRow) {
      const dParts = ['A', ...(enabledB.length ? ['B'] : []), ...(enabledC.length ? ['C'] : [])].join(' + ');
      quoteBodyRows += qRow('D', `Sum Total (${dParts})`, '', c => fmtRound0(c.sumD), 'bg-amber-50');
    }
    enabledE.forEach((it, idx) => {
      quoteBodyRows += qRow(idx === 0 ? 'E' : '', it.label, formatQuoteItemPctBadge(it), c => fmtRound0(c.itemValues[it.id] || 0));
    });
    if (qSet.showSubFRow && enabledE.length > 0) {
      quoteBodyRows += qRow('F', 'Sub-Total (D + E)', '', c => fmtRound0(c.subF), 'bg-slate-100');
    }
    enabledG.forEach((it, idx) => {
      quoteBodyRows += qRow(idx === 0 ? 'G' : '', it.label, formatQuoteItemPctBadge(it), c => fmtRound0(c.itemValues[it.id] || 0), '', 'text-[8.5px] leading-tight');
    });
    if (qSet.showGrandHRow) {
      const baseTotalLetter = enabledE.length > 0 ? 'F' : 'D';
      const gSuffix = enabledG.length > 0 ? ` + G` : '';
      quoteBodyRows += qRow('H', `GRAND TOTAL PER MONTH (${baseTotalLetter}${gSuffix})`, 'TOTAL', c => '₹' + ncssRoundHalfDown(c.grandH).toLocaleString('en-IN'), 'bg-[#0B1120] text-[#F5B82E]');
    }

    pages.push(`
      <div class="req-page-break" data-req-page="quote">
        <div class="req-page-inner bg-white text-slate-900 border-2 border-slate-900 rounded-xl shadow-md p-5 sm:p-6 flex flex-col justify-between min-h-[940px]">
        <div>
          <div class="text-center border-b-2 border-[#D4AF37] pb-2.5 mb-3">
            <div class="font-display text-xl font-bold uppercase text-[#0B1120]">FINANCIAL QUOTATION</div>
            <div class="text-[11px] font-bold text-[#1B4F8A]">NAVJAWAN COMMANDO SECURITY SERVICES PVT. LTD. (OPC)</div>
            <div class="text-[10.5px] font-mono font-bold text-slate-700 mt-1">
              Details of Breakup of Rate: ${escapeHtml(d.rateAreaLabel || "AREA 'C' 8 HOURS")} &nbsp;|&nbsp; DATED: ${escapeHtml(d.rateValidityPeriod || '01/04/2026 TO 30/09/2026')}
            </div>
          </div>

          <table class="w-full border-collapse text-[10px]">
            <thead class="bg-[#0B1120] text-white text-center">
              <tr>
                <th class="border border-slate-700 px-1.5 py-2">SL</th>
                <th class="border border-slate-700 px-2 py-2 text-left">Description</th>
                <th class="border border-slate-700 px-1.5 py-2">Rate / %</th>
                ${colsToShow.map(col => `
                  <th class="border border-slate-700 px-1.5 py-2">
                    ${escapeHtml(col.title)}${col.sub ? `<br/><span class="text-[8.5px] text-amber-300">${escapeHtml(col.sub)}</span>` : ''}
                  </th>`).join('')}
              </tr>
            </thead>
            <tbody>${quoteBodyRows}</tbody>
          </table>

          <div class="mt-3 p-3 rounded-lg bg-slate-50 border border-slate-300 text-[10px] space-y-1 leading-snug">
            ${qSet.showGstNote && qSet.gstNote ? `<div class="font-extrabold text-[#C8102E]">${escapeHtml(qSet.gstNote)}</div>` : ''}
            ${qSet.footerNote1 ? `<div><strong>Note:</strong> ${escapeHtml(qSet.footerNote1)}</div>` : ''}
            ${qSet.footerNote2 ? `<div>${escapeHtml(qSet.footerNote2)}</div>` : ''}
          </div>
        </div>

        <!-- Selected Official Stamps on Quotation Footer -->
        <div class="mt-5 pt-4 border-t border-slate-300 flex flex-wrap items-end justify-between gap-4">
          <div>
            ${m.stamp ? `<img src="${NCSS_STAMP}" alt="Company Seal" class="w-24 h-24 object-contain opacity-95 -rotate-6" />` : ''}
          </div>
          ${(m.accountant || m.blankAccountant) ? `
            <div class="text-center min-w-[130px]">
              <div class="h-[60px] flex items-end justify-center mb-1">
                ${m.accountant ? `<img src="${NCSS_ACCOUNTANT_STAMP}" alt="Accountant Stamp" class="h-14 w-auto object-contain mx-auto" />` : ''}
              </div>
              <div class="text-[10px] font-extrabold border-t border-slate-800 pt-1 uppercase">ACCOUNTANT</div>
              <div class="text-[9.5px] text-slate-600">N.C.S.S. Pvt. Ltd. (OPC)</div>
            </div>` : ''}
          <div class="flex items-end justify-end gap-5 flex-wrap">
            ${(m.ceo || m.blankCeo) ? `
              <div class="text-center min-w-[175px]">
                <div class="h-[60px] flex items-end justify-center mb-1">
                  ${m.ceo ? `<img src="${NCSS_CEO_STAMP}" alt="CEO Stamp" class="h-16 w-auto object-contain mx-auto" />` : ''}
                </div>
                <div class="text-xs font-extrabold border-t border-slate-800 pt-1 uppercase">CHIEF EXECUTIVE OFFICER</div>
                <div class="text-[9.5px] text-slate-600">Navjawan Commando Security Services Pvt. Ltd. (OPC)</div>
              </div>` : ''}
            ${(m.signature || m.blankSignature || (!m.ceo && !m.blankCeo)) ? `
              <div class="text-center min-w-[175px]">
                <div class="h-[60px] flex items-end justify-center mb-1">
                  ${m.signature ? `<img src="${NCSS_SIGNATURE}" alt="Authorized Signatory" class="h-14 w-auto object-contain mx-auto" />` : ''}
                </div>
                <div class="text-xs font-extrabold border-t border-slate-800 pt-1 uppercase">AUTHORISED SIGNATORY</div>
                <div class="text-[9.5px] text-slate-600">Navjawan Commando Security Services Pvt. Ltd. (OPC)</div>
              </div>` : ''}
          </div>
        </div>
        </div>
      </div>
    `);
  }

  area.innerHTML = pages.join('');
}

function requestReqLetterDownload(format = 'pdf') {
  const fmtLabel = format === 'jpg' ? 'JPG Image' : 'PDF';
  const label = (activeReqLetterDraft?.format === 'full')
    ? `Download Full Request Letter Pack (${fmtLabel})`
    : `Download One-Page Request Letter (${fmtLabel})`;
  openDownloadOptionsModal(
    label,
    'Choose which official stamps to include: <strong>Company Seal</strong>, <strong>CEO Stamp</strong>, <strong>Accountant Stamp</strong>, or <strong>Authorized Signatory</strong>.',
    { type: 'reqletter', format }
  );
}

// =========================================================================
// MODULE 8: SEND FINAL UPDATES TO SITE MANAGER (WHATSAPP / GMAIL / LOG)
// =========================================================================
function openSendUpdatesFor(siteId, month) {
  sendUpdSiteId = siteId || (state.sites[0]?.id || '');
  sendUpdMonth = month || ymString(getTodayDate());
  sendUpdLastKey = ''; // force fresh message composition
  switchTab('send_updates');
}

function composeSiteUpdatePackage(siteId, month, checks) {
  const site = state.sites.find(s => s.id === siteId) || {};
  const sheet = state.sheets.find(s => s.siteId === siteId && s.month === month) || null;
  const inv = state.invoices.find(i => i.siteId === siteId && i.month === month) || null;
  const ps = state.paymentSheets.find(p => p.siteId === siteId && p.month === month) || null;
  const monthLabel = formatMonthLabel(month);

  const lines = [
    `*NAVJAWAN COMMANDO SECURITY SERVICES PVT. LTD. (OPC)*`,
    `Monthly Operations & Billing Update — *${site.name || 'Client Site'}* (${monthLabel})`,
    ``,
    `Dear ${site.managerName || 'Site Manager'},`,
    `Please find below the ${monthLabel} status summary for *${site.name || ''}* (${site.city || ''}):`,
    ``
  ];
  const includedTags = [];

  if (checks.attendance) {
    includedTags.push('Attendance');
    if (sheet) {
      const b = computeRankBreakdown(sheet);
      lines.push(`*1. MONTHLY ATTENDANCE SUMMARY*`);
      lines.push(`• Status: ${sheet.adminApproved ? 'Admin Approved' : (sheet.supervisorVerified ? 'Supervisor Verified' : 'In Progress')}`);
      lines.push(`• Supervisors (S/S): ${b.ssPersons} (${b.ssDays} Work Days)`);
      lines.push(`• Guards (S/G): ${b.sgPersons} (${b.sgDays} Work Days)`);
      lines.push(`• Total Deployed: ${b.totalPersons} Personnel | Total Duties: ${b.totalDuties} Days`);
      lines.push(``);
    } else {
      lines.push(`*1. MONTHLY ATTENDANCE:* Sheet not yet created for ${monthLabel}.`);
      lines.push(``);
    }
  }

  if (checks.invoice) {
    includedTags.push('Invoice');
    if (inv) {
      const t = inv.totals || calcInvoiceNumbers(inv);
      lines.push(`*2. SITE INVOICE / BILL SUMMARY*`);
      lines.push(`• Bill No.: ${inv.billNo} | Date: ${inv.date}`);
      lines.push(`• Type: ${inv.gstApplied ? 'GST Tax Invoice' : 'Non-GST Bill'} (${inv.approved ? 'Approved' : 'Draft'})`);
      lines.push(`• Taxable Total: Rs. ${fmtRound0(t.taxableTotal)} | GST: Rs. ${fmtRound0(t.totalGst)}`);
      lines.push(`• Grand Total Payable: Rs. ${t.grandTotal.toLocaleString('en-IN')}/-`);
      lines.push(``);
    } else {
      lines.push(`*2. SITE INVOICE:* Not yet generated for ${monthLabel}.`);
      lines.push(``);
    }
  }

  if (checks.payment) {
    includedTags.push('Payment Slip');
    if (ps && (ps.rows || []).length > 0) {
      let totEarn = 0, totEpf = 0, totEsic = 0, totCut = 0, totNet = 0, paidCnt = 0;
      ps.rows.forEach(r => {
        const c = computePaymentRowAmounts(r, ps.monthDays);
        totEarn += c.earned; totEpf += c.epfAmt; totEsic += c.esicAmt; totCut += c.advanceCut; totNet += c.netPayable;
        if (r.paidStatus === 'Paid') paidCnt++;
      });
      lines.push(`*3. GUARD PAYMENT SLIP / PAYROLL SUMMARY*`);
      lines.push(`• Staff Covered: ${ps.rows.length} (${paidCnt} Paid / ${ps.rows.length - paidCnt} Pending)`);
      lines.push(`• Total Earned: Rs. ${totEarn.toLocaleString('en-IN')} | EPF: Rs. ${totEpf.toLocaleString('en-IN')} | ESIC: Rs. ${totEsic.toLocaleString('en-IN')}`);
      lines.push(`• Advance Deducted: Rs. ${totCut.toLocaleString('en-IN')} | Net Disbursed: Rs. ${totNet.toLocaleString('en-IN')}`);
      lines.push(``);
    } else {
      lines.push(`*3. PAYMENT SLIP:* Not yet prepared for ${monthLabel}.`);
      lines.push(``);
    }
  }

  lines.push(`(Formatted PDF / Excel copies are attached / ready for your records.)`);
  lines.push(``);
  lines.push(`Regards,`);
  lines.push(`*Navjawan Commando Security Services Pvt. Ltd. (OPC)*`);
  lines.push(`Command Office: Dalmianagar, Rohtas (Bihar) | Contact: +91 9097806695, 9162376522`);
  lines.push(`Email: ncss.rkgroupdlm@gmail.com`);

  return {
    site, sheet, inv, ps, includedTags,
    subject: `N.C.S.S. ${monthLabel} Update (${includedTags.join(', ') || 'Summary'}) — ${site.name || 'Site'}`,
    body: lines.join('\n')
  };
}

function renderSendUpdatesPage() {
  ensureStateCollections(state);
  setHeader('Send Updates to Site Manager', 'Share final Attendance, Site Invoice & Payment Slip summaries directly via WhatsApp or Gmail');
  if (!state.sites.some(s => s.id === sendUpdSiteId)) sendUpdSiteId = state.sites[0]?.id || '';

  const pkg = composeSiteUpdatePackage(sendUpdSiteId, sendUpdMonth, sendUpdChecks);
  const key = `${sendUpdSiteId}|${sendUpdMonth}|${sendUpdChecks.attendance}|${sendUpdChecks.invoice}|${sendUpdChecks.payment}`;
  if (sendUpdLastKey !== key) {
    sendUpdCustomSubject = pkg.subject;
    sendUpdCustomMessage = pkg.body;
    sendUpdLastKey = key;
  }

  const { site, sheet, inv, ps } = pkg;
  const esc = s => String(s ?? '').replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');

  const attBrk = sheet ? computeRankBreakdown(sheet) : null;
  const invTot = inv ? (inv.totals || calcInvoiceNumbers(inv)) : null;

  const histRows = (state.sentUpdates || []).slice().reverse().map(h => `
    <tr class="border-b border-slate-100 dark:border-slate-800 text-xs">
      <td class="px-4 py-2.5 font-mono text-[11px] whitespace-nowrap">${h.sentAt}</td>
      <td class="px-4 py-2.5 font-bold">${h.siteName}</td>
      <td class="px-4 py-2.5 whitespace-nowrap">${formatMonthLabel(h.month)}</td>
      <td class="px-4 py-2.5">
        <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${h.channel === 'WhatsApp' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300' : 'bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-300'}">${h.channel}</span>
      </td>
      <td class="px-4 py-2.5 font-mono text-[11px]">${h.recipient}</td>
      <td class="px-4 py-2.5 text-[11px] text-slate-600 dark:text-slate-300">${h.items}</td>
      <td class="px-4 py-2.5 text-[11px] text-slate-500">${h.sentBy}</td>
    </tr>`).join('');

  document.getElementById('main-content').innerHTML = `
    <div class="grid lg:grid-cols-12 gap-5 mb-6">
      <!-- LEFT: Site, Manager Contact & Document Selector -->
      <div class="lg:col-span-5 space-y-4">
        <!-- Site & Month Picker -->
        <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3.5">
          <div class="font-display text-lg font-bold uppercase text-amber-700 dark:text-gold-400">1. Select Site & Month</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Client Site</label>
              <select onchange="sendUpdSiteId=this.value; sendUpdLastKey=''; renderMain();" class="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-bold">
                ${state.sites.map(s => `<option value="${s.id}" ${s.id===sendUpdSiteId?'selected':''}>${s.name}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Reporting Month</label>
              <input type="month" value="${sendUpdMonth}" onchange="sendUpdMonth=this.value; sendUpdLastKey=''; renderMain();" class="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-mono font-bold" />
            </div>
          </div>

          <!-- Site Manager Contact Details (Editable & Savable right here!) -->
          <div class="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 space-y-2.5">
            <div class="flex items-center justify-between">
              <span class="text-[11px] font-bold uppercase text-emerald-800 dark:text-emerald-300">Site Manager Contact</span>
              <button type="button" onclick="saveQuickSiteManagerContact()" class="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold">Save to Site</button>
            </div>
            <input id="su-mgr-name" type="text" value="${esc(site.managerName || '')}" placeholder="Manager Name (Optional)" class="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs" />
            <div class="grid grid-cols-2 gap-2">
              <input id="su-mgr-wa" type="tel" value="${esc(site.managerWhatsapp || '')}" placeholder="WhatsApp: 91XXXXXXXXXX" class="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-mono" />
              <input id="su-mgr-email" type="email" value="${esc(site.managerEmail || '')}" placeholder="manager@gmail.com" class="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs" />
            </div>
          </div>
        </div>

        <!-- Select Documents to Include & Quick Download Attachments -->
        <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
          <div class="font-display text-lg font-bold uppercase text-amber-700 dark:text-gold-400">2. Include Data & Download Files</div>

          <!-- Attendance -->
          <div class="p-3 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <label class="flex items-start gap-2.5 cursor-pointer flex-1">
              <input type="checkbox" ${sendUpdChecks.attendance ? 'checked' : ''} onchange="sendUpdChecks.attendance=this.checked; sendUpdLastKey=''; renderMain();" class="w-4 h-4 mt-0.5 accent-amber-500" />
              <div>
                <div class="text-xs font-bold">Final Monthly Attendance</div>
                <div class="text-[10px] text-slate-500">${sheet ? `${attBrk.totalPersons} Staff • ${attBrk.totalDuties} Duties (${sheet.adminApproved ? 'Approved' : 'Open'})` : 'No sheet for this month'}</div>
              </div>
            </label>
            ${sheet ? `
              <div class="flex gap-1 shrink-0">
                <button onclick="requestAttendanceDownload('${sheet.id}','pdf')" class="px-2 py-1 rounded-lg bg-crimson-600 text-white text-[10px] font-bold">PDF</button>
                <button onclick="requestAttendanceDownload('${sheet.id}','excel')" class="px-2 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-bold">XLS</button>
              </div>` : ''}
          </div>

          <!-- Invoice -->
          <div class="p-3 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <label class="flex items-start gap-2.5 cursor-pointer flex-1">
              <input type="checkbox" ${sendUpdChecks.invoice ? 'checked' : ''} onchange="sendUpdChecks.invoice=this.checked; sendUpdLastKey=''; renderMain();" class="w-4 h-4 mt-0.5 accent-amber-500" />
              <div>
                <div class="text-xs font-bold">Site Invoice / Bill</div>
                <div class="text-[10px] text-slate-500">${inv ? `${inv.billNo} • ₹${invTot.grandTotal.toLocaleString('en-IN')} (${inv.approved ? 'Approved' : 'Draft'})` : 'No invoice for this month'}</div>
              </div>
            </label>
            ${inv ? `<button onclick="openInvoiceEditorById('${inv.id}')" class="px-2.5 py-1 rounded-lg bg-amber-500 text-obsidian-950 text-[10px] font-bold shrink-0">View / PDF</button>` : ''}
          </div>

          <!-- Payment Slip -->
          <div class="p-3 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <label class="flex items-start gap-2.5 cursor-pointer flex-1">
              <input type="checkbox" ${sendUpdChecks.payment ? 'checked' : ''} onchange="sendUpdChecks.payment=this.checked; sendUpdLastKey=''; renderMain();" class="w-4 h-4 mt-0.5 accent-amber-500" />
              <div>
                <div class="text-xs font-bold">Payment Slip / Payroll Summary</div>
                <div class="text-[10px] text-slate-500">${ps && ps.rows.length ? `${ps.rows.length} Staff Payroll Ready` : 'No payment sheet for this month'}</div>
              </div>
            </label>
            ${ps && ps.rows.length ? `
              <div class="flex gap-1 shrink-0">
                <button onclick="requestPaymentDownload('${site.id}','${sendUpdMonth}','pdf')" class="px-2 py-1 rounded-lg bg-crimson-600 text-white text-[10px] font-bold">PDF</button>
                <button onclick="requestPaymentDownload('${site.id}','${sendUpdMonth}','excel')" class="px-2 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-bold">XLS</button>
              </div>` : ''}
          </div>
        </div>
      </div>

      <!-- RIGHT: Message Preview & Instant Send via WhatsApp / Gmail -->
      <div class="lg:col-span-7 bg-white dark:bg-obsidian-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between gap-4">
        <div class="space-y-3">
          <div class="flex items-center justify-between gap-2">
            <div class="font-display text-lg font-bold uppercase text-amber-700 dark:text-gold-400">3. Review Message & Send Update</div>
            <button type="button" onclick="sendUpdLastKey=''; renderMain();" class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-obsidian-800 text-[11px] font-bold inline-flex items-center gap-1 hover:text-amber-500">
              <i data-lucide="refresh-cw" class="w-3 h-3"></i> Auto-Refresh Text
            </button>
          </div>
          <div>
            <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Email Subject Line</label>
            <input id="su-subject" type="text" value="${esc(sendUpdCustomSubject)}" oninput="sendUpdCustomSubject=this.value" class="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-bold" />
          </div>
          <div>
            <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Formatted Message Body (WhatsApp & Email Ready)</label>
            <textarea id="su-body" rows="13" oninput="sendUpdCustomMessage=this.value" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-mono leading-relaxed">${esc(sendUpdCustomMessage)}</textarea>
          </div>
        </div>

        <div class="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div class="grid sm:grid-cols-2 gap-2.5">
            <button type="button" onclick="dispatchSiteUpdate('WhatsApp')" class="py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-md inline-flex items-center justify-center gap-2 transition">
              <i data-lucide="message-circle" class="w-4 h-4"></i> Send via WhatsApp
            </button>
            <button type="button" onclick="dispatchSiteUpdate('Gmail')" class="py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold shadow-md inline-flex items-center justify-center gap-2 transition">
              <i data-lucide="mail" class="w-4 h-4"></i> Send via Gmail
            </button>
          </div>
          <div class="grid grid-cols-2 gap-2.5">
            <button type="button" onclick="dispatchSiteUpdate('Email')" class="py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-obsidian-800 dark:hover:bg-obsidian-700 text-xs font-bold inline-flex items-center justify-center gap-1.5">
              <i data-lucide="send" class="w-3.5 h-3.5"></i> Default Mail App
            </button>
            <button type="button" onclick="copySiteUpdateMessage()" class="py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-obsidian-800 dark:hover:bg-obsidian-700 text-xs font-bold inline-flex items-center justify-center gap-1.5">
              <i data-lucide="copy" class="w-3.5 h-3.5"></i> Copy Message Text
            </button>
          </div>
          <p class="text-[10px] text-slate-400 text-center">Tip: Click PDF/XLS on the left to download final stamped files, then attach them in the WhatsApp or Gmail window that opens.</p>
        </div>
      </div>
    </div>

    <!-- Sent Updates History Log -->
    <div class="bg-white dark:bg-obsidian-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
      <div class="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 font-display text-lg font-bold uppercase">Sent Updates History Log (${(state.sentUpdates || []).length})</div>
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead class="bg-slate-100 dark:bg-obsidian-950 text-[10px] uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
            <tr><th class="px-4 py-2.5">Date & Time</th><th class="px-4 py-2.5">Site</th><th class="px-4 py-2.5">Month</th><th class="px-4 py-2.5">Channel</th><th class="px-4 py-2.5">Recipient</th><th class="px-4 py-2.5">Items Shared</th><th class="px-4 py-2.5">Sent By</th></tr>
          </thead>
          <tbody>${histRows || '<tr><td colspan="7" class="p-6 text-center text-xs text-slate-400">No updates sent yet. Select a site above and click Send via WhatsApp or Gmail.</td></tr>'}</tbody>
        </table>
      </div>
    </div>
  `;
}

function saveQuickSiteManagerContact() {
  const site = state.sites.find(s => s.id === sendUpdSiteId);
  if (!site) return;
  site.managerName = document.getElementById('su-mgr-name').value.trim();
  site.managerWhatsapp = document.getElementById('su-mgr-wa').value.trim();
  site.managerEmail = document.getElementById('su-mgr-email').value.trim();
  saveState();
  sendUpdLastKey = '';
  renderMain();
  showToast(`Site Manager contact saved for ${site.name}!`, 'success');
}

function copySiteUpdateMessage() {
  const text = document.getElementById('su-body')?.value || sendUpdCustomMessage;
  navigator.clipboard?.writeText(text);
  showToast('Update message copied to clipboard!', 'success');
}

function dispatchSiteUpdate(channel) {
  const site = state.sites.find(s => s.id === sendUpdSiteId);
  if (!site) return;
  const mgrWa = (document.getElementById('su-mgr-wa')?.value || site.managerWhatsapp || '').trim();
  const mgrEmail = (document.getElementById('su-mgr-email')?.value || site.managerEmail || '').trim();
  const subject = document.getElementById('su-subject')?.value || sendUpdCustomSubject;
  const body = document.getElementById('su-body')?.value || sendUpdCustomMessage;

  let recipient = '';
  if (channel === 'WhatsApp') {
    let digits = mgrWa.replace(/\D/g, '');
    if (!digits) {
      showToast('Please enter the Site Manager WhatsApp number first.', 'error');
      return;
    }
    if (digits.length === 10) digits = '91' + digits;
    recipient = '+' + digits;
    window.open(`https://wa.me/${digits}?text=${encodeURIComponent(body)}`, '_blank', 'noopener');
  } else if (channel === 'Gmail') {
    if (!mgrEmail) {
      showToast('Please enter the Site Manager Gmail / Email address first.', 'error');
      return;
    }
    recipient = mgrEmail;
    const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(mgrEmail)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.open(gmailUrl, '_blank', 'noopener');
  } else {
    if (!mgrEmail) {
      showToast('Please enter the Site Manager Email address first.', 'error');
      return;
    }
    recipient = mgrEmail;
    window.location.href = `mailto:${encodeURIComponent(mgrEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  const items = [
    sendUpdChecks.attendance ? 'Attendance' : '',
    sendUpdChecks.invoice ? 'Invoice' : '',
    sendUpdChecks.payment ? 'Payment Slip' : ''
  ].filter(Boolean).join(', ') || 'General Update';

  ensureStateCollections(state);
  state.sentUpdates.push({
    id: `upd-${Date.now()}`,
    sentAt: new Date().toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
    siteId: site.id,
    siteName: site.name,
    month: sendUpdMonth,
    channel,
    recipient,
    items,
    sentBy: currentUser.name
  });
  saveState();
  renderMain();
  showToast(`Opened ${channel} for ${recipient} & logged update in history!`, 'success');
}


// =========================================================================
// MODULE 8: WEBSITE INQUIRIES (LINKED TO index.html CONTACT FORM -> ADDRESS QUERIES)
// =========================================================================
function renderInquiriesModule() {
  setHeader('Website Inquiries & Queries', 'Live queries submitted from your public website contact form • Address, reply, or update status');
  const container = document.getElementById('main-content');
  const isAdmin = currentUser.role === 'admin';

  const all = Array.isArray(liveInquiries) ? liveInquiries : [];
  const countNew = all.filter(q => (q.status || 'New') === 'New').length;
  const countProg = all.filter(q => q.status === 'In Progress').length;
  const countRes = all.filter(q => q.status === 'Resolved').length;

  const sTerm = (inquirySearchQuery || '').trim().toLowerCase();
  const filtered = all.filter(q => {
    if (inquiryFilterStatus !== 'ALL' && (q.status || 'New') !== inquiryFilterStatus) return false;
    if (sTerm) {
      const hay = `${q.name || ''} ${q.phone || ''} ${q.email || ''} ${q.location || ''} ${q.message || ''} ${q.admin_notes || ''}`.toLowerCase();
      if (!hay.includes(sTerm)) return false;
    }
    return true;
  });

  const cardsHtml = filtered.map(q => {
    const st = q.status || 'New';
    const stColors = {
      'New': 'bg-red-100 text-crimson-700 dark:bg-crimson-600/20 dark:text-red-300 border-red-300 dark:border-crimson-600/40',
      'In Progress': 'bg-amber-100 text-amber-800 dark:bg-gold-400/20 dark:text-gold-400 border-amber-300 dark:border-gold-400/40',
      'Resolved': 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300 border-emerald-300 dark:border-emerald-500/40'
    }[st] || 'bg-slate-100 text-slate-700';

    const createdAt = q.created_at
      ? new Date(q.created_at).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true })
      : 'Just now';
    const cleanPhone = String(q.phone || '').replace(/[^0-9]/g, '');
    const waPhone = cleanPhone.length === 10 ? '91' + cleanPhone : cleanPhone;
    const waMsg = encodeURIComponent(`Hello ${q.name || ''}, thank you for contacting Navjawan Commando Security Services Pvt. Ltd. (OPC) regarding "${(q.message || '').slice(0, 80)}". How may we assist you?`);

    return `
      <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-5 border ${st === 'New' ? 'border-crimson-500/60 dark:border-crimson-500/50 shadow-md' : 'border-slate-200 dark:border-slate-800 shadow-sm'} space-y-3.5">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div class="flex flex-wrap items-center gap-2">
              <h4 class="font-display text-xl font-bold uppercase text-slate-900 dark:text-white leading-tight">${escapeHtml(q.name)}</h4>
              <span class="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${stColors}">${escapeHtml(st)}</span>
              ${q.addressed_by ? `
                <span title="Addressed on ${q.addressed_at ? new Date(q.addressed_at).toLocaleString('en-IN') : ''}" class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-obsidian-800 text-slate-600 dark:text-slate-300">
                  Addressed by: ${escapeHtml(q.addressed_by)}
                </span>` : ''}
            </div>
            <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400 mt-1.5">
              <span class="font-mono font-bold text-slate-800 dark:text-slate-200"><i data-lucide="phone" class="w-3 h-3 inline mr-1 text-amber-500"></i>${escapeHtml(q.phone)}</span>
              ${q.email ? `<span><i data-lucide="mail" class="w-3 h-3 inline mr-1 text-blue-500"></i>${escapeHtml(q.email)}</span>` : ''}
              ${q.location ? `<span><i data-lucide="map-pin" class="w-3 h-3 inline mr-1 text-emerald-500"></i>${escapeHtml(q.location)}</span>` : ''}
              <span class="font-mono text-[11px] text-slate-400"><i data-lucide="clock" class="w-3 h-3 inline mr-1"></i>${createdAt}</span>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-1.5">
            ${cleanPhone ? `<a href="tel:${cleanPhone}" class="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-obsidian-800 text-xs font-bold inline-flex items-center gap-1"><i data-lucide="phone-call" class="w-3.5 h-3.5 text-amber-500"></i> Call</a>` : ''}
            ${waPhone ? `<a href="https://wa.me/${waPhone}?text=${waMsg}" target="_blank" class="px-2.5 py-1.5 rounded-lg bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 text-xs font-bold inline-flex items-center gap-1"><i data-lucide="message-circle" class="w-3.5 h-3.5"></i> WhatsApp</a>` : ''}
            ${q.email ? `<a href="mailto:${encodeURIComponent(q.email)}?subject=${encodeURIComponent('Re: Security Services Inquiry — N.C.S.S.')}" class="px-2.5 py-1.5 rounded-lg bg-blue-100 hover:bg-blue-200 dark:bg-blue-500/20 text-blue-800 dark:text-blue-300 text-xs font-bold inline-flex items-center gap-1"><i data-lucide="mail" class="w-3.5 h-3.5"></i> Email</a>` : ''}
            ${isAdmin ? `<button onclick="deleteWebsiteInquiry(${q.id})" title="Admin Only: Delete Inquiry" class="p-1.5 rounded-lg bg-red-50 hover:bg-crimson-600 dark:bg-crimson-600/20 dark:hover:bg-crimson-600 text-crimson-600 hover:text-white dark:text-red-400 dark:hover:text-white transition"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>` : ''}
          </div>
        </div>

        <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">${escapeHtml(q.message)}</div>

        <!-- Address Query Controls -->
        <div class="pt-2 border-t border-slate-100 dark:border-slate-800 grid sm:grid-cols-12 gap-2.5 items-end">
          <div class="sm:col-span-3">
            <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Query Status</label>
            <select id="inq-st-${q.id}" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-bold">
              <option value="New" ${st==='New'?'selected':''}>New (Unaddressed)</option>
              <option value="In Progress" ${st==='In Progress'?'selected':''}>In Progress / Contacted</option>
              <option value="Resolved" ${st==='Resolved'?'selected':''}>Resolved / Closed</option>
            </select>
          </div>
          <div class="sm:col-span-6">
            <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Address / Follow-up Remark</label>
            <input id="inq-note-${q.id}" type="text" value="${escapeHtml(q.admin_notes || '')}" placeholder="e.g., Called client, shared quote for 10 guards..." class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs" />
          </div>
          <div class="sm:col-span-3">
            <button onclick="saveInquiryAddress(${q.id})" class="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-amber-500 to-gold-400 hover:from-gold-400 hover:to-amber-400 text-obsidian-950 text-xs font-bold shadow inline-flex items-center justify-center gap-1.5">
              <i data-lucide="check-check" class="w-3.5 h-3.5"></i> Address Query
            </button>
          </div>
        </div>
      </div>`;
  }).join('');

  container.innerHTML = `
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
      <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 border-t-4 border-t-amber-500">
        <div class="text-[11px] uppercase text-slate-500 font-bold">Total Inquiries</div>
        <div class="font-display text-3xl font-bold mt-1">${all.length}</div>
      </div>
      <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 border-t-4 border-t-crimson-500">
        <div class="text-[11px] uppercase text-slate-500 font-bold">New / Unaddressed</div>
        <div class="font-display text-3xl font-bold text-crimson-600 dark:text-red-400 mt-1">${countNew}</div>
      </div>
      <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 border-t-4 border-t-blue-500">
        <div class="text-[11px] uppercase text-slate-500 font-bold">In Progress</div>
        <div class="font-display text-3xl font-bold text-blue-600 dark:text-blue-400 mt-1">${countProg}</div>
      </div>
      <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 border-t-4 border-t-emerald-500">
        <div class="text-[11px] uppercase text-slate-500 font-bold">Resolved</div>
        <div class="font-display text-3xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">${countRes}</div>
      </div>
    </div>

    <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm mb-5 flex flex-wrap items-center justify-between gap-3">
      <div class="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
        <input id="inq-search-input" type="text" value="${escapeHtml(inquirySearchQuery)}" oninput="handleSearchInput('inq', this)" placeholder="Search by name, phone, city, or requirement..." class="flex-1 min-w-[200px] px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-semibold focus:border-amber-500 focus:outline-none" />
        <div class="inline-flex rounded-xl bg-slate-100 dark:bg-obsidian-950 border border-slate-200 dark:border-slate-800 p-1 text-[11px] font-bold">
          ${['ALL', 'New', 'In Progress', 'Resolved'].map(st => `
            <button onclick="inquiryFilterStatus='${st}'; renderMain();" class="px-2.5 py-1 rounded-lg transition ${inquiryFilterStatus===st ? 'bg-amber-500 text-obsidian-950' : 'text-slate-500'}">${st === 'ALL' ? 'All' : st}</button>
          `).join('')}
        </div>
      </div>
      <button onclick="refreshWebsiteInquiries()" class="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5">
        <i data-lucide="refresh-cw" class="w-3.5 h-3.5"></i> Fetch Latest Queries
      </button>
    </div>

    <div class="space-y-4">
      ${cardsHtml || `
        <div class="bg-white dark:bg-obsidian-900 rounded-2xl p-10 text-center border border-dashed border-slate-300 dark:border-slate-700">
          <i data-lucide="inbox" class="w-10 h-10 text-amber-500 mx-auto mb-3"></i>
          <h4 class="font-display text-xl font-bold uppercase">No Website Inquiries Yet</h4>
          <p class="text-xs text-slate-500 mt-1 max-w-md mx-auto">Whenever someone submits the "Send an Inquiry" form at the bottom of your website (index.html), their query will appear here automatically.</p>
        </div>`}
    </div>
  `;
}

async function refreshWebsiteInquiries() {
  await pullInquiriesFromSupabase(false);
  renderSidebar();
  renderMain();
  showToast(`Fetched ${liveInquiries.length} website inquir${liveInquiries.length === 1 ? 'y' : 'ies'}.`, 'success');
}

async function saveInquiryAddress(inqId) {
  const status = document.getElementById(`inq-st-${inqId}`)?.value || 'In Progress';
  const notes = document.getElementById(`inq-note-${inqId}`)?.value.trim() || '';
  const target = liveInquiries.find(q => String(q.id) === String(inqId));
  const nowIso = new Date().toISOString();

  if (sbClient) {
    try {
      const { error } = await sbClient
        .from('ncss_inquiries')
        .update({
          status,
          admin_notes: notes,
          addressed_by: currentUser.name,
          addressed_at: nowIso
        })
        .eq('id', inqId);
      if (error) throw error;
    } catch (err) {
      console.error('Update inquiry error:', err);
      showToast('Failed to update query in Supabase. Did you run supabase-update.sql?', 'error');
      return;
    }
  }
  if (target) {
    target.status = status;
    target.admin_notes = notes;
    target.addressed_by = currentUser.name;
    target.addressed_at = nowIso;
  }
  recordPortalChange('Website Inquiries', `Marked inquiry from ${target?.name || '#' + inqId} as ${status}`);
  saveState();
  renderSidebar();
  renderMain();
  showToast(`Inquiry updated to "${status}"!`, 'success');
}

async function deleteWebsiteInquiry(inqId) {
  if (currentUser.role !== 'admin') { showToast('Only Admin can delete website inquiries!', 'error'); return; }
  const target = liveInquiries.find(q => String(q.id) === String(inqId));
  if (!confirm(`Delete inquiry from "${target?.name || 'Visitor'}" permanently?`)) return;

  if (sbClient) {
    try {
      const { error } = await sbClient.from('ncss_inquiries').delete().eq('id', inqId);
      if (error) throw error;
    } catch (err) {
      console.error('Delete inquiry error:', err);
      showToast('Failed to delete inquiry from Supabase.', 'error');
      return;
    }
  }
  liveInquiries = liveInquiries.filter(q => String(q.id) !== String(inqId));
  recordPortalChange('Website Inquiries', `Deleted inquiry from ${target?.name || '#' + inqId}`);
  saveState();
  renderSidebar();
  renderMain();
  showToast('Inquiry deleted.', 'info');
}

// =========================================================================
// MODULE 9: AI PHOTO SCANNER (GEMINI 3.8 FLASH + FREE OFFLINE OCR — ZERO STORAGE)
// =========================================================================
const AI_KEY_STORAGE = 'ncss_gemini_api_key';
let aiScanMode = 'attendance'; // 'attendance' | 'invoice'
let aiEngineMode = 'gemini';   // 'gemini' | 'ocr'
let aiTempImage = null; // { base64, mimeType, previewUrl, fileName, kb } — STRICTLY IN MEMORY ONLY
let aiExtractedAttendance = null; // { rows: [{ name, rank, matchedPk, days: {1:'P',...} }], notes: '', rawOcrText?: '' }
let aiExtractedInvoice = null;    // { billNo, date, monthLabel, daysInMonth, toAddress, clientGstin, ssPersons, ssDays, ssWage, ... }
let aiAttendanceMergeMode = 'merge'; // 'merge' | 'replace'

function getSavedGeminiKey() {
  let localKey = '';
  try { localKey = localStorage.getItem(AI_KEY_STORAGE) || ''; } catch (e) {}
  return (localKey || state?.aiApiKey || '').trim();
}

function switchAiEngine(engine) {
  aiEngineMode = engine === 'ocr' ? 'ocr' : 'gemini';
  const btnGem = document.getElementById('ai-eng-btn-gemini');
  const btnOcr = document.getElementById('ai-eng-btn-ocr');
  const keyBox = document.getElementById('ai-gemini-key-box');
  const ocrBox = document.getElementById('ai-ocr-info-box');
  if (aiEngineMode === 'gemini') {
    if (btnGem) btnGem.className = 'py-2 px-2 rounded-lg bg-amber-500 text-obsidian-950 shadow transition';
    if (btnOcr) btnOcr.className = 'py-2 px-2 rounded-lg text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition';
    if (keyBox) keyBox.classList.remove('hidden');
    if (ocrBox) ocrBox.classList.add('hidden');
  } else {
    if (btnOcr) btnOcr.className = 'py-2 px-2 rounded-lg bg-blue-600 text-white shadow transition';
    if (btnGem) btnGem.className = 'py-2 px-2 rounded-lg text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition';
    if (keyBox) keyBox.classList.add('hidden');
    if (ocrBox) ocrBox.classList.remove('hidden');
  }
  updateAiModeTabsUI();
  safeIcons();
}

function updateAiKeyStatusUI() {
  const inp = document.getElementById('ai-gemini-key-input');
  const st = document.getElementById('ai-key-status');
  const syncCb = document.getElementById('ai-sync-key-cloud');
  const key = getSavedGeminiKey();
  if (inp) inp.value = key;
  if (syncCb) syncCb.checked = Boolean(state?.aiApiKey);
  if (st) {
    if (key) {
      st.className = 'text-[10px] font-semibold text-emerald-600 dark:text-emerald-400';
      st.textContent = state?.aiApiKey
        ? '✓ API Key ready (Synced across your devices)'
        : '✓ API Key saved locally in this browser';
    } else {
      st.className = 'text-[10px] font-semibold text-amber-700 dark:text-gold-400';
      st.textContent = 'Paste your free Google AI Studio key above, or switch to "Offline OCR (No Key)".';
    }
  }
}

function saveAiGeminiKey() {
  const val = (document.getElementById('ai-gemini-key-input')?.value || '').trim();
  const syncCloud = Boolean(document.getElementById('ai-sync-key-cloud')?.checked);
  try {
    if (val) localStorage.setItem(AI_KEY_STORAGE, val);
    else localStorage.removeItem(AI_KEY_STORAGE);
  } catch (e) {}
  if (syncCloud) {
    state.aiApiKey = val;
    saveState();
  } else if (state.aiApiKey) {
    state.aiApiKey = '';
    saveState();
  }
  updateAiKeyStatusUI();
  showToast(val ? 'Gemini API Key saved!' : 'Gemini API Key cleared.', val ? 'success' : 'info');
}

function openAiScannerModal(mode = 'attendance', presetSiteId = null, presetMonth = null) {
  const role = currentUser?.role || 'supervisor';
  if (mode === 'invoice' && role === 'supervisor') mode = 'attendance';
  if (mode === 'attendance' && role === 'accountant') mode = 'invoice';
  aiScanMode = mode;

  // Restrict mode buttons by role
  const btnAtt = document.getElementById('ai-mode-btn-attendance');
  const btnInv = document.getElementById('ai-mode-btn-invoice');
  if (btnAtt) btnAtt.classList.toggle('hidden', role === 'accountant');
  if (btnInv) btnInv.classList.toggle('hidden', role === 'supervisor');

  // Populate sites dropdown
  const sites = getAccessibleSites();
  const siteSel = document.getElementById('ai-scan-site');
  siteSel.innerHTML = sites.map(s => `<option value="${s.id}">${escapeHtml(s.name)} (${escapeHtml(s.city)})</option>`).join('')
    || '<option value="">No sites available — add a site first</option>';
  const targetSite = presetSiteId || selectedSiteId || (sites[0]?.id || '');
  if (targetSite && sites.some(s => s.id === targetSite)) siteSel.value = targetSite;

  // Default month
  const monthInp = document.getElementById('ai-scan-month');
  monthInp.value = presetMonth || selectedMonth || ymString(getTodayDate());

  // Reset temporary photo & extracted drafts
  clearAiPhotoBuffer(true);
  aiExtractedAttendance = null;
  aiExtractedInvoice = null;
  aiAttendanceMergeMode = 'merge';
  hideAiStatusBox();
  updateAiKeyStatusUI();
  switchAiEngine(aiEngineMode);
  updateAiModeTabsUI();
  renderAiReviewPanel();

  openModal('modal-ai-scanner');
}

function closeAiScannerModal() {
  // Immediately clear temporary photo buffer so photo is NEVER kept
  clearAiPhotoBuffer(true);
  aiExtractedAttendance = null;
  aiExtractedInvoice = null;
  closeModal('modal-ai-scanner');
}

function switchAiScanMode(mode) {
  if (mode === 'invoice' && currentUser?.role === 'supervisor') return;
  if (mode === 'attendance' && currentUser?.role === 'accountant') return;
  aiScanMode = mode;
  aiExtractedAttendance = null;
  aiExtractedInvoice = null;
  hideAiStatusBox();
  updateAiModeTabsUI();
  renderAiReviewPanel();
}

function updateAiModeTabsUI() {
  const btnAtt = document.getElementById('ai-mode-btn-attendance');
  const btnInv = document.getElementById('ai-mode-btn-invoice');
  const lbl = document.getElementById('ai-run-scan-label');
  const tag = aiEngineMode === 'ocr' ? 'Free Offline OCR' : 'Gemini 3.8 AI';
  if (aiScanMode === 'attendance') {
    if (btnAtt) btnAtt.className = 'px-3 py-1.5 rounded-lg bg-amber-500 text-obsidian-950 font-bold shadow transition';
    if (btnInv) btnInv.className = 'px-3 py-1.5 rounded-lg text-slate-300 hover:text-white transition';
    if (lbl) lbl.textContent = `Scan Attendance Photo (${tag})`;
  } else {
    if (btnInv) btnInv.className = 'px-3 py-1.5 rounded-lg bg-amber-500 text-obsidian-950 font-bold shadow transition';
    if (btnAtt) btnAtt.className = 'px-3 py-1.5 rounded-lg text-slate-300 hover:text-white transition';
    if (lbl) lbl.textContent = `Scan Invoice Photo (${tag})`;
  }
}

function clearAiPhotoBuffer(silent = false) {
  aiTempImage = null;
  const cam = document.getElementById('ai-input-camera');
  const upl = document.getElementById('ai-input-upload');
  if (cam) cam.value = '';
  if (upl) upl.value = '';
  const wrap = document.getElementById('ai-photo-preview-wrap');
  const img = document.getElementById('ai-photo-preview-img');
  if (wrap) wrap.classList.add('hidden');
  if (img) img.src = '';
  if (!silent) hideAiStatusBox();
}

function showAiStatusBox(type, msg) {
  const box = document.getElementById('ai-scan-status-box');
  if (!box) return;
  const styles = {
    info: 'bg-blue-50 dark:bg-blue-500/15 border border-blue-200 dark:border-blue-500/40 text-blue-800 dark:text-blue-200',
    success: 'bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/40 text-emerald-800 dark:text-emerald-200',
    error: 'bg-red-50 dark:bg-crimson-600/20 border border-red-300 dark:border-crimson-600/40 text-crimson-700 dark:text-red-300'
  }[type] || '';
  box.className = `p-3 rounded-xl text-xs font-semibold ${styles}`;
  box.innerHTML = msg;
  box.classList.remove('hidden');
}
function hideAiStatusBox() {
  const box = document.getElementById('ai-scan-status-box');
  if (box) box.classList.add('hidden');
}

function compressImageInMemory(file, maxDim = 1650, quality = 0.88) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected image file.'));
    reader.onload = (ev) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        let w = img.naturalWidth || img.width;
        let h = img.naturalHeight || img.height;
        if (w > maxDim || h > maxDim) {
          if (w >= h) { h = Math.round(h * (maxDim / w)); w = maxDim; }
          else { w = Math.round(w * (maxDim / h)); h = maxDim; }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        const base64 = dataUrl.split(',')[1];
        const kb = Math.round((base64.length * 3) / 4 / 1024);
        resolve({ base64, mimeType: 'image/jpeg', previewUrl: dataUrl, width: w, height: h, kb, fileName: file.name || 'camera_photo.jpg' });
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });
}

async function handleAiPhotoSelected(ev) {
  const file = ev.target.files && ev.target.files[0];
  if (!file) return;
  try {
    showAiStatusBox('info', 'Preparing photo in memory (optimizing for sharp reading)...');
    aiTempImage = await compressImageInMemory(file, 1650, 0.88);
    document.getElementById('ai-photo-preview-img').src = aiTempImage.previewUrl;
    document.getElementById('ai-photo-meta').textContent = `${aiTempImage.fileName} • ${aiTempImage.width}x${aiTempImage.height} (${aiTempImage.kb} KB — Temp RAM only)`;
    document.getElementById('ai-photo-preview-wrap').classList.remove('hidden');
    showAiStatusBox('success', 'Photo loaded! Select your Site & Month above and click the <strong>Scan</strong> button below.');
  } catch (err) {
    showAiStatusBox('error', escapeHtml(err.message || 'Could not load image.'));
  }
}

function normalizeAttendanceCode(rawVal) {
  const v = String(rawVal || '').trim().toUpperCase().replace(/\s+/g, '');
  if (!v || v === '-' || v === '.' || v === '—' || v === 'NA' || v === 'N/A') return '';
  if (v === '2P' || v === 'P2' || v === 'PP' || v === 'P+P' || v === 'P/P' || v === 'OT' || v === '2' || v === 'DOUBLE' || v === 'D') return '2P';
  if (v === 'P' || v === '1' || v === 'PRESENT' || v === '✓' || v === '✔' || v === 'YES' || v === 'PR') return 'P';
  if (v === 'A' || v === '0' || v === 'AB' || v === 'ABSENT' || v === 'X' || v === '✗' || v === 'NO') return 'A';
  if (v === 'LS' || v === 'LEFT' || v === 'RESIGNED') return 'LS';
  if (v === 'L' || v === 'CL' || v === 'SL' || v === 'LEAVE' || v === 'WO' || v === 'OFF' || v === 'H') return 'L';
  return '';
}

function findBestPersonnelMatch(scannedName, siteId) {
  const clean = String(scannedName || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  const words = clean.split(' ').filter(w => w.length >= 2);
  let bestPk = '';
  let bestScore = 0;

  (state.personnel || []).forEach(p => {
    const pClean = String(p.name || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!pClean) return;
    let score = 0;
    if (pClean === clean) score = 100;
    else if (pClean.includes(clean) || clean.includes(pClean)) score = 75;
    else {
      const pWords = pClean.split(' ').filter(w => w.length >= 2);
      const overlap = words.filter(w => pWords.some(pw => pw === w || (w.length >= 4 && pw.startsWith(w)))).length;
      if (overlap > 0) score = Math.round((overlap / Math.max(words.length, pWords.length)) * 70);
    }
    if (score >= 45 && p.siteId === siteId) score += 10;
    if (score > bestScore && score >= 50) {
      bestScore = score;
      bestPk = p.pk;
    }
  });
  return bestPk;
}

// Dynamic Model Auto-Discovery (future-proof if Google deprecates/renames Flash models)
async function discoverLiveGeminiModels(apiKey) {
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`);
    if (!res.ok) return [];
    const data = await res.json().catch(() => ({}));
    const list = (data.models || [])
      .filter(m => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
      .map(m => String(m.name || '').replace(/^models\//, ''))
      .filter(id => id.startsWith('gemini-') && !id.includes('tts') && !id.includes('live') && !id.includes('image') && !id.includes('embedding') && !id.includes('transcribe'));
    // Prefer newest Flash / Flash-Lite models first
    list.sort((a, b) => {
      const score = (id) => {
        let s = 0;
        if (id.includes('flash')) s += 50;
        if (id.includes('lite')) s += 10;
        const ver = id.match(/gemini-(\d+(?:\.\d+)?)/);
        if (ver) s += parseFloat(ver[1]) * 10;
        if (id.includes('latest')) s += 5;
        if (id.includes('preview') || id.includes('exp')) s -= 8;
        return s;
      };
      return score(b) - score(a);
    });
    return list;
  } catch (e) {
    return [];
  }
}

async function callGeminiVisionJSON(apiKey, promptText, base64Data, mimeType) {
  // Current Google AI Studio FREE-TIER models (Dec 2026)
  const primaryModels = [
    'gemini-3.8-flash',
    'gemini-3.6-flash',
    'gemini-3.5-flash-lite',
    'gemini-3.1-flash-lite',
    'gemini-flash-latest'
  ];
  const tried = new Set();
  let queue = [...primaryModels];
  let discovered = false;
  let lastErr = null;

  while (queue.length > 0) {
    const model = queue.shift();
    if (tried.has(model)) continue;
    tried.add(model);

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [
              { text: promptText },
              { inline_data: { mime_type: mimeType, data: base64Data } }
            ]
          }],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: 'application/json'
          }
        })
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = body?.error?.message || `HTTP ${res.status}`;
        const low = msg.toLowerCase();
        // Invalid API key -> stop immediately with clear message
        if (res.status === 401 || res.status === 403 || low.includes('api key not valid') || low.includes('api_key_invalid')) {
          throw new Error(`Invalid Gemini API Key: ${msg}`);
        }
        // Model retired / 404 / quota / overloaded -> try next free model (and auto-discover if queue empty)
        const retryable = res.status === 404 || res.status === 429 || res.status === 503 ||
          low.includes('not found') || low.includes('no longer available') || low.includes('deprecated') || low.includes('quota') || low.includes('overloaded');
        lastErr = new Error(`${model}: ${msg}`);
        if (retryable) {
          if (queue.length === 0 && !discovered) {
            discovered = true;
            const liveList = await discoverLiveGeminiModels(apiKey);
            liveList.forEach(mId => { if (!tried.has(mId)) queue.push(mId); });
          }
          continue;
        }
        throw lastErr;
      }

      const rawText = body?.candidates?.[0]?.content?.parts?.map(pt => pt.text || '').join('\n').trim() || '';
      if (!rawText) throw new Error('AI returned an empty response. Try a clearer photo.');
      let parsedObj = null;
      try {
        parsedObj = JSON.parse(rawText);
      } catch (e) {
        const m = rawText.match(/\{[\s\S]*\}/);
        if (m) parsedObj = JSON.parse(m[0]);
        else throw new Error('Could not parse structured JSON from AI response.');
      }
      parsedObj._modelUsed = model;
      return parsedObj;
    } catch (err) {
      lastErr = err;
      if (String(err.message || '').startsWith('Invalid Gemini API Key')) break;
    }
  }
  throw lastErr || new Error('Gemini AI scan failed. Try "Offline OCR (No Key)" or verify your Gemini API key.');
}

// 100% Free Client-Side Offline OCR Loader (Tesseract.js — Lazy Loaded Only When Needed)
let tesseractLoadPromise = null;
function ensureTesseractLoaded() {
  if (typeof window.Tesseract !== 'undefined') return Promise.resolve(window.Tesseract);
  if (tesseractLoadPromise) return tesseractLoadPromise;
  tesseractLoadPromise = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
    s.onload = () => window.Tesseract ? resolve(window.Tesseract) : reject(new Error('Tesseract OCR failed to initialize.'));
    s.onerror = () => { tesseractLoadPromise = null; reject(new Error('Could not load Free Offline OCR engine. Check internet once to cache it.')); };
    document.head.appendChild(s);
  });
  return tesseractLoadPromise;
}

function parseAttendanceFromRawOcr(rawText, siteId, month) {
  const period = getSiteAttendanceSlots(siteId, month);
  const lines = String(rawText || '').split(/\r?\n/).map(l => l.trim()).filter(l => l.length >= 3);
  const rows = [];
  const skipRe = /^(navjawan|commando|security|command\s*office|cin|under\s*psara|monthly\s*attendance|site:|sr\.?|staff\s*id|personnel|total|legend|supervisor|admin|page\s*\d)/i;

  lines.forEach((line, idx) => {
    if (skipRe.test(line)) return;
    const cleaned = line.replace(/[|[\]{}]/g, ' ').replace(/\s+/g, ' ').trim();
    const tokens = cleaned.split(' ');
    // Collect attendance marks from the tail of the line
    const marks = [];
    let splitAt = tokens.length;
    for (let i = tokens.length - 1; i >= 0; i--) {
      const tok = tokens[i];
      const code = normalizeAttendanceCode(tok);
      if (code && tok.length <= 3) {
        marks.unshift(code);
        splitAt = i;
      } else if (/^\d+$/.test(tok) && marks.length === 0) {
        // Skip trailing summary counts (P, 2P, A, Total Duties)
        splitAt = i;
      } else if (marks.length >= 3) {
        break;
      }
    }

    const leftText = tokens.slice(0, splitAt).join(' ').trim();
    const rankMatch = leftText.match(/\b(S\/S|S\/G|SS|SG|SUPERVISOR|GUARD)\b/i);
    const rank = rankMatch && /S\/S|SS|SUP/i.test(rankMatch[1]) ? 'S/S' : 'S/G';
    const nameCandidate = leftText
      .replace(/^\d+[\.\)\s-]+/, '')
      .replace(/\bNCSS-[A-Z0-9-]+\b/gi, '')
      .replace(/\b(S\/S|S\/G|SS|SG|SUPERVISOR|GUARD)\b/gi, '')
      .replace(/[^A-Za-z.\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    const matchedPk = findBestPersonnelMatch(nameCandidate, siteId);
    if (!matchedPk && (nameCandidate.length < 3 || marks.length < 2)) return;

    const daysObj = {};
    marks.slice(0, period.slots.length).forEach((code, dIdx) => {
      const sl = period.slots[dIdx];
      if (sl) daysObj[sl.day] = code;
    });
    rows.push({
      tempId: `ocr-r-${Date.now()}-${idx}`,
      name: matchedPk ? (getPersonnelByPK(matchedPk)?.name || nameCandidate) : nameCandidate,
      rank: matchedPk ? (getPersonnelByPK(matchedPk)?.rank || rank) : rank,
      matchedPk,
      days: daysObj
    });
  });

  // If OCR could not parse rows cleanly, pre-load active site guards with empty editable grid so Admin can edit immediately
  if (rows.length === 0) {
    const siteGuards = (state.personnel || []).filter(per => per.siteId === siteId && per.status === 'Active');
    siteGuards.forEach((per, idx) => {
      rows.push({ tempId: `ocr-fb-${Date.now()}-${idx}`, name: per.name, rank: per.rank || 'S/G', matchedPk: per.pk, days: {} });
    });
  }
  return rows;
}

function parseInvoiceFromRawOcr(rawText, site, month, dim) {
  const txt = String(rawText || '');
  const billMatch = txt.match(/bill\s*no\.?\s*[:\-]?\s*([A-Z0-9\/\-]{4,})/i) || txt.match(/\b(DOS\/NCSS\/[A-Z0-9\/\-]+)/i);
  const dateMatch = txt.match(/\b(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})\b/);
  const gstMatch = txt.match(/\b(\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z])\b/);
  const hasGst = /\b(CGST|SGST|IGST|TAX\s*INVOICE)\b/i.test(txt);
  const hasIgst = /\bIGST\b/i.test(txt);

  const grabRowNums = (re) => {
    const m = txt.match(re);
    if (!m) return { persons: 0, days: 0, wage: 0 };
    const nums = (m[0].match(/\d+(?:\.\d+)?/g) || []).map(Number).filter(n => !isNaN(n));
    return {
      persons: nums[0] && nums[0] < 100 ? nums[0] : 0,
      days: nums[1] && nums[1] < 2000 ? nums[1] : 0,
      wage: nums.find(n => n >= 3000 && n <= 100000) || 0
    };
  };
  const ss = grabRowNums(/S\/S[^\n]{0,90}/i);
  const sg = grabRowNums(/S\/G[^\n]{0,90}/i);
  const svcMatch = txt.match(/service\s*charge[^\d]{0,12}(\d+(?:\.\d+)?)\s*%/i);

  return {
    siteId: site?.id || '',
    month,
    billNo: billMatch ? billMatch[1].trim() : generateNextInvoiceBillNo(),
    date: dateMatch ? dateMatch[1] : getTodayDate().toLocaleDateString('en-GB'),
    monthLabel: formatBillMonth(month),
    daysInMonth: dim,
    toAddress: site?.address || '',
    clientGstin: gstMatch ? gstMatch[1] : (site?.gstin || ''),
    ssPersons: ss.persons,
    ssDays: ss.days,
    ssWage: ss.wage || site?.ssWage || 0,
    ssShift: '',
    ssRemarks: '',
    sgPersons: sg.persons,
    sgDays: sg.days,
    sgWage: sg.wage || site?.sgWage || 0,
    sgShift: '',
    sgRemarks: '',
    servicePct: svcMatch ? Number(svcMatch[1]) : 0,
    gstApplied: hasGst,
    cgstOn: hasGst && !hasIgst,
    cgstRate: 9,
    sgstOn: hasGst && !hasIgst,
    sgstRate: 9,
    igstOn: hasGst && hasIgst,
    igstRate: 18,
    notes: 'Extracted via Free Offline Browser OCR. Please double-check numbers below (expand Raw OCR Text if needed).',
    rawOcrText: txt
  };
}

async function runAiPhotoExtraction() {
  const siteId = document.getElementById('ai-scan-site')?.value;
  const month = document.getElementById('ai-scan-month')?.value;
  const keyInputVal = (document.getElementById('ai-gemini-key-input')?.value || '').trim();
  const apiKey = keyInputVal || getSavedGeminiKey();

  if (!siteId) { showAiStatusBox('error', 'Please select a target Site first.'); return; }
  if (!month) { showAiStatusBox('error', 'Please select a Month & Year first.'); return; }
  if (!aiTempImage || !aiTempImage.base64) { showAiStatusBox('error', 'Please click a camera photo or upload an image first.'); return; }
  if (aiEngineMode === 'gemini' && !apiKey) {
    showAiStatusBox('error', 'Paste your free <strong>Gemini API Key</strong> above (click "Get Free Key ↗") OR switch to <strong>Offline OCR (No Key)</strong>.');
    return;
  }

  // Auto-save key if user pasted it without clicking Save
  if (aiEngineMode === 'gemini' && keyInputVal && keyInputVal !== getSavedGeminiKey()) {
    try { localStorage.setItem(AI_KEY_STORAGE, keyInputVal); } catch (e) {}
    updateAiKeyStatusUI();
  }

  const btn = document.getElementById('ai-run-scan-btn');
  const btnLbl = document.getElementById('ai-run-scan-label');
  btn.disabled = true;

  try {
    const site = state.sites.find(s => s.id === siteId);
    const period = getSiteAttendanceSlots(site, month);
    const dim = period.totalDays;

    // =============================================================
    // PATH A: 100% FREE OFFLINE BROWSER OCR (ZERO API KEY NEEDED)
    // =============================================================
    if (aiEngineMode === 'ocr') {
      btnLbl.textContent = 'Running Free Offline OCR...';
      showAiStatusBox('info', 'Loading Free Browser OCR engine (Tesseract)... First run takes a few seconds.');
      const Tesseract = await ensureTesseractLoaded();
      const result = await Tesseract.recognize(aiTempImage.previewUrl, 'eng', {
        logger: (m) => {
          if (m.status === 'recognizing text' && typeof m.progress === 'number') {
            const pct = Math.round(m.progress * 100);
            btnLbl.textContent = `Reading Photo... ${pct}%`;
            showAiStatusBox('info', `Free Offline OCR scanning image: <strong>${pct}%</strong>`);
          }
        }
      });
      const rawText = result?.data?.text || '';

      if (aiScanMode === 'attendance') {
        const parsedRows = parseAttendanceFromRawOcr(rawText, siteId, month);
        aiExtractedAttendance = {
          siteId,
          month,
          notes: 'Extracted via 100% Free Offline Browser OCR (no API key). Verify/edit any cells below. For handwritten sheets, use Gemini 3.8 AI (Free).',
          rawOcrText: rawText,
          rows: parsedRows
        };
        showAiStatusBox('success', `Offline OCR finished (${parsedRows.length} staff rows ready)! Review/edit on the right & click <strong>Apply to Attendance Sheet</strong>.`);
      } else {
        aiExtractedInvoice = parseInvoiceFromRawOcr(rawText, site, month, dim);
        showAiStatusBox('success', 'Offline OCR finished! Review/edit invoice numbers on the right & click <strong>Load into Editable Invoice Builder</strong>.');
      }
      renderAiReviewPanel();
      return;
    }

    // =============================================================
    // PATH B: GOOGLE GEMINI 3.8 FLASH VISION AI (FREE TIER)
    // =============================================================
    btnLbl.textContent = 'Gemini 3.8 AI Reading Photo...';
    showAiStatusBox('info', 'Gemini 3.8 Flash Vision is reading names, ranks, dates & numbers from your photo...');

    if (aiScanMode === 'attendance') {
      const knownNames = (state.personnel || [])
        .filter(per => per.siteId === siteId || per.status === 'Active')
        .map(per => `${per.name} (${per.rank || 'S/G'})`)
        .slice(0, 60);

      const orderedDayList = period.slots.map(sl => `${sl.day} (${sl.monthShort})`).join(', ');
      const attPrompt = `You are a precision OCR data-extraction engine for an Indian security guard agency (Navjawan Commando Security Services).
Read this attendance sheet photo carefully for Site "${site?.name || ''}", Month "${formatMonthLabel(month)}", Attendance Period "${period.periodLabel}" (${dim} days).
The ordered day columns for this site are: ${orderedDayList}.
Known personnel names at this company (use exact spelling if a handwritten/printed name clearly matches one): ${knownNames.join(', ') || 'None'}.

Return ONLY valid JSON with this exact structure:
{
  "detected_month_hint": "YYYY-MM or empty string if unclear",
  "notes": "short note on any unclear cells or handwriting",
  "rows": [
{
  "name": "Full Guard or Supervisor Name",
  "rank": "S/S or S/G",
  "days": { "${period.slots[0]?.day || 1}": "P", "${period.slots[1]?.day || 2}": "2P" }
}
  ]
}

STRICT RULES:
- Include EVERY guard/supervisor row visible in the attendance table.
- Rank must be "S/S" (if Security Supervisor / Sup / S/S / Hav / Sub / Nk) or "S/G" (default for Security Guard / Guard / S/G).
- Use the printed calendar day number as the key inside "days" (valid day numbers for this site's period: ${period.slots.map(sl => sl.day).join(', ')}). Map every day column strictly to:
  * "P" for Present / P / tick / 1
  * "2P" for Double duty / Overtime / 2P / P+P / OT / 2 / D
  * "A" for Absent / A / AB / X / cross / 0
  * "L" for Leave / L / CL / WO / OFF
  * "LS" for Left Site / LS
  * Omit blank/unmarked days.
- Ignore total/summary/header/footer rows.`;

      const parsed = await callGeminiVisionJSON(apiKey, attPrompt, aiTempImage.base64, aiTempImage.mimeType);
      const rawRows = Array.isArray(parsed.rows) ? parsed.rows : [];
      if (!rawRows.length) {
        throw new Error('AI could not detect any attendance rows in this photo. Please try a clearer, well-lit photo.');
      }

      aiExtractedAttendance = {
        siteId,
        month,
        notes: parsed.notes || '',
        detectedMonth: parsed.detected_month_hint || '',
        modelUsed: parsed._modelUsed || 'gemini-3.8-flash',
        rows: rawRows.map((r, idx) => {
          const cleanDays = {};
          const srcDays = r.days || {};
          period.slots.forEach(sl => {
            const d = sl.day;
            const code = normalizeAttendanceCode(srcDays[String(d)] ?? srcDays[d]);
            if (code) cleanDays[d] = code;
          });
          const rank = String(r.rank || '').toUpperCase().includes('S/S') || String(r.rank || '').toUpperCase().includes('SUP') ? 'S/S' : 'S/G';
          const name = String(r.name || `Guard ${idx + 1}`).trim();
          const matchedPk = findBestPersonnelMatch(name, siteId);
          return {
            tempId: `ai-r-${Date.now()}-${idx}`,
            name: matchedPk ? (getPersonnelByPK(matchedPk)?.name || name) : name,
            rank: matchedPk ? (getPersonnelByPK(matchedPk)?.rank || rank) : rank,
            matchedPk,
            days: cleanDays
          };
        })
      };

      showAiStatusBox('success', `Extracted <strong>${aiExtractedAttendance.rows.length} staff rows</strong> via <strong>${escapeHtml(aiExtractedAttendance.modelUsed)}</strong>! Review or edit any cell on the right, then click <strong>Apply to Attendance Sheet</strong>.`);
      renderAiReviewPanel();

    } else {
      // INVOICE / BILL EXTRACTION MODE
      const invPrompt = `You are a precision OCR data-extraction engine for Indian security service invoices/bills (Navjawan Commando Security Services).
Read this invoice/bill photo carefully and return ONLY valid JSON matching this exact structure:
{
  "billNo": "string",
  "date": "DD/MM/YYYY or string",
  "monthLabel": "e.g., Month of DEC, 2026",
  "daysInMonth": 30,
  "toAddress": "multi-line party address string",
  "clientGstin": "15-char GSTIN or empty string",
  "ssPersons": 0,
  "ssDays": 0,
  "ssWage": 0,
  "ssShift": "12 Hrs Shift or 8 Hrs Shift or empty string",
  "ssRemarks": "",
  "sgPersons": 0,
  "sgDays": 0,
  "sgWage": 0,
  "sgShift": "12 Hrs Shift or 8 Hrs Shift or empty string",
  "sgRemarks": "",
  "servicePct": 0,
  "gstApplied": false,
  "cgstOn": false,
  "cgstRate": 9,
  "sgstOn": false,
  "sgstRate": 9,
  "igstOn": false,
  "igstRate": 18,
  "notes": "brief note of any uncertain numbers"
}
Rules:
- All numeric fields (persons, days, wages, percentages) must be pure numbers (no commas or ₹ symbols).
- S/S = Security Supervisor row; S/G = Security Guard row.
- If CGST/SGST/IGST amounts or rates appear (>0), set gstApplied=true and enable the matching cgstOn/sgstOn/igstOn flags with their rates.
- If daysInMonth is not printed, infer from the month (28-31, default ${dim}).`;

      const parsed = await callGeminiVisionJSON(apiKey, invPrompt, aiTempImage.base64, aiTempImage.mimeType);
      aiExtractedInvoice = {
        siteId,
        month,
        modelUsed: parsed._modelUsed || 'gemini-3.8-flash',
        billNo: String(parsed.billNo || generateNextInvoiceBillNo()).trim(),
        date: String(parsed.date || getTodayDate().toLocaleDateString('en-GB')).trim(),
        monthLabel: String(parsed.monthLabel || formatBillMonth(month)).trim(),
        daysInMonth: Math.min(31, Math.max(24, Number(parsed.daysInMonth) || dim)),
        toAddress: String(parsed.toAddress || site?.address || '').trim(),
        clientGstin: String(parsed.clientGstin || site?.gstin || '').trim().toUpperCase(),
        ssPersons: Number(parsed.ssPersons) || 0,
        ssDays: Number(parsed.ssDays) || 0,
        ssWage: Number(parsed.ssWage) || 0,
        ssShift: String(parsed.ssShift || '').trim(),
        ssRemarks: String(parsed.ssRemarks || '').trim(),
        sgPersons: Number(parsed.sgPersons) || 0,
        sgDays: Number(parsed.sgDays) || 0,
        sgWage: Number(parsed.sgWage) || 0,
        sgShift: String(parsed.sgShift || '').trim(),
        sgRemarks: String(parsed.sgRemarks || '').trim(),
        servicePct: Number(parsed.servicePct) || 0,
        gstApplied: Boolean(parsed.gstApplied),
        cgstOn: Boolean(parsed.cgstOn),
        cgstRate: Number(parsed.cgstRate ?? 9),
        sgstOn: Boolean(parsed.sgstOn),
        sgstRate: Number(parsed.sgstRate ?? 9),
        igstOn: Boolean(parsed.igstOn),
        igstRate: Number(parsed.igstRate ?? 18),
        notes: String(parsed.notes || '')
      };

      showAiStatusBox('success', `Invoice fields extracted via <strong>${escapeHtml(aiExtractedInvoice.modelUsed)}</strong>! Verify numbers on the right and click <strong>Load into Invoice Builder</strong>.`);
      renderAiReviewPanel();
    }
  } catch (err) {
    console.error('AI Scanner Error:', err);
    showAiStatusBox('error', `<strong>Scan Failed:</strong> ${escapeHtml(err.message || String(err))}`);
  } finally {
    btn.disabled = false;
    updateAiModeTabsUI();
    safeIcons();
  }
}

function renderAiReviewPanel() {
  const box = document.getElementById('ai-review-container');
  if (!box) return;

  if (aiScanMode === 'attendance') {
    if (!aiExtractedAttendance) {
      box.innerHTML = `
        <div class="flex-1 flex flex-col items-center justify-center text-center p-8 text-slate-400">
          <div class="w-16 h-16 rounded-2xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-500 flex items-center justify-center mb-4">
            <i data-lucide="scan-line" class="w-8 h-8"></i>
          </div>
          <h4 class="font-display text-2xl font-bold uppercase text-slate-700 dark:text-slate-200">AI Attendance Extractor Ready</h4>
          <p class="text-xs text-slate-500 dark:text-slate-400 max-w-md mt-2 leading-relaxed">
            Select your <strong>Site</strong> and <strong>Month</strong> on the left, click a camera photo (or upload an image), choose <strong>Gemini 3.8 AI (Free)</strong> or <strong>Offline OCR (No Key)</strong>, and click Scan.<br/><br/>
            Every guard's Name, Rank (S/S or S/G), and Day 1–31 marks will appear here for quick editing before applying to your portal.
          </p>
        </div>`;
      safeIcons();
      return;
    }

    const data = aiExtractedAttendance;
    const site = state.sites.find(s => s.id === data.siteId);
    const period = getSiteAttendanceSlots(site, data.month);
    const isAdmin = currentUser?.role === 'admin';

    let dayTh = '';
    period.slots.forEach(sl => {
      dayTh += `<th class="px-1 py-1.5 text-center text-[9px] font-bold ${sl.isPrevMonth ? 'bg-indigo-50/70 dark:bg-indigo-500/15' : ''}">${period.isCustom ? `<div class="text-[7.5px] opacity-75">${sl.monthShort}</div>` : ''}<div>${sl.day}</div></th>`;
    });

    const rowsHtml = data.rows.map((row, idx) => {
      const stats = computeGuardRow(row);
      let cells = '';
      period.slots.forEach(sl => {
        const d = sl.day;
        const v = row.days[d] || '';
        const cls = v ? `att-${v}` : 'att-empty';
        cells += `
          <td class="px-0.5 py-1 text-center ${sl.isPrevMonth ? 'bg-indigo-50/30 dark:bg-indigo-500/5' : ''}">
            <div onclick="cycleAiPreviewCell(${idx},${d})" class="att-cell flex items-center justify-center ${cls}" style="min-width:26px;height:26px;font-size:10px" title="Click to edit ${sl.label}">${v || '·'}</div>
          </td>`;
      });
      return `
        <tr class="border-b border-slate-100 dark:border-slate-800 text-xs">
          <td class="sticky-col bg-white dark:bg-obsidian-900 px-2.5 py-2 border-r border-slate-200 dark:border-slate-800 min-w-[240px]">
            <div class="flex items-center gap-1.5">
              <input type="text" value="${escapeHtml(row.name)}" onchange="aiExtractedAttendance.rows[${idx}].name=this.value.trim();" class="flex-1 min-w-0 px-2 py-1 rounded-lg bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs font-bold" />
              <select onchange="aiExtractedAttendance.rows[${idx}].rank=this.value;" class="px-1.5 py-1 rounded-lg bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-[10px] font-extrabold">
                <option value="S/G" ${row.rank==='S/G'?'selected':''}>S/G</option>
                <option value="S/S" ${row.rank==='S/S'?'selected':''}>S/S</option>
              </select>
              <button type="button" onclick="removeAiPreviewRow(${idx})" class="p-1 rounded-lg text-crimson-500 hover:bg-red-50 dark:hover:bg-crimson-600/20" title="Remove row"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>
            </div>
            <div class="mt-1">
              <select onchange="linkAiPreviewRowToPersonnel(${idx}, this.value)" class="w-full px-2 py-0.5 rounded bg-slate-50 dark:bg-obsidian-950 border border-slate-200 dark:border-slate-800 text-[10px] ${row.matchedPk ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-amber-700 dark:text-gold-400'}">
                <option value="" ${!row.matchedPk ? 'selected' : ''}>+ Register as New Guard in Directory</option>
                ${(state.personnel || []).map(per => `<option value="${per.pk}" ${row.matchedPk===per.pk?'selected':''}>Link Existing: ${escapeHtml(per.name)} (${escapeHtml(per.code)})</option>`).join('')}
              </select>
            </div>
          </td>
          ${cells}
          <td class="px-2 py-1 text-center font-mono text-[11px] font-extrabold bg-slate-50 dark:bg-obsidian-950">${stats.totalDuties}</td>
        </tr>`;
    }).join('');

    box.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-3 pb-3 mb-3 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h4 class="font-display text-xl font-bold uppercase text-slate-900 dark:text-white leading-none">
            Review Extracted Attendance (${data.rows.length} Staff)
          </h4>
          <p class="text-[11px] text-slate-500 mt-1">
            Target: <strong>${escapeHtml(site?.name || 'Site')}</strong> &bull; <strong>${formatMonthLabel(data.month)}</strong> (${period.periodLabel} &bull; Click any cell to edit)
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <select onchange="aiAttendanceMergeMode=this.value;" class="px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-[11px] font-bold">
            <option value="merge" ${aiAttendanceMergeMode==='merge'?'selected':''}>Merge into Month Sheet</option>
            ${isAdmin ? `<option value="replace" ${aiAttendanceMergeMode==='replace'?'selected':''}>Replace Entire Month Sheet</option>` : ''}
          </select>
          <button type="button" onclick="addBlankAiPreviewRow()" class="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-obsidian-800 text-xs font-bold">+ Row</button>
          <button type="button" onclick="applyAiAttendanceToPortal()" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow inline-flex items-center gap-1.5">
            <i data-lucide="check-circle-2" class="w-4 h-4"></i> Apply to Attendance Sheet
          </button>
        </div>
      </div>

      ${data.notes ? `<div class="mb-3 p-2.5 rounded-xl bg-amber-50 dark:bg-gold-400/10 border border-amber-200 dark:border-gold-400/30 text-[11px] text-amber-900 dark:text-amber-200"><strong>Note:</strong> ${escapeHtml(data.notes)}</div>` : ''}
      ${data.rawOcrText ? `<details class="mb-3 p-2.5 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-200 dark:border-slate-800 text-[11px]"><summary class="font-bold cursor-pointer text-blue-600 dark:text-blue-400">View Raw OCR Text Detected from Photo</summary><pre class="mt-2 whitespace-pre-wrap font-mono text-[10px] text-slate-600 dark:text-slate-300 max-h-36 overflow-auto">${escapeHtml(data.rawOcrText)}</pre></details>` : ''}

      <div class="flex-1 overflow-auto border border-slate-200 dark:border-slate-800 rounded-xl">
        <table class="w-full border-collapse text-left">
          <thead class="bg-slate-100 dark:bg-obsidian-950 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-20">
            <tr>
              <th class="sticky-col bg-slate-100 dark:bg-obsidian-950 px-2.5 py-2 text-[10px] font-bold uppercase border-r border-slate-200 dark:border-slate-800">Scanned Name, Rank & Match</th>
              ${dayTh}
              <th class="px-2 py-2 text-center text-[10px] font-bold uppercase">Duties</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    `;
    safeIcons();
    return;
  }

  // INVOICE REVIEW PANEL
  if (!aiExtractedInvoice) {
    box.innerHTML = `
      <div class="flex-1 flex flex-col items-center justify-center text-center p-8 text-slate-400">
        <div class="w-16 h-16 rounded-2xl bg-amber-50 dark:bg-gold-400/15 text-amber-500 flex items-center justify-center mb-4">
          <i data-lucide="receipt" class="w-8 h-8"></i>
        </div>
        <h4 class="font-display text-2xl font-bold uppercase text-slate-700 dark:text-slate-200">AI Invoice / Bill Extractor Ready</h4>
        <p class="text-xs text-slate-500 dark:text-slate-400 max-w-md mt-2 leading-relaxed">
          Select your <strong>Site</strong> and <strong>Month</strong> on the left, click a camera photo (or upload an image) of any paper/PDF invoice, and click Scan.<br/><br/>
          All bill fields (Bill No., S/S & S/G Persons, Work Days, Wages, Service Charge, GST) will be extracted so Admin can verify, edit, approve & print!
        </p>
      </div>`;
    safeIcons();
    return;
  }

  const inv = aiExtractedInvoice;
  const calc = calcInvoiceNumbers(inv);
  box.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-3 pb-3 mb-4 border-b border-slate-200 dark:border-slate-800">
      <div>
        <h4 class="font-display text-xl font-bold uppercase text-slate-900 dark:text-white leading-none">Review Extracted Invoice</h4>
        <p class="text-[11px] text-slate-500 mt-1">Verify or edit any field below, then load straight into the full Editable Invoice Builder.</p>
      </div>
      <button type="button" onclick="applyAiInvoiceToBuilder()" class="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow inline-flex items-center gap-1.5">
        <i data-lucide="file-pen-line" class="w-4 h-4"></i> Load into Editable Invoice Builder →
      </button>
    </div>

    ${inv.notes ? `<div class="mb-3 p-2.5 rounded-xl bg-amber-50 dark:bg-gold-400/10 border border-amber-200 dark:border-gold-400/30 text-[11px] text-amber-900 dark:text-amber-200"><strong>Note:</strong> ${escapeHtml(inv.notes)}</div>` : ''}
    ${inv.rawOcrText ? `<details class="mb-3 p-2.5 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-200 dark:border-slate-800 text-[11px]"><summary class="font-bold cursor-pointer text-blue-600 dark:text-blue-400">View Raw OCR Text Detected from Photo</summary><pre class="mt-2 whitespace-pre-wrap font-mono text-[10px] text-slate-600 dark:text-slate-300 max-h-36 overflow-auto">${escapeHtml(inv.rawOcrText)}</pre></details>` : ''}

    <div class="space-y-3 text-xs flex-1 overflow-y-auto pr-1">
      <div class="grid sm:grid-cols-3 gap-3">
        <div>
          <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Bill No.</label>
          <input type="text" value="${escapeHtml(inv.billNo)}" oninput="aiExtractedInvoice.billNo=this.value" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 font-mono font-bold" />
        </div>
        <div>
          <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Bill Date</label>
          <input type="text" value="${escapeHtml(inv.date)}" oninput="aiExtractedInvoice.date=this.value" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 font-mono" />
        </div>
        <div>
          <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Month Days Basis</label>
          <input type="number" min="24" max="31" value="${inv.daysInMonth}" oninput="aiExtractedInvoice.daysInMonth=Number(this.value)||30; updateAiInvoiceTotalPreview();" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 font-mono font-bold" />
        </div>
      </div>

      <div class="grid sm:grid-cols-2 gap-3">
        <div>
          <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Billed To Address</label>
          <textarea rows="2" oninput="aiExtractedInvoice.toAddress=this.value" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 text-xs">${escapeHtml(inv.toAddress)}</textarea>
        </div>
        <div>
          <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Client GSTIN (Optional)</label>
          <input type="text" value="${escapeHtml(inv.clientGstin)}" oninput="aiExtractedInvoice.clientGstin=this.value.toUpperCase()" class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 font-mono uppercase" />
        </div>
      </div>

      <div class="grid sm:grid-cols-2 gap-3">
        <div class="p-3 rounded-xl bg-purple-50/60 dark:bg-purple-500/10 border border-purple-200 dark:border-purple-500/30 space-y-2">
          <div class="font-bold text-purple-700 dark:text-purple-300 uppercase text-[11px]">S/S (Security Supervisor)</div>
          <div class="grid grid-cols-3 gap-2">
            <div><label class="text-[10px] text-slate-500">Persons</label><input type="number" value="${inv.ssPersons}" oninput="aiExtractedInvoice.ssPersons=Number(this.value)||0; updateAiInvoiceTotalPreview();" class="w-full px-2 py-1.5 rounded-lg bg-white dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 font-mono font-bold" /></div>
            <div><label class="text-[10px] text-slate-500">Work Days</label><input type="number" step="0.5" value="${inv.ssDays}" oninput="aiExtractedInvoice.ssDays=Number(this.value)||0; updateAiInvoiceTotalPreview();" class="w-full px-2 py-1.5 rounded-lg bg-white dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 font-mono font-bold" /></div>
            <div><label class="text-[10px] text-slate-500">Wage/Mo ₹</label><input type="number" value="${inv.ssWage}" oninput="aiExtractedInvoice.ssWage=Number(this.value)||0; updateAiInvoiceTotalPreview();" class="w-full px-2 py-1.5 rounded-lg bg-white dark:bg-obsidian-950 border border-amber-400 font-mono font-bold" /></div>
          </div>
        </div>
        <div class="p-3 rounded-xl bg-blue-50/60 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 space-y-2">
          <div class="font-bold text-blue-700 dark:text-blue-300 uppercase text-[11px]">S/G (Security Guard)</div>
          <div class="grid grid-cols-3 gap-2">
            <div><label class="text-[10px] text-slate-500">Persons</label><input type="number" value="${inv.sgPersons}" oninput="aiExtractedInvoice.sgPersons=Number(this.value)||0; updateAiInvoiceTotalPreview();" class="w-full px-2 py-1.5 rounded-lg bg-white dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 font-mono font-bold" /></div>
            <div><label class="text-[10px] text-slate-500">Work Days</label><input type="number" step="0.5" value="${inv.sgDays}" oninput="aiExtractedInvoice.sgDays=Number(this.value)||0; updateAiInvoiceTotalPreview();" class="w-full px-2 py-1.5 rounded-lg bg-white dark:bg-obsidian-950 border border-slate-300 dark:border-slate-700 font-mono font-bold" /></div>
            <div><label class="text-[10px] text-slate-500">Wage/Mo ₹</label><input type="number" value="${inv.sgWage}" oninput="aiExtractedInvoice.sgWage=Number(this.value)||0; updateAiInvoiceTotalPreview();" class="w-full px-2 py-1.5 rounded-lg bg-white dark:bg-obsidian-950 border border-amber-400 font-mono font-bold" /></div>
          </div>
        </div>
      </div>

      <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-obsidian-950 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-4">
          <label class="inline-flex items-center gap-1.5 font-bold cursor-pointer">
            <input type="checkbox" ${inv.gstApplied ? 'checked' : ''} onchange="aiExtractedInvoice.gstApplied=this.checked; if(this.checked && !aiExtractedInvoice.cgstOn && !aiExtractedInvoice.sgstOn && !aiExtractedInvoice.igstOn){aiExtractedInvoice.cgstOn=true; aiExtractedInvoice.sgstOn=true;} updateAiInvoiceTotalPreview();" class="accent-blue-600" />
            GST Applied
          </label>
          <div class="inline-flex items-center gap-1.5">
            <span class="text-slate-500 font-bold">Service Charge %:</span>
            <input type="number" step="0.5" value="${inv.servicePct}" oninput="aiExtractedInvoice.servicePct=Number(this.value)||0; updateAiInvoiceTotalPreview();" class="w-16 px-2 py-1 rounded-lg bg-white dark:bg-obsidian-900 border border-slate-300 dark:border-slate-700 font-mono font-bold" />
          </div>
        </div>
        <div class="text-right">
          <div class="text-[10px] uppercase text-slate-500 font-bold">Calculated Grand Total</div>
          <div id="ai-inv-grand-total" class="font-display text-2xl font-extrabold text-amber-600 dark:text-gold-400">₹${calc.grandTotal.toLocaleString('en-IN')}</div>
        </div>
      </div>
    </div>
  `;
  safeIcons();
}

function updateAiInvoiceTotalPreview() {
  if (!aiExtractedInvoice) return;
  const calc = calcInvoiceNumbers(aiExtractedInvoice);
  const el = document.getElementById('ai-inv-grand-total');
  if (el) el.textContent = '₹' + calc.grandTotal.toLocaleString('en-IN');
}

function cycleAiPreviewCell(rowIdx, day) {
  const row = aiExtractedAttendance?.rows?.[rowIdx];
  if (!row) return;
  const order = ['', 'P', '2P', 'A', 'L', 'LS'];
  const next = order[(order.indexOf(row.days[day] || '') + 1) % order.length];
  if (!next) delete row.days[day];
  else row.days[day] = next;
  const scroller = document.querySelector('#ai-review-container .overflow-auto');
  const prevLeft = scroller ? scroller.scrollLeft : 0;
  renderAiReviewPanel();
  const newScroller = document.querySelector('#ai-review-container .overflow-auto');
  if (newScroller && prevLeft > 0) newScroller.scrollLeft = prevLeft;
}

function linkAiPreviewRowToPersonnel(rowIdx, pk) {
  const row = aiExtractedAttendance?.rows?.[rowIdx];
  if (!row) return;
  row.matchedPk = pk || '';
  if (pk) {
    const master = getPersonnelByPK(pk);
    if (master) {
      row.name = master.name;
      row.rank = master.rank || row.rank;
    }
  }
  renderAiReviewPanel();
}

function removeAiPreviewRow(rowIdx) {
  if (!aiExtractedAttendance) return;
  aiExtractedAttendance.rows.splice(rowIdx, 1);
  renderAiReviewPanel();
}

function addBlankAiPreviewRow() {
  if (!aiExtractedAttendance) return;
  aiExtractedAttendance.rows.push({
    tempId: `ai-r-${Date.now()}`,
    name: 'New Guard',
    rank: 'S/G',
    matchedPk: '',
    days: {}
  });
  renderAiReviewPanel();
}

function applyAiAttendanceToPortal() {
  if (!aiExtractedAttendance || !aiExtractedAttendance.rows.length) {
    showToast('No attendance rows to apply.', 'error');
    return;
  }
  const { siteId, month, rows } = aiExtractedAttendance;
  const aiAttChk = validateAllowedCreationMonth(month, 'Attendance');
  if (!aiAttChk.ok) {
    alert(`⚠ WARNING — UPCOMING MONTH NOT ALLOWED\n\n${aiAttChk.msg}`);
    showToast(aiAttChk.msg, 'error');
    return;
  }
  const site = state.sites.find(s => s.id === siteId);
  const isSupervisor = currentUser.role === 'supervisor';
  const nowLabel = formatChangeTimestamp(new Date());

  let sheet = state.sheets.find(sh => sh.siteId === siteId && sh.month === month);
  if (!sheet) {
    sheet = {
      id: `sh-${siteId}-${month}`,
      siteId,
      month,
      supervisorVerified: false,
      supervisorVerifiedBy: null,
      adminApproved: false,
      adminApprovedBy: null,
      guards: []
    };
    state.sheets.push(sheet);
  } else if (aiAttendanceMergeMode === 'replace' && currentUser.role === 'admin') {
    sheet.guards = [];
  }

  let createdStaff = 0;
  rows.forEach(item => {
    let pk = item.matchedPk;
    let master = pk ? getPersonnelByPK(pk) : null;
    if (!master) {
      pk = mintNextPK();
      const rank = item.rank === 'S/S' ? 'S/S' : 'S/G';
      const code = generateNextStaffId(rank);
      const defSal = rank === 'S/S' ? 12000 : 9500;
      master = {
        pk, code, name: item.name || 'Guard', rank, phone: '', siteId,
        joinDate: getTodayDate().toLocaleDateString('en-CA'), leaveDate: '',
        dob: '', fatherName: '', bloodGroup: '', address: '', uan: '', esicNo: '',
        startingSalary: defSal, monthlySalary: defSal, minWages: rank === 'S/S' ? 11000 : 9000,
        priorPaidSalary: 0, priorEpfEmp: 0, priorEpfCompany: 0, priorEsicEmp: 0, priorEsicCompany: 0,
        bankAc: '', upi: '', epfEnabled: false, esicEnabled: false, status: 'Active', docs: {}
      };
      state.personnel.push(master);
      recordStaffIdCounter(code, rank);
      createdStaff++;
    }

    let attRow = sheet.guards.find(g => (g.pk || g.id) === pk);
    if (!attRow) {
      attRow = {
        id: pk, pk, code: master.code, name: master.name,
        rank: master.rank || 'S/G', phone: master.phone || '',
        status: 'Active', days: {}, cellMeta: {}
      };
      sheet.guards.push(attRow);
    }
    if (!attRow.days) attRow.days = {};
    if (!attRow.cellMeta) attRow.cellMeta = {};

    Object.entries(item.days || {}).forEach(([dayKey, code]) => {
      const d = Number(dayKey);
      if (!code) return;
      if (isSupervisor && (sheet.adminApproved || isDateLockedForSupervisor(month, d, siteId))) return;
      attRow.days[d] = code;
      attRow.cellMeta[d] = {
        by: `${currentUser.name} (AI Scan)`,
        role: currentUser.role,
        at: nowLabel,
        val: code
      };
      if (code === 'LS') attRow.status = 'Left Site';
    });
  });

  sheet.lastSavedAt = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  sheet.lastEditedBy = `${currentUser.name} (AI Scan)`;
  sheet.lastEditedRole = currentUser.role;
  sheet.lastEditedAt = nowLabel;
  sheet.lastEditedAction = `Scanned ${rows.length} staff rows from photo`;

  recordPortalChange('Attendance (AI Scan)', `Scanned ${rows.length} staff into ${formatMonthLabel(month)} (${site?.name || 'Site'})`);
  saveState();

  // Switch directly to that Site & Month so Admin can inspect or edit immediately, and discard photo!
  selectedSiteId = siteId;
  selectedMonth = month;
  activeTab = 'attendance';
  closeAiScannerModal();
  renderSidebar();
  renderMain();
  showToast(
    `Attendance applied for ${formatMonthLabel(month)} (${rows.length} staff${createdStaff > 0 ? ', ' + createdStaff + ' new registered' : ''})! Temp photo cleared.`,
    'success'
  );
}

function applyAiInvoiceToBuilder() {
  if (!aiExtractedInvoice) { showToast('No scanned invoice data to load.', 'error'); return; }
  const d = aiExtractedInvoice;
  const aiInvChk = validateAllowedCreationMonth(d.month, 'Invoice');
  if (!aiInvChk.ok) {
    alert(`⚠ WARNING — UPCOMING MONTH NOT ALLOWED\n\n${aiInvChk.msg}`);
    showToast(aiInvChk.msg, 'error');
    return;
  }
  const site = state.sites.find(s => s.id === d.siteId);
  const payload = {
    id: '',
    billNo: d.billNo || generateNextInvoiceBillNo(Boolean(d.gstApplied || site?.gstin), d.month),
    date: d.date || getTodayDate().toLocaleDateString('en-GB'),
    siteId: d.siteId,
    month: d.month,
    monthLabel: d.monthLabel || formatBillMonth(d.month),
    otherRef: '',
    daysInMonth: d.daysInMonth || daysInMonth(d.month),
    shipToAddress: site ? `${site.name}
${site.city}` : (d.toAddress || ''),
    toAddress: d.toAddress || site?.address || '',
    clientGstin: d.clientGstin || site?.gstin || '',
    buyerState: 'Bihar, Code : 10',
    description: `Providing Security Services at ${site?.name || 'Site'} (${d.monthLabel || formatBillMonth(d.month)})`,
    hsnCode: '998522',
    ssPersons: d.ssPersons,
    ssDays: d.ssDays,
    ssWage: d.ssWage,
    ssShift: d.ssShift,
    ssRemarks: d.ssRemarks,
    sgPersons: d.sgPersons,
    sgDays: d.sgDays,
    sgWage: d.sgWage,
    sgShift: d.sgShift,
    sgRemarks: d.sgRemarks,
    servicePct: d.servicePct,
    gstApplied: d.gstApplied,
    cgstOn: d.cgstOn,
    cgstRate: d.cgstRate,
    sgstOn: d.sgstOn,
    sgstRate: d.sgstRate,
    igstOn: d.igstOn,
    igstRate: d.igstRate,
    bank: { ...DEFAULT_BANK },
    approved: false
  };

  closeAiScannerModal(); // Wipes temp photo from memory immediately
  populateInvoiceEditor(payload);
  openModal('modal-invoice-editor');
  showToast('Scanned invoice loaded into Editable Builder! Verify, edit & click Save Draft / Approve.', 'success');
}

// =========================================================================
// UTILITIES
// =========================================================================
function handleSearchInput(which, el) {
  const pos = el.selectionStart || el.value.length;
  if (which === 'adv') advSearchQuery = el.value;
  else if (which === 'pay') paySearchQuery = el.value;
  else if (which === 'inq') inquirySearchQuery = el.value;
  else if (which === 'inv') invSearchQuery = el.value;
  else if (which === 'ecr') ecrSearchQuery = el.value;
  else if (which === 'esic') esicSearchQuery = el.value;
  else masterSearchQuery = el.value;
  renderMain();
  const idMap = { adv: 'adv-search-input', pay: 'pay-search-input', inq: 'inq-search-input', inv: 'inv-search-input', ecr: 'ecr-search-input', esic: 'esic-search-input', master: 'master-search-input' };
  const target = document.getElementById(idMap[which]);
  if (target) {
    target.focus();
    try { target.setSelectionRange(pos, pos); } catch (e) {}
  }
}

