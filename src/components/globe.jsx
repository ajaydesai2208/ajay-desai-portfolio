"use client";

import createGlobe from "cobe";
import { useMotionValue, useSpring } from "motion/react";
import { useEffect, useRef, useState } from "react";

import { twMerge } from "tailwind-merge";
import PropTypes from "prop-types";
import { MotionVisibility } from "./Marquee";

const MOVEMENT_DAMPING = 1400;

const GLOBE_CONFIG = {
  width: 800,
  height: 800,
  onRender: () => {},
  devicePixelRatio: 2,
  phi: 0,
  theta: 0.3,
  dark: 1,
  diffuse: 0.4,
  mapSamples: 16000,
  mapBrightness: 1.2,
  baseColor: [1, 1, 1],
  markerColor: [1, 1, 1],
  glowColor: [1, 1, 1],
  markers: [
    { location: [14.5995, 120.9842], size: 0.03 },
    { location: [19.076, 72.8777], size: 0.1 },
    { location: [23.8103, 90.4125], size: 0.05 },
    { location: [30.0444, 31.2357], size: 0.07 },
    { location: [39.9042, 116.4074], size: 0.08 },
    { location: [-23.5505, -46.6333], size: 0.1 },
    { location: [19.4326, -99.1332], size: 0.1 },
    { location: [40.7128, -74.006], size: 0.1 },
    { location: [34.6937, 135.5022], size: 0.05 },
    { location: [41.0082, 28.9784], size: 0.06 },
  ],
};

export function Globe({ className, config = GLOBE_CONFIG }) {
  return (
    <MotionVisibility>
      {(ref, { visible, paused, reducedMotion }) => (
        <div
          ref={ref}
          className={twMerge("mx-auto aspect-[1/1] w-full max-w-[600px]", className)}
        >
          <GlobeCanvas
            config={config}
            visible={visible}
            paused={paused}
            reducedMotion={reducedMotion}
          />
        </div>
      )}
    </MotionVisibility>
  );
}

const globeConfig = PropTypes.shape({
  phi: PropTypes.number,
});

Globe.propTypes = { className: PropTypes.string, config: globeConfig };

function GlobeCanvas({ config, visible, paused, reducedMotion }) {
  const [hasBeenVisible, setHasBeenVisible] = useState(false);
  const canvasRef = useRef(null);
  const pointerInteracting = useRef(null);
  const setRenderingRef = useRef(null);
  const drawStaticRef = useRef(null);

  const rotation = useMotionValue(0);
  const springRotation = useSpring(rotation, {
    mass: 1,
    damping: 30,
    stiffness: 100,
  });

  const updatePointerInteraction = (value) => {
    pointerInteracting.current = value;
    canvasRef.current.style.cursor = value !== null ? "grabbing" : "grab";
  };

  const updateMovement = (clientX) => {
    if (paused || !visible || pointerInteracting.current === null) return;
    const delta = clientX - pointerInteracting.current;
    pointerInteracting.current = clientX;
    rotation.set(rotation.get() + delta / MOVEMENT_DAMPING);
    if (reducedMotion) drawStaticRef.current?.();
  };

  useEffect(() => {
    if (visible) setHasBeenVisible(true);
  }, [visible]);

  useEffect(() => {
    if (!hasBeenVisible) return;

    const canvas = canvasRef.current;
    let phi = config.phi ?? 0;
    let width = canvas.offsetWidth;
    let frame = null;
    let running = false;
    let canDraw = false;
    let smoothRotation = false;

    const globe = createGlobe(canvas, {
      ...config,
      width: width * 2,
      height: width * 2,
      onRender: (state) => {
        state.phi = phi + (smoothRotation ? springRotation.get() : rotation.get());
        state.width = width * 2;
        state.height = width * 2;
      },
    });
    // Own the frame loop so rapid pause and resume cannot start competing COBE loops.
    globe.toggle(false);

    const draw = () => {
      globe.render();
      canvas.style.opacity = "1";
    };
    draw();
    const animate = () => {
      if (pointerInteracting.current === null) phi += 0.005;
      draw();
      frame = window.requestAnimationFrame(animate);
    };
    drawStaticRef.current = () => {
      if (canDraw && !running) draw();
    };
    setRenderingRef.current = (paused, reducedMotion) => {
      canDraw = !paused;
      smoothRotation = !reducedMotion;
      if (paused) {
        pointerInteracting.current = null;
        canvas.style.cursor = "grab";
      }
      const shouldRun = canDraw && !reducedMotion;
      if (shouldRun === running) {
        if (canDraw && !running) draw();
        return;
      }
      running = shouldRun;
      if (running) {
        frame = window.requestAnimationFrame(animate);
      } else {
        window.cancelAnimationFrame(frame);
        frame = null;
        if (canDraw) draw();
      }
    };

    const resize = () => {
      width = canvas.offsetWidth;
      drawStaticRef.current();
    };
    window.addEventListener("resize", resize);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      setRenderingRef.current = null;
      drawStaticRef.current = null;
      pointerInteracting.current = null;
      globe.destroy();
    };
  }, [config, hasBeenVisible, rotation, springRotation]);

  useEffect(() => {
    setRenderingRef.current?.(paused || !visible, reducedMotion);
  }, [config, hasBeenVisible, paused, reducedMotion, visible]);

  return (
    <canvas
      className="size-[30rem] opacity-0 motion-safe:transition-opacity motion-safe:duration-500 [contain:layout_paint_size]"
      ref={canvasRef}
      onPointerDown={(event) => {
        if (!paused && visible) updatePointerInteraction(event.clientX);
      }}
      onPointerUp={() => updatePointerInteraction(null)}
      onPointerCancel={() => updatePointerInteraction(null)}
      onPointerOut={() => updatePointerInteraction(null)}
      onMouseMove={(event) => updateMovement(event.clientX)}
      onTouchMove={(event) => {
        if (event.touches[0]) updateMovement(event.touches[0].clientX);
      }}
    />
  );
}

GlobeCanvas.propTypes = {
  config: globeConfig.isRequired,
  visible: PropTypes.bool.isRequired,
  paused: PropTypes.bool.isRequired,
  reducedMotion: PropTypes.bool.isRequired,
};
