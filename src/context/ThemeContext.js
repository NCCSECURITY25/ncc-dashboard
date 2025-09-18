import React, { createContext, useState, useEffect, useContext } from 'react';

const ThemeContext = createContext();

export const useTheme = () => useContext(ThemeContext);

export const ThemeProvider = ({ children }) => {
    const [theme, setTheme] = useState(
        // Kukunin natin ang naka-save na theme sa localStorage, o 'light' kung wala
        localStorage.getItem('theme') || 'light'
    );

    // Ito ang inayos at pinasimpleng logic.
    useEffect(() => {
        const root = window.document.documentElement; // Ito ang <html> tag

        // Kung ang theme ay 'dark', ilalagay natin ang 'dark' class.
        if (theme === 'dark') {
            root.classList.add('dark');
        } else {
        // Kung hindi (ibig sabihin, 'light'), tatanggalin natin ang 'dark' class.
            root.classList.remove('dark');
        }

        // Isave ang pinili sa localStorage.
        localStorage.setItem('theme', theme);
    }, [theme]); // Tatakbo ito tuwing magbabago ang theme.

    const toggleTheme = () => {
        setTheme(prevTheme => (prevTheme === 'light' ? 'dark' : 'light'));
    };

    return (
        <ThemeContext.Provider value={{ theme, toggleTheme }}>
            {children}
        </ThemeContext.Provider>
    );
};