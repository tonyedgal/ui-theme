import { createApp } from 'vue';
import { createUITheme } from '@ui-theme/vue';
import App from './vue-app.vue';

createApp(App)
  .use(
    createUITheme({
      defaultTheme: 'light',
      colorThemes: ['default', 'ocean'],
      duration: 0,
    })
  )
  .mount('#root');
