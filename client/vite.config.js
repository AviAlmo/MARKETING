import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// הגדרת Vite — שרת הפיתוח של הלקוח רץ על פורט 5173.
// כתובת ה-API נקבעת ב-src/api/client.js (ברירת מחדל: http://localhost:8080/api).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    open: true,
  },
});
