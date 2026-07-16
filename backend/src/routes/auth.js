import express from "express"
import bcrypt from "bcryptjs"
import jwt from "jsonwebtoken"
import { PrismaClient } from "@prisma/client"
import { verifyToken, requireRole } from "../middleware/auth.js"

const router = express.Router()
const prisma = new PrismaClient()


router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body

    const user = await prisma.user.findUnique({ where: { email } })
    if (!user || !user.isActive) {
      return res.status(401).json({ error: "Invalid credentials" })
    }

    // Brute force check
    if (user.lockedUntil && user.lockedUntil > new Date()) {
      const mins = Math.ceil((user.lockedUntil - new Date()) / 60000)
      return res.status(401).json({ error: `Account locked. Try after ${mins} min` })
    }

    const valid = await bcrypt.compare(password, user.password)
    if (!valid) {
      await prisma.user.update({
        where: { id: user.id },
        data: {
          failedAttempts: { increment: 1 },
          lockedUntil: user.failedAttempts >= 3  //max 3 times wrong password after that locked for 30 min
            ? new Date(Date.now() + 30 * 60 * 1000)
            : null
        }
      })
      return res.status(401).json({ error: "Invalid credentials" })
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { failedAttempts: 0, lastLogin: new Date() }
    })


    const token = jwt.sign(
      {
        userId:     user.id,
        role:       user.role,        // "inspector" / "sp" / "scrb_admin"
        stationId:  user.stationId,
        districtId: user.districtId
      },
      process.env.JWT_SECRET,
      { expiresIn: "8h" }
    )


    res.json({
      token,
      role: user.role,
      name: user.name,
      mustChangePassword: user.mustChangePassword
    })

  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// only admin and sp
router.post("/create-user", verifyToken, requireRole("scrb_admin", "sp"), 
async (req, res) => {
  try {
    const { email, name, role, badgeNumber, stationId, districtId } = req.body

    if (req.user.role === "sp" && role !== "inspector") {
      return res.status(403).json({ error: "SP can only create inspectors" })
    }

    const hashed = await bcrypt.hash(badgeNumber, 12)

    const user = await prisma.user.create({
      data: { email, name, role, badgeNumber, password: hashed, stationId, districtId }
    })

    res.json({ message: "User created", userId: user.id })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})
// must change password except scrb-admin
router.post("/change-password", verifyToken, async (req, res) => {
  try {
    const { newPassword } = req.body
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ error: "Password must be 6+ characters" })
    }

    const hashed = await bcrypt.hash(newPassword, 12)
    await prisma.user.update({
      where: { id: req.user.userId },
      data: { password: hashed, mustChangePassword: false }
    })

    res.json({ message: "Password changed successfully" })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// run only first time to create the admin
router.post("/seed-admin", async (req, res) => {
  try {
    const exists = await prisma.user.findFirst({ where: { role: "scrb_admin" } })
    if (exists) return res.status(400).json({ error: "Admin already exists" })

    const hashed = await bcrypt.hash("admin123", 12)
    const admin = await prisma.user.create({
      data: {
        email:       "admin@ksp.gov.in",
        name:        "SCRB Admin",
        role:        "scrb_admin",
        badgeNumber: "SCRB-001",
        password:    hashed,
        mustChangePassword: false
      }
    })

    res.json({ message: "Admin created", email: admin.email })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

export default router