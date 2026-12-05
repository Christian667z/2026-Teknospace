/* GET /api/resources/categories — liste des catégories (public). */
import { createHandler, ok } from '../../server/http.js'
import { getCategories } from '../../server/content.js'

export default createHandler(async (_req, res) => {
  ok(res, { categories: await getCategories() })
})
