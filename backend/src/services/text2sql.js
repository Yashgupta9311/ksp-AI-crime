import Groq from "groq-sdk"
import dotenv from "dotenv";

dotenv.config();

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })

const DB_SCHEMA = `
PostgreSQL Database Schema for Karnataka State Police SCRB:

Tables:
1. "District" (id, name, headquarter, latitude, longitude)
2. "Station" (id, name, stationCode, address, latitude, longitude, districtId)
3. "Officer" (id, name, rank, badgeNumber, stationId)
4. "Case" (id, firNumber, date, incidentDate, crimeType, ipcSection, 
           description, status, latitude, longitude, address, 
           beatName, villageArea, distanceFromPS, offenceDuration,
           firType, complaintMode, convictionCount, stationId, officerId)
5. "Accused" (id, name, age, gender, address, occupation, 
              priorCasesCount, isArrested, arrestDate)
6. "Victim" (id, age, gender, occupation, injuryType)
7. "CaseAccused" (caseId, accusedId, role)
8. "CaseVictim" (caseId, victimId)
9. "AccusedMovement" (id, accusedId, caseId, state, cityName, 
                      latitude, longitude, date, source, districtId)
10. "CrimeTrend" (id, districtId, crimeType, month, year, caseCount)
11. "CrimeHotspot" (id, districtId, crimeType, latitude, longitude, 
                    radius, caseCount, severity, month, year)

Rules:
- PostgreSQL identifiers are case sensitive.
- ALWAYS wrap EVERY table name and EVERY column name in double quotes.
- Correct examples:
  "Case"."officerId"
  "Case"."stationId"
  "Case"."crimeType"
  "Officer"."id"
  "Officer"."name"
  "Station"."districtId"
- Incorrect examples:
  "Case".officerId
  "Case".stationId
  Case.officerId
  Officer.id

- When using aliases, quote column names:
  c."officerId"
  c."stationId"
  c."crimeType"
  o."id"
  o."name"
  s."districtId"

- To join Case with District:
  "Case" c
  JOIN "Station" s ON c."stationId" = s."id"
  JOIN "District" d ON s."districtId" = d."id"

- To join Case with Officer:
  "Case" c
  JOIN "Officer" o ON c."officerId" = o."id"

- To join Case with Accused:
  "Case" c
  JOIN "CaseAccused" ca ON c."id" = ca."caseId"
  JOIN "Accused" a ON ca."accusedId" = a."id"

- To join Case with Victim:
  "Case" c
  JOIN "CaseVictim" cv ON c."id" = cv."caseId"
  JOIN "Victim" v ON cv."victimId" = v."id"

- Never use DROP, DELETE, UPDATE, INSERT, TRUNCATE, ALTER, CREATE

- Always add LIMIT 200 at the end unless the query uses COUNT, AVG, MIN, MAX, SUM without returning rows.

- Return ONLY raw SQL.
- No markdown.
- No backticks.
- No explanation.
- Every generated query must be valid PostgreSQL syntax.
CRITICAL:

After assigning an alias to a table, the original table name
MUST NEVER appear again anywhere in the query.

Example:

CORRECT:
SELECT d."name"
FROM "District" d
GROUP BY d."name"

WRONG:
SELECT "District"."name"
FROM "District" d
GROUP BY "District"."name"

Queries violating this rule are INVALID.
For text comparisons:

- Use ILIKE for case-insensitive matching.
- Do NOT combine LOWER()/UPPER() with ILIKE.
- Use either:
  column ILIKE '%value%'
  OR
  LOWER(column) LIKE LOWER('%value%')
- Prefer ILIKE.


`

export async function generateSQL(question, conversationHistory = [], scopeContext = "") {
  const response = await groq.chat.completions.create({
    model: "meta-llama/llama-4-scout-17b-16e-instruct",
    messages: [
      {
        role: "system",
        content: `You are a PostgreSQL expert for Karnataka Police database.

${DB_SCHEMA}

${scopeContext}

Return ONLY the raw SQL query starting with SELECT.
User may ask in Kannada or English — always return SQL only`
      },
      ...conversationHistory,
      { role: "user", content: `Convert to SQL: ${question}` }
    ],
    temperature: 0.1
  })

  let sql = response.choices[0].message.content.trim()
  // Safety — backticks/markdown hata do agar AI ne galti se daal diya
  sql = sql.replace(/```sql/gi, "").replace(/```/g, "").trim()
  return sql
}

export async function explainResult(question, data, sql, isKannada = false) {
  const summary = {
    totalRecords: data.length,
    sample: data.slice(0, 5)
  }

  const response = await groq.chat.completions.create({
    model: "meta-llama/llama-4-scout-17b-16e-instruct",
    messages: [{
      role: "system",
      content: isKannada
        ? `You are a police analyst. The user asked in Kannada. 
           Explain data clearly in 2-3 lines IN KANNADA LANGUAGE ONLY.
           Use Kannada script. Be factual and concise.`
        : `You are a police analyst for Karnataka State Police SCRB.
           Explain data clearly in 2-3 lines for a police officer. Be factual and concise.`
    }, {
      role: "user",
      content: `Question: ${question}
Result summary: ${JSON.stringify(summary)}
Give a clear answer.`
    }]
  })

  return response.choices[0].message.content.trim()
}

export async function detectVizType(question, data) {
  if (data.length === 0) return "simple"

  const response = await groq.chat.completions.create({
    model: "meta-llama/llama-4-scout-17b-16e-instruct",
    messages: [{
      role: "user",
      content: `Question: "${question}"
Data sample: ${JSON.stringify(data.slice(0, 3))}

Return ONLY one word: trend, hotspot, network, table, or simple`
    }]
  })

  return response.choices[0].message.content.trim().toLowerCase()
}