import React from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './firebase/config';
import { OrdersProvider } from './context/OrdersContext';
import { ThemeProvider } from './context/ThemeContext';

// Component Imports
import LoginScreen from './components/auth/LoginScreen';
import Navbar from './components/Navbar';

// Page Imports
import DashboardPage from './pages/DashboardPage';
import ScheduledOrdersPage from './pages/ScheduledOrdersPage';
import ProcessingPage from './pages/ProcessingPage';
import ChatPage from './pages/ChatPage';
import DigitalDisplayPage from './pages/DigitalDisplayPage';
import AnalyticsPage from './pages/AnalyticsPage';
import ReportsPage from './pages/ReportsPage';
import DonationsPage from './pages/DonationsPage';
import SettingsPage from './pages/SettingsPage';
import UserManagementPage from './pages/UserManagementPage';

// --- Main App Component ---
export default function AdminDashboardApp() {
    const [user, setUser] = React.useState(null);
    const [loadingAuth, setLoadingAuth] = React.useState(true);
    
    React.useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
            setUser(currentUser);
            setLoadingAuth(false);
        });
        return () => unsubscribe();
    }, []);

    if (loadingAuth) {
        return <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900 text-gray-800 dark:text-gray-200">Loading Authentication...</div>;
    }

    return user ? (
        <ThemeProvider>
            <OrdersProvider>
                <Dashboard />
            </OrdersProvider>
        </ThemeProvider>
    ) : <LoginScreen />;
}


// --- Main Dashboard Layout Component ---
const Dashboard = () => {
    const [activeTab, setActiveTab] = React.useState('dashboard');

    const renderContent = () => {
        switch (activeTab) {
            case 'dashboard': return <DashboardPage />;
            case 'scheduled': return <ScheduledOrdersPage />;
            case 'incoming': return <ProcessingPage />;
            case 'chats': return <ChatPage />;
            case 'display': return <DigitalDisplayPage />;
            case 'analytics': return <AnalyticsPage />;
            case 'reports': return <ReportsPage />;
            case 'donations': return <DonationsPage />;
            case 'settings': return <SettingsPage />;
            case 'users': return <UserManagementPage />;
            default: return <DashboardPage />;
        }
    };

    return (
        <div className="bg-gray-100 dark:bg-gray-900 min-h-screen">
            <Navbar activeTab={activeTab} setActiveTab={setActiveTab} />
            <main className="p-4 sm:p-6 lg:p-8">
                <div className="mt-0">{renderContent()}</div> 
            </main>
        </div>
    );
};