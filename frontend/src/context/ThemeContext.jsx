import React, { createContext, useEffect, useState } from 'react';

// Context to provide theme (light / dark) throughout the app
export const ThemeContext = createContext({
  theme: 'light',
  toggleTheme: () => {},
});

export const ThemeProvider = ({ children }) => {
  // Read persisted theme from localStorage; default to system preference if none saved
  const getInitialTheme = () => {
    const stored = window.localStorage.getItem('swiftslot_theme');
    if (stored) return stored;
    // Respect prefers-color-scheme media query
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    return prefersDark ? 'dark' : 'light';
  };

  const [theme, setTheme] = useState(getInitialTheme);

  useEffect(() => {
    // Apply data-theme attribute to html element
    document.documentElement.setAttribute('data-theme', theme);
    // Persist the choice
    window.localStorage.setItem('swiftslot_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'light' ? 'dark' : 'light'));
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};
