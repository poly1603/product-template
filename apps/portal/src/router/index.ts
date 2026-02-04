import { createRouter, createWebHistory } from 'vue-router';
import HomePage from '../views/HomePage.vue';
import DownloadPage from '../views/DownloadPage.vue';
import DocsPage from '../views/DocsPage.vue';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomePage
    },
    {
      path: '/download',
      name: 'download',
      component: DownloadPage
    },
    {
      path: '/docs',
      name: 'docs',
      component: DocsPage
    },
    {
      path: '/docs/:slug',
      name: 'docs-detail',
      component: DocsPage
    }
  ]
});

export default router;
