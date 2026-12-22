export function beatAt(center, height) {
  return Math.max(0, Math.min(1, (.94 - center / Math.max(1, height)) / .65));
}

export function crossing(previous, current, height, center) {
  const threshold = center - height * .54;
  return previous != null && current > previous && current - previous < height * .35 &&
    previous < threshold && current >= threshold;
}
