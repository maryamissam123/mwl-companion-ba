import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import { fileURLToPath, URL } from 'node:url'
import { VitePWA } from 'vite-plugin-pwa'; // PWA plugin: generates the manifest and service worker

// https://vite.dev/config/
export default defineConfig({
    plugins: [
        vue(),
        VitePWA({
            registerType: 'autoUpdate', // New versions install silently in the background
            includeAssets: ['apple-touch-icon-180x180.png'], // Extra files to precache (iOS home screen icon)
            manifest: {
                name: 'MWL Companion', // Full app name (use your real name)
                short_name: 'Companion', // Name under the icon on the home screen
                description: 'Mobile companion for Umbraco content', // Shown in install dialogs
                start_url: '/', // Page that opens when the app is launched
                scope: '/', // URLs that belong to the app
                display: 'standalone', // Opens without the browser address bar, like a native app
                orientation: 'portrait', // Optional: lock to portrait on phones
                background_color: '#ffffff', // Splash screen background
                theme_color: '#1b264f', // Colour of the status bar (match your header)
                icons: [
                    { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' }, // Required minimum size
                    { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' }, // Required for the splash screen
                    { src: 'pwa-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }, // Android adaptive icon
                ],
            },
            workbox: {
                navigateFallbackDenylist: [/^\/api/], // Never serve index.html for API calls
            },
            devOptions: {
                enabled: true, // Lets you test the PWA with npm run dev
            },
        }),],
    resolve: {
        alias: {
            // @ now points to the src/ folder, so @/views = src/views etc.
            '@': fileURLToPath(new URL('./src', import.meta.url))
        }
    },
      build: {
        outDir: '../wwwroot', 
        emptyOutDir: true, // Needed because the folder is outside the Vue project; Vite clears it before each build
    },
})