import express from "express"

import cors from "cors"
import helmet from "helmet"
import dotenv from "dotenv"
dotenv.config();
import authRoutes from "./routes/auth.js"
import chatRoutes from "./routes/chat.js"
import casesRoutes from "./routes/cases.js"
import analyticsRoutes from "./routes/analytics.js"
import networkRoutes from "./routes/network.js"
 import exportRoutes from "./routes/pdfexpo.js"
 import { verifyToken, requireRole } from "./middleware/auth.js"


const app = express()

app.use(helmet())
app.use(cors({ origin: process.env.FRONTEND_URL }))
app.use(express.json())

app.use("/auth",      authRoutes)
app.use("/chat",      chatRoutes)
app.use("/cases",     casesRoutes)
app.use("/analytics", analyticsRoutes)
app.use("/network",   networkRoutes)
 app.use("/export",    exportRoutes)


app.get("/health", (req, res) => {
  res.json({ status: "ok" })
})

app.listen(process.env.PORT || 5000, () => {
  console.log(`Server on port ${process.env.PORT || 5000}`)
})

