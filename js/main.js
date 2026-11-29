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
  window.addEventListener('hashchange', route);
  route();
})();
