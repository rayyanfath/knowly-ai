import { cn } from "@/lib/utils";
import type { Citation } from "@/lib/schemas";

/** A page tab: shows where the claim came from and opens that page in the source panel. */
export function CitationBadge({
  citation,
  active,
  onOpen,
}: {
  citation: Citation;
  active: boolean;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-pressed={active}
      aria-label={`Buka sumber: ${citation.document_name}, halaman ${citation.page_number}`}
      title={`${citation.document_name}, halaman ${citation.page_number}`}
      className={cn(
        "mx-1 inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 align-baseline font-sans text-xs font-semibold transition-all shadow-2xs",
        active
          ? "border-amber-500 bg-[#f5a623] text-black shadow-xs ring-2 ring-amber-300"
          : "border-amber-200 bg-amber-50/90 text-amber-900 hover:border-amber-400 hover:bg-amber-100",
      )}
    >
      hal. {citation.page_number}
    </button>
  );
}
