export const dollars = new Intl.NumberFormat("en-US", {
  style: "currency", currency: "USD", maximumFractionDigits: 0,
}).format;

export const dollarsCents = new Intl.NumberFormat("en-US", {
  style: "currency", currency: "USD",
}).format;
