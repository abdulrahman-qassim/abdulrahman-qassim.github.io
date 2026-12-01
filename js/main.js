(function () {
  var home = document.getElementById('home');
  var cv = document.getElementById('cv');
  function route() {
    var showCv = location.hash === '#cv';
    home.classList.toggle('aq-hidden', showCv);
    cv.classList.toggle('aq-hidden', !showCv);
    if (showCv) window.scrollTo(0, 0);
  }
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href').slice(1);
      if (id === 'cv') return;
      e.preventDefault();
      if (id === '') { history.pushState(null, '', location.pathname); route(); window.scrollTo(0, 0); return; }
      var el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  document.querySelectorAll('.aq-proj').forEach(function (p) {
    if (p.querySelector('.aq-bldgs li')) p.classList.add('aq-has');
    function tg() { if (!document.body.classList.contains('aq-editing') && p.classList.contains('aq-has')) p.classList.toggle('aq-open'); }
    var b = p.querySelector('.aq-tg'), t = p.querySelector('h3');
    if (b) b.addEventListener('click', tg);
    if (t) t.addEventListener('click', tg);
  });
  window.addEventListener('hashchange', route);
  route();
})();
