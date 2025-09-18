import React from 'react';

export const StatCard = ({ title, stats, icon, colorClass = 'text-gray-800' }) => {
    const [shift1, shift2, shift3] = stats || [0, 0, 0];
    
    return (
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-5 flex items-center space-x-4">
            <div className={`p-3 rounded-full bg-gray-100 dark:bg-gray-700 ${colorClass}`}>
                <div className="h-8 w-8">
                    {icon}
                </div>
            </div>
            <div>
                <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400">{title}</h4>
                <div className="mt-2 flex items-baseline space-x-4">
                    <div>
                        <p className={`text-2xl font-bold ${colorClass}`}>{shift1}</p>
                        <p className="text-xs text-gray-400 dark:text-gray-500">1st Shift</p>
                    </div>
                    <div>
                        <p className={`text-2xl font-bold ${colorClass}`}>{shift2}</p>
                        <p className="text-xs text-gray-400 dark:text-gray-500">2nd Shift</p>
                    </div>
                    <div>
                        <p className={`text-2xl font-bold ${colorClass}`}>{shift3}</p>
                        <p className="text-xs text-gray-400 dark:text-gray-500">3rd Shift</p>
                    </div>
                </div>
            </div>
        </div>
    );
};