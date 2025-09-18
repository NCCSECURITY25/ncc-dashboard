import React from 'react';

const StatusBadge = ({ status }) => {
    const colors = {
        'Order Received': 'bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-300',
        'For Approval': 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300',
        'Approved - For Stamping': 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-300',
        'In Queue - Outside': 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
        'In Queue - Parking': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
        'Called for Weigh-In': 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
        'At Weigh-In': 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900 dark:text-cyan-300',
        'Proceed to Loading Area': 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
        'Loading Cement': 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
        'At Weigh-Out': 'bg-sky-100 text-sky-800 dark:bg-sky-900 dark:text-sky-300',
        'For Final Checks': 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300',
        'Cleared for Exit': 'bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-300',
        'Order Completed': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
        'On Hold - Maintenance': 'bg-gray-200 text-gray-800 dark:bg-gray-600 dark:text-gray-200',
    };
    return <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${colors[status] || 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'}`}>{status}</span>;
};

export const OrdersTable = ({ orders, onEditClick, onStatusUpdate, isIncoming = false }) => {
    const formatTimestampCell = (ts) => ts && typeof ts.toDate === 'function' ? ts.toDate().toLocaleString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }) : (ts || '-');
    const tableHeaders = isIncoming 
        ? ['Date Registered', 'Time Registered', 'Hauler', 'Plate No.', "Driver's Name", 'Status', 'Action'] 
        : ['Date Registered', 'Time Registered', 'Hauler', 'Plate No.', "Driver's Name", 'Material Desc.', 'QTY', 'Status', 'Action'];

    const ActionButton = ({ onClick, text, color }) => (
        <button onClick={onClick} className={`px-2 py-1 text-xs text-white ${color} rounded hover:opacity-80 transition-opacity`}>
            {text}
        </button>
    );

    return (
        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-700 sticky top-0 z-10">
                <tr>
                    {tableHeaders.map(h => <th key={h} className="px-6 py-3 text-left text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">{h}</th>)}
                </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {orders.length > 0 ? orders.map((order) => {
                    return (
                        <tr key={order.id} className="text-gray-800 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/50">
                            <td className="px-6 py-4 whitespace-nowrap text-sm">{order.dateRegistered?.toLocaleDateString()}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm">{formatTimestampCell(order.createdAt)}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm">{order.hauler}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm">{order.plateNumber}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm">{order.driverName}</td>
                            {!isIncoming && <>
                                <td className="px-6 py-4 whitespace-nowrap text-sm">{order.product}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm">{order.quantity}</td>
                            </>}
                            <td className="px-6 py-4 whitespace-nowrap text-sm"><StatusBadge status={order.status} /></td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                                {order.status === 'For Approval' && <ActionButton onClick={() => onStatusUpdate(order.id, 'Approved - For Stamping')} text="Approve" color="bg-green-500" />}
                                {order.status === 'Approved - For Stamping' && <ActionButton onClick={() => onStatusUpdate(order.id, 'In Queue - Parking')} text="In Queue" color="bg-yellow-500" />}
                                {order.status === 'In Queue - Outside' && <ActionButton onClick={() => onStatusUpdate(order.id, 'In Queue - Parking')} text="Park Inside" color="bg-yellow-500" />}
                                {order.status === 'In Queue - Parking' && <ActionButton onClick={() => onStatusUpdate(order.id, 'Called for Weigh-In')} text="Call Weigh-In" color="bg-blue-500" />}
                                {order.status === 'Called for Weigh-In' && <ActionButton onClick={() => onStatusUpdate(order.id, 'At Weigh-In')} text="At Weigh-In" color="bg-cyan-500" />}
                                {order.status === 'At Weigh-In' && <ActionButton onClick={() => onStatusUpdate(order.id, 'Proceed to Loading Area')} text="Go to Loading" color="bg-blue-500" />}
                                {order.status === 'Proceed to Loading Area' && <ActionButton onClick={() => onStatusUpdate(order.id, 'Loading Cement')} text="Start Loading" color="bg-blue-600" />}
                                {order.status === 'Loading Cement' && <ActionButton onClick={() => onStatusUpdate(order.id, 'At Weigh-Out')} text="Go to Weigh-Out" color="bg-sky-500" />}
                                {order.status === 'At Weigh-Out' && <ActionButton onClick={() => onStatusUpdate(order.id, 'For Final Checks')} text="Final Check" color="bg-orange-500" />}
                                {order.status === 'For Final Checks' && <ActionButton onClick={() => onStatusUpdate(order.id, 'Cleared for Exit')} text="Clear Exit" color="bg-teal-500" />}
                                {order.status === 'Cleared for Exit' && <ActionButton onClick={() => onStatusUpdate(order.id, 'Order Completed')} text="Complete" color="bg-gray-700" />}
                                
                                <button onClick={() => onEditClick(order)} className="text-indigo-600 hover:text-indigo-900 dark:text-indigo-400 dark:hover:text-indigo-300">Edit</button>
                            </td>
                        </tr>
                    );
                }) : (
                    <tr>
                        <td colSpan={tableHeaders.length} className="text-center py-10 text-gray-500 dark:text-gray-400">No active orders found.</td>
                    </tr>
                )}
            </tbody>
        </table>
    );
};