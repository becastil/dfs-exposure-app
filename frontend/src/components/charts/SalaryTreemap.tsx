import React, { useMemo } from 'react';
import { ResponsiveTreeMap } from '@nivo/treemap';

interface SalaryTreemapProps {
  players: any[];
  lineups: any[];
}

const SalaryTreemap: React.FC<SalaryTreemapProps> = ({ players, lineups }) => {
  const treemapData = useMemo(() => {
    if (!players.length || !lineups.length) return null;

    // Calculate exposure for each player
    const playerStats = new Map();
    
    players.forEach(player => {
      const playerName = player.Name || player.name || player.Player;
      const salary = parseInt(player.Salary || player.salary || '0');
      const position = player.Position || player.position || player.Pos || 'UNKNOWN';
      
      if (playerName) {
        playerStats.set(playerName, {
          name: playerName,
          salary,
          position,
          exposure: 0
        });
      }
    });

    // Count exposures
    lineups.forEach(lineup => {
      Object.values(lineup).forEach(playerName => {
        if (typeof playerName === 'string' && playerStats.has(playerName)) {
          const stats = playerStats.get(playerName);
          stats.exposure += 1;
          playerStats.set(playerName, stats);
        }
      });
    });

    // Group by position and calculate weighted salary (salary * exposure)
    const positionGroups = new Map();
    
    playerStats.forEach(stats => {
      const { position, salary, exposure } = stats;
      const weightedSalary = salary * exposure;
      
      if (!positionGroups.has(position)) {
        positionGroups.set(position, {
          id: position,
          label: position,
          children: []
        });
      }
      
      if (exposure > 0) { // Only include players that appear in lineups
        positionGroups.get(position).children.push({
          id: stats.name,
          label: stats.name,
          value: weightedSalary,
          exposure: Math.round((exposure / lineups.length) * 100),
          salary: salary
        });
      }
    });

    // Sort children by value and limit to top players per position
    positionGroups.forEach(group => {
      const children: any[] = Array.isArray(group.children) ? group.children : [];
      group.children = children
        .sort((a: any, b: any) => b.value - a.value)
        .slice(0, 8); // Top 8 players per position
      
      // Calculate total value for the position
      group.value = group.children.reduce((sum: number, child: any) => sum + (child?.value || 0), 0);
    });

    const data = {
      id: 'Salary Allocation',
      label: 'Salary Allocation',
      children: Array.from(positionGroups.values()).filter(group => group.children.length > 0)
    };

    return data;
  }, [players, lineups]);

  if (!treemapData) {
    return (
      <div className="chart-placeholder">
        <h4>Salary Cap Treemap</h4>
        <p>Upload player and lineup data to see salary allocation</p>
      </div>
    );
  }

  return (
    <div>
      <h4>Salary Cap Allocation</h4>
      <p style={{ marginBottom: '20px', fontSize: '0.9em', color: '#666' }}>
        Size = Salary × Exposure, Color = Position
      </p>
      <div style={{ height: '400px' }}>
        <ResponsiveTreeMap
          data={treemapData}
          identity="id"
          value="value"
          valueFormat=".02s"
          margin={{ top: 10, right: 10, bottom: 10, left: 10 }}
          labelSkipSize={12}
          labelTextColor={{
            from: 'color',
            modifiers: [
              [
                'darker',
                1.2
              ]
            ]
          }}
          parentLabelPosition="left"
          parentLabelTextColor={{
            from: 'color',
            modifiers: [
              [
                'darker',
                2
              ]
            ]
          }}
          borderColor={{
            from: 'color',
            modifiers: [
              [
                'darker',
                0.1
              ]
            ]
          }}
          colors={{ scheme: 'nivo' }}
          tooltip={({ node }) => {
            const data: any = node.data as any;
            return (
            <div
              style={{
                background: 'white',
                padding: '9px 12px',
                border: '1px solid #ccc',
                borderRadius: '3px'
              }}
            >
              <div><strong>{data.label}</strong></div>
              {data.salary && <div>Salary: ${data.salary.toLocaleString()}</div>}
              {data.exposure && <div>Exposure: {data.exposure}%</div>}
              <div>Weighted Value: ${node.value?.toLocaleString()}</div>
            </div>
            );
          }}
        />
      </div>
    </div>
  );
};

export default SalaryTreemap;
