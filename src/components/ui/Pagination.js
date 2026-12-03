"use client";

import Button from "@/components/ui/Button";

export default function Pagination({
  page,
  totalPages,
  totalCount,
  onPageChange,
}) {
  return (
    <div className="pagination-bar">
      <Button
        variant="secondary"
        size="sm"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        Previous
      </Button>
      <span className="meta-text">
        Page {page} of {totalPages}
        {typeof totalCount === "number" ? ` (${totalCount} total)` : ""}
      </span>
      <Button
        variant="secondary"
        size="sm"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
      >
        Next
      </Button>
    </div>
  );
}
