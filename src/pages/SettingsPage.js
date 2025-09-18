import React, { useState, useEffect } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../firebase/config';

const settingsDocRef = doc(db, 'settings', 'capacity');

const SettingsPage = () => {
    const [dailyCapacity, setDailyCapacity] = useState(250);
    const [siloCapacity, setSiloCapacity] = useState(50);
    const [loading, setLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        const fetchSettings = async () => {
            try {
                const docSnap = await getDoc(settingsDocRef);
                if (docSnap.exists()) {
                    setDailyCapacity(docSnap.data().dailyLimit || 250);
                    setSiloCapacity(docSnap.data().siloLimit || 50);
                }
            } catch (error) {
                console.error("Error fetching settings:", error);
                alert("Error fetching settings.");
            } finally {
                setLoading(false);
            }
        };
        fetchSettings();
    }, []);

    const handleSaveSettings = async () => {
        setIsSaving(true);
        const capacityValue = Number(dailyCapacity);
        const siloValue = Number(siloCapacity);

        if (isNaN(capacityValue) || isNaN(siloValue) || capacityValue <= 0 || siloValue < 0) {
            alert("Please enter valid numbers.");
            setIsSaving(false);
            return;
        }

        const hourlyTarget = Math.floor(capacityValue / 24);

        try {
            await setDoc(settingsDocRef, {
                dailyLimit: capacityValue,
                hourlyTarget: hourlyTarget,
                siloLimit: siloValue
            });
            alert("Settings saved successfully!");
        } catch (error) {
            console.error("Error saving settings:", error);
            alert("Failed to save settings.");
        } finally {
            setIsSaving(false);
        }
    };

    if (loading) return <div className="p-6 text-gray-800 dark:text-gray-300">Loading settings...</div>;

    return (
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm">
            <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-gray-100">Operations Settings</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">Manage the daily capacity and scheduling parameters for the plant.</p>
            <div className="max-w-md space-y-6">
                <div>
                    <label htmlFor="dailyCapacity" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Total Trucks Capacity per 24 Hours</label>
                    <input type="number" id="dailyCapacity" value={dailyCapacity} onChange={(e) => setDailyCapacity(e.target.value)} className="mt-1 block w-full border border-gray-300 dark:border-gray-600 rounded-md shadow-sm py-2 px-3 bg-white dark:bg-gray-700 dark:text-white focus:ring-blue-500 focus:border-blue-500"/>
                </div>
                <div>
                    <label htmlFor="siloCapacity" className="block text-sm font-medium text-gray-700 dark:text-gray-300">SILO (Bulk/Tbag) Daily Capacity</label>
                    <input type="number" id="siloCapacity" value={siloCapacity} onChange={(e) => setSiloCapacity(e.target.value)} className="mt-1 block w-full border border-gray-300 dark:border-gray-600 rounded-md shadow-sm py-2 px-3 bg-white dark:bg-gray-700 dark:text-white focus:ring-blue-500 focus:border-blue-500"/>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Part of the total daily capacity. Used for scheduling Bulk/Tbag orders.</p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <p className="text-sm font-medium text-gray-600 dark:text-gray-300">Calculated Target per Hour</p>
                    <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">~{Math.floor(Number(dailyCapacity) / 24)} trucks/hour</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">This is the automatic target for the scheduling system.</p>
                </div>
                <div>
                    <button onClick={handleSaveSettings} disabled={isSaving} className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:bg-blue-400 dark:disabled:bg-blue-800 transition-colors">
                        {isSaving ? 'Saving...' : 'Save Settings'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default SettingsPage;