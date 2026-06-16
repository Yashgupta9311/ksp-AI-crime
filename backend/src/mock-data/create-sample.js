import fs from "fs";
import csv from "csv-parser";

const districtMap = new Map();
const LIMIT_PER_DISTRICT = 100;

const selectedRows = [];

fs.createReadStream("FIR_Details_Data.csv")
  .pipe(csv())
  .on("data", (row) => {
    const district = row["District_Name"]?.trim();

    if (!district) return;

    const count = districtMap.get(district) || 0;

    if (count < LIMIT_PER_DISTRICT) {
      selectedRows.push(row);
      districtMap.set(district, count + 1);
    }
  })
  .on("end", () => {
    console.log("Selected rows:", selectedRows.length);

    const headers = Object.keys(selectedRows[0]);

    const csvText = [
      headers.join(","),
      ...selectedRows.map((row) =>
        headers.map((h) => `"${String(row[h] ?? "").replace(/"/g, '""')}"`).join(",")
      ),
    ].join("\n");

    fs.writeFileSync("sample_fir.csv", csvText);

    console.log("sample_fir.csv created");
  });