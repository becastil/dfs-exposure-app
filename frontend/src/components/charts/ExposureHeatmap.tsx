import React, { useMemo } from 'react';
import { ResponsiveHeatMap } from '@nivo/heatmap';
import { DFSPlayer, DFSLineup } from '../../types';

interface ExposureHeatmapProps {
  players: DFSPlayer[];
  lineups: DFSLineup[];
}

const ExposureHeatmap: React.FC<ExposureHeatmapProps> = ({ players, lineups }) => {
  const heatmapData = useMemo(() => {
    if (!players.length || !lineups.length) return [];

    // Calculate exposure for each player across lineups
    const exposureMap = new Map();
    
    // Initialize exposure counts
    players.forEach(player => {
      const playerName = player.name;
      if (playerName) {
        exposureMap.set(playerName, 0);
      }
    });

    // Count appearances in lineups
    lineups.forEach(lineup => {
      Object.values(lineup).forEach(playerName => {
        if (typeof playerName === 'string' && exposureMap.has(playerName)) {
          exposureMap.set(playerName, exposureMap.get(playerName) + 1);
        }
      });
    });

    // Convert to heatmap format (group by position)
    const positionGroups = new Map<string, Array<{player: string, exposure: number}>>();
    players.forEach(player => {
      const playerName = player.name;
      const position = player.position || 'UNKNOWN';
      
      if (!positionGroups.has(position)) {
        positionGroups.set(position, []);
      }
      
      const exposure = exposureMap.get(playerName) || 0;
      const exposureRate = lineups.length > 0 ? (exposure / lineups.length) * 100 : 0;
      
      positionGroups.get(position).push({
        player: playerName,
        exposure: Math.round(exposureRate)
      });
    });

    // Format for Nivo heatmap
    const data = Array.from(positionGroups.entries()).map(([position, playerData]) => {
      const item: Record<string, string | number> = { id: position };
      playerData.slice(0, 10).forEach((player, index: number) => {
        item[`Player${index + 1}`] = player.exposure;
      });
      return item;
    });

    return data;
  }, [players, lineups]);

  if (!heatmapData.length) {
    return (
      <div className="chart-placeholder">
        <h4>Player Exposure Heatmap</h4>
        <p>Upload player and lineup data to see exposure analysis</p>
      </div>
    );
  }

  return (
    <div>
      <h4>Player Exposure Heatmap</h4>
      <p style={{ marginBottom: '20px', fontSize: '0.9em', color: '#666' }}>
        Exposure percentage by position group
      </p>
      <div style={{ height: '400px' }}>
        <ResponsiveHeatMap
          data={heatmapData}
          margin={{ top: 60, right: 90, bottom: 60, left: 90 }}
          valueFormat=">-.0f"
          axisTop={{
            tickSize: 5,
            tickPadding: 5,
            tickRotation: -90,
            legend: '',
            legendOffset: 46
          }}
          axisRight={{
            tickSize: 5,
            tickPadding: 5,
            tickRotation: 0,
            legend: 'Position',
            legendPosition: 'middle',
            legendOffset: 70
          }}
          axisBottom={{
            tickSize: 5,
            tickPadding: 5,
            tickRotation: -90,
            legend: 'Players',
            legendPosition: 'middle',
            legendOffset: 46
          }}
          axisLeft={{
            tickSize: 5,
            tickPadding: 5,
            tickRotation: 0,
            legend: 'Position',
            legendPosition: 'middle',
            legendOffset: -72
          }}
          colors={{
            type: 'diverging',
            scheme: 'red_yellow_green',
            divergeAt: 0.5,
            minValue: 0,
            maxValue: 100
          }}
          emptyColor="#555555"
          legends={[
            {
              anchor: 'bottom',
              translateX: 0,
              translateY: 30,
              length: 400,
              thickness: 8,
              direction: 'row',
              tickPosition: 'after',
              tickSize: 3,
              tickSpacing: 4,
              tickOverlap: false,
              tickFormat: '>-.0f',
              title: 'Exposure %',
              titleAlign: 'start',
              titleOffset: 4
            }
          ]}
        />
      </div>
    </div>
  );
};

export default ExposureHeatmap;
