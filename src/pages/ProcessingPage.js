import React, { useState, useMemo } from 'react';
import { useOrders } from '../context/OrdersContext';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase/config';
import { EditOrderModal } from '../components/ui/EditOrderModal';
import { OrdersTable } from '../components/ui/OrdersTable';

const ORDERS_COLLECTION_PATH = `artifacts/ncc-haulers-apps/public/data/orders`;

const ProcessingPage = () => {
    const { orders, loading, error } = useOrders();
    
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedOrder, setSelectedOrder] = useState(null);

    const processingOrders = useMemo(() => {
        const statusesToView = ['Approved - For Stamping', 'For Approval'];
        return (orders || []) 
            .filter(o => o.status && statusesToView.includes(o.status))
            .sort((a, b) => (a.createdAt?.toMillis() || 0) - (b.createdAt?.toMillis() || 0));
    }, [orders]);
    
    const handleEditClick = (order) => {
        setSelectedOrder(order);
        setIsModalOpen(true);
    };

    const handleModalClose = () => {
        setIsModalOpen(false);
        setSelectedOrder(null);
    };

    const handleModalSave = async (updatedData) => {
        if (!selectedOrder) return;
        const orderDocRef = doc(db, ORDERS_COLLECTION_PATH, selectedOrder.id);
        try {
            const { id, ...dataToSave } = updatedData; 
            await updateDoc(orderDocRef, dataToSave);
            alert('Order updated successfully!');
            handleModalClose();
        } catch (error) {
            console.error("Error updating order: ", error);
            alert(`Failed to update order. Error: ${error.message}`);
        }
    };
    
    const handleStatusUpdate = async (orderId, newStatus) => {
        const orderDocRef = doc(db, ORDERS_COLLECTION_PATH, orderId);
        try {
            let dataToUpdate = { status: newStatus };
            if (newStatus === 'In Queue - Parking') {
                dataToUpdate.queuingTime = serverTimestamp();
            }
            await updateDoc(orderDocRef, dataToUpdate);
            alert(`Order status updated to ${newStatus}`);
        } catch (error) {
            console.error("Error updating status from Processing Page: ", error);
        }
    };


    if (loading) {
        return <div className="p-6 text-center text-gray-500 dark:text-gray-400">Loading orders for processing...</div>;
    }

    if (error) {
        return <div className="p-6 text-red-600 dark:text-red-500">Error loading orders: {error}</div>;
    }

    return (
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm">
            <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-gray-100">For Processing (Stamping & Papers)</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                This is the list of checked-in trucks currently being processed for S.O./Fox Slip and stamping.
            </p>
            <div className="h-[75vh] overflow-auto border border-gray-200 dark:border-gray-700 rounded-lg">
                <OrdersTable 
                    orders={processingOrders} 
                    onEditClick={handleEditClick} 
                    isIncoming={true} 
                    onStatusUpdate={handleStatusUpdate}
                />
            </div>
            {isModalOpen && (
                <EditOrderModal 
                    order={selectedOrder} 
                    onClose={handleModalClose} 
                    onSave={handleModalSave} 
                />
            )}
        </div>
    );
};

export default ProcessingPage;