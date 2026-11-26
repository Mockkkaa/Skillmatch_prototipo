import { createContext, useContext, useState, useEffect } from 'react';

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('skillmatch_theme');
    return saved || 'light';
  });

  useEffect(() => {
    const root = document.documentElement;

    // Agregar clase de transición antes del cambio
    root.classList.add('theme-transitioning');

    // Aplicar el tema
    root.setAttribute('data-theme', theme);
    localStorage.setItem('skillmatch_theme', theme);

    // Remover clase de transición después de la animación
    const timeout = setTimeout(() => {
      root.classList.remove('theme-transitioning');
    }, 600);

    return () => clearTimeout(timeout);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const isDark = theme === 'dark';

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, isDark }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within ThemeProvider');
  return context;
}
