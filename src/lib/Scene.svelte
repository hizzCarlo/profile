<script>
  /*
    Fixed 3D background. Three effects live here:
    1. 3D scroll   : scroll position drives the camera, the main model, and a morphing point cloud.
    2. See-through : each model has a glass or ghost layer that clears as you scroll (scrubbed, reversible).
    3. Mouse track : the scene tilts toward the pointer and points are pushed away from it.
    Each theme swaps in its own model set (see models.js) and point-cloud look (see themes.js).
    Tapping or clicking a model reacts. Going to another page plays a warp transition.
  */
  import { onMount } from 'svelte';
  import { afterNavigate } from '$app/navigation';
  import { profile } from '$lib/profile.js';
  import { buildShapes, programFor, sample, clamp, lerp } from '$lib/sceneData.js';
  import { themeById } from '$lib/themes.js';
  import { themeState } from '$lib/theme.svelte.js';
  import { customState, getMeta } from '$lib/customColors.svelte.js';
  import { worldState } from '$lib/world.svelte.js';
  import { createModels } from '$lib/models.js';

  let canvas = $state();
  let controller = null;

  afterNavigate(() => controller?.route(location.pathname));
  $effect(() => {
    const id = themeState.id;
    controller?.theme(id);
  });
  $effect(() => {
    customState.v; // a custom accent colour was picked or reset
    controller?.recolor();
  });

  const easeOutBounce = (x) => {
    const n = 7.5625, d = 2.75;
    if (x < 1 / d) return n * x * x;
    if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75;
    if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375;
    return n * (x -= 2.625 / d) * x + 0.984375;
  };
  const ENTER = {
    smooth: (e) => e * e * (3 - 2 * e),
    glitch: (e) => (e >= 1 ? 1 : clamp(e + (Math.random() - 0.5) * 0.35 * (1 - e))),
    steps: (e) => Math.floor(e * 6) / 6,
    bounce: easeOutBounce,
    rise: (e) => 1 + 2.70158 * Math.pow(e - 1, 3) + 1.70158 * Math.pow(e - 1, 2)
  };
  const ENTER_Y = { bounce: 4, rise: -3 };

  onMount(() => {
    let disposed = false;
    let stop = () => {};

    (async () => {
      let THREE;
      try {
        THREE = await import('three');
      } catch {
        return;
      }
      if (disposed || !canvas) return;

      let renderer;
      try {
        renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
      } catch {
        return; // no WebGL: the page still works without the background
      }

      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const coarse = matchMedia('(pointer: coarse)').matches;
      const N = coarse ? 1100 : 2200;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1.75 : 2));
      renderer.setClearColor(0x000000, 0);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
      const world = new THREE.Group(); // pointer parallax tilts this
      scene.add(world);
      const stage = new THREE.Group(); // the hero model sits here and follows the scroll pose
      const freeGroup = new THREE.Group(); // extras that place themselves
      world.add(stage, freeGroup);

      const amb = new THREE.AmbientLight(0xffffff, 0.7);
      const key = new THREE.DirectionalLight(0xffffff, 0.9);
      key.position.set(3, 4, 5);
      scene.add(amb, key);

      /* ---------- point cloud that morphs between shapes (or falls, for snow and embers) ---------- */
      const shapes = buildShapes(N);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(shapes.sphere), 3));
      geo.setAttribute('aTo', new THREE.BufferAttribute(new Float32Array(shapes.sphere), 3));
      const rand = new Float32Array(N);
      for (let i = 0; i < N; i++) rand[i] = Math.random();
      geo.setAttribute('aRand', new THREE.BufferAttribute(rand, 1));

      const uniforms = {
        uMix: { value: 0 },
        uTime: { value: 0 },
        uStyle: { value: 0 },
        uWarp: { value: 0 },
        uTint: { value: 0 },
        uFall: { value: 0 },
        uSquare: { value: 0 },
        uSize: { value: 3 },
        uPx: { value: renderer.getPixelRatio() },
        uMouse: { value: new THREE.Vector3(99, 99, 99) },
        uMouseOn: { value: 0 },
        uColA: { value: new THREE.Color(0xcfe0f7) },
        uColB: { value: new THREE.Color(0xc6f432) }
      };
      const cloudMat = new THREE.ShaderMaterial({
        uniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: /* glsl */ `
          attribute vec3 aTo;
          attribute float aRand;
          uniform float uMix, uTime, uStyle, uWarp, uSize, uPx, uMouseOn, uFall;
          uniform vec3 uMouse;
          varying float vHi;
          varying float vAlpha;
          void main() {
            float mid = sin(uMix * 3.14159265);
            vec3 p = mix(position, aTo, uMix);
            if (uStyle < 0.5) {            // scatter
              p += vec3(sin(aRand * 40.0 + uTime), cos(aRand * 31.0 + uTime), sin(aRand * 23.0 - uTime)) * mid * 1.6;
            } else if (uStyle < 1.5) {     // spiral
              float ang = mid * 3.0 * (0.4 + aRand);
              float c = cos(ang), s = sin(ang);
              p.xz = mat2(c, -s, s, c) * p.xz;
            } else {                       // implode
              p *= 1.0 - mid * 0.75;
              p.y += sin(aRand * 20.0 + uTime) * mid * 0.4;
            }
            p += 0.04 * vec3(sin(uTime * 0.8 + aRand * 50.0), cos(uTime * 0.7 + aRand * 37.0), sin(uTime * 0.9 + aRand * 29.0));
            if (abs(uFall) > 0.001) {      // snow falls, embers rise
              float H = 9.0;
              p.y = mod(p.y + H * 0.5 - uTime * uFall * (0.4 + aRand), H) - H * 0.5;
              p.x += sin(uTime * 0.6 + aRand * 30.0) * 0.25;
            }
            p += normalize(p + vec3(0.0001)) * uWarp * (2.0 + aRand * 6.0);

            vec3 d = p - uMouse;
            float f = uMouseOn * smoothstep(1.7, 0.0, length(d));
            p += normalize(d + vec3(0.0001)) * f * 0.9;

            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_Position = projectionMatrix * mv;
            gl_PointSize = uSize * uPx * (6.0 / -mv.z) * (0.6 + aRand * 0.8) * (1.0 + f * 1.4);
            vHi = step(0.92, fract(aRand * 7.13)) + f;
            vAlpha = 0.3 + 0.55 * aRand + f * 0.5;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uColA, uColB;
          uniform float uTint, uSquare;
          varying float vHi;
          varying float vAlpha;
          void main() {
            float d = length(gl_PointCoord - 0.5);
            float a = mix(smoothstep(0.5, 0.0, d), 1.0, uSquare);
            vec3 col = mix(uColA, uColB, clamp(0.05 + uTint * 0.45 + vHi, 0.0, 1.0));
            gl_FragColor = vec4(col, a * vAlpha);
          }
        `
      });
      const cloud = new THREE.Points(geo, cloudMat);
      cloud.frustumCulled = false;
      world.add(cloud);

      /* ---------- theme: swaps models, lights and the cloud look ---------- */
      let T = themeById(themeState.id);
      let model = null;
      let enter = 1;
      let fieldMode = false;
      let lastShapes = '';
      let spinVel = 0;
      let spinAngle = 0;

      function applyTheme(id, instant) {
        T = themeById(id);
        if (model) {
          stage.remove(model.hero);
          freeGroup.remove(model.free);
          model.dispose();
        }
        const custom = getMeta(T.id).accent; // visitor-picked accent recolours the 3D too
        const palette = custom ? { ...T.palette, node: new THREE.Color(custom.hex).getHex() } : T.palette;
        model = createModels(THREE, T.model, {
          palette,
          spin: (v) => (spinVel += v)
        });
        stage.add(model.hero);
        freeGroup.add(model.free);

        const c = T.cloud;
        fieldMode = c.mode !== 'morph';
        uniforms.uColA.value.set(c.colA);
        uniforms.uColB.value.set(custom ? custom.hex : c.colB);
        uniforms.uSize.value = c.size * (coarse ? 1.1 : 1);
        uniforms.uSquare.value = c.square;
        uniforms.uFall.value = c.fall || 0;
        cloudMat.blending = c.blend === 'add' ? THREE.AdditiveBlending : THREE.NormalBlending;
        cloudMat.needsUpdate = true;
        lastShapes = '';

        amb.color.set(T.light.amb[0]);
        amb.intensity = T.light.amb[1];
        key.color.set(T.light.key[0]);
        key.intensity = T.light.key[1];
        ringMat.color.set(palette.node);
        enter = instant || reduce ? 1 : 0;
      }

      /* ---------- tap rings ---------- */
      const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
      const rings = [];
      for (let i = 0; i < 4; i++) {
        const r = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 48), ringMat.clone());
        r.visible = false;
        r.userData.life = 1;
        r.userData.rad = 1;
        scene.add(r);
        rings.push(r);
      }
      let ringIdx = 0;
      const tmpV = new THREE.Vector3();
      const tmpS = new THREE.Vector3();
      function pulse(p) {
        const r = rings[ringIdx++ % rings.length];
        r.material.color.copy(ringMat.color);
        p.hit.getWorldPosition(r.position);
        p.hit.getWorldScale(tmpS);
        r.userData.rad = Math.max(0.15, p.hit.geometry.parameters.radius * tmpS.x * 0.5);
        r.userData.life = 0;
        r.visible = true;
        p.vel = 4; // spring kick
        p.tap();
      }

      /* ---------- pointer: mouse tracking + interactive models ---------- */
      const ptr = { x: 0, y: 0, sx: 0, sy: 0, on: 0, onT: 0 };
      const ray = new THREE.Raycaster();
      const v2 = new THREE.Vector2();
      function setPtr(e) {
        ptr.x = (e.clientX / window.innerWidth) * 2 - 1;
        ptr.y = -((e.clientY / window.innerHeight) * 2 - 1);
        ptr.onT = 1;
      }
      function hit() {
        if (!model) return null;
        v2.set(ptr.x, ptr.y);
        ray.setFromCamera(v2, camera);
        const h = ray.intersectObjects(model.pickables.map((p) => p.hit), false)[0];
        return h ? h.object.userData.pick : null;
      }
      const onMove = (e) => setPtr(e);
      const onDown = (e) => {
        setPtr(e);
        if (e.target instanceof Element && e.target.closest('a,button,input,textarea,select,summary,[role="button"],[role="radio"]')) return;
        const p = hit();
        if (p) pulse(p);
      };
      const onUp = (e) => {
        if (e.pointerType === 'touch') ptr.onT = 0;
      };
      const onLeave = () => (ptr.onT = 0);
      window.addEventListener('pointermove', onMove, { passive: true });
      window.addEventListener('pointerdown', onDown, { passive: true });
      window.addEventListener('pointerup', onUp, { passive: true });
      window.addEventListener('pointercancel', onUp, { passive: true });
      document.documentElement.addEventListener('pointerleave', onLeave);

      /* ---------- scroll -> scene coordinate ---------- */
      const slugs = profile.projects.map((p) => p.slug);
      let path = location.pathname;
      let program = programFor(path, slugs);
      let sTarget = 0;
      let sCur = 0;

      function measure() {
        const els = [...document.querySelectorAll('[data-scene]')];
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const progress = max > 0 ? clamp(window.scrollY / max) : 0;
        if (els.length >= 2 && program.length === els.length) {
          // the probe line slides down the screen so the last section can be reached at the page bottom
          const probe = window.innerHeight * (0.4 + 0.55 * progress);
          const tops = els.map((el) => el.getBoundingClientRect().top);
          let idx = 0;
          for (let k = 0; k < tops.length; k++) if (tops[k] <= probe) idx = k;
          const next = tops[idx + 1];
          const frac = next === undefined ? 0 : clamp((probe - tops[idx]) / (next - tops[idx]));
          sTarget = idx + frac;
        } else {
          sTarget = progress * (program.length - 1);
        }
      }
      window.addEventListener('scroll', measure, { passive: true });

      function resize() {
        const w = canvas.clientWidth || window.innerWidth;
        const h = canvas.clientHeight || window.innerHeight;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        uniforms.uPx.value = renderer.getPixelRatio();
        measure();
      }
      window.addEventListener('resize', resize);

      /* ---------- navigation transition ---------- */
      let recolorTimer = 0;
      let boost = null; // back-to-top surge: { t }
      const onBoost = () => { if (!reduce) boost = { t: 0 }; };
      window.addEventListener('scene-boost', onBoost);
      let warp = null; // { t, swapped, to }
      function applyPath(p) {
        path = p;
        program = programFor(p, slugs);
        lastShapes = '';
        requestAnimationFrame(() => {
          measure();
          sCur = sTarget;
        });
      }
      controller = {
        route(p) {
          if (p === path) return;
          if (reduce) return applyPath(p);
          warp = { t: 0, swapped: false, to: p };
        },
        theme(id) {
          if (themeById(id).id !== T.id) applyTheme(id, false);
        },
        recolor() {
          clearTimeout(recolorTimer);
          recolorTimer = setTimeout(() => applyTheme(T.id, true), 200); // wait until the picker stops moving
        }
      };

      /* ---------- frame loop ---------- */
      const tmpQ = new THREE.Quaternion();
      const clock = new THREE.Clock();
      let time = 0;
      let raf = 0;

      function frame() {
        raf = requestAnimationFrame(frame);
        const dt = Math.min(0.05, clock.getDelta());
        if (worldState.open && worldState.revealed) return; // the 3D room has the screen
        if (!reduce) time += dt;

        let warpV = 0;
        if (warp) {
          warp.t += dt / 0.9;
          if (!warp.swapped && warp.t >= 0.5) {
            warp.swapped = true;
            applyPath(warp.to);
          }
          warpV = Math.pow(Math.sin(Math.PI * clamp(warp.t)), 1.5);
          if (warp.t >= 1) warp = null;
        }

        if (boost) {
          boost.t += dt / 0.9;
          warpV = Math.max(warpV, Math.pow(Math.sin(Math.PI * clamp(boost.t)), 1.5) * 0.5);
          if (boost.t >= 1) boost = null;
        }

        sCur += (sTarget - sCur) * (1 - Math.exp(-dt * 5));
        const L = sample(program, sCur);
        const wide = camera.aspect > 1.1;

        // point buffers swap only when the section pair changes
        const key2 = fieldMode ? 'field' : L.shapeA + '>' + L.shapeB;
        if (key2 !== lastShapes) {
          lastShapes = key2;
          geo.attributes.position.array.set(shapes[fieldMode ? 'field' : L.shapeA]);
          geo.attributes.position.needsUpdate = true;
          geo.attributes.aTo.array.set(shapes[fieldMode ? 'field' : L.shapeB]);
          geo.attributes.aTo.needsUpdate = true;
        }
        uniforms.uMix.value = fieldMode ? 0 : L.mix;
        uniforms.uStyle.value = L.style;
        uniforms.uTime.value = time;
        uniforms.uTint.value = L.tint;
        uniforms.uWarp.value = warpV;

        // mouse tracking
        const k = 1 - Math.exp(-dt * 6);
        ptr.sx += (ptr.x - ptr.sx) * k;
        ptr.sy += (ptr.y - ptr.sy) * k;
        ptr.on += (ptr.onT - ptr.on) * (1 - Math.exp(-dt * 8));
        world.rotation.y = ptr.sx * 0.2;
        world.rotation.x = -ptr.sy * 0.14;
        camera.position.set(ptr.sx * 0.5, ptr.sy * 0.3, lerp(camera.position.z || L.cam, L.cam, 1 - Math.exp(-dt * 4)));
        camera.lookAt(0, 0, 0);
        camera.fov = 50 + warpV * 20;
        camera.updateProjectionMatrix();

        // cloud pose + pointer push
        const prog = clamp(sCur / Math.max(1, program.length - 1));
        if (fieldMode) {
          cloud.scale.set(wide ? 1.15 : 0.55, wide ? 1.15 : 1.0, wide ? 1.15 : 0.55);
          cloud.rotation.set(0, time * 0.02, 0);
        } else {
          cloud.scale.setScalar(L.cs * (wide ? 1 : 0.7));
          cloud.rotation.set(L.pitch, L.yaw + time * 0.05 + ptr.sx * 0.1, 0);
        }
        cloud.updateMatrixWorld(true);
        v2.set(ptr.x, ptr.y);
        ray.setFromCamera(v2, camera);
        if (Math.abs(ray.ray.direction.z) > 1e-4) {
          const t = -ray.ray.origin.z / ray.ray.direction.z;
          tmpV.copy(ray.ray.origin).addScaledVector(ray.ray.direction, t);
          cloud.worldToLocal(tmpV);
          uniforms.uMouse.value.copy(tmpV);
        }
        uniforms.uMouseOn.value = ptr.on;

        // theme entrance: each theme appears in its own way
        if (enter < 1) enter = Math.min(1, enter + dt / 1.1);
        const ee = Math.max(0.001, (ENTER[T.enter] || ENTER.smooth)(enter));
        const dropY = (ENTER_Y[T.enter] || 0) * (1 - enter);

        // hero pose: scroll-bound turntable
        spinAngle += spinVel * dt;
        spinVel *= Math.exp(-dt * 2.2);
        let ry = prog * Math.PI * 2 + time * 0.12 + spinAngle;
        if (model.quantize) ry = Math.round(ry / model.quantize) * model.quantize;
        stage.rotation.y = ry;
        stage.rotation.x = Math.sin(prog * 3) * 0.35;
        stage.position.set(wide ? L.net.x : 0, L.net.y + dropY, 0);
        stage.scale.setScalar(L.net.s * (wide ? 1 : 0.6) * ee);
        freeGroup.scale.setScalar(ee);
        freeGroup.position.y = dropY;

        // hover + tap springs, then the model reads them
        const over = ptr.on > 0.5 && !coarse ? hit() : null;
        for (const p of model.pickables) {
          p.hover += ((p === over ? 1 : 0) - p.hover) * (1 - Math.exp(-dt * 12));
          p.vel += (-p.bump * 60 - p.vel * 7) * dt;
          p.bump += p.vel * dt;
        }
        model.update({ time, dt, look: L, wide, prog });

        // rings face the camera and expand
        for (const r of rings) {
          if (!r.visible) continue;
          r.userData.life += dt / 0.8;
          const l = r.userData.life;
          if (l >= 1) {
            r.visible = false;
            continue;
          }
          r.scale.setScalar(r.userData.rad * (0.8 + l * 3));
          r.material.opacity = (1 - l) * 0.9;
          r.quaternion.copy(camera.quaternion);
        }

        renderer.render(scene, camera);
      }

      applyTheme(themeState.id, true);
      resize();
      sCur = sTarget;
      frame();

      stop = () => {
        cancelAnimationFrame(raf);
        clearTimeout(recolorTimer);
        window.removeEventListener('scene-boost', onBoost);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerdown', onDown);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        document.documentElement.removeEventListener('pointerleave', onLeave);
        window.removeEventListener('scroll', measure);
        window.removeEventListener('resize', resize);
        model?.dispose();
        geo.dispose();
        renderer.dispose();
        controller = null;
      };
    })();

    return () => {
      disposed = true;
      stop();
    };
  });
</script>

<div class="stage" aria-hidden="true">
  <canvas bind:this={canvas}></canvas>
</div>

<style>
  /* Sticks to the screen while the page scrolls past it; takes no space in the layout. */
  .stage {
    position: sticky;
    top: 0;
    z-index: 0;
    height: 100vh;
    height: 100lvh;
    margin-bottom: -100vh;
    margin-bottom: -100lvh;
    pointer-events: none;
  }
  canvas { display: block; width: 100%; height: 100%; }
</style>
