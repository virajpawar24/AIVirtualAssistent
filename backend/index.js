import express from "express"
import dotenv from "dotenv"
dotenv.config()
import connectDb from "./config/db.js"
import authRouter from "./routes/auth.routes.js"
import cors from "cors"
import cookieParser from "cookie-parser"
import userRouter from "./routes/user.routes.js"
import geminiResponse from "./gemini.js"

const app=express()
app.use(cors({
    origin:process.env.FRONTEND_URL || "http://localhost:5173",
    credentials:true
}))
const port=process.env.PORT || 8000
app.use(express.json())
app.use(cookieParser())
app.get("/api/health",(req,res)=>{
    res.status(200).json({status:"ok"})
})
app.use("/api/auth",authRouter)
app.use("/api/user",userRouter)
app.use((error,req,res,next)=>{
    if(error?.code === "LIMIT_FILE_SIZE" || error?.message?.includes("Only JPEG")){
        return res.status(400).json({message:error.message})
    }
    console.error(error)
    res.status(500).json({message:"Internal server error"})
})

const startServer=async ()=>{
    const requiredEnvironmentVariables=["MONGODB_URL","JWT_SECRET"]
    const missingVariables=requiredEnvironmentVariables.filter((name)=>!process.env[name])
    if(missingVariables.length>0){
        console.error(`Missing required environment variables: ${missingVariables.join(", ")}`)
        process.exit(1)
    }
    await connectDb()
    app.listen(port,()=>{
        console.log(`server started on port ${port}`)
    })
}

startServer()

