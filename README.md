# DFS Exposure Analysis Web App

A comprehensive localhost web application for analyzing NFL DraftKings daily fantasy sports (DFS) lineup exposures, projections, and optimization strategies.

## Features

### 📊 Core Analysis Tools
- **Exposure Heatmap**: Visual representation of player usage across your lineup portfolio
- **Salary Treemap**: Hierarchical view of budget allocation by position and salary tiers
- **Player Radar Chart**: Multi-dimensional comparison of up to 5 players across key metrics
- **Budget Sankey Diagram**: Flow visualization showing how salary cap is distributed
- **Ownership Analysis**: Compare your exposure vs projected/actual field ownership

### 🎯 Key Metrics
- Player exposure percentages across all lineups
- Salary cap allocation and optimization
- Lineup diversity scoring and analysis
- Ownership leverage identification
- Value score calculations (points per $1K salary)
- Player correlation and stacking analysis

### 📈 Visualization Features
- Interactive charts with hover tooltips and drill-down capabilities
- Responsive design works on desktop and tablet
- Tabbed interface: Overview, Detailed Analysis, Advanced Tools
- Real-time calculations as you upload data
- Professional color schemes optimized for DFS analysis

## Tech Stack

### Frontend
- **React 18** with TypeScript for type safety
- **Nivo Charts** for advanced data visualizations (heatmaps, treemaps, radar, sankey)
- **Recharts** for scatter plots and bar charts
- **PapaParse** for CSV file processing
- **React Dropzone** for drag-and-drop file uploads

### Backend
- **Node.js** with Express server
- **SQLite3** database for data persistence
- **Multer** for file upload handling
- **CSV-Parser** for server-side data processing
- **CORS** enabled for localhost development

### Database Schema
- `players` - Player information (name, position, salary, team)
- `lineups` - Lineup entries with metadata
- `lineup_players` - Junction table linking lineups to players
- `projections` - Fantasy point projections and ownership data
- `ownership_data` - Actual field ownership percentages
- `player_exposure` - Calculated exposure analysis view

## Installation & Setup

### Prerequisites
- Node.js (v16 or higher)
- npm package manager (included with Node.js)

### Downloadable CSV Templates
- From the running app: open these in your browser and Save As CSV
  - Players: `http://localhost:3000/templates/players_template.csv`
  - Lineups: `http://localhost:3000/templates/lineups_template.csv`
  - Projections (optional): `http://localhost:3000/templates/projections_template.csv`
  - Ownership (optional): `http://localhost:3000/templates/ownership_template.csv`
- Or from the repo: files are under `templates/` at the project root.

How to use templates:
- Open in Excel, replace sample rows with your data, Save as CSV.
- Upload the CSV in the app’s matching section (Players, Lineups, etc.).

### Windows Step-By-Step (PowerShell)

Follow these steps exactly. No coding experience required.
Tip: Type commands exactly as shown — do not include the backtick (`) character. Backticks in this README are only for formatting.

1) Install Node.js (once)
- Download “LTS” for Windows from: https://nodejs.org/
- Run the installer and accept the defaults.
- Verify install in PowerShell:
  - `node -v`  (expect v16 or higher)
  - `npm -v`
- If you see “not recognized”, close and reopen PowerShell (or restart your PC).

2) Open the project in PowerShell
- Press Win, type “PowerShell”, open it.
- Go to the project folder (change YOUR_NAME):
  - `cd C:\Users\YOUR_NAME\dfs-exposure-app`

3) Allow running local scripts (once)
- Run: `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned -Force`
- If your organization blocks this, you can run scripts with bypass per call, e.g.: `powershell -ExecutionPolicy Bypass -File .\start.ps1`.

4) One-time setup (installs everything)
- Run: `.\setup.ps1`
- This installs required packages for the backend and the frontend. It can take a few minutes.
- If Windows asks about firewall or permissions, click Allow.

5) Start the app
- Run: `.\start.ps1 -OpenBrowser`
- Two PowerShell windows will open:
  - “DFS Backend” (server at `http://localhost:5000`)
  - “DFS Frontend” (web app at `http://localhost:3000`)
- Your browser should open automatically to the app. If not, visit `http://localhost:3000`.

6) Use the app (what to click)
- On the page “DFS Exposure Analyzer”, find “Upload Your DFS Data”.
- Upload these files (CSV):
  - Players (required): DraftKings player export.
  - Lineups (required): Your lineups file.
  - Projections (optional), Ownership (optional).
- After uploading Players and Lineups, charts will appear on the Overview tab.

7) Verify the backend is healthy (optional)
- In your browser, open: `http://localhost:5000/health`
- You should see JSON like: `{ "status": "OK", ... }`.

8) Stop and restart later
- To stop: close the two PowerShell windows that opened for Backend and Frontend.
- To start again tomorrow: open PowerShell in the project folder and run `.\start.ps1` (no need to run setup again).

Ports in use? (3000/5000 already taken)
- Start with different ports, for example: `.\start.ps1 -FrontendPort 3001 -BackendPort 5001` (or answer “Y” when CRA asks to use another port).
- Then open `http://localhost:3001`.

Resetting the app data (optional)
- Close the servers, then delete the file: `database\dfs_exposure.db`.
- It will be recreated empty the next time the backend starts.

Common Windows issues
- “Running scripts is disabled”: run `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned -Force`.
- “npm/node is not recognized”: install Node.js LTS, then reopen PowerShell.
- “Port is already in use”: use different ports as shown above.
- “Blank page or charts missing”: make sure you uploaded BOTH Players and Lineups CSVs.
- “sqlite3 install error” during setup: install “Visual Studio Build Tools 2022” (Desktop development with C++) and Python 3, then run `.\setup.ps1` again. If unsure, share the exact error text.

### 1. Clone/Download the Project (manual option)
```bash
# If you have the project files
cd dfs-exposure-app
```

### 2. Install Backend Dependencies (manual option)
```bash
cd backend
npm install
```

### 3. Install Frontend Dependencies (manual option)
```bash
cd ../frontend
npm install
```

### 4. Start the Backend Server (manual option)
```bash
cd ../backend
npm start
# Server will run on http://localhost:5000
```

### 5. Start the Frontend Development Server (manual option)
```bash
cd ../frontend
npm start
# Frontend will run on http://localhost:3000
```

### 6. Open Your Browser
Navigate to `http://localhost:3000` to access the DFS Exposure Analysis app.

## Usage Guide

### Step 1: Upload Your Data

The app accepts 4 types of CSV files:

#### 1. Player Pool (Required)
DraftKings player export with columns:
- `Name` - Player name
- `Position` - QB, RB, WR, TE, DST, K
- `Salary` - DraftKings salary
- `Team` - Team abbreviation
- `Opponent` - Opposing team (optional)

#### 2. Lineup Entries (Required)
Your lineup entries with columns:
- `QB` - Quarterback name
- `RB` - Running back name  
- `RB2` - Second RB (if applicable)
- `WR`, `WR2`, `WR3` - Wide receivers
- `TE` - Tight end
- `FLEX` - Flex position player
- `DST` - Defense/Special Teams
- `K` - Kicker

#### 3. Projections (Optional)
Fantasy point projections with columns:
- `Name` - Player name
- `Projected Points` - Expected fantasy points
- `Ownership %` - Projected field ownership

#### 4. Ownership Data (Optional)
Actual ownership data with columns:
- `Name` - Player name  
- `Field Ownership %` - Actual ownership percentage

### Step 2: Analyze Your Data

#### Overview Tab
- **Exposure Heatmap**: Shows player usage rates by position
- **Salary Treemap**: Visualizes budget allocation patterns

#### Detailed Analysis Tab
- **Player Radar Chart**: Compare players across 5 dimensions
- **Budget Sankey**: Flow diagram of salary allocation

#### Advanced Tools Tab
- **Ownership Analysis**: Identify leverage opportunities and portfolio balance

### Step 3: Interpret Results

#### Key Metrics to Monitor:
- **Exposure Percentage**: What % of lineups contain each player
- **Diversity Score**: How varied your lineup construction is (0-100, higher = more diverse)
- **Ownership Leverage**: Your exposure vs projected field ownership
- **Value Score**: Projected points per $1K salary × 10

#### Optimization Strategies:
- **Overweight Players**: >20% above projected ownership (leverage plays)
- **Underweight Players**: >20% below projected ownership (missing value)
- **Balanced Players**: Within 20% of projected ownership (consensus plays)

## CSV Data Sources

### Where to Get DraftKings Data:
1. **Player Pool**: Download from DraftKings contest lobby
2. **Lineup Entries**: Export from your DraftKings entries page
3. **Projections**: Third-party sites (FantasyLabs, RotoGrinders, etc.)
4. **Ownership**: Post-contest ownership data from DraftKings or projection sites

### Sample CSV Formats:

**Player Pool Example:**
```csv
Name,Position,Salary,Team,Opponent
Josh Allen,QB,8800,BUF,MIA
Derrick Henry,RB,7800,TEN,HOU
Tyreek Hill,WR,8600,MIA,BUF
```

**Lineup Example:**
```csv
QB,RB,RB2,WR,WR2,WR3,TE,FLEX,DST,K
Josh Allen,Derrick Henry,Miles Sanders,Tyreek Hill,Davante Adams,Mike Evans,Travis Kelce,Saquon Barkley,Bills,Justin Tucker
```

## API Endpoints

The backend provides REST endpoints for data management:

- `GET /health` - Health check
- `POST /api/upload/players` - Upload player pool CSV
- `POST /api/upload/lineups` - Upload lineup CSV
- `GET /api/players` - Get all players
- `GET /api/exposure` - Get exposure analysis
- `GET /api/exposure/stats` - Get exposure statistics
- `DELETE /api/data/clear` - Clear all data (for testing)

## Troubleshooting

### Common Issues:

1. **Charts not displaying**: Make sure both player and lineup data are uploaded
2. **CSV upload errors**: Verify column names match expected format
3. **Performance issues**: Try with smaller datasets first (<100 lineups)
4. **Port conflicts**: Check that ports 3000 and 5000 are available

### Development Mode:
```bash
# Backend with auto-restart
cd backend
npm install -g nodemon
npm run dev

# Frontend with hot reload
cd frontend
npm start
```

## File Structure
```
dfs-exposure-app/
├── backend/
│   ├── server.js          # Main Express server
│   ├── database.js        # SQLite setup and helpers
│   └── package.json       # Backend dependencies
├── frontend/
│   ├── src/
│   │   ├── components/    # React components
│   │   ├── charts/        # Chart components
│   │   ├── types/         # TypeScript definitions
│   │   └── utils/         # Utility functions
│   └── package.json       # Frontend dependencies
├── database/              # SQLite database file
├── setup.ps1              # Windows setup (installs deps)
├── start.ps1              # Windows launcher (starts both servers)
└── README.md             # This file
```

## Future Enhancements

Potential features for future development:
- Export analysis results to PDF/Excel
- Historical tracking across multiple slates
- Advanced stacking analysis
- Opponent-based filtering and analysis
- Mobile app version
- Integration with DraftKings API (if available)

## Support

This is a personal-use localhost application. For issues or questions:
1. Check the browser console for JavaScript errors
2. Check the backend terminal for server errors
3. Verify CSV format matches expected columns
4. Try clearing data and re-uploading

---

Note: This application is designed for personal analysis and educational purposes. Always comply with DraftKings terms of service and applicable regulations in your jurisdiction.
