import React, { useMemo, useState } from 'react';
import { useOrders } from '../context/OrdersContext';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { EditOrderModal } from '../components/ui/EditOrderModal';
import { LiveQueue } from '../components/ui/LiveQueue';
import { OrdersTable } from '../components/ui/OrdersTable';
import { StatCard } from '../components/ui/StatCards';
import { CheckCircleIcon, ClockIcon, SearchIcon } from '../components/icons/AppIcons';

const productCategories = [
    { name: 'MAXPLUS BAGS', products: [ { name: 'MAXPLUS RED', color: 'red' }, { name: 'MAXPLUS BLUE', color: 'blue' }, { name: 'MAXPLUS KRAFT', color: 'yellow' } ] },
    { name: 'SUPREME BAGS', products: [ { name: 'SUPREME RED', color: 'red' }, { name: 'SUPREME BLUE', color: 'blue' }, { name: 'SUPREME KRAFT', color: 'yellow' } ] },
    { name: 'BULK AND TBAG', products: [ { name: 'MAXPRO BULK', color: 'gray' }, { name: 'MAXPRO TONNER', color: 'slate' }, { name: 'SUPREME BULK', color: 'gray' }, { name: 'SUPREME TONNER', color: 'slate' } ] }
];
const ORDERS_COLLECTION_PATH = `artifacts/ncc-haulers-apps/public/data/orders`;

const getShift = (date) => {
    if (!date) return null;
    const hour = new Date(date).getHours();
    if (hour >= 0 && hour < 8) return '1st Shift';
    if (hour >= 8 && hour < 16) return '2nd Shift';
    return '3rd Shift';
};

const getProductColorClasses = (color, isActive) => {
    const colors = {
        red:    { active: 'bg-red-600 text-white', inactive: 'bg-red-100 text-red-700 hover:bg-red-200 dark:bg-red-900 dark:text-red-300 dark:hover:bg-red-800' },
        blue:   { active: 'bg-blue-600 text-white', inactive: 'bg-blue-100 text-blue-700 hover:bg-blue-200 dark:bg-blue-900 dark:text-blue-300 dark:hover:bg-blue-800' },
        yellow: { active: 'bg-yellow-500 text-white', inactive: 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200 dark:bg-yellow-900 dark:text-yellow-300 dark:hover:bg-yellow-800' },
        gray:   { active: 'bg-gray-600 text-white', inactive: 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600' },
        slate:  { active: 'bg-slate-600 text-white', inactive: 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-300 dark:hover:bg-slate-600' }
    };
    return (colors[color] || { active: '', inactive: '' })[isActive ? 'active' : 'inactive'];
};

const DashboardPage = () => {
    const { orders, loading, error } = useOrders();
    const [activeCategory, setActiveCategory] = useState(productCategories[0].name);
    const [activeProduct, setActiveProduct] = useState(productCategories[0].products[0].name);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    
    const handleEditClick = (order) => { setSelectedOrder(order); setIsModalOpen(true); };
    const handleModalClose = () => { setIsModalOpen(false); setSelectedOrder(null); };
    
    const handleModalSave = async (updatedData) => {
        if (!selectedOrder) return;
        const orderDocRef = doc(db, ORDERS_COLLECTION_PATH, selectedOrder.id);
        try {
            const { id, ...dataToSave } = updatedData;
            await updateDoc(orderDocRef, dataToSave);
            alert('Order updated successfully!');
            handleModalClose();
        } catch (e) {
            console.error("Error updating order: ", e);
            alert(`Failed to update order. Error: ${e.message}`);
        }
    };
    
    const handleStatusUpdate = async (orderId, newStatus) => {
        const orderDocRef = doc(db, ORDERS_COLLECTION_PATH, orderId);
        let dataToUpdate = { status: newStatus };
        switch (newStatus) {
            case 'In Queue - Parking': dataToUpdate.queuingTime = serverTimestamp(); break;
            case 'At Weigh-In': dataToUpdate.weighInTime = serverTimestamp(); break;
            case 'At Weigh-Out': dataToUpdate.weighOutTime = serverTimestamp(); break;
            case 'Order Completed':
                const now = new Date();
                dataToUpdate.dateWithdrawn = serverTimestamp();
                dataToUpdate.shiftWithdrawn = getShift(now);
                break;
            default: break;
        }
        try {
            await updateDoc(orderDocRef, dataToUpdate);
        } catch (e) {
            console.error("Error updating status: ", e);
            alert(`Failed to update status. Error: ${e.message}`);
        }
    };

    const handleHoldClick = async (order) => {
        if (window.confirm(`Are you sure you want to place order for ${order.plateNumber} on hold?`)) {
            const orderDocRef = doc(db, ORDERS_COLLECTION_PATH, order.id);
            try {
                await updateDoc(orderDocRef, { status: 'On Hold - Maintenance', isPriority: false });
                alert(`${order.plateNumber} has been placed on hold.`);
            } catch (e) {
                console.error("Error placing on hold:", e);
                alert(`Failed to place order on hold. Error: ${e.message}`);
            }
        }
    };

    const handleResumeClick = async (order) => {
        if (window.confirm(`Resume order for ${order.plateNumber} and set as next priority?`)) {
            const orderDocRef = doc(db, ORDERS_COLLECTION_PATH, order.id);
            try {
                await updateDoc(orderDocRef, { status: 'In Queue - Parking', isPriority: true, resumedAt: serverTimestamp() });
                alert(`${order.plateNumber} has been resumed and is now priority.`);
            } catch (e) {
                console.error("Error resuming order:", e);
                alert(`Failed to resume order. Error: ${e.message}`);
            }
        }
    };

    const handleCategoryClick = (categoryName) => {
        setSearchTerm('');
        setActiveCategory(categoryName);
        const newCategory = productCategories.find(cat => cat.name === categoryName);
        if (newCategory) { setActiveProduct(newCategory.products[0].name); }
    };
    
    const filteredOrdersForStats = useMemo(() => {
        if (!orders) return [];
        const selectedCategory = productCategories.find(cat => cat.name === activeCategory);
        if (!selectedCategory) return [];
        const productPrefixes = selectedCategory.products.map(p => p.name);
        return orders.filter(order => productPrefixes.some(prefix => order.product?.startsWith(prefix)));
    }, [orders, activeCategory]);

    const trucksInLineByShift = useMemo(() => {
        const totals = { '1st Shift': 0, '2nd Shift': 0, '3rd Shift': 0 };
        (filteredOrdersForStats || []).filter(o => o.status && o.status !== 'Order Completed').forEach(order => {
            const shift = getShift(order.dateRegistered);
            if(shift) totals[shift] += 1;
        });
        return [totals['1st Shift'], totals['2nd Shift'], totals['3rd Shift']];
    }, [filteredOrdersForStats]);

    const trucksServedLast24HrsByShift = useMemo(() => {
        const totals = { '1st Shift': 0, '2nd Shift': 0, '3rd Shift': 0 };
        const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
        (filteredOrdersForStats || []).filter(o => o.status === 'Order Completed' && o.dateRegistered && o.dateRegistered > twentyFourHoursAgo ).forEach(order => {
            const shift = getShift(order.dateRegistered);
            if(shift) totals[shift] += 1;
        });
        return [totals['1st Shift'], totals['2nd Shift'], totals['3rd Shift']];
    }, [filteredOrdersForStats]);

    const parkingQueueOrders = useMemo(() => {
        const queueStatuses = ['In Queue - Parking', 'Called for Weigh-In'];
        return (orders || [])
            .filter(o => queueStatuses.includes(o.status))
            .sort((a, b) => {
                if (a.isPriority && !b.isPriority) return -1;
                if (!a.isPriority && b.isPriority) return 1;
                return (a.createdAt?.toMillis() || 0) - (b.createdAt?.toMillis() || 0);
            });
    }, [orders]);

    const onHoldOrders = useMemo(() => {
        return (orders || [])
            .filter(o => o.status === 'On Hold - Maintenance')
            .sort((a, b) => (a.createdAt?.toMillis() || 0) - (b.createdAt?.toMillis() || 0));
    }, [orders]);

    const filteredOrdersForTable = useMemo(() => {
        let filtered = (orders || []).filter(o => o.product?.startsWith(activeProduct));
        if (searchTerm.trim() !== '') {
            const lowercasedFilter = searchTerm.toLowerCase();
            filtered = filtered.filter(order => (
                order.plateNumber?.toLowerCase().includes(lowercasedFilter) ||
                order.driverName?.toLowerCase().includes(lowercasedFilter) ||
                order.poNumber?.toLowerCase().includes(lowercasedFilter) ||
                order.hauler?.toLowerCase().includes(lowercasedFilter)
            ));
        }
        return filtered;
    }, [orders, activeProduct, searchTerm]);

    const nextTruckToCall = useMemo(() => {
        return parkingQueueOrders.find(o => o.status === 'In Queue - Parking');
    }, [parkingQueueOrders]);


    if (loading) return <div className="p-4 text-gray-800 dark:text-gray-300">Loading Dashboard Data...</div>;
    if (error) return <div className="p-4 text-red-500 dark:text-red-400">Error: {error}</div>;

    return (
        <div className="space-y-6">
            <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
                <div className="flex flex-wrap space-x-4 border-b border-gray-200 dark:border-gray-600 pb-2 mb-3">
                    {productCategories.map(c => 
                        <button key={c.name} onClick={() => handleCategoryClick(c.name)} className={`px-3 py-1 text-sm font-semibold rounded-md mb-2 ${activeCategory === c.name ? 'text-white bg-blue-600' : 'text-gray-600 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600'}`}>{c.name}</button>
                    )}
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-2">
                    {productCategories.find(c => c.name === activeCategory)?.products.map(p => 
                        <button key={p.name} onClick={() => setActiveProduct(p.name)} className={`px-3 py-1 text-sm font-medium rounded-full transition-colors duration-200 ${getProductColorClasses(p.color, activeProduct === p.name)}`}>{p.name}</button>
                    )}
                </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <StatCard title="TRUCKS IN LINE (WAITING)" stats={trucksInLineByShift} icon={<ClockIcon />} colorClass="text-yellow-600" />
                <StatCard title="TRUCKS SERVED (LAST 24 HOURS)" stats={trucksServedLast24HrsByShift} icon={<CheckCircleIcon />} colorClass="text-green-600" />
            </div>
            
            <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
                <h3 className="font-semibold text-lg mb-4 text-gray-900 dark:text-gray-100">Queue Control Panel</h3>
                {nextTruckToCall ? (
                    <div className="bg-blue-50 dark:bg-slate-800 border-l-4 border-blue-500 p-4 rounded-r-lg flex items-center justify-between">
                        <div>
                            <p className="text-sm text-gray-500 dark:text-gray-400">Next Truck to Call (First Come, First Served):</p>
                            <p className="text-2xl font-bold text-gray-800 dark:text-gray-100">{nextTruckToCall.plateNumber}</p>
                            <p className="text-md text-gray-600 dark:text-gray-300">{nextTruckToCall.driverName} ({nextTruckToCall.hauler})</p>
                        </div>
                        <button onClick={() => handleStatusUpdate(nextTruckToCall.id, 'Called for Weigh-In')} className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg text-lg shadow-lg transform hover:scale-105 transition-transform">Call for Weigh-In</button>
                    </div>
                ) : (
                    <p className="text-center text-gray-500 dark:text-gray-400 py-4">No trucks to call from the parking queue.</p>
                )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <LiveQueue orders={parkingQueueOrders} title="Live Parking Queue" onHoldClick={handleHoldClick} />
                <LiveQueue orders={onHoldOrders} title="On Hold Trucks" onResumeClick={handleResumeClick} />
            </div>
            
            <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
                <h3 className="text-lg font-semibold mb-2 text-gray-900 dark:text-gray-100">All Active Orders (by product)</h3>
                <div className="relative">
                    <input type="text" placeholder="Search filtered orders..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-10 pr-4 py-2 border rounded-lg bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white" />
                    <div className="absolute top-1/2 left-3 -translate-y-1/2 text-gray-400"><SearchIcon /></div>
                </div>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
                <div className="min-h-[300px] overflow-auto">
                    <OrdersTable orders={filteredOrdersForTable} onEditClick={handleEditClick} />
                </div>
            </div>
            {isModalOpen && <EditOrderModal order={selectedOrder} onClose={handleModalClose} onSave={handleModalSave} />}
        </div>
    );
};

export default DashboardPage;