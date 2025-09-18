import React, { useState, useMemo } from 'react';
import { useOrders } from '../context/OrdersContext';
import { DateFilterComponent } from '../components/ui/DateFilterComponent';
import { StatCard } from '../components/ui/StatCards';
import { BarChart } from '../components/ui/BarChart';
import { CSVLink } from 'react-csv';

const ProductionIcon = () => ( <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"> <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10.5 11.25h3M12 15V5.25m-4.5 0h9" /> </svg> );
const TrucksServedIcon = () => ( <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"> <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /> </svg> );
const TrucksWaitingIcon = () => ( <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"> <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" /> </svg> );

const AnalyticsPage = () => {
    const { orders, loading, error } = useOrders();
    const [dateRange, setDateRange] = useState({ startDate: new Date(), endDate: new Date() });

    const filteredOrders = useMemo(() => {
        if (!dateRange.startDate || !dateRange.endDate) { return []; }
        const start = new Date(dateRange.startDate);
        start.setHours(0, 0, 0, 0);
        const end = new Date(dateRange.endDate);
        end.setHours(23, 59, 59, 999);
        return orders.filter(o => {
            if (!o.dateRegistered) return false;
            const orderTime = o.dateRegistered.getTime();
            return orderTime >= start.getTime() && orderTime <= end.getTime();
        });
    }, [orders, dateRange]);

    const getShift = (date) => {
        if (!date) return null;
        const hour = new Date(date).getHours();
        if (hour >= 0 && hour < 8) return '1st Shift';
        if (hour >= 8 && hour < 16) return '2nd Shift';
        return '3rd Shift';
    };
    
    const isBulkProduct = (productName = '') => {
        const upperCaseName = productName.toUpperCase();
        return upperCaseName.includes('BULK') || upperCaseName.includes('TONNER');
    };

    const shiftData = useMemo(() => {
        return filteredOrders.reduce((acc, order) => {
            const shift = getShift(order.dateRegistered);
            if (!shift) return acc;
            if (!acc[shift]) {
                acc[shift] = { totalBags: 0, totalBulks: 0, truckCount: 0 };
            }
            const quantity = Number(order.quantity) || 0;
            if (isBulkProduct(order.product)) {
                acc[shift].totalBulks += quantity;
            } else {
                acc[shift].totalBags += quantity;
            }
            acc[shift].truckCount += 1;
            return acc;
        }, {});
    }, [filteredOrders]);

    const totalProductionByShift = useMemo(() => {
        const totals = { '1st Shift': 0, '2nd Shift': 0, '3rd Shift': 0 };
        filteredOrders.forEach(order => {
            const shift = getShift(order.dateRegistered);
            if (shift && !isBulkProduct(order.product)) {
                totals[shift] += Number(order.quantity) || 0;
            }
        });
        return [totals['1st Shift'], totals['2nd Shift'], totals['3rd Shift']];
    }, [filteredOrders]);

    const totalTrucksServedByShift = useMemo(() => {
        const totals = { '1st Shift': 0, '2nd Shift': 0, '3rd Shift': 0 };
        filteredOrders.filter(o => o.status === 'Order Completed').forEach(order => {
            const shift = getShift(order.dateRegistered);
            if (shift) {
                totals[shift] += 1;
            }
        });
        return [totals['1st Shift'], totals['2nd Shift'], totals['3rd Shift']];
    }, [filteredOrders]);

    const totalTrucksWaitingByShift = useMemo(() => {
        const totals = { '1st Shift': 0, '2nd Shift': 0, '3rd Shift': 0 };
        filteredOrders.filter(o => o.status && o.status !== 'Order Completed').forEach(order => {
            const shift = getShift(order.dateRegistered);
            if (shift) {
                totals[shift] += 1;
            }
        });
        return [totals['1st Shift'], totals['2nd Shift'], totals['3rd Shift']];
    }, [filteredOrders]);
    
    const shifts = ['1st Shift', '2nd Shift', '3rd Shift'];
    const grandTotal = useMemo(() => shifts.reduce((total, shift) => total + (shiftData[shift]?.totalBags || 0) + (shiftData[shift]?.totalBulks || 0), 0), [shiftData, shifts]);

    const trucksServedChartData = useMemo(() => [
        { label: '1st Shift', value: totalTrucksServedByShift[0], color: '#60a5fa' },
        { label: '2nd Shift', value: totalTrucksServedByShift[1], color: '#3b82f6' },
        { label: '3rd Shift', value: totalTrucksServedByShift[2], color: '#1d4ed8' },
    ], [totalTrucksServedByShift]);
    
    const productionChartData = useMemo(() => [
        { label: '1st Shift', value: totalProductionByShift[0], color: '#4ade80' },
        { label: '2nd Shift', value: totalProductionByShift[1], color: '#22c55e' },
        { label: '3rd Shift', value: totalProductionByShift[2], color: '#16a34a' },
    ], [totalProductionByShift]);

    const csvHeaders = [
        { label: "Date Registered", key: "dateRegistered" }, { label: "Time Registered", key: "timeRegistered" }, { label: "Shift", key: "shift" }, { label: "Hauler", key: "hauler" }, { label: "Plate No.", key: "plateNumber" }, { label: "Driver's Name", key: "driverName" }, { label: "Material Desc.", key: "product" }, { label: "Quantity", key: "quantity" }, { label: "Status", key: "status" }, { label: "P.O. #", key: "poNumber" }, { label: "S.O. #", key: "soNumber" },
    ];

    const csvData = useMemo(() => {
        return filteredOrders.map(order => ({
            dateRegistered: order.dateRegistered ? order.dateRegistered.toLocaleDateString('en-US') : 'N/A',
            timeRegistered: order.dateRegistered ? order.dateRegistered.toLocaleTimeString('en-US') : 'N/A',
            shift: getShift(order.dateRegistered) || 'N/A',
            hauler: order.hauler || '', plateNumber: order.plateNumber || '', driverName: order.driverName || '', product: order.product || '', quantity: order.quantity || 0, status: order.status || '', poNumber: order.poNumber || '', soNumber: order.soNumber || '',
        }));
    }, [filteredOrders]);

    const ShiftPreviewCard = ({ shiftName }) => {
        const data = shiftData[shiftName] || { totalBags: 0, totalBulks: 0, truckCount: 0 };
        const shiftTotal = data.totalBags + data.totalBulks;
        return (
            <div>
                <h4 className="font-bold text-gray-700 dark:text-gray-200">{shiftName}</h4>
                <div className="grid grid-cols-3 gap-2 mt-2 text-center">
                    <div className="bg-gray-100 dark:bg-gray-700 p-2 rounded"><p className="text-xs text-gray-500 dark:text-gray-400">TOTAL BAGS</p><p className="font-bold text-lg text-gray-800 dark:text-gray-100">{data.totalBags}</p></div>
                    <div className="bg-gray-100 dark:bg-gray-700 p-2 rounded"><p className="text-xs text-gray-500 dark:text-gray-400">TOTAL BULKS</p><p className="font-bold text-lg text-gray-800 dark:text-gray-100">{data.totalBulks}</p></div>
                    <div className="bg-gray-200 dark:bg-gray-600 p-2 rounded"><p className="text-xs text-gray-500 dark:text-gray-400">{shiftName} TOTAL</p><p className="font-bold text-lg text-gray-800 dark:text-gray-100">{shiftTotal}</p></div>
                </div>
            </div>
        );
    };

    if (loading) return <div className="p-6 text-gray-800 dark:text-gray-300">Loading analytics data, please wait...</div>;
    if (error) return <div className="p-6 text-red-600 dark:text-red-500">Error: {error}</div>;

    return (
        <div className="space-y-6">
            <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
                <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-gray-100">Filter Data</h2>
                <div className="flex flex-wrap justify-between items-center gap-4">
                    <DateFilterComponent onFilterChange={setDateRange} />
                    <CSVLink
                        data={csvData}
                        headers={csvHeaders}
                        filename={`NCC_Report_${new Date().toISOString().slice(0, 10)}.csv`}
                        className="px-4 py-2 text-sm font-semibold text-white bg-emerald-600 rounded-md hover:bg-emerald-700 flex items-center gap-2"
                        target="_blank"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                        </svg>
                        Export to CSV
                    </CSVLink>
                </div>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                <StatCard title="Total Production (Bags)" stats={totalProductionByShift} icon={<ProductionIcon />} colorClass="text-blue-600" />
                <StatCard title="Total Trucks Served" stats={totalTrucksServedByShift} icon={<TrucksServedIcon />} colorClass="text-green-600" />
                <StatCard title="Total Trucks Waiting" stats={totalTrucksWaitingByShift} icon={<TrucksWaitingIcon />} colorClass="text-yellow-600" />
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
                    <BarChart data={trucksServedChartData} title="Total Trucks Served per Shift" />
                </div>
                <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
                    <BarChart data={productionChartData} title="Total Production (Bags) per Shift" />
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
                    <h3 className="font-semibold text-lg mb-4 text-gray-900 dark:text-gray-100">Orders Preview</h3>
                    <div className="space-y-4">
                        <ShiftPreviewCard shiftName="1st Shift" />
                        <ShiftPreviewCard shiftName="2nd Shift" />
                        <ShiftPreviewCard shiftName="3rd Shift" />
                    </div>
                    <div className="text-right mt-4 font-bold text-xl text-gray-900 dark:text-gray-100">GRAND TOTAL: {grandTotal}</div>
                </div>
                <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
                    <h3 className="font-semibold text-lg mb-4 text-gray-900 dark:text-gray-100">Number of Trucks</h3>
                    <div className="space-y-3">
                        {shifts.map(shift => (<div key={shift} className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-700 rounded"><span className="font-medium text-gray-600 dark:text-gray-300">{shift}</span><span className="font-bold text-lg text-gray-900 dark:text-gray-100">{shiftData[shift]?.truckCount || 0}</span></div>))}
                        <div className="flex justify-between items-center p-3 bg-gray-200 dark:bg-gray-600 rounded mt-4"><span className="font-bold text-gray-800 dark:text-gray-100">TOTAL TRUCKS</span><span className="font-bold text-xl text-gray-900 dark:text-gray-100">{shifts.reduce((total, shift) => total + (shiftData[shift]?.truckCount || 0), 0)}</span></div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AnalyticsPage;