import { PrismaClient } from "@prisma/client"
import Groq from "groq-sdk"
import Graph from "graphology"
import { degreeCentrality } from "graphology-metrics/centrality/degree.js"
import componentsPkg from "graphology-components"
const { connectedComponents } = componentsPkg

const prisma = new PrismaClient()
const groq   = new Groq({ apiKey: process.env.GROQ_API_KEY })

export async function getCaseNetwork(districtId, crimeType) {
  let where = {}
  if (districtId) where.station   = { districtId: parseInt(districtId) }
  if (crimeType)  where.crimeType = { contains: crimeType, mode: "insensitive" }

  const cases = await prisma.case.findMany({
    where,
    take:    100,
    orderBy: { date: "desc" },
    select: {
      id: true, firNumber: true, crimeType: true,
      ipcSection: true, date: true, beatName: true,
      villageArea: true, status: true,
      station: { select: { name: true, district: { select: { name: true } } } }
    }
  })

  if (cases.length < 2) {
    return { nodes: [], edges: [], message: "Not enough cases for network analysis" }
  }

  const graph = new Graph({ multi: false, type: "undirected" })

  cases.forEach(c => graph.addNode(String(c.id), {
    firNumber:  c.firNumber,
    crimeType:  c.crimeType,
    ipcSection: c.ipcSection,
    date:       c.date,
    beatName:   c.beatName,
    status:     c.status,
    station:    c.station?.name,
    district:   c.station?.district?.name
  }))

  const edgeSet = new Set()

  for (let i = 0; i < cases.length; i++) {
    for (let j = i + 1; j < cases.length; j++) {
      const a = cases[i]
      const b = cases[j]
      let reason = null
      let weight = 0

      if (a.beatName && b.beatName &&
          a.beatName === b.beatName &&
          a.crimeType === b.crimeType) {
        reason = "same_beat_crime"
        weight = 3
      } else if (a.ipcSection && b.ipcSection &&
                 a.ipcSection === b.ipcSection) {
        const days = Math.abs(new Date(a.date) - new Date(b.date)) / 86400000
        if (days <= 30) {
          reason = "same_ipc_close_dates"
          weight = 2
        }
      } else if (a.villageArea && b.villageArea &&
                 a.villageArea === b.villageArea &&
                 a.crimeType === b.crimeType) {
        reason = "same_village_crime"
        weight = 2
      }

      if (reason) {
        const key = `${Math.min(a.id, b.id)}-${Math.max(a.id, b.id)}`
        if (!edgeSet.has(key)) {
          edgeSet.add(key)
          if (graph.hasNode(String(a.id)) && graph.hasNode(String(b.id))) {
            graph.addEdge(String(a.id), String(b.id), { reason, weight })
          }
        }
      }
    }
  }

  const connectedNodes = cases.filter(c => graph.degree(String(c.id)) > 0)

  if (connectedNodes.length === 0) {
    return { nodes: [], edges: [], message: "No connections found between cases" }
  }

  const degree      = degreeCentrality(graph)
  
  const components  = connectedComponents(graph)

const nodes = connectedNodes.map(c => ({
  id:               c.id,
  firNumber:        c.firNumber,
  crimeType:        c.crimeType,
  ipcSection:       c.ipcSection,
  date:             c.date,
  beatName:         c.beatName,
  station:          c.station?.name,
  district:         c.station?.district?.name,
  status:           c.status,
  degreeCentrality: parseFloat((degree[String(c.id)] || 0).toFixed(3)),
  connectionCount:  graph.degree(String(c.id))
}))

  const edges = []
  graph.forEachEdge((edge, attrs, source, target) => {
    edges.push({
      source:  parseInt(source),
      target:  parseInt(target),
      reason:  attrs.reason,
      weight:  attrs.weight
    })
  })

  const clusters = components
    .filter(comp => comp.length > 1)
    .map((comp, i) => {
      const clusterCases = comp
        .map(id => cases.find(c => String(c.id) === id))
        .filter(Boolean)
      return {
        clusterId:  i + 1,
        caseCount:  comp.length,
        crimeTypes: [...new Set(clusterCases.map(c => c.crimeType))],
        beats:      [...new Set(clusterCases.map(c => c.beatName).filter(Boolean))],
        possibleMO: [...new Set(clusterCases.map(c => c.crimeType))].length === 1
          ? `Repeat ${clusterCases[0]?.crimeType} pattern`
          : "Mixed crime pattern"
      }
    })
    .sort((a, b) => b.caseCount - a.caseCount)

  const explanation = await groq.chat.completions.create({
    model: "meta-llama/llama-4-scout-17b-16e-instruct",
    messages: [{
      role: "system",
      content: "You are a crime analyst. Explain case network findings in 2-3 lines for police."
    }, {
      role: "user",
      content: `${cases.length} cases analyzed, ${connectedNodes.length} connected, ${edges.length} connections, ${clusters.length} clusters.
Top cluster: ${clusters[0]?.caseCount} cases, crimes: ${clusters[0]?.crimeTypes?.join(", ")}.
Explain key findings briefly and also provide relevant suggestions.`
    }]
  })

  return {
    nodes,
    edges,
    clusters,
    topConnected: [...nodes]
      .sort((a, b) => b.connectionCount - a.connectionCount)
      .slice(0, 5),
    stats: {
      totalCasesAnalyzed: cases.length,
      connectedCases:     connectedNodes.length,
      totalConnections:   edges.length,
      totalClusters:      clusters.length
    },
    explanation: explanation.choices[0].message.content.trim()
  }
}