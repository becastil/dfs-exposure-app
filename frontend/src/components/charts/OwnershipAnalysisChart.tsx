import React, { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ScatterChart, Scatter, ReferenceLine, Cell } from 'recharts';
import { DFSPlayer, ExposureAnalysis, ProjectionData, OwnershipData } from '../../types';

interface OwnershipAnalysisChartProps {
  exposureData: ExposureAnalysis[];
  projectionData?: ProjectionData[];
  ownershipData?: OwnershipData[];
}

const OwnershipAnalysisChart: React.FC<OwnershipAnalysisChartProps> = ({
  exposureData,
  projectionData,
  ownershipData
}) => {
  const analysisData = useMemo(() => {
    if (!exposureData.length) return [];

    return exposureData
      .filter(player => player.exposure_percentage > 0)
      .map(player => {
        // Find matching projection and ownership data
        const projection = projectionData?.find(p => 
          p.player_name.toLowerCase().includes(player.name.toLowerCase())
        );
        const ownership = ownershipData?.find(o => 
          o.player_name.toLowerCase().includes(player.name.toLowerCase())
        );

        const projectedOwnership = projection?.ownership_percentage || player.avg_projected_ownership || 0;
        const actualOwnership = ownership?.field_ownership || player.avg_actual_ownership || 0;
        const myExposure = player.exposure_percentage;

        return {
          name: player.name,
          position: player.position,
          salary: player.salary,
          myExposure: Math.round(myExposure * 10) / 10,
          projectedOwnership: Math.round(projectedOwnership * 10) / 10,
          actualOwnership: Math.round(actualOwnership * 10) / 10,
          ownershipDiff: Math.round((myExposure - projectedOwnership) * 10) / 10,
          leverage: projectedOwnership > 0 ? Math.round((myExposure / projectedOwnership) * 100) / 100 : 0,
          category: myExposure > projectedOwnership * 1.2 ? 'Overweight' :
                   myExposure < projectedOwnership * 0.8 ? 'Underweight' : 'Balanced',
          projectedPoints: projection?.projected_points || 0,
          valueScore: projection?.projected_points && player.salary > 0 
            ? Math.round((projection.projected_points / (player.salary / 1000)) * 100) / 100 
            : 0
        };
      })
      .sort((a, b) => Math.abs(b.ownershipDiff) - Math.abs(a.ownershipDiff));
  }, [exposureData, projectionData, ownershipData]);

  const leverageData = useMemo(() => {
    return analysisData
      .filter(player => player.projectedOwnership > 0 && player.projectedPoints > 0)
      .sort((a, b) => b.leverage - a.leverage)
      .slice(0, 20); // Top 20 for readability
  }, [analysisData]);

  const divergingData = useMemo(() => {
    return analysisData
      .filter(player => Math.abs(player.ownershipDiff) >= 2) // At least 2% difference
      .slice(0, 15)
      .map(player => ({
        ...player,
        ownershipDiffAbs: Math.abs(player.ownershipDiff)
      }));
  }, [analysisData]);

  if (!analysisData.length) {
    return (
      <div className="chart-placeholder">
        <h4>Ownership vs Exposure Analysis</h4>
        <p>Upload projection and ownership data to compare against your exposure</p>
      </div>
    );
  }

  return (
    <div>
      <h4>Ownership vs Exposure Analysis</h4>
      
      {/* Leverage Scatter Plot */}
      <div style={{ marginBottom: '40px' }}>
        <h5>Leverage Opportunities</h5>
        <p style={{ fontSize: '0.9em', color: '#666', marginBottom: '15px' }}>
          Players positioned for potential leverage based on exposure vs projected ownership
        </p>
        <ResponsiveContainer width="100%" height={400}>
          <ScatterChart data={leverageData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis 
              dataKey="projectedOwnership" 
              type="number" 
              name="Projected Ownership %" 
              domain={[0, 'dataMax']}
            />
            <YAxis 
              dataKey="myExposure" 
              type="number" 
              name="My Exposure %"
              domain={[0, 'dataMax']}
            />
            <Tooltip 
              content={({ active, payload }) => {
                if (active && payload && payload[0]) {
                  const data = payload[0].payload;
                  return (
                    <div className="custom-tooltip" style={{
                      background: 'white',
                      padding: '10px',
                      border: '1px solid #ccc',
                      borderRadius: '5px'
                    }}>
                      <p><strong>{data.name}</strong> ({data.position})</p>
                      <p>My Exposure: {data.myExposure}%</p>
                      <p>Projected Own: {data.projectedOwnership}%</p>
                      <p>Leverage: {data.leverage}x</p>
                      <p>Salary: ${data.salary.toLocaleString()}</p>
                      {data.projectedPoints > 0 && <p>Projected: {data.projectedPoints} pts</p>}
                    </div>
                  );
                }
                return null;
              }}
            />
            <ReferenceLine 
              stroke="#999" 
              strokeDasharray="2 2"
              segment={[{ x: 0, y: 0 }, { x: 50, y: 50 }]}
            />
            <Scatter dataKey="leverage" fill="#8884d8" />
          </ScatterChart>
        </ResponsiveContainer>
      </div>

      {/* Ownership Difference Bar Chart */}
      <div style={{ marginBottom: '40px' }}>
        <h5>Exposure vs Projected Ownership Differences</h5>
        <p style={{ fontSize: '0.9em', color: '#666', marginBottom: '15px' }}>
          Positive values = overweight, Negative values = underweight
        </p>
        <ResponsiveContainer width="100%" height={400}>
          <BarChart data={divergingData} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis 
              dataKey="name" 
              angle={-45} 
              textAnchor="end" 
              height={100}
              fontSize={12}
            />
            <YAxis />
            <Tooltip 
              content={({ active, payload, label }) => {
                if (active && payload && payload[0]) {
                  const data = payload[0].payload;
                  return (
                    <div className="custom-tooltip" style={{
                      background: 'white',
                      padding: '10px',
                      border: '1px solid #ccc',
                      borderRadius: '5px'
                    }}>
                      <p><strong>{label}</strong> ({data.position})</p>
                      <p>My Exposure: {data.myExposure}%</p>
                      <p>Projected Own: {data.projectedOwnership}%</p>
                      <p>Difference: {data.ownershipDiff > 0 ? '+' : ''}{data.ownershipDiff}%</p>
                      <p>Category: {data.category}</p>
                    </div>
                  );
                }
                return null;
              }}
            />
            <Bar dataKey="ownershipDiff" name="Ownership Difference %">
              {divergingData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.ownershipDiff > 0 ? '#ff7c7c' : '#82ca9d'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Category Summary */}
      <div style={{ marginBottom: '20px' }}>
        <h5>Portfolio Balance Summary</h5>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px' }}>
          {['Overweight', 'Balanced', 'Underweight'].map(category => {
            const count = analysisData.filter(p => p.category === category).length;
            const percentage = Math.round((count / analysisData.length) * 100);
            
            return (
              <div key={category} style={{
                padding: '15px',
                background: category === 'Overweight' ? '#ffe6e6' : 
                           category === 'Underweight' ? '#e6f7e6' : '#f0f8ff',
                borderRadius: '8px',
                textAlign: 'center'
              }}>
                <h6 style={{ margin: '0 0 5px 0' }}>{category}</h6>
                <div style={{ fontSize: '1.5em', fontWeight: 'bold' }}>{count}</div>
                <div style={{ fontSize: '0.9em', color: '#666' }}>({percentage}% of players)</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recommendations */}
      <div style={{ fontSize: '0.85em', color: '#666' }}>
        <h5>How to Read This Analysis:</h5>
        <ul style={{ paddingLeft: '20px' }}>
          <li><strong>Overweight:</strong> Your exposure is 20%+ higher than projected ownership - potential for leverage if ownership is lower than expected</li>
          <li><strong>Underweight:</strong> Your exposure is 20%+ lower than projected ownership - missing potential value if player performs well</li>
          <li><strong>Balanced:</strong> Your exposure aligns with projected ownership - market consensus play</li>
          <li><strong>Leverage:</strong> Ratio of your exposure to projected ownership - higher values indicate more leverage potential</li>
        </ul>
      </div>
    </div>
  );
};

export default OwnershipAnalysisChart;
