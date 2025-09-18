import React, { useState, useEffect, useMemo } from 'react';
import { useOrders } from '../context/OrdersContext';
import { QueueColumn } from '../components/ui/QueueColumn';

const DigitalDisplayPage = () => {
    const { orders, loading, error } = useOrders();
    const [currentTime, setCurrentTime] = useState(new Date());

    useEffect(() => {
        const timerId = setInterval(() => setCurrentTime(new Date()), 1000);
        return () => clearInterval(timerId);
    }, []);

    const sortByTimestamp = (a, b) => (a.createdAt?.toMillis() || 0) - (b.createdAt?.toMillis() || 0);

    const isBulkProduct = (productName = '') => {
        const upperCaseName = productName.toUpperCase();
        return upperCaseName.includes('BULK') || upperCaseName.includes('TONNER');
    };

    const waitingOutsideOrders = useMemo(() => 
        (orders || []).filter(o => o.status === 'In Queue - Outside').sort(sortByTimestamp), [orders]);

    const parkingQueueOrders = useMemo(() =>
        (orders || []).filter(o => ['In Queue - Parking', 'Called for Weigh-In', 'At Weigh-In'].includes(o.status)).sort(sortByTimestamp), [orders]);
    
    const packhouseQueueOrders = useMemo(() =>
        (orders || []).filter(o => ['Proceed to Loading Area', 'Loading Cement'].includes(o.status) && !isBulkProduct(o.product)).sort(sortByTimestamp), [orders]);

    const siloQueueOrders = useMemo(() =>
        (orders || []).filter(o => ['Proceed to Loading Area', 'Loading Cement'].includes(o.status) && isBulkProduct(o.product)).sort(sortByTimestamp), [orders]);

    const nextForWeighIn = parkingQueueOrders.length > 0 ? parkingQueueOrders[0] : null;
    
    const recentlyCompleted = useMemo(() =>
        (orders || []).filter(o => o.status === 'Order Completed')
                      .sort((a, b) => (b.dateWithdrawn?.toMillis() || 0) - (a.dateWithdrawn?.toMillis() || 0))
                      .slice(0, 8), 
        [orders]);


    if (loading) {
        return <div className="bg-blue-900 text-white min-h-screen flex items-center justify-center"><h1 className="text-4xl font-bold animate-pulse">Loading Live Data...</h1></div>;
    }
    
    if (error) {
        return <div className="bg-blue-900 text-white min-h-screen flex items-center justify-center"><h1 className="text-4xl font-bold text-red-500">Error Fetching Data.</h1></div>;
    }

    return (
        <div className="bg-blue-900 text-white min-h-screen p-4 sm:p-6 font-sans flex flex-col">
            <header className="text-center mb-4 flex-shrink-0">
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-wider uppercase">NCC Security Dashboard</h1>
                <p className="text-lg sm:text-xl text-blue-300">
                    {currentTime.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
                    <span className="font-mono text-2xl block sm:inline sm:ml-4">{currentTime.toLocaleTimeString('en-US')}</span>
                </p>
            </header>

            {nextForWeighIn && (
                <div className="bg-green-500 text-white p-3 rounded-lg text-center shadow-lg animate-pulse flex-shrink-0 my-4">
                    <h2 className="text-lg font-bold uppercase tracking-wider">Next for Weigh-In</h2>
                    <p className="text-3xl font-black">{nextForWeighIn.plateNumber}</p>
                    <p className="text-md">{nextForWeighIn.hauler}</p>
                </div>
            )}
            
            <main className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 flex-grow">
                <QueueColumn title={`Waiting Outside (${waitingOutsideOrders.length})`} orders={waitingOutsideOrders} />
                <QueueColumn title={`Parking Queue (${parkingQueueOrders.length})`} orders={parkingQueueOrders} highlightFirst={true} />
                <QueueColumn title={`Packhouse Queue (${packhouseQueueOrders.length})`} orders={packhouseQueueOrders} highlightFirst={true} />
                <QueueColumn title={`SILO 5 & 11 Queue (${siloQueueOrders.length})`} orders={siloQueueOrders} highlightFirst={true}/>
            </main>

            {recentlyCompleted.length > 0 && (
                 <footer className="bg-gray-800 bg-opacity-30 p-4 rounded-lg mt-4 flex-shrink-0">
                    <h3 className="text-sm font-bold uppercase text-blue-300 mb-2">Recently Completed</h3>
                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-4">
                        {recentlyCompleted.map(order => {
                            const completionTime = order.dateWithdrawn?.toDate();
                            return (
                                <div key={order.id} className="text-center bg-black bg-opacity-20 p-2 rounded-md">
                                    <p className="font-bold text-lg text-green-300">{order.plateNumber}</p>
                                    <p className="text-xs text-blue-300">
                                        { completionTime ? completionTime.toLocaleTimeString('en-US', {hour: '2-digit', minute:'2-digit'}) : 'N/A' }
                                    </p>
                                </div>
                            );
                        })}
                    </div>
                </footer>
            )}
        </div>
    );
};

export default DigitalDisplayPage;