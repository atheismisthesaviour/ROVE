import * as THREE from 'three';
import { SparkMaterialSet } from './materials';

export interface StudentRig {
  root: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  browL: THREE.Mesh;
  browR: THREE.Mesh;
  mouthWarm: THREE.Group;
  mouthGrin: THREE.Group;
  armL: THREE.Group;
  shoulderR: THREE.Group;
  elbowR: THREE.Group;
  wristR: THREE.Group;
  thumbR: THREE.Group;
  fingersR: THREE.Group;
}

export interface RobotRig {
  root: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  chestCore: THREE.Mesh;
  opticIdle: THREE.Mesh;
  opticHappy: THREE.Mesh;
  armL: THREE.Group;
  shoulderR: THREE.Group;
  elbowR: THREE.Group;
  wristR: THREE.Group;
  thumbR: THREE.Group;
  fingersR: THREE.Group;
}

export interface SparkParticleField {
  stars: THREE.InstancedMesh;
  orbs: THREE.InstancedMesh;
  handGlow: THREE.PointLight;
  seeds: {
    angle: number;
    radius: number;
    heightBias: number;
    speed: number;
    phase: number;
    scale: number;
  }[];
  update: (handshakeStrength: number, elapsed: number, center: THREE.Vector3) => void;
}

const _dummy = new THREE.Object3D();
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _vecC = new THREE.Vector3();

function smoothstep(e0: number, e1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

function enableShadows(group: THREE.Object3D) {
  group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
}

function solveArmPose(
  shoulderPos: THREE.Vector3,
  targetWristWorld: THREE.Vector3,
  upperLen: number,
  lowerLen: number,
  outUpperDir: THREE.Vector3,
  outLowerDir: THREE.Vector3
) {
  _vecA.copy(targetWristWorld).sub(shoulderPos);
  const rawDist = _vecA.length();
  const maxReach = (upperLen + lowerLen) * 0.99;
  const dist = Math.max(0.12, Math.min(maxReach, rawDist));

  if (rawDist > 0.0001) {
    _vecA.divideScalar(rawDist);
  } else {
    _vecA.set(0, -1, 0);
  }

  const cosA = THREE.MathUtils.clamp(
    (upperLen * upperLen + dist * dist - lowerLen * lowerLen) / (2 * upperLen * dist),
    -1,
    1
  );
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));

  // Gentle outward-downward elbow bend so arms relax naturally at sides & during handshake
  _vecB.set(0, -1, 0.22).normalize();
  const dot = _vecB.dot(_vecA);
  _vecB.addScaledVector(_vecA, -dot).normalize();

  outUpperDir
    .copy(_vecA)
    .multiplyScalar(cosA)
    .addScaledVector(_vecB, sinA)
    .normalize();

  _vecC.copy(shoulderPos).addScaledVector(outUpperDir, upperLen);
  outLowerDir.copy(targetWristWorld).sub(_vecC).normalize();
}

/**
 * Smooth tapered spline ribbon/tube builder with twist-free parallel transport frames.
 * Used for Pixar-style sculpted hair locks, curved eyebrows, drawstrings, and contoured straps.
 */
function buildTaperedSplineTube(
  points: THREE.Vector3[],
  radii: number[],
  tubularSegs = 18,
  radialSegs = 10,
  flattenRatio = 1.0
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const tangents: THREE.Vector3[] = [];
  const normals: THREE.Vector3[] = [];
  const binormals: THREE.Vector3[] = [];

  for (let i = 0; i <= tubularSegs; i++) {
    tangents.push(curve.getTangentAt(i / tubularSegs).normalize());
  }

  // Initial normal perpendicular to tangent[0]; binormal = normal × tangent guarantees outward winding
  const ref = Math.abs(tangents[0].y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const n0 = new THREE.Vector3().crossVectors(tangents[0], ref).normalize();
  normals.push(n0);
  binormals.push(new THREE.Vector3().crossVectors(n0, tangents[0]).normalize());

  const q = new THREE.Quaternion();
  for (let i = 1; i <= tubularSegs; i++) {
    q.setFromUnitVectors(tangents[i - 1], tangents[i]);
    const n = normals[i - 1].clone().applyQuaternion(q).normalize();
    normals.push(n);
    binormals.push(new THREE.Vector3().crossVectors(n, tangents[i]).normalize());
  }

  const sampleRadius = (u: number): number => {
    if (radii.length === 1) return radii[0];
    const scaled = u * (radii.length - 1);
    const idx = Math.min(radii.length - 2, Math.floor(scaled));
    const frac = scaled - idx;
    const s = frac * frac * (3 - 2 * frac);
    return THREE.MathUtils.lerp(radii[idx], radii[idx + 1], s);
  };

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= tubularSegs; i++) {
    const u = i / tubularSegs;
    const center = curve.getPointAt(u);
    const r = sampleRadius(u);
    const n = normals[i];
    const b = binormals[i];

    for (let j = 0; j <= radialSegs; j++) {
      const v = j / radialSegs;
      const theta = v * Math.PI * 2;
      const cosT = Math.cos(theta) * r;
      const sinT = Math.sin(theta) * r * flattenRatio;

      positions.push(
        center.x + n.x * cosT + b.x * sinT,
        center.y + n.y * cosT + b.y * sinT,
        center.z + n.z * cosT + b.z * sinT
      );
      uvs.push(v, u);
    }
  }

  const stride = radialSegs + 1;
  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Analytical vertex-sculpted Pixar-style youthful college student head:
 * continuous cheekbones, brow ridge, eye sockets, nose bridge & alae, jawline, chin, and smile pocket.
 */
function buildSculptedStudentHeadGeo(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.125, 52, 40);
  const pos = geo.attributes.position;
  const gauss = (dx: number, dy: number, dz: number, sx: number, sy: number, sz: number) =>
    Math.exp(-((dx * dx) / (sx * sx) + (dy * dy) / (sy * sy) + (dz * dz) / (sz * sz)));

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Youthful slightly elongated oval-heart cranial/facial proportion
    y *= 1.15;
    z *= 0.88;

    // Lower jaw & chin taper: refine width cleanly toward chin
    if (y < 0.01) {
      const jawT = THREE.MathUtils.clamp(-y / 0.14, 0, 1);
      z *= 1.0 - jawT * 0.34;
      if (x > 0) {
        x += jawT * 0.016 * (1 - Math.min(1, Math.abs(z) / 0.085));
      } else {
        // Clean skull curve under occiput into neck
        x += jawT * 0.032;
      }
    }

    // Gentle temple plane flattening above eyes
    if (y > 0.015 && y < 0.09 && Math.abs(z) > 0.065) {
      const tFlat = gauss(x - 0.025, y - 0.048, Math.abs(z) - 0.1, 0.065, 0.04, 0.035);
      z -= Math.sign(z) * tFlat * 0.009;
    }

    // Sculpted zygomatic cheekbones
    const cheekL = gauss(x - 0.086, y + 0.008, z - 0.056, 0.045, 0.03, 0.034);
    const cheekR = gauss(x - 0.086, y + 0.008, z + 0.056, 0.045, 0.03, 0.034);
    const cheek = cheekL + cheekR;
    x += cheek * 0.011;
    z += Math.sign(z) * cheek * 0.006;

    // Soft orbital eye sockets so eyeballs nest naturally beneath brow ridge
    const sockL = gauss(x - 0.105, y - 0.022, z - 0.043, 0.035, 0.024, 0.024);
    const sockR = gauss(x - 0.105, y - 0.022, z + 0.043, 0.035, 0.024, 0.024);
    x -= (sockL + sockR) * 0.016;

    // Subtle brow ridge above sockets
    const browBump =
      gauss(x - 0.108, y - 0.05, z - 0.04, 0.035, 0.015, 0.028) +
      gauss(x - 0.108, y - 0.05, z + 0.04, 0.035, 0.015, 0.028);
    x += browBump * 0.008;

    // Seamless sculpted Pixar nose: bridge + tip + nostril alae
    const noseBridge = gauss(x - 0.108, y - 0.012, z, 0.034, 0.03, 0.014);
    const noseTip = gauss(x - 0.118, y + 0.014, z, 0.034, 0.016, 0.017);
    const noseAla =
      gauss(x - 0.112, y + 0.021, z - 0.014, 0.026, 0.01, 0.009) +
      gauss(x - 0.112, y + 0.021, z + 0.014, 0.026, 0.01, 0.009);
    x += noseBridge * 0.018 + noseTip * 0.028 + noseAla * 0.011;
    z += Math.sign(z) * noseAla * 0.004;

    // Gentle muzzle / smile fullness + chin cleft contour
    const mouthMuzzle = gauss(x - 0.105, y + 0.056, z, 0.04, 0.024, 0.036);
    x += mouthMuzzle * 0.008;

    const chinTip = gauss(x - 0.088, y + 0.108, z, 0.042, 0.024, 0.028);
    x += chinTip * 0.012;

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a closed solid double-walled open hoodie shell wrapping the torso,
 * complete with sculpted chest folds, collar slope, and ribbed hem flare.
 */
function buildSculptedHoodieShellGeo(): THREE.BufferGeometry {
  const radSegs = 34;
  const hSegs = 18;
  const thetaStart = Math.PI * 0.255; // Leave crisp front V-gap for mint tee + zipper plackets
  const thetaSpan = Math.PI * 1.49;
  const wallThick = 0.013;

  const profileRadius = (v: number): number => {
    // v=0 hem (-0.10) -> v=1 shoulders (0.475)
    if (v < 0.16) return THREE.MathUtils.lerp(0.132, 0.122, v / 0.16);
    if (v < 0.65) return THREE.MathUtils.lerp(0.122, 0.144, (v - 0.16) / 0.49);
    return THREE.MathUtils.lerp(0.144, 0.102, (v - 0.65) / 0.35);
  };

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const ringCount = radSegs + 1;
  const heightCount = hSegs + 1;

  const pushShell = (rOffset: number) => {
    for (let iy = 0; iy < heightCount; iy++) {
      const v = iy / hSegs;
      const y = THREE.MathUtils.lerp(-0.1, 0.475, v);
      const baseR = profileRadius(v) + rOffset;

      for (let ix = 0; ix < ringCount; ix++) {
        const u = ix / radSegs;
        const theta = thetaStart + u * thetaSpan;
        // Subtle natural cloth drape ripples around sides & lower back
        const fold =
          Math.sin(theta * 5.0 + v * 3.5) * 0.0038 * (1 - v * 0.55) +
          Math.cos(theta * 3.0 - v * 2.0) * 0.0025;
        const r = baseR + fold;

        // Torso cross-section: deeper front-back (X) slightly trimmer, broader athletic Z shoulders
        const sx = 0.92;
        const sz = THREE.MathUtils.lerp(1.24, 1.44, THREE.MathUtils.smoothstep(v, 0.2, 0.85));

        const x = Math.cos(theta) * r * sx - 0.006;
        const z = Math.sin(theta) * r * sz;

        positions.push(x, y, z);
        uvs.push(u * 2, v * 2);
      }
    }
  };

  // Outer shell (index 0) + inner lining shell (offset by heightCount * ringCount)
  pushShell(0);
  const innerBase = heightCount * ringCount;
  pushShell(-wallThick);

  for (let iy = 0; iy < hSegs; iy++) {
    for (let ix = 0; ix < radSegs; ix++) {
      const a = iy * ringCount + ix;
      const b = (iy + 1) * ringCount + ix;
      const c = (iy + 1) * ringCount + (ix + 1);
      const d = iy * ringCount + (ix + 1);
      // Outer shell outward (+R) winding
      indices.push(a, b, d);
      indices.push(b, c, d);

      const ia = innerBase + a;
      const ib = innerBase + b;
      const ic = innerBase + c;
      const id = innerBase + d;
      // Inner lining inward (-R) winding
      indices.push(ia, id, ib);
      indices.push(ib, id, ic);
    }
  }

  // Cap front vertical opening edges (ix = 0 faces -theta, ix = radSegs faces +theta)
  for (let iy = 0; iy < hSegs; iy++) {
    const o0 = iy * ringCount;
    const o1 = (iy + 1) * ringCount;
    const i0 = innerBase + o0;
    const i1 = innerBase + o1;
    indices.push(o0, i1, o1);
    indices.push(o0, i0, i1);

    const ro0 = iy * ringCount + radSegs;
    const ro1 = (iy + 1) * ringCount + radSegs;
    const ri0 = innerBase + ro0;
    const ri1 = innerBase + ro1;
    indices.push(ro0, ro1, ri1);
    indices.push(ro0, ri1, ri0);
  }

  // Cap bottom hem (iy = 0 faces -Y) & top collar rim (iy = hSegs faces +Y)
  for (let ix = 0; ix < radSegs; ix++) {
    const bo0 = ix;
    const bo1 = ix + 1;
    const bi0 = innerBase + bo0;
    const bi1 = innerBase + bo1;
    indices.push(bo0, bo1, bi1);
    indices.push(bo0, bi1, bi0);

    const to0 = hSegs * ringCount + ix;
    const to1 = hSegs * ringCount + ix + 1;
    const ti0 = innerBase + to0;
    const ti1 = innerBase + to1;
    indices.push(to0, ti1, to1);
    indices.push(to0, ti0, ti1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Rounded-rectangular Path helper for glasses frames & lenses.
 */
function addRoundedRectPath(
  target: THREE.Path,
  cx: number,
  cy: number,
  w: number,
  h: number,
  r: number
) {
  const hw = w / 2;
  const hh = h / 2;
  target.moveTo(cx - hw + r, cy - hh);
  target.lineTo(cx + hw - r, cy - hh);
  target.quadraticCurveTo(cx + hw, cy - hh, cx + hw, cy - hh + r);
  target.lineTo(cx + hw, cy + hh - r);
  target.quadraticCurveTo(cx + hw, cy + hh, cx + hw - r, cy + hh);
  target.lineTo(cx - hw + r, cy + hh);
  target.quadraticCurveTo(cx - hw, cy + hh, cx - hw, cy + hh - r);
  target.lineTo(cx - hw, cy - hh + r);
  target.quadraticCurveTo(cx - hw, cy - hh, cx - hw + r, cy - hh);
}

/**
 * Builds sculpted anatomical human palm mesh via beveled Shape Extrude.
 */
function buildSculptedPalmGeo(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.022, 0.0);
  s.lineTo(0.022, 0.0);
  s.quadraticCurveTo(0.033, -0.028, 0.031, -0.068);
  s.quadraticCurveTo(0.026, -0.084, 0.008, -0.085);
  s.lineTo(-0.022, -0.081);
  s.quadraticCurveTo(-0.031, -0.064, -0.027, -0.028);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.007,
    bevelSegments: 3,
  });
  geo.translate(0, 0, -0.009);
  geo.computeVertexNormals();
  return geo;
}

export function buildStudentRig(mats: SparkMaterialSet): StudentRig {
  const root = new THREE.Group();
  root.name = 'student-rig';

  // Ground Contact Shadow
  const shadowGeo = new THREE.PlaneGeometry(0.64, 0.44);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadow = new THREE.Mesh(shadowGeo, mats.contactShadow);
  shadow.position.set(0, 0.004, 0);
  root.add(shadow);

  // --- Lower Body: Athletic Indigo Jeans with Orange Topstitching + Detailed Sneakers ---
  const legsGroup = new THREE.Group();
  root.add(legsGroup);

  const buildLeg = (zOffset: number, stanceX: number, hasKneeCutout: boolean) => {
    const leg = new THREE.Group();
    leg.position.set(stanceX, 0, zOffset);

    // Sculpted Athletic Sneaker flush at y = 0
    const soleShape = new THREE.Shape();
    soleShape.moveTo(-0.085, -0.044);
    soleShape.lineTo(0.075, -0.048);
    soleShape.quadraticCurveTo(0.125, -0.03, 0.125, 0.0);
    soleShape.quadraticCurveTo(0.125, 0.03, 0.075, 0.048);
    soleShape.lineTo(-0.085, 0.044);
    soleShape.quadraticCurveTo(-0.105, 0, -0.085, -0.044);

    const soleGeo = new THREE.ExtrudeGeometry(soleShape, {
      depth: 0.026,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.004,
      bevelSegments: 2,
    });
    soleGeo.rotateX(-Math.PI / 2);
    const sole = new THREE.Mesh(soleGeo, mats.shoeSole);
    sole.position.set(0.015, 0.005, 0);
    leg.add(sole);

    const upperProfile = [
      new THREE.Vector2(0.046, 0.03),
      new THREE.Vector2(0.052, 0.058),
      new THREE.Vector2(0.044, 0.095),
      new THREE.Vector2(0.034, 0.105),
    ];
    const shoeMain = new THREE.Mesh(new THREE.LatheGeometry(upperProfile, 20), mats.shoeUpper);
    shoeMain.scale.set(1.65, 1, 0.96);
    shoeMain.position.set(0.022, 0.0, 0);
    leg.add(shoeMain);

    const tongue = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.035, 6, 10), mats.shoeSole);
    tongue.position.set(0.045, 0.09, 0);
    tongue.rotation.z = -0.38;
    leg.add(tongue);

    // Sculpted athletic tapered denim pant leg with subtle ankle stack & thigh fullness
    const pantProfile = [
      new THREE.Vector2(0.052, 0.085),
      new THREE.Vector2(0.058, 0.12),
      new THREE.Vector2(0.054, 0.24),
      new THREE.Vector2(0.064, 0.41),
      new THREE.Vector2(0.061, 0.49),
      new THREE.Vector2(0.078, 0.68),
      new THREE.Vector2(0.09, 0.89),
    ];
    const pant = new THREE.Mesh(new THREE.LatheGeometry(pantProfile, 22), mats.jeans);
    leg.add(pant);

    // Orange denim contrast outseam topstitching
    const outSeam = new THREE.Mesh(
      buildTaperedSplineTube(
        [
          new THREE.Vector3(0.0, 0.1, Math.sign(zOffset) * 0.053),
          new THREE.Vector3(0.0, 0.48, Math.sign(zOffset) * 0.061),
          new THREE.Vector3(0.0, 0.88, Math.sign(zOffset) * 0.088),
        ],
        [0.0024, 0.0024, 0.0024],
        12,
        6
      ),
      mats.denimStitch
    );
    leg.add(outSeam);

    // Subtle distressed knee rip showing natural skin & frayed hem on front leg (matching Image 1!)
    if (hasKneeCutout) {
      const slitSkin = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.052, 6, 10), mats.skinShade);
      slitSkin.rotation.x = Math.PI / 2;
      slitSkin.scale.set(0.42, 1, 0.78);
      slitSkin.position.set(0.063, 0.47, 0);
      leg.add(slitSkin);

      const frayTop = new THREE.Mesh(new THREE.CapsuleGeometry(0.004, 0.058, 4, 8), mats.hoodieCream);
      frayTop.rotation.x = Math.PI / 2;
      frayTop.position.set(0.064, 0.483, 0);
      leg.add(frayTop);
    }

    return leg;
  };

  legsGroup.add(buildLeg(0.102, -0.012, true));
  legsGroup.add(buildLeg(-0.102, 0.022, false));

  // Sculpted jeans hip & pelvis with orange pocket and fly contrast stitching (Image 1!)
  const pelvisProfile = [
    new THREE.Vector2(0.132, 0.82),
    new THREE.Vector2(0.134, 0.89),
    new THREE.Vector2(0.122, 0.96),
  ];
  const pelvis = new THREE.Mesh(new THREE.LatheGeometry(pelvisProfile, 24), mats.jeans);
  pelvis.scale.set(0.84, 1, 1.32);
  legsGroup.add(pelvis);

  const stitchCurveR = new THREE.Mesh(
    buildTaperedSplineTube(
      [
        new THREE.Vector3(0.105, 0.955, 0.058),
        new THREE.Vector3(0.075, 0.905, 0.12),
        new THREE.Vector3(0.032, 0.89, 0.165),
      ],
      [0.0025, 0.0025, 0.0025],
      10,
      6
    ),
    mats.denimStitch
  );
  legsGroup.add(stitchCurveR);

  const stitchFly = new THREE.Mesh(
    buildTaperedSplineTube(
      [
        new THREE.Vector3(0.112, 0.955, 0.006),
        new THREE.Vector3(0.114, 0.885, 0.006),
      ],
      [0.0025, 0.0025],
      6,
      6
    ),
    mats.denimStitch
  );
  legsGroup.add(stitchFly);

  // --- Torso Pivot (y = 0.94) ---
  const torso = new THREE.Group();
  torso.position.set(0, 0.94, 0);
  root.add(torso);

  // Mint-Green Combed Cotton T-Shirt with athletic sculpted chest/clavicle contour & drape
  const teeGeo = new THREE.CylinderGeometry(0.108, 0.112, 0.5, 32, 18);
  const tPos = teeGeo.attributes.position;
  for (let i = 0; i < tPos.count; i++) {
    const x0 = tPos.getX(i);
    const y0 = tPos.getY(i); // -0.25 .. 0.25
    const z0 = tPos.getZ(i);
    const v = (y0 + 0.25) / 0.5;
    const radScale =
      v < 0.35
        ? THREE.MathUtils.lerp(1.02, 0.96, v / 0.35)
        : v < 0.78
          ? THREE.MathUtils.lerp(0.96, 1.18, (v - 0.35) / 0.43)
          : THREE.MathUtils.lerp(1.18, 0.82, (v - 0.78) / 0.22);
    const sx = 0.85 * radScale;
    const sz = THREE.MathUtils.lerp(1.22, 1.38, THREE.MathUtils.smoothstep(v, 0.25, 0.8)) * radScale;
    let x = x0 * sx;
    const z = z0 * sz;
    // Gentle athletic chest lift + natural diagonal tee folds
    if (x > 0 && v > 0.38 && v < 0.82) {
      x += Math.sin(((v - 0.38) / 0.44) * Math.PI) * 0.015 * (1 - Math.min(1, Math.abs(z) / 0.14));
    }
    const drape = Math.sin(v * 14 + z * 20) * 0.0022;
    tPos.setXYZ(i, x + drape, y0 + 0.24, z);
  }
  teeGeo.computeVertexNormals();
  const tee = new THREE.Mesh(teeGeo, mats.shirtMint);
  torso.add(tee);

  // Ribbed mint-green crewneck collar
  const teeCollar = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.012, 12, 26), mats.shirtMint);
  teeCollar.rotation.x = Math.PI / 2 + 0.12;
  teeCollar.scale.set(1.08, 1.0, 1.02);
  teeCollar.position.set(0.012, 0.486, 0);
  torso.add(teeCollar);

  // Premium Light Lavender/Off-White Open Zip Hoodie Shell (with real wall thickness & cloth folds)
  const hoodieShell = new THREE.Mesh(buildSculptedHoodieShellGeo(), mats.hoodieCream);
  torso.add(hoodieShell);

  // Ribbed waistband hem cuff along lower hoodie edge
  const hemBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.132, 0.129, 0.046, 30, 1, true, Math.PI * 0.255, Math.PI * 1.49),
    mats.hoodieShadow
  );
  hemBand.scale.set(0.92, 1, 1.24);
  hemBand.position.set(-0.006, -0.078, 0);
  torso.add(hemBand);

  // Twin Sculpted Front Hoodie Lapels curving gently around the chest (zero flat boxy slabs!)
  const buildHoodieLapel = (zSign: number) => {
    const lapelGrp = new THREE.Group();
    const outerPts = [
      new THREE.Vector3(0.108, -0.085, zSign * 0.056),
      new THREE.Vector3(0.118, 0.09, zSign * 0.06),
      new THREE.Vector3(0.124, 0.28, zSign * 0.064),
      new THREE.Vector3(0.084, 0.47, zSign * 0.068),
    ];
    const lapelCord = new THREE.Mesh(
      buildTaperedSplineTube(outerPts, [0.022, 0.025, 0.027, 0.022], 20, 12, 0.48),
      mats.hoodieCream
    );
    lapelGrp.add(lapelCord);

    // Zipper track teeth & matte dark trim along inner lapel edge
    const zipPts = [
      new THREE.Vector3(0.118, -0.082, zSign * 0.044),
      new THREE.Vector3(0.128, 0.09, zSign * 0.048),
      new THREE.Vector3(0.132, 0.28, zSign * 0.05),
      new THREE.Vector3(0.09, 0.468, zSign * 0.056),
    ];
    const zipTrim = new THREE.Mesh(
      buildTaperedSplineTube(zipPts, [0.0055, 0.0055, 0.0055, 0.005], 18, 8),
      mats.hoodieTrim
    );
    lapelGrp.add(zipTrim);

    // Pocket welt detail on lower front panel
    const pocketWelt = new THREE.Mesh(
      buildTaperedSplineTube(
        [
          new THREE.Vector3(0.112, -0.03, zSign * 0.072),
          new THREE.Vector3(0.082, 0.055, zSign * 0.132),
        ],
        [0.007, 0.0065],
        8,
        8
      ),
      mats.hoodieShadow
    );
    lapelGrp.add(pocketWelt);

    return lapelGrp;
  };
  torso.add(buildHoodieLapel(1));
  torso.add(buildHoodieLapel(-1));

  // Tiny metallic zipper slider pull at bottom right placket
  const zipPull = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.02, 0.008), mats.glassesMetal);
  zipPull.position.set(0.125, -0.072, 0.044);
  zipPull.rotation.z = -0.2;
  torso.add(zipPull);

  // Softly Sculpted Multi-Fold Hood resting naturally around neck & shoulders
  const hoodCollarOuter = new THREE.Mesh(
    buildTaperedSplineTube(
      [
        new THREE.Vector3(0.072, 0.475, 0.076),
        new THREE.Vector3(0.005, 0.495, 0.105),
        new THREE.Vector3(-0.082, 0.482, 0.072),
        new THREE.Vector3(-0.106, 0.456, 0.0),
        new THREE.Vector3(-0.082, 0.482, -0.072),
        new THREE.Vector3(0.005, 0.495, -0.105),
        new THREE.Vector3(0.072, 0.475, -0.076),
      ],
      [0.022, 0.036, 0.042, 0.044, 0.042, 0.036, 0.022],
      28,
      14,
      0.72
    ),
    mats.hoodieCream
  );
  torso.add(hoodCollarOuter);

  const hoodInnerFold = new THREE.Mesh(
    buildTaperedSplineTube(
      [
        new THREE.Vector3(0.056, 0.486, 0.068),
        new THREE.Vector3(-0.02, 0.506, 0.084),
        new THREE.Vector3(-0.088, 0.472, 0.0),
        new THREE.Vector3(-0.02, 0.506, -0.084),
        new THREE.Vector3(0.056, 0.486, -0.068),
      ],
      [0.015, 0.024, 0.03, 0.024, 0.015],
      22,
      12,
      0.65
    ),
    mats.hoodieShadow
  );
  torso.add(hoodInnerFold);

  // Draped back cowl fold under hood
  const hoodBackDrape = new THREE.Mesh(
    new THREE.SphereGeometry(0.086, 20, 16),
    mats.hoodieShadow
  );
  hoodBackDrape.scale.set(0.58, 0.52, 1.32);
  hoodBackDrape.position.set(-0.1, 0.445, 0);
  torso.add(hoodBackDrape);

  // Hoodie Drawstrings emerging from tiny collar grommets + bright yellow aglets
  const buildDrawstring = (zSide: number) => {
    const grp = new THREE.Group();
    const grommet = new THREE.Mesh(new THREE.TorusGeometry(0.007, 0.0022, 6, 12), mats.glassesMetal);
    grommet.rotation.y = Math.PI / 2;
    grommet.position.set(0.085, 0.458, zSide * 0.052);
    grp.add(grommet);

    const cord = new THREE.Mesh(
      buildTaperedSplineTube(
        [
          new THREE.Vector3(0.085, 0.456, zSide * 0.052),
          new THREE.Vector3(0.118, 0.37, zSide * 0.056),
          new THREE.Vector3(0.128, 0.255, zSide * 0.051),
        ],
        [0.0044, 0.0046, 0.0044],
        14,
        8
      ),
      mats.hoodieTrim
    );
    grp.add(cord);

    const aglet = new THREE.Mesh(new THREE.CapsuleGeometry(0.0052, 0.016, 4, 8), mats.agletYellow);
    aglet.position.set(0.128, 0.244, zSide * 0.051);
    grp.add(aglet);
    return grp;
  };
  torso.add(buildDrawstring(1));
  torso.add(buildDrawstring(-1));

  // --- Stylish Blue College Backpack with Contoured Straps & Yellow Buckles ---
  const packBodyShape = new THREE.Shape();
  packBodyShape.moveTo(-0.075, -0.17);
  packBodyShape.quadraticCurveTo(-0.145, -0.02, -0.09, 0.165);
  packBodyShape.quadraticCurveTo(-0.04, 0.19, 0.02, 0.175);
  packBodyShape.lineTo(0.022, -0.17);
  packBodyShape.closePath();

  const packBodyGeo = new THREE.ExtrudeGeometry(packBodyShape, {
    depth: 0.245,
    bevelEnabled: true,
    bevelThickness: 0.028,
    bevelSize: 0.024,
    bevelSegments: 4,
  });
  packBodyGeo.center();
  const packMain = new THREE.Mesh(packBodyGeo, mats.strapBlue);
  packMain.position.set(-0.188, 0.255, 0);
  torso.add(packMain);

  // Contrasting darker cobalt bottom/front zip pocket + piping + top grab loop
  const packPocketShape = new THREE.Shape();
  packPocketShape.moveTo(-0.025, -0.09);
  packPocketShape.quadraticCurveTo(-0.068, 0, -0.022, 0.085);
  packPocketShape.lineTo(0.02, 0.085);
  packPocketShape.lineTo(0.02, -0.09);
  packPocketShape.closePath();
  const packPocketGeo = new THREE.ExtrudeGeometry(packPocketShape, {
    depth: 0.195,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 3,
  });
  packPocketGeo.center();
  const packPocket = new THREE.Mesh(packPocketGeo, mats.packBlueDark);
  packPocket.position.set(-0.268, 0.17, 0);
  torso.add(packPocket);

  // Sporty coral-red zipper tab accent & top carry loop
  const zipTab = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.026, 0.018), mats.agletYellow);
  zipTab.position.set(-0.305, 0.23, 0.04);
  zipTab.rotation.z = 0.25;
  torso.add(zipTab);

  const packHandle = new THREE.Mesh(
    buildTaperedSplineTube(
      [
        new THREE.Vector3(-0.165, 0.455, -0.048),
        new THREE.Vector3(-0.185, 0.505, 0.0),
        new THREE.Vector3(-0.165, 0.455, 0.048),
      ],
      [0.011, 0.012, 0.011],
      12,
      8,
      0.6
    ),
    mats.hoodieTrim
  );
  torso.add(packHandle);

  // Ergonomic Padded Blue Straps hugging shoulders + Yellow Buckles + Black Webbing
  const buildBackpackStrap = (zSign: number) => {
    const strapGrp = new THREE.Group();
    const strapCurvePts = [
      new THREE.Vector3(-0.13, 0.445, zSign * 0.088),
      new THREE.Vector3(0.01, 0.508, zSign * 0.122),
      new THREE.Vector3(0.105, 0.395, zSign * 0.132),
      new THREE.Vector3(0.088, 0.215, zSign * 0.136),
    ];
    const padded = new THREE.Mesh(
      buildTaperedSplineTube(strapCurvePts, [0.022, 0.027, 0.026, 0.021], 22, 12, 0.36),
      mats.strapBlue
    );
    strapGrp.add(padded);

    // Subtle darker blue stitched border strip down strap center
    const centerStitch = new THREE.Mesh(
      buildTaperedSplineTube(strapCurvePts, [0.008, 0.009, 0.008, 0.007], 18, 8, 0.45),
      mats.packBlueDark
    );
    centerStitch.position.x = 0.004;
    strapGrp.add(centerStitch);

    // Crisp Yellow Rectangular Buckle Frame
    const buckleShape = new THREE.Shape();
    addRoundedRectPath(buckleShape, 0, 0, 0.032, 0.028, 0.005);
    const buckleHole = new THREE.Path();
    addRoundedRectPath(buckleHole, 0, 0, 0.018, 0.014, 0.003);
    buckleShape.holes.push(buckleHole);

    const buckleGeo = new THREE.ExtrudeGeometry(buckleShape, {
      depth: 0.008,
      bevelEnabled: true,
      bevelThickness: 0.002,
      bevelSize: 0.0018,
      bevelSegments: 2,
    });
    buckleGeo.center();
    const buckle = new THREE.Mesh(buckleGeo, mats.agletYellow);
    buckle.position.set(0.089, 0.218, zSign * 0.14);
    buckle.rotation.set(0, zSign * 0.36, -0.18);
    strapGrp.add(buckle);

    // Black nylon webbing looping smoothly under arms back to lower pack
    const webbing = new THREE.Mesh(
      buildTaperedSplineTube(
        [
          new THREE.Vector3(0.084, 0.21, zSign * 0.136),
          new THREE.Vector3(0.045, 0.125, zSign * 0.142),
          new THREE.Vector3(-0.04, 0.075, zSign * 0.145),
          new THREE.Vector3(-0.145, 0.095, zSign * 0.115),
        ],
        [0.012, 0.012, 0.011, 0.011],
        16,
        8,
        0.34
      ),
      mats.hoodieTrim
    );
    strapGrp.add(webbing);

    return strapGrp;
  };
  torso.add(buildBackpackStrap(1));
  torso.add(buildBackpackStrap(-1));

  // --- Head & Pixar Sculpted Face + Prominent Rectangular Glasses + Pompadour Hair (y = 0.505) ---
  const head = new THREE.Group();
  head.position.set(0.018, 0.505, 0);
  torso.add(head);

  // Smooth contoured athletic neck
  const neckProfile = [
    new THREE.Vector2(0.054, -0.02),
    new THREE.Vector2(0.048, 0.045),
    new THREE.Vector2(0.052, 0.105),
  ];
  const neck = new THREE.Mesh(new THREE.LatheGeometry(neckProfile, 20), mats.skinShade);
  head.add(neck);

  // Continuous vertex-sculpted Pixar head (cheeks, sockets, nose, jaw, chin, brow!)
  const faceCenterY = 0.195;
  const faceMesh = new THREE.Mesh(buildSculptedStudentHeadGeo(), mats.skin);
  faceMesh.position.set(0.014, faceCenterY, 0);
  head.add(faceMesh);

  // Sculpted Ears with subtle inner concha helix
  const buildSculptedEar = (zSign: number) => {
    const earGrp = new THREE.Group();
    earGrp.position.set(-0.016, 0.186, zSign * 0.108);
    earGrp.rotation.y = zSign * -0.24;

    const earShape = new THREE.Shape();
    earShape.moveTo(0, -0.022);
    earShape.quadraticCurveTo(0.018, -0.02, 0.018, 0.008);
    earShape.quadraticCurveTo(0.016, 0.028, 0.0, 0.026);
    earShape.quadraticCurveTo(-0.016, 0.02, -0.013, -0.004);
    earShape.quadraticCurveTo(-0.01, -0.022, 0, -0.022);

    const earGeo = new THREE.ExtrudeGeometry(earShape, {
      depth: 0.008,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.003,
      bevelSegments: 2,
    });
    earGeo.center();
    const outerEar = new THREE.Mesh(earGeo, mats.skin);
    earGrp.add(outerEar);

    const innerEar = new THREE.Mesh(new THREE.SphereGeometry(0.009, 10, 8), mats.skinShade);
    innerEar.scale.set(0.75, 1.1, 0.55);
    innerEar.position.set(0.003, -0.002, zSign * 0.003);
    earGrp.add(innerEar);
    return earGrp;
  };
  head.add(buildSculptedEar(1));
  head.add(buildSculptedEar(-1));

  // Expressive Pixar Eyes nested inside sculpted sockets + eyelids + glossy cornea!
  const buildPixarEye = (zPos: number) => {
    const eyeGrp = new THREE.Group();
    eyeGrp.position.set(0.114, 0.216, zPos);
    eyeGrp.rotation.y = zPos > 0 ? 0.22 : -0.22;

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.021, 18, 14), mats.eyeWhite);
    sclera.scale.set(0.58, 0.88, 1.0);
    eyeGrp.add(sclera);

    // Crisp textured iris disk oriented toward front (+X)
    const irisDisk = new THREE.Mesh(new THREE.CircleGeometry(0.013, 24), mats.eyeIris);
    irisDisk.rotation.y = Math.PI / 2;
    irisDisk.position.set(0.0112, 0.001, 0.001);
    eyeGrp.add(irisDisk);

    // Glossy convex clearcoat cornea dome over sclera + iris for genuine studio catchlights
    const cornea = new THREE.Mesh(new THREE.SphereGeometry(0.014, 16, 12), mats.eyeCornea);
    cornea.scale.set(0.45, 0.92, 0.92);
    cornea.position.set(0.0095, 0.001, 0.001);
    eyeGrp.add(cornea);

    // Sculpted upper eyelid arch + subtle lash line
    const upperLid = new THREE.Mesh(
      buildTaperedSplineTube(
        [
          new THREE.Vector3(0.004, 0.004, -0.019),
          new THREE.Vector3(0.014, 0.017, 0.0),
          new THREE.Vector3(0.004, 0.004, 0.019),
        ],
        [0.0028, 0.0042, 0.0028],
        12,
        8
      ),
      mats.skinShade
    );
    eyeGrp.add(upperLid);

    const lashRim = new THREE.Mesh(
      buildTaperedSplineTube(
        [
          new THREE.Vector3(0.006, 0.002, -0.019),
          new THREE.Vector3(0.0155, 0.0145, 0.0),
          new THREE.Vector3(0.006, 0.002, 0.019),
        ],
        [0.0015, 0.0024, 0.0015],
        12,
        6
      ),
      mats.eyeDark
    );
    eyeGrp.add(lashRim);

    return eyeGrp;
  };
  head.add(buildPixarEye(0.043));
  head.add(buildPixarEye(-0.043));

  // Prominent Black Rectangular Eyeglasses (Image 1!)
  const glassesGrp = new THREE.Group();
  head.add(glassesGrp);

  const buildRectangularFrameRim = (zCenter: number, tiltY: number) => {
    const rimGrp = new THREE.Group();
    rimGrp.position.set(0.136, 0.214, zCenter);
    rimGrp.rotation.y = Math.PI / 2 + tiltY;

    const frameShape = new THREE.Shape();
    addRoundedRectPath(frameShape, 0, 0, 0.068, 0.047, 0.011);
    const lensHole = new THREE.Path();
    addRoundedRectPath(lensHole, 0, 0, 0.055, 0.035, 0.008);
    frameShape.holes.push(lensHole);

    const frameGeo = new THREE.ExtrudeGeometry(frameShape, {
      depth: 0.0055,
      bevelEnabled: true,
      bevelThickness: 0.002,
      bevelSize: 0.0016,
      bevelSegments: 3,
    });
    frameGeo.center();
    rimGrp.add(new THREE.Mesh(frameGeo, mats.glassesFrame));

    const lensShape = new THREE.Shape();
    addRoundedRectPath(lensShape, 0, 0, 0.055, 0.035, 0.008);
    const lensMesh = new THREE.Mesh(new THREE.ShapeGeometry(lensShape), mats.glassesLens);
    rimGrp.add(lensMesh);

    return rimGrp;
  };
  glassesGrp.add(buildRectangularFrameRim(0.047, 0.14));
  glassesGrp.add(buildRectangularFrameRim(-0.047, -0.14));

  // Sculpted rectangular acetate nose bridge + corner silver hinges + curved temples
  const bridge = new THREE.Mesh(
    buildTaperedSplineTube(
      [
        new THREE.Vector3(0.14, 0.223, -0.015),
        new THREE.Vector3(0.144, 0.226, 0.0),
        new THREE.Vector3(0.14, 0.223, 0.015),
      ],
      [0.0042, 0.0048, 0.0042],
      8,
      8,
      0.65
    ),
    mats.glassesFrame
  );
  glassesGrp.add(bridge);

  for (const zSign of [1, -1]) {
    const lug = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.008, 0.009), mats.glassesFrame);
    lug.position.set(0.128, 0.224, zSign * 0.083);
    glassesGrp.add(lug);

    const rivet = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.0035, 0.0025), mats.glassesMetal);
    rivet.position.set(0.132, 0.224, zSign * 0.088);
    glassesGrp.add(rivet);

    const temple = new THREE.Mesh(
      buildTaperedSplineTube(
        [
          new THREE.Vector3(0.128, 0.224, zSign * 0.084),
          new THREE.Vector3(0.06, 0.222, zSign * 0.104),
          new THREE.Vector3(-0.015, 0.214, zSign * 0.108),
          new THREE.Vector3(-0.045, 0.194, zSign * 0.104),
        ],
        [0.0042, 0.0042, 0.0038, 0.0032],
        14,
        8,
        0.55
      ),
      mats.glassesFrame
    );
    glassesGrp.add(temple);
  }

  // Expressive Tapered Curved Eyebrows (animated during scroll)
  const browGeoR = buildTaperedSplineTube(
    [
      new THREE.Vector3(0.014, -0.002, -0.022),
      new THREE.Vector3(0.018, 0.006, 0.0),
      new THREE.Vector3(0.006, -0.002, 0.022),
    ],
    [0.0055, 0.0068, 0.0035],
    12,
    8,
    0.72
  );
  const browR = new THREE.Mesh(browGeoR, mats.hair);
  browR.position.set(0.108, 0.252, 0.044);
  browR.rotation.y = 0.22;
  head.add(browR);

  const browGeoL = buildTaperedSplineTube(
    [
      new THREE.Vector3(0.006, -0.002, -0.022),
      new THREE.Vector3(0.018, 0.006, 0.0),
      new THREE.Vector3(0.014, -0.002, 0.022),
    ],
    [0.0035, 0.0068, 0.0055],
    12,
    8,
    0.72
  );
  const browL = new THREE.Mesh(browGeoL, mats.hair);
  browL.position.set(0.108, 0.252, -0.044);
  browL.rotation.y = -0.22;
  head.add(browL);

  // Charming Sculpted Lips + Natural Smile + Toothy Cheerful Grin on Handshake
  const mouthWarm = new THREE.Group();
  head.add(mouthWarm);

  mouthWarm.add(
    new THREE.Mesh(
      buildTaperedSplineTube(
        [
          new THREE.Vector3(0.114, 0.139, -0.024),
          new THREE.Vector3(0.129, 0.136, 0.0),
          new THREE.Vector3(0.114, 0.139, 0.024),
        ],
        [0.0022, 0.0044, 0.0022],
        14,
        8,
        0.75
      ),
      mats.lip
    )
  );
  mouthWarm.add(
    new THREE.Mesh(
      buildTaperedSplineTube(
        [
          new THREE.Vector3(0.115, 0.137, -0.022),
          new THREE.Vector3(0.128, 0.131, 0.0),
          new THREE.Vector3(0.115, 0.137, 0.022),
        ],
        [0.0018, 0.0046, 0.0018],
        14,
        8,
        0.8
      ),
      mats.lip
    )
  );
  mouthWarm.add(
    new THREE.Mesh(
      buildTaperedSplineTube(
        [
          new THREE.Vector3(0.116, 0.138, -0.023),
          new THREE.Vector3(0.131, 0.133, 0.0),
          new THREE.Vector3(0.116, 0.138, 0.023),
        ],
        [0.0012, 0.002, 0.0012],
        14,
        6
      ),
      mats.mouthInner
    )
  );

  const mouthGrin = new THREE.Group();
  mouthGrin.scale.setScalar(0.001);
  head.add(mouthGrin);

  // Upper & lower smiling lips framing pearly teeth arch (matches Image 1!)
  mouthGrin.add(
    new THREE.Mesh(
      buildTaperedSplineTube(
        [
          new THREE.Vector3(0.11, 0.143, -0.029),
          new THREE.Vector3(0.129, 0.141, 0.0),
          new THREE.Vector3(0.11, 0.143, 0.029),
        ],
        [0.0025, 0.0045, 0.0025],
        16,
        8,
        0.72
      ),
      mats.lip
    )
  );
  mouthGrin.add(
    new THREE.Mesh(
      buildTaperedSplineTube(
        [
          new THREE.Vector3(0.111, 0.141, -0.027),
          new THREE.Vector3(0.127, 0.124, 0.0),
          new THREE.Vector3(0.111, 0.141, 0.027),
        ],
        [0.0022, 0.0052, 0.0022],
        16,
        8,
        0.75
      ),
      mats.lip
    )
  );
  mouthGrin.add(
    new THREE.Mesh(
      buildTaperedSplineTube(
        [
          new THREE.Vector3(0.111, 0.141, -0.025),
          new THREE.Vector3(0.125, 0.131, 0.0),
          new THREE.Vector3(0.111, 0.141, 0.025),
        ],
        [0.0025, 0.0058, 0.0025],
        14,
        8,
        0.65
      ),
      mats.mouthInner
    )
  );
  mouthGrin.add(
    new THREE.Mesh(
      buildTaperedSplineTube(
        [
          new THREE.Vector3(0.113, 0.141, -0.023),
          new THREE.Vector3(0.128, 0.135, 0.0),
          new THREE.Vector3(0.113, 0.141, 0.023),
        ],
        [0.0022, 0.0054, 0.0022],
        14,
        8,
        0.52
      ),
      mats.eyeWhite
    )
  );

  // --- Thick Voluminous Dark Brown Sculpted Pompadour Hair (Image 1!) ---
  // Fitted cranial hair cap with clean hairline, temples, sideburns & tapered nape (NO BOXES!)
  const hairCapGeo = new THREE.SphereGeometry(0.124, 38, 28);
  const hPos = hairCapGeo.attributes.position;
  for (let i = 0; i < hPos.count; i++) {
    let x = hPos.getX(i);
    let y = hPos.getY(i);
    let z = hPos.getZ(i);
    y *= 1.06;
    z *= 0.92;
    // Carve clean front hairline & lower face opening so scalp stays hidden cleanly under hair
    if (x > 0.03 && y < 0.075) {
      x -= 0.038 * THREE.MathUtils.smoothstep(0.075, -0.06, y);
    }
    // Slight tapered sideburns in front of ears
    if (Math.abs(z) > 0.088 && y < 0.02 && y > -0.045 && x > -0.04 && x < 0.04) {
      z += Math.sign(z) * 0.005;
    }
    hPos.setXYZ(i, x, y, z);
  }
  hairCapGeo.computeVertexNormals();
  const hairCap = new THREE.Mesh(hairCapGeo, mats.hair);
  hairCap.position.set(0.002, 0.236, 0);
  head.add(hairCap);

  // Tapered Sideburns & Nape Taper Locks
  for (const zSign of [1, -1]) {
    const sideburn = new THREE.Mesh(
      buildTaperedSplineTube(
        [
          new THREE.Vector3(0.028, 0.275, zSign * 0.104),
          new THREE.Vector3(0.024, 0.232, zSign * 0.108),
          new THREE.Vector3(0.014, 0.188, zSign * 0.104),
        ],
        [0.02, 0.017, 0.007],
        10,
        8,
        0.55
      ),
      mats.hair
    );
    head.add(sideburn);

    const templeLayer = new THREE.Mesh(
      buildTaperedSplineTube(
        [
          new THREE.Vector3(0.065, 0.285, zSign * 0.085),
          new THREE.Vector3(0.012, 0.272, zSign * 0.112),
          new THREE.Vector3(-0.055, 0.238, zSign * 0.105),
        ],
        [0.026, 0.028, 0.012],
        12,
        8,
        0.58
      ),
      mats.hair
    );
    head.add(templeLayer);
  }

  // Sculpted Voluminous Upward-Swept Textured Hair Locks (Pixar clay-groom silhouette matching Image 1!)
  const hairLocks: { pts: [number, number, number][]; radii: number[]; flat?: number }[] = [
    // Iconic Front-Upward Quiff Wave (hero center-front silhouette)
    {
      pts: [
        [0.088, 0.272, 0.005],
        [0.118, 0.312, 0.01],
        [0.105, 0.365, 0.008],
        [0.068, 0.402, 0.004],
      ],
      radii: [0.042, 0.044, 0.028, 0.004],
      flat: 0.62,
    },
    {
      pts: [
        [0.082, 0.278, -0.042],
        [0.112, 0.318, -0.048],
        [0.095, 0.372, -0.036],
        [0.056, 0.404, -0.022],
      ],
      radii: [0.038, 0.04, 0.024, 0.004],
      flat: 0.6,
    },
    {
      pts: [
        [0.082, 0.276, 0.048],
        [0.11, 0.314, 0.056],
        [0.088, 0.362, 0.046],
        [0.048, 0.388, 0.028],
      ],
      radii: [0.036, 0.038, 0.023, 0.004],
      flat: 0.6,
    },
    // Tall Swept Crown Spikes (matching dynamic upward texture in Image 1)
    {
      pts: [
        [0.036, 0.295, 0.015],
        [0.048, 0.352, 0.02],
        [0.026, 0.408, 0.016],
        [-0.005, 0.435, 0.01],
      ],
      radii: [0.046, 0.044, 0.026, 0.004],
      flat: 0.65,
    },
    {
      pts: [
        [0.04, 0.295, -0.035],
        [0.052, 0.348, -0.042],
        [0.032, 0.404, -0.034],
        [-0.002, 0.428, -0.02],
      ],
      radii: [0.042, 0.04, 0.024, 0.004],
      flat: 0.65,
    },
    {
      pts: [
        [-0.008, 0.305, 0.025],
        [-0.018, 0.362, 0.028],
        [-0.042, 0.405, 0.018],
        [-0.072, 0.422, 0.008],
      ],
      radii: [0.045, 0.042, 0.025, 0.004],
      flat: 0.65,
    },
    {
      pts: [
        [-0.012, 0.302, -0.028],
        [-0.026, 0.358, -0.034],
        [-0.054, 0.398, -0.024],
        [-0.084, 0.412, -0.012],
      ],
      radii: [0.043, 0.04, 0.024, 0.004],
      flat: 0.65,
    },
    // Lateral Swept Volume Locks (Right & Left Crest)
    {
      pts: [
        [0.042, 0.295, 0.072],
        [0.036, 0.34, 0.088],
        [0.006, 0.372, 0.078],
        [-0.028, 0.382, 0.054],
      ],
      radii: [0.034, 0.033, 0.021, 0.004],
      flat: 0.6,
    },
    {
      pts: [
        [0.042, 0.295, -0.072],
        [0.036, 0.34, -0.088],
        [0.006, 0.372, -0.078],
        [-0.028, 0.382, -0.054],
      ],
      radii: [0.034, 0.033, 0.021, 0.004],
      flat: 0.6,
    },
    // Front Bangs / Temple Flicks
    {
      pts: [
        [0.072, 0.285, 0.072],
        [0.098, 0.305, 0.084],
        [0.092, 0.335, 0.076],
      ],
      radii: [0.028, 0.024, 0.004],
      flat: 0.55,
    },
    {
      pts: [
        [0.072, 0.285, -0.072],
        [0.098, 0.305, -0.084],
        [0.092, 0.335, -0.076],
      ],
      radii: [0.028, 0.024, 0.004],
      flat: 0.55,
    },
    // Back Crown & Nape Sculpted Layers (visible in side/3-4 profile facing robot!)
    {
      pts: [
        [-0.058, 0.295, 0.015],
        [-0.095, 0.338, 0.018],
        [-0.125, 0.362, 0.012],
      ],
      radii: [0.044, 0.036, 0.004],
      flat: 0.68,
    },
    {
      pts: [
        [-0.062, 0.29, -0.035],
        [-0.098, 0.33, -0.04],
        [-0.128, 0.348, -0.026],
      ],
      radii: [0.04, 0.034, 0.004],
      flat: 0.68,
    },
    {
      pts: [
        [-0.075, 0.262, 0.06],
        [-0.115, 0.278, 0.066],
        [-0.134, 0.288, 0.048],
      ],
      radii: [0.034, 0.028, 0.004],
      flat: 0.62,
    },
    {
      pts: [
        [-0.075, 0.262, -0.06],
        [-0.115, 0.278, -0.066],
        [-0.134, 0.288, -0.048],
      ],
      radii: [0.034, 0.028, 0.004],
      flat: 0.62,
    },
    {
      pts: [
        [-0.085, 0.23, 0.0],
        [-0.118, 0.195, 0.0],
        [-0.105, 0.145, 0.0],
      ],
      radii: [0.055, 0.046, 0.014],
      flat: 0.55,
    },
  ];

  hairLocks.forEach(({ pts, radii, flat = 0.65 }) => {
    const mesh = new THREE.Mesh(
      buildTaperedSplineTube(
        pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
        radii,
        14,
        10,
        flat
      ),
      mats.hair
    );
    head.add(mesh);
  });

  // --- Far/Left Arm Holding Sage & Yellow College Notebook + Black Wristband (z = -0.185) ---
  const armL = new THREE.Group();
  armL.position.set(0.0, 0.425, -0.185);
  torso.add(armL);

  const sleeveLProfile = [
    new THREE.Vector2(0.05, -0.24),
    new THREE.Vector2(0.054, -0.14),
    new THREE.Vector2(0.06, -0.04),
    new THREE.Vector2(0.052, 0.015),
  ];
  const sleeveL = new THREE.Mesh(new THREE.LatheGeometry(sleeveLProfile, 18), mats.hoodieCream);
  sleeveL.rotation.z = 0.14;
  armL.add(sleeveL);

  const cuffL = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.014, 10, 18), mats.hoodieShadow);
  cuffL.rotation.x = Math.PI / 2;
  cuffL.position.set(0.034, -0.232, 0);
  armL.add(cuffL);

  const forearmLProfile = [
    new THREE.Vector2(0.026, -0.12),
    new THREE.Vector2(0.036, 0.02),
    new THREE.Vector2(0.039, 0.12),
  ];
  const forearmL = new THREE.Mesh(new THREE.LatheGeometry(forearmLProfile, 16), mats.skin);
  forearmL.position.set(0.115, -0.238, 0.02);
  forearmL.rotation.z = Math.PI * 0.42;
  armL.add(forearmL);

  const bandL = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.031, 0.024, 14), mats.hoodieTrim);
  bandL.position.set(0.195, -0.22, 0.028);
  bandL.rotation.z = Math.PI * 0.42;
  armL.add(bandL);

  const handL = new THREE.Mesh(buildSculptedPalmGeo(), mats.skin);
  handL.scale.set(0.95, 0.9, 1.0);
  handL.position.set(0.225, -0.21, 0.038);
  handL.rotation.set(0.2, 0.25, Math.PI * 0.42);
  armL.add(handL);

  // Striped Sage & Yellow-Paged College Textbook cradled neatly under left arm (Image 1!)
  const bookGrp = new THREE.Group();
  bookGrp.position.set(0.125, -0.155, -0.028);
  bookGrp.rotation.set(0.08, 0.12, -0.24);
  armL.add(bookGrp);

  const bookCover = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.042), mats.notebookCover);
  bookGrp.add(bookCover);

  const bookPages = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.265, 0.034), mats.notebookPages);
  bookPages.position.set(0.012, 0.008, 0.002);
  bookGrp.add(bookPages);

  // --- Camera-Side Articulated Handshake Arm (3/4 Rolled Sleeve + Sculpted Forearm + Natural Human Hand) ---
  const shoulderR = new THREE.Group();
  shoulderR.position.set(0.0, 0.425, 0.185);
  torso.add(shoulderR);

  // Sculpted 3/4 pushed-up cream-lavender sleeve with natural bicep/elbow folds
  const sleeveRProfile = [
    new THREE.Vector2(0.048, -0.262),
    new THREE.Vector2(0.058, -0.23),
    new THREE.Vector2(0.053, -0.175),
    new THREE.Vector2(0.059, -0.11),
    new THREE.Vector2(0.062, -0.03),
    new THREE.Vector2(0.052, 0.028),
    new THREE.Vector2(0.0, 0.045),
  ];
  const sleeveR = new THREE.Mesh(new THREE.LatheGeometry(sleeveRProfile, 22), mats.hoodieCream);
  shoulderR.add(sleeveR);

  // Double rolled fabric cuffs at elbow
  const cuffBandR1 = new THREE.Mesh(
    new THREE.TorusGeometry(0.051, 0.014, 10, 22),
    mats.hoodieShadow
  );
  cuffBandR1.rotation.x = Math.PI / 2;
  cuffBandR1.position.set(0, -0.245, 0);
  shoulderR.add(cuffBandR1);

  const cuffBandR2 = new THREE.Mesh(
    new THREE.TorusGeometry(0.049, 0.013, 10, 22),
    mats.hoodieCream
  );
  cuffBandR2.rotation.x = Math.PI / 2;
  cuffBandR2.position.set(0, -0.265, 0);
  shoulderR.add(cuffBandR2);

  // Elbow Pivot at y = -0.275
  const elbowR = new THREE.Group();
  elbowR.position.set(0, -0.275, 0);
  shoulderR.add(elbowR);

  // Smooth anatomical sculpted forearm (length = 0.265)
  const forearmRProfile = [
    new THREE.Vector2(0.025, -0.265),
    new THREE.Vector2(0.027, -0.235),
    new THREE.Vector2(0.035, -0.145),
    new THREE.Vector2(0.041, -0.055),
    new THREE.Vector2(0.039, 0.0),
    new THREE.Vector2(0.032, 0.025),
  ];
  const forearmR = new THREE.Mesh(new THREE.LatheGeometry(forearmRProfile, 22), mats.skin);
  elbowR.add(forearmR);

  // Signature Black Woven Wristband at right wrist
  const wristbandR = new THREE.Mesh(
    new THREE.TorusGeometry(0.027, 0.0085, 10, 20),
    mats.hoodieTrim
  );
  wristbandR.rotation.x = Math.PI / 2;
  wristbandR.scale.set(1, 1, 1.45);
  wristbandR.position.set(0, -0.245, 0);
  elbowR.add(wristbandR);

  // Wrist + Anatomically Sculpted 3D Human Hand (beveled palm + 2-segment thumb + curved 2-segment fingers!)
  const wristR = new THREE.Group();
  wristR.position.set(0, -0.265, 0);
  elbowR.add(wristR);

  const palm = new THREE.Mesh(buildSculptedPalmGeo(), mats.skin);
  wristR.add(palm);

  // Thumb Base Pad (Thenar eminence)
  const thenarPad = new THREE.Mesh(new THREE.SphereGeometry(0.019, 12, 10), mats.skin);
  thenarPad.scale.set(0.95, 1.45, 0.72);
  thenarPad.position.set(0.021, -0.034, -0.004);
  wristR.add(thenarPad);

  // Articulated 2-Segment Sculpted Thumb (+X = UP on handshake)
  const thumbR = new THREE.Group();
  thumbR.position.set(0.025, -0.028, 0.004);
  wristR.add(thumbR);

  const thumbMesh = new THREE.Mesh(
    buildTaperedSplineTube(
      [
        new THREE.Vector3(0.0, 0.0, 0.0),
        new THREE.Vector3(0.017, -0.014, -0.004),
        new THREE.Vector3(0.029, -0.034, -0.012),
      ],
      [0.0125, 0.011, 0.0088],
      12,
      10
    ),
    mats.skin
  );
  thumbR.add(thumbMesh);

  // Articulated 4 Graduated Multi-Joint Fingers (curling smoothly inward toward palm -Z!)
  const fingersR = new THREE.Group();
  fingersR.position.set(0, -0.082, 0);
  wristR.add(fingersR);

  const fingerSpecs: [number, number, number, number][] = [
    // xOffset, totalLength, baseRadius, splayZ
    [0.02, 0.068, 0.0092, 0.08],
    [0.006, 0.075, 0.0095, 0.02],
    [-0.008, 0.069, 0.009, -0.03],
    [-0.021, 0.055, 0.008, -0.09],
  ];
  fingerSpecs.forEach(([fx, flen, frad, splay]) => {
    const f = new THREE.Mesh(
      buildTaperedSplineTube(
        [
          new THREE.Vector3(fx, 0.004, 0.0),
          new THREE.Vector3(fx + splay * 0.03, -flen * 0.48, -0.004),
          new THREE.Vector3(fx + splay * 0.05, -flen, -0.015),
        ],
        [frad, frad * 0.88, frad * 0.72],
        12,
        10
      ),
      mats.skin
    );
    fingersR.add(f);
  });

  enableShadows(root);

  return {
    root,
    torso,
    head,
    browL,
    browR,
    mouthWarm,
    mouthGrin,
    armL,
    shoulderR,
    elbowR,
    wristR,
    thumbR,
    fingersR,
  };
}

export function buildRobotRig(mats: SparkMaterialSet): RobotRig {
  const root = new THREE.Group();
  root.name = 'robot-rig';

  const shadowGeo = new THREE.PlaneGeometry(0.6, 0.4);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadow = new THREE.Mesh(shadowGeo, mats.contactShadow);
  shadow.position.set(0, 0.004, 0);
  root.add(shadow);

  // --- Lower Body: Articulated Armored Legs & Feet ---
  const legsGroup = new THREE.Group();
  root.add(legsGroup);

  const buildRobLeg = (zOffset: number, stanceX: number) => {
    const leg = new THREE.Group();
    leg.position.set(stanceX, 0, zOffset);

    const footBase = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.035, 0.095), mats.robotMetal);
    footBase.position.set(0.025, 0.0175, 0);
    leg.add(footBase);

    const toeCap = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.044, 0.09, 6, 12),
      mats.robotCeramic
    );
    toeCap.rotation.z = Math.PI / 2;
    toeCap.position.set(0.03, 0.052, 0);
    leg.add(toeCap);

    const shinProfile = [
      new THREE.Vector2(0.044, 0.065),
      new THREE.Vector2(0.056, 0.24),
      new THREE.Vector2(0.052, 0.44),
    ];
    const shin = new THREE.Mesh(new THREE.LatheGeometry(shinProfile, 16), mats.robotCeramic);
    leg.add(shin);

    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.052, 14, 12), mats.robotMetal);
    knee.position.set(0, 0.46, 0);
    leg.add(knee);

    const thighProfile = [
      new THREE.Vector2(0.052, 0.48),
      new THREE.Vector2(0.072, 0.68),
      new THREE.Vector2(0.078, 0.88),
    ];
    const thigh = new THREE.Mesh(new THREE.LatheGeometry(thighProfile, 18), mats.robotCeramic);
    leg.add(thigh);

    return leg;
  };

  legsGroup.add(buildRobLeg(0.105, 0.02));
  legsGroup.add(buildRobLeg(-0.105, -0.02));

  const pelvis = new THREE.Mesh(
    new THREE.CylinderGeometry(0.115, 0.102, 0.14, 18),
    mats.robotCeramic
  );
  pelvis.scale.set(0.84, 1, 1.28);
  pelvis.position.set(0, 0.89, 0);
  legsGroup.add(pelvis);

  // --- Torso Pivot ---
  const torso = new THREE.Group();
  torso.position.set(0, 0.94, 0);
  root.add(torso);

  for (let i = 0; i < 3; i++) {
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.104 + i * 0.006, 0.098 + i * 0.005, 0.068, 18),
      mats.robotMetal
    );
    seg.scale.set(0.82, 1, 1.18);
    seg.position.set(0, 0.05 + i * 0.072, 0);
    torso.add(seg);
  }

  const chestProfile = [
    new THREE.Vector2(0.105, 0.22),
    new THREE.Vector2(0.145, 0.34),
    new THREE.Vector2(0.138, 0.44),
    new THREE.Vector2(0.078, 0.49),
  ];
  const chest = new THREE.Mesh(new THREE.LatheGeometry(chestProfile, 22), mats.robotCeramic);
  chest.scale.set(0.92, 1, 1.24);
  torso.add(chest);

  const coreRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.028, 0.005, 8, 20),
    mats.robotDarkFrame
  );
  coreRing.rotation.y = Math.PI / 2;
  coreRing.position.set(0.132, 0.36, 0);
  torso.add(coreRing);

  const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.018, 0), mats.robotCyanGlow);
  chestCore.scale.set(0.45, 1.15, 1.0);
  chestCore.position.set(0.136, 0.36, 0);
  torso.add(chestCore);

  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.078, 0.018, 10, 22),
    mats.robotCeramicShade
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.set(-0.005, 0.49, 0);
  torso.add(collar);

  // --- Head & Glossy Visor ---
  const head = new THREE.Group();
  head.position.set(0, 0.51, 0);
  torso.add(head);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.054, 0.11, 14), mats.robotMetal);
  neck.position.set(0, 0.045, 0);
  head.add(neck);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.128, 24, 20), mats.robotCeramic);
  cranium.scale.set(1.06, 1.12, 0.94);
  cranium.position.set(-0.01, 0.195, 0);
  head.add(cranium);

  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.118, 24, 20), mats.robotVisor);
  visor.scale.set(0.92, 1.02, 0.88);
  visor.position.set(0.036, 0.188, 0);
  head.add(visor);

  const buildEarPod = (zSide: number) => {
    const pod = new THREE.Group();
    pod.position.set(-0.025, 0.195, zSide * 0.118);

    const housing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.042, 0.022, 18),
      mats.robotDarkFrame
    );
    housing.rotation.x = Math.PI / 2;
    pod.add(housing);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.026, 0.005, 8, 20),
      mats.robotCyanGlow
    );
    ring.position.z = zSide * 0.012;
    pod.add(ring);
    return pod;
  };
  head.add(buildEarPod(1));
  head.add(buildEarPod(-1));

  // Dual-State Expressive Cyan Optic Eye inside Visor (local -Z maps to camera +Z when rotated PI)
  const opticIdle = new THREE.Mesh(new THREE.SphereGeometry(0.019, 14, 12), mats.robotCyanGlow);
  opticIdle.scale.set(0.35, 1.45, 0.72);
  opticIdle.position.set(0.141, 0.195, -0.022);
  head.add(opticIdle);

  const happyCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.128, 0.183, -0.056),
    new THREE.Vector3(0.144, 0.214, -0.018),
    new THREE.Vector3(0.132, 0.183, 0.024),
  ]);
  const opticHappy = new THREE.Mesh(
    new THREE.TubeGeometry(happyCurve, 16, 0.0075, 8, false),
    mats.robotCyanGlow
  );
  opticHappy.scale.setScalar(0.001);
  head.add(opticHappy);

  // Far-side Idle Arm
  const armL = new THREE.Group();
  armL.position.set(0, 0.43, 0.18);
  torso.add(armL);

  armL.add(new THREE.Mesh(new THREE.SphereGeometry(0.054, 12, 10), mats.robotMetal));
  const uArmL = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.036, 0.24, 14), mats.robotCeramic);
  uArmL.position.set(0, -0.13, 0);
  armL.add(uArmL);

  const lArmL = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.028, 0.24, 14), mats.robotCeramic);
  lArmL.position.set(0.015, -0.37, 0);
  lArmL.rotation.z = 0.08;
  armL.add(lArmL);

  const handL = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.075, 0.045), mats.robotMetal);
  handL.position.set(0.025, -0.51, 0);
  armL.add(handL);

  // Camera-Side Articulated Handshake Arm (local z = -0.18 -> world +Z)
  const shoulderR = new THREE.Group();
  shoulderR.position.set(0, 0.43, -0.18);
  torso.add(shoulderR);

  shoulderR.add(new THREE.Mesh(new THREE.SphereGeometry(0.058, 14, 12), mats.robotMetal));

  const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.064, 14, 12), mats.robotCeramic);
  pauldron.scale.set(0.95, 1.35, 0.88);
  pauldron.position.set(0, -0.05, -0.006);
  shoulderR.add(pauldron);

  const upperArmor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.046, 0.038, 0.21, 16),
    mats.robotCeramic
  );
  upperArmor.position.set(0, -0.155, 0);
  shoulderR.add(upperArmor);

  // Elbow Pivot (y = -0.275)
  const elbowR = new THREE.Group();
  elbowR.position.set(0, -0.275, 0);
  shoulderR.add(elbowR);

  elbowR.add(new THREE.Mesh(new THREE.SphereGeometry(0.04, 14, 12), mats.robotMetal));

  const forearmArmor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.029, 0.24, 16),
    mats.robotCeramic
  );
  forearmArmor.position.set(0, -0.12, 0);
  elbowR.add(forearmArmor);

  const cuffMetal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.031, 0.03, 0.042, 14),
    mats.robotDarkFrame
  );
  cuffMetal.position.set(0, -0.245, 0);
  elbowR.add(cuffMetal);

  const wristR = new THREE.Group();
  wristR.position.set(0, -0.265, 0);
  elbowR.add(wristR);

  const dorsalHand = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.068, 0.024), mats.robotCeramic);
  dorsalHand.position.set(0, -0.036, -0.004);
  wristR.add(dorsalHand);

  const thumbR = new THREE.Group();
  thumbR.position.set(-0.026, -0.024, 0.008);
  wristR.add(thumbR);

  const thumbMesh = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.0095, 0.036, 6, 8),
    mats.robotMetal
  );
  thumbMesh.position.set(-0.016, -0.018, 0);
  thumbMesh.rotation.z = -0.7;
  thumbR.add(thumbMesh);

  const fingersR = new THREE.Group();
  fingersR.position.set(0, -0.072, 0);
  wristR.add(fingersR);

  for (let i = 0; i < 3; i++) {
    const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.0085, 0.054, 6, 8), mats.robotMetal);
    f.position.set((i - 1) * 0.016, -0.027, 0);
    fingersR.add(f);
  }

  enableShadows(root);

  return {
    root,
    torso,
    head,
    chestCore,
    opticIdle,
    opticHappy,
    armL,
    shoulderR,
    elbowR,
    wristR,
    thumbR,
    fingersR,
  };
}

export function buildSparkParticles(mats: SparkMaterialSet): {
  group: THREE.Group;
  controller: SparkParticleField;
} {
  const group = new THREE.Group();

  const starGeo = new THREE.OctahedronGeometry(0.026, 0);
  starGeo.scale(0.65, 1.45, 0.65);

  const orbGeo = new THREE.SphereGeometry(0.016, 10, 8);

  const count = 18;
  const stars = new THREE.InstancedMesh(starGeo, mats.sparkGold, count);
  stars.frustumCulled = false;

  const orbs = new THREE.InstancedMesh(orbGeo, mats.sparkWarmGlow, count);
  orbs.frustumCulled = false;

  const handGlow = new THREE.PointLight(0xffcb78, 0.0, 2.8, 2);
  group.add(stars, orbs, handGlow);

  const seeds = Array.from({ length: count }, (_, i) => ({
    angle: (i / count) * Math.PI * 2 + (i % 3) * 0.35,
    radius: 0.08 + ((i * 37) % 100) / 100 * 0.28,
    heightBias: ((i * 53) % 100) / 100 * 0.42 - 0.06,
    speed: 0.65 + ((i * 19) % 100) / 100 * 0.75,
    phase: i * 1.17,
    scale: 0.65 + ((i * 29) % 100) / 100 * 0.7,
  }));

  const update = (handshakeStrength: number, elapsed: number, center: THREE.Vector3) => {
    const visible = handshakeStrength > 0.02;
    stars.visible = visible;
    orbs.visible = visible;
    handGlow.position.copy(center);
    handGlow.intensity = handshakeStrength * (1.5 + Math.sin(elapsed * 4.5) * 0.25);

    if (!visible) return;

    for (let i = 0; i < count; i++) {
      const s = seeds[i];
      const orbit = s.angle + elapsed * 0.42 * s.speed;
      const lift = ((elapsed * 0.22 * s.speed + s.phase) % 1) * 0.45;
      const rad = s.radius * (0.65 + 0.55 * handshakeStrength);

      _dummy.position.set(
        center.x + Math.cos(orbit) * rad,
        center.y + s.heightBias + lift,
        center.z + Math.sin(orbit) * rad * 0.7
      );
      _dummy.rotation.set(elapsed * s.speed, orbit * 1.4, Math.sin(elapsed + s.phase) * 0.5);
      const pulseScale =
        s.scale *
        handshakeStrength *
        (0.7 + 0.35 * Math.sin(elapsed * 3.8 + s.phase)) *
        (1 - lift * 0.95);
      _dummy.scale.setScalar(Math.max(0.001, pulseScale));
      _dummy.updateMatrix();
      stars.setMatrixAt(i, _dummy.matrix);

      _dummy.scale.setScalar(Math.max(0.001, pulseScale * 1.85));
      _dummy.updateMatrix();
      orbs.setMatrixAt(i, _dummy.matrix);
    }

    stars.instanceMatrix.needsUpdate = true;
    orbs.instanceMatrix.needsUpdate = true;
  };

  return {
    group,
    controller: { stars, orbs, handGlow, seeds, update },
  };
}

const _claspCenter = new THREE.Vector3();
const _studentShoulderWorld = new THREE.Vector3();
const _studentTargetWrist = new THREE.Vector3();
const _robotShoulderWorld = new THREE.Vector3();
const _robotTargetWrist = new THREE.Vector3();
const _dirUpper = new THREE.Vector3();
const _dirLower = new THREE.Vector3();
const _downAxis = new THREE.Vector3(0, -1, 0);
const _quatA = new THREE.Quaternion();
const _quatB = new THREE.Quaternion();
const _invParentQuat = new THREE.Quaternion();

export function applyHandshakeChoreography(
  student: StudentRig,
  robot: RobotRig,
  particles: SparkParticleField,
  t: number,
  elapsed: number
) {
  const reach = smoothstep(0.06, 0.54, t);
  const clasp = smoothstep(0.48, 0.76, t);
  const wave = Math.sin(smoothstep(0.54, 0.96, t) * Math.PI * 2.0) * 0.032 * clasp;
  const idleBreath = Math.sin(elapsed * 1.8) * 0.012;

  // Closer stance (0.76m total span at handshake!) so both arms reach comfortably with bent elbows & locked palms!
  student.root.position.set(THREE.MathUtils.lerp(0.32, 0.37, reach), 0, 0);
  student.root.rotation.y = THREE.MathUtils.lerp(-0.26, -0.14, reach);
  student.torso.rotation.z = THREE.MathUtils.lerp(0.0, -0.06, reach);
  student.torso.position.y = 0.94 + idleBreath * 0.4;
  student.head.rotation.z = THREE.MathUtils.lerp(-0.02, -0.07, clasp);
  student.head.rotation.y = THREE.MathUtils.lerp(-0.04, -0.06, reach);
  student.armL.rotation.z = 0.04 + Math.sin(elapsed * 1.6) * 0.015;

  robot.root.position.set(THREE.MathUtils.lerp(1.18, 1.13, reach), 0, 0);
  robot.root.rotation.y = THREE.MathUtils.lerp(Math.PI + 0.24, Math.PI + 0.14, reach);
  robot.torso.rotation.z = THREE.MathUtils.lerp(0.0, -0.055, reach);
  robot.torso.position.y = 0.94 + idleBreath * 0.35;
  robot.head.rotation.z = THREE.MathUtils.lerp(0.02, -0.08, clasp);
  robot.head.rotation.y = THREE.MathUtils.lerp(0.04, 0.06, reach);
  robot.armL.rotation.z = -0.05 - Math.sin(elapsed * 1.6) * 0.018;

  // Expressive Pixar Smile + Eyebrow Lift & Robot Optic Morph
  const expr = smoothstep(0.34, 0.78, t);
  student.mouthWarm.scale.setScalar(Math.max(0.001, 1 - expr));
  student.mouthGrin.scale.setScalar(Math.max(0.001, expr));
  student.browL.position.y = 0.252 + expr * 0.007;
  student.browR.position.y = 0.252 + expr * 0.007;

  const blink = t < 0.34 && Math.sin(elapsed * 1.1) > 0.97 ? 0.2 : 1.0;
  robot.opticIdle.scale.set(0.35, 1.45 * blink * Math.max(0.001, 1 - expr), 0.72);
  robot.opticHappy.scale.setScalar(Math.max(0.001, expr));
  robot.chestCore.rotation.y = elapsed * 1.2;

  student.root.updateMatrixWorld(true);
  robot.root.updateMatrixWorld(true);

  student.shoulderR.getWorldPosition(_studentShoulderWorld);
  robot.shoulderR.getWorldPosition(_robotShoulderWorld);

  // Natural mid-torso handshake clasp height (y = 1.13) -> upward-angled forearms & zero-gap palm clasp!
  _claspCenter.set(0.75, 1.13 + wave, 0.185);

  // Student wrist closes to x = clasp - 0.036, z = +0.015 (palm overlaps robot palm cleanly)
  _studentTargetWrist.set(
    THREE.MathUtils.lerp(_studentShoulderWorld.x + 0.03, _claspCenter.x - 0.036, reach),
    THREE.MathUtils.lerp(0.84, _claspCenter.y, reach) + Math.sin(reach * Math.PI) * 0.035,
    THREE.MathUtils.lerp(_studentShoulderWorld.z + 0.01, _claspCenter.z + 0.015, reach)
  );

  // Robot wrist closes to x = clasp + 0.036, z = -0.015
  _robotTargetWrist.set(
    THREE.MathUtils.lerp(_robotShoulderWorld.x - 0.03, _claspCenter.x + 0.036, reach),
    THREE.MathUtils.lerp(0.84, _claspCenter.y, reach) + Math.sin(reach * Math.PI) * 0.03,
    THREE.MathUtils.lerp(_robotShoulderWorld.z + 0.01, _claspCenter.z - 0.015, reach)
  );

  // Solve Student Right Arm IK
  solveArmPose(_studentShoulderWorld, _studentTargetWrist, 0.275, 0.265, _dirUpper, _dirLower);
  student.torso.getWorldQuaternion(_invParentQuat).invert();
  _quatA.setFromUnitVectors(_downAxis, _dirUpper);
  student.shoulderR.quaternion.copy(_invParentQuat).multiply(_quatA);

  student.shoulderR.updateMatrixWorld(true);
  student.shoulderR.getWorldQuaternion(_invParentQuat).invert();
  _quatB.setFromUnitVectors(_downAxis, _dirLower);
  student.elbowR.quaternion.copy(_invParentQuat).multiply(_quatB);

  student.wristR.rotation.set(0, THREE.MathUtils.lerp(0, -0.16, reach), THREE.MathUtils.lerp(0, -0.1, reach));
  student.fingersR.rotation.x = THREE.MathUtils.lerp(0.14, 0.88, clasp);
  student.thumbR.rotation.y = THREE.MathUtils.lerp(0, 0.36, clasp);
  student.thumbR.rotation.z = THREE.MathUtils.lerp(0, -0.12, clasp);

  // Solve Robot Arm IK (unchanged robot rig)
  solveArmPose(_robotShoulderWorld, _robotTargetWrist, 0.275, 0.265, _dirUpper, _dirLower);
  robot.torso.getWorldQuaternion(_invParentQuat).invert();
  _quatA.setFromUnitVectors(_downAxis, _dirUpper);
  robot.shoulderR.quaternion.copy(_invParentQuat).multiply(_quatA);

  robot.shoulderR.updateMatrixWorld(true);
  robot.shoulderR.getWorldQuaternion(_invParentQuat).invert();
  _quatB.setFromUnitVectors(_downAxis, _dirLower);
  robot.elbowR.quaternion.copy(_invParentQuat).multiply(_quatB);

  robot.wristR.rotation.set(0, THREE.MathUtils.lerp(0, 0.16, reach), THREE.MathUtils.lerp(0, 0.1, reach));
  robot.fingersR.rotation.x = THREE.MathUtils.lerp(-0.14, -0.82, clasp);
  robot.thumbR.rotation.y = THREE.MathUtils.lerp(0, 0.32, clasp);

  particles.update(clasp, elapsed, _claspCenter);
}

export function disposeObject3DTree(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh || (child as THREE.InstancedMesh).isInstancedMesh) {
      const mesh = child as THREE.Mesh;
      mesh.geometry?.dispose();
    }
  });
}
