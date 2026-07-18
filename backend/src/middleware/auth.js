import jwt from "jsonwebtoken"

export const verifyToken = (req, res, next) => {
  //  Pehle cookie check karo, fallback Authorization header (Postman/testing ke liye)
  const token = req.cookies?.token || req.headers.authorization?.split(" ")[1]
  if (!token) return res.status(401).json({ error: "No token" })

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    req.user = decoded
    next()
  } catch {
    return res.status(401).json({ error: "Invalid token" })
  }
}

// ... requireRole aur applyDataScope same rahenge

export const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ error: "Access denied" })
  }
  next()
}

export const applyDataScope = (req, res, next) => {
  const { role, stationId, districtId } = req.user

  switch (role) {
    case "inspector":
      req.scope = {
        stationId,
        canViewAccusedDetails: true,
        canViewAnalytics:      false,
        canViewNetwork:        false,
        canExportPDF:          true,
        canManageUsers:        false,
        canViewAuditLog:       false,
        canViewInterstate:     false,
        canUpdateCaseStatus:   true,
        canCreateFIR:          true,
      }
      break

    case "sp":
      req.scope = {
        districtId,
        canViewAccusedDetails: true,
        canViewAnalytics:      true,
        canViewNetwork:        false,
        canExportPDF:          true,
        canManageUsers:        true,
        canViewAuditLog:       false,
        canViewInterstate:     false,
        canUpdateCaseStatus:   true,
        canCreateFIR:          true,
      }
      break

    case "scrb_admin":
      req.scope = {
        canViewAccusedDetails: true,
        canViewAnalytics:      true,
        canViewNetwork:        true,
        canExportPDF:          true,
        canManageUsers:        true,
        canViewAuditLog:       true,
        canViewInterstate:     true,
        canUpdateCaseStatus:   true,
        canCreateFIR:          true,
      }
      break

    default:
      req.scope = {}
  }

  next()
}