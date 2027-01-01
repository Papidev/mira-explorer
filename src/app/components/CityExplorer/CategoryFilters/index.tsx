import type { PoiCategory } from "@/types/PoiCategory";
import type { CategoryFilter } from "@/types/PoiCategory/filter";
import { Badge } from "./Badge";
import { Chip } from "./Chip";

/** Every group as a tile; the subcategories of each chosen group unfold below as chips. */
export const CategoryFilters = ({
  filter,
  total,
  onSelect,
}: {
  filter: CategoryFilter;
  /** Every place, uncategorized ones included. */
  total: number;
  onSelect: (categories: PoiCategory[]) => void;
}) => {
  const groups = filter.optionsUnder();
  return (
    <section aria-label="Category filters">
      <h3 className="text-ink-muted px-1 py-2 text-sm font-semibold">What interests you?</h3>
      <button
        type="button"
        aria-pressed={filter.isAll}
        onClick={() => onSelect([])}
        className={`focus-visible:outline-focus bg-surface mb-2 flex min-h-11 w-full cursor-pointer items-center justify-between rounded-xl border px-4 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 ${filter.isAll ? "border-accent ring-accent ring-1" : "border-line text-ink-muted hover:border-line-strong"}`}
      >
        All places <span className="text-ink-subtle text-xs font-normal tabular-nums">{total}</span>
      </button>
      <div className="grid grid-cols-3 gap-2">
        {groups.map(({ id, label, count, on }) => (
          <button
            key={id}
            type="button"
            aria-pressed={on}
            onClick={() => onSelect(filter.toggle(id))}
            className={`focus-visible:outline-focus bg-surface flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border px-1 py-2.5 text-center transition focus-visible:outline-2 focus-visible:outline-offset-2 ${on ? "border-accent ring-accent ring-1" : `border-line hover:border-line-strong ${filter.isAll ? "" : "text-ink-muted"}`}`}
          >
            <Badge
              category={id}
              className={`size-8 transition-opacity ${on || filter.isAll ? "" : "opacity-50"}`}
            />
            <span className="flex min-h-8 items-center text-xs/4 font-semibold">{label}</span>{" "}
            <span className="text-ink-subtle text-xs tabular-nums">{count}</span>
          </button>
        ))}
      </div>
      {groups.map((group) => {
        const subcategories = group.on ? filter.optionsUnder(group.id) : [];
        return (
          subcategories.length > 0 && (
            <div
              key={group.id}
              role="group"
              aria-label={`${group.label} subcategories`}
              className="mt-3 flex flex-wrap gap-1.5"
            >
              <Chip
                on={filter.isWhole(group.id)}
                count={group.count}
                onClick={() => onSelect(filter.showWhole(group.id))}
                className="pr-3 pl-1 font-semibold"
              >
                <Badge category={group.id} className="size-6" />
                All
              </Chip>
              {subcategories.map(({ id, label, count, on }) => (
                <Chip key={id} on={on} count={count} onClick={() => onSelect(filter.toggle(id))}>
                  {label}
                </Chip>
              ))}
            </div>
          )
        );
      })}
    </section>
  );
};
