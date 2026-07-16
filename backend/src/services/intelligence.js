import Groq from "groq-sdk"
import * as ss from "simple-statistics"

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })

export function zScoreAnomaly(monthlyCounts) {
  if (monthlyCounts.length < 3) 
    return { isAnomaly: false, reason: "Not enough data" }

  const values  = monthlyCounts.map(m => m.caseCount)
  const current = values[values.length - 1]
  const history = values.slice(0, -1)

  const avg    = ss.mean(history)
  const std    = ss.standardDeviation(history)
  const zScore = std === 0 ? 0 : (current - avg) / std

  return {
    zScore:    parseFloat(zScore.toFixed(2)),
    mean:      parseFloat(avg.toFixed(2)),
    std:       parseFloat(std.toFixed(2)),
    current,
    isAnomaly: Math.abs(zScore) > 2,
    severity:  Math.abs(zScore) > 3 ? "critical"
             : Math.abs(zScore) > 2 ? "warning"
             : "normal",
    message:   `Z-Score: ${zScore.toFixed(2)} | Current: ${current} | Mean: ${avg.toFixed(1)}`
  }
}

export function cusumDetection(monthlyCounts, threshold = 5) {
  if (monthlyCounts.length < 3)
    return { driftDetected: false, reason: "Not enough data" }

  const values  = monthlyCounts.map(m => m.caseCount)
  const avg     = ss.mean(values)
  let cusumHigh = 0
  let cusumLow  = 0
  const alerts  = []

  values.forEach((val, i) => {
    cusumHigh = Math.max(0, cusumHigh + (val - avg - threshold / 2))
    cusumLow  = Math.max(0, cusumLow  + (avg - val - threshold / 2))

    if (cusumHigh > threshold) alerts.push({
      month: monthlyCounts[i].month,
      year:  monthlyCounts[i].year,
      direction: "upward",
      cusum: parseFloat(cusumHigh.toFixed(2))
    })

    if (cusumLow > threshold) alerts.push({
      month: monthlyCounts[i].month,
      year:  monthlyCounts[i].year,
      direction: "downward",
      cusum: parseFloat(cusumLow.toFixed(2))
    })
  })

  return {
    driftDetected: alerts.length > 0,
    alerts,
    message: alerts.length > 0
      ? `${alerts.length} drift point(s) detected`
      : "No drift detected"
  }
}

export function predictCrime(monthlyCounts) {
  if (monthlyCounts.length < 4)
    return { predictions: [], reason: "Need 4+ months" }

  const values = monthlyCounts.map(m => m.caseCount)
  const last   = monthlyCounts[monthlyCounts.length - 1]
  const n      = values.length

  // Library se regression
  const pairs      = values.map((v, i) => [i, v])
  const reg        = ss.linearRegression(pairs)
  const regLine    = ss.linearRegressionLine(reg)
  const r2         = ss.rSquared(pairs, regLine)

  // Weighted moving average
  const last3  = values.slice(-3)
  const weights = [0.2, 0.3, 0.5]
  const wma    = Math.round(
    last3.reduce((sum, v, i) => sum + v * weights[i], 0)
  )

  // Holt-Winters (simple version)
  let level = values[0]
  let trend = values[1] - values[0]
  values.forEach((val, i) => {
    if (i === 0) return
    const prev = level
    level = 0.3 * val + 0.7 * (level + trend)
    trend = 0.1 * (level - prev) + 0.9 * trend
  })

  const predictions = [1, 2, 3].map(future => {
    const totalMonths = last.month + future
    const linear      = Math.max(0, Math.round(regLine(n + future - 1)))
    const holt        = Math.max(0, Math.round(level + future * trend))
    const recommended = Math.round((linear + wma + holt) / 3)

    return {
      month:       ((totalMonths - 1) % 12) + 1,
      year:        last.year + Math.floor((totalMonths - 1) / 12),
      linear, wma, holt, recommended
    }
  })

  return {
    rSquared:       parseFloat(r2.toFixed(3)),
    confidence:     `${(r2 * 100).toFixed(1)}%`,
    trendDirection: reg.m > 1  ? "strongly increasing"
                  : reg.m > 0  ? "slightly increasing"
                  : reg.m < -1 ? "strongly decreasing"
                  : reg.m < 0  ? "slightly decreasing"
                  : "stable",
    predictions,
    note: "Ensemble: Linear Regression + WMA + Holt-Winters"
  }
}

export function detectSeasonality(monthlyCounts) {
  if (monthlyCounts.length < 12)
    return { peakMonths: [], reason: "Need 12+ months" }

  const monthlyAvg = Array.from({ length: 12 }, (_, i) => {
    const monthData = monthlyCounts.filter(m => m.month === i + 1)
    const avg       = monthData.length > 0
      ? ss.mean(monthData.map(m => m.caseCount)) : 0
    return { month: i + 1, avg: parseFloat(avg.toFixed(2)) }
  })

  const overallAvg = ss.mean(monthlyAvg.map(m => m.avg))

  const peakMonths = monthlyAvg
    .filter(m => m.avg > overallAvg * 1.2)
    .map(m => ({
      month:      m.month,
      avgCases:   m.avg,
      aboveAvgBy: `${(((m.avg - overallAvg) / overallAvg) * 100).toFixed(1)}%`
    }))

  return {
    monthlyAvg,
    overallAvg:  parseFloat(overallAvg.toFixed(2)),
    peakMonths,
    lowMonths:   monthlyAvg.filter(m => m.avg < overallAvg * 0.8),
    message:     peakMonths.length > 0
      ? `Peak months: ${peakMonths.map(m => m.month).join(", ")}`
      : "No strong seasonality"
  }
}

export async function runFullAnalysis(monthlyCounts, district, crimeType) {
  const zscore      = zScoreAnomaly(monthlyCounts)
  const cusum       = cusumDetection(monthlyCounts)
  const prediction  = predictCrime(monthlyCounts)
  const seasonality = detectSeasonality(monthlyCounts)

  const explanation = await groq.chat.completions.create({
    model: "meta-llama/llama-4-scout-17b-16e-instruct",
    messages: [{
      role: "system",
      content: "You are a crime analyst. Explain findings in 3-4 lines for a police officer. Be concise and factual."
    }, {
      role: "user",
      content: `District: ${district}, Crime: ${crimeType}
Z-Score: ${JSON.stringify(zscore)}
CUSUM: ${JSON.stringify(cusum)}
Prediction next 3 months: ${JSON.stringify(prediction.predictions)}
Seasonality: ${JSON.stringify(seasonality.peakMonths)}
Explain key findings.`
    }]
  })

  return {
    district, crimeType,
    zscore, cusum, prediction, seasonality,
    explanation: explanation.choices[0].message.content.trim()
  }
}