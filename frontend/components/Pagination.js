export default function Pagination({ page, pageSize, total, onPageChange }) {
  const pageCount = Math.ceil(total / pageSize);
  if (pageCount <= 1) return null;

  const firstItem = (page - 1) * pageSize + 1;
  const lastItem = Math.min(page * pageSize, total);

  return (
    <nav className="pagination" aria-label="Pagination">
      <small>Showing {firstItem}–{lastItem} of {total}</small>
      <div>
        <button type="button" className="ghost" onClick={() => onPageChange(page - 1)} disabled={page === 1}>
          Previous
        </button>
        <span>Page {page} of {pageCount}</span>
        <button type="button" className="ghost" onClick={() => onPageChange(page + 1)} disabled={page === pageCount}>
          Next
        </button>
      </div>
    </nav>
  );
}
