import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createSparkMaterials } from '../three/materials';
import {
  applyHandshakeChoreography,
  buildRobotRig,
  buildSparkParticles,
  buildStudentRig,
  disposeObject3DTree,
} from '../three/characters';

gsap.registerPlugin(ScrollTrigger);

const WALL_HEX = 0xd95427;

const _camTarget = new THREE.Vector3();
const _camDesired = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export const HeroHandshakeCanvas: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasMountRef = useRef<HTMLDivElement>(null);
  const beat1Ref = useRef<HTMLDivElement>(null);
  const beat2Ref = useRef<HTMLDivElement>(null);
  const beat3Ref = useRef<HTMLDivElement>(null);

  const [scrollPercent, setScrollPercent] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);

    const section = sectionRef.current;
    const mount = canvasMountRef.current;
    if (!section || !mount) return;

    const isSoftwareGl = detectSoftwareWebGL();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.className = 'block h-full w-full';
    renderer.domElement.setAttribute(
      'aria-label',
      'Interactive 3D scene of a college student and an AI companion robot extending their arms and shaking hands with floating golden sparks'
    );
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(WALL_HEX);
    scene.fog = new THREE.Fog(WALL_HEX, 10, 26);

    const width = Math.max(1, mount.clientWidth);
    const height = Math.max(1, mount.clientHeight);
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 60);
    renderer.setSize(width, height);

    // Studio IBL environment for clearcoat ceramic & brushed gunmetal joints
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const mats = createSparkMaterials(maxAnisotropy);

    // --- Studio Stage: Cream Plinth Floor + Subtle Terracotta Backdrop Wall ---
    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(28, 0.24, 6), mats.floorStone);
    plinth.position.set(0.75, -0.12, 0.2);
    plinth.receiveShadow = true;
    stageGroup.add(plinth);

    const plinthLip = new THREE.Mesh(new THREE.BoxGeometry(28, 0.016, 0.04), mats.robotMetal);
    plinthLip.position.set(0.75, 0.008, -1.35);
    stageGroup.add(plinthLip);

    // Subtle recessed architectural seam lines on cream floor plinth
    const seamGeo = new THREE.BoxGeometry(0.014, 0.004, 5.8);
    for (const sx of [-1.8, -0.45, 0.75, 2.05]) {
      const seam = new THREE.Mesh(seamGeo, mats.robotCeramicShade);
      seam.position.set(sx, 0.002, 0.2);
      stageGroup.add(seam);
    }

    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(34, 16), mats.wallTerracotta);
    backWall.position.set(0.75, 4.5, -1.45);
    backWall.receiveShadow = true;
    stageGroup.add(backWall);

    // --- Three-Point Studio Lighting Rig ---
    const hemiLight = new THREE.HemisphereLight(0xfff4e6, 0x9b3617, 0.85);
    hemiLight.position.set(0, 8, 2);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 1.85);
    keyLight.position.set(1.75, 4.6, 4.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 14;
    keyLight.shadow.camera.left = -2.8;
    keyLight.shadow.camera.right = 2.8;
    keyLight.shadow.camera.top = 2.6;
    keyLight.shadow.camera.bottom = -1.2;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    keyLight.target.position.set(0.75, 0.9, 0);
    scene.add(keyLight, keyLight.target);

    const fillLight = new THREE.DirectionalLight(0xffdfc8, 0.65);
    fillLight.position.set(-3.2, 2.4, 3.0);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xffe6cc, 0.95);
    rimLight.position.set(0.75, 3.4, -2.2);
    scene.add(rimLight);

    // --- 3D Character Rigs & Instanced Golden SPARK Particles ---
    const studentRig = buildStudentRig(mats);
    const robotRig = buildRobotRig(mats);
    const { group: sparkGroup, controller: sparkField } = buildSparkParticles(mats);

    scene.add(studentRig.root, robotRig.root, sparkGroup);

    // Pre-compile shaders once on GPU devices
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // --- Reactive Scroll + Smooth Pointer State ---
    let disposed = false;
    let targetScroll = mq.matches ? 1 : 0;
    let dampedScroll = targetScroll;
    let pointerX = 0;
    let pointerY = 0;
    let dampedPointerX = 0;
    let dampedPointerY = 0;
    let aspect = width / height;

    const updateCamera = (progress: number, px: number, py: number, delta: number, snap = false) => {
      const reach = THREE.MathUtils.smoothstep(progress, 0.05, 0.65);
      const heroSettle = THREE.MathUtils.smoothstep(progress, 0.55, 1.0);

      // Keep top-left safe zone clear on wide screens; center cleanly on narrow/portrait viewports
      const isNarrow = aspect < 1.15;
      const distBoost = isNarrow ? THREE.MathUtils.clamp(1.25 / Math.max(0.5, aspect), 1.0, 2.1) : 1.0;

      const baseTargetX = isNarrow ? 0.75 : THREE.MathUtils.lerp(0.26, 0.42, reach);
      const baseTargetY = THREE.MathUtils.lerp(1.15, 1.1, reach);
      _camTarget.set(
        baseTargetX + px * 0.05,
        baseTargetY + py * 0.03,
        0.04
      );

      const baseX = (isNarrow ? 0.75 : THREE.MathUtils.lerp(0.06, 0.36, reach)) + heroSettle * 0.22 + px * 0.18;
      const baseY = THREE.MathUtils.lerp(1.32, 1.22, reach) + py * 0.1;
      const baseZ = (THREE.MathUtils.lerp(4.05, 3.25, reach) - heroSettle * 0.08) * distBoost;

      _camDesired.set(baseX, baseY, baseZ);

      if (snap || delta <= 0) {
        camera.position.copy(_camDesired);
      } else {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camDesired.x, 7.5, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camDesired.y, 7.5, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camDesired.z, 7.5, delta);
      }
      camera.lookAt(_camTarget);
    };

    // Apply initial pose immediately before first paint
    applyHandshakeChoreography(studentRig, robotRig, sparkField, dampedScroll, 0);
    updateCamera(dampedScroll, 0, 0, 0, true);

    // --- Paced Render Loop (GPU rAF vs Software-WebGL afterDraw sync) ---
    let frameId = 0;
    const clock = new THREE.Clock();

    const afterDraw = (cb: () => void) => {
      try {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (!gl || typeof gl.fenceSync !== 'function') {
          frameId = window.setTimeout(cb, 80);
          return;
        }
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } catch {
        frameId = window.setTimeout(cb, 80);
      }
    };

    const tick = () => {
      if (disposed) return;

      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();

      dampedScroll = THREE.MathUtils.damp(dampedScroll, targetScroll, 11, delta);
      dampedPointerX = THREE.MathUtils.damp(dampedPointerX, pointerX, 6, delta);
      dampedPointerY = THREE.MathUtils.damp(dampedPointerY, pointerY, 6, delta);

      applyHandshakeChoreography(studentRig, robotRig, sparkField, dampedScroll, elapsed);
      updateCamera(dampedScroll, dampedPointerX, dampedPointerY, delta);

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      renderer.render(scene, camera);
      afterDraw(tick);
    } else {
      frameId = window.requestAnimationFrame(tick);
    }

    // Subtle interactive pointer parallax
    const onPointerMove = (e: PointerEvent) => {
      const rect = section.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * -2;
    };
    const onPointerLeave = () => {
      pointerX = 0;
      pointerY = 0;
    };
    section.addEventListener('pointermove', onPointerMove, { passive: true });
    section.addEventListener('pointerleave', onPointerLeave, { passive: true });

    // Responsive resizing
    let prevW = width;
    let prevH = height;
    const onResize = () => {
      const cw = mount.clientWidth;
      const ch = mount.clientHeight;
      if (cw === 0 || ch === 0 || (cw === prevW && ch === prevH)) return;
      prevW = cw;
      prevH = ch;
      aspect = cw / ch;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      renderer.setSize(cw, ch);
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      ScrollTrigger.refresh();
    };

    const ro = new ResizeObserver(onResize);
    ro.observe(section);
    window.addEventListener('orientationchange', onResize);

    // GSAP ScrollTrigger pinning + 3-beat headline choreography
    let gsapCtx: gsap.Context | null = null;
    if (!mq.matches) {
      gsapCtx = gsap.context(() => {
        gsap.set(beat1Ref.current, { opacity: 1, y: 0 });
        gsap.set(beat2Ref.current, { opacity: 0, y: 24 });
        gsap.set(beat3Ref.current, { opacity: 0, y: 24 });

        ScrollTrigger.create({
          trigger: section,
          start: 'top top',
          end: '+=240%',
          pin: true,
          scrub: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const p = self.progress;
            targetScroll = p;
            setScrollPercent(Math.round(p * 100));

            const o1 = p < 0.24 ? 1 : Math.max(0, 1 - (p - 0.24) / 0.09);
            const y1 = p < 0.24 ? 0 : Math.min(20, ((p - 0.24) / 0.09) * 20);

            let o2 = 0;
            let y2 = 20;
            if (p >= 0.3 && p <= 0.66) {
              if (p < 0.38) {
                const t = (p - 0.3) / 0.08;
                o2 = t;
                y2 = (1 - t) * 20;
              } else if (p <= 0.57) {
                o2 = 1;
                y2 = 0;
              } else {
                const t = (p - 0.57) / 0.09;
                o2 = Math.max(0, 1 - t);
                y2 = -16 * t;
              }
            }

            let o3 = 0;
            let y3 = 20;
            if (p >= 0.64) {
              if (p < 0.74) {
                const t = (p - 0.64) / 0.1;
                o3 = t;
                y3 = (1 - t) * 20;
              } else {
                o3 = 1;
                y3 = 0;
              }
            }

            if (beat1Ref.current) {
              beat1Ref.current.style.opacity = o1.toFixed(3);
              beat1Ref.current.style.transform = `translate3d(0, ${y1.toFixed(1)}px, 0)`;
            }
            if (beat2Ref.current) {
              beat2Ref.current.style.opacity = o2.toFixed(3);
              beat2Ref.current.style.transform = `translate3d(0, ${y2.toFixed(1)}px, 0)`;
            }
            if (beat3Ref.current) {
              beat3Ref.current.style.opacity = o3.toFixed(3);
              beat3Ref.current.style.transform = `translate3d(0, ${y3.toFixed(1)}px, 0)`;
            }
          },
        });
      }, section);
    }

    const onMotionChange = (e: MediaQueryListEvent) => {
      setReducedMotion(e.matches);
      targetScroll = e.matches ? 1 : 0;
      dampedScroll = targetScroll;
    };
    mq.addEventListener('change', onMotionChange);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      section.removeEventListener('pointermove', onPointerMove);
      section.removeEventListener('pointerleave', onPointerLeave);
      ro.disconnect();
      window.removeEventListener('orientationchange', onResize);
      mq.removeEventListener('change', onMotionChange);
      gsapCtx?.revert();

      disposeObject3DTree(stageGroup);
      disposeObject3DTree(studentRig.root);
      disposeObject3DTree(robotRig.root);
      disposeObject3DTree(sparkGroup);
      mats.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      aria-label="SPARK introduction"
      className="relative h-[100svh] w-full overflow-hidden bg-[#D95427]"
    >
      {/* Dedicated WebGL Mount Container */}
      <div ref={canvasMountRef} className="absolute inset-0 h-full w-full" />

      {/* Editorial Headline Overlay (Top Left — open terracotta safe zone) */}
      <div className="pointer-events-none relative z-10 mx-auto max-w-6xl px-6 pt-5 sm:pt-7 md:px-12 md:pt-[clamp(1.25rem,3.5svh,2.25rem)]">
        <div className="max-w-[270px] sm:max-w-[330px] md:max-w-[380px]">
          {reducedMotion ? (
            <div className="flex flex-col gap-1.5 md:gap-2">
              <h1 className="font-display text-[clamp(2rem,min(4.8vw,6.2svh),3.8rem)] font-bold leading-[0.98] tracking-[-0.03em] text-[#111314]">
                Your curiosity. Your journey. SPARK.
              </h1>
              <p className="text-[clamp(0.95rem,1.7vw,1.25rem)] font-medium leading-snug tracking-[-0.01em] text-[#111314]/90">
                An AI discovery companion
                <br />
                — without guessing.
              </p>
            </div>
          ) : (
            <div className="relative min-h-[120px] md:min-h-[136px]">
              <div
                ref={beat1Ref}
                className="absolute inset-x-0 top-0"
                style={{ willChange: 'transform, opacity' }}
              >
                <h1 className="font-display text-[clamp(2.25rem,min(5.8vw,7.6svh),4.4rem)] font-bold leading-[0.95] tracking-[-0.03em] text-[#111314]">
                  Your curiosity.
                </h1>
              </div>

              <div
                ref={beat2Ref}
                className="absolute inset-x-0 top-0 opacity-0"
                style={{ willChange: 'transform, opacity' }}
              >
                <p className="font-display text-[clamp(2.25rem,min(5.8vw,7.6svh),4.4rem)] font-bold leading-[0.95] tracking-[-0.03em] text-[#111314]">
                  Your journey.
                </p>
              </div>

              <div
                ref={beat3Ref}
                className="absolute inset-x-0 top-0 opacity-0"
                style={{ willChange: 'transform, opacity' }}
              >
                <p className="font-display text-[clamp(2.25rem,min(5.8vw,7.6svh),4.4rem)] font-bold leading-[0.95] tracking-[-0.03em] text-[#111314]">
                  SPARK.
                </p>
                <p className="mt-2 text-[clamp(0.95rem,min(1.8vw,2.3svh),1.25rem)] font-medium leading-[1.32] tracking-[-0.01em] text-[#111314] md:mt-2.5">
                  An AI discovery companion
                  <br />
                  — without guessing.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom-right live scroll indicator */}
      <div
        aria-live="polite"
        className="pointer-events-none absolute right-5 bottom-5 z-10 rounded-full bg-[#fbf7ee]/90 px-3 py-1 font-mono text-xs font-semibold tabular-nums tracking-wide text-[#111314]"
      >
        {`${scrollPercent}%`}
      </div>
    </section>
  );
};
