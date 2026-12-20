import { motion } from "motion/react";
import PropTypes from "prop-types";
import { MotionVisibility } from "./Marquee";
const Card = ({ style, text, image, containerRef }) => {
  return (
    <MotionVisibility>
      {(ref, { visible, paused, reducedMotion }) => {
        const animate = visible && !paused && !reducedMotion;
        return image && !text ? (
            <motion.img
              ref={ref}
              className="absolute w-15 cursor-grab"
              src={image}
              loading="lazy"
              decoding="async"
              style={style}
              whileHover={animate ? { scale: 1.05 } : undefined}
              drag
              dragMomentum={animate}
              dragConstraints={containerRef}
              dragElastic={1}
            />
          ) : (
            <motion.div
              ref={ref}
              className="absolute px-1 py-4 text-xl text-center rounded-full ring ring-gray-700 font-extralight bg-storm w-[12rem] cursor-grab"
              style={style}
              whileHover={animate ? { scale: 1.05 } : undefined}
              drag
              dragMomentum={animate}
              dragConstraints={containerRef}
              dragElastic={1}
            >
              {text}
            </motion.div>
          );
      }}
    </MotionVisibility>
  );
};

Card.propTypes = {
  style: PropTypes.object,
  text: PropTypes.node,
  image: PropTypes.string,
  containerRef: PropTypes.shape({ current: PropTypes.object }),
};

export default Card;
