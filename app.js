/* QuayTrade v1 — client app + admin panel.
   All authority lives in the database (RLS + security-definer RPCs). This file only renders. */
(function () {
  'use strict';

  var cfg = window.QT_CONFIG || {};
  var sb = window.supabase.createClient(cfg.url, cfg.anon);
  var appEl = document.getElementById('app');
  var tabbar = document.getElementById('tabbar');
  var logoutBtn = document.getElementById('logoutBtn');
  var adminTab = document.getElementById('adminTab');

  var state = { session: null, profile: null, timer: null, adminTab: 'kyc' };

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
    return new Date(s).toLocaleString('ar-EG-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short' });
  }
  function day(s) {
    if (!s) return '';
    return new Date(s).toLocaleDateString('ar-EG-u-nu-latn', { dateStyle: 'medium' });
  }
  function statusPill(status) {
    var map = {
      draft: ['wait', 'لم يبدأ'], under_review: ['warn', 'قيد المراجعة'], approved: ['ok', 'مقبول'], rejected: ['bad', 'مرفوض'],
      awaiting_transfer: ['wait', 'بانتظار التحويل'], awaiting_agent: ['warn', 'بانتظار تأكيد الوكيل'],
      review: ['warn', 'قيد المراجعة'], credited: ['ok', 'تم الرصد'], expired: ['wait', 'منتهي']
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
  function renderAuth(mode) {
    stopPoll();
    tabbar.classList.add('hidden');
    logoutBtn.classList.add('hidden');
    appEl.innerHTML =
      '<div class="card">' +
        '<h1>أهلاً بيك في QuayTrade</h1>' +
        '<p class="lead">إدارة محافظ الأوراق المالية وصناديق الاستثمار. الحساب بيتفتح بعد التحقق من الهوية، والإيداع بيتم من خلال وكيل QuayMint.</p>' +
        '<div class="tabs">' +
          '<button type="button" data-mode="signin" class="' + (mode !== 'signup' ? 'active' : '') + '">دخول</button>' +
          '<button type="button" data-mode="signup" class="' + (mode === 'signup' ? 'active' : '') + '">حساب جديد</button>' +
        '</div>' +
        '<form id="authForm" novalidate>' +
          (mode === 'signup'
            ? '<label for="full_name">الاسم بالكامل</label><input id="full_name" name="full_name" autocomplete="name" required>' +
              '<label for="phone">رقم الموبايل</label><input id="phone" name="phone" inputmode="tel" placeholder="01xxxxxxxxx" required>'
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
      '</div>';

    appEl.querySelectorAll('[data-mode]').forEach(function (b) {
      b.addEventListener('click', function () { renderAuth(b.dataset.mode); });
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
        if (!full || !phone) { setBusy(btn, false); flash(form.parentNode, 'err', 'اكتب الاسم ورقم الموبايل'); return; }
        p = sb.auth.signUp({ email: email, password: password, options: { data: { full_name: full, phone: phone } } });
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
        location.hash = '#/home';
        render();
      }).catch(function (e) {
        setBusy(btn, false);
        flash(form.parentNode, 'err', errMsg(e));
      });
    });
  }

  // ---------------------------------------------------------------- home
  function renderHome() {
    stopPoll();
    var p = state.profile || {};
    appEl.innerHTML = '<div class="loading">جاري التحميل…</div>';
    Promise.all([
      sb.rpc('qt_my_balance'),
      sb.from('qt_ledger').select('*').order('created_at', { ascending: false }).limit(8),
      sb.from('qt_deposit_requests').select('*').order('created_at', { ascending: false }).limit(3)
    ]).then(function (res) {
      var bal = res[0].data || 0;
      var ledger = res[1].data || [];
      var deposits = res[2].data || [];
      var kyc = p.kyc_status || 'draft';

      var kycBlock =
        kyc === 'approved'
          ? '<div class="msg ok">تم التحقق من هويتك. تقدر تودع وتستثمر.</div>'
          : kyc === 'under_review'
            ? '<div class="msg info">مستنداتك تحت المراجعة. بنرجعلك بالنتيجة، ومش محتاج ترفعها تاني.</div>'
            : kyc === 'rejected'
              ? '<div class="msg err">اترفض التحقق. راجع الملاحظة وارفع المستندات تاني. <a href="#/kyc">ارفع من جديد</a></div>'
              : '<div class="msg info">قبل ما تودع، لازم نتحقق من هويتك. <a href="#/kyc">ابدأ التحقق</a></div>';

      appEl.innerHTML =
        '<div class="card">' +
          '<div class="muted">رصيدك المتاح</div>' +
          '<div class="balance">' + money(bal) + ' <small>جنيه</small></div>' +
          '<div style="margin-top:6px">' + statusPill(kyc) + '</div>' +
          '<div class="row" style="margin-top:16px">' +
            '<button type="button" id="goDeposit">إيداع</button>' +
            '<button type="button" class="secondary" id="goKyc">التحقق من الهوية</button>' +
          '</div>' +
        '</div>' +
        kycBlock +
        '<div class="card">' +
          '<h2>آخر الحركات</h2>' +
          (ledger.length
            ? '<table><thead><tr><th>التاريخ</th><th>النوع</th><th>المرجع</th><th>المبلغ</th></tr></thead><tbody>' +
              ledger.map(function (l) {
                var label = { deposit: 'إيداع', withdrawal: 'سحب', fee: 'رسوم', adjustment: 'تسوية' }[l.kind] || l.kind;
                return '<tr><td>' + esc(dt(l.created_at)) + '</td><td>' + esc(label) + '</td><td class="num">' +
                  esc(l.ref || '—') + '</td><td class="num">' + money(l.amount) + '</td></tr>';
              }).join('') + '</tbody></table>'
            : '<div class="empty">مفيش حركات لسه. أول إيداع هيظهر هنا.</div>') +
        '</div>' +
        (deposits.length
          ? '<div class="card"><h2>طلبات الإيداع</h2><table><thead><tr><th>التاريخ</th><th>الكود</th><th>الحالة</th><th>المبلغ</th></tr></thead><tbody>' +
            deposits.map(function (d) {
              return '<tr><td>' + esc(day(d.created_at)) + '</td><td class="num">' + esc(d.ref_code) + '</td><td>' +
                statusPill(d.status) + '</td><td class="num">' + money(d.amount) + '</td></tr>';
            }).join('') + '</tbody></table></div>'
          : '');

      document.getElementById('goDeposit').addEventListener('click', function () { location.hash = '#/deposit'; });
      document.getElementById('goKyc').addEventListener('click', function () { location.hash = '#/kyc'; });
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
        location.hash = '#/home';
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
          return ['awaiting_transfer', 'awaiting_agent', 'review'].indexOf(d.status) >= 0;
        })[0];

        var formBlock =
          '<div class="card">' +
            '<h1>إيداع</h1>' +
            '<p class="lead">بتحوّل من محفظتك لمحفظة وكيل QuayMint، والوكيل بيأكد الاستلام من تطبيق QuayMint، وبعدها رصيدك بيترصد هنا.</p>' +
            '<form id="depForm">' +
              '<label for="amount">المبلغ بالجنيه</label>' +
              '<input id="amount" inputmode="decimal" placeholder="5000" required>' +
              '<div class="muted" style="margin-top:6px">أقل مبلغ 100 جنيه.</div>' +
              '<div style="margin-top:16px"><button type="submit" style="width:100%">اعرض بيانات التحويل</button></div>' +
            '</form>' +
          '</div>';

        var activeBlock = active ? depositCard(active) : '';

        var history = list.length
          ? '<div class="card"><h2>طلبات سابقة</h2><table><thead><tr><th>التاريخ</th><th>الكود</th><th>الحالة</th><th>المبلغ</th></tr></thead><tbody>' +
            list.map(function (d) {
              return '<tr><td>' + esc(day(d.created_at)) + '</td><td class="num">' + esc(d.ref_code) + '</td><td>' +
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
          if (!amount) { flash(form.parentNode, 'err', 'اكتب مبلغ صحيح'); return; }
          setBusy(btn, true, 'جاري التحضير…');
          sb.rpc('qt_create_deposit', { p_amount: amount }).then(function (r) {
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
    return '<div class="card" id="activeDeposit">' +
      '<div class="admin-head"><h2>طلب إيداع ' + esc(money(d.amount)) + ' جنيه</h2>' + statusPill(d.status) + '</div>' +
      '<div class="muted" style="margin-bottom:10px">حوّل بنفس المبلغ لمحفظة الوكيل دي، واكتب الكود المرجعي في الملاحظات لو المحفظة بتسمح.</div>' +
      '<div class="kv"><span>الوكيل</span><span>' + esc(d.agent_name || '—') + '</span></div>' +
      '<div class="kv"><span>نوع المحفظة</span><span>' + esc(d.wallet_label || '—') + '</span></div>' +
      '<div class="kv"><span>رقم المحفظة</span><span class="wallet" style="padding:0">' + esc(d.wallet_number || '—') + '</span></div>' +
      '<div class="code" id="refCode">' + esc(d.ref_code) + '</div>' +
      '<div class="muted" style="text-align:center;margin-bottom:6px">الكود المرجعي — اكتبه في ملاحظات التحويل</div>' +
      '<div class="row" style="margin-top:8px">' +
        '<button type="button" class="secondary" data-copy="' + esc(d.wallet_number || '') + '">انسخ رقم المحفظة</button>' +
        '<button type="button" class="secondary" data-copy="' + esc(d.ref_code) + '">انسخ الكود</button>' +
      '</div>' +
      '<ol class="steps" style="margin-top:16px">' +
        '<li>افتح تطبيق المحفظة وحوّل <strong>' + esc(money(d.amount)) + ' جنيه</strong> للرقم اللي فوق.</li>' +
        '<li>لو المحفظة بتسأل عن ملاحظات، اكتب الكود <strong>' + esc(d.ref_code) + '</strong>.</li>' +
        '<li>الوكيل بيأكد الاستلام من تطبيق QuayMint، والرصيد بيترصد هنا أوتوماتيك.</li>' +
      '</ol>' +
      '<div class="kv"><span>ينتهي الكود</span><span>' + esc(dt(d.expires_at)) + '</span></div>' +
      (d.status === 'awaiting_transfer' && !expired
        ? '<div class="row" style="margin-top:12px"><button type="button" id="markSent">حوّلت بالفعل</button>' +
          '<button type="button" class="secondary" id="cancelDep">إلغاء الطلب</button></div>'
        : '') +
      (d.status === 'awaiting_agent' ? '<div class="msg info" style="margin-top:12px">مستنيين تأكيد الوكيل. الصفحة بتتحدث لوحدها.</div>' : '') +
      (d.status === 'review' ? '<div class="msg err" style="margin-top:12px">الطلب محتاج مراجعة من الفريق. هنتواصل معاك.</div>' : '') +
    '</div>';
  }

  function wireDepositCard(d) {
    appEl.querySelectorAll('[data-copy]').forEach(function (b) {
      b.addEventListener('click', function () {
        var v = b.getAttribute('data-copy');
        if (navigator.clipboard) navigator.clipboard.writeText(v);
        b.textContent = 'اتنسخ';
        setTimeout(function () { b.textContent = b.textContent.indexOf('محفظة') >= 0 ? 'انسخ رقم المحفظة' : 'انسخ الكود'; }, 1500);
      });
    });
    var mark = document.getElementById('markSent');
    if (mark) mark.addEventListener('click', function () {
      mark.disabled = true;
      sb.rpc('qt_mark_transferred', { p_id: d.id }).then(function () { renderDeposit(); });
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
  function renderAdmin() {
    stopPoll();
    if (!isStaff()) {
      appEl.innerHTML = '<div class="card"><div class="msg err">الصفحة دي لفريق العمل بس.</div></div>';
      return;
    }
    var tabs = [['kyc', 'طلبات KYC'], ['deposits', 'الإيداعات'], ['agents', 'الوكلاء'], ['recon', 'التسوية']];
    appEl.innerHTML = '<div class="card"><h1>لوحة الإدارة</h1>' +
      '<div class="tabs">' + tabs.map(function (t) {
        return '<button type="button" data-atab="' + t[0] + '" class="' + (state.adminTab === t[0] ? 'active' : '') + '">' + t[1] + '</button>';
      }).join('') + '</div></div>' +
      '<div id="adminBody"><div class="loading">جاري التحميل…</div></div>';

    appEl.querySelectorAll('[data-atab]').forEach(function (b) {
      b.addEventListener('click', function () { state.adminTab = b.dataset.atab; renderAdmin(); });
    });
    var body = document.getElementById('adminBody');
    if (state.adminTab === 'kyc') adminKyc(body);
    if (state.adminTab === 'deposits') adminDeposits(body);
    if (state.adminTab === 'agents') adminAgents(body);
    if (state.adminTab === 'recon') adminRecon(body);
  }

  function adminKyc(body) {
    sb.from('qt_profiles').select('*').eq('kyc_status', 'under_review').order('updated_at', { ascending: true })
      .then(function (r) {
        var rows = r.data || [];
        if (!rows.length) { body.innerHTML = '<div class="card"><div class="empty">مفيش طلبات مستنية المراجعة.</div></div>'; return; }
        body.innerHTML = rows.map(function (p) {
          return '<div class="card" data-uid="' + esc(p.id) + '">' +
            '<div class="admin-head"><h2>' + esc(p.full_name || 'بدون اسم') + '</h2>' + statusPill(p.kyc_status) + '</div>' +
            '<div class="kv"><span>البريد</span><span>' + esc(p.phone || '—') + '</span></div>' +
            '<div class="kv"><span>الرقم القومي</span><span>' + esc(p.national_id || '—') + '</span></div>' +
            '<div class="kv"><span>المدينة</span><span>' + esc(p.city || '—') + '</span></div>' +
            '<div class="kv"><span>ملف المخاطر</span><span>' + esc({ conservative: 'متحفظ', balanced: 'متوازن', growth: 'نمو' }[p.risk_profile] || '—') + '</span></div>' +
            '<div class="docs" style="margin-top:10px">جاري تحميل المستندات…</div>' +
            '<label>ملاحظة</label><input class="note" placeholder="سبب الرفض أو ملاحظة">' +
            '<div class="row" style="margin-top:12px">' +
              '<button type="button" class="ok-btn">قبول</button>' +
              '<button type="button" class="secondary bad-btn">رفض</button>' +
            '</div></div>';
        }).join('');

        rows.forEach(function (p) {
          var card = body.querySelector('[data-uid="' + p.id + '"]');
          sb.from('qt_kyc_documents').select('*').eq('user_id', p.id).then(function (dr) {
            var docs = dr.data || [];
            var box = card.querySelector('.docs');
            if (!docs.length) { box.innerHTML = '<div class="empty">مفيش مستندات مرفوعة.</div>'; return; }
            box.innerHTML = docs.map(function (d) {
              var label = { id_front: 'البطاقة — وش', id_back: 'البطاقة — ضهر', selfie: 'سيلفي', address: 'إثبات عنوان' }[d.kind] || d.kind;
              return '<div class="doc"><span>' + esc(label) + '</span><button type="button" class="secondary small" data-doc="' + esc(d.storage_path) + '">اعرض</button></div>';
            }).join('');
            box.querySelectorAll('[data-doc]').forEach(function (b) {
              b.addEventListener('click', function () {
                sb.storage.from('kyc').createSignedUrl(b.dataset.doc, 300).then(function (s) {
                  if (s.error) { alert(errMsg(s.error)); return; }
                  window.open(s.data.signedUrl, '_blank', 'noopener');
                });
              });
            });
          });
          card.querySelector('.ok-btn').addEventListener('click', function () { review(p.id, 'approved', card); });
          card.querySelector('.bad-btn').addEventListener('click', function () { review(p.id, 'rejected', card); });
        });

        function review(uid, decision, card) {
          var note = card.querySelector('.note').value.trim();
          if (decision === 'rejected' && !note) { alert('اكتب سبب الرفض'); return; }
          card.querySelectorAll('button').forEach(function (b) { b.disabled = true; });
          sb.rpc('qt_review_kyc', { p_user_id: uid, p_decision: decision, p_note: note || null }).then(function (r) {
            if (r.error) { alert(errMsg(r.error)); card.querySelectorAll('button').forEach(function (b) { b.disabled = false; }); return; }
            card.remove();
          });
        }
      });
  }

  function adminDeposits(body) {
    sb.from('qt_deposit_requests').select('*').order('created_at', { ascending: false }).limit(60).then(function (r) {
      var rows = r.data || [];
      body.innerHTML = '<div class="card"><h2>طلبات الإيداع</h2>' + (rows.length
        ? '<table><thead><tr><th>التاريخ</th><th>الكود</th><th>المبلغ</th><th>الحالة</th><th></th></tr></thead><tbody>' +
          rows.map(function (d) {
            return '<tr><td>' + esc(day(d.created_at)) + '</td><td class="num">' + esc(d.ref_code) + '</td><td class="num">' +
              money(d.amount) + '</td><td>' + statusPill(d.status) + '</td><td>' +
              (['awaiting_transfer', 'awaiting_agent', 'review'].indexOf(d.status) >= 0
                ? '<button type="button" class="small ok-btn" data-id="' + esc(d.id) + '">رصد يدوي</button>' : '') +
              '</td></tr>';
          }).join('') + '</tbody></table>'
        : '<div class="empty">مفيش طلبات.</div>') + '</div>';
      body.querySelectorAll('.ok-btn').forEach(function (b) {
        b.addEventListener('click', function () {
          if (!confirm('ترصد المبلغ ده يدوي؟ الإجراء بيتسجل في سجل التدقيق.')) return;
          b.disabled = true;
          sb.rpc('qt_review_deposit', { p_id: b.dataset.id, p_decision: 'credited', p_note: 'رصد يدوي من لوحة الإدارة' })
            .then(function (r) { if (r.error) { alert(errMsg(r.error)); b.disabled = false; } else adminDeposits(body); });
        });
      });
    });
  }

  function adminAgents(body) {
    sb.from('qt_agents').select('*').order('seen_at', { ascending: false }).then(function (r) {
      var rows = r.data || [];
      body.innerHTML = '<div class="card"><h2>وكلاء QuayMint المفعّلين</h2>' +
        '<p class="muted">القائمة بتتحدث من QuayMint كل 5 دقايق. الإيقاف والتفعيل بيتم من لوحة QuayMint.</p>' +
        (rows.length
          ? '<table><thead><tr><th>الوكيل</th><th>المحفظة</th><th>الحالة</th></tr></thead><tbody>' +
            rows.map(function (a) {
              return '<tr><td>' + esc(a.agent_name || a.agent_username) + '</td><td class="num">' +
                esc(a.wallet_number || '—') + '</td><td>' + (a.enabled ? '<span class="pill ok">مفعّل</span>' : '<span class="pill wait">موقوف</span>') + '</td></tr>';
            }).join('') + '</tbody></table>'
          : '<div class="empty">مفيش وكلاء متزامنين لسه.</div>') + '</div>';
    });
  }

  function adminRecon(body) {
    Promise.all([
      sb.from('qt_reconciliations').select('*').order('day', { ascending: false }).limit(40),
      sb.from('qt_confirmations').select('*').order('occurred_at', { ascending: false }).limit(20)
    ]).then(function (res) {
      var rows = res[0].data || [];
      var conf = res[1].data || [];
      body.innerHTML =
        '<div class="card"><h2>التسوية اليومية</h2>' +
        '<p class="muted">المحصل من QuayMint مقابل اللي اترصد في QuayTrade. الفرق لازم يتقفل.</p>' +
        (rows.length
          ? '<table><thead><tr><th>اليوم</th><th>الوكيل</th><th>المحصل</th><th>المرصد</th><th>الفرق</th><th>غير مربوط</th></tr></thead><tbody>' +
            rows.map(function (r) {
              return '<tr><td>' + esc(day(r.day)) + '</td><td>' + esc(r.agent_username || '—') + '</td><td class="num">' +
                money(r.collected) + '</td><td class="num">' + money(r.credited) + '</td><td class="num">' +
                money(r.difference) + '</td><td class="num">' + (r.unallocated || 0) + '</td></tr>';
            }).join('') + '</tbody></table>'
          : '<div class="empty">مفيش تسويات بعد.</div>') + '</div>' +
        '<div class="card"><h2>آخر تأكيدات QuayMint</h2>' +
        (conf.length
          ? '<table><thead><tr><th>الوقت</th><th>الكود</th><th>المبلغ</th><th>الحالة</th></tr></thead><tbody>' +
            conf.map(function (c) {
              return '<tr><td>' + esc(dt(c.occurred_at)) + '</td><td class="num">' + esc(c.reference || '—') +
                '</td><td class="num">' + money(c.amount) + '</td><td>' + esc(c.status) + '</td></tr>';
            }).join('') + '</tbody></table>'
          : '<div class="empty">مفيش تأكيدات وصلت لسه.</div>') + '</div>';
    });
  }

  // ---------------------------------------------------------------- router
  function render() {
    if (!state.session) { renderAuth('signin'); return; }
    tabbar.classList.remove('hidden');
    logoutBtn.classList.remove('hidden');
    if (isStaff()) adminTab.classList.remove('hidden'); else adminTab.classList.add('hidden');

    var route = (location.hash || '#/home').replace('#/', '') || 'home';
    appEl.querySelectorAll('.tabbar a').forEach(function (a) {
      a.classList.toggle('active', a.dataset.route === route);
    });
    if (route === 'deposit') return renderDeposit();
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

  sb.auth.getSession().then(function (r) {
    state.session = r.data.session;
    if (!state.session) { render(); return; }
    loadProfile().then(render).catch(render);
  });
})();
