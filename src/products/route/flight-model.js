import { flightInputs } from "../../compact/fixtures.js";

export const airports = {
  Delhi: { code: "DEL", point: [251, 111] },
  Kolkata: { code: "CCU", point: [384, 183] },
  Mumbai: { code: "BOM", point: [190, 228] },
  Chennai: { code: "MAA", point: [277, 290] },
  Cochin: { code: "COK", point: [230, 322] },
  "New Delhi": { code: "DEL", point: [251, 111] },
  Hyderabad: { code: "HYD", point: [264, 234] },
};

export const origins = ["Delhi", "Kolkata", "Mumbai", "Chennai"];
export const destinations = ["Cochin", "Delhi", "New Delhi", "Hyderabad", "Kolkata"];
const airlineFeatures = [
  "Air India", "GoAir", "IndiGo", "Jet Airways", "Jet Airways Business",
  "Multiple carriers", "Multiple carriers Premium economy", "SpiceJet", "Trujet",
  "Vistara", "Vistara Premium economy",
];
export const airlines = ["Air Asia", ...airlineFeatures];
const sourceFeatures = ["Chennai", "Delhi", "Kolkata", "Mumbai"];
const destinationFeatures = ["Cochin", "Delhi", "Hyderabad", "Kolkata", "New_Delhi"];

export const initialFlight = {
  from: "Delhi",
  to: "Cochin",
  airline: "IndiGo",
  departure: "2027-06-18T09:15",
  direct: "2027-06-18T13:05",
  connecting: "2027-06-18T15:05",
  stops: 1,
  selected: "direct",
};

function wallClock(value) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  // The sample airports share a time zone. UTC math keeps the visitor's offset out of the comparison.
  const date = new Date(`${value}Z`);
  return Number.isFinite(+date) && date.toISOString().slice(0, 16) === value ? date : null;
}

function flags(prefix, names, selected) {
  return names.map((name) => [`${prefix}_${name.replace("New_Delhi", "New Delhi")}`, Number(name === selected)]);
}

export function itinerary(state, option) {
  if (airports[state.from].code === airports[state.to].code) {
    return { error: "Choose two different airports." };
  }
  const departure = wallClock(state.departure);
  const arrival = wallClock(state[option]);
  if (!departure || !arrival) return { error: "Enter a departure and an arrival date and time." };
  if (arrival <= departure) return { error: "Arrival must be after departure." };

  const stops = option === "direct" ? 0 : state.stops;
  const {
    departureHour, departureMinute, arrivalHour, arrivalMinute, hourDifference, minuteDifference,
  } = flightInputs(stops, state.departure.slice(11), state[option].slice(11));

  return {
    elapsed: (arrival - departure) / 60000,
    features: [
      ["Total_Stops", stops],
      ["Journey_day", departure.getUTCDate()],
      ["Journey_month", departure.getUTCMonth() + 1],
      ["Dep_hour", departureHour],
      ["Dep_min", departureMinute],
      ["Arrival_hour", arrivalHour],
      ["Arrival_min", arrivalMinute],
      ["Duration_hours", hourDifference],
      ["Duration_mins", minuteDifference],
      ...flags("Airline", airlineFeatures, state.airline),
      ...flags("Source", sourceFeatures, state.from),
      ...flags("Destination", destinationFeatures, state.to),
    ],
  };
}
