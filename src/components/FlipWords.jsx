"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import PropTypes from "prop-types";
import { twMerge } from "tailwind-merge";
import { MotionVisibility } from "./Marquee";

export const FlipWords = ({ words, duration = 3000, className }) => {
  return (
    <MotionVisibility>
      {(ref, { visible, paused, reducedMotion }) => (
        <div ref={ref} className="relative">
          <AnimatedWords
            words={words}
            duration={duration}
            className={className}
            active={visible && !paused && !reducedMotion}
          />
        </div>
      )}
    </MotionVisibility>
  );
};

const wordProps = {
  words: PropTypes.arrayOf(PropTypes.string).isRequired,
  duration: PropTypes.number,
  className: PropTypes.string,
};
FlipWords.propTypes = wordProps;

function AnimatedWords({ words, duration, className, active }) {
  const [index, setIndex] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const currentWord = words[index] ?? words[0] ?? "";
  const wordClassName = twMerge("z-10 inline-block relative text-left", className);

  useEffect(() => {
    if (!active) {
      setIsAnimating(false);
      return;
    }
    if (isAnimating || words.length < 2) return;
    const timer = window.setTimeout(() => {
      setIndex((index + 1) % words.length);
      setIsAnimating(true);
    }, duration);
    return () => window.clearTimeout(timer);
  }, [active, index, isAnimating, words.length, duration]);

  if (!active || words.length < 2) {
    return <span className={wordClassName}>{currentWord}</span>;
  }

  return (
    <AnimatePresence
      onExitComplete={() => {
        setIsAnimating(false);
      }}
    >
      <motion.div
        initial={{
          opacity: 0,
          y: 10,
        }}
        animate={{
          opacity: 1,
          y: 0,
        }}
        transition={{
          type: "spring",
          stiffness: 100,
          damping: 10,
        }}
        exit={{
          opacity: 0,
          y: -40,
          x: 40,
          filter: "blur(8px)",
          scale: 2,
          position: "absolute",
        }}
        className={wordClassName}
        key={index}
      >
        {/* edit suggested by Sajal: https://x.com/DewanganSajal */}
        {currentWord.split(" ").map((word, wordIndex) => (
          <motion.span
            key={word + wordIndex}
            initial={{ opacity: 0, y: 10, filter: "blur(8px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{
              delay: wordIndex * 0.3,
              duration: 0.3,
            }}
            className="inline-block whitespace-nowrap"
          >
            {word.split("").map((letter, letterIndex) => (
              <motion.span
                key={word + letterIndex}
                initial={{ opacity: 0, y: 10, filter: "blur(8px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{
                  delay: wordIndex * 0.3 + letterIndex * 0.05,
                  duration: 0.2,
                }}
                className="inline-block"
              >
                {letter}
              </motion.span>
            ))}
            <span className="inline-block">&nbsp;</span>
          </motion.span>
        ))}
      </motion.div>
    </AnimatePresence>
  );
}

AnimatedWords.propTypes = { ...wordProps, active: PropTypes.bool.isRequired };
