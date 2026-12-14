import { createApp } from 'vue'
import 'maplibre-gl/dist/maplibre-gl.css'
import './ui/panels.css'
import App from './App.vue'
import { i18n } from './i18n'

createApp(App).use(i18n).mount('#app')
