const materials = {
  receipt: ["finsight", "#efbc88", "paper", '[data-landing="row"] .finsight__amount strong, .finsight__slip'],
  chart: ["finquant", "#9de4d3", "line", '[data-chart-selected="true"] .quant-mark:last-child'],
  channel: ["lapchat", "#c3d99f", "line", ".signal-lap-lane:not(.signal-lap-return) i"],
  page: ["legal", "#9d703f", "paper", ".shelf-legal-page"],
  citation: ["legal", "#9d703f", "paper", "mark[data-phrase], .shelf-legal-page"],
  quote: ["feedback", "#eab970", "paper", "mark[data-phrase], .signal-feedback-paper"],
  poster: ["vaaj", "#d3ceff", "film", ".shelf-vaaj-monitor, img[data-artifact], .shelf-vaaj-reel img"],
  plate: ["fridge", "#f6d6a8", "disc", '.fridge-meal:has(button[aria-expanded="true"]) img, .fridge-meal[data-match="true"] img, .fridge-plate img'],
  dot: ["findash", "#99503b", "disc", ".sales-observation[data-december]"],
  regression: ["findash", "#99503b", "line", ".sales-projected[data-artifact], .sales-fit[data-artifact]"],
  route: ["flight", "#a9ecf4", "line", '.route-flight-track[data-selected="true"][data-artifact]'],
  pass: ["flight", "#604330", "ticket", '.route-flight-pass[aria-pressed="true"] .route-flight-barcode'],
  mail: ["files", "#f3d1a8", "envelope", "[data-artifact]"],
  terminal: ["chat", "#9ce3b5", "line", "[data-shell=server] .route-terminal-command, .route-terminal-log[data-artifact]"],
  projection: ["anime", "#f1a28f", "film", "[data-artifact]"],
};

const adjacent = [
  ["receipt", "chart"], ["chart", "channel"], ["channel", "page"],
  ["citation", "quote"], ["quote", "poster"], ["poster", "plate"],
  ["plate", "dot"], ["regression", "route"], ["pass", "mail"],
  ["mail", "terminal"], ["terminal", "projection"], ["projection", "receipt"],
];

export function materialPair(from, to) {
  for (const pair of adjacent) {
    const [a, b] = pair.map(key => materials[key]);
    if (a[0] === from && b[0] === to) return [a, b];
    if (b[0] === from && a[0] === to) return [b, a];
  }
}

// Twelve clockwise stations let the same seam open, fold and close in reverse.
// Measurements are in theatre coordinates, independent of the page reframe.
export function contour(kind, rect, bounds) {
  const width = Math.min(rect.width, bounds.width * .74);
  const height = Math.min(rect.height, width * .64, 184);
  const cx = rect.left - bounds.left + rect.width / 2;
  const cy = rect.top - bounds.top + Math.min(rect.height / 2, 112);
  return Array.from({ length: 12 }, (_, i) => {
    const angle = (i - 4) * Math.PI / 6;
    const x = Math.cos(angle), y = Math.sin(angle);
    const edge = kind === "disc" ? 1 : Math.max(Math.abs(x), Math.abs(y));
    const notch = kind === "ticket" && (i === 4 || i === 10) ? .78 : 1;
    const fold = kind === "envelope" && i === 1 ? .45 : 1;
    return [cx + x / edge * width / 2 * notch, cy + y / edge * height / 2 * fold];
  });
}
