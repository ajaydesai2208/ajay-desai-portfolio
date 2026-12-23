import { useEffect, useLayoutEffect, useReducer, useRef, useState } from "react";
import {
  dealerDraft, eligibleOfferVehicles, healthCheckIsCurrent, initialDealer, inventory, priceCeilings,
  publicationStatus, searchMetadata, tools, trailRebate, updateDealer, priceAfterRebate, vehicleTypes,
} from "./dealerState.js";
import DealerAnatomy from "./DealerAnatomy.jsx";
import "./dealer42.css";
import "./dealer44.css";

const money = new Intl.NumberFormat("en-US", {
  style: "currency", currency: "USD", maximumFractionDigits: 0,
});

const layers = ["base", "walls", "roof"];
const offerVehicle = eligibleOfferVehicles(inventory)[0];
const findings = {
  unpublished: "No public collection page",
  outdated: "Published page differs from this draft",
  current: "Sample page is ready for discovery",
};
const remedies = {
  unpublished: "Go to Collections to approve and publish the sample page.",
  outdated: "The previous page is still up. Approve and publish this draft in Collections.",
  current: "The published snapshot matches this collection.",
};

function inventoryPositions(lot) {
  return Array.from(lot.querySelectorAll("[data-dealer-vehicle]"), card =>
    [card, card.getBoundingClientRect()]);
}

export default function Dealer() {
  const scene = useRef(null);
  const collectionsTab = useRef(null);
  const lot = useRef(null);
  const previousPositions = useRef(null);
  const [showArt, setShowArt] = useState(false);
  const [tool, selectTool] = useState("Collections");
  const [state, dispatch] = useReducer(updateDealer, initialDealer);

  useEffect(() => {
    // A deep link may expose the lot without ever passing the roof.
    const stage = scene.current;
    const load = () => setShowArt(true);
    if (!("IntersectionObserver" in window)) {
      load();
      return;
    }
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      load();
      observer.disconnect();
    }, { rootMargin: "460px" });
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    const previous = previousPositions.current;
    previousPositions.current = null;
    if (!previous || tool !== "Collections") return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const root = document.documentElement;
    if (motion.matches || root.hasAttribute("data-paused") || document.hidden) return;

    const animations = inventoryPositions(lot.current).flatMap(([card, destination]) => {
      const origin = previous.get(card.dataset.dealerVehicle);
      if (!origin || (origin.bottom < 0 && destination.bottom < 0) ||
        (origin.top > innerHeight && destination.top > innerHeight)) return [];
      const x = origin.left - destination.left;
      const y = origin.top - destination.top;
      if (Math.abs(x) < 1 && Math.abs(y) < 1) return [];
      return [card.animate(
        [{ transform: `translate(${x}px, ${y}px)` }, { transform: "none" }],
        { duration: 240, easing: "cubic-bezier(.2,.72,.2,1)" },
      )];
    });
    if (!animations.length) return;

    const events = new AbortController();
    const stop = () => {
      animations.forEach(animation => animation.cancel());
      events.abort();
      pause.disconnect();
    };
    const pause = new MutationObserver(() => { if (root.hasAttribute("data-paused")) stop(); });
    pause.observe(root, { attributes: true, attributeFilter: ["data-paused"] });
    motion.addEventListener("change", stop, { signal: events.signal });
    window.addEventListener("resize", stop, { signal: events.signal });
    document.addEventListener("visibilitychange", stop, { signal: events.signal });
    Promise.allSettled(animations.map(animation => animation.finished)).then(stop);
    return stop;
  }, [state.type, state.ceiling, tool]);

  const { approved, published, offerPreview, offerApplied, seoOpen, healthCheck } = state;
  const draft = dealerDraft(state);
  const draftCount = draft.vehicles.length;
  const previewVehicle = draft.vehicles[0];
  const currentPublished = Boolean(approved && published === approved);
  const meta = searchMetadata(draft);
  const health = publicationStatus(state, draft);
  const needsRecheck = healthCheck !== null && !healthCheckIsCurrent(state, draft);
  const checkedCurrent = healthCheck?.result === "current" && !needsRecheck;
  const offerIncluded = draft.vehicles.includes(offerVehicle);
  const checkAction = healthCheck ? "Recheck" : "Check";
  const healthRemedy = !draftCount ? "Change the collection filters to include a vehicle before approving and publishing."
    : health === "current" && !checkedCurrent ? `${checkAction} to confirm the latest publication.` : remedies[health];
  const status = currentPublished ? "Published to storefront."
    : !draftCount ? "No matches. Raise the ceiling or change the type."
      : approved ? "Collection and page approved. Ready to publish."
        : published ? "Draft needs approval. Previous page stays published."
          : `${draftCount} ${draftCount === 1 ? "vehicle" : "vehicles"} · Awaiting dealer approval.`;
  const publicationNote = currentPublished ? "Published to storefront"
    : approved ? "Approved · Publish to go live"
      : draftCount ? "Approve draft, then publish" : "Change filters to continue";

  function previewDetail() {
    if (tool === "Promotions") {
      if (!offerIncluded) return "No eligible Trail bike";
      const price = offerPreview || offerApplied ? priceAfterRebate(offerVehicle) : offerVehicle.price;
      const label = offerApplied ? "Draft" : offerPreview ? "Offer" : "Listed";
      return `${offerVehicle.name} · ${label} ${money.format(price)}`;
    }
    if (tool === "SEO" && seoOpen) return "Search preview · Northline Motor Co.";
    if (tool === "Site Health" && healthCheck) return needsRecheck ? "Recheck the page" : findings[healthCheck.result];
    return publicationNote;
  }

  function openCollections() {
    selectTool("Collections");
    collectionsTab.current?.focus({ preventScroll: true });
  }

  function reset() {
    dispatch({ type: "reset" });
    selectTool("Collections");
  }

  function setFilter(type, value) {
    if (value === (type === "vehicle-type" ? state.type : state.ceiling)) return;
    if (tool === "Collections") {
      previousPositions.current = new Map(inventoryPositions(lot.current).map(([card, bounds]) =>
        [card.dataset.dealerVehicle, bounds]));
    }
    dispatch({ type, value });
  }

  const filters = (
    <div className="dealer41-fields">
      <label>
        Vehicle type
        <select value={state.type} onChange={event => setFilter("vehicle-type", event.target.value)}>
          {vehicleTypes.map(type => <option key={type}>{type}</option>)}
        </select>
      </label>
      <label>
        Price ceiling
        <select value={state.ceiling} onChange={event => setFilter("price-ceiling", event.target.value)}>
          {priceCeilings.map(price => <option key={price} value={price}>{money.format(Number(price))}</option>)}
        </select>
      </label>
    </div>
  );

  function listing(vehicle, included) {
    const offerPrice = priceAfterRebate(vehicle);
    const eligible = offerPrice !== null;
    const showOffer = eligible && (offerPreview || offerApplied);
    return (
      <li key={vehicle.id} data-dealer-vehicle={vehicle.id} data-included={included}
        data-offer={showOffer ? (offerApplied ? "applied" : "preview") : undefined}>
        <img src={showArt ? `/space/dealer-${vehicle.id}.webp` : undefined}
          width="360" height="232" loading="lazy" decoding="async" alt="" />
        <div>
          <strong>{vehicle.name}</strong>
          <span>{vehicle.type} · {money.format(vehicle.price)}</span>
          {showOffer && (tool === "Promotions" || tool === "Collections" && included && offerApplied) ? (
            <span className="dealer42-rebate">
              <strong>{money.format(trailRebate)} {offerApplied ? "draft rebate" : "rebate preview"}</strong>
              {money.format(offerPrice)} after rebate
              {!included && " · Outside this collection"}
            </span>
          ) : tool === "Promotions" && (
            <span className="dealer42-eligibility">{eligible ? "Eligible · Trail" : "Ineligible · Trail only"}</span>
          )}
        </div>
        {included && previewVehicle === vehicle && <i className="dealer43-selection" data-selection="" aria-hidden="true" />}
      </li>
    );
  }

  return (
    <div className="dealer41" ref={scene}
      data-trace={currentPublished ? "Published" : approved ? "Approved" : "Draft"}
      onErrorCapture={e => { if (e.target instanceof HTMLImageElement) e.target.dataset.broken = ""; }}
      onLoadCapture={e => { if (e.target instanceof HTMLImageElement) delete e.target.dataset.broken; }}>
      <figure className="dealer41-art" data-scene="" data-assembled={published ? "" : undefined}>
        <div className="dealer41-art-head">
          <h4>From inventory to storefront</h4>
          <p>Fictional dealership · Local demo</p>
        </div>
        <DealerAnatomy storefront={published} tool={tool} showArt={showArt} vehicle={previewVehicle} eligible={offerIncluded} />
        <figcaption className="dealer44-draft" data-beat="dealer-draft">
          <div key={tool + previewVehicle?.id + draftCount + currentPublished + approved} className="dealer44-preview" data-vehicle={previewVehicle?.id} data-tool={tool}>
            {previewVehicle && <img src={showArt ? `/space/dealer-${previewVehicle.id}.webp` : undefined}
              width="360" height="232" loading="lazy" decoding="async" alt="" />}
            <div>
              <p>{currentPublished ? "Live storefront" : `Draft · ${draftCount} ${draftCount === 1 ? "match" : "matches"}`} · {previewVehicle?.name ?? "No matches"}</p>
              <strong>{draft.title}</strong>
              <p>{previewDetail()}</p>
            </div>
          </div>
          <ol className="dealer41-layers" aria-hidden="true">
            <li><strong>Inventory</strong><span>{draftCount} {draftCount === 1 ? "vehicle" : "vehicles"} in the draft</span></li>
            <li><strong>Trail rebate</strong><span>Trail vehicles qualify</span></li>
            <li><strong>Storefront</strong><span>{currentPublished ? "Page published" : approved ? "Ready to publish" : "Awaiting approval"}</span></li>
          </ol>
        </figcaption>
      </figure>

      <div className="dealer41-console">
        <div className="dealer41-tools" role="group" aria-label="Dealer tools">
          {tools.map(name => (
            <button key={name} type="button" aria-pressed={tool === name} aria-controls="dealer41-tool"
              ref={name === "Collections" ? collectionsTab : undefined} onClick={() => selectTool(name)}>
              {name}
            </button>
          ))}
        </div>
        <div id="dealer41-tool" className="dealer41-tool" role="region" aria-labelledby="dealer41-tool-title">
          <h5 id="dealer41-tool-title">{tool}</h5>
          {tool === "Collections" && (
            <>
              <p>Filter the inventory, review the page, then approve them together.</p>
              {filters}
              <div className="dealer42-publish">
                <div className="dealer41-status" id="dealer43-collection-status" role="status">
                  <div>
                    <p><strong>{draft.title}</strong></p>
                    <p>{status}</p>
                  </div>
                  <div className="dealer42-mini" data-assembled={published ? "" : undefined} aria-hidden="true">
                    {layers.map(layer => (
                      <img key={layer} data-layer={layer}
                        src={showArt ? `/space/dealer-${layer}.webp` : undefined}
                        width="960" height="710" loading="lazy" decoding="async" alt="" />
                    ))}
                  </div>
                </div>
                <div className="dealer41-actions">
                  <button type="button" className={!approved && draftCount ? "dealer41-primary" : undefined}
                    disabled={!draftCount} aria-disabled={approved ? true : undefined} aria-describedby="dealer43-collection-status"
                    onClick={() => dispatch({ type: "approve" })}>
                    Approve collection + page
                  </button>
                  <button type="button" className={approved && !currentPublished ? "dealer41-primary" : undefined}
                    disabled={!approved} aria-disabled={currentPublished ? true : undefined} aria-describedby="dealer43-collection-status"
                    onClick={() => dispatch({ type: "publish" })}>
                    Publish page
                  </button>
                </div>
              </div>
              <details className="dealer42-page">
                <summary>Draft page preview</summary>
                <strong>{draft.title}</strong>
                <p>{draftCount ? draft.vehicles.map(vehicle => vehicle.name).join(" · ") : "No vehicles on this draft page."}</p>
                {draft.offers.length > 0 && <p>{draft.offers[0].name} · {money.format(trailRebate)} rebate</p>}
              </details>
            </>
          )}
          {tool === "Promotions" && (
            <>
              <p>Review the sample manufacturer rebate before adding it to eligible draft listings.</p>
              <div className="dealer41-status" role="status">
                <p><strong>{money.format(trailRebate)} Trail rebate</strong></p>
                <p>{offerApplied ? offerIncluded ? `Added to ${offerVehicle.name}. Collection approval and Publish control the storefront.`
                  : `Added to ${offerVehicle.name}, which is outside this collection.`
                  : offerPreview ? `${offerVehicle.name} qualifies. Road and Touring vehicles stay at their listed price.`
                    : "Trail motorcycles qualify. Preview the listing change first."}</p>
                {(offerPreview || offerApplied) && (
                  <p><strong>{offerVehicle.name} · {money.format(priceAfterRebate(offerVehicle))} after rebate</strong>{offerApplied && ' · Road and Touring keep their listed prices.'}</p>
                )}
              </div>
              <div className="dealer42-tool-actions">
                <button type="button" aria-pressed={offerPreview || offerApplied} disabled={offerApplied}
                  onClick={() => dispatch({ type: "preview-offer" })}>
                  Preview rebate
                </button>
                <button type="button" disabled={!offerPreview && !offerApplied}
                  onClick={() => dispatch({ type: offerApplied ? "remove-offer" : "apply-offer" })}>
                  {offerApplied ? "Remove draft rebate" : "Apply to draft listings"}
                </button>
              </div>
            </>
          )}
          {tool === "SEO" && (
            <>
              <p>Preview the draft listing before you approve and publish.</p>
              {filters}
              <div className="seo43-slot">
                {!seoOpen && <p>Search title and description for the selected inventory</p>}
                <div id="dealer42-search" className="dealer41-status dealer42-search" role="status" aria-hidden={!seoOpen}>
                  <div className="dealer43-result">
                    <p>northline.example › collections</p>
                    <p className="dealer43-result-title">{meta.title}</p>
                    <p>{meta.description}</p>
                  </div>
                  {health === "outdated" && <p>The published page has different metadata or listings.</p>}
                </div>
              </div>
              <button className="dealer42-tool-actions" type="button" aria-expanded={seoOpen}
                aria-controls="dealer42-search"
                onClick={() => dispatch({ type: "inspect-seo" })}>
                {seoOpen ? "Hide search preview" : "Inspect search preview"}
              </button>
            </>
          )}
          {tool === "Site Health" && (
            <>
              <p>Check whether the current collection has a published sample page. This check stays inside the demo.</p>
              <div className="dealer41-status dealer43-health" data-checked={checkedCurrent} role="status">
                <ol role="list">
                  <li><strong>Draft</strong><span>{draft.title}</span></li>
                  <li><strong>Storefront</strong><span>{published?.title ?? "No page published"}</span></li>
                  <li>
                    <strong>{needsRecheck ? "Page state changed · recheck" : healthCheck ? findings[healthCheck.result] : "Local publication check"}</strong>
                    <span>{healthRemedy}</span>
                  </li>
                </ol>
              </div>
              <div className="dealer42-tool-actions">
                <button type="button" onClick={() => dispatch({ type: "check-health" })}>
                  {checkAction} page
                </button>
                {health !== "current" && <button type="button" onClick={openCollections}>Go to Collections</button>}
              </div>
            </>
          )}
        </div>
        <div className="dealer41-published" data-unpublished={published ? undefined : ""}>
          <p><strong>Published storefront</strong></p>
          <div className="dealer42-storefront">
            <p>Northline Motor Co.</p>
            {published ? <>
              <strong>{published.title}</strong>
              <div className="storefront-bays" key={published.title + published.offers.length}>
                {published.vehicles.map((bike, index) => {
                  const discounted = published.offers.includes(bike);
                  return (
                    <div key={bike.id} data-rebate={discounted || undefined} style={{ "--slot": index }}>
                      <img src={`/space/dealer-${bike.id}.webp`} width="360" height="232" alt="" />
                      <span>{bike.name}</span>
                      <strong>{money.format(discounted ? priceAfterRebate(bike) : bike.price)}</strong>
                    </div>
                  );
                })}
              </div>
              {published.offers.length > 0 && <span>{published.offers[0].name} · {money.format(trailRebate)} rebate</span>}
            </> : <p>No collection published yet.</p>}
          </div>
        </div>
      </div>

      <section className="dealer41-inventory" ref={lot} data-tool={tool} aria-labelledby="dealer41-inventory-title">
        <div className="dealer42-inventory-head">
          <h5 id="dealer41-inventory-title">{tool === "Collections" ? "Draft inventory" : "Sample inventory"}</h5>
          <button type="button" onClick={reset}>Reset demo</button>
        </div>
        {tool === "Collections" ? (
          <div className="dealer43-lots" data-split={draftCount < inventory.length && draftCount > 0 ? "" : undefined}>
            <div className="dealer42-lot">
              <h6>In this collection · {draftCount}</h6>
              {draftCount > 0 && <ul role="list">{draft.vehicles.map(vehicle => listing(vehicle, true))}</ul>}
            </div>
            {draftCount < inventory.length && <div className="dealer42-lot dealer42-lot-held">
              <h6>Outside the filter · {inventory.length - draftCount}</h6>
              <ul role="list">{inventory.filter(vehicle => !draft.vehicles.includes(vehicle)).map(vehicle => listing(vehicle, false))}</ul>
            </div>}
          </div>
        ) : <ul role="list">{inventory.map(vehicle => listing(vehicle, draft.vehicles.includes(vehicle)))}</ul>}
      </section>
    </div>
  );
}
