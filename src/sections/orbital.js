import { occultation } from "./flightMotion";
import {
  WebGLRenderer, Scene, PerspectiveCamera, DirectionalLight, HemisphereLight,
  PointLight, ACESFilmicToneMapping, Color, CanvasTexture, EquirectangularReflectionMapping,
  SRGBColorSpace, Group, PCFShadowMap
} from "three";



const {sin,cos} = Math;

// A narrow planetary limb and a sun behind the window are reflected in foil and the visor.
function radiance() {
  const map = document.createElement("canvas");
  map.width=512;map.height=256;
  const c=map.getContext("2d");
  const g=c.createLinearGradient(0,0,0,256);
  for(const [stop,color] of [[0,"#050711"],[.46,"#101422"],[.56,"#33465f"],[.57,"#efffff"],[.6,"#5893ca"],[.77,"#163c72"],[1,"#080c19"]]) g.addColorStop(stop,color);
  c.fillStyle=g;c.fillRect(0,0,512,256);
  c.fillStyle="#fff7dd";c.fillRect(285,65,65,17);
  c.fillStyle="#b1ceeb";c.fillRect(94,47,7,85);
  const tex=new CanvasTexture(map);
  tex.mapping=EquirectangularReflectionMapping;tex.colorSpace=SRGBColorSpace;
  return tex;
}

export function orbital(horizon,ship,courier){
  const canvas=document.createElement("canvas");
  canvas.className="orbital-view";canvas.setAttribute("aria-hidden","true");
  const gl=canvas.getContext("webgl2",{alpha:true,antialias:true,powerPreference:"low-power"});
  if(!gl)return null;
  const renderer=new WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
  renderer.toneMapping=ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.04;
  const scene=new Scene(),camera=new PerspectiveCamera(45,1,10,12000);
  scene.environment=radiance();scene.environmentIntensity=.45;
  const sun=new DirectionalLight(0xffedcf,3.4);
  const rim=new DirectionalLight(0x9cceff,2.5);
  const bounce=new HemisphereLight(0xabbcdd,0x468fea,.52);
  const ion=new PointLight(0x78ccff,0,160,2);
  const vehicle=courier(),rig=new Group(),rock=new Group();
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=PCFShadowMap;
  renderer.shadowMap.autoUpdate=false;
  sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);
  sun.shadow.bias=-.00015;
  scene.add(sun.target);
  function opaque(node){
    node.traverse(child=>{
      if(child.isMesh && child.material.isMeshStandardMaterial && !child.material.transparent){
        child.castShadow=child.receiveShadow=true;
      }
    });
  }
  rig.add(vehicle.root);
  opaque(rig);
  scene.add(sun,rim,bounce,ion,rig,rock);
  const port=horizon.querySelector(".outpost"),suit=horizon.querySelector(".eva");
  let lab,person,lastWidth,lastHeight,lost=false;
  let rockRequested=false,loading=false,stamp=-1,lastSize,lastHeading;
  const night=new Color(0x4571af),day=new Color(0x6abfff);
  // Leave the static plates in place while the GPU links new materials.
  let ready=false;
  const warm = async node => {
    try { await renderer.compileAsync(node,camera,scene); }
    catch(error){ if(!lost)console.warn("Deferred shader warmup unavailable",error); }
  };
  warm(rig).then(()=>{ready=true});
  function prepare(){
    if(loading)return;
    loading=true;
    Promise.all([import("./station3d"),import("./eva3d")]).then(([a,b])=>{
      if(lost)return;
      const dock=a.station(), astronaut=b.eva();
      opaque(dock.root); opaque(astronaut.root);
      const group=new Group();
      group.add(dock.root,astronaut.root);
      scene.add(group);
      group.visible=false;
      return warm(group).then(()=>{
        if(lost)return;
        lab=dock;person=astronaut;
        group.visible=true;
      });
    }).catch(error=>console.warn("Using static horizon",error));
  }
  function reset(){
    ship.removeAttribute("data-mesh");
    horizon.removeAttribute("data-mesh");
    document.documentElement.removeAttribute("data-flypast");
    canvas.hidden=true;
  }
  canvas.addEventListener("webglcontextlost",()=>{lost=true;reset()});
  document.body.append(canvas);
  function draw(s,x,y,size,heading,turn,capture,alignment=capture){
    if(lost)return;
    if(!ready)return;
    const t=s.time,enter=horizon.hasAttribute("data-visible");
    if(!rockRequested && t>2 && t<7.6 && scrollY<innerHeight){
      rockRequested=true;
      import("./basalt").then(({basalt})=>{
        if(lost)return;
        const stone=basalt();
        opaque(stone);
        rock.add(stone);
        return warm(stone).then(()=>{rock.userData.ready=true});
      }).catch(error=>console.warn("Static asteroid fallback",error));
    }
    const pass=rock.userData.ready===true && s.miss>0 && s.miss<1 && scrollY<innerHeight*.45;
    if(horizon.hasAttribute("data-ready"))prepare();
    // Keep the framebuffer close to the visible geometry during the long reading passage.
    const side=size<125 && s.depth===1?210:560;
    const w=pass?innerWidth:enter?innerWidth:side;
    const h=pass?innerHeight:enter?Math.min(innerHeight,Math.max(540,Math.ceil(innerHeight*.65))):side;
    const left=pass||enter?0:x-w/2,top=pass?0:enter?innerHeight-h:y-h/2;
    canvas.style.zIndex=ship.style.zIndex;
    canvas.style.maskImage = occultation(s.occluder,x,y,size,w,h);
    canvas.style.opacity=enter?"1":ship.style.opacity;
    // Reuse the lit hull between attitude updates at small angular sizes.
    // Translation, heading and apparent size still follow every display frame.
    if(!canvas.style.maskImage&&!pass&&!enter&&w===210&&lastWidth===w&&lastHeight===h&&!canvas.hidden&&t-stamp<.05&&Math.abs(heading-lastHeading)<.04&&lastSize>0){
      canvas.style.transform='translate3d('+left+'px,'+top+'px,0) rotate('+(heading-lastHeading)+'rad) scale('+(size/lastSize)+')';
      return;
    }
    stamp=t;lastSize=size;lastHeading=heading;
    if(w!==lastWidth||h!==lastHeight){
      renderer.setPixelRatio(Math.min(devicePixelRatio,pass?1.15:1.8,2400/w));
      renderer.setSize(w,h);
      lastWidth=w;lastHeight=h;
    }
    canvas.style.transform='translate3d('+left+'px,'+top+'px,0)';
    // Crop one viewport lens, so changing framebuffer bounds never changes perspective.
    // At z=0 the dock uses one world unit per CSS pixel. Invert the projection
    // at each other depth to retain the measured centre and angular size.
    const focal=Math.max(innerWidth,innerHeight)*1.06;
    camera.position.z=focal;
    camera.fov=360/Math.PI*Math.atan(innerHeight/(2*focal));
    camera.far=focal*2;
    camera.setViewOffset(innerWidth,innerHeight,left,top,w,h);
    function place(node,cx,cy,span,depth){
      const scale=1-depth;
      node.position.set((cx-innerWidth/2)*scale,(innerHeight/2-cy)*scale,focal*depth);
      node.scale.setScalar(span*scale/2);
    }
    // The key stays in world space. Only the camera and reflected planet move.
    place(rig,x,y,size,(.06+.14*Math.min(1,size/218))*(1-alignment));
    const radius=enter || pass ? Math.max(w,h)*.75 : Math.max(24,size*.74);
    if(enter || pass) sun.target.position.set(0,(innerHeight-h)*-.5,focal*.12);
    else sun.target.position.copy(rig.position);
    const frustum=sun.shadow.camera;
    if(frustum.right!==radius){
      Object.assign(frustum,{left:-radius,right:radius,bottom:-radius,top:radius,near:1,far:6000});
      frustum.updateProjectionMatrix();
    }
    sun.position.set(2150*s.sunX,1680*s.sunY,530+240*s.sunrise).add(sun.target.position);
    sun.shadow.normalBias=radius*.00085;
    renderer.shadowMap.needsUpdate=true;
    scene.environmentIntensity=.16+.24*s.light+.14*s.earth;
    scene.environmentRotation.y=.24*s.sunrise+.06*s.cameraX;
    scene.environmentRotation.z=-.08*s.bank;
    scene.environmentRotation.x=.12*s.cameraY-.23*s.earth;
    sun.intensity=0.54+3.65*s.light;
    rim.position.set(-2*s.sunX,-1-1.5*s.earth,-4);
    rim.intensity=(.85+s.sunrise*.68+s.earth*.48)*(.5+.5*s.light);
    bounce.intensity=.30+.48*s.sunrise+.36*s.earth;
    bounce.groundColor.copy(night).lerp(day,s.earth);
    rig.rotation.z=-heading;
    vehicle.root.rotation.set(.48+(.19*sin(t*.57)+.32*s.cameraY+(s.roll ?? .26*Math.tanh(turn)))*(1-capture),(.34+.14*cos(t*.3)+.28*s.cameraX)*(1-alignment),0,"YXZ");
    vehicle.update(t,s.burn,s.torque ?? turn,s.lateral ?? 0);
    // Keep engine spill in the nozzle frame through yaw and roll.
    vehicle.root.localToWorld(ion.position.set(-1.12,0,0));
    ion.distance=rig.scale.x*1.25;
    ion.intensity=rig.scale.x**2*.16*s.burn;
    rock.visible=pass;
    if(pass){
      place(rock,innerWidth*(.12+1.22*s.miss),innerHeight*(-.08+.53*s.miss)-scrollY,Math.min(370,.26*innerWidth)*(.095+s.miss**2.7*1.8),.22+.39*s.miss);
      rock.rotation.set(.33+t*.24+.18*sin(t*.84),t*.41,-t*.21);
    }
    if(lab){
      lab.root.visible=person.root.visible=enter;
      if(enter){
        const a=port.getBoundingClientRect(),b=suit.getBoundingClientRect();
        const scale=.96+.07*cos(t*.32+.7);
        place(lab.root,a.left+a.width/2,a.top+a.height/2,port.offsetWidth*scale,0);
        lab.root.rotation.set(.12*sin(t*.23),(.22*sin(t*.27))*(1-alignment),-6*sin(t*.32-.9)*Math.PI/180,"ZYX");
        lab.update(t,capture);
        const near = sin(t*.35);
        const drift = Math.min(1, innerWidth / 1000);
        place(person.root,b.left+b.width*.5-21*s.cameraX*drift,b.top+b.height*.52+16*s.cameraY*drift,
          suit.offsetHeight*(.85+.03*near),.39+.025*near);
        person.update(t,s.wave||0,s.light,s.earth,capture);
      }
    }
    renderer.render(scene,camera);
    canvas.hidden=false;
    ship.toggleAttribute("data-mesh",true);
    horizon.toggleAttribute("data-mesh",enter && !!person);
    document.documentElement.toggleAttribute("data-flypast",pass);
  }
  function dispose(){
    lost=true;reset();canvas.remove();
    const resources=new Set([scene.environment]);
    scene.traverse(o=>{if(o.geometry)resources.add(o.geometry);if(o.material)resources.add(o.material)});
    for(const item of resources)item.dispose();
    sun.shadow.dispose();renderer.dispose();
  }
  return {draw,dispose,prepare,reset};
}
