import React from 'react';
import { useTheme } from '../../context/ThemeContext'; 

export const BarChart = ({ data, title }) => {
    const { theme } = useTheme();

    if (!data || data.length === 0) {
        return (
            <div className="text-center p-4">
                <h4 className="font-semibold text-lg mb-2 text-gray-800 dark:text-gray-100">{title}</h4>
                <p className="text-gray-500 dark:text-gray-400">No data to display.</p>
            </div>
        );
    }

    const maxValue = Math.max(...data.map(d => d.value), 1);
    const chartHeight = 200;
    const barWidth = 50;
    const barMargin = 20;
    const chartWidth = data.length * (barWidth + barMargin);

    const valueColor = theme === 'dark' ? '#f3f4f6' : '#374151';
    const labelColor = theme === 'dark' ? '#9ca3af' : '#6b7280';

    return (
        <div>
            <h4 className="font-semibold text-lg mb-4 text-center text-gray-800 dark:text-gray-100">{title}</h4>
            <div className="flex justify-center items-end h-[250px] p-4 border-t border-b border-gray-200 dark:border-gray-700">
                <svg width={chartWidth} height={chartHeight} className="overflow-visible">
                    {data.map((item, index) => {
                        const barHeight = (item.value / maxValue) * chartHeight;
                        const x = index * (barWidth + barMargin);
                        return (
                            <g key={index}>
                                <rect
                                    x={x}
                                    y={chartHeight - barHeight}
                                    width={barWidth}
                                    height={barHeight}
                                    fill={item.color || '#3b82f6'}
                                />
                                <text x={x + barWidth / 2} y={chartHeight - barHeight - 10} textAnchor="middle" fill={valueColor} fontSize="16" fontWeight="bold">
                                    {item.value}
                                </text>
                                <text x={x + barWidth / 2} y={chartHeight + 20} textAnchor="middle" fill={labelColor} fontSize="12">
                                    {item.label}
                                </text>
                            </g>
                        );
                    })}
                </svg>
            </div>
        </div>
    );
};