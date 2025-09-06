// Load environment variables
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { body, validationResult } = require('express-validator');
const multer = require('multer');
const csv = require('csv-parser');
const path = require('path');
const fs = require('fs');
const { initializeDatabase, dbHelpers } = require('./database');

const app = express();
const PORT = process.env.PORT || 5000;
const NODE_ENV = process.env.NODE_ENV || 'development';

// Configuration from environment variables
const config = {
  cors: {
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    credentials: true
  },
  rateLimit: {
    upload: {
      windowMs: parseInt(process.env.UPLOAD_RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
      max: parseInt(process.env.UPLOAD_RATE_LIMIT_MAX_REQUESTS) || 10
    },
    general: {
      windowMs: parseInt(process.env.GENERAL_RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
      max: parseInt(process.env.GENERAL_RATE_LIMIT_MAX_REQUESTS) || 100
    }
  },
  upload: {
    maxFileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024
  }
};

// Security middleware
app.use(helmet({
  crossOriginEmbedderPolicy: false // Allow file uploads
}));

// Rate limiting
const uploadLimiter = rateLimit({
  windowMs: config.rateLimit.upload.windowMs,
  max: config.rateLimit.upload.max,
  message: 'Too many upload requests, please try again later',
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => NODE_ENV === 'test', // Skip rate limiting in test mode
});

const generalLimiter = rateLimit({
  windowMs: config.rateLimit.general.windowMs,
  max: config.rateLimit.general.max,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => NODE_ENV === 'test',
});

// Apply rate limiting
if (NODE_ENV !== 'test') {
  app.use('/api/upload', uploadLimiter);
  app.use('/api', generalLimiter);
}

// Middleware
app.use(cors(config.cors));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Configure multer for file uploads
const upload = multer({
  dest: 'uploads/',
  fileFilter: (req, file, cb) => {
    const allowedTypes = (process.env.ALLOWED_FILE_TYPES || 'text/csv,application/vnd.ms-excel').split(',');
    if (allowedTypes.includes(file.mimetype) || 
        file.originalname.endsWith('.csv') ||
        file.mimetype === 'application/vnd.ms-excel') {
      cb(null, true);
    } else {
      cb(new Error(`Only these file types are allowed: ${allowedTypes.join(', ')}`));
    }
  },
  limits: {
    fileSize: config.upload.maxFileSize
  }
});

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Input validation functions
const sanitizeString = (str) => {
  if (!str || typeof str !== 'string') return '';
  return str.trim().replace(/[<>]/g, ''); // Remove basic XSS vectors
};

const validatePlayer = (player) => {
  if (!player.name || !player.position) return false;
  
  // Sanitize inputs
  player.name = sanitizeString(player.name);
  player.position = sanitizeString(player.position);
  player.team = sanitizeString(player.team);
  player.opponent = sanitizeString(player.opponent);
  player.game_info = sanitizeString(player.game_info);
  
  // Validate position
  const validPositions = ['QB', 'RB', 'WR', 'TE', 'FLEX', 'DST', 'K'];
  if (!validPositions.includes(player.position.toUpperCase())) {
    return false;
  }
  
  // Validate salary is a positive number
  player.salary = parseInt(player.salary) || 0;
  if (player.salary < 0 || player.salary > 50000) {
    return false;
  }
  
  return true;
};

const validateLineup = (lineup) => {
  if (!lineup || typeof lineup !== 'object') return false;
  
  // Sanitize all player name fields
  const positions = ['QB', 'RB', 'RB2', 'WR', 'WR2', 'WR3', 'TE', 'FLEX', 'DST', 'K'];
  positions.forEach(pos => {
    if (lineup[pos]) {
      lineup[pos] = sanitizeString(lineup[pos]);
    }
  });
  
  // Validate entry fee if present
  if (lineup.entry_fee !== undefined) {
    lineup.entry_fee = parseFloat(lineup.entry_fee) || 0;
    if (lineup.entry_fee < 0 || lineup.entry_fee > 10000) {
      return false;
    }
  }
  
  return true;
};

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors.array()
    });
  }
  next();
};

// Initialize database on startup
initializeDatabase().then(() => {
  console.log('Database initialized successfully');
}).catch(err => {
  console.error('Failed to initialize database:', err);
});

// Routes

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Upload and process player pool
app.post('/api/upload/players', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const results = [];
    const filePath = req.file.path;

    // Parse CSV
    const stream = fs.createReadStream(filePath)
      .pipe(csv())
      .on('data', (data) => results.push(data))
      .on('error', (streamError) => {
        console.error('Stream error:', streamError);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
        return res.status(500).json({ error: 'Error processing CSV file' });
      })
      .on('end', async () => {
        try {
          let processedCount = 0;
          
          for (const row of results) {
            const player = {
              name: row.Name || row.name || row.Player || row.player,
              position: row.Position || row.position || row.Pos || row.pos,
              salary: parseInt(row.Salary || row.salary || '0'),
              team: row.Team || row.team || row.TeamAbbrev || row['Team Abbrev'],
              opponent: row.Opponent || row.opponent || row.Opp || row.opp,
              game_info: row.Game || row.game || row.GameInfo || row['Game Info'] || ''
            };

            if (validatePlayer(player)) {
              try {
                await dbHelpers.insertPlayer(player);
                processedCount++;
              } catch (dbError) {
                console.error('Database error for player:', player.name, dbError);
                // Continue processing other players
              }
            }
          }

          // Clean up uploaded file
          fs.unlinkSync(filePath);

          res.json({
            message: 'Players uploaded successfully',
            count: processedCount,
            total: results.length
          });
        } catch (error) {
          console.error('Error processing players:', error);
          res.status(500).json({ error: 'Failed to process player data' });
        }
      });

  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Failed to upload file' });
  }
});

// Upload and process lineups
app.post('/api/upload/lineups', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const results = [];
    const filePath = req.file.path;

    const stream = fs.createReadStream(filePath)
      .pipe(csv())
      .on('data', (data) => results.push(data))
      .on('error', (streamError) => {
        console.error('Stream error:', streamError);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
        return res.status(500).json({ error: 'Error processing CSV file' });
      })
      .on('end', async () => {
        try {
          let processedCount = 0;

          for (const row of results) {
            // Validate lineup data first
            if (!validateLineup(row)) {
              continue; // Skip invalid lineup data
            }

            // Create lineup
            const lineup = {
              contest_id: null,
              name: `Lineup ${processedCount + 1}`,
              entry_fee: parseFloat(row['Entry Fee'] || row.entry_fee || '0'),
              total_salary: 0
            };

            const lineupId = await dbHelpers.insertLineup(lineup);

            // Process lineup positions
            const positions = ['QB', 'RB', 'RB2', 'WR', 'WR2', 'WR3', 'TE', 'FLEX', 'DST', 'K'];
            let totalSalary = 0;

            for (const position of positions) {
              const playerName = row[position];
              if (playerName && playerName.trim()) {
                // Find player in database
                const player = await dbHelpers.findPlayerByNamePosition(playerName.trim(), position === 'RB2' ? 'RB' : position === 'WR2' ? 'WR' : position === 'WR3' ? 'WR' : position);
                
                if (player) {
                  await dbHelpers.insertLineupPlayer({
                    lineup_id: lineupId,
                    player_id: player.id,
                    position_slot: position,
                    salary: player.salary
                  });
                  totalSalary += player.salary;
                }
              }
            }

            processedCount++;
          }

          fs.unlinkSync(filePath);

          res.json({
            message: 'Lineups uploaded successfully',
            count: processedCount,
            total: results.length
          });
        } catch (error) {
          console.error('Error processing lineups:', error);
          res.status(500).json({ error: 'Failed to process lineup data' });
        }
      });

  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Failed to upload file' });
  }
});

// Get all players
app.get('/api/players', async (req, res) => {
  try {
    const players = await dbHelpers.getAllPlayers();
    res.json(players);
  } catch (error) {
    console.error('Error fetching players:', error);
    res.status(500).json({ error: 'Failed to fetch players' });
  }
});

// Get exposure analysis
app.get('/api/exposure', async (req, res) => {
  try {
    const analysis = await dbHelpers.getExposureAnalysis();
    res.json(analysis);
  } catch (error) {
    console.error('Error fetching exposure analysis:', error);
    res.status(500).json({ error: 'Failed to fetch exposure analysis' });
  }
});

// Calculate exposure statistics
app.get('/api/exposure/stats', async (req, res) => {
  try {
    const analysis = await dbHelpers.getExposureAnalysis();
    
    const stats = {
      totalPlayers: analysis.length,
      playersInLineups: analysis.filter(p => p.lineup_count > 0).length,
      averageExposure: analysis.reduce((sum, p) => sum + p.exposure_percentage, 0) / analysis.length,
      maxExposure: Math.max(...analysis.map(p => p.exposure_percentage)),
      minExposure: Math.min(...analysis.map(p => p.exposure_percentage)),
      positionBreakdown: {}
    };

    // Calculate position breakdown
    analysis.forEach(player => {
      if (!stats.positionBreakdown[player.position]) {
        stats.positionBreakdown[player.position] = {
          count: 0,
          avgExposure: 0,
          totalExposure: 0
        };
      }
      stats.positionBreakdown[player.position].count++;
      stats.positionBreakdown[player.position].totalExposure += player.exposure_percentage;
    });

    // Calculate averages
    Object.keys(stats.positionBreakdown).forEach(position => {
      const pos = stats.positionBreakdown[position];
      pos.avgExposure = pos.totalExposure / pos.count;
    });

    res.json(stats);
  } catch (error) {
    console.error('Error calculating exposure stats:', error);
    res.status(500).json({ error: 'Failed to calculate exposure statistics' });
  }
});

// Clear all data (for testing)
app.delete('/api/data/clear', async (req, res) => {
  try {
    await dbHelpers.clearAllData();
    res.json({ message: 'All data cleared successfully' });
  } catch (error) {
    console.error('Error clearing data:', error);
    res.status(500).json({ error: 'Failed to clear data' });
  }
});

// Error handling middleware
app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    return res.status(400).json({ error: 'File upload error: ' + error.message });
  }
  res.status(500).json({ error: 'Internal server error' });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
});