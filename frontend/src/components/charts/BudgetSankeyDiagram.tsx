import React, { useMemo } from 'react';
import { ResponsiveSankey, SankeyNodeDatum, SankeyLinkDatum } from '@nivo/sankey';
import { DFSPlayer, DFSLineup } from '../../types';

interface BudgetSankeyDiagramProps {
  players: DFSPlayer[];
  lineups: DFSLineup[];
}

const BudgetSankeyDiagram: React.FC<BudgetSankeyDiagramProps> = ({ players, lineups }) => {
  const sankeyData = useMemo(() => {
    if (!players.length || !lineups.length) return null;

    const playerMap = new Map<string, DFSPlayer>();
    players.forEach(player => {
      playerMap.set(player.name, player);
    });

    // Track salary allocation flows
    const positionAllocations = new Map<string, number>();
    const teamAllocations = new Map<string, number>();
    const salaryRangeAllocations = new Map<string, number>();

    // Initialize tracking
    const positions = ['QB', 'RB', 'WR', 'TE', 'DST', 'K'];
    positions.forEach(pos => positionAllocations.set(pos, 0));

    let totalBudgetUsed = 0;

    // Process each lineup
    lineups.forEach(lineup => {
      const lineupPositions = ['QB', 'RB', 'RB2', 'WR', 'WR2', 'WR3', 'TE', 'FLEX', 'DST', 'K'];
      
      lineupPositions.forEach(position => {
        const playerName = lineup[position as keyof DFSLineup] as string;
        if (playerName && playerMap.has(playerName)) {
          const player = playerMap.get(playerName)!;
          const salary = player.salary;
          
          totalBudgetUsed += salary;
          
          // Track by position (normalize FLEX, RB2, WR2, WR3)
          let normalizedPosition = position;
          if (position === 'RB2') normalizedPosition = 'RB';
          if (position === 'WR2' || position === 'WR3') normalizedPosition = 'WR';
          if (position === 'FLEX') {
            // Assign FLEX based on actual player position
            normalizedPosition = player.position;
          }
          
          positionAllocations.set(normalizedPosition, 
            (positionAllocations.get(normalizedPosition) || 0) + salary
          );

          // Track by team
          teamAllocations.set(player.team, 
            (teamAllocations.get(player.team) || 0) + salary
          );

          // Track by salary range
          let salaryRange = '';
          if (salary >= 8000) salaryRange = 'Premium ($8k+)';
          else if (salary >= 6000) salaryRange = 'Mid-tier ($6k-8k)';
          else if (salary >= 4000) salaryRange = 'Value ($4k-6k)';
          else salaryRange = 'Cheap (<$4k)';

          salaryRangeAllocations.set(salaryRange,
            (salaryRangeAllocations.get(salaryRange) || 0) + salary
          );
        }
      });
    });

    // Create nodes and links for Sankey
    const nodes: { id: string }[] = [
      { id: 'Total Budget' },
      ...Array.from(positionAllocations.keys()).map(pos => ({ id: pos })),
      ...Array.from(salaryRangeAllocations.keys()).map(range => ({ id: range })),
      ...Array.from(teamAllocations.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10) // Top 10 teams by allocation
        .map(([team]) => ({ id: team }))
    ];

    const links: { source: string; target: string; value: number }[] = [];

    // Budget to positions
    positionAllocations.forEach((allocation, position) => {
      if (allocation > 0) {
        links.push({
          source: 'Total Budget',
          target: position,
          value: Math.round(allocation / 1000) // Convert to thousands for readability
        });
      }
    });

    // Positions to salary ranges
    const positionToRangeMap = new Map<string, Map<string, number>>();

    lineups.forEach(lineup => {
      const lineupPositions = ['QB', 'RB', 'RB2', 'WR', 'WR2', 'WR3', 'TE', 'FLEX', 'DST', 'K'];
      
      lineupPositions.forEach(position => {
        const playerName = lineup[position as keyof DFSLineup] as string;
        if (playerName && playerMap.has(playerName)) {
          const player = playerMap.get(playerName)!;
          
          let normalizedPosition = position;
          if (position === 'RB2') normalizedPosition = 'RB';
          if (position === 'WR2' || position === 'WR3') normalizedPosition = 'WR';
          if (position === 'FLEX') normalizedPosition = player.position;

          let salaryRange = '';
          if (player.salary >= 8000) salaryRange = 'Premium ($8k+)';
          else if (player.salary >= 6000) salaryRange = 'Mid-tier ($6k-8k)';
          else if (player.salary >= 4000) salaryRange = 'Value ($4k-6k)';
          else salaryRange = 'Cheap (<$4k)';

          if (!positionToRangeMap.has(normalizedPosition)) {
            positionToRangeMap.set(normalizedPosition, new Map());
          }
          
          const rangeMap = positionToRangeMap.get(normalizedPosition)!;
          rangeMap.set(salaryRange, (rangeMap.get(salaryRange) || 0) + player.salary);
        }
      });
    });

    // Add position to salary range links
    positionToRangeMap.forEach((rangeMap, position) => {
      if (!rangeMap) return;
      rangeMap.forEach((allocation, range) => {
        if (allocation > 0) {
          links.push({
            source: position,
            target: range,
            value: Math.round(allocation / 1000)
          });
        }
      });
    });

    return { nodes, links } as { nodes: { id: string }[]; links: { source: string; target: string; value: number }[] };
  }, [players, lineups]);

  if (!sankeyData) {
    return (
      <div className="chart-placeholder">
        <h4>Budget Flow Analysis</h4>
        <p>Upload player and lineup data to see budget allocation flow</p>
      </div>
    );
  }

  return (
    <div>
      <h4>Budget Allocation Flow</h4>
      <p style={{ marginBottom: '20px', fontSize: '0.9em', color: '#666' }}>
        Shows how salary cap budget flows from total budget through positions to salary tiers
      </p>
      <div style={{ height: '600px' }}>
        <ResponsiveSankey
          data={sankeyData}
          margin={{ top: 40, right: 160, bottom: 40, left: 50 }}
          align="justify"
          colors={{ scheme: 'category10' }}
          nodeOpacity={1}
          nodeHoverOthersOpacity={0.35}
          nodeThickness={18}
          nodeSpacing={24}
          nodeBorderWidth={0}
          nodeBorderColor={{
            from: 'color',
            modifiers: [
              [
                'darker',
                0.8
              ]
            ]
          }}
          linkOpacity={0.5}
          linkHoverOpacity={0.8}
          linkHoverOthersOpacity={0.1}
          linkContract={3}
          enableLinkGradient={true}
          labelPosition="outside"
          labelOrientation="vertical"
          labelPadding={16}
          labelTextColor={{
            from: 'color',
            modifiers: [
              [
                'darker',
                1
              ]
            ]
          }}
          legends={[
            {
              anchor: 'bottom-right',
              direction: 'column',
              translateX: 130,
              itemWidth: 100,
              itemHeight: 14,
              itemDirection: 'right-to-left',
              itemsSpacing: 2,
              itemTextColor: '#999',
              symbolSize: 14,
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
          nodeTooltip={({ node }: { node: SankeyNodeDatum<{ id: string }, { source: string; target: string; value: number }> }) => (
            <div
              style={{
                background: 'white',
                padding: '9px 12px',
                border: '1px solid #ccc',
                borderRadius: '3px'
              }}
            >
              <strong>{node.id}</strong>
              <br />
              Total: ${((node.value || 0) * 1000).toLocaleString()}
            </div>
          )}
          linkTooltip={({ link }: { link: SankeyLinkDatum<{ id: string }, { source: string; target: string; value: number }> }) => (
            <div
              style={{
                background: 'white',
                padding: '9px 12px',
                border: '1px solid #ccc',
                borderRadius: '3px'
              }}
            >
              <strong>{String(link.source.id)} → {String(link.target.id)}</strong>
              <br />
              Amount: ${(link.value * 1000).toLocaleString()}
            </div>
          )}
        />
      </div>
      
      <div style={{ marginTop: '20px', fontSize: '0.85em', color: '#666' }}>
        <p>
          <strong>Note:</strong> Values are shown in thousands of dollars. 
          The flow shows how your total salary budget is distributed across positions and salary tiers.
        </p>
      </div>
    </div>
  );
};

export default BudgetSankeyDiagram;
