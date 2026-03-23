export default function ConversionStats({ stats }) {
  const { total, matched, unmatched, matchRate } = stats;

  return (
    <div className="stats">
      <div className="stat-card stat-total">
        <span className="stat-value">{total}</span>
        <span className="stat-label">Total Tracks</span>
      </div>
      <div className="stat-card stat-matched">
        <span className="stat-value">{matched}</span>
        <span className="stat-label">Matched</span>
      </div>
      <div className="stat-card stat-unmatched">
        <span className="stat-value">{unmatched}</span>
        <span className="stat-label">Not Found</span>
      </div>
      <div className="stat-card stat-rate">
        <span className="stat-value">{matchRate}%</span>
        <span className="stat-label">Match Rate</span>
      </div>
    </div>
  );
}
