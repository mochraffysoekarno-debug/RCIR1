import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

interface RoadRciChartProps {
  data: { name: string; score: number; project: string }[];
  onBarClick?: (data: any) => void;
}

const RoadRciChart: React.FC<RoadRciChartProps> = ({ data, onBarClick }) => {
    // Limit to top/bottom 15 if there are too many roads to prevent clutter
    const displayData = data.length > 15 ? data.slice(0, 15) : data;

    const getBarColor = (score: number) => {
        if (score >= 2.5) return '#4ade80';
        if (score >= 1.8) return '#facc15';
        return '#f87171';
    };

    return (
        <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
                <BarChart
                    data={displayData}
                    margin={{ top: 20, right: 30, left: 0, bottom: 55 }}
                >
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                    <XAxis 
                        dataKey="name" 
                        stroke="#94a3b8" 
                        angle={-45} 
                        textAnchor="end" 
                        interval={0}
                        height={60}
                        tick={{fontSize: 10}}
                    />
                    <YAxis stroke="#94a3b8" domain={[0, 3]} ticks={[0, 1, 2, 3]} />
                    <Tooltip 
                         contentStyle={{ backgroundColor: '#1e293b', borderColor: '#475569', color: '#f1f5f9' }}
                         cursor={{ fill: '#334155', opacity: 0.4 }}
                         formatter={(value: number, name: string, props: any) => {
                             return [value.toFixed(2), `RCI (${props.payload.project})`];
                         }}
                    />
                    <Bar 
                        dataKey="score" 
                        name="RCI Score" 
                        radius={[4, 4, 0, 0]}
                        label={{ position: 'top', fill: '#ffffff', fontSize: 10 }}
                        onClick={(data) => onBarClick && onBarClick(data)}
                        cursor="pointer"
                    >
                         {displayData.map((entry, index) => (
                            <Cell 
                                key={`cell-${index}`} 
                                fill={getBarColor(entry.score)} 
                                className="hover:opacity-80 transition-opacity cursor-pointer"
                            />
                        ))}
                    </Bar>
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
};

export default RoadRciChart;