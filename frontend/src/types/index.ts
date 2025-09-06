// DFS Player interface
export interface DFSPlayer {
  id?: number;
  name: string;
  position: string;
  salary: number;
  team: string;
  opponent?: string;
  game_info?: string;
  projected_points?: number;
  ownership_percentage?: number;
  exposure_percentage?: number;
  lineup_count?: number;
}

// DFS Lineup interface
export interface DFSLineup {
  id?: number;
  name?: string;
  QB?: string;
  RB?: string;
  RB2?: string;
  WR?: string;
  WR2?: string;
  WR3?: string;
  TE?: string;
  FLEX?: string;
  DST?: string;
  K?: string;
  total_salary?: number;
  entry_fee?: number;
}

// Projection data interface
export interface ProjectionData {
  id?: number;
  player_name: string;
  projected_points: number;
  ownership_percentage: number;
  source?: string;
}

// Ownership data interface
export interface OwnershipData {
  id?: number;
  player_name: string;
  field_ownership: number;
  contest_size?: number;
}

// Exposure analysis result
export interface ExposureAnalysis {
  player_id: number;
  name: string;
  position: string;
  salary: number;
  team: string;
  lineup_count: number;
  exposure_percentage: number;
  avg_projection?: number;
  avg_projected_ownership?: number;
  avg_actual_ownership?: number;
}

// Chart data interfaces
export interface HeatmapData {
  id: string;
  [key: string]: number | string;
}

export interface TreemapData {
  id: string;
  label: string;
  value: number;
  children?: TreemapData[];
  salary?: number;
  exposure?: number;
}

export interface RadarData {
  attribute: string;
  [playerName: string]: number | string;
}

export interface SankeyData {
  nodes: Array<{ id: string; label: string }>;
  links: Array<{
    source: string;
    target: string;
    value: number;
  }>;
}

// API response types
export interface APIResponse<T = unknown> {
  data?: T;
  message?: string;
  error?: string;
  count?: number;
  total?: number;
}

export interface ExposureStats {
  totalPlayers: number;
  playersInLineups: number;
  averageExposure: number;
  maxExposure: number;
  minExposure: number;
  positionBreakdown: {
    [position: string]: {
      count: number;
      avgExposure: number;
      totalExposure: number;
    };
  };
}

// File upload types
export interface FileUploadResult {
  success: boolean;
  message: string;
  data?: Record<string, unknown>[];
  error?: string;
}

// CSV parsing types
export interface ParsedCSVRow {
  [columnName: string]: string | number | undefined;
}

// Chart component props
export interface ChartProps {
  players: DFSPlayer[];
  lineups: DFSLineup[];
  exposureData?: ExposureAnalysis[];
  projectionData?: ProjectionData[];
  ownershipData?: OwnershipData[];
}

// Error handling types
export interface ApplicationError {
  message: string;
  code?: string;
  details?: Record<string, unknown>;
}