export const inventory = [
  { id: "switchback", name: "Switchback 450", type: "Trail", price: 8790 },
  { id: "ridgeline", name: "Ridgeline 700", type: "Road", price: 11490 },
  { id: "wayfarer", name: "Wayfarer 900", type: "Touring", price: 14290 },
];

export const tools = ["Collections", "Promotions", "SEO", "Site Health"];
export const vehicleTypes = ["All types", "Trail", "Road", "Touring"];
export const priceCeilings = ["9000", "12000", "15000"];
export const trailRebate = 500;

export const initialDealer = {
  type: "All types",
  ceiling: "15000",
  approved: null,
  published: null,
  offerPreview: false,
  offerApplied: false,
  seoOpen: false,
  healthCheck: null,
};

export function draftCollection(type, ceiling, offerApplied = false) {
  const vehicles = inventory.filter(vehicle =>
    (type === "All types" || vehicle.type === type) && vehicle.price <= Number(ceiling),
  );

  return {
    type,
    ceiling,
    title: `${type === "All types" ? "Motorcycles" : `${type} motorcycles`} up to $${Number(ceiling).toLocaleString("en-US")}`,
    vehicles,
    offers: offerApplied ? eligibleOfferVehicles(vehicles) : [],
  };
}

export function dealerDraft(state) {
  return draftCollection(state.type, state.ceiling, state.offerApplied);
}

export function searchMetadata(collection) {
  return {
    title: `${collection.title} | Northline Motor Co.`,
    description: collection.vehicles.length
      ? `Browse ${collection.vehicles.map(vehicle => vehicle.name).join(", ")} at Northline Motor Co.`
      : "Add matching inventory to preview a search description.",
  };
}

function sameCollection(first, second) {
  return first.type === second.type && first.ceiling === second.ceiling
    && first.offers.length === second.offers.length;
}

export function publicationStatus(state, draft = dealerDraft(state)) {
  if (!state.published) return "unpublished";
  return sameCollection(state.published, draft) ? "current" : "outdated";
}

export function healthCheckIsCurrent(state, draft = dealerDraft(state)) {
  const check = state.healthCheck;
  return Boolean(check && check.published === state.published && sameCollection(check.draft, draft));
}

export function eligibleOfferVehicles(vehicles) {
  return vehicles.filter(vehicle => priceAfterRebate(vehicle) !== null);
}

export function priceAfterRebate(vehicle) {
  return vehicle.type === "Trail" ? vehicle.price - trailRebate : null;
}

export function updateDealer(state, action) {
  switch (action.type) {
    case "vehicle-type":
      return action.value !== state.type && vehicleTypes.includes(action.value)
        ? { ...state, type: action.value, approved: null }
        : state;
    case "price-ceiling":
      return action.value !== state.ceiling && priceCeilings.includes(action.value)
        ? { ...state, ceiling: action.value, approved: null }
        : state;
    case "approve": {
      const draft = dealerDraft(state);
      return !state.approved && draft.vehicles.length ? { ...state, approved: draft } : state;
    }
    case "publish":
      return state.approved && state.published !== state.approved ? { ...state, published: state.approved } : state;
    case "preview-offer":
      return state.offerPreview || state.offerApplied ? state : { ...state, offerPreview: true };
    case "apply-offer":
    case "remove-offer": {
      const applied = action.type === "apply-offer";
      if (applied === state.offerApplied || (applied && !state.offerPreview)) return state;
      const affectsCollection = eligibleOfferVehicles(dealerDraft(state).vehicles).length > 0;
      return { ...state, offerApplied: applied, offerPreview: false, approved: affectsCollection ? null : state.approved };
    }
    case "inspect-seo":
      return { ...state, seoOpen: !state.seoOpen };
    case "check-health": {
      const draft = dealerDraft(state);
      if (healthCheckIsCurrent(state, draft)) return state;
      return { ...state, healthCheck: { draft, published: state.published, result: publicationStatus(state, draft) } };
    }
    case "reset":
      return initialDealer;
    default:
      return state;
  }
}
