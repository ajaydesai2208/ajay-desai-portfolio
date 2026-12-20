import { twMerge } from "tailwind-merge";
import { useEffect, useMemo, useRef } from "react";
import PropTypes from "prop-types";
import { MotionVisibility } from "./Marquee";

function hexToRgb(hex) {
  hex = hex.replace("#", "");

  if (hex.length === 3) {
    hex = hex
      .split("")
      .map((char) => char + char)
      .join("");
  }

  const hexInt = parseInt(hex, 16);
  const red = (hexInt >> 16) & 255;
  const green = (hexInt >> 8) & 255;
  const blue = hexInt & 255;
  return [red, green, blue];
}

export const Particles = ({
  className = "",
  quantity = 100,
  staticity = 50,
  ease = 50,
  size = 0.4,
  refresh = false,
  color = "#ffffff",
  vx = 0,
  vy = 0,
  ...props
}) => {
  const options = useMemo(
    () => ({ quantity, staticity, ease, size, refresh, color, vx, vy }),
    [quantity, staticity, ease, size, refresh, color, vx, vy]
  );
  return (
    <MotionVisibility>
      {(ref, { visible, paused, reducedMotion }) => (
        <div
          className={twMerge("pointer-events-none", className)}
          ref={ref}
          aria-hidden="true"
          {...props}
        >
          <ParticleCanvas
            active={visible && !paused && !reducedMotion}
            options={options}
          />
        </div>
      )}
    </MotionVisibility>
  );
};

const particleOptions = {
  quantity: PropTypes.number,
  staticity: PropTypes.number,
  ease: PropTypes.number,
  size: PropTypes.number,
  refresh: PropTypes.bool,
  color: PropTypes.string,
  vx: PropTypes.number,
  vy: PropTypes.number,
};

Particles.propTypes = { ...particleOptions, className: PropTypes.string };

function ParticleCanvas({ active, options }) {
  const canvasRef = useRef(null);
  const setRunningRef = useRef(null);

  useEffect(() => {
    const { quantity, staticity, ease, size, color, vx, vy } = options;
    const canvas = canvasRef.current;
    const container = canvas.parentElement;
    const context = canvas.getContext("2d");
    if (!context) return;

    const rgb = hexToRgb(color).join(", ");
    const mouse = { x: 0, y: 0 };
    let circles = [];
    let width = 0;
    let height = 0;
    let dpr = 0;
    let frame = null;
    let running = false;

    const createCircle = (initial = false) => {
      const targetAlpha = Number((Math.random() * 0.6 + 0.1).toFixed(1));
      return {
        x: Math.floor(Math.random() * width),
        y: Math.floor(Math.random() * height),
        translateX: 0,
        translateY: 0,
        size: Math.floor(Math.random() * 2) + size,
        alpha: initial ? targetAlpha : 0,
        targetAlpha,
        dx: (Math.random() - 0.5) * 0.1,
        dy: (Math.random() - 0.5) * 0.1,
        magnetism: 0.1 + Math.random() * 4,
      };
    };

    const draw = () => {
      context.clearRect(0, 0, width, height);
      for (const circle of circles) {
        context.beginPath();
        context.arc(
          circle.x + circle.translateX,
          circle.y + circle.translateY,
          circle.size,
          0,
          2 * Math.PI
        );
        context.fillStyle = `rgba(${rgb}, ${circle.alpha})`;
        context.fill();
      }
    };

    const resize = () => {
      const nextWidth = container.offsetWidth;
      const nextHeight = container.offsetHeight;
      const nextDpr = window.devicePixelRatio || 1;
      if (width === nextWidth && height === nextHeight && dpr === nextDpr) return;
      width = nextWidth;
      height = nextHeight;
      dpr = nextDpr;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      circles = Array.from({ length: quantity }, () => createCircle(true));
      draw();
    };

    const onMouseMove = (event) => {
      if (!running) return;
      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left - width / 2;
      const y = event.clientY - rect.top - height / 2;
      if (Math.abs(x) < width / 2 && Math.abs(y) < height / 2) {
        mouse.x = x;
        mouse.y = y;
      }
    };

    const animate = () => {
      circles.forEach((circle, i) => {
        const x = circle.x + circle.translateX;
        const y = circle.y + circle.translateY;
        const edge = Math.min(x, width - x, y, height - y) - circle.size;
        circle.alpha = edge > 20
          ? Math.min(circle.alpha + 0.02, circle.targetAlpha)
          : circle.targetAlpha * Math.max(0, edge / 20);
        circle.x += circle.dx + vx;
        circle.y += circle.dy + vy;
        circle.translateX += (mouse.x * circle.magnetism / staticity - circle.translateX) / ease;
        circle.translateY += (mouse.y * circle.magnetism / staticity - circle.translateY) / ease;
        if (
          circle.x < -circle.size || circle.x > width + circle.size ||
          circle.y < -circle.size || circle.y > height + circle.size
        ) {
          circles[i] = createCircle();
        }
      });
      draw();
      frame = window.requestAnimationFrame(animate);
    };

    setRunningRef.current = (nextRunning) => {
      if (running === nextRunning) return;
      running = nextRunning;
      if (running) {
        window.addEventListener("mousemove", onMouseMove, { passive: true });
        frame = window.requestAnimationFrame(animate);
      } else {
        window.removeEventListener("mousemove", onMouseMove);
        window.cancelAnimationFrame(frame);
        frame = null;
        mouse.x = 0;
        mouse.y = 0;
      }
    };

    resize();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(resize);
    observer?.observe(container);
    window.addEventListener("resize", resize);
    return () => {
      setRunningRef.current(false);
      setRunningRef.current = null;
      observer?.disconnect();
      window.removeEventListener("resize", resize);
    };
  }, [options]);

  useEffect(() => {
    setRunningRef.current?.(active);
  }, [active, options]);

  return <canvas ref={canvasRef} className="size-full" />;
}

ParticleCanvas.propTypes = {
  active: PropTypes.bool.isRequired,
  options: PropTypes.shape(particleOptions).isRequired,
};
