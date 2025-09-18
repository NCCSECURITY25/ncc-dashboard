import React, { useState, useEffect } from 'react';
// --- BAGONG DAGDAG: Import para sa DatePicker ---
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';

export const DateFilterComponent = ({ onFilterChange }) => {
    const [filterType, setFilterType] = useState('daily');
    const [customDates, setCustomDates] = useState({ start: new Date(), end: new Date() }); // Gumagamit na ng Date objects
    const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
    
    const years = Array.from({ length: new Date().getFullYear() - 1949 }, (_, i) => 1950 + i).reverse();
    const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

    // --- Walang binago sa logic ng useEffect. Napakaganda na nito. ---
    useEffect(() => {
        let startDate, endDate;
        switch (filterType) {
            case 'daily':
                startDate = new Date();
                endDate = new Date();
                break;
            case 'weekly':
                startDate = new Date();
                startDate.setDate(startDate.getDate() - startDate.getDay());
                endDate = new Date(startDate);
                endDate.setDate(startDate.getDate() + 6);
                break;
            case 'monthly':
                startDate = new Date(selectedYear, selectedMonth, 1);
                endDate = new Date(selectedYear, selectedMonth + 1, 0);
                break;
            case 'yearly':
                startDate = new Date(selectedYear, 0, 1);
                endDate = new Date(selectedYear, 11, 31);
                break;
            case 'custom':
                if (customDates.start && customDates.end) {
                    startDate = new Date(customDates.start);
                    endDate = new Date(customDates.end);
                }
                break;
            default:
                startDate = new Date();
                endDate = new Date();
        }
        if (startDate && endDate) {
            onFilterChange({ startDate, endDate });
        }
    }, [filterType, customDates, selectedMonth, selectedYear, onFilterChange]);

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
                {['daily', 'weekly', 'monthly', 'yearly', 'custom'].map(f => (
                    <button key={f} onClick={() => setFilterType(f)} className={`px-4 py-2 text-sm font-medium rounded-md ${filterType === f ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}>{f.charAt(0).toUpperCase() + f.slice(1)}</button>
                ))}
            </div>
            
            {/* --- Walang binago sa Monthly at Yearly filters --- */}
            {filterType === 'monthly' && (
                <div className="flex flex-wrap gap-4 items-center">
                    <select value={selectedMonth} onChange={e => setSelectedMonth(parseInt(e.target.value))} className="border border-gray-300 rounded-md py-2 px-3">{months.map((m, i) => <option key={m} value={i}>{m}</option>)}</select>
                    <select value={selectedYear} onChange={e => setSelectedYear(parseInt(e.target.value))} className="border border-gray-300 rounded-md py-2 px-3">{years.map(y => <option key={y} value={y}>{y}</option>)}</select>
                </div>
            )}
            {filterType === 'yearly' && (
                <div className="flex flex-wrap gap-4 items-center">
                    <select value={selectedYear} onChange={e => setSelectedYear(parseInt(e.target.value))} className="border border-gray-300 rounded-md py-2 px-3">{years.map(y => <option key={y} value={y}>{y}</option>)}</select>
                </div>
            )}

            {/* --- ITO ANG IN-UPGRADE NATIN --- */}
            {filterType === 'custom' && (
                <div className="flex flex-wrap gap-4 items-center bg-gray-50 p-4 rounded-lg">
                     <div>
                        <label className="text-sm font-medium text-gray-600 mr-2">From:</label>
                        <DatePicker
                            selected={customDates.start}
                            onChange={(date) => setCustomDates(d => ({ ...d, start: date }))}
                            selectsStart
                            startDate={customDates.start}
                            endDate={customDates.end}
                            className="w-36 border border-gray-300 rounded-md shadow-sm py-2 px-3"
                        />
                    </div>
                    <div>
                        <label className="text-sm font-medium text-gray-600 mr-2">To:</label>
                        <DatePicker
                            selected={customDates.end}
                            onChange={(date) => setCustomDates(d => ({ ...d, end: date }))}
                            selectsEnd
                            startDate={customDates.start}
                            endDate={customDates.end}
                            minDate={customDates.start}
                            className="w-36 border border-gray-300 rounded-md shadow-sm py-2 px-3"
                        />
                    </div>
                </div>
            )}
        </div>
    );
};