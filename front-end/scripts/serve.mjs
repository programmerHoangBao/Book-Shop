import httpServer from 'http-server'
import portfinder from 'portfinder'

// Browser history routes share the HTML entry point. Let the static server
// handle assets, API requests and requests for specific files as usual.
function servePage(request, response, next) {
  const pathname = request.url.split('?')[0]
  const accept = request.headers.accept ?? '*/*'
  const wantsPage = accept.includes('text/html') || accept === '*/*'
  const isFileOrService = pathname.includes('.') || /^\/(api|assets)(\/|$)/i.test(pathname)
  if ((request.method === 'GET' || request.method === 'HEAD') && wantsPage && !isFileOrService) {
    request.url = '/index.html'
  }
  next()
}

const server = httpServer.createServer({
  root: 'dist',
  cache: -1,
  showDir: 'false',
  showDotfiles: false,
  username: process.env.NODE_HTTP_SERVER_USERNAME,
  password: process.env.NODE_HTTP_SERVER_PASSWORD,
  before: [servePage],
})

const port = process.env.PORT ? Number(process.env.PORT) : await portfinder.getPortPromise({ port: 8080 })
server.listen(port, () => {
  console.log(`Book Shop is available at http://localhost:${server.server.address().port}`)
})
