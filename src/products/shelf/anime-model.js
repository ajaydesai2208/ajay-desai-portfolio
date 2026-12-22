import { animeOrder } from "../../compact/fixtures.js";

export const favoriteAnime = [
  { id: "signal", title: "Paper Signal", rating: "9" },
  { id: "garden", title: "Midnight Garden", rating: "8" },
  { id: "relay", title: "Sunset Relay", rating: "7" },
];

export const animeSorts = { rank: "Rank", episodes: "Episodes", members: "Members" };
export const paperSignalCutoff = 8;

export const initialAnime = {
  draft: Object.fromEntries(favoriteAnime.map(({ id, rating }) => [id, rating])),
  submitted: null,
  invalid: [],
  sort: "rank",
};

const catalog = animeOrder("rank");

export function updateAnime(state, event) {
  switch (event.type) {
    case "rate":
      return {
        ...state,
        draft: { ...state.draft, [event.id]: event.value },
        invalid: state.invalid.filter((id) => id !== event.id),
      };
    case "submit": {
      const invalid = favoriteAnime.filter(({ id }) => !/^(?:[1-9]|10)$/.test(state.draft[id]))
        .map(({ id }) => id);
      return invalid.length
        ? { ...state, invalid }
        : { ...state, invalid, submitted: { ...state.draft }, sort: "rank" };
    }
    case "sort":
      return { ...state, sort: event.value };
    default:
      return state;
  }
}

export function animeShortlist(state) {
  if (!state.submitted) return [];
  const rank = Number(state.submitted.signal) < paperSignalCutoff ? [...catalog].reverse() : catalog;
  return state.sort === "episodes" || state.sort === "members"
    ? [...rank].sort((a, b) => b[state.sort] - a[state.sort])
    : rank;
}
