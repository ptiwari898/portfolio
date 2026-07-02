/* ================================================================
   SPACE PORTFOLIO — Three.js Effect Suite v3
   1) Interactive Particle Clouds  (mouse repulsion + breathing)
   2) Scroll-Driven Camera Path    (flies through the cloud)
   3) WebGL RGB Shift & FBM Distortion (project card hover)
================================================================ */

window.addEventListener('load', function () {

  /* ============================================================
     EFFECTS 1 + 2 : INTERACTIVE PARTICLE CLOUDS + SCROLL CAMERA
  ============================================================ */
  (function initCloud() {
    var canvas = document.getElementById('stars-canvas');
    if (!canvas) return;

    /* ── 2-D fallback ── */
    if (typeof THREE === 'undefined' || !window.WebGLRenderingContext) {
      fallback2D(canvas); return;
    }
    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: false, alpha: true });
    } catch (e) { fallback2D(canvas); return; }

    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(window.innerWidth, window.innerHeight);

    var scene  = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 200);
    camera.position.set(0, 0, 32);
    camera.lookAt(0, 0, 0);

    /* ── Cloud builder ── */
    var colPurple = new THREE.Color(0x7042f8);
    var colCyan   = new THREE.Color(0x2CBCE9);
    var colViolet = new THREE.Color(0xa855f7);
    var colWhite  = new THREE.Color(0xffffff);

    function buildCloud(count, radius, scatter) {
      var pos  = new Float32Array(count * 3);
      var orig = new Float32Array(count * 3);
      var col  = new Float32Array(count * 3);

      for (var i = 0; i < count; i++) {
        var theta = Math.random() * Math.PI * 2;
        var phi   = Math.acos(2 * Math.random() - 1);
        var r     = radius * (0.3 + Math.pow(Math.random(), 0.6) * 0.7);

        var x = r * Math.sin(phi) * Math.cos(theta) + (Math.random() - 0.5) * scatter;
        var y = r * Math.sin(phi) * Math.sin(theta) + (Math.random() - 0.5) * scatter;
        var z = r * Math.cos(phi)                   + (Math.random() - 0.5) * scatter * 0.5;

        pos[i*3]=x;  pos[i*3+1]=y;  pos[i*3+2]=z;
        orig[i*3]=x; orig[i*3+1]=y; orig[i*3+2]=z;

        var rnd = Math.random();
        var c   = rnd < 0.08 ? colWhite
                : rnd < 0.5  ? colPurple
                : rnd < 0.82 ? colCyan
                :               colViolet;
        col[i*3]=c.r; col[i*3+1]=c.g; col[i*3+2]=c.b;
      }
      return { pos: pos, orig: orig, col: col };
    }

    /* ── Circle sprite: gl_PointCoord discard via onBeforeCompile ── */
    function makeCircleMat(baseSize, opacity) {
      var mat = new THREE.PointsMaterial({
        vertexColors: true, size: baseSize,
        sizeAttenuation: true, transparent: true,
        opacity: opacity !== undefined ? opacity : 0.9,
        blending: THREE.AdditiveBlending, depthWrite: false
      });
      mat.onBeforeCompile = function(shader) {
        shader.fragmentShader = shader.fragmentShader.replace(
          'void main() {',
          'void main() {\n  float _d=length(gl_PointCoord-vec2(0.5));\n  if(_d>0.5) discard;\n  float _soft=1.0-smoothstep(0.28,0.5,_d);'
        ).replace(
          'vec4 diffuseColor = vec4( diffuse, opacity );',
          'vec4 diffuseColor = vec4( diffuse, opacity * _soft );'
        );
      };
      return mat;
    }

    /* ── Cloud layers ── */
    var MAIN_N = 6000;
    var main   = buildCloud(MAIN_N, 11, 5);
    var mainColors = new Float32Array(main.col);
    var mainGeo = new THREE.BufferGeometry();
    mainGeo.setAttribute('position', new THREE.BufferAttribute(main.pos, 3));
    mainGeo.setAttribute('color',    new THREE.BufferAttribute(mainColors, 3));
    var mainMat = makeCircleMat(0.09);
    var mainCloud = new THREE.Points(mainGeo, mainMat);
    scene.add(mainCloud);

    var OUTER_N = 3500;
    var outer   = buildCloud(OUTER_N, 24, 14);
    var outerGeo = new THREE.BufferGeometry();
    outerGeo.setAttribute('position', new THREE.BufferAttribute(outer.pos, 3));
    outerGeo.setAttribute('color',    new THREE.BufferAttribute(outer.col, 3));
    scene.add(new THREE.Points(outerGeo, makeCircleMat(0.04, 0.5)));

    var CORE_N = 1800;
    var core    = buildCloud(CORE_N, 5, 2);
    var coreColors = new Float32Array(core.col);
    var coreGeo = new THREE.BufferGeometry();
    coreGeo.setAttribute('position', new THREE.BufferAttribute(core.pos, 3));
    coreGeo.setAttribute('color',    new THREE.BufferAttribute(coreColors, 3));
    var coreMat = makeCircleMat(0.13);
    var coreCloud = new THREE.Points(coreGeo, coreMat);
    scene.add(coreCloud);

    /* Deep-field background dust */
    var dustGeo = new THREE.BufferGeometry();
    var dustPos = new Float32Array(2500 * 3);
    for (var d = 0; d < 2500; d++) {
      dustPos[d*3]   = (Math.random()-0.5)*120;
      dustPos[d*3+1] = (Math.random()-0.5)*120;
      dustPos[d*3+2] = (Math.random()-0.5)*80;
    }
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    scene.add(new THREE.Points(dustGeo, new THREE.PointsMaterial({
      color: 0xffffff, size: 0.028, transparent: true, opacity: 0.28, sizeAttenuation: true
    })));

    /* ── Mouse tracking ── */
    var mouseRaw   = { x: 0.5, y: 0.5 };
    var mouseWorld = new THREE.Vector3(0, 0, 0);
    var rayTarget  = new THREE.Vector3();
    var raycaster  = new THREE.Raycaster();
    var mouseNDC   = new THREE.Vector2();
    var zPlane     = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);

    window.addEventListener('mousemove', function (e) {
      mouseRaw.x = e.clientX / window.innerWidth;
      mouseRaw.y = e.clientY / window.innerHeight;
      mouseNDC.set(mouseRaw.x * 2 - 1, -(mouseRaw.y * 2 - 1));
      raycaster.setFromCamera(mouseNDC, camera);
      if (raycaster.ray.intersectPlane(zPlane, rayTarget)) {
        mouseWorld.copy(rayTarget);
      }
    });

    /* ── Scroll camera waypoints ── */
    var waypoints = [
      { t: 0.00, pos: [ 0,   0,  32], look: [ 0,  0,  0] },
      { t: 0.18, pos: [ 9,   5,  22], look: [ 0,  0,  0] },
      { t: 0.36, pos: [-11, -3,  14], look: [ 0,  0,  0] },
      { t: 0.55, pos: [ 4,   9,   7], look: [ 0,  2,  0] },
      { t: 0.75, pos: [-5,  -7,   2], look: [ 0, -2,  0] },
      { t: 1.00, pos: [ 0,   0, -10], look: [ 0,  0,-20] }
    ];

    function lerp(a, b, k) { return a + (b - a) * k; }
    function lerpV(a, b, k) { return [lerp(a[0],b[0],k), lerp(a[1],b[1],k), lerp(a[2],b[2],k)]; }
    function ease(t) { return t < 0.5 ? 2*t*t : -1+(4-2*t)*t; }

    var camTarget = { pos: waypoints[0].pos.slice(), look: waypoints[0].look.slice() };
    function updateScrollCam() {
      var t  = Math.min(1, Math.max(0, window.scrollY / (Math.max(1, document.documentElement.scrollHeight - window.innerHeight))));
      var s  = waypoints[0], n = waypoints[waypoints.length-1];
      for (var i = 0; i < waypoints.length-1; i++) {
        if (t >= waypoints[i].t && t <= waypoints[i+1].t) { s = waypoints[i]; n = waypoints[i+1]; break; }
      }
      var span = n.t - s.t || 1;
      var k    = ease((t - s.t) / span);
      camTarget.pos  = lerpV(s.pos,  n.pos,  k);
      camTarget.look = lerpV(s.look, n.look, k);
    }
    updateScrollCam();
    window.addEventListener('scroll', updateScrollCam, { passive: true });

    /* ── Particle physics (pre-allocated buffers) ── */
    var vel            = new Float32Array(MAIN_N * 3);
    var invMat         = new THREE.Matrix4();
    var localMouse     = new THREE.Vector3();
    var invCoreMat     = new THREE.Matrix4();
    var localMouseCore = new THREE.Vector3();

    /* ── Resize ── */
    window.addEventListener('resize', function () {
      var W = window.innerWidth, H = window.innerHeight;
      camera.aspect = W / H;
      camera.updateProjectionMatrix();
      renderer.setSize(W, H);
    });

    /* ── Render loop ── */
    var clock = new THREE.Clock();
    (function tick() {
      requestAnimationFrame(tick);
      var dt = Math.min(clock.getDelta(), 0.05);
      var t  = clock.getElapsedTime();

      /* Organic cloud movement */
      mainCloud.rotation.y  = t * 0.038;
      mainCloud.rotation.x  = Math.sin(t * 0.018) * 0.12;
      coreCloud.rotation.y  = t * 0.09;
      coreCloud.rotation.z  = Math.sin(t * 0.025) * 0.09;
      outerGeo.attributes && (function(){
        // outer cloud rotates opposite direction
      }());

      /* Mouse → local cloud space */
      mainCloud.updateMatrixWorld();
      invMat.copy(mainCloud.matrixWorld).invert();
      localMouse.copy(mouseWorld).applyMatrix4(invMat);

      /* Per-particle: repulsion + spring + breathing */
      var pa = main.pos, oa = main.orig;

      for (var i = 0; i < MAIN_N; i++) {
        var i3 = i * 3;
        var px = pa[i3], py = pa[i3+1], pz = pa[i3+2];
        var ox = oa[i3], oy = oa[i3+1], oz = oa[i3+2];

        var dx = px - localMouse.x;
        var dy = py - localMouse.y;
        var dz = pz - localMouse.z;
        var dSq = dx*dx + dy*dy + dz*dz;

        /* Mouse repulsion bubble (radius 5) */
        if (dSq < 25 && dSq > 0.01) {
          var d    = Math.sqrt(dSq);
          var str  = ((5 - d) / 5) * 0.55;
          vel[i3]   += (dx / d) * str;
          vel[i3+1] += (dy / d) * str;
          vel[i3+2] += (dz / d) * str * 0.4;
        }

        /* Spring back to origin */
        vel[i3]   += (ox - px) * 0.028;
        vel[i3+1] += (oy - py) * 0.028;
        vel[i3+2] += (oz - pz) * 0.028;

        /* Damping */
        vel[i3]   *= 0.87;
        vel[i3+1] *= 0.87;
        vel[i3+2] *= 0.87;

        /* Breathing wave: each particle pulses based on its origin angle */
        var wave = Math.sin(t * 0.55 + ox * 0.28 + oy * 0.18) * 0.06;

        pa[i3]   = px + vel[i3]   + wave;
        pa[i3+1] = py + vel[i3+1] + wave;
        pa[i3+2] = pz + vel[i3+2];
      }
      mainGeo.attributes.position.needsUpdate = true;

      /* ── Hover: brighten + grow spheres near mouse (main cloud) ── */
      var peakSize = 0.09;
      for (var j = 0; j < MAIN_N; j++) {
        var j3 = j * 3;
        var hdx = pa[j3]   - localMouse.x;
        var hdy = pa[j3+1] - localMouse.y;
        var hdSq = hdx*hdx + hdy*hdy;
        if (hdSq < 20.25) {
          var hd = Math.sqrt(hdSq);
          var boost = (1 - hd / 4.5) * 2.5;
          mainColors[j3]   += (Math.min(1, main.col[j3]   * (1 + boost)) - mainColors[j3])   * 0.15;
          mainColors[j3+1] += (Math.min(1, main.col[j3+1] * (1 + boost)) - mainColors[j3+1]) * 0.15;
          mainColors[j3+2] += (Math.min(1, main.col[j3+2] * (1 + boost)) - mainColors[j3+2]) * 0.15;
          if (hd < 2.5) peakSize = Math.max(peakSize, 0.09 + 0.18 * (1 - hd / 2.5));
        } else {
          mainColors[j3]   += (main.col[j3]   - mainColors[j3])   * 0.06;
          mainColors[j3+1] += (main.col[j3+1] - mainColors[j3+1]) * 0.06;
          mainColors[j3+2] += (main.col[j3+2] - mainColors[j3+2]) * 0.06;
        }
      }
      mainMat.size += (peakSize - mainMat.size) * 0.1;
      mainGeo.attributes.color.needsUpdate = true;

      /* ── Hover: brighten core spheres near mouse ── */
      coreCloud.updateMatrixWorld();
      invCoreMat.copy(coreCloud.matrixWorld).invert();
      localMouseCore.copy(mouseWorld).applyMatrix4(invCoreMat);
      var cp = core.pos;
      for (var j = 0; j < CORE_N; j++) {
        var j3 = j * 3;
        var hdx = cp[j3]   - localMouseCore.x;
        var hdy = cp[j3+1] - localMouseCore.y;
        var hdSq = hdx*hdx + hdy*hdy;
        if (hdSq < 20.25) {
          var hd = Math.sqrt(hdSq);
          var boost = (1 - hd / 4.5) * 3.0;
          coreColors[j3]   += (Math.min(1, core.col[j3]   * (1 + boost)) - coreColors[j3])   * 0.15;
          coreColors[j3+1] += (Math.min(1, core.col[j3+1] * (1 + boost)) - coreColors[j3+1]) * 0.15;
          coreColors[j3+2] += (Math.min(1, core.col[j3+2] * (1 + boost)) - coreColors[j3+2]) * 0.15;
        } else {
          coreColors[j3]   += (core.col[j3]   - coreColors[j3])   * 0.06;
          coreColors[j3+1] += (core.col[j3+1] - coreColors[j3+1]) * 0.06;
          coreColors[j3+2] += (core.col[j3+2] - coreColors[j3+2]) * 0.06;
        }
      }
      coreGeo.attributes.color.needsUpdate = true;

      /* Smooth camera: scroll path + mouse parallax */
      var tx = camTarget.pos[0] + (mouseRaw.x - 0.5) * 4.0;
      var ty = camTarget.pos[1] - (mouseRaw.y - 0.5) * 2.5;
      var tz = camTarget.pos[2];
      camera.position.x += (tx - camera.position.x) * Math.min(1, dt * 3);
      camera.position.y += (ty - camera.position.y) * Math.min(1, dt * 3);
      camera.position.z += (tz - camera.position.z) * Math.min(1, dt * 3);
      camera.lookAt(camTarget.look[0], camTarget.look[1], camTarget.look[2]);

      renderer.render(scene, camera);
    }());

    function fallback2D(c) {
      var ctx = c.getContext('2d'), stars = [];
      function rsz() { c.width = window.innerWidth; c.height = window.innerHeight; }
      function mk() {
        stars = [];
        for (var i = 0; i < 200; i++)
          stars.push({x:Math.random()*c.width,y:Math.random()*c.height,
            r:Math.random()*1.3+0.2,a:Math.random()*0.5+0.2,
            t:Math.random()*Math.PI*2,s:Math.random()*0.07+0.02});
      }
      function draw() {
        requestAnimationFrame(draw);
        ctx.clearRect(0,0,c.width,c.height);
        for (var i=0;i<stars.length;i++) {
          var s=stars[i]; s.t+=0.016;
          ctx.beginPath(); ctx.arc(s.x,s.y,s.r,0,Math.PI*2);
          ctx.fillStyle='rgba(255,255,255,'+(s.a*(0.6+0.4*Math.sin(s.t)))+')';
          ctx.fill(); s.y-=s.s; if(s.y<0){s.y=c.height;s.x=Math.random()*c.width;}
        }
      }
      rsz(); mk(); draw();
      window.addEventListener('resize',function(){rsz();mk();});
    }
  }());


  /* ============================================================
     EFFECT 3 : WEBGL RGB SHIFT + FBM DISTORTION (project cards)
  ============================================================ */
  (function initCardShaders() {
    if (typeof THREE === 'undefined') return;
    var canvases = document.querySelectorAll('.proj-three');
    if (!canvases.length) return;

    var TINTS = {
      purple: [0x7042f8, 0x2CBCE9],
      cyan:   [0x2CBCE9, 0x7042f8],
      violet: [0xa855f7, 0x4c1d95]
    };

    var VERT = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}';

    /* FBM noise + rgb-shift + ripple distortion + sparkles */
    var FRAG = [
      'precision mediump float;',
      'uniform float uTime;',
      'uniform float uHover;',
      'uniform vec2  uMouse;',
      'uniform vec3  uColorA;',
      'uniform vec3  uColorB;',
      'varying vec2  vUv;',

      /* Hash & value noise */
      'float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);}',
      'float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);',
      '  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}',

      /* FBM */
      'float fbm(vec2 p){float v=0.0,a=0.55;',
      '  for(int i=0;i<5;i++){v+=a*noise(p);p=p*2.03+vec2(0.31,0.17);a*=0.48;}return v;}',

      /* Particle spark (value noise threshold) */
      'float spark(vec2 uv,float t){',
      '  float g=hash(floor(uv*55.0+t*0.35+1.5));',
      '  return smoothstep(0.81,0.99,g);}',

      'void main(){',
      '  vec2 uv=vUv;',
      '  vec2 toMouse=uMouse-uv;',
      '  float dist=length(toMouse);',

      /* Ripple wave centred on mouse */
      '  float ripple=sin(dist*30.0-uTime*4.0)*exp(-dist*3.5)*uHover;',
      '  vec2 warped=uv-normalize(toMouse+0.0001)*ripple*0.05;',

      /* Animated FBM pattern */
      '  float n1=fbm(warped*2.2+vec2(uTime*0.12,-uTime*0.09));',
      '  float n2=fbm(warped*3.8-vec2(uTime*0.08,uTime*0.11)+2.3);',
      '  float n3=fbm(warped*1.5+vec2(uTime*0.06,-uTime*0.07)+4.7);',

      /* RGB chromatic aberration */
      '  float aberr=(0.008+dist*0.016)*uHover;',
      '  float rCh=fbm((warped+vec2(aberr,0.0))*2.2+vec2(uTime*0.12,-uTime*0.09));',
      '  float bCh=fbm((warped-vec2(aberr,0.0))*2.2+vec2(uTime*0.12,-uTime*0.09));',

      /* Base colour blend */
      '  vec3 col=mix(uColorA,uColorB,n1);',
      '  col.r=mix(uColorA.r,uColorB.r,rCh);',
      '  col.b=mix(uColorA.b,uColorB.b,bCh);',

      /* Particle sparkles on hover */
      '  float sp=spark(warped,uTime);',
      '  col+=sp*uHover*0.85*mix(vec3(1.0),uColorB,n2);',

      /* Second cloud layer */
      '  vec3 layer2=mix(uColorB,uColorA,n3);',
      '  col=mix(col,layer2,n3*0.35);',

      /* Radial vignette */
      '  float vig=smoothstep(0.82,0.15,distance(uv,vec2(0.5)));',
      '  col*=mix(0.38,1.0,vig);',

      /* Subtle scanlines */
      '  col*=0.96+0.04*sin(uv.y*140.0+uTime*0.6);',

      /* Grid glow on hover */
      '  float gx=step(0.97,fract(uv.x*11.0));',
      '  float gy=step(0.97,fract(uv.y*7.0));',
      '  col+=( gx+gy)*0.1*uHover*mix(uColorA,uColorB,n2);',

      /* Boost centre brightness */
      '  float centre=exp(-dist*dist*4.0)*uHover;',
      '  col+=centre*0.25*uColorB;',

      '  gl_FragColor=vec4(col,1.0);',
      '}'
    ].join('\n');

    var instances = [];

    canvases.forEach(function (canvas) {
      try {
        var header  = canvas.closest('.proj-header');
        var key     = (header && header.getAttribute('data-tint')) || 'purple';
        var tint    = TINTS[key] || TINTS.purple;

        var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));

        var scene  = new THREE.Scene();
        var camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

        var uniforms = {
          uTime:   { value: 0 },
          uHover:  { value: 0 },
          uMouse:  { value: new THREE.Vector2(0.5, 0.5) },
          uColorA: { value: new THREE.Color(tint[0]) },
          uColorB: { value: new THREE.Color(tint[1]) }
        };

        scene.add(new THREE.Mesh(
          new THREE.PlaneGeometry(2, 2),
          new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: uniforms })
        ));

        function resize() {
          var w = Math.max(1, canvas.clientWidth  || 300);
          var h = Math.max(1, canvas.clientHeight || 170);
          renderer.setSize(w, h, false);
        }
        resize();
        window.addEventListener('resize', resize);

        var hoverT = 0;
        canvas.addEventListener('pointerenter', function () { hoverT = 1; });
        canvas.addEventListener('pointerleave', function () { hoverT = 0; });
        canvas.addEventListener('pointermove',  function (e) {
          var r = canvas.getBoundingClientRect();
          uniforms.uMouse.value.set(
            (e.clientX - r.left) / r.width,
            1 - (e.clientY - r.top) / r.height
          );
        });

        instances.push({ u: uniforms, r: renderer, s: scene, c: camera,
                         getH: function () { return hoverT; } });
      } catch (err) { console.warn('Card shader error:', err); }
    });

    if (!instances.length) return;

    var clk = new THREE.Clock();
    (function tick() {
      requestAnimationFrame(tick);
      var dt = clk.getDelta(), t = clk.getElapsedTime();
      instances.forEach(function (inst) {
        inst.u.uTime.value  = t;
        inst.u.uHover.value += (inst.getH() - inst.u.uHover.value) * Math.min(1, dt * 5.5);
        inst.r.render(inst.s, inst.c);
      });
    }());
  }());


  /* ============================================================
     MOBILE NAV
  ============================================================ */
  var hamburger  = document.getElementById('hamburger');
  var mobileMenu = document.getElementById('mobileMenu');
  if (hamburger && mobileMenu) {
    hamburger.addEventListener('click', function () { mobileMenu.classList.toggle('open'); });
    mobileMenu.querySelectorAll('.mob-link').forEach(function (l) {
      l.addEventListener('click', function () { mobileMenu.classList.remove('open'); });
    });
  }

  /* ============================================================
     SCROLL FADE ANIMATIONS
  ============================================================ */
  ['heroLeft', 'heroRight'].forEach(function (id, i) {
    var el = document.getElementById(id);
    if (el) setTimeout(function () { el.classList.add('visible'); }, 150 + i * 180);
  });
  var sObs = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) e.target.classList.add('visible'); });
  }, { threshold: 0.1 });
  document.querySelectorAll('.anim-left,.anim-right,.anim-up').forEach(function (el) { sObs.observe(el); });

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

}); /* end window.load */
