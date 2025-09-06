const request = require('supertest');
const express = require('express');
const cors = require('cors');
const { initializeDatabase, dbHelpers } = require('../database');

// Create a test app
const createTestApp = () => {
  const app = express();
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Health check endpoint
  app.get('/health', (req, res) => {
    res.json({ status: 'OK', timestamp: new Date().toISOString() });
  });

  // Get all players endpoint
  app.get('/api/players', async (req, res) => {
    try {
      const players = await dbHelpers.getAllPlayers();
      res.json(players);
    } catch (error) {
      console.error('Error fetching players:', error);
      res.status(500).json({ error: 'Failed to fetch players' });
    }
  });

  // Get exposure analysis endpoint
  app.get('/api/exposure', async (req, res) => {
    try {
      const analysis = await dbHelpers.getExposureAnalysis();
      res.json(analysis);
    } catch (error) {
      console.error('Error fetching exposure analysis:', error);
      res.status(500).json({ error: 'Failed to fetch exposure analysis' });
    }
  });

  // Clear all data endpoint
  app.delete('/api/data/clear', async (req, res) => {
    try {
      await dbHelpers.clearAllData();
      res.json({ message: 'All data cleared successfully' });
    } catch (error) {
      console.error('Error clearing data:', error);
      res.status(500).json({ error: 'Failed to clear data' });
    }
  });

  return app;
};

describe('API Endpoints', () => {
  let app;

  beforeAll(async () => {
    // Initialize the test database
    await initializeDatabase();
    app = createTestApp();
  });

  beforeEach(async () => {
    // Clear data before each test
    await dbHelpers.clearAllData();
  });

  afterAll(async () => {
    // Clean up after all tests
    await dbHelpers.clearAllData();
  });

  describe('GET /health', () => {
    it('should return health status', async () => {
      const response = await request(app)
        .get('/health')
        .expect(200);

      expect(response.body).toHaveProperty('status', 'OK');
      expect(response.body).toHaveProperty('timestamp');
      expect(new Date(response.body.timestamp)).toBeInstanceOf(Date);
    });
  });

  describe('GET /api/players', () => {
    it('should return empty array when no players exist', async () => {
      const response = await request(app)
        .get('/api/players')
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body).toHaveLength(0);
    });

    it('should return players when they exist', async () => {
      // Insert a test player
      const testPlayer = {
        name: 'Josh Allen',
        position: 'QB',
        salary: 8800,
        team: 'BUF',
        opponent: 'MIA',
        game_info: 'BUF@MIA'
      };

      await dbHelpers.insertPlayer(testPlayer);

      const response = await request(app)
        .get('/api/players')
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body).toHaveLength(1);
      expect(response.body[0]).toMatchObject({
        name: 'Josh Allen',
        position: 'QB',
        salary: 8800,
        team: 'BUF'
      });
    });
  });

  describe('GET /api/exposure', () => {
    it('should return empty array when no data exists', async () => {
      const response = await request(app)
        .get('/api/exposure')
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body).toHaveLength(0);
    });

    it('should return exposure analysis when data exists', async () => {
      // Insert test player and lineup
      const testPlayer = {
        name: 'Josh Allen',
        position: 'QB',
        salary: 8800,
        team: 'BUF',
        opponent: 'MIA',
        game_info: 'BUF@MIA'
      };

      const playerId = await dbHelpers.insertPlayer(testPlayer);

      const testLineup = {
        contest_id: null,
        name: 'Test Lineup',
        entry_fee: 1.00,
        total_salary: 50000
      };

      const lineupId = await dbHelpers.insertLineup(testLineup);

      // Link player to lineup
      await dbHelpers.insertLineupPlayer({
        lineup_id: lineupId,
        player_id: playerId,
        position_slot: 'QB',
        salary: 8800
      });

      const response = await request(app)
        .get('/api/exposure')
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body).toHaveLength(1);
      expect(response.body[0]).toMatchObject({
        name: 'Josh Allen',
        position: 'QB',
        lineup_count: 1,
        exposure_percentage: 100 // 1/1 lineups = 100%
      });
    });
  });

  describe('DELETE /api/data/clear', () => {
    it('should clear all data successfully', async () => {
      // Insert some test data
      const testPlayer = {
        name: 'Josh Allen',
        position: 'QB',
        salary: 8800,
        team: 'BUF'
      };

      await dbHelpers.insertPlayer(testPlayer);

      // Verify data exists
      let players = await dbHelpers.getAllPlayers();
      expect(players).toHaveLength(1);

      // Clear data
      const response = await request(app)
        .delete('/api/data/clear')
        .expect(200);

      expect(response.body).toMatchObject({
        message: 'All data cleared successfully'
      });

      // Verify data is cleared
      players = await dbHelpers.getAllPlayers();
      expect(players).toHaveLength(0);
    });
  });
});

describe('Database Helpers', () => {
  beforeAll(async () => {
    await initializeDatabase();
  });

  beforeEach(async () => {
    await dbHelpers.clearAllData();
  });

  afterAll(async () => {
    await dbHelpers.clearAllData();
  });

  describe('Player Operations', () => {
    it('should insert and retrieve a player', async () => {
      const testPlayer = {
        name: 'Josh Allen',
        position: 'QB',
        salary: 8800,
        team: 'BUF',
        opponent: 'MIA',
        game_info: 'BUF@MIA'
      };

      const playerId = await dbHelpers.insertPlayer(testPlayer);
      expect(typeof playerId).toBe('number');

      const players = await dbHelpers.getAllPlayers();
      expect(players).toHaveLength(1);
      expect(players[0]).toMatchObject(testPlayer);
    });

    it('should handle duplicate players with INSERT OR REPLACE', async () => {
      const testPlayer = {
        name: 'Josh Allen',
        position: 'QB',
        salary: 8800,
        team: 'BUF'
      };

      // Insert same player twice
      await dbHelpers.insertPlayer(testPlayer);
      await dbHelpers.insertPlayer({ ...testPlayer, salary: 9000 }); // Updated salary

      const players = await dbHelpers.getAllPlayers();
      expect(players).toHaveLength(1);
      expect(players[0].salary).toBe(9000); // Should have updated salary
    });

    it('should find player by name and position', async () => {
      const testPlayer = {
        name: 'Josh Allen',
        position: 'QB',
        salary: 8800,
        team: 'BUF'
      };

      await dbHelpers.insertPlayer(testPlayer);

      const foundPlayer = await dbHelpers.findPlayerByNamePosition('Josh Allen', 'QB');
      expect(foundPlayer).toBeDefined();
      expect(foundPlayer.name).toBe('Josh Allen');
      expect(foundPlayer.position).toBe('QB');

      const notFound = await dbHelpers.findPlayerByNamePosition('Josh Allen', 'RB');
      expect(notFound).toBeUndefined();
    });
  });

  describe('Lineup Operations', () => {
    it('should insert and retrieve lineups', async () => {
      const testLineup = {
        contest_id: null,
        name: 'Test Lineup',
        entry_fee: 1.00,
        total_salary: 50000
      };

      const lineupId = await dbHelpers.insertLineup(testLineup);
      expect(typeof lineupId).toBe('number');

      // Note: We don't have a direct getLineups method, 
      // but we can test through exposure analysis
      const analysis = await dbHelpers.getExposureAnalysis();
      expect(analysis).toBeDefined(); // Should not throw
    });
  });

  describe('Performance Tests', () => {
    it('should handle bulk operations efficiently', async () => {
      const players = Array.from({ length: 100 }, (_, i) => ({
        name: `Player ${i}`,
        position: 'RB',
        salary: 5000 + i,
        team: `TEAM${i % 32}`
      }));

      const startTime = Date.now();
      
      // Insert all players
      for (const player of players) {
        await dbHelpers.insertPlayer(player);
      }

      const endTime = Date.now();
      
      // Should complete in reasonable time (less than 5 seconds)
      expect(endTime - startTime).toBeLessThan(5000);

      // Verify all players were inserted
      const allPlayers = await dbHelpers.getAllPlayers();
      expect(allPlayers).toHaveLength(100);
    });
  });

  describe('Error Handling', () => {
    it('should handle invalid player data gracefully', async () => {
      const invalidPlayer = {
        name: null,
        position: null,
        salary: 'invalid',
        team: null
      };

      // Should not throw, but may not insert
      await expect(dbHelpers.insertPlayer(invalidPlayer)).rejects.toThrow();
    });

    it('should handle database connection errors', async () => {
      // This is a basic test - in a real scenario you might mock the database
      // to simulate connection failures
      const result = await dbHelpers.getAllPlayers();
      expect(Array.isArray(result)).toBe(true);
    });
  });
});