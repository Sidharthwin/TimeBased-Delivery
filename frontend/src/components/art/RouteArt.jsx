// Decorative city map with a pickup point, a planned route and a drop-off pin.
// Purely illustrative: it is not a live map and shows no real location.
export default function RouteArt({ className = "" }) {
  return (
    <svg className={className} viewBox="0 0 520 420" role="img" aria-label="Illustration of a parcel route from pickup to delivery">
      <rect width="520" height="420" rx="28" fill="#efdfca" />

      {/* City blocks */}
      <g fill="#f6ebdd">
        <rect x="24" y="24" width="104" height="74" rx="12" />
        <rect x="172" y="24" width="186" height="74" rx="12" />
        <rect x="402" y="24" width="94" height="74" rx="12" />
        <rect x="24" y="142" width="104" height="136" rx="12" />
        <rect x="402" y="142" width="94" height="136" rx="12" />
        <rect x="24" y="322" width="104" height="74" rx="12" />
        <rect x="172" y="322" width="186" height="74" rx="12" />
        <rect x="402" y="322" width="94" height="74" rx="12" />
      </g>

      {/* Park */}
      <rect x="172" y="142" width="186" height="136" rx="16" fill="#d9e5da" />
      <g fill="#b9cfbd">
        <circle cx="214" cy="186" r="16" />
        <circle cx="246" cy="236" r="20" />
        <circle cx="314" cy="180" r="14" />
        <circle cx="322" cy="242" r="12" />
      </g>

      {/* Roads */}
      <g stroke="#fffbf5" strokeWidth="20" strokeLinecap="round">
        <line x1="0" y1="120" x2="520" y2="120" />
        <line x1="0" y1="300" x2="520" y2="300" />
        <line x1="150" y1="0" x2="150" y2="420" />
        <line x1="380" y1="0" x2="380" y2="420" />
      </g>

      {/* Planned route */}
      <path d="M100 300 H150 V120 H430" fill="none" stroke="#fde8d3" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M100 300 H150 V120 H430" fill="none" stroke="#f28c38" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 13" />

      {/* Parcel at pickup */}
      <g transform="translate(68 318)">
        <rect width="48" height="40" rx="6" fill="#e6a64c" />
        <rect x="19" width="10" height="40" fill="#c9842c" />
        <rect y="10" width="48" height="2" fill="#c9842c" opacity=".5" />
      </g>

      {/* Pickup point */}
      <circle cx="100" cy="300" r="17" fill="#26352f" />
      <circle cx="100" cy="300" r="6" fill="#f6ebdd" />

      {/* Drop-off pin */}
      <ellipse cx="430" cy="122" rx="14" ry="5" fill="#26352f" opacity=".18" />
      <path d="M430 120 C430 120 406 94 406 76 A24 24 0 1 1 454 76 C454 94 430 120 430 120 Z" fill="#f28c38" />
      <circle cx="430" cy="76" r="9" fill="#26352f" />
    </svg>
  );
}
