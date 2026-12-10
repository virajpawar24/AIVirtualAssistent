import jwt from "jsonwebtoken"
import { z } from "zod"
import { genAccessToken, genRefreshToken, hashRefreshToken } from "../config/token.js"
import User from "../models/user.model.js"
import bcrypt from "bcryptjs"

const signupSchema=z.object({
    name:z.string().trim().min(2).max(50),
    email:z.string().trim().email().toLowerCase(),
    password:z.string().min(8).max(128)
})

const loginSchema=z.object({
    email:z.string().trim().email().toLowerCase(),
    password:z.string().min(1).max(128)
})

const cookieOptions=(maxAge)=>({
    httpOnly:true,
    maxAge,
    sameSite:process.env.NODE_ENV==="production"?"none":"strict",
    secure:process.env.NODE_ENV==="production"
})

const setSessionCookies=(res,userId)=>{
    const accessToken=genAccessToken(userId)
    const refreshToken=genRefreshToken(userId)
    res.cookie("token",accessToken,cookieOptions(15*60*1000))
    res.cookie("refreshToken",refreshToken,cookieOptions(7*24*60*60*1000))
    return refreshToken
}

const safeUser=(user)=>{
    const value=user.toObject()
    delete value.password
    delete value.refreshTokenHash
    return value
}

export const signUp=async (req,res)=>{
try {
    const parsed=signupSchema.safeParse(req.body)
    if(!parsed.success){
        return res.status(400).json({message:parsed.error.issues[0]?.message || "Invalid signup data"})
    }
    const {name,email,password}=parsed.data

    const existEmail=await User.findOne({email})
    if(existEmail){
        return res.status(400).json({message:"email already exists !"})
    }
    const hashedPassword=await bcrypt.hash(password,10)

    const user=await User.create({
        name,password:hashedPassword,email
    })

    const refreshToken=setSessionCookies(res,user._id)
    user.refreshTokenHash=hashRefreshToken(refreshToken)
    await user.save()
    return res.status(201).json(safeUser(user))

} catch (error) {
       console.error("Signup failed:", error.message)
       return res.status(500).json({message:"Unable to create account"})
}
}

export const Login=async (req,res)=>{
try {
    const parsed=loginSchema.safeParse(req.body)
    if(!parsed.success){
        return res.status(400).json({message:"Invalid email or password"})
    }
    const {email,password}=parsed.data

    const user=await User.findOne({email})
    if(!user){
        return res.status(400).json({message:"email does not exists !"})
    }
   const isMatch=await bcrypt.compare(password,user.password)

   if(!isMatch){
   return res.status(400).json({message:"incorrect password"})
   }

    const refreshToken=setSessionCookies(res,user._id)
    user.refreshTokenHash=hashRefreshToken(refreshToken)
    await user.save()
    return res.status(200).json(safeUser(user))

} catch (error) {
       console.error("Login failed:", error.message)
       return res.status(500).json({message:"Unable to sign in"})
}
}

export const logOut=async (req,res)=>{
    try {
        const refreshToken=req.cookies.refreshToken
        if(refreshToken){
            try{
                const payload=jwt.verify(refreshToken,process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET)
                await User.findByIdAndUpdate(payload.userId,{
                    $unset:{refreshTokenHash:1}
                })
            }catch{}
        }
        res.clearCookie("token",cookieOptions(0))
        res.clearCookie("refreshToken",cookieOptions(0))
        return res.status(200).json({message:"Log out successfully"})
    } catch (error) {
         return res.status(500).json({message:"Unable to log out"})
    }
}

export const refreshSession=async (req,res)=>{
    try{
        const refreshToken=req.cookies.refreshToken
        if(!refreshToken) return res.status(401).json({message:"Refresh session required"})
        const payload=jwt.verify(refreshToken,process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET)
        if(payload.type !== "refresh") return res.status(401).json({message:"Invalid refresh session"})

        const user=await User.findById(payload.userId).select("+refreshTokenHash")
        if(!user || user.refreshTokenHash !== hashRefreshToken(refreshToken)){
            return res.status(401).json({message:"Refresh session revoked"})
        }

        const rotatedRefreshToken=setSessionCookies(res,user._id)
        user.refreshTokenHash=hashRefreshToken(rotatedRefreshToken)
        await user.save()
        return res.status(200).json({message:"Session refreshed"})
    }catch(error){
        res.clearCookie("token",cookieOptions(0))
        res.clearCookie("refreshToken",cookieOptions(0))
        return res.status(401).json({message:"Refresh session expired"})
    }
}
        