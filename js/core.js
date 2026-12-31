// =========================================================================
// PHASE 2 SUPABASE HOOK & RESERVED PAYMENT QR SLOT (Ready for later upload)
// =========================================================================
const SUPABASE_CONFIG = {
  enabled: true,
  url: 'https://qecjsyubwzpsdhxlkvll.supabase.co',
  anonKey: 'sb_publishable_v01qj_YVcaVGvd6Gy-n_Ig_Exwrc_dG',
  hideDemoLoginsInCloud: true
};

// =========================================================================
// ON-DEMAND LAZY LOADER FOR HEAVY EXPORT LIBRARIES (ExcelJS & html2canvas)
// (Chart.js, QRious, Lucide & Supabase remain eagerly loaded for instant UI)
// =========================================================================
const __ncssScriptPromises = {};
function ncssLoadExternalScript(url, globalCheckFn) {
  try {
    if (typeof globalCheckFn === 'function' && globalCheckFn()) {
      return Promise.resolve(true);
    }
  } catch (_) {}
  if (__ncssScriptPromises[url]) return __ncssScriptPromises[url];
  __ncssScriptPromises[url] = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = url;
    s.async = true;
    s.onload = () => resolve(true);
    s.onerror = () => {
      delete __ncssScriptPromises[url];
      reject(new Error('Failed to load ' + url));
    };
    document.head.appendChild(s);
  });
  return __ncssScriptPromises[url];
}

async function ncssEnsureExcelJS() {
  if (typeof ExcelJS !== 'undefined') return true;
  if (typeof showToast === 'function') showToast('Loading Excel export engine...', 'info');
  try {
    await ncssLoadExternalScript(
      'https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js',
      () => typeof ExcelJS !== 'undefined'
    );
    return typeof ExcelJS !== 'undefined';
  } catch (err) {
    console.error('ExcelJS load error:', err);
    return false;
  }
}

async function ncssEnsureHtml2Canvas() {
  if (typeof html2canvas !== 'undefined') return true;
  if (typeof showToast === 'function') showToast('Loading JPG image engine...', 'info');
  try {
    await ncssLoadExternalScript(
      'https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js',
      () => typeof html2canvas !== 'undefined'
    );
    return typeof html2canvas !== 'undefined';
  } catch (err) {
    console.error('html2canvas load error:', err);
    return false;
  }
}

const DEFAULT_BANK = {
  acNo: '61244321375',
  bankName: 'SBI, PALRD. DOS',
  ifsc: 'SBIN0018103',
  pan: 'AAECN7156K',
  companyGstin: '10AAECN7156K1ZG',
  psaraNo: '04/2017(2)2005'
};
const STORAGE_KEY = 'ncss_portal_working_draft_v9';

// Date Helpers
function getTodayDate() {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}
function ymString(dateObj) {
  return `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, '0')}`;
}
function shiftMonth(ym, delta) {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return ymString(d);
}
function formatMonthLabel(ym) {
  const [y, m] = ym.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}
function formatBillMonth(ym) {
  const [y, m] = ym.split('-').map(Number);
  const mon = new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
  return `Month of ${mon}, ${y}`;
}
function daysInMonth(ym) {
  const [y, m] = ym.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}
// Past months, Current month, and +1 upcoming month are ALLOWED; anything > +1 month ahead is BLOCKED
function getMaxAllowedCreationMonth() {
  return shiftMonth(ymString(getTodayDate()), 1);
}
function validateAllowedCreationMonth(ym, docLabel = 'Attendance / Invoice') {
  const currentYM = ymString(getTodayDate());
  const maxAllowedYM = getMaxAllowedCreationMonth();
  if (!ym || !/^\d{4}-\d{2}$/.test(ym)) {
    return { ok: false, currentYM, maxAllowedYM, msg: 'Please select a valid month.' };
  }
  if (ym > maxAllowedYM) {
    const curLbl = formatMonthLabel(currentYM);
    const maxLbl = formatMonthLabel(maxAllowedYM);
    const reqLbl = formatMonthLabel(ym);
    return {
      ok: false,
      currentYM,
      maxAllowedYM,
      msg: `Aap aage ke mahine (${reqLbl}) ka ${docLabel} abhi nahi bana sakte! Current month ${curLbl} hai — pichhle kisi bhi mahine ka ya zyada se zyada 1 mahina aage (${maxLbl}) tak ka hi bana sakte hain.`
    };
  }
  return { ok: true, currentYM, maxAllowedYM, msg: '' };
}
function ordinalDay(n) {
  const v = Number(n) || 1;
  const s = ['th', 'st', 'nd', 'rd'];
  const mod = v % 100;
  return v + (s[(mod - 20) % 10] || s[mod] || s[0]);
}
function getSiteAttendanceStartDay(siteOrId) {
  const site = typeof siteOrId === 'string'
    ? (state?.sites || []).find(s => s.id === siteOrId)
    : siteOrId;
  const raw = Number(site?.attendanceStartDay);
  if (!raw || isNaN(raw) || raw < 1 || raw > 28) return 1;
  return Math.floor(raw);
}
function formatAttendanceCycleBadge(siteOrId) {
  const startDay = getSiteAttendanceStartDay(siteOrId);
  if (startDay === 1) return '1st – Month End';
  return `${ordinalDay(startDay)} – ${ordinalDay(startDay - 1)} Cycle`;
}
function getSiteAttendanceSlots(siteOrId, ym) {
  const startDay = getSiteAttendanceStartDay(siteOrId);
  const [y, m] = ym.split('-').map(Number);
  const curMonthShort = new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'short' });

  if (startDay === 1) {
    const total = daysInMonth(ym);
    const slots = [];
    for (let d = 1; d <= total; d++) {
      slots.push({
        day: d,
        year: y,
        month: m,
        monthShort: curMonthShort,
        isPrevMonth: false,
        dateObj: new Date(y, m - 1, d),
        label: `${d} ${curMonthShort}`
      });
    }
    return {
      startDay: 1,
      endDay: total,
      totalDays: total,
      isCustom: false,
      periodLabel: `1 ${curMonthShort} – ${total} ${curMonthShort} ${y}`,
      shortPeriod: `1 – ${total} ${curMonthShort}`,
      slots
    };
  }

  const prevYM = shiftMonth(ym, -1);
  const [py, pm] = prevYM.split('-').map(Number);
  const prevMonthShort = new Date(py, pm - 1, 1).toLocaleDateString('en-US', { month: 'short' });
  const prevTotal = daysInMonth(prevYM);
  const endDay = startDay - 1;
  const slots = [];

  // Previous month portion: startDay .. prevTotal (e.g., 26 Oct .. 31 Oct)
  for (let d = startDay; d <= prevTotal; d++) {
    slots.push({
      day: d,
      year: py,
      month: pm,
      monthShort: prevMonthShort,
      isPrevMonth: true,
      dateObj: new Date(py, pm - 1, d),
      label: `${d} ${prevMonthShort}`
    });
  }
  // Current month portion: 1 .. endDay (e.g., 1 Nov .. 25 Nov)
  for (let d = 1; d <= endDay; d++) {
    slots.push({
      day: d,
      year: y,
      month: m,
      monthShort: curMonthShort,
      isPrevMonth: false,
      dateObj: new Date(y, m - 1, d),
      label: `${d} ${curMonthShort}`
    });
  }

  const periodLabel = py !== y
    ? `${startDay} ${prevMonthShort} ${py} – ${endDay} ${curMonthShort} ${y}`
    : `${startDay} ${prevMonthShort} – ${endDay} ${curMonthShort} ${y}`;

  return {
    startDay,
    endDay,
    totalDays: slots.length,
    isCustom: true,
    periodLabel,
    shortPeriod: `${startDay} ${prevMonthShort} – ${endDay} ${curMonthShort}`,
    slots
  };
}
function isDateLockedForSupervisor(ym, day, siteOrId = null) {
  let cellDate;
  const startDay = siteOrId ? getSiteAttendanceStartDay(siteOrId) : 1;
  const [y, m] = ym.split('-').map(Number);
  if (startDay > 1 && Number(day) >= startDay) {
    const prevYM = shiftMonth(ym, -1);
    const [py, pm] = prevYM.split('-').map(Number);
    cellDate = new Date(py, pm - 1, Number(day));
  } else {
    cellDate = new Date(y, m - 1, Number(day));
  }
  const today = getTodayDate();
  const diffDays = Math.floor((today.getTime() - cellDate.getTime()) / (1000 * 60 * 60 * 24));
  return diffDays > 3;
}

// Indian Rupees in Words Converter (Lac / Crore system matching sample bill)
function numberToIndianWords(num) {
  num = Math.round(Number(num) || 0);
  if (num === 0) return 'Zero only/-';
  const ones = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
                'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

  function twoDigit(n) {
    if (n < 20) return ones[n];
    return tens[Math.floor(n / 10)] + (n % 10 ? ' ' + ones[n % 10] : '');
  }
  function threeDigit(n) {
    let str = '';
    if (Math.floor(n / 100) > 0) {
      str += ones[Math.floor(n / 100)] + ' hundred';
      if (n % 100 > 0) str += ' ';
    }
    if (n % 100 > 0) str += twoDigit(n % 100);
    return str;
  }

  const crore = Math.floor(num / 10000000);
  num %= 10000000;
  const lac = Math.floor(num / 100000);
  num %= 100000;
  const thousand = Math.floor(num / 1000);
  num %= 1000;
  const rest = num;

  const parts = [];
  if (crore) parts.push(twoDigit(crore) + ' crore');
  if (lac) parts.push(twoDigit(lac) + ' lac');
  if (thousand) parts.push(twoDigit(thousand) + ' thousand');
  if (rest) parts.push(threeDigit(rest));
  const joined = parts.join(' ').trim();
  return joined.charAt(0).toUpperCase() + joined.slice(1) + ' only/-';
}

// =========================================================================
// SEED DEMO DATA (Normalized Primary Key Personnel + Advances + Payment Sheets)
// =========================================================================
function buildSeedData() {
  const today = getTodayDate();
  const currYM = ymString(today);
  const prevYM = shiftMonth(currYM, -1);
  const nextYM = shiftMonth(currYM, 1);
  const todayDay = today.getDate();

  function genFullMonthDays(ym, seed) {
    const total = daysInMonth(ym);
    const days = {};
    for (let d = 1; d <= total; d++) {
      const r = (d * 7 + seed * 3) % 19;
      if (r === 0) days[d] = 'A';
      else if (r === 4) days[d] = '2P';
      else if (r === 8) days[d] = 'L';
      else days[d] = 'P';
    }
    return days;
  }
  function genCurrentMonthDays(ym, seed) {
    const days = {};
    const maxDay = Math.min(todayDay, daysInMonth(ym));
    for (let d = 1; d <= maxDay; d++) {
      const r = (d * 5 + seed * 7) % 17;
      if (r === 0) days[d] = 'A';
      else if (r === 3) days[d] = '2P';
      else days[d] = 'P';
    }
    return days;
  }

  const sites = [
    {
      id: 'site-1',
      name: 'PowerGrid Sub-Station',
      city: 'Dehri on Sone, Bihar',
      address: 'THE SITE INCHARGE\nPOWERGRID SUB-STATION\nDEHRI ON SONE, ROHTAS, BIHAR',
      gstin: '10AAACP0252G1Z9',
      ssWage: 14500,
      sgWage: 11500,
      logo: DEMO_SITE_LOGOS.powergrid,
      managerName: 'Mr. S.K. Sinha (Site Incharge)',
      managerWhatsapp: '919835112201',
      managerEmail: 'powergrid.dehri@gmail.com'
    },
    {
      id: 'site-2',
      name: 'MGCPL Sone Bridge, Barun',
      city: 'Aurangabad, Bihar',
      address: 'THE SITE INCHARGE\nMGCPL,\nSONE BRIDGE, BARUN\nAURANGABAD, BIHAR',
      gstin: '',
      ssWage: 8500,
      sgWage: 7000,
      logo: '',
      managerName: 'Mr. P.K. Mishra (Project Manager)',
      managerWhatsapp: '919835112202',
      managerEmail: 'mgcpl.barun@gmail.com'
    },
    {
      id: 'site-3',
      name: 'HDFC Bank Regional Branch',
      city: 'Patna, Bihar',
      address: 'THE BRANCH MANAGER\nHDFC BANK REGIONAL BRANCH\nBORING ROAD, PATNA, BIHAR',
      gstin: '10AAACH2702H1Z1',
      ssWage: 15000,
      sgWage: 12000,
      logo: DEMO_SITE_LOGOS.hdfc,
      managerName: 'Mr. Vivek Raj (Branch Ops)',
      managerWhatsapp: '919835112203',
      managerEmail: 'hdfc.patna.ops@gmail.com'
    },
    {
      id: 'site-4',
      name: 'Maruti Suzuki Yard & Showroom',
      city: 'Gaya, Bihar',
      address: 'THE OPERATIONS HEAD\nMARUTI SUZUKI YARD\nGAYA, BIHAR',
      gstin: '',
      ssWage: null,
      sgWage: null,
      logo: DEMO_SITE_LOGOS.maruti,
      managerName: '',
      managerWhatsapp: '',
      managerEmail: ''
    }
  ];

  // MASTER PERSONNEL REGISTRY — Internal Primary Key (hidden in UI) + Full HR, EPF/ESIC & Career Pay Metadata
  const personnel = [
    { pk: 'PK-1001', code: 'NCSS-S01', name: 'Hav. Mahendra Singh', rank: 'S/S', phone: '9835100100', siteId: 'site-1', joinDate: '2024-06-01', leaveDate: '', dob: '1984-05-12', fatherName: 'Shri Ramashray Singh', bloodGroup: 'O+', address: 'Dalmianagar, Rohtas, Bihar', uan: '101482910001', esicNo: '4210090001', startingSalary: 11000, monthlySalary: 12500, minWages: 11500, priorPaidSalary: 210000, priorEpfEmp: 25200, priorEpfCompany: 25200, priorEsicEmp: 1575, priorEsicCompany: 6825, bankAc: '30910011001', upi: 'mahendra@sbi', epfEnabled: true, esicEnabled: true, status: 'Active', docs: {} },
    { pk: 'PK-1002', code: 'NCSS-101', name: 'Rajesh Kumar Singh',  rank: 'S/G', phone: '9835100101', siteId: 'site-1', joinDate: '2025-01-10', leaveDate: '', dob: '1993-08-22', fatherName: 'Shri Brijnandan Singh', bloodGroup: 'B+', address: 'Dehri on Sone, Rohtas, Bihar', uan: '101482910002', esicNo: '4210090002', startingSalary: 9000,  monthlySalary: 10000, minWages: 9500,  priorPaidSalary: 185000, priorEpfEmp: 22200, priorEpfCompany: 22200, priorEsicEmp: 1388, priorEsicCompany: 6013, bankAc: '30910011002', upi: 'rajesh@ybl',   epfEnabled: true, esicEnabled: true, status: 'Active', docs: {} },
    { pk: 'PK-1003', code: 'NCSS-102', name: 'Manoj Kumar Yadav',   rank: 'S/G', phone: '9835100102', siteId: 'site-1', joinDate: '2025-04-01', leaveDate: '', dob: '1995-11-04', fatherName: 'Shri Shivshankar Yadav', bloodGroup: 'A+', address: 'Sasaram, Rohtas, Bihar', uan: '101482910003', esicNo: '', startingSalary: 9000,  monthlySalary: 10000, minWages: 9500,  priorPaidSalary: 152000, priorEpfEmp: 0, priorEpfCompany: 0, priorEsicEmp: 0, priorEsicCompany: 0, bankAc: '30910011003', upi: '',             epfEnabled: false, esicEnabled: false, status: 'Active', docs: {} },
    { pk: 'PK-1004', code: 'NCSS-103', name: 'Santosh Tiwari',      rank: 'S/G', phone: '9835100103', siteId: 'site-1', joinDate: '2025-08-15', leaveDate: '', dob: '1996-02-19', fatherName: 'Shri Kedar Tiwari', bloodGroup: 'AB+', address: 'Tilouthu, Rohtas, Bihar', uan: '', esicNo: '', startingSalary: 9200,  monthlySalary: 9800,  minWages: 9500,  priorPaidSalary: 112000, priorEpfEmp: 0, priorEpfCompany: 0, priorEsicEmp: 0, priorEsicCompany: 0, bankAc: '30910011004', upi: '',             epfEnabled: false, esicEnabled: false, status: 'Active', docs: {} },
    { pk: 'PK-1005', code: 'NCSS-104', name: 'Birendra Paswan',     rank: 'S/G', phone: '9835100104', siteId: 'site-1', joinDate: '2024-09-01', leaveDate: '2026-11-30', dob: '1991-07-10', fatherName: 'Shri Ramji Paswan', bloodGroup: 'O+', address: 'Dehri, Rohtas, Bihar', uan: '101482910005', esicNo: '4210090005', startingSalary: 8800,  monthlySalary: 9500,  minWages: 9500,  priorPaidSalary: 228000, priorEpfEmp: 27360, priorEpfCompany: 27360, priorEsicEmp: 1710, priorEsicCompany: 7410, bankAc: '',            upi: '',             epfEnabled: false, esicEnabled: false, status: 'Left Site', docs: {} },

    { pk: 'PK-1006', code: 'NCSS-S02', name: 'Nk. Surendra Prasad', rank: 'S/S', phone: '9835100200', siteId: 'site-2', joinDate: '2024-03-01', leaveDate: '', dob: '1986-01-25', fatherName: 'Shri Mahavir Prasad', bloodGroup: 'B+', address: 'Barun, Aurangabad, Bihar', uan: '101482910006', esicNo: '4210090006', startingSalary: 9800,  monthlySalary: 11000, minWages: 10500, priorPaidSalary: 308000, priorEpfEmp: 36960, priorEpfCompany: 36960, priorEsicEmp: 2310, priorEsicCompany: 10010, bankAc: '30910022001', upi: '',             epfEnabled: true, esicEnabled: true, status: 'Active', docs: {} },
    { pk: 'PK-1007', code: 'NCSS-201', name: 'Dinesh Prasad',       rank: 'S/G', phone: '9835100201', siteId: 'site-2', joinDate: '2025-02-01', leaveDate: '', dob: '1994-09-14', fatherName: 'Shri Raghav Prasad', bloodGroup: 'A+', address: 'Aurangabad, Bihar', uan: '', esicNo: '', startingSalary: 8500,  monthlySalary: 9000,  minWages: 8800,  priorPaidSalary: 168000, priorEpfEmp: 0, priorEpfCompany: 0, priorEsicEmp: 0, priorEsicCompany: 0, bankAc: '30910022002', upi: '',             epfEnabled: false, esicEnabled: false, status: 'Active', docs: {} },
    { pk: 'PK-1008', code: 'NCSS-202', name: 'Rakesh Sharma',       rank: 'S/G', phone: '9835100202', siteId: 'site-2', joinDate: '2025-05-01', leaveDate: '', dob: '1997-03-08', fatherName: 'Shri Ashok Sharma', bloodGroup: 'O-', address: 'Barun, Aurangabad, Bihar', uan: '', esicNo: '', startingSalary: 8500,  monthlySalary: 9000,  minWages: 8800,  priorPaidSalary: 144000, priorEpfEmp: 0, priorEpfCompany: 0, priorEsicEmp: 0, priorEsicCompany: 0, bankAc: '',            upi: 'rakesh@okaxis',epfEnabled: false, esicEnabled: false, status: 'Active', docs: {} },
    { pk: 'PK-1009', code: 'NCSS-203', name: 'Ajit Kumar Verma',    rank: 'S/G', phone: '9835100203', siteId: 'site-2', joinDate: '2025-07-01', leaveDate: '', dob: '1998-06-18', fatherName: 'Shri Suresh Verma', bloodGroup: 'B+', address: 'Nabinagar, Aurangabad, Bihar', uan: '101482910009', esicNo: '4210090009', startingSalary: 8800,  monthlySalary: 9200,  minWages: 8800,  priorPaidSalary: 132000, priorEpfEmp: 15840, priorEpfCompany: 15840, priorEsicEmp: 990, priorEsicCompany: 4290, bankAc: '',            upi: '',             epfEnabled: true, esicEnabled: true, status: 'Active', docs: {} },
    { pk: 'PK-1010', code: 'NCSS-204', name: 'Sunil Choubey',       rank: 'S/G', phone: '9835100204', siteId: 'site-2', joinDate: '2024-10-01', leaveDate: '2026-10-31', dob: '1990-12-02', fatherName: 'Shri Harish Choubey', bloodGroup: 'A+', address: 'Aurangabad, Bihar', uan: '', esicNo: '', startingSalary: 8200,  monthlySalary: 8800,  minWages: 8800,  priorPaidSalary: 204000, priorEpfEmp: 0, priorEpfCompany: 0, priorEsicEmp: 0, priorEsicCompany: 0, bankAc: '',            upi: '',             epfEnabled: false, esicEnabled: false, status: 'Left Site', docs: {} },

    { pk: 'PK-1011', code: 'NCSS-S03', name: 'Sub. Vinod Kumar',    rank: 'S/S', phone: '9835100300', siteId: 'site-3', joinDate: '2024-01-15', leaveDate: '', dob: '1982-10-11', fatherName: 'Shri Devendra Kumar', bloodGroup: 'O+', address: 'Kankarbagh, Patna, Bihar', uan: '101482910011', esicNo: '4210090011', startingSalary: 11500, monthlySalary: 13000, minWages: 11500, priorPaidSalary: 384000, priorEpfEmp: 46080, priorEpfCompany: 46080, priorEsicEmp: 2880, priorEsicCompany: 12480, bankAc: '30910033001', upi: '',             epfEnabled: true, esicEnabled: true, status: 'Active', docs: {} },
    { pk: 'PK-1012', code: 'NCSS-301', name: 'Vikas Kumar',         rank: 'S/G', phone: '9835100301', siteId: 'site-3', joinDate: '2025-03-01', leaveDate: '', dob: '1996-04-05', fatherName: 'Shri Mohan Lal', bloodGroup: 'B+', address: 'Boring Road, Patna, Bihar', uan: '101482910012', esicNo: '4210090012', startingSalary: 9500,  monthlySalary: 10500, minWages: 9800,  priorPaidSalary: 196000, priorEpfEmp: 23520, priorEpfCompany: 23520, priorEsicEmp: 1470, priorEsicCompany: 6370, bankAc: '30910033002', upi: '',             epfEnabled: true, esicEnabled: true, status: 'Active', docs: {} },
    { pk: 'PK-1013', code: 'NCSS-302', name: 'Deepak Pandey',       rank: 'S/G', phone: '9835100302', siteId: 'site-3', joinDate: '2025-09-01', leaveDate: '', dob: '1997-07-29', fatherName: 'Shri Ramesh Pandey', bloodGroup: 'AB+', address: 'Danapur, Patna, Bihar', uan: '', esicNo: '', startingSalary: 9800,  monthlySalary: 10500, minWages: 9800,  priorPaidSalary: 136000, priorEpfEmp: 0, priorEpfCompany: 0, priorEsicEmp: 0, priorEsicCompany: 0, bankAc: '',            upi: '',             epfEnabled: false, esicEnabled: false, status: 'Active', docs: {} },

    { pk: 'PK-1014', code: 'NCSS-401', name: 'Pankaj Mahto',        rank: 'S/G', phone: '9835100401', siteId: 'site-4', joinDate: '2025-06-01', leaveDate: '', dob: '1995-01-17', fatherName: 'Shri Shankar Mahto', bloodGroup: 'O+', address: 'Gaya, Bihar', uan: '', esicNo: '', startingSalary: 9000,  monthlySalary: 9500,  minWages: 9000,  priorPaidSalary: 152000, priorEpfEmp: 0, priorEpfCompany: 0, priorEsicEmp: 0, priorEsicCompany: 0, bankAc: '30910044001', upi: '',             epfEnabled: false, esicEnabled: false, status: 'Active', docs: {} },
    { pk: 'PK-1015', code: 'NCSS-402', name: 'Arvind Kumar',        rank: 'S/G', phone: '9835100402', siteId: 'site-4', joinDate: '2025-11-01', leaveDate: '', dob: '1998-09-21', fatherName: 'Shri Naresh Kumar', bloodGroup: 'B+', address: 'Bodh Gaya, Bihar', uan: '', esicNo: '', startingSalary: 9000,  monthlySalary: 9500,  minWages: 9000,  priorPaidSalary: 108000, priorEpfEmp: 0, priorEpfCompany: 0, priorEsicEmp: 0, priorEsicCompany: 0, bankAc: '',            upi: '',             epfEnabled: false, esicEnabled: false, status: 'Active', docs: {} }
  ];

  function mkAttRow(pk, daysObj, statusOverride = null) {
    const p = personnel.find(x => x.pk === pk);
    return {
      id: pk,
      pk: pk,
      code: p.code,
      name: p.name,
      rank: p.rank,
      phone: p.phone,
      status: statusOverride || p.status,
      days: daysObj
    };
  }

  const users = [
    { id: 'u-1', name: 'Mr. R.K. Singh (CMD)', email: 'admin@ncss.in', password: 'admin123', role: 'admin', accessKey: '', assignedSites: ['site-1','site-2','site-3','site-4'], active: true },
    { id: 'u-2', name: 'Hony. Capt. D.P. Yadav', email: 'sup.dehri@ncss.in', password: 'sup123', role: 'supervisor', accessKey: 'NCSS-SUP-101', assignedSites: ['site-1','site-2'], active: true },
    { id: 'u-3', name: 'Sub. Maj. R.S. Singh', email: 'sup.patna@ncss.in', password: 'sup123', role: 'supervisor', accessKey: 'NCSS-SUP-202', assignedSites: ['site-3','site-4'], active: true },
    { id: 'u-4', name: 'Rahul Kumar (Accounts)', email: 'accounts@ncss.in', password: 'acc123', role: 'accountant', accessKey: '', assignedSites: ['site-1','site-2','site-3','site-4'], active: true }
  ];

  const sheets = [
    {
      id: `sh-site-1-${prevYM}`,
      siteId: 'site-1',
      month: prevYM,
      supervisorVerified: true,
      supervisorVerifiedBy: 'Hony. Capt. D.P. Yadav',
      adminApproved: true,
      adminApprovedBy: 'Mr. R.K. Singh (CMD)',
      guards: [
        mkAttRow('PK-1001', genFullMonthDays(prevYM, 1), 'Active'),
        mkAttRow('PK-1002', genFullMonthDays(prevYM, 2), 'Active'),
        mkAttRow('PK-1003', genFullMonthDays(prevYM, 3), 'Active'),
        mkAttRow('PK-1004', genFullMonthDays(prevYM, 4), 'Active'),
        mkAttRow('PK-1005', genFullMonthDays(prevYM, 5), 'Left Site')
      ]
    },
    {
      id: `sh-site-1-${currYM}`,
      siteId: 'site-1',
      month: currYM,
      supervisorVerified: false,
      supervisorVerifiedBy: null,
      adminApproved: false,
      adminApprovedBy: null,
      guards: [
        mkAttRow('PK-1001', genCurrentMonthDays(currYM, 1), 'Active'),
        mkAttRow('PK-1002', genCurrentMonthDays(currYM, 2), 'Active'),
        mkAttRow('PK-1003', genCurrentMonthDays(currYM, 3), 'Active'),
        mkAttRow('PK-1004', genCurrentMonthDays(currYM, 4), 'Active')
      ]
    },
    {
      id: `sh-site-2-${prevYM}`,
      siteId: 'site-2',
      month: prevYM,
      supervisorVerified: true,
      supervisorVerifiedBy: 'Hony. Capt. D.P. Yadav',
      adminApproved: true,
      adminApprovedBy: 'Mr. R.K. Singh (CMD)',
      guards: [
        mkAttRow('PK-1006', genFullMonthDays(prevYM, 6), 'Active'),
        mkAttRow('PK-1007', genFullMonthDays(prevYM, 7), 'Active'),
        mkAttRow('PK-1008', genFullMonthDays(prevYM, 8), 'Active'),
        mkAttRow('PK-1009', genFullMonthDays(prevYM, 9), 'Active'),
        mkAttRow('PK-1010', genFullMonthDays(prevYM, 10), 'Left Site')
      ]
    },
    {
      id: `sh-site-3-${prevYM}`,
      siteId: 'site-3',
      month: prevYM,
      supervisorVerified: true,
      supervisorVerifiedBy: 'Sub. Maj. R.S. Singh',
      adminApproved: true,
      adminApprovedBy: 'Mr. R.K. Singh (CMD)',
      guards: [
        mkAttRow('PK-1011', genFullMonthDays(prevYM, 11), 'Active'),
        mkAttRow('PK-1012', genFullMonthDays(prevYM, 12), 'Active'),
        mkAttRow('PK-1013', genFullMonthDays(prevYM, 13), 'Active')
      ]
    },
    {
      id: `sh-site-4-${prevYM}`,
      siteId: 'site-4',
      month: prevYM,
      supervisorVerified: true,
      supervisorVerifiedBy: 'Sub. Maj. R.S. Singh',
      adminApproved: true,
      adminApprovedBy: 'Mr. R.K. Singh (CMD)',
      guards: [
        mkAttRow('PK-1014', genFullMonthDays(prevYM, 14), 'Active'),
        mkAttRow('PK-1015', genFullMonthDays(prevYM, 15), 'Active')
      ]
    }
  ];

  // MONTHLY ADVANCE PAYMENTS (Deducted in upcoming month automatically by Primary Key!)
  const advances = [
    { id: 'adv-1', pk: 'PK-1002', siteId: 'site-1', takenMonth: shiftMonth(prevYM, -1), deductMonth: prevYM, date: `${shiftMonth(prevYM,-1)}-18`, amount: 2000, mode: 'Cash', remarks: 'Festival advance (deducted in prev month)' },
    { id: 'adv-2', pk: 'PK-1003', siteId: 'site-1', takenMonth: prevYM, deductMonth: currYM, date: `${prevYM}-20`, amount: 1500, mode: 'UPI', remarks: 'Medical advance — deduct in current month' },
    { id: 'adv-3', pk: 'PK-1001', siteId: 'site-1', takenMonth: prevYM, deductMonth: currYM, date: `${prevYM}-24`, amount: 2500, mode: 'Bank Transfer', remarks: 'Home repair advance' },
    { id: 'adv-4', pk: 'PK-1007', siteId: 'site-2', takenMonth: prevYM, deductMonth: currYM, date: `${prevYM}-15`, amount: 1000, mode: 'Cash', remarks: 'Personal advance' },
    { id: 'adv-5', pk: 'PK-1002', siteId: 'site-1', takenMonth: currYM, deductMonth: nextYM, date: `${currYM}-05`, amount: 1200, mode: 'Cash', remarks: 'Deduct in upcoming next month' }
  ];

  // INITIAL MONTHLY PAYMENT SHEETS (Linked by Primary Key — Salary, Min Wages & Advance Cut!)
  const prevSh1 = sheets[0];
  const currSh1 = sheets[1];
  const paymentSheets = [
    {
      id: `pay-site-1-${prevYM}`,
      siteId: 'site-1',
      month: prevYM,
      monthDays: daysInMonth(prevYM),
      rows: prevSh1.guards.map(g => {
        const p = personnel.find(x => x.pk === g.pk);
        const r = computeGuardRow(g);
        const advDue = advances.filter(a => a.pk === g.pk && a.deductMonth === prevYM).reduce((s, a) => s + a.amount, 0);
        return {
          pk: g.pk,
          workDays: r.totalDuties,
          minWages: p.minWages,
          monthlySalary: p.monthlySalary,
          basicPay: p.basicPay ?? p.minWages ?? p.monthlySalary ?? 0,
          epfEnabled: Boolean(p.epfEnabled),
          esicEnabled: Boolean(p.esicEnabled),
          epfOverride: null,
          esicOverride: null,
          advanceCut: advDue,
          advanceManualOverride: false,
          dressDed: 0,
          insuranceDed: 100,
          regDed: 0,
          otherDed: 0,
          paidStatus: 'Paid',
          paidDate: `${currYM}-02`,
          paidMode: 'Bank Transfer'
        };
      })
    },
    {
      id: `pay-site-1-${currYM}`,
      siteId: 'site-1',
      month: currYM,
      monthDays: daysInMonth(currYM),
      rows: currSh1.guards.map(g => {
        const p = personnel.find(x => x.pk === g.pk);
        const r = computeGuardRow(g);
        const advDue = advances.filter(a => a.pk === g.pk && a.deductMonth === currYM).reduce((s, a) => s + a.amount, 0);
        return {
          pk: g.pk,
          workDays: r.totalDuties,
          minWages: p.minWages,
          monthlySalary: p.monthlySalary,
          basicPay: p.basicPay ?? p.minWages ?? p.monthlySalary ?? 0,
          epfEnabled: Boolean(p.epfEnabled),
          esicEnabled: Boolean(p.esicEnabled),
          epfOverride: null,
          esicOverride: null,
          advanceCut: advDue,
          advanceManualOverride: false,
          dressDed: 0,
          insuranceDed: 100,
          regDed: 0,
          otherDed: 0,
          paidStatus: 'Pending',
          paidDate: '',
          paidMode: 'Bank Transfer'
        };
      })
    }
  ];

  // Sample invoices (1 GST + 1 Non-GST)
  const sh1 = sheets[0];
  const sh1Break = computeRankBreakdown(sh1);
  const inv1Calc = calcInvoiceNumbers({
    daysInMonth: daysInMonth(prevYM),
    ssDays: sh1Break.ssDays, ssWage: 14500,
    sgDays: sh1Break.sgDays, sgWage: 11500,
    servicePct: 0, gstApplied: true,
    cgstOn: true, cgstRate: 9,
    sgstOn: true, sgstRate: 9,
    igstOn: false, igstRate: 18
  });

  const sh4 = sheets[4];
  const sh4Break = computeRankBreakdown(sh4);
  const inv2Calc = calcInvoiceNumbers({
    daysInMonth: daysInMonth(prevYM),
    ssDays: sh4Break.ssDays, ssWage: 0,
    sgDays: sh4Break.sgDays, sgWage: 9500,
    servicePct: 0, gstApplied: false,
    cgstOn: false, cgstRate: 9,
    sgstOn: false, sgstRate: 9,
    igstOn: false, igstRate: 18
  });

  const invoices = [
    {
      id: 'inv-101',
      billNo: `DOS/NCSS/00011/${String(today.getFullYear()).slice(-2)}`,
      date: today.toLocaleDateString('en-GB'),
      siteId: 'site-1',
      month: prevYM,
      monthLabel: formatBillMonth(prevYM),
      daysInMonth: daysInMonth(prevYM),
      toAddress: sites[0].address,
      clientGstin: sites[0].gstin,
      ssPersons: sh1Break.ssPersons,
      ssDays: sh1Break.ssDays,
      ssWage: 14500,
      ssShift: '12 Hrs Shift',
      ssRemarks: '',
      sgPersons: sh1Break.sgPersons,
      sgDays: sh1Break.sgDays,
      sgWage: 11500,
      sgShift: '12 Hrs Shift',
      sgRemarks: '',
      servicePct: 0,
      gstApplied: true,
      cgstOn: true, cgstRate: 9,
      sgstOn: true, sgstRate: 9,
      igstOn: false, igstRate: 18,
      bank: { ...DEFAULT_BANK },
      totals: inv1Calc,
      approved: true,
      approvedBy: 'Mr. R.K. Singh (CMD)'
    },
    {
      id: 'inv-102',
      billNo: `DOS/NCSS/00012/${String(today.getFullYear()).slice(-2)}`,
      date: today.toLocaleDateString('en-GB'),
      siteId: 'site-4',
      month: prevYM,
      monthLabel: formatBillMonth(prevYM),
      daysInMonth: daysInMonth(prevYM),
      toAddress: sites[3].address,
      clientGstin: '',
      ssPersons: sh4Break.ssPersons,
      ssDays: sh4Break.ssDays,
      ssWage: 0,
      ssShift: '12 Hrs Shift',
      ssRemarks: '',
      sgPersons: sh4Break.sgPersons,
      sgDays: sh4Break.sgDays,
      sgWage: 9500,
      sgShift: '12 Hrs Shift',
      sgRemarks: '',
      servicePct: 0,
      gstApplied: false,
      cgstOn: false, cgstRate: 9,
      sgstOn: false, sgstRate: 9,
      igstOn: false, igstRate: 18,
      bank: { ...DEFAULT_BANK },
      totals: inv2Calc,
      approved: false,
      approvedBy: null
    }
  ];

  const requestLetters = [
    {
      id: 'req-101',
      refNo: `DOS/NCSS-AS/REQ/1047/${String(today.getFullYear()).slice(-2)}`,
      format: 'onepage',
      onePagePreset: 'deployment',
      date: today.toLocaleDateString('en-GB'),
      recipientDesignation: 'The General Manager / Site Incharge',
      companyName: 'NTPC Limited (Nabinagar Super Thermal Power Project)',
      companyAddress: 'Nabinagar, District Aurangabad, Bihar - 824303',
      subject: 'Request for Deployment of Trained Security Personnel & Manpower Services',
      services: ['Unarmed Security Guards (S/G)', 'Security Supervisors (S/S)', '24x7 Gate & Material Control'],
      introPara: 'With due respect, we wish to introduce Navjawan Commando Security Services Pvt. Ltd. (OPC), a professionally managed, PSARA-licensed (BIH/10/7(2)2005) and ISO 45001:2018 certified security agency incorporated in 2014 under the leadership of Ex-Indian Army personnel.',
      bodyPara: 'We specialize in providing disciplined, background-verified, and well-trained Security Guards, Security Supervisors, Gunmen, and Access Control teams for industrial plants, power substations, infrastructure projects, banks, and corporate campuses across Bihar and Jharkhand. We maintain 100% statutory compliance including EPF, ESIC, GST, and Minimum Wages norms.',
      showRates: true,
      ssCount: 2, ssRate: 14500, sgCount: 12, sgRate: 11500, shiftNote: '12 Hours Rotational Shift',
      closingPara: 'We kindly request you to grant us an opportunity to meet your good self and submit our detailed technical & commercial proposal for providing security services at your esteemed organization.',
      signatoryTitle: 'Authorised Signatory / Managing Director'
    }
  ];
  const sentUpdates = [];
  const counters = {
    staffSG: 402,
    staffSS: 3,
    invoiceSeq: 12,
    appointmentSeq: 9,
    experienceSeq: 0,
    requestSeq: 1047
  };
  return { sites, personnel, users, sheets, advances, paymentSheets, invoices, sitePayments: [], requestLetters, sentUpdates, counters, payrollConfig: { epfRate: 12, employerEpfRate: 12, esicRate: 0.75, employerEsicRate: 3.25 }, nextPkSeq: 1016 };
}

// =========================================================================
// STATE & CORE CALCULATORS (PRIMARY KEY REFERENTIAL INTEGRITY)
// =========================================================================
let state = null;
let currentUser = null;
let activeTab = 'attendance';
let selectedSiteId = null;
let selectedMonth = null;
const SESSION_STORAGE_KEY = 'ncss_portal_session_v1';
let summaryMonthFilter = 'ALL';
let summaryBillFilter = 'ALL';
let summaryRangeMode = 'all'; // 'all' | 'month' | 'year' | 'fy' | 'custom'
let summaryPeriodMode = 'monthly'; // 'monthly' | 'yearly' | 'fy' | 'custom'
let summarySelectedYear = String(getTodayDate().getFullYear());
let summarySelectedFY = String(getTodayDate().getFullYear());
let summaryFromMonth = `${getTodayDate().getFullYear()}-04`;
let summaryToMonth = `${getTodayDate().getFullYear() + 1}-03`;
let summaryProfitMonth = ymString(getTodayDate());
let activeSummaryExportCategory = 'all';
let pendingUnlockTarget = null;
let pendingAdvanceEditId = null;
let lastAddedAdvanceId = null;
// Separate Payment Sheet & Advance Payment state
let paySelectedSite = 'ALL';
let paySelectedMonth = ymString(getTodayDate());
let paySearchQuery = '';
let payShowSiteSummary = true;
let advSelectedMonth = ymString(getTodayDate());
let advViewMode = 'person';
let advFilterSite = 'ALL';
let advSearchQuery = '';
let advOnlyTaken = false;
let advDownloadMonth = ymString(getTodayDate());
let advDownloadAllMonths = false;
let masterSearchQuery = '';
// Invoices & Bills Site-Wise + Month-Wise Search State
let invFilterSite = 'ALL';
let invFilterMonth = 'ALL';
let invFilterStatus = 'ALL';
let invSearchQuery = '';
let invSearchActive = false;
let activeCharts = {};
// Unsaved changes trackers & clean rollback snapshots (for Save / Don't Save / Undo)
let attendanceDirtyMap = {}; // sheetId -> editCount
let advanceDirtyCount = 0;
let paymentDirtyCount = 0;
let ecrDirtyCount = 0;
let ecrSelectedMonth = ymString(getTodayDate());
let ecrSearchQuery = '';
let ecrFilterSource = 'ALL';
let esicDirtyCount = 0;
let esicSelectedMonth = ymString(getTodayDate());
let esicSearchQuery = '';
let esicFilterSource = 'ALL';
let rosterDirtyCount = 0;
let lastSavedSnapshots = { sheets: null, paymentSheets: null, payrollConfig: null, advances: null, ecrSheets: null, ecrOfficeStaff: null, esicSheets: null, esicOfficeStaff: null, shiftRosters: null };
let pendingUnsavedAction = null;
// Request Letter & Send Updates UI State
let activeReqLetterDraft = null;
let sendUpdSiteId = 'site-1';
let sendUpdMonth = ymString(getTodayDate());
let sendUpdChecks = { attendance: true, invoice: true, payment: true };
let sendUpdCustomMessage = '';
let sendUpdCustomSubject = '';
let sendUpdLastKey = '';

let sbClient = null;
let sbRealtimeChannel = null;
let sbCloudReady = false;
let sbIsPushing = false;
let lastCloudHashes = {};
let lastLocalPushAt = {};
let sbPushDebounceTimer = null;
let sbRealtimeRenderTimer = null;
let __ncssLastRenderedTab = null;

// Deterministic key-sorted JSON serializer so PostgreSQL JSONB key-reordering NEVER triggers false realtime reloads!
function canonicalJsonString(val) {
  if (val === null || typeof val !== 'object') return JSON.stringify(val);
  if (Array.isArray(val)) return '[' + val.map(canonicalJsonString).join(',') + ']';
  const keys = Object.keys(val).sort();
  let out = '{';
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    if (val[k] === undefined) continue;
    if (out.length > 1) out += ',';
    out += JSON.stringify(k) + ':' + canonicalJsonString(val[k]);
  }
  return out + '}';
}
const CLOUD_COLLECTION_KEYS = [
  'sites', 'personnel', 'users', 'sheets', 'advances',
  'paymentSheets', 'invoices', 'sitePayments', 'requestLetters', 'sentUpdates',
  'ecrSheets', 'ecrOfficeStaff', 'esicSheets', 'esicOfficeStaff', 'settings'
];

const DEFAULT_OPERATIONAL_REGION = 'Dehri Command';
let hqRegionFilter = 'ALL'; // Main Admin/Accountant active workspace: 'ALL' (Main HQ) OR a specific Branch Name

const BRANCH_MODULE_CATALOG = [
  { id: 'dashboard',     label: 'Command Dashboard',    sub: 'Branch ledger, KPIs & charts',                defaultOn: true },
  { id: 'attendance',    label: 'Attendance',           sub: 'Create, view, mark & branch verify (No Lock)', defaultOn: true },
  { id: 'invoices',      label: 'Invoices & Bills',     sub: 'Create & edit branch drafts (Admin Locks)',    defaultOn: true },
  { id: 'payment',       label: 'Payment Sheet',        sub: 'Branch guards salary & pay slips (No Lock)',   defaultOn: true },
  { id: 'site_payments', label: 'Money on Invoice',     sub: 'Client payments received, dues & branch P&L',  defaultOn: true },
  { id: 'advance',       label: 'Advance Payment',      sub: 'Record & track branch guard advances',         defaultOn: true },
  { id: 'guards',        label: 'Guard Directory',      sub: 'Add / edit guards in this branch',             defaultOn: true },
  { id: 'roster',        label: 'Shift Roster',         sub: 'Manage shifts on roster-enabled branch sites', defaultOn: false }
];

const DEFAULT_BRANCH_MODULES = BRANCH_MODULE_CATALOG.filter(m => m.defaultOn).map(m => m.id);
const DEFAULT_BRANCH_INCHARGE_PERMS = BRANCH_MODULE_CATALOG.filter(m => m.defaultOn).map(m => m.id);
const HQ_ONLY_MODULES = new Set(['sites', 'users', 'ecr', 'esic', 'summary', 'inquiries', 'audit', 'request_letter', 'send_updates', 'pnl', 'inventory']);

state = loadState();
function captureCleanSnapshots(scope = 'all') {
  if (!state) return;
  if ((scope === 'all' || scope === 'attendance') && !Object.values(attendanceDirtyMap).some(c => c > 0)) {
    lastSavedSnapshots.sheets = JSON.stringify(state.sheets || []);
  }
  if ((scope === 'all' || scope === 'payment') && paymentDirtyCount === 0) {
    lastSavedSnapshots.paymentSheets = JSON.stringify(state.paymentSheets || []);
    lastSavedSnapshots.payrollConfig = JSON.stringify(state.payrollConfig || { epfRate: 12, employerEpfRate: 12, esicRate: 0.75, employerEsicRate: 3.25 });
  }
  if ((scope === 'all' || scope === 'advance') && advanceDirtyCount === 0) {
    lastSavedSnapshots.advances = JSON.stringify(state.advances || []);
  }
  if ((scope === 'all' || scope === 'ecr') && ecrDirtyCount === 0) {
    lastSavedSnapshots.ecrSheets = JSON.stringify(state.ecrSheets || []);
    lastSavedSnapshots.ecrOfficeStaff = JSON.stringify(state.ecrOfficeStaff || []);
  }
  if ((scope === 'all' || scope === 'esic') && esicDirtyCount === 0) {
    lastSavedSnapshots.esicSheets = JSON.stringify(state.esicSheets || []);
    lastSavedSnapshots.esicOfficeStaff = JSON.stringify(state.esicOfficeStaff || []);
  }
  if ((scope === 'all' || scope === 'roster') && rosterDirtyCount === 0) {
    lastSavedSnapshots.shiftRosters = JSON.stringify(state.shiftRosters || {});
  }
}
function ensureDirtySnapshot(moduleKey) {
  if (!state) return;
  if (moduleKey === 'attendance' && !Object.values(attendanceDirtyMap).some(c => c > 0)) {
    lastSavedSnapshots.sheets = JSON.stringify(state.sheets || []);
  } else if (moduleKey === 'payment' && paymentDirtyCount === 0) {
    lastSavedSnapshots.paymentSheets = JSON.stringify(state.paymentSheets || []);
    lastSavedSnapshots.payrollConfig = JSON.stringify(state.payrollConfig || { epfRate: 12, employerEpfRate: 12, esicRate: 0.75, employerEsicRate: 3.25 });
  } else if (moduleKey === 'advance' && advanceDirtyCount === 0) {
    lastSavedSnapshots.advances = JSON.stringify(state.advances || []);
  } else if (moduleKey === 'ecr' && ecrDirtyCount === 0) {
    lastSavedSnapshots.ecrSheets = JSON.stringify(state.ecrSheets || []);
    lastSavedSnapshots.ecrOfficeStaff = JSON.stringify(state.ecrOfficeStaff || []);
  } else if (moduleKey === 'esic' && esicDirtyCount === 0) {
    lastSavedSnapshots.esicSheets = JSON.stringify(state.esicSheets || []);
    lastSavedSnapshots.esicOfficeStaff = JSON.stringify(state.esicOfficeStaff || []);
  } else if (moduleKey === 'roster' && rosterDirtyCount === 0) {
    lastSavedSnapshots.shiftRosters = JSON.stringify(state.shiftRosters || {});
  }
}
captureCleanSnapshots('all');

let liveInquiries = [];
let inquiryFilterStatus = 'ALL';
let inquirySearchQuery = '';

function ensureStateCollections(obj) {
  if (!Array.isArray(obj.sitePayments)) obj.sitePayments = [];
  if (!Array.isArray(obj.requestLetters)) obj.requestLetters = [];
  if (!Array.isArray(obj.sentUpdates)) obj.sentUpdates = [];
  if (!Array.isArray(obj.changeLog)) obj.changeLog = [];
  if (!Array.isArray(obj.companyExpenses)) obj.companyExpenses = [];
  if (!Array.isArray(obj.ecrSheets)) obj.ecrSheets = [];
  if (!Array.isArray(obj.ecrOfficeStaff)) obj.ecrOfficeStaff = [];
  if (!Array.isArray(obj.esicSheets)) obj.esicSheets = [];
  if (!Array.isArray(obj.esicOfficeStaff)) obj.esicOfficeStaff = [];
  if (!obj.shiftRosters || typeof obj.shiftRosters !== 'object') obj.shiftRosters = {};
  if (!Array.isArray(obj.uniformInventory)) obj.uniformInventory = [];
  if (!obj.complianceMeta || typeof obj.complianceMeta !== 'object') obj.complianceMeta = { psaraExpiry: '2027-06-30', contractExpiries: {} };
  if (!obj.complianceMeta.contractExpiries || typeof obj.complianceMeta.contractExpiries !== 'object') obj.complianceMeta.contractExpiries = {};
  if (!obj.counters) obj.counters = { staffSG: 402, staffSS: 3, invoiceSeq: 12, appointmentSeq: 9, experienceSeq: 0, requestSeq: 1047 };
  if (!Array.isArray(obj.branches)) obj.branches = [];
  syncBranchesRegistry(obj);
  return obj;
}

function formatChangeTimestamp(dateObj = new Date()) {
  return dateObj.toLocaleString('en-IN', {
    day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: true
  });
}

function recordPortalChange(moduleName, actionText) {
  ensureStateCollections(state);
  const entry = {
    by: currentUser ? currentUser.name : 'System',
    role: currentUser ? currentUser.role : 'system',
    module: moduleName,
    action: actionText,
    at: formatChangeTimestamp(new Date()),
    iso: new Date().toISOString()
  };
  state.changeLog.unshift(entry);
  if (state.changeLog.length > 200) state.changeLog = state.changeLog.slice(0, 200);
  renderLatestChangeHeaderPill();
}

function renderLatestChangeHeaderPill() {
  const textEl = document.getElementById('latest-change-pill-text');
  const listEl = document.getElementById('latest-change-list');
  if (!textEl || !listEl) return;
  const logs = (state && Array.isArray(state.changeLog)) ? state.changeLog : [];
  if (!logs.length) {
    textEl.textContent = 'No recent edits';
    listEl.innerHTML = '<div class="text-slate-400 text-[11px] py-2 text-center">No edits recorded yet. Changes by Admin, Supervisor, or Accountant will appear here.</div>';
    return;
  }
  const top = logs[0];
  const shortBy = (top.by || 'Staff').split(' ').slice(0, 2).join(' ');
  textEl.textContent = `Last: ${shortBy}`;
  const roleColors = {
    admin: 'bg-amber-100 text-amber-800 dark:bg-gold-400/20 dark:text-gold-400',
    supervisor: 'bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-300',
    accountant: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
  };
  listEl.innerHTML = logs.slice(0, 8).map((c, idx) => `
    <div class="p-2 rounded-xl ${idx === 0 ? 'bg-amber-50/90 dark:bg-gold-400/10 border border-amber-200 dark:border-gold-400/30' : 'bg-slate-50 dark:bg-obsidian-950 border border-slate-100 dark:border-slate-800'}">
      <div class="flex items-center justify-between gap-1.5">
        <span class="font-bold text-[11px] text-slate-900 dark:text-white truncate">${escapeHtml(c.by)}</span>
        <span class="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase shrink-0 ${roleColors[c.role] || 'bg-slate-200 text-slate-700'}">${escapeHtml(c.role)}</span>
      </div>
      <div class="text-[11px] text-slate-700 dark:text-slate-300 mt-0.5 leading-snug">${escapeHtml(c.action)}</div>
      <div class="flex items-center justify-between text-[9.5px] text-slate-400 mt-1 font-mono">
        <span>${escapeHtml(c.module)}</span>
        <span>${escapeHtml(c.at)}</span>
      </div>
    </div>
  `).join('');
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\x22/g, '&quot;')
    .replace(/\x27/g, '&#39;');
}

function showHoverTip(ev, htmlContent) {
  const tip = document.getElementById('ncss-hover-tip');
  if (!tip || !htmlContent) return;
  tip.innerHTML = htmlContent;
  tip.classList.remove('hidden');
  positionHoverTip(ev);
}
function positionHoverTip(ev) {
  const tip = document.getElementById('ncss-hover-tip');
  if (!tip || tip.classList.contains('hidden')) return;
  const pad = 14;
  let x = ev.clientX + pad;
  let y = ev.clientY + pad;
  const rect = tip.getBoundingClientRect();
  if (x + rect.width > window.innerWidth - 10) x = Math.max(10, ev.clientX - rect.width - pad);
  if (y + rect.height > window.innerHeight - 10) y = Math.max(10, ev.clientY - rect.height - pad);
  tip.style.left = x + 'px';
  tip.style.top = y + 'px';
}
function hideHoverTip() {
  const tip = document.getElementById('ncss-hover-tip');
  if (tip) tip.classList.add('hidden');
}

function buildEmptyLiveState() {
  return {
    sites: [], personnel: [], users: [], sheets: [], advances: [],
    paymentSheets: [], invoices: [], sitePayments: [], requestLetters: [], sentUpdates: [],
    ecrSheets: [], ecrOfficeStaff: [],
    esicSheets: [], esicOfficeStaff: [],
    payrollConfig: { epfRate: 12, employerEpfRate: 12, esicRate: 0.75, employerEsicRate: 3.25 },
    counters: { staffSG: 402, staffSS: 3, invoiceSeq: 12, appointmentSeq: 9, experienceSeq: 0, requestSeq: 1047 },
    nextPkSeq: 1016
  };
}

function loadState() {
  if (SUPABASE_CONFIG.enabled) {
    return ensureStateCollections(buildEmptyLiveState());
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.personnel) && Array.isArray(parsed.advances) && Array.isArray(parsed.paymentSheets)) {
        return ensureStateCollections(parsed);
      }
    }
  } catch (e) {}
  const seed = buildSeedData();
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(seed)); } catch (e) {}
  return seed;
}

// =========================================================================
// SEQUENTIAL AUTO-GENERATION ENGINE (References Highest Previous Number!)
// =========================================================================
function generateNextStaffId(rank = 'S/G') {
  ensureStateCollections(state);
  if (rank === 'S/S') {
    let maxNum = Number(state.counters.staffSS) || 0;
    (state.personnel || []).forEach(p => {
      const m = String(p.code || '').match(/NCSS-S(\d+)/i);
      if (m) maxNum = Math.max(maxNum, parseInt(m[1], 10));
    });
    const next = maxNum + 1;
    return `NCSS-S${String(next).padStart(2, '0')}`;
  } else {
    let maxNum = Number(state.counters.staffSG) || 100;
    (state.personnel || []).forEach(p => {
      const m = String(p.code || '').match(/NCSS-(\d+)$/i);
      if (m) maxNum = Math.max(maxNum, parseInt(m[1], 10));
    });
    const next = maxNum + 1;
    return `NCSS-${String(next).padStart(3, '0')}`;
  }
}

function recordStaffIdCounter(code, rank) {
  ensureStateCollections(state);
  if (rank === 'S/S') {
    const m = String(code || '').match(/NCSS-S(\d+)/i);
    if (m) state.counters.staffSS = Math.max(Number(state.counters.staffSS) || 0, parseInt(m[1], 10));
  } else {
    const m = String(code || '').match(/NCSS-(\d+)$/i);
    if (m) state.counters.staffSG = Math.max(Number(state.counters.staffSG) || 0, parseInt(m[1], 10));
  }
}

let invBillNoManuallyEdited = false;

function parseInvoiceBillNumber(billNo) {
  const b = String(billNo || '').trim();
  if (!b) return null;
  // Pattern 1: PREFIX/NUMBER/YEAR_OR_FY (e.g., DOS/NCSS/00458/26 or NCSS/GST/458/26-27)
  let m = b.match(/^(.+?\/)(\d+)(\/\d{2,4}(?:-\d{2,4})?)$/);
  if (m) {
    return {
      prefix: m[1],
      seq: parseInt(m[2], 10),
      padLen: m[2].length,
      suffix: m[3],
      isTwoDigitYearSuffix: /^\/\d{2}$/.test(m[3])
    };
  }
  // Pattern 2: Trailing number or pure number (e.g., 458, INV-458, NCSS/26-27/458)
  m = b.match(/^(.*?)(\d+)$/);
  if (m) {
    return {
      prefix: m[1],
      seq: parseInt(m[2], 10),
      padLen: m[2].length,
      suffix: '',
      isTwoDigitYearSuffix: false
    };
  }
  // Pattern 3: Any numeric token inside billNo
  const allNums = [...b.matchAll(/\d+/g)];
  if (allNums.length) {
    const last = allNums[allNums.length - 1];
    return {
      prefix: b.slice(0, last.index),
      seq: parseInt(last[0], 10),
      padLen: last[0].length,
      suffix: b.slice(last.index + last[0].length),
      isTwoDigitYearSuffix: false
    };
  }
  return null;
}

function getLastInvoiceReferenceByType(isGst = true, excludeId = '') {
  const wantGst = Boolean(isGst);
  const matching = (state.invoices || []).filter(inv => Boolean(inv.gstApplied) === wantGst && (!excludeId || inv.id !== excludeId));
  let best = null;
  matching.forEach((inv, idx) => {
    const parsed = parseInvoiceBillNumber(inv.billNo);
    if (!parsed) return;
    if (!best ||
        parsed.seq > best.parsed.seq ||
        (parsed.seq === best.parsed.seq && String(inv.month || '') > String(best.inv.month || '')) ||
        (parsed.seq === best.parsed.seq && String(inv.month || '') === String(best.inv.month || '') && idx > best.idx)) {
      best = { inv, parsed, idx };
    }
  });
  return best;
}

function generateNextInvoiceBillNo(isGst = true, targetMonth = '', excludeId = '') {
  ensureStateCollections(state);
  const targetYear = (targetMonth && /^\d{4}-\d{2}$/.test(targetMonth))
    ? targetMonth.slice(2, 4)
    : String(getTodayDate().getFullYear()).slice(-2);

  // Reference the highest sequence number from old invoices of the same type (GST vs Non-GST)
  const ref = getLastInvoiceReferenceByType(isGst, excludeId);
  if (ref && ref.parsed) {
    const nextSeq = ref.parsed.seq + 1;
    const padded = String(nextSeq).padStart(ref.parsed.padLen, '0');
    const suffix = ref.parsed.isTwoDigitYearSuffix ? `/${targetYear}` : ref.parsed.suffix;
    return `${ref.parsed.prefix}${padded}${suffix}`;
  }

  // Fallback when no invoice of this type exists yet
  const fallbackCounter = isGst
    ? (Number(state.counters.gstInvoiceSeq) || Number(state.counters.invoiceSeq) || 0)
    : (Number(state.counters.nonGstInvoiceSeq) || 0);
  const next = fallbackCounter + 1;
  return `DOS/NCSS/${String(next).padStart(5, '0')}/${targetYear}`;
}

function recordInvoiceSeqCounter(billNo, isGst = true) {
  ensureStateCollections(state);
  const parsed = parseInvoiceBillNumber(billNo);
  if (!parsed) return;
  state.counters.invoiceSeq = Math.max(Number(state.counters.invoiceSeq) || 0, parsed.seq);
  if (isGst) {
    state.counters.gstInvoiceSeq = Math.max(Number(state.counters.gstInvoiceSeq) || 0, parsed.seq);
  } else {
    state.counters.nonGstInvoiceSeq = Math.max(Number(state.counters.nonGstInvoiceSeq) || 0, parsed.seq);
  }
}

function getPreviousSiteInvoice(siteId, targetMonth = '', excludeId = '') {
  if (!siteId) return null;
  const siteInvs = (state.invoices || []).filter(i => i.siteId === siteId && (!excludeId || i.id !== excludeId));
  if (!siteInvs.length) return null;
  // Prefer the most recent month strictly before targetMonth (e.g., Nov when creating Dec)
  const older = targetMonth ? siteInvs.filter(i => (i.month || '') < targetMonth) : siteInvs;
  const pool = older.length ? older : siteInvs;
  return pool.slice().sort((a, b) => {
    const mCmp = (b.month || '').localeCompare(a.month || '');
    if (mCmp !== 0) return mCmp;
    return String(b.id || '').localeCompare(String(a.id || ''));
  })[0];
}

function getSiteAttendanceBreakdownForMonth(siteId, month) {
  if (!siteId || !month) return { found: false, sheet: null, ssPersons: 0, ssDays: 0, sgPersons: 0, sgDays: 0 };
  const sheet = (state.sheets || []).find(s => s.siteId === siteId && s.month === month) || null;
  if (!sheet) return { found: false, sheet: null, ssPersons: 0, ssDays: 0, sgPersons: 0, sgDays: 0 };
  const brk = computeRankBreakdown(sheet);
  return { found: true, sheet, ...brk };
}

function generateNextDocRefNo(docType, siteCode = 'SITE') {
  ensureStateCollections(state);
  const cleanSite = (siteCode || 'SITE').replace(/[^A-Za-z]/g, '').slice(0, 4).toUpperCase() || 'SITE';
  const yr = String(getTodayDate().getFullYear()).slice(-2);

  if (docType === 'request') {
    let maxSeq = Number(state.counters.requestSeq) || 0;
    (state.requestLetters || []).forEach(rl => {
      const m = String(rl.refNo || '').match(/\/(\d+)\/\d{2,4}$/) || String(rl.refNo || '').match(/(\d+)$/);
      if (m) maxSeq = Math.max(maxSeq, parseInt(m[1], 10));
    });
    return `DOS/NCSS-AS/REQ/${String(maxSeq + 1)}/${yr}`;
  }

  const key = docType === 'experience' ? 'experienceSeq' : 'appointmentSeq';
  const tag = docType === 'experience' ? 'EXP' : 'AP';
  let maxSeq = Number(state.counters[key]) || 0;
  (state.personnel || []).forEach(p => {
    const ref = p.docs?.[docType]?.refNo;
    if (ref) {
      const m = String(ref).match(/(\d+)$/);
      if (m) maxSeq = Math.max(maxSeq, parseInt(m[1], 10));
    }
  });
  return `NCSS/${tag}/${cleanSite}/${String(maxSeq + 1).padStart(3, '0')}`;
}

function recordDocRefCounter(docType, refNo) {
  ensureStateCollections(state);
  const m = (docType === 'request' ? String(refNo || '').match(/\/(\d+)\/\d{2,4}$/) : null) || String(refNo || '').match(/(\d+)$/);
  if (!m) return;
  const n = parseInt(m[1], 10);
  const key = docType === 'request' ? 'requestSeq' : (docType === 'experience' ? 'experienceSeq' : 'appointmentSeq');
  state.counters[key] = Math.max(Number(state.counters[key]) || 0, n);
}

function onGuardRankChanged() {
  // Only auto-refresh Staff ID when creating a brand new guard (not editing existing)
  if (document.getElementById('guard-edit-pk').value) return;
  const rk = document.getElementById('guard-rank').value;
  document.getElementById('guard-code').value = generateNextStaffId(rk);
}

// =========================================================================
// SUPABASE LIVE CLOUD SYNC ENGINE (PER-COLLECTION DIFF + REALTIME)
// =========================================================================
// (Supabase state vars declared at top of state block above loadState)

function isSupabaseConfigured() {
  return Boolean(
    SUPABASE_CONFIG.enabled &&
    SUPABASE_CONFIG.url &&
    SUPABASE_CONFIG.anonKey &&
    !SUPABASE_CONFIG.url.includes('YOUR_SUPABASE') &&
    !SUPABASE_CONFIG.anonKey.includes('YOUR_SUPABASE') &&
    typeof window.supabase !== 'undefined' &&
    typeof window.supabase.createClient === 'function'
  );
}

function updateCloudStatusBadge(mode, text, detailMsg = '') {
  const detailEl = document.getElementById('login-cloud-detail');
  if (detailEl) {
    if (mode === 'error' && detailMsg) {
      detailEl.innerHTML = `<div class="font-bold mb-1">Connection Detail:</div><div class="font-mono">${detailMsg}</div><button type="button" onclick="initSupabaseCloud()" class="mt-2 px-2.5 py-1 rounded-lg bg-crimson-600 text-white font-bold text-[10px]">Retry Connection</button>`;
      detailEl.classList.remove('hidden');
    } else {
      detailEl.classList.add('hidden');
      detailEl.innerHTML = '';
    }
  }
  const colors = {
    local:   { dot: 'bg-amber-400',   cls: 'bg-amber-50 dark:bg-gold-400/10 text-amber-800 dark:text-gold-400 border-amber-300 dark:border-gold-400/30' },
    syncing: { dot: 'bg-blue-500 animate-pulse', cls: 'bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-500/40' },
    online:  { dot: 'bg-emerald-500', cls: 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-500/40' },
    error:   { dot: 'bg-crimson-500', cls: 'bg-red-50 dark:bg-crimson-600/20 text-crimson-700 dark:text-red-300 border-red-300 dark:border-crimson-600/40' }
  }[mode] || { dot: 'bg-slate-400', cls: 'bg-slate-100 dark:bg-obsidian-800 text-slate-500 border-slate-200 dark:border-slate-700' };

  const shimmerBar = document.getElementById('ncss-sync-shimmer-bar');
  if (shimmerBar) shimmerBar.classList.toggle('hidden', mode !== 'syncing');
  const inner = `<span class="w-2 h-2 rounded-full shrink-0 ${colors.dot}"></span><span>${text}</span>`;
  const topPill = document.getElementById('cloud-sync-pill');
  if (topPill) {
    topPill.className = `px-2.5 xl:px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition cursor-pointer ${colors.cls}`;
    topPill.innerHTML = inner;
  }
  const loginPill = document.getElementById('login-cloud-status');
  if (loginPill) {
    loginPill.className = `mt-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold border ${colors.cls}`;
    loginPill.innerHTML = inner;
  }
}

function extractCollectionPayload(stateObj, key) {
  if (key === 'settings') {
    return {
      payrollConfig: stateObj.payrollConfig || { epfRate: 12, employerEpfRate: 12, esicRate: 0.75, employerEsicRate: 3.25 },
      counters: stateObj.counters || { staffSG: 402, staffSS: 3, invoiceSeq: 12, appointmentSeq: 9, experienceSeq: 0, requestSeq: 1047 },
      nextPkSeq: stateObj.nextPkSeq || 1016,
      lastPaymentSavedAt: stateObj.lastPaymentSavedAt || '',
      lastAdvanceSavedAt: stateObj.lastAdvanceSavedAt || '',
      changeLog: Array.isArray(stateObj.changeLog) ? stateObj.changeLog.slice(0, 200) : [],
      aiApiKey: stateObj.aiApiKey || '',
      companyExpenses: Array.isArray(stateObj.companyExpenses) ? stateObj.companyExpenses : [],
      reqPortfolioSites: Array.isArray(stateObj.reqPortfolioSites) ? stateObj.reqPortfolioSites : null,
      shiftRosters: (stateObj.shiftRosters && typeof stateObj.shiftRosters === 'object') ? stateObj.shiftRosters : {},
      uniformInventory: Array.isArray(stateObj.uniformInventory) ? stateObj.uniformInventory : [],
      complianceMeta: stateObj.complianceMeta || { psaraExpiry: '2027-06-30', contractExpiries: {} },
      branches: Array.isArray(stateObj.branches) ? stateObj.branches : []
    };
  }
  return Array.isArray(stateObj[key]) ? stateObj[key] : [];
}

function applyCollectionPayload(stateObj, key, payload) {
  if (key === 'settings' && payload && typeof payload === 'object') {
    if (payload.payrollConfig) stateObj.payrollConfig = payload.payrollConfig;
    if (payload.counters) stateObj.counters = payload.counters;
    if (payload.nextPkSeq) stateObj.nextPkSeq = payload.nextPkSeq;
    if (payload.lastPaymentSavedAt) stateObj.lastPaymentSavedAt = payload.lastPaymentSavedAt;
    if (payload.lastAdvanceSavedAt) stateObj.lastAdvanceSavedAt = payload.lastAdvanceSavedAt;
    if (Array.isArray(payload.changeLog)) stateObj.changeLog = payload.changeLog;
    if (typeof payload.aiApiKey === 'string') stateObj.aiApiKey = payload.aiApiKey;
    if (Array.isArray(payload.companyExpenses)) stateObj.companyExpenses = payload.companyExpenses;
    if (Array.isArray(payload.reqPortfolioSites)) stateObj.reqPortfolioSites = payload.reqPortfolioSites;
    if (payload.shiftRosters && typeof payload.shiftRosters === 'object') stateObj.shiftRosters = payload.shiftRosters;
    if (Array.isArray(payload.uniformInventory)) stateObj.uniformInventory = payload.uniformInventory;
    if (payload.complianceMeta && typeof payload.complianceMeta === 'object') stateObj.complianceMeta = payload.complianceMeta;
    if (Array.isArray(payload.branches)) stateObj.branches = payload.branches;
  } else if (Array.isArray(payload)) {
    stateObj[key] = payload;
  }
}

function snapshotCurrentHashes() {
  CLOUD_COLLECTION_KEYS.forEach(k => {
    lastCloudHashes[k] = canonicalJsonString(extractCollectionPayload(state, k));
  });
}

async function initSupabaseCloud() {
  if (!SUPABASE_CONFIG.enabled) {
    document.getElementById('quick-demo-login-box')?.classList.remove('hidden');
    document.getElementById('sidebar-reset-demo-btn')?.classList.remove('hidden');
    updateCloudStatusBadge('local', 'Local Browser Storage (Demo Mode)');
    return false;
  }
  if (!isSupabaseConfigured()) {
    updateCloudStatusBadge('error', 'Cloud SDK / Config Error');
    return false;
  }

  if (SUPABASE_CONFIG.hideDemoLoginsInCloud) {
    document.getElementById('quick-demo-login-box')?.classList.add('hidden');
    document.getElementById('sidebar-reset-demo-btn')?.classList.add('hidden');
  }

  try {
    updateCloudStatusBadge('syncing', 'Connecting to Cloud...');
    sbClient = window.supabase.createClient(SUPABASE_CONFIG.url, SUPABASE_CONFIG.anonKey);
    const ok = await pullFromSupabase(true);
    if (ok) {
      subscribeSupabaseRealtime();
      sbCloudReady = true;
      updateCloudStatusBadge('online', 'Supabase Cloud Live');
      return true;
    }
  } catch (err) {
    console.error('Supabase init error:', err);
    updateCloudStatusBadge('error', 'Cloud Connection Error', `${err?.code ? '[' + err.code + '] ' : ''}${err?.message || String(err)}`);
  }
  return false;
}

async function pullFromSupabase(silent = false) {
  if (!sbClient) return false;
  try {
    if (!silent) updateCloudStatusBadge('syncing', 'Syncing Cloud...');
    const { data, error } = await sbClient
      .from('ncss_portal_collections')
      .select('collection_key, payload');
    if (error) throw error;

    if (data && data.length > 0) {
      const fresh = {
        sites: [], personnel: [], users: [], sheets: [], advances: [],
        paymentSheets: [], invoices: [], sitePayments: [], requestLetters: [], sentUpdates: [],
        ecrSheets: [], ecrOfficeStaff: [],
        esicSheets: [], esicOfficeStaff: [],
        payrollConfig: { epfRate: 12, employerEpfRate: 12, esicRate: 0.75, employerEsicRate: 3.25 },
        counters: { staffSG: 402, staffSS: 3, invoiceSeq: 12, appointmentSeq: 9, experienceSeq: 0, requestSeq: 1047 },
        nextPkSeq: 1016
      };
      data.forEach(row => {
        if (CLOUD_COLLECTION_KEYS.includes(row.collection_key)) {
          applyCollectionPayload(fresh, row.collection_key, row.payload);
        }
      });
      if (fresh.users.length === 0) {
        updateCloudStatusBadge('error', 'Database Empty — Run SQL Setup', 'Connected to qecjsyubwzpsdhxlkvll, but no users found in ncss_portal_collections. Run supabase-setup.sql in Supabase SQL Editor.');
        return false;
      }
      // Only overwrite local state if cloud has at least 1 user configured
      if (fresh.users.length > 0) {
        state = ensureStateCollections(fresh);
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
        snapshotCurrentHashes();
        captureCleanSnapshots('all');
        if (currentUser) {
          // Refresh currentUser permissions in case Admin edited assignedSites or deactivated them
          const refreshedUser = state.users.find(u => u.id === currentUser.id);
          if (refreshedUser) {
            if (!refreshedUser.active) {
              logout(true);
              showToast('Your account was deactivated by Admin.', 'error');
              return true;
            }
            currentUser = refreshedUser;
          }
          if (!hasUnsavedWorkOnCurrentTab()) renderMain();
        }
      }
    } else {
      updateCloudStatusBadge('error', 'Tables Empty — Run SQL Setup', 'Connected to qecjsyubwzpsdhxlkvll, but ncss_portal_collections returned 0 rows. Run supabase-setup.sql in Supabase SQL Editor.');
      return false;
    }
    await pullInquiriesFromSupabase(true);
    renderLatestChangeHeaderPill();
    updateCloudStatusBadge('online', 'Supabase Cloud Live');
    if (!silent) showToast('Latest data & website inquiries synced from Supabase Cloud!', 'success');
    return true;
  } catch (err) {
    console.error('Supabase pull error:', err);
    updateCloudStatusBadge('error', 'Cloud Sync Error', `${err?.code ? '[' + err.code + '] ' : ''}${err?.message || String(err)}`);
    if (!silent) showToast('Could not reach Supabase Cloud. Check URL/Key & internet.', 'error');
    return false;
  }
}

async function pushDirtyCollectionsToSupabase() {
  if (!sbClient || !sbCloudReady) return;
  const actor = currentUser ? `${currentUser.name} (${currentUser.role})` : 'System';
  const dirtyRows = [];

  CLOUD_COLLECTION_KEYS.forEach(key => {
    const payload = extractCollectionPayload(state, key);
    const serialized = canonicalJsonString(payload);
    if (serialized !== lastCloudHashes[key]) {
      dirtyRows.push({
        key,
        serialized,
        row: {
          collection_key: key,
          payload,
          updated_by: actor,
          updated_at: new Date().toISOString()
        }
      });
    }
  });

  if (!dirtyRows.length) return;
  const pushStamp = Date.now();
  dirtyRows.forEach(d => { lastLocalPushAt[d.key] = pushStamp; });

  try {
    sbIsPushing = true;
    updateCloudStatusBadge('syncing', 'Saving to Cloud...');
    const { error } = await sbClient
      .from('ncss_portal_collections')
      .upsert(dirtyRows.map(d => d.row), { onConflict: 'collection_key' });
    if (error) throw error;

    const doneStamp = Date.now();
    dirtyRows.forEach(d => {
      lastCloudHashes[d.key] = d.serialized;
      lastLocalPushAt[d.key] = doneStamp;
    });

    // Log lightweight audit entry (non-blocking)
    try {
      await sbClient.from('ncss_audit_log').insert({
        collection_key: dirtyRows.map(d => d.key).join(', '),
        actor,
        summary: `Updated ${dirtyRows.length} collection(s)`
      });
    } catch (auditErr) { console.warn('Audit log skipped:', auditErr); }

    updateCloudStatusBadge('online', 'Saved to Cloud ✓');
  } catch (err) {
    console.error('Supabase push error:', err);
    updateCloudStatusBadge('error', 'Cloud Save Failed');
    showToast('Saved locally, but Cloud Sync failed. Check internet connection.', 'error');
  } finally {
    setTimeout(() => { sbIsPushing = false; }, 1200);
  }
}

function scheduleDebouncedRealtimeRender(toastMsg = '') {
  if (sbRealtimeRenderTimer) clearTimeout(sbRealtimeRenderTimer);
  sbRealtimeRenderTimer = setTimeout(() => {
    sbRealtimeRenderTimer = null;
    if (!currentUser) return;
    renderLatestChangeHeaderPill();
    // Never yank focus away if user is currently typing inside an input/textarea/select!
    const ae = document.activeElement;
    const isTyping = ae && ['INPUT', 'TEXTAREA', 'SELECT'].includes(ae.tagName) && !ae.disabled && !ae.readOnly;
    if (!hasUnsavedWorkOnCurrentTab() && !isTyping) {
      renderSidebar();
      renderMain({ refreshChrome: true });
      if (toastMsg) showToast(toastMsg, 'info');
    }
  }, 240);
}

function subscribeSupabaseRealtime() {
  if (!sbClient || sbRealtimeChannel) return;
  try {
    sbRealtimeChannel = sbClient
      .channel('ncss-live-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'ncss_portal_collections' }, (payload) => {
        if (sbIsPushing) return;
        const rec = payload.new;
        if (!rec || !CLOUD_COLLECTION_KEYS.includes(rec.collection_key)) return;
        const key = rec.collection_key;

        // Ignore our own recent push echoes (Postgres JSONB broadcasts can arrive 500ms-2500ms later!)
        const incomingCanon = canonicalJsonString(rec.payload);
        if (incomingCanon === lastCloudHashes[key]) return;
        const myActor = currentUser ? `${currentUser.name} (${currentUser.role})` : '';
        if (lastLocalPushAt[key] && (Date.now() - lastLocalPushAt[key]) < 3500 && (!myActor || rec.updated_by === myActor)) {
          lastCloudHashes[key] = incomingCanon;
          return;
        }

        applyCollectionPayload(state, key, rec.payload);
        lastCloudHashes[key] = incomingCanon;
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}

        if (currentUser) {
          if (key === 'users') {
            const updatedMe = state.users.find(u => u.id === currentUser.id);
            if (updatedMe && !updatedMe.active) {
              logout(true);
              showToast('Account deactivated by Admin.', 'error');
              return;
            }
            if (updatedMe) currentUser = updatedMe;
          }
          if (hasUnsavedWorkOnCurrentTab()) {
            renderLatestChangeHeaderPill();
            showToast(`Cloud update received (${key}). Save your edits to sync.`, 'info');
          } else {
            const msg = (activeTab === 'roster' && (key === 'settings' || key === 'sites' || key === 'sheets'))
              ? `Shift Roster synced live (${rec.updated_by || 'Team'})!`
              : '';
            scheduleDebouncedRealtimeRender(msg);
          }
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'ncss_inquiries' }, async (payload) => {
        await pullInquiriesFromSupabase(true);
        if (currentUser && (currentUser.role === 'admin' || currentUser.role === 'accountant')) {
          renderSidebar();
          if (payload.eventType === 'INSERT' && payload.new) {
            showToast(`New Website Inquiry from ${payload.new.name || 'Visitor'}!`, 'info');
          }
          if (activeTab === 'inquiries' || activeTab === 'attendance' || activeTab === 'summary') {
            if (!hasUnsavedWorkOnCurrentTab()) scheduleDebouncedRealtimeRender();
          }
        }
      })
      .subscribe();
  } catch (err) {
    console.warn('Realtime subscription warning:', err);
  }
}

async function pullInquiriesFromSupabase(silent = true) {
  if (!sbClient) return;
  try {
    const { data, error } = await sbClient
      .from('ncss_inquiries')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) {
      // Table might not be created yet until user runs supabase-update.sql
      if (!silent) console.warn('ncss_inquiries query warning:', error.message);
      return;
    }
    liveInquiries = Array.isArray(data) ? data : [];
    if (currentUser) renderSidebar();
  } catch (err) {
    if (!silent) console.warn('Inquiries fetch skipped:', err);
  }
}

async function manualCloudRefresh() {
  if (!isSupabaseConfigured()) {
    showToast('Running in Local Browser Mode. Add your Supabase URL & Anon Key in portal.html to enable live cloud sync.', 'info');
    return;
  }
  if (!sbClient) {
    await initSupabaseCloud();
    return;
  }
  await pullFromSupabase(false);
}

function refreshCurrentPage() {
  const doRefresh = async () => {
    const icons = document.querySelectorAll('.ncss-refresh-spin-icon');
    icons.forEach(ic => ic.classList.add('animate-spin'));
    try {
      if (isSupabaseConfigured()) {
        if (!sbClient) await initSupabaseCloud();
        else await pullFromSupabase(true);
      } else {
        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.sites)) {
              state = ensureStateCollections(parsed);
            }
          }
        } catch (e) {}
      }
      renderLatestChangeHeaderPill();
      if (currentUser) {
        renderSidebar();
        renderMain();
      }
      showToast('Page refreshed with latest data!', 'success');
    } catch (err) {
      console.error('Page refresh error:', err);
      showToast('Refresh failed. Please check internet connection.', 'error');
    } finally {
      setTimeout(() => {
        document.querySelectorAll('.ncss-refresh-spin-icon').forEach(ic => ic.classList.remove('animate-spin'));
      }, 350);
    }
  };

  if (currentUser && hasUnsavedWorkOnCurrentTab()) {
    guardUnsavedChanges('refresh this page', () => { doRefresh(); });
  } else {
    doRefresh();
  }
}

function exportPortalJsonBackup() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  if (ncssDownloadBlobOnce(blob, `NCSS_Portal_Backup_${getTodayDate().toLocaleDateString('en-CA')}.json`)) {
    showToast('Full portal database backup (JSON) downloaded!', 'success');
  }
}

function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
  captureCleanSnapshots('all');
  if (sbClient && sbCloudReady) {
    if (sbPushDebounceTimer) clearTimeout(sbPushDebounceTimer);
    sbPushDebounceTimer = setTimeout(() => {
      sbPushDebounceTimer = null;
      pushDirtyCollectionsToSupabase();
    }, 140);
  }
}

function resetDemoData() {
  if (!confirm('Reset all demo sites, personnel PKs, attendance, advances, payments, and invoices to default?')) return;
  state = buildSeedData();
  saveState();
  selectedSiteId = null;
  selectedMonth = null;
  paySelectedSite = 'site-1';
  paySelectedMonth = ymString(getTodayDate());
  attendanceDirtyMap = {};
  advanceDirtyCount = 0;
  paymentDirtyCount = 0;
  ecrDirtyCount = 0;
  esicDirtyCount = 0;
  rosterDirtyCount = 0;
  activeReqLetterDraft = null;
  renderMain();
  showToast('Demo data reset successfully.', 'info');
}

// Mint immutable Primary Key for any new Guard / Supervisor
function mintNextPK() {
  if (!state.nextPkSeq) {
    const maxNum = (state.personnel || []).reduce((mx, p) => {
      const m = String(p.pk || '').match(/(\d+)$/);
      return Math.max(mx, m ? Number(m[1]) : 1000);
    }, 1000);
    state.nextPkSeq = maxNum + 1;
  }
  const pk = `PK-${state.nextPkSeq}`;
  state.nextPkSeq += 1;
  return pk;
}

// Master Personnel lookup by Primary Key (balances every ledger!)
function getPersonnelByPK(pk) {
  if (!state || !Array.isArray(state.personnel)) return null;
  return state.personnel.find(p => p.pk === pk) || null;
}

// Resolve an attendance row against Master Personnel via PK
function resolveGuard(row) {
  const pk = row.pk || row.id;
  const master = getPersonnelByPK(pk);
  if (master) {
    return {
      ...row,
      pk: master.pk,
      id: master.pk,
      code: master.code,
      name: master.name,
      rank: master.rank || 'S/G',
      phone: master.phone || '',
      monthlySalary: master.monthlySalary || 0,
      minWages: master.minWages || 0,
      status: row.status || master.status
    };
  }
  return { ...row, pk, rank: row.rank || 'S/G' };
}

function getPayrollRates() {
  if (!state || !state.payrollConfig) return { epfRate: 12, employerEpfRate: 12, esicRate: 0.75, employerEsicRate: 3.25 };
  return {
    epfRate: Number(state.payrollConfig.epfRate ?? 12),
    employerEpfRate: Number(state.payrollConfig.employerEpfRate ?? 12),
    esicRate: Number(state.payrollConfig.esicRate ?? 0.75),
    employerEsicRate: Number(state.payrollConfig.employerEsicRate ?? 3.25)
  };
}

function formatDisplayDate(isoDate) {
  if (!isoDate) return '—';
  const parts = String(isoDate).split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}-${parts[1]}-${parts[0]}`;
}

function computeTenureLabel(joinDate, leaveDate = '') {
  if (!joinDate) return 'Not set';
  const start = new Date(joinDate + 'T00:00:00');
  const end = leaveDate ? new Date(leaveDate + 'T00:00:00') : getTodayDate();
  if (isNaN(start.getTime()) || end < start) return '—';
  let months = (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth());
  if (end.getDate() < start.getDate()) months = Math.max(0, months - 1);
  const yrs = Math.floor(months / 12);
  const rem = months % 12;
  if (yrs > 0 && rem > 0) return `${yrs} yr ${rem} mo`;
  if (yrs > 0) return `${yrs} yr`;
  return `${Math.max(1, rem)} mo`;
}

function hasCustomSiteSalaries(row) {
  if (!row || !row.siteSalaries || typeof row.siteSalaries !== 'object') return false;
  if (!Array.isArray(row.siteBreakdown) || row.siteBreakdown.length < 2) return false;
  const baseSal = Number(row.monthlySalary) || 0;
  return row.siteBreakdown.some(b => {
    const v = row.siteSalaries[b.siteId];
    return v !== undefined && v !== null && v !== '' && Number(v) !== baseSal;
  });
}

function computePaymentRowAmounts(row, monthDays) {
  const dim = Math.max(1, Number(monthDays) || 30);
  const baseSal = Math.max(0, Number(row.monthlySalary) || 0);
  const workDaysNum = Number(row.workDays) || 0;

  let earned = Math.round((workDaysNum / dim) * baseSal);
  let effectiveMonthlySalary = baseSal;
  let isSiteWiseRate = false;
  let siteEarnings = [];

  if (Array.isArray(row.siteBreakdown) && row.siteBreakdown.length > 1) {
    const customActive = hasCustomSiteSalaries(row);
    let bdDaysSum = 0;
    let weightedSalSum = 0;
    let bdEarnedSum = 0;
    siteEarnings = row.siteBreakdown.map(b => {
      const d = Math.max(0, Number(b.days) || 0);
      const rawSal = row.siteSalaries ? row.siteSalaries[b.siteId] : undefined;
      const sal = (rawSal !== undefined && rawSal !== null && rawSal !== '') ? Math.max(0, Number(rawSal) || 0) : baseSal;
      const sEarned = Math.round((d / dim) * sal);
      bdDaysSum += d;
      weightedSalSum += d * sal;
      bdEarnedSum += sEarned;
      return {
        siteId: b.siteId,
        siteName: (state?.sites || []).find(s => s.id === b.siteId)?.name || b.siteName || 'Site',
        days: d,
        salary: sal,
        earned: sEarned
      };
    });

    if (customActive) {
      isSiteWiseRate = true;
      const deltaDays = workDaysNum - bdDaysSum;
      const deltaEarned = deltaDays !== 0 ? Math.round((deltaDays / dim) * baseSal) : 0;
      earned = Math.max(0, bdEarnedSum + deltaEarned);
      effectiveMonthlySalary = bdDaysSum > 0 ? Math.round(weightedSalSum / bdDaysSum) : baseSal;
    }
  }

  const masterP = getPersonnelByPK(row.pk);
  const basicPay = (row.basicPay !== undefined && row.basicPay !== null && row.basicPay !== '')
    ? Math.max(0, Number(row.basicPay) || 0)
    : Math.max(0, Number(masterP?.basicPay ?? row.minWages ?? row.monthlySalary) || 0);
  const rates = getPayrollRates();
  const epfOn = Boolean(row.epfEnabled);
  const esicOn = Boolean(row.esicEnabled);
  // EPF is referenced from Basic Pay (or Locked ECR), while ESIC is strictly on Earned Money of that month (rounded up per ESIC rule)
  const epfAmt = epfOn
    ? (row.epfOverride !== null && row.epfOverride !== undefined && row.epfOverride !== '' ? Number(row.epfOverride) : Math.round(basicPay * rates.epfRate / 100))
    : 0;
  const employerEpfAmt = epfOn ? Math.round(basicPay * rates.employerEpfRate / 100) : 0;
  const esicAmt = esicOn
    ? (row.esicOverride !== null && row.esicOverride !== undefined && row.esicOverride !== '' ? Number(row.esicOverride) : Math.ceil(Number(((earned * rates.esicRate) / 100).toFixed(6))))
    : 0;
  const employerEsicAmt = esicOn ? Math.ceil(Number(((earned * rates.employerEsicRate) / 100).toFixed(6))) : 0;
  const advanceCut = Math.max(0, Number(row.advanceCut) || 0);
  const dressDed = Math.max(0, Number(row.dressDed) || 0);
  const insuranceDed = (row.insuranceDed !== undefined && row.insuranceDed !== null && row.insuranceDed !== '')
    ? Math.max(0, Number(row.insuranceDed) || 0)
    : 100; // Fixed ₹100/month default, editable guard-wise
  const regDed = Math.max(0, Number(row.regDed) || 0);
  const otherDed = Math.max(0, Number(row.otherDed) || 0);
  const extraChargesTotal = dressDed + insuranceDed + regDed + otherDed;
  const netPayable = earned - epfAmt - esicAmt - advanceCut - extraChargesTotal;
  const companyTotalOutflow = earned + employerEpfAmt + employerEsicAmt;
  return {
    dim, earned, effectiveMonthlySalary, isSiteWiseRate, siteEarnings,
    basicPay, epfOn, esicOn, epfAmt, employerEpfAmt, esicAmt, employerEsicAmt,
    advanceCut, dressDed, insuranceDed, regDed, otherDed, extraChargesTotal,
    netPayable, companyTotalOutflow
  };
}

// Chronological Month-by-Month Guard Advance Reconciliation Engine
// Guarantees an OLD month's Payment Sheet (e.g. Oct/Nov backfill with direct Adv Cut)
// can NEVER clear or wipe out a FUTURE month's advance (e.g. Dec advance with deductMonth = 2026-12).
function computeGuardAdvanceTimeline(pk) {
  const advs = (state.advances || []).filter(a => a.pk === pk);
  const advByMonth = {};
  let totalAdvanceTaken = 0;
  advs.forEach(a => {
    const amt = Math.max(0, Number(a.amount) || 0);
    totalAdvanceTaken += amt;
    const dm = a.deductMonth || a.takenMonth || '';
    if (dm) advByMonth[dm] = (advByMonth[dm] || 0) + amt;
  });

  const paidCutByMonth = {};
  const unpaidCutByMonth = {};
  (state.paymentSheets || []).forEach(ps => {
    const m = ps.month || '';
    if (!m) return;
    (ps.rows || []).forEach(r => {
      if (r.pk !== pk) return;
      const cut = Math.max(0, Number(r.advanceCut) || 0);
      if (r.paidStatus === 'Paid') paidCutByMonth[m] = (paidCutByMonth[m] || 0) + cut;
      else unpaidCutByMonth[m] = (unpaidCutByMonth[m] || 0) + cut;
    });
  });

  const allMonths = Array.from(new Set([
    ...Object.keys(advByMonth),
    ...Object.keys(paidCutByMonth),
    ...Object.keys(unpaidCutByMonth)
  ])).sort((a, b) => a.localeCompare(b));

  let runningDue = 0;
  let totalLedgerCleared = 0;
  let totalDirectHistoricalCuts = 0;
  let unpaidScheduledCut = 0;
  const byMonth = {};

  allMonths.forEach(m => {
    const advAdded = advByMonth[m] || 0;
    const paidCut = paidCutByMonth[m] || 0;
    const unpaidCut = unpaidCutByMonth[m] || 0;
    const carryIn = runningDue;
    const totalDue = carryIn + advAdded;

    // A month's Paid cut can ONLY clear advances scheduled on or before that month (carryIn + advAdded).
    // Any extra direct cut entered on an older Payment Sheet stays in that older month and NEVER eats future advances!
    const clearedInMonth = Math.min(totalDue, paidCut);
    const directCutInMonth = Math.max(0, paidCut - clearedInMonth);
    const dueAfterMonth = Math.max(0, totalDue - clearedInMonth);
    const scheduledInMonth = Math.min(dueAfterMonth, unpaidCut);

    totalLedgerCleared += clearedInMonth;
    totalDirectHistoricalCuts += directCutInMonth;
    unpaidScheduledCut += scheduledInMonth;

    byMonth[m] = {
      month: m,
      carryIn,
      advAdded,
      totalDue,
      paidCut,
      clearedInMonth,
      directCutInMonth,
      dueAfterMonth,
      unpaidCut,
      scheduledInMonth
    };
    runningDue = dueAfterMonth;
  });

  return {
    months: allMonths,
    byMonth,
    totalAdvanceTaken,
    totalLedgerCleared,
    totalDirectHistoricalCuts,
    unpaidScheduledCut,
    finalPendingDue: runningDue
  };
}

function getAdvanceEntryClearStatus(pk, deductMonth) {
  if (!pk || !deductMonth) return { status: 'Pending', remaining: 0, cleared: 0 };
  const tl = computeGuardAdvanceTimeline(pk);
  const info = tl.byMonth[deductMonth];
  if (!info || info.totalDue <= 0) return { status: 'Pending', remaining: 0, cleared: 0 };
  if (info.dueAfterMonth <= 0 && info.clearedInMonth > 0) {
    return { status: 'Cleared', remaining: 0, cleared: info.clearedInMonth };
  }
  if (info.clearedInMonth > 0 && info.dueAfterMonth > 0) {
    return { status: 'Partial', remaining: info.dueAfterMonth, cleared: info.clearedInMonth };
  }
  return { status: 'Pending', remaining: info.dueAfterMonth, cleared: 0 };
}

// Cross-Ledger Balance Calculator (Salary + Employee & Company EPF/ESIC + Career Payout Since Joining)
function getGuardLedgerBalance(pk) {
  const p = getPersonnelByPK(pk) || {};
  const advs = (state.advances || []).filter(a => a.pk === pk);
  const timeline = computeGuardAdvanceTimeline(pk);
  const totalAdvanceTaken = timeline.totalAdvanceTaken;
  const totalAdvanceCut = timeline.totalLedgerCleared;
  const scheduledAdvanceCut = timeline.unpaidScheduledCut;
  const directHistoricalAdvanceCut = timeline.totalDirectHistoricalCuts;

  let totalNetPaid = 0;
  let totalEarned = 0;
  let sheetEpfEmp = 0;
  let sheetEpfCompany = 0;
  let sheetEsicEmp = 0;
  let sheetEsicCompany = 0;
  const paymentHistory = [];

  (state.paymentSheets || []).forEach(ps => {
    const row = (ps.rows || []).find(r => r.pk === pk);
    if (!row) return;
    const dim = Math.max(1, Number(ps.monthDays) || daysInMonth(ps.month));
    const calc = computePaymentRowAmounts(row, dim);
    if (row.paidStatus === 'Paid') {
      totalNetPaid += calc.netPayable;
    }
    totalEarned += calc.earned;
    sheetEpfEmp += calc.epfAmt;
    sheetEpfCompany += calc.employerEpfAmt;
    sheetEsicEmp += calc.esicAmt;
    sheetEsicCompany += calc.employerEsicAmt;
    paymentHistory.push({
      month: ps.month,
      siteId: ps.siteId,
      workDays: row.workDays,
      monthDays: dim,
      minWages: row.minWages,
      monthlySalary: row.monthlySalary,
      basicPay: calc.basicPay,
      earned: calc.earned,
      epfAmt: calc.epfAmt,
      employerEpfAmt: calc.employerEpfAmt,
      esicAmt: calc.esicAmt,
      employerEsicAmt: calc.employerEsicAmt,
      advanceCut: calc.advanceCut,
      dressDed: calc.dressDed,
      insuranceDed: calc.insuranceDed,
      regDed: calc.regDed,
      otherDed: calc.otherDed,
      extraChargesTotal: calc.extraChargesTotal,
      netPayable: calc.netPayable,
      companyTotalOutflow: calc.companyTotalOutflow,
      paidStatus: row.paidStatus,
      paidDate: row.paidDate || ''
    });
  });

  const attendanceHistory = [];
  (state.sheets || []).forEach(sh => {
    const g = (sh.guards || []).find(x => (x.pk || x.id) === pk);
    if (!g) return;
    const r = computeGuardRow(g);
    attendanceHistory.push({ month: sh.month, siteId: sh.siteId, ...r, status: g.status });
  });

  const priorPaidSalary = Number(p.priorPaidSalary) || 0;
  const totalEpfEmp = (Number(p.priorEpfEmp) || 0) + sheetEpfEmp;
  const totalEpfCompany = (Number(p.priorEpfCompany) || 0) + sheetEpfCompany;
  const totalEsicEmp = (Number(p.priorEsicEmp) || 0) + sheetEsicEmp;
  const totalEsicCompany = (Number(p.priorEsicCompany) || 0) + sheetEsicCompany;

  const careerGrossSalary = priorPaidSalary + totalEarned;
  const careerCompanyStatutory = totalEpfCompany + totalEsicCompany;
  const careerCompanyTotalPaid = careerGrossSalary + careerCompanyStatutory;

  return {
    totalAdvanceTaken,
    totalAdvanceCut,
    scheduledAdvanceCut,
    directHistoricalAdvanceCut,
    pendingAdvanceBalance: timeline.finalPendingDue,
    advanceTimeline: timeline,
    totalEarned,
    totalNetPaid,
    priorPaidSalary,
    careerGrossSalary,
    totalEpfEmp,
    totalEpfCompany,
    totalEpfCombined: totalEpfEmp + totalEpfCompany,
    totalEsicEmp,
    totalEsicCompany,
    totalEsicCombined: totalEsicEmp + totalEsicCompany,
    careerCompanyStatutory,
    careerCompanyTotalPaid,
    advances: advs.slice().sort((a, b) => (b.deductMonth || '').localeCompare(a.deductMonth || '')),
    paymentHistory: paymentHistory.sort((a, b) => b.month.localeCompare(a.month)),
    attendanceHistory: attendanceHistory.sort((a, b) => b.month.localeCompare(a.month))
  };
}

// Check if a guard's salary for a specific month is ALREADY marked Paid (Cash/Cheque/Bank/Already Paid)
function isGuardSalaryPaidForMonth(pk, month) {
  if (!pk || !month) return false;
  const matchingRows = [];
  (state.paymentSheets || []).forEach(ps => {
    if (ps.month !== month) return;
    const row = (ps.rows || []).find(r => r.pk === pk);
    if (row) matchingRows.push(row);
  });
  return matchingRows.length > 0 && matchingRows.every(r => r.paidStatus === 'Paid');
}

function hasGuardSalaryOrAttendanceForMonth(pk, month) {
  if (!pk || !month) return false;
  const inPay = (state.paymentSheets || []).some(ps => ps.month === month && (ps.rows || []).some(r => r.pk === pk));
  if (inPay) return true;
  return (state.sheets || []).some(sh => sh.month === month && (sh.guards || []).some(g => (g.pk || g.id) === pk));
}

// Smart Deduction Month suggestion:
// Defaults to taken month (baseYM) if unpaid so backfilling old months never redirects Dec advances to Nov;
// only suggests prevYM in the first 10 days of the current month if prevYM salary is still pending.
function getSuggestedUnpaidDeductMonth(pk, takenYM, dateStr = '') {
  const today = getTodayDate();
  const currYM = ymString(today);
  const baseYM = (takenYM && /^\d{4}-\d{2}$/.test(takenYM)) ? takenYM : currYM;
  const prevYM = shiftMonth(baseYM, -1);
  if (pk && baseYM === currYM && today.getDate() <= 10 && hasGuardSalaryOrAttendanceForMonth(pk, prevYM) && !isGuardSalaryPaidForMonth(pk, prevYM)) {
    return prevYM;
  }
  if (!pk || !isGuardSalaryPaidForMonth(pk, baseYM)) {
    return baseYM;
  }
  return shiftMonth(baseYM, 1);
}

// Calculate Advance Due for a specific Guard PK in a specific Payment Month
// Strictly chronological: ONLY advances with deductMonth === targetMonth + unrecovered carry-forward from months < targetMonth.
// Old months' direct cuts never reduce later months, and future months' advances NEVER appear on old months!
function getScheduledAdvanceForMonth(pk, targetMonth) {
  const tl = computeGuardAdvanceTimeline(pk);
  const scheduledThisMonth = (state.advances || [])
    .filter(a => a.pk === pk && a.deductMonth === targetMonth)
    .reduce((s, a) => s + (Number(a.amount) || 0), 0);

  let carryForward = 0;
  for (let i = 0; i < tl.months.length; i++) {
    const m = tl.months[i];
    if (m < targetMonth) {
      carryForward = tl.byMonth[m].dueAfterMonth;
    } else {
      break;
    }
  }

  return {
    scheduledThisMonth,
    carryForward,
    totalDue: scheduledThisMonth + carryForward
  };
}

// =========================================================================
// MULTI-SITE MONTHLY DUTY COMBINER ENGINE
// Combines a guard's duties across multiple sites in the same month into ONE
// single monthly Payment Sheet ledger row (e.g., Site 1 = 5, Site 2 = 5,
// Site 3 = 5 => Total 15 days), while keeping site-wise breakdown for hover.
// =========================================================================
function getGuardMonthlySiteDuties(pk, month) {
  if (!pk || !month || !state) return { totalDuties: 0, breakdown: [], siteCount: 0, isMultiSite: false };
  const raw = [];
  const siteOrder = new Map((state.sites || []).map((s, idx) => [s.id, idx]));

  (state.sheets || []).forEach(sh => {
    if (sh.month !== month) return;
    const g = (sh.guards || []).find(x => (x.pk || x.id) === pk);
    if (!g) return;
    const duties = computeGuardRow(g).totalDuties;
    const siteObj = (state.sites || []).find(s => s.id === sh.siteId);
    raw.push({
      siteId: sh.siteId,
      siteName: siteObj?.name || 'Site',
      days: duties,
      order: siteOrder.has(sh.siteId) ? siteOrder.get(sh.siteId) : 9999
    });
  });

  // Merge if same site somehow appeared twice, then keep sites with days > 0 (or all if all 0)
  const mergedMap = new Map();
  raw.forEach(item => {
    if (!mergedMap.has(item.siteId)) {
      mergedMap.set(item.siteId, { siteId: item.siteId, siteName: item.siteName, days: item.days, order: item.order });
    } else {
      mergedMap.get(item.siteId).days += item.days;
    }
  });
  let list = Array.from(mergedMap.values()).sort((a, b) => a.order - b.order);
  const nonZero = list.filter(x => x.days > 0);
  if (nonZero.length > 0) list = nonZero;

  const breakdown = list.map(x => ({ siteId: x.siteId, siteName: x.siteName, days: x.days }));
  const totalDuties = breakdown.reduce((s, x) => s + (Number(x.days) || 0), 0);
  return {
    totalDuties,
    breakdown,
    siteCount: breakdown.length,
    isMultiSite: breakdown.length > 1
  };
}

function resolveCanonicalPaySiteForGuard(pk, month, breakdown = [], existingMatches = []) {
  // 1. Keep already-Paid row's site so paid history never shifts unexpectedly
  const paidMatch = (existingMatches || []).find(m => m.row && m.row.paidStatus === 'Paid');
  if (paidMatch) return paidMatch.ps.siteId;

  // 2. Keep locked Payment Sheet's site if any
  const lockedMatch = (existingMatches || []).find(m => m.ps && m.ps.adminApproved);
  if (lockedMatch) return lockedMatch.ps.siteId;

  const p = getPersonnelByPK(pk);
  const activeSiteIds = new Set((breakdown || []).map(b => b.siteId));
  const matchSiteIds = new Set((existingMatches || []).map(m => m.ps.siteId));

  // 3. Guard's Primary Site if they worked there or already have a row there
  if (p?.siteId && (activeSiteIds.has(p.siteId) || matchSiteIds.has(p.siteId))) {
    return p.siteId;
  }

  // 4. Site with highest duties in this month (tie-breaker: state.sites order)
  if (breakdown && breakdown.length > 0) {
    let best = breakdown[0];
    for (let i = 1; i < breakdown.length; i++) {
      if ((Number(breakdown[i].days) || 0) > (Number(best.days) || 0)) best = breakdown[i];
    }
    return best.siteId;
  }

  if (existingMatches && existingMatches.length > 0) return existingMatches[0].ps.siteId;
  return p?.siteId || (state.sites?.[0]?.id || '');
}

function getPaymentRowSiteBreakdown(row, psSiteId, month) {
  const att = getGuardMonthlySiteDuties(row.pk, month);
  if (att.breakdown.length > 0) {
    return {
      breakdown: att.breakdown,
      totalDuties: att.totalDuties,
      siteCount: att.breakdown.length,
      isMultiSite: att.breakdown.length > 1
    };
  }
  if (Array.isArray(row.siteBreakdown) && row.siteBreakdown.length > 0) {
    const clean = row.siteBreakdown.map(b => ({
      siteId: b.siteId,
      siteName: (state.sites || []).find(s => s.id === b.siteId)?.name || b.siteName || 'Site',
      days: Number(b.days) || 0
    }));
    const tot = clean.reduce((s, x) => s + x.days, 0);
    return { breakdown: clean, totalDuties: tot, siteCount: clean.length, isMultiSite: clean.length > 1 };
  }
  const siteObj = (state.sites || []).find(s => s.id === psSiteId);
  const d = Number(row.workDays) || 0;
  return {
    breakdown: [{ siteId: psSiteId, siteName: siteObj?.name || 'Site', days: d }],
    totalDuties: d,
    siteCount: 1,
    isMultiSite: false
  };
}

function consolidateMultiSitePaymentSheetsForMonth(month, options = {}) {
  if (!month || !state) return { changed: false, mergedCount: 0 };
  const forceSyncAttendance = Boolean(options.forceSyncAttendance);
  const createMissingSheets = Boolean(options.createMissingSheets);
  const saveIfChanged = Boolean(options.saveIfChanged);

  const allPks = new Set();
  (state.sheets || []).forEach(sh => {
    if (sh.month !== month) return;
    (sh.guards || []).forEach(g => allPks.add(g.pk || g.id));
  });
  (state.paymentSheets || []).forEach(ps => {
    if (ps.month !== month) return;
    (ps.rows || []).forEach(r => allPks.add(r.pk));
  });

  let changed = false;
  let mergedCount = 0;

  allPks.forEach(pk => {
    if (!pk) return;
    const attInfo = getGuardMonthlySiteDuties(pk, month);
    const matches = [];
    (state.paymentSheets || []).forEach(ps => {
      if (ps.month !== month) return;
      const row = (ps.rows || []).find(r => r.pk === pk);
      if (row) matches.push({ ps, row });
    });

    if (matches.length === 0) {
      if (!createMissingSheets || attInfo.breakdown.length === 0) return;
      const canonicalSiteId = resolveCanonicalPaySiteForGuard(pk, month, attInfo.breakdown, []);
      if (!canonicalSiteId) return;
      let targetPs = (state.paymentSheets || []).find(x => x.siteId === canonicalSiteId && x.month === month);
      if (!targetPs) {
        targetPs = {
          id: `pay-${canonicalSiteId}-${month}`,
          siteId: canonicalSiteId,
          month,
          monthDays: getSiteAttendanceSlots(canonicalSiteId, month).totalDays,
          rows: []
        };
        state.paymentSheets.push(targetPs);
      }
      if (targetPs.adminApproved) return;
      const p = getPersonnelByPK(pk) || {};
      const advInfo = getScheduledAdvanceForMonth(pk, month);
      targetPs.rows.push({
        pk,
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
      changed = true;
      return;
    }

    if (matches.length > 1) {
      const canonicalSiteId = resolveCanonicalPaySiteForGuard(pk, month, attInfo.breakdown, matches);
      let canonicalMatch = matches.find(m => m.ps.siteId === canonicalSiteId) || matches[0];
      const baseRow = canonicalMatch.row;

      // Build breakdown from attendance if available, else from the duplicate site rows
      const mergedBreakdown = attInfo.breakdown.length > 0
        ? attInfo.breakdown
        : matches.map(m => ({
            siteId: m.ps.siteId,
            siteName: (state.sites || []).find(s => s.id === m.ps.siteId)?.name || 'Site',
            days: Number(m.row.workDays) || 0
          }));
      const mergedDays = attInfo.breakdown.length > 0
        ? attInfo.totalDuties
        : matches.reduce((s, m) => s + (Number(m.row.workDays) || 0), 0);

      if (!canonicalMatch.ps.adminApproved) {
        if (baseRow.paidStatus !== 'Paid' || forceSyncAttendance) {
          baseRow.workDays = mergedDays;
          baseRow.esicOverride = null;
        }
        baseRow.siteBreakdown = mergedBreakdown;
        // Preserve per-site monthly salaries if duplicate site rows had different rates
        const distinctSals = new Set(matches.map(m => Number(m.row.monthlySalary) || 0));
        if (distinctSals.size > 1) {
          if (!baseRow.siteSalaries || typeof baseRow.siteSalaries !== 'object') baseRow.siteSalaries = {};
          matches.forEach(m => {
            if (baseRow.siteSalaries[m.ps.siteId] === undefined) {
              baseRow.siteSalaries[m.ps.siteId] = Number(m.row.monthlySalary) || 0;
            }
          });
        }
        // Preserve statutory flags and non-zero deductions once (never triple-deduct)
        matches.forEach(m => {
          if (m.row === baseRow) return;
          if (m.row.epfEnabled && !baseRow.epfEnabled) baseRow.epfEnabled = true;
          if (m.row.esicEnabled && !baseRow.esicEnabled) baseRow.esicEnabled = true;
          if (!baseRow.dressDed && m.row.dressDed) baseRow.dressDed = m.row.dressDed;
          if (!baseRow.regDed && m.row.regDed) baseRow.regDed = m.row.regDed;
          if (!baseRow.otherDed && m.row.otherDed) baseRow.otherDed = m.row.otherDed;
          if (!baseRow.advanceCut && m.row.advanceCut) baseRow.advanceCut = m.row.advanceCut;
        });
      }

      // Remove duplicate shadow rows from non-canonical unlocked payment sheets
      matches.forEach(m => {
        if (m.ps.id === canonicalMatch.ps.id) return;
        if (m.ps.adminApproved) return;
        m.ps.rows = (m.ps.rows || []).filter(r => r.pk !== pk);
        changed = true;
      });
      mergedCount++;
      return;
    }

    // Single existing row: keep siteBreakdown and combined multi-site workDays fresh
    const { ps, row } = matches[0];
    if (attInfo.breakdown.length > 0) {
      const prevBdJson = JSON.stringify(row.siteBreakdown || []);
      const nextBdJson = JSON.stringify(attInfo.breakdown);
      if (prevBdJson !== nextBdJson) {
        row.siteBreakdown = attInfo.breakdown;
        changed = true;
      }
      if (!ps.adminApproved && row.paidStatus !== 'Paid') {
        if (forceSyncAttendance) {
          row.workDaysManualOverride = false;
          if (Number(row.workDays) !== attInfo.totalDuties) {
            row.workDays = attInfo.totalDuties;
            row.esicOverride = null;
            changed = true;
          }
        } else if (!row.workDaysManualOverride && Number(row.workDays) !== attInfo.totalDuties) {
          row.workDays = attInfo.totalDuties;
          row.esicOverride = null;
          changed = true;
        }
      }
    }
  });

  if (changed && saveIfChanged) {
    saveState();
  }
  return { changed, mergedCount };
}

function computeGuardRow(guard) {
  let P = 0, OT = 0, A = 0, L = 0;
  Object.values(guard.days || {}).forEach(code => {
    if (code === 'P') P++;
    else if (code === '2P') OT++;
    else if (code === 'A') A++;
    else if (code === 'L') L++;
  });
  return { P, OT, A, L, totalDuties: P + (OT * 2) };
}

function computeRankBreakdown(sheet) {
  let ssPersons = 0, ssDays = 0, sgPersons = 0, sgDays = 0;
  let P = 0, OT = 0, A = 0, L = 0;
  (sheet.guards || []).forEach(rawG => {
    const g = resolveGuard(rawG);
    const r = computeGuardRow(g);
    P += r.P; OT += r.OT; A += r.A; L += r.L;
    if ((g.rank || 'S/G') === 'S/S') {
      ssPersons++;
      ssDays += r.totalDuties;
    } else {
      sgPersons++;
      sgDays += r.totalDuties;
    }
  });
  return { ssPersons, ssDays, sgPersons, sgDays, totalPersons: ssPersons + sgPersons, totalDuties: ssDays + sgDays, P, OT, A, L };
}

// Half-Down Rounding Rule for Invoice & Request Letter / Financial Quotation:
// Decimal <= 0.5 rounds DOWN (e.g., 36.5 -> 36, 36.4 -> 36, 2359.50 -> 2359)
// Decimal >  0.5 rounds UP   (e.g., 36.6 -> 37, 20802.92 -> 20803)
function ncssRoundHalfDown(n) {
  const num = Number(n);
  if (!isFinite(num) || isNaN(num)) return 0;
  const sign = num < 0 ? -1 : 1;
  const abs = Math.abs(num);
  const flo = Math.floor(abs);
  const frac = abs - flo;
  const res = frac > (0.5 + 1e-9) ? flo + 1 : flo;
  return sign * res;
}

function fmtRound0(n) {
  return ncssRoundHalfDown(n).toFixed(2);
}

function calcInvoiceNumbers(cfg) {
  const dim = Math.max(1, Number(cfg.daysInMonth) || 30);
  const ssDays = Number(cfg.ssDays) || 0;
  const ssWage = ncssRoundHalfDown(Number(cfg.ssWage) || 0);
  const sgDays = Number(cfg.sgDays) || 0;
  const sgWage = ncssRoundHalfDown(Number(cfg.sgWage) || 0);

  const ssPerDay = ssWage > 0 ? ncssRoundHalfDown(ssWage / dim) : 0;
  const sgPerDay = sgWage > 0 ? ncssRoundHalfDown(sgWage / dim) : 0;
  const ssTotal = ncssRoundHalfDown((ssDays / dim) * ssWage);
  const sgTotal = ncssRoundHalfDown((sgDays / dim) * sgWage);
  const subTotal = ssTotal + sgTotal;

  const servicePct = Number(cfg.servicePct) || 0;
  const serviceAmt = ncssRoundHalfDown(subTotal * (servicePct / 100));
  const taxableTotal = subTotal + serviceAmt;

  let cgstAmt = 0, sgstAmt = 0, igstAmt = 0;
  if (cfg.gstApplied) {
    if (cfg.cgstOn) cgstAmt = ncssRoundHalfDown(taxableTotal * ((Number(cfg.cgstRate) || 0) / 100));
    if (cfg.sgstOn) sgstAmt = ncssRoundHalfDown(taxableTotal * ((Number(cfg.sgstRate) || 0) / 100));
    if (cfg.igstOn) igstAmt = ncssRoundHalfDown(taxableTotal * ((Number(cfg.igstRate) || 0) / 100));
  }
  const totalGst = cgstAmt + sgstAmt + igstAmt;
  const preRoundTotal = taxableTotal + totalGst;
  const grandTotal = ncssRoundHalfDown(preRoundTotal);
  const roundOff = grandTotal - preRoundTotal;

  return {
    dim, ssPerDay, sgPerDay, ssTotal, sgTotal, subTotal,
    serviceAmt, taxableTotal, cgstAmt, sgstAmt, igstAmt, totalGst,
    preRoundTotal, roundOff, grandTotal
  };
}

function fmt2(n) {
  return (Number(n) || 0).toFixed(2);
}

// =========================================================================
// OPERATIONAL BRANCHES (COMMAND CENTERS), BRANCH SWITCHER & PERMISSION ENGINE
// =========================================================================
// (Operational Branch constants declared at top of state block above loadState)

function deriveBranchShortCode(name) {
  const clean = String(name || '').trim().toUpperCase().replace(/[^A-Z0-9 ]/g, '');
  if (!clean) return 'BR';
  if (clean.includes('DEHRI')) return 'DOS';
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length >= 2) return (words[0].slice(0, 2) + words[1].slice(0, 1)).slice(0, 4);
  return clean.slice(0, 3);
}

function syncBranchesRegistry(obj = state) {
  if (!obj) return [];
  if (!Array.isArray(obj.branches)) obj.branches = [];
  const byNameLower = new Map();
  obj.branches.forEach(b => {
    if (!b || !b.name) return;
    b.name = String(b.name).trim();
    b.code = String(b.code || deriveBranchShortCode(b.name)).trim().toUpperCase();
    if (!Array.isArray(b.modules) || !b.modules.length) b.modules = [...DEFAULT_BRANCH_MODULES];
    if (!Array.isArray(b.inchargePermissions)) b.inchargePermissions = [...DEFAULT_BRANCH_INCHARGE_PERMS];
    byNameLower.set(b.name.toLowerCase(), b);
  });

  // Always ensure Main Dehri Command HQ branch exists
  if (!byNameLower.has(DEFAULT_OPERATIONAL_REGION.toLowerCase())) {
    const hq = {
      id: 'br-dehri-hq',
      name: DEFAULT_OPERATIONAL_REGION,
      code: 'DOS',
      isHQ: true,
      modules: BRANCH_MODULE_CATALOG.map(m => m.id),
      inchargeUserId: '',
      inchargeName: '',
      inchargePermissions: [...DEFAULT_BRANCH_INCHARGE_PERMS],
      createdAt: new Date().toISOString().slice(0, 10)
    };
    obj.branches.unshift(hq);
    byNameLower.set(hq.name.toLowerCase(), hq);
  } else {
    byNameLower.get(DEFAULT_OPERATIONAL_REGION.toLowerCase()).isHQ = true;
  }

  // Auto-register any existing site.region or user.assignedRegions not yet in obj.branches
  const discovered = new Set();
  (obj.sites || []).forEach(s => {
    const r = String(s?.region || '').trim();
    if (r) discovered.add(r);
  });
  (obj.users || []).forEach(u => {
    (u.assignedRegions || []).forEach(r => {
      const clean = String(r || '').trim();
      if (clean) discovered.add(clean);
    });
  });

  discovered.forEach(name => {
    if (byNameLower.has(name.toLowerCase())) return;
    const matchedUser = (obj.users || []).find(u =>
      u.role === 'branch_incharge' &&
      (u.assignedRegions || []).some(r => String(r || '').trim().toLowerCase() === name.toLowerCase())
    );
    const br = {
      id: `br-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || Date.now()}`,
      name,
      code: deriveBranchShortCode(name),
      isHQ: false,
      modules: [...DEFAULT_BRANCH_MODULES],
      inchargeUserId: matchedUser ? matchedUser.id : '',
      inchargeName: matchedUser ? matchedUser.name : '',
      inchargePermissions: matchedUser && Array.isArray(matchedUser.permissions) ? [...matchedUser.permissions] : [...DEFAULT_BRANCH_INCHARGE_PERMS],
      createdAt: new Date().toISOString().slice(0, 10)
    };
    obj.branches.push(br);
    byNameLower.set(name.toLowerCase(), br);
  });

  return obj.branches;
}

function getAllBranchesSorted() {
  const list = syncBranchesRegistry(state).slice();
  list.sort((a, b) => {
    if (a.isHQ || a.name === DEFAULT_OPERATIONAL_REGION) return -1;
    if (b.isHQ || b.name === DEFAULT_OPERATIONAL_REGION) return 1;
    return a.name.localeCompare(b.name);
  });
  return list;
}

function getBranchById(branchId) {
  return getAllBranchesSorted().find(b => b.id === branchId) || null;
}

function getBranchByName(name) {
  const needle = String(name || '').trim().toLowerCase();
  if (!needle) return null;
  return getAllBranchesSorted().find(b => b.name.toLowerCase() === needle) || null;
}

function getActiveAdminBranch() {
  if (!isFullCompanyRole() || !hqRegionFilter || hqRegionFilter === 'ALL') return null;
  return getBranchByName(hqRegionFilter);
}

function getSiteRegion(siteOrId) {
  const site = typeof siteOrId === 'string'
    ? (state?.sites || []).find(s => s.id === siteOrId)
    : siteOrId;
  const reg = String(site?.region || '').trim();
  return reg || DEFAULT_OPERATIONAL_REGION;
}

function getAllOperationalRegions() {
  return getAllBranchesSorted().map(b => b.name);
}

function isBranchIncharge(user = currentUser) {
  return Boolean(user && user.role === 'branch_incharge');
}

function isFullCompanyRole(user = currentUser) {
  return Boolean(user && (user.role === 'admin' || user.role === 'accountant'));
}

function getRoleDisplayName(role) {
  if (role === 'branch_incharge') return 'Branch Incharge';
  if (role === 'admin') return 'Admin (HQ)';
  if (role === 'accountant') return 'Accountant';
  if (role === 'supervisor') return 'Supervisor';
  return String(role || 'Staff');
}

function getUserAllowedSiteIds(user = currentUser, ignoreHqSwitch = false) {
  if (!user || !state) return new Set();
  if (user.role === 'admin' || user.role === 'accountant') {
    if (!ignoreHqSwitch && hqRegionFilter && hqRegionFilter !== 'ALL') {
      const targetLower = hqRegionFilter.trim().toLowerCase();
      return new Set((state.sites || []).filter(s => getSiteRegion(s).toLowerCase() === targetLower).map(s => s.id));
    }
    return new Set((state.sites || []).map(s => s.id));
  }
  const allowed = new Set();
  const directIds = new Set(user.assignedSites || []);
  const regionSet = new Set((user.assignedRegions || []).map(r => String(r || '').trim().toLowerCase()).filter(Boolean));
  (state.sites || []).forEach(s => {
    if (directIds.has(s.id)) allowed.add(s.id);
    else if (regionSet.size > 0 && regionSet.has(getSiteRegion(s).toLowerCase())) allowed.add(s.id);
  });
  return allowed;
}

function getUserRegionSummary(user = currentUser) {
  if (!user) return '';
  if (user.role === 'admin') {
    return (hqRegionFilter && hqRegionFilter !== 'ALL') ? hqRegionFilter : 'Main Dehri HQ • All Branches';
  }
  if (user.role === 'accountant') {
    return (hqRegionFilter && hqRegionFilter !== 'ALL') ? hqRegionFilter : 'All Branches';
  }
  const regs = (user.assignedRegions || []).filter(Boolean);
  if (regs.length > 0) return regs.join(' + ');
  const ids = getUserAllowedSiteIds(user, true);
  const siteRegs = Array.from(new Set((state?.sites || []).filter(s => ids.has(s.id)).map(s => getSiteRegion(s))));
  if (siteRegs.length > 0) return siteRegs.join(' + ');
  return `${ids.size} Site(s)`;
}

function getAccessibleSites(regionFilter = null) {
  if (!currentUser || !state) return [];
  if (regionFilter === 'ALL_RAW') {
    const rawIds = getUserAllowedSiteIds(currentUser, true);
    return (state.sites || []).filter(s => rawIds.has(s.id));
  }
  const useFilter = regionFilter !== null ? regionFilter : (isFullCompanyRole() ? hqRegionFilter : 'ALL');
  const rawIds = getUserAllowedSiteIds(currentUser, true);
  let list = (state.sites || []).filter(s => rawIds.has(s.id));
  if (useFilter && useFilter !== 'ALL') {
    const needle = String(useFilter).trim().toLowerCase();
    list = list.filter(s => getSiteRegion(s).toLowerCase() === needle);
  }
  return list;
}

function getAccessiblePersonnel(regionFilter = null) {
  if (!currentUser || !state) return [];
  const all = state.personnel || [];
  const effFilter = regionFilter !== null ? regionFilter : (isFullCompanyRole() ? hqRegionFilter : 'SCOPED');
  if (isFullCompanyRole(currentUser) && (effFilter === 'ALL' || effFilter === 'ALL_RAW')) {
    return all;
  }
  const allowedIds = new Set(getAccessibleSites(regionFilter).map(s => s.id));
  const extraPks = new Set();
  (state.sheets || []).forEach(sh => {
    if (!allowedIds.has(sh.siteId)) return;
    (sh.guards || []).forEach(g => extraPks.add(g.pk || g.id));
  });
  (state.paymentSheets || []).forEach(ps => {
    if (!allowedIds.has(ps.siteId)) return;
    (ps.rows || []).forEach(r => extraPks.add(r.pk));
  });
  return all.filter(p => (p.siteId && allowedIds.has(p.siteId)) || extraPks.has(p.pk));
}

function hasModulePermission(tabId, user = currentUser) {
  if (!user) return false;
  const role = user.role;
  if (role === 'admin') return true;
  if (role === 'accountant') {
    return ['dashboard','advance','invoices','payment','ecr','esic','pnl','summary','inventory','guards','site_payments','request_letter','inquiries','send_updates','audit'].includes(tabId);
  }
  if (role === 'branch_incharge') {
    if (HQ_ONLY_MODULES.has(tabId)) return false;
    const perms = Array.isArray(user.permissions) ? user.permissions : DEFAULT_BRANCH_INCHARGE_PERMS;
    if (tabId === 'roster') return perms.includes('roster') && getRosterEnabledSites().length > 0;
    return perms.includes(tabId);
  }
  if (role === 'supervisor') {
    if (Array.isArray(user.permissions) && user.permissions.length > 0) {
      if (HQ_ONLY_MODULES.has(tabId)) return false;
      if (tabId === 'roster') return user.permissions.includes('roster') && getRosterEnabledSites().length > 0;
      return user.permissions.includes(tabId);
    }
    if (tabId === 'dashboard' || tabId === 'attendance') return true;
    if (tabId === 'roster') return getRosterEnabledSites().length > 0;
    return false;
  }
  return false;
}

function getDefaultTabForUser(user = currentUser) {
  const order = ['dashboard', 'attendance', 'invoices', 'payment', 'site_payments', 'advance', 'guards', 'roster'];
  for (const t of order) {
    if (hasModulePermission(t, user)) return t;
  }
  return 'dashboard';
}

function renderAdminBranchSwitcher() {
  const deskWrap = document.getElementById('admin-branch-switcher-wrap');
  const deskSel = document.getElementById('admin-branch-switcher');
  const mobBar = document.getElementById('mobile-branch-switcher-bar');
  const mobSel = document.getElementById('mobile-branch-switcher');
  const banner = document.getElementById('active-branch-banner');

  const showSwitcher = Boolean(currentUser && isFullCompanyRole(currentUser));
  if (deskWrap) {
    deskWrap.classList.toggle('hidden', !showSwitcher);
    deskWrap.classList.toggle('flex', showSwitcher);
  }
  if (mobBar) mobBar.classList.toggle('hidden', !showSwitcher);

  if (!showSwitcher) {
    if (banner) { banner.classList.add('hidden'); banner.innerHTML = ''; }
    return;
  }

  const branches = getAllBranchesSorted();
  const totalSites = (state.sites || []).length;
  // Validate current hqRegionFilter still exists
  if (hqRegionFilter !== 'ALL' && !branches.some(b => b.name === hqRegionFilter)) {
    hqRegionFilter = 'ALL';
  }

  const optsHtml = [
    `<option value="ALL" ${hqRegionFilter === 'ALL' ? 'selected' : ''}>Main HQ • All Branches (${totalSites} sites)</option>`,
    ...branches.map(b => {
      const cnt = (state.sites || []).filter(s => getSiteRegion(s).toLowerCase() === b.name.toLowerCase()).length;
      const tag = b.isHQ ? ' [HQ]' : '';
      return `<option value="${escapeHtml(b.name)}" ${hqRegionFilter === b.name ? 'selected' : ''}>${escapeHtml(b.name)}${tag} (${cnt} site${cnt === 1 ? '' : 's'})</option>`;
    }),
    ...(currentUser.role === 'admin' ? [`<option value="__CREATE_NEW__">+ Create New Branch...</option>`] : [])
  ].join('');

  if (deskSel) deskSel.innerHTML = optsHtml;
  if (mobSel) mobSel.innerHTML = optsHtml;

  // Show sleek Active Branch Workspace Banner whenever Main Admin switches into a specific Branch
  const activeBranch = getActiveAdminBranch();
  if (banner) {
    if (activeBranch && !['ecr', 'esic', 'sites', 'users'].includes(activeTab)) {
      const bSites = getAccessibleSites(activeBranch.name);
      const bPeople = getAccessiblePersonnel(activeBranch.name).filter(p => (p.status || 'Active') === 'Active');
      const inchargeUser = (state.users || []).find(u => u.id === activeBranch.inchargeUserId)
        || (state.users || []).find(u => u.role === 'branch_incharge' && (u.assignedRegions || []).some(r => String(r || '').toLowerCase() === activeBranch.name.toLowerCase()));
      banner.classList.remove('hidden');
      banner.innerHTML = `
        <div class="rounded-2xl px-4 py-2.5 bg-gradient-to-r from-purple-950 via-obsidian-900 to-obsidian-950 text-white border border-purple-400/40 shadow-md flex flex-wrap items-center justify-between gap-2.5 text-xs">
          <div class="flex items-center gap-2.5 min-w-0">
            <span class="px-2 py-0.5 rounded-lg bg-purple-500 text-white text-[10px] font-extrabold uppercase tracking-wider shrink-0">${escapeHtml(activeBranch.code || 'BR')}</span>
            <div class="min-w-0">
              <div class="font-bold text-white truncate">
                Branch Workspace: <span class="text-gold-400">${escapeHtml(activeBranch.name)}</span>
                <span class="text-slate-300 font-normal ml-1.5">&bull; ${bSites.length} Site(s) &bull; ${bPeople.length} Active Staff${inchargeUser ? ' &bull; Incharge: ' + escapeHtml(inchargeUser.name) : ''}</span>
              </div>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-1.5 shrink-0">
            ${currentUser.role === 'admin' ? `
              <button type="button" onclick="openSiteModal(null, ${JSON.stringify(activeBranch.name)})" class="px-2.5 py-1 rounded-lg bg-gold-400 hover:bg-amber-400 text-obsidian-950 text-[11px] font-extrabold inline-flex items-center gap-1 transition">
                <i data-lucide="plus" class="w-3.5 h-3.5"></i> Add Site Here
              </button>
              <button type="button" onclick="openBranchModal('${activeBranch.id}')" class="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-white text-[11px] font-bold transition">
                Edit Branch
              </button>` : ''}
            <button type="button" onclick="setHqRegionFilter('ALL')" class="px-2.5 py-1 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-[11px] font-extrabold inline-flex items-center gap-1 transition">
              <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i> Main HQ (All)
            </button>
          </div>
        </div>`;
    } else {
      banner.classList.add('hidden');
      banner.innerHTML = '';
    }
  }
}

function handleAdminBranchSwitcherChange(val) {
  if (val === '__CREATE_NEW__') {
    renderAdminBranchSwitcher();
    if (typeof openBranchModal === 'function') openBranchModal();
    return;
  }
  setHqRegionFilter(val || 'ALL');
}

function setHqRegionFilter(regionVal, targetTab = null) {
  const nextVal = regionVal || 'ALL';
  hqRegionFilter = nextVal;

  // Reset site-scoped UI selections cleanly so switching branches never leaves an old branch's site open
  if (nextVal !== 'ALL') {
    const branchSiteIds = new Set(getAccessibleSites(nextVal).map(s => s.id));
    if (selectedSiteId && !branchSiteIds.has(selectedSiteId)) {
      selectedSiteId = null;
      selectedMonth = null;
    }
  }
  if (typeof paySelectedSite !== 'undefined') paySelectedSite = 'ALL';
  if (typeof invFilterSite !== 'undefined') invFilterSite = 'ALL';
  if (typeof spFilterSite !== 'undefined') spFilterSite = 'ALL';
  if (typeof spPnlSiteId !== 'undefined') spPnlSiteId = 'ALL';
  if (typeof advFilterSite !== 'undefined') advFilterSite = 'ALL';
  if (typeof sitesSetupRegionFilter !== 'undefined') sitesSetupRegionFilter = nextVal;

  if (targetTab && hasModulePermission(targetTab, currentUser)) {
    activeTab = targetTab;
  } else if (nextVal !== 'ALL') {
    const br = getBranchByName(nextVal);
    if (br && Array.isArray(br.modules) && br.modules.length > 0 && !br.modules.includes(activeTab) && !['ecr', 'esic', 'sites', 'users'].includes(activeTab)) {
      activeTab = br.modules.includes('dashboard') ? 'dashboard' : br.modules[0];
    }
  }

  updateUserUI();
  renderSidebar();
  renderMain();
  showToast(
    nextVal === 'ALL'
      ? 'Switched to Main HQ (All Branches Combined)'
      : `Switched workspace to ${nextVal}`,
    'info'
  );
}

function getSiteSheetsSorted(siteId) {
  return state.sheets.filter(sh => sh.siteId === siteId).sort((a, b) => b.month.localeCompare(a.month));
}

// =========================================================================
// AUTHENTICATION (STANDARD + SUPERVISOR ACCESS KEY)
// =========================================================================
function setLoginMode(mode) {
  const credForm = document.getElementById('login-form-cred');
  const keyForm = document.getElementById('login-form-key');
  const btnCred = document.getElementById('tab-btn-cred');
  const btnKey = document.getElementById('tab-btn-key');
  document.getElementById('login-error').classList.add('hidden');

  if (mode === 'key') {
    credForm.classList.add('hidden');
    keyForm.classList.remove('hidden');
    btnKey.className = 'py-2 rounded-xl bg-blue-600 text-white shadow transition';
    btnCred.className = 'py-2 rounded-xl text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition';
  } else {
    keyForm.classList.add('hidden');
    credForm.classList.remove('hidden');
    btnCred.className = 'py-2 rounded-xl bg-amber-500 text-obsidian-950 shadow transition';
    btnKey.className = 'py-2 rounded-xl text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition';
  }
}

function quickLogin(email, pass) {
  setLoginMode('cred');
  document.getElementById('login-email').value = email;
  document.getElementById('login-password').value = pass;
  handleLogin(new Event('submit'));
}

function quickKeyLogin(key) {
  setLoginMode('key');
  document.getElementById('login-access-key').value = key;
  handleKeyLogin(new Event('submit'));
}

const SESSION_MAX_AGE_MS = 4 * 24 * 60 * 60 * 1000; // 4 days (96 hours) hard auto-logout
let currentSessionLoginAt = null;
let sessionExpiryWatchdogId = null;

function savePortalSession() {
  if (!currentUser) return;
  if (!currentSessionLoginAt) currentSessionLoginAt = Date.now();
  try {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({
      userId: currentUser.id,
      email: currentUser.email,
      loginAt: currentSessionLoginAt,
      savedAt: Date.now()
    }));
  } catch (e) {}
}

function clearPortalSession() {
  currentSessionLoginAt = null;
  if (sessionExpiryWatchdogId) {
    clearInterval(sessionExpiryWatchdogId);
    sessionExpiryWatchdogId = null;
  }
  try { localStorage.removeItem(SESSION_STORAGE_KEY); } catch (e) {}
}

function checkSessionExpiryAndAutoLogout() {
  if (!currentUser) return false;
  let loginAt = currentSessionLoginAt;
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (raw) {
      const sess = JSON.parse(raw);
      const storedAt = Number(sess?.loginAt || sess?.savedAt || 0);
      if (storedAt > 0 && (!loginAt || storedAt < loginAt)) loginAt = storedAt;
    }
  } catch (e) {}
  if (!loginAt || (Date.now() - loginAt) >= SESSION_MAX_AGE_MS) {
    // Close any open modals and auto-logout immediately (even mid-task) after 4 days
    document.querySelectorAll('[id^="modal-"]').forEach(el => el.classList.add('hidden'));
    performLogoutNow('Session expired automatically after 4 days. Please sign in again.');
    return true;
  }
  return false;
}

function startSessionExpiryWatchdog() {
  if (sessionExpiryWatchdogId) clearInterval(sessionExpiryWatchdogId);
  sessionExpiryWatchdogId = setInterval(checkSessionExpiryAndAutoLogout, 60 * 1000);
}

window.addEventListener('focus', () => { if (currentUser) checkSessionExpiryAndAutoLogout(); });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && currentUser) checkSessionExpiryAndAutoLogout();
});

function armPortalBackGuard() {
  try {
    if (!history.state || !history.state.ncssPortalGuard) {
      history.pushState({ ncssPortalGuard: true, ts: Date.now() }, '', window.location.href);
    }
  } catch (e) {}
}

function restorePortalSessionIfAny() {
  if (currentUser) return true;
  let raw = null;
  try { raw = localStorage.getItem(SESSION_STORAGE_KEY); } catch (e) {}
  if (!raw) return false;
  try {
    const sess = JSON.parse(raw);
    if (!sess || !sess.userId) return false;
    const loginAt = Number(sess.loginAt || sess.savedAt || 0);
    if (!loginAt || (Date.now() - loginAt) >= SESSION_MAX_AGE_MS) {
      clearPortalSession();
      const err = document.getElementById('login-error');
      if (err) {
        err.textContent = 'Session expired automatically after 4 days. Please sign in again.';
        err.classList.remove('hidden');
      }
      showToast('Session expired after 4 days. Please sign in again.', 'info');
      return false;
    }
    const found = (state.users || []).find(u => u.id === sess.userId || (sess.email && u.email && u.email.toLowerCase() === sess.email.toLowerCase()));
    if (!found || !found.active) {
      clearPortalSession();
      return false;
    }
    // Always open back to Attendance (All Sites showing) when screen was cut/closed & reopened
    completeSignIn(found, {
      silent: true,
      loginAt,
      activeTab: 'dashboard',
      selectedSiteId: null,
      selectedMonth: null
    });
    return true;
  } catch (e) {
    return false;
  }
}

function completeSignIn(user, restoreOpts = null) {
  currentUser = user;
  currentSessionLoginAt = Number(restoreOpts?.loginAt) || Date.now();
  selectedSiteId = null;
  selectedMonth = null;
  const defaultTab = getDefaultTabForUser(user);
  activeTab = (restoreOpts?.activeTab && hasModulePermission(restoreOpts.activeTab, user)) ? restoreOpts.activeTab : defaultTab;
  hqRegionFilter = 'ALL';
  savePortalSession();
  startSessionExpiryWatchdog();
  armPortalBackGuard();

  document.getElementById('login-screen').classList.add('hidden');
  document.getElementById('portal-app').classList.remove('hidden');
  updateUserUI();
  renderLatestChangeHeaderPill();
  pullInquiriesFromSupabase(true).then(() => { if (currentUser) { renderSidebar(); if (activeTab === 'inquiries') renderMain(); } });
  renderSidebar();
  renderMain();
  if (!restoreOpts?.silent) {
    showToast(`Signed in as ${user.name} (${user.role.toUpperCase()})`, 'success');
  }
}

async function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById('login-email').value.trim().toLowerCase();
  const pass = document.getElementById('login-password').value;
  const err = document.getElementById('login-error');

  if (isSupabaseConfigured()) {
    if (!sbClient) await initSupabaseCloud();
    else await pullFromSupabase(true);
  }

  const found = state.users.find(u => u.email.toLowerCase() === email && u.password === pass);
  if (!found) {
    err.textContent = 'Invalid User ID or Password.';
    err.classList.remove('hidden');
    return;
  }
  if (!found.active) {
    err.textContent = 'Account deactivated by Admin. Contact Head Office.';
    err.classList.remove('hidden');
    return;
  }
  err.classList.add('hidden');
  completeSignIn(found);
}

async function handleKeyLogin(e) {
  e.preventDefault();
  const key = document.getElementById('login-access-key').value.trim().toUpperCase();
  const err = document.getElementById('login-error');

  if (isSupabaseConfigured()) {
    if (!sbClient) await initSupabaseCloud();
    else await pullFromSupabase(true);
  }

  const found = state.users.find(u => (u.role === 'supervisor' || u.role === 'branch_incharge') && (u.accessKey || '').toUpperCase() === key);
  if (!found) {
    err.textContent = 'Invalid Access Key. Ask Admin for your Supervisor / Branch Incharge key.';
    err.classList.remove('hidden');
    return;
  }
  if (!found.active) {
    err.textContent = 'This Access Key has been deactivated by Admin.';
    err.classList.remove('hidden');
    return;
  }
  err.classList.add('hidden');
  completeSignIn(found);
}

function performLogoutNow(expiryNotice = '') {
  clearPortalSession();
  attendanceDirtyMap = {};
  advanceDirtyCount = 0;
  paymentDirtyCount = 0;
  ecrDirtyCount = 0;
  esicDirtyCount = 0;
  rosterDirtyCount = 0;
  currentUser = null;
  selectedSiteId = null;
  selectedMonth = null;
  activeTab = 'attendance';
  document.getElementById('portal-app').classList.add('hidden');
  document.getElementById('login-screen').classList.remove('hidden');
  const passEl = document.getElementById('login-password');
  if (passEl) passEl.value = '';
  const errEl = document.getElementById('login-error');
  if (errEl) {
    if (expiryNotice) {
      errEl.textContent = expiryNotice;
      errEl.classList.remove('hidden');
      showToast(expiryNotice, 'error');
    } else {
      errEl.classList.add('hidden');
    }
  }
  safeIcons();
}

function logout(force = false) {
  if (!force && currentUser && hasUnsavedWorkOnCurrentTab()) {
    guardUnsavedChanges('sign out', () => performLogoutNow());
    return;
  }
  performLogoutNow();
}

// Warn before closing tab or hard-refreshing if there are unsaved changes
window.addEventListener('beforeunload', (e) => {
  if (currentUser && hasUnsavedWorkOnCurrentTab()) {
    e.preventDefault();
    e.returnValue = '';
  }
});

// Prevent accidental mobile swipe-back or laptop back-gesture from logging out the portal!
// If unsaved changes exist while going back, offer Save | Don't Save (Undo / Unchange) | Stay!
window.addEventListener('popstate', () => {
  if (!currentUser) return;
  // 1. If the unsaved changes modal itself is open, treat back as Stay on Page
  const unsavedModal = document.getElementById('modal-unsaved-changes');
  if (unsavedModal && !unsavedModal.classList.contains('hidden')) {
    resolveUnsavedModal('stay');
    try { history.pushState({ ncssPortalGuard: true, ts: Date.now() }, '', window.location.href); } catch (e) {}
    return;
  }
  // 2. If any other modal is open, close the topmost open modal
  const openModals = Array.from(document.querySelectorAll('[id^="modal-"]')).filter(el => !el.classList.contains('hidden'));
  if (openModals.length > 0) {
    openModals[openModals.length - 1].classList.add('hidden');
    try { history.pushState({ ncssPortalGuard: true, ts: Date.now() }, '', window.location.href); } catch (e) {}
    return;
  }
  // 3. If mobile sidebar drawer is open, close it
  const sidebar = document.getElementById('portal-sidebar');
  if (sidebar && !sidebar.classList.contains('-translate-x-full') && window.innerWidth < 1024) {
    closeMobileSidebar();
    try { history.pushState({ ncssPortalGuard: true, ts: Date.now() }, '', window.location.href); } catch (e) {}
    return;
  }
  // 4. If user has unsaved changes while pressing/swiping back -> show Save / Don't Save (Undo) / Stay popup!
  if (hasUnsavedWorkOnCurrentTab()) {
    try { history.pushState({ ncssPortalGuard: true, ts: Date.now() }, '', window.location.href); } catch (e) {}
    if (activeTab === 'attendance' && selectedSiteId) {
      guardUnsavedChanges('go back to All Sites', () => {
        selectedSiteId = null;
        selectedMonth = null;
        savePortalSession();
        renderMain();
      });
    } else {
      guardUnsavedChanges('go back', () => {
        renderMain();
      });
    }
    return;
  }
  // 5. No unsaved changes: if inside a site in Attendance, step back cleanly to Sites list
  if (activeTab === 'attendance' && selectedSiteId) {
    selectedSiteId = null;
    selectedMonth = null;
    savePortalSession();
    renderMain();
    try { history.pushState({ ncssPortalGuard: true, ts: Date.now() }, '', window.location.href); } catch (e) {}
    return;
  }
  // 6. Otherwise stay safely logged in
  try { history.pushState({ ncssPortalGuard: true, ts: Date.now() }, '', window.location.href); } catch (e) {}
  showToast('Back gesture prevented so you stay logged in. Click Sign Out to log out.', 'info');
});

function updateUserUI() {
  const roleColors = {
    admin: 'bg-amber-100 text-amber-800 dark:bg-gold-400/20 dark:text-gold-400',
    branch_incharge: 'bg-purple-100 text-purple-800 dark:bg-purple-500/20 dark:text-purple-300',
    supervisor: 'bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-300',
    accountant: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
  };
  const roleLbl = getRoleDisplayName(currentUser.role);
  document.getElementById('user-name-label').textContent = currentUser.name;
  document.getElementById('user-email-label').textContent = currentUser.role === 'branch_incharge'
    ? `${getUserRegionSummary(currentUser)}${currentUser.accessKey ? ' • ' + currentUser.accessKey : ''}`
    : (currentUser.role === 'supervisor' && currentUser.accessKey ? `Key: ${currentUser.accessKey}` : currentUser.email);
  const pill = document.getElementById('user-role-pill');
  pill.textContent = roleLbl;
  pill.className = `px-2 py-0.5 rounded-full text-[10px] font-bold uppercase shrink-0 ${roleColors[currentUser.role] || roleColors.supervisor}`;
  document.getElementById('mobile-role-badge').textContent = `${roleLbl} • ${currentUser.role === 'branch_incharge' ? getUserRegionSummary(currentUser) : currentUser.name}`;
  document.getElementById('today-date-pill').textContent = `Today: ${getTodayDate().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}`;
}

// =========================================================================
// NAVIGATION & SIDEBAR
// =========================================================================
function renderSidebar() {
  const role = currentUser.role;
  const allowedSiteIds = getUserAllowedSiteIds(currentUser);
  const newInqCount = (liveInquiries || []).filter(q => (q.status || 'New') === 'New').length;
  const pendingSiteBills = (state.invoices || []).filter(inv => allowedSiteIds.has(inv.siteId) && getInvoicePaymentStats(inv).balance > 0).length;
  const dueRosterCnt = countDueShiftRotations();

  const allNavDefs = [
    { id: 'dashboard',      label: isBranchIncharge() ? 'Branch Dashboard' : 'Command Dashboard', icon: 'layout-dashboard' },
    { id: 'attendance',     label: 'Attendance (Site-Wise)', icon: 'calendar-check' },
    { id: 'advance',        label: 'Advance Payment',        icon: 'hand-coins' },
    { id: 'invoices',       label: 'Invoices & Bills',       icon: 'file-text' },
    { id: 'payment',        label: 'Payment Sheet',          icon: 'wallet' },
    { id: 'site_payments',  label: 'Site Payment Tracker',   icon: 'landmark', badge: pendingSiteBills },
    { id: 'guards',         label: 'Guard Directory',        icon: 'users' },
    { id: 'ecr',            label: 'EPF ECR Generator',      icon: 'file-code-2' },
    { id: 'esic',           label: 'ESIC Excel Generator',   icon: 'file-spreadsheet' },
    { id: 'roster',         label: 'Shift Roster',           icon: 'calendar-clock', badge: dueRosterCnt },
    { id: 'pnl',            label: 'Multi-Site P&L',         icon: 'trending-up' },
    { id: 'summary',        label: 'All-Site Summary',       icon: 'bar-chart-3' },
    { id: 'inventory',      label: 'Uniform & Kit Store',    icon: 'shirt' },
    { id: 'request_letter', label: 'Request Letter',         icon: 'mail-plus' },
    { id: 'inquiries',      label: 'Website Inquiries',      icon: 'message-square-text', badge: newInqCount },
    { id: 'send_updates',   label: 'Send Updates',           icon: 'send' },
    { id: 'audit',          label: 'Audit Trail & Feed',     icon: 'scroll-text' },
    { id: 'sites',          label: 'Branches & Sites Setup', icon: 'building-2' },
    { id: 'users',          label: 'Staff & Access Keys',    icon: 'key-round' }
  ];

  const items = allNavDefs.filter(it => hasModulePermission(it.id, currentUser));
  const activeBranch = getActiveAdminBranch();

  const renderNavBtn = (it) => {
    const active = activeTab === it.id;
    return `
      <button onclick="switchTab('${it.id}')" title="${escapeHtml(it.label)}" class="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition ${
        active
          ? 'bg-gradient-to-r from-amber-500 to-gold-400 text-obsidian-950 font-bold shadow-md'
          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-obsidian-800'
      }">
        <i data-lucide="${it.icon}" class="w-4 h-4 shrink-0"></i>
        <span class="sb-hide-compact truncate flex-1 text-left">${it.label}</span>
        ${it.badge > 0 ? `<span class="sb-hide-compact px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${active ? 'bg-obsidian-950 text-gold-400' : 'bg-crimson-600 text-white'}">${it.badge}</span>` : ''}
      </button>`;
  };

  if (activeBranch) {
    const brModSet = new Set(Array.isArray(activeBranch.modules) && activeBranch.modules.length ? activeBranch.modules : DEFAULT_BRANCH_MODULES);
    const branchItems = items.filter(it => brModSet.has(it.id));
    const hqQuickIds = new Set(['ecr', 'esic', 'sites', 'users']);
    const hqItems = items.filter(it => hqQuickIds.has(it.id));
    document.getElementById('sidebar-nav').innerHTML = `
      <div class="sb-hide-compact mb-2 px-2.5 py-2 rounded-xl bg-purple-50 dark:bg-purple-500/15 border border-purple-200 dark:border-purple-500/35 flex items-center justify-between gap-1.5">
        <div class="min-w-0">
          <div class="text-[9px] font-extrabold uppercase tracking-wider text-purple-700 dark:text-purple-300">Active Branch</div>
          <div class="text-xs font-extrabold text-purple-950 dark:text-white truncate">${escapeHtml(activeBranch.name)}</div>
        </div>
        <button type="button" onclick="setHqRegionFilter('ALL')" class="px-2 py-1 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-[10px] font-extrabold shrink-0 transition" title="Return to Main HQ (All Branches)">← HQ</button>
      </div>
      ${branchItems.map(renderNavBtn).join('')}
      ${hqItems.length ? `
        <div class="sb-hide-compact pt-3 pb-1 px-2 text-[9.5px] font-extrabold uppercase tracking-wider text-slate-400 border-t border-slate-200 dark:border-slate-800 mt-2">
          Main HQ (All Branches)
        </div>
        ${hqItems.map(renderNavBtn).join('')}
      ` : ''}`;
  } else {
    document.getElementById('sidebar-nav').innerHTML = items.map(renderNavBtn).join('');
  }
  applySavedCompactSidebar();
  renderAdminBranchSwitcher();
  renderMobileBottomNav();
  updateComplianceAlertsBadge();
  safeIcons();
}

function getUnsavedInfoForCurrentTab() {
  if (activeTab === 'attendance') {
    const cnt = Object.values(attendanceDirtyMap).reduce((s, v) => s + (Number(v) || 0), 0);
    return { count: cnt, module: 'attendance', label: 'Attendance Sheet' };
  }
  if (activeTab === 'advance') {
    return { count: advanceDirtyCount, module: 'advance', label: 'Advance Payment' };
  }
  if (activeTab === 'payment') {
    return { count: paymentDirtyCount, module: 'payment', label: 'Payment Sheet' };
  }
  if (activeTab === 'ecr') {
    return { count: ecrDirtyCount, module: 'ecr', label: 'EPF ECR Sheet' };
  }
  if (activeTab === 'esic') {
    return { count: esicDirtyCount, module: 'esic', label: 'ESIC Excel Sheet' };
  }
  if (activeTab === 'roster') {
    return { count: rosterDirtyCount, module: 'roster', label: 'Shift Roster Sheet' };
  }
  return { count: 0, module: activeTab, label: 'Current Page' };
}

function hasUnsavedWorkOnCurrentTab() {
  return getUnsavedInfoForCurrentTab().count > 0;
}

function saveAllUnsavedOnCurrentTab(silent = true) {
  if (activeTab === 'attendance') {
    Object.keys(attendanceDirtyMap).forEach(sid => {
      if (attendanceDirtyMap[sid] > 0) saveAttendanceChanges(sid, silent);
    });
  } else if (activeTab === 'advance') {
    saveAdvanceChanges(silent);
  } else if (activeTab === 'payment') {
    savePaymentSheetChanges(silent);
  } else if (activeTab === 'ecr') {
    saveEcrSheetChanges(silent);
  } else if (activeTab === 'esic') {
    saveEsicSheetChanges(silent);
  } else if (activeTab === 'roster') {
    saveShiftRosterChanges(silent);
  }
}

function discardUnsavedChanges(moduleName = activeTab, silent = false) {
  if (moduleName === 'attendance') {
    if (lastSavedSnapshots.sheets) {
      try { state.sheets = JSON.parse(lastSavedSnapshots.sheets); } catch (e) {}
    } else {
      try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
        if (saved && Array.isArray(saved.sheets)) state.sheets = saved.sheets;
      } catch (e) {}
    }
    attendanceDirtyMap = {};
  } else if (moduleName === 'payment') {
    if (lastSavedSnapshots.paymentSheets) {
      try { state.paymentSheets = JSON.parse(lastSavedSnapshots.paymentSheets); } catch (e) {}
    } else {
      try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
        if (saved && Array.isArray(saved.paymentSheets)) state.paymentSheets = saved.paymentSheets;
      } catch (e) {}
    }
    if (lastSavedSnapshots.payrollConfig) {
      try { state.payrollConfig = JSON.parse(lastSavedSnapshots.payrollConfig); } catch (e) {}
    }
    paymentDirtyCount = 0;
  } else if (moduleName === 'advance') {
    if (lastSavedSnapshots.advances) {
      try { state.advances = JSON.parse(lastSavedSnapshots.advances); } catch (e) {}
    } else {
      try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
        if (saved && Array.isArray(saved.advances)) state.advances = saved.advances;
      } catch (e) {}
    }
    advanceDirtyCount = 0;
    lastAddedAdvanceId = null;
  } else if (moduleName === 'ecr') {
    if (lastSavedSnapshots.ecrSheets) {
      try { state.ecrSheets = JSON.parse(lastSavedSnapshots.ecrSheets); } catch (e) {}
    }
    if (lastSavedSnapshots.ecrOfficeStaff) {
      try { state.ecrOfficeStaff = JSON.parse(lastSavedSnapshots.ecrOfficeStaff); } catch (e) {}
    }
    ecrDirtyCount = 0;
  } else if (moduleName === 'esic') {
    if (lastSavedSnapshots.esicSheets) {
      try { state.esicSheets = JSON.parse(lastSavedSnapshots.esicSheets); } catch (e) {}
    }
    if (lastSavedSnapshots.esicOfficeStaff) {
      try { state.esicOfficeStaff = JSON.parse(lastSavedSnapshots.esicOfficeStaff); } catch (e) {}
    }
    esicDirtyCount = 0;
  } else if (moduleName === 'roster') {
    if (lastSavedSnapshots.shiftRosters) {
      try { state.shiftRosters = JSON.parse(lastSavedSnapshots.shiftRosters); } catch (e) {}
    }
    rosterDirtyCount = 0;
  }
  renderLatestChangeHeaderPill();
  if (!silent) {
    renderMain();
    showToast('Changes undone (unchanged) — reverted to last saved state.', 'info');
  }
}

function guardUnsavedChanges(actionText, proceedFn, onStayFn = null) {
  if (!hasUnsavedWorkOnCurrentTab()) {
    if (typeof proceedFn === 'function') proceedFn();
    return;
  }
  const info = getUnsavedInfoForCurrentTab();
  pendingUnsavedAction = { proceedFn, onStayFn, module: info.module };
  const sumEl = document.getElementById('unsaved-modal-summary');
  const descEl = document.getElementById('unsaved-modal-desc');
  if (sumEl) {
    sumEl.textContent = `You have ${info.count} unsaved change${info.count === 1 ? '' : 's'} on ${info.label}.`;
  }
  if (descEl) {
    descEl.textContent = `Before you ${actionText}, choose whether to Save your changes, Don't Save (undo / revert changes back to last saved), or Stay on this page.`;
  }
  openModal('modal-unsaved-changes');
}

function resolveUnsavedModal(choice) {
  const pending = pendingUnsavedAction;
  pendingUnsavedAction = null;
  closeModal('modal-unsaved-changes');
  if (!pending) return;

  if (choice === 'save') {
    saveAllUnsavedOnCurrentTab(true);
    showToast('Changes saved successfully!', 'success');
    if (typeof pending.proceedFn === 'function') pending.proceedFn();
  } else if (choice === 'discard') {
    discardUnsavedChanges(pending.module, true);
    showToast('Unsaved changes discarded (reverted to last saved).', 'info');
    if (typeof pending.proceedFn === 'function') pending.proceedFn();
  } else {
    // Stay on page
    if (typeof pending.onStayFn === 'function') pending.onStayFn();
  }
}

function switchTab(tab) {
  if (!hasModulePermission(tab, currentUser)) {
    showToast('This module is not enabled in your account permissions. Contact Dehri HQ Admin.', 'error');
    return;
  }
  if (tab === activeTab) {
    closeMobileSidebar();
    return;
  }
  guardUnsavedChanges('leave this page', () => {
    activeTab = tab;
    savePortalSession();
    closeMobileSidebar();
    renderSidebar();
    renderMain();
  });
}
function toggleSidebar() {
  document.getElementById('portal-sidebar').classList.toggle('-translate-x-full');
  document.getElementById('sidebar-backdrop').classList.toggle('hidden');
}
function closeMobileSidebar() {
  document.getElementById('portal-sidebar').classList.add('-translate-x-full');
  document.getElementById('sidebar-backdrop').classList.add('hidden');
}

function renderMain(opts = {}) {
  const isTabSwitch = Boolean(opts.animate) || (__ncssLastRenderedTab !== activeTab);
  const refreshChrome = isTabSwitch || Boolean(opts.refreshChrome);

  // Preserve ALL scrollable table positions & window scroll so in-page edits NEVER jump or blink!
  const prevAttScroll = document.getElementById('attendance-table-scroll')?.scrollLeft || 0;
  const prevPayScroll = document.getElementById('payment-table-scroll')?.scrollLeft || 0;
  const prevEcrScroll = document.getElementById('ecr-table-scroll')?.scrollLeft || 0;
  const prevEsicScroll = document.getElementById('esic-table-scroll')?.scrollLeft || 0;
  const prevWinY = window.scrollY;

  Object.values(activeCharts).forEach(c => c && c.destroy());
  activeCharts = {};

  const mc = document.getElementById('main-content');
  if (mc) {
    if (isTabSwitch) {
      mc.classList.remove('ncss-page-enter');
      void mc.offsetWidth;
      mc.classList.add('ncss-page-enter');
    } else {
      mc.classList.remove('ncss-page-enter');
    }
  }
  if (!hasModulePermission(activeTab, currentUser)) {
    activeTab = getDefaultTabForUser(currentUser);
  }
  __ncssLastRenderedTab = activeTab;

  if (activeTab === 'dashboard') renderCommandDashboardPage();
  else if (activeTab === 'attendance') renderAttendanceModule();
  else if (activeTab === 'roster') renderShiftRosterPage();
  else if (activeTab === 'inventory') renderUniformInventoryPage();
  else if (activeTab === 'pnl') renderMultiSitePnLPage();
  else if (activeTab === 'audit') renderAuditTrailPage();
  else if (activeTab === 'inquiries') renderInquiriesModule();
  else if (activeTab === 'payment') renderPaymentSheetPage();
  else if (activeTab === 'ecr') renderEcrGeneratorPage();
  else if (activeTab === 'esic') renderEsicGeneratorPage();
  else if (activeTab === 'advance') renderAdvancePaymentPage();
  else if (activeTab === 'guards') renderGuardDirectoryPage();
  else if (activeTab === 'invoices') renderInvoicesModule();
  else if (activeTab === 'site_payments') renderSitePaymentTrackerModule();
  else if (activeTab === 'request_letter') renderRequestLetterPage();
  else if (activeTab === 'send_updates') renderSendUpdatesPage();
  else if (activeTab === 'summary') renderSummaryModule();
  else if (activeTab === 'sites') renderSitesSetupModule();
  else if (activeTab === 'users') renderUsersModule();

  if (refreshChrome) {
    renderAdminBranchSwitcher();
    updateComplianceAlertsBadge();
    renderMobileBottomNav();
    safeIcons();
  } else {
    // Fast path for in-page edits: only hydrate icons inside #main-content!
    safeIcons(mc);
  }

  // Restore horizontal table scroll positions & vertical window scroll cleanly!
  const attEl = document.getElementById('attendance-table-scroll');
  if (attEl && prevAttScroll > 0) attEl.scrollLeft = prevAttScroll;
  const payEl = document.getElementById('payment-table-scroll');
  if (payEl && prevPayScroll > 0) payEl.scrollLeft = prevPayScroll;
  const ecrEl = document.getElementById('ecr-table-scroll');
  if (ecrEl && prevEcrScroll > 0) ecrEl.scrollLeft = prevEcrScroll;
  const esicEl = document.getElementById('esic-table-scroll');
  if (esicEl && prevEsicScroll > 0) esicEl.scrollLeft = prevEsicScroll;
  if (!isTabSwitch && prevWinY > 0) {
    window.scrollTo(0, prevWinY);
  }
}
