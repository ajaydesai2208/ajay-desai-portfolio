import { IcosahedronGeometry, MeshStandardMaterial, Float32BufferAttribute, Mesh } from "three";
import { ImprovedNoise } from "three/addons/math/ImprovedNoise.js";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

// Sample in object space so the fractures cross the icosahedron seams.
export function basalt(){
  const raw = new IcosahedronGeometry(1, 42);
  raw.deleteAttribute("normal");
  raw.deleteAttribute("uv");
  const shape = mergeVertices(raw);
  raw.dispose();
  const field = new ImprovedNoise();
  const pos = shape.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const basins = [[.31,.27,.91,.33],[-.55,.48,.68,.17],[.84,-.5,.2,.22],[-.87,.2,-.44,.28]];
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i);
    const sample = f => field.noise(14+x*f, 36+y*f, 73+z*f);
    const seam = Math.abs(sample(4.8)+sample(13)*.19);
    const grit = sample(36)*.07+sample(60)*.04;
    let r = .94+.26*sample(1.9)+.12*sample(4)+.06*sample(11)+.032*sample(20)+.25*grit;
    r = Math.min(r,.81+.33*x-.17*y+.10*z+.045*sample(9)+grit*.32);
    let stain = .92;
    for (const [cx,cy,cz,size] of basins){
      const d = Math.hypot(x-cx,y-cy,z-cz)/size+.12*sample(14);
      if(d>1.4)continue;
      r += size*(.12*Math.exp(-((d-1)**2)*46)-.48*Math.max(0,1-d*d));
      stain *= .58+.42*Math.min(1,d);
    }
    const crack=Math.exp(-seam*33);
    r-=.026*crack;
    pos.setXYZ(i,x*r*1.18,y*r*.82,z*r);
    const albedo=Math.max(.035,(.21+grit*1.65+sample(8)*.11)*stain*(1-.55*crack));
    colors.set([albedo,albedo*.94,albedo*.88],3*i);
  }
  shape.setAttribute('color',new Float32BufferAttribute(colors,3));
  shape.computeVertexNormals();
  return new Mesh(shape,new MeshStandardMaterial({vertexColors:true,roughness:.98,flatShading:true}));
}
