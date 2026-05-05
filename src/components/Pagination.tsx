interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
}

export default function Pagination({ page, pageSize, total, onPageChange }: PaginationProps) {
  const totalPages = Math.ceil(total / pageSize);
  if (totalPages <= 1) return null;

  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);

  const pages: number[] = [];
  let lo = Math.max(1, page - 2);
  let hi = Math.min(totalPages, lo + 4);
  lo = Math.max(1, hi - 4);
  for (let i = lo; i <= hi; i++) pages.push(i);

  return (
    <div className="flex items-center justify-between px-4 py-3 border-t border-bg-border">
      <p className="text-xs text-text-muted">
        {start}–{end} de {total} registros
      </p>
      <div className="flex gap-1 items-center">
        <button
          onClick={() => onPageChange(page - 1)}
          disabled={page === 1}
          className="btn-secondary btn-sm px-2.5 disabled:opacity-30"
        >
          ‹
        </button>
        {pages.map((p) => (
          <button
            key={p}
            onClick={() => onPageChange(p)}
            className={`btn-sm px-2.5 rounded text-xs font-medium transition-colors ${
              p === page ? 'bg-brand text-white' : 'btn-secondary'
            }`}
          >
            {p}
          </button>
        ))}
        <button
          onClick={() => onPageChange(page + 1)}
          disabled={page === totalPages}
          className="btn-secondary btn-sm px-2.5 disabled:opacity-30"
        >
          ›
        </button>
      </div>
    </div>
  );
}
