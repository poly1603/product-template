import { defineAdminModule } from '@product/core/admin';

export default defineAdminModule({
  routes: [
    {
      path: '/training',
      name: 'TrainingHome',
      component: () => import('./views/TrainingHomePage.vue'),
      meta: { title: '培训管理', requiresAuth: true },
    },
    {
      path: '/training/courses',
      name: 'TrainingCourses',
      component: () => import('./views/TrainingCoursePage.vue'),
      meta: { title: '课程管理', requiresAuth: true },
    },
    {
      path: '/training/plans',
      name: 'TrainingPlans',
      component: () => import('./views/TrainingPlanPage.vue'),
      meta: { title: '培训计划', requiresAuth: true },
    },
    {
      path: '/training/certificates',
      name: 'TrainingCertificates',
      component: () => import('./views/TrainingCertificatePage.vue'),
      meta: { title: '证书管理', requiresAuth: true },
    },
  ],
  menus: [
    {
      name: '培训管理',
      icon: 'GraduationCap',
      path: '/training',
      children: [
        { name: '培训总览', path: '/training' },
        { name: '课程管理', path: '/training/courses' },
        { name: '培训计划', path: '/training/plans' },
        { name: '证书管理', path: '/training/certificates' },
      ],
    },
  ],
});
