import { defineAdminModule } from '@product/core/admin';
import { Users } from 'lucide-vue-next';

export default defineAdminModule({
  name: 'hr',
  order: 60,
  routes: [
    // ===== 首页门户 =====
    { path: '/hr', name: 'hr-home', component: () => import('./views/HrHomePage.vue'), meta: { title: '人事管理' } },

    // ===== 审批中心 =====
    { path: '/hr/pending', name: 'hr-pending', component: () => import('./views/PendingApprovalsPage.vue'), meta: { title: '待我审批' } },
    { path: '/hr/my-requests', name: 'hr-my-requests', component: () => import('./views/MyRequestsPage.vue'), meta: { title: '我的申请' } },

    // ===== 假勤申请 =====
    { path: '/hr/leave/apply', name: 'hr-leave-apply', component: () => import('./views/LeaveApplyPage.vue'), meta: { title: '请假申请' } },
    { path: '/hr/comp-leave/apply', name: 'hr-comp-leave-apply', component: () => import('./views/CompLeaveApplyPage.vue'), meta: { title: '调休申请' } },
    { path: '/hr/overtime/apply', name: 'hr-overtime-apply', component: () => import('./views/OvertimeApplyPage.vue'), meta: { title: '加班申请' } },
    { path: '/hr/going-out/apply', name: 'hr-going-out-apply', component: () => import('./views/GoingOutApplyPage.vue'), meta: { title: '外出申请' } },
    { path: '/hr/business-trip/apply', name: 'hr-business-trip-apply', component: () => import('./views/BusinessTripApplyPage.vue'), meta: { title: '出差申请' } },

    // ===== 人事办理 =====
    { path: '/hr/confirmation/apply', name: 'hr-confirmation-apply', component: () => import('./views/ConfirmationApplyPage.vue'), meta: { title: '转正申请' } },
    { path: '/hr/resignation/apply', name: 'hr-resignation-apply', component: () => import('./views/ResignationApplyPage.vue'), meta: { title: '离职申请' } },

    // ===== 管理配置 =====
    { path: '/hr/leave-types', name: 'hr-leave-types', component: () => import('./views/LeaveTypesPage.vue'), meta: { title: '假期类型' } },
    { path: '/hr/balance', name: 'hr-balance', component: () => import('./views/LeaveBalancePage.vue'), meta: { title: '余额管理' } },
    { path: '/hr/dashboard', name: 'hr-dashboard', component: () => import('./views/HrDashboardPage.vue'), meta: { title: '人事总览' } },
  ],
  menus: [
    {
      title: '人事管理',
      order: 60,
      icon: Users,
      items: [
        { label: '人事管理', path: '/hr', icon: Users },
      ],
    },
  ],
});
