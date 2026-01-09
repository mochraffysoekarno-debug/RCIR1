import { RciRecord, PROJECTS, PARAMETERS, ProjectName, ParameterName, PARAMETER_WEIGHTS } from './types';

// Helper to generate random float between min and max
const randomScore = (min: number, max: number) => Math.random() * (max - min) + min;

const ROAD_NAMES: Record<ProjectName, string[]> = {
  IP: ['Hauling IP Main', 'Pit Access A', 'Disposal Route 1'],
  MBL: ['MBL Main Road', 'Simpang 3 MBL', 'Access Pit Utara'],
  MHU: ['MHU Bypass', 'Jalan Loading Point', 'MHU Connector'],
  CDI: ['CDI Haul Road', 'Front Loading 5', 'Ramp 2'],
  MAS: ['MAS Highway', 'Port Access', 'Pit B Access']
};

export const generateMockData = (year: number): RciRecord[] => {
  const records: RciRecord[] = [];
  const months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

  // Generate data for the whole year to simulate a database
  PROJECTS.forEach(project => {
    const roads = ROAD_NAMES[project];
    
    months.forEach(month => {
      // Generate 4-5 weeks per month
      for (let w = 1; w <= 5; w++) {
        roads.forEach((road, idx) => {
          // Base performance varies by project slightly to make charts interesting
          const basePerf = project === 'IP' ? 2.5 : project === 'MAS' ? 1.8 : 2.2;
          
          const params: Partial<Record<ParameterName, number>> = {};
          let weightedSum = 0;

          PARAMETERS.forEach(p => {
             // Randomize slightly around base performance
             const score = Math.max(1, Math.min(3, randomScore(basePerf - 0.5, basePerf + 0.5)));
             params[p] = score;
             
             // Apply Weight
             const weight = PARAMETER_WEIGHTS[p];
             weightedSum += score * weight;
          });

          // Speed simulation
          // Good RCI usually means better speed, but not always
          const speedFactor = weightedSum / 3; // 0.33 to 1.0
          const loadedSpeed = 15 + (speedFactor * 15) + (Math.random() * 5); // Range ~20-35
          const emptySpeed = 12 + (speedFactor * 12) + (Math.random() * 5); // Range ~16-29

          records.push({
            id: `${project}-${month}-${w}-${idx}`,
            project,
            year,
            month,
            week: w,
            roadName: road,
            rciScore: parseFloat(weightedSum.toFixed(2)),
            parameters: params as Record<ParameterName, number>,
            speed: {
              loaded: parseFloat(loadedSpeed.toFixed(1)),
              empty: parseFloat(emptySpeed.toFixed(1))
            }
          });
        });
      }
    });
  });

  return records;
};