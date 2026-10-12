import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { VueQueryPlugin } from '@tanstack/vue-query'
import vue3GoogleLogin from 'vue3-google-login'
import { queryClient } from './plugins/vue-query'
import router from './router'

import '@fontsource/lexend' // Custom Font
import './style.css'
import App from './App.vue'

const app = createApp(App)

app.use(createPinia())
app.use(router)
app.use(VueQueryPlugin, { queryClient })
app.use(vue3GoogleLogin, {
  clientId: import.meta.env.VITE_GOOGLE_CLIENT_ID || 'dummy-client-id'
})

app.mount('#app')
