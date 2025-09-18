import React, { useState, useEffect, useMemo } from 'react';

const formatDate = (dateValue) => {
    if (!dateValue) return '';
    if (dateValue && typeof dateValue.toDate === 'function') {
        return dateValue.toDate().toLocaleString('en-US', {
            year: 'numeric', month: 'short', day: 'numeric',
            hour: '2-digit', minute: '2-digit', hour12: true
        });
    }
    if (typeof dateValue === 'string') { return dateValue; }
    return 'Invalid Date';
};

const statusTransitions = {
    'Order Received': ['For Approval'],
    'For Approval': ['Approved - For Stamping', 'In Queue - Outside', 'In Queue - Parking'],
    'Approved - For Stamping': ['In Queue - Outside', 'In Queue - Parking'],
    'In Queue - Outside': ['In Queue - Parking'],
    'In Queue - Parking': ['Called for Weigh-In'],
    'Called for Weigh-In': ['At Weigh-In'],
    'At Weigh-In': ['Proceed to Loading Area'],
    'Proceed to Loading Area': ['Loading Cement'],
    'Loading Cement': ['At Weigh-Out'],
    'At Weigh-Out': ['For Final Checks'],
    'For Final Checks': ['Cleared for Exit'],
    'Cleared for Exit': ['Order Completed'],
    'Order Completed': []
};

export const EditOrderModal = ({ order, onClose, onSave }) => {
    const [formData, setFormData] = useState(order);

    useEffect(() => { setFormData(order); }, [order]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSaveChanges = () => { onSave(formData); };
    
    const availableStatusOptions = useMemo(() => {
        const currentStatus = order.status;
        const nextSteps = statusTransitions[currentStatus] || [];
        if (!nextSteps.includes(currentStatus)) {
            return [currentStatus, ...nextSteps];
        }
        return [currentStatus, ...nextSteps.filter(s => s !== currentStatus)];
    }, [order.status]);

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
            <div className="bg-white dark:bg-gray-800 p-8 rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
                <h2 className="text-2xl font-bold mb-6 text-gray-900 dark:text-gray-100">Edit Order: {order.driverName} - {order.plateNumber}</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                    {/* Left Column */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Hauler / Company Name</label>
                        <input type="text" name="hauler" value={formData.hauler || ''} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-white"/>

                        <label className="mt-4 block text-sm font-medium text-gray-700 dark:text-gray-300">Plate No.</label>
                        <input type="text" name="plateNumber" value={formData.plateNumber || ''} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-white"/>

                        <label className="mt-4 block text-sm font-medium text-gray-700 dark:text-gray-300">CP # ng Driver</label>
                        <input type="text" name="driverCp" value={formData.driverCp || ''} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-white"/>

                        <label className="mt-4 block text-sm font-medium text-gray-700 dark:text-gray-300">P.O. Number</label>
                        <input type="text" name="poNumber" value={formData.poNumber || ''} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-white"/>

                        <label className="mt-4 block text-sm font-medium text-gray-700 dark:text-gray-300">DR No.</label>
                        <input type="text" name="drNo" value={formData.drNo || ''} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-white"/>

                        <label className="mt-4 block text-sm font-medium text-gray-700 dark:text-gray-300">Queuing Time</label>
                        <input type="text" value={formatDate(formData.queuingTime)} readOnly className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 bg-gray-100 dark:bg-gray-600 dark:border-gray-500 dark:text-gray-400 cursor-not-allowed"/>
                    </div>

                    {/* Right Column */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Trucking</label>
                        <input type="text" name="trucking" value={formData.trucking || ''} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-white"/>

                        <label className="mt-4 block text-sm font-medium text-gray-700 dark:text-gray-300">Driver's Name</label>
                        <input type="text" name="driverName" value={formData.driverName || ''} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-white"/>
                        
                        <label className="mt-4 block text-sm font-medium text-gray-700 dark:text-gray-300">Destination</label>
                        <input type="text" name="destination" value={formData.destination || ''} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-white"/>
                        
                        <label className="mt-4 block text-sm font-medium text-gray-700 dark:text-gray-300">S.O. Number / Fox Slip</label>
                        <input type="text" name="soNumber" value={formData.soNumber || ''} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-white"/>

                        <label className="mt-4 block text-sm font-medium text-gray-700 dark:text-gray-300">Status</label>
                        <select name="status" value={formData.status || ''} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-white">
                            {availableStatusOptions.map(statusOption => (
                                <option key={statusOption} value={statusOption}>{statusOption}</option>
                            ))}
                        </select>

                        <label className="mt-4 block text-sm font-medium text-gray-700 dark:text-gray-300">Weigh-Out Time</label>
                        <input type="text" value={formatDate(formData.weighOutTime)} readOnly className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 bg-gray-100 dark:bg-gray-600 dark:border-gray-500 dark:text-gray-400 cursor-not-allowed"/>
                    </div>
                </div>

                <div className="mt-4">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Shift Withdrawn</label>
                    <input type="text" value={formData.shiftWithdrawn || ''} readOnly className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 bg-gray-100 dark:bg-gray-600 dark:border-gray-500 dark:text-gray-400 cursor-not-allowed"/>
                </div>

                <div className="mt-8 flex justify-end space-x-4">
                    <button onClick={onClose} className="bg-gray-200 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-200 dark:hover:bg-gray-500">Cancel</button>
                    <button onClick={handleSaveChanges} className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700">Save Changes</button>
                </div>
            </div>
        </div>
    );
};