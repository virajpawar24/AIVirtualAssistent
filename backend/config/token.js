import jwt from "jsonwebtoken"
import crypto from "crypto"

export const genAccessToken=(userId)=>jwt.sign(
    {userId:String(userId),type:"access"},
    process.env.JWT_SECRET,
    {expiresIn:process.env.ACCESS_TOKEN_TTL || "15m"}
)

export const genRefreshToken=(userId)=>jwt.sign(
    {userId:String(userId),type:"refresh",nonce:crypto.randomBytes(24).toString("hex")},
    process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET,
    {expiresIn:process.env.REFRESH_TOKEN_TTL || "7d"}
)

export const hashRefreshToken=(token)=>crypto
    .createHash("sha256")
    .update(token)
    .digest("hex")