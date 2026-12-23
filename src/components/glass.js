// The starboard plate is flipped, so all positions are in local rail coordinates.
export function glass(canopy) {
  const rails = Array.from(canopy.querySelectorAll(".spar"), spar => ({
    spill: spar.appendChild(Object.assign(document.createElement("i"), {className:"rail-spill"})),
    shade: spar.appendChild(Object.assign(document.createElement("i"), {className:"eclipse-shade"})),
    echo: spar.querySelector(".wire-echo"),
    bevel: spar.querySelector(".bevel"),
    glint: spar.querySelector(".rim-glint"),
    lamp: spar.querySelector(".pilot-lamp"),
    relay: spar.querySelector(".relay"),
    indicator: spar.querySelector(".attitude, .load-meter"),
  }));

  return {
    draw({ sunX, sunY, miss, occlusion, cameraX, cameraY, time, light, sunrise = 1, velocity, depth, focus, earth = 0, reading = 0, burn = .58 }) {
      const power = Math.min(1, velocity / 1500 + Math.max(0, burn - .58) * .4);
      const exposure = light * (1 - .62 * reading);
      rails.forEach(({ spill, shade, echo, bevel, glint, lamp, relay, indicator }, index) => {
        const facing = index ? cameraX : -cameraX;
        const incidence = (index ? sunX : 1 - sunX) * (.72 + .28*sunrise) + earth*.15;
        // The image in the glass is a faint, displaced reflection of the live instrument.
        if (focus) {
          const reflectedY = .5 + .72 * (focus.y / innerHeight - .5) + cameraY*.045;
          const near = index ? focus.x/innerWidth : 1 - focus.x/innerWidth;
          spill.style.color = focus.color;
          spill.style.opacity = (focus.strength * (.14 + near * .22) * (1 - .42*reading)).toFixed(2);
          spill.style.transform = `translate3d(${(facing * 6).toFixed(1)}%,${(reflectedY*250 - 50).toFixed(1)}%,0)`;
        } else spill.style.opacity = "0";
        const transit = miss - (index ? .61 : .39);
        shade.style.opacity = (.72 * occlusion).toFixed(3);
        if (occlusion) shade.style.transform = "translateY("+(transit*215).toFixed(2)+"%)";
        bevel.style.opacity = (exposure * (.12 + incidence * .71 + facing * .2)).toFixed(2);
        echo.style.opacity = (exposure * (.17 + power * .24 + facing * .13)).toFixed(2);
        echo.style.transform = `translate3d(${(facing * 18).toFixed(1)}%, ${(cameraY * 9 - depth * 3).toFixed(1)}%, 0) scaleX(-1)`;
        const sweep = (.63-sunY) * 1.4 + .62 * cameraY + .07 * Math.sin(time * .36) + .5 * depth - .2 - incidence * .23;
        const glancing = Math.max(0, .54 + .52 * incidence + .26 * facing);
        glint.style.transform = 'translate3d(0,' + (sweep * 82).toFixed(1) + '%,0)';
        glint.style.opacity = (exposure * glancing * (.48 + power * .21 + earth * .25)).toFixed(2);
        glint.style.color = focus?.color || (index ? "#ffbe83" : "#9ce1ff");
        const engaged = index ? earth > .5 : depth > .5;
        relay.style.transform = engaged ? "rotate(-37deg)" : "rotate(12deg)";
        lamp.style.opacity = (.16 + exposure * ((engaged ? .53 : .14) + power * .3)).toFixed(2);
        indicator.style.transform = index
          ? "scaleY(" + (.35 + power * .65).toFixed(2) + ")"
          : "rotate(" + (cameraX * 44 - depth * 8).toFixed(1) + "deg)";
      });
    },
    dispose() {
      for (const rail of rails) {
        rail.shade.remove();
        rail.spill.remove();
        for (const node of Object.values(rail)) node.removeAttribute("style");
      }
    },
  };
}
