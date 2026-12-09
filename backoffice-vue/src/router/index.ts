import { createRouter, createWebHistory } from 'vue-router';
import ContentView from '@/views/ContentView.vue';
import NewsPageView from '@/views/NewsPageView.vue';
import MediaView from '@/views/MediaView.vue';

const router = createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    routes: [
        {
            path: '/',
            redirect: '/content',
        },
        {
            path: '/content/:id?',
            name: 'Content',
            component: ContentView 
        },
        {
            path: '/content/page/:id?',
            name: 'NewsPage',
            component: NewsPageView
        },
        {
            path: '/media/:id?',
            name: 'Media',
            component: MediaView
        },
        {
            path: '/:pathMatch(.*)*',
            redirect: '/',
        },
    ]
})

export default router