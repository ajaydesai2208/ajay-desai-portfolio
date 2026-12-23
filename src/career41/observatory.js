import { comparison } from "../flight/studies.js";
import { salesFigures } from "../products/table/sales-model.js";
import { inventory } from "./dealerState";
import {
  sampleFill,
  replayReceipt,
  receiptUnits,
  reviewArchive,
  retrieveReview,
  filingRows,
  lookupFiling,
  claimId,
} from "./roleScenes";

const { sin, cos, PI } = Math;
const tau = 2 * PI;
const ice = "#b3efff",
  hot = "#ffb379",
  white = "#f2f7ff";
const clamp = (x) => Math.min(1, Math.max(0, x));
const ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));

const tracks = comparison(true);
const sales = salesFigures({ corrected: true, forecast: true });
const memo = retrieveReview("deadline", true);
const record = lookupFiling("index", claimId).match;

// A fixed world keeps the geometry independent of device pixels.
function optics(c) {
  function path(points, color, width = 1, fill) {
    c.beginPath();
    for (const [x, y] of points) c.lineTo(x, y);
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }
  function glow(x, y, r, color = ice) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(0.12, color + "66");
    g.addColorStop(1, color + "00");
    c.fillStyle = g;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  function ring(x, y, r, tilt, color, rotate = 0) {
    c.beginPath();
    c.ellipse(x, y, r, r * tilt, rotate, 0, tau);
    c.strokeStyle = color;
    c.lineWidth = 1;
    c.stroke();
  }
  function type(text, x, y, size = 13, color = ice) {
    c.textAlign = "center";
    c.fillStyle = color;
    c.font = "500 " + size + "px ui-monospace, monospace";
    c.fillText(text, x, y);
  }
  return { path, glow, ring, type };
}

// Fold the outgoing face through its edge, then fly the new face into its own drawing.
function turnRecord(c, entry, x, y, source, destination) {
  const turn = ease((entry - 0.12) / 0.44);
  const land = ease((entry - 0.42) / 0.58);
  const face = entry < 0.34 ? source : destination;
  const scale = 1 + (1 - land) * (face.height > 100 ? 0.12 : 0.55);
  const { width: w, height: h } = face;
  c.save();
  c.translate(245 + (x - 245) * land, 104 + (y - 104) * land - 22 * sin(land * PI));
  const lift = sin(turn * PI);
  c.rotate((land - 1) * 0.12);
  if (lift > 0.01) {
    c.fillStyle = "#02091480";
    c.beginPath();
    c.ellipse(-12 * lift, h * 0.46, w * 0.48, 6 * lift, -0.08, 0, tau);
    c.fill();
    optics(c).glow(0, -h * 0.32, 27 * lift, face.edge);
    c.transform(1, 0, -0.09 * lift, 1, 0, 0);
  }
  c.scale(scale * Math.max(0.025, Math.abs(cos(turn * PI))), scale);
  const light = c.createLinearGradient(w / 2, -h / 2, -w / 2, h / 2);
  light.addColorStop(0, face.light);
  light.addColorStop(1, face.shade);
  c.fillStyle = "#020914b0";
  c.fillRect(-w / 2 - 3, -h / 2 + 4, w, h);
  c.fillStyle = light;
  c.fillRect(-w / 2, -h / 2, w, h);
  c.strokeStyle = face.edge;
  c.strokeRect(-w / 2, -h / 2, w, h);
  face.draw();
  c.restore();
}

// The sample is a CSS replay. Read its visible results, including the static
// fallback, before hover or replay can move the paper independently.
function tradeReceipt(role) {
  const trade = role.querySelector(".trade41");
  const state = trade.dataset.trace;
  if (state !== "sample") {
    return { booked: state !== "reset", duplicate: state === "repeat", progress: 1 };
  }
  const visible = selector => getComputedStyle(trade.querySelector(selector)).opacity === "1";
  const booked = visible(".trade44-booked-units");
  const duplicate = booked && visible(".trade44-log p:last-child strong");
  const beat = Number(trade.querySelector(".trade41-figure").style.getPropertyValue("--beat"));
  const progress = duplicate ? 1 : booked
    ? 0.42 + 0.37 * clamp((beat - 0.47) / 0.31)
    : 0.14 + 0.28 * clamp((beat - 0.12) / 0.35);
  return { booked, duplicate, progress };
}

function scene(c, kind, p, t, bikes, role, entry, tilt, receipt) {
  const state = role.querySelector("[data-trace]")?.dataset.trace;
  const { path, glow, type } = optics(c);
  const ink = "#102337";
  const mint = "#97f4ce";
  const gold = "#ffda9f";
  const beat = (start, end) => ease((p - start) / (end - start));
  function slab(x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function caption(text, color = white) {
    type(text, 245, 207, 17, color);
  }
  function ticket(color) {
    return {
      width: 136, height: 65, light: "#26415a", shade: "#06121e", edge: color,
      draw() {
        for (let i = 0; i < 7; i++) slab(-59, -27 + i * 8, 4, 4, color + "84");
        type(sampleFill.id, 5, -6, 19, white);
        slab(-46, 1, 101, 1, color + "70");
        type("+" + sampleFill.units + " units", 5, 21, 16, color);
      },
    };
  }
  function passage(mark) {
    return {
      width: 244, height: 136, light: "#fffbee", shade: "#bccad0", edge: white,
      draw() {
        type(memo.source, 0, -42, 15, ink);
        slab(-105, -32, 210, 1, ink);
        c.font = "bold 21px Georgia, serif";
        c.fillText(memo.memo.title, 0, -6);
        slab(-88, 5, 176 * mark, 25, "#ffbd64");
        type(memo.memo.evidence.split(" of ")[0], 0, 24, 18, ink);
        slab(-94, 40, 188, 2, "#64778b");
        slab(-94, 48, 121, 2, "#64778b");
      },
    };
  }

  c.save();
  // Raking light on the work surface stays behind the paper as the camera moves.
  const light = c.createLinearGradient(320 - 18 * tilt + 5 * sin(t), 0, 395, 194);
  light.addColorStop(0, "#335a8600");
  light.addColorStop(0.46, "#4076a239");
  light.addColorStop(1, "#16264500");
  slab(14, 0, 462, 183, light);
  c.translate(tilt * 4, 0);
  if (kind === "storefront") {
    const included = Array.from(
      role.querySelectorAll('[data-dealer-vehicle][data-included="true"]'),
      (node) => node.dataset.dealerVehicle,
    );
    const active = role.querySelector(".dealer44-preview").dataset.tool;
    const offer = role.querySelector('[data-included="true"][data-offer]')?.dataset.offer;
    const reveal = beat(0.18, 0.52);
    const focus = beat(0.34, 0.79);
    c.save();
    c.translate(151 - 44 * focus, 99 + 8 * focus);
    c.scale(1.22 - 0.33 * focus, 1.22 - 0.33 * focus);
    for (let i = 0; i < 3; i++) {
      const part = bikes[i + 3];
      const drop = beat(i * 0.08, 0.23 + i * 0.08);
      if (part?.naturalWidth) c.drawImage(part, -111, -82 - (1 - drop) * i * 23, 222, 164);
    }
    c.restore();

    c.save();
    c.translate(344 + 36 * (1 - reveal), 97);
    c.globalAlpha *= 0.26 + 0.74 * reveal;
    c.transform(0.76 + 0.24 * reveal, -0.14 * (1 - reveal), 0, 1, 0, 0);
    slab(-124, -70, 244, 157, "#000819bc");
    slab(-120, -77, 240, 154, "#102237");
    slab(-120, -77, 240, 29, "#284461");
    for (let i = 0; i < 3; i++) glow(-107 + i * 10, -63, 4);
    type(active, 18, -57, 16, white);
    if (!included.length) type("No matches", 0, 19, 18, hot);
    included.forEach((id, i) => {
      const y = 15 + (i - (included.length - 1) / 2) * 40;
      slab(-112, y - 19, 224, 38, i % 2 ? "#18334e" : "#203e58");
      const index = inventory.findIndex(vehicle => vehicle.id === id);
      const flight = beat(0.23 + i * 0.085, 0.62 + i * 0.085);
      c.save();
      c.globalAlpha *= ease((flight - 0.65) * 3);
      type(inventory[index].name, 33, y + 5, 15, white);
      c.restore();
    });
    c.restore();
    included.forEach((id, i) => {
      const flight = beat(0.23 + i * 0.085, 0.62 + i * 0.085);
      const lift = sin(PI * flight);
      const x = 105 + i * 24 + (161 - i * 24) * flight;
      const y = 136 + i * 10 + (112 + (i - (included.length - 1) / 2) * 40 - 136 - i * 10) * flight;
      const image = bikes[inventory.findIndex(vehicle => vehicle.id === id)];
      c.save();
      c.translate(x, y - lift * 58);
      c.rotate(-0.21 * lift);
      const width = 60 + 106 * lift;
      glow(0, 0, width * 0.42, ice);
      if (image?.naturalWidth) c.drawImage(image, -width / 2, -width * 0.32, width, width * 0.64);
      c.restore();
    });
    const rebate = offer === "applied" ? "  /  Rebate" : offer === "preview" && active === "Promotions" ? "  /  Preview" : "";
    caption(state + "  /  " + included.length + " of " + inventory.length + " vehicles" + rebate);
  } else if (kind === "tape") {
    const { booked, duplicate } = receipt;
    const replaying = receipt.replaying;
    const send = beat(0.14, replaying ? 0.47 : 0.42);
    const second = duplicate || replaying ? beat(0.53, 0.78) : 0;
    const stop = duplicate ? beat(0.78, 0.89) : 0;
    const listing = entry < 1 && role.previousElementSibling.querySelector(".dealer44-preview img");
    // Only the original crosses the registration line. The carbon copy rebounds.
    const gate = 223;
    slab(gate, 21, 2, 150, booked ? mint : ice + "55");
    slab(231, 21, 230, 150, "#0c2033");
    slab(231, 99, 230, 1, "#5f889d");
    type("KITE", 414, 66, 18, mint);
    type(receiptUnits(receipt), 348, 149, 46, white);
    type("units", 421, 146, 15);
    turnRecord(c, listing?.naturalWidth ? clamp(entry * 2) : 1, 107 + (booked || replaying ? 194 : 40) * send, 60, {
      width: 116, height: 74, light: "#345375", shade: "#091423", edge: ice,
      draw: () => c.drawImage(listing, -56, -36, 112, 72),
    }, ticket(mint));
    if (booked) glow(gate, 59, 8 + 24 * (1 - beat(0.42, 0.53)), mint);
    if (second) {
      c.save();
      c.globalAlpha *= clamp(4 * second);
      const x = 96 + 58 * second - 17 * stop;
      turnRecord(c, 1, x, 134, null, ticket(hot));
      path([[x - 61, 161], [x - 61 + 122 * stop, 161 - 54 * stop]], hot, 3);
      glow(gate, 135, 6 + 25 * sin(stop * PI), hot);
      c.restore();
    }
    if (replaying && duplicate) type("Sample complete · returning to demo", 245, 183, 14, mint);
    caption(duplicate ? "Duplicate stopped" : booked ? "Fill accepted" : "Opening position", duplicate ? hot : white);
  } else if (kind === "paper") {
    const pull = beat(0.22, 0.62);
    const cite = state === "cited";
    const mark = cite ? beat(0.61, 0.8) : 0;
    reviewArchive.forEach((doc, i) => {
      if (doc.passage) return;
      c.save();
      c.translate(63 + i * 71 - (i > 3 ? 71 : 0) * pull, 91 + 20 * pull);
      c.rotate((i - 3) * 0.055 - 0.09 * pull);
      c.scale(1 - 0.36 * pull, 1 - 0.12 * pull);
      slab(-42, -54, 87, 117, "#030819aa");
      slab(-40, -58, 86, 112, "#26405b");
      slab(-40, -58, 86, 1, ice);
      type(doc.number, -16, -29, 18, white);
      for (let j = 0; j < 8; j++) slab(-28, -17 + j * 8, 51 - j % 3 * 4, 2, "#6d8da9");
      c.restore();
    });
    if (state !== "removed") {
      const page = passage(mark);
      const flip = clamp(entry * 1.65);
      turnRecord(c, flip, 276 + 36 * pull, 97 - 13 * sin(PI * pull), ticket(mint), page);
      if (mark > 0 && mark < 1) glow(224 + 176 * mark, 114, 13, gold);
    }
    if (!cite) caption(state === "removed" ? "Memo 14 unavailable" : "No supporting passage", hot);
    else caption(mark === 1 ? memo.source + "  /  " + memo.answer.split(" of ")[0] : "Annual review deadline?");
  } else {
    const ledger = role.querySelector(".claims41");
    const scan = ledger.dataset.lookup === "scan";
    const compare = !scan && !ledger.hasAttribute("data-input") && !ledger.hasAttribute("data-replaying");
    const hit = filingRows.indexOf(record);
    const seek = beat(compare ? 0.46 : 0.26, 0.66);
    const sweep = compare ? beat(0.14, 0.43) : 0;
    const open = beat(0.64, 0.82);
    const point = (i) => [51 + (i % 6) * 36, 83 + Math.floor(i / 6) * 25];
    const [x, y] = point(hit);
    const current = scan ? Math.round(hit * seek) : hit;
    filingRows.forEach((row, i) => {
      const [left, top] = point(i);
      const selected = seek === 1 && row === record;
      const checked = (scan && seek > 0 && i <= current) ||
        (sweep > 0 && seek < 0.35 && i <= Math.round(hit * sweep));
      const color = selected ? hot : checked ? ice : "#527995";
      slab(left - 14, top - 10, 28, 21, selected || checked ? color : "#193248");
      slab(left - 14, top - 10, 28, 1, color);
      type(row.id.slice(-2), left, top + 5, 14, checked || selected ? ink : ice);
    });
    if (sweep > 0 && seek === 0) glow(...point(Math.round(hit * sweep)), 16, ice);
    else if (scan) glow(...point(current), 13, ice);
    else {
      const arc = u => [
        u < 0.48 ? 141 - 121 * ease(u / 0.48) : 20 + (x - 20) * ease((u - 0.81) / 0.19),
        48 + (y - 48) * ease((u - 0.31) / 0.56),
      ];
      path(Array.from({ length: 38 }, (_, i) => arc(seek * i / 37)), hot, 2);
      glow(...arc(seek), 13, hot);
    }
    c.save();
    c.translate(366, 101);
    for (let i = 4; i >= 0; i--) {
      slab(-94 - i * 3, -69 + i * 3, 188, 135, i ? "#546b81" : "#d6e3eb");
      slab(-94 - i * 3, 66 + i * 3, 188, 1, "#172839");
    }
    type("Claims ledger", 0, -38, 18, ink);
    slab(-79, -25, 158, 1, ink);
    c.globalAlpha *= open;
    filingRows.filter(row => row.page === record.page).forEach((row, i) => {
      if (row === record) slab(-81, -16 + i * 36, 162, 30, "#ffc58e");
      type(row.id, -36, 5 + i * 36, 18, ink);
      type("p. " + row.page, 44, 5 + i * 36, 16, ink);
    });
    c.restore();
    if (open && open < 1) glow(x + (366 - x) * open, y - 57 * open, 19, hot);
    const cited = entry < 1 && role.previousElementSibling.querySelector(".research41-paper mark");
    turnRecord(c, cited ? clamp(entry * 2) : 1, 141, 41, passage(1), {
      width: 149, height: 36, light: "#4b3741", shade: "#1d1823", edge: hot,
      draw: () => type(claimId, 0, 7, 21, white),
    });
    caption(open === 1
      ? "Page " + record.page + (scan ? "  /  " + (hit + 1) + " records scanned" : "  /  one indexed lookup")
      : sweep > 0 && seek === 0 ? "Sequential scan  /  " + (1 + Math.round(hit * sweep)) + " records"
      : "Find the matching record");
  }
  c.restore();
}

// Each route is illustrative. Never advance the user's product state here.
function trace(c, key, p, art) {
  const { path, glow, ring, type } = optics(c);
  const beat = (start, end) => ease((p - start) / (end - start));
  function reveal(alpha, draw) {
    if (!alpha) return;
    c.save();
    c.globalAlpha *= alpha;
    draw();
    c.restore();
  }
  function tick(x, y, amount, color = ice) {
    reveal(amount, () =>
      path(
        [
          [x - 10, y],
          [x - 3, y + 7],
          [x + 11, y - 9],
        ],
        color,
        3,
      ),
    );
  }
  const node = (x, y, color = ice) => {
    ring(x, y, 8, 1, color);
    glow(x, y, 9, color);
  };

  function strand(f, color, amount) {
    const points = Array.from({ length: 49 }, (_, i) => f(i / 48));
    path(points, color + "45", 1.6);
    if (!amount) return;
    path([...points.slice(0, Math.ceil(48 * amount)), f(amount)], color, 2.5);
    glow(...f(amount), 18, color);
  }
  function screen(x, y, w, h, color) {
    path(
      [
        [x, y],
        [x + w, y],
        [x + w, y + h],
        [x, y + h],
        [x, y],
      ],
      color,
      1.5,
      "#081320",
    );
    path(
      [
        [x, y + 17],
        [x + w, y + 17],
      ],
      color + "80",
    );
    for (let i = 0; i < 3; i++) glow(x + 10 + i * 8, y + 9, 3, color);
  }
  if (key === "finsight") {
    const live = c.canvas.closest(".stage41")
      .querySelector(".frame41:not([hidden]) .finsight")?.dataset ?? {};
    const synced = live.synced === "true";
    const connected = live.connected === "true";
    const posted = synced && live.pending === "false";
    if (!connected) {
      screen(45, 70, 116, 90, ice);
      screen(329, 70, 116, 90, ice);
      type("Bank", 103, 130, 22, white);
      type("Budget", 387, 130, 22, white);
      const probe = beat(0.05, 0.72);
      strand((q) => [161 + q * 60, 115], ice, probe);
      strand((q) => [329 - q * 60, 115], ice, probe);
      reveal(beat(0.55, 0.92), () => type("Disconnected", 245, 190, 19, hot));
      return;
    }
    for (const [i, id] of ["TX-01", synced ? "TX-03" : "TX-02"].entries()) {
      const y = 75 + i * 84;
      const scan = beat(0.08 + i * 0.28, 0.38 + i * 0.28);
      const color = i || !synced ? ice : hot;
      const x = 87 + 119 * scan + (i && posted ? 176 * beat(0.67, 0.95) : 0);
      path(
        [
          [42, y],
          [447, y],
        ],
        ice + "39",
      );
      screen(x - 45, y - 24, 90, 46, scan === 1 ? color : ice);
      type(id, x, y + 14, 20, white);
      reveal(scan, () => {
        path(
          [
            [256, y - 30],
            [256, y + 30],
          ],
          color,
          3,
        );
        glow(256, y, 19, color);
      });
    }
    reveal(beat(0.38, 0.52), () => {
      type(synced ? "Skipped" : "Posted", 359, 82, 23, synced ? hot : ice);
      if (live.example) type("What if: $" + live.example, 359, 48, 17, hot);
    });
    reveal(beat(0.68, 0.94), () => {
      if (!posted) type(synced ? "Pending" : "Posted", 359, 166, 23);
      if (live.budget) type(live.budget, 369, 207, 18, white);
    });
    if (posted) tick(449, 159, beat(0.9, 1));
  } else if (key === "finquant") {
    const live = c.canvas.closest(".stage41")
      .querySelector(".frame41:not([hidden]) .quant")?.dataset ?? {};
    const raw = comparison(false);
    const indexed = live.indexed === "true";
    const align = indexed ? beat(0.25, 0.71) : 0;
    const sweep = beat(0.02, 0.34);
    const cursor = 68 + 285 * sweep;
    for (const v of [0, 0.5, 1]) {
      const y = 185 - v * 146;
      path(
        [
          [68, y],
          [353, y],
        ],
        ice + "38",
      );
      reveal(Math.abs(2 * align - 1), () =>
        type(align < 0.5 ? "$" + (40 + 100 * v) : 95 + 25 * v, 36, y + 6, 17),
      );
    }
    path(
      [
        [cursor, 26],
        [cursor, 193],
      ],
      white + "66",
    );
    tracks.forEach(({ label, values }, i) => {
      const color = i ? hot : ice;
      const selected = label === (live.selected ?? "A");
      const close = indexed ? values.at(-1).toFixed(1) : "$" + raw[i].values.at(-1);
      const pts = values.map((value, j) => {
        const a = (raw[i].values[j] - 40) / 100;
        return [68 + 57 * j, 185 - 146 * (a + ((value - 95) / 25 - a) * align)];
      });
      const index = Math.min(4, Math.floor(5 * sweep));
      const y = pts[index][1] + (5 * sweep - index) * (pts[index + 1][1] - pts[index][1]);
      path(pts, color + "40", 2);
      path([...pts.slice(0, index + 1), [cursor, y]], color, selected ? 4 : 1.5);
      pts.forEach(([x, y]) => {
        if (x <= cursor) ring(x, y, 4, 1, color);
      });
      glow(cursor, y, selected ? 25 : 9, color);
      reveal(beat(0.72, 0.92), () =>
        type(label + " " + close, 408, pts.at(-1)[1] + 6, 19, selected ? white : color),
      );
    });
  } else if (key === "findash") {
    const live = c.canvas.closest(".stage41")
      .querySelector(".frame41:not([hidden]) .sales")?.dataset ?? {};
    const showForecast = live.forecast === "true";
    const hasSale = live.correction === "true";
    const figures = hasSale ? sales : salesFigures({ corrected: false, forecast: showForecast });
    const corrected = hasSale ? beat(0.21, 0.43) : 0;
    const step = showForecast ? 17 : 36;
    const december = 46 + 11 * step;
    const height = (v) => 175 - (v - 14600) * 0.046;
    path(
      [
        [38, 175],
        [452, 175],
      ],
      ice + "70",
    );
    figures.observed.forEach((v, i) => {
      const x = 46 + i * step;
      const y = height(i === 11 && hasSale ? v - 780 * (1 - corrected) : v);
      path(
        [
          [x, 175],
          [x, y],
        ],
        ice + "38",
        10,
      );
      path(
        [
          [x, 175],
          [x, 175 + (y - 175) * beat(i * 0.012, i * 0.012 + 0.13)],
        ],
        ice,
        10,
      );
    });

    const start = height(figures.fitted[0]),
      mid = height(figures.fitted.at(-1));
    const fit = beat(0.44, showForecast ? 0.67 : 0.94);
    path(
      [
        [46, start],
        [46 + 11 * step * fit, start + (mid - start) * fit],
      ],
      hot,
      3,
    );
    reveal(corrected, () => {
      ring(december, height(figures.observed.at(-1)), 9, 1, white);
      type("+$780", december - 48, 55, 19, white);
    });
    type("Recorded", (46 + december) / 2, 201, 18);
    if (showForecast) {
      const end = height(figures.projected.at(-1));
      const forecast = beat(0.66, 0.96);
      const tip = [december + 204 * forecast, mid + (end - mid) * forecast];
      c.setLineDash([6, 5]);
      path([[december, mid], tip], hot, 3);
      c.setLineDash([]);
      reveal(forecast, () => glow(...tip, 19, hot));
      type("Projected", 346, 201, 18, hot);
    } else {
      glow(46 + 11 * step * fit, start + (mid - start) * fit, 19, hot);
    }
  } else if (key === "lapchat") {
    const live = c.canvas.closest(".stage41")
      .querySelector(".frame41:not([hidden]) .signal-lap")?.dataset ?? {};
    const link = live.lastLink;
    const delivered = live.phase === "delivered";
    const send = link ? beat(0.06, 0.45) * (link === "offline" ? 0.42 : 1) : 0;
    const ack = beat(0.51, 0.91) * (delivered ? 1 : link === "lost" ? 0.42 : 0);
    for (const [x, q, color] of [
      [111, send, ice],
      [379, ack, hot],
    ]) {
      for (let i = 0; i < 3; i++) {
        const wave = ease(1.5 * q - i * 0.24);
        reveal(1 - wave, () => ring(x, 115, 29 + wave * 76, 1, color + "88"));
      }
      ring(x, 115, 29, 1, color + "90");
      node(x, 115, color);
    }
    strand((q) => [111 + 268 * q, 115 - 77 * sin(q * PI)], ice, send);
    strand((q) => [379 - 268 * q, 115 + 77 * sin(q * PI)], hot, ack);
    type(Number(live.retries) ? "Retry " + live.retries : "UDP", 245, 74, 21);
    if (!link) {
      reveal(beat(0.08, 0.75), () => type("Ready", 245, 122, 21, white));
      type(live.link === "offline" ? "Offline" : live.link === "lost" ? "Drop ACK" : "Online", 245, 165, 18);
      return;
    }
    if (send > 0.56) path([[253, 31], [264, 40], [251, 46]], ice, 2);
    if (delivered) {
      reveal(ack, () => type("ACK", 245, 165, 21, hot));
      if (ack > 0.56) path([[237, 185], [226, 190], [239, 199]], hot, 2);
      tick(58, 115, beat(0.9, 1));
    } else {
      const lostAck = link === "lost";
      reveal(beat(lostAck ? 0.85 : 0.42, lostAck ? 1 : 0.62), () => {
        type("×", lostAck ? 266 : 224, lostAck ? 198 : 44, 26, white);
        type(lostAck ? "ACK lost" : "Offline", 245, 165, 19, hot);
        type(live.phase === "failed" ? "Unconfirmed" : "Waiting", 245, 122, 20, white);
      });
    }
  } else if (key === "chat") {
    const stage = document.querySelector(".route-terminal[data-trace]");
    if (!stage) return;
    const { phase, pending, reply, port, status } = JSON.parse(stage.dataset.trace);
    const connected = phase === "waiting" || phase === "prompt";
    const closed = phase === "closed" || phase === "server-exited";
    for (let i = 0; i < 2; i++) {
      const x = 28 + i * 277;
      screen(x, 54, 157, 118, ice);
      type(i ? "SERVER" : "CLIENT", x + 78, 100, 17);
      const label = i ? status.server : status.client;
      reveal(beat(0.04, 0.28), () => type(label, x + 78, 130, label.length > 12 ? 13 : 18, white));
      if (i && pending) type(pending + " queued", x + 78, 155, 16, hot);
    }
    if (connected) {
      strand((q) => [185 + 120 * q, 122], ice, beat(0.2, 0.55));
      if (reply) strand((q) => [305 - 120 * q, 150], hot, beat(0.58, 0.91));
    } else if (phase === "stopped") {
      const open = beat(0.18, 0.76);
      for (const side of [-1, 1]) node(245 + side * (60 - 24 * open), 122);
    } else if (phase === "listening") {
      const pulse = beat(0.2, 0.9);
      ring(305, 122, 8 + 30 * pulse, 1, hot);
    } else if (closed) {
      const gap = 38 * beat(0.15, 0.7);
      path([[185, 122], [245 - gap, 122]], ice);
      path([[245 + gap, 122], [305, 122]], hot);
    }
    type(":" + port, 245, 95, 17, hot);
  } else if (key === "files") {
    const stage = document.querySelector(".route-mail[data-trace]");
    if (!stage) return;
    const { phase, extension, day, due } = JSON.parse(stage.dataset.trace);
    const schedule = beat(0.1, 0.47);
    const deliver = phase === "delivered" ? beat(0.48, 0.9) : 0;
    type(day, 245, 195, 17, hot);
    type(due || "Inbox", 395, 195, 17);
    type(phase === "empty" && extension ? "Unsupported" : phase, 94, 195, 17);
    ring(245, 119, 47, 1, hot);
    for (let i = 0; i < 12; i++) {
      const angle = (i * tau) / 12;
      path(
        [
          [245 + 39 * cos(angle), 119 + 39 * sin(angle)],
          [245 + 44 * cos(angle), 119 + 44 * sin(angle)],
        ],
        hot,
        2,
      );
    }
    const angle = tau * schedule - PI / 2;
    path(
      [
        [265, 130],
        [245, 119],
        [245 + 34 * cos(angle), 119 + 34 * sin(angle)],
      ],
      hot,
      3,
    );
    path(
      [
        [344, 95],
        [446, 95],
        [446, 164],
        [344, 164],
        [344, 95],
        [395, 132],
        [446, 95],
      ],
      ice,
      2,
      "#0a182b",
    );
    const x = 94 + 301 * deliver,
      y = 122 - 83 * sin(PI * deliver);
    reveal((1 - deliver) * beat(0.02, 0.23), () => {
      const color = phase === "empty" && extension ? hot : white;
      screen(x - 41, y - 39, 82, 78, color);
      type(extension || "—", x, y + 16, 24, color);
    });
    reveal(deliver, () => glow(395, 132, 36));
    if (phase === "delivered") tick(395, 147, beat(0.88, 1));
  } else if (key === "flight") {
    c.save();
    c.translate(245, 139);
    const g = c.createRadialGradient(-44, -49, 6, 0, 0, 107);
    g.addColorStop(0, "#407396");
    g.addColorStop(1, "#050a19");
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, 99, 0, tau);
    c.fill();
    c.clip();
    for (let i = 0; i < 12; i++) {
      const q = beat(0.08, 0.82) * 0.22 + (i * PI) / 12;
      ring(0, 0, 99, Math.max(0.01, Math.abs(sin(q))), ice + "50", PI / 2);
      path(
        [
          [-99, -99 + i * 17],
          [99, -99 + i * 17],
        ],
        ice + "40",
      );
    }
    c.restore();
    const stage = document.querySelector(".route-flight[data-trace]");
    if (!stage) return;
    const flight = JSON.parse(stage.dataset.trace);
    type(flight.from, 81, 149, 22);
    type(flight.to, 415, 149, 22);
    const direct = flight.selected === "direct";
    const height = direct ? 113 : 55;
    const route = (q) => [120 + 250 * q, 141 - height * sin(q * PI)];
    const u = beat(0.1, 0.81);
    if (!flight[flight.selected]) {
      type(flight.from === flight.to ? "Check route" : "Check times", 245, 145, 19, hot);
      return;
    }
    const color = direct ? white : hot;
    strand(route, color, u);
    if (!direct) {
      for (let i = 1; i <= flight.stops; i++) {
        const stop = i / (flight.stops + 1);
        if (u >= stop) node(...route(stop), hot);
      }
    }
    reveal(beat(0.45, 0.7), () => type(flight.selected, 245, 137, 18, color));
    reveal(beat(0.73, 0.94), () => type(flight[flight.selected], 245, 168, 21, color));
    c.save();
    c.translate(...route(u));
    c.rotate(Math.atan2(-height * PI * cos(PI * u), 250));
    path(
      [
        [17, 0],
        [-12, 9],
        [-6, 0],
        [-12, -9],
        [17, 0],
      ],
      white,
      2,
      white,
    );
    c.restore();
  } else if (key === "anime") {
    const stage = document.querySelector(".shelf-anime[data-trace]");
    if (!stage) return;
    const { rating, titles, edited, sort } = JSON.parse(stage.dataset.trace);
    const ready = titles.length > 0;
    type("Paper Signal", 129, 61, 22, white);
    ring(129, 124, 39, 1, hot);
    reveal(beat(0.04, 0.24), () => type(/^(?:[1-9]|10)$/.test(rating) ? rating : "—", 129, 137, 38, hot));
    type(!ready || edited ? "Draft" : sort, 129, 191, 18, hot);
    for (let i = 0; i < 3; i++) {
      const spread = beat(0.3 + i * 0.08, 0.7 + i * 0.08);
      const y = 115 + (i - 1) * 58 * spread;
      const x = 351 + (i - 1) * 24 * (1 - spread);
      const color = ready && !i ? hot : ice;
      reveal(0.3 + 0.7 * spread, () => {
        c.translate(x, y);
        c.scale(0.72 + 0.28 * spread, 0.72 + 0.28 * spread);
        c.translate(-x, -y);
        path(
          [
            [x - 98, y - 23],
            [x + 98, y - 23],
            [x + 98, y + 23],
            [x - 98, y + 23],
            [x - 98, y - 23],
          ],
          color,
          1.5,
          "#091623",
        );
        if (ready) type(titles[i], x, y + 7, 21, color);
      });
    }
    if (ready && !edited) strand((q) => [168 + 85 * q, 124 - 67 * ease(q)], hot, beat(0.27, 0.7));
  } else if (key === "fridge") {
    const fridge = document.querySelector(".fridge");
    if (!fridge) return;
    const plate = fridge.querySelector(".fridge-meal[data-match=true] [data-artifact] img");
    const selected = fridge.querySelectorAll(plate
      ? ".fridge-ingredients [data-needed=true] img"
      : ".fridge-ingredients [aria-pressed=true] img");
    const ready = plate?.naturalWidth ? beat(0.47, 0.89) : 0;
    ring(306, 115, 91, 1, ice);
    ring(306, 115, 80, 1, ice + "66");
    selected.forEach((img, i) => {
      const y = 115 + (i - (selected.length - 1) / 2) * 83;
      const q = plate ? beat(0.08 + i * 0.17, 0.58 + i * 0.17) : 0;
      strand((v) => [92 + 214 * v, y + (115 - y) * v - 29 * sin(PI * v)], ice, q);
      if (img.naturalWidth) {
        c.drawImage(img, 50, y - 41, 82, 82);
        reveal((1 - ready) * sin(q * PI), () =>
          c.drawImage(img, 62 + 214 * q, y + (115 - y) * q - 29 * sin(PI * q) - 30, 60, 60),
        );
      }
    });
    reveal(ready, () => c.drawImage(plate, 219, 28, 174, 174));
    if (!plate) type(selected.length ? "No match" : "Choose food", 306, 122, 21, hot);
  } else if (key === "vaaj") {
    const reel = document.querySelector(".shelf-vaaj-reel");
    if (!reel) return;
    const clips = [...reel.querySelectorAll("img")];
    if (!clips.length) {
      screen(108, 42, 274, 146, hot);
      reveal(beat(0.12, 0.56), () => type("No titles match", 245, 132, 22, hot));
      return;
    }
    const chosen = reel.querySelector("[aria-expanded=true] img");
    if (chosen) clips.sort((a, b) => Number(b === chosen) - Number(a === chosen));
    const focused = chosen || clips.length === 1;
    const select = beat(0.12, 0.56),
      open = focused ? beat(0.49, 0.9) : 0;
    for (let i = clips.length - 1; i >= 0; i--) {
      const poster = clips[i];
      const img = poster.naturalWidth ? poster : art.find((image) => image.src === poster.src);
      c.save();
      c.translate(i ? 350 + 84 * open : 140 + (focused ? 105 : 12) * select, 115);
      c.rotate((i ? 1 : -1) * 0.09 * (1 - select));
      c.globalAlpha *= i ? 1 - open : 1;
      const w = 162 + (!i ? 156 * open : 0);
      screen(-w / 2, -83, w, 166, i ? ice : white);
      if (img?.naturalWidth) {
        const ratio = Math.min(img.naturalWidth / (w - 10), img.naturalHeight / 139);
        const sw = (w - 10) * ratio,
          sh = 139 * ratio;
        c.drawImage(
          img,
          (img.naturalWidth - sw) / 2,
          (img.naturalHeight - sh) / 2,
          sw,
          sh,
          -w / 2 + 5,
          -61,
          w - 10,
          139,
        );
      }
      reveal(i || !chosen ? 1 : 1 - open, () =>
        path(
          [
            [-13, -12],
            [-13, 29],
            [19, 9],
            [-13, -12],
          ],
          white,
          1,
          white,
        ),
      );
      c.restore();
    }
  } else if (key === "feedback") {
    path(
      [
        [90, 25],
        [400, 25],
        [400, 82],
        [153, 82],
        [128, 102],
        [128, 82],
        [90, 82],
        [90, 25],
      ],
      ice,
      1.5,
      "#102438",
    );
    const paper = document.querySelector(".signal-feedback-paper");
    if (!paper) return;
    const quote = "“" + paper.dataset.quote + "”";
    type(quote, 245, 61, 22, white);
    const fields = document.querySelectorAll(".signal-feedback-fields [data-missed]");
    if (!fields.length) {
      const width = c.measureText(quote).width / 2;
      strand((q) => [245 - width + 2 * width * q, 71], ice, beat(0.13, 0.75));
      reveal(beat(0.48, 0.88), () => type("Check what made it through.", 245, 154, 18));
      return;
    }
    fields.forEach((field, i) => {
      const x = 93 + 152 * i;
      const missed = field.dataset.missed === "true";
      const color = missed ? hot : ice;
      const amount = beat(0.1 + i * 0.19, 0.32 + i * 0.19);
      if (i === 2 && (missed || paper.dataset.compared === "true")) {
        strand((q) => [150 + 190 * q, 71], color, beat(0.44, 0.82));
      }
      reveal(amount, () => {
        type(field.querySelector("dt").textContent, x, 130, 18, color);
        ring(x, 170, 22, 1, color + "80");
        c.translate(x, 170);
        c.scale(0.42 + 0.58 * amount, 0.42 + 0.58 * amount);
        if (missed) {
          path([[-8, -8], [8, 8]], hot, 3);
          path([[8, -8], [-8, 8]], hot, 3);
        } else tick(0, 0, 1);
      });
    });
  } else if (key === "legal") {
    const file = document.querySelector(".shelf-legal");
    if (!file) return;
    const pages = file.querySelectorAll(".shelf-legal-index button");
    const title = file.querySelector(".shelf-legal-page h3").textContent;
    const highlighted = file.querySelector(".shelf-legal-page mark");
    const result = file.dataset.trace;
    const days = Number(result);
    const u = beat(0.02, 0.35);
    for (let i = pages.length - 1; i >= 0; i--) {
      c.save();
      c.translate(131 - i * (10 + 16 * u), 111 + i * 3);
      c.rotate(-i * 0.08 * u);
      path(
        [
          [-69, -83],
          [47, -83],
          [69, -61],
          [69, 83],
          [-69, 83],
          [-69, -83],
        ],
        i ? ice + "80" : ice,
        1.5,
        "#0b192b",
      );
      path(
        [
          [47, -83],
          [47, -61],
          [69, -61],
        ],
        ice,
      );
      if (!i) type(title, 0, -47, 13);
      for (let j = 0; j < 7; j++) {
        const y = -26 + j * 14;
        path(
          [
            [-50, y],
            [48 - 8 * (j % 3), y],
          ],
          !i && highlighted && j === 3 && p > 0.38 ? hot : ice + "88",
          !i && highlighted && j === 3 ? 6 : 2,
        );
      }
      c.restore();
    }
    if (highlighted) strand((q) => [81 + 192 * q, 127 - 17 * ease(q)], hot, beat(0.38, 0.7));
    ring(351, 110, 76, 1, hot);
    path(
      [
        [407, 164],
        [444, 201],
      ],
      hot,
      6,
    );
    reveal(beat(0.68, 0.94), () => {
      if (result === "idle") {
        type("Ask the file", 351, 117, 17, ice);
        return;
      }
      if (!days) {
        type("No supporting", 351, 106, 16, hot);
        type("passage", 351, 129, 16, hot);
        return;
      }
      type("At least", 351, 73, 15);
      type(result, 351, 111, 40, white);
      type("calendar days", 351, 134, 16, hot);
      type("before expiry", 351, 155, 16, hot);
    });
  }
}
export function observeDrawings() {
  const layers = [...document.querySelectorAll("canvas.instrument-drawing")];
  const visible = new Set(),
    bikes = [],
    art = [];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const isPaused = () => reduced.matches || document.documentElement.hasAttribute("data-paused");
  let frame, playback = 0, time = 0;
  const controls = new AbortController();
  const options = { signal: controls.signal };
  const inspection = new Map();
  const clocks = new Map();
  for (const illustration of layers.filter(layer=>!layer.dataset.story)) {
    const clock = { seek:null, enteredAt:null, phase:0, replaying:false };
    clocks.set(illustration,clock);
    illustration.nextElementSibling.addEventListener("click", () => {
      if (isPaused()) return;
      Object.assign(clock,{enteredAt:playback,phase:0,seek:null,replaying:true});
    }, options);
    illustration.addEventListener("pointermove", e => {
      if (isPaused() || e.pointerType !== "mouse") return;
      clock.seek = clamp((e.offsetX / illustration.clientWidth - .08) / .84);
      clock.replaying = false;
    }, options);
    illustration.addEventListener("pointerleave", () => {clock.seek = null}, options);
  }
  for (const layer of layers.filter((layer) => layer.dataset.story)) {
    const replay = layer.nextElementSibling;
    const demo = layer.closest(".career41-role").querySelector(".dealer41, .passive44");
    const beats = demo.querySelectorAll("[data-beat]");
    const property = layer.dataset.story === "storefront" ? "--dealer-progress" : "--progress";
    function finish() {
      if (interaction.start === null) return;
      interaction.start = interaction.position = interaction.arrival = null;
      delete replay.dataset.playing;
      delete demo.dataset.replaying;
      demo.style.removeProperty("--accepted");
      demo.style.removeProperty("--duplicate");
      for (const beat of beats) beat.style.removeProperty(property);
    }
    function advance(position, receipt) {
      for (const beat of beats) beat.style.setProperty(property, position);
      if (receipt) {
        demo.style.setProperty("--accepted", Number(receipt.booked));
        demo.style.setProperty("--duplicate", Number(receipt.duplicate));
      }
    }
    const interaction = { finish, advance, pointer: null, start: null, position: null, tilt: 0, arrival: null };
    inspection.set(layer, interaction);
    for (const event of ["click", "input", "change"]) demo.addEventListener(event, finish, options);
    replay.addEventListener(
      "click",
      () => {
        if (isPaused() || !layer.clientWidth || !layer.getContext("2d")) return;
        interaction.start = playback;
        interaction.pointer = null;
        replay.dataset.playing = "";
        demo.dataset.replaying = "";
        wake();
      },
      options,
    );
    layer.addEventListener(
      "pointermove",
      (event) => {
        if (event.pointerType !== "mouse" || isPaused() || interaction.start !== null) return;
        interaction.pointer = clamp((event.offsetX / layer.clientWidth - 0.08) / 0.84);
      },
      options,
    );
    layer.addEventListener(
      "pointerleave",
      () => {
        interaction.pointer = null;
      },
      options,
    );
    replay.dataset.ready = "";
  }
  function render(state) {
    frame = 0;
    if (document.hidden || !visible.size) return;
    const still = isPaused();
    const dt = still ? 0 : state.dt;
    const catchup = 1 - Math.exp(-dt * 15);
    if (!still) { time = state.time; playback = state.clock; }
    for (const layer of visible) {
      const box = layer.getBoundingClientRect();
      if (!box.width) { inspection.get(layer)?.finish(); continue; }
      // Delay the first beat until the artwork itself enters the reading area.
      const inset = layer.dataset.story ? Math.min(box.height * 0.42, innerHeight * 0.14) : 0;
      const progress = still ? 1 : clamp((innerHeight - box.top - inset) / (innerHeight * 0.62 - inset * 0.5));
      const c = layer.getContext("2d");
      if (!c) { inspection.get(layer)?.finish(); continue; }
      c.setTransform(2, 0, 0, 2, 0, 0);
      c.clearRect(0, 0, 490, 230);
      c.globalAlpha = 1;
      if (!still) {
        const zoom =
          1 +
          0.035 * (1 - progress) +
          (!layer.dataset.story ? 0.08 * (1 - ease(state.projectAge * 1.8)) : 0);
        c.translate(245 + state.cameraX * 11, 115 + state.cameraY * 7);
        c.scale(zoom, zoom);
        c.translate(-245, -115);
        c.globalAlpha = 0.88 + state.light * 0.12;
      }
      if (layer.dataset.story) {
        const input = inspection.get(layer);
        const role = layer.closest(".career41-role");
        if (input.start !== null && (playback - input.start >= (layer.dataset.story === "tape" ? 4.2 : 3.65) || still)) input.finish();
        const replaying = input.start !== null;
        let position = replaying ? clamp((playback - input.start) / 3.15) : progress;
        let receipt = null;
        if (layer.dataset.story === "tape") {
          receipt = replaying ? { ...replayReceipt(position), replaying } : tradeReceipt(role);
          position = receipt.progress;
        }
        if (replaying) input.advance(position, receipt);
        if (still) {
          input.pointer = null;
          input.position = null;
        } else if (input.start !== null) {
          input.position = position;
        } else if (input.pointer !== null || input.position !== null) {
          const target = input.pointer ?? position;
          const from = input.position ?? position;
          position = from + (target - from) * catchup;
          input.position =
            input.pointer === null && Math.abs(position - target) < 0.001 ? null : position;
        }
        const targetTilt = input.pointer === null ? 0 : input.pointer * 2 - 1;
        input.tilt = still ? 0 : input.tilt + (targetTilt - input.tilt) * catchup;
        // The passive trade clock can still be at zero when its header has fully arrived.
        const scrollEntry = role.matches(":target") ? 1 : clamp(progress / 0.7);
        if (still) input.arrival = null;
        else if (input.start !== null) input.arrival = clamp(position / 0.7);
        else if (input.pointer !== null || input.arrival !== null) {
          const target = input.pointer === null ? scrollEntry : clamp(input.pointer / 0.7);
          const from = input.arrival ?? scrollEntry;
          input.arrival = from + (target - from) * catchup;
          if (input.pointer === null && Math.abs(input.arrival - target) < 0.001) input.arrival = null;
        }
        scene(c, layer.dataset.story, position, time, bikes, role, input.arrival ?? scrollEntry, input.tilt, receipt);
      } else {
        const project = layer.closest(".stage41").querySelector(".theatre41").dataset.selected;
        if (project === "vaaj" && !art.length)
          for (const file of ["/film/Solar.jpg", "/film/Valley.jpg"]) {
            const image = new Image();
            image.onload = wake;
            image.src = file;
            art.push(image);
          }
        // Start on entry or selection. Retreating below the fold rewinds the same drawing.
        const clock = clocks.get(layer);
        clock.enteredAt ??= playback;
        const {enteredAt} = clock;
        let {phase, seek, replaying} = clock;
        const elapsed = clamp((playback - enteredAt) / 4.2);
        const automatic = Math.min(elapsed, clamp(progress / 0.68));
        if (still) {
          phase = 1;
          seek = null;
          replaying = false;
        } else if (replaying) {
          phase = elapsed;
          if (elapsed >= 1) replaying = false;
        } else {
          phase += ((seek ?? automatic) - phase) * (1 - Math.exp(-Math.max(0,dt)*32));
        }
        Object.assign(clock, {phase, seek, replaying});
        trace(c, project, phase, art);
      }
    }
  }
  function wake() {
    if (isPaused() && !frame)
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (isPaused()) render();
      });
  }
  const observer = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) visible.add(e.target);
      else {
        inspection.get(e.target)?.finish();
        visible.delete(e.target);
        if (clocks.has(e.target)) Object.assign(clocks.get(e.target), {enteredAt:null,phase:0,seek:null,replaying:false});
      }
      if (e.isIntersecting && e.target.dataset.story === "storefront" && !bikes.length) {
        for (const id of [...inventory.map((v) => v.id), "base", "walls", "roof"]) {
          const img = new Image();
          img.onload = wake;
          img.src = "/space/dealer-" + id + ".webp";
          bikes.push(img);
        }
      }
    }
    wake();
  });
  layers.forEach((layer) => observer.observe(layer));
  const mutation = new MutationObserver(wake);
  mutation.observe(document.querySelector(".career41"), {
    subtree: true,
    attributes: true,
    attributeFilter: ["data-lookup", "data-trace", "data-included", "data-offer", "data-tool", "aria-pressed"],
  });
  // Live frames already sample the selected product. Only watch its subtree
  // while still, including React remounts on Reset and lazy component loads.
  const theatre = document.getElementById("projects");
  const products = new MutationObserver(wake);
  function syncStill() {
    products.disconnect();
    if (isPaused()) for (const input of inspection.values()) input.finish();
    if (isPaused()) products.observe(theatre, {
      subtree: true, attributes: true, childList: true, characterData: true,
    });
    wake();
  }
  const pause = new MutationObserver(syncStill);
  pause.observe(document.documentElement, { attributes: true, attributeFilter: ["data-paused"] });
  theatre.addEventListener("load", wake, { ...options, capture: true });
  document.addEventListener("visibilitychange", wake);
  reduced.addEventListener("change", syncStill);
  syncStill();
  return {
    draw: render,
    dispose() {
      for (const input of inspection.values()) input.finish();
      controls.abort();
      observer.disconnect();
      mutation.disconnect();
      products.disconnect();
      pause.disconnect();
      document.removeEventListener("visibilitychange", wake);
      reduced.removeEventListener("change", syncStill);
      art.forEach((img) => (img.onload = null));
      bikes.forEach((img) => (img.onload = null));
      cancelAnimationFrame(frame);
    },
  };
}
