import React, { useMemo, useState } from 'react';
import { useOrders } from '../context/OrdersContext';
import { DateFilterComponent } from '../components/ui/DateFilterComponent';
import { OrdersTable } from '../components/ui/OrdersTable';
import { CSVLink } from 'react-csv';
import copy from 'copy-to-clipboard';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';

const ReportsPage = () => {
    const { orders, loading, error } = useOrders();
    
    const [dateRange, setDateRange] = useState({ startDate: new Date(), endDate: new Date() });
    const [reportDate, setReportDate] = useState(new Date());
    const [reportShift, setReportShift] = useState('1st');

    const inventoryData = useMemo(() => {
        if (!orders) return { waiting: 0, serving: 0, total: 0, breakdown: {} };
        const activeOrders = orders.filter(o => o.status !== 'Order Completed');
        const servingStatuses = ['At Weigh-In', 'Loading Cement', 'At Weigh-Out', 'For Final Checks'];
        const breakdown = activeOrders.reduce((acc, order) => {
            const product = order.product || 'Unknown Product';
            acc[product] = (acc[product] || 0) + 1;
            return acc;
        }, {});
        const serving = activeOrders.filter(o => servingStatuses.includes(o.status)).length;
        const waiting = activeOrders.length - serving;
        return { waiting, serving, total: activeOrders.length, breakdown };
    }, [orders]);

    const handleCopyInventoryReport = () => {
        const now = new Date();
        const shiftTimes = { '1st': '0730H', '2nd': '1530H', '3rd': '2330H' };
        const hour = now.getHours();
        const minutes = now.getMinutes();
        let currentShift = '3rd shift';
        if (hour < 7 || (hour === 7 && minutes < 30)) { currentShift = '1st shift'; } 
        else if (hour < 15 || (hour === 15 && minutes < 30)) { currentShift = '2nd shift'; }
        let reportText = `Subject: Submission of closing production report @${shiftTimes[currentShift.split(' ')[0]]}\n\n`;
        reportText += `Good day Sir/Ma'am remaining no. of registered CHT as ending of ${currentShift} - ${inventoryData.total}, listed as follows;\n`;
        Object.entries(inventoryData.breakdown).forEach(([product, count]) => {
            const productName = product.replace(/ - \d+ KGS/g, '');
            reportText += `${productName} - ${count < 10 ? '0' : ''}${count}\n`;
        });
        reportText += `\nServing - ${inventoryData.serving}\nWaiting - ${inventoryData.waiting}\n\nTotal - ${inventoryData.total}\n\nThank you po.`;
        if (copy(reportText)) { alert('Inventory report copied to clipboard!'); } 
        else { alert('Failed to copy report.'); }
    };

    const historicalShiftData = useMemo(() => {
        if (!orders) return { production: 0, trucksServed: 0, grandTotal: 0 };
        const selectedDate = new Date(reportDate);
        const shiftTimings = {
            '1st': { start: { h: 23, m: 30, dayOffset: -1 }, end: { h: 7, m: 29, s: 59, dayOffset: 0 } },
            '2nd': { start: { h: 7, m: 30, dayOffset: 0 }, end: { h: 15, m: 29, s: 59, dayOffset: 0 } },
            '3rd': { start: { h: 15, m: 30, dayOffset: 0 }, end: { h: 23, m: 29, s: 59, dayOffset: 0 } }
        };
        const timing = shiftTimings[reportShift];
        const startDate = new Date(selectedDate);
        startDate.setDate(startDate.getDate() + timing.start.dayOffset);
        startDate.setHours(timing.start.h, timing.start.m, 0, 0);
        const endDate = new Date(selectedDate);
        endDate.setDate(endDate.getDate() + timing.end.dayOffset);
        endDate.setHours(timing.end.h, timing.end.m, timing.end.s, 999);
        
        const ordersInShift = orders.filter(o => {
            if (o.status !== 'Order Completed') return false;
            const completionTime = o.dateWithdrawn?.toDate() || o.createdAt?.toDate();
            if (!completionTime) return false;
            return completionTime.getTime() >= startDate.getTime() && completionTime.getTime() <= endDate.getTime();
        });
        
        const production = ordersInShift.reduce((sum, order) => sum + (Number(order.quantity) || 0), 0);
        const trucksServed = ordersInShift.length;
        const grandTotal = orders
            .filter(o => {
                const completionTime = o.dateWithdrawn?.toDate() || o.createdAt?.toDate();
                return completionTime && completionTime.getTime() <= endDate.getTime()
            })
            .reduce((sum, order) => sum + (Number(order.quantity) || 0), 0);
        return { production, trucksServed, grandTotal };
    }, [orders, reportDate, reportShift]);
    
    const handleCopyProductionReport = () => {
        const reportText = `${reportShift} shift production is ${historicalShiftData.production.toLocaleString()} cb in ${historicalShiftData.trucksServed} trucks served.\n` +
                          `Total production as of this shift - ${historicalShiftData.grandTotal.toLocaleString()} cb.`;
        if (copy(reportText)) { alert('Production report copied to clipboard!'); } 
        else { alert('Failed to copy report.'); }
    };

    const twentyFourHourData = useMemo(() => {
        if (!orders) return { shifts: {}, totalProduction: 0, totalTrucks: 0, grandTotal: 0 };
        const selectedDate = new Date(reportDate);
        
        const getShiftForTime = (date) => {
            const hour = date.getHours(); const minutes = date.getMinutes();
            if (hour < 7 || (hour === 7 && minutes < 30)) return '1st';
            if (hour < 15 || (hour === 15 && minutes < 30)) return '2nd';
            return '3rd';
        };

        const firstShiftStart = new Date(selectedDate);
        firstShiftStart.setDate(firstShiftStart.getDate() - 1);
        firstShiftStart.setHours(23, 30, 0, 0);
        
        const thirdShiftEnd = new Date(selectedDate);
        thirdShiftEnd.setHours(23, 29, 59, 999);

        const completedIn24H = orders.filter(o => {
            if (o.status !== 'Order Completed') return false;
            const completionTime = o.dateWithdrawn?.toDate() || o.createdAt?.toDate();
            if (!completionTime) return false;
            return completionTime >= firstShiftStart && completionTime <= thirdShiftEnd;
        });

        const shiftSummary = { '1st': { production: 0, trucks: 0 }, '2nd': { production: 0, trucks: 0 }, '3rd': { production: 0, trucks: 0 } };
        
        completedIn24H.forEach(order => {
            const completionTime = order.dateWithdrawn?.toDate() || order.createdAt?.toDate(); 
            if(completionTime){
                const shift = getShiftForTime(completionTime);
                if (shift) {
                    shiftSummary[shift].production += (Number(order.quantity) || 0);
                    shiftSummary[shift].trucks += 1;
                }
            }
        });

        const totalProduction = Object.values(shiftSummary).reduce((sum, s) => sum + s.production, 0);
        const totalTrucks = Object.values(shiftSummary).reduce((sum, s) => sum + s.trucks, 0);
        const grandTotal = orders
            .filter(o => {
                const completionTime = o.dateWithdrawn?.toDate() || o.createdAt?.toDate();
                return completionTime && completionTime.getTime() <= thirdShiftEnd.getTime()
            })
            .reduce((sum, order) => sum + (Number(order.quantity) || 0), 0);

        return { shifts: shiftSummary, totalProduction, totalTrucks, grandTotal };
    }, [orders, reportDate]);

    const handleCopy24HReport = () => {
        let reportText = `Good evening Sir 24Hours production as of ${reportDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}.\n\n`;
        reportText += `1st shift - ${twentyFourHourData.shifts['1st'].production.toLocaleString()}\n`;
        reportText += `2nd shift - ${twentyFourHourData.shifts['2nd'].production.toLocaleString()}\n`;
        reportText += `3rd shift - ${twentyFourHourData.shifts['3rd'].production.toLocaleString()}\n`;
        reportText += `${twentyFourHourData.totalProduction.toLocaleString()} bags - ${twentyFourHourData.totalTrucks} CHT\n\n`;
        reportText += `Grand Total - ${twentyFourHourData.grandTotal.toLocaleString()} cb\n\n`;
        reportText += `Thank you po.`;
        if(copy(reportText)) { alert('24-Hour Summary Report copied to clipboard!');}
        else { alert('Failed to copy report.'); }
    };
    
    const filteredOrdersForTable = useMemo(() => {
        if (!orders || !dateRange.startDate || !dateRange.endDate) return [];
        const start = new Date(dateRange.startDate); start.setHours(0, 0, 0, 0);
        const end = new Date(dateRange.endDate); end.setHours(23, 59, 59, 999);
        return orders.filter(o => {
            if (!o.dateRegistered) return false;
            const orderTime = o.dateRegistered.getTime();
            return orderTime >= start.getTime() && orderTime <= end.getTime();
        });
    }, [orders, dateRange]);

    const csvHeadersForTable = [ { label: "Date Registered", key: "dateRegistered" }, { label: "Time Registered", key: "timeRegistered" }, { label: "Hauler", key: "hauler" }, { label: "Trucking", key: "trucking" }, { label: "Plate No.", key: "plateNumber" }, { label: "Driver's Name", key: "driverName" }, { label: "CP #", key: "driverCp" }, { label: "Destination", key: "destination" }, { label: "P.O. #", key: "poNumber" }, { label: "S.O. #", key: "soNumber" }, { label: "DR No.", key: "drNo" }, { label: "Material Desc.", key: "product" }, { label: "QTY", key: "quantity" }, { label: "Status", key: "status" } ];
    const csvDataForTable = useMemo(() => {
        return filteredOrdersForTable.map(order => ({ ...order, dateRegistered: order.dateRegistered ? order.dateRegistered.toLocaleDateString('en-US') : 'N/A', timeRegistered: order.dateRegistered ? order.dateRegistered.toLocaleTimeString('en-US') : 'N/A' }));
    }, [filteredOrdersForTable]);


    if (loading) return <div className="p-6 text-gray-800 dark:text-gray-300">Loading reports...</div>;
    if (error) return <div className="p-6 text-red-500 dark:text-red-400">Error: {error}</div>;

    return (
        <div className="space-y-8">
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm">
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Real-Time Truck Inventory</h2>
                    <button onClick={handleCopyInventoryReport} className="px-4 py-2 text-sm font-semibold text-white bg-green-600 rounded-md hover:bg-green-700">Copy Inventory Report</button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
                    <div className="bg-blue-50 dark:bg-slate-700 p-4 rounded-lg">
                        <p className="text-sm text-blue-700 dark:text-blue-300">Total Active Trucks</p>
                        <p className="text-3xl font-bold text-blue-900 dark:text-blue-200">{inventoryData.total}</p>
                    </div>
                    <div className="bg-yellow-50 dark:bg-slate-700 p-4 rounded-lg">
                        <p className="text-sm text-yellow-700 dark:text-yellow-300">Currently Waiting</p>
                        <p className="text-3xl font-bold text-yellow-900 dark:text-yellow-200">{inventoryData.waiting}</p>
                    </div>
                    <div className="bg-green-50 dark:bg-slate-700 p-4 rounded-lg">
                        <p className="text-sm text-green-700 dark:text-green-300">Currently Serving</p>
                        <p className="text-3xl font-bold text-green-900 dark:text-green-200">{inventoryData.serving}</p>
                    </div>
                </div>
                <div className="mt-6">
                    <h3 className="font-semibold text-gray-700 dark:text-gray-300">Breakdown by Product:</h3>
                    <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 text-sm">
                        {Object.entries(inventoryData.breakdown).map(([product, count]) => (
                            <div key={product} className="flex justify-between p-2 bg-gray-50 dark:bg-gray-700 rounded">
                                <span className="text-gray-600 dark:text-gray-300">{product}</span>
                                <span className="font-bold text-gray-900 dark:text-white">{count}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm">
                <div className="flex flex-wrap justify-between items-center mb-4 gap-4">
                    <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Historical Shift Report</h2>
                    <div className="flex items-center gap-4">
                        <DatePicker 
                            selected={reportDate} 
                            onChange={(date) => setReportDate(date)} 
                            className="w-36 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm py-2 px-3 bg-white dark:bg-gray-700 dark:text-white"
                        />
                        <select 
                            value={reportShift} 
                            onChange={e => setReportShift(e.target.value)} 
                            className="border border-gray-300 dark:border-gray-600 rounded-md py-2 px-3 bg-white dark:bg-gray-700 dark:text-white"
                        >
                            <option value="1st">1st Shift</option>
                            <option value="2nd">2nd Shift</option>
                            <option value="3rd">3rd Shift</option>
                        </select>
                        <button onClick={handleCopyProductionReport} className="px-4 py-2 text-sm font-semibold text-white bg-green-600 rounded-md hover:bg-green-700">Copy Production Report</button>
                    </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
                    <div className="bg-blue-50 dark:bg-slate-700 p-4 rounded-lg">
                        <p className="text-sm text-blue-700 dark:text-blue-300">Production for Selected Shift</p>
                        <p className="text-3xl font-bold text-blue-900 dark:text-blue-200">{historicalShiftData.production.toLocaleString()}</p>
                    </div>
                    <div className="bg-green-50 dark:bg-slate-700 p-4 rounded-lg">
                        <p className="text-sm text-green-700 dark:text-green-300">Trucks Served in Shift</p>
                        <p className="text-3xl font-bold text-green-900 dark:text-green-200">{historicalShiftData.trucksServed}</p>
                    </div>
                    <div className="bg-gray-100 dark:bg-gray-600 p-4 rounded-lg">
                        <p className="text-sm text-gray-700 dark:text-gray-300">Grand Total (as of shift end)</p>
                        <p className="text-3xl font-bold text-gray-900 dark:text-gray-200">{historicalShiftData.grandTotal.toLocaleString()}</p>
                    </div>
                </div>
            </div>
            
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm">
                <div className="flex flex-wrap justify-between items-center mb-4 gap-4">
                    <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">24-Hour Production Summary</h2>
                    <div className="flex items-center gap-4">
                        <DatePicker 
                            selected={reportDate} 
                            onChange={(date) => setReportDate(date)} 
                            className="w-48 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm py-2 px-3 bg-gray-100 dark:bg-gray-700 dark:text-gray-300" 
                            dateFormat="MMMM d, yyyy" 
                            disabled
                        />
                        <button onClick={handleCopy24HReport} className="px-4 py-2 text-sm font-semibold text-white bg-green-600 rounded-md hover:bg-green-700">Copy 24H Report</button>
                    </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                        <h4 className="font-bold text-gray-700 dark:text-gray-300">1st Shift</h4>
                        <p className="text-2xl font-bold text-gray-900 dark:text-white">{twentyFourHourData.shifts['1st'].production.toLocaleString()} bags</p>
                        <p className="text-sm text-gray-500 dark:text-gray-400">{twentyFourHourData.shifts['1st'].trucks} trucks served</p>
                    </div>
                    <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                        <h4 className="font-bold text-gray-700 dark:text-gray-300">2nd Shift</h4>
                        <p className="text-2xl font-bold text-gray-900 dark:text-white">{twentyFourHourData.shifts['2nd'].production.toLocaleString()} bags</p>
                        <p className="text-sm text-gray-500 dark:text-gray-400">{twentyFourHourData.shifts['2nd'].trucks} trucks served</p>
                    </div>
                    <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                        <h4 className="font-bold text-gray-700 dark:text-gray-300">3rd Shift</h4>
                        <p className="text-2xl font-bold text-gray-900 dark:text-white">{twentyFourHourData.shifts['3rd'].production.toLocaleString()} bags</p>
                        <p className="text-sm text-gray-500 dark:text-gray-400">{twentyFourHourData.shifts['3rd'].trucks} trucks served</p>
                    </div>
                    <div className="bg-blue-100 dark:bg-blue-900/60 p-4 rounded-lg text-blue-900 dark:text-blue-200">
                        <h4 className="font-bold">24-Hour Total</h4>
                        <p className="text-3xl font-extrabold">{twentyFourHourData.totalProduction.toLocaleString()} bags</p>
                        <p className="font-semibold">{twentyFourHourData.totalTrucks} trucks served</p>
                    </div>
                </div>
            </div>

            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm">
                <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-gray-100">Overall Orders Report</h2>
                <DateFilterComponent onFilterChange={setDateRange} />
                <div className="mt-6">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200">Summary: <span className="text-blue-600 dark:text-blue-400">{filteredOrdersForTable.length} Orders Found</span></h3>
                        <CSVLink data={csvDataForTable} headers={csvHeadersForTable} filename={`overall-orders-report-${new Date().toISOString().slice(0, 10)}.csv`} className="px-4 py-2 text-sm font-semibold text-white bg-emerald-600 rounded-md hover:bg-emerald-700 flex items-center gap-2">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                            Export to CSV
                        </CSVLink>
                    </div>
                    <div className="h-[70vh] overflow-auto border border-gray-200 dark:border-gray-700 rounded-lg">
                        <OrdersTable orders={filteredOrdersForTable} onEditClick={() => {}} onStatusUpdate={() => {}} />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ReportsPage;