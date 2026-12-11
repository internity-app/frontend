import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { VueQueryPlugin } from '@tanstack/vue-query'
import vue3GoogleLogin from 'vue3-google-login'
import { queryClient } from './lib/plugins/vue-query'
import router from './router'
import { i18n, loadLocaleMessages } from './lib/plugins/i18n'
import { currentLocale } from './lib/locale'

import '@fontsource/lexend/400.css'
import '@fontsource/lexend/500.css'
import '@fontsource/lexend/600.css'
import '@fontsource/lexend/700.css'
import './style.css'
import App from './App.vue'

const app = createApp(App)

app.use(createPinia())
app.use(router)
app.use(i18n)
app.use(VueQueryPlugin, { queryClient })
app.use(vue3GoogleLogin, {
  clientId: import.meta.env.VITE_GOOGLE_CLIENT_ID || 'dummy-client-id'
})

loadLocaleMessages(currentLocale.value).finally(() => app.mount('#app'))
