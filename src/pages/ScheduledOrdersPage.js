import React, { useMemo, useState } from 'react';
import { useOrders } from '../context/OrdersContext';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase/config';

const ORDERS_COLLECTION_PATH = `artifacts/ncc-haulers-apps/public/data/orders`;

const ScheduledOrdersPage = () => {
    const { orders, loading, error } = useOrders();
    const [searchTerm, setSearchTerm] = useState('');

    const scheduledOrders = useMemo(() => {
        return (orders || [])
            .filter(o => o.status === 'Scheduled' && o.scheduledAt)
            .sort((a, b) => (a.scheduledAt?.getTime() || 0) - (b.scheduledAt?.getTime() || 0));
    }, [orders]);

    const filteredOrders = useMemo(() => {
        if (!searchTerm) return scheduledOrders;
        return scheduledOrders.filter(order => 
            order.plateNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            order.hauler?.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [scheduledOrders, searchTerm]);

    const groupedOrders = useMemo(() => {
        return filteredOrders.reduce((acc, order) => {
            const date = order.scheduledAt.toLocaleDateString('en-US', {
                weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
            });
            if (!acc[date]) {
                acc[date] = [];
            }
            acc[date].push(order);
            return acc;
        }, {});
    }, [filteredOrders]);

    const handleCheckIn = async (orderId) => {
        if (window.confirm("Check-in this truck and move to 'For Processing'?")) {
            const orderDocRef = doc(db, ORDERS_COLLECTION_PATH, orderId);
            try {
                await updateDoc(orderDocRef, { status: 'Approved - For Stamping' });
                alert("Truck has been checked-in successfully.");
            } catch (err) {
                console.error("Check-in error: ", err);
                alert("Failed to check-in truck.");
            }
        }
    };
    
    const getScheduleStatus = (scheduleDate) => {
        if (!scheduleDate) return { text: 'No Schedule', color: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200' };
        const now = new Date();
        const diffInMinutes = (scheduleDate.getTime() - now.getTime()) / 60000;

        if (diffInMinutes > 60) return { text: 'Upcoming', color: 'bg-gray-100 text-gray-800 dark:bg-gray-600 dark:text-gray-200' };
        if (diffInMinutes >= -60 && diffInMinutes <= 60) return { text: 'Ready for Check-in', color: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300 animate-pulse' };
        return { text: 'LATE', color: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300' };
    };

    if (loading) return <div className="p-6 text-center text-gray-500 dark:text-gray-400">Loading scheduled orders...</div>;
    if (error) return <div className="p-6 text-red-600 dark:text-red-500">Error: {error}</div>;

    return (
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm">
            <div className="flex flex-wrap justify-between items-center mb-6 gap-4">
                <div>
                    <h2 className="text-2xl font-bold mb-1 text-gray-900 dark:text-gray-100">Scheduled Orders Management</h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Monitor and check-in trucks with a confirmed schedule.</p>
                </div>
                <div className="w-full sm:w-auto">
                    <input 
                        type="text"
                        placeholder="Search by Plate No. or Hauler..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full sm:w-72 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm py-2 px-3 bg-white dark:bg-gray-700 dark:text-white focus:ring-blue-500 focus:border-blue-500"
                    />
                </div>
            </div>
            
            <div className="space-y-8">
                {Object.keys(groupedOrders).length > 0 ? (
                    Object.entries(groupedOrders).map(([dateGroup, ordersInGroup]) => (
                        <div key={dateGroup}>
                            <h3 className="text-lg font-semibold text-blue-800 dark:text-blue-300 bg-blue-50 dark:bg-slate-800 p-3 rounded-t-md border-b border-blue-200 dark:border-blue-700">{dateGroup}</h3>
                            <div className="overflow-x-auto">
                                <table className="min-w-full">
                                    <thead className="bg-gray-50 dark:bg-gray-700">
                                        <tr>
                                            <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Scheduled Time</th>
                                            <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Hauler</th>
                                            <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Plate No.</th>
                                            <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Driver's Name</th>
                                            <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Product</th>
                                            <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Schedule Status</th>
                                            <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                                        {ordersInGroup.map(order => {
                                            const scheduleStatus = getScheduleStatus(order.scheduledAt);
                                            return (
                                                <tr key={order.id} className="text-gray-800 dark:text-gray-300">
                                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-blue-600 dark:text-blue-400">
                                                        {order.scheduledAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap text-sm">{order.hauler}</td>
                                                    <td className="px-6 py-4 whitespace-nowrap text-sm">{order.plateNumber}</td>
                                                    <td className="px-6 py-4 whitespace-nowrap text-sm">{order.driverName}</td>
                                                    <td className="px-6 py-4 whitespace-nowrap text-sm">{order.product}</td>
                                                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                                                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${scheduleStatus.color}`}>
                                                            {scheduleStatus.text}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                                        <button 
                                                            onClick={() => handleCheckIn(order.id)} 
                                                            className="bg-green-500 hover:bg-green-600 text-white font-bold py-2 px-4 rounded-md disabled:bg-gray-400 dark:disabled:bg-gray-600"
                                                            disabled={scheduleStatus.text === 'Upcoming'}
                                                        >
                                                            Check-In
                                                        </button>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="text-center py-16 text-gray-500 dark:text-gray-400">
                        <p className="font-semibold">No trucks are currently scheduled.</p>
                        <p className="text-sm">New orders from the customer app will appear here.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ScheduledOrdersPage;