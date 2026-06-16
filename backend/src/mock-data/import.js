import "dotenv/config";
import { PrismaClient } from "@prisma/client"
import fs from "fs"
import csv from "csv-parser"
import path from "path"
import { getDistrictCoords } from "./districtCoordinates.js"


const prisma = new PrismaClient()
const CSV_PATH = path.join(
  process.cwd(),
  "src",
  "mock-data",
  "sample_fir.csv"
)
console.log("DATABASE_URL =", process.env.DATABASE_URL);

const districtCache = {}
const stationCache  = {}
const officerCache  = {}

async function getOrCreateDistrict(name) {
  if (districtCache[name]) return districtCache[name]
  const coords = getDistrictCoords(name)
  const district = await prisma.district.upsert({
    where:  { name },
    update: {},
    create: { name, headquarter: coords.headquarter, 
              latitude: coords.lat, longitude: coords.lng }
  })
  districtCache[name] = district
  return district
}

async function getOrCreateStation(unitName, districtId) {
  const key = `${unitName}-${districtId}`
  if (stationCache[key]) return stationCache[key]
  const station = await prisma.station.upsert({
    where:  { stationCode: unitName },
    update: {},
    create: { name: unitName, stationCode: unitName, 
              address: unitName, latitude: 0, longitude: 0, districtId }
  })
  stationCache[key] = station
  return station
}

async function getOrCreateOfficer(name, stationId) {
  const key = `${name}-${stationId}`
  if (officerCache[key]) return officerCache[key]
  const badge = `B-${Date.now()}-${Math.random().toString(36).slice(2,6)}`
  const officer = await prisma.officer.create({
    data: { name: name || "Unknown", rank: "Inspector", 
            badgeNumber: badge, stationId }
  })
  officerCache[key] = officer
  return officer
}

async function main() {
  console.log("Import starting...")
  
  const rows = []
  await new Promise((resolve, reject) => {
    fs.createReadStream(CSV_PATH)
      .pipe(csv())
      .on("data", row => rows.push(row))
      .on("end", resolve)
      .on("error", reject)
  })

  console.log(`Total rows: ${rows.length}`)

  let inserted = 0
  let failed   = 0
  const CHUNK  = 50

  for (let i = 0; i < rows.length; i += CHUNK) {
    const chunk = rows.slice(i, i + CHUNK)

    await Promise.all(chunk.map(async (row) => {
      try {
        const district = await getOrCreateDistrict(
          row["District_Name"]?.trim() || "Unknown"
        )
        const station = await getOrCreateStation(
          row["UnitName"]?.trim() || "Unknown",
          district.id
        )
        const officer = await getOrCreateOfficer(
          row["IOName"]?.trim() || "Unknown",
          station.id
        )

        const year  = parseInt(row["FIR_YEAR"])  || 2020
        const month = parseInt(row["FIR_MONTH"]) || 1
        const day   = parseInt(row["FIR_Day"])   || 1
        const date  = new Date(year, month - 1, day)

        await prisma.case.create({
          data: {
            firNumber:       row["KGID"]?.trim() || 
                            `FIR-${Date.now()}-${Math.random()}`,
            date,
            incidentDate:    date,
            crimeType:       row["CrimeGroup_Name"]?.trim()    || "Unknown",
            ipcSection:      row["ActSection"]?.trim()         || "Unknown",
            description:     row["CrimeHead_Name"]?.trim()     || "",
            status:          row["FIR_Stage"]?.trim()          || "open",
            latitude:        parseFloat(row["Latitude"])       || 0,
            longitude:       parseFloat(row["Longitude"])      || 0,
            address:         row["Place of Offence"]?.trim()   || "",
            beatName:        row["Beat_Name"]?.trim()          || null,
            villageArea:     row["Village_Area_Name"]?.trim()  || null,
            distanceFromPS:  parseFloat(row["Distance from PS"]) || null,
            offenceDuration: row["Offence_Duration"]?.trim()   || null,
            firType:         row["FIR Type"]?.trim()           || null,
            complaintMode:   row["Complaint_Mode"]?.trim()     || null,
            convictionCount: parseInt(row["Conviction Count"]) || 0,
            stationId:       station.id,
            officerId:       officer.id
          }
        })
        inserted++
      } catch (err) {
  failed++
  console.error("ERROR:", err.message)
}
    }))

    if (i % 1000 === 0) {
      console.log(`Progress: ${i} / ${rows.length} | ${inserted} |  ${failed}`)
    }
  }

  console.log(`\nDone!  Inserted: ${inserted} |  Failed: ${failed}`)
  await prisma.$disconnect()
}

main()