// Orthographic ray / sphere intersection. Selene is a projection of one
// hemisphere, so keep libration small and sample inside its illuminated limb.
const vertex = `#version 300 es
out vec2 ray;
void main(){
  ray=vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.);
  gl_Position=vec4(ray,0.,1.);
}`;
const fragment = `#version 300 es
precision highp float;
in vec2 ray;
out vec4 pixel;
uniform sampler2D relief;
uniform vec3 sun;
uniform vec2 pose;
uniform float exposure;
void main(){
  float r=dot(ray,ray);
  // Evaluate surface derivatives before clipping the limb.
  vec3 n=vec3(ray,sqrt(max(0.,1.-r)));
  vec3 q=n;
  q.xz=mat2(cos(pose.x),-sin(pose.x),sin(pose.x),cos(pose.x))*q.xz;
  q.xy=mat2(cos(pose.y),-sin(pose.y),sin(pose.y),cos(pose.y))*q.xy;
  vec2 uv=.5-.493*q.xy;
  vec3 rock=texture(relief,uv).rgb;
  // Selene is a shaded photograph. Limit its high-frequency slopes to subtle
  // changes in reflected sunlight, leaving the planetary horizon spherical.
  float tone=dot(rock,vec3(.299,.587,.114));
  vec2 slope=clamp(vec2(dFdx(tone),dFdy(tone)),vec2(-.12),vec2(.12));
  if(r>1.) discard;
  vec3 normal=normalize(n-vec3(slope,0.)*n.z*1.65);
  vec3 light=normalize(sun);
  float phase=dot(n,light);
  float incidence=dot(normal,light);
  float diffuse=smoothstep(-.06,.11,incidence)*(.22+.78*max(0.,incidence));
  diffuse*=smoothstep(-.12,.04,phase);
  vec3 bounce=vec3(.009,.018,.037)+vec3(.04,.07,.12)*rock*(1.-n.y);
  vec3 color=bounce+exposure*diffuse*(rock*.46+vec3(.026,.029,.035));
  color+=vec3(.095,.093,.089)*max(0.,phase)*pow(1.-n.z,5.);
  pixel=vec4(color,1.);
}`;

export function lunarSurface(host, image) {
  const canvas=document.createElement('canvas');
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,powerPreference:'low-power'});
  if (!gl) return;
  const program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) {
    console.warn('Using static lunar surface',gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    return;
  }
  gl.useProgram(program);
  const texture=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,image);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.generateMipmap(gl.TEXTURE_2D);
  const [sun,pose,exposure]=['sun','pose','exposure'].map(k=>gl.getUniformLocation(program,k));
  const lost=()=>{canvas.remove();image.hidden=false};
  canvas.addEventListener('webglcontextlost',lost);
  let last=-1, angle=0, gain=0;
  return {
    draw(s,p){
      if(gl.isContextLost())return;
      const size=innerWidth<=740?384:896;
      const next=Math.atan2(s.sunY,s.sunX);
      if(canvas.width===size && Math.abs(p-last)<.001 && Math.abs(next-angle)<.003 && Math.abs(gain-s.light)<.005)return;
      if(canvas.width!==size){
        canvas.width=canvas.height=size;
        gl.viewport(0,0,size,size);
      }
      last=p;angle=next;gain=s.light;
      gl.uniform3f(sun,2.15*s.sunX,1.68*s.sunY,.53+.24*s.sunrise);
      gl.uniform2f(pose,(p-.5)*.18,(p-.5)*.24+s.bank*.02);
      gl.uniform1f(exposure,gain);
      gl.drawArrays(gl.TRIANGLES,0,3);
      if(!canvas.parentNode){host.append(canvas);image.hidden=true}
    },
    dispose(){
      canvas.removeEventListener('webglcontextlost',lost);
      gl.deleteTexture(texture);
      gl.deleteProgram(program);
    }
  };
}
