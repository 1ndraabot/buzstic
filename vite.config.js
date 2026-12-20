import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
    plugins: [react()],
    server: {
        host: '127.0.0.1',
        port: 5180,
    },
    build: {
        rollupOptions: {
            output: {
                // Pecah library besar supaya tiap chunk di bawah 500 kB. Ini hanya
                // mengatur pengelompokan file build, tidak mengubah kode atau tampilan.
                manualChunks(id) {
                    if (!id.includes('node_modules')) return undefined;
                    if (/node_modules\/(react|react-dom|scheduler|react-router|react-router-dom|@remix-run)\//.test(id)) return 'vendor-react';
                    if (id.includes('@supabase')) return 'vendor-supabase';
                    if (id.includes('/motion') || id.includes('framer-motion') || id.includes('motion-dom') || id.includes('motion-utils')) return 'vendor-motion';
                    if (id.includes('/gsap/')) return 'vendor-gsap';
                    return 'vendor';
                },
            },
        },
    },
});