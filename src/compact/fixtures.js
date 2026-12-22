export const ingredients = [
  { name: "Cheese", expiry: null, point: [88, 151] },
  { name: "Spinach", expiry: "2027-01-11", point: [117, 88] },
  { name: "Chickpeas", expiry: "2027-01-09", point: [98, 28] },
];

export function recipeSample(vegan) {
  const sorted = [...ingredients].sort((a, b) =>
    (a.expiry ?? "9999").localeCompare(b.expiry ?? "9999")
  );
  return {
    ingredients: sorted,
    recipes: vegan ? ["Chickpea Bowl"] : ["Chickpea Bowl", "Spinach Gratin"],
  };
}

export function monthlyRevenue(addDecember = false) {
  return Array.from({ length: 12 }, (_, i) =>
    15000 + 100 * i + (i === 11 && addDecember ? 780 : 0)
  );
}

export function revenueFit(observed) {
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;
  observed.forEach((value, i) => {
    sumX += i;
    sumY += value;
    sumXY += i * value;
    sumXX += i * i;
  });

  const count = observed.length;
  const round = (value) => Math.round(value * 100) / 100;
  const slope = round((count * sumXY - sumX * sumY) / (count * sumXX - sumX ** 2));
  const intercept = round(sumY / count - slope * sumX / count);
  return {
    slope,
    intercept,
    fitted: observed.map((_, i) => round(intercept + slope * i)),
    projected: observed.map((_, i) => round(intercept + slope * (i + count))),
  };
}

export const departures = ["09:15", "10:45"];

export function flightInputs(stops, departure, arrival = "13:05") {
  const [departureHour, departureMinute] = departure.split(":").map(Number);
  const [arrivalHour, arrivalMinute] = arrival.split(":").map(Number);
  return {
    stops, departureHour, departureMinute, arrivalHour, arrivalMinute,
    hourDifference: Math.abs(arrivalHour - departureHour),
    minuteDifference: Math.abs(arrivalMinute - departureMinute),
  };
}

export const fileTypes = ["pdf", "doc", "docx", "txt", "md", "json"];
export const fileSamples = ["notes.PDF", "clip.mp4"];

export function checkFilename(name) {
  const extension = name.slice(name.lastIndexOf(".") + 1).toLowerCase();
  return { extension, accepted: fileTypes.some((type) => type.includes(extension)) };
}

export const chatStart = { connected: false, turn: 0 };

export function chatStep(state, action) {
  if (action === "connect" && !state.connected) return { connected: true, turn: 0 };
  if (action === "disconnect" && state.connected) return { ...state, connected: false };
  if (action === "exchange" && state.connected && state.turn < 2) {
    return { ...state, turn: state.turn + 1 };
  }
  return state;
}

const watchlist = [
  { id: "a", title: "Moon Harbour", episodes: 12, members: 300, star: "✦" },
  { id: "b", title: "Glass Orbit", episodes: 24, members: 100, star: "◆" },
  { id: "c", title: "Quiet Comet", episodes: 12, members: 500, star: "✧" },
];

export function animeOrder(sort) {
  return sort === "episodes" || sort === "members"
    ? [...watchlist].sort((a, b) => b[sort] - a[sort])
    : [...watchlist];
}
