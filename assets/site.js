/* Here's What I See — site behaviour (no third-party dependencies) */
(function () {
  document.documentElement.classList.remove('no-js');

  // Analytics hook: pushes events to window.dataLayer. Add GA4/GTM or Plausible in the <head> partial when approved.
  window.dataLayer = window.dataLayer || [];
  function track(event, data) {
    try { window.dataLayer.push(Object.assign({ event: event }, data || {})); } catch (e) {}
    try { if (window.plausible) window.plausible(event, { props: data || {} }); } catch (e) {}
  }
  window.hwisTrack = track;

  // Mobile nav
  var btn = document.querySelector('.menu-btn'), nav = document.querySelector('.nav');
  if (btn && nav) btn.addEventListener('click', function () {
    var open = nav.classList.toggle('open');
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  // Reveal on scroll
  var els = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    els.forEach(function (el) { io.observe(el); });
  } else { els.forEach(function (el) { el.classList.add('in'); }); }

  // Campaign tracking: remember first-touch UTM + landing page, write into every form's hidden fields
  var KEY = 'hwis_attr';
  var attr = {};
  try { attr = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { attr = {}; }
  var q = new URLSearchParams(location.search);
  var fresh = {};
  ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].forEach(function (k) { if (q.get(k)) fresh[k] = q.get(k); });
  if (!attr.landing_page) attr.landing_page = location.pathname;
  if (!attr.referrer && document.referrer && document.referrer.indexOf(location.host) === -1) attr.referrer = document.referrer;
  if (Object.keys(fresh).length && !attr.utm_campaign) Object.assign(attr, fresh);
  var aud = document.body.getAttribute('data-audience');
  if (aud && !attr.audience_page) attr.audience_page = aud;
  try { localStorage.setItem(KEY, JSON.stringify(attr)); } catch (e) {}
  document.querySelectorAll('form[data-netlify]').forEach(function (f) {
    Object.keys(attr).forEach(function (k) {
      var inp = f.querySelector('input[name="' + k + '"]');
      if (inp && !inp.value) inp.value = attr[k];
    });
    f.addEventListener('submit', function () { track('form_submit', { form: f.getAttribute('name'), campaign: attr.utm_campaign || '', audience: attr.audience_page || '' }); });
  });

  // Track CTA clicks
  document.querySelectorAll('[data-cta]').forEach(function (a) {
    a.addEventListener('click', function () { track('cta_click', { cta: a.getAttribute('data-cta'), page: location.pathname }); });
  });

  // Preselect engagement type from ?offer=
  var offer = q.get('offer');
  if (offer) { var sel = document.querySelector('select[name="engagement_type"]'); if (sel) { Array.prototype.forEach.call(sel.options, function (o) { if (o.value === offer) sel.value = offer; }); } }

  // Multi-step intake
  var form = document.querySelector('form.stepped');
  if (form) {
    var steps = form.querySelectorAll('.fstep'), bars = form.querySelectorAll('.steps-nav span'), i = 0;
    function show(n) {
      steps.forEach(function (s, k) { s.hidden = k !== n; });
      bars.forEach(function (b, k) { b.classList.toggle('on', k <= n); });
      i = n;
      var h = steps[n].querySelector('h3'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
      form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    function valid(n) {
      var ok = true;
      steps[n].querySelectorAll('input,select,textarea').forEach(function (el) { if (!el.checkValidity()) { if (ok) el.reportValidity(); ok = false; } });
      return ok;
    }
    form.querySelectorAll('[data-next]').forEach(function (b) { b.addEventListener('click', function () { if (valid(i)) { show(i + 1); track('intake_step', { step: i + 1 }); } }); });
    form.querySelectorAll('[data-prev]').forEach(function (b) { b.addEventListener('click', function () { show(i - 1); }); });
    steps.forEach(function (s, k) { s.hidden = k !== 0; });
    bars.forEach(function (b, k) { b.classList.toggle('on', k === 0); });
  }

  // Interactive Leverage Map demo
  var demo = document.getElementById('demo');
  if (demo) {
    var data = JSON.parse(document.getElementById('demo-data').textContent);
    var panel = demo.querySelector('.demo-panel'), cur = 0;
    var dots = demo.querySelector('.demo-dots');
    data.forEach(function (_, k) {
      var d = document.createElement('button'); d.type = 'button'; d.setAttribute('aria-label', 'Go to step ' + (k + 1));
      d.addEventListener('click', function () { render(k); }); dots.appendChild(d);
    });
    function render(n) {
      cur = n; var s = data[n];
      panel.querySelector('.stepno').textContent = 'STEP ' + (n + 1) + ' OF ' + data.length + ' · ' + s.kicker.toUpperCase();
      panel.querySelector('h3').textContent = s.title;
      panel.querySelector('.body').innerHTML = s.body;
      demo.querySelectorAll('.node').forEach(function (g) {
        var id = g.getAttribute('data-id');
        g.classList.toggle('dim', s.show.indexOf(id) === -1);
        g.classList.toggle('hot', s.hot.indexOf(id) !== -1);
        g.classList.toggle('gold', (s.gold || []).indexOf(id) !== -1);
      });
      demo.querySelectorAll('.edge').forEach(function (e) {
        var id = e.getAttribute('data-id');
        e.classList.toggle('on', (s.edges || []).indexOf(id) !== -1);
        e.classList.toggle('dim', s.showEdges.indexOf(id) === -1);
      });
      dots.querySelectorAll('button').forEach(function (d, k) { d.classList.toggle('on', k === n); });
      demo.querySelector('[data-d=prev]').disabled = n === 0;
      var nx = demo.querySelector('[data-d=next]');
      nx.disabled = n === data.length - 1;
      track('demo_step', { step: n + 1 });
    }
    demo.querySelector('[data-d=prev]').addEventListener('click', function () { if (cur > 0) render(cur - 1); });
    demo.querySelector('[data-d=next]').addEventListener('click', function () { if (cur < data.length - 1) render(cur + 1); });
    demo.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' && cur < data.length - 1) render(cur + 1);
      if (e.key === 'ArrowLeft' && cur > 0) render(cur - 1);
    });
    render(0);
  }
})();
/* lens + progress + draw */
(function(){
  var bar=document.querySelector('.progress');
  if(bar){var f=function(){var h=document.documentElement;var m=h.scrollHeight-h.clientHeight;bar.style.transform='scaleX('+(m>0?h.scrollTop/m:0)+')'};addEventListener('scroll',f,{passive:true});f();}
  var hero=document.getElementById('lens-hero');
  if(!hero||matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var layer=hero.querySelector('.lens-layer'),ring=hero.querySelector('.lens-ring'),hint=hero.querySelector('.lens-hint');
  var R=Math.max(110,Math.min(190,innerWidth*0.14)),x=0,y=0,tx=0,ty=0,active=false,idle=true,t0=performance.now(),raf;
  function place(){var rr=active?(idle?R*.7:R):0;layer.style.clipPath='circle('+rr+'px at '+x+'px '+y+'px)';ring.style.left=x+'px';ring.style.top=y+'px';ring.style.width=ring.style.height=(rr*2)+'px';ring.style.opacity=active?1:0}
  function loop(now){
    if(idle){var r=hero.getBoundingClientRect(),k=(now-t0)/1000;tx=r.width*(.5+.32*Math.sin(k*.45));ty=r.height*(.52+.26*Math.sin(k*.7+1));}
    x+=(tx-x)*.12;y+=(ty-y)*.12;place();raf=requestAnimationFrame(loop)}
  function at(e){var r=hero.getBoundingClientRect(),p=e.touches?e.touches[0]:e;tx=p.clientX-r.left;ty=p.clientY-r.top;idle=false;active=true;layer.classList.add('on');if(hint)hint.style.opacity=0}
  hero.addEventListener('mousemove',at);
  hero.addEventListener('touchmove',at,{passive:true});
  hero.addEventListener('touchstart',at,{passive:true});
  hero.addEventListener('mouseleave',function(){idle=true;t0=performance.now()});
  // idle drift: start after a beat so the headline reads first
  var r0=hero.getBoundingClientRect();x=tx=r0.width*.5;y=ty=r0.height*.52;
  setTimeout(function(){active=true;layer.classList.add('on');},1400);
  var io=new IntersectionObserver(function(en){en.forEach(function(e){if(e.isIntersecting){if(!raf)raf=requestAnimationFrame(loop)}else{cancelAnimationFrame(raf);raf=0}})});io.observe(hero);
})();
