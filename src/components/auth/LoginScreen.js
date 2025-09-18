// Filename: src/components/auth/LoginScreen.js

import React, { useState } from 'react';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../../firebase/config'; // Tandaan: ../../ kasi dalawang folder paitaas

const LoginScreen = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');

    const handleLogin = async (e) => {
        e.preventDefault();
        setError('');
        try {
            await signInWithEmailAndPassword(auth, email, password);
        } catch (err) {
            setError('Failed to log in. Please check your email and password.');
            console.error(err);
        }
    };

    return (
        <div className="relative min-h-screen flex items-center justify-center p-4" style={{ background: "url('https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1773&q=80') no-repeat center center fixed", backgroundSize: 'cover' }}>
            <div className="absolute inset-0 bg-gray-900 bg-opacity-60 z-0"></div>
            <div className="relative w-full max-w-md mx-auto z-10">
                <div className="rounded-2xl shadow-2xl p-8" style={{ background: 'rgba(255, 255, 255, 0.15)', backdropFilter: 'blur(20px)', border: '1px solid rgba(255, 255, 255, 0.2)'}}>
                    <h1 className="text-3xl font-bold text-white text-center mb-6">Admin Login</h1>
                    <form onSubmit={handleLogin}>
                        <input
                            type="email"
                            placeholder="Email"
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                            className="w-full bg-white/20 text-white placeholder-gray-300 border border-transparent rounded-lg py-3 px-4 mb-4 focus:outline-none focus:ring-2 focus:ring-blue-400"
                        />
                        <input
                            type="password"
                            placeholder="Password"
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                            className="w-full bg-white/20 text-white placeholder-gray-300 border border-transparent rounded-lg py-3 px-4 mb-6 focus:outline-none focus:ring-2 focus:ring-blue-400"
                        />
                        <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-lg transition duration-300">
                            Login
                        </button>
                    </form>
                    {error && <p className="text-center text-red-300 mt-4">{error}</p>}
                </div>
            </div>
        </div>
    );
};

export default LoginScreen;
