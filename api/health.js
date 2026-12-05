/* GET /api/health — état public de la plateforme (aucun secret). */
import { createHandler, ok } from '../server/http.js'
import { dbStatus } from '../server/db.js'

export default createHandler(async (_req, res) => {
  ok(res, {
    ...(await dbStatus()),
    app: 'TeknoSpace',
    version: '2.0.0',
  })
})
