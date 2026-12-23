import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const ivory = 0xefece2;
const silver = 0xa4afba;
const seam = 0x394658;
const graphite = 0x172333;
const amber = 0xed8233;

function joint(parent, x, y, z) {
  const node = new THREE.Group();
  node.position.set(x, y, z);
  parent.add(node);
  return node;
}

// The visor reflects the bright limb below the observer and the key above it.
// Evaluate in view space so the glint travels as the helmet turns.
function visor() {
  return new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), new THREE.ShaderMaterial({
    uniforms: { sunlight: { value: 1 }, earth: { value: 0 } },
    vertexShader: `
      varying vec3 n, eye;
      void main() {
        vec4 p = modelViewMatrix * vec4(position, 1.);
        n = normalMatrix * normal;
        eye = -p.xyz;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      uniform float sunlight, earth;
      varying vec3 n, eye;
      void main() {
        vec3 normal = normalize(n), v = normalize(eye);
        vec3 r = reflect(-v, normal);
        float h = r.y + 0.24 - 0.21 * earth + r.x * 0.16 + r.x * r.x * 0.21;
        float rim = pow(1. - clamp(dot(normal, v), 0., 1.), 2.);
        float blur = clamp(fwidth(h), .015, .16);
        vec3 gold = vec3(1., 0.45, 0.085);
        vec3 c = vec3(0.055, 0.016, 0.008) + gold * (0.15 + 0.42 * r.x + 0.4 * r.y);
        c = mix(max(c, vec3(0.018, 0.01, 0.008)), vec3(0.19, 0.075, 0.032)
          + gold * exp(2.5 * h), 1. - smoothstep(-blur, blur, h));
        c += vec3(1., .8, .43) * exp(-30. * abs(h));
        c *= .38 + .62 * sunlight;
        float clouds = .5 + .5 * sin(31. * h + 3. * sin(9. * r.x + 4. * r.z));
        c += vec3(.12, .32, .6) * earth * exp(-6. * abs(h + .18)) * (.8 + .4 * clouds);
        c += vec3(.34, .65, .91) * earth * exp(-abs(h) / blur) * .035 / blur;
        float sun = max(dot(r, normalize(vec3(.83, .54, .33))), 0.);
        c += gold * (rim + pow(sun, 12.)) + sunlight * vec3(3., 2.6, 2.) * pow(sun, 155.);
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
}

export function eva() {
  const root = new THREE.Group();
  const body = joint(root, 0, 0, 0);
  const head = joint(body, 0, 0.765, 0.016);
  body.rotation.set(0.1, -0.64, 0.31, "ZYX");
  const suit = new THREE.MeshStandardMaterial({ vertexColors: true });
  // Carry the finish per vertex so cloth and metal can share a joint's draw call.
  suit.onBeforeCompile = shader => {
    shader.vertexShader = `attribute vec2 finish; varying vec2 vFinish;
      ${shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvFinish = finish;")}`;
    shader.fragmentShader = `varying vec2 vFinish;
      ${shader.fragmentShader
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor = vFinish.x;")
        .replace("#include <metalnessmap_fragment>", "float metalnessFactor = vFinish.y;")}`;
  };
  const batches = new Map();
  function part(node, geometry, tint, x, y, z, roll = 0) {
    const shape = geometry.index ? geometry.toNonIndexed() : geometry;
    shape.rotateZ(roll).translate(x, y, z);
    const count = shape.attributes.position.count;
    const colors = new Float32Array(count * 3);
    const color = new THREE.Color(tint);
    const finish = new THREE.BufferAttribute(new Float32Array(count * 2), 2);
    const alloy = tint === silver || tint === graphite;
    const enamel = tint === amber || node === head;
    for (let i = 0; i < count; i++) {
      color.toArray(colors, 3 * i);
      finish.setXY(i, alloy ? .34 : enamel ? .39 : .83, alloy ? .58 : .03);
    }
    shape.setAttribute("finish", finish);
    shape.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    if (!batches.has(node)) batches.set(node, []);
    batches.get(node).push(shape);
    return shape;
  }
  function pad(node, tint, x, y, z, w, h, d, roll) {
    part(node, new THREE.SphereGeometry(1, 16, 10).scale(w, h, d), tint, x, y, z, roll);
  }
  function box(node, tint, x, y, z, w, h, d, radius = 0.008, roll) {
    part(node, new RoundedBoxGeometry(w, h, d, 1, radius), tint, x, y, z, roll);
  }
  function band(node, tint, y, radius, thickness, depth = 1) {
    const ring = new THREE.CylinderGeometry(radius, radius, thickness, 20);
    part(node, ring.scale(1, 1, depth), tint, 0, y, 0);
  }
  function folds(node, y, length, radius, count) {
    const profile = [];
    for (let i = 0; i <= count * 4; i++) {
      const t = i / (count * 4);
      const ripple = Math.cos(i * Math.PI / 2) * (0.74 + 0.26 * Math.cos(t * 8));
      profile.push(new THREE.Vector2(radius * (0.93 + t * 0.1 - ripple * 0.055), t * length));
    }
    // Bias each crease diagonally and shade the compressed cloth in the valleys.
    const cloth = new THREE.LatheGeometry(profile, 18);
    const { position, uv } = cloth.attributes;
    for (let i = 0; i < position.count; i++) {
      const a = 2 * Math.PI * uv.getX(i);
      const t = uv.getY(i);
      const warp = Math.sin(3 * a + t * 7) + 0.55 * Math.sin(5 * a - t * 12);
      const pinch = 1 + 0.036 * warp + 0.022 * Math.sin(a * 2 - t * 4) * Math.cos(t * count * Math.PI);
      const shift = Math.sin(t * Math.PI) * (warp + Math.sin(a + 3 * t)) * length / count * 0.31;
      position.setXYZ(i, position.getX(i) * pinch, position.getY(i) + shift, position.getZ(i) * pinch);
    }
    cloth.computeVertexNormals();
    // The lathe duplicates the longitudinal seam for UVs. Keep its lighting continuous.
    const normals = cloth.attributes.normal;
    const average = new THREE.Vector3();
    const last = new THREE.Vector3();
    for (let i = 0; i < profile.length; i++) {
      const end = normals.count - profile.length + i;
      average.fromBufferAttribute(normals, i).add(last.fromBufferAttribute(normals, end)).normalize();
      normals.setXYZ(i, average.x, average.y, average.z);
      normals.setXYZ(end, average.x, average.y, average.z);
    }
    const { color, uv: coords } = part(node, cloth, ivory, 0, y - length, 0).attributes;
    for (let i = 0; i < color.count; i++) {
      const compression = Math.cos(coords.getY(i) * count * 2 * Math.PI);
      const shade = 0.77 - 0.23 * compression;
      color.setXYZ(i, color.getX(i) * shade, color.getY(i) * shade, color.getZ(i) * shade);
    }
  }

  // Life support pack, pressure vessel and chest controls.
  box(body, seam, 0, 0.32, -0.214, 0.49, 0.74, 0.255, 0.052);
  box(body, silver, 0, 0.33, -0.25, 0.51, 0.68, 0.232, 0.04);
  box(body, ivory, 0, 0.59, -0.248, 0.52, 0.19, 0.246, 0.035);
  box(body, ivory, 0, 0.284, 0, 0.497, 0.533, 0.371, 0.134);
  pad(body, silver, 0, 0.008, 0, 0.25, 0.17, 0.176);
  band(body, seam, 0.072, 0.26, 0.054, 0.734);
  box(body, silver, 0, 0.347, 0.178, 0.323, 0.213, 0.115, 0.03);
  box(body, graphite, 0, 0.35, 0.23, 0.281, 0.145, 0.033);
  box(body, 0x6cddfc, -0.049, 0.37, 0.248, 0.129, 0.048, 0.008);
  for (let i = -2; i <= 2; i++)
    box(body, i === 2 ? amber : silver, i * 0.047, 0.315, 0.25, 0.028, 0.016, 0.013);

  // A guarded oxygen gauge, shoulder harness and webbing loops on the pack.
  pad(body, silver, 0.076, 0.369, 0.248, 0.035, 0.035, 0.012);
  pad(body, amber, 0.076, 0.369, 0.257, 0.024, 0.024, 0.006);
  box(body, graphite, 0.081, 0.375, 0.264, 0.007, 0.028, 0.004, 0.002, -0.62);
  for (const side of [-1, 1]) {
    box(body, seam, side * 0.15, 0.461, 0.149, 0.042, 0.157, 0.033, 0.009, side * 0.45);
    box(body, amber, side * 0.169, 0.489, 0.166, 0.054, 0.033, 0.014, 0.005, side * 0.45);
    box(body, ivory, side * 0.25, 0.305, -0.258, 0.049, 0.33, 0.161, 0.016);
    for (let i = 0; i < 5; i++)
      box(body, seam, side * 0.275, 0.39 - i * 0.035, -0.26, 0.007, 0.014, 0.114);
  }
  part(body, new THREE.TorusGeometry(0.044, 0.009, 6, 16), amber, 0.26, 0.066, -0.227);
  band(body, graphite, 0.539, 0.201, 0.052);
  band(body, silver, 0.571, 0.217, 0.033);
  pad(head, ivory, 0, 0, 0, 0.246, 0.245, 0.237);
  pad(head, seam, 0, -0.006, 0.071, 0.234, 0.209, 0.207);
  pad(head, graphite, 0, -0.008, 0.094, 0.226, 0.194, 0.193);
  const glass = visor();
  glass.scale.set(0.217, 0.179, 0.181);
  glass.position.set(0, -0.009, 0.122);
  head.add(glass);

  const limbs = [];
  for (const side of [-1, 1]) {
    box(head, silver, side * 0.226, 0.042, 0.014, 0.068, 0.153, 0.125, 0.024);
    box(head, graphite, side * 0.222, 0.071, 0.08, 0.055, 0.061, 0.023);
    pad(head, 0xc5f5ff, side * 0.222, 0.071, 0.091, 0.021, 0.021, 0.007);
    pad(body, graphite, side * 0.144, 0.134, 0.158, 0.049, 0.049, 0.038);
    pad(body, silver, side * 0.144, 0.134, 0.184, 0.033, 0.033, 0.023);
    const hose = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.144, 0.134, 0.194),
      new THREE.Vector3(side * 0.227, 0.03, 0.202),
      new THREE.Vector3(side * 0.29, 0.02, 0),
      new THREE.Vector3(side * 0.224, 0.169, -0.23),
    ]);
    part(body, new THREE.TubeGeometry(hose, 20, 0.018, 8), silver, 0, 0, 0);

    for (let i = 1; i < 11; i++) {
      const t = i / 11;
      const cuff = new THREE.CylinderGeometry(0.021, 0.021, 0.013, 8);
      cuff.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 1, 0), hose.getTangentAt(t)));
      const p = hose.getPointAt(t);
      part(body, cuff, i === 1 ? amber : seam, p.x, p.y, p.z);
    }

    const arm = joint(body, side * 0.266, 0.417, 0);
    const elbow = joint(arm, 0, -0.316, 0);
    const wrist = joint(elbow, 0, -0.276, 0);
    pad(arm, seam, 0, 0, 0, 0.116, 0.109, 0.121);
    folds(arm, 0.028, 0.122, 0.119, 3);
    box(arm, silver, side * 0.084, -0.013, 0.054, 0.067, 0.12, 0.117, 0.028, side * 0.15);
    box(arm, seam, side * 0.115, -0.014, 0.055, 0.012, 0.074, 0.079);
    band(arm, seam, -0.092, 0.113, 0.036);
    folds(arm, -0.109, 0.177, 0.1, 5);
    band(arm, amber, -0.146, 0.109, 0.04);
    pad(elbow, silver, 0, 0, 0, 0.096, 0.107, 0.098);
    folds(elbow, -0.047, 0.186, 0.092, 6);
    band(elbow, graphite, -0.247, 0.089, 0.048);
    band(elbow, amber, -0.252, 0.091, 0.017);
    if (side > 0) {
      box(elbow, silver, 0, -0.15, 0.084, 0.131, 0.132, 0.043, 0.014);
      box(elbow, graphite, 0, -0.15, 0.107, 0.112, 0.102, 0.014);
      box(elbow, 0x86defb, 0, -0.137, 0.115, 0.081, 0.043, 0.006);
      box(elbow, amber, 0.03, -0.182, 0.115, 0.025, 0.014, 0.007);
    }
    pad(wrist, ivory, 0, -0.06, 0, 0.077, 0.092, 0.052);
    pad(wrist, silver, side * 0.071, -0.074, 0.024, 0.027, 0.063, 0.028, side * 0.56);
    for (let i = 0; i < 4; i++) {
      const x = i - 1.5;
      const length = 0.067 - 0.008 * x * x + side * x * 0.004;
      const curl = 0.015 + (1.5 - side * x) * 0.006;
      pad(wrist, ivory, x * 0.035, -0.133, curl * 0.48, 0.021, length, 0.025, x * 0.115);
      pad(wrist, seam, x * 0.039, -0.123 - length, curl, 0.019, 0.028, 0.022);
    }

    const thigh = joint(body, side * 0.128, -0.047, 0);
    const knee = joint(thigh, 0, -0.425, 0);
    const boot = joint(knee, 0, -0.394, 0);
    folds(thigh, 0, 0.39, 0.133, 7);
    box(thigh, ivory, 0, -0.201, 0.104, 0.195, 0.186, 0.093, 0.028);
    box(thigh, silver, 0, -0.156, 0.15, 0.193, 0.048, 0.016);
    band(thigh, seam, -0.365, 0.128, 0.044);
    pad(knee, silver, 0, 0, 0, 0.123, 0.13, 0.126);
    box(knee, ivory, 0, -0.012, 0.095, 0.185, 0.162, 0.081, 0.036);
    folds(knee, -0.077, 0.27, 0.117, 7);
    band(knee, amber, -0.172, 0.125, 0.041);
    band(knee, graphite, -0.356, 0.116, 0.055);
    box(boot, ivory, 0, -0.034, 0.048, 0.227, 0.203, 0.35, 0.062);
    box(boot, seam, 0, -0.12, 0.048, 0.238, 0.058, 0.359, 0.022);
    for (let i = -2; i <= 2; i++)
      box(boot, graphite, 0, -0.151, 0.048 + i * 0.065, 0.22, 0.017, 0.04);
    limbs.push({ side, arm, elbow, wrist, thigh, knee, boot });
  }

  // Keep one draw per moving segment, regardless of the number of fittings.
  for (const [node, shapes] of batches)
    node.add(new THREE.Mesh(mergeGeometries(shapes), suit));
  batches.clear();

  const clip = new THREE.Vector3(0.304, 0.066, -0.227);
  const anchor = clip.clone().applyEuler(body.rotation);
  function cable(sag, sway, tension = 0) {
    const path = new THREE.CatmullRomCurve3([
      anchor,
      new THREE.Vector3(0.69 + sway, -0.191 + sag + 0.19 * tension, -0.36),
      new THREE.Vector3(1.24 + sag, 0.105 + sway + 0.12 * tension, -0.46 + sway),
      new THREE.Vector3(1.65 - sway, 0.54 - sag - 0.09 * tension, -0.4),
      new THREE.Vector3(2.36, 0.72, -0.21),
      new THREE.Vector3(6, 0.83, -0.21),
    ]);
    return new THREE.TubeGeometry(path, 80, .012, 7);
  }
  // Phase-shifted bends send a ripple along the line while both ends stay pinned.
  const rope = cable(0, 0);
  const bends = [cable(0.064, 0), cable(0, 0.049), cable(0, 0, 1)];
  for (const key of ["position", "normal"])
    rope.morphAttributes[key] = bends.map(bend => bend.attributes[key]);
  const braid = new THREE.BufferAttribute(new Float32Array(rope.attributes.uv.count * 3), 3);
  const yarn = new THREE.Color();
  for (let i = 0; i < braid.count; i++) {
    const along = rope.attributes.uv.getX(i);
    const stripe = (along * 8 + rope.attributes.uv.getY(i)) % 1;
    yarn.setHex(along < .026 ? graphite : stripe < .23 ? amber : ivory);
    braid.setXYZ(i, yarn.r, yarn.g, yarn.b);
  }
  rope.setAttribute("color", braid);
  const tether = new THREE.Mesh(rope, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .57 }));
  root.add(tether);

  function update(time, wave, light = 1, earth = 0, capture = 0) {
    glass.material.uniforms.sunlight.value = light;
    glass.material.uniforms.earth.value = earth;
    const drift = Math.sin(time * 0.72);
    // Stagger the pull and the body's follow-through in capture space so reverse scroll retraces it.
    const pull = THREE.MathUtils.smoothstep(capture, 0.24, 0.8);
    const settle = THREE.MathUtils.smoothstep(capture, 0.52, 1);
    const tug = pull - settle;
    body.rotation.z = 0.31 + 0.024 * drift - 0.052 * wave + 0.074 * tug;
    body.position.copy(clip).applyEuler(body.rotation).negate().add(anchor);
    head.rotation.set(0.076 + 0.043 * drift - 0.065 * tug,
      -0.075 + 0.085 * Math.sin(time * 0.54) + 0.36 * wave + 0.21 * capture, -0.11);
    tether.morphTargetInfluences[0] = Math.sin(time * 0.57 - 1);
    tether.morphTargetInfluences[1] = Math.cos(time * 0.57 - 1);
    tether.morphTargetInfluences[2] = 0.75 * pull - 0.45 * settle;
    head.rotation.z += 0.095 * wave;
    for (const { side, arm, elbow, wrist, thigh, knee, boot } of limbs) {
      const left = side < 0;
      const lift = left ? wave : 0;
      const lag = Math.sin(time * 0.72 - side * 1.4);
      arm.rotation.set((left ? -0.41 : 0.28) + 0.09 * lag - 0.09 * tug, 0, side * ((left ? 0.82 : 0.38) + 0.09 * drift + 0.66 * lift));
      elbow.rotation.set(left ? -0.52 + 0.39 * lift : -1.14 + 0.12 * lag, 0, left ? -0.73 - lift * 0.64 : -0.58 + 0.1 * lag);
      wrist.rotation.set(-0.18 + 0.12 * lag + 0.22 * lift, -side * 0.34 * (1 - lift) + 0.47 * lift, 0.1 * drift + lift * 0.35 * Math.sin(time * 5.2));
      thigh.rotation.set((left ? -1.22 : -0.42) + 0.08 * drift, side * 0.22 - 0.084 * wave, side * ((left ? 0.44 : 0.09) + 0.06 * lag));
      knee.rotation.x = (left ? 1.68 : 1.08) + 0.12 * lag + 0.09 * tug;
      boot.rotation.set(0.11 + 0.09 * Math.sin(time * 0.72 - side * 2), side * 0.17, 0);
    }
  }
  update(0, 0);
  return { root, update };
}
