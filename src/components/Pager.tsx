import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';

export default function Pager({
  page,
  pages,
  total,
  onChange,
}: {
  page: number;
  pages: number;
  total?: number;
  onChange: (p: number) => void;
}) {
  if (pages <= 1) return null;
  return (
    <div className="pager">
      {total !== undefined && <span>Jami: {total}</span>}
      <button disabled={page <= 1} onClick={() => onChange(page - 1)}>
        <FiChevronLeft style={{ verticalAlign: -2 }} />
      </button>
      <span>
        {page} / {pages}
      </span>
      <button disabled={page >= pages} onClick={() => onChange(page + 1)}>
        <FiChevronRight style={{ verticalAlign: -2 }} />
      </button>
    </div>
  );
}
