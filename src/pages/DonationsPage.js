import React, { useState, useEffect, useMemo } from 'react';
import { collection, query, addDoc, serverTimestamp, orderBy, limit, startAfter, getDocs, where } from 'firebase/firestore';
import { db } from '../firebase/config';
import { toWords } from 'number-to-words';
import { CSVLink } from 'react-csv';

const FormInput = ({ label, name, ...props }) => (
    <div>
        <label htmlFor={name} className="block text-sm font-medium text-gray-700 dark:text-gray-300">{label}</label>
        <input id={name} name={name} {...props} className="mt-1 block w-full border border-gray-300 dark:border-gray-600 rounded-md shadow-sm py-2 px-3 bg-white dark:bg-gray-700 dark:text-white focus:ring-blue-500 focus:border-blue-500" />
    </div>
);

const DonationDetailView = ({ donation, onBack }) => (
    <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg animate-fade-in">
        <button onClick={onBack} className="text-sm text-blue-600 dark:text-blue-400 hover:underline mb-4">{"< Back to List"}</button>
        <h4 className="font-bold text-lg mb-2 text-gray-900 dark:text-gray-100">Details for Control No: {donation.controlNo || 'N/A'}</h4>
        <div className="space-y-2 text-sm">
            {Object.entries(donation).map(([key, value]) => {
                if (key === 'id' || key === 'createdAt') return null;
                const formattedKey = key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
                return (
                    <div key={key} className="grid grid-cols-2 py-1 border-b border-gray-200 dark:border-gray-600">
                        <span className="font-semibold text-gray-600 dark:text-gray-400">{formattedKey}:</span>
                        <span className="text-gray-800 dark:text-gray-200 break-words">{value ? value.toString() : '-'}</span>
                    </div>
                )
            })}
        </div>
    </div>
);

const DonationsPage = ({ collectionPath = 'donations' }) => {
    const initialFormState = { date: new Date().toISOString().slice(0, 10), costCenter: '', controlNo: '', requestingParty: '', address: '', cementType: 'Maxplus Red', packaging: '40kg', quantityNum: '', quantityWords: '', purpose: '', projectLocation: '', preparedBy: '', verifiedBy: '' };
    const [formData, setFormData] = useState(initialFormState);
    const [recentDonations, setRecentDonations] = useState([]);
    const [lastDoc, setLastDoc] = useState(null);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [searchedDonation, setSearchedDonation] = useState(null);
    const [step, setStep] = useState(1);

    const fetchDonations = async (loadMore = false) => {
        setLoading(true);
        try {
            let q;
            const baseQuery = query(collection(db, collectionPath), orderBy("createdAt", "desc"));
            
            if (loadMore && lastDoc) {
                q = query(baseQuery, startAfter(lastDoc), limit(10));
            } else {
                q = query(baseQuery, limit(10));
                setRecentDonations([]);
            }
            const docSnap = await getDocs(q);
            const donationsData = docSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            
            setLastDoc(docSnap.docs[docSnap.docs.length - 1]);
            setRecentDonations(prev => loadMore ? [...prev, ...donationsData] : donationsData);
        } catch (error) {
            console.error("Error fetching donations:", error);
        } finally {
            setLoading(false);
        }
    };
    
    useEffect(() => {
        if (!collectionPath) return;
        fetchDonations();
    }, [collectionPath]);
    
    useEffect(() => {
        if (formData.quantityNum && Number(formData.quantityNum) > 0) {
            try {
                const words = toWords(Number(formData.quantityNum));
                setFormData(prev => ({...prev, quantityWords: words.charAt(0).toUpperCase() + words.slice(1)}));
            } catch (e) {
                setFormData(prev => ({...prev, quantityWords: 'Invalid number'}));
            }
        } else {
            setFormData(prev => ({...prev, quantityWords: ''}));
        }
    }, [formData.quantityNum]);

    const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (step !== 3) return;
        if (!formData.requestingParty || !formData.quantityNum || !formData.purpose) {
            alert("Please complete all required fields from previous steps.");
            return;
        }
        try {
            await addDoc(collection(db, collectionPath), { ...formData, quantityNum: Number(formData.quantityNum), createdAt: serverTimestamp() });
            alert('Donation recorded successfully!');
            setFormData(initialFormState);
            setStep(1);
            fetchDonations();
        } catch (error) {
            console.error("Error saving donation: ", error);
            alert('Failed to record donation.');
        }
    };
    
    const handleSearch = async (e) => {
        e.preventDefault();
        if (!searchTerm.trim()) {
            setSearchedDonation(null);
            return;
        }
        setLoading(true);
        const q = query(collection(db, collectionPath), where("controlNo", "==", searchTerm.trim()));
        try {
            const querySnapshot = await getDocs(q);
            if (querySnapshot.empty) {
                alert("No donation found with that Control Number.");
                setSearchedDonation(null);
            } else {
                setSearchedDonation({ id: querySnapshot.docs[0].id, ...querySnapshot.docs[0].data() });
            }
        } catch (error) {
            console.error("Search error:", error);
            alert("An error occurred while searching.");
        } finally {
            setLoading(false);
        }
    };

    const csvHeaders = [ { label: "Date", key: "date" }, { label: "Cost Center", key: "costCenter" }, { label: "Control No", key: "controlNo" }, { label: "Requesting Party", key: "requestingParty" }, { label: "Address", key: "address" }, { label: "Cement Type", key: "cementType" }, { label: "Packaging", key: "packaging" }, { label: "Quantity (Num)", key: "quantityNum" }, { label: "Quantity (Words)", key: "quantityWords" }, { label: "Purpose", key: "purpose" }, { label: "Project Location", key: "projectLocation" }, { label: "Prepared By", key: "preparedBy" }, { label: "Verified By", key: "verifiedBy" }, ];
    
    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm">
                <h3 className="font-semibold text-lg mb-4 border-b border-gray-200 dark:border-gray-600 pb-2 text-gray-900 dark:text-gray-100">Cement Donation Request Form</h3>
                <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                    {step === 1 && (
                        <div className="space-y-4 animate-fade-in">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <FormInput label="Date" name="date" type="date" value={formData.date} onChange={handleChange} />
                                <FormInput label="Cost Center" name="costCenter" value={formData.costCenter} onChange={handleChange} />
                                <FormInput label="Control No." name="controlNo" value={formData.controlNo} onChange={handleChange} />
                            </div>
                            <fieldset className="border border-gray-300 dark:border-gray-600 p-4 rounded-md">
                                <legend className="text-sm font-medium text-gray-600 dark:text-gray-300 px-1">Requesting Party</legend>
                                <div className="space-y-4">
                                    <FormInput label="Institution, Agency, LGU, etc." name="requestingParty" value={formData.requestingParty} onChange={handleChange} required />
                                    <FormInput label="Address" name="address" value={formData.address} onChange={handleChange} />
                                </div>
                            </fieldset>
                        </div>
                    )}
                    {step === 2 && (
                        <div className="space-y-4 animate-fade-in">
                            <fieldset className="border border-gray-300 dark:border-gray-600 p-4 rounded-md">
                                <legend className="text-sm font-medium text-gray-600 dark:text-gray-300 px-1">Cement Bag Request</legend>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label htmlFor="cementType" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Type</label>
                                        <select id="cementType" name="cementType" value={formData.cementType} onChange={handleChange} className="mt-1 block w-full border border-gray-300 dark:border-gray-600 rounded-md shadow-sm py-2 px-3 bg-white dark:bg-gray-700 dark:text-white">
                                            <option>Maxplus Red</option><option>Maxplus Blue</option><option>Supreme Red</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label htmlFor="packaging" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Packaging</label>
                                        <select id="packaging" name="packaging" value={formData.packaging} onChange={handleChange} className="mt-1 block w-full border border-gray-300 dark:border-gray-600 rounded-md shadow-sm py-2 px-3 bg-white dark:bg-gray-700 dark:text-white">
                                            <option>40kg</option><option>50kg</option>
                                        </select>
                                    </div>
                                    <FormInput label="Quantity (in Numbers)" name="quantityNum" type="number" value={formData.quantityNum} onChange={handleChange} required/>
                                    <div>
                                        <label htmlFor="quantityWords" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Quantity (in Words)</label>
                                        <input id="quantityWords" name="quantityWords" value={formData.quantityWords} readOnly className="mt-1 block w-full border border-gray-300 dark:border-gray-600 rounded-md shadow-sm py-2 px-3 bg-gray-100 dark:bg-gray-600 dark:text-gray-400 cursor-not-allowed" />
                                    </div>
                                </div>
                            </fieldset>
                            <FormInput label="Purpose" name="purpose" value={formData.purpose} onChange={handleChange} required />
                            <FormInput label="Project Location" name="projectLocation" value={formData.projectLocation} onChange={handleChange} />
                        </div>
                    )}
                    {step === 3 && (
                        <div className="space-y-4 animate-fade-in">
                            <fieldset className="border border-gray-300 dark:border-gray-600 p-4 rounded-md">
                                <legend className="text-sm font-medium text-gray-600 dark:text-gray-300 px-1">Signatories</legend>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <FormInput label="Prepared By (Name & Dept)" name="preparedBy" value={formData.preparedBy} onChange={handleChange} />
                                    <FormInput label="Checked & Verified By" name="verifiedBy" value={formData.verifiedBy} onChange={handleChange} />
                                </div>
                            </fieldset>
                        </div>
                    )}
                    <div className="flex justify-between items-center pt-4">
                        <div>{step > 1 && <button type="button" onClick={() => setStep(s => s - 1)} className="bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-200 py-2 px-4 rounded-md hover:bg-gray-300 dark:hover:bg-gray-500">Back</button>}</div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">Step {step} of 3</div>
                        <div>
                            {step < 3 && <button type="button" onClick={() => setStep(s => s + 1)} className="bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700">Next</button>}
                            {step === 3 && <button type="submit" className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-6 rounded-md">Record Donation</button>}
                        </div>
                    </div>
                </form>
            </div>
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="font-semibold text-lg text-gray-900 dark:text-gray-100">Recent Donations</h3>
                    <CSVLink data={recentDonations} headers={csvHeaders} filename={`donations-report-${new Date().toISOString().slice(0,10)}.csv`} className="px-3 py-1 text-sm font-semibold text-white bg-emerald-600 rounded-md hover:bg-emerald-700">Export CSV</CSVLink>
                </div>
                <form onSubmit={handleSearch} className="flex gap-2 mb-4">
                    <input type="text" placeholder="Search by Control No..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="w-full border border-gray-300 dark:border-gray-600 rounded-md shadow-sm py-2 px-3 bg-white dark:bg-gray-700 dark:text-white"/>
                    <button type="submit" className="bg-blue-600 text-white px-4 rounded-md hover:bg-blue-700">Search</button>
                </form>

                <div className="space-y-3 max-h-[500px] overflow-y-auto">
                    {loading && <p className="text-gray-800 dark:text-gray-300">Loading...</p>}
                    {searchedDonation ? (
                        <DonationDetailView donation={searchedDonation} onBack={() => { setSearchedDonation(null); setSearchTerm(''); }} />
                    ) : (
                        <>
                            {!loading && recentDonations.length === 0 && <p className="text-gray-500 dark:text-gray-400">No donations found.</p>}
                            {recentDonations.map(d => (
                                <div key={d.id} className="p-3 border border-gray-200 dark:border-gray-700 rounded-md bg-gray-50 dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600 cursor-pointer" onClick={() => setSearchedDonation(d)}>
                                    <p className="font-semibold text-gray-900 dark:text-gray-100">{d.requestingParty}</p>
                                    <p className="text-sm text-gray-600 dark:text-gray-300">{d.quantityNum} bags of {d.cementType}</p>
                                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Date: {d.date} | Control No: {d.controlNo || 'N/A'}</p>
                                </div>
                            ))}
                            {lastDoc && <div className="mt-4"><button onClick={() => fetchDonations(true)} className="w-full bg-gray-100 dark:bg-gray-600 hover:bg-gray-200 dark:hover:bg-gray-500 text-gray-700 dark:text-gray-200 py-2 rounded-md">Load More</button></div>}
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

export default DonationsPage;