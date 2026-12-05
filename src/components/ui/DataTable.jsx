import EmptyState from "./EmptyState.jsx";
import Skeleton from "./Skeleton.jsx";
import "./DataTable.css";

/**
 * Accessible responsive data table with loading and empty states.
 */
function DataTable({
  columns = [],
  rows = [],
  rowKey = "id",
  loading = false,
  emptyTitle = "No records found",
  emptyDescription = "There are no rows to display yet.",
  caption,
  className = "",
}) {
  if (loading) {
    return (
      <div className={`pp-table-wrap ${className}`.trim()} aria-busy="true">
        <div className="pp-table-skeleton">
          <Skeleton height="2.25rem" />
          <Skeleton height="2rem" />
          <Skeleton height="2rem" />
          <Skeleton height="2rem" />
        </div>
      </div>
    );
  }

  if (!rows || rows.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div className={`pp-table-wrap ${className}`.trim()}>
      <table className="pp-table">
        {caption ? <caption className="pp-table__caption">{caption}</caption> : null}
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key} scope="col" className="pp-table__th">
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => {
            const key =
              typeof rowKey === "function" ? rowKey(row, index) : row[rowKey] ?? index;
            return (
              <tr key={key} className="pp-table__tr">
                {columns.map((col) => (
                  <td key={col.key} className="pp-table__td">
                    {col.render ? col.render(row) : row[col.key]}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default DataTable;
