// app entry point, registers plugins and mounts the app
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { registerSW } from 'virtual:pwa-register'; 

import 'bootstrap/dist/css/bootstrap.min.css'
import 'bootstrap/dist/js/bootstrap.bundle.min.js'
import '@fortawesome/fontawesome-free/css/all.min.css'

// Umbraco design tokens imported after Bootstrap's CSS so our --bs-* overrides win the cascade and apply to every Bootstrap component globally.
import '@/styles/variables.css'

import App from './App.vue'
import router from './router'
import { useThemeStore } from '@/stores/theme' 

registerSW({ immediate: true }); // Registers the service worker as soon as the app loads

const app = createApp(App)
const pinia = createPinia() // kept in a variable so the theme can start before mounting
app.use(pinia)
app.use(router)

// sets the saved or device theme before the first screen is drawn
useThemeStore(pinia)

app.mount('#app')