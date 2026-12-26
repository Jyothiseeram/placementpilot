/**
 * Crisp geometric mark for PlacementPilot.
 */
function BrandMark({ size = 28 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className="pp-brand-mark"
    >
      <rect width="32" height="32" rx="8" fill="#6D42C7" />
      <path
        d="M9.5 22.5L14.2 10.5L22.5 9.5L17.8 21.5L9.5 22.5Z"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="16" cy="16" r="2.1" fill="#EAE3F7" />
    </svg>
  );
}

export default BrandMark;
