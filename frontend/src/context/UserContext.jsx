import axios from 'axios'
import React, { createContext, useEffect, useState } from 'react'
export const userDataContext=createContext()
function UserContext({children}) {
    const serverUrl=(import.meta.env.VITE_API_URL || "http://localhost:8000").replace(/\/$/, "")
    const [userData,setUserData]=useState(null)
    const [frontendImage,setFrontendImage]=useState(null)
     const [backendImage,setBackendImage]=useState(null)
     const [selectedImage,setSelectedImage]=useState(null)
    const refreshSession=async ()=>{
        await axios.post(`${serverUrl}/api/auth/refresh`,{},{
            withCredentials:true
        })
    }
    const handleCurrentUser=async ()=>{
        try {
            const result=await axios.get(`${serverUrl}/api/user/current`,{withCredentials:true})
            setUserData(result.data)
        } catch (error) {
            if(error.response?.status===401){
                try{
                    await refreshSession()
                    const result=await axios.get(`${serverUrl}/api/user/current`,{withCredentials:true})
                    setUserData(result.data)
                    return
                }catch{
                    setUserData(null)
                }
            }
            setUserData(null)
        }
    }

    const getGeminiResponse=async (command)=>{
try {
  const result=await axios.post(`${serverUrl}/api/user/asktoassistant`,{command},{withCredentials:true})
  return result.data
} catch (error) {
  if(error.response?.status===401){
    await refreshSession()
    const result=await axios.post(`${serverUrl}/api/user/asktoassistant`,{command},{withCredentials:true})
    return result.data
  }
  throw error
}
    }

    useEffect(()=>{
handleCurrentUser()
    },[])
    const value={
serverUrl,userData,setUserData,backendImage,setBackendImage,frontendImage,setFrontendImage,selectedImage,setSelectedImage,getGeminiResponse
    }
  return (
    <div>
    <userDataContext.Provider value={value}>
      {children}
      </userDataContext.Provider>
    </div>
  )
}

export default UserContext
