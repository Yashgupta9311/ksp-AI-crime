import express from "express"
import { PrismaClient } from "@prisma/client"
import { verifyToken, applyDataScope } from "../middleware/auth.js"

const router = express.Router()
const prisma = new PrismaClient()

router.get("/", verifyToken, applyDataScope, async (req, res) => {
  try {
    const { crimeType, status, year, limit = 50 } = req.query
    const { scope } = req

    let where = {}

    if (scope.stationId) {
      where.stationId = scope.stationId
    } else if (scope.districtId) {
      where.station = { districtId: scope.districtId }
    }

    if (crimeType) where.crimeType = crimeType
    if (status)    where.status    = status
    if (year) where.date = {
      gte: new Date(`${year}-01-01`),
      lte: new Date(`${year}-12-31`)
    }

    const cases = await prisma.case.findMany({
      where,
      take:    parseInt(limit),
      orderBy: { date: "desc" },
      include: {
        station: { include: { district: true } },
        officer: true,
        accused: scope.canViewAccusedDetails ? { include: { accused: true } } : false,
        victims: {
          select: { victim: { select: { age: true, gender: true } } }
        }
      }
    })

    res.json({ cases, total: cases.length })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

export default router