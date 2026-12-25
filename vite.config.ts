import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

// 音频内容的指纹：重新生成音频后会变，手机就会换掉旧缓存
const index = 'public/audio/index.json'
const audioVersion = existsSync(index) ? createHash('md5').update(readFileSync(index)).digest('hex').slice(0, 8) : 'none'

export default defineConfig({
  base: './',
  define: { __AUDIO_VERSION__: JSON.stringify(audioVersion) },
  plugins: [react(), VitePWA({
    registerType: 'prompt',
    manifest: {
      name: 'Gambatte Japanese', short_name: 'Gambatte', description: '从五十音到 N1，每天学一点日语', lang: 'zh-CN',
      display: 'standalone', background_color: '#12275C', theme_color: '#12275C', start_url: './', scope: './',
      icons: [
        { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
        { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    },
    workbox: {
      globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
      globIgnores: ['**/wenkai-more-*'], // 只有自己写愿望时才用得到，用到了再下载
      runtimeCaching: [{
        urlPattern: ({ url }) => url.pathname.endsWith('.woff2'),
        handler: 'CacheFirst',
        options: { cacheName: 'fonts', cacheableResponse: { statuses: [200] } },
      }, {
        urlPattern: ({ url }) => url.pathname.endsWith('.mp3'),
        handler: 'CacheFirst',
        // iPhone 播放音频时只请求一部分文件，所以要支持 rangeRequests，并且只缓存完整的回应
        options: { cacheName: 'audio', rangeRequests: true, cacheableResponse: { statuses: [200] } },
      }],
    },
  })],
  test: { testTimeout: 20_000, environment: 'jsdom', include: ['tests/**/*.test.{ts,tsx}'], setupFiles: ['tests/setup.ts'] },
})
