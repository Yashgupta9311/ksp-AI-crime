import express from "express"
import { verifyToken, applyDataScope } from "../middleware/auth.js"
import { getCaseNetwork } from "../services/network.js"

const router = express.Router()

router.get("/", verifyToken, applyDataScope, async (req, res) => {
  try {
    if (!req.scope.canViewNetwork) {
      return res.status(403).json({ error: "Access denied — Admin only" })
    }

    const { districtId, crimeType } = req.query
    const scopedDistrict = req.scope.districtId || districtId

    const result = await getCaseNetwork(scopedDistrict, crimeType)
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

export default router