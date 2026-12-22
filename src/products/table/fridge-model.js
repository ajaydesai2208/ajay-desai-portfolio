import { recipeSample } from "../../compact/fixtures.js";

export const pantry = recipeSample(false).ingredients.map(({ name, expiry }) => ({ name, expiry }));

const recipes = [
  {
    name: "Chickpea Bowl",
    image: "chickpea-bowl",
    needs: ["Chickpeas", "Spinach"],
    measures: "1 cup chickpeas, 2 handfuls spinach, olive oil and lemon",
    steps: "Sauté drained chickpeas in olive oil until golden. Fold in the spinach, let it wilt, then finish with lemon.",
  },
  {
    name: "Spinach Gratin",
    image: "spinach-gratin",
    needs: ["Spinach", "Cheese"],
    measures: "3 handfuls spinach, ½ cup grated cheese, olive oil",
    steps: "Wilt and drain the spinach. Spoon into an oiled dish. Scatter cheese over the top and bake at 400°F until bubbling and golden.",
  },
];

export const startingPantry = pantry.map(({ name }) => name);

export function toggleIngredient(selected, name) {
  return selected.includes(name) ? selected.filter((item) => item !== name) : [...selected, name];
}

export function dinnerMatches(selected, vegan) {
  return recipes.map((recipe) => {
    const excludesCheese = vegan && recipe.needs.includes("Cheese");
    const missing = recipe.needs.filter((name) => !selected.includes(name) && !(vegan && name === "Cheese"));
    const reasons = [
      ...(excludesCheese ? ["Contains cheese"] : []),
      ...(missing.length ? [`Needs ${missing.join(" and ").toLowerCase()}`] : []),
    ];
    return { ...recipe, matches: reasons.length === 0, reasons };
  });
}
