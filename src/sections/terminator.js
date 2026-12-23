import { lunarSurface } from "./lunarSurface";

const clamp = x => Math.min(1, Math.max(0, x));
const ease = x => clamp(x) ** 2 * (3 - 2 * clamp(x));

// Scroll is altitude. The distant sky and the nearer limb travel at different
// rates, but share a single light level with the cabin and flight renderer.
export function passage() {
  const shell=document.createElement('div');
  shell.className='transit-window';
  shell.setAttribute('aria-hidden','true');
  const sky=document.createElement('div'), earth=document.createElement('div');
  const dawn=document.createElement('div'), grains=document.createElement('canvas');
  grains.width=1600;grains.height=1300;
  const c=grains.getContext('2d');
  let seed=3198;
  const rnd=()=> (seed=seed*16807%2147483647)/2147483647;
  if(c)for(let i=0;i<720;i++){
    const x=rnd()*1600,y=rnd()*1300,r=.27+rnd()**6*1.18;
    c.fillStyle=i%8?'#bedaff':'#ffe1bd';
    c.globalAlpha=.24+rnd()*.65;
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
    if(r>1.26){
      c.globalAlpha=.095;
      c.beginPath();c.arc(x,y,4*r,0,Math.PI*2);c.fill();
    }
  }
  const voidView = document.createElement('div');
  voidView.className = 'deep-orbit';
  voidView.setAttribute('aria-hidden','true');
  const moon = document.createElement('span'), disc = new Image(), air = document.createElement('div');
  moon.className='selene';
  disc.alt = '';
  disc.decoding = 'async';
  disc.hidden = true;
  moon.append(disc);
  let surface;
  disc.onload=()=>{
    disc.hidden=false;
    surface=lunarSurface(moon,disc);
  };
  voidView.append(sky, grains, air, moon);
  document.body.prepend(voidView);
  shell.append(earth,dawn);
  document.body.append(shell);
  let last=-1, range=1, p=0;
  return {
    altitude(){
      range=Math.max(1,document.documentElement.scrollHeight-innerHeight);
      p=clamp(scrollY/range);
      return ease((p-.045)/.87);
    },
    draw(s){
      const visibility=ease(scrollY/(innerHeight*.95))*ease((range-scrollY)/innerHeight);
      if(last!==visibility) voidView.style.opacity=shell.style.opacity=String(visibility);
      last=visibility;
      if(!visibility){s.moon=null;return;}
      if (!disc.src) disc.src='/space/selene.webp';
      // A continuous flyby: approach the limb, pass behind the instruments,
      // then recede as Earth fills the windshield.
      const phase = Math.PI * (p - .12) / .78;
      const near = Math.sin(phase);
      const mx = innerWidth*(.84-.66*ease((p-.18)/.63)) - 35*s.cameraX;
      const my = innerHeight*(.48+.29*Math.cos(phase*2.5)) - 24*s.cameraY;
      const scale=.44+.82*near*near;
      // Same screen-space limb as .selene's CSS clip. Avoid a layout read on every flight tick.
      s.moon={x:mx,y:my,r:Math.max(240,Math.min(780,innerWidth*.38))*.4985*scale};
      moon.style.transform = 'translate3d('+mx+'px,'+my+'px,0) translate(-50%,-50%) scale('+scale+')';
      surface?.draw(s,p);
      if (s.focus) air.style.backgroundColor=s.focus.color;
      air.style.opacity = .035 + .072*(s.focus?.strength || 0);
      air.style.transform = 'translate3d('+mx+'px,'+my+'px,0) translate(-50%,-50%)';
      const bank=5*Math.sin(p*5.2)+s.bank*3;
      sky.style.transform='translate3d('+(-5*s.cameraX)+'px,'+(-p*18)+'%,0)';
      grains.style.transform='translate3d('+(-19*s.cameraX)+'px,'+(-p*33-s.cameraY)+'%,0)';
      const y=innerHeight*(.87-.78*p)+s.cameraY*12;
      const x=Math.min(110,innerWidth*.066)*(1-.32*Math.cos(p*9));
      earth.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-60%) rotate('+(90+bank)+'deg)';
      earth.style.opacity=.52+.38*s.sunrise;
      dawn.style.transform='translate3d(0,'+(innerHeight*(.84-.78*p)-185)+'px,0)';
      dawn.style.opacity=(.24+.6*s.sunrise)*s.light;
    },
    dispose(){disc.onload=null;surface?.dispose();shell.remove();voidView.remove()}
  };
}
