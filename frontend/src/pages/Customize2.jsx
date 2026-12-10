import React, { useContext, useState } from 'react'
import { userDataContext } from '../context/UserContext'
import axios from 'axios'
import { MdKeyboardBackspace } from "react-icons/md";
import { useNavigate } from 'react-router-dom';
function Customize2() {
    const {userData,backendImage,selectedImage,serverUrl,setUserData}=useContext(userDataContext)
    const [assistantName,setAssistantName]=useState(userData?.assistantName || "")
    const [assistantPersonality,setAssistantPersonality]=useState(userData?.assistantPersonality || "friendly")
    const [responseTone,setResponseTone]=useState(userData?.responseTone || "warm")
    const [language,setLanguage]=useState(userData?.language || "en-US")
    const [wakeWord,setWakeWord]=useState(userData?.wakeWord || "")
    const [customInstructions,setCustomInstructions]=useState(userData?.customInstructions || "")
    const [storeHistory,setStoreHistory]=useState(userData?.storeHistory !== false)
    const [loading,setLoading]=useState(false)
    const navigate=useNavigate()

    const handleUpdateAssistant=async ()=>{
        setLoading(true)
        try {
            let formData=new FormData()
            formData.append("assistantName",assistantName)
            formData.append("assistantPersonality",assistantPersonality)
            formData.append("responseTone",responseTone)
            formData.append("language",language)
            formData.append("wakeWord",wakeWord)
            formData.append("customInstructions",customInstructions)
            formData.append("storeHistory",String(storeHistory))
            if(backendImage){
                 formData.append("assistantImage",backendImage)
            }else{
                formData.append("imageUrl",selectedImage)
            }
            const result=await axios.post(`${serverUrl}/api/user/update`,formData,{withCredentials:true})
setLoading(false)
            console.log(result.data)
            setUserData(result.data)
            navigate("/")
        } catch (error) {
            setLoading(false)
            console.log(error)
        }
    }

  return (
    <div className='w-full min-h-[100vh] bg-gradient-to-t from-[black] to-[#030353] flex justify-center items-center flex-col p-[20px] relative overflow-y-auto'>
        <MdKeyboardBackspace className='absolute top-[30px] left-[30px] text-white cursor-pointer w-[25px] h-[25px]' onClick={()=>navigate("/customize")}/>
      <h1 className='text-white mb-[40px] text-[30px] text-center '>Enter Your <span className='text-blue-200'>Assistant Name</span> </h1>
      <input type="text" placeholder='eg. shifra' maxLength={50} className='w-full max-w-[600px] h-[60px] outline-none border-2 border-white bg-transparent  text-white placeholder-gray-300 px-[20px] py-[10px] rounded-full text-[18px]' required onChange={(e)=>setAssistantName(e.target.value)} value={assistantName}/>
      <div className='w-full max-w-[600px] grid sm:grid-cols-2 gap-[12px] mt-[16px]'>
        <select aria-label='Assistant personality' value={assistantPersonality} onChange={(e)=>setAssistantPersonality(e.target.value)} className='h-[50px] rounded-full px-[16px] bg-[#11116a] text-white border border-white'>
          <option value='friendly'>Friendly</option><option value='professional'>Professional</option><option value='concise'>Concise</option><option value='playful'>Playful</option>
        </select>
        <select aria-label='Response tone' value={responseTone} onChange={(e)=>setResponseTone(e.target.value)} className='h-[50px] rounded-full px-[16px] bg-[#11116a] text-white border border-white'>
          <option value='warm'>Warm</option><option value='formal'>Formal</option><option value='casual'>Casual</option>
        </select>
        <select aria-label='Assistant language' value={language} onChange={(e)=>setLanguage(e.target.value)} className='h-[50px] rounded-full px-[16px] bg-[#11116a] text-white border border-white'>
          <option value='en-US'>English (US)</option><option value='hi-IN'>Hindi</option><option value='en-GB'>English (UK)</option>
        </select>
        <input type="text" aria-label='Wake word' placeholder='Wake word (optional)' maxLength={50} value={wakeWord} onChange={(e)=>setWakeWord(e.target.value)} className='h-[50px] rounded-full px-[16px] outline-none border border-white bg-transparent text-white placeholder-gray-300'/>
      </div>
      <textarea aria-label='Custom instructions' placeholder='Custom assistant instructions (optional)' maxLength={500} value={customInstructions} onChange={(e)=>setCustomInstructions(e.target.value)} className='w-full max-w-[600px] h-[90px] mt-[12px] rounded-2xl px-[16px] py-[12px] outline-none border border-white bg-transparent text-white placeholder-gray-300 resize-none'/>
      <label className='text-white mt-[12px] flex gap-[10px] items-center'>
        <input type='checkbox' checked={storeHistory} onChange={(e)=>setStoreHistory(e.target.checked)} />
        Store conversation history
      </label>
      {assistantName &&  <button className='min-w-[300px] h-[60px] mt-[30px] text-black font-semibold cursor-pointer  bg-white rounded-full text-[19px] ' disabled={loading} onClick={()=>{
        handleUpdateAssistant()
    }
        } >{!loading?"Finally Create Your Assistant":"Loading..."}</button>}
     
    </div>
  )
}

export default Customize2