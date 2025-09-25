import React from 'react';

interface ChartProps {
  title: string;
  data: Array<{
    label: string;
    value: number;
    color?: string;
  }>;
  type: 'bar' | 'line' | 'pie';
  className?: string;
}

/**
 * Component Chart đơn giản để hiển thị biểu đồ
 */
const Chart: React.FC<ChartProps> = ({
  title,
  data,
  type,
  className = '',
}) => {
  const maxValue = Math.max(...data.map(item => item.value));

  const renderBarChart = () => (
    <div className="space-y-3">
      {data.map((item, index) => (
        <div key={index} className="flex items-center space-x-3">
          <div className="w-20 text-sm text-gray-600 truncate">
            {item.label}
          </div>
          <div className="flex-1 bg-gray-200 rounded-full h-4 relative">
            <div
              className={`h-4 rounded-full transition-all duration-500 ${
                item.color || 'bg-blue-500'
              }`}
              style={{
                width: `${(item.value / maxValue) * 100}%`,
              }}
            />
          </div>
          <div className="w-16 text-sm font-medium text-gray-900 text-right">
            {item.value.toLocaleString()}
          </div>
        </div>
      ))}
    </div>
  );

  const renderLineChart = () => (
    <div className="relative h-64">
      <svg className="w-full h-full" viewBox="0 0 400 200">
        {/* Grid lines */}
        {[0, 1, 2, 3, 4].map((i) => (
          <line
            key={i}
            x1="40"
            y1={40 + i * 32}
            x2="380"
            y2={40 + i * 32}
            stroke="#e5e7eb"
            strokeWidth="1"
          />
        ))}
        
        {/* Data line */}
        <polyline
          fill="none"
          stroke="#3b82f6"
          strokeWidth="3"
          points={data
            .map((item, index) => {
              const x = 40 + (index * (340 / (data.length - 1)));
              const y = 168 - ((item.value / maxValue) * 128);
              return `${x},${y}`;
            })
            .join(' ')}
        />
        
        {/* Data points */}
        {data.map((item, index) => {
          const x = 40 + (index * (340 / (data.length - 1)));
          const y = 168 - ((item.value / maxValue) * 128);
          return (
            <circle
              key={index}
              cx={x}
              cy={y}
              r="4"
              fill="#3b82f6"
            />
          );
        })}
        
        {/* Labels */}
        {data.map((item, index) => {
          const x = 40 + (index * (340 / (data.length - 1)));
          return (
            <text
              key={index}
              x={x}
              y="190"
              textAnchor="middle"
              className="text-xs fill-gray-600"
            >
              {item.label}
            </text>
          );
        })}
      </svg>
    </div>
  );

  const renderPieChart = () => {
    const total = data.reduce((sum, item) => sum + item.value, 0);
    let currentAngle = 0;
    
    return (
      <div className="flex items-center space-x-8">
        <div className="relative">
          <svg className="w-48 h-48" viewBox="0 0 200 200">
            {data.map((item, index) => {
              const percentage = (item.value / total) * 100;
              const angle = (item.value / total) * 360;
              const startAngle = currentAngle;
              const endAngle = currentAngle + angle;
              
              const x1 = 100 + 80 * Math.cos((startAngle - 90) * Math.PI / 180);
              const y1 = 100 + 80 * Math.sin((startAngle - 90) * Math.PI / 180);
              const x2 = 100 + 80 * Math.cos((endAngle - 90) * Math.PI / 180);
              const y2 = 100 + 80 * Math.sin((endAngle - 90) * Math.PI / 180);
              
              const largeArcFlag = angle > 180 ? 1 : 0;
              
              const pathData = [
                `M 100 100`,
                `L ${x1} ${y1}`,
                `A 80 80 0 ${largeArcFlag} 1 ${x2} ${y2}`,
                'Z'
              ].join(' ');
              
              currentAngle += angle;
              
              const colors = [
                'fill-blue-500',
                'fill-green-500',
                'fill-yellow-500',
                'fill-red-500',
                'fill-purple-500',
                'fill-pink-500',
              ];
              
              return (
                <path
                  key={index}
                  d={pathData}
                  className={item.color || colors[index % colors.length]}
                />
              );
            })}
          </svg>
        </div>
        
        <div className="space-y-2">
          {data.map((item, index) => {
            const percentage = ((item.value / total) * 100).toFixed(1);
            const colors = [
              'bg-blue-500',
              'bg-green-500',
              'bg-yellow-500',
              'bg-red-500',
              'bg-purple-500',
              'bg-pink-500',
            ];
            
            return (
              <div key={index} className="flex items-center space-x-2">
                <div className={`w-3 h-3 rounded-full ${colors[index % colors.length]}`} />
                <span className="text-sm text-gray-700">
                  {item.label}: {item.value.toLocaleString()} ({percentage}%)
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className={`bg-white rounded-lg shadow-md p-6 ${className}`}>
      <h3 className="text-lg font-semibold text-gray-900 mb-4">{title}</h3>
      
      {type === 'bar' && renderBarChart()}
      {type === 'line' && renderLineChart()}
      {type === 'pie' && renderPieChart()}
    </div>
  );
};

export default Chart;
