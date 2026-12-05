import { ChevronLeft, ChevronRight } from "lucide-react";
import Button from "./Button.jsx";
import "./Pagination.css";

/**
 * Accessible pagination navigation bar.
 */
function Pagination({
  page = 1,
  totalPages = 1,
  onPageChange,
  className = "",
}) {
  if (totalPages <= 1) {
    return null;
  }

  const safePage = Math.max(1, Math.min(totalPages, page));
  const pages = Array.from({ length: totalPages }, (_, index) => index + 1);

  return (
    <nav
      className={`pp-pagination ${className}`.trim()}
      aria-label="Pagination"
    >
      <Button
        variant="outline"
        size="sm"
        disabled={safePage <= 1}
        onClick={() => onPageChange?.(safePage - 1)}
        aria-label="Previous page"
      >
        <ChevronLeft size={16} />
        <span>Prev</span>
      </Button>

      <div className="pp-pagination__pages">
        {pages.map((num) => (
          <button
            key={num}
            type="button"
            className={`pp-pagination__page ${
              num === safePage ? "pp-pagination__page--active" : ""
            }`}
            aria-current={num === safePage ? "page" : undefined}
            onClick={() => onPageChange?.(num)}
          >
            {num}
          </button>
        ))}
      </div>

      <Button
        variant="outline"
        size="sm"
        disabled={safePage >= totalPages}
        onClick={() => onPageChange?.(safePage + 1)}
        aria-label="Next page"
      >
        <span>Next</span>
        <ChevronRight size={16} />
      </Button>
    </nav>
  );
}

export default Pagination;
