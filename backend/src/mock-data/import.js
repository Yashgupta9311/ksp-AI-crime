import dotenv from "dotenv";

dotenv.config({
  path: "./src/.env"
});


import { PrismaClient } from "@prisma/client";
import fs from "fs";
import csv from "csv-parser";
import path from "path";
import { getDistrictCoords } from "./districtCoordinates.js";

const prisma = new PrismaClient();

const CSV_PATH = path.join(
  process.cwd(),
  "src",
  "mock-data",
  "sample_fir.csv"
);

const districtCache = {};
const stationCache = {};
const officerCache = {};

async function getOrCreateDistrict(name) {
  if (districtCache[name]) return districtCache[name];

  let district = await prisma.district.findUnique({
    where: { name }
  });

  if (!district) {
    const coords = getDistrictCoords(name);

    district = await prisma.district.create({
      data: {
        name,
        headquarter: coords.headquarter,
        latitude: coords.lat,
        longitude: coords.lng
      }
    });
  }

  districtCache[name] = district;
  return district;
}

async function getOrCreateStation(unitName, districtId) {
  const key = `${unitName}-${districtId}`;

  if (stationCache[key]) return stationCache[key];

  let station = await prisma.station.findUnique({
    where: {
      stationCode: unitName
    }
  });

  if (!station) {
    station = await prisma.station.create({
      data: {
        name: unitName,
        stationCode: unitName,
        address: unitName,
        latitude: 0,
        longitude: 0,
        districtId
      }
    });
  }

  stationCache[key] = station;
  return station;
}

async function getOrCreateOfficer(name, stationId) {
  const key = `${name}-${stationId}`;

  if (officerCache[key]) return officerCache[key];

  let officer = await prisma.officer.findFirst({
    where: {
      name,
      stationId
    }
  });

  if (!officer) {
    officer = await prisma.officer.create({
      data: {
        name: name || "Unknown",
        rank: "Inspector",
        badgeNumber: `B-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        stationId
      }
    });
  }

  officerCache[key] = officer;
  return officer;
}

async function main() {
  console.log("Import starting...");

  const rows = [];

  await new Promise((resolve, reject) => {
    fs.createReadStream(CSV_PATH)
      .pipe(csv())
      .on("data", row => rows.push(row))
      .on("end", resolve)
      .on("error", reject);
  });

  console.log(`Total rows: ${rows.length}`);

  let inserted = 0;
  let skipped = 0;
  let failed = 0;

  for (const row of rows) {
    try {
      const district = await getOrCreateDistrict(
        row["District_Name"]?.trim() || "Unknown"
      );

      const station = await getOrCreateStation(
        row["UnitName"]?.trim() || "Unknown",
        district.id
      );

      const officer = await getOrCreateOfficer(
        row["IOName"]?.trim() || "Unknown",
        station.id
      );

      const firNumber =
        row["KGID"]?.trim() ||
        `FIR-${Date.now()}-${Math.random()}`;

      const exists = await prisma.case.findUnique({
        where: {
          firNumber
        }
      });

      if (exists) {
        skipped++;
        continue;
      }

      const year = parseInt(row["FIR_YEAR"]) || 2020;
      const month = parseInt(row["FIR_MONTH"]) || 1;
      const day = parseInt(row["FIR_Day"]) || 1;

      const date = new Date(year, month - 1, day);

      await prisma.case.create({
        data: {
          firNumber,
          date,
          incidentDate: date,
          crimeType: row["CrimeGroup_Name"]?.trim() || "Unknown",
          ipcSection: row["ActSection"]?.trim() || "Unknown",
          description: row["CrimeHead_Name"]?.trim() || "",
          status: row["FIR_Stage"]?.trim() || "open",
          latitude: parseFloat(row["Latitude"]) || 0,
          longitude: parseFloat(row["Longitude"]) || 0,
          address: row["Place of Offence"]?.trim() || "",
          beatName: row["Beat_Name"]?.trim() || null,
          villageArea: row["Village_Area_Name"]?.trim() || null,
          distanceFromPS:
            parseFloat(row["Distance from PS"]) || null,
          offenceDuration:
            row["Offence_Duration"]?.trim() || null,
          firType: row["FIR Type"]?.trim() || null,
          complaintMode:
            row["Complaint_Mode"]?.trim() || null,
          convictionCount:
            parseInt(row["Conviction Count"]) || 0,
          stationId: station.id,
          officerId: officer.id
        }
      });

      inserted++;

      if (inserted % 100 === 0) {
        console.log(
          `Inserted ${inserted} | Skipped ${skipped} | Failed ${failed}`
        );
      }
    } catch (err) {
      failed++;
      console.error(err.message);
    }
  }

  console.log("\n========== IMPORT COMPLETE ==========");
  console.log("Inserted :", inserted);
  console.log("Skipped  :", skipped);
  console.log("Failed   :", failed);

  await prisma.$disconnect();
}

main().catch(async err => {
  console.error(err);
  await prisma.$disconnect();
});