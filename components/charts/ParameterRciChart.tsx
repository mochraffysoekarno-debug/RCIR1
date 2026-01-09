import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

interface ParameterRciChartProps {
  data: { name: string; score: number }[];
}

const ParameterRciChart: React.FC<ParameterRciChartProps> = ({ data }) => {
  // Sort data for better visualization in bar chart
  const sortedData = [...data].sort((a, b) => b.score - a.score);

  const getBarColor = (score: number) => {
    if (score >= 2.5) return '#4ade80';
    if (score >= 1.8) return '#facc15';
    return '#f87171';
  };

  return (
    <div className="h-[350px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          layout="vertical"
          data={sortedData}
          margin={{ top: 5, right: 30, left: 40, bottom: 5 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" horizontal={false} />
          <XAxis type="number" domain={[0, 3]} stroke="#94a3b8" ticks={[0, 1, 2, 3]} />
          <YAxis dataKey="name" type="category" stroke="#94a3b8" width={100} tick={{fontSize: 12}} />
          <Tooltip 
             contentStyle={{ backgroundColor: '#1e293b', borderColor: '#475569', color: '#f1f5f9' }}
             cursor={{ fill: '#334155', opacity: 0.4 }}
          />
          <Bar 
            dataKey="score" 
            name="Index Score" 
            radius={[0, 4, 4, 0]} 
            barSize={20}
            label={{ position: 'right', fill: '#ffffff', fontSize: 12 }}
          >
            {sortedData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={getBarColor(entry.score)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default ParameterRciChart;