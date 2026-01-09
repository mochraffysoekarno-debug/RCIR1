import React from 'react';
import { FilterState, MONTHS, PROJECTS, ProjectName } from '../types';
import { Filter, Calendar, MapPin, Clock } from 'lucide-react';

interface FilterBarProps {
  filters: FilterState;
  onFilterChange: (newFilters: FilterState) => void;
}

const FilterBar: React.FC<FilterBarProps> = ({ filters, onFilterChange }) => {
  
  const handleChange = (key: keyof FilterState, value: string | number) => {
    onFilterChange({ ...filters, [key]: value });
  };

  const years = [2025, 2026];
  const weeks = [1, 2, 3, 4, 5];

  return (
    <div className="bg-slate-800 p-4 rounded-xl shadow-lg border border-slate-700 mb-6 flex flex-wrap gap-4 items-center">
      <div className="flex items-center text-slate-300 mr-2 font-semibold">
        <Filter className="w-5 h-5 mr-2" />
        Filters
      </div>

      {/* Year */}
      <div className="flex flex-col">
        <label className="text-xs text-slate-400 mb-1 flex items-center"><Calendar className="w-3 h-3 mr-1"/> Tahun</label>
        <select 
          value={filters.year} 
          onChange={(e) => handleChange('year', parseInt(e.target.value))}
          className="bg-slate-900 text-white text-sm rounded-lg border border-slate-600 focus:ring-blue-500 focus:border-blue-500 block w-24 p-2"
        >
          {years.map(y => <option key={y} value={y}>{y}</option>)}
        </select>
      </div>

      {/* Month */}
      <div className="flex flex-col">
        <label className="text-xs text-slate-400 mb-1 flex items-center"><Calendar className="w-3 h-3 mr-1"/> Bulan</label>
        <select 
          value={filters.month} 
          onChange={(e) => handleChange('month', e.target.value)}
          className="bg-slate-900 text-white text-sm rounded-lg border border-slate-600 focus:ring-blue-500 focus:border-blue-500 block w-32 p-2"
        >
          <option value="ALL">All Months</option>
          {MONTHS.map(m => <option key={m} value={m}>{m}</option>)}
        </select>
      </div>

      {/* Week */}
      <div className="flex flex-col">
        <label className="text-xs text-slate-400 mb-1 flex items-center"><Clock className="w-3 h-3 mr-1"/> Week</label>
        <select 
          value={filters.week} 
          onChange={(e) => handleChange('week', e.target.value === 'ALL' ? 'ALL' : parseInt(e.target.value))}
          className="bg-slate-900 text-white text-sm rounded-lg border border-slate-600 focus:ring-blue-500 focus:border-blue-500 block w-24 p-2"
        >
          <option value="ALL">All Weeks</option>
          {weeks.map(w => <option key={w} value={w}>{w}</option>)}
        </select>
      </div>

      {/* Project */}
      <div className="flex flex-col">
        <label className="text-xs text-slate-400 mb-1 flex items-center"><MapPin className="w-3 h-3 mr-1"/> Project</label>
        <select 
          value={filters.project} 
          onChange={(e) => handleChange('project', e.target.value as ProjectName | 'ALL')}
          className="bg-slate-900 text-white text-sm rounded-lg border border-slate-600 focus:ring-blue-500 focus:border-blue-500 block w-32 p-2"
        >
          <option value="ALL">All Projects</option>
          {PROJECTS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>
    </div>
  );
};

export default FilterBar;