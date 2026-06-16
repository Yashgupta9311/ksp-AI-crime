export const DISTRICT_COORDS = {
  "Bagalkot":         { lat: 16.1691, lng: 75.6615, headquarter: "Bagalkot" },
  "Ballari":          { lat: 15.1394, lng: 76.9214, headquarter: "Ballari" },
  "Belagavi":         { lat: 15.8497, lng: 74.4977, headquarter: "Belagavi" },
  "Bengaluru Rural":  { lat: 13.1986, lng: 77.5035, headquarter: "Bengaluru" },
  "Bengaluru Urban":  { lat: 12.9716, lng: 77.5946, headquarter: "Bengaluru" },
  "Bidar":            { lat: 17.9104, lng: 77.5199, headquarter: "Bidar" },
  "Chamarajanagar":   { lat: 11.9261, lng: 76.9437, headquarter: "Chamarajanagar" },
  "Chikkaballapura":  { lat: 13.4355, lng: 77.7315, headquarter: "Chikkaballapura" },
  "Chikkamagaluru":   { lat: 13.3161, lng: 75.7720, headquarter: "Chikkamagaluru" },
  "Chitradurga":      { lat: 14.2251, lng: 76.3980, headquarter: "Chitradurga" },
  "Dakshina Kannada": { lat: 12.8438, lng: 75.2479, headquarter: "Mangaluru" },
  "Davanagere":       { lat: 14.4644, lng: 75.9218, headquarter: "Davanagere" },
  "Dharwad":          { lat: 15.4589, lng: 75.0078, headquarter: "Dharwad" },
  "Gadag":            { lat: 15.4166, lng: 75.6167, headquarter: "Gadag" },
  "Hassan":           { lat: 13.0033, lng: 76.1004, headquarter: "Hassan" },
  "Haveri":           { lat: 14.7939, lng: 75.3996, headquarter: "Haveri" },
  "Kalaburagi":       { lat: 17.3297, lng: 76.8343, headquarter: "Kalaburagi" },
  "Kodagu":           { lat: 12.4244, lng: 75.7382, headquarter: "Madikeri" },
  "Kolar":            { lat: 13.1360, lng: 78.1294, headquarter: "Kolar" },
  "Koppal":           { lat: 15.3508, lng: 76.1547, headquarter: "Koppal" },
  "Mandya":           { lat: 12.5218, lng: 76.8951, headquarter: "Mandya" },
  "Mysuru":           { lat: 12.2958, lng: 76.6394, headquarter: "Mysuru" },
  "Raichur":          { lat: 16.2120, lng: 77.3566, headquarter: "Raichur" },
  "Ramanagara":       { lat: 12.7157, lng: 77.2819, headquarter: "Ramanagara" },
  "Shivamogga":       { lat: 13.9299, lng: 75.5681, headquarter: "Shivamogga" },
  "Tumakuru":         { lat: 13.3409, lng: 77.1010, headquarter: "Tumakuru" },
  "Udupi":            { lat: 13.3409, lng: 74.7421, headquarter: "Udupi" },
  "Uttara Kannada":   { lat: 14.8183, lng: 74.6060, headquarter: "Karwar" },
  "Vijayapura":       { lat: 16.8302, lng: 75.7100, headquarter: "Vijayapura" },
  "Yadgir":           { lat: 16.7710, lng: 77.1381, headquarter: "Yadgir" },
  "Vijayanagara":     { lat: 15.1394, lng: 76.9214, headquarter: "Hosapete" },
}

export function getDistrictCoords(name) {
  if (!name) return { lat: 15.3173, lng: 75.7139, headquarter: "Unknown" }
  
  if (DISTRICT_COORDS[name]) return DISTRICT_COORDS[name]
  
  const key = Object.keys(DISTRICT_COORDS).find(k =>
    k.toLowerCase().includes(name.toLowerCase()) ||
    name.toLowerCase().includes(k.toLowerCase())
  )
  
  return key ? DISTRICT_COORDS[key] : { 
    lat: 15.3173, 
    lng: 75.7139, 
    headquarter: name 
  }
}