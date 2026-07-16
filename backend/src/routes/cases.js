import express from "express"
import { PrismaClient } from "@prisma/client"
import { verifyToken, applyDataScope } from "../middleware/auth.js"

const router = express.Router()
const prisma = new PrismaClient()
// Districts list
router.get("/districts", verifyToken, async (req, res) => {
  const districts = await prisma.district.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true }
  })
  res.json(districts)
})

// Stations list
router.get("/stations", verifyToken, async (req, res) => {
  const stations = await prisma.station.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, stationCode: true, districtId: true }
  })
  res.json(stations)
})
router.get("/stats", verifyToken, applyDataScope, async (req, res) => {
  try {
    const { scope } = req
    let where = {}
    if (scope.stationId)  where.stationId = scope.stationId
    else if (scope.districtId) where.station = { districtId: scope.districtId }

    // Total cases
    const total = await prisma.case.count({ where })

    // Status breakdown
    const statusBreakdown = await prisma.case.groupBy({
      by: ["status"],
      where,
      _count: { id: true }
    })

    // Top crime types
    const crimeTypes = await prisma.case.groupBy({
      by: ["crimeType"],
      where,
      _count: { id: true },
      orderBy: { _count: { id: "desc" } },
      take: 6
    })

    // Recent cases
    const recentCases = await prisma.case.findMany({
      where,
      take: 5,
      orderBy: { date: "desc" },
      select: {
        id: true, firNumber: true, crimeType: true,
        date: true, status: true,
        station: { select: { name: true, district: { select: { name: true } } } }
      }
    })

    // Monthly trend — last 6 months
    const sixMonthsAgo = new Date()
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6)

    const monthlyTrend = await prisma.$queryRaw`
      SELECT
        EXTRACT(MONTH FROM date)::int as month,
        EXTRACT(YEAR FROM date)::int  as year,
        COUNT(*)::int as count
      FROM "Case"
      WHERE date >= ${sixMonthsAgo}
      ORDER BY year, month
    `

    res.json({
      total,
      statusBreakdown: statusBreakdown.map(s => ({
        status: s.status,
        count:  s._count.id
      })),
      crimeTypes: crimeTypes.map(c => ({
        crimeType: c.crimeType,
        count:     c._count.id
      })),
      recentCases,
      monthlyTrend: JSON.parse(JSON.stringify(monthlyTrend, (_, v) =>
        typeof v === "bigint" ? Number(v) : v
      ))
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
}) 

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