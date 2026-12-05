// Ce fichier configure Vite : le serveur de développement et la compilation du site.
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Empêche le serveur de développement de servir la base, les documents privés
// ou le fichier .env. La protection de production reste portée par Express.
function blockPrivateFiles() {
  return {
    name: 'teknospace-block-private-files',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        let url = req.url || ''
        try {
          url = decodeURIComponent(url)
        } catch {
          // URL mal encodée : on laisse Vite répondre normalement.
        }
        if (/(^|\/)(server\/(data|storage)|\.env|sauvegardes)(\/|$)/i.test(url)) {
          res.statusCode = 403
          res.setHeader('Content-Type', 'text/plain; charset=utf-8')
          res.end('Accès interdit.')
          return
        }
        next()
      })
    },
  }
}

export default defineConfig({
  plugins: [blockPrivateFiles(), react()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
    open: false,
    // Les archives de sauvegarde ne doivent pas être surveillées : copier une
    // base ou un .env dans un ZIP peut bloquer le watcher (EBUSY sous Windows).
    watch: {
      ignored: ['**/sauvegardes/**', '**/dist/**', '**/*.sqlite', '**/*.sqlite-*'],
    },
    // Le serveur de développement ne doit jamais exposer la base, les
    // données sources ni les documents personnels.
    fs: {
      strict: true,
      deny: [
        '.env',
        '.env.*',
        'server/data/**',
        'server/storage/**',
        'sauvegardes/**',
        '**/.git/**',
        '**/*.sqlite',
        '**/*.sqlite-*',
      ],
    },
  },
  preview: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined
          if (id.includes('maplibre-gl')) return 'maplibre'
          if (id.includes('/firebase/') || id.includes('/@firebase/')) return 'firebase'
          if (id.includes('recharts') || id.includes('d3-')) return 'charts'
          if (id.includes('lucide-react')) return 'icons'
          if (id.includes('@headlessui')) return 'headlessui'
          if (id.includes('/zod/')) return 'zod'
          if (
            id.includes('/react/') ||
            id.includes('/react-dom/') ||
            id.includes('/react-router/') ||
            id.includes('/react-router-dom/') ||
            id.includes('/@remix-run/') ||
            id.includes('/scheduler/')
          ) {
            return 'react-vendor'
          }
          return undefined
        },
      },
    },
  },
})
