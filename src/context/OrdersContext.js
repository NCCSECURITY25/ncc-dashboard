import React, { createContext, useState, useEffect, useContext, useMemo, useRef } from 'react';
import { collection, onSnapshot, query } from 'firebase/firestore';
import { db } from '../firebase/config';

const ORDERS_COLLECTION_PATH = `artifacts/ncc-haulers-apps/public/data/orders`;
const CHAT_ROOMS_COLLECTION_PATH = 'chat_rooms';
const OrdersContext = createContext();

export const useOrders = () => useContext(OrdersContext);

export const OrdersProvider = ({ children }) => {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [newOrderCount, setNewOrderCount] = useState(0);
    const [unreadChatCount, setUnreadChatCount] = useState(0);
    const isInitialLoad = useRef(true);
    const notificationSound = useRef(new Audio('/notification.mp3')); // Make sure notification.mp3 is in your /public folder

    useEffect(() => {
        const qOrders = query(collection(db, ORDERS_COLLECTION_PATH));
        const unsubOrders = onSnapshot(qOrders, (snapshot) => {
            const ordersData = snapshot.docs.map(doc => {
                const data = doc.data();
                return {
                    id: doc.id, ...data,
                    dateRegistered: data.createdAt?.toDate ? data.createdAt.toDate() : null,
                    scheduledAt: data.scheduledAt?.toDate ? data.scheduledAt.toDate() : null,
                    dateWithdrawn: data.dateWithdrawn?.toDate ? data.dateWithdrawn.toDate() : null,
                };
            });
            setOrders(ordersData);
            
            const statusesToCount = ['Scheduled', 'For Approval'];
            const incomingCount = ordersData.filter(o => statusesToCount.includes(o.status)).length;
            
            setNewOrderCount(prevCount => {
                if (!isInitialLoad.current && incomingCount > prevCount) {
                    document.title = `(${incomingCount}) New Orders! - NCC Master Base`;
                    notificationSound.current.play().catch(e => console.log("Sound play failed: user needs to interact with the document first."));
                } else if (incomingCount === 0 && unreadChatCount === 0 && !isInitialLoad.current) {
                    document.title = 'NCC Security Master Base';
                }
                return incomingCount;
            });

        }, (err) => { 
            console.error("Orders listener error:", err);
            setError("Failed to load orders."); 
        });

        const qChats = query(collection(db, CHAT_ROOMS_COLLECTION_PATH));
        const unsubChats = onSnapshot(qChats, (snapshot) => {
            const unreadCount = snapshot.docs.filter(doc => doc.data().metadata?.isReadByAdmin === false).length;
            
            setUnreadChatCount(prevCount => {
                if (!isInitialLoad.current && unreadCount > prevCount) {
                    document.title = `(${unreadCount}) New Chats! - NCC Master Base`;
                    notificationSound.current.play().catch(e => {});
                } else if (unreadCount === 0 && newOrderCount === 0 && !isInitialLoad.current) {
                    document.title = 'NCC Security Master Base';
                }
                return unreadCount;
            });
        }, (err) => {
            console.error("Chats listener error:", err);
            setError("Failed to load chats.");
        });

        // Set loading to false after initial listeners are set up
        Promise.all([qOrders, qChats]).then(() => {
            setLoading(false);
            if(isInitialLoad.current) isInitialLoad.current = false;
        })

        return () => {
            unsubOrders();
            unsubChats();
        };
    }, [newOrderCount, unreadChatCount]); // Dependencies for accessing previous counts

    const value = useMemo(() => ({
        orders, loading, error, newOrderCount, unreadChatCount
    }), [orders, loading, error, newOrderCount, unreadChatCount]);

    return (
        <OrdersContext.Provider value={value}>
            {children}
        </OrdersContext.Provider>
    );
};