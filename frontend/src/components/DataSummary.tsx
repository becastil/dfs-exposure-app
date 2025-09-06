import React from 'react';

interface DataSummaryProps {
  data: {
    players: any[];
    lineups: any[];
    projections: any[];
    ownership: any[];
  };
}

const DataSummary: React.FC<DataSummaryProps> = ({ data }) => {
  const isEmpty = Object.values(data).every(arr => arr.length === 0);

  if (isEmpty) {
    return (
      <div className="data-summary">
        <h3>Data Summary</h3>
        <p>Upload CSV files to see your data summary and analysis.</p>
      </div>
    );
  }

  return (
    <div className="data-summary">
      <h3>Data Summary</h3>
      <div className="summary-grid">
        <div className="summary-item">
          <div className="summary-number">{data.players.length}</div>
          <div className="summary-label">Players</div>
        </div>
        <div className="summary-item">
          <div className="summary-number">{data.lineups.length}</div>
          <div className="summary-label">Lineups</div>
        </div>
        <div className="summary-item">
          <div className="summary-number">{data.projections.length}</div>
          <div className="summary-label">Projections</div>
        </div>
        <div className="summary-item">
          <div className="summary-number">{data.ownership.length}</div>
          <div className="summary-label">Ownership</div>
        </div>
      </div>
      
      {data.players.length > 0 && (
        <div className="data-preview">
          <h4>Sample Player Data</h4>
          <div className="preview-table">
            {Object.keys(data.players[0]).slice(0, 5).map(key => (
              <div key={key} className="preview-row">
                <strong>{key}:</strong> {data.players[0][key]}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default DataSummary;