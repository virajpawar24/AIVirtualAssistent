 import uploadOnCloudinary from "../config/cloudinary.js"
import geminiResponse from "../gemini.js"
import User from "../models/user.model.js"
import moment from "moment"
 import axios from "axios"
 import { evaluate } from "mathjs"
 export const getCurrentUser=async (req,res)=>{
    try {
        const userId=req.userId
        const user=await User.findById(userId).select("-password")
        if(!user){
return res.status(400).json({message:"user not found"})
        }

   return res.status(200).json(user)     
    } catch (error) {
       return res.status(400).json({message:"get current user error"}) 
    }
}

export const updateAssistant=async (req,res)=>{
   try {
      const {assistantName,imageUrl,assistantPersonality,responseTone,voice,language,wakeWord,customInstructions,storeHistory}=req.body
      if(typeof assistantName !== "string" || !assistantName.trim()){
         return res.status(400).json({message:"Assistant name is required"})
      }
      const normalizedName=assistantName.trim().slice(0,50)
      let assistantImage;
if(req.file){
   assistantImage=await uploadOnCloudinary(req.file.path)
}else{
   const isValidImageUrl=typeof imageUrl === "string" &&
      (imageUrl.startsWith("/") || /^https?:\/\//.test(imageUrl))
   if(!isValidImageUrl){
      return res.status(400).json({message:"A valid assistant image is required"})
   }
   assistantImage=imageUrl
}

const user=await User.findByIdAndUpdate(req.userId,{
   assistantName:normalizedName,
   assistantImage,
   ...(assistantPersonality && {assistantPersonality}),
   ...(responseTone && {responseTone}),
   ...(voice && {voice}),
   ...(language && {language}),
   ...(wakeWord && {wakeWord:wakeWord.trim().slice(0,50)}),
   ...(customInstructions !== undefined && {customInstructions:String(customInstructions).slice(0,500)}),
   ...(storeHistory !== undefined && {storeHistory:String(storeHistory)==="true"})
},{new:true}).select("-password")
return res.status(200).json(user)

      
   } catch (error) {
       return res.status(400).json({message:"updateAssistantError user error"}) 
   }
}


export const askToAssistant=async (req,res)=>{
   try {
      const {command}=req.body
      if(typeof command !== "string" || !command.trim()){
         return res.status(400).json({response:"Please provide a command."})
      }
      const user=await User.findById(req.userId);
      if(!user){
         return res.status(404).json({response:"User not found."})
      }
      const userName=user.name
      const assistantName=user.assistantName
      const result=await geminiResponse(
         command,
         assistantName,
         userName,
         user.conversations || [],
         user.customInstructions || ""
      )

      const jsonMatch=result.match(/{[\s\S]*}/)
      if(!jsonMatch){
         return res.status(502).json({response:"Sorry, I could not understand that response."})
      }
      let gemResult
      try {
         gemResult=JSON.parse(jsonMatch[0])
      } catch {
         return res.status(502).json({response:"Sorry, I could not understand that response."})
      }
      if(!gemResult?.type || typeof gemResult.response !== "string"){
         return res.status(502).json({response:"Sorry, I could not understand that response."})
      }
      const type=gemResult.type
      const supportedTypes=new Set([
         "get-date","get-time","get-day","get-month","google-search","youtube-search",
         "youtube-play","general","calculator-open","instagram-open","facebook-open",
         "weather-show","news-show"
      ])
      if(!supportedTypes.has(type)){
         return res.status(400).json({response:"I didn't understand that command."})
      }
      if(user.storeHistory !== false){
         user.history.push(command.trim())
         user.conversations.push({role:"user",content:command.trim()})
      }
      let resultPayload
      if(type==="calculator-open"){
         const expression=String(gemResult.userInput || "").replace(/[^0-9+\-*/().%]/g,"")
         try{
            const value=evaluate(expression)
            resultPayload={type,userInput:gemResult.userInput,response:`The result is ${value}`}
         }catch{
            resultPayload={type,userInput:gemResult.userInput,response:"I could not evaluate that calculation."}
         }
      }else if(type==="weather-show"){
         const location=String(gemResult.userInput || "").replace(/weather|temperature|forecast/gi,"").trim()
         try{
            const geo=await axios.get("https://geocoding-api.open-meteo.com/v1/search",{params:{name:location||"London",count:1}})
            const place=geo.data.results?.[0]
            if(!place) throw new Error("Location not found")
            const forecast=await axios.get("https://api.open-meteo.com/v1/forecast",{params:{latitude:place.latitude,longitude:place.longitude,current:"temperature_2m,weather_code"}})
            const temperature=forecast.data.current?.temperature_2m
            resultPayload={type,userInput:gemResult.userInput,response:`In ${place.name}, the current temperature is ${temperature} degrees Celsius.`}
         }catch{
            resultPayload={type,userInput:gemResult.userInput,response:"Live weather information is unavailable right now."}
         }
      }else if(type==="news-show"){
         if(!process.env.NEWS_API_KEY){
            resultPayload={type,userInput:gemResult.userInput,response:"Live news is unavailable because the news provider is not configured."}
         }else{
            try{
               const query=encodeURIComponent(gemResult.userInput || "today")
               const news=await axios.get(`https://newsapi.org/v2/everything?q=${query}&pageSize=3&apiKey=${process.env.NEWS_API_KEY}`)
               const headlines=(news.data.articles||[]).slice(0,3).map((article)=>article.title).filter(Boolean)
               resultPayload={type,userInput:gemResult.userInput,response:headlines.length?`Recent headlines: ${headlines.join(". ")}`:"No recent headlines were found."}
            }catch{
               resultPayload={type,userInput:gemResult.userInput,response:"Live news information is unavailable right now."}
            }
         }

      }else{
         resultPayload={type,userInput:gemResult.userInput,response:gemResult.response}
      }
      if(type==="get-date") resultPayload={type,userInput:gemResult.userInput,response:`current date is ${moment().format("YYYY-MM-DD")}`}
      if(type==="get-time") resultPayload={type,userInput:gemResult.userInput,response:`current time is ${moment().format("hh:mm A")}`}
      if(type==="get-day") resultPayload={type,userInput:gemResult.userInput,response:`today is ${moment().format("dddd")}`}
      if(type==="get-month") resultPayload={type,userInput:gemResult.userInput,response:`today is ${moment().format("MMMM")}`}
      if(user.storeHistory !== false){
         user.conversations.push({role:"assistant",content:resultPayload.response})
         if(user.conversations.length>100) user.conversations.splice(0,user.conversations.length-100)
      }
      await user.save()
      return res.json(resultPayload)
     

   } catch (error) {
  return res.status(500).json({ response: "ask assistant error" })
   }
}

export const clearAssistantHistory=async (req,res)=>{
   try{
      await User.findByIdAndUpdate(req.userId,{
         history:[],
         conversations:[]
      })
      return res.status(200).json({message:"Conversation history cleared"})
   }catch(error){
      return res.status(500).json({message:"Unable to clear conversation history"})
   }
}