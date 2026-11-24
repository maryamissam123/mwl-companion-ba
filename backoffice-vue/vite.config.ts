import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import { fileURLToPath, URL } from 'node:url'
import { VitePWA } from 'vite-plugin-pwa'; /

// https://vite.dev/config/
export default defineConfig({
    plugins: [
        vue(),
        VitePWA({
            registerType: 'autoUpdate', 
            includeAssets: ['apple-touch-icon-180x180.png'], 
            manifest: {
                name: 'MWL Companion', 
                short_name: 'Companion', 
                description: 'Mobile companion for Umbraco content', 
                start_url: '/',
                scope: '/', 
                display: 'standalone', 
                orientation: 'portrait', 
                background_color: '#ffffff', 
                theme_color: '#1b264f', 
                icons: [
                    { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' }, 
                    { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' }, 
                    { src: 'pwa-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }, 
                ],
            },
            workbox: {
                navigateFallbackDenylist: [/^\/api/], 
            },
            devOptions: {
                enabled: true, 
            },
        }),],
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./src', import.meta.url))
        }
    },
      build: {
        outDir: '../wwwroot', 
        emptyOutDir: true,
    },
})