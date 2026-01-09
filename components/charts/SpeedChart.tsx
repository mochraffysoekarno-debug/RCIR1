import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';

interface SpeedChartProps {
  data: { name: string; loaded: number; empty: number }[];
}

// Jarum Speedometer Custom
const Needle = ({ value, max, cx, cy, iR, oR, color }: any) => {
  const totalAngle = 180;
  const angle = 180 - (value / max) * totalAngle;
  const rad = (angle * Math.PI) / 180;
  const length = (iR + 2 * oR) / 3;
  const sin = Math.sin(rad);
  const cos = Math.cos(rad);
  const r = 5;
  const x0 = cx;
  const y0 = cy;
  const xba = x0 + r * sin;
  const yba = y0 - r * cos;
  const xbb = x0 - r * sin;
  const ybb = y0 + r * cos;
  const xp = x0 + length * cos;
  const yp = y0 - length * sin;

  return (
    <g>
      <circle cx={x0} cy={y0} r={r} fill="#e2e8f0" stroke="none" />
      <path d={`M${xba} ${yba}L${xbb} ${ybb} L${xp} ${yp} L${xba} ${yba}`} stroke="none" fill={color} />
    </g>
  );
};

const Gauge = ({ title, value, target, max, color }: { title: string, value: number, target: number, max: number, color: string }) => {
  const isAchieved = value >= target;
  const gaugeColor = isAchieved ? color : '#ef4444'; // Use Red if target not met
  
  // Data for background track and value arc
  const data = [
    { value: value, color: gaugeColor },
    { value: max - value, color: '#334155' } // Slate-700 for empty part
  ];

  return (
    <div className="flex flex-col items-center justify-center relative h-[200px] w-full">
      <h3 className="text-slate-300 font-medium mb-1 absolute top-0">{title}</h3>
      <div className="w-full h-full -mt-4">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              dataKey="value"
              startAngle={180}
              endAngle={0}
              data={data}
              cx="50%"
              cy="75%"
              innerRadius="60%"
              outerRadius="90%"
              stroke="none"
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            {/* Custom Needle */}
            <Needle value={value} max={max} cx="50%" cy="75%" iR={80} oR={140} color="#f8fafc" />
          </PieChart>
        </ResponsiveContainer>
      </div>
      
      {/* Labels positioned absolutely to center properly in the semi-circle */}
      <div className="absolute bottom-6 flex flex-col items-center">
        <span className={`text-3xl font-bold ${isAchieved ? 'text-white' : 'text-red-400'}`}>
          {value.toFixed(1)} <span className="text-sm font-normal text-slate-400">km/h</span>
        </span>
        <span className="text-xs text-slate-500 mt-1 bg-slate-800/80 px-2 py-1 rounded border border-slate-700">
          Target: &gt;{target} km/h
        </span>
      </div>
    </div>
  );
};

const SpeedChart: React.FC<SpeedChartProps> = ({ data }) => {
  if (!data || data.length === 0) return <div>No Data</div>;

  // Calculate Averages
  const avgLoaded = data.reduce((acc, curr) => acc + curr.loaded, 0) / data.length;
  const avgEmpty = data.reduce((acc, curr) => acc + curr.empty, 0) / data.length;

  return (
    <div className="h-full w-full flex flex-col">
      {/* Top Section: Speedometers */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        <Gauge 
          title="Avg Loaded Speed" 
          value={avgLoaded} 
          target={19} 
          max={40} 
          color="#3b82f6" // Blue
        />
        <Gauge 
          title="Avg Empty Speed" 
          value={avgEmpty} 
          target={24} 
          max={50} 
          color="#10b981" // Green
        />
      </div>

      {/* Bottom Section: Breakdown List */}
      <div className="flex-1 overflow-y-auto pr-2 max-h-[120px]">
        <table className="w-full text-xs text-left text-slate-400">
          <thead className="text-slate-500 bg-slate-700/50 sticky top-0">
            <tr>
              <th className="px-2 py-1 rounded-l">Project</th>
              <th className="px-2 py-1">Loaded (Target 19)</th>
              <th className="px-2 py-1 rounded-r">Empty (Target 24)</th>
            </tr>
          </thead>
          <tbody>
            {data.map((item, idx) => (
              <tr key={idx} className="border-b border-slate-700/50 hover:bg-slate-700/30 transition-colors">
                <td className="px-2 py-2 font-medium text-slate-300">{item.name}</td>
                <td className="px-2 py-2">
                  <span className={`${item.loaded >= 19 ? 'text-blue-400' : 'text-red-400 font-bold'}`}>
                    {item.loaded.toFixed(1)}
                  </span>
                </td>
                <td className="px-2 py-2">
                  <span className={`${item.empty >= 24 ? 'text-green-400' : 'text-red-400 font-bold'}`}>
                    {item.empty.toFixed(1)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default SpeedChart;