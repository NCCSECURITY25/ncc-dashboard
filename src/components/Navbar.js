import React, { useState } from 'react';
import { signOut } from 'firebase/auth';
import { auth } from '../firebase/config';
import { useOrders } from '../context/OrdersContext';
import { useTheme } from '../context/ThemeContext';
import { 
    DashboardIcon, IncomingIcon, ChatIcon, DisplayIcon, AnalyticsIcon, ReportsIcon, 
    DonationsIcon, SettingsIcon, CalendarIcon, UsersIcon, 
    MoonIcon, SunIcon 
} from './icons/AppIcons';

const Navbar = ({ activeTab, setActiveTab }) => {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const { newOrderCount, unreadChatCount } = useOrders();
    const { theme, toggleTheme } = useTheme();

    const handleNavClick = (tabName) => {
        setActiveTab(tabName);
        setIsMenuOpen(false);
    };

    const handleLogout = () => {
        signOut(auth).catch(error => console.error("Logout error:", error));
    };

    const navItems = [
        { id: 'dashboard', label: 'Dashboard', icon: <DashboardIcon /> },
        { id: 'scheduled', label: 'Scheduled Orders', icon: <CalendarIcon />, count: newOrderCount },
        { id: 'incoming', label: 'For Processing', icon: <IncomingIcon /> },
        { id: 'chats', label: 'Chats', icon: <ChatIcon />, count: unreadChatCount },
        { id: 'display', label: 'Digital Display', icon: <DisplayIcon /> },
        { id: 'analytics', label: 'Analytics', icon: <AnalyticsIcon /> },
        { id: 'reports', label: 'Reports', icon: <ReportsIcon /> },
        { id: 'donations', label: 'Donations', icon: <DonationsIcon /> },
        { id: 'settings', label: 'Settings', icon: <SettingsIcon /> },
        { id: 'users', label: 'User Management', icon: <UsersIcon /> },
    ];

    return (
        <header className="bg-white dark:bg-gray-800 dark:border-b dark:border-gray-700 shadow-sm sticky top-0 z-10">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between items-center h-16">
                    <h1 className="text-xl font-semibold text-gray-800 dark:text-gray-200">NCC Security Master Base</h1>
                    
                    <div className="hidden md:flex items-center space-x-8">
                        {navItems.map(item => (
                            <div key={item.id} className="relative group flex items-center">
                                <button onClick={() => handleNavClick(item.id)} className={`p-2 rounded-full transition-colors duration-200 ${activeTab === item.id ? 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-gray-700'}`}>
                                    {item.icon}
                                    {item.count > 0 && (
                                        <span className="absolute -top-1 -right-1 flex h-5 w-5"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span><span className="relative inline-flex rounded-full h-5 w-5 bg-red-500 text-white text-xs items-center justify-center">{item.count}</span></span>
                                    )}
                                </button>
                                <div className="absolute top-full mt-2 left-1/2 -translate-x-1/2 px-3 py-1.5 bg-gray-800 text-white text-xs rounded-md whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none">{item.label}</div>
                            </div>
                        ))}
                    </div>
                    
                    <div className="hidden md:flex items-center space-x-4">
                        <button 
                            onClick={toggleTheme} 
                            className="p-2 rounded-full text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700"
                        >
                            {theme === 'light' ? <MoonIcon /> : <SunIcon />}
                        </button>
                        <button onClick={handleLogout} className="bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded-md text-sm">Logout</button>
                    </div>

                    <div className="md:hidden">
                        <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="text-gray-500 dark:text-gray-400 hover:text-gray-600">
                           <svg className="h-6 w-6" stroke="currentColor" fill="none" viewBox="0 0 24 24">{isMenuOpen ? ( <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /> ) : ( <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" /> )}</svg>
                        </button>
                    </div>
                </div>
            </div>

            {isMenuOpen && (  
                <div className="md:hidden bg-white dark:bg-gray-800">
                    <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
                        {navItems.map(item => (
                            <button key={item.id} onClick={() => handleNavClick(item.id)} className={`relative flex items-center w-full text-left px-3 py-2 rounded-md text-base font-medium ${activeTab === item.id ? 'text-white bg-blue-600' : 'text-gray-600 dark:text-gray-300 hover:text-white hover:bg-gray-700'}`}>
                                {item.icon}<span className="ml-3">{item.label}</span>
                                {item.count > 0 && (<span className="absolute top-2 right-2 inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-red-100 bg-red-600 rounded-full">{item.count}</span>)}
                            </button>
                        ))}
                    </div>
                    <div className="pt-4 pb-3 border-t border-gray-200 dark:border-gray-700">
                        <div className="px-2 space-y-1">
                            <button onClick={toggleTheme} className="w-full flex items-center px-3 py-2 rounded-md text-base font-medium text-gray-600 dark:text-gray-300 hover:text-white hover:bg-gray-700">
                                {theme === 'light' ? <MoonIcon /> : <SunIcon />}
                                <span className="ml-3">
                                    {theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
                                </span>
                            </button>
                            <button onClick={handleLogout} className="w-full text-left block px-3 py-2 rounded-md text-base font-medium text-gray-600 dark:text-gray-300 hover:text-white hover:bg-gray-700">Logout</button>
                        </div>
                    </div>
                </div>  
            )}
        </header>
    );
};

export default Navbar;