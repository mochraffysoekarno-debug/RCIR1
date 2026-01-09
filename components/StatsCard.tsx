import React from 'react';

interface StatsCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  trend?: 'up' | 'down' | 'neutral';
  color?: string;
  icon?: React.ReactNode;
  highlightSubtitle?: boolean;
}

const StatsCard: React.FC<StatsCardProps> = ({ 
  title, 
  value, 
  subtitle, 
  color = "blue", 
  icon,
  highlightSubtitle = false 
}) => {
  const colorClasses = {
    blue: "text-blue-400",
    green: "text-green-400",
    red: "text-red-400",
    yellow: "text-yellow-400",
    orange: "text-orange-400",
  };

  const selectedColor = colorClasses[color as keyof typeof colorClasses] || "text-white";

  return (
    <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 shadow-sm flex flex-col justify-between h-full relative overflow-hidden group hover:border-slate-600 transition-colors">
      <div className="flex justify-between items-start">
        <h3 className="text-slate-400 text-sm uppercase tracking-wider font-semibold z-10">{title}</h3>
        {icon && (
          <div className={`p-2 rounded-lg bg-slate-700/50 ${selectedColor} z-10`}>
            {icon}
          </div>
        )}
      </div>
      
      <div className="mt-3 z-10">
        <div className={`text-2xl font-bold break-words ${highlightSubtitle ? 'text-white' : selectedColor}`}>
          {value}
        </div>
        {subtitle && (
          <p className={`text-sm mt-1 font-medium ${highlightSubtitle ? selectedColor : 'text-slate-500'}`}>
            {subtitle}
          </p>
        )}
      </div>

      {/* Subtle background glow based on color */}
      <div className={`absolute -right-6 -bottom-6 w-24 h-24 rounded-full opacity-5 blur-2xl z-0 ${
        color === 'red' ? 'bg-red-500' : 
        color === 'green' ? 'bg-green-500' : 
        color === 'blue' ? 'bg-blue-500' : 'bg-yellow-500'
      }`}></div>
    </div>
  );
};

export default StatsCard;