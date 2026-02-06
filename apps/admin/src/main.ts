import { createAdminApp, loadRuntimeConfig } from '@product/admin-common';
import 'tdesign-vue-next/es/style/index.css';
import '@product/admin-common/style.css';
import './styles.css';
import productConfig from './product.config';

loadRuntimeConfig()
  .catch(() => {})
  .finally(() => {
    createAdminApp(productConfig).mount('#app');
  });
