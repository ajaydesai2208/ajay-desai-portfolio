import {
  BoxGeometry, Color, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, LatheGeometry, Quaternion, TorusGeometry, Vector2, Vector3,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export function station() {
  const root = new Group()
  const metal = (color, metalness = .46, roughness = .44) =>
    new MeshStandardMaterial({ color, metalness, roughness })
  const lamp = color => new MeshBasicMaterial({ color, toneMapped: false })
  const silver = metal(0xbac6d2)
  const ceramic = metal(0xf8f1df, .16)
  const graphite = metal(0x283749)
  const foil = metal(0xedaa46, .57, .33)
  const cell = metal(0x234887, .42, .23)
  cell.envMapIntensity = 1.4
  cell.emissive.setHex(0x08183d)
  const bus = metal(0x8097c0)
  const ice = lamp(0x9deaff)
  const beacon = lamp(0xff8136)
  const collar = lamp(0xffac58)
  const half = Math.PI / 2
  const signs = [-1, 1]

  // Batch each independently moving assembly once per finish.
  const batches = new Map()
  function part(material, geometry, x, y = 0, z = 0) {
    if (!batches.has(material)) batches.set(material, [])
    batches.get(material).push(geometry.translate(x, y, z))
  }
  function finish(group) {
    for (const [material, parts] of batches) {
      group.add(new Mesh(mergeGeometries(parts), material))
    }
    batches.clear()
  }
  function box(material, x, y, z, w, h, d, angle = 0) {
    part(material, new BoxGeometry(w, h, d).rotateX(angle), x, y, z)
  }
  function barrel(material, x, length, radius, end = radius) {
    const blanket = material === foil && length > .04
    const shell = new CylinderGeometry(end, radius, length, 24, blanket ? 8 : 1)
    if (blanket) {
      // Creases stay fixed across frames and meet at the wrap seam.
      const vertices = shell.attributes.position
      for (let row = 1; row < 8; row++) {
        for (let column = 0; column <= 24; column++) {
          const i = row * 25 + column
          const fold = 1 + .046 * Math.sin(37 * row + 13 * (column % 24))
          vertices.setX(i, vertices.getX(i) * fold)
          vertices.setZ(i, vertices.getZ(i) * fold)
        }
      }
      shell.computeVertexNormals()
    }
    part(material, shell.rotateZ(-half), x)
  }
  const up = new Vector3(0, 1, 0)
  function strut(material, a, b, radius) {
    const start = new Vector3(...a)
    const axis = new Vector3(...b).sub(start)
    const center = start.addScaledVector(axis, .5)
    const tube = new CylinderGeometry(radius, radius, axis.length(), 6)
    tube.applyQuaternion(new Quaternion().setFromUnitVectors(up, axis.normalize()))
    part(material, tube, center.x, center.y, center.z)
  }
  function ring(material, x, radius, thickness) {
    part(material, new TorusGeometry(radius, thickness, 8, 48).rotateY(half), x)
  }

  // Open triangular bays leave daylight through both ends of the spine.
  barrel(graphite, -.04, 1.82, .022)
  for (const side of signs) {
    for (const depth of signs) {
      strut(silver, [-.97, side * .04, depth * .04], [.81, side * .04, depth * .04], .006)
      for (let i = 0; i < 18; i++) {
        const x = -.97 + i * .098
        const y = (i % 2 ? -.04 : .04) * side
        strut(silver, [x, y, depth * .04], [x + .098, -y, depth * .04], .003)
      }
    }
    box(graphite, -.96, side * .046, 0, .055, .045, .112)
    box(beacon, -.96, side * .075, 0, .027, .014, .037)
  }

  for (const x of [-.32, .22]) {
    barrel(graphite, x, .267, .107)
    barrel(ceramic, x, .195, .122)
    for (const sign of signs) {
      barrel(foil, x + sign * .104, .016, .124)
      barrel(silver, x + sign * .134, .02, sign < 0 ? .098 : .114, sign < 0 ? .114 : .098)
      barrel(graphite, x + sign * .084, .008, .125)
    }
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6
      const y = Math.cos(a), z = Math.sin(a)
      box(silver, x, y * .121, z * .121, .158, .01, .049, a)
      box(graphite, x, y * .127, z * .127, .089, .005, .032, a)
      box(ice, x, y * .13, z * .13, .058, .004, .012, a)
      if (i % 3 === 0) {
        for (const sign of signs) {
          box(foil, x + sign * .068, y * .137, z * .137, .01, .025, .011, a)
        }
        box(silver, x, y * .15, z * .15, .149, .009, .01, a)
      }
    }
  }

  // Service module and the recessed capture socket on the +X face.
  barrel(foil, -.055, .32, .086)
  barrel(foil, .399, .084, .093, .059)
  barrel(graphite, .775, .17, .072)
  barrel(ceramic, .795, .112, .081, .104)
  barrel(foil, .86, .026, .105)
  barrel(graphite, .898, .052, .092)
  ring(silver, .882, .092, .013)
  ring(collar, .911, .096, .011)
  ring(silver, .93, .084, .01)
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4
    box(collar, .825, Math.cos(a) * .098, Math.sin(a) * .098, .05, .009, .016, a)
  }

  // The three guide petals close radially around the courier's nose.
  const guides = []
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3
    const y = Math.cos(a), z = Math.sin(a)
    const guide = new Group()
    guide.rotation.x = a
    root.add(guide)
    guides.push({ guide, y, z })
    box(graphite, .927, y * .093, z * .093, .052, .032, .039, a)
  }
  ring(graphite, .926, .054, .009)
  finish(root)
  box(silver, .959, 0, 0, .082, .018, .03)
  box(silver, .991, -.012, 0, .019, .027, .03)
  finish(guides[0].guide)
  for (const { guide } of guides.slice(1)) guide.add(guides[0].guide.children[0].clone())

  // High gain antenna with a three-legged feed support.
  strut(graphite, [-.32, .1, 0], [-.32, .286, .045], .021)
  part(foil, new CylinderGeometry(.068, .035, .052, 12), -.32, .278, .045)
  const profile = Array.from({ length: 9 }, (_, i) =>
    new Vector2(.132 * i / 8, -.0295 + .059 * (i / 8) ** 2))
  const dish = new LatheGeometry(profile, 32).rotateZ(.4)
  part(silver, new TorusGeometry(.132, .004, 6, 32).rotateX(half).rotateZ(.4), -.3435, .342, .045)
  const reflector = metal(0xe4ebf5, .25)
  reflector.side = DoubleSide
  part(reflector, dish, -.332, .315, .045)
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3
    strut(silver, [-.343 + .115 * Math.cos(a), .342 + .049 * Math.cos(a),
      .045 + .125 * Math.sin(a)], [-.38, .424, .045], .004)
  }
  box(foil, -.38, .424, .045, .035, .035, .035)
  finish(root)

  const rotor = new Group()
  rotor.position.x = -.045
  root.add(rotor)
  barrel(silver, 0, .15, .119)
  for (const side of signs) {
    ring(silver, side * .045, .316, .012)
    ring(foil, side * .059, .33, .006)
  }
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8
    const y = Math.cos(a), z = Math.sin(a)
    if (i % 2 === 0) {
      for (const side of signs) {
        strut(silver, [side * .054, y * .1, z * .1], [0, y * .31, z * .31], .009)
      }
    }
    box(graphite, 0, y * .333, z * .333, .12, .063, .118, a)
    box(i % 4 ? ceramic : foil, 0, y * .338, z * .338, .134, .059, .092, a)
    box(ice, 0, y * .369, z * .369, .073, .006, .013, a)
  }
  finish(rotor)

  const wings = [-.702, .562].map(x => {
    const wing = new Group()
    root.add(wing)
    wing.position.x = x
    strut(foil, [0, -.549, 0], [0, .549, 0], .013)
    box(silver, 0, 0, 0, .104, .156, .117)
    for (const side of signs) {
      box(graphite, 0, side * .082, 0, .055, .033, .069)
      for (const end of signs) {
        strut(silver, [0, side * .056, 0], [end * .161, side * .102, 0], .006)
        box(foil, end * .097, side * .098, 0, .032, .026, .026)
      }
      for (const row of signs) {
        const cx = side * .11, cy = row * .322
        box(bus, cx, cy, 0, .195, .451, .009)
        for (let i = 0; i < 4; i++) {
          for (let j = 0; j < 10; j++) {
            box(cell, cx + (i - 1.5) * .047, cy + (j - 4.5) * .044,
              0, .045, .041, .012)
          }
        }
        for (const end of signs) {
          box(foil, cx, cy + end * .222, 0, .199, .008, .017)
          box(silver, cx + end * .096, cy, 0, .005, .451, .016)
        }
      }
    }
    finish(wing)
    return wing
  })
  const standby = new Color(0xffac58)
  const locked = new Color(0x91f6ff)
  function update(time, capture = 0) {
    wings[0].rotation.y = .31 + .19 * Math.sin(time * .086)
    wings[1].rotation.y = .34 + .17 * Math.sin(time * .086 + .36)
    rotor.rotation.x = time * .115
    const aperture = .102 - .036 * capture
    const compression = -.021 * Math.sin(Math.PI * capture) - .008 * capture
    for (const { guide, y, z } of guides) guide.position.set(compression, aperture * y, aperture * z)
    beacon.color.setHex(0xff8136).multiplyScalar(.29 + .71 * Math.pow(Math.cos(time * 1.8), 14))
    collar.color.lerpColors(standby, locked, capture).multiplyScalar(.63 + .37 * capture)
  }
  update(0)
  return { root, update }
}
