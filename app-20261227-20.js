/* QuayTrade v1 — client app + admin panel.
   All authority lives in the database (RLS + security-definer RPCs). This file only renders. */
(function () {
  'use strict';

  var cfg = window.QT_CONFIG || {};
  var DEV_KEY = 'qt_device_token';
  var devTok = null;
  try { devTok = localStorage.getItem(DEV_KEY) || null; } catch (e) { devTok = null; }
  var sb = window.supabase.createClient(cfg.url, cfg.anon,
    devTok ? { global: { headers: { 'x-device-token': devTok } } } : {});
  var appEl = document.getElementById('app');
  var tabbar = document.getElementById('tabbar');
  var logoutBtn = document.getElementById('logoutBtn');
  var adminTab = document.getElementById('adminTab');

  var state = { session: null, profile: null, device: !!devTok, asset: 'gold', timer: null, adminTab: 'clients', newInvite: null, inviteRequired: false, siteClosed: false, siteMessage: '', showLogin: false, adminUser: null, supportThread: null };

  // ---------------------------------------------------------------- helpers
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function money(n) {
    return Number(n || 0).toLocaleString('ar-EG-u-nu-latn', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function dt(s) {
    if (!s) return '';
    var loc = (window.QT_I18N && window.QT_I18N.lang === 'en') ? 'en-GB' : 'ar-EG-u-nu-latn';
    return new Date(s).toLocaleString(loc, { dateStyle: 'medium', timeStyle: 'short' });
  }
  function day(s) {
    var loc0 = (window.QT_I18N && window.QT_I18N.lang === 'en') ? 'en-GB' : 'ar-EG-u-nu-latn';
    if (!s) return '';
    return new Date(s).toLocaleDateString(loc0, { dateStyle: 'medium' });
  }
  function statusPill(status) {
    var map = {
      draft: ['wait', 'لم يبدأ'], under_review: ['warn', 'قيد المراجعة'], approved: ['ok', 'مقبول'], rejected: ['bad', 'مرفوض'],
      awaiting_transfer: ['wait', 'بانتظار التحويل'], review: ['warn', 'بانتظار المراجعة'],
      ambiguous: ['warn', 'بانتظار المراجعة'], credited: ['ok', 'تم الرصد'], expired: ['wait', 'منتهي']
    };
    var v = map[status] || ['wait', status || ''];
    return '<span class="pill ' + v[0] + '">' + esc(v[1]) + '</span>';
  }
  function wPill(status) {
    var map = {
      pending: ['warn', 'بانتظار الموافقة'],
      approved: ['wait', 'اتوافق — جاري التحويل'],
      paid: ['ok', 'تم التحويل'],
      rejected: ['bad', 'مرفوض'],
      cancelled: ['wait', 'ملغي']
    };
    var v = map[status] || ['wait', status || ''];
    return '<span class="pill ' + v[0] + '">' + esc(v[1]) + '</span>';
  }
  function errMsg(e) {
    var m = (e && (e.message || e.error_description || e.error)) || 'حصل خطأ غير متوقع';
    return String(m).replace(/^[A-Z]+:\s*/, '');
  }
  function setBusy(btn, busy, label) {
    if (!btn) return;
    btn.disabled = busy;
    if (busy) { btn.dataset.label = btn.textContent; btn.textContent = label || 'لحظة…'; }
    else if (btn.dataset.label) { btn.textContent = btn.dataset.label; }
  }
  function flash(target, kind, text) {
    var box = target.querySelector('.msg');
    if (!box) { box = document.createElement('div'); target.insertBefore(box, target.firstChild); }
    box.className = 'msg ' + kind;
    box.textContent = text;
    box.scrollIntoView({ block: 'nearest' });
  }
  function isStaff() {
    if (state.device) return true;
    return state.profile && ['admin', 'finance', 'compliance'].indexOf(state.profile.role) >= 0;
  }
  function stopPoll() {
    if (state.timer) { clearInterval(state.timer); state.timer = null; }
  }

  // ---------------------------------------------------------------- data
  function loadProfile() {
    return sb.from('qt_profiles').select('*').eq('id', state.session.user.id).single()
      .then(function (r) { state.profile = r.data; return r.data; });
  }

  // ---------------------------------------------------------------- auth view
  function renderHolding() {
    stopPoll();
    document.body.classList.add('holding');
    tabbar.classList.add('hidden');
    logoutBtn.classList.add('hidden');
    appEl.innerHTML = '<div class="card" style="text-align:center;padding:40px 18px">' +
      '<div class="brand" style="justify-content:center;color:var(--navy);font-size:22px">' +
        '<svg viewBox="0 0 32 32" style="width:28px;height:28px" aria-hidden="true">' +
          '<circle cx="16" cy="16" r="13" fill="none" stroke="currentColor" stroke-width="2.6"/>' +
          '<path d="M8 20c4-8 12-8 16 0" fill="none" stroke="#03B375" stroke-width="2.8" stroke-linecap="round"/></svg>' +
        '<span>QuayTrade</span>' +
      '</div>' +
      '<p class="muted" style="margin-top:20px;font-size:15px">' +
        esc(state.siteMessage || 'الخدمة متوقفة مؤقتاً. بنرجع قريب.') + '</p>' +
      '<div style="margin-top:28px"><a href="#" id="staffLogin" class="muted" style="font-size:12px">دخول فريق العمل</a></div>' +
      '</div>';
    var link = document.getElementById('staffLogin');
    if (link) link.addEventListener('click', function (ev) {
      ev.preventDefault();
      state.showLogin = true;
      sb.auth.signOut().then(function () {
        state.session = null; state.profile = null;
        renderAuth('signin');
      });
    });
  }

  function renderAuth(mode) {
    stopPoll();
    if (state.siteClosed) mode = 'signin';
    tabbar.classList.add('hidden');
    logoutBtn.classList.add('hidden');
    appEl.innerHTML =
      '<div class="card">' +
        '<h1>أهلاً بيك في QuayTrade</h1>' +
        '<div class="tabs">' +
          '<button type="button" data-mode="signin" class="' + (mode !== 'signup' ? 'active' : '') + '">دخول</button>' +
          (state.siteClosed ? '' : '<button type="button" data-mode="signup" class="' + (mode === 'signup' ? 'active' : '') + '">حساب جديد</button>') +
        '</div>' +
        '<form id="authForm" novalidate>' +
          (mode === 'signup'
            ? '<label for="full_name">الاسم بالكامل</label><input id="full_name" name="full_name" autocomplete="name" required>' +
              '<label for="phone">رقم الموبايل</label><input id="phone" name="phone" inputmode="tel" placeholder="01xxxxxxxxx" required>' +
              (state.inviteRequired
                ? '<label for="invite">كود الدعوة</label><input id="invite" name="invite" autocomplete="off" placeholder="XXXXXXXX" required>'
                : '')
            : '') +
          '<label for="email">البريد الإلكتروني</label><input id="email" name="email" type="email" autocomplete="email" required>' +
          '<label for="password">كلمة السر</label><input id="password" name="password" type="password" autocomplete="' + (mode === 'signup' ? 'new-password' : 'current-password') + '" minlength="8" required>' +
          '<div style="margin-top:16px"><button type="submit" style="width:100%">' + (mode === 'signup' ? 'افتح حساب' : 'دخول') + '</button></div>' +
        '</form>' +
        '<p class="muted" style="margin-top:14px">' +
          (mode === 'signup'
            ? 'بالمتابعة أنت موافق على الشروط وسياسة الخصوصية وسياسة المخاطر.'
            : 'الحساب بيتقفل بعد 5 محاولات دخول غلط.') +
        '</p>' +
      '</div>' +
      '<p style="text-align:center;margin-top:16px"><a href="#" id="devLoginLink" class="muted" style="font-size:13px">دخول جهاز الإدارة</a></p>' +
      (mode === 'signup' ? '' : '<p style="text-align:center;margin-top:4px"><a href="#" id="forgotLink" class="muted" style="font-size:13px">نسيت كلمة السر؟</a></p>');

    appEl.querySelectorAll('[data-mode]').forEach(function (b) {
      b.addEventListener('click', function () { renderAuth(b.dataset.mode); });
    });

    var devLink = document.getElementById('devLoginLink');
    if (devLink) devLink.addEventListener('click', function (ev) { ev.preventDefault(); renderDeviceLogin(); });

    var forgot = document.getElementById('forgotLink');
    if (forgot) forgot.addEventListener('click', function (ev) {
      ev.preventDefault();
      var em = (document.getElementById('email').value || '').trim();
      if (!em) { flash(appEl.querySelector('.card'), 'err', 'اكتب بريدك الأول وبعدين اضغط نسيت كلمة السر'); return; }
      forgot.textContent = 'جاري الإرسال…';
      sb.auth.resetPasswordForEmail(em, { redirectTo: location.origin }).then(function (r) {
        if (r.error) throw r.error;
        flash(appEl.querySelector('.card'), 'ok', 'بعتنالك لينك على ' + em + ' تغيّر منه كلمة السر.');
        forgot.textContent = 'نسيت كلمة السر؟';
      }).catch(function (e) {
        forgot.textContent = 'نسيت كلمة السر؟';
        flash(appEl.querySelector('.card'), 'err', errMsg(e));
      });
    });

    var form = document.getElementById('authForm');
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var btn = form.querySelector('button[type=submit]');
      var email = document.getElementById('email').value.trim();
      var password = document.getElementById('password').value;
      setBusy(btn, true);
      var p;
      if (mode === 'signup') {
        var full = document.getElementById('full_name').value.trim();
        var phone = document.getElementById('phone').value.trim();
        var inviteEl = document.getElementById('invite');
        var code = inviteEl ? (inviteEl.value || '').trim().toUpperCase() : '';
        if (!full || !phone) { setBusy(btn, false); flash(form.parentNode, 'err', 'اكتب الاسم ورقم الموبايل'); return; }
        if (state.inviteRequired && !code) { setBusy(btn, false); flash(form.parentNode, 'err', 'اكتب كود الدعوة'); return; }
        var meta = { full_name: full, phone: phone };
        if (code) meta.invite_code = code;
        var doSignUp = function () {
          return sb.auth.signUp({ email: email, password: password, options: { data: meta } });
        };
        p = state.inviteRequired
          ? sb.rpc('qt_check_invite', { p_code: code }).then(function (r) {
              if (r.error) throw r.error;
              if (!r.data || !r.data.valid) throw new Error((r.data && r.data.reason) || 'كود الدعوة غلط');
              return doSignUp();
            })
          : doSignUp();
      } else {
        p = sb.auth.signInWithPassword({ email: email, password: password });
      }
      p.then(function (r) {
        if (r.error) throw r.error;
        if (mode === 'signup' && !r.data.session) {
          throw new Error('اتعمل الحساب. افتح اللينك اللي وصلك على البريد لتفعيل الحساب، وبعدها ادخل.');
        }
        return sb.auth.getSession();
      }).then(function (r) {
        state.session = r.data.session;
        return loadProfile();
      }).then(function () {
        location.hash = '#/markets';
        render();
      }).catch(function (e) {
        setBusy(btn, false);
        flash(form.parentNode, 'err', errMsg(e));
      });
    });
  }

  // ------------------------------------------------------- device activation
  function renderDeviceLogin() {
    stopPoll();
    tabbar.classList.add('hidden');
    logoutBtn.classList.add('hidden');
    appEl.innerHTML =
      '<div class="card">' +
        '<h1>دخول جهاز الإدارة</h1>' +
        '<form id="devForm" novalidate>' +
          '<label for="devcode">كود التفعيل</label>' +
          '<input id="devcode" autocomplete="one-time-code" autocapitalize="characters" placeholder="XXXXXXXX" required>' +
          '<label for="devlabel">اسم الجهاز</label>' +
          '<input id="devlabel" autocomplete="off" placeholder="موبايل شا">' +
          '<div style="margin-top:16px"><button type="submit" style="width:100%">فعّل الجهاز</button></div>' +
        '</form>' +
        '<p class="muted" style="margin-top:14px">الكود بيتستخدم مرة واحدة وبيخلص بسرعة. لو معاكش كود، اطلبه من جهاز متفعّل أو من مسؤول النظام.</p>' +
        '<p style="text-align:center;margin-top:14px"><a href="#" id="devBack" class="muted" style="font-size:13px">رجوع للدخول العادي</a></p>' +
      '</div>';

    document.getElementById('devBack').addEventListener('click', function (ev) {
      ev.preventDefault();
      renderAuth('signin');
    });

    var form = document.getElementById('devForm');
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var btn = form.querySelector('button[type=submit]');
      var code = (document.getElementById('devcode').value || '').trim().toUpperCase();
      var label = (document.getElementById('devlabel').value || '').trim();
      if (code.length < 6) { flash(appEl.querySelector('.card'), 'err', 'اكتب كود التفعيل كامل'); return; }
      setBusy(btn, true, 'جاري التفعيل…');
      sb.rpc('qt_device_activate', { p_code: code, p_label: label || 'جهاز' }).then(function (r) {
        if (r.error) throw r.error;
        if (!r.data || !r.data.token) throw new Error('CODE: الكود غلط أو انتهى');
        try { localStorage.setItem(DEV_KEY, r.data.token); } catch (e) {}
        location.hash = '#/admin';
        location.reload();
      }).catch(function (e) {
        setBusy(btn, false);
        flash(appEl.querySelector('.card'), 'err', errMsg(e));
      });
    });
  }


  // ---------------------------------------------------------------- markets
  function pctCell(v) {
    var n = Number(v == null ? 0 : v);
    if (Math.abs(n) < 0.005) return '<span dir="ltr" class="flat">0.00%</span>';
    return '<span dir="ltr" class="' + (n > 0 ? 'up' : 'down') + '">' + (n > 0 ? '+' : '') + n.toFixed(2) + '%</span>';
  }

  function renderMarkets() {
    stopPoll();
    appEl.innerHTML = '<div class="loading">جاري التحميل…</div>';
    sb.rpc('qt_market_board').then(function (r) {
      if (r.error) throw r.error;
      var d = r.data || {};
      var inst = d.instruments || [];
      var idx = d.indices || [];
      if (!inst.length) { appEl.innerHTML = '<div class="msg err">مفيش أصول متاحة للتداول.</div>'; return; }

      var strip = idx.length
        ? '<div class="card" style="padding:12px 10px">' +
            '<div class="muted" style="margin-bottom:8px">مؤشرات السوق</div>' +
            '<div class="idx-strip">' + idx.map(function (i) {
              return '<div class="idx"><div class="idx-name">' + esc(i.name_ar) + '</div>' +
                '<div class="num idx-val">' + Number(i.value).toLocaleString('en-US', { maximumFractionDigits: 2 }) + '</div>' +
                '<div class="idx-chg">' + pctCell(i.change_pct) + '</div></div>';
            }).join('') + '</div>' +
          '</div>'
        : '';

      var rows = inst.map(function (x) {
        return '<a class="inst-row" href="#/trade/' + esc(x.asset) + '">' +
          '<div class="inst-top"><strong>' + esc(x.name_ar) + '</strong>' +
            (x.stale ? '<span class="pill bad">سعر قديم</span>' : pctCell(x.change_pct)) + '</div>' +
          '<div class="inst-price num">' + money(x.price_egp) + ' <small>جنيه / ' + esc(x.unit_ar) + '</small></div>' +
          '<div class="inst-meta muted">' +
            (x.change == null ? '' : 'التغير ' + (Number(x.change) >= 0 ? '+' : '') + money(x.change) + ' · ') +
            (x.day_high_egp ? 'أعلى ' + money(x.day_high_egp) + ' · أدنى ' + money(x.day_low_egp) + ' · ' : '') +
            'حيازتك ' + qty(x.holding) + ' ' + esc(x.unit_ar) +
          '</div></a>';
      }).join('');

      appEl.innerHTML = strip + '<div class="card" style="padding:10px">' + rows + '</div>' +
        '<p class="muted" style="text-align:center;margin-top:10px">الأسعار بتتحدث كل دقيقتين · الدولار ' +
        Number(d.fx || 0).toFixed(4) + ' جنيه</p>';
    }).catch(function (e) {
      appEl.innerHTML = '<div class="msg err">' + esc(errMsg(e)) + '</div>';
    });
  }

  // ---------------------------------------------------------------- home
  function renderHome() {
    stopPoll();
    var p = state.profile || {};
    appEl.innerHTML = '<div class="loading">جاري التحميل…</div>';
    Promise.all([
      sb.rpc('qt_my_wallet'),
      sb.from('qt_ledger').select('*').order('created_at', { ascending: false }).limit(8),
      sb.from('qt_deposit_requests').select('*').order('created_at', { ascending: false }).limit(3),
      sb.rpc('qt_my_withdrawals'),
      sb.from('qt_notifications').select('*').order('created_at', { ascending: false }).limit(4)
    ]).then(function (res) {
      var w = res[0].data || {};
      var avail = Number(w.available || 0);
      var held = Number(w.held || 0);
      var ledger = res[1].data || [];
      var deposits = res[2].data || [];
      var withdrawals = res[3].data || [];
      var notes = res[4].data || [];
      var kyc = p.kyc_status || 'draft';

      var kycBlock =
        kyc === 'approved'
          ? '<div class="msg ok">تم التحقق من هويتك. تقدر تودع وتسحب.</div>'
          : kyc === 'under_review'
            ? '<div class="msg info">مستنداتك تحت المراجعة. بنرجعلك بالنتيجة، ومش محتاج ترفعها تاني.</div>'
            : kyc === 'rejected'
              ? '<div class="msg err">اترفض التحقق. راجع الملاحظة وارفع المستندات تاني. <a href="#/kyc">ارفع من جديد</a></div>'
              : '<div class="msg info">قبل ما تودع، لازم نتحقق من هويتك. <a href="#/kyc">ابدأ التحقق</a></div>';

      var notesBlock = notes.length
        ? '<div class="card"><h2>التنبيهات</h2>' + notes.map(function (n) {
            return '<div class="doc"><div>' +
              '<div>' + (n.read_at ? '' : '<span class="dot"></span>') + esc(n.title) + '</div>' +
              (n.body ? '<div class="muted">' + esc(n.body) + '</div>' : '') +
              '<div class="muted">' + esc(dt(n.created_at)) + '</div>' +
              '</div></div>';
          }).join('') + '</div>'
        : '';

      appEl.innerHTML =
        '<div class="card">' +
          '<div class="muted">الرصيد المتاح</div>' +
          '<div class="balance">' + money(avail) + ' <small>جنيه</small></div>' +
          (held > 0 ? '<div class="muted">محجوز في طلب سحب: ' + money(held) + ' جنيه</div>' : '') +
          '<div style="margin-top:6px">' + statusPill(kyc) +
            (p.client_id ? ' <span class="pill wait">رقم العميل ' + esc(p.client_id) + '</span>' : '') + '</div>' +
          '<div class="row" style="margin-top:16px">' +
            '<button type="button" id="goDeposit">إيداع</button>' +
            '<button type="button" id="goWithdraw" class="secondary">سحب</button>' +
          '</div>' +
          '<div class="row" style="margin-top:10px">' +
            '<button type="button" class="secondary" id="goKyc">التحقق من الهوية</button>' +
          '</div>' +
        '</div>' +
        kycBlock +
        notesBlock +
        '<div class="card">' +
          '<h2>آخر الحركات</h2>' +
          (ledger.length
            ? '<table><thead><tr><th>التاريخ</th><th>النوع</th><th>المبلغ</th></tr></thead><tbody>' +
              ledger.map(function (l) {
                var label = { deposit: 'إيداع', withdrawal: 'سحب', fee: 'رسوم', adjustment: 'تسوية' }[l.kind] || l.kind;
                if (l.status === 'held') label += ' — محجوز';
                if (l.status === 'released') label += ' — اتلغى';
                return '<tr><td>' + esc(dt(l.created_at)) + '</td><td>' + esc(label) + '</td><td class="num">' +
                  money(l.amount) + '</td></tr>';
              }).join('') + '</tbody></table>'
            : '<div class="empty">مفيش حركات لسه. أول إيداع هيظهر هنا.</div>') +
        '</div>' +
        (withdrawals.length
          ? '<div class="card"><h2>طلبات السحب</h2><table><thead><tr><th>التاريخ</th><th>الحالة</th><th>المبلغ</th></tr></thead><tbody>' +
            withdrawals.map(function (x) {
              return '<tr><td>' + esc(day(x.created_at)) + '</td><td>' + wPill(x.status) +
                '</td><td class="num">' + money(x.amount) + '</td></tr>';
            }).join('') + '</tbody></table></div>'
          : '') +
        (deposits.length
          ? '<div class="card"><h2>طلبات الإيداع</h2><table><thead><tr><th>التاريخ</th><th>الحالة</th><th>المبلغ</th></tr></thead><tbody>' +
            deposits.map(function (d) {
              return '<tr><td>' + esc(day(d.created_at)) + '</td><td>' +
                statusPill(d.status) + '</td><td class="num">' + money(d.amount) + '</td></tr>';
            }).join('') + '</tbody></table></div>'
          : '');

      document.getElementById('goDeposit').addEventListener('click', function () { location.hash = '#/deposit'; });
      document.getElementById('goWithdraw').addEventListener('click', function () { location.hash = '#/withdraw'; });
      document.getElementById('goKyc').addEventListener('click', function () { location.hash = '#/kyc'; });

      if (notes.some(function (n) { return !n.read_at; })) sb.rpc('qt_mark_notifications_read');
    }).catch(function (e) {
      appEl.innerHTML = '<div class="msg err">' + esc(errMsg(e)) + '</div>';
    });
  }

  // ---------------------------------------------------------------- kyc
  function renderKyc() {
    stopPoll();
    var p = state.profile || {};
    if (p.kyc_status === 'approved') {
      appEl.innerHTML = '<div class="card"><h1>التحقق من الهوية</h1><div class="msg ok">هويتك متحقق منها بالفعل.</div>' +
        '<div class="kv"><span>الاسم</span><span>' + esc(p.full_name || '—') + '</span></div>' +
        '<div class="kv"><span>الرقم القومي</span><span>' + esc(p.national_id || '—') + '</span></div>' +
        '<div class="kv"><span>ملف المخاطر</span><span>' + esc({ conservative: 'متحفظ', balanced: 'متوازن', growth: 'نمو' }[p.risk_profile] || '—') + '</span></div></div>';
      return;
    }
    appEl.innerHTML =
      '<div class="card">' +
        '<h1>التحقق من الهوية</h1>' +
        '<p class="lead">محتاجين صورة بطاقة الرقم القومي (وش وضهر) وسيلفي. المستندات بتتخزن مشفرة، وبتتفتح للمراجعة بس.</p>' +
        '<p class="muted">بياناتك بتتستخدم للتحقق من الهوية ومتطلبات مكافحة غسل الأموال.</p>' +
        '<form id="kycForm">' +
          '<label for="kname">الاسم رباعي كما في البطاقة</label><input id="kname" value="' + esc(p.full_name || '') + '" required>' +
          '<label for="knid">الرقم القومي</label><input id="knid" inputmode="numeric" maxlength="14" value="' + esc(p.national_id || '') + '" required>' +
          '<label for="kcity">المحافظة / المدينة</label><input id="kcity" value="' + esc(p.city || '') + '">' +
          '<label for="krisk">ملف المخاطر المناسب ليك</label>' +
          '<select id="krisk"><option value="">اختر</option><option value="conservative">متحفظ — مخاطرة قليلة</option>' +
          '<option value="balanced">متوازن</option><option value="growth">نمو — مخاطرة أعلى</option></select>' +
          '<label for="idf">بطاقة الرقم القومي — الوش</label><input id="idf" type="file" accept="image/*,application/pdf" required>' +
          '<label for="idb">بطاقة الرقم القومي — الضهر</label><input id="idb" type="file" accept="image/*,application/pdf" required>' +
          '<label for="selfie">سيلفي واضح</label><input id="selfie" type="file" accept="image/*" required>' +
          '<div style="margin-top:18px"><button type="submit" style="width:100%">ارفع المستندات</button></div>' +
        '</form>' +
      '</div>';

    var form = document.getElementById('kycForm');
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var btn = form.querySelector('button[type=submit]');
      var uid = state.session.user.id;
      var files = [
        ['id_front', document.getElementById('idf').files[0]],
        ['id_back', document.getElementById('idb').files[0]],
        ['selfie', document.getElementById('selfie').files[0]]
      ];
      if (files.some(function (f) { return !f[1]; })) { flash(form.parentNode, 'err', 'ارفع الصور التلاتة'); return; }
      setBusy(btn, true, 'جاري الرفع…');
      var docs = [];
      files.reduce(function (chain, item) {
        return chain.then(function () {
          var kind = item[0], file = item[1];
          var ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
          var path = uid + '/' + kind + '-' + Date.now() + '.' + ext;
          return sb.storage.from('kyc').upload(path, file, { upsert: true, contentType: file.type }).then(function (r) {
            if (r.error) throw r.error;
            docs.push({ kind: kind, path: path });
          });
        });
      }, Promise.resolve()).then(function () {
        return sb.rpc('qt_submit_kyc', {
          p_full_name: document.getElementById('kname').value.trim(),
          p_national_id: document.getElementById('knid').value.trim(),
          p_city: document.getElementById('kcity').value.trim(),
          p_risk: document.getElementById('krisk').value || null,
          p_docs: docs
        });
      }).then(function (r) {
        if (r.error) throw r.error;
        return loadProfile();
      }).then(function () {
        location.hash = '#/markets';
        render();
      }).catch(function (e) {
        setBusy(btn, false);
        flash(form.parentNode, 'err', errMsg(e));
      });
    });
  }

  // ---------------------------------------------------------------- deposit
  function renderDeposit() {
    stopPoll();
    appEl.innerHTML = '<div class="loading">جاري التحميل…</div>';
    sb.from('qt_deposit_requests').select('*').order('created_at', { ascending: false }).limit(10)
      .then(function (r) {
        var list = r.data || [];
        var active = list.filter(function (d) {
          return ['awaiting_transfer', 'review', 'ambiguous'].indexOf(d.status) >= 0;
        })[0];

        var formBlock =
          '<div class="card">' +
            '<h1>إيداع</h1>' +
            '<p class="lead">بتحوّل من محفظتك الشخصية لمحفظة الاستلام، وترفع سكرين شوت التحويل، وفريقنا بيراجع ويأكد مع الوكيل، وبعدها رصيدك بيترصد هنا.</p>' +
            '<form id="depForm">' +
              '<label for="sender">هتحوّل من رقم المحفظة</label>' +
              '<input id="sender" inputmode="tel" placeholder="01xxxxxxxxx" value="' + esc((state.profile && state.profile.wallet_number) || '') + '" required>' +
              '<div class="muted" style="margin-top:6px">نفس الرقم المسجل باسمك، عشان نطابق التحويل بيه.</div>' +
              '<label for="amount">المبلغ بالجنيه</label>' +
              '<input id="amount" inputmode="decimal" placeholder="5000" required>' +
              '<div class="muted" style="margin-top:6px">أقل مبلغ 100 جنيه.</div>' +
              '<div style="margin-top:16px"><button type="submit" style="width:100%">كمّل الإيداع</button></div>' +
            '</form>' +
          '</div>';

        var activeBlock = active ? depositCard(active) : '';

        var history = list.length
          ? '<div class="card"><h2>طلبات سابقة</h2><table><thead><tr><th>التاريخ</th><th>الحالة</th><th>المبلغ</th></tr></thead><tbody>' +
            list.map(function (d) {
              return '<tr><td>' + esc(day(d.created_at)) + '</td><td>' +
                statusPill(d.status) + '</td><td class="num">' + money(d.amount) + '</td></tr>';
            }).join('') + '</tbody></table></div>'
          : '';

        appEl.innerHTML = activeBlock + formBlock + history;

        if (active) wireDepositCard(active);

        var form = document.getElementById('depForm');
        form.addEventListener('submit', function (ev) {
          ev.preventDefault();
          var btn = form.querySelector('button[type=submit]');
          var amount = Number(String(document.getElementById('amount').value).replace(/[^\d.]/g, ''));
          var sender = String(document.getElementById('sender').value || '').trim();
          if (!amount) { flash(form.parentNode, 'err', 'اكتب مبلغ صحيح'); return; }
          if (sender.replace(/[^0-9+]/g, '').length < 10) { flash(form.parentNode, 'err', 'اكتب رقم المحفظة اللي هتحوّل منها'); return; }
          setBusy(btn, true, 'جاري التحضير…');
          sb.rpc('qt_create_deposit', { p_amount: amount, p_sender_wallet: sender }).then(function (r) {
            if (r.error) throw r.error;
            renderDeposit();
          }).catch(function (e) {
            setBusy(btn, false);
            flash(form.parentNode, 'err', errMsg(e));
          });
        });
      });
  }

  function depositCard(d) {
    var expired = new Date(d.expires_at) < new Date();
    var waiting = d.status === 'awaiting_transfer';
    return '<div class="card" id="activeDeposit">' +
      '<div class="admin-head"><h2>طلب إيداع ' + esc(money(d.amount)) + ' جنيه</h2>' + statusPill(d.status) + '</div>' +
      '<div class="kv"><span>حوّل على</span><span>' + esc(d.wallet_label || 'محفظة') + '</span></div>' +
      '<div class="wallet">' + esc(d.wallet_number || '—') + '</div>' +
      '<div class="kv"><span>بتحوّل من</span><span>' + esc(d.sender_wallet || '—') + '</span></div>' +
      '<div class="muted" style="text-align:center;margin-bottom:10px">حوّل من نفس الرقم ده بالظبط، لأنه اللي بنطابق بيه التحويل.</div>' +
      '<ol class="steps">' +
        '<li>افتح تطبيق المحفظة وحوّل <strong>' + esc(money(d.amount)) + ' جنيه</strong> للرقم اللي فوق.</li>' +
        '<li>خد سكرين شوت لإيصال التحويل من التطبيق.</li>' +
        '<li>ارفع السكرين شوت هنا، وفريقنا بيراجع ويأكد مع الوكيل، وبعدها الرصيد بيترصد.</li>' +
      '</ol>' +
      (d.screenshot_path
        ? '<div class="msg ok" style="margin-top:12px">وصل السكرين شوت. طلبك بانتظار المراجعة، وهنبلغك أول ما يترصد.</div>'
        : (waiting && !expired
            ? '<label for="shot">سكرين شوت التحويل</label>' +
              '<input id="shot" type="file" accept="image/*">' +
              '<div style="margin-top:12px"><button type="button" id="sendShot" style="width:100%">ارفع وأرسل للمراجعة</button></div>'
            : '')) +
      (d.status === 'review' || d.status === 'ambiguous'
        ? '<div class="msg info" style="margin-top:12px">طلبك بانتظار المراجعة. بنطابق التحويل مع تأكيد الوكيل، ومش محتاج تعمل حاجة.</div>' : '') +
      '<div class="kv" style="margin-top:10px"><span>ينتهي الطلب</span><span>' + esc(dt(d.expires_at)) + '</span></div>' +
      (waiting && !expired ? '<div style="margin-top:12px"><button type="button" class="secondary" id="cancelDep">إلغاء الطلب</button></div>' : '') +
    '</div>';
  }

  function wireDepositCard(d) {
    var send = document.getElementById('sendShot');
    if (send) send.addEventListener('click', function () {
      var f = document.getElementById('shot').files[0];
      if (!f) { alert('اختار صورة السكرين شوت الأول'); return; }
      var uid = state.session.user.id;
      var ext = (f.name.split('.').pop() || 'jpg').toLowerCase();
      var path = uid + '/transfer-' + d.id + '-' + Date.now() + '.' + ext;
      send.disabled = true;
      send.textContent = 'جاري الرفع…';
      sb.storage.from('kyc').upload(path, f, { upsert: true, contentType: f.type }).then(function (r) {
        if (r.error) throw r.error;
        return sb.rpc('qt_attach_screenshot', { p_id: d.id, p_path: path });
      }).then(function (r) {
        if (r.error) throw r.error;
        renderDeposit();
      }).catch(function (e) {
        alert(errMsg(e));
        send.disabled = false;
        send.textContent = 'ارفع وأرسل للمراجعة';
      });
    });
    var cancel = document.getElementById('cancelDep');
    if (cancel) cancel.addEventListener('click', function () {
      if (!confirm('متأكد إنك عايز تلغي الطلب؟')) return;
      sb.rpc('qt_cancel_deposit', { p_id: d.id }).then(function () { renderDeposit(); });
    });
    state.timer = setInterval(function () {
      sb.from('qt_deposit_requests').select('status').eq('id', d.id).single().then(function (r) {
        if (!r.data || r.data.status !== d.status) renderDeposit();
      });
    }, 15000);
  }

  // ---------------------------------------------------------------- admin
  // ---------------------------------------------------------------- withdraw
  function renderWithdraw() {
    stopPoll();
    appEl.innerHTML = '<div class="loading">جاري التحميل…</div>';
    Promise.all([
      sb.rpc('qt_my_wallet'),
      sb.rpc('qt_my_withdrawals'),
      sb.rpc('qt_my_trade_stats')
    ]).then(function (res) {
      var w = res[0].data || {};
      var avail = Number(w.available || 0);
      var list = res[1].data || [];
      var st = res[2].data || { volume: 0, threshold: 0, remaining: 0, eligible: true };
      var open = list.filter(function (x) { return ['pending', 'approved'].indexOf(x.status) >= 0; })[0];

      var pct = Number(st.threshold) > 0 ? Math.min(100, Math.round((Number(st.volume) / Number(st.threshold)) * 100)) : 100;
      var gateBlock = Number(st.threshold) > 0
        ? '<div class="card"><h2>شروط السحب</h2>' +
            '<div class="muted">حجم تداولك ' + money(st.volume) + ' من ' + money(st.threshold) + ' جنيه</div>' +
            '<div class="bar"><span style="width:' + pct + '%"></span></div>' +
            (st.eligible
              ? '<div class="msg ok">وصلت للحد المطلوب، تقدر تطلب سحب.</div>'
              : '<div class="msg info">باقي ' + money(st.remaining) + ' جنيه في حجم التداول عشان تقدر تطلب سحب.</div>') +
          '</div>'
        : '';

      var openBlock = open ? withdrawCard(open) : '';
      var formBlock = (open || !st.eligible) ? '' :
        '<div class="card">' +
          '<h1>سحب</h1>' +
          '<p class="lead">المبلغ بيتحجز من رصيدك أول ما تطلب، وفريقنا بيراجع الطلب ويحوّل على محفظتك.</p>' +
          '<form id="wForm">' +
            '<label for="wamount">المبلغ بالجنيه</label>' +
            '<input id="wamount" inputmode="decimal" placeholder="500" required>' +
            '<div class="muted" style="margin-top:6px">المتاح للسحب ' + money(avail) + ' جنيه. أقل مبلغ 100 جنيه.</div>' +
            '<label for="wwallet">محفظتك اللي هنحوّل عليها</label>' +
            '<input id="wwallet" inputmode="tel" placeholder="01xxxxxxxxx" value="' + esc((state.profile && state.profile.wallet_number) || '') + '" required>' +
            '<div class="muted" style="margin-top:6px">اتأكد إن الرقم صح ومسجل باسمك.</div>' +
            '<div style="margin-top:16px"><button type="submit" style="width:100%">اطلب السحب</button></div>' +
          '</form>' +
        '</div>';

      var history = list.length
        ? '<div class="card"><h2>طلبات سابقة</h2><table><thead><tr><th>التاريخ</th><th>الحالة</th><th>المبلغ</th></tr></thead><tbody>' +
          list.map(function (x) {
            return '<tr><td>' + esc(day(x.created_at)) + '</td><td>' + wPill(x.status) +
              (x.status === 'rejected' && x.reject_reason ? '<div class="muted">' + esc(x.reject_reason) + '</div>' : '') +
              '</td><td class="num">' + money(x.amount) + '</td></tr>';
          }).join('') + '</tbody></table></div>'
        : '';

      appEl.innerHTML = gateBlock + openBlock + formBlock + history;
      if (open) wireWithdrawCard(open);

      var form = document.getElementById('wForm');
      if (!form) return;
      form.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var btn = form.querySelector('button[type=submit]');
        var amount = Number(String(document.getElementById('wamount').value).replace(/[^\d.]/g, ''));
        var wallet = String(document.getElementById('wwallet').value || '').trim();
        if (!amount) { flash(form.parentNode, 'err', 'اكتب مبلغ صحيح'); return; }
        if (amount > avail) {
          flash(form.parentNode, 'err', 'المبلغ أكبر من رصيدك المتاح (' + money(avail) + ' جنيه)');
          return;
        }
        if (wallet.replace(/[^0-9+]/g, '').length < 10) { flash(form.parentNode, 'err', 'اكتب رقم المحفظة صح'); return; }
        setBusy(btn, true, 'جاري التسجيل…');
        sb.rpc('qt_create_withdrawal', { p_amount: amount, p_wallet: wallet }).then(function (r) {
          if (r.error) throw r.error;
          return loadProfile();
        }).then(function () {
          renderWithdraw();
        }).catch(function (e) {
          setBusy(btn, false);
          flash(form.parentNode, 'err', errMsg(e));
        });
      });
    }).catch(function (e) {
      appEl.innerHTML = '<div class="msg err">' + esc(errMsg(e)) + '</div>';
    });
  }

  function withdrawCard(x) {
    var steps = {
      pending: 'طلبك مستني موافقة فريق العمل. المبلغ محجوز ومش متاح للسحب تاني.',
      approved: 'اتوافق على الطلب وجاري التحويل على محفظتك. المبلغ لسه محجوز لحد ما التحويل يتم.',
      paid: 'تم التحويل على محفظتك. المبلغ بقى مسحوب من رصيدك.',
      rejected: 'الطلب اترفض' + (x.reject_reason ? ' — السبب: ' + x.reject_reason : '') + '. المبلغ رجع لرصيدك المتاح.',
      cancelled: 'الطلب اتلغى.'
    };
    return '<div class="card" id="activeWithdrawal">' +
      '<div class="admin-head"><h2>طلب سحب ' + money(x.amount) + ' جنيه</h2>' + wPill(x.status) + '</div>' +
      '<div class="kv"><span>المحفظة</span><span class="num">' + esc(x.payout_wallet || '—') + '</span></div>' +
      '<div class="kv"><span>وقت الطلب</span><span>' + esc(dt(x.created_at)) + '</span></div>' +
      '<div class="msg info">' + esc(steps[x.status] || '') + '</div>' +
      '</div>';
  }

  function wireWithdrawCard(x) {
    state.timer = setInterval(function () {
      sb.rpc('qt_my_withdrawals').then(function (r) {
        var now = (r.data || []).filter(function (y) { return y.id === x.id; })[0];
        if (!now || now.status !== x.status) renderWithdraw();
      });
    }, 12000);
  }

  // ---------------------------------------------------------------- asset trading
  function qty(n) {
    return Number(n || 0).toLocaleString('ar-EG-u-nu-latn', { minimumFractionDigits: 0, maximumFractionDigits: 4 });
  }

  function renderAsset() {
    stopPoll();
    appEl.innerHTML = '<div class="loading">جاري التحميل…</div>';
    Promise.all([
      sb.rpc('qt_asset_board'),
      sb.rpc('qt_my_lots', { p_asset: state.asset }),
      sb.rpc('qt_my_trades', { p_asset: state.asset }),
      sb.rpc('qt_my_wallet')
    ]).then(function (res) {
      var list = res[0].data || [];
      var a = list.filter(function (x) { return x.asset === state.asset; })[0] || list[0];
      if (a) state.asset = a.asset;
      var lots = res[1].data || [];
      var trades = res[2].data || [];
      var wallet = res[3].data || {};
      if (!a) { appEl.innerHTML = '<div class="msg err">مفيش أصول متاحة للتداول.</div>'; return; }

      var priceLine = a.market == null
        ? '<div class="msg err">مفيش سعر متاح دلوقتي.</div>'
        : '<div class="balance">' + money(a.buy_price) + ' <small>جنيه / ' + esc(a.unit) + ' للشراء</small></div>' +
          '<div class="muted">سعر البيع: ' + money(a.sell_price) + ' جنيه / ' + esc(a.unit) + '</div>' +
          '<div class="muted" style="margin-top:6px">سعر السوق: ' + money(a.market) + ' جنيه / ' + esc(a.unit) +
            ' · الأونصة ' + money(a.usd) + ' دولار · الدولار ' + Number(a.fx || 0).toFixed(4) + ' جنيه</div>' +
          '<div class="muted">آخر تحديث للسعر: ' + esc(dt(a.price_at)) + '</div>';

      var staleBlock = a.stale
        ? '<div class="msg err">السعر مش محدّث من ' + esc(dt(a.price_at)) + '. التداول مقفول لحد ما يجي سعر جديد.</div>'
        : '';

      var lotsRows = lots.length
        ? '<table><thead><tr><th>الكمية</th><th>سعر الشراء</th><th>الحالة</th></tr></thead><tbody>' +
          lots.map(function (l) {
            return '<tr><td class="num">' + qty(l.qty) + ' ' + esc(a.unit) + '</td>' +
              '<td class="num">' + money(l.unit_price) + '</td>' +
              '<td>' + (l.unlocked
                ? '<span class="pill ok">متاح للبيع</span>'
                : '<span class="pill wait">مقفول لحد ' + esc(day(l.unlock_at)) + '</span>') + '</td></tr>';
          }).join('') + '</tbody></table>'
        : '<div class="empty">مفيش حيازات لسه.</div>';

      var tradesRows = trades.length
        ? '<table><thead><tr><th>التاريخ</th><th>العملية</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th></tr></thead><tbody>' +
          trades.map(function (t) {
            return '<tr><td>' + esc(dt(t.created_at)) + '</td>' +
              '<td>' + (t.side === 'buy' ? 'شراء' : 'بيع') + '</td>' +
              '<td class="num">' + qty(t.qty) + '</td>' +
              '<td class="num">' + money(t.unit_price) + '</td>' +
              '<td class="num">' + money(t.total) + '</td></tr>';
          }).join('') + '</tbody></table>'
        : '<div class="empty">مفيش عمليات لسه.</div>';

      appEl.innerHTML =
        '<div class="card">' +
          '<div class="admin-head"><h1>' + esc(a.name) + '</h1>' + (a.enabled ? '' : '<span class="pill bad">التداول مقفول</span>') + '</div>' +
          priceLine +
          staleBlock +
        '</div>' +

        '<div class="card">' +
          '<h2>حيازتك</h2>' +
          '<div class="kv"><span>الإجمالي</span><span class="num">' + qty(a.held) + ' ' + esc(a.unit) + '</span></div>' +
          '<div class="kv"><span>متاح للبيع</span><span class="num">' + qty(a.unlocked) + ' ' + esc(a.unit) + '</span></div>' +
          '<div class="kv"><span>مقفول (' + a.lock_days + ' يوم)</span><span class="num">' + qty(a.locked) + ' ' + esc(a.unit) + '</span></div>' +
          '<div class="kv"><span>المتبقي من سقف الشراء</span><span class="num">' + qty(a.remaining_allowance) + ' من ' + qty(a.max_qty) + ' ' + esc(a.unit) + '</span></div>' +
        '</div>' +

        '<div class="card">' +
          '<h2>شراء</h2>' +
          '<p class="muted">الشراء بسعر ' + money(a.buy_price) + ' جنيه لل' + esc(a.unit) + '، والكمية بتتقفل ' + a.lock_days + ' يوم من الشراء.</p>' +
          '<form id="buyForm">' +
            '<label for="buyQty">الكمية بال' + esc(a.unit) + '</label>' +
            '<input id="buyQty" inputmode="decimal" placeholder="1" required>' +
            '<div class="muted" style="margin-top:6px">أقل كمية ' + qty(a.min_qty) + ' · المتبقي ليك ' + qty(a.remaining_allowance) + ' ' + esc(a.unit) + '</div>' +
            '<div class="muted">الرصيد المتاح: ' + money(wallet.available) + ' جنيه</div>' +
            '<div class="msg info hidden" id="buyPreview"></div>' +
            '<div style="margin-top:14px"><button type="submit" style="width:100%">راجع الطلب</button></div>' +
          '</form>' +
        '</div>' +

        '<div class="card">' +
          '<h2>بيع</h2>' +
          '<p class="muted">البيع بسعر ' + money(a.sell_price) + ' جنيه لل' + esc(a.unit) + '، وبيتخصم من أقدم كمية متاحة.</p>' +
          '<form id="sellForm">' +
            '<label for="sellQty">الكمية بال' + esc(a.unit) + '</label>' +
            '<input id="sellQty" inputmode="decimal" placeholder="1" required>' +
            '<div class="muted" style="margin-top:6px">المتاح للبيع ' + qty(a.unlocked) + ' ' + esc(a.unit) + '</div>' +
            '<div class="msg info hidden" id="sellPreview"></div>' +
            '<div style="margin-top:14px"><button type="submit" class="secondary" style="width:100%">راجع الطلب</button></div>' +
          '</form>' +
        '</div>' +

        '<div class="card"><h2>الكميات المقفولة والمتاحة</h2>' + lotsRows + '</div>' +
        '<div class="card"><h2>عملياتك</h2>' + tradesRows + '</div>';

      wireTrade(a, 'buy');
      wireTrade(a, 'sell');
    }).catch(function (e) {
      appEl.innerHTML = '<div class="msg err">' + esc(errMsg(e)) + '</div>';
    });
  }

  function wireTrade(a, side) {
    var form = document.getElementById(side + 'Form');
    if (!form) return;
    var input = document.getElementById(side + 'Qty');
    var preview = document.getElementById(side + 'Preview');
    var unit = side === 'buy' ? a.buy_price : a.sell_price;

    function render() {
      var q = Number(String(input.value || '').replace(/[^\d.]/g, ''));
      if (!q) { preview.className = 'msg info hidden'; preview.innerHTML = ''; return; }
      preview.className = 'msg info';
      preview.innerHTML = 'هتشتري'.replace('هتشتري', side === 'buy' ? 'هتشتري' : 'هتبيع') + ' ' + qty(q) + ' ' + esc(a.unit) +
        ' بسعر ' + money(unit) + ' جنيه لل' + esc(a.unit) + ' = <strong>' + money(q * unit) + ' جنيه</strong>';
      var old = preview.querySelector('button');
      if (old) old.remove();
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.style.marginTop = '10px';
      btn.className = side === 'buy' ? '' : 'secondary';
      btn.textContent = side === 'buy' ? 'تأكيد الشراء' : 'تأكيد البيع';
      btn.addEventListener('click', function () {
        btn.disabled = true;
        sb.rpc('qt_trade', { p_asset: a.asset, p_side: side, p_qty: q }).then(function (r) {
          if (r.error) throw r.error;
          renderAsset();
        }).catch(function (e) {
          btn.disabled = false;
          flash(preview.parentNode, 'err', errMsg(e));
        });
      });
      preview.appendChild(btn);
    }

    input.addEventListener('input', render);
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var q = Number(String(input.value || '').replace(/[^\d.]/g, ''));
      if (!q || q <= 0) { flash(form.parentNode, 'err', 'اكتب كمية صحيحة'); return; }
      if (a.stale) { flash(form.parentNode, 'err', 'السعر قديم، التداول مقفول دلوقتي'); return; }
      if (side === 'buy' && q > a.remaining_allowance) {
        flash(form.parentNode, 'err', 'المتبقي من سقف الشراء ' + qty(a.remaining_allowance) + ' ' + a.unit + ' بس');
        return;
      }
      if (side === 'sell' && q > a.unlocked) {
        flash(form.parentNode, 'err', 'المتاح للبيع ' + qty(a.unlocked) + ' ' + a.unit + ' بس');
        return;
      }
      render();
    });
  }

  // ---------------------------------------------------------------- admin panel (phone first)
  var ROLE_AR = { admin: 'مدير', finance: 'مالية', compliance: 'التزام' };

  function adminTabs() {
    return [['users', 'المستخدمين'], ['staff', 'الفريق'], ['devices', 'الأجهزة'], ['support', 'الدعم'], ['deposits', 'الإيداعات'], ['withdrawals', 'السحوبات'],
            ['match', 'المطابقة'], ['kyc', 'KYC'], ['agents', 'الوكلاء'], ['recon', 'التسوية'],
            ['invites', 'الدعوات'], ['markets', 'الأسواق'], ['settings', 'الإعدادات']];
  }

  function renderAdmin() {
    stopPoll();
    if (!state.device && !isStaff()) { renderDeviceLogin(); return; }
    if (state.device) {
      // a device token that the server no longer accepts gets the activation screen, not the panel
      appEl.innerHTML = '<div class="loading">جاري التحقق…</div>';
      tabbar.classList.add('hidden');
      logoutBtn.classList.add('hidden');
      sb.rpc('qt_device_list').then(function (r) {
        if (r.error) throw r.error;
        drawAdmin();
      }).catch(function () {
        try { localStorage.removeItem(DEV_KEY); } catch (e) {}
        state.device = false;
        if (state.session && isStaff()) { drawAdmin(); return; }
        renderDeviceLogin();
      });
      return;
    }
    drawAdmin();
  }

  function drawAdmin() {
    if (!state.adminTab) state.adminTab = 'users';
    var tabs = adminTabs().filter(function (t) {
      if (t[0] !== 'staff' && t[0] !== 'devices') return true;
      return state.device || (state.profile && state.profile.role === 'admin');
    });
    appEl.innerHTML =
      '<div class="card" style="padding:14px">' +
        (state.siteClosed ? '<div class="msg err" style="margin-top:0">الموقع مقفول دلوقتي — العملاء شايفين صفحة إيقاف.</div>' : '') +
        '<div class="chips">' + tabs.map(function (t) {
          return '<button type="button" data-atab="' + t[0] + '" class="chip ' + (state.adminTab === t[0] ? 'active' : '') + '">' + t[1] + '</button>';
        }).join('') + '</div>' +
      '</div>' +
      '<div id="adminBody"><div class="loading">جاري التحميل…</div></div>';

    var actChip = appEl.querySelector('[data-atab].active');
    if (actChip && actChip.scrollIntoView) { try { actChip.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) {} }
    appEl.querySelectorAll('[data-atab]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.adminTab = b.dataset.atab;
        state.adminUser = null;
        state.supportThread = null;
        renderAdmin();
      });
    });

    var body = document.getElementById('adminBody');
    var known = ['users','devices','support','deposits','withdrawals','match','kyc','agents','recon','invites','markets','settings'];
    var t = state.adminTab;
    if (known.indexOf(t) < 0) { t = 'users'; state.adminTab = 'users'; }
    if (t === 'users') return adminUsers(body);
    if (t === 'staff') return adminStaff(body);
    if (t === 'devices') return adminDevices(body);
    if (t === 'support') return adminSupport(body);
    if (t === 'deposits') return adminDeposits(body);
    if (t === 'withdrawals') return adminWithdrawals(body);
    if (t === 'match') return adminMatch(body);
    if (t === 'kyc') return adminKyc(body);
    if (t === 'agents') return adminAgents(body);
    if (t === 'recon') return adminRecon(body);
    if (t === 'invites') return adminInvites(body);
    if (t === 'markets') return adminMarkets(body);
    if (t === 'settings') return adminSettings(body);
  }

  function killCard() {
    return '<div class="card">' +
      '<div class="admin-head"><h2>حالة الموقع</h2>' +
        '<span class="pill ' + (state.siteClosed ? 'bad' : 'ok') + '">' + (state.siteClosed ? 'مقفول' : 'شغال') + '</span></div>' +
      '<button type="button" id="quickKill" class="' + (state.siteClosed ? '' : 'danger') + ' btn-lg" style="width:100%;margin-top:12px">' +
        (state.siteClosed ? 'افتح الموقع' : 'اقفل الموقع') + '</button>' +
      '</div>';
  }

  function wireKill(body) {
    var b = document.getElementById('quickKill');
    if (!b) return;
    b.addEventListener('click', function () {
      b.disabled = true;
      sb.rpc('qt_set_site', { p_closed: !state.siteClosed, p_message: state.siteMessage || null }).then(function (r) {
        if (r.error) { alert(errMsg(r.error)); b.disabled = false; return; }
        state.siteClosed = !state.siteClosed;
        renderAdmin();
      });
    });
  }

  function kycLabel(k) {
    return { draft: 'لم يبدأ', under_review: 'قيد المراجعة', approved: 'مقبول', rejected: 'مرفوض' }[k] || k;
  }

  function adminUsers(body) {
    Promise.all([sb.rpc('qt_admin_users'), sb.rpc('qt_public_settings')]).then(function (res) {
      var users = res[0].data || [];
      var s = res[1].data || {};
      state.siteClosed = !!s.site_closed;
      state.siteMessage = s.site_message || '';

      body.innerHTML = killCard() +
        '<div class="card"><h2>المستخدمين (' + users.length + ')</h2>' +
          (users.length ? users.map(function (u) {
            return '<div class="item tap" data-uid="' + esc(u.id) + '">' +
              '<div class="item-top"><strong>' + esc(u.name || 'بدون اسم') + '</strong>' +
                (u.blocked ? '<span class="pill bad">موقوف</span>' : '') +
                (u.role && u.role !== 'client' ? '<span class="pill ok">' + esc(ROLE_AR[u.role] || u.role) + '</span>' : '') +
              '</div>' +
              '<div class="muted">' + esc(u.client_id || '—') + ' · ' + esc(u.phone || '—') + ' · KYC: ' + esc(kycLabel(u.kyc)) + '</div>' +
              '<div class="item-vals">' +
                '<span>رصيد <b>' + money(u.balance) + '</b></span>' +
                '<span>ذهب <b>' + qty(u.gold) + '</b></span>' +
                '<span>تداول <b>' + money(u.traded) + '</b></span>' +
              '</div>' +
              (u.support_unread ? '<div class="muted">دعم غير مقروء: ' + u.support_unread + '</div>' : '') +
            '</div>';
          }).join('') : '<div class="empty">مفيش حسابات.</div>') +
        '</div>';

      wireKill(body);
      body.querySelectorAll('[data-uid]').forEach(function (el) {
        el.addEventListener('click', function () { adminUserPage(body, el.dataset.uid); });
      });
    }).catch(function (e) { body.innerHTML = '<div class="msg err">' + esc(errMsg(e)) + '</div>'; });
  }

  function adminUserPage(body, uid) {
    body.innerHTML = '<div class="loading">جاري التحميل…</div>';
    sb.rpc('qt_admin_user', { p_user: uid }).then(function (r) {
      if (r.error) throw r.error;
      var d = r.data || {};
      var p = d.profile || {};
      var lots = d.lots || [], trades = d.trades || [], deps = d.deposits || [], wds = d.withdrawals || [], docs = d.kyc_docs || [];

      body.innerHTML =
        '<div class="card">' +
          '<button type="button" class="secondary small" id="backUsers">‹ المستخدمين</button>' +
          '<div class="admin-head" style="margin-top:12px"><h2>' + esc(p.name || 'بدون اسم') + '</h2>' +
            (p.blocked ? '<span class="pill bad">موقوف</span>' : '<span class="pill ok">نشط</span>') + '</div>' +
          '<div class="kv"><span>رقم العميل</span><span>' + esc(p.client_id || '—') + '</span></div>' +
          '<div class="kv"><span>الموبايل</span><span>' + esc(p.phone || '—') + '</span></div>' +
          '<div class="kv"><span>KYC</span><span>' + esc(kycLabel(p.kyc)) + '</span></div>' +
          '<div class="kv"><span>الرصيد المتاح</span><span class="num">' + money(p.balance) + '</span></div>' +
          '<div class="kv"><span>محجوز</span><span class="num">' + money(p.held) + '</span></div>' +
          '<div class="kv"><span>حجم التداول</span><span class="num">' + money(p.traded) + '</span></div>' +
          (p.blocked && p.blocked_reason ? '<div class="msg err">' + esc(p.blocked_reason) + '</div>' : '') +
          '<button type="button" id="blockBtn" class="' + (p.blocked ? '' : 'danger') + ' btn-lg" style="width:100%;margin-top:12px">' +
            (p.blocked ? 'فتح الحساب' : 'إيقاف الحساب') + '</button>' +
        '</div>' +

        '<div class="card"><h2>حيازة الذهب</h2>' + (lots.length ? lots.map(function (l) {
          return '<div class="item"><div class="item-top"><strong>' + qty(l.qty) + ' جرام</strong>' +
            '<span class="pill ' + (new Date(l.unlock_at) <= new Date() ? 'ok' : 'wait') + '">' +
            (new Date(l.unlock_at) <= new Date() ? 'متاح' : 'مقفول ' + day(l.unlock_at)) + '</span></div>' +
            '<div class="muted">سعر الشراء ' + money(l.unit_price) + '</div></div>';
        }).join('') : '<div class="empty">مفيش حيازة.</div>') + '</div>' +

        '<div class="card"><h2>عمليات التداول</h2>' + (trades.length ? trades.map(function (t) {
          return '<div class="item"><div class="item-top"><strong>' + (t.side === 'buy' ? 'شراء' : 'بيع') + ' ' + qty(t.qty) + '</strong>' +
            '<span class="num">' + money(t.total) + '</span></div>' +
            '<div class="muted">' + money(t.unit_price) + ' / جرام · ' + esc(dt(t.created_at)) + '</div></div>';
        }).join('') : '<div class="empty">مفيش عمليات.</div>') + '</div>' +

        '<div class="card"><h2>الإيداعات</h2>' + (deps.length ? deps.map(function (d2) {
          return '<div class="item"><div class="item-top"><strong>' + money(d2.amount) + '</strong>' + statusPill(d2.status) + '</div>' +
            '<div class="muted">' + esc(dt(d2.created_at)) + '</div>' +
            (d2.screenshot ? '<button type="button" class="secondary small shot" data-path="' + esc(d2.screenshot) + '">السكرين شوت</button>' : '') +
            '</div>';
        }).join('') : '<div class="empty">مفيش إيداعات.</div>') + '</div>' +

        '<div class="card"><h2>السحوبات</h2>' + (wds.length ? wds.map(function (w) {
          return '<div class="item"><div class="item-top"><strong>' + money(w.amount) + '</strong>' + wPill(w.status) + '</div>' +
            '<div class="muted">' + esc(w.wallet || '—') + ' · ' + esc(dt(w.created_at)) + '</div>' +
            (w.reason ? '<div class="muted">' + esc(w.reason) + '</div>' : '') + '</div>';
        }).join('') : '<div class="empty">مفيش سحوبات.</div>') + '</div>' +

        '<div class="card"><h2>مستندات KYC</h2>' + (docs.length ? docs.map(function (k) {
          return '<div class="item"><div class="item-top"><strong>' + esc(k.kind) + '</strong>' +
            '<span class="pill wait">' + esc(k.status) + '</span></div>' +
            '<button type="button" class="secondary small shot" data-path="' + esc(k.path) + '">اعرض المستند</button></div>';
        }).join('') : '<div class="empty">مفيش مستندات.</div>') + '</div>';

      document.getElementById('backUsers').addEventListener('click', function () { adminUsers(body); });
      document.getElementById('blockBtn').addEventListener('click', function () {
        var btn = this;
        if (p.blocked) {
          var note = prompt('سبب فتح الحساب (اختياري):') || null;
          btn.disabled = true;
          sb.rpc('qt_unblock_user', { p_user_id: uid, p_reason: note }).then(function (res) {
            if (res.error) { alert(errMsg(res.error)); btn.disabled = false; return; }
            adminUserPage(body, uid);
          });
        } else {
          var reason = prompt('سبب إيقاف الحساب (إجباري):');
          if (reason === null) return;
          if (reason.trim().length < 3) { alert('لازم سبب واضح'); return; }
          btn.disabled = true;
          sb.rpc('qt_block_user', { p_user_id: uid, p_reason: reason.trim() }).then(function (res) {
            if (res.error) { alert(errMsg(res.error)); btn.disabled = false; return; }
            adminUserPage(body, uid);
          });
        }
      });
      body.querySelectorAll('.shot').forEach(function (b) {
        b.addEventListener('click', function () {
          sb.storage.from('kyc').createSignedUrl(b.dataset.path, 300).then(function (s) {
            if (s.error) { alert(errMsg(s.error)); return; }
            window.open(s.data.signedUrl, '_blank', 'noopener');
          });
        });
      });
    }).catch(function (e) { body.innerHTML = '<div class="msg err">' + esc(errMsg(e)) + '</div>'; });
  }

  function adminDevices(body) {
    body.innerHTML = '<div class="loading">جاري التحميل…</div>';
    sb.rpc('qt_device_list').then(function (r) {
      if (r.error) throw r.error;
      var list = r.data || [];
      var active = list.filter(function (d) { return !d.revoked; }).length;
      body.innerHTML =
        '<div class="card">' +
          '<div class="admin-head"><h2>الأجهزة</h2><span class="pill ok">' + active + ' شغال</span></div>' +
          '<p class="muted" style="margin-top:6px">الجهاز المربوط بيدخل لوحة الإدارة على طول من غير بريد ولا كلمة سر. لو جهاز ضاع، الغيه من هنا وادخل من جهاز تاني.</p>' +
          '<button type="button" id="newDev" class="btn-lg" style="width:100%;margin-top:10px">اربط جهاز جديد</button>' +
          '<div id="devCode"></div>' +
        '</div>' +
        (list.length ? list.map(function (d) {
          return '<div class="card">' +
            '<div class="admin-head"><strong>' + esc(d.label || 'جهاز') + '</strong>' +
              '<span class="pill ' + (d.revoked ? 'bad' : 'ok') + '">' + (d.revoked ? 'ملغي' : 'شغال') + '</span></div>' +
            '<div class="muted" style="margin-top:4px">اتربط ' + esc(dt(d.bound_at)) +
              (d.last_seen_at ? ' · آخر استخدام ' + esc(dt(d.last_seen_at)) : '') + '</div>' +
            (d.revoked ? '' : '<button type="button" class="secondary small dev-rev" data-id="' + esc(d.id) + '" data-label="' + esc(d.label || '') + '" style="margin-top:10px">الغي الجهاز</button>') +
          '</div>';
        }).join('') : '<div class="card"><div class="muted">مفيش أجهزة مربوطة.</div></div>');

      document.getElementById('newDev').addEventListener('click', function () {
        var name = prompt('اسم الجهاز', 'موبايل');
        if (name === null) return;
        sb.rpc('qt_device_code_create', { p_label: name || 'جهاز', p_minutes: 30 }).then(function (r2) {
          if (r2.error) throw r2.error;
          document.getElementById('devCode').innerHTML =
            '<div class="msg ok" style="margin-top:12px">كود التفعيل <strong style="font-size:22px;letter-spacing:3px">' +
            esc(r2.data.code) + '</strong><br>صالح لحد ' + esc(dt(r2.data.expires_at)) + ' · مرة واحدة بس</div>';
        }).catch(function (e) { alert(errMsg(e)); });
      });

      body.querySelectorAll('.dev-rev').forEach(function (b) {
        b.addEventListener('click', function () {
          var nm = b.getAttribute('data-label') || '';
          var act = body.querySelectorAll('.dev-rev').length;
          if (!confirm((nm ? nm + ' \u2014 ' : '') + 'تلغي الجهاز ده؟ هيخرج من اللوحة على طول.')) return;
          if (act <= 1 && !confirm('ده آخر جهاز مربوط. لو غلطت مش هتقدر تدخل اللوحة غير بكود تفعيل جديد أو بحساب فريق عمل. تأكد تاني؟')) return;
          b.disabled = true;
          sb.rpc('qt_device_revoke', { p_id: b.dataset.id }).then(function (r2) {
            if (r2.error) throw r2.error;
            return sb.rpc('qt_device_list');
          }).then(function (r3) {
            if (r3.error) throw r3.error;
            adminDevices(body);
          }).catch(function (e) {
            try { localStorage.removeItem(DEV_KEY); } catch (err) {}
            alert(errMsg(e));
            location.reload();
          });
        });
      });
    }).catch(function (e) {
      body.innerHTML = '<div class="card"><div class="msg err">' + esc(errMsg(e)) + '</div></div>';
    });
  }

  function adminStaff(body) {
    sb.rpc('qt_staff_list').then(function (r) {
      if (r.error) throw r.error;
      var rows = r.data || [];
      body.innerHTML =
        '<div class="card"><h2>إضافة حد للفريق</h2>' +
          '<p class="muted">لازم يكون عامل حساب على QuayTrade الأول، وبعدها اكتب إيميله أو رقم موبايله.</p>' +
          '<label for="staffIdent">الإيميل أو الموبايل</label>' +
          '<input id="staffIdent" placeholder="name@mail.com أو 01xxxxxxxxx">' +
          '<label for="staffRole">الدور</label>' +
          '<select id="staffRole"><option value="admin">مدير</option><option value="finance">مالية</option><option value="compliance">التزام</option></select>' +
          '<div style="margin-top:14px"><button type="button" id="addStaff" class="btn-lg" style="width:100%">إضافة</button></div>' +
        '</div>' +
        '<div class="card"><h2>فريق العمل (' + rows.length + ')</h2>' +
          (rows.length ? rows.map(function (p) {
            var isMe = state.profile && p.id === state.profile.id;
            return '<div class="item">' +
              '<div class="item-top"><strong>' + esc(p.name || p.client_id || '') + '</strong>' +
                '<span class="pill ok">' + esc(ROLE_AR[p.role] || p.role) + '</span></div>' +
              '<div class="muted">' + esc(p.client_id || '') + ' · ' + esc(p.phone || '—') + '</div>' +
              (isMe ? '<div class="muted">ده حسابك</div>'
                    : (p.phone ? '<button type="button" class="secondary small rev-staff" data-phone="' + esc(p.phone) + '" style="margin-top:8px">سحب الصلاحية</button>' : '')) +
            '</div>';
          }).join('') : '<div class="empty">مفيش حد غيرك.</div>') +
        '</div>';

      document.getElementById('addStaff').addEventListener('click', function () {
        var btn = this;
        var ident = document.getElementById('staffIdent').value.trim();
        var role = document.getElementById('staffRole').value;
        if (ident.length < 5) { alert('اكتب إيميل أو رقم موبايل'); return; }
        btn.disabled = true;
        sb.rpc('qt_staff_add', { p_identifier: ident, p_role: role }).then(function (res) {
          if (res.error) { alert(errMsg(res.error)); btn.disabled = false; return; }
          adminStaff(body);
        });
      });

      body.querySelectorAll('.rev-staff').forEach(function (b) {
        b.addEventListener('click', function () {
          if (!confirm('تسحب صلاحية ' + b.dataset.phone + '؟')) return;
          b.disabled = true;
          sb.rpc('qt_staff_revoke', { p_identifier: b.dataset.phone }).then(function (res) {
            if (res.error) { alert(errMsg(res.error)); b.disabled = false; return; }
            adminStaff(body);
          });
        });
      });
    }).catch(function (e) { body.innerHTML = '<div class="msg err">' + esc(errMsg(e)) + '</div>'; });
  }

  function adminSupport(body) {
    if (state.supportThread) return adminSupportThread(body, state.supportThread);
    sb.rpc('qt_support_threads').then(function (r) {
      if (r.error) throw r.error;
      var rows = r.data || [];
      body.innerHTML = '<div class="card"><h2>رسائل الدعم</h2>' +
        (rows.length ? rows.map(function (t) {
          return '<div class="item tap" data-thread="' + esc(t.id) + '">' +
            '<div class="item-top"><strong>' + esc(t.name || t.client_id || '—') + '</strong>' +
              (t.status === 'resolved' ? '<span class="pill wait">مقفولة</span>' : '<span class="pill ok">مفتوحة</span>') +
              (t.unread ? '<span class="pill bad">' + t.unread + ' جديد</span>' : '') +
            '</div>' +
            '<div class="muted">' + esc(t.last_author === 'staff' ? 'أنت: ' : '') + esc((t.last_body || '').slice(0, 90)) + '</div>' +
            '<div class="muted">' + esc(dt(t.last_message_at)) + ' · ' + (t.count || 0) + ' رسالة</div>' +
          '</div>';
        }).join('') : '<div class="empty">مفيش رسائل دعم.</div>') + '</div>';

      body.querySelectorAll('[data-thread]').forEach(function (el) {
        el.addEventListener('click', function () {
          state.supportThread = el.dataset.thread;
          adminSupport(body);
        });
      });
    }).catch(function (e) { body.innerHTML = '<div class="msg err">' + esc(errMsg(e)) + '</div>'; });
  }

  function adminSupportThread(body, threadId) {
    sb.rpc('qt_support_thread', { p_thread: threadId }).then(function (r) {
      if (r.error) throw r.error;
      var t = r.data || {};
      var msgs = t.messages || [];
      body.innerHTML =
        '<div class="card">' +
          '<button type="button" class="secondary small" id="backSupport">‹ الدعم</button>' +
          '<div class="admin-head" style="margin-top:12px"><h2>' + esc(t.name || t.client_id || '') + '</h2>' +
            (t.status === 'resolved' ? '<span class="pill wait">مقفولة</span>' : '<span class="pill ok">مفتوحة</span>') + '</div>' +
          '<div class="muted">' + esc(t.client_id || '') + ' · ' + esc(t.phone || '') + '</div>' +
        '</div>' +
        '<div class="card">' + msgs.map(function (m) {
          return '<div class="bubble ' + (m.author === 'staff' ? 'me' : 'them') + '">' +
            '<div>' + esc(m.body) + '</div>' +
            '<div class="muted">' + (m.author === 'staff' ? 'الدعم' : 'العميل') + ' · ' + esc(dt(m.created_at)) + '</div></div>';
        }).join('') +
          '<form id="replyForm" style="margin-top:14px">' +
            '<label for="replyBody">ردك</label>' +
            '<textarea id="replyBody" rows="3" placeholder="اكتب الرد…"></textarea>' +
            '<div class="row" style="margin-top:12px">' +
              '<button type="submit" class="btn-lg">إرسال الرد</button>' +
              (t.status === 'resolved' ? '' : '<button type="button" class="secondary btn-lg" id="resolveBtn">إغلاق المحادثة</button>') +
            '</div>' +
          '</form>' +
        '</div>';

      document.getElementById('backSupport').addEventListener('click', function () {
        state.supportThread = null; adminSupport(body);
      });
      document.getElementById('replyForm').addEventListener('submit', function (ev) {
        ev.preventDefault();
        var val = document.getElementById('replyBody').value.trim();
        if (val.length < 2) { alert('اكتب الرد'); return; }
        sb.rpc('qt_support_reply', { p_thread: threadId, p_body: val }).then(function (res) {
          if (res.error) { alert(errMsg(res.error)); return; }
          adminSupportThread(body, threadId);
        });
      });
      var resolveBtn = document.getElementById('resolveBtn');
      if (resolveBtn) resolveBtn.addEventListener('click', function () {
        resolveBtn.disabled = true;
        sb.rpc('qt_support_resolve', { p_thread: threadId }).then(function (res) {
          if (res.error) { alert(errMsg(res.error)); resolveBtn.disabled = false; return; }
          adminSupportThread(body, threadId);
        });
      });
    }).catch(function (e) { body.innerHTML = '<div class="msg err">' + esc(errMsg(e)) + '</div>'; });
  }

  function adminDeposits(body) {
    sb.from('qt_deposit_requests').select('*').order('created_at', { ascending: false }).limit(60).then(function (r) {
      var rows = r.data || [];
      body.innerHTML = '<div class="card"><h2>طلبات الإيداع</h2>' + (rows.length
        ? rows.map(function (d) {
            return '<div class="item">' +
              '<div class="item-top"><strong>' + money(d.amount) + ' جنيه</strong>' + statusPill(d.status) + '</div>' +
              '<div class="muted">' + esc(dt(d.created_at)) + ' · من ' + esc(d.sender_wallet || '—') + '</div>' +
              '<div class="row" style="margin-top:10px">' +
                (d.screenshot_path ? '<button type="button" class="secondary small shot" data-path="' + esc(d.screenshot_path) + '">السكرين شوت</button>' : '') +
                (['awaiting_transfer', 'review', 'ambiguous'].indexOf(d.status) >= 0
                  ? '<button type="button" class="small ok-btn" data-id="' + esc(d.id) + '">رصد يدوي</button>' : '') +
              '</div></div>';
          }).join('')
        : '<div class="empty">مفيش طلبات.</div>') + '</div>';

      body.querySelectorAll('.shot').forEach(function (b) {
        b.addEventListener('click', function () {
          sb.storage.from('kyc').createSignedUrl(b.dataset.path, 300).then(function (s) {
            if (s.error) { alert(errMsg(s.error)); return; }
            window.open(s.data.signedUrl, '_blank', 'noopener');
          });
        });
      });
      body.querySelectorAll('.ok-btn').forEach(function (b) {
        b.addEventListener('click', function () {
          if (!confirm('ترصد المبلغ ده يدوي؟ الإجراء بيتسجل في سجل التدقيق.')) return;
          b.disabled = true;
          sb.rpc('qt_review_deposit', { p_id: b.dataset.id, p_decision: 'credited', p_note: 'رصد يدوي من لوحة الإدارة' })
            .then(function (res) { if (res.error) { alert(errMsg(res.error)); b.disabled = false; } else adminDeposits(body); });
        });
      });
    });
  }

  function adminWithdrawals(body) {
    Promise.all([
      sb.from('qt_withdrawal_requests').select('*').order('created_at', { ascending: false }).limit(60),
      sb.from('qt_profiles').select('id,client_id,full_name')
    ]).then(function (res) {
      var rows = res[0].data || [];
      var byId = {};
      (res[1].data || []).forEach(function (p) { byId[p.id] = p; });

      body.innerHTML = '<div class="card"><h2>طلبات السحب</h2>' +
        (rows.length ? rows.map(function (x) {
          var p = byId[x.user_id] || {};
          var actions = '';
          if (x.status === 'pending') {
            actions = '<button type="button" class="small ok-btn" data-id="' + esc(x.id) + '">موافقة</button>' +
              '<button type="button" class="small secondary rej-btn" data-id="' + esc(x.id) + '">رفض</button>';
          } else if (x.status === 'approved') {
            actions = '<button type="button" class="small pay-btn" data-id="' + esc(x.id) + '">تم التحويل</button>';
          }
          return '<div class="item">' +
            '<div class="item-top"><strong>' + money(x.amount) + ' جنيه</strong>' + wPill(x.status) + '</div>' +
            '<div class="muted">' + esc(p.client_id || '—') + (p.full_name ? ' · ' + esc(p.full_name) : '') + '</div>' +
            '<div class="muted">محفظة ' + esc(x.payout_wallet || '—') + ' · ' + esc(dt(x.created_at)) + '</div>' +
            (x.payout_ref ? '<div class="muted">عملية: ' + esc(x.payout_ref) + '</div>' : '') +
            (x.reject_reason ? '<div class="muted">' + esc(x.reject_reason) + '</div>' : '') +
            (actions ? '<div class="row" style="margin-top:10px">' + actions + '</div>' : '') +
          '</div>';
        }).join('') : '<div class="empty">مفيش طلبات سحب.</div>') + '</div>';

      body.querySelectorAll('.ok-btn').forEach(function (b) {
        b.addEventListener('click', function () {
          if (!confirm('توافق على طلب السحب؟')) return;
          b.disabled = true;
          sb.rpc('qt_decide_withdrawal', { p_id: b.dataset.id, p_decision: 'approved', p_reason: null })
            .then(function (r2) { if (r2.error) { alert(errMsg(r2.error)); b.disabled = false; return; } adminWithdrawals(body); });
        });
      });
      body.querySelectorAll('.rej-btn').forEach(function (b) {
        b.addEventListener('click', function () {
          var reason = prompt('سبب الرفض (إجباري، بيظهر للعميل):');
          if (reason === null) return;
          if (reason.trim().length < 3) { alert('لازم سبب واضح'); return; }
          b.disabled = true;
          sb.rpc('qt_decide_withdrawal', { p_id: b.dataset.id, p_decision: 'rejected', p_reason: reason.trim() })
            .then(function (r2) { if (r2.error) { alert(errMsg(r2.error)); b.disabled = false; return; } adminWithdrawals(body); });
        });
      });
      body.querySelectorAll('.pay-btn').forEach(function (b) {
        b.addEventListener('click', function () {
          var ref = prompt('رقم عملية التحويل (إجباري):');
          if (ref === null) return;
          if (ref.trim().length < 4) { alert('اكتب رقم العملية'); return; }
          b.disabled = true;
          sb.rpc('qt_mark_withdrawal_paid', { p_id: b.dataset.id, p_ref: ref.trim() })
            .then(function (r2) { if (r2.error) { alert(errMsg(r2.error)); b.disabled = false; return; } adminWithdrawals(body); });
        });
      });
    });
  }

  function adminKyc(body) {
    sb.from('qt_profiles').select('*').eq('kyc_status', 'under_review').order('updated_at', { ascending: true })
      .then(function (r) {
        var rows = r.data || [];
        body.innerHTML = '<div class="card"><h2>طلبات KYC</h2>' +
          (rows.length ? rows.map(function (p) {
            return '<div class="item" data-kyc="' + esc(p.id) + '">' +
              '<div class="item-top"><strong>' + esc(p.full_name || 'بدون اسم') + '</strong>' + statusPill(p.kyc_status) + '</div>' +
              '<div class="muted">' + esc(p.client_id || '') + ' · ' + esc(p.phone || '') + '</div>' +
              '<div class="doc" id="docs-' + esc(p.id) + '"><span class="muted">تحميل المستندات…</span></div>' +
              '<div class="row" style="margin-top:10px">' +
                '<button type="button" class="small ok-btn" data-id="' + esc(p.id) + '">قبول</button>' +
                '<button type="button" class="small secondary bad-btn" data-id="' + esc(p.id) + '">رفض</button>' +
              '</div></div>';
          }).join('') : '<div class="empty">مفيش طلبات KYC.</div>') + '</div>';

        rows.forEach(function (p) {
          sb.from('qt_kyc_documents').select('*').eq('user_id', p.id).then(function (dr) {
            var box = document.getElementById('docs-' + p.id);
            if (!box) return;
            var docs = dr.data || [];
            box.innerHTML = docs.length ? docs.map(function (d) {
              return '<button type="button" class="secondary small shot" data-path="' + esc(d.storage_path) + '">' + esc(d.kind) + '</button>';
            }).join(' ') : '<span class="muted">مفيش مستندات</span>';
            box.querySelectorAll('.shot').forEach(function (b) {
              b.addEventListener('click', function () {
                sb.storage.from('kyc').createSignedUrl(b.dataset.path, 300).then(function (s) {
                  if (s.error) { alert(errMsg(s.error)); return; }
                  window.open(s.data.signedUrl, '_blank', 'noopener');
                });
              });
            });
          });
        });

        function review(uid, decision, btn) {
          var note = decision === 'rejected' ? (prompt('سبب الرفض:') || '') : '';
          btn.disabled = true;
          sb.rpc('qt_review_kyc', { p_user_id: uid, p_decision: decision, p_note: note || null }).then(function (res) {
            if (res.error) { alert(errMsg(res.error)); btn.disabled = false; return; }
            adminKyc(body);
          });
        }
        body.querySelectorAll('.ok-btn').forEach(function (b) {
          b.addEventListener('click', function () { review(b.dataset.id, 'approved', b); });
        });
        body.querySelectorAll('.bad-btn').forEach(function (b) {
          b.addEventListener('click', function () { review(b.dataset.id, 'rejected', b); });
        });
      });
  }

  function adminMatch(body) {
    Promise.all([
      sb.from('qt_match_queue').select('*').order('created_at', { ascending: true }),
      sb.from('qt_deposit_requests').select('*').in('status', ['ambiguous', 'review']).order('created_at', { ascending: false }).limit(60),
      sb.from('qt_confirmations').select('*').order('occurred_at', { ascending: false }).limit(60)
    ]).then(function (res) {
      var queue = res[0].data || [];
      var deposits = res[1].data || [];
      var confs = res[2].data || [];
      var byId = {}, confById = {};
      deposits.forEach(function (d) { byId[d.id] = d; });
      confs.forEach(function (c) { confById[c.id] = c; });

      if (!queue.length) {
        body.innerHTML = '<div class="card"><div class="empty">مفيش مطابقات معلقة.</div></div>';
        return;
      }
      var groups = {};
      queue.forEach(function (q) { (groups[q.confirmation_id] = groups[q.confirmation_id] || []).push(q.deposit_id); });

      body.innerHTML = Object.keys(groups).map(function (cid) {
        var c = confById[cid] || {};
        var ids = groups[cid];
        return '<div class="card" data-cid="' + esc(cid) + '">' +
          '<h2>تحويل محتاج تحديد</h2>' +
          '<div class="kv"><span>المبلغ</span><span>' + money(c.amount) + ' جنيه</span></div>' +
          '<div class="kv"><span>المرسل</span><span>' + esc(c.sender || '—') + '</span></div>' +
          '<div class="kv"><span>الوقت</span><span>' + esc(dt(c.occurred_at)) + '</span></div>' +
          (c.raw && c.raw.msg_text ? '<div class="msg info">' + esc(c.raw.msg_text) + '</div>' : '') +
          ids.map(function (id) {
            var d = byId[id] || {};
            return '<div class="item"><div class="item-top"><strong>' + money(d.amount) + ' جنيه</strong>' +
              '<button type="button" class="small pick" data-id="' + esc(id) + '">ارصد للطلب ده</button></div>' +
              '<div class="muted">' + esc(dt(d.created_at)) + ' · من ' + esc(d.sender_wallet || '—') + '</div>' +
              (d.screenshot_path ? '<button type="button" class="secondary small shot" data-path="' + esc(d.screenshot_path) + '">السكرين شوت</button>' : '') +
              '</div>';
          }).join('') +
        '</div>';
      }).join('');

      body.querySelectorAll('.shot').forEach(function (b) {
        b.addEventListener('click', function () {
          sb.storage.from('kyc').createSignedUrl(b.dataset.path, 300).then(function (s) {
            if (s.error) { alert(errMsg(s.error)); return; }
            window.open(s.data.signedUrl, '_blank', 'noopener');
          });
        });
      });
      body.querySelectorAll('.pick').forEach(function (b) {
        b.addEventListener('click', function () {
          var card = b.closest('[data-cid]');
          if (!confirm('ترصد المبلغ للطلب ده؟')) return;
          card.querySelectorAll('button').forEach(function (x) { x.disabled = true; });
          sb.rpc('qt_resolve_match', { p_confirmation_id: card.dataset.cid, p_deposit_id: b.dataset.id })
            .then(function (r) {
              if (r.error) { alert(errMsg(r.error)); card.querySelectorAll('button').forEach(function (x) { x.disabled = false; }); return; }
              adminMatch(body);
            });
        });
      });
    });
  }

  function adminAgents(body) {
    sb.from('qt_agents').select('*').order('seen_at', { ascending: false }).then(function (r) {
      var rows = r.data || [];
      body.innerHTML = '<div class="card"><h2>وكلاء QuayMint</h2>' +
        '<p class="muted">القائمة بتتحدث من QuayMint كل 5 دقايق. التفعيل والإيقاف من لوحة QuayMint.</p>' +
        (rows.length ? rows.map(function (a) {
          return '<div class="item"><div class="item-top"><strong>' + esc(a.agent_name || a.agent_username) + '</strong>' +
            (a.enabled ? '<span class="pill ok">مفعّل</span>' : '<span class="pill wait">موقوف</span>') + '</div>' +
            '<div class="muted">' + esc(a.wallet_number || '—') + '</div></div>';
        }).join('') : '<div class="empty">مفيش وكلاء.</div>') + '</div>';
    });
  }

  function adminRecon(body) {
    Promise.all([
      sb.from('qt_reconciliations').select('*').order('day', { ascending: false }).limit(40),
      sb.from('qt_confirmations').select('*').order('occurred_at', { ascending: false }).limit(10)
    ]).then(function (res) {
      var rows = res[0].data || [];
      var conf = res[1].data || [];
      body.innerHTML =
        '<div class="card"><h2>التسوية اليومية</h2>' +
        (rows.length ? rows.map(function (r) {
          return '<div class="item"><div class="item-top"><strong>' + esc(day(r.day)) + '</strong>' +
            '<span class="muted">' + esc(r.agent_username || '—') + '</span></div>' +
            '<div class="item-vals"><span>محصل <b>' + money(r.collected) + '</b></span><span>مرصد <b>' + money(r.credited) + '</b></span>' +
            '<span>فرق <b>' + money(r.difference) + '</b></span><span>سحب مدفوع <b>' + money(r.withdrawals_paid || 0) + '</b></span></div></div>';
        }).join('') : '<div class="empty">مفيش تسويات.</div>') + '</div>' +
        '<div class="card"><h2>آخر تأكيدات QuayMint</h2>' +
        (conf.length ? conf.map(function (c) {
          return '<div class="item"><div class="item-top"><strong>' + money(c.amount) + '</strong><span class="muted">' + esc(c.status) + '</span></div>' +
            '<div class="muted">' + esc(dt(c.occurred_at)) + '</div></div>';
        }).join('') : '<div class="empty">مفيش تأكيدات.</div>') + '</div>';
    });
  }

  function adminInvites(body) {
    sb.from('qt_invites').select('*').order('created_at', { ascending: false }).limit(60).then(function (r) {
      var rows = r.data || [];
      var fresh = state.newInvite
        ? '<div class="msg ok">الكود الجديد:<span class="code" style="display:block;margin:8px 0">' + esc(state.newInvite) + '</span></div>'
        : '';
      body.innerHTML =
        '<div class="card"><h2>كود دعوة جديد</h2>' + fresh +
          '<form id="invForm">' +
            '<label for="invUses">عدد الاستخدامات</label><input id="invUses" inputmode="numeric" value="1">' +
            '<label for="invDays">الصلاحية بالأيام</label><input id="invDays" inputmode="numeric" value="30">' +
            '<label for="invNote">ملاحظة</label><input id="invNote" placeholder="اختياري">' +
            '<div style="margin-top:14px"><button type="submit" class="btn-lg" style="width:100%">اعمل كود</button></div>' +
          '</form></div>' +
        '<div class="card"><h2>الأكواد</h2>' + (rows.length ? rows.map(function (v) {
          var expired = v.expires_at && new Date(v.expires_at) < new Date();
          var dead = v.revoked_at || expired || v.uses >= v.max_uses;
          var label = v.revoked_at ? '<span class="pill bad">ملغي</span>'
            : expired ? '<span class="pill wait">منتهي</span>'
            : v.uses >= v.max_uses ? '<span class="pill wait">استخدم</span>' : '<span class="pill ok">فعّال</span>';
          return '<div class="item"><div class="item-top"><strong style="direction:ltr">' + esc(v.code) + '</strong>' + label + '</div>' +
            '<div class="muted">' + v.uses + ' / ' + v.max_uses + ' · ' + (v.expires_at ? esc(day(v.expires_at)) : 'مفتوح') + '</div>' +
            (dead ? '' : '<button type="button" class="secondary small rev-btn" data-code="' + esc(v.code) + '" style="margin-top:8px">إلغاء</button>') +
            '</div>';
        }).join('') : '<div class="empty">مفيش أكواد.</div>') + '</div>';

      document.getElementById('invForm').addEventListener('submit', function (ev) {
        ev.preventDefault();
        var btn = this.querySelector('button[type=submit]');
        var uses = parseInt(document.getElementById('invUses').value, 10) || 1;
        var days = parseInt(document.getElementById('invDays').value, 10);
        var note = document.getElementById('invNote').value.trim();
        setBusy(btn, true, 'جاري الإنشاء…');
        sb.rpc('qt_create_invite', { p_max_uses: uses, p_note: note || null, p_expires_days: isNaN(days) ? null : days })
          .then(function (res) {
            if (res.error) throw res.error;
            state.newInvite = res.data.code;
            adminInvites(body);
          }).catch(function (e) { setBusy(btn, false); alert(errMsg(e)); });
      });
      body.querySelectorAll('.rev-btn').forEach(function (b) {
        b.addEventListener('click', function () {
          if (!confirm('تلغي الكود ' + b.dataset.code + '؟')) return;
          b.disabled = true;
          sb.rpc('qt_revoke_invite', { p_code: b.dataset.code }).then(function (res) {
            if (res.error) { alert(errMsg(res.error)); b.disabled = false; return; }
            state.newInvite = null;
            adminInvites(body);
          });
        });
      });
    });
  }

  function adminMarkets(body) {
    Promise.all([sb.rpc('qt_asset_board'), sb.rpc('qt_admin_positions'), sb.rpc('qt_withdraw_rules')]).then(function (res) {
      var assets = res[0].data || [];
      var rows = res[1].data || [];
      var minVol = (res[2].data && res[2].data.min_trade_volume) || 0;

      var assetCards = assets.map(function (a) {
        return '<div class="card">' +
          '<div class="admin-head"><h2>' + esc(a.name) + '</h2>' +
            (a.enabled ? '<span class="pill ok">مفعّل</span>' : '<span class="pill bad">مقفول</span>') + '</div>' +
          '<div class="kv"><span>سعر السوق</span><span class="num">' + money(a.market) + ' / ' + esc(a.unit) + '</span></div>' +
          '<div class="kv"><span>آخر تحديث</span><span>' + esc(dt(a.price_at)) + (a.stale ? ' · قديم' : '') + '</span></div>' +
          (a.asset === 'gold'
            ? '<label>خصم الشراء (جنيه)</label><input id="sb-' + esc(a.asset) + '" inputmode="decimal" value="' + a.spread_buy + '">' +
              '<label>علاوة البيع (جنيه)</label><input id="ss-' + esc(a.asset) + '" inputmode="decimal" value="' + a.spread_sell + '">' +
              '<p class="muted" style="margin-top:6px">الرقم ده بيحدد نسبة الهوامش لكل الأدوات (' + (a.spread_pct_sell != null ? Number(a.spread_pct_sell).toFixed(2) : '—') + '%)</p>'
            : '<div class="kv"><span>الهوامش</span><span class="num">' + (a.spread_pct_sell != null ? Number(a.spread_pct_sell).toFixed(2) : '—') + '% (من الذهب)</span></div>') +
          '<label>سقف الشراء لكل عميل (' + esc(a.unit) + ')</label><input id="mq-' + esc(a.asset) + '" inputmode="decimal" value="' + a.max_qty + '">' +
          '<label>مدة القفل (أيام)</label><input id="lk-' + esc(a.asset) + '" inputmode="numeric" value="' + (a.lock_days == null ? 30 : a.lock_days) + '">' +
          '<div class="row" style="margin-top:14px">' +
            '<button type="button" class="small save-asset" data-asset="' + esc(a.asset) + '">حفظ</button>' +
            '<button type="button" class="small secondary toggle-asset" data-asset="' + esc(a.asset) + '" data-enabled="' + (a.enabled ? '1' : '0') + '">' +
              (a.enabled ? 'اقفل التداول' : 'افتح التداول') + '</button>' +
          '</div></div>';
      }).join('');

      var pos = rows.filter(function (r) { return Number(r.held) > 0 || Number(r.bought_egp) > 0; });
      var totals = pos.reduce(function (t, r) {
        t.held += Number(r.held || 0); t.bought += Number(r.bought_egp || 0);
        t.sold += Number(r.sold_egp || 0); t.value += Number(r.value_now || 0);
        return t;
      }, { held: 0, bought: 0, sold: 0, value: 0 });

      body.innerHTML =
        '<div class="card"><h2>حد السحب</h2>' +
          '<p class="muted">العميل ميقدرش يطلب سحب قبل ما حجم تداوله يوصل للرقم ده.</p>' +
          '<input id="minVol" inputmode="decimal" value="' + minVol + '">' +
          '<div style="margin-top:14px"><button type="button" class="small" id="saveVol">حفظ</button></div>' +
        '</div>' +
        assetCards +
        '<div class="card"><h2>إجمالي المنصة</h2>' +
          '<div class="kv"><span>الجرامات</span><span class="num">' + qty(totals.held) + '</span></div>' +
          '<div class="kv"><span>دخل من العملاء</span><span class="num">' + money(totals.bought) + '</span></div>' +
          '<div class="kv"><span>خرج للعملاء</span><span class="num">' + money(totals.sold) + '</span></div>' +
          '<div class="kv"><span>قيمة الحيازات</span><span class="num">' + money(totals.value) + '</span></div>' +
        '</div>' +
        '<div class="card"><h2>مراكز العملاء</h2>' + (pos.length ? pos.map(function (r) {
          var pnl = Number(r.sold_egp || 0) + Number(r.value_now || 0) - Number(r.bought_egp || 0);
          return '<div class="item"><div class="item-top"><strong>' + esc(r.client_id || '—') + '</strong>' +
            '<span class="num">' + qty(r.held) + ' جرام</span></div>' +
            '<div class="muted">' + esc(r.name || '') + '</div>' +
            '<div class="item-vals"><span>دفع <b>' + money(r.bought_egp) + '</b></span><span>قبض <b>' + money(r.sold_egp) + '</b></span>' +
            '<span>قيمة <b>' + money(r.value_now) + '</b></span><span>فرق <b>' + money(pnl) + '</b></span></div></div>';
        }).join('') : '<div class="empty">مفيش مراكز.</div>') + '</div>';

      var saveVol = document.getElementById('saveVol');
      if (saveVol) saveVol.addEventListener('click', function () {
        var v = Number(document.getElementById('minVol').value);
        if (isNaN(v) || v < 0) { alert('رقم غير صحيح'); return; }
        saveVol.disabled = true;
        sb.rpc('qt_set_withdraw_rules', { p_min_volume: v }).then(function (r) {
          if (r.error) { alert(errMsg(r.error)); saveVol.disabled = false; return; }
          adminMarkets(body);
        });
      });
      body.querySelectorAll('.save-asset').forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.dataset.asset;
          b.disabled = true;
          var sbEl = document.getElementById('sb-' + id);
          var ssEl = document.getElementById('ss-' + id);
          var lkEl = document.getElementById('lk-' + id);
          sb.rpc('qt_set_asset_rules', {
            p_asset: id,
            p_spread_buy: sbEl ? Number(sbEl.value) : null,
            p_spread_sell: ssEl ? Number(ssEl.value) : null,
            p_max_qty: Number(document.getElementById('mq-' + id).value),
            p_lock_days: lkEl ? Number(lkEl.value) : null
          }).then(function (r) { if (r.error) { alert(errMsg(r.error)); b.disabled = false; return; } adminMarkets(body); });
        });
      });
      body.querySelectorAll('.toggle-asset').forEach(function (b) {
        b.addEventListener('click', function () {
          b.disabled = true;
          sb.rpc('qt_set_asset', {
            p_asset: b.dataset.asset, p_enabled: b.dataset.enabled !== '1',
            p_spread_buy: null, p_spread_sell: null, p_max_qty: null
          }).then(function (r) { if (r.error) { alert(errMsg(r.error)); b.disabled = false; return; } adminMarkets(body); });
        });
      });
    }).catch(function (e) { body.innerHTML = '<div class="msg err">' + esc(errMsg(e)) + '</div>'; });
  }

  function adminSettings(body) {
    sb.rpc('qt_public_settings').then(function (r) {
      var s = r.data || {};
      var req = !!s.invite_required;
      state.siteClosed = !!s.site_closed;
      state.siteMessage = s.site_message || '';
      body.innerHTML =
        '<div class="card"><h2>إيقاف الموقع</h2>' +
          (state.siteClosed
            ? '<div class="msg err">الموقع مقفول دلوقتي. العملاء مش قادرين يدخلوا ولا يتداولوا.</div>'
            : '<div class="msg ok">الموقع شغال والعملاء بيدخلوا عادي.</div>') +
          '<label for="siteMsg">رسالة صفحة الإيقاف</label>' +
          '<input id="siteMsg" value="' + esc(state.siteMessage) + '">' +
          '<div class="row" style="margin-top:14px">' +
            '<button type="button" id="toggleSite" class="btn-lg ' + (state.siteClosed ? '' : 'danger') + '">' +
              (state.siteClosed ? 'افتح الموقع' : 'اقفل الموقع') + '</button>' +
            '<button type="button" class="secondary btn-lg" id="saveSiteMsg">حفظ الرسالة</button>' +
          '</div>' +
        '</div>' +
        '<div class="card"><h2>إعدادات التسجيل</h2>' +
          '<div class="kv"><span>التسجيل بالدعوة فقط</span><span>' +
            (req ? '<span class="pill ok">مفعّل</span>' : '<span class="pill wait">مفتوح للجميع</span>') + '</span></div>' +
          '<button type="button" id="toggleInvite" class="btn-lg" style="width:100%;margin-top:14px">' +
            (req ? 'افتح التسجيل للجميع' : 'اقفل التسجيل بالدعوات') + '</button>' +
        '</div>';

      var siteMsgEl = document.getElementById('siteMsg');
      document.getElementById('saveSiteMsg').addEventListener('click', function () {
        var msg = siteMsgEl.value.trim();
        if (!msg) { alert('اكتب رسالة'); return; }
        this.disabled = true;
        sb.rpc('qt_set_site', { p_closed: state.siteClosed, p_message: msg }).then(function (res) {
          if (res.error) { alert(errMsg(res.error)); return; }
          state.siteMessage = msg;
          adminSettings(body);
        });
      });
      document.getElementById('toggleSite').addEventListener('click', function () {
        var btn = this;
        var msg = (siteMsgEl.value || '').trim() || state.siteMessage;
        btn.disabled = true;
        sb.rpc('qt_set_site', { p_closed: !state.siteClosed, p_message: msg }).then(function (res) {
          if (res.error) { alert(errMsg(res.error)); btn.disabled = false; return; }
          state.siteClosed = !state.siteClosed;
          state.siteMessage = msg;
          adminSettings(body);
        });
      });
      document.getElementById('toggleInvite').addEventListener('click', function () {
        var btn = this;
        btn.disabled = true;
        sb.rpc('qt_set_invite_required', { p_required: !req }).then(function (res) {
          if (res.error) { alert(errMsg(res.error)); btn.disabled = false; return; }
          adminSettings(body);
        });
      });
    });
  }

  // ---------------------------------------------------------------- client support
  function supportBubble(m) {
    return '<div class="bubble ' + (m.author === 'staff' ? 'them' : 'me') + '">' +
      '<div>' + esc(m.body) + '</div>' +
      '<div class="muted">' + (m.author === 'staff' ? 'الدعم' : 'أنت') + ' · ' + esc(dt(m.created_at)) + '</div></div>';
  }

  function renderSupport() {
    stopPoll();
    appEl.innerHTML = '<div class="loading">جاري التحميل…</div>';
    Promise.all([sb.rpc('qt_my_support'), sb.rpc('qt_my_support_unread')]).then(function (res) {
      var threads = res[0].data || [];
      var unread = Number(res[1].data || 0);
      var msgs = [];
      threads.slice().reverse().forEach(function (t) {
        (t.messages || []).forEach(function (m) { msgs.push(m); });
      });

      appEl.innerHTML =
        '<div class="card">' +
          '<div class="admin-head"><h1>الدعم</h1>' + (unread ? '<span class="pill bad">' + unread + ' جديد</span>' : '') + '</div>' +
          '<p class="lead">اكتب رسالتك وفريقنا بيرد عليك هنا.</p>' +
          '<div id="thread">' + (msgs.length ? msgs.map(supportBubble).join('') : '<div class="empty">مفيش رسائل لسه.</div>') + '</div>' +
          '<form id="supportForm" style="margin-top:14px">' +
            '<label for="supportBody">رسالتك</label>' +
            '<textarea id="supportBody" rows="3" placeholder="اكتب رسالتك…"></textarea>' +
            '<div style="margin-top:12px"><button type="submit" class="btn-lg" style="width:100%">إرسال</button></div>' +
          '</form>' +
        '</div>';

      if (unread) sb.rpc('qt_mark_support_read');

      document.getElementById('supportForm').addEventListener('submit', function (ev) {
        ev.preventDefault();
        var btn = this.querySelector('button[type=submit]');
        var body = document.getElementById('supportBody').value.trim();
        if (body.length < 2) { flash(this.parentNode, 'err', 'اكتب رسالتك'); return; }
        setBusy(btn, true, 'جاري الإرسال…');
        sb.rpc('qt_support_send', { p_body: body }).then(function (r) {
          if (r.error) throw r.error;
          renderSupport();
        }).catch(function (e) {
          setBusy(btn, false);
          flash(document.querySelector('.card'), 'err', errMsg(e));
        });
      });
    }).catch(function (e) {
      appEl.innerHTML = '<div class="msg err">' + esc(errMsg(e)) + '</div>';
    });
  }

  // ---------------------------------------------------------------- router
  function renderBlocked() {
    stopPoll();
    tabbar.classList.add('hidden');
    logoutBtn.classList.remove('hidden');
    appEl.innerHTML = '<div class="card"><h1>حسابك موقوف</h1>' +
      '<div class="msg err">حسابك موقوف، كلّم الدعم.</div>' +
      '<p class="muted">الرصيد والحركات والمستندات محفوظة زي ما هي، ومش هيضيع حاجة. فريق الدعم يقدر يوضح السبب ويفتح الحساب تاني.</p>' +
      '</div>';
  }

  function render() {
    document.body.classList.remove('holding');
    var preRoute = (location.hash || '#/home').replace('#/', '') || 'home';
    if (preRoute === 'admin' && !state.device && !(state.session && isStaff())) { renderDeviceLogin(); return; }
    if (state.siteClosed && !isStaff() && !state.showLogin) { renderHolding(); return; }
    if (!state.session && !state.device) { renderAuth('signin'); return; }
    if (state.device && !state.session) {
      tabbar.classList.add('hidden');
      logoutBtn.classList.add('hidden');
      adminTab.classList.add('hidden');
      if ((location.hash || '') !== '#/admin') { location.hash = '#/admin'; }
      return renderAdmin();
    }
    if (state.profile && state.profile.blocked_at) { renderBlocked(); return; }
    tabbar.classList.remove('hidden');
    logoutBtn.classList.remove('hidden');
    if (isStaff()) adminTab.classList.remove('hidden'); else adminTab.classList.add('hidden');

    var route = (location.hash || '#/home').replace('#/', '') || 'home';
    appEl.querySelectorAll('.tabbar a').forEach(function (a) {
      a.classList.toggle('active', a.dataset.route === route);
    });
    if (route === 'deposit') return renderDeposit();
    if (route === 'withdraw') return renderWithdraw();
    if (route === 'gold') { state.asset = 'gold'; return renderAsset(); }
    if (route === 'markets') return renderMarkets();
    if (route.indexOf('trade/') === 0) { state.asset = route.split('/')[1] || 'gold'; return renderAsset(); }
    if (route === 'support') return renderSupport();
    if (route === 'kyc') return renderKyc();
    if (route === 'admin') return renderAdmin();
    return renderHome();
  }

  logoutBtn.addEventListener('click', function () {
    stopPoll();
    sb.auth.signOut().then(function () {
      state.session = null; state.profile = null;
      location.hash = '';
      render();
    });
  });

  window.addEventListener('hashchange', render);

  sb.rpc('qt_public_settings').then(function (r) {
    if (!r.error && r.data) {
      state.inviteRequired = !!r.data.invite_required;
      state.siteClosed = !!r.data.site_closed;
      state.siteMessage = r.data.site_message || '';
    }
  }).catch(function () {}).then(function () {
    return sb.auth.getSession();
  }).then(function (r) {
    state.session = r.data.session;
    if (!state.session) {
      if (state.device && (location.hash || '') !== '#/admin') location.hash = '#/admin';
      render();
      return;
    }
    loadProfile().then(render).catch(render);
  });
})();
