import PropTypes from "prop-types";
import { useId, useState, useRef, useLayoutEffect } from "react";
import { dinnerMatches, pantry, startingPantry, toggleIngredient } from "./table/fridge-model.js";
import cheese from "./table/cheese.webp";
import chickpeas from "./table/chickpeas.webp";
import spinach from "./table/spinach.webp";
import bowl from "./table/chickpea-bowl.webp";
import gratin from "./table/spinach-gratin.webp";
import "./table/motion.css";
import "./table/fridge.css";
import "./paper43.css";
import "./assembly.css";

const ingredients = { Chickpeas: chickpeas, Spinach: spinach, Cheese: cheese };
const withoutCheese = toggleIngredient(startingPantry, "Cheese");
const dishes = { "chickpea-bowl": bowl, "spinach-gratin": gratin };


export default function Fridge({ active = true, paused = false, preview = null }) {
  const [manual, setSelected] = useState(startingPantry);
  const selected = preview >= 1 ? withoutCheese : manual;
  function takeOver(event) {
    if (preview >= 1 && event.pointerType !== "touch") setSelected(selected);
  }
  const [vegan, setVegan] = useState(false);
  const [recipeName, setRecipeName] = useState(null);
  const recipeId = useId();
  const table = useRef(null);
  const last = useRef(null);
  useLayoutEffect(() => {
    const previous = last.current;
    last.current = selected;
    if (paused || !active || (previous === selected && preview !== 2)) return;
    const root = table.current;
    const plates = root.querySelectorAll(".fridge-plate");
    const sources = root.querySelectorAll(".fridge-ingredients .table-glide");
    const moves = [];
    pantry.forEach(({name}, index) => {
      const added = selected.includes(name);
      const assemble = preview === 2 && added;
      if (!assemble && previous && previous.includes(name) === added) return;
      const source = sources[index].getBoundingClientRect();
      dinnerMatches(selected, vegan).forEach((meal, i) => {
        if ((assemble && !meal.matches) || !meal.needs.includes(name) || (vegan && name === "Cheese")) return;
        const target = plates[i].getBoundingClientRect();
        if (!target.width || !source.width) return;
        const fragment = document.createElement("span");
        fragment.className = "assembly-piece";
        fragment.setAttribute("aria-hidden","true");
        fragment.style.backgroundImage = `url("${ingredients[name]}")`;
        fragment.style.setProperty("--dx",source.x+source.width/2-target.x-target.width/2+"px");
        fragment.style.setProperty("--dy",source.y+source.height/2-target.y-target.height/2+"px");
        fragment.style.animationDirection = added ? "normal" : "reverse";
        fragment.style.animationDelay = (previous && !assemble ? i*65 : index*115)+"ms";
        moves.push([plates[i], fragment]);
      });
    });
    for (const [plate, fragment] of moves) plate.append(fragment);
    return () => moves.forEach(([,fragment]) => fragment.remove());
  }, [selected, vegan, active, paused, preview]);
  const meals = dinnerMatches(selected, vegan);
  const matches = meals.filter((meal) => meal.matches);
  const openRecipe = matches.find(({ name }) => name === recipeName);
  const featured = openRecipe ?? matches[0] ?? meals[0];
  const message = matches.length === 2 ? "Both dishes fit."
    : matches.length === 1 ? `${matches[0].name} fits.`
      : selected.length ? "No matches. Check the ingredients or diet."
        : "Choose an ingredient to find a match.";

  return (
    <div ref={table} className="fridge" data-passive={preview}
      onPointerDownCapture={takeOver} onFocusCapture={takeOver} onClickCapture={takeOver}
      data-table-study="fridge" data-still={paused || !active}>
      <div className="fridge-table">
        <header className="fridge-head">
          <p>Prewritten recipe samples</p>
          <h3>What’s for dinner?</h3>
        </header>
        <div className="fridge-plates" role="group" aria-label="Suggested dishes">
          {meals.map(({ name, image, matches, reasons }) => (
            <article className="fridge-meal" key={name} data-match={matches}>
              <div className="fridge-plate" data-artifact={name === featured.name || undefined}>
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
              <button type="button" data-needed={featured.matches && featured.needs.includes(name)} aria-pressed={selected.includes(name)}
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
Fridge.propTypes = { preview: PropTypes.number, active: PropTypes.bool, paused: PropTypes.bool };
