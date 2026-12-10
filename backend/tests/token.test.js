import { describe, expect, it } from "vitest"
import jwt from "jsonwebtoken"
import { genAccessToken, genRefreshToken, hashRefreshToken } from "../config/token.js"

describe("authentication tokens",()=>{
    it("creates distinct access and refresh tokens",()=>{
        process.env.JWT_SECRET="test-access-secret"
        process.env.JWT_REFRESH_SECRET="test-refresh-secret"
        const access=genAccessToken("507f1f77bcf86cd799439011")
        const refresh=genRefreshToken("507f1f77bcf86cd799439011")
        const accessPayload=jwt.verify(access,process.env.JWT_SECRET)
        const refreshPayload=jwt.verify(refresh,process.env.JWT_REFRESH_SECRET)
        expect(accessPayload.type).toBe("access")
        expect(refreshPayload.type).toBe("refresh")
    })

    it("produces stable refresh-token hashes",()=>{
        const first=hashRefreshToken("refresh-token")
        const second=hashRefreshToken("refresh-token")
        expect(first).toBe(second)
        expect(first).not.toBe("refresh-token")
    })
})
