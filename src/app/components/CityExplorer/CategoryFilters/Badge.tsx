import { markerStyleFor } from "@/app/components/categoryMarkerColors";
import type { PoiCategory } from "@/types/PoiCategory";

/** The category's marker color and symbol as a plain disc. */
export const Badge = ({ category, className }: { category: PoiCategory; className: string }) => {
  const { icon, pinClass } = markerStyleFor(category);
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-full bg-current ${pinClass} ${className}`}
    >
      {/* Static category SVG shared with MapLibre's generated markers. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={icon} alt="" className="size-3/5" />
    </span>
  );
};
