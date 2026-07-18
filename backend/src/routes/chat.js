import express from "express"
import { PrismaClient } from "@prisma/client"
import { verifyToken, applyDataScope } from "../middleware/auth.js"
import { generateSQL, explainResult, detectVizType } from "../services/text2sql.js"
import Redis from "ioredis"

const router = express.Router()
const prisma = new PrismaClient()
const redis = new Redis(process.env.REDIS_URL)

router.post("/", verifyToken, applyDataScope, async (req, res) => {
  const startTime = Date.now()
  let dbError = null

  try {
    const { question, sessionId = "default" } = req.body

    if (!question) {
      return res.status(400).json({ error: "Question required" })
    }

    const historyKey = `chat:${req.user.userId}:${sessionId}`
    const cached = await redis.get(historyKey)
    const history = cached ? JSON.parse(cached) : []


let scopeContext = ""
if (req.scope.stationId) {
  scopeContext = `IMPORTANT: This user can ONLY see data for stationId = ${req.scope.stationId}. 
  Always add WHERE c."stationId" = ${req.scope.stationId}.
  If the question asks about other stations or districts, still answer for stationId = ${req.scope.stationId} only and mention the restriction in your explanation.`
}
     else if (req.scope.districtId) {
      scopeContext = `IMPORTANT: This user can ONLY see data for districtId = ${req.scope.districtId}. JOIN "Station" s ON c."stationId" = s.id and add WHERE s."districtId" = ${req.scope.districtId}.
       If the question asks about other stations or districts, still answer for districtId = ${req.scope.districtId} only and mention the restriction in your explanation.`
    }

    const sql = await generateSQL(question, history, scopeContext)

    const dangerous = ["DROP", "DELETE", "UPDATE", "INSERT", "TRUNCATE"]

    if (dangerous.some(k => sql.toUpperCase().includes(k))) {
      return res.status(400).json({ error: "Invalid query generated" })
    }

    let data = []

    try {
      data = await prisma.$queryRawUnsafe(sql)

      data = JSON.parse(
        JSON.stringify(data, (_, v) =>
          typeof v === "bigint" ? v.toString() : v
        )
      )
    } catch (err) {
      dbError = err.message
    }
// Kannada detect karo
const isKannada = /[\u0C80-\u0CFF]/.test(question)

const answer = dbError
  ? "Sorry, could not fetch data. Please rephrase."
  : data.length === 0
  ? isKannada 
    ? "ನಿಮ್ಮ ಪ್ರಶ್ನೆಗೆ ಯಾವುದೇ ದಾಖಲೆಗಳು ಕಂಡುಬಂದಿಲ್ಲ."
    : "No records found for this query."
  : await explainResult(question, data, sql, isKannada)

    const vizType =
      data.length > 0
        ? await detectVizType(question, data)
        : "simple"

    const updatedHistory = [
      ...history,
      { role: "user", content: question },
      { role: "assistant", content: answer }
    ].slice(-10)

    await redis.setex(historyKey, 3600, JSON.stringify(updatedHistory))

    await prisma.queryLog.create({
      data: {
        userId: req.user.userId,
        question,
        sqlGenerated: sql,
        resultCount: data.length,
        responseTime: Date.now() - startTime
      }
    })

    res.json({
      answer,
      sql,
      data,
      dbError,
      vizType,
      resultCount: data.length,
      responseTime: Date.now() - startTime
    })
  } catch (err) {
    console.error(err)

    res.status(500).json({
      error: err.message,
      dbError
    })
  }
})

//  DELETE se POST me badla — preflight avoid karne ke liye (DELETE method hamesha preflight trigger karta hai)
router.post("/history/:sessionId/clear", verifyToken, async (req, res) => {
  const key = `chat:${req.user.userId}:${req.params.sessionId}`

  await redis.del(key)

  res.json({
    message: "History cleared"
  })
})

export default router