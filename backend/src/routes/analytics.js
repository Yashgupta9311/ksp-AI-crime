import express from "express"
import { PrismaClient } from "@prisma/client"
import { verifyToken, applyDataScope, requireRole } from "../middleware/auth.js"
import { zScoreAnomaly, cusumDetection, detectSeasonality, runFullAnalysis } from "../services/intelligence.js"
import { findHotspots } from "../services/hotspot.js"

const router = express.Router()
const prisma = new PrismaClient()

router.get("/trends", verifyToken, applyDataScope, async (req, res) => {
  try {
    const { districtId, crimeType, year } = req.query
    let where = {}
    if (req.scope.districtId) where.districtId = req.scope.districtId
    if (districtId) where.districtId = parseInt(districtId)
if (crimeType) {
  where.crimeType = {
    contains: crimeType,
    mode: "insensitive"
  }
}
    if (year) where.year = parseInt(year)

    const trends = await prisma.crimeTrend.findMany({
      where,
      orderBy: [{ year: "asc" }, { month: "asc" }],
      include: { district: { select: { name: true } } }
    })
    res.json({ trends, total: trends.length })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.get("/intelligence", verifyToken, applyDataScope, async (req, res) => {
  try {
    if (!req.scope.canViewAnalytics) return res.status(403).json({ error: "Access denied" })

    const { districtId, crimeType } = req.query
    if (!districtId || !crimeType) return res.status(400).json({ error: "districtId and crimeType required" })

    const trends = await prisma.crimeTrend.findMany({
      where: { districtId: parseInt(districtId), crimeType, month: { not: 0 } },
      orderBy: [{ year: "asc" }, { month: "asc" }],
      include: { district: { select: { name: true } } }
    })

    if (trends.length < 3) return res.status(400).json({ error: "Not enough trend data" })

    const result = await runFullAnalysis(trends, trends[0].district.name, crimeType)
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.get("/alerts", verifyToken, applyDataScope, async (req, res) => {
  try {
    if (!req.scope.canViewAnalytics) return res.status(403).json({ error: "Access denied" })

    let where = { month: { not: 0 } }
    if (req.scope.districtId) where.districtId = req.scope.districtId

    const allTrends = await prisma.crimeTrend.findMany({
      where,
      orderBy: [{ year: "asc" }, { month: "asc" }],
      include: { district: { select: { name: true } } }
    })

    const grouped = {}
    allTrends.forEach(t => {
      const key = `${t.districtId}-${t.crimeType}`
      if (!grouped[key]) grouped[key] = []
      grouped[key].push(t)
    })

    const alerts = []
    Object.values(grouped).forEach(trends => {
      if (trends.length < 3) return
      const districtName = trends[0].district.name
      const crimeType = trends[0].crimeType

      const zscore = zScoreAnomaly(trends)
      if (zscore.isAnomaly) alerts.push({
        type: "anomaly", severity: zscore.severity,
        district: districtName, crimeType,
        message: `${crimeType} in ${districtName}: Z-Score ${zscore.zScore} — ${zscore.severity.toUpperCase()}`,
        details: zscore
      })

      const cusum = cusumDetection(trends)
      if (cusum.driftDetected) alerts.push({
        type: "drift", severity: "warning",
        district: districtName, crimeType,
        message: `Gradual increase in ${crimeType} in ${districtName}`,
        details: cusum
      })

      const season = detectSeasonality(trends)
      const currentMonth = new Date().getMonth() + 1
      if (season.peakMonths?.some(p => p.month === currentMonth)) alerts.push({
        type: "seasonal", severity: "info",
        district: districtName, crimeType,
        message: `Peak month for ${crimeType} in ${districtName} — extra vigilance recommended`,
        details: season
      })
    })

    const order = { critical: 0, warning: 1, info: 2 }
    alerts.sort((a, b) => (order[a.severity] ?? 3) - (order[b.severity] ?? 3))

    res.json({ alerts, total: alerts.length })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.get("/hotspots", verifyToken, applyDataScope, async (req, res) => {
  try {
    if (!req.scope.canViewAnalytics) return res.status(403).json({ error: "Access denied" })
    const { districtId, crimeType, year } = req.query
    const result = await findHotspots(req.scope.districtId || districtId, crimeType, year)
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.post("/seed-trends", verifyToken, requireRole("scrb_admin"), async (req, res) => {
  try {
    const trends = await prisma.$queryRaw`
      SELECT s."districtId", c."crimeType",
        EXTRACT(MONTH FROM c.date)::int as month,
        EXTRACT(YEAR FROM c.date)::int  as year,
        COUNT(*)::int as "caseCount"
      FROM "Case" c
      JOIN "Station" s ON c."stationId" = s.id
      GROUP BY s."districtId", c."crimeType",
        EXTRACT(MONTH FROM c.date), EXTRACT(YEAR FROM c.date)
      ORDER BY year, month
    `

    let inserted = 0
    for (const t of trends) {
      await prisma.crimeTrend.upsert({
        where: { districtId_crimeType_month_year: { districtId: t.districtId, crimeType: t.crimeType, month: t.month, year: t.year } },
        update: { caseCount: t.caseCount },
        create: { districtId: t.districtId, crimeType: t.crimeType, month: t.month, year: t.year, caseCount: t.caseCount }
      })
      inserted++
    }
    res.json({ message: "Trends seeded", inserted })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

export default router