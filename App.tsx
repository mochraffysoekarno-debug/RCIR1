import React, { useState, useEffect, useCallback } from 'react';
import FilterBar from './components/FilterBar';
import StatsCard from './components/StatsCard';
import ProjectRciChart from './components/charts/ProjectRciChart';
import ParameterRciChart from './components/charts/ParameterRciChart';
import RoadRciChart from './components/charts/RoadRciChart';
import SpeedChart from './components/charts/SpeedChart';
import { FilterState, DashboardData, PARAMETERS, RciRecord, PROJECTS, ParameterName } from './types';
import { generateMockData } from './constants';
import { generateRciInsight } from './services/geminiService';
import { fetchSheetData } from './services/sheetService';
import { Activity, Zap, CheckCircle, AlertTriangle, Cpu, AlertCircle, Database, FileText, X } from 'lucide-react';

// --- CONFIGURATION ---
// PASTE YOUR GOOGLE SHEET ID HERE
const SPREADSHEET_ID = "19vq-tmzx6lSYc8KkjR3JL97hHNuIPttheRH4k4rzl8g"; 

const App: React.FC = () => {
  // --- State ---
  const [filters, setFilters] = useState<FilterState>({
    year: 2025,
    month: 'Januari',
    week: 1,
    project: 'ALL'
  });

  const [rawData, setRawData] = useState<RciRecord[]>([]);
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [isUsingSheet, setIsUsingSheet] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  
  // AI Insight State
  const [aiInsight, setAiInsight] = useState<string>("");
  const [isLoadingAi, setIsLoadingAi] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // Drill Down State
  const [selectedRoad, setSelectedRoad] = useState<string | null>(null);
  const [selectedRoadData, setSelectedRoadData] = useState<{ name: string; score: number }[]>([]);

  // --- Effects ---
  
  // Initial data load
  useEffect(() => {
    const loadData = async () => {
      // 1. Try to fetch from Google Sheets if ID and API Key exist
      if (SPREADSHEET_ID && process.env.API_KEY) {
        try {
          const sheetData = await fetchSheetData(SPREADSHEET_ID, process.env.API_KEY);
          if (sheetData.length > 0) {
            setRawData(sheetData);
            setIsUsingSheet(true);
            setDataError(null);
            return;
          } else {
             console.warn("Sheet connected but no data found in tabs. Using mock data.");
          }
        } catch (err) {
          console.warn("Failed to load sheet data, falling back to mock.", err);
          setDataError("Gagal memuat Google Sheet (Pastikan Tab Project 'IP', 'MBL' dll ada). Menampilkan Data Mock.");
        }
      }

      // 2. Fallback to Mock Data
      const mockData = generateMockData(filters.year);
      setRawData(mockData);
      setIsUsingSheet(false);
    };

    loadData();
  }, [filters.year]); 

  // Data Processing based on Filters
  useEffect(() => {
    if (rawData.length === 0) return;

    // 1. Filter Records
    const filteredRecords = rawData.filter(record => 
      record.year === filters.year &&
      (filters.month === 'ALL' || record.month === filters.month) &&
      (filters.week === 'ALL' || record.week === filters.week) &&
      (filters.project === 'ALL' || record.project === filters.project)
    );

    // 2. Aggregate for "Project Scores" (Chart 1)
    const projectAgg: Record<string, { total: number; count: number }> = {};
    
    // 3. Aggregate for "Parameter Scores" (Chart 2)
    const paramAgg: Record<string, { total: number; count: number }> = {};
    PARAMETERS.forEach(p => paramAgg[p] = { total: 0, count: 0 });

    // 4. Aggregate for "Road Scores" (Chart 3)
    const roadAgg: { name: string; score: number; project: string }[] = [];

    // 5. Speed Stats (Chart 4) - Modified Logic
    // We separate counts for loaded and empty because valid data points might differ
    const speedAgg: Record<string, { loadedTotal: number; loadedCount: number; emptyTotal: number; emptyCount: number }> = {};

    filteredRecords.forEach(record => {
      // Project Agg
      if (!projectAgg[record.project]) projectAgg[record.project] = { total: 0, count: 0 };
      projectAgg[record.project].total += record.rciScore;
      projectAgg[record.project].count += 1;

      // Parameter Agg
      if (record.parameters) {
        Object.entries(record.parameters).forEach(([param, score]) => {
          if (paramAgg[param]) {
              paramAgg[param].total += score as number;
              paramAgg[param].count += 1;
          }
        });
      }

      // Speed Agg - ONLY count if value > 0 (assuming 0 is missing/invalid)
      if (!speedAgg[record.project]) {
        speedAgg[record.project] = { loadedTotal: 0, loadedCount: 0, emptyTotal: 0, emptyCount: 0 };
      }
      
      if (record.speed.loaded > 0.1) {
        speedAgg[record.project].loadedTotal += record.speed.loaded;
        speedAgg[record.project].loadedCount += 1;
      }
      
      if (record.speed.empty > 0.1) {
        speedAgg[record.project].emptyTotal += record.speed.empty;
        speedAgg[record.project].emptyCount += 1;
      }
    });

    // Road Map Aggregation (Handle unique roads)
    const roadMap: Record<string, { total: number; count: number; project: string; name: string }> = {};
    
    filteredRecords.forEach(record => {
       const key = `${record.project}-${record.roadName}`;
       if (!roadMap[key]) {
         roadMap[key] = { total: 0, count: 0, project: record.project, name: record.roadName };
       }
       roadMap[key].total += record.rciScore;
       roadMap[key].count += 1;
    });
    
    // Convert Road Map to Array
    roadAgg.push(...Object.values(roadMap).map(r => ({
      name: r.name,
      score: r.total / r.count,
      project: r.project
    })));

    // Formatting for Charts
    const projectScores = Object.entries(projectAgg).map(([name, data]) => ({
      name,
      score: parseFloat((data.total / data.count).toFixed(2))
    }));

    const parameterScores = Object.entries(paramAgg).map(([name, data]) => ({
      name,
      score: data.count > 0 ? parseFloat((data.total / data.count).toFixed(2)) : 0
    }));

    const speedStats = Object.entries(speedAgg).map(([name, data]) => ({
      name,
      // If count is 0, return 0 (which chart can treat as no data or we can display as NA in tooltips)
      loaded: data.loadedCount > 0 ? parseFloat((data.loadedTotal / data.loadedCount).toFixed(1)) : 0,
      empty: data.emptyCount > 0 ? parseFloat((data.emptyTotal / data.emptyCount).toFixed(1)) : 0
    }));

    setDashboardData({
      projectScores,
      parameterScores,
      roadScores: roadAgg,
      speedStats
    });
    
    // Reset AI insight when data changes
    setAiInsight("");

  }, [rawData, filters]);

  // --- Handlers ---
  
  const handleGenerateInsight = useCallback(async () => {
    if (!dashboardData) return;
    setIsLoadingAi(true);
    const result = await generateRciInsight(dashboardData, filters);
    setAiInsight(result);
    setIsLoadingAi(false);
  }, [dashboardData, filters]);

  const handleDownloadPdf = () => {
    setIsExporting(true);
    const element = document.getElementById('dashboard-content');
    const opt = {
      margin: 5,
      filename: `BSS-RCI-Dashboard-${filters.year}-${filters.month}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, logging: false },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'landscape' }
    };

    // @ts-ignore
    if (window.html2pdf) {
      // @ts-ignore
      window.html2pdf().set(opt).from(element).save().then(() => {
        setIsExporting(false);
      });
    } else {
      alert("PDF library is loading, please try again in a moment.");
      setIsExporting(false);
    }
  };

  const handleRoadClick = (data: any) => {
    if (!data || !data.name) return;
    const roadName = data.name;
    const project = data.project; // Road chart payload usually includes project

    // Filter data for this specific road and current filters
    const roadRecords = rawData.filter(r => 
        r.roadName === roadName &&
        r.project === project &&
        r.year === filters.year &&
        (filters.month === 'ALL' || r.month === filters.month) &&
        (filters.week === 'ALL' || r.week === filters.week)
    );

    // Aggregate parameters for this road
    const paramAgg: Record<string, { total: number; count: number }> = {};
    PARAMETERS.forEach(p => paramAgg[p] = { total: 0, count: 0 });

    roadRecords.forEach(record => {
         Object.entries(record.parameters).forEach(([param, score]) => {
            if (paramAgg[param]) {
                paramAgg[param].total += score as number;
                paramAgg[param].count += 1;
            }
        });
    });

    const roadParamScores = Object.entries(paramAgg).map(([name, data]) => ({
      name,
      score: data.count > 0 ? parseFloat((data.total / data.count).toFixed(2)) : 0
    }));

    setSelectedRoad(roadName);
    setSelectedRoadData(roadParamScores);
  };

  const closeRoadModal = () => {
    setSelectedRoad(null);
    setSelectedRoadData([]);
  };

  // --- Render Helpers ---

  const getAverageRci = () => {
    if (!dashboardData || dashboardData.projectScores.length === 0) return 0;
    const sum = dashboardData.projectScores.reduce((acc, curr) => acc + curr.score, 0);
    return (sum / dashboardData.projectScores.length).toFixed(2);
  };

  const getCriticalParam = () => {
    if (!dashboardData || dashboardData.parameterScores.length === 0) return { name: '-', score: 0 };
    const sorted = [...dashboardData.parameterScores].sort((a, b) => a.score - b.score);
    return sorted[0];
  };

  const getAverageSpeeds = () => {
    if (!dashboardData || dashboardData.speedStats.length === 0) return { combined: '0.0', loaded: '0.0', empty: '0.0' };
    
    let totalLoaded = 0;
    let loadedCount = 0;
    let totalEmpty = 0;
    let emptyCount = 0;

    dashboardData.speedStats.forEach(stat => {
        if (stat.loaded > 0) {
            totalLoaded += stat.loaded;
            loadedCount += 1;
        }
        if (stat.empty > 0) {
            totalEmpty += stat.empty;
            emptyCount += 1;
        }
    });

    const avgLoaded = loadedCount > 0 ? totalLoaded / loadedCount : 0;
    const avgEmpty = emptyCount > 0 ? totalEmpty / emptyCount : 0;
    const combined = (avgLoaded > 0 && avgEmpty > 0) ? (avgLoaded + avgEmpty) / 2 : (avgLoaded + avgEmpty);

    return {
      loaded: avgLoaded.toFixed(1),
      empty: avgEmpty.toFixed(1),
      combined: combined.toFixed(1)
    };
  };

  if (!dashboardData) return <div className="p-10 text-center text-slate-400">Loading Dashboard...</div>;

  const criticalParam = getCriticalParam();
  const speedAvgs = getAverageSpeeds();

  const getActivePeriodLabel = () => {
    let label = "";
    if (filters.week === 'ALL') label += "All Weeks";
    else label += `Week ${filters.week}`;
    return label;
  };
  
  const getActivePeriodSubtitle = () => {
    let sub = "";
    if (filters.month === 'ALL') sub += "All Months";
    else sub += filters.month;
    sub += ` ${filters.year}`;
    return sub;
  }

  return (
    <div className="min-h-screen bg-slate-900 text-slate-200 p-4 md:p-8 font-sans" id="dashboard-content">
      {/* Header */}
      <header className="mb-8 flex flex-col md:flex-row md:items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight flex items-center gap-3">
            PT. BSS - RCI Dashboard
            {isUsingSheet ? (
              <span className="bg-green-500/20 text-green-400 text-xs px-2 py-1 rounded border border-green-500/50 flex items-center gap-1">
                <Database className="w-3 h-3" /> Live Data
              </span>
            ) : (
               <span className="bg-orange-500/20 text-orange-400 text-xs px-2 py-1 rounded border border-orange-500/50 flex items-center gap-1">
                <Database className="w-3 h-3" /> Mock Data
              </span>
            )}
          </h1>
          <p className="text-slate-400 mt-1">Monitoring Road Condition Index & Safety Metrics</p>
          {dataError && <p className="text-red-400 text-xs mt-1">{dataError}</p>}
        </div>
        
        {/* Buttons - Hidden during PDF generation via data-html2canvas-ignore */}
        <div className="mt-4 md:mt-0 flex gap-2" data-html2canvas-ignore="true">
           <button 
              onClick={handleDownloadPdf}
              disabled={isExporting}
              className="flex items-center gap-2 bg-slate-700 hover:bg-slate-600 text-white px-4 py-2 rounded-lg font-medium transition-all shadow-lg border border-slate-600 disabled:opacity-50"
              title="Download Dashboard as PDF"
           >
              <FileText className="w-4 h-4" />
              {isExporting ? 'Exporting...' : 'PDF Report'}
           </button>

           {process.env.API_KEY ? (
             <button 
                onClick={handleGenerateInsight}
                disabled={isLoadingAi}
                className="flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white px-4 py-2 rounded-lg font-medium transition-all shadow-lg disabled:opacity-50"
             >
                <Cpu className="w-4 h-4" />
                {isLoadingAi ? 'Generating Analysis...' : 'Ask AI Analyst'}
             </button>
           ) : (
             <div className="text-xs text-slate-600 px-3 py-1 border border-slate-700 rounded bg-slate-800">API Key Missing</div>
           )}
        </div>
      </header>

      {/* AI Insight Section */}
      {aiInsight && (
        <div className="mb-8 bg-slate-800/50 border border-purple-500/30 p-6 rounded-xl animate-fade-in relative overflow-hidden">
            <div className="absolute top-0 left-0 w-1 h-full bg-purple-500"></div>
            <h3 className="text-purple-300 font-semibold mb-2 flex items-center gap-2">
                <Cpu className="w-4 h-4"/> AI Executive Summary
            </h3>
            <div className="prose prose-invert prose-sm max-w-none text-slate-300 whitespace-pre-line">
                {aiInsight}
            </div>
        </div>
      )}

      {/* Filter Bar */}
      <FilterBar filters={filters} onFilterChange={setFilters} />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatsCard 
          title="Average RCI" 
          value={getAverageRci()} 
          subtitle="All Selected Projects"
          color={parseFloat(getAverageRci() as string) >= 2.5 ? 'green' : parseFloat(getAverageRci() as string) >= 1.8 ? 'yellow' : 'red'}
          icon={<Activity className="w-5 h-5" />}
        />
        <StatsCard 
          title="Critical Param" 
          value={criticalParam.name} 
          subtitle={`Score: ${criticalParam.score}`}
          color="red"
          highlightSubtitle={true}
          icon={<AlertCircle className="w-5 h-5" />}
        />
        <StatsCard 
          title="Avg Speed (Km/h)" 
          value={speedAvgs.combined} 
          subtitle={`L: ${speedAvgs.loaded} | E: ${speedAvgs.empty}`}
          color="blue"
          icon={<Zap className="w-5 h-5" />}
        />
        <StatsCard 
          title="Active Period" 
          value={getActivePeriodLabel()} 
          subtitle={getActivePeriodSubtitle()}
          color="yellow"
          icon={<AlertTriangle className="w-5 h-5" />}
        />
      </div>

      {/* Main Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Chart 1: Project RCI */}
        <div className="bg-slate-800 p-6 rounded-xl shadow-lg border border-slate-700">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-white flex items-center">
              <Activity className="w-5 h-5 mr-2 text-blue-400" />
              Project RCI Achievement
            </h2>
            <div className="text-xs text-slate-500 px-2 py-1 bg-slate-700 rounded">Target: 2.5</div>
          </div>
          <ProjectRciChart data={dashboardData.projectScores} />
        </div>

        {/* Chart 2: Parameter RCI */}
        <div className="bg-slate-800 p-6 rounded-xl shadow-lg border border-slate-700">
           <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-white flex items-center">
              <AlertTriangle className="w-5 h-5 mr-2 text-yellow-400" />
              Parameter Defect Analysis
            </h2>
            <div className="text-xs text-slate-500 px-2 py-1 bg-slate-700 rounded">Lowest at top</div>
          </div>
          <ParameterRciChart data={dashboardData.parameterScores} />
        </div>

        {/* Chart 3: Road Name RCI */}
        <div className="bg-slate-800 p-6 rounded-xl shadow-lg border border-slate-700">
           <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-white flex items-center">
              <CheckCircle className="w-5 h-5 mr-2 text-green-400" />
              Road Segment Performance
            </h2>
            <span className="text-xs text-blue-300 italic animate-pulse">Click bar for details</span>
          </div>
          <RoadRciChart data={dashboardData.roadScores} onBarClick={handleRoadClick} />
        </div>

        {/* Chart 4: Speed Analysis */}
        <div className="bg-slate-800 p-6 rounded-xl shadow-lg border border-slate-700">
           <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-white flex items-center">
              <Zap className="w-5 h-5 mr-2 text-orange-400" />
              Speed Compliance (Km/h)
            </h2>
             <div className="flex gap-2">
                 <div className="text-xs text-red-300 px-2 py-1 bg-red-900/30 border border-red-800 rounded">Target Loaded: 19</div>
                 <div className="text-xs text-blue-300 px-2 py-1 bg-blue-900/30 border border-blue-800 rounded">Target Empty: 24</div>
             </div>
          </div>
          <SpeedChart data={dashboardData.speedStats} />
        </div>

      </div>

      {/* Detail Modal */}
      {selectedRoad && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
            <div className="bg-slate-800 border border-slate-600 rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
                <div className="flex justify-between items-center p-6 border-b border-slate-700 bg-slate-900/50">
                    <div>
                      <h3 className="text-xl font-bold text-white">{selectedRoad}</h3>
                      <p className="text-slate-400 text-sm mt-1">Detailed Parameter Breakdown</p>
                    </div>
                    <button 
                        onClick={closeRoadModal}
                        className="p-2 hover:bg-slate-700 rounded-lg transition-colors text-slate-400 hover:text-white"
                    >
                        <X className="w-6 h-6" />
                    </button>
                </div>
                <div className="p-6 overflow-y-auto">
                    <ParameterRciChart data={selectedRoadData} />
                </div>
            </div>
        </div>
      )}
      
      <footer className="mt-12 text-center text-slate-600 text-sm">
        &copy; {new Date().getFullYear()} PT. Bina Sarana Sukses. Dashboard System.
      </footer>
    </div>
  );
};

export default App;