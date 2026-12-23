import PropTypes from "prop-types";

const layers = ["base", "walls", "roof"];

const bays = {
  wayfarer: [260, 445],
  switchback: [487, 529],
  ridgeline: [594, 563],
};

export default function DealerAnatomy({ storefront, showArt, vehicle, eligible, tool }) {
  const bay = vehicle && bays[vehicle.id];
  return (
    <div className="dealer41-diorama" data-beat="dealer" data-eligible={eligible ? "" : undefined} aria-hidden="true">
      {layers.map(layer => (
        <img className={`dealer41-${layer}`} key={layer}
          src={showArt ? `/space/dealer-${layer}.webp` : undefined}
          width="960" height="710" decoding="async" alt="" />
      ))}
      <svg className="dealer44-plan" viewBox="0 0 960 710" focusable="false">
        <path className="dealer44-plan-fill" d="M96 473 350 281 863 464 614 629Z" />
        <path d="M96 473 350 281 863 464 614 629ZM170 471 349 340 779 484 601 611ZM123 451l521 160M202 389l523 168M280 330l525 175M223 376l517 169M305 315l513 167M285 533l257-185m-134 224 258-183M170 228 341 119 786 262 611 371ZM170 228v243m441-100v220m175-329v222" />
        <path className="dealer44-dimension" d="m94 514 515 155 250-168m-758 6-14 15m529 139-14 16m264-184-14 16M213 508l7 7 7-7m258 83 7 7 7-7m125 41 7 7 7-7" />
      </svg>
      <svg className="dealer44-eave-shadow" viewBox="0 0 960 710" focusable="false">
        <defs>
          <linearGradient id="dealer44-wall-light" x2=".32" y2="1">
            <stop stopColor="#102c48" stopOpacity=".72" />
            <stop offset=".6" stopColor="#203e57" stopOpacity=".35" />
            <stop offset="1" stopColor="#203e57" stopOpacity=".04" />
          </linearGradient>
        </defs>
        <path fill="url(#dealer44-wall-light)" d="M197 253 347 157 764 288 618 386Z" />
      </svg>
      <svg className="dealer44-guides" viewBox="0 0 960 710" focusable="false">
        <path className="dealer44-pin" d="M170 92v136" />
        <path className="dealer44-pin" d="M611 235v136" />
        <path className="dealer44-pin" d="M786 126v136" />
        <path d="M164 228h12m429 143h12m163-109h12" />
      </svg>
      <svg className="dealer44-glass" viewBox="0 0 960 710" focusable="false">
        <path d="M226 294 593 416 742 325M272 315l48 16m27 9 49 16m26 9 50 17m28 9 42 14M616 404l42-25m15-9 45-27" />
      </svg>
      <svg className="dealer44-eligible" viewBox="0 0 960 710" focusable="false">
        <path d="m428 496-17 12 23 7m57 17 18 6 16-12" />
      </svg>
      {storefront && (
        <svg className="showroom-live" key={storefront.title + storefront.offers.length} viewBox="0 0 960 710" focusable="false">
          <path d="M226 294 593 416 742 325" stroke="#e5fffc" strokeWidth="2" />
          <path d="M226 298 593 420 742 329 742 400 593 493 226 372Z" fill="#7dedff" fillOpacity=".17"/>
          {storefront.vehicles.map(bike => (
            <ellipse key={bike.id} cx={bays[bike.id][0]} cy={bays[bike.id][1]} rx="48" ry="15"
              stroke={storefront.offers.includes(bike) ? "#ffc574" : "#a3fff0"} strokeWidth="3" />
          ))}
        </svg>
      )}
      {bay && (
        <>
          <svg key={tool + vehicle.id} className="dealer44-transfer" viewBox="0 0 960 710" focusable="false">
            <path className="dealer44-rule" pathLength="1" d={`M${bay.join(" ")} l-30 36 L165 626 V638`} />
            <path className="dealer-signal" pathLength="100" d={`M${bay.join(" ")} l-30 36 L165 626 V638`} />
            <circle className="dealer-lock" r="30" cx={bay[0]} cy={bay[1]} />
            <circle className="dealer44-contact" r="4" cx={bay[0]} cy={bay[1]} />
          </svg>
          <span className="dealer44-leader-end" />
        </>
      )}
    </div>
  );
}

DealerAnatomy.propTypes = {
  storefront: PropTypes.shape({ title: PropTypes.string.isRequired, vehicles: PropTypes.array.isRequired, offers: PropTypes.array.isRequired }),
  tool: PropTypes.string.isRequired,
  showArt: PropTypes.bool.isRequired,
  vehicle: PropTypes.shape({ id: PropTypes.oneOf(Object.keys(bays)).isRequired }),
  eligible: PropTypes.bool.isRequired,
};
