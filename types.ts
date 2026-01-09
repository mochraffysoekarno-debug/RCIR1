export type ProjectName = 'IP' | 'MBL' | 'MHU' | 'CDI' | 'MAS';

export const PROJECTS: ProjectName[] = ['IP', 'MBL', 'MHU', 'CDI', 'MAS'];

export const PARAMETERS = [
  'Lebar Jalan',
  'Sodetan Air',
  'Tali Air',
  'Paritan',
  'Bund Wall',
  'Surface',
  'Grade',
  'Simpangan',
  'Crossfall',
  'Switchback',
] as const;

export type ParameterName = typeof PARAMETERS[number];

// Weight mapping based on user request:
// Lebar Jalan: 15.6%
// Surface: 18.2%
// Grade Jalan: 14.3%
// Persimpangan (Simpangan): 13.0%
// Sodetan Air: 6.5%
// Tali Air: 6.5%
// Saluran Drainase (Paritan): 6.5%
// Tanggul Pengaman (Bund Wall): 6.5%
// Crossfall/Superelevasi: 6.5%
// Switchback: 6.5%
export const PARAMETER_WEIGHTS: Record<ParameterName, number> = {
  'Lebar Jalan': 0.156,
  'Surface': 0.182,
  'Grade': 0.143,
  'Simpangan': 0.130,
  'Sodetan Air': 0.065,
  'Tali Air': 0.065,
  'Paritan': 0.065,
  'Bund Wall': 0.065,
  'Crossfall': 0.065,
  'Switchback': 0.065,
};

export const MONTHS = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

export interface FilterState {
  year: number;
  month: string | 'ALL';
  week: number | 'ALL';
  project: ProjectName | 'ALL';
}

export interface SpeedData {
  loaded: number;
  empty: number;
}

export interface RciRecord {
  id: string;
  project: ProjectName;
  roadName: string;
  week: number;
  month: string;
  year: number;
  rciScore: number; // Overall score 1-3
  parameters: Record<ParameterName, number>; // Individual scores 1-3
  speed: SpeedData;
}

export interface DashboardData {
  projectScores: { name: string; score: number }[];
  parameterScores: { name: string; score: number }[];
  roadScores: { name: string; score: number; project: string }[];
  speedStats: { name: string; loaded: number; empty: number }[]; // Average per project or road depending on view
}