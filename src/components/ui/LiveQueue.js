import React from 'react';

export const LiveQueue = ({ orders, title, onHoldClick, onResumeClick }) => {
    if (!orders || orders.length === 0) {
        return (
            <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 h-full flex flex-col">
                <h3 className="font-semibold text-lg mb-4 flex-shrink-0 text-gray-900 dark:text-gray-100">{title}</h3>
                <div className="text-center py-8 flex-grow flex items-center justify-center">
                    <p className="text-gray-500 dark:text-gray-400">The queue is empty.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 h-full flex flex-col">
            <h3 className="font-semibold text-lg mb-4 flex-shrink-0 text-gray-900 dark:text-gray-100">{title}</h3>
            <div className="space-y-3 overflow-y-auto pr-2">
                {orders.map((order, index) => {
                    const isNowServing = title.toLowerCase().includes('parking') && index === 0;
                    
                    const getQueueItemClasses = () => {
                        if (order.isPriority) return 'bg-yellow-50 dark:bg-yellow-900/50 border-yellow-500';
                        if (isNowServing) return 'bg-green-50 dark:bg-green-900/50 border-green-500 shadow-md';
                        return 'bg-gray-50 dark:bg-gray-700/50 border-gray-300 dark:border-gray-600';
                    };
                    
                    const getQueueNumberClasses = () => {
                         if (order.isPriority) return 'text-yellow-600 dark:text-yellow-400';
                         if (isNowServing) return 'text-green-600 dark:text-green-400';
                         return 'text-gray-600 dark:text-gray-300';
                    };

                    return (
                        <div key={order.id} className={`p-4 rounded-lg border-l-4 transition-all duration-300 ${getQueueItemClasses()}`}>
                            <div className="flex items-center justify-between">
                                <div className="flex items-center">
                                    <span className={`text-xl font-bold w-8 text-center ${getQueueNumberClasses()}`}>
                                        #{index + 1}
                                    </span>
                                    <div className="ml-4">
                                        <p className="font-bold text-gray-800 dark:text-gray-100">{order.plateNumber}</p>
                                        <p className="text-sm text-gray-500 dark:text-gray-400">{order.driverName}</p>
                                    </div>
                                </div>
                                
                                <div className="flex items-center gap-2 flex-shrink-0">
                                    {order.isPriority && (
                                        <span className="text-xs font-semibold text-yellow-800 dark:text-yellow-200 bg-yellow-200 dark:bg-yellow-900/50 px-2 py-0.5 rounded-full">
                                            PRIORITY
                                        </span>
                                    )}
                                    {onResumeClick && (
                                        <button onClick={() => onResumeClick(order)} className="bg-green-500 hover:bg-green-600 text-white text-xs font-bold py-1 px-3 rounded-md">
                                            Resume
                                        </button>
                                    )}
                                    {onHoldClick && (
                                         <button onClick={() => onHoldClick(order)} title="Place this truck on hold" className="p-2 bg-yellow-500 hover:bg-yellow-600 text-white rounded-full">
                                             <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9 9a1 1 0 00-1 1v4a1 1 0 102 0v-4a1 1 0 00-1-1zm2-1a1 1 0 011-1h.01a1 1 0 110 2H12a1 1 0 01-1-1z" clipRule="evenodd" /></svg>
                                         </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};