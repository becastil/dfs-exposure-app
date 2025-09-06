import { DFSPlayer, DFSLineup, ExposureAnalysis } from '../types';

export class ExposureCalculator {
  // Cache for memoization
  private static calculationCache = new Map<string, any>();
  private static cacheTimestamps = new Map<string, number>();
  private static readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

  /**
   * Generate cache key from input data
   */
  private static generateCacheKey(players: DFSPlayer[], lineups: DFSLineup[], prefix: string): string {
    const playersHash = players.map(p => `${p.name}_${p.position}_${p.salary}`).join('|');
    const lineupsHash = lineups.map(l => Object.values(l).filter(v => v).join('_')).join('|');
    return `${prefix}_${playersHash.length}_${lineupsHash.length}_${Date.now() % 10000}`;
  }

  /**
   * Check if cached result is still valid
   */
  private static isCacheValid(key: string): boolean {
    const timestamp = this.cacheTimestamps.get(key);
    if (!timestamp) return false;
    return Date.now() - timestamp < this.CACHE_DURATION;
  }

  /**
   * Clear expired cache entries
   */
  private static clearExpiredCache(): void {
    const now = Date.now();
    for (const [key, timestamp] of this.cacheTimestamps) {
      if (now - timestamp > this.CACHE_DURATION) {
        this.calculationCache.delete(key);
        this.cacheTimestamps.delete(key);
      }
    }
  }
  /**
   * Calculate Levenshtein distance for fuzzy string matching
   */
  private static levenshteinDistance(str1: string, str2: string): number {
    const matrix: number[][] = [];
    const len1 = str1.length;
    const len2 = str2.length;

    for (let i = 0; i <= len2; i++) {
      matrix[i] = [i];
    }

    for (let j = 0; j <= len1; j++) {
      matrix[0][j] = j;
    }

    for (let i = 1; i <= len2; i++) {
      for (let j = 1; j <= len1; j++) {
        if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1, // substitution
            matrix[i][j - 1] + 1,     // insertion
            matrix[i - 1][j] + 1      // deletion
          );
        }
      }
    }

    return matrix[len2][len1];
  }

  /**
   * Normalize player name for better matching
   */
  private static normalizePlayerName(name: string): string {
    return name
      .toLowerCase()
      .replace(/[^\w\s]/g, '') // Remove punctuation
      .replace(/\s+/g, ' ')    // Normalize whitespace
      .trim();
  }

  /**
   * Find best matching player using fuzzy matching
   */
  private static findBestPlayerMatch(
    targetName: string, 
    availablePlayers: Map<string, any>,
    threshold: number = 0.8
  ): string | null {
    const normalizedTarget = this.normalizePlayerName(targetName);
    let bestMatch: string | null = null;
    let bestScore = 0;

    for (const [key] of availablePlayers) {
      const playerName = key.split('_')[0]; // Extract name from "name_position" key
      const normalizedPlayer = this.normalizePlayerName(playerName);
      
      // Calculate similarity score
      const distance = this.levenshteinDistance(normalizedTarget, normalizedPlayer);
      const maxLen = Math.max(normalizedTarget.length, normalizedPlayer.length);
      const similarity = maxLen === 0 ? 1 : (maxLen - distance) / maxLen;
      
      if (similarity > bestScore && similarity >= threshold) {
        bestScore = similarity;
        bestMatch = key;
      }
    }

    return bestMatch;
  }

  /**
   * Calculate player exposure rates across all lineups
   */
  static calculateExposure(players: DFSPlayer[], lineups: DFSLineup[]): ExposureAnalysis[] {
    if (!players.length || !lineups.length) return [];

    // Clear expired cache entries periodically
    this.clearExpiredCache();

    // Generate cache key
    const cacheKey = this.generateCacheKey(players, lineups, 'exposure');
    
    // Check cache first
    if (this.calculationCache.has(cacheKey) && this.isCacheValid(cacheKey)) {
      return this.calculationCache.get(cacheKey);
    }

    const exposureMap = new Map<string, {
      player: DFSPlayer;
      lineupCount: number;
    }>();

    // Initialize exposure tracking
    players.forEach(player => {
      const key = `${player.name}_${player.position}`;
      exposureMap.set(key, {
        player,
        lineupCount: 0
      });
    });

    // Count appearances in lineups
    lineups.forEach(lineup => {
      const positions = ['QB', 'RB', 'RB2', 'WR', 'WR2', 'WR3', 'TE', 'FLEX', 'DST', 'K'];
      
      positions.forEach(position => {
        const playerName = lineup[position as keyof DFSLineup] as string;
        if (playerName && playerName.trim()) {
          // Use fuzzy matching to find the best player match
          const bestMatch = this.findBestPlayerMatch(playerName.trim(), exposureMap, 0.7);
          
          if (bestMatch) {
            const entry = exposureMap.get(bestMatch);
            if (entry) {
              entry.lineupCount++;
            }
          } else {
            // If no fuzzy match found, try exact substring match as fallback
            const exactMatches = Array.from(exposureMap.keys()).filter(key => 
              key.toLowerCase().includes(playerName.trim().toLowerCase()) ||
              playerName.trim().toLowerCase().includes(key.split('_')[0].toLowerCase())
            );
            
            if (exactMatches.length === 1) {
              const entry = exposureMap.get(exactMatches[0]);
              if (entry) {
                entry.lineupCount++;
              }
            }
          }
        }
      });
    });

    // Calculate exposure percentages
    const results: ExposureAnalysis[] = Array.from(exposureMap.values()).map(entry => ({
      player_id: entry.player.id || 0,
      name: entry.player.name,
      position: entry.player.position,
      salary: entry.player.salary,
      team: entry.player.team,
      lineup_count: entry.lineupCount,
      exposure_percentage: lineups.length > 0 ? (entry.lineupCount / lineups.length) * 100 : 0,
      avg_projection: entry.player.projected_points,
      avg_projected_ownership: entry.player.ownership_percentage
    }));

    const sortedResults = results.sort((a, b) => b.exposure_percentage - a.exposure_percentage);
    
    // Cache the results
    this.calculationCache.set(cacheKey, sortedResults);
    this.cacheTimestamps.set(cacheKey, Date.now());
    
    return sortedResults;
  }

  /**
   * Calculate position-based exposure statistics
   */
  static getPositionExposureStats(exposureData: ExposureAnalysis[]) {
    const positionStats = new Map();

    exposureData.forEach(player => {
      if (!positionStats.has(player.position)) {
        positionStats.set(player.position, {
          position: player.position,
          playerCount: 0,
          totalExposure: 0,
          maxExposure: 0,
          minExposure: 100,
          players: []
        });
      }

      const stats = positionStats.get(player.position);
      stats.playerCount++;
      stats.totalExposure += player.exposure_percentage;
      stats.maxExposure = Math.max(stats.maxExposure, player.exposure_percentage);
      stats.minExposure = Math.min(stats.minExposure, player.exposure_percentage);
      stats.players.push(player);
    });

    // Calculate averages
    Array.from(positionStats.values()).forEach((stats: any) => {
      stats.avgExposure = stats.totalExposure / stats.playerCount;
    });

    return Array.from(positionStats.values());
  }

  /**
   * Identify correlation patterns between players
   */
  static findPlayerCorrelations(lineups: DFSLineup[], threshold = 0.3) {
    const correlations: Array<{
      player1: string;
      player2: string;
      correlation: number;
      coAppearances: number;
    }> = [];

    const playerPairs = new Map<string, number>();
    const playerCounts = new Map<string, number>();

    // Count individual appearances
    lineups.forEach(lineup => {
      const players = Object.values(lineup).filter(p => typeof p === 'string' && p.trim());
      players.forEach(player => {
        playerCounts.set(player, (playerCounts.get(player) || 0) + 1);
      });

      // Count co-appearances
      for (let i = 0; i < players.length - 1; i++) {
        for (let j = i + 1; j < players.length; j++) {
          const pair = [players[i], players[j]].sort().join('|');
          playerPairs.set(pair, (playerPairs.get(pair) || 0) + 1);
        }
      }
    });

    // Calculate correlations
    playerPairs.forEach((coCount, pair) => {
      const [player1, player2] = pair.split('|');
      const count1 = playerCounts.get(player1) || 0;
      const count2 = playerCounts.get(player2) || 0;
      
      if (count1 > 0 && count2 > 0) {
        const correlation = coCount / Math.min(count1, count2);
        
        if (correlation >= threshold) {
          correlations.push({
            player1,
            player2,
            correlation: Math.round(correlation * 100) / 100,
            coAppearances: coCount
          });
        }
      }
    });

    return correlations.sort((a, b) => b.correlation - a.correlation);
  }

  /**
   * Calculate lineup diversity metrics
   */
  static calculateLineupDiversity(lineups: DFSLineup[]) {
    if (!lineups.length) return null;

    // Check cache for diversity calculations
    const cacheKey = this.generateCacheKey([], lineups, 'diversity');
    if (this.calculationCache.has(cacheKey) && this.isCacheValid(cacheKey)) {
      return this.calculationCache.get(cacheKey);
    }

    const uniquePlayerSets = new Set();
    let totalUniquePlayers = 0;
    const playerFrequency = new Map<string, number>();

    lineups.forEach(lineup => {
      const players = Object.values(lineup)
        .filter(p => typeof p === 'string' && p.trim())
        .sort();
      
      uniquePlayerSets.add(players.join('|'));
      
      players.forEach(player => {
        playerFrequency.set(player, (playerFrequency.get(player) || 0) + 1);
      });
    });

    totalUniquePlayers = playerFrequency.size;
    const avgPlayersPerLineup = totalUniquePlayers / lineups.length;

    // Calculate Gini coefficient for diversity
    const frequencies = Array.from(playerFrequency.values()).sort((a, b) => a - b);
    const n = frequencies.length;
    const mean = frequencies.reduce((a, b) => a + b, 0) / n;
    
    let giniSum = 0;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        giniSum += Math.abs(frequencies[i] - frequencies[j]);
      }
    }
    const giniCoefficient = giniSum / (2 * n * n * mean);

    const diversityResult = {
      totalLineups: lineups.length,
      uniqueLineups: uniquePlayerSets.size,
      uniqueLineupPercentage: (uniquePlayerSets.size / lineups.length) * 100,
      totalUniquePlayers,
      avgPlayersPerLineup: Math.round(avgPlayersPerLineup * 10) / 10,
      diversityScore: Math.round((1 - giniCoefficient) * 100), // Higher = more diverse
      mostUsedPlayer: {
        name: Array.from(playerFrequency.entries()).reduce((a, b) => a[1] > b[1] ? a : b)[0],
        frequency: Math.max(...frequencies)
      },
      leastUsedPlayer: {
        name: Array.from(playerFrequency.entries()).reduce((a, b) => a[1] < b[1] ? a : b)[0],
        frequency: Math.min(...frequencies)
      }
    };

    // Cache the results
    this.calculationCache.set(cacheKey, diversityResult);
    this.cacheTimestamps.set(cacheKey, Date.now());
    
    return diversityResult;
  }

  /**
   * Calculate optimal exposure targets based on ownership projections
   */
  static calculateOptimalExposure(players: DFSPlayer[], targetOwnership = 10) {
    return players.map(player => {
      const projectedOwnership = player.ownership_percentage || targetOwnership;
      const currentExposure = player.exposure_percentage || 0;
      
      // Simple optimization: target slightly under projected ownership for leverage
      const optimalExposure = Math.max(0, projectedOwnership * 0.8);
      
      return {
        ...player,
        projectedOwnership,
        currentExposure,
        optimalExposure: Math.round(optimalExposure * 10) / 10,
        exposureDelta: Math.round((currentExposure - optimalExposure) * 10) / 10,
        recommendation: currentExposure > optimalExposure * 1.2 ? 'REDUCE' :
                      currentExposure < optimalExposure * 0.8 ? 'INCREASE' : 'MAINTAIN'
      };
    });
  }
}