'use strict';
(function () {
  const T = {
    ar: {
      title: 'لوحة تحكم Autorado', email: 'الإيميل', password: 'الباسورد', signin: 'دخول', signout: 'خروج',
      search: 'بحث...', newUser: '+ حساب جديد', store: 'اسم المتجر', games: 'الألعاب', sub: 'الاشتراك', device: 'الجهاز',
      status: 'الحالة', storeName: 'اسم حساب البائع على Eldorado', permanent: 'دائم', untilDate: 'حتى تاريخ', note: 'ملاحظة',
      disabled: 'الحساب معطّل', cancel: 'إلغاء', save: 'حفظ', gen: 'توليد', edit: 'تعديل', kick: 'تسجيل خروج الجهاز', del: 'حذف',
      pwNew: 'الباسورد', pwEdit: 'باسورد جديد (اتركه فارغاً بدون تغيير)', createTitle: 'حساب جديد', editTitle: 'تعديل الحساب',
      noDevice: 'غير متصل', active: 'نشط', expired: 'منتهي', off: 'معطّل', perm: 'دائم', until: 'حتى', saved: 'تم الحفظ',
      kicked: 'تم تسجيل الخروج', deleted: 'تم الحذف', confirmDel: 'حذف هذا الحساب نهائياً؟', confirmKick: 'تسجيل خروج الجهاز الآن؟',
      total: 'الكل', online: 'متصل الآن', expiredN: 'منتهي', needDate: 'اختر تاريخ الانتهاء', wrong: 'بيانات الدخول غير صحيحة',
      seen: 'آخر نشاط', pwCreated: 'الباسورد (احفظه وأرسله للمستخدم)',
    },
    en: {
      title: 'Autorado Admin', email: 'Email', password: 'Password', signin: 'Sign in', signout: 'Sign out',
      search: 'Search...', newUser: '+ New account', store: 'Store name', games: 'Games', sub: 'Subscription', device: 'Device',
      status: 'Status', storeName: 'Eldorado seller store name', permanent: 'Permanent', untilDate: 'Until date', note: 'Note',
      disabled: 'Account disabled', cancel: 'Cancel', save: 'Save', gen: 'Generate', edit: 'Edit', kick: 'Force logout', del: 'Delete',
      pwNew: 'Password', pwEdit: 'New password (leave empty to keep)', createTitle: 'New account', editTitle: 'Edit account',
      noDevice: 'Not connected', active: 'Active', expired: 'Expired', off: 'Disabled', perm: 'Permanent', until: 'Until', saved: 'Saved',
      kicked: 'Logged out', deleted: 'Deleted', confirmDel: 'Delete this account permanently?', confirmKick: 'Force logout this device now?',
      total: 'Total', online: 'Online now', expiredN: 'Expired', needDate: 'Pick an expiry date', wrong: 'Wrong email or password',
      seen: 'Last seen', pwCreated: 'Password (save it and send to the user)',
    },
  };
  let lang = localStorage.getItem('lang') || 'ar';
  const t = (k) => T[lang][k] || k;
  const $ = (id) => document.getElementById(id);
  let users = [], games = [], editingId = null;

  function applyLang() {
    document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.querySelectorAll('[data-i18n]').forEach((e) => { e.textContent = t(e.dataset.i18n); });
    document.querySelectorAll('[data-i18n-ph]').forEach((e) => { e.placeholder = t(e.dataset.i18nPh); });
    $('langBtn').textContent = lang === 'ar' ? 'EN' : 'عربي';
    document.title = t('title');
  }

  async function api(method, url, body) {
    const r = await fetch('/admin/api' + url, {
      method, credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'dashboard' },
      body: body ? JSON.stringify(body) : undefined,
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(j.message || 'Error'); e.status = r.status; e.code = j.code; throw e; }
    return j;
  }
  function toast(msg) { const e = $('toast'); e.textContent = msg; e.classList.remove('hidden'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.add('hidden'), 2500); }
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const fmt = (d) => (d ? new Date(d).toLocaleString(lang === 'ar' ? 'ar-EG' : undefined, { dateStyle: 'short', timeStyle: 'short' }) : '');

  function show(sel) { $('login').classList.toggle('hidden', sel !== 'login'); $('app').classList.toggle('hidden', sel !== 'app'); }

  async function load() {
    const [m, u] = await Promise.all([api('GET', '/meta'), api('GET', '/users')]);
    games = m.games; users = u.users; render();
  }

  function render() {
    const q = $('search').value.trim().toLowerCase();
    const list = users.filter((u) => !q || (u.email + ' ' + u.storeName + ' ' + u.note).toLowerCase().includes(q));
    const online = users.filter((u) => u.device).length;
    const exp = users.filter((u) => u.expired).length;
    const st = $('stats'); st.textContent = '';
    [[t('total'), users.length], [t('online'), online], [t('expiredN'), exp]].forEach(([k, v]) => {
      const d = el('div', 'stat'); d.append(el('b', '', String(v)), el('span', 'mut', k)); st.append(d);
    });
    const body = $('rows'); body.textContent = '';
    for (const u of list) {
      const tr = el('tr');
      const c1 = el('td'); c1.append(el('div', '', u.email)); if (u.note) c1.append(el('div', 'mut', u.note));
      const c3 = el('td'); u.games.forEach((g) => c3.append(el('span', 'pill', g)));
      const c4 = el('td', u.expired ? 'bad' : '', u.permanent ? t('perm') : t('until') + ' ' + u.expiresAt);
      const c5 = el('td');
      if (u.device) { c5.append(el('div', 'ok', u.device.name || '-'), el('div', 'mut', t('seen') + ' ' + fmt(u.device.lastSeen))); }
      else c5.append(el('span', 'mut', t('noDevice')));
      const c6 = el('td');
      c6.append(el('span', u.disabled ? 'bad' : u.expired ? 'warn' : 'ok', u.disabled ? t('off') : u.expired ? t('expired') : t('active')));
      const c7 = el('td'); const a = el('div', 'acts');
      const be = el('button', '', t('edit')); be.onclick = () => openForm(u);
      const bk = el('button', '', t('kick')); bk.disabled = !u.device; bk.onclick = () => kick(u);
      const bd = el('button', 'danger', t('del')); bd.onclick = () => del(u);
      a.append(be, bk, bd); c7.append(a);
      tr.append(c1, el('td', '', u.storeName), c3, c4, c5, c6, c7); body.append(tr);
    }
  }

  async function kick(u) { if (!confirm(t('confirmKick'))) return; await api('POST', `/users/${u.id}/logout`); toast(t('kicked')); load(); }
  async function del(u) { if (!confirm(t('confirmDel') + '\n' + u.email)) return; await api('DELETE', `/users/${u.id}`); toast(t('deleted')); load(); }

  const f = () => $('userForm');
  function genPw() {
    const a = new Uint8Array(12); crypto.getRandomValues(a);
    const cs = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    return Array.from(a, (x) => cs[x % cs.length]).join('');
  }
  function openForm(u) {
    editingId = u ? u.id : null;
    $('dlgTitle').textContent = u ? t('editTitle') : t('createTitle');
    $('pwLabel').textContent = u ? t('pwEdit') : t('pwCreated');
    const x = f().elements;
    x.email.value = u ? u.email : ''; x.password.value = u ? '' : genPw(); x.password.required = !u;
    x.storeName.value = u ? u.storeName : ''; x.note.value = u ? u.note : ''; x.disabled.checked = u ? u.disabled : false;
    const perm = u ? u.permanent : false;
    f().querySelector('input[value=perm]').checked = perm; f().querySelector('input[value=date]').checked = !perm;
    x.expiresAt.value = u && u.expiresAt ? u.expiresAt : '';
    const box = $('gameBox'); box.textContent = '';
    games.forEach((g) => {
      const l = el('label'); const c = document.createElement('input'); c.type = 'checkbox'; c.value = g.id;
      c.checked = !!(u && u.games.includes(g.id)); l.append(c, document.createTextNode(' ' + g.name)); box.append(l);
    });
    $('formErr').textContent = ''; $('dlg').showModal();
  }

  $('userForm').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const x = f().elements; $('formErr').textContent = '';
    const perm = f().querySelector('input[value=perm]').checked;
    if (!perm && !x.expiresAt.value) { $('formErr').textContent = t('needDate'); return; }
    const body = {
      email: x.email.value.trim(), storeName: x.storeName.value.trim(), note: x.note.value,
      games: [...$('gameBox').querySelectorAll('input:checked')].map((c) => c.value),
      permanent: perm, disabled: x.disabled.checked,
    };
    if (!perm) body.expiresAt = x.expiresAt.value;
    if (x.password.value) body.password = x.password.value;
    try {
      if (editingId) await api('PATCH', `/users/${editingId}`, body); else await api('POST', '/users', body);
      $('dlg').close(); toast(t('saved')); load();
    } catch (e) { $('formErr').textContent = e.message; }
  });

  $('genBtn').onclick = () => { f().elements.password.value = genPw(); };
  $('cancelBtn').onclick = () => $('dlg').close();
  $('newBtn').onclick = () => openForm(null);
  $('search').oninput = render;
  $('langBtn').onclick = () => { lang = lang === 'ar' ? 'en' : 'ar'; localStorage.setItem('lang', lang); applyLang(); render(); };
  $('outBtn').onclick = async () => { await api('POST', '/logout'); show('login'); };
  $('loginForm').addEventListener('submit', async (ev) => {
    ev.preventDefault(); $('loginErr').textContent = '';
    const x = ev.target.elements;
    try { await api('POST', '/login', { email: x.email.value, password: x.password.value }); x.password.value = ''; await start(); }
    catch (e) { $('loginErr').textContent = e.status === 401 ? t('wrong') : e.message; }
  });

  async function start() { try { await load(); show('app'); } catch (e) { show('login'); } }
  applyLang(); start();
})();
