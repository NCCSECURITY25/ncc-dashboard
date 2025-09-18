import React, { useState, useEffect, useMemo } from 'react';
import { httpsCallable } from 'firebase/functions';
import { functions } from '../firebase/config';

const listUsersCallable = httpsCallable(functions, 'listUsers');
const setUserRoleCallable = httpsCallable(functions, 'setUserRole');

const UserAvatar = ({ email }) => {
    const getInitials = (email) => email ? email.substring(0, 2).toUpperCase() : '??';
    const hashCode = (str) => {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            hash = str.charCodeAt(i) + ((hash << 5) - hash);
        }
        return hash;
    };
    const intToRGB = (i) => {
        const c = (i & 0x00FFFFFF).toString(16).toUpperCase();
        return "00000".substring(0, 6 - c.length) + c;
    };

    const bgColor = `#${intToRGB(hashCode(email || ''))}`;
    
    return (
        <div 
            className="w-16 h-16 rounded-full flex items-center justify-center text-white font-bold text-2xl flex-shrink-0"
            style={{ backgroundColor: bgColor, filter: 'brightness(0.9)' }}
        >
            {getInitials(email)}
        </div>
    );
};

const RoleBadge = ({ role }) => {
    const roleStyles = {
        admin: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
        encoder: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
        viewer: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
        none: 'bg-gray-100 text-gray-800 dark:bg-gray-600 dark:text-gray-200',
    };
    return (
        <span className={`px-3 py-1 font-semibold leading-tight rounded-full text-sm ${roleStyles[role] || roleStyles.none}`}>
            {role.toUpperCase()}
        </span>
    );
};


const UserManagementPage = () => {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [isUpdating, setIsUpdating] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');

    const fetchUsers = async () => {
        setLoading(true);
        setError(null);
        try {
            const result = await listUsersCallable();
            const sortedUsers = result.data.users.sort((a, b) => (a.email || '').localeCompare(b.email || ''));
            setUsers(sortedUsers);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchUsers();
    }, []);

    const handleRoleChange = async (uid, email, newRole) => {
        if (window.confirm(`Are you sure you want to change ${email}'s role to ${newRole.toUpperCase()}?`)) {
            setIsUpdating(uid);
            try {
                await setUserRoleCallable({ email: email, role: newRole });
                alert("Role updated successfully! The user may need to log out and log in again to see the changes.");
                setUsers(currentUsers => 
                    currentUsers.map(user => user.uid === uid ? { ...user, role: newRole } : user)
                );
            } catch (err) {
                alert(`Error: ${err.message}`);
            } finally {
                setIsUpdating(null);
            }
        }
    };

    const filteredUsers = useMemo(() => {
        return users.filter(user => user.email?.toLowerCase().includes(searchTerm.toLowerCase()));
    }, [users, searchTerm]);

    if (loading) return <div className="p-6 text-center text-gray-500 dark:text-gray-400">Loading users...</div>;
    if (error) return <div className="p-6 text-center text-red-500 dark:text-red-400">Error: {error}</div>;

    return (
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm">
            <div className="flex flex-wrap justify-between items-center mb-6 gap-4">
                <div>
                    <h2 className="text-2xl font-bold mb-1 text-gray-900 dark:text-gray-100">User Role Management</h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Assign roles to system users.</p>
                </div>
                <div className="w-full sm:w-auto">
                    <input 
                        type="text"
                        placeholder="Search by email..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full sm:w-72 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm py-2 px-3 bg-white dark:bg-gray-700 dark:text-white focus:ring-blue-500 focus:border-blue-500"
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredUsers.map(user => (
                    <div key={user.uid} className="bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg p-4 flex flex-col space-y-4">
                        <div className="flex items-center space-x-4">
                            <UserAvatar email={user.email} />
                            <div className="flex-grow">
                                <p className="font-semibold text-gray-800 dark:text-gray-100 break-all">{user.email}</p>
                                <p className="text-xs text-gray-500 dark:text-gray-400">
                                    Last sign in: {user.lastSignInTime ? new Date(user.lastSignInTime).toLocaleDateString() : 'Never'}
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center justify-between">
                            <RoleBadge role={user.role || 'none'} />
                            <select 
                                value={user.role || 'none'} 
                                onChange={(e) => handleRoleChange(user.uid, user.email, e.target.value)}
                                disabled={isUpdating === user.uid}
                                className="border-gray-300 dark:border-gray-500 rounded-md shadow-sm bg-white dark:bg-gray-600 dark:text-white focus:border-blue-300 focus:ring focus:ring-blue-200 focus:ring-opacity-50"
                            >
                                <option value="viewer">Viewer</option>
                                <option value="encoder">Encoder</option>
                                <option value="admin">Admin</option>
                                <option value="none">None</option>
                            </select>
                        </div>
                        {isUpdating === user.uid && <p className="text-sm text-center animate-pulse text-blue-500 dark:text-blue-400">Updating...</p>}
                    </div>
                ))}
            </div>
            {!loading && filteredUsers.length === 0 && (
                <div className="text-center py-16 text-gray-500 dark:text-gray-400">
                    <p className="font-semibold">No users found.</p>
                    <p className="text-sm">No users match your search criteria.</p>
                </div>
            )}
        </div>
    );
};

export default UserManagementPage;