/* Owner-only editor. Opens only at  <site>/#admin  and can only save with the owner's GitHub token. */
(function () {
  if (window.__aqAdminLoaded) return;
  window.__aqAdminLoaded = true;
  var REPO = 'abdulrahman-qassim/abdulrahman-qassim.github.io', BRANCH = 'main';
  var KEY = 'aq_gh_token';
  var ITEMS = 'li, .aq-tags span, .aq-card, figure, .aq-stats > div, .aq-btns > a, .aq-chip, .aq-sec, .aq-cv > *, img.aq-photo, p.aq-lead';
  var TEXT = 'h1,h2,h3,p,li,b,i,span,figcaption,a.aq-btn,.aq-cv-sub';
  var VER = '12';
  var active = false, sel = null, pending = {}, bar, msg, dirty = false;

  function el(tag, attrs, html) {
    var e = document.createElement(tag);
    for (var k in (attrs || {})) e.setAttribute(k, attrs[k]);
    if (html) e.innerHTML = html;
    return e;
  }
  function tok() { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } }

  var cssDone = false;
  function css() {
    if (cssDone) return; cssDone = true;
    var s = el('style', { 'data-aqa': '1' });
    s.textContent =
      '.aq-editing [contenteditable]{outline:1px dashed rgba(58,110,165,.55);outline-offset:2px;min-width:8px;cursor:text}' +
      '.aq-editing .aq-sel{outline:3px solid #e0572b!important;outline-offset:3px}' +
      '.aq-editing{padding-bottom:190px}' +
      '#aqa-bar{position:fixed;left:0;right:0;bottom:0;z-index:99999;background:#181d30;color:#fff;font:14px/1.4 Arial,sans-serif;padding:10px;direction:rtl;box-shadow:0 -6px 24px rgba(0,0,0,.35)}' +
      '#aqa-bar button{font:inherit;border:0;border-radius:10px;padding:9px 12px;margin:3px;background:#3a6ea5;color:#fff;cursor:pointer}' +
      '#aqa-bar button.d{background:#b3261e}#aqa-bar button.g{background:#2e7d32}#aqa-bar button.x{background:#555}' +
      '#aqa-bar button:disabled{opacity:.35}' +
      '#aqa-msg{font-size:13px;color:#ffd9a0;min-height:18px;margin:2px 4px 4px}' +
      '#aqa-dlg{position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;direction:rtl;font:15px/1.6 Arial,sans-serif}' +
      '#aqa-dlg div{background:#fff;color:#181d30;border-radius:16px;padding:20px;max-width:440px;width:90%}' +
      '#aqa-dlg input{width:100%;padding:10px;margin:8px 0;border:1px solid #999;border-radius:8px;font-size:15px;direction:ltr}' +
      '#aqa-dlg button{font:inherit;border:0;border-radius:10px;padding:9px 14px;margin:4px;background:#3a6ea5;color:#fff}';
    document.head.appendChild(s);
  }

  function ask(msg, def, isPrompt) {
    return new Promise(function (res) {
      css();
      var d = el('div', { id: 'aqa-dlg', 'data-aqa': '1' });
      var inner = el('div');
      var p = el('p', { style: 'font-size:15px;margin:4px 0 8px' }); p.textContent = msg; inner.appendChild(p);
      var inp = null;
      if (isPrompt) { inp = el('input', { type: 'text' }); inp.value = def || ''; inner.appendChild(inp); }
      var ok = el('button', {}, 'تمام'), no = el('button', { style: 'background:#777' }, 'إلغاء');
      inner.appendChild(ok); inner.appendChild(no); d.appendChild(inner); document.body.appendChild(d);
      ok.onclick = function () { d.remove(); res(isPrompt ? inp.value : true); };
      no.onclick = function () { d.remove(); res(isPrompt ? null : false); };
      if (inp) inp.focus();
    });
  }
  function say(t) { if (msg) msg.textContent = t; }

  function bldName(li) { var s = li.querySelector('.aq-bn'); return ((s ? s.textContent : li.textContent) || '').trim() || 'مبنى'; }
  function bldShell(li) {
    var sh = li.querySelector('.aq-sheets');
    if (sh) return sh;
    var nm = bldName(li);
    li.innerHTML = '';
    li.setAttribute('class', 'aq-bld'); li.removeAttribute('contenteditable');
    var sp = el('span', { class: 'aq-bn' }); sp.textContent = nm; li.appendChild(sp);
    sh = el('div', { class: 'aq-sheets' }); li.appendChild(sh);
    makeEditable(li);
    return sh;
  }
  /* يسأل الصورة تتحط/تتنقل في أي مبنى، ويرجّع li المبنى أو null */
  function askBuilding(title) {
    return new Promise(function (res) {
      css();
      var d = el('div', { id: 'aqa-dlg', 'data-aqa': '1' });
      var inner = el('div');
      var p = el('p', { style: 'font-size:15px;margin:4px 0 8px' });
      p.textContent = title || 'الصورة تتحط في أي مبنى؟';
      inner.appendChild(p);
      document.querySelectorAll('#projects .aq-proj').forEach(function (proj) {
        var h3 = proj.querySelector('h3');
        var hd = el('div', { style: 'font-weight:bold;margin:10px 0 2px;font-size:14px' });
        hd.textContent = h3 ? h3.textContent.trim() : 'مشروع';
        inner.appendChild(hd);
        proj.querySelectorAll('.aq-bldgs > li').forEach(function (li) {
          var b = el('button', {}, '🏢 ' + bldName(li));
          b.onclick = function () { d.remove(); res(li); };
          inner.appendChild(b);
        });
        var nb = el('button', { style: 'background:#e0572b' }, '➕ مبنى جديد هنا');
        nb.onclick = function () {
          d.remove();
          var ul = proj.querySelector('.aq-bldgs');
          if (!ul) { ul = el('ul', { class: 'aq-bldgs' }); proj.appendChild(ul); }
          var li = el('li', {}, 'اسم المبنى');
          ul.appendChild(li); makeEditable(li); dirty = true; select(li); res(li);
        };
        inner.appendChild(nb);
      });
      if (!document.querySelector('#projects .aq-proj')) {
        var e = el('p', { style: 'font-size:14px;color:#b3261e' });
        e.textContent = 'مفيش مشاريع. اعمل مشروع الأول من زرار ➕ إضافة.';
        inner.appendChild(e);
      }
      var no = el('button', { style: 'background:#777' }, 'إلغاء');
      no.onclick = function () { d.remove(); res(null); };
      inner.appendChild(no);
      d.appendChild(inner); document.body.appendChild(d);
    });
  }

  var TOKEN_URL = 'https://github.com/settings/personal-access-tokens/new?name=Portfolio+editor&description=Edit+my+portfolio+site+from+the+admin+panel&target_name=abdulrahman-qassim&expires_in=365&contents=write&metadata=read';
  function cleanToken(v) {
    v = (v || '').replace(/[\s\u200b-\u200f\u202a-\u202e\ufeff]+/g, '');
    v = v.replace(/^bearer/i, '').replace(/^token(?=[A-Za-z0-9_])/i, '').replace(/^["'`]+|["'`]+$/g, '');
    return v;
  }
  async function verifyToken(t) {
    var r;
    try { r = await fetch('https://api.github.com/repos/' + REPO, { headers: { Authorization: 'Bearer ' + t, Accept: 'application/vnd.github+json' } }); }
    catch (e) { return { ok: false, msg: 'مفيش اتصال بالنت او GitHub مش بيرد.' }; }
    if (r.status === 401) return { ok: false, msg: 'المفتاح غلط او منتهي (401). انسخه تاني كامل.' };
    if (r.status === 404 || r.status === 403) return { ok: false, msg: 'المفتاح مش شايف الموقع (' + r.status + '). في صفحة GitHub اختار "Only select repositories" وبعدين اختار abdulrahman-qassim.github.io قبل Generate.' };
    if (!r.ok) return { ok: false, msg: 'GitHub رد بخطأ (' + r.status + ').' };
    var j = await r.json();
    if (j.permissions && j.permissions.push === false) return { ok: false, msg: 'المفتاح للقراءة بس. لازم Contents = Read and write.' };
    return { ok: true, msg: 'المفتاح سليم ✅' };
  }

  function tokenDialog(cb) {
    css();
    var d = el('div', { id: 'aqa-dlg', 'data-aqa': '1' });
    d.innerHTML = '<div><b>مفتاح التعديل (مرة واحدة بس)</b>' +
      '<p style="font-size:14px;margin:6px 0">1) اضغط الزرار ده، واضغط Generate token في صفحة GitHub.<br>2) انسخ المفتاح (بيبدأ بـ github_pat_).<br>3) ارجع هنا والصقه واضغط تحقق.</p>' +
      '<a id="aqa-open" href="' + TOKEN_URL + '" target="_blank" rel="noopener" style="display:block;text-align:center;background:#e0572b;color:#fff;border-radius:10px;padding:11px;text-decoration:none;font-weight:bold">🔑 افتح صفحة انشاء المفتاح</a>' +
      '<input id="aqa-t" type="text" placeholder="الصق المفتاح هنا" autocomplete="off" autocapitalize="off" spellcheck="false">' +
      '<div id="aqa-tm" style="font-size:13px;min-height:20px;color:#b3261e"></div>' +
      '<button id="aqa-ok">تحقق وحفظ</button><button id="aqa-no" style="background:#777">إلغاء</button></div>';
    document.body.appendChild(d);
    var inp = d.querySelector('#aqa-t'), tm = d.querySelector('#aqa-tm');
    inp.addEventListener('input', function () { var c = cleanToken(inp.value); if (c !== inp.value) inp.value = c; });
    d.querySelector('#aqa-ok').onclick = async function () {
      var v = cleanToken(inp.value);
      if (!v) { tm.textContent = 'الصق المفتاح الاول.'; return; }
      tm.style.color = '#555'; tm.textContent = 'بتحقق...';
      var r = await verifyToken(v);
      if (!r.ok) { tm.style.color = '#b3261e'; tm.textContent = r.msg; return; }
      try { localStorage.setItem(KEY, v); } catch (e) {}
      tm.style.color = '#2e7d32'; tm.textContent = r.msg;
      setTimeout(function () { d.remove(); cb(); }, 700);
    };
    d.querySelector('#aqa-no').onclick = function () { d.remove(); if (!active) history.replaceState(null, '', location.pathname); };
  }

  function makeEditable(root) {
    var list = [];
    if (root.matches && root.matches(TEXT)) list.push(root);
    root.querySelectorAll('.aq-page ' + TEXT.split(',').join(',.aq-page ')).forEach(function (n) { list.push(n); });
    list.forEach(function (n) {
      if (n.closest('.aq-nav') || n.closest('[data-aqa]')) return;
      if (n.matches('li') && n.querySelector('.aq-sheets')) return;
      n.setAttribute('contenteditable', 'true');
    });
  }

  function topBlock(n) {
    while (n && n.parentElement && !n.parentElement.matches('.aq-sec, .aq-cv, #home')) n = n.parentElement;
    return n;
  }
  function insertAfterSel(node, fallbackParent) {
    var host = sel && (sel.closest('.aq-sec') || sel.closest('.aq-cv'));
    if (sel && sel.matches('.aq-sec, .aq-cv')) {
      var ab = sel.querySelector(':scope > .aqa-secadd');
      if (ab) sel.insertBefore(node, ab); else sel.appendChild(node);
    }
    else if (sel && host) { var t = topBlock(sel); t.parentNode.insertBefore(node, t.nextSibling); }
    else { fallbackParent().appendChild(node); }
    makeEditable(node);
    dirty = true; select(node);
    node.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  function slug() { return 's' + Date.now().toString(36); }

  var ADD = {
    text: function () {
      insertAfterSel(el('p', { class: 'aq-lead' }, 'اكتب النص هنا'), function () { return document.querySelector('#about'); });
      say('اتضاف نص جديد. اضغط عليه واكتب.');
    },
    image: function () { pickFor = 'image'; document.getElementById('aqa-file').click(); },
    button: async function () {
      var url = await ask('رابط الزر (مثلا https://... او mailto:... او tel:+20...)', 'https://', true);
      if (url === null) return;
      var a = el('a', { class: 'aq-btn aq-glass', href: url.trim() }, 'زر جديد');
      var wrap = sel && sel.matches('.aq-sec') ? sel.querySelector('.aq-btns') : null;
      if (wrap) { wrap.appendChild(a); makeEditable(a); dirty = true; select(a); }
      else if (sel && sel.closest('.aq-btns')) {
        var b = sel.closest('.aq-btns > *') || sel;
        b.parentNode.insertBefore(a, b.nextSibling); makeEditable(a); dirty = true; select(a);
      } else {
        var w = el('div', { class: 'aq-btns' }); w.appendChild(a);
        insertAfterSel(w, function () { return document.querySelector('#contact'); });
        select(a);
      }
      say('اتضاف زر. اضغط عليه واكتب الاسم، وزر 🔗 رابط يغيّر الرابط.');
    },
    section: async function () {
      var name = await ask('اسم القسم الجديد (هيظهر في القايمة فوق)', 'قسم جديد', true);
      if (!name) return;
      var id = slug();
      var sec = el('section', { id: id, class: 'aq-sec' }, '<p class="aq-label"></p><h2></h2><p class="aq-lead">اكتب نص القسم هنا</p>');
      sec.querySelector('.aq-label').textContent = name;
      sec.querySelector('h2').textContent = name;
      var cur = sel && sel.closest('.aq-sec');
      var after = cur && cur.id !== 'contact' ? cur : document.querySelector('#contact');
      if (cur && cur.id !== 'contact') after.parentNode.insertBefore(sec, after.nextSibling);
      else after.parentNode.insertBefore(sec, after);
      var nav = document.querySelector('#home .aq-nav');
      if (nav) {
        var link = el('a', { href: '#' + id }); link.textContent = name;
        var ref = nav.querySelector('a[href="#' + (cur && cur.id !== 'contact' ? cur.id : 'portfolio') + '"]');
        if (ref) nav.insertBefore(link, ref.nextSibling); else nav.appendChild(link);
        link.addEventListener('click', function (e) { e.preventDefault(); sec.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
      }
      makeEditable(sec); dirty = true; select(sec); ensureSecAdds();
      sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      say('اتضاف قسم جديد وله زر في القايمة فوق. اكتب العنوان والنص.');
    },
    project: function () {
      var g = document.querySelector('#projects .aq-grid');
      if (!g) { say('مفيش قسم مشاريع.'); return; }
      var n = String(g.children.length + 1); if (n.length < 2) n = '0' + n;
      var c = el('div', { class: 'aq-card' }, '<span class="aq-num">' + n + '</span><h3>اسم المشروع</h3><p>وصف المشروع</p><button type="button" class="aq-tg">Buildings</button><ul class="aq-bldgs"><li>اسم المبنى</li></ul>');
      c.classList.add('aq-proj');
      g.appendChild(c); makeEditable(c); dirty = true; select(c);
      c.scrollIntoView({ behavior: 'smooth', block: 'center' });
      say('اتضاف مشروع جديد. عدّل عليه.');
    },
    building: function () {
      var p = sel && sel.closest('.aq-proj');
      if (!p) { say('اختار مشروع الاول (اضغط عليه) وبعدين اضغط مبنى جديد.'); return; }
      var ul = p.querySelector('.aq-bldgs');
      if (!ul) { ul = el('ul', { class: 'aq-bldgs' }); p.appendChild(ul); }
      if (!p.querySelector('.aq-tg')) { var tb = el('button', { type: 'button', class: 'aq-tg' }, 'Buildings'); p.insertBefore(tb, ul); }
      var li = el('li', {}, 'اسم المبنى');
      if (sel && sel.matches('li') && sel.parentNode === ul) ul.insertBefore(li, sel.nextSibling); else ul.appendChild(li);
      makeEditable(li); dirty = true; select(li);
      say('اتضاف مبنى جديد. اكتب اسمه.');
    },
    skill: function () {
      var g = document.querySelector('#skills .aq-grid');
      if (!g) { say('مفيش قسم مهارات.'); return; }
      var c = el('div', { class: 'aq-card' }, '<h3>اسم المجموعة</h3><div class="aq-tags"><span>مهارة</span><span>مهارة</span></div>');
      g.appendChild(c); makeEditable(c); dirty = true; select(c);
      c.scrollIntoView({ behavior: 'smooth', block: 'center' });
      say('اتضافت مجموعة مهارات. لإضافة مهارة جوّاها: اضغط على مهارة ثم ➕ نسخ/اضافة.');
    },
    cvline: function () {
      var cv = document.querySelector('.aq-cv');
      var p = el('p', {}, 'سطر جديد');
      cv.insertBefore(p, cv.querySelector(':scope > .aqa-secadd')); makeEditable(p); dirty = true; select(p);
      p.scrollIntoView({ behavior: 'smooth', block: 'center' }); say('اتضاف سطر. اكتب عليه.');
    },
    cvhead: function () {
      var cv = document.querySelector('.aq-cv');
      var h = el('h2', {}, 'عنوان جديد');
      cv.insertBefore(h, cv.querySelector(':scope > .aqa-secadd')); makeEditable(h); dirty = true; select(h);
      h.scrollIntoView({ behavior: 'smooth', block: 'center' }); say('اتضاف عنوان. اكتب عليه.');
    },
    job: function () {
      var l = document.querySelector('#experience .aq-list');
      if (!l) { say('مفيش قسم خبرة.'); return; }
      var c = el('article', { class: 'aq-card' }, '<div class="aq-card-top"><h3>المسمى الوظيفي</h3><span>من - الى</span></div><p class="aq-org">الشركة، البلد</p><ul><li>وصف المهمة</li></ul>');
      l.appendChild(c); makeEditable(c); dirty = true; select(c);
      c.scrollIntoView({ behavior: 'smooth', block: 'center' });
      say('اتضافت خبرة جديدة. عدّل عليها.');
    }
  };
  var pickFor = 'replace';

  var SECADD = { about: ['text', 'نص'], experience: ['job', 'خبرة'], skills: ['skill', 'مجموعة مهارات'],
    projects: ['project', 'مشروع'], portfolio: ['image', 'صورة'], contact: ['button', 'زر / رابط'] };
  function ensureSecAdds() {
    document.querySelectorAll('.aqa-secadd').forEach(function (b) { if (!b.__ok) b.remove(); });
    document.querySelectorAll('#home .aq-sec').forEach(function (sec) {
      var k = SECADD[sec.id] || ['text', 'نص'];
      mk(sec, k[0], 'إضافة ' + k[1]);
    });
    var cv = document.querySelector('.aq-cv');
    if (cv) { mk(cv, 'cvline', 'إضافة سطر نص'); mk(cv, 'cvhead', 'إضافة عنوان'); }
  }
  function mk(host, action, label) {
    var b = el('button', { 'data-aqa': '1', class: 'aqa-secadd', type: 'button' });
    b.textContent = '➕ ' + label;
    b.style.cssText = 'display:block;margin:18px auto 4px;padding:12px 18px;border:0;border-radius:12px;background:#e0572b;color:#fff;font:bold 15px Arial,sans-serif;direction:rtl;cursor:pointer';
    b.__ok = true;
    b.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      select(host.matches('.aq-cv') ? null : host);
      if (host.matches('.aq-cv')) sel = host;
      ADD[action]();
    });
    host.appendChild(b);
  }

  function addMenu() {
    var d = el('div', { id: 'aqa-dlg', 'data-aqa': '1' });
    d.innerHTML = '<div><b>➕ تضيف ايه؟</b><p style="font-size:13px;margin:4px 0">لو اخترت عنصر قبلها، الاضافة بتبقى بعده.</p>' +
      '<button data-a="text" style="width:46%">📝 نص</button><button data-a="image" style="width:46%">🖼 صورة من الموبايل</button>' +
      '<button data-a="button" style="width:46%">🔘 زر / رابط</button><button data-a="section" style="width:46%">📑 قسم جديد</button>' +
      '<button data-a="project" style="width:46%">🏗 مشروع جديد</button><button data-a="building" style="width:46%">🏢 مبنى جديد (جوه مشروع)</button><button data-a="job" style="width:46%">💼 خبرة جديدة</button>' +
      '<br><button data-a="x" style="background:#777">إلغاء</button></div>';
    document.body.appendChild(d);
    d.addEventListener('click', function (e) {
      var a = e.target.getAttribute && e.target.getAttribute('data-a');
      if (!a) return;
      d.remove();
      if (a !== 'x') ADD[a]();
    });
  }

  function select(n) {
    if (sel) sel.classList.remove('aq-sel');
    sel = n;
    if (sel) sel.classList.add('aq-sel');
    refresh();
  }
  function hasImg(n) { return n && (n.matches('img') || n.querySelector('img')); }
  function refresh() {
    var ids = ['aqa-up', 'aqa-dn', 'aqa-dup', 'aqa-del', 'aqa-par', 'aqa-img', 'aqa-move', 'aqa-lnk'];
    ids.forEach(function (i) { document.getElementById(i).disabled = !sel; });
    if (sel) {
      document.getElementById('aqa-img').disabled = !hasImg(sel);
      document.getElementById('aqa-move').disabled = !sel.closest('.aq-sheets');
      document.getElementById('aqa-lnk').disabled = !(sel.matches('a') || sel.querySelector('a'));
    }
    document.getElementById('aqa-sel').textContent = (sel ? 'محدد: ' + (sel.tagName.toLowerCase()) : 'اضغط على اي عنصر لتحديده') + '  |  نسخة ' + VER;
  }

  function pickNode(target) {
    var n = target.closest ? target.closest(ITEMS) : null;
    return n && !n.closest('[data-aqa]') ? n : null;
  }

  function enter() {
    if (active) return;
    active = true;
    css();
    document.body.classList.add('aq-editing');
    makeEditable(document);
    ensureSecAdds();
    bar = el('div', { id: 'aqa-bar', 'data-aqa': '1' });
    bar.innerHTML =
      '<div id="aqa-msg"></div><div id="aqa-sel" style="margin:2px 4px;font-size:13px"></div>' +
      '<button id="aqa-add" style="background:#e0572b;font-weight:bold;font-size:16px;width:96%">➕ إضافة (نص، صورة، زر، قسم، مشروع)</button><br>' +
      '<button id="aqa-par" class="x">⤴ العنصر الاكبر</button><button id="aqa-up" class="x">⬆</button><button id="aqa-dn" class="x">⬇</button>' +
      '<button id="aqa-dup">➕ نسخ/اضافة</button><button id="aqa-del" class="d">🗑 حذف</button>' +
      '<button id="aqa-img">🖼 صورة</button><button id="aqa-move">↔ نقل لمبنى</button><button id="aqa-lnk">🔗 رابط</button><button id="aqa-pdf" class="x">📄 ملف الـ CV</button><br>' +
      '<button id="aqa-save" class="g">💾 حفظ ونشر</button><button id="aqa-cv" class="x">CV / الرئيسية</button>' +
      '<button id="aqa-undo" class="x">↩ تراجع</button><button id="aqa-key" class="x">المفتاح</button><button id="aqa-exit" class="x">خروج</button>' +
      '<input id="aqa-file" type="file" accept="image/*" style="display:none"><input id="aqa-pdf-file" type="file" accept="application/pdf,.pdf" style="display:none">';
    document.body.appendChild(bar);
    msg = document.getElementById('aqa-msg');
    refresh();
    say('وضع التعديل شغال (نسخة ' + VER + '). اكتب على النص، او اضغط ➕ اخر كل قسم.');

    document.addEventListener('click', function (e) {
      if (!active || e.target.closest('[data-aqa]')) return;
      var a = e.target.closest('a');
      if (a && e.target.closest('.aq-page')) e.preventDefault();
      if (e.target.closest('.aq-nav')) return;
      var n = pickNode(e.target);
      if (n) select(n);
    }, true);
    document.addEventListener('input', function (e) { if (active && !e.target.closest('[data-aqa]')) dirty = true; }, true);
    window.addEventListener('beforeunload', function (e) { if (active && dirty) { e.preventDefault(); e.returnValue = ''; } });

    document.getElementById('aqa-add').onclick = addMenu;
    document.getElementById('aqa-par').onclick = function () {
      if (!sel) return;
      var p = sel.parentElement && sel.parentElement.closest(ITEMS);
      if (p) select(p);
    };
    document.getElementById('aqa-up').onclick = function () {
      var p = sel && sel.previousElementSibling;
      if (p) { sel.parentNode.insertBefore(sel, p); dirty = true; }
    };
    document.getElementById('aqa-dn').onclick = function () {
      var n = sel && sel.nextElementSibling;
      if (n) { sel.parentNode.insertBefore(n, sel); dirty = true; }
    };
    document.getElementById('aqa-dup').onclick = function () {
      if (!sel) return;
      var c = sel.cloneNode(true);
      c.classList.remove('aq-sel');
      c.querySelectorAll('.aqa-secadd').forEach(function (b) { b.remove(); });
      if (c.id) c.removeAttribute('id');
      sel.parentNode.insertBefore(c, sel.nextSibling);
      dirty = true; select(c); ensureSecAdds();
      say('اتعمل نسخة. عدّل عليها.');
    };
    document.getElementById('aqa-del').onclick = async function () {
      if (!sel) return;
      if (!(await ask('تحذف العنصر ده؟'))) return;
      var n = sel; select(null); n.remove(); dirty = true;
    };
    document.getElementById('aqa-lnk').onclick = async function () {
      var a = sel.matches('a') ? sel : sel.querySelector('a');
      var v = await ask('الرابط (مثلا https://... او mailto:... او tel:+20...)', a.getAttribute('href') || '', true);
      if (v !== null) { a.setAttribute('href', v.trim()); dirty = true; }
    };
    document.getElementById('aqa-img').onclick = function () { pickFor = 'replace'; document.getElementById('aqa-file').click(); };
    document.getElementById('aqa-move').onclick = async function () {
      var fig = sel && (sel.matches('figure') ? sel : sel.closest('figure'));
      if (!fig) { say('اختار صورة الاول (اضغط عليها) وبعدين اضغط نقل.'); return; }
      var target = await askBuilding('تنقل الصورة لمبنى إيه؟');
      if (!target) return;
      var sh = bldShell(target);
      sh.appendChild(fig); makeEditable(fig); select(fig); dirty = true;
      say('الصورة اتنقلت لـ ' + bldName(target) + '. اضغط حفظ ونشر.');
    };
    document.getElementById('aqa-file').onchange = function (e) { var f = e.target.files[0]; e.target.value = ''; if (f) loadImage(f); };
    document.getElementById('aqa-pdf').onclick = function () { document.getElementById('aqa-pdf-file').click(); };
    document.getElementById('aqa-pdf-file').onchange = function (e) { var f = e.target.files[0]; e.target.value = ''; if (f) putPdf(f); };
    document.getElementById('aqa-cv').onclick = function () { location.hash = location.hash === '#cv' ? '#admin' : '#cv'; select(null); };
    document.getElementById('aqa-key').onclick = function () { tokenDialog(function () { say('المفتاح اتحفظ.'); }); };
    document.getElementById('aqa-exit').onclick = async function () {
      if (dirty && !(await ask('في تعديلات مش محفوظة. تخرج من غير حفظ؟'))) return;
      dirty = false; location.href = location.pathname;
    };
    document.getElementById('aqa-save').onclick = save;
    document.getElementById('aqa-undo').onclick = undo;
  }

  async function loadImage(f) {
    var img = null;
    if (pickFor === 'image') {
      pickFor = 'replace';
      var fig = el('figure', {}, '<img alt=""><figcaption><b>عنوان الصورة</b><span>وصف الصورة</span></figcaption>');
      img = fig.querySelector('img');
      var sh = sel && sel.matches('.aq-sec') ? sel.querySelector('.aq-sheets') : null;
      var bl = sel && !sel.closest('.aq-sheets') ? sel.closest('.aq-bldgs li') : null;
      var inSheets = !!(sel && sel.closest('.aq-sheets'));
      if (!bl && !sh && !inSheets) {
        bl = await askBuilding();
        if (!bl) { say('اتلغت. الصورة مااتضافتش.'); return; }
      }
      if (bl) sh = bldShell(bl);
      if (sh) { sh.appendChild(fig); makeEditable(fig); select(fig); }
      else if (inSheets) {
        var f0 = sel.closest('figure') || sel;
        f0.parentNode.insertBefore(fig, f0.nextSibling); makeEditable(fig); select(fig);
      } else {
        say('اعمل مبنى جوه مشروع الأول، وبعدين ضيف الصورة جواه.'); return;
      }
    } else {
      if (!sel) return;
      img = sel.matches('img') ? sel : sel.querySelector('img');
    }
    if (!img) return;
    var r = new FileReader();
    r.onload = function () {
      var im = new Image();
      im.onload = function () {
        var max = 1600, w = im.width, h = im.height, k = Math.min(1, max / Math.max(w, h));
        var c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        var url = c.toDataURL('image/jpeg', 0.8);
        var path = 'images/up-' + Date.now() + '.jpg';
        pending[path] = url.split(',')[1];
        img.setAttribute('data-aq-pending', path);
        img.src = url; dirty = true;
        img.alt = img.alt || 'صورة'; say('الصورة اتضافت/اتغيرت. اضغط حفظ ونشر.');
      };
      im.onerror = function () { say('مقدرتش اقرا الصورة دي.'); };
      im.src = r.result;
    };
    r.readAsDataURL(f);
  }

  function b64(str) {
    var bytes = new TextEncoder().encode(str), s = '';
    for (var i = 0; i < bytes.length; i += 8192) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
    return btoa(s);
  }
  function api(path, opt) {
    opt = opt || {};
    opt.headers = Object.assign({ Authorization: 'Bearer ' + tok(), Accept: 'application/vnd.github+json' }, opt.headers || {});
    return fetch('https://api.github.com/repos/' + REPO + '/contents/' + path, opt);
  }

  function hint(status, m) {
    m = m || '';
    if (status === 401) return 'المفتاح غلط او منتهي. اضغط "المفتاح" والصق واحد جديد.';
    if (status === 403 || status === 404) return 'المفتاح مش واخد صلاحية على الموقع. لازم: Repository access = الموقع abdulrahman-qassim.github.io، وPermissions > Contents = Read and write.';
    if (status === 413) return 'الملف كبير. جرّب صورة اصغر.';
    if (status === 422) return 'GitHub رفض الطلب (' + m + ').';
    if (status === 409) return 'تعارض في الحفظ. حدّث الصفحة وحاول تاني.';
    if (status >= 500) return 'مشكلة مؤقتة من GitHub. حاول بعد شوية.';
    return '';
  }
  async function ghError(r, what) {
    var m = '';
    try { m = (await r.json()).message || ''; } catch (e) {}
    return new Error(what + ' (' + r.status + (m ? ': ' + m : '') + '). ' + hint(r.status, m));
  }
  async function putWithRetry(path, body, what) {
    var last;
    for (var i = 0; i < 3; i++) {
      var r;
      try { r = await api(path, { method: 'PUT', body: JSON.stringify(body) }); }
      catch (e) { last = new Error(what + ': مفيش اتصال بالنت او GitHub مش بيرد. (' + (e.message || e) + ')'); await new Promise(function (x) { setTimeout(x, 1500 * (i + 1)); }); continue; }
      if (r.ok) return r;
      if (r.status === 409 || r.status >= 500) { last = await ghError(r, what); await new Promise(function (x) { setTimeout(x, 1500 * (i + 1)); }); continue; }
      throw await ghError(r, what);
    }
    throw last;
  }
  async function checkAccess() {
    var r = await verifyToken(tok());
    if (!r.ok) throw new Error(r.msg);
  }

  function buildHtml(paths) {
    var c = document.documentElement.cloneNode(true);
    c.querySelectorAll('[data-aqa]').forEach(function (n) { n.remove(); });
    c.querySelectorAll('[contenteditable]').forEach(function (n) { n.removeAttribute('contenteditable'); });
    c.querySelectorAll('.aq-sel').forEach(function (n) { n.classList.remove('aq-sel'); });
    c.querySelectorAll('.aq-proj').forEach(function (n) { n.classList.remove('aq-open'); n.classList.remove('aq-has'); });
    c.querySelectorAll('script[src^="js/admin.js?t="]').forEach(function (n) { if (!n.previousElementSibling || true) n.remove(); });
    c.querySelectorAll('[class=""]').forEach(function (n) { n.removeAttribute('class'); });
    c.querySelector('body').classList.remove('aq-editing');
    if (!c.querySelector('body').getAttribute('class')) c.querySelector('body').removeAttribute('class');
    c.querySelectorAll('img[data-aq-pending]').forEach(function (i) {
      var p = i.getAttribute('data-aq-pending'); i.setAttribute('src', p); i.removeAttribute('data-aq-pending'); paths.push(p);
    });
    c.querySelectorAll('img[data-aq-done]').forEach(function (i) {
      i.setAttribute('src', i.getAttribute('data-aq-done')); i.removeAttribute('data-aq-done');
    });
    var home = c.querySelector('#home'), cv = c.querySelector('#cv');
    if (home) home.classList.remove('aq-hidden');
    if (cv) cv.classList.add('aq-hidden');
    c.querySelectorAll('.aq-nav a[href^="#"]').forEach(function (a) {
      var id = a.getAttribute('href').slice(1);
      if (id && id !== 'cv' && !c.querySelector('#' + id)) a.remove();
    });
    return '<!doctype html>\n' + c.outerHTML + '\n';
  }

  async function save() {
    if (!tok()) { tokenDialog(save); return; }
    var btn = document.getElementById('aqa-save'); btn.disabled = true;
    try {
      say('بحفظ...');
      await checkAccess();
      var paths = [], html = buildHtml(paths);
      for (var i = 0; i < paths.length; i++) {
        var p = paths[i];
        say('برفع الصورة ' + (i + 1) + ' من ' + paths.length + '...');
        await putWithRetry(p, { message: 'Add image from admin', content: pending[p], branch: BRANCH }, 'رفع الصورة فشل');
        delete pending[p];
        var im = document.querySelector('img[data-aq-pending="' + p + '"]');
        if (im) { im.removeAttribute('data-aq-pending'); im.setAttribute('data-aq-done', p); }
      }
      say('بحفظ الصفحة...');
      var g = await api('index.html?ref=' + BRANCH);
      if (!g.ok) throw await ghError(g, 'مقدرتش اقرا الصفحة');
      var sha = (await g.json()).sha;
      await putWithRetry('index.html', { message: 'Edit site from admin panel', content: b64(html), sha: sha, branch: BRANCH }, 'الحفظ فشل');
      dirty = false;
      say('اتحفظ ✅ الموقع هيتحدث خلال حوالي دقيقة (حدّث الصفحة بعدها).');
    } catch (e) {
      say('❌ ' + (e.message || e));
    }
    btn.disabled = false;
  }

  async function undo() {
    if (!tok()) { tokenDialog(undo); return; }
    var btn = document.getElementById('aqa-undo'); btn.disabled = true;
    try {
      say('بدور على اخر نسخة...');
      await checkAccess();
      var r = await fetch('https://api.github.com/repos/' + REPO + '/commits?path=index.html&sha=' + BRANCH + '&per_page=3', { headers: { Authorization: 'Bearer ' + tok(), Accept: 'application/vnd.github+json' } });
      if (!r.ok) throw await ghError(r, 'مقدرتش اجيب التاريخ');
      var cs = await r.json();
      if (cs.length < 2) throw new Error('مفيش نسخة قبل دي للتراجع.');
      if (!/Edit site from admin panel/.test(cs[0].commit.message)) throw new Error('اخر نسخة منشورة مش من لوحة التعديل، فمفيش تعديل ليك للتراجع عنه.');
      var when = new Date(cs[1].commit.author.date).toLocaleString('ar-EG');
      if (!(await ask('هترجع الموقع للنسخة اللي قبل اخر حفظ (' + when + '). الصور المرفوعة هتفضل في الملفات. تكمل؟'))) { say('اتلغى.'); btn.disabled = false; return; }
      var old = await api('index.html?ref=' + cs[1].sha);
      if (!old.ok) throw await ghError(old, 'مقدرتش اقرا النسخة القديمة');
      var oj = await old.json();
      var raw = (oj.content || '').replace(/\s/g, '');
      var txt = decodeURIComponent(escape(atob(raw)));
      if (txt.indexOf('admin.js') < 0) throw new Error('النسخة القديمة من غير لوحة التعديل، فمش هرجع ليها عشان متفقدش التعديل.');
      var cur = await api('index.html?ref=' + BRANCH);
      if (!cur.ok) throw await ghError(cur, 'مقدرتش اقرا الصفحة');
      var sha = (await cur.json()).sha;
      await putWithRetry('index.html', { message: 'Edit site from admin panel (undo)', content: raw, sha: sha, branch: BRANCH }, 'التراجع فشل');
      dirty = false;
      say('اتعمل تراجع ✅ الموقع هيتحدث خلال دقيقة تقريبا. هعمل تحديث للصفحة...');
      setTimeout(function () { location.href = location.pathname + '?v=' + Date.now() + '#admin'; }, 2500);
    } catch (e) {
      say('❌ ' + (e.message || e));
    }
    btn.disabled = false;
  }

  function pdfB64(f) {
    return new Promise(function (res, rej) {
      var r = new FileReader();
      r.onload = function () { res(String(r.result).split(',')[1] || ''); };
      r.onerror = function () { rej(new Error('مقدرتش اقرا الملف.')); };
      r.readAsDataURL(f);
    });
  }
  async function putPdf(f) {
    if (!tok()) { tokenDialog(function () { say('المفتاح اتحفظ. اضغط زرار الـ CV تاني.'); }); return; }
    if (!/\.pdf$/i.test(f.name) && !(f.type || '').match(/pdf/)) { say('اختار ملف PDF.'); return; }
    if (f.size > 12 * 1024 * 1024) { say('الملف كبير. اقصى حجم ١٢ ميجا.'); return; }
    var path = 'files/Abdulrahman-Qassim-CV.pdf';
    say('برفع ملف الـ CV...');
    try {
      var sha = null;
      var g = await api(path + '?ref=' + BRANCH);
      if (g.ok) { try { sha = (await g.json()).sha; } catch (e) {} }
      var body = { message: 'Update CV PDF from admin panel', content: await pdfB64(f), branch: BRANCH };
      if (sha) body.sha = sha;
      await putWithRetry(path, body, 'رفع الـ CV فشل');
      say('ملف الـ CV اترفع ✅ الموقع هيتحدث خلال دقيقة. لو الزرار لسه بيحمّل القديم، حدّث الصفحة بعد شوية.');
    } catch (e) { say('❌ ' + (e.message || e)); }
  }

  function start() {
    if (location.hash !== '#admin' && !(active)) return;
    if (!tok()) { tokenDialog(enter); } else enter();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  window.addEventListener('hashchange', function () { if (location.hash === '#admin') start(); });
  window.__aqBuild = buildHtml; // for tests
})();
