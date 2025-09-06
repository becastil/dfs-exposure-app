import { ExposureCalculator } from '../exposureCalculations';
import { DFSPlayer, DFSLineup } from '../../types';

// Mock data for testing
const mockPlayers: DFSPlayer[] = [
  {
    id: 1,
    name: 'Josh Allen',
    position: 'QB',
    salary: 8800,
    team: 'BUF'
  },
  {
    id: 2,
    name: 'Derrick Henry',
    position: 'RB',
    salary: 7800,
    team: 'TEN'
  },
  {
    id: 3,
    name: 'Tyreek Hill',
    position: 'WR',
    salary: 8600,
    team: 'MIA'
  }
];

const mockLineups: DFSLineup[] = [
  {
    id: 1,
    QB: 'Josh Allen',
    RB: 'Derrick Henry',
    WR: 'Tyreek Hill',
    TE: 'Travis Kelce',
    FLEX: 'Saquon Barkley',
    DST: 'Bills',
    K: 'Justin Tucker'
  },
  {
    id: 2,
    QB: 'Josh Allen',
    RB: 'Miles Sanders',
    WR: 'Tyreek Hill',
    TE: 'Mark Andrews',
    FLEX: 'Jonathan Taylor',
    DST: 'Cowboys',
    K: 'Harrison Butker'
  }
];

describe('ExposureCalculator', () => {
  describe('calculateExposure', () => {
    it('should return empty array for empty inputs', () => {
      expect(ExposureCalculator.calculateExposure([], [])).toEqual([]);
      expect(ExposureCalculator.calculateExposure(mockPlayers, [])).toEqual([]);
      expect(ExposureCalculator.calculateExposure([], mockLineups)).toEqual([]);
    });

    it('should calculate exposure percentages correctly', () => {
      const results = ExposureCalculator.calculateExposure(mockPlayers, mockLineups);
      
      expect(results).toHaveLength(mockPlayers.length);
      
      // Josh Allen appears in 2/2 lineups = 100%
      const joshAllen = results.find(p => p.name === 'Josh Allen');
      expect(joshAllen).toBeDefined();
      expect(joshAllen?.exposure_percentage).toBe(100);
      expect(joshAllen?.lineup_count).toBe(2);

      // Tyreek Hill appears in 2/2 lineups = 100%
      const tyreekHill = results.find(p => p.name === 'Tyreek Hill');
      expect(tyreekHill).toBeDefined();
      expect(tyreekHill?.exposure_percentage).toBe(100);

      // Derrick Henry appears in 1/2 lineups = 50%
      const derrickHenry = results.find(p => p.name === 'Derrick Henry');
      expect(derrickHenry).toBeDefined();
      expect(derrickHenry?.exposure_percentage).toBe(50);
      expect(derrickHenry?.lineup_count).toBe(1);
    });

    it('should sort results by exposure percentage descending', () => {
      const results = ExposureCalculator.calculateExposure(mockPlayers, mockLineups);
      
      // Should be sorted by exposure percentage descending
      for (let i = 0; i < results.length - 1; i++) {
        expect(results[i].exposure_percentage).toBeGreaterThanOrEqual(
          results[i + 1].exposure_percentage
        );
      }
    });

    it('should handle player name variations with fuzzy matching', () => {
      const playersWithVariations: DFSPlayer[] = [
        {
          id: 1,
          name: 'Josh Allen',
          position: 'QB',
          salary: 8800,
          team: 'BUF'
        }
      ];

      const lineupsWithVariations: DFSLineup[] = [
        {
          id: 1,
          QB: 'Josh Allen', // Exact match
        },
        {
          id: 2,
          QB: 'Josh Allen ', // Extra space
        },
        {
          id: 3,
          QB: 'josh allen', // Different case
        }
      ];

      const results = ExposureCalculator.calculateExposure(playersWithVariations, lineupsWithVariations);
      
      const joshAllen = results.find(p => p.name === 'Josh Allen');
      expect(joshAllen).toBeDefined();
      // Should match all 3 variations
      expect(joshAllen?.lineup_count).toBe(3);
      expect(joshAllen?.exposure_percentage).toBe(100);
    });
  });

  describe('calculateLineupDiversity', () => {
    it('should return null for empty lineups', () => {
      expect(ExposureCalculator.calculateLineupDiversity([])).toBeNull();
    });

    it('should calculate diversity metrics correctly', () => {
      const result = ExposureCalculator.calculateLineupDiversity(mockLineups);
      
      expect(result).toBeDefined();
      expect(result?.totalLineups).toBe(2);
      expect(result?.uniqueLineups).toBe(2); // Both lineups are unique
      expect(result?.uniqueLineupPercentage).toBe(100);
      expect(result?.totalUniquePlayers).toBeGreaterThan(0);
      expect(result?.diversityScore).toBeGreaterThanOrEqual(0);
      expect(result?.diversityScore).toBeLessThanOrEqual(100);
    });

    it('should handle identical lineups', () => {
      const identicalLineups: DFSLineup[] = [
        {
          id: 1,
          QB: 'Josh Allen',
          RB: 'Derrick Henry'
        },
        {
          id: 2,
          QB: 'Josh Allen',
          RB: 'Derrick Henry'
        }
      ];

      const result = ExposureCalculator.calculateLineupDiversity(identicalLineups);
      
      expect(result).toBeDefined();
      expect(result?.totalLineups).toBe(2);
      expect(result?.uniqueLineups).toBe(1); // Only 1 unique lineup
      expect(result?.uniqueLineupPercentage).toBe(50);
    });
  });

  describe('findPlayerCorrelations', () => {
    it('should return empty array for empty lineups', () => {
      expect(ExposureCalculator.findPlayerCorrelations([])).toEqual([]);
    });

    it('should find correlations between frequently paired players', () => {
      const lineups: DFSLineup[] = [
        { QB: 'Josh Allen', WR: 'Stefon Diggs' },
        { QB: 'Josh Allen', WR: 'Stefon Diggs' },
        { QB: 'Josh Allen', WR: 'Stefon Diggs' },
        { QB: 'Lamar Jackson', WR: 'Mark Andrews' }
      ];

      const correlations = ExposureCalculator.findPlayerCorrelations(lineups, 0.5);
      
      expect(correlations.length).toBeGreaterThan(0);
      
      // Josh Allen and Stefon Diggs should have high correlation
      const allenDiggsCorr = correlations.find(c => 
        (c.player1 === 'Josh Allen' && c.player2 === 'Stefon Diggs') ||
        (c.player1 === 'Stefon Diggs' && c.player2 === 'Josh Allen')
      );
      
      expect(allenDiggsCorr).toBeDefined();
      expect(allenDiggsCorr?.correlation).toBeGreaterThan(0.5);
    });
  });

  describe('calculateOptimalExposure', () => {
    it('should return optimal exposure recommendations', () => {
      const playersWithOwnership: DFSPlayer[] = [
        {
          id: 1,
          name: 'Josh Allen',
          position: 'QB',
          salary: 8800,
          team: 'BUF',
          ownership_percentage: 20,
          exposure_percentage: 30
        }
      ];

      const results = ExposureCalculator.calculateOptimalExposure(playersWithOwnership);
      
      expect(results).toHaveLength(1);
      expect(results[0]).toHaveProperty('optimalExposure');
      expect(results[0]).toHaveProperty('recommendation');
      expect(['REDUCE', 'INCREASE', 'MAINTAIN']).toContain(results[0].recommendation);
    });

    it('should recommend REDUCE for overexposed players', () => {
      const overexposedPlayer: DFSPlayer[] = [
        {
          id: 1,
          name: 'Josh Allen',
          position: 'QB',
          salary: 8800,
          team: 'BUF',
          ownership_percentage: 10,
          exposure_percentage: 50 // Much higher than ownership
        }
      ];

      const results = ExposureCalculator.calculateOptimalExposure(overexposedPlayer);
      expect(results[0].recommendation).toBe('REDUCE');
    });
  });

  describe('Performance and Edge Cases', () => {
    it('should handle large datasets efficiently', () => {
      const largePlayers: DFSPlayer[] = Array.from({ length: 1000 }, (_, i) => ({
        id: i,
        name: `Player ${i}`,
        position: 'RB',
        salary: 5000 + i,
        team: `TEAM${i % 32}`
      }));

      const largeLineups: DFSLineup[] = Array.from({ length: 100 }, (_, i) => ({
        id: i,
        QB: `Player ${i % 10}`,
        RB: `Player ${(i + 1) % 10}`,
        WR: `Player ${(i + 2) % 10}`
      }));

      const startTime = Date.now();
      const results = ExposureCalculator.calculateExposure(largePlayers, largeLineups);
      const endTime = Date.now();

      expect(results).toBeDefined();
      expect(results.length).toBe(largePlayers.length);
      expect(endTime - startTime).toBeLessThan(5000); // Should complete in under 5 seconds
    });

    it('should handle empty player names gracefully', () => {
      const playersWithEmptyNames: DFSPlayer[] = [
        { id: 1, name: '', position: 'QB', salary: 8000, team: 'BUF' },
        { id: 2, name: 'Valid Player', position: 'RB', salary: 7000, team: 'TEN' }
      ];

      const lineups: DFSLineup[] = [
        { QB: '', RB: 'Valid Player' },
        { QB: 'Valid Player', RB: '' }
      ];

      expect(() => {
        ExposureCalculator.calculateExposure(playersWithEmptyNames, lineups);
      }).not.toThrow();
    });
  });
});