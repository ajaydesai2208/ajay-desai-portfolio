import PropTypes from "prop-types";
import { useId, useState } from "react";
import { dinnerMatches, pantry, startingPantry, toggleIngredient } from "./table/fridge-model.js";
import cheese from "./table/cheese.webp";
import chickpeas from "./table/chickpeas.webp";
import spinach from "./table/spinach.webp";
import bowl from "./table/chickpea-bowl.webp";
import gratin from "./table/spinach-gratin.webp";
import "./table/motion.css";
import "./table/fridge.css";
import "./paper43.css";

const ingredients = { Chickpeas: chickpeas, Spinach: spinach, Cheese: cheese };
const dishes = { "chickpea-bowl": bowl, "spinach-gratin": gratin };


export default function Fridge({ active = true, paused = false }) {
  const [selected, setSelected] = useState(startingPantry);
  const [vegan, setVegan] = useState(false);
  const [recipeName, setRecipeName] = useState(null);
  const recipeId = useId();
  const meals = dinnerMatches(selected, vegan);
  const matches = meals.filter((meal) => meal.matches);
  const openRecipe = matches.find(({ name }) => name === recipeName);
  const message = matches.length === 2 ? "Both dishes fit."
    : matches.length === 1 ? `${matches[0].name} fits.`
      : selected.length ? "No matches. Check the ingredients or diet."
        : "Choose an ingredient to find a match.";

  return (
    <div className="fridge" data-table-study="fridge" data-still={paused || !active}>
      <div className="fridge-table">
        <header className="fridge-head">
          <p>Prewritten recipe samples</p>
          <h3>What’s for dinner?</h3>
        </header>
        <div className="fridge-plates" role="group" aria-label="Suggested dishes">
          {meals.map(({ name, image, matches, reasons }) => (
            <article className="fridge-meal" key={name} data-match={matches}>
              <div className="fridge-plate" data-artifact={name === (openRecipe ?? matches[0] ?? meals[0]).name || undefined}>
                <img className="table-glide" src={dishes[image]} alt="" width="336" height="336" decoding="async" />
              </div>
              <div className="fridge-tag">
                <h4>{name}</h4>
                {matches ? (
                  <button type="button" aria-expanded={openRecipe?.name === name} aria-controls={recipeId}
                    onClick={() => setRecipeName(openRecipe?.name === name ? null : name)}>
                    {openRecipe?.name === name ? "Close recipe" : "Open recipe"}
                  </button>
                ) : <p>{reasons.join(" · ")}</p>}
              </div>
            </article>
          ))}
        </div>
      </div>
      <div className="fridge-board">
        <div className="fridge-framing">
          <h4>On hand</h4>
          <label className="fridge-filter">
            <input type="checkbox" checked={vegan} onChange={(event) => setVegan(event.target.checked)} />
            Vegan
          </label>
        </div>
        <ol className="fridge-ingredients" aria-label="Sample pantry in expiry order">
          {pantry.map(({ name, expiry }) => (
            <li key={name}>
              <button type="button" aria-pressed={selected.includes(name)}
                onClick={() => setSelected((items) => toggleIngredient(items, name))}>
                <img className="table-glide" src={ingredients[name]} alt="" width="160" height="160" decoding="async" />
                <span className="fridge-ingredient-name">
                  {name}
                  <small>{expiry ? <time dateTime={expiry}>Jan {Number(expiry.slice(-2))}</time> : "Undated"}</small>
                </span>
                <span className="fridge-selected" aria-hidden="true">{selected.includes(name) ? "In" : "Out"}</span>
              </button>
            </li>
          ))}
        </ol>
        <p className="fridge-status" role="status" aria-atomic="true">
          {message}
          {meals.filter(({ matches }) => !matches).map(({ name, reasons }) => (
            <span className="paper43-fridge-reason" key={name}>{name} · {reasons.join(" · ")}</span>
          ))}
        </p>
        <div id={recipeId} className="fridge-recipe" hidden={!openRecipe}>
          {openRecipe && <>
            <h4>{openRecipe.name}</h4>
            <p>{openRecipe.measures}</p>
            <p>{openRecipe.steps}</p>
          </>}
        </div>
      </div>
    </div>
  );
}

Fridge.previewImages = Object.values(dishes);
Fridge.propTypes = { active: PropTypes.bool, paused: PropTypes.bool };
