import React, { useMemo, useState } from 'react';
import { ResponsiveRadar } from '@nivo/radar';
import { DFSPlayer, ExposureAnalysis } from '../../types';

interface PlayerRadarChartProps {
  players: DFSPlayer[];
  exposureData: ExposureAnalysis[];
}

const PlayerRadarChart: React.FC<PlayerRadarChartProps> = ({ players, exposureData }) => {
  const [selectedPlayers, setSelectedPlayers] = useState<string[]>([]);
  const [comparisonMetric, setComparisonMetric] = useState<'all' | 'exposure' | 'value'>('all');

  const radarData = useMemo(() => {
    if (!exposureData.length || !selectedPlayers.length) return [];

    // Get selected player data
    const playersToCompare = exposureData.filter(player => 
      selectedPlayers.includes(player.name)
    ).slice(0, 5); // Limit to 5 players for readability

    if (!playersToCompare.length) return [];

    // Define metrics for comparison
    const metrics = [
      { key: 'exposure_percentage', label: 'Exposure %', max: 100 },
      { key: 'salary', label: 'Salary', max: 10000 },
      { key: 'avg_projection', label: 'Projected Points', max: 30 },
      { key: 'avg_projected_ownership', label: 'Projected Own%', max: 50 },
      { key: 'value_score', label: 'Value Score', max: 100 }
    ];

    // Calculate additional metrics
    playersToCompare.forEach(player => {
      // Value score: projected points per $1000 salary * 100
      (player as any).value_score = player.avg_projection 
        ? (player.avg_projection / (player.salary / 1000)) * 10 
        : 0;
    });

    // Create radar chart data
    const data = metrics.map(metric => {
      const dataPoint: any = { metric: metric.label };
      
      playersToCompare.forEach(player => {
        const rawValue = (player as any)[metric.key] || 0;
        // Normalize to 0-100 scale
        const normalizedValue = (rawValue / metric.max) * 100;
        dataPoint[player.name] = Math.min(100, Math.max(0, normalizedValue));
      });
      
      return dataPoint;
    });

    return data;
  }, [exposureData, selectedPlayers]);

  const topPlayers = useMemo(() => {
    return exposureData
      .filter(player => player.exposure_percentage > 0)
      .sort((a, b) => {
        switch (comparisonMetric) {
          case 'exposure':
            return b.exposure_percentage - a.exposure_percentage;
          case 'value':
            const aValue = a.avg_projection ? (a.avg_projection / (a.salary / 1000)) : 0;
            const bValue = b.avg_projection ? (b.avg_projection / (b.salary / 1000)) : 0;
            return bValue - aValue;
          default:
            return b.exposure_percentage - a.exposure_percentage;
        }
      })
      .slice(0, 20);
  }, [exposureData, comparisonMetric]);

  const playerColors = [
    '#1f77b4', '#ff7f0e', '#2ca02c', '#d62728', '#9467bd'
  ];

  if (!exposureData.length) {
    return (
      <div className="chart-placeholder">
        <h4>Player Comparison Radar</h4>
        <p>Upload player and lineup data to compare players across multiple metrics</p>
      </div>
    );
  }

  return (
    <div>
      <h4>Multi-Dimensional Player Comparison</h4>
      
      {/* Player Selection Controls */}
      <div style={{ marginBottom: '20px' }}>
        <div style={{ marginBottom: '10px' }}>
          <label style={{ marginRight: '10px' }}>Comparison Focus:</label>
          <select 
            value={comparisonMetric} 
            onChange={(e) => setComparisonMetric(e.target.value as any)}
            style={{ padding: '5px', marginRight: '20px' }}
          >
            <option value="all">All Players</option>
            <option value="exposure">High Exposure</option>
            <option value="value">High Value</option>
          </select>
        </div>

        <div style={{ maxHeight: '150px', overflowY: 'auto', border: '1px solid #ddd', padding: '10px' }}>
          <p style={{ margin: '0 0 10px 0', fontWeight: 'bold' }}>
            Select Players to Compare (max 5):
          </p>
          {topPlayers.map(player => (
            <label key={player.name} style={{ display: 'block', marginBottom: '5px' }}>
              <input
                type="checkbox"
                checked={selectedPlayers.includes(player.name)}
                onChange={(e) => {
                  if (e.target.checked) {
                    if (selectedPlayers.length < 5) {
                      setSelectedPlayers([...selectedPlayers, player.name]);
                    }
                  } else {
                    setSelectedPlayers(selectedPlayers.filter(name => name !== player.name));
                  }
                }}
                disabled={!selectedPlayers.includes(player.name) && selectedPlayers.length >= 5}
                style={{ marginRight: '8px' }}
              />
              <span style={{ fontSize: '0.9em' }}>
                {player.name} ({player.position}) - {player.exposure_percentage.toFixed(1)}% exp
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Radar Chart */}
      {radarData.length > 0 && selectedPlayers.length > 0 ? (
        <div style={{ height: '500px' }}>
          <ResponsiveRadar
            data={radarData}
            keys={selectedPlayers}
            indexBy="metric"
            valueFormat=">-.1f"
            margin={{ top: 70, right: 100, bottom: 70, left: 100 }}
            borderColor={{ from: 'color' }}
            gridLevels={5}
            gridShape="circular"
            gridLabelOffset={36}
            enableDots={true}
            dotSize={8}
            dotColor={{ theme: 'background' }}
            dotBorderWidth={2}
            colors={playerColors}
            blendMode="multiply"
            fillOpacity={0.15}
            motionConfig="wobbly"
            legends={[
              {
                anchor: 'top-left',
                direction: 'column',
                translateX: -50,
                translateY: -40,
                itemWidth: 80,
                itemHeight: 20,
                itemTextColor: '#999',
                symbolSize: 12,
                symbolShape: 'circle',
                effects: [
                  {
                    on: 'hover',
                    style: {
                      itemTextColor: '#000'
                    }
                  }
                ]
              }
            ]}
          />
        </div>
      ) : (
        <div style={{ textAlign: 'center', padding: '40px', background: '#f8f9fa', border: '1px solid #dee2e6' }}>
          <p>Select players from the list above to see their comparison</p>
        </div>
      )}

      {/* Metrics Legend */}
      <div style={{ marginTop: '20px', fontSize: '0.85em', color: '#666' }}>
        <h5>Metrics Explanation:</h5>
        <ul style={{ listStyle: 'none', padding: 0 }}>
          <li><strong>Exposure %:</strong> Percentage of lineups containing this player</li>
          <li><strong>Salary:</strong> DraftKings salary (normalized to max $10k)</li>
          <li><strong>Projected Points:</strong> Expected fantasy points (normalized to max 30)</li>
          <li><strong>Projected Own%:</strong> Expected field ownership (normalized to max 50%)</li>
          <li><strong>Value Score:</strong> Points per $1k salary × 10 (normalized to max 100)</li>
        </ul>
      </div>
    </div>
  );
};

export default PlayerRadarChart;
