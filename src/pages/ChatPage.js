import React, { useState, useEffect, useRef } from 'react';
import { collection, query, orderBy, onSnapshot, doc, updateDoc, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase/config';

const ChatListItem = ({ chat, onSelect, isSelected }) => {
    const metadata = chat.metadata || {};
    const isUnread = metadata.isReadByAdmin === false;
    const lastMessageTime = metadata.lastMessageTimestamp?.toDate();
    let timeDisplay = '';

    if (lastMessageTime) {
        const now = new Date();
        const diffInSeconds = (now - lastMessageTime) / 1000;
        if (diffInSeconds < 60) {
            timeDisplay = 'Just now';
        } else if (diffInSeconds < 3600) {
            timeDisplay = `${Math.floor(diffInSeconds / 60)}m ago`;
        } else if (diffInSeconds < 86400) {
            timeDisplay = `${Math.floor(diffInSeconds / 3600)}h ago`;
        } else {
            timeDisplay = lastMessageTime.toLocaleDateString();
        }
    }

    return (
        <button 
            onClick={() => onSelect(chat.id)}
            className={`w-full text-left p-4 border-l-4 transition-colors duration-200 ${isSelected ? 'bg-blue-100 dark:bg-gray-700 border-blue-500' : 'border-transparent hover:bg-gray-100 dark:hover:bg-gray-700'}`}
        >
            <div className="flex justify-between items-start">
                <div className="flex-grow overflow-hidden">
                    <p className={`font-bold truncate ${isUnread ? 'text-black dark:text-white' : 'text-gray-800 dark:text-gray-300'}`}>{metadata.customerName || 'Unknown'}</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400 truncate">{metadata.plateNumber || 'N/A'}</p>
                    <p className={`text-sm truncate ${isUnread ? 'font-bold text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400'}`}>{metadata.lastMessage || '...'}</p>
                </div>
                <div className="flex-shrink-0 ml-2 text-right">
                    <p className="text-xs text-gray-400 dark:text-gray-500">{timeDisplay}</p>
                    {isUnread && <div className="mt-2 ml-auto w-3 h-3 bg-red-500 rounded-full"></div>}
                </div>
            </div>
        </button>
    );
};

const ChatPage = () => {
    const [chatRooms, setChatRooms] = useState([]);
    const [selectedRoomId, setSelectedRoomId] = useState(null);
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const [loading, setLoading] = useState(true);
    const messagesEndRef = useRef(null);

    useEffect(() => {
        const q = query(collection(db, 'chat_rooms'), orderBy('metadata.lastMessageTimestamp', 'desc'));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const rooms = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setChatRooms(rooms);
            setLoading(false);
        }, (error) => {
            console.error("Error fetching chat rooms:", error);
            setLoading(false);
        });
        return () => unsubscribe();
    }, []);

    useEffect(() => {
        if (!selectedRoomId) {
            setMessages([]);
            return;
        };
        const messagesRef = collection(db, 'chat_rooms', selectedRoomId, 'messages');
        const q = query(messagesRef, orderBy('timestamp', 'asc'));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const msgs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data(), timestamp: doc.data().timestamp?.toDate() }));
            setMessages(msgs);
        });
        return () => unsubscribe();
    }, [selectedRoomId]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);
    
    const handleSelectChat = async (roomId) => {
        setSelectedRoomId(roomId);
        const roomRef = doc(db, 'chat_rooms', roomId);
        try {
            await updateDoc(roomRef, { 'metadata.isReadByAdmin': true });
        } catch (error) {
            console.error("Error marking chat as read:", error);
        }
    };

    const handleSendMessage = async (e) => {
        e.preventDefault();
        if (!newMessage.trim() || !selectedRoomId) return;
        const currentMessage = newMessage;
        setNewMessage('');
        
        const messagesRef = collection(db, 'chat_rooms', selectedRoomId, 'messages');
        const roomRef = doc(db, 'chat_rooms', selectedRoomId);
        try {
            await addDoc(messagesRef, {
                text: currentMessage,
                sender: 'admin',
                timestamp: serverTimestamp()
            });
            await updateDoc(roomRef, {
                'metadata.lastMessage': `Admin: ${currentMessage}`,
                'metadata.lastMessageTimestamp': serverTimestamp(),
            });
        } catch (error) {
            console.error("Error sending message:", error);
            alert("Failed to send message.");
            setNewMessage(currentMessage);
        }
    };

    if (loading) {
        return <div className="text-center p-10 text-gray-800 dark:text-gray-300">Loading active chats...</div>;
    }

    return (
        <div className="flex h-[calc(100vh-12rem)] border bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 rounded-lg shadow-sm">
            {/* Left Column: Chat List */}
            <div className="w-1/3 border-r border-gray-200 dark:border-gray-700 flex flex-col">
                <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                    <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Active Chats</h2>
                </div>
                <div className="overflow-y-auto">
                    {chatRooms.map(chat => (
                        <ChatListItem 
                            key={chat.id} 
                            chat={chat} 
                            onSelect={handleSelectChat} 
                            isSelected={selectedRoomId === chat.id}
                        />
                    ))}
                </div>
            </div>

            {/* Right Column: Message View */}
            <div className="w-2/3 flex flex-col">
                {selectedRoomId ? (
                    <>
                        <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
                             <h3 className="font-semibold text-gray-900 dark:text-gray-100">{chatRooms.find(r => r.id === selectedRoomId)?.metadata.customerName || '...'}</h3>
                             <p className="text-sm text-gray-500 dark:text-gray-400">{chatRooms.find(r => r.id === selectedRoomId)?.metadata.plateNumber || '...'}</p>
                        </div>
                        <div className="p-6 flex-grow overflow-y-auto bg-gray-50 dark:bg-gray-900">
                            <div className="space-y-4">
                               {messages.map(msg => (
                                    <div key={msg.id} className={`flex flex-col ${msg.sender === 'admin' ? 'items-end' : 'items-start'}`}>
                                        <div className={`max-w-md px-4 py-2 rounded-2xl ${msg.sender === 'admin' ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-800 dark:bg-gray-600 dark:text-gray-200'}`}>
                                            {msg.text}
                                        </div>
                                        <p className="text-xs text-gray-400 dark:text-gray-500 mt-1 px-1">
                                            {msg.timestamp ? msg.timestamp.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : 'Sending...'}
                                        </p>
                                    </div>
                                ))}
                                <div ref={messagesEndRef} />
                            </div>
                        </div>
                        <form onSubmit={handleSendMessage} className="p-4 border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 flex-shrink-0">
                            <div className="flex items-center space-x-2">
                                <input 
                                    type="text" 
                                    placeholder="Type your reply..." 
                                    value={newMessage} 
                                    onChange={(e) => setNewMessage(e.target.value)} 
                                    className="w-full px-4 py-2 border border-gray-300 rounded-full focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:placeholder-gray-400" 
                                />
                                <button type="submit" disabled={!newMessage.trim()} className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-bold p-3 rounded-full transition-colors">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" /></svg>
                                </button>
                            </div>
                        </form>
                    </>
                ) : (
                    <div className="flex items-center justify-center h-full text-gray-500 dark:text-gray-400">
                        <p>Select a chat from the left to view the conversation.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ChatPage;