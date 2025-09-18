import React from 'react';

// Helper function to calculate waiting time and check if overdue
const calculateWaitingTime = (startTime) => {
    if (!startTime) return { text: '', isOverdue: false };
    
    const now = new Date();
    const start = startTime.toDate();
    const diffInMinutes = Math.floor((now - start) / 60000);

    // Ituturing na "overdue" kung 60 minuto o higit pa
    const isOverdue = diffInMinutes >= 60; 

    if (diffInMinutes < 1) return { text: 'Just arrived', isOverdue: false };
    if (diffInMinutes < 60) return { text: `${diffInMinutes} min(s)`, isOverdue: false };
    
    const hours = Math.floor(diffInMinutes / 60);
    const minutes = diffInMinutes % 60;
    return { text: `${hours} hr ${minutes} min(s)`, isOverdue: true };
};


export const QueueColumn = ({ title, orders, highlightFirst = false }) => {
    
    // We need a separate state for the live update of the timers
    const [, setTick] = React.useState(0);
    React.useEffect(() => {
        const timerId = setInterval(() => setTick(tick => tick + 1), 60000); // Update every minute
        return () => clearInterval(timerId);
    }, []);

    return (
        <div className="bg-black bg-opacity-20 rounded-lg p-4 flex flex-col h-full">
            <h3 className="font-semibold text-lg border-b border-blue-700 pb-2 mb-4 flex-shrink-0">{title}</h3>
            <div className="space-y-3 overflow-y-auto pr-2">
                {orders.length > 0 ? orders.map((order, index) => {
                    const waitingTime = calculateWaitingTime(order.createdAt);
                    return (
                        <div key={order.id} className={`p-3 rounded-md transition-all duration-300 ${highlightFirst && index === 0 ? 'bg-yellow-500 ring-4 ring-yellow-300' : 'bg-blue-800'}`}>
                            <div className="flex justify-between items-start">
                                <div>
                                    <p className={`font-bold ${highlightFirst && index === 0 ? 'text-black' : 'text-white'}`}>{index + 1}. {order.plateNumber}</p>
                                    <p className={`text-xs ${highlightFirst && index === 0 ? 'text-gray-800' : 'text-blue-300'}`}>{order.hauler}</p>
                                </div>
                                <span className={`text-sm font-semibold px-2 py-0.5 rounded-full ${highlightFirst && index === 0 ? 'bg-black text-white' : 'bg-yellow-500 text-yellow-900'}`}>{order.status}</span>
                            </div>
                             {/* --- ITO YUNG BAGONG PRODUCT DETAILS --- */}
                            <p className={`text-xs mt-1 italic ${highlightFirst && index === 0 ? 'text-gray-700' : 'text-blue-300'}`}>
                                {order.product}
                            </p>
                            {/* --- ITO YUNG BAGONG TIMER NA MAY ALERT --- */}
                            <p className={`text-xs mt-2 text-right font-semibold ${waitingTime.isOverdue ? 'text-red-400 animate-pulse' : (highlightFirst && index === 0 ? 'text-gray-900' : 'text-blue-200')}`}>
                                Waiting for: {waitingTime.text}
                            </p>
                        </div>
                    );
                }) : <p className="text-center text-blue-300 py-8">Queue is empty.</p>}
            </div>
        </div>
    );
};

