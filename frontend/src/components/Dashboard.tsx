import React, { useState, useMemo } from 'react';
import FileUpload from './FileUpload';
import DataSummary from './DataSummary';
import ExposureHeatmap from './charts/ExposureHeatmap';
import SalaryTreemap from './charts/SalaryTreemap';
import PlayerRadarChart from './charts/PlayerRadarChart';
import BudgetSankeyDiagram from './charts/BudgetSankeyDiagram';
import OwnershipAnalysisChart from './charts/OwnershipAnalysisChart';
import ErrorBoundary from './ErrorBoundary';
import LoadingSpinner from './LoadingSpinner';
import { ToastContainer, useToast } from './Toast';
import { ExposureCalculator } from '../utils/exposureCalculations';
import { DFSPlayer, DFSLineup, ProjectionData, OwnershipData, ParsedCSVRow } from '../types';

interface DashboardState {
  players: DFSPlayer[];
  lineups: DFSLineup[];
  projections: ProjectionData[];
  ownership: OwnershipData[];
}

const Dashboard: React.FC = () => {
  const [data, setData] = useState<DashboardState>({
    players: [],
    lineups: [],
    projections: [],
    ownership: []
  });

  const [activeTab, setActiveTab] = useState<'overview' | 'detailed' | 'advanced'>('overview');
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingMessage, setProcessingMessage] = useState('');
  const { toasts, removeToast, success, error, warning } = useToast();

  const handleFileUpload = (fileType: string, parsedData: ParsedCSVRow[]) => {
    setIsProcessing(true);
    setProcessingMessage(`Processing ${fileType} data...`);
    
    // Use setTimeout to allow UI to update
    setTimeout(() => {
      try {
        const normalize = (type: string, rows: ParsedCSVRow[]) => {
      if (type === 'projections') {
        return rows.map(r => ({
          player_name: String(r.player_name || r.Name || r.name || r.Player || r.player || ''),
          projected_points: parseFloat(String(r.projected_points || r['Projected Points'] || r.proj || r.points || 0)),
          ownership_percentage: parseFloat(String(r.ownership_percentage || r['Ownership %'] || r.ownership || 0)),
          source: r.source ? String(r.source) : String(r.Source) || undefined
        })).filter(x => x.player_name);
      }
      if (type === 'ownership') {
        return rows.map(r => ({
          player_name: String(r.player_name || r.Name || r.name || r.Player || r.player || ''),
          field_ownership: parseFloat(String(r.field_ownership || r['Field Ownership %'] || r.ownership || 0)),
          contest_size: r.contest_size ? parseInt(String(r.contest_size)) : undefined
        })).filter(x => x.player_name);
      }
      if (type === 'players') {
        return rows.map(r => ({
          name: String(r.name || r.Name || r.Player || r.player || ''),
          position: String(r.position || r.Position || r.Pos || r.pos || ''),
          salary: parseInt(String(r.salary || r.Salary || 0)),
          team: String(r.team || r.Team || r.TeamAbbrev || r['Team Abbrev'] || ''),
          opponent: r.opponent ? String(r.opponent) : String(r.Opponent || r.Opp || r.opp) || undefined,
          game_info: r.game_info ? String(r.game_info) : String(r['Game Info'] || r.Game || r.game) || undefined
        })).filter(x => x.name && x.position);
      }
      // lineups: pass through
      return rows;
    };

        const normalized = normalize(fileType, parsedData);
        
        if (normalized.length === 0) {
          warning(`No valid ${fileType} data found. Please check your CSV format.`);
        } else {
          setData(prev => ({
            ...prev,
            [fileType]: normalized
          }));
          success(`Successfully processed ${normalized.length} ${fileType} records`);
        }
      } catch (error) {
        console.error('Error processing file:', error);
        error(`Failed to process ${fileType} file. Please check the format and try again.`);
      } finally {
        setIsProcessing(false);
        setProcessingMessage('');
      }
    }, 100);
  };

  // Calculate exposure analysis using utility function
  const exposureAnalysis = useMemo(() => {
    return ExposureCalculator.calculateExposure(data.players, data.lineups);
  }, [data.players, data.lineups]);

  const diversityStats = useMemo(() => {
    return ExposureCalculator.calculateLineupDiversity(data.lineups);
  }, [data.lineups]);

  return (
    <div className="dashboard">
      {isProcessing && <LoadingSpinner overlay message={processingMessage} />}
      <ToastContainer toasts={toasts} onRemove={removeToast} />
      <h2>Upload Your DFS Data</h2>
      <div style={{ margin: '10px 0 20px 0', fontSize: '0.9em' }}>
        Need sample files? Download CSV templates:
        <ul>
          <li><a href="/templates/players_template.csv" target="_blank" rel="noreferrer">Players template</a></li>
          <li><a href="/templates/lineups_template.csv" target="_blank" rel="noreferrer">Lineups template</a></li>
          <li><a href="/templates/projections_template.csv" target="_blank" rel="noreferrer">Projections template</a> (optional)</li>
          <li><a href="/templates/ownership_template.csv" target="_blank" rel="noreferrer">Ownership template</a> (optional)</li>
        </ul>
      </div>
      <div className="dashboard-grid">
        <FileUpload
          title="Player Pool (DraftKings Export)"
          fileType="players"
          onFileUpload={handleFileUpload}
          onError={error}
          acceptedColumns={['Name', 'Position', 'Salary', 'Team', 'Opponent']}
        />
        <FileUpload
          title="Lineup Entries"
          fileType="lineups"
          onFileUpload={handleFileUpload}
          onError={error}
          acceptedColumns={['QB', 'RB', 'WR', 'TE', 'FLEX', 'DST', 'K']}
        />
        <FileUpload
          title="Projections"
          fileType="projections"
          onFileUpload={handleFileUpload}
          onError={error}
          acceptedColumns={['Name', 'Projected Points', 'Ownership %']}
        />
        <FileUpload
          title="Ownership Data"
          fileType="ownership"
          onFileUpload={handleFileUpload}
          onError={error}
          acceptedColumns={['Name', 'Field Ownership %']}
        />
      </div>

      <DataSummary data={data} />

      {/* Diversity Stats Summary */}
      {diversityStats && (
        <div className="chart-container" style={{ marginBottom: '20px' }}>
          <h4>Lineup Diversity Summary</h4>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '15px' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '1.5em', fontWeight: 'bold', color: '#007bff' }}>
                {diversityStats.uniqueLineupPercentage.toFixed(1)}%
              </div>
              <div style={{ fontSize: '0.9em', color: '#666' }}>Unique Lineups</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '1.5em', fontWeight: 'bold', color: '#28a745' }}>
                {diversityStats.totalUniquePlayers}
              </div>
              <div style={{ fontSize: '0.9em', color: '#666' }}>Different Players</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '1.5em', fontWeight: 'bold', color: '#ffc107' }}>
                {diversityStats.diversityScore}/100
              </div>
              <div style={{ fontSize: '0.9em', color: '#666' }}>Diversity Score</div>
            </div>
          </div>
        </div>
      )}

      {data.players.length > 0 && data.lineups.length > 0 && (
        <div className="visualizations">
          {/* Tab Navigation */}
          <div style={{ marginBottom: '20px', borderBottom: '2px solid #dee2e6' }}>
            <nav style={{ display: 'flex', gap: '20px' }}>
              {[
                { key: 'overview', label: 'Overview' },
                { key: 'detailed', label: 'Detailed Analysis' },
                { key: 'advanced', label: 'Advanced Tools' }
              ].map(tab => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key as any)}
                  style={{
                    padding: '10px 20px',
                    border: 'none',
                    background: activeTab === tab.key ? '#007bff' : 'transparent',
                    color: activeTab === tab.key ? 'white' : '#007bff',
                    borderRadius: '5px 5px 0 0',
                    cursor: 'pointer',
                    fontWeight: activeTab === tab.key ? 'bold' : 'normal'
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </nav>
          </div>

          {/* Tab Content */}
          {activeTab === 'overview' && (
            <div>
              <h2>Exposure Overview</h2>
              <div className="dashboard-grid">
                <div className="chart-container">
                  <ErrorBoundary fallback={
                    <div style={{ padding: '20px', textAlign: 'center', color: '#666' }}>
                      <p>Error loading exposure heatmap</p>
                    </div>
                  }>
                    <ExposureHeatmap players={data.players} lineups={data.lineups} />
                  </ErrorBoundary>
                </div>
                <div className="chart-container">
                  <ErrorBoundary fallback={
                    <div style={{ padding: '20px', textAlign: 'center', color: '#666' }}>
                      <p>Error loading salary treemap</p>
                    </div>
                  }>
                    <SalaryTreemap players={data.players} lineups={data.lineups} />
                  </ErrorBoundary>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'detailed' && (
            <div>
              <h2>Detailed Analysis</h2>
              <div style={{ marginBottom: '40px' }}>
                <div className="chart-container">
                  <ErrorBoundary fallback={
                    <div style={{ padding: '20px', textAlign: 'center', color: '#666' }}>
                      <p>Error loading player radar chart</p>
                    </div>
                  }>
                    <PlayerRadarChart players={data.players} exposureData={exposureAnalysis} />
                  </ErrorBoundary>
                </div>
              </div>
              <div className="chart-container">
                <ErrorBoundary fallback={
                  <div style={{ padding: '20px', textAlign: 'center', color: '#666' }}>
                    <p>Error loading budget sankey diagram</p>
                  </div>
                }>
                  <BudgetSankeyDiagram players={data.players} lineups={data.lineups} />
                </ErrorBoundary>
              </div>
            </div>
          )}

          {activeTab === 'advanced' && (
            <div>
              <h2>Advanced Analysis</h2>
              <div className="chart-container">
                <ErrorBoundary fallback={
                  <div style={{ padding: '20px', textAlign: 'center', color: '#666' }}>
                    <p>Error loading ownership analysis chart</p>
                  </div>
                }>
                  <OwnershipAnalysisChart 
                    exposureData={exposureAnalysis}
                    projectionData={data.projections}
                    ownershipData={data.ownership}
                  />
                </ErrorBoundary>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Dashboard;
