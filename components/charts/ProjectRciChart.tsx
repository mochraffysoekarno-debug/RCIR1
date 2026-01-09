import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';

interface ProjectRciChartProps {
  data: { name: string; score: number }[];
}

const ProjectRciChart: React.FC<ProjectRciChartProps> = ({ data }) => {
  const getBarColor = (score: number) => {
    if (score >= 2.5) return '#4ade80'; // Green
    if (score >= 1.8) return '#facc15'; // Yellow
    return '#f87171'; // Red
  };

  return (
    <div className="h-[350px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 20, right: 30, left: 0, bottom: 5 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
          <XAxis dataKey="name" stroke="#94a3b8" />
          <YAxis stroke="#94a3b8" domain={[0, 3]} ticks={[0, 1, 2, 3]} label={{ value: 'Index (1-3)', angle: -90, position: 'insideLeft', fill: '#94a3b8' }} />
          <Tooltip 
            contentStyle={{ backgroundColor: '#1e293b', borderColor: '#475569', color: '#f1f5f9' }}
            cursor={{ fill: '#334155', opacity: 0.4 }}
          />
          <Legend />
          <Bar 
            dataKey="score" 
            name="RCI Score" 
            radius={[4, 4, 0, 0]}
            label={{ position: 'top', fill: '#ffffff', fontSize: 12, fontWeight: 'bold' }}
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={getBarColor(entry.score)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default ProjectRciChart;