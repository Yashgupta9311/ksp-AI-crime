import { PrismaClient } from "@prisma/client"
import Groq from "groq-sdk"
import { DBSCAN } from "density-clustering"

const prisma = new PrismaClient()
const groq   = new Groq({ apiKey: process.env.GROQ_API_KEY })

const CRIME_WEIGHTS = {
  MURDER:     10,
  RAPE:        10,
  KIDNAPPING:  8,
  ROBBERY:     7,
  ASSAULT:     5,
  BURGLARY:    4,
  THEFT:       2,
}

function getCrimeWeight(crimeType) {
  if (!crimeType) return 1
  const upper = crimeType.toUpperCase()
  for (const [key, weight] of Object.entries(CRIME_WEIGHTS)) {
    if (upper.includes(key)) return weight
  }
  return 1
}

function medianCenter(cases) {
  const lats = [...cases.map(c => c.latitude)].sort((a, b) => a - b)
  const lngs = [...cases.map(c => c.longitude)].sort((a, b) => a - b)
  const mid  = Math.floor(lats.length / 2)

  return {
    lat: lats.length % 2 === 0 ? (lats[mid-1] + lats[mid]) / 2 : lats[mid],
    lng: lngs.length % 2 === 0 ? (lngs[mid-1] + lngs[mid]) / 2 : lngs[mid]
  }
}

function calculateRiskScore(cases) {
  const now = new Date()

  const severityScore = Math.min(
    cases.reduce((sum, c) => sum + getCrimeWeight(c.crimeType), 0) * 2,
    50
  )

  const recencyScore = Math.min(
    cases.reduce((sum, c) => {
      const days = (now - new Date(c.date)) / (1000 * 60 * 60 * 24)
      return sum + (days <= 30 ? 10 : days <= 60 ? 7 : days <= 90 ? 4 : 0)
    }, 0),
    30
  )

  const countScore = Math.min(cases.length * 2, 20)

  return severityScore + recencyScore + countScore
}

function getSeverityBand(score) {
  if (score >= 76) return "critical"
  if (score >= 51) return "high"
  if (score >= 26) return "medium"
  return "low"
}

export async function findHotspots(districtId, crimeType, year) {
  let where = {
    latitude:  { not: 0 },
    longitude: { not: 0 }
  }

  if (districtId) where.station   = { districtId: parseInt(districtId) }
  if (crimeType)  where.crimeType = { contains: crimeType, mode: "insensitive" }
  if (year)       where.date      = {
    gte: new Date(`${year}-01-01`),
    lte: new Date(`${year}-12-31`)
  }

  const cases = await prisma.case.findMany({
    where,
    select: {
      id: true, crimeType: true, date: true,
      latitude: true, longitude: true, address: true,
      station: { select: { name: true, district: { select: { name: true } } } }
    }
  })

  if (cases.length < 3) {
    return { hotspots: [], message: "Not enough data for clustering" }
  }

  const coords   = cases.map(c => [c.latitude, c.longitude])
  const dbscan   = new DBSCAN()
  const clusters = dbscan.run(coords, 0.02, 3)

  const hotspots = clusters.map(cluster => {
    const clusterCases = cluster.map(i => cases[i])
    const center       = medianCenter(clusterCases)
    const riskScore    = calculateRiskScore(clusterCases)
    const crimeTypes   = [...new Set(clusterCases.map(c => c.crimeType))]

    return {
      center,
      caseCount:  clusterCases.length,
      crimeTypes,
      riskScore,
      severity:   getSeverityBand(riskScore),
      district:   clusterCases[0]?.station?.district?.name,
      cases:      clusterCases.map(c => ({
        id: c.id, crimeType: c.crimeType,
        date: c.date, address: c.address
      }))
    }
  })

  hotspots.sort((a, b) => b.riskScore - a.riskScore)

  const explanation = await groq.chat.completions.create({
    model: "meta-llama/llama-4-scout-17b-16e-instruct",
    messages: [{
      role: "system",
content: `
Total hotspots: ${hotspots.length}
Average risk score: ${
  hotspots.reduce((s,h)=>s+h.riskScore,0)/hotspots.length
}

Top hotspots:
${hotspots.slice(0,3).map(h =>
  `Cases:${h.caseCount}, Risk:${h.riskScore}, Crimes:${h.crimeTypes.join(",")}`
).join("\n")}

coordinates:${coords} 

Give a 2-3 line summary and some location realted alerts in single line and find clear location in single line using coordinates.
`
    }]
  })

  return {
    hotspots,
    totalClusters: hotspots.length,
    noiseCases:    cases.length - clusters.flat().length,
    explanation:   explanation.choices[0].message.content.trim()
  }
}