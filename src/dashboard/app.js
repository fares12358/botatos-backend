'use strict';
(function () {
  const DAY = 86400000;
  const T = {
    ar: {
      onlySel: 'المحدد فقط',
      secImporter: 'مستورد العناصر', secImporterD: 'يستورد عناصر لألعاب Items التي يملكها الحساب', impPerDay: 'عدد العناصر في اليوم (1 إلى 1000)', vImp: 'اكتب رقماً صحيحاً من 1 إلى 1000',
      secBoost: 'Boost', secBoostD: 'يستخدم بوت البوست في الألعاب المسموحة فقط', secItems: 'Items', secItemsD: 'يشمل التسعير التلقائي للعناصر', secTopups: 'Top-ups', secTopupsD: 'يشمل التسعير التلقائي للشحن',
      permT: 'الصلاحيات', permHint: 'كل قسم مستقل: شغّله أو أوقفه، ثم اختر الألعاب المسموحة له. القسم المقفول لا يظهر للمستخدم في الإضافة.', legacyNote: 'هذا الحساب على نظام الصلاحيات القديم. عند الحفظ تُحفظ صلاحياته بالنظام الجديد كما تراها الآن.',
      back: 'رجوع', gSections: 'الأقسام', gSecHelp: 'الأقسام التي تعمل فيها اللعبة. عند اختيار ألعاب المستخدم يظهر في كل قسم ما عليه علامته فقط.', secAll: 'كل الأقسام', secNone: 'بلا قسم',
      adminAcct: 'حساب الأدمن', admSub: 'غيّر إيميل وباسورد الدخول للوحة', aCur: 'الإيميل الحالي', aCurPw: 'الباسورد الحالي (مطلوب)', aNewEmail: 'إيميل جديد (اختياري)', aNewPw: 'باسورد جديد (اختياري)', aNewPw2: 'تأكيد الباسورد الجديد',
      aHint: 'عند الحفظ يُسجَّل خروج أي جلسة أدمن أخرى وتبقى هذه الجلسة. القيم تُحفظ في قاعدة البيانات ولا تتأثر بملف .env بعد ذلك.', aSaved: 'تم تحديث حساب الأدمن', aMismatch: 'التأكيد لا يطابق الباسورد الجديد', aNothing: 'اكتب إيميلاً جديداً أو باسورداً جديداً', aNeedCur: 'اكتب الباسورد الحالي', aWrongCur: 'الباسورد الحالي غير صحيح',
      pgOf: 'من', pgPer: 'لكل صفحة', pgPrev: 'السابق', pgNext: 'التالي', pgPage: 'صفحة',
      title: 'لوحة تحكم Autorado_Boost', loginTitle: 'لوحة التحكم', email: 'الإيميل', password: 'الباسورد', signin: 'دخول', signout: 'خروج',
      showPw: 'إظهار/إخفاء الباسورد', theme: 'تبديل المظهر', search: 'بحث بالإيميل أو المتجر أو الملاحظة...', newUser: '+ حساب جديد',
      account: 'الحساب', store: 'المتجر', games: 'الألعاب', sub: 'الاشتراك', device: 'الجهاز', status: 'الحالة', actions: 'إجراءات',
      sort: 'ترتيب', refresh: 'تحديث', all: 'كل الحسابات', online: 'متصل الآن', soon: 'ينتهي قريباً', expired: 'منتهي', disabledV: 'معطّل',
      active: 'نشط', permanent: 'دائم', untilDate: 'حتى تاريخ', fromToday: 'من اليوم', storeName: 'اسم حساب البائع على Eldorado',
      storeHint: 'البوت يعمل فقط على هذا الاسم (غير حساس لحالة الأحرف).', note: 'ملاحظة', disabled: 'الحساب معطّل (لا يستطيع الدخول)',
      tgChat: 'Telegram chat id', tgHint: 'اختياري. المستخدم يفتح البوت ويضغط Start فيرد برقم الشات. كل حساب له رقمه والبوت واحد.', tgTest: 'اختبار Telegram', tgSent: 'تم إرسال رسالة الاختبار',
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
      apT: 'التسعير التلقائي', apHint: 'اسمح لهذا الحساب بالتسعير التلقائي لأنواع العروض التالية في الإضافة. غير مسموح افتراضيًا.', apItems: 'عناصر (Items)', apAccounts: 'حسابات', apCurrency: 'عملات', apTopups: 'شحن (Top ups)', apGiftcards: 'بطاقات هدايا',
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
      history: 'السجل', evBan: 'حظر', evSess: 'انتهت جلسة', evUnban: 'فك حظر', evKeep: 'إبقاء الحظر', newBan: 'حساب جديد تم حظره بسبب تعديل الملفات', kChanged: 'معدّل', kMissing: 'ناقص', kExtra: 'زائد',
      relVersion: 'الإصدار', relHash: 'البصمة', relFiles: 'الملفات', relDate: 'تاريخ التسجيل', regRelease: 'تسجيل إصدار', relHelp: 'ارفع أو الصق ملف dist/integrity.json الناتج عن npm run release.',
      relNote: 'الإصدارات المسجّلة هي النسخ الرسمية. أي إصدار غير مسجّل يُرفض دخوله بدون حظر.', gamesView: 'قائمة الألعاب', gamesSub: 'ألعاب Eldorado (الاسم + المعرّف). الحسابات تختار منها الألعاب المسموحة.', gSearch: 'ابحث عن لعبة...', gSel: 'محدد', gShown: 'ظاهر',
      gName: 'اسم اللعبة', gId: 'معرّف Eldorado (ID)', gSlug: 'الرمز (slug)', gAlias: 'الاسم المستعار في الرابط (اختياري)', gUsed: 'حسابات', gSource: 'المصدر',
      gAdd: '+ إضافة لعبة', gImport: 'استيراد JSON', gAddT: 'إضافة لعبة', gEditT: 'تعديل اللعبة', gIdHelp: 'رقم اللعبة في Eldorado (قد يكون 0).', gSlugHelp: 'حروف إنجليزية صغيرة وأرقام. يُولَّد من الاسم ولا يمكن تغييره بعد الإنشاء.',
      gSaved: 'تم حفظ اللعبة', gSrcFile: 'ملف', gSrcDb: 'مضافة', gSrcBoth: 'ملف + تعديل', gSrcLegacy: 'قديمة', gRemove: 'حذف', gRevert: 'إلغاء التعديل', gDelT: 'حذف اللعبة؟', gDelX: 'ستُحذف من القائمة. الحسابات التي تحملها تبقى بقيمة غير معروفة.',
      gRevT: 'إلغاء التعديل؟', gRevX: 'ستعود اللعبة لقيمة الملف الأصلية.', gImportHelp: 'ارفع أو الصق قائمة JSON: [{ id, name, slug? }]. الموجود يتحدّث والجديد يُضاف.', gImported: 'تمت الإضافة', gUpdated: 'تحديث', gSkipped: 'تم تخطي',
      gLegacy: 'غير موجودة في القائمة', gNoMatch: 'لا توجد ألعاب مطابقة', gNoMatchS: 'غيّر البحث أو أضف اللعبة.', gErrExists: 'اللعبة أو المعرّف موجود مسبقاً', gErrInvalid: 'تحقق من الاسم والمعرّف (رقم صحيح من 0)', relDel: 'حذف', pTitle: 'فرض التحديث', pForce: 'فرض التحديث (منع الإصدارات القديمة)', pOlder: 'عدد الإصدارات القديمة المسموحة', pSaved: 'تم حفظ سياسة التحديث',
      pOff: 'متوقف: كل الإصدارات المسجّلة تعمل.', pNone: 'لا توجد إصدارات مسجّلة بعد.', stLatest: 'الأحدث', stAllowed: 'مسموح', stBlocked: 'محظور من الدخول (يجب التحديث)', relDelT: 'حذف هذا الإصدار؟', relDelX: 'سيُرفض الدخول بهذا الإصدار (VERSION_UNKNOWN) حتى تسجّله من جديد.',
      relOk: 'تم تسجيل الإصدار', relSame: 'الإصدار مسجّل بنفس البصمة', relExists: 'هذا الإصدار مسجّل بملفات مختلفة. احذفه أولاً أو غيّر رقم الإصدار', relBadJson: 'JSON غير صالح', relEmptyT: 'لا توجد إصدارات مسجّلة', relEmptyS: 'سجّل أول إصدار رسمي قبل تفعيل الفحص.',
    },
    en: {
      onlySel: 'Selected only',
      secImporter: 'Item importer', secImporterD: 'Imports items for the Items games the account already has', impPerDay: 'Items per day (1 to 1000)', vImp: 'Enter a whole number from 1 to 1000',
      secBoost: 'Boost', secBoostD: 'May use the Boost bot, for the allowed games only', secItems: 'Items', secItemsD: 'Includes item auto pricing', secTopups: 'Top-ups', secTopupsD: 'Includes top-up auto pricing',
      permT: 'Permissions', permHint: 'Each section is independent: turn it on or off, then pick its allowed games. A section that is off does not appear for the user in the extension.', legacyNote: 'This account still has old-style permissions. Saving stores them in the new format exactly as shown.',
      back: 'Back', gSections: 'Sections', gSecHelp: 'Where this game works. When picking a user\'s games, each section shows only the games carrying its label.', secAll: 'All sections', secNone: 'No section',
      adminAcct: 'Admin account', admSub: 'Change the dashboard login email and password', aCur: 'Current email', aCurPw: 'Current password (required)', aNewEmail: 'New email (optional)', aNewPw: 'New password (optional)', aNewPw2: 'Confirm new password',
      aHint: 'Saving signs out any other admin session; this one stays. The values are stored in the database and no longer depend on .env.', aSaved: 'Admin account updated', aMismatch: 'The confirmation does not match the new password', aNothing: 'Enter a new email or a new password', aNeedCur: 'Enter the current password', aWrongCur: 'The current password is wrong',
      pgOf: 'of', pgPer: 'per page', pgPrev: 'Previous', pgNext: 'Next', pgPage: 'Page',
      title: 'Autorado_Boost Admin', loginTitle: 'Admin dashboard', email: 'Email', password: 'Password', signin: 'Sign in', signout: 'Sign out',
      showPw: 'Show/hide password', theme: 'Toggle theme', search: 'Search email, store or note...', newUser: '+ New account',
      account: 'Account', store: 'Store', games: 'Games', sub: 'Subscription', device: 'Device', status: 'Status', actions: 'Actions',
      sort: 'Sort', refresh: 'Refresh', all: 'All accounts', online: 'Online now', soon: 'Expiring soon', expired: 'Expired', disabledV: 'Disabled',
      active: 'Active', permanent: 'Permanent', untilDate: 'Until date', fromToday: 'from today', storeName: 'Eldorado seller store name',
      storeHint: 'The bot only works for this store name (case-insensitive).', note: 'Note', disabled: 'Account disabled (cannot log in)',
      tgChat: 'Telegram chat id', tgHint: 'Optional. The user opens the bot and presses Start; it replies with the chat id. One shared bot, one chat id per account.', tgTest: 'Test Telegram', tgSent: 'Test message sent',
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
      apT: 'Auto pricing', apHint: 'Allow this account to use auto pricing in the extension for these kinds of listing. Not allowed by default.', apItems: 'Items', apAccounts: 'Accounts', apCurrency: 'Currency', apTopups: 'Top ups', apGiftcards: 'Gift cards',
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
      history: 'History', evBan: 'Banned', evSess: 'Session ended', evUnban: 'Unbanned', evKeep: 'Kept banned', newBan: 'New account banned for modified files', kChanged: 'changed', kMissing: 'missing', kExtra: 'extra',
      relVersion: 'Version', relHash: 'Hash', relFiles: 'Files', relDate: 'Registered', regRelease: 'Register release', relHelp: 'Upload or paste dist/integrity.json produced by npm run release.',
      relNote: 'Registered releases are the official builds. An unregistered version is refused without a ban.', gamesView: 'Games catalog', gamesSub: 'Eldorado games (name + id). Accounts pick their allowed games from here.', gSearch: 'Search games...', gSel: 'selected', gShown: 'shown',
      gName: 'Game name', gId: 'Eldorado game ID', gSlug: 'Slug', gAlias: 'URL alias (optional)', gUsed: 'Accounts', gSource: 'Source',
      gAdd: '+ Add game', gImport: 'Import JSON', gAddT: 'Add game', gEditT: 'Edit game', gIdHelp: 'The game number in Eldorado (can be 0).', gSlugHelp: 'Lowercase letters and digits. Generated from the name and fixed after creation.',
      gSaved: 'Game saved', gSrcFile: 'File', gSrcDb: 'Added', gSrcBoth: 'File + edit', gSrcLegacy: 'Legacy', gRemove: 'Delete', gRevert: 'Revert edit', gDelT: 'Delete this game?', gDelX: 'It is removed from the catalog. Accounts holding it keep an unknown value.',
      gRevT: 'Revert the edit?', gRevX: 'The game returns to its original file values.', gImportHelp: 'Upload or paste a JSON list: [{ id, name, slug? }]. Existing games are updated, new ones added.', gImported: 'Added', gUpdated: 'updated', gSkipped: 'skipped',
      gLegacy: 'not in the catalog', gNoMatch: 'No matching games', gNoMatchS: 'Change the search or add the game.', gErrExists: 'Game or ID already exists', gErrInvalid: 'Check the name and ID (integer from 0)', relDel: 'Delete', pTitle: 'Forced update', pForce: 'Force update (block old versions)', pOlder: 'Allowed older versions', pSaved: 'Update policy saved',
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
  const S = { users: [], games: [], gcQ: '', users0: 0, bans: [], unseen: 0, releases: null, events: [], view: 'all', q: '', game: '', sort: 'new', loaded: false, version: '', pg: {}, pgSize: [10, 25, 50].includes(Number(localStorage.getItem('pgsize'))) ? Number(localStorage.getItem('pgsize')) : 10, gcSec: '', back: 'all', adminEmail: '' };
  let editingId = null, menuFor = null, pollTimer = null;

  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };


  // ---------- custom dropdown (same look as the extension's) ----------
  function closeDD() { document.querySelectorAll('.dd-menu').forEach((m) => { m.classList.add('hidden'); m.previousSibling && m.previousSibling.setAttribute && m.previousSibling.setAttribute('aria-expanded', 'false'); }); }
  function makeDD(sel) {
    if (sel.ddSync) return sel.ddSync;
    const w = el('div', 'dd'), b = el('button', 'dd-btn'), lab = el('span', 'dd-lab'), m = el('ul', 'dd-menu hidden');
    b.type = 'button'; b.setAttribute('aria-haspopup', 'listbox'); b.setAttribute('aria-expanded', 'false'); b.append(lab, el('i', 'dd-car')); m.setAttribute('role', 'listbox');
    const lbl = sel.id && document.querySelector(`label[for=${sel.id}]`); if (lbl && lbl.id) b.setAttribute('aria-labelledby', lbl.id); else b.setAttribute('aria-label', sel.getAttribute('aria-label') || (lbl ? lbl.textContent : ''));
    sel.parentNode.insertBefore(w, sel); w.append(b, m, sel); sel.hidden = true; sel.classList.add('dd-native');
    const sync = () => {
      m.textContent = '';
      [...sel.options].forEach((o) => {
        const li = el('li', o.value === sel.value ? 'on' : '', o.textContent); li.setAttribute('role', 'option'); li.setAttribute('aria-selected', String(o.value === sel.value)); li.tabIndex = -1;
        li.onclick = (ev) => { ev.stopPropagation(); sel.value = o.value; sel.dispatchEvent(new Event('change')); closeDD(); sync(); b.focus(); };
        m.append(li);
      });
      const cur = sel.options[sel.selectedIndex]; lab.textContent = cur ? cur.textContent : '';
    };
    b.onclick = (ev) => { ev.stopPropagation(); const open = m.classList.contains('hidden'); closeDD(); if (open) { sync(); m.classList.remove('hidden'); b.setAttribute('aria-expanded', 'true'); const on = m.querySelector('.on'); if (on) on.scrollIntoView({ block: 'nearest' }); } };
    b.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') { closeDD(); return; }
      if (ev.key !== 'ArrowDown' && ev.key !== 'ArrowUp') return;
      ev.preventDefault(); const i = Math.max(0, Math.min(sel.options.length - 1, sel.selectedIndex + (ev.key === 'ArrowDown' ? 1 : -1)));
      if (i !== sel.selectedIndex) { sel.selectedIndex = i; sel.dispatchEvent(new Event('change')); sync(); }
    });
    sel.ddSync = sync; sync(); return sync;
  }
  document.addEventListener('click', closeDD);
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') closeDD(); });

  // ---------- pagination (10 by default, 25 / 50) ----------
  const SIZES = [10, 25, 50];
  // Returns the slice of `list` for page `key` and draws the pager into `host`.
  function paged(list, key, host, again) {
    const total = list.length, size = S.pgSize, pages = Math.max(1, Math.ceil(total / size));
    const page = Math.min(Math.max(1, S.pg[key] || 1), pages); S.pg[key] = page;
    host.textContent = '';
    host.classList.toggle('hidden', total <= SIZES[0]);
    if (total > SIZES[0]) {
      const from = (page - 1) * size + 1, to = Math.min(total, page * size);
      const info = el('span', 'pg-info mut', `${nfmt(from)}–${nfmt(to)} ${t('pgOf')} ${nfmt(total)}`);
      const nav = el('div', 'pg-nav');
      const go = (n) => { S.pg[key] = n; again(); };
      const prev = el('button', 'btn small', lang === 'ar' ? '›' : '‹'); prev.type = 'button'; prev.disabled = page <= 1; prev.title = t('pgPrev'); prev.setAttribute('aria-label', t('pgPrev')); prev.onclick = () => go(page - 1);
      const next = el('button', 'btn small', lang === 'ar' ? '‹' : '›'); next.type = 'button'; next.disabled = page >= pages; next.title = t('pgNext'); next.setAttribute('aria-label', t('pgNext')); next.onclick = () => go(page + 1);
      nav.append(prev, el('span', 'pg-page', `${t('pgPage')} ${nfmt(page)} / ${nfmt(pages)}`), next);
      const sz = el('div', 'pg-size'); const sel = document.createElement('select'); sel.setAttribute('aria-label', t('pgPer'));
      SIZES.forEach((n) => { const o = el('option', '', nfmt(n)); o.value = String(n); sel.append(o); }); sel.value = String(size);
      sz.append(sel, el('span', 'mut', t('pgPer')));
      sel.onchange = () => { S.pgSize = Number(sel.value); localStorage.setItem('pgsize', String(S.pgSize)); S.pg = {}; again(); };
      host.append(info, nav, sz); makeDD(sel);
    }
    return list.slice((page - 1) * size, page * size);
  }

  // ---------- theme / language ----------
  function darkNow() { return theme ? theme === 'dark' : !matchMedia('(prefers-color-scheme: light)').matches; }
  function applyTheme() {
    if (theme) document.documentElement.dataset.theme = theme; else delete document.documentElement.dataset.theme;
    const dark = darkNow();
    document.querySelectorAll('.js-logo').forEach((i) => { i.src = '/admin/assets/' + (dark ? 'lockup-on-dark.svg' : 'lockup-on-light.svg'); });
    $('themeBtn').textContent = dark ? '☀' : '☾';
    document.querySelector('meta[name=theme-color]').content = dark ? '#0A0A0A' : '#FFFFFF';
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
    fillGameFilter(); fillSecFilter();
    ['gameFilter', 'sortSel', 'gcSec'].forEach((id) => makeDD($(id)).call());
    document.title = t('title');
  }
  function fillGameFilter() {
    const s = $('gameFilter'); s.textContent = '';
    const a = el('option', '', t('gAll')); a.value = ''; s.append(a);
    S.games.forEach((g) => { const o = el('option', '', g.name); o.value = g.slug; s.append(o); });
    s.value = S.game; if (s.ddSync) s.ddSync();
  }
  function fillSecFilter() {
    const s = $('gcSec'); s.textContent = '';
    [['', 'secAll'], ['boost', 'secBoost'], ['items', 'secItems'], ['topups', 'secTopups'], ['importer', 'secImporter'], ['none', 'secNone']].forEach(([v, k]) => { const o = el('option', '', t(k)); o.value = v; s.append(o); });
    s.value = S.gcSec; if (s.ddSync) s.ddSync();
  }

  // ---------- helpers ----------
  const gameName = (slug) => { const g = S.games.find((x) => x.slug === slug); return g ? g.name : slug; };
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
  // While the tab is hidden only a light call every ~5 minutes keeps the (sliding) admin session alive; back in view it refreshes at once.
  function startPoll() {
    stopPoll(); let n = 0;
    pollTimer = setInterval(() => {
      if (!S.loaded) return;
      if (!document.hidden) load(true).catch(() => {});
      else if (++n % 10 === 0) api('GET', '/me').catch(() => {});
    }, 30000);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && S.loaded) load(true).catch(() => {}); });
  function stopPoll() { clearInterval(pollTimer); pollTimer = null; }

  // ---------- render ----------
  const VIEWS = [['all', 'all'], ['online', 'online'], ['soon', 'soon'], ['expired', 'expired'], ['off', 'disabledV'], ['bans', 'bans'], ['releases', 'releases'], ['games', 'gamesView'], ['adminAcct', 'adminAcct']];
  const isAcctView = () => !['bans', 'releases', 'games', 'adminAcct', 'form'].includes(S.view);
  function matchView(u, v) {
    if (v === 'all') return true;
    if (v === 'online') return isOnline(u);
    if (v === 'off') return u.disabled;
    return statusOf(u) === v;
  }
  function render() {
    const us = S.users;
    const counts = {}; VIEWS.forEach(([v]) => { counts[v] = us.filter((u) => matchView(u, v)).length; });
    counts.bans = S.bans.length; counts.games = S.games.length; counts.releases = S.releases ? S.releases.length : ''; counts.adminAcct = '';
    $('ver').textContent = S.version ? 'v' + S.version : '';
    // nav
    const nav = $('nav'); nav.textContent = '';
    VIEWS.forEach(([v, k]) => {
      const b = el('button'); b.type = 'button'; b.setAttribute('aria-current', String(S.view === v));
      b.append(el('span', '', t(k)), el('span', 'n' + ((v === 'soon' && counts[v]) || (v === 'bans' && S.unseen) ? ' alert' : ''), v === 'releases' && counts[v] === '' ? '·' : counts[v] === '' ? '' : nfmt(counts[v])));
      b.onclick = () => { S.view = v; S.pg = {}; if (v === 'bans') { seenPosted = false; S.eventsLoaded = false; } render(); };
      nav.append(b);
      if (v === 'off' || v === 'releases' || v === 'games') nav.append(el('hr'));
    });
    $('pageTitle').textContent = S.view === 'form' ? t(editingId ? 'editTitle' : 'createTitle') : t(VIEWS.find(([v]) => v === S.view)[1]);
    $('pageSub').textContent = S.view === 'bans' ? t('banSub') : S.view === 'releases' ? t('relNote') : S.view === 'games' ? t('gamesSub') : S.view === 'adminAcct' ? t('admSub') : S.view === 'form' ? '' : t('subAll');
    const acct = isAcctView();
    ['stats', 'acctPanel'].forEach((id) => $(id).classList.toggle('hidden', !acct));
    $('bansPanel').classList.toggle('hidden', S.view !== 'bans'); $('relPanel').classList.toggle('hidden', S.view !== 'releases'); $('gamesPanel').classList.toggle('hidden', S.view !== 'games');
    $('formPanel').classList.toggle('hidden', S.view !== 'form'); $('adminPage').classList.toggle('hidden', S.view !== 'adminAcct');
    $('newBtn').classList.toggle('hidden', !acct); document.querySelector('.search').classList.toggle('hidden', !acct);
    if (S.view === 'form') return;
    if (S.view === 'adminAcct') { renderAdmin(); return; }
    if (S.view === 'bans') { renderBans(); return; }
    if (S.view === 'releases') { renderReleases(); return; }
    if (S.view === 'games') { renderGames(); return; }
    // stats
    const st = $('stats'); st.textContent = '';
    const act = us.filter((u) => statusOf(u) === 'active' || statusOf(u) === 'soon').length;
    [['total', us.length, '', 'all'], ['activeN', act, 'ok', 'all'], ['soonN', counts.soon, counts.soon ? 'warn' : '', 'soon'], ['expiredN', counts.expired, counts.expired ? 'bad' : '', 'expired'], ['onlineN', counts.online, 'ok', 'online']]
      .forEach(([k, n, cls, v]) => {
        const b = el('button', 'stat ' + cls); b.type = 'button'; b.append(el('b', '', nfmt(n)), el('span', '', t(k)));
        b.onclick = () => { S.view = v; S.pg = {}; render(); }; st.append(b);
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
    if (!list.length) { $('pgAcct').classList.add('hidden'); showEmpty(us.length ? t('emptyF') : t('emptyT'), us.length ? t('emptyFS') : t('emptyS')); return; }
    $('empty').classList.add('hidden'); $('tbl').classList.remove('hidden');
    paged(list, 'acct', $('pgAcct'), render).forEach((u) => body.append(row(u)));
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
    const gw = el('div');
    if (u.games.length) {
      u.games.slice(0, 4).forEach((g) => gw.append(el('span', 'chip' + (u.unknownGames.includes(g) ? ' legacy' : ''), gameName(g))));
      if (u.games.length > 4) { const mo = el('span', 'chip more', '+' + nfmt(u.games.length - 4)); mo.title = u.games.map(gameName).join(', '); gw.append(mo); }
    } else gw.append(el('span', 'mut', u.permissions && u.permissions.boost.enabled ? '—' : ''));
    if (u.permissions && !u.permissions.boost.enabled) gw.prepend(el('span', 'badge off', 'Boost ✕'));
    // allowed games per section (Items, Top-ups, Importer): a badge with the number, the full list on hover
    if (u.permissions) {
      const sr = el('div', 'secs secrow');
      [['items', 'secItems'], ['topups', 'secTopups'], ['importer', 'secImporter']].forEach(([k, tk]) => {
        const p = u.permissions[k]; if (!p || !p.enabled) return;
        const b = el('span', 'badge sec-' + k, `${t(tk)} · ${p.allGames ? t('gAll') : nfmt(p.games.length)}`);
        b.title = p.allGames ? t('gAll') : p.games.map(gameName).join(', ') || '—'; sr.append(b);
      });
      if (sr.children.length) gw.append(sr);
    }
    c3.append(gw);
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
    item(t('tgTest'), async () => { try { await api('POST', `/users/${u.id}/telegram-test`); toast(t('tgSent')); } catch (e) { toast(e.message, true); } }, { disabled: !u.telegramChatId });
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
    const rows = [[t('kEmail'), u.email, 'mono'], [t('kPass'), password, 'mono'], [t('kStore'), u.storeName, ''], [t('kGames'), u.games.map(gameName).join(', ') || '—', ''],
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
  // Permissions: three independent sections (Boost, Items, Top-ups). Each: on/off + allowed games that carry that section's label.
  const SECS = [['boost', 'secBoost', 'secBoostD'], ['items', 'secItems', 'secItemsD'], ['topups', 'secTopups', 'secTopupsD'], ['importer', 'secImporter', 'secImporterD']];
  let PF = {};
  function buildPerms(u) {
    const box = $('permBox'); box.textContent = ''; PF = {};
    $('legacyNote').classList.toggle('hidden', !(u && u.legacyPerms));
    SECS.forEach(([k, tk, td]) => {
      const cur = u && u.permissions && u.permissions[k] ? u.permissions[k] : { enabled: k === 'boost', games: [] };
      PF[k] = { on: !!cur.enabled, sel: new Set(cur.games || []), perDay: cur.perDay || 100, only: false };
      const fs = el('section', 'perm'); const head = el('div', 'perm-head');
      const sw = el('label', 'switch'); const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = PF[k].on; cb.setAttribute('aria-label', t(tk));
      sw.append(cb, el('span', '', t(tk))); head.append(sw, el('small', 'hint', t(td)));
      const body = el('div', 'perm-body');
      const tools = el('div', 'row');
      const bAll = el('button', 'btn ghost small', t('selectAll')), bNone = el('button', 'btn ghost small', t('selectNone')); bAll.type = bNone.type = 'button';
      const q = document.createElement('input'); q.type = 'search'; q.placeholder = t('gSearch'); q.setAttribute('aria-label', t('gSearch')); q.autocomplete = 'off';
      const only = el('label', 'check only'); const ob = document.createElement('input'); ob.type = 'checkbox'; only.append(ob, el('span', '', t('onlySel')));
      const chips = el('div', 'chips scroll'); const count = el('small', 'hint'); const warn = el('small', 'hint warn');
      const applyFilter = () => { const v = q.value.trim().toLowerCase(); chips.querySelectorAll('label').forEach((l) => l.classList.toggle('hide', (!!v && !l.dataset.q.includes(v)) || (ob.checked && !l.querySelector('input').checked))); };
      const sync = () => {
        applyFilter(); const n = PF[k].sel.size; warn.textContent = PF[k].on && !n ? t('noGames') : '';
        count.textContent = `${nfmt(n)} ${t('gSel')} · ${nfmt(chips.querySelectorAll('label:not(.hide)').length)} ${t('gShown')}`;
      };
      const add = (slug, name, legacy) => {
        const l = el('label', legacy ? 'legacy' : ''); const c = document.createElement('input'); c.type = 'checkbox'; c.value = slug; c.checked = PF[k].sel.has(slug);
        c.onchange = () => { if (c.checked) PF[k].sel.add(slug); else PF[k].sel.delete(slug); sync(); };
        l.dataset.q = (name + ' ' + slug).toLowerCase(); l.append(c, el('span', '', legacy ? `${name} (${t('gLegacy')})` : name)); chips.append(l);
      };
      if (k === 'boost' && u) u.unknownGames.forEach((g) => add(g, g, true));
      S.games.filter((g) => (g.sections || ['boost']).includes(k)).forEach((g) => add(g.slug, g.name, false));
      const setAll = (v) => chips.querySelectorAll('label:not(.hide) input').forEach((c) => { c.checked = v; if (v) PF[k].sel.add(c.value); else PF[k].sel.delete(c.value); });
      bAll.onclick = () => { setAll(true); sync(); }; bNone.onclick = () => { setAll(false); sync(); };
      q.addEventListener('input', sync); ob.onchange = sync;
      const showBody = () => { body.classList.toggle('hidden', !PF[k].on); fs.classList.toggle('off', !PF[k].on); sync(); };
      cb.onchange = () => { PF[k].on = cb.checked; showBody(); };
      tools.append(bAll, bNone, only);
      if (k === 'importer') {
        const f = el('div', 'field'); const lb = el('label', '', t('impPerDay')); lb.htmlFor = 'impPerDay';
        const num = document.createElement('input'); num.id = 'impPerDay'; num.type = 'number'; num.min = '1'; num.max = '1000'; num.step = '1'; num.inputMode = 'numeric'; num.dir = 'ltr'; num.value = String(PF[k].perDay);
        const fe = el('small', 'fe'); fe.id = 'impErr'; f.append(lb, num, fe); body.append(f);
        num.oninput = () => { PF[k].perDay = num.value === '' ? NaN : Number(num.value); fe.textContent = ''; };
      }
      body.append(tools, q, chips, count, warn); fs.append(head, body); box.append(fs); showBody();
    });
  }
  function permsBody() {
    return { ...Object.fromEntries(SECS.map(([k]) => [k, k === 'importer' ? { enabled: PF[k].on, perDay: PF[k].perDay, games: [...PF[k].sel] } : { enabled: PF[k].on, games: [...PF[k].sel] }])) };
  }
  function showForm() { if (S.view !== 'form') S.back = S.view; S.view = 'form'; render(); window.scrollTo(0, 0); }
  function closeForm() { S.view = S.back && S.back !== 'form' ? S.back : 'all'; editingId = null; render(); }
  function openForm(u) {
    editingId = u ? u.id : null; closeMenu();
    $('dTitle').textContent = u ? u.email : '';
    $('pwLabel').textContent = u ? t('pwEdit') : t('pwCreate');
    const x = form().elements;
    x.email.value = u ? u.email : ''; x.password.value = u ? '' : genPw();
    x.storeName.value = u ? u.storeName : ''; x.note.value = u ? u.note : ''; x.telegramChatId.value = u ? (u.telegramChatId || '') : ''; x.disabled.checked = u ? u.disabled : false;
    const perm = u ? u.permanent : false;
    form().querySelector('input[value=perm]').checked = perm; form().querySelector('input[value=date]').checked = !perm;
    x.expiresAt.value = u && u.expiresAt ? u.expiresAt : ymd(Date.now() + 30 * DAY);
    ['accounts', 'currency', 'giftcards'].forEach((k) => { x['ap_' + k].checked = !!(u && u.autoPricing && u.autoPricing[k]); });
    buildPerms(u);
    ['email', 'password', 'storeName', 'expiresAt'].forEach((n) => setErr(n, ''));
    $('formErr').textContent = ''; syncSub(); showForm(); x.email.focus();
  }
  function validate() {
    const x = form().elements; let ok = true; const bad = (n, k) => { setErr(n, t(k)); ok = false; };
    ['email', 'password', 'storeName', 'expiresAt'].forEach((n) => setErr(n, ''));
    if (!EMAIL_RE.test(x.email.value.trim())) bad('email', 'vEmail');
    const pw = x.password.value; if ((!editingId || pw) && (pw.length < 8 || pw.length > 72)) bad('password', 'vPw');
    const sn = x.storeName.value.trim().replace(/\s+/g, ' '); if (sn.length < 2 || sn.length > 64) bad('storeName', 'vStore');
    if (subtype() === 'date' && !x.expiresAt.value) bad('expiresAt', 'vDate');
    if (PF.importer.on && !(Number.isInteger(PF.importer.perDay) && PF.importer.perDay >= 1 && PF.importer.perDay <= 1000)) { $('impErr').textContent = t('vImp'); ok = false; }
    return ok;
  }
  form().addEventListener('submit', async (ev) => {
    ev.preventDefault(); $('formErr').textContent = '';
    if (!validate()) { const f = form().querySelector('.field.bad input'); if (f) f.focus(); return; }
    const x = form().elements; const perm = subtype() === 'perm';
    const body = {
      telegramChatId: x.telegramChatId.value.trim(), email: x.email.value.trim(), storeName: x.storeName.value.trim().replace(/\s+/g, ' '), note: x.note.value,
      permissions: permsBody(), autoPricing: Object.fromEntries(['accounts', 'currency', 'giftcards'].map((k) => [k, x['ap_' + k].checked])), permanent: perm, disabled: x.disabled.checked,
    };
    if (!perm) body.expiresAt = x.expiresAt.value;
    if (x.password.value) body.password = x.password.value;
    const btn = $('saveBtn'); btn.disabled = true;
    try {
      const creating = !editingId;
      const r = creating ? await api('POST', '/users', body) : await api('PATCH', `/users/${editingId}`, body);
      closeForm(); toast(creating ? t('created') : t('saved'));
      if (creating || body.password) showCreds(r.user, body.password, t('credsNew'));
      await load(true);
    } catch (e) {
      if (e.code === 'EMAIL_EXISTS') setErr('email', t('vDup')); else $('formErr').textContent = e.message;
    } finally { btn.disabled = false; }
  });
  form().querySelectorAll('input[name=subtype]').forEach((r) => r.addEventListener('change', syncSub));
  form().querySelectorAll('[data-add]').forEach((b) => { b.onclick = () => { form().elements.expiresAt.value = ymd(Date.now() + Number(b.dataset.add) * DAY); setErr('expiresAt', ''); }; });
  $('genBtn').onclick = () => { form().elements.password.value = genPw(); setErr('password', ''); };
  $('cancelBtn').onclick = closeForm;
  $('dClose').onclick = closeForm;
  $('creds').addEventListener('click', (e) => { if (e.target === $('creds')) $('creds').close(); });


  // ---------- bans ----------
  const cairo = () => new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-GB', { timeZone: 'Africa/Cairo', dateStyle: 'medium', timeStyle: 'medium' });
  const cairoTime = (iso) => `${cairo().format(new Date(iso))} (${t('cairo')})`;
  let seenPosted = false;
  function renderBans() {
    const box = $('banList'); box.textContent = '';
    if (!S.bans.length) { const e = el('div', 'empty card'); e.append(el('b', '', t('noBans')), el('span', '', t('noBansS'))); box.append(e); }
    paged(S.bans, 'bans', $('pgBans'), renderBans).forEach((b) => {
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
    paged(S.events, 'hist', $('pgHist'), renderBans).forEach((e) => {
      const li = el('li'); const l = el('span', '', `${t({ ban: 'evBan', unban: 'evUnban', keep: 'evKeep', session_end: 'evSess' }[e.type] || 'evBan')} · ${e.email} · ${e.storeName}${e.type === 'session_end' ? ' · ' + e.reason : ''}`);
      li.append(l, el('span', 'mut', cairoTime(e.at))); h.append(li);
    });
    if (!seenPosted && S.unseen) {
      seenPosted = true;
      api('POST', '/bans/seen').then(() => { S.unseen = 0; document.title = t('title'); const n = $('nav').querySelector('.n.alert'); if (n && n.closest('button').textContent.includes(t('bans'))) n.classList.remove('alert'); }).catch(() => {});
    }
    if (!S.eventsLoaded) { S.eventsLoaded = true; loadEvents(); }
  }
  async function loadEvents() { try { S.events = (await api('GET', '/events?limit=200')).events; if (S.view === 'bans') renderBans(); } catch (e) { /* ignore */ } }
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
    paged(S.releases, 'rel', $('pgRel'), renderReleases).forEach((r) => {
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


  // ---------- games catalog ----------
  function renderGames() {
    const q = S.gcQ.trim().toLowerCase();
    const used = {}; S.users.forEach((u) => u.games.forEach((g) => { used[g] = (used[g] || 0) + 1; }));
    const secOf = (g) => g.sections || ['boost'];
    const list = S.games.filter((g) => (!q || (g.name + ' ' + g.slug + ' ' + g.id + ' ' + (g.alias || '')).toLowerCase().includes(q)) && (!S.gcSec || (S.gcSec === 'none' ? !secOf(g).length : secOf(g).includes(S.gcSec))));
    $('gcCount').textContent = `${nfmt(list.length)} / ${nfmt(S.games.length)}`;
    const b = $('gcRows'); b.textContent = '';
    $('gcEmpty').classList.toggle('hidden', !!list.length); $('gcTbl').classList.toggle('hidden', !list.length);
    if (!list.length) { const e = $('gcEmpty'); e.textContent = ''; e.append(el('b', '', t('gNoMatch')), el('span', '', t('gNoMatchS'))); }
    paged(list, 'games', $('pgGames'), renderGames).forEach((g) => {
      const tr = el('tr');
      const c1 = cell(t('gName')); c1.append(el('b', '', g.name)); if (g.alias) c1.append(el('small', 'mut mono', g.alias));
      const cs = cell(t('gSections')); const sw = el('div', 'secs'); secOf(g).forEach((k) => sw.append(el('span', 'badge sec-' + k, t({ boost: 'secBoost', items: 'secItems', topups: 'secTopups', importer: 'secImporter' }[k])))); if (!secOf(g).length) sw.append(el('span', 'mut', '—')); cs.append(sw);
      const c2 = cell(t('gId')); c2.append(el('span', 'mono', g.id == null ? '—' : String(g.id)));
      const c3 = cell(t('gSlug')); c3.append(el('span', 'mono', g.slug));
      const c4 = cell(t('gUsed')); c4.append(el('span', '', nfmt(used[g.slug] || 0)));
      const c5 = cell(t('gSource')); c5.append(el('span', 'badge off', { file: t('gSrcFile'), db: t('gSrcDb'), both: t('gSrcBoth'), legacy: t('gSrcLegacy') }[g.src] || ''));
      const c6 = cell(t('actions'), 'acts-cell'); const a = el('div', 'acts');
      const be = el('button', 'btn small', t('edit')); be.type = 'button'; be.onclick = () => openGame(g);
      a.append(be);
      if (g.src === 'db' || g.src === 'both') { const bd = el('button', 'btn small danger', g.src === 'both' ? t('gRevert') : t('gRemove')); bd.type = 'button'; bd.onclick = () => delGame(g); a.append(bd); }
      c6.append(a); tr.append(c1, cs, c2, c3, c4, c5, c6); b.append(tr);
    });
  }
  let editingGame = null; let slugTouched = false;
  const slugOf = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 32);
  function openGame(g) {
    editingGame = g || null; slugTouched = !!g;
    $('gdTitle').textContent = g ? t('gEditT') : t('gAddT');
    $('gdName').value = g ? g.name : ''; $('gdId').value = g && g.id != null ? g.id : ''; $('gdSlug').value = g ? g.slug : ''; $('gdSlug').disabled = !!g;
    $('gdAlias').value = g && g.alias ? g.alias : ''; $('gdErr').textContent = '';
    const gs = g ? (g.sections || ['boost']) : ['boost']; $('gdSecBox').querySelectorAll('input').forEach((c) => { c.checked = gs.includes(c.value); }); $('gameDlg').showModal(); $('gdName').focus();
  }
  $('gdName').addEventListener('input', () => { if (!slugTouched) $('gdSlug').value = slugOf($('gdName').value); });
  $('gdSlug').addEventListener('input', () => { slugTouched = true; });
  $('gcAdd').onclick = () => openGame(null);
  $('gdCancel').onclick = () => $('gameDlg').close();
  $('gcSearch').oninput = (e) => { S.gcQ = e.target.value; S.pg.games = 1; renderGames(); };
  $('gameForm').addEventListener('submit', async (ev) => {
    ev.preventDefault(); $('gdErr').textContent = '';
    const body = { name: $('gdName').value.trim(), id: $('gdId').value === '' ? null : Number($('gdId').value), slug: $('gdSlug').value.trim().toLowerCase(), alias: $('gdAlias').value.trim(), sections: [...$('gdSecBox').querySelectorAll('input:checked')].map((c) => c.value) };
    if (!body.name || !Number.isInteger(body.id) || body.id < 0) { $('gdErr').textContent = t('gErrInvalid'); return; }
    if (!body.alias) delete body.alias; if (!body.slug) delete body.slug;
    try {
      if (editingGame) await api('PUT', `/games/${encodeURIComponent(editingGame.slug)}`, body); else await api('POST', '/games', body);
      $('gameDlg').close(); toast(t('gSaved')); await load(true);
    } catch (e) { $('gdErr').textContent = e.code === 'GAME_EXISTS' ? t('gErrExists') : e.code === 'INVALID_INPUT' ? t('gErrInvalid') : e.message; }
  });
  async function delGame(g) {
    const rev = g.src === 'both';
    if (!(await confirmBox(rev ? t('gRevT') : t('gDelT'), (rev ? t('gRevX') : t('gDelX')) + '\n' + g.name, rev ? t('gRevert') : t('gRemove'), !rev))) return;
    try { await api('DELETE', `/games/${encodeURIComponent(g.slug)}`); toast(t('deleted')); await load(true); } catch (e) { toast(e.message, true); }
  }
  $('gcImport').onclick = () => { $('gimpText').value = ''; $('gimpFile').value = ''; $('giErr').textContent = ''; $('gimpDlg').showModal(); };
  $('giCancel').onclick = () => $('gimpDlg').close();
  $('gimpFile').onchange = async (e) => { const f = e.target.files[0]; if (f) $('gimpText').value = await f.text(); };
  $('gimpForm').addEventListener('submit', async (ev) => {
    ev.preventDefault(); $('giErr').textContent = '';
    let body; try { body = JSON.parse($('gimpText').value); } catch (e) { $('giErr').textContent = t('relBadJson'); return; }
    try {
      const r = await api('POST', '/games/import', Array.isArray(body) ? { games: body } : body);
      $('gimpDlg').close(); toast(`${t('gImported')} ${nfmt(r.added)} · ${t('gUpdated')} ${nfmt(r.updated)}` + (r.skipped.length ? ` · ${t('gSkipped')} ${nfmt(r.skipped.length)}` : ''), r.skipped.length > 0); await load(true);
    } catch (e) { $('giErr').textContent = e.message; }
  });


  // ---------- admin account (email / password) ----------
  function renderAdmin() {
    $('admCur').textContent = `${t('aCur')}: ${S.adminEmail || '…'}`;
    if (!S.adminEmail) api('GET', '/me').then((r) => { S.adminEmail = r.email || ''; $('admCur').textContent = `${t('aCur')}: ${S.adminEmail}`; }).catch(() => {});
  }
  function admErr(name, msg) { const f = $('admForm').querySelector(`.fe[data-for=${name}]`); if (f) f.textContent = msg || ''; }
  $('admForm').addEventListener('submit', async (ev) => {
    ev.preventDefault(); $('aErr').textContent = ''; ['aCur', 'aEmail', 'aNew', 'aNew2'].forEach((n) => admErr(n, ''));
    const cur = $('aCur').value, em = $('aEmail').value.trim(), pw = $('aNew').value, pw2 = $('aNew2').value; let ok = true;
    if (!cur) { admErr('aCur', t('aNeedCur')); ok = false; }
    if (em && !EMAIL_RE.test(em)) { admErr('aEmail', t('vEmail')); ok = false; }
    if (pw && (pw.length < 8 || pw.length > 72)) { admErr('aNew', t('vPw')); ok = false; }
    if (pw && pw !== pw2) { admErr('aNew2', t('aMismatch')); ok = false; }
    if (ok && !em && !pw) { $('aErr').textContent = t('aNothing'); ok = false; }
    if (!ok) return;
    const body = { currentPassword: cur }; if (em) body.email = em; if (pw) body.newPassword = pw;
    const btn = $('aSave'); btn.disabled = true;
    try {
      const r = await api('PATCH', '/account', body); S.adminEmail = r.email || S.adminEmail;
      ['aCur', 'aEmail', 'aNew', 'aNew2'].forEach((n) => { $(n).value = ''; }); renderAdmin(); toast(t('aSaved'));
    } catch (e) { if (e.status === 401 && e.code === 'INVALID_CREDENTIALS') admErr('aCur', t('aWrongCur')); else $('aErr').textContent = e.message; }
    finally { btn.disabled = false; }
  });

  // ---------- chrome ----------
  $('newBtn').onclick = () => openForm(null);
  $('search').oninput = (e) => { S.q = e.target.value; S.pg.acct = 1; render(); };
  $('gameFilter').onchange = (e) => { S.game = e.target.value; S.pg.acct = 1; render(); };
  $('sortSel').onchange = (e) => { S.sort = e.target.value; S.pg.acct = 1; render(); };
  $('gcSec').onchange = (e) => { S.gcSec = e.target.value; S.pg.games = 1; renderGames(); };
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
