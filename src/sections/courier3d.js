import {
  AdditiveBlending, BoxGeometry, BufferGeometry, CylinderGeometry,
  DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PlaneGeometry, ShaderMaterial,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export function courier() {
  const root = new Group();
  const batches = new Map();
  const metal = (color, metalness = 0.52, roughness = 0.41) =>
    new MeshStandardMaterial({ color, metalness, roughness });
  const graphite = metal(0x283344);
  const seam = metal(0x0e1723, 0.24);
  const alloy = metal(0x8292a4);
  const bright = metal(0xc6d3dc, 0.64, 0.29);
  const tile = metal(0xe5e3d9, 0.16, 0.54);
  const ochre = metal(0xe4822d, 0.28);
  const glass = metal(0x174064, 0.56, 0.11);
  glass.envMapIntensity = 1.55;
  glass.emissive.setHex(0x04182d);
  const ice = new MeshBasicMaterial({ color: 0x9aeeff });
  const beacon = new MeshBasicMaterial({ color: 0xffad4a });

  function add(material, geometry) {
    const part = geometry.index ? geometry.toNonIndexed() : geometry;
    part.deleteAttribute("uv");
    if (!batches.has(material)) batches.set(material, []);
    batches.get(material).push(part);
  }

  function box(material, x, y, z, length, height, width, angle = 0) {
    add(material, new BoxGeometry(length, height, width).rotateZ(angle).translate(x, y, z));
  }

  // Each station defines x, center height, half-height, half-beam and lateral offset.
  function hull(material, ...stations) {
    const rings = stations.map(([x, y, h, w, z = 0]) =>
      [[1, .59], [.46, 1], [-.54, 1], [-1, .65],
        [-1, -.65], [-.54, -1], [.46, -1], [1, -.59]]
        .map(([a, b]) => [x, y + a * h, z + b * w]));
    const vertices = [];
    const last = rings[rings.length - 1];
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      for (let k = 1; k < rings.length; k++) {
        const a = rings[k - 1], b = rings[k];
        vertices.push(...a[i], ...a[j], ...b[j], ...b[j], ...b[i], ...a[i]);
      }
      if (i > 0 && i < 7) {
        vertices.push(...rings[0][0], ...rings[0][j], ...rings[0][i],
          ...last[0], ...last[i], ...last[j]);
      }
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3));
    geometry.computeVertexNormals();
    add(material, geometry);
  }

  hull(graphite, [-.82, 0, .105, .15], [-.51, 0, .16, .205],
    [.28, -.005, .122, .144], [.65, -.026, .092, .115], [.98, -.041, .024, .032]);
  hull(alloy, [-.72, .06, .066, .092], [-.46, .123, .079, .132],
    [.06, .11, .048, .098], [.38, .073, .04, .068]);
  for (let i = 0; i < 5; i++) {
    const x = -.44 + i * .119;
    const y = .201 - i * .01;
    box(i === 3 ? alloy : tile, x + .055, y, 0, .111, .023, .147, -.083);
    box(seam, x + .055, y + .011, 0, .088, .006, .028, -.083);
  }

  // Pressure cabin, armored brow, smoked canopy and tapered radome.
  hull(tile, [.146, .019, .119, .164], [.31, .027, .137, .151],
    [.414, .018, .123, .139]);
  hull(seam, [.397, .059, .082, .135], [.51, .055, .071, .13],
    [.716, .021, .035, .089]);
  hull(glass, [.43, .073, .067, .134], [.507, .068, .06, .129],
    [.67, .041, .028, .098]);
  hull(bright, [.5, .068, .063, .131], [.514, .067, .061, .131]);
  hull(tile, [.424, -.046, .065, .147], [.68, -.042, .059, .116],
    [.747, -.034, .062, .096]);
  hull(alloy, [.753, -.034, .061, .095], [.928, -.039, .037, .052]);
  hull(tile, [.932, -.039, .036, .051], [1, -.039, .016, .016]);

  // Crossed sheets retain a soft, bright core when the vehicle banks.
  function exhaust(radius, length, x, y, z, angle) {
    const sheet = new PlaneGeometry(length, radius * 4).translate(-length / 2, 0, 0);
    const geometry = mergeGeometries([sheet, sheet.clone().rotateX(Math.PI / 2)]);
    const jet = new Mesh(geometry, new ShaderMaterial({
      uniforms: { power: { value: 0 } },
      transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide,
      vertexShader: `
        varying vec2 offset;
        void main() {
          offset = vec2(1. - uv.x, 4. * (uv.y - .5));
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        }`,
      fragmentShader: `
        varying vec2 offset;
        uniform float power;
        void main() {
          float x = offset.x;
          float r = offset.y / (.8 + .5 * x);
          float density = exp(-2.1 * r * r - 2.8 * x) * (1. - smoothstep(.58, 1., x));
          vec3 c = mix(vec3(.04,.28,1.), vec3(.85,1.,1.), exp(-4. * r * r - 5. * x));
          gl_FragColor = vec4(c, density * power);
          #include <colorspace_fragment>
        }`,
    }));
    jet.material.forceSinglePass = true;
    jet.position.set(x, y, z);
    jet.rotation.z = angle;
    root.add(jet);
    return jet;
  }

  const plumes = [];
  const thrusters = [];
  for (const direction of [-1, 1]) {
    // Positive screen heading is clockwise. Exhaust the nose up and the tail down.
    for (const [x, sign, upper, lower] of [[.31, direction, .158, .107], [-.64, -direction, .15, .136]]) {
      const height = sign > 0 ? upper : lower;
      box(graphite, x, sign * height, 0, .108, .042, .108);
      add(bright, new CylinderGeometry(.038, .027, .04, 12)
        .rotateZ(sign > 0 ? 0 : Math.PI).translate(x, sign * (height + .035), 0));
      box(seam, x, sign * (height + .056), 0, .049, .004, .049);
      const jet = exhaust(.048, .37, x, sign * (height + .058), 0, -sign * Math.PI / 2);
      thrusters.push({ jet, direction, sign });
    }
  }
  for (const side of [-1, 1]) {
    const z = side * .294;
    hull(alloy, [-.76, -.04, .046, .158, z * .63],
      [-.36, -.033, .082, .216, z * .67], [.245, -.035, .034, .061, side * .139]);
    hull(bright, [-.858, .247, .008, .014, z * 1.33],
      [-.696, .145, .116, .023, z * 1.17], [-.34, .052, .02, .015, z]);
    hull(graphite, [-.947, -.074, .011, .017, z * 1.95],
      [-.69, -.043, .031, .175, z * 1.38], [-.201, -.028, .022, .051, z]);
    hull(tile, [-.875, -.056, .011, .024, z * 1.87],
      [-.694, -.023, .022, .067, z * 1.64], [-.426, -.005, .012, .015, z * 1.23]);
    // The bright leading edge rolls into a dark, recessed flap hinge.
    hull(bright, [-.89, -.061, .008, .011, z * 1.91],
      [-.685, -.035, .016, .014, z * 1.96], [-.201, -.025, .008, .008, z * 1.18]);
    hull(seam, [-.803, -.029, .006, .01, z * 1.76],
      [-.69, -.003, .006, .013, z * 1.59], [-.51, .005, .006, .009, z * 1.34]);
    box(side > 0 ? beacon : ice, -.919, -.067, z * 1.93, .044, .014, .017);

    // Split engine shrouds over exposed compressor ribs.
    function drum(material, x, length, aft, fore = aft) {
      add(material, new CylinderGeometry(fore, aft, length, 24)
        .rotateZ(-Math.PI / 2).translate(x, 0, z));
    }
    drum(graphite, -.478, .726, .118, .091);
    drum(alloy, -.784, .078, .116, .135);
    drum(tile, -.662, .148, .134, .128);
    drum(ochre, -.594, .016, .129);
    drum(tile, -.317, .248, .126, .114);
    drum(bright, -.142, .09, .113, .08);
    drum(graphite, -.066, .068, .08, .052);
    drum(seam, -.029, .008, .047);
    for (let i = 0; i < 8; i++) {
      drum(i % 3 ? alloy : bright, -.569 + i * .016, .007, .118);
    }
    for (let i = 0; i < 16; i++) {
      const angle = i * Math.PI / 8;
      add(i % 4 ? graphite : bright, new BoxGeometry(.158, .014, .012)
        .translate(-.516, .119, 0).rotateX(angle).translate(0, 0, z));
      add(alloy, new BoxGeometry(.131, .008, .03)
        .rotateZ(-.20).translate(-.92, .097, 0).rotateX(angle).translate(0, 0, z));
    }
    drum(seam, -.866, .083, .087, .104);
    drum(graphite, -.938, .11, .112, .081);
    drum(bright, -.987, .014, .114);
    drum(ice, -.998, .009, .094);
    drum(ice, -.837, .009, .109);

    box(graphite, -.333, .013, z + side * .117, .178, .055, .016);
    for (let i = 0; i < 7; i++) {
      box(alloy, -.396 + .02 * i, .013, z + side * .128, .009, .043, .007, -.31);
    }
    box(ochre, -.219, .013, z + side * .115, .023, .055, .012);
    box(ice, -.12, .014, z + side * .099, .029, .009, .012);
    box(bright, .026, .041, side * .166, .29, .017, .016);
    box(ochre, .211, .013, side * .162, .031, .084, .008);
    box(seam, .317, .01, side * .151, .122, .034, .01);
    for (let i = 0; i < 4; i++) {
      box(ice, .278 + i * .026, .01, side * .158, .016, .011, .004);
    }
    box(alloy, .548, -.046, side * .131, .213, .021, .016);
    box(seam, .696, -.04, side * .111, .04, .025, .009);

    // Removable nacelle plates with exposed longitudinal rails and recessed fasteners.
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      add(seam, new BoxGeometry(.251, .009, .012)
        .rotateZ(-.048).translate(-.317, .12, 0).rotateX(a).translate(0, 0, z));
      for (const end of [-1, 1]) {
        add(bright, new BoxGeometry(.021, .01, .026)
          .translate(-.317 + end * .092, .123 - end * .0045, 0).rotateX(a).translate(0, 0, z));
      }
    }
    drum(graphite, -.269, .009, .12);
    drum(ochre, -.72, .022, .136);
    box(seam, .608, -.048, side * .125, .009, .092, .01);
    box(bright, .57, -.075, side * .13, .051, .012, .009);
    plumes.push(exhaust(.124, 1.18, -1, 0, z, 0));
  }

  for (const [material, parts] of batches) {
    // Vary reflectance by panel and darken the heat-soaked aft hull.
    if (material.isMeshStandardMaterial) {
      material.vertexColors = true;
      parts.forEach((part, i) => {
        const positions = part.attributes.position;
        const values = new Float32Array(positions.count * 3);
        const coating = .78 + .19 * Math.cos(i * 7.7);
        for (let j = 0; j < positions.count; j++) {
          const soot = Math.max(0, -positions.getX(j) - .4);
          const v = coating * (1 - .6 * soot);
          values.set([v, v * (1 - .12 * soot), v * (1 - .26 * soot)], j * 3);
        }
        part.setAttribute("color", new Float32BufferAttribute(values, 3));
      });
    }
    root.add(new Mesh(mergeGeometries(parts), material));
  }
  batches.clear();

  function update(time, burn, torque = 0, lateral = 0) {
    beacon.color.setHex(0xffad4a).multiplyScalar(.25 + 2.4 * Math.pow(Math.cos(time * 1.8 - .68), 14));
    const thrust = burn * (1 + .034 * Math.sin(time * 38));
    for (const jet of plumes) {
      jet.scale.x = .1 + .78 * thrust;
      jet.visible = burn > .001;
      jet.material.uniforms.power.value = Math.min(1.35, burn * 1.5);
    }
    for (const { jet, direction, sign } of thrusters) {
      const power = Math.tanh(Math.max(0, direction * torque + sign * lateral - .03) * 1.7);
      jet.visible = power > .01;
      jet.scale.x = (.32 + .68 * power) * (1 + .07 * Math.sin(time * 31));
      jet.material.uniforms.power.value = 1.6 * Math.sqrt(power);
    }
  }
  update(0, 0);
  return { root, update };
}
