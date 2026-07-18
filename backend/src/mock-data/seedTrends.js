import dotenv from "dotenv"
dotenv.config({
  path: "./src/.env"
});
import { fileURLToPath } from "url"
import { dirname, join } from "path"

const __filename = fileURLToPath(import.meta.url)
const __dirname  = dirname(__filename)

dotenv.config({ path: join(__dirname, "../../.env") })

import { PrismaClient } from "@prisma/client"
const prisma = new PrismaClient()

async function main() {
  console.log("Seeding CrimeTrend...")

  const trends = await prisma.$queryRaw`
    SELECT
      s."districtId",
      c."crimeType",
      EXTRACT(MONTH FROM c.date)::int as month,
      EXTRACT(YEAR FROM c.date)::int  as year,
      COUNT(*)::int                   as "caseCount"
    FROM "Case" c
    JOIN "Station" s ON c."stationId" = s.id
    GROUP BY s."districtId", c."crimeType",
             EXTRACT(MONTH FROM c.date),
             EXTRACT(YEAR FROM c.date)
    ORDER BY year, month
  `

  console.log(`Total rows to insert: ${trends.length}`)

  let inserted = 0

  for (const t of trends) {
    await prisma.crimeTrend.upsert({
      where: {
        districtId_crimeType_month_year: {
          districtId: t.districtId,
          crimeType:  t.crimeType,
          month:      t.month,
          year:       t.year
        }
      },
      update: { caseCount: t.caseCount },
      create: {
        districtId: t.districtId,
        crimeType:  t.crimeType,
        month:      t.month,
        year:       t.year,
        caseCount:  t.caseCount
      }
    })
    inserted++
  }

  console.log(`Done — Inserted: ${inserted}`)
  await prisma.$disconnect()
}

main()