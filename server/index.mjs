import path from 'node:path'
import { fileURLToPath } from 'node:url' // 推荐使用这个标准库处理 ESM 路径
import express from 'express'
import compression from 'compression'
import httpProxy from 'http-proxy'

const __dirname = path.dirname(fileURLToPath(import.meta.url))


function staticRoute() {
  const staticRouter = express.Router()

  staticRouter.use('/1kcp', express.static(path.join(__dirname, 'dist')))
  staticRouter.use('/1kcp', (req, res) => {
    res.sendFile(path.join(__dirname, 'dist/index.html'))
  })

  return staticRouter
}

function dynamicRoute() {
  const dynamicRouter = express.Router()
  const proxy = httpProxy.createProxyServer({
    target: process.env.API_TARGET || 'http://127.0.0.1:8000',
    changeOrigin: true,
  })

  proxy.on('error', (err, req, res) => {
    console.error('Proxy Error:', err)
    if (!res.headersSent) {
      res.writeHead(502, { 'Content-Type': 'text/plain' })
    }
    res.end('Proxy Error')
  })

  dynamicRouter.use('/1kcp/api', (req, res) => {
    req.url = req.originalUrl.replace(/^\/1kcp/, '')
    proxy.web(req, res)
  })

  return dynamicRouter
}

async function createServer() {
  const app = express()
  app.disable('x-powered-by')
  app.use(compression())

  app.use(dynamicRoute())

  app.use(staticRoute())

  const PORT = 3000
  app.listen(PORT)
}

createServer()
