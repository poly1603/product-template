import { createApp } from 'vue';
import TDesign from 'tdesign-vue-next';
import 'tdesign-vue-next/es/style/index.css';
import './styles.css';
import App from './App.vue';
import router from './router';
import { loadRuntimeConfig } from './runtime-config';

loadRuntimeConfig()
  .catch(() => {})
  .finally(() => {
    createApp(App).use(router).use(TDesign).mount('#app');
  });
