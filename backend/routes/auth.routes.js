import express from "express"
import rateLimit from "express-rate-limit"
import { Login, logOut, refreshSession, signUp } from "../controllers/auth.controllers.js"

const authRouter=express.Router()

const authLimiter=rateLimit({
    windowMs:15*60*1000,
    limit:20,
    standardHeaders:"draft-7",
    legacyHeaders:false,
    message:{message:"Too many authentication attempts. Please try again later."}
})

authRouter.post("/signup",authLimiter,signUp)
authRouter.post("/signin",authLimiter,Login)
authRouter.post("/refresh",authLimiter,refreshSession)
authRouter.post("/logout",logOut)
export default authRouter