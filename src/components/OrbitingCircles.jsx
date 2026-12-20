import { twMerge } from "tailwind-merge";
import React from "react";
import PropTypes from "prop-types";
import { MotionVisibility } from "./Marquee";

export function OrbitingCircles({
  className,
  children,
  reverse,
  duration = 20,
  radius = 160,
  path = true,
  iconSize = 30,
  speed = 1,
  ...props
}) {
  const calculatedDuration = duration / speed;
  return (
    <MotionVisibility>
      {(ref, { visible, paused, reducedMotion }) => (
        <div ref={ref} className="absolute inset-0 flex items-center justify-center">
          {path && (
            <svg
              xmlns="http://www.w3.org/2000/svg"
              version="1.1"
              className="absolute inset-0 pointer-events-none size-full"
            >
              <circle
                className="stroke-1 stroke-white/10"
                cx="50%"
                cy="50%"
                r={radius}
                fill="none"
              />
            </svg>
          )}
          {React.Children.map(children, (child, index) => {
            const angle = (360 / React.Children.count(children)) * index;
            return (
              <div
                style={{
                  "--duration": calculatedDuration,
                  "--radius": radius,
                  "--angle": angle,
                  "--icon-size": `${iconSize}px`,
                }}
                className={twMerge(
                  `absolute flex size-[var(--icon-size)] transform-gpu animate-orbit items-center justify-center rounded-full ${
                    reverse ? "[animation-direction:reverse]" : ""
                  }`,
                  (!visible || paused || reducedMotion) && "[animation-play-state:paused]",
                  className
                )}
                {...props}
              >
                {child}
              </div>
            );
          })}
        </div>
      )}
    </MotionVisibility>
  );
}

OrbitingCircles.propTypes = {
  className: PropTypes.string,
  children: PropTypes.node,
  reverse: PropTypes.bool,
  duration: PropTypes.number,
  radius: PropTypes.number,
  path: PropTypes.bool,
  iconSize: PropTypes.number,
  speed: PropTypes.number,
};
