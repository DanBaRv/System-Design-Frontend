interface PaginationProps {
  currentPage: number;
  totalPages: number;
  total: number;
  disabled?: boolean;
  onPageChange: (page: number) => void;
}

export function Pagination({
  currentPage,
  totalPages,
  total,
  disabled,
  onPageChange,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const start = Math.max(1, currentPage - 2);
  const end = Math.min(totalPages, currentPage + 2);
  const pages: number[] = [];
  for (let p = start; p <= end; p++) {
    pages.push(p);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', padding: '16px 0 32px' }}>
      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'center' }}>
        <button disabled={disabled || currentPage === 1} onClick={() => onPageChange(1)} style={btnStyle(false)}>
          «
        </button>
        <button disabled={disabled || currentPage === 1} onClick={() => onPageChange(currentPage - 1)} style={btnStyle(false)}>
          ‹
        </button>

        {pages.map((p) => (
          <button
            key={p}
            disabled={disabled}
            onClick={() => onPageChange(p)}
            style={btnStyle(p === currentPage)}
          >
            {p}
          </button>
        ))}

        <button disabled={disabled || currentPage === totalPages} onClick={() => onPageChange(currentPage + 1)} style={btnStyle(false)}>
          ›
        </button>
        <button disabled={disabled || currentPage === totalPages} onClick={() => onPageChange(totalPages)} style={btnStyle(false)}>
          »
        </button>
      </div>

      <div style={{ fontSize: '12px', color: '#64748b' }}>
        Страница {currentPage} из {totalPages} (всего найдено: {total})
      </div>
    </div>
  );
}

const btnStyle = (active: boolean): React.CSSProperties => ({
  minWidth: '34px',
  height: '34px',
  padding: '0 10px',
  borderRadius: '8px',
  border: active ? '1px solid #2563eb' : '1px solid #cbd5e1',
  backgroundColor: active ? '#2563eb' : '#ffffff',
  color: active ? '#ffffff' : '#0f172a',
  fontWeight: active ? 700 : 500,
  fontSize: '13px',
  cursor: 'pointer',
});