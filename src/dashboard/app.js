'use strict';
(function () {
  const DAY = 86400000;
  const T = {
    ar: {
      title: 'لوحة تحكم Autorado_Boost', loginTitle: 'لوحة التحكم', email: 'الإيميل', password: 'الباسورد', signin: 'دخول', signout: 'خروج',
      showPw: 'إظهار/إخفاء الباسورد', theme: 'تبديل المظهر', search: 'بحث بالإيميل أو المتجر أو الملاحظة...', newUser: '+ حساب جديد',
      account: 'الحساب', store: 'المتجر', games: 'الألعاب', sub: 'الاشتراك', device: 'الجهاز', status: 'الحالة', actions: 'إجراءات',
      sort: 'ترتيب', refresh: 'تحديث', all: 'كل الحسابات', online: 'متصل الآن', soon: 'ينتهي قريباً', expired: 'منتهي', disabledV: 'معطّل',
      active: 'نشط', permanent: 'دائم', untilDate: 'حتى تاريخ', fromToday: 'من اليوم', storeName: 'اسم حساب البائع على Eldorado',
      storeHint: 'البوت يعمل فقط على هذا الاسم (غير حساس لحالة الأحرف).', note: 'ملاحظة', disabled: 'الحساب معطّل (لا يستطيع الدخول)',
      cancel: 'إلغاء', save: 'حفظ', gen: 'توليد', close: 'إغلاق', edit: 'تعديل', more: 'المزيد', selectAll: 'تحديد الكل', selectNone: 'إلغاء التحديد',
      createTitle: 'حساب جديد', editTitle: 'تعديل الحساب', pwCreate: 'الباسورد (احفظه وأرسله للمستخدم)', pwEdit: 'باسورد جديد (اتركه فارغاً بدون تغيير)',
      noDevice: 'غير متصل', idle: 'خامل', seen: 'آخر نشاط', today: 'اليوم', left: 'متبقي', ago: 'منذ', ended: 'انتهى منذ', never: 'بدون جهاز',
      extend: 'تمديد الاشتراك', plus7: '+7 أيام', plus30: '+30 يوماً', plus365: '+365 يوماً', enable: 'تفعيل الحساب', disable: 'تعطيل الحساب',
      kick: 'تسجيل خروج الجهاز', resetPw: 'إعادة تعيين الباسورد', copyEmail: 'نسخ الإيميل', del: 'حذف الحساب',
      saved: 'تم الحفظ', created: 'تم إنشاء الحساب', kicked: 'تم تسجيل خروج الجهاز', deleted: 'تم حذف الحساب', extended: 'تم تمديد الاشتراك حتى',
      enabledT: 'تم تفعيل الحساب', disabledT: 'تم تعطيل الحساب', copied: 'تم النسخ', copyFail: 'تعذّر النسخ',
      delTitle: 'حذف الحساب نهائياً؟', delText: 'سيُحذف الحساب ولا يمكن التراجع.', kickTitle: 'تسجيل خروج الجهاز؟', kickText: 'سيتوقف البوت على الجهاز المتصل فوراً.',
      resetTitle: 'إعادة تعيين الباسورد؟', resetText: 'سيُولَّد باسورد جديد ويُسجَّل خروج الجهاز الحالي.', disTitle: 'تعطيل الحساب؟', disText: 'سيُسجَّل خروج الجهاز ولن يستطيع الدخول.',
      credsNew: 'بيانات الحساب', credsReset: 'الباسورد الجديد', credsNote: 'الباسورد يظهر مرة واحدة فقط. انسخه وأرسله للمستخدم الآن.', copyAll: 'نسخ البيانات',
      kEmail: 'الإيميل', kPass: 'الباسورد', kStore: 'المتجر', kGames: 'الألعاب', kSub: 'الاشتراك',
      sNew: 'الأحدث أولاً', sEmail: 'الإيميل (أ-ي)', sExpiry: 'الأقرب انتهاءً', sSeen: 'آخر نشاط', gAll: 'كل الألعاب',
      total: 'كل الحسابات', activeN: 'نشط', expiredN: 'منتهي', soonN: 'ينتهي خلال 7 أيام', onlineN: 'أجهزة متصلة',
      subAll: 'إدارة الحسابات والاشتراكات والأجهزة', results: 'نتيجة', emptyT: 'لا توجد حسابات', emptyS: 'أنشئ أول حساب من زر «حساب جديد».',
      emptyF: 'لا نتائج مطابقة', emptyFS: 'غيّر البحث أو الفلتر.', loadFail: 'تعذّر تحميل البيانات', noGames: 'لم تختر أي لعبة: لن يستطيع الحساب تفعيل أي لعبة.',
      vEmail: 'أدخل إيميل صحيحاً', vPw: 'الباسورد من 8 إلى 72 حرفاً', vStore: 'اسم المتجر من 2 إلى 64 حرفاً', vDate: 'اختر تاريخ الانتهاء', vDup: 'يوجد حساب بهذا الإيميل',
      wrong: 'بيانات الدخول غير صحيحة', tooMany: 'محاولات كثيرة، حاول لاحقاً', session: 'انتهت الجلسة، سجّل الدخول مرة أخرى', netErr: 'تعذّر الاتصال بالسيرفر',
      bans: 'الحسابات المحظورة', releases: 'الإصدارات', banSub: 'حسابات تم حظرها تلقائياً بسبب تعديل ملفات الإضافة', banned: 'محظور',
      banDesc: 'تم تعديل ملفات الإضافة (File change)', banFiles: 'الملفات المتغيّرة', banNoFiles: 'لم تُرسل الإضافة أسماء الملفات', banVer: 'الإصدار',
      banLogin: 'عند تسجيل الدخول', banSession: 'أثناء الجلسة', banDev: 'الجهاز', newBadge: 'جديد', keptBadge: 'تم الإبقاء على الحظر', cairo: 'توقيت القاهرة',
      unban: 'فك الحظر', keepBan: 'إبقاء الحظر', unbanTitle: 'فك حظر هذا الحساب؟', unbanText: 'سيستطيع الدخول إذا كانت ملفاته سليمة. إن كانت لا تزال معدّلة سيُحظر مرة أخرى فوراً.',
      unbanned: 'تم فك الحظر', kept: 'تم الإبقاء على الحظر', noBans: 'لا توجد حسابات محظورة', noBansS: 'سيظهر هنا أي حساب يعدّل ملفات الإضافة.',
      history: 'السجل', evBan: 'حظر', evUnban: 'فك حظر', evKeep: 'إبقاء الحظر', newBan: 'حساب جديد تم حظره بسبب تعديل الملفات', kChanged: 'معدّل', kMissing: 'ناقص', kExtra: 'زائد',
      relVersion: 'الإصدار', relHash: 'البصمة', relFiles: 'الملفات', relDate: 'تاريخ التسجيل', regRelease: 'تسجيل إصدار', relHelp: 'ارفع أو الصق ملف dist/integrity.json الناتج عن npm run release.',
      relNote: 'الإصدارات المسجّلة هي النسخ الرسمية. أي إصدار غير مسجّل يُرفض دخوله بدون حظر.', relDel: 'حذف', pTitle: 'فرض التحديث', pForce: 'فرض التحديث (منع الإصدارات القديمة)', pOlder: 'عدد الإصدارات القديمة المسموحة', pSaved: 'تم حفظ سياسة التحديث',
      pOff: 'متوقف: كل الإصدارات المسجّلة تعمل.', pNone: 'لا توجد إصدارات مسجّلة بعد.', stLatest: 'الأحدث', stAllowed: 'مسموح', stBlocked: 'محظور من الدخول (يجب التحديث)', relDelT: 'حذف هذا الإصدار؟', relDelX: 'سيُرفض الدخول بهذا الإصدار (VERSION_UNKNOWN) حتى تسجّله من جديد.',
      relOk: 'تم تسجيل الإصدار', relSame: 'الإصدار مسجّل بنفس البصمة', relExists: 'هذا الإصدار مسجّل بملفات مختلفة. احذفه أولاً أو غيّر رقم الإصدار', relBadJson: 'JSON غير صالح', relEmptyT: 'لا توجد إصدارات مسجّلة', relEmptyS: 'سجّل أول إصدار رسمي قبل تفعيل الفحص.',
    },
    en: {
      title: 'Autorado_Boost Admin', loginTitle: 'Admin dashboard', email: 'Email', password: 'Password', signin: 'Sign in', signout: 'Sign out',
      showPw: 'Show/hide password', theme: 'Toggle theme', search: 'Search email, store or note...', newUser: '+ New account',
      account: 'Account', store: 'Store', games: 'Games', sub: 'Subscription', device: 'Device', status: 'Status', actions: 'Actions',
      sort: 'Sort', refresh: 'Refresh', all: 'All accounts', online: 'Online now', soon: 'Expiring soon', expired: 'Expired', disabledV: 'Disabled',
      active: 'Active', permanent: 'Permanent', untilDate: 'Until date', fromToday: 'from today', storeName: 'Eldorado seller store name',
      storeHint: 'The bot only works for this store name (case-insensitive).', note: 'Note', disabled: 'Account disabled (cannot log in)',
      cancel: 'Cancel', save: 'Save', gen: 'Generate', close: 'Close', edit: 'Edit', more: 'More', selectAll: 'Select all', selectNone: 'Clear',
      createTitle: 'New account', editTitle: 'Edit account', pwCreate: 'Password (save it and send it to the user)', pwEdit: 'New password (leave empty to keep)',
      noDevice: 'Not connected', idle: 'Idle', seen: 'Last seen', today: 'today', left: 'left', ago: 'ago', ended: 'ended', never: 'No device',
      extend: 'Extend subscription', plus7: '+7 days', plus30: '+30 days', plus365: '+365 days', enable: 'Enable account', disable: 'Disable account',
      kick: 'Force logout device', resetPw: 'Reset password', copyEmail: 'Copy email', del: 'Delete account',
      saved: 'Saved', created: 'Account created', kicked: 'Device logged out', deleted: 'Account deleted', extended: 'Extended until',
      enabledT: 'Account enabled', disabledT: 'Account disabled', copied: 'Copied', copyFail: 'Copy failed',
      delTitle: 'Delete this account permanently?', delText: 'The account is removed and this cannot be undone.', kickTitle: 'Force logout this device?', kickText: 'The bot on the connected device stops immediately.',
      resetTitle: 'Reset the password?', resetText: 'A new password is generated and the current device is logged out.', disTitle: 'Disable this account?', disText: 'The device is logged out and cannot log in again.',
      credsNew: 'Account details', credsReset: 'New password', credsNote: 'The password is shown only once. Copy it and send it to the user now.', copyAll: 'Copy details',
      kEmail: 'Email', kPass: 'Password', kStore: 'Store', kGames: 'Games', kSub: 'Subscription',
      sNew: 'Newest first', sEmail: 'Email (A-Z)', sExpiry: 'Expiring soonest', sSeen: 'Recent activity', gAll: 'All games',
      total: 'Total accounts', activeN: 'Active', expiredN: 'Expired', soonN: 'Expiring in 7 days', onlineN: 'Online devices',
      subAll: 'Manage accounts, subscriptions and devices', results: 'results', emptyT: 'No accounts yet', emptyS: 'Create the first one with "New account".',
      emptyF: 'No matching accounts', emptyFS: 'Change the search or filter.', loadFail: 'Could not load data', noGames: 'No game selected: this account cannot activate any game.',
      vEmail: 'Enter a valid email', vPw: 'Password must be 8-72 characters', vStore: 'Store name must be 2-64 characters', vDate: 'Pick an expiry date', vDup: 'An account with this email already exists',
      wrong: 'Wrong email or password', tooMany: 'Too many attempts, try later', session: 'Session ended, sign in again', netErr: 'Cannot reach the server',
      bans: 'Banned accounts', releases: 'Releases', banSub: 'Accounts auto-banned for modifying the extension files', banned: 'Banned',
      banDesc: 'Extension files were modified (file change)', banFiles: 'Changed files', banNoFiles: 'The extension did not send file names', banVer: 'Version',
      banLogin: 'at login', banSession: 'during a session', banDev: 'Device', newBadge: 'New', keptBadge: 'Kept banned', cairo: 'Cairo time',
      unban: 'Unban', keepBan: 'Keep banned', unbanTitle: 'Unban this account?', unbanText: 'It can log in again if its files are intact. If they are still modified it is banned again immediately.',
      unbanned: 'Account unbanned', kept: 'Kept banned', noBans: 'No banned accounts', noBansS: 'Any account that modifies the extension files shows up here.',
      history: 'History', evBan: 'Banned', evUnban: 'Unbanned', evKeep: 'Kept banned', newBan: 'New account banned for modified files', kChanged: 'changed', kMissing: 'missing', kExtra: 'extra',
      relVersion: 'Version', relHash: 'Hash', relFiles: 'Files', relDate: 'Registered', regRelease: 'Register release', relHelp: 'Upload or paste dist/integrity.json produced by npm run release.',
      relNote: 'Registered releases are the official builds. An unregistered version is refused without a ban.', relDel: 'Delete', pTitle: 'Forced update', pForce: 'Force update (block old versions)', pOlder: 'Allowed older versions', pSaved: 'Update policy saved',
      pOff: 'Off: every registered version works.', pNone: 'No releases registered yet.', stLatest: 'Latest', stAllowed: 'Allowed', stBlocked: 'Blocked (must update)', relDelT: 'Delete this release?', relDelX: 'Logins with this version are refused (VERSION_UNKNOWN) until you register it again.',
      relOk: 'Release registered', relSame: 'Already registered with the same hash', relExists: 'This version is registered with different files. Delete it first or bump the version', relBadJson: 'Invalid JSON', relEmptyT: 'No releases registered', relEmptyS: 'Register the first official release before enforcing the check.',
    },
  };
  const ONLINE_MS = 10 * 60 * 1000;
  const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/;
  const $ = (id) => document.getElementById(id);
  let lang = localStorage.getItem('lang') === 'en' ? 'en' : 'ar';
  let theme = localStorage.getItem('theme') || '';
  const t = (k) => T[lang][k] || k;
  const S = { users: [], games: [], bans: [], unseen: 0, releases: null, events: [], view: 'all', q: '', game: '', sort: 'new', loaded: false, version: '' };
  let editingId = null, menuFor = null, pollTimer = null;

  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  // ---------- theme / language ----------
  function darkNow() { return theme ? theme === 'dark' : !matchMedia('(prefers-color-scheme: light)').matches; }
  function applyTheme() {
    if (theme) document.documentElement.dataset.theme = theme; else delete document.documentElement.dataset.theme;
    const dark = darkNow();
    document.querySelectorAll('.js-logo').forEach((i) => { i.src = '/admin/assets/' + (dark ? 'lockup-on-dark.svg' : 'lockup-on-light.svg'); });
    $('themeBtn').textContent = dark ? '☀' : '☾';
    document.querySelector('meta[name=theme-color]').content = dark ? '#0B1020' : '#F4F6FB';
  }
  function applyLang() {
    document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.querySelectorAll('[data-i18n]').forEach((e) => { e.textContent = t(e.dataset.i18n); });
    document.querySelectorAll('[data-i18n-ph]').forEach((e) => { e.placeholder = t(e.dataset.i18nPh); });
    document.querySelectorAll('[data-i18n-aria]').forEach((e) => { e.setAttribute('aria-label', t(e.dataset.i18nAria)); e.title = t(e.dataset.i18nAria); });
    $('langBtn').textContent = lang === 'ar' ? 'EN' : 'عربي';
    $('sortSel').textContent = '';
    [['new', 'sNew'], ['email', 'sEmail'], ['expiry', 'sExpiry'], ['seen', 'sSeen']].forEach(([v, k]) => { const o = el('option', '', t(k)); o.value = v; $('sortSel').append(o); });
    $('sortSel').value = S.sort;
    fillGameFilter();
    document.title = t('title');
  }
  function fillGameFilter() {
    const s = $('gameFilter'); s.textContent = '';
    const a = el('option', '', t('gAll')); a.value = ''; s.append(a);
    S.games.forEach((g) => { const o = el('option', '', g.name); o.value = g.id; s.append(o); });
    s.value = S.game;
  }

  // ---------- helpers ----------
  const endMs = (u) => (u.expiresAt ? Date.parse(u.expiresAt + 'T23:59:59.999Z') : null);
  const daysLeft = (u) => { const e = endMs(u); return e == null ? null : Math.floor((e - Date.now()) / DAY); };
  const isOnline = (u) => !!(u.device && u.device.lastSeen && Date.now() - Date.parse(u.device.lastSeen) < ONLINE_MS);
  function statusOf(u) {
    if (u.banned) return 'banned';
    if (u.disabled) return 'off';
    if (u.expired) return 'expired';
    const d = daysLeft(u);
    if (!u.permanent && d != null && d <= 7) return 'soon';
    return 'active';
  }
  const rtf = () => new Intl.RelativeTimeFormat(lang === 'ar' ? 'ar' : 'en', { numeric: 'auto', style: 'short' });
  function ago(iso) {
    if (!iso) return '';
    const s = Math.round((Date.parse(iso) - Date.now()) / 1000), a = Math.abs(s), f = rtf();
    if (a < 45) return f.format(0, 'second');
    if (a < 3600) return f.format(Math.round(s / 60), 'minute');
    if (a < 86400) return f.format(Math.round(s / 3600), 'hour');
    return f.format(Math.round(s / 86400), 'day');
  }
  const ymd = (ms) => new Date(ms).toISOString().slice(0, 10);
  const nfmt = (n) => new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en').format(n);
  function subText(u) {
    if (u.permanent) return { main: t('permanent'), sub: '', cls: '' };
    const d = daysLeft(u);
    if (u.expired) { const n = Math.max(1, Math.ceil((Date.now() - endMs(u)) / DAY)); return { main: u.expiresAt, sub: lang === 'ar' ? `${t('ended')} ${nfmt(n)} يوم` : `${t('ended')} ${n}d ${t('ago')}`, cls: 'bad' }; }
    if (d === 0) return { main: u.expiresAt, sub: t('today'), cls: 'warn' };
    return { main: u.expiresAt, sub: lang === 'ar' ? `${t('left')} ${nfmt(d)} يوم` : `${d}d ${t('left')}`, cls: d <= 7 ? 'warn' : '' };
  }
  function extendedDate(u, days) {
    const base = Math.max(Date.now(), u.permanent ? 0 : (endMs(u) || 0));
    return ymd(base + days * DAY);
  }
  function genPw() {
    const a = new Uint8Array(14); crypto.getRandomValues(a);
    const cs = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    return Array.from(a, (x) => cs[x % cs.length]).join('');
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); toast(t('copied')); }
    catch (e) {
      const ta = document.createElement('textarea'); ta.value = text; document.body.append(ta); ta.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (e2) { ok = false; }
      ta.remove(); toast(ok ? t('copied') : t('copyFail'), !ok);
    }
  }
  function toast(msg, isErr) {
    const e = el('div', 'toast' + (isErr ? ' err' : ''), msg); $('toasts').append(e);
    setTimeout(() => e.remove(), isErr ? 5000 : 2800);
  }

  async function api(method, url, body) {
    let r;
    try {
      r = await fetch('/admin/api' + url, { method, credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'dashboard' }, body: body ? JSON.stringify(body) : undefined });
    } catch (e) { const er = new Error(t('netErr')); er.status = 0; throw er; }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      const er = new Error(j.message || 'Error'); er.status = r.status; er.code = j.code;
      if (r.status === 401 && S.loaded) { S.loaded = false; stopPoll(); show('login'); toast(t('session'), true); }
      throw er;
    }
    return j;
  }
  const show = (v) => { $('login').classList.toggle('hidden', v !== 'login'); $('app').classList.toggle('hidden', v !== 'app'); };

  // ---------- data ----------
  async function load(silent) {
    if (!silent && !S.loaded) renderSkeleton();
    try {
      const [m, u, bn] = await Promise.all([api('GET', '/meta'), api('GET', '/users'), api('GET', '/bans')]);
      S.games = m.games; S.users = u.users; if (m.version) S.version = m.version;
      if (S.loaded && bn.unseen > S.unseen) toast(t('newBan'), true);
      S.bans = bn.bans; S.unseen = bn.unseen; document.title = (S.unseen ? `(${S.unseen}) ` : '') + t('title');
      if (!S.loaded) fillGameFilter();
      S.loaded = true; render();
    } catch (e) {
      if (e.status === 401) throw e;
      if (!silent) { $('rows').textContent = ''; showEmpty(t('loadFail'), e.message); }
      if (!S.loaded) throw e;
    }
  }
  function startPoll() { stopPoll(); pollTimer = setInterval(() => { if (!document.hidden && S.loaded) load(true).catch(() => {}); }, 30000); }
  function stopPoll() { clearInterval(pollTimer); pollTimer = null; }

  // ---------- render ----------
  const VIEWS = [['all', 'all'], ['online', 'online'], ['soon', 'soon'], ['expired', 'expired'], ['off', 'disabledV'], ['bans', 'bans'], ['releases', 'releases']];
  const isAcctView = () => S.view !== 'bans' && S.view !== 'releases';
  function matchView(u, v) {
    if (v === 'all') return true;
    if (v === 'online') return isOnline(u);
    if (v === 'off') return u.disabled;
    return statusOf(u) === v;
  }
  function render() {
    const us = S.users;
    const counts = {}; VIEWS.forEach(([v]) => { counts[v] = us.filter((u) => matchView(u, v)).length; });
    counts.bans = S.bans.length; counts.releases = S.releases ? S.releases.length : '';
    $('ver').textContent = S.version ? 'v' + S.version : '';
    // nav
    const nav = $('nav'); nav.textContent = '';
    VIEWS.forEach(([v, k]) => {
      const b = el('button'); b.type = 'button'; b.setAttribute('aria-current', String(S.view === v));
      b.append(el('span', '', t(k)), el('span', 'n' + ((v === 'soon' && counts[v]) || (v === 'bans' && S.unseen) ? ' alert' : ''), v === 'releases' && counts[v] === '' ? '·' : nfmt(counts[v])));
      b.onclick = () => { S.view = v; if (v === 'bans') { seenPosted = false; S.eventsLoaded = false; } render(); };
      nav.append(b);
      if (v === 'off') nav.append(el('hr'));
    });
    $('pageTitle').textContent = t(VIEWS.find(([v]) => v === S.view)[1]);
    $('pageSub').textContent = S.view === 'bans' ? t('banSub') : S.view === 'releases' ? t('relNote') : t('subAll');
    const acct = isAcctView();
    ['stats', 'acctPanel'].forEach((id) => $(id).classList.toggle('hidden', !acct));
    $('bansPanel').classList.toggle('hidden', S.view !== 'bans'); $('relPanel').classList.toggle('hidden', S.view !== 'releases');
    $('newBtn').classList.toggle('hidden', !acct); document.querySelector('.search').classList.toggle('hidden', !acct);
    if (S.view === 'bans') { renderBans(); return; }
    if (S.view === 'releases') { renderReleases(); return; }
    // stats
    const st = $('stats'); st.textContent = '';
    const act = us.filter((u) => statusOf(u) === 'active' || statusOf(u) === 'soon').length;
    [['total', us.length, '', 'all'], ['activeN', act, 'ok', 'all'], ['soonN', counts.soon, counts.soon ? 'warn' : '', 'soon'], ['expiredN', counts.expired, counts.expired ? 'bad' : '', 'expired'], ['onlineN', counts.online, 'ok', 'online']]
      .forEach(([k, n, cls, v]) => {
        const b = el('button', 'stat ' + cls); b.type = 'button'; b.append(el('b', '', nfmt(n)), el('span', '', t(k)));
        b.onclick = () => { S.view = v; render(); }; st.append(b);
      });
    // rows
    const q = S.q.trim().toLowerCase();
    let list = us.filter((u) => matchView(u, S.view) && (!S.game || u.games.includes(S.game)) && (!q || (u.email + ' ' + u.storeName + ' ' + u.note).toLowerCase().includes(q)));
    list = list.slice().sort((a, b) => {
      if (S.sort === 'email') return a.email.localeCompare(b.email);
      if (S.sort === 'expiry') { const x = a.permanent ? Infinity : endMs(a) ?? Infinity, y = b.permanent ? Infinity : endMs(b) ?? Infinity; return x - y; }
      if (S.sort === 'seen') return (Date.parse(b.device?.lastSeen || b.lastLoginAt || 0) || 0) - (Date.parse(a.device?.lastSeen || a.lastLoginAt || 0) || 0);
      return (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0);
    });
    $('count').textContent = `${nfmt(list.length)} ${t('results')}`;
    const body = $('rows'); body.textContent = '';
    if (!list.length) { showEmpty(us.length ? t('emptyF') : t('emptyT'), us.length ? t('emptyFS') : t('emptyS')); return; }
    $('empty').classList.add('hidden'); $('tbl').classList.remove('hidden');
    list.forEach((u) => body.append(row(u)));
  }
  function showEmpty(a, b) {
    const e = $('empty'); e.textContent = ''; e.append(el('b', '', a), el('span', '', b)); e.classList.remove('hidden');
    $('tbl').classList.add('hidden');
  }
  function renderSkeleton() {
    $('empty').classList.add('hidden'); $('tbl').classList.remove('hidden');
    const b = $('rows'); b.textContent = '';
    for (let i = 0; i < 4; i++) { const tr = el('tr', 'skel'); for (let c = 0; c < 7; c++) { const td = el('td'); td.append(el('i')); tr.append(td); } b.append(tr); }
  }
  function cell(label, cls) { const td = el('td', cls || ''); td.dataset.label = label; return td; }
  function row(u) {
    const tr = el('tr');
    const c1 = cell(t('account'), 'acct'); c1.append(el('b', '', u.email)); if (u.note) c1.append(el('small', '', u.note));
    const c2 = cell(t('store')); c2.append(el('span', '', u.storeName));
    const c3 = cell(t('games'));
    const gw = el('div'); if (u.games.length) u.games.forEach((g) => gw.append(el('span', 'chip', g))); else gw.append(el('span', 'mut', '—')); c3.append(gw);
    const c4 = cell(t('sub')); const s = subText(u); const sw = el('div');
    sw.append(el('div', '', s.main)); if (s.sub) sw.append(el('small', 'left ' + s.cls, s.sub)); c4.append(sw);
    const c5 = cell(t('device')); const dv = el('div', 'dev');
    if (u.device) {
      const on = isOnline(u); const dw = el('div');
      dv.append(el('span', 'dot' + (on ? ' on' : '')));
      dw.append(el('div', '', u.device.name || '—'), el('small', '', (on ? '' : t('idle') + ' · ') + t('seen') + ' ' + ago(u.device.lastSeen)));
      dv.append(dw);
    } else { dv.append(el('span', 'dot'), el('span', 'mut', t('noDevice'))); }
    c5.append(dv);
    const st = statusOf(u); const c6 = cell(t('status'));
    c6.append(el('span', 'badge ' + ({ off: 'off', banned: 'bad', expired: 'bad', soon: 'warn', active: 'ok' })[st], st === 'banned' ? t('banned') : st === 'off' ? t('disabledV') : st === 'expired' ? t('expired') : st === 'soon' ? t('soon') : t('active')));
    const c7 = cell(t('actions'), 'acts-cell'); const a = el('div', 'acts');
    const be = el('button', 'btn small', t('edit')); be.type = 'button'; be.onclick = () => openForm(u);
    const bm = el('button', 'btn small', '⋯'); bm.type = 'button'; bm.setAttribute('aria-label', t('more')); bm.setAttribute('aria-haspopup', 'menu');
    bm.onclick = (ev) => { ev.stopPropagation(); openMenu(bm, u); };
    a.append(be, bm); c7.append(a);
    tr.append(c1, c2, c3, c4, c5, c6, c7); return tr;
  }

  // ---------- kebab menu ----------
  function closeMenu() { $('menu').classList.add('hidden'); menuFor = null; }
  function openMenu(btn, u) {
    if (menuFor === u.id) { closeMenu(); return; }
    menuFor = u.id; const m = $('menu'); m.textContent = '';
    const item = (label, fn, o = {}) => { const b = el('button', o.danger ? 'danger' : '', label); b.type = 'button'; b.setAttribute('role', 'menuitem'); b.disabled = !!o.disabled; b.onclick = () => { closeMenu(); fn(); }; m.append(b); };
    item(t('edit'), () => openForm(u));
    if (!u.permanent) {
      m.append(el('div', 'lbl', t('extend')));
      [[7, 'plus7'], [30, 'plus30'], [365, 'plus365']].forEach(([d, k]) => item(t(k), () => extend(u, d)));
    }
    m.append(el('hr'));
    if (u.banned) item(t('unban'), () => unban({ id: u.id, email: u.email }));
    item(u.disabled ? t('enable') : t('disable'), () => toggleActive(u));
    item(t('kick'), () => kick(u), { disabled: !u.device });
    item(t('resetPw'), () => resetPw(u));
    item(t('copyEmail'), () => copy(u.email));
    m.append(el('hr'));
    item(t('del'), () => del(u), { danger: true });
    m.classList.remove('hidden');
    const r = btn.getBoundingClientRect(), w = m.offsetWidth, h = m.offsetHeight;
    let left = r.right - w; left = Math.max(8, Math.min(left, innerWidth - w - 8));
    let top = r.bottom + 6; if (top + h > innerHeight - 8) top = Math.max(8, r.top - h - 6);
    m.style.left = left + 'px'; m.style.top = top + 'px';
    const f = m.querySelector('button:not(:disabled)'); if (f) f.focus();
  }
  document.addEventListener('click', (e) => { if (!e.target.closest('#menu')) closeMenu(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
  addEventListener('scroll', closeMenu, true); addEventListener('resize', closeMenu);

  // ---------- confirm ----------
  function confirmBox(title, text, yes, danger) {
    return new Promise((res) => {
      const d = $('confirm'); $('cTitle').textContent = title; $('cText').textContent = text;
      const y = $('cYes'); y.textContent = yes; y.className = 'btn ' + (danger ? 'danger' : 'primary');
      const done = (v) => { d.close(); res(v); };
      y.onclick = () => done(true); $('cNo').onclick = () => done(false);
      d.oncancel = () => res(false); d.onclick = (e) => { if (e.target === d) done(false); };
      d.showModal(); $('cNo').focus();
    });
  }

  // ---------- credentials ----------
  function showCreds(u, password, title) {
    $('kTitle').textContent = title;
    const box = $('kBox'); box.textContent = '';
    const rows = [[t('kEmail'), u.email, 'mono'], [t('kPass'), password, 'mono'], [t('kStore'), u.storeName, ''], [t('kGames'), u.games.join(', ') || '—', ''],
      [t('kSub'), u.permanent ? t('permanent') : u.expiresAt, '']];
    rows.forEach(([k, v, c]) => { box.append(el('dt', '', k), el('dd', c, v)); });
    const txt = rows.map(([k, v]) => `${k}: ${v}`).join('\n');
    $('kCopy').onclick = () => copy(txt); $('kClose').onclick = () => $('creds').close();
    $('creds').showModal(); $('kCopy').focus();
  }

  // ---------- quick actions ----------
  async function extend(u, days) {
    const date = extendedDate(u, days);
    try { await api('PATCH', `/users/${u.id}`, { expiresAt: date, permanent: false }); toast(`${t('extended')} ${date}`); await load(true); } catch (e) { toast(e.message, true); }
  }
  async function toggleActive(u) {
    if (!u.disabled && !(await confirmBox(t('disTitle'), t('disText') + '\n' + u.email, t('disable'), true))) return;
    try { await api('PATCH', `/users/${u.id}`, { disabled: !u.disabled }); toast(u.disabled ? t('enabledT') : t('disabledT')); await load(true); } catch (e) { toast(e.message, true); }
  }
  async function kick(u) {
    if (!(await confirmBox(t('kickTitle'), t('kickText') + '\n' + u.email, t('kick'), true))) return;
    try { await api('POST', `/users/${u.id}/logout`); toast(t('kicked')); await load(true); } catch (e) { toast(e.message, true); }
  }
  async function del(u) {
    if (!(await confirmBox(t('delTitle'), t('delText') + '\n' + u.email, t('del'), true))) return;
    try { await api('DELETE', `/users/${u.id}`); toast(t('deleted')); await load(true); } catch (e) { toast(e.message, true); }
  }
  async function resetPw(u) {
    if (!(await confirmBox(t('resetTitle'), t('resetText') + '\n' + u.email, t('resetPw'), false))) return;
    const pw = genPw();
    try { const r = await api('PATCH', `/users/${u.id}`, { password: pw }); showCreds(r.user, pw, t('credsReset')); await load(true); } catch (e) { toast(e.message, true); }
  }

  // ---------- drawer form ----------
  const form = () => $('userForm');
  const subtype = () => form().querySelector('input[name=subtype]:checked').value;
  function setErr(name, msg) {
    const s = form().querySelector(`.fe[data-for=${name}]`); if (s) s.textContent = msg || '';
    const inp = form().elements[name]; if (inp && inp.closest) { const f = inp.closest('.field'); if (f) f.classList.toggle('bad', !!msg); }
  }
  function syncSub() { const perm = subtype() === 'perm'; $('dateRow').classList.toggle('hidden', perm); }
  function syncGameHint() { $('gameHint').textContent = $('gameBox').querySelector('input:checked') ? '' : t('noGames'); }
  function openForm(u) {
    editingId = u ? u.id : null; closeMenu();
    $('dTitle').textContent = u ? t('editTitle') : t('createTitle');
    $('pwLabel').textContent = u ? t('pwEdit') : t('pwCreate');
    const x = form().elements;
    x.email.value = u ? u.email : ''; x.password.value = u ? '' : genPw();
    x.storeName.value = u ? u.storeName : ''; x.note.value = u ? u.note : ''; x.disabled.checked = u ? u.disabled : false;
    const perm = u ? u.permanent : false;
    form().querySelector('input[value=perm]').checked = perm; form().querySelector('input[value=date]').checked = !perm;
    x.expiresAt.value = u && u.expiresAt ? u.expiresAt : ymd(Date.now() + 30 * DAY);
    const box = $('gameBox'); box.textContent = '';
    S.games.forEach((g) => {
      const l = el('label'); const c = document.createElement('input'); c.type = 'checkbox'; c.value = g.id; c.checked = !!(u && u.games.includes(g.id));
      c.onchange = syncGameHint; l.append(c, el('span', '', g.name)); box.append(l);
    });
    ['email', 'password', 'storeName', 'expiresAt'].forEach((n) => setErr(n, ''));
    $('formErr').textContent = ''; syncSub(); syncGameHint();
    $('drawer').showModal(); x.email.focus();
  }
  function validate() {
    const x = form().elements; let ok = true; const bad = (n, k) => { setErr(n, t(k)); ok = false; };
    ['email', 'password', 'storeName', 'expiresAt'].forEach((n) => setErr(n, ''));
    if (!EMAIL_RE.test(x.email.value.trim())) bad('email', 'vEmail');
    const pw = x.password.value; if ((!editingId || pw) && (pw.length < 8 || pw.length > 72)) bad('password', 'vPw');
    const sn = x.storeName.value.trim().replace(/\s+/g, ' '); if (sn.length < 2 || sn.length > 64) bad('storeName', 'vStore');
    if (subtype() === 'date' && !x.expiresAt.value) bad('expiresAt', 'vDate');
    return ok;
  }
  form().addEventListener('submit', async (ev) => {
    ev.preventDefault(); $('formErr').textContent = '';
    if (!validate()) { const f = form().querySelector('.field.bad input'); if (f) f.focus(); return; }
    const x = form().elements; const perm = subtype() === 'perm';
    const body = {
      email: x.email.value.trim(), storeName: x.storeName.value.trim().replace(/\s+/g, ' '), note: x.note.value,
      games: [...$('gameBox').querySelectorAll('input:checked')].map((c) => c.value), permanent: perm, disabled: x.disabled.checked,
    };
    if (!perm) body.expiresAt = x.expiresAt.value;
    if (x.password.value) body.password = x.password.value;
    const btn = $('saveBtn'); btn.disabled = true;
    try {
      const creating = !editingId;
      const r = creating ? await api('POST', '/users', body) : await api('PATCH', `/users/${editingId}`, body);
      $('drawer').close(); toast(creating ? t('created') : t('saved'));
      if (creating || body.password) showCreds(r.user, body.password, t('credsNew'));
      await load(true);
    } catch (e) {
      if (e.code === 'EMAIL_EXISTS') setErr('email', t('vDup')); else $('formErr').textContent = e.message;
    } finally { btn.disabled = false; }
  });
  form().querySelectorAll('input[name=subtype]').forEach((r) => r.addEventListener('change', syncSub));
  form().querySelectorAll('[data-add]').forEach((b) => { b.onclick = () => { form().elements.expiresAt.value = ymd(Date.now() + Number(b.dataset.add) * DAY); setErr('expiresAt', ''); }; });
  $('genBtn').onclick = () => { form().elements.password.value = genPw(); setErr('password', ''); };
  $('gAll').onclick = () => { $('gameBox').querySelectorAll('input').forEach((c) => { c.checked = true; }); syncGameHint(); };
  $('gNone').onclick = () => { $('gameBox').querySelectorAll('input').forEach((c) => { c.checked = false; }); syncGameHint(); };
  $('cancelBtn').onclick = () => $('drawer').close();
  $('dClose').onclick = () => $('drawer').close();
  $('drawer').addEventListener('click', (e) => { if (e.target === $('drawer')) $('drawer').close(); });
  $('creds').addEventListener('click', (e) => { if (e.target === $('creds')) $('creds').close(); });


  // ---------- bans ----------
  const cairo = () => new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-GB', { timeZone: 'Africa/Cairo', dateStyle: 'medium', timeStyle: 'medium' });
  const cairoTime = (iso) => `${cairo().format(new Date(iso))} (${t('cairo')})`;
  let seenPosted = false;
  function renderBans() {
    const box = $('banList'); box.textContent = '';
    if (!S.bans.length) { const e = el('div', 'empty card'); e.append(el('b', '', t('noBans')), el('span', '', t('noBansS'))); box.append(e); }
    S.bans.forEach((b) => {
      const c = el('article', 'ban' + (b.reviewed ? ' kept' : ''));
      const head = el('div', 'ban-head'); const who = el('div');
      who.append(el('b', '', b.email), el('div', 'mut', `${t('store')}: ${b.storeName}`));
      const when = el('div', 'when'); when.append(el('div', '', cairoTime(b.at)));
      const bs = el('div'); if (!b.seen) bs.append(el('span', 'badge new', t('newBadge'))); if (b.reviewed) bs.append(el('span', 'badge off', t('keptBadge'))); when.append(bs);
      head.append(who, when); c.append(head);
      c.append(el('p', 'desc', t('banDesc')));
      if (b.files.length) {
        c.append(el('div', 'mut', t('banFiles')));
        const f = el('div', 'files'); b.files.forEach((x) => f.append(el('span', 'chip ' + x.kind, `${x.path} · ${t({ changed: 'kChanged', missing: 'kMissing', extra: 'kExtra' }[x.kind] || 'kChanged')}`))); c.append(f);
      } else c.append(el('div', 'mut', t('banNoFiles')));
      const meta = el('div', 'meta');
      meta.append(el('span', '', `${t('banVer')}: ${b.version}`), el('span', '', b.where === 'session' ? t('banSession') : t('banLogin')));
      if (b.deviceName) meta.append(el('span', '', `${t('banDev')}: ${b.deviceName}`)); if (b.ip) meta.append(el('span', 'mono', b.ip));
      c.append(meta);
      const a = el('div', 'row end');
      const k = el('button', 'btn', t('keepBan')); k.type = 'button'; k.disabled = b.reviewed; k.onclick = () => keepBan(b);
      const u = el('button', 'btn primary', t('unban')); u.type = 'button'; u.onclick = () => unban(b);
      a.append(k, u); c.append(a); box.append(c);
    });
    $('histTitle').textContent = t('history');
    const h = $('histList'); h.textContent = '';
    S.events.forEach((e) => {
      const li = el('li'); const l = el('span', '', `${t({ ban: 'evBan', unban: 'evUnban', keep: 'evKeep' }[e.type] || 'evBan')} · ${e.email} · ${e.storeName}`);
      li.append(l, el('span', 'mut', cairoTime(e.at))); h.append(li);
    });
    if (!seenPosted && S.unseen) {
      seenPosted = true;
      api('POST', '/bans/seen').then(() => { S.unseen = 0; document.title = t('title'); const n = $('nav').querySelector('.n.alert'); if (n && n.closest('button').textContent.includes(t('bans'))) n.classList.remove('alert'); }).catch(() => {});
    }
    if (!S.eventsLoaded) { S.eventsLoaded = true; loadEvents(); }
  }
  async function loadEvents() { try { S.events = (await api('GET', '/events?limit=30')).events; if (S.view === 'bans') renderBans(); } catch (e) { /* ignore */ } }
  async function unban(b) {
    if (!(await confirmBox(t('unbanTitle'), t('unbanText') + '\n' + b.email, t('unban'), false))) return;
    try { await api('POST', `/users/${b.id}/unban`); toast(t('unbanned')); seenPosted = false; await load(true); loadEvents(); } catch (e) { toast(e.message, true); }
  }
  async function keepBan(b) {
    try { await api('POST', `/users/${b.id}/keep-ban`); toast(t('kept')); await load(true); loadEvents(); } catch (e) { toast(e.message, true); }
  }

  // ---------- releases ----------
  async function renderReleases() {
    $('relNew').textContent = t('regRelease'); $('relNote').textContent = t('relNote');
    if (!S.releases) { try { const r = await api('GET', '/releases'); S.releases = r.releases; S.policy = r.policy; } catch (e) { toast(e.message, true); S.releases = []; S.policy = S.policy || { forceUpdate: false, allowedOlder: 5 }; } render(); return; }
    syncPolicy();
    const b = $('relRows'); b.textContent = '';
    $('relEmpty').classList.toggle('hidden', !!S.releases.length); $('relTbl').classList.toggle('hidden', !S.releases.length);
    if (!S.releases.length) { const e = $('relEmpty'); e.textContent = ''; e.append(el('b', '', t('relEmptyT')), el('span', '', t('relEmptyS'))); }
    S.releases.forEach((r) => {
      const tr = el('tr'); const c1 = cell(t('relVersion')); c1.append(el('b', '', r.version));
      const c2 = cell(t('relHash')); c2.append(el('span', 'mono', r.hash.slice(0, 16) + '…'));
      const c3 = cell(t('relFiles')); c3.append(el('span', '', nfmt(r.fileCount)));
      const c4 = cell(t('relDate')); c4.append(el('span', '', cairoTime(r.createdAt)));
      const c6 = cell(t('status')); const forced = S.policy && S.policy.forceUpdate;
      c6.append(el('span', 'badge ' + (r.state === 'blocked' ? 'bad' : r.state === 'latest' ? 'ok' : 'off'), r.state === 'blocked' ? t('stBlocked') : r.state === 'latest' ? t('stLatest') : t('stAllowed')));
      const c5 = cell(t('actions'), 'acts-cell'); const d = el('button', 'btn small danger', t('relDel')); d.type = 'button'; d.onclick = () => delRelease(r);
      c5.append(d); tr.append(c1, c2, c3, c4, c6, c5); b.append(tr);
    });
  }

  // ---------- update policy ----------
  const pn = () => { const n = parseInt($('pOlder').value, 10); return Number.isInteger(n) ? Math.min(50, Math.max(0, n)) : NaN; };
  function policyHint() {
    const vs = (S.releases || []).map((r) => r.version); const on = $('pForce').checked; const n = pn();
    if (!vs.length) return t('pNone');
    if (!on) return t('pOff');
    if (Number.isNaN(n)) return '';
    const allowed = vs.slice(0, n + 1);
    return lang === 'ar'
      ? `الأحدث ${vs[0]} + ${nfmt(n)} إصدار قبله. أقدم إصدار مسموح: ${allowed[allowed.length - 1]}. أي إصدار أقدم يُمنع من الدخول ويُطلب منه التحديث.`
      : `Latest ${vs[0]} + ${n} before it. Oldest allowed: ${allowed[allowed.length - 1]}. Anything older cannot log in and must update.`;
  }
  function policyDirty() { const p = S.policy || {}; return $('pForce').checked !== !!p.forceUpdate || pn() !== p.allowedOlder; }
  function syncPolicy() {
    const p = S.policy || { forceUpdate: false, allowedOlder: 5 };
    if (!S.policyEditing) { $('pForce').checked = !!p.forceUpdate; $('pOlder').value = p.allowedOlder; }
    $('pHint').textContent = policyHint(); $('pSave').disabled = !policyDirty() || Number.isNaN(pn());
  }
  ['pForce', 'pOlder'].forEach((id) => $(id).addEventListener('input', () => { S.policyEditing = true; syncPolicy(); }));
  $('pSave').onclick = async () => {
    try {
      const r = await api('PUT', '/settings', { forceUpdate: $('pForce').checked, allowedOlder: pn() });
      S.policy = r.policy; S.policyEditing = false; S.releases = null; toast(t('pSaved')); render();
    } catch (e) { toast(e.message, true); }
  };
  async function delRelease(r) {
    if (!(await confirmBox(t('relDelT'), t('relDelX') + '\n' + r.version, t('relDel'), true))) return;
    try { await api('DELETE', `/releases/${encodeURIComponent(r.version)}`); S.releases = null; toast(t('deleted')); render(); } catch (e) { toast(e.message, true); }
  }
  $('relNew').onclick = () => { $('relText').value = ''; $('relFile').value = ''; $('relErr').textContent = ''; $('relDlg').showModal(); };
  $('relCancel').onclick = () => $('relDlg').close();
  $('relFile').onchange = async (e) => { const f = e.target.files[0]; if (f) $('relText').value = await f.text(); };
  $('relForm').addEventListener('submit', async (ev) => {
    ev.preventDefault(); $('relErr').textContent = '';
    let body; try { body = JSON.parse($('relText').value); } catch (e) { $('relErr').textContent = t('relBadJson'); return; }
    try {
      const r = await api('POST', '/releases', { version: body.version, hash: body.hash, files: body.files });
      $('relDlg').close(); toast(r.created ? t('relOk') : t('relSame')); S.releases = null; render();
    } catch (e) { $('relErr').textContent = e.code === 'VERSION_EXISTS' ? t('relExists') : e.message; }
  });

  // ---------- chrome ----------
  $('newBtn').onclick = () => openForm(null);
  $('search').oninput = (e) => { S.q = e.target.value; render(); };
  $('gameFilter').onchange = (e) => { S.game = e.target.value; render(); };
  $('sortSel').onchange = (e) => { S.sort = e.target.value; render(); };
  $('refreshBtn').onclick = async () => { try { await load(true); toast(t('refresh') + ' ✓'); } catch (e) { toast(e.message, true); } };
  $('langBtn').onclick = () => { lang = lang === 'ar' ? 'en' : 'ar'; localStorage.setItem('lang', lang); applyLang(); applyTheme(); if (S.loaded) render(); };
  $('themeBtn').onclick = () => { theme = darkNow() ? 'light' : 'dark'; localStorage.setItem('theme', theme); applyTheme(); };
  $('outBtn').onclick = async () => { try { await api('POST', '/logout'); } catch (e) { /* ignore */ } S.loaded = false; stopPoll(); show('login'); };
  $('lShow').onclick = () => { const i = $('lPass'); i.type = i.type === 'password' ? 'text' : 'password'; };
  $('lShow').textContent = '👁';

  $('loginForm').addEventListener('submit', async (ev) => {
    ev.preventDefault(); $('loginErr').textContent = '';
    const x = ev.target.elements; const b = $('loginBtn'); b.disabled = true;
    try { await api('POST', '/login', { email: x.email.value, password: x.password.value }); x.password.value = ''; await start(); }
    catch (e) { $('loginErr').textContent = e.status === 401 ? t('wrong') : e.status === 429 ? t('tooMany') : e.message; }
    finally { b.disabled = false; }
  });

  async function start() {
    try { await load(); show('app'); startPoll(); } catch (e) { show('login'); }
  }
  applyLang(); applyTheme(); start();
})();
