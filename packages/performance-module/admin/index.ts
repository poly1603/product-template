import { defineAdminModule } from '@product/core/admin';

export default defineAdminModule({
  routes: [
    {
      path: '/performance',
      name: 'PerformanceHome',
      component: () => import('./views/PerformanceHomePage.vue'),
      meta: { title: '绩效考核', requiresAuth: true },
    },
    {
      path: '/performance/cycles',
      name: 'PerformanceCycles',
      component: () => import('./views/PerformanceCyclePage.vue'),
      meta: { title: '考核周期', requiresAuth: true },
    },
    {
      path: '/performance/kpis',
      name: 'PerformanceKpis',
      component: () => import('./views/PerformanceKpiPage.vue'),
      meta: { title: 'KPI模板', requiresAuth: true },
    },
    {
      path: '/performance/reviews',
      name: 'PerformanceReviews',
      component: () => import('./views/PerformanceReviewPage.vue'),
      meta: { title: '我的考核', requiresAuth: true },
    },
  ],
  menus: [
    {
      name: '绩效考核',
      icon: 'Target',
      path: '/performance',
      children: [
        { name: '绩效总览', path: '/performance' },
        { name: '考核周期', path: '/performance/cycles' },
        { name: 'KPI模板', path: '/performance/kpis' },
        { name: '我的考核', path: '/performance/reviews' },
      ],
    },
  ],
});
