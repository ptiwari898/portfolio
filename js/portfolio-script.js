/* Star network — runs immediately (script is at end of body) */
(function initStarNetwork() {
  var canvas = document.getElementById('stars-canvas');
  if (!canvas) return;

  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var mouse = { x: 0, y: 0, active: false };
  var particles = [];
  var w = 0;
  var h = 0;
  var dpr = 1;

  var LINK_DIST = 140;
  var MOUSE_RADIUS = 220;   // updated from settings below
  var MOUSE_GROW = 1;       // multiplier for near-cursor star growth
  var MOUSE_REPEL = 1;      // multiplier for cursor push strength
  var DOT_RGB = '255, 236, 179';
  var LINE_RGB = '255, 214, 80';

  function refreshStarColors() {
    if (document.body.classList.contains('light-mode')) {
      DOT_RGB = '185, 149, 19';   // darker dots for light background
      LINE_RGB = '138, 112, 15';
    } else {
      DOT_RGB = '255, 236, 179';  // pale dots for dark background
      LINE_RGB = '255, 214, 80';
    }
  }
  refreshStarColors();
  window.addEventListener('themechange', refreshStarColors);

  function refreshMouseSettings() {
    if (!window.PortfolioSettings) return;
    var s = window.PortfolioSettings.load();
    MOUSE_RADIUS = Math.max(0, Number(s.mouseRadius) || 0);
    MOUSE_GROW = Math.max(0, Number(s.mouseGrow));
    MOUSE_REPEL = Math.max(0, Number(s.mouseRepel));
  }
  refreshMouseSettings();
  window.addEventListener('settingschange', refreshMouseSettings);

  function particleCount() {
    return Math.min(160, Math.max(70, Math.floor((w * h) / 9000)));
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function makeParticles() {
    particles = [];
    var n = particleCount();
    for (var i = 0; i < n; i++) {
      particles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * (reducedMotion ? 0 : 0.45),
        vy: (Math.random() - 0.5) * (reducedMotion ? 0 : 0.45),
        r: Math.random() * 1.8 + 1.6
      });
    }
  }

  function dist(ax, ay, bx, by) {
    var dx = ax - bx;
    var dy = ay - by;
    return Math.sqrt(dx * dx + dy * dy);
  }

  function drawLine(x1, y1, x2, y2, alpha, width) {
    ctx.strokeStyle = 'rgba(' + LINE_RGB + ',' + alpha + ')';
    ctx.lineWidth = width || 1.2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  function drawDot(x, y, r, glow) {
    if (glow) {
      ctx.shadowColor = 'rgba(' + LINE_RGB + ',1)';
      ctx.shadowBlur = 14;
    }
    ctx.fillStyle = 'rgba(' + DOT_RGB + ',1)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  function setMouse(clientX, clientY) {
    mouse.x = clientX;
    mouse.y = clientY;
    mouse.active = true;
  }

  function onPointerMove(e) {
    setMouse(e.clientX, e.clientY);
  }

  function tick() {
    ctx.clearRect(0, 0, w, h);

    if (!reducedMotion) {
      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];

        if (mouse.active) {
          var dm = dist(p.x, p.y, mouse.x, mouse.y);
          if (dm < MOUSE_RADIUS && dm > 1) {
            p.x += (p.x - mouse.x) / dm * 0.35 * MOUSE_REPEL;
            p.y += (p.y - mouse.y) / dm * 0.35 * MOUSE_REPEL;
          }
        }

        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;
      }
    }

    /* Lines between stars */
    for (var a = 0; a < particles.length; a++) {
      for (var b = a + 1; b < particles.length; b++) {
        var pa = particles[a];
        var pb = particles[b];
        var d = dist(pa.x, pa.y, pb.x, pb.y);
        if (d > LINK_DIST) continue;

        var alpha = (1 - d / LINK_DIST) * 0.25;
        var width = 1;

        if (mouse.active) {
          var dmA = dist(pa.x, pa.y, mouse.x, mouse.y);
          var dmB = dist(pb.x, pb.y, mouse.x, mouse.y);
          if (dmA < MOUSE_RADIUS && dmB < MOUSE_RADIUS) {
            alpha = (1 - d / LINK_DIST) * 0.95;
            width = 2;
          } else if (dmA < MOUSE_RADIUS || dmB < MOUSE_RADIUS) {
            alpha = Math.max(alpha, (1 - d / LINK_DIST) * 0.7);
            width = 1.6;
          }
        }

        drawLine(pa.x, pa.y, pb.x, pb.y, alpha, width);
      }
    }

    /* Lines from stars to mouse cursor */
    if (mouse.active) {
      for (var j = 0; j < particles.length; j++) {
        var star = particles[j];
        var dm = dist(star.x, star.y, mouse.x, mouse.y);
        if (dm > MOUSE_RADIUS) continue;
        drawLine(star.x, star.y, mouse.x, mouse.y, (1 - dm / MOUSE_RADIUS) * 1, 2);
      }
      drawDot(mouse.x, mouse.y, 5, true);
    }

    /* Star dots on top */
    for (var k = 0; k < particles.length; k++) {
      var dot = particles[k];
      var near = mouse.active && dist(dot.x, dot.y, mouse.x, mouse.y) < MOUSE_RADIUS;
      drawDot(dot.x, dot.y, near ? dot.r + 1.2 * MOUSE_GROW : dot.r, near);
    }

    requestAnimationFrame(tick);
  }

  window.addEventListener('mousemove', onPointerMove, true);
  window.addEventListener('pointermove', onPointerMove, true);
  window.addEventListener('pointerdown', onPointerMove, true);
  document.addEventListener('touchmove', function (e) {
    if (!e.touches.length) return;
    setMouse(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });

  window.addEventListener('resize', function () {
    resize();
    makeParticles();
  });

  resize();
  makeParticles();
  tick();
}());

window.addEventListener('DOMContentLoaded', function () {

  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ============================================================
     THEME TOGGLE (dark / light)
  ============================================================ */
  var themeToggle = document.getElementById('themeToggle');

  function applyTheme(theme) {
    document.body.classList.toggle('light-mode', theme === 'light');
    if (themeToggle) {
      themeToggle.setAttribute('aria-pressed', theme === 'light' ? 'true' : 'false');
    }
    window.dispatchEvent(new Event('themechange'));
  }

  var savedTheme = null;
  try { savedTheme = localStorage.getItem('theme'); } catch (err) {}
  if (savedTheme) applyTheme(savedTheme);

  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      var next = document.body.classList.contains('light-mode') ? 'dark' : 'light';
      applyTheme(next);
      try { localStorage.setItem('theme', next); } catch (err) {}
    });
  }

  /* ============================================================
     TYPING EFFECT (hero)
  ============================================================ */
  var typingEl = document.getElementById('typingText');
  if (typingEl) {
    var roles = [
      'Web Developer',
      'CS Educator',
      'React Specialist',
      'Full Stack Engineer'
    ];
    var roleIdx = 0;
    var charIdx = 0;
    var deleting = false;

    function typeTick() {
      var current = roles[roleIdx];
      if (!deleting) {
        typingEl.textContent = current.slice(0, charIdx + 1);
        charIdx++;
        if (charIdx === current.length) {
          deleting = true;
          setTimeout(typeTick, 1800);
          return;
        }
        setTimeout(typeTick, 75);
      } else {
        typingEl.textContent = current.slice(0, charIdx - 1);
        charIdx--;
        if (charIdx === 0) {
          deleting = false;
          roleIdx = (roleIdx + 1) % roles.length;
          setTimeout(typeTick, 400);
          return;
        }
        setTimeout(typeTick, 40);
      }
    }
    if (!reducedMotion) typeTick();
    else typingEl.textContent = roles[0];
  }

  /* ============================================================
     SCROLL PROGRESS + NAVBAR + BACK TO TOP
  ============================================================ */
  var navbar = document.getElementById('navbar');
  var scrollBar = document.getElementById('scrollProgress');
  var backToTop = document.getElementById('backToTop');

  function onScroll() {
    var scrollTop = window.scrollY;
    var docH = document.documentElement.scrollHeight - window.innerHeight;
    var pct = docH > 0 ? (scrollTop / docH) * 100 : 0;

    if (scrollBar) scrollBar.style.width = pct + '%';
    if (navbar) navbar.classList.toggle('scrolled', scrollTop > 40);
    if (backToTop) backToTop.classList.toggle('visible', scrollTop > 500);
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if (backToTop) {
    backToTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
    });
  }

  /* ============================================================
     MOBILE NAV
  ============================================================ */
  var hamburger  = document.getElementById('hamburger');
  var mobileMenu = document.getElementById('mobileMenu');
  if (hamburger && mobileMenu) {
    hamburger.addEventListener('click', function () {
      mobileMenu.classList.toggle('open');
      hamburger.classList.toggle('active');
    });
    mobileMenu.querySelectorAll('.mob-link').forEach(function (l) {
      l.addEventListener('click', function () {
        mobileMenu.classList.remove('open');
        hamburger.classList.remove('active');
      });
    });
    document.addEventListener('click', function (e) {
      if (!mobileMenu.contains(e.target) && !hamburger.contains(e.target)) {
        mobileMenu.classList.remove('open');
        hamburger.classList.remove('active');
      }
    });
  }

  /* ============================================================
     SCROLL REVEAL ANIMATIONS
  ============================================================ */
  var heroLeft = document.getElementById('heroLeft');
  var heroRight = document.getElementById('heroRight');
  if (heroLeft) setTimeout(function () { heroLeft.classList.add('visible'); }, 120);
  if (heroRight) setTimeout(function () { heroRight.classList.add('visible'); }, 320);

  var revealObs = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add('visible');
      revealObs.unobserve(e.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

  document.querySelectorAll('.anim-left,.anim-right,.anim-up,.tl-item').forEach(function (el) {
    revealObs.observe(el);
  });

  /* Stagger skill chips */
  document.querySelectorAll('.skill-icons').forEach(function (group) {
    var chips = group.querySelectorAll('.skill-chip');
    var chipObs = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      chipObs.unobserve(group);
      chips.forEach(function (chip, i) {
        chip.style.transition = 'opacity 0.45s ease ' + (i * 0.06) + 's, transform 0.45s ease ' + (i * 0.06) + 's, border-color 0.22s, box-shadow 0.22s';
        setTimeout(function () { chip.classList.add('visible'); }, 50);
      });
    }, { threshold: 0.2 });
    chipObs.observe(group);
  });

  /* ============================================================
     PROJECT CARD TILT (desktop)
  ============================================================ */
  if (!reducedMotion && window.matchMedia('(pointer: fine)').matches) {
    document.querySelectorAll('.proj-card').forEach(function (card) {
      card.addEventListener('mousemove', function (e) {
        var r = card.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5;
        var y = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = 'perspective(800px) rotateY(' + (x * 10) + 'deg) rotateX(' + (-y * 10) + 'deg) translateY(-8px)';
      });
      card.addEventListener('mouseleave', function () {
        card.style.transform = '';
      });
    });

    /* Magnetic buttons — gently pull toward the cursor */
    document.querySelectorAll('.btn-primary-space, .btn-outline-space').forEach(function (btn) {
      btn.addEventListener('mousemove', function (e) {
        var r = btn.getBoundingClientRect();
        var mx = e.clientX - r.left - r.width / 2;
        var my = e.clientY - r.top - r.height / 2;
        btn.style.transform = 'translate(' + (mx * 0.25) + 'px,' + (my * 0.4) + 'px)';
      });
      btn.addEventListener('mouseleave', function () {
        btn.style.transform = '';
      });
    });
  }

  /* ============================================================
     ACTIVE NAV LINK
  ============================================================ */
  var sections = document.querySelectorAll('section[id]');
  var navLinks  = document.querySelectorAll('.nav-pill .nav-link');
  window.addEventListener('scroll', function () {
    var sp = window.scrollY + 130;
    sections.forEach(function (sec) {
      if (sp >= sec.offsetTop && sp < sec.offsetTop + sec.offsetHeight) {
        navLinks.forEach(function (l) { l.classList.remove('active'); });
        var m = document.querySelector('.nav-pill .nav-link[href="#' + sec.id + '"]');
        if (m) m.classList.add('active');
      }
    });
  });

  /* ============================================================
     STAT COUNTER
  ============================================================ */
  var statsRow = document.querySelector('.stats-row');
  if (statsRow) {
    var statObs = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      statObs.unobserve(statsRow);
      statsRow.querySelectorAll('.stat-n[data-target]').forEach(function (el) {
        var target = parseInt(el.getAttribute('data-target'), 10);
        var cur = 0, step = Math.max(1, Math.ceil(target / 60));
        var timer = setInterval(function () {
          cur = Math.min(cur + step, target);
          el.textContent = cur + '+';
          if (cur >= target) clearInterval(timer);
        }, 22);
      });
    }, { threshold: 0.5 });
    statObs.observe(statsRow);
  }

});
