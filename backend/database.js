const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Database file path
const dbPath = path.join(__dirname, '../database/dfs_exposure.db');

// Create database connection
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
  } else {
    console.log('Connected to SQLite database');
  }
});

// Initialize database tables
const initializeDatabase = () => {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      // Players table
      db.run(`
        CREATE TABLE IF NOT EXISTS players (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          position TEXT NOT NULL,
          salary INTEGER,
          team TEXT,
          opponent TEXT,
          game_info TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          UNIQUE(name, position, salary)
        )
      `);

      // Contests table
      db.run(`
        CREATE TABLE IF NOT EXISTS contests (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          date TEXT,
          entry_fee DECIMAL(10,2),
          max_entries INTEGER,
          slate_type TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Lineups table
      db.run(`
        CREATE TABLE IF NOT EXISTS lineups (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          contest_id INTEGER,
          name TEXT,
          entry_fee DECIMAL(10,2),
          total_salary INTEGER,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (contest_id) REFERENCES contests (id)
        )
      `);

      // Lineup players junction table
      db.run(`
        CREATE TABLE IF NOT EXISTS lineup_players (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          lineup_id INTEGER NOT NULL,
          player_id INTEGER NOT NULL,
          position_slot TEXT NOT NULL,
          salary INTEGER,
          FOREIGN KEY (lineup_id) REFERENCES lineups (id),
          FOREIGN KEY (player_id) REFERENCES players (id),
          UNIQUE(lineup_id, position_slot)
        )
      `);

      // Projections table
      db.run(`
        CREATE TABLE IF NOT EXISTS projections (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          player_id INTEGER NOT NULL,
          projected_points DECIMAL(6,2),
          ownership_percentage DECIMAL(5,2),
          source TEXT,
          slate_date TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (player_id) REFERENCES players (id)
        )
      `);

      // Ownership data table
      db.run(`
        CREATE TABLE IF NOT EXISTS ownership_data (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          player_id INTEGER NOT NULL,
          contest_id INTEGER,
          actual_ownership DECIMAL(5,2),
          field_size INTEGER,
          slate_date TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (player_id) REFERENCES players (id),
          FOREIGN KEY (contest_id) REFERENCES contests (id)
        )
      `);

      // Exposure analysis view
      db.run(`
        CREATE VIEW IF NOT EXISTS player_exposure AS
        SELECT 
          p.id,
          p.name,
          p.position,
          p.salary,
          p.team,
          COUNT(lp.lineup_id) as lineup_count,
          ROUND(COUNT(lp.lineup_id) * 100.0 / NULLIF((SELECT COUNT(*) FROM lineups), 0), 2) as exposure_percentage,
          AVG(proj.projected_points) as avg_projection,
          AVG(proj.ownership_percentage) as avg_projected_ownership,
          AVG(own.actual_ownership) as avg_actual_ownership
        FROM players p
        LEFT JOIN lineup_players lp ON p.id = lp.player_id
        LEFT JOIN projections proj ON p.id = proj.player_id
        LEFT JOIN ownership_data own ON p.id = own.player_id
        GROUP BY p.id, p.name, p.position, p.salary, p.team
      `);

      // Create indexes for better query performance
      db.run(`CREATE INDEX IF NOT EXISTS idx_players_name ON players (name)`);
      db.run(`CREATE INDEX IF NOT EXISTS idx_players_position ON players (position)`);
      db.run(`CREATE INDEX IF NOT EXISTS idx_players_salary ON players (salary)`);
      db.run(`CREATE INDEX IF NOT EXISTS idx_players_team ON players (team)`);
      db.run(`CREATE INDEX IF NOT EXISTS idx_lineup_players_lineup_id ON lineup_players (lineup_id)`);
      db.run(`CREATE INDEX IF NOT EXISTS idx_lineup_players_player_id ON lineup_players (player_id)`);
      db.run(`CREATE INDEX IF NOT EXISTS idx_projections_player_id ON projections (player_id)`);
      db.run(`CREATE INDEX IF NOT EXISTS idx_ownership_data_player_id ON ownership_data (player_id)`);
      db.run(`CREATE INDEX IF NOT EXISTS idx_lineups_contest_id ON lineups (contest_id)`);
      
      // Composite indexes for common queries
      db.run(`CREATE INDEX IF NOT EXISTS idx_players_name_position ON players (name, position)`);
      db.run(`CREATE INDEX IF NOT EXISTS idx_lineup_players_composite ON lineup_players (lineup_id, player_id)`);

      console.log('Database tables and indexes created successfully');
      resolve();
    });
  });
};

// Helper functions for database operations
const dbHelpers = {
  // Run multiple operations in a transaction
  runTransaction: (operations) => {
    return new Promise((resolve, reject) => {
      db.serialize(() => {
        db.run('BEGIN TRANSACTION', (err) => {
          if (err) {
            reject(err);
            return;
          }

          const results = [];
          let completed = 0;
          let hasError = false;

          if (operations.length === 0) {
            db.run('COMMIT', (commitErr) => {
              if (commitErr) reject(commitErr);
              else resolve([]);
            });
            return;
          }

          operations.forEach((operation, index) => {
            if (hasError) return;

            operation()
              .then((result) => {
                results[index] = result;
                completed++;

                if (completed === operations.length) {
                  db.run('COMMIT', (commitErr) => {
                    if (commitErr) reject(commitErr);
                    else resolve(results);
                  });
                }
              })
              .catch((error) => {
                if (!hasError) {
                  hasError = true;
                  db.run('ROLLBACK', () => {
                    reject(error);
                  });
                }
              });
          });
        });
      });
    });
  },
  // Insert player
  insertPlayer: (player) => {
    return new Promise((resolve, reject) => {
      const sql = `INSERT OR REPLACE INTO players (name, position, salary, team, opponent, game_info) 
                   VALUES (?, ?, ?, ?, ?, ?)`;
      db.run(sql, [player.name, player.position, player.salary, player.team, player.opponent, player.game_info], 
        function(err) {
          if (err) reject(err);
          else resolve(this.lastID);
        });
    });
  },

  // Bulk insert players with transaction
  bulkInsertPlayers: (players) => {
    return new Promise((resolve, reject) => {
      if (!players.length) {
        resolve([]);
        return;
      }

      const operations = players.map(player => 
        () => dbHelpers.insertPlayer(player)
      );

      dbHelpers.runTransaction(operations)
        .then(resolve)
        .catch(reject);
    });
  },

  // Insert lineup
  insertLineup: (lineup) => {
    return new Promise((resolve, reject) => {
      const sql = `INSERT INTO lineups (contest_id, name, entry_fee, total_salary) 
                   VALUES (?, ?, ?, ?)`;
      db.run(sql, [lineup.contest_id, lineup.name, lineup.entry_fee, lineup.total_salary], 
        function(err) {
          if (err) reject(err);
          else resolve(this.lastID);
        });
    });
  },

  // Insert lineup player
  insertLineupPlayer: (lineupPlayer) => {
    return new Promise((resolve, reject) => {
      const sql = `INSERT OR REPLACE INTO lineup_players (lineup_id, player_id, position_slot, salary) 
                   VALUES (?, ?, ?, ?)`;
      db.run(sql, [lineupPlayer.lineup_id, lineupPlayer.player_id, lineupPlayer.position_slot, lineupPlayer.salary], 
        function(err) {
          if (err) reject(err);
          else resolve(this.lastID);
        });
    });
  },

  // Get all players
  getAllPlayers: () => {
    return new Promise((resolve, reject) => {
      db.all('SELECT * FROM players ORDER BY position, salary DESC', [], (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  },

  // Get exposure analysis
  getExposureAnalysis: () => {
    return new Promise((resolve, reject) => {
      db.all('SELECT * FROM player_exposure ORDER BY exposure_percentage DESC', [], (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  },

  // Find player by name and position
  findPlayerByNamePosition: (name, position) => {
    return new Promise((resolve, reject) => {
      db.get('SELECT * FROM players WHERE name = ? AND position = ?', [name, position], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  },

  // Clear all data (for testing)
  clearAllData: () => {
    return new Promise((resolve, reject) => {
      db.serialize(() => {
        db.run('BEGIN TRANSACTION', (beginErr) => {
          if (beginErr) {
            reject(beginErr);
            return;
          }

          const tables = ['lineup_players', 'lineups', 'ownership_data', 'projections', 'players', 'contests'];
          let completed = 0;
          let hasError = false;

          tables.forEach(table => {
            if (hasError) return;
            
            db.run(`DELETE FROM ${table}`, (err) => {
              if (err && !hasError) {
                hasError = true;
                db.run('ROLLBACK', () => reject(err));
                return;
              }
              
              completed++;
              if (completed === tables.length) {
                db.run('COMMIT', (commitErr) => {
                  if (commitErr) reject(commitErr);
                  else resolve();
                });
              }
            });
          });
        });
      });
    });
  },

  // Get database statistics
  getStats: () => {
    return new Promise((resolve, reject) => {
      const queries = [
        'SELECT COUNT(*) as players FROM players',
        'SELECT COUNT(*) as lineups FROM lineups',
        'SELECT COUNT(*) as lineup_players FROM lineup_players',
        'SELECT COUNT(*) as projections FROM projections',
        'SELECT COUNT(*) as ownership_data FROM ownership_data'
      ];

      const results = {};
      let completed = 0;

      queries.forEach((query, index) => {
        const tableName = query.match(/as (\w+)/)[1];
        db.get(query, [], (err, row) => {
          if (err) {
            reject(err);
            return;
          }
          results[tableName] = row[tableName];
          completed++;
          
          if (completed === queries.length) {
            resolve(results);
          }
        });
      });
    });
  }
};

module.exports = { db, initializeDatabase, dbHelpers };