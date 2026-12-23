import React from "react";

const DEFAULT_WIDTH_PATTERN = ["78%", "62%", "88%", "52%", "70%", "44%"];

/**
 * Reusable skeleton loader for Argon/Bootstrap tables.
 * By default renders `<tr>` rows so it can be placed directly inside `<tbody>`.
 * Set `asTable` to true to render a complete responsive `<table>` wrapper.
 *
 * @param {Object} props
 * @param {number} [props.rows=5] - Number of skeleton rows to render.
 * @param {number} [props.cols=5] - Number of columns per row.
 * @param {string[]} [props.colWidths] - Optional width per column (e.g. ["40%", "30%", "30%"]).
 * @param {boolean} [props.asTable=false] - Wrap rows in a responsive Bootstrap/Argon table.
 * @param {boolean} [props.showHeader=true] - Render skeleton header row when `asTable` is true.
 * @param {string} [props.className=""] - Extra CSS classes for table wrapper (when `asTable`) or `<tr>`.
 */
const TableSkeleton = ({
  rows = 5,
  cols = 5,
  colWidths = null,
  asTable = false,
  showHeader = true,
  className = "",
}) => {
  const safeRows = Math.max(1, Number(rows) || 1);
  const safeCols = Math.max(1, Number(cols) || 1);

  const getCellWidth = (rowIndex, colIndex) => {
    if (Array.isArray(colWidths) && colWidths[colIndex]) {
      return colWidths[colIndex];
    }
    return DEFAULT_WIDTH_PATTERN[(rowIndex + colIndex) % DEFAULT_WIDTH_PATTERN.length];
  };

  const skeletonRows = Array.from({ length: safeRows }, (_, rowIndex) => (
    <tr
      key={`skeleton-row-${rowIndex}`}
      className={`ui-skeleton-table__row ${!asTable ? className : ""}`.trim()}
      aria-busy="true"
    >
      {Array.from({ length: safeCols }, (__, colIndex) => (
        <td key={`skeleton-cell-${rowIndex}-${colIndex}`}>
          <div
            className="ui-skeleton"
            style={{ width: getCellWidth(rowIndex, colIndex) }}
          />
        </td>
      ))}
    </tr>
  ));

  if (!asTable) {
    return <>{skeletonRows}</>;
  }

  return (
    <div className={`table-responsive ${className}`.trim()} aria-busy="true" aria-label="Memuat data">
      <table className="table align-items-center table-flush ui-skeleton-table">
        {showHeader && (
          <thead className="thead-light">
            <tr>
              {Array.from({ length: safeCols }, (_, colIndex) => (
                <th key={`skeleton-head-${colIndex}`} scope="col">
                  <div
                    className="ui-skeleton ui-skeleton--header"
                    style={{ width: getCellWidth(0, colIndex) }}
                  />
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>{skeletonRows}</tbody>
      </table>
    </div>
  );
};

export default TableSkeleton;
