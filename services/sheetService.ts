import { RciRecord, PARAMETERS, ParameterName, ProjectName, PROJECTS, MONTHS, PARAMETER_WEIGHTS } from '../types';

// Helper to clean and parse numbers that might use commas (Indonesian locale)
const parseNumber = (value: any): number => {
  if (typeof value === 'number') return value;
  if (!value) return 0;
  
  // Remove quotes if present
  let cleanStr = String(value).replace(/^"|"$/g, '');
  
  // Replace comma with dot for parsing
  cleanStr = cleanStr.replace(',', '.').trim();
  
  return parseFloat(cleanStr) || 0;
};

// Helper to normalize month names to Title Case to match Filter options
const normalizeMonth = (value: any): string => {
  if (!value) return 'Januari';
  
  let str = String(value).replace(/^"|"$/g, '').trim();
  
  // Handle numeric months (e.g. 1 -> Januari)
  const num = parseInt(str);
  if (!isNaN(num) && num >= 1 && num <= 12) {
      return MONTHS[num - 1];
  }

  // Handle case-insensitive matching (e.g. "januari" -> "Januari")
  const match = MONTHS.find(m => m.toLowerCase() === str.toLowerCase());
  
  // Return matched canonical name, or fallback to Title Case
  if (match) return match;
  
  if (str.length > 0) {
      return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
  }
  
  return 'Januari'; // Default fallback
};

// Helper to calculate Weighted Average RCI from parameters
const calculateRci = (params: Record<ParameterName, number>): number => {
  let weightedSum = 0;
  
  // Calculate weighted sum: Score * Weight
  Object.entries(params).forEach(([key, score]) => {
     const paramName = key as ParameterName;
     const weight = PARAMETER_WEIGHTS[paramName] || 0;
     weightedSum += score * weight;
  });

  return parseFloat(weightedSum.toFixed(2));
};

// Simple CSV Line Parser that respects quotes
const parseCsvLine = (text: string): string[] => {
    const result: string[] = [];
    let cell = '';
    let inQuote = false;

    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        
        if (char === '"') {
            inQuote = !inQuote;
        } else if (char === ',' && !inQuote) {
            result.push(cell);
            cell = '';
        } else {
            cell += char;
        }
    }
    result.push(cell);
    return result;
};

export const fetchSheetData = async (spreadsheetId: string, apiKey: string): Promise<RciRecord[]> => {
  let allRecords: RciRecord[] = [];

  // Define a function to fetch data for a single project
  const fetchProjectData = async (project: string): Promise<RciRecord[]> => {
      // METHOD 1: Try Google Sheets API v4
      // This is the standard way but requires a valid API Key with Sheets scope.
      try {
          const range = `${project}!A2:Q1000`;
          const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${range}?key=${apiKey}`;
          
          const response = await fetch(url);
          const result = await response.json();
          
          if (!response.ok) {
             throw new Error(result.error?.message || 'API Error');
          }
          
          if (!result.values || result.values.length === 0) {
            return [];
          }

          return result.values.map((row: any[], index: number) => {
             // Skip empty rows
             if (!row[0]) return null;

             const parameters: Partial<Record<ParameterName, number>> = {};
             PARAMETERS.forEach((param, i) => {
                // Parameter columns start at index 5 (Column F)
                parameters[param] = parseNumber(row[5 + i]);
             });

             return {
                 id: `${project}-api-${index}`,
                 project: project as ProjectName,
                 roadName: row[1] || 'Unknown',
                 year: parseInt(String(row[2]).replace(',', '')) || new Date().getFullYear(),
                 month: normalizeMonth(row[3]), // Apply normalization
                 week: parseInt(String(row[4]).replace(',', '')) || 1,
                 parameters: parameters as Record<ParameterName, number>,
                 rciScore: calculateRci(parameters as Record<ParameterName, number>),
                 speed: {
                     loaded: parseNumber(row[15]),
                     empty: parseNumber(row[16])
                 }
             };
          }).filter((r: any) => r !== null) as RciRecord[];

      } catch (apiError) {
          console.warn(`API method failed for ${project} (${apiError}). Switching to Public CSV fallback...`);
          
          // METHOD 2: Fallback to Public CSV Export
          // This works if the sheet is set to "Anyone with the link can view"
          // It bypasses API Key restrictions for read-only public data.
          try {
              const csvUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?tqx=out:csv&sheet=${project}`;
              const csvRes = await fetch(csvUrl);
              
              if (!csvRes.ok) throw new Error('CSV fallback failed');
              
              const csvText = await csvRes.text();
              const rows = csvText.split('\n');
              
              // Remove header (row 0) and parse
              return rows.slice(1).map((rowText, index) => {
                 const row = parseCsvLine(rowText);
                 if (row.length < 5) return null; // Check for valid row length

                 // Ensure project matches or clean quotes
                 const cleanProject = row[0]?.replace(/^"|"$/g, '') || project;
                 
                 const parameters: Partial<Record<ParameterName, number>> = {};
                 PARAMETERS.forEach((param, i) => {
                    parameters[param] = parseNumber(row[5 + i]);
                 });

                 return {
                     id: `${project}-csv-${index}`,
                     project: project as ProjectName,
                     roadName: row[1]?.replace(/^"|"$/g, '') || 'Unknown',
                     year: parseNumber(row[2]) || new Date().getFullYear(),
                     month: normalizeMonth(row[3]), // Apply normalization
                     week: parseNumber(row[4]) || 1,
                     parameters: parameters as Record<ParameterName, number>,
                     rciScore: calculateRci(parameters as Record<ParameterName, number>),
                     speed: {
                         loaded: parseNumber(row[15]),
                         empty: parseNumber(row[16])
                     }
                 };
              }).filter(r => r !== null) as RciRecord[];

          } catch (csvError) {
              console.error(`Both API and CSV methods failed for ${project}`, csvError);
              return [];
          }
      }
  };

  // Fetch all projects in parallel
  const promises = PROJECTS.map(p => fetchProjectData(p));
  const results = await Promise.all(promises);
  
  // Flatten results
  results.forEach(projectRecords => {
    allRecords = [...allRecords, ...projectRecords];
  });

  return allRecords;
};