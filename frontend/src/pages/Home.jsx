import React, { useContext, useEffect, useRef, useState } from 'react'
import { userDataContext } from '../context/UserContext'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import aiImg from "../assets/ai.gif"
import { CgMenuRight } from "react-icons/cg";
import { RxCross1 } from "react-icons/rx";
import userImg from "../assets/user.gif"
function Home() {
  const {userData,serverUrl,setUserData,getGeminiResponse}=useContext(userDataContext)
  const navigate=useNavigate()
  const [userText,setUserText]=useState("")
  const [aiText,setAiText]=useState("")
  const isSpeakingRef=useRef(false)
  const recognitionRef=useRef(null)
  const [ham,setHam]=useState(false)
  const isRecognizingRef=useRef(false)
  const lastResponseRef=useRef("")
  const [textInput,setTextInput]=useState("")
  const [chatMessages,setChatMessages]=useState([])
  const [offline,setOffline]=useState(!navigator.onLine)
  const [micStatus,setMicStatus]=useState("idle")
  const synth=window.speechSynthesis

  const handleLogOut=async ()=>{
    try {
      await axios.post(`${serverUrl}/api/auth/logout`,{},{withCredentials:true})
      setUserData(null)
      navigate("/signin")
    } catch (error) {
      setUserData(null)
      console.log(error)
    }
  }

  const startRecognition = () => {
    
   if (!isSpeakingRef.current && !isRecognizingRef.current) {
    try {
      recognitionRef.current?.start();
      console.log("Recognition requested to start");
    } catch (error) {
      if (error.name !== "InvalidStateError") {
        console.error("Start error:", error);
      }
    }
  }
    
  }

  const speak=(text)=>{
    const utterence=new SpeechSynthesisUtterance(text)
    utterence.lang = userData?.language || 'en-US';
    const voices =window.speechSynthesis.getVoices()
    if(userData?.voice){
      const selectedVoice=voices.find(v=>v.name===userData.voice)
      if(selectedVoice) utterence.voice=selectedVoice
    }else{
      const matchingVoice=voices.find(v=>v.lang===utterence.lang)
      if(matchingVoice) utterence.voice=matchingVoice
    }


    isSpeakingRef.current=true
    utterence.onend=()=>{
        setAiText("");
  isSpeakingRef.current = false;
  setTimeout(() => {
    startRecognition(); // ⏳ Delay se race condition avoid hoti hai
  }, 800);
    }
   synth.cancel(); // 🛑 pehle se koi speech ho to band karo
synth.speak(utterence);
  }

  const handleCommand=(data)=>{
    const {type,userInput,response}=data
    lastResponseRef.current=response || ""
      speak(response);
    
    if (type === 'google-search') {
      const query = encodeURIComponent(userInput);
      window.open(`https://www.google.com/search?q=${query}`, '_blank');
    }
     if (type === 'calculator-open') {
  
      window.open(`https://www.google.com/search?q=calculator`, '_blank');
    }
     if (type === "instagram-open") {
      window.open(`https://www.instagram.com/`, '_blank');
    }
    if (type ==="facebook-open") {
      window.open(`https://www.facebook.com/`, '_blank');
    }
     if (type ==="weather-show") {
      window.open(`https://www.google.com/search?q=weather`, '_blank');
    }

    if (type === 'youtube-search' || type === 'youtube-play') {
      const query = encodeURIComponent(userInput);
      window.open(`https://www.youtube.com/results?search_query=${query}`, '_blank');
    }

  }

  const sendText=async ()=>{
    const command=textInput.trim()
    if(!command || offline) return
    setChatMessages((messages)=>[...messages,{role:"user",content:command}])
    setTextInput("")
    setAiText("")
    try{
      const data=await getGeminiResponse(command)
      if(data){
        setChatMessages((messages)=>[...messages,{role:"assistant",content:data.response}])
        handleCommand(data)
        setAiText(data.response)
      }
    }catch{
      setChatMessages((messages)=>[...messages,{role:"assistant",content:"I could not complete that request."}])
    }
  }

  const stopSpeaking=()=>{
    synth.cancel()
    isSpeakingRef.current=false
  }

  const repeatResponse=()=>{
    if(lastResponseRef.current) speak(lastResponseRef.current)
  }

  const clearHistory=async ()=>{
    await axios.delete(`${serverUrl}/api/user/history`,{withCredentials:true})
    setUserData((current)=>({...current,history:[],conversations:[]}))
  }

useEffect(() => {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if(!SpeechRecognition){
    setMicStatus("idle")
    setAiText("Speech recognition is not supported in this browser.")
    return
  }
  const recognition = new SpeechRecognition();

  recognition.continuous = true;
  recognition.lang = userData?.language || 'en-US';
  recognition.interimResults = false;

  recognitionRef.current = recognition;

  let isMounted = true;  // flag to avoid setState on unmounted component

  // Start recognition after 1 second delay only if component still mounted
  const startTimeout = setTimeout(() => {
    if (isMounted && !isSpeakingRef.current && !isRecognizingRef.current) {
      try {
        recognition.start();
        console.log("Recognition requested to start");
      } catch (e) {
        if (e.name !== "InvalidStateError") {
          console.error(e);
        }
      }
    }
  }, 1000);

  recognition.onstart = () => {
    isRecognizingRef.current = true;
    setMicStatus("listening");
    setMicStatus("listening");
  };

  recognition.onend = () => {
    isRecognizingRef.current = false;
    setMicStatus("idle");
    setMicStatus("idle");
    if (isMounted && !isSpeakingRef.current) {
      setTimeout(() => {
        if (isMounted) {
          try {
            recognition.start();
            console.log("Recognition restarted");
          } catch (e) {
            if (e.name !== "InvalidStateError") console.error(e);
          }
        }
      }, 1000);
    }
  };

  recognition.onerror = (event) => {
    console.warn("Recognition error:", event.error);
    isRecognizingRef.current = false;
    setMicStatus("idle");
    if (event.error !== "aborted" && isMounted && !isSpeakingRef.current) {
      setTimeout(() => {
        if (isMounted) {
          try {
            recognition.start();
            console.log("Recognition restarted after error");
          } catch (e) {
            if (e.name !== "InvalidStateError") console.error(e);
          }
        }
      }, 1000);
    }
  };

  recognition.onresult = async (e) => {
    const transcript = e.results[e.results.length - 1][0].transcript.trim();
    const wakeWord=(userData?.wakeWord || userData?.assistantName || "").toLowerCase()
    if (wakeWord && transcript.toLowerCase().includes(wakeWord)) {
      setAiText("");
      setUserText(transcript);
      recognition.stop();
      isRecognizingRef.current = false;
      setMicStatus("idle");
      const data = await getGeminiResponse(transcript);
      if(data) {
        handleCommand(data);
        setAiText(data.response);
      }
      setUserText("");
    }
  };


    const greeting = new SpeechSynthesisUtterance(`Hello ${userData.name}, what can I help you with?`);
    greeting.lang = userData?.language || 'en-US';
   
    window.speechSynthesis.speak(greeting);
 

  return () => {
    isMounted = false;
    clearTimeout(startTimeout);
    recognition.stop();
    setMicStatus("idle");
    isRecognizingRef.current = false;
  };
}, []);

useEffect(()=>{
  const handleOnline=()=>setOffline(false)
  const handleOffline=()=>setOffline(true)
  window.addEventListener("online",handleOnline)
  window.addEventListener("offline",handleOffline)
  return ()=>{
    window.removeEventListener("online",handleOnline)
    window.removeEventListener("offline",handleOffline)
  }
},[])

  return (
    <div className='w-full h-[100vh] bg-gradient-to-t from-[black] to-[#02023d] flex justify-center items-center flex-col gap-[15px] overflow-hidden'>
      <CgMenuRight className='lg:hidden text-white absolute top-[20px] right-[20px] w-[25px] h-[25px]' onClick={()=>setHam(true)}/>
      <div className={`absolute lg:hidden top-0 w-full h-full bg-[#00000053] backdrop-blur-lg p-[20px] flex flex-col gap-[20px] items-start ${ham?"translate-x-0":"translate-x-full"} transition-transform`}>
 <RxCross1 className=' text-white absolute top-[20px] right-[20px] w-[25px] h-[25px]' onClick={()=>setHam(false)}/>
 <button className='min-w-[150px] h-[60px]  text-black font-semibold   bg-white rounded-full cursor-pointer text-[19px] ' onClick={handleLogOut}>Log Out</button>
      <button className='min-w-[150px] h-[60px]  text-black font-semibold  bg-white  rounded-full cursor-pointer text-[19px] px-[20px] py-[10px] ' onClick={()=>navigate("/customize")}>Customize your Assistant</button>

<div className='w-full h-[2px] bg-gray-400'></div>
<h1 className='text-white font-semibold text-[19px]'>History</h1>
<button onClick={clearHistory} className='text-red-300 text-sm underline'>Clear history</button>

<div className='w-full h-[400px] gap-[20px] overflow-y-auto flex flex-col truncate'>
  {userData.history?.map((his)=>(
    <div className='text-gray-200 text-[18px] w-full h-[30px]  '>{his}</div>
  ))}

</div>

      </div>
      <button className='min-w-[150px] h-[60px] mt-[30px] text-black font-semibold absolute hidden lg:block top-[20px] right-[20px]  bg-white rounded-full cursor-pointer text-[19px] ' onClick={handleLogOut}>Log Out</button>
      <button className='min-w-[150px] h-[60px] mt-[30px] text-black font-semibold  bg-white absolute top-[100px] right-[20px] rounded-full cursor-pointer text-[19px] px-[20px] py-[10px] hidden lg:block ' onClick={()=>navigate("/customize")}>Customize your Assistant</button>
      <button className='hidden lg:block absolute top-[180px] right-[20px] min-w-[150px] h-[50px] bg-white text-black rounded-full font-semibold' onClick={clearHistory}>Clear history</button>
      <div className='absolute top-[20px] left-[20px] hidden lg:flex gap-[8px]'>
        <button onClick={stopSpeaking} className='px-[12px] h-[40px] bg-white rounded-full'>Stop</button>
        <button onClick={repeatResponse} className='px-[12px] h-[40px] bg-white rounded-full'>Repeat</button>
      </div>
      {chatMessages.length>0 && <div className='absolute hidden lg:flex flex-col left-[20px] top-[80px] w-[260px] max-h-[260px] overflow-y-auto gap-[8px]'>
        {chatMessages.slice(-8).map((message,index)=>(
          <div key={`${message.role}-${index}`} className={`rounded-2xl px-[12px] py-[8px] text-sm ${message.role==="user"?"bg-blue-700 text-white":"bg-white/90 text-black"}`}>
            {message.content}
          </div>
        ))}
      </div>}
      {offline && <div role='alert' className='absolute top-[70px] text-red-300'>You are offline</div>}
      {micStatus==="listening" && <div className='text-green-300 text-sm' aria-live='polite'>Listening...</div>}
      <div className='w-[300px] h-[400px] flex justify-center items-center overflow-hidden rounded-4xl shadow-lg'>
<img src={userData?.assistantImage} alt="" className='h-full object-cover'/>
      </div>
      <h1 className='text-white text-[18px] font-semibold'>I'm {userData?.assistantName}</h1>
      {!aiText && <img src={userImg} alt="" className='w-[200px]'/>}
      {aiText && <img src={aiImg} alt="" className='w-[200px]'/>}
    
    <h1 className='text-white text-[18px] font-semibold text-wrap max-w-[90%] text-center'>{userText?userText:aiText?aiText:null}</h1>
    <div className='w-full max-w-[650px] px-[20px] flex gap-[10px]'>
      <input
        aria-label='Message assistant'
        value={textInput}
        onChange={(e)=>setTextInput(e.target.value)}
        onKeyDown={(e)=>{if(e.key==="Enter") sendText()}}
        disabled={offline}
        placeholder={offline?"Waiting for connection...":"Type a message"}
        className='flex-1 h-[52px] rounded-full px-[18px] bg-white/10 border border-white/60 text-white outline-none placeholder-gray-300'
      />
      <button onClick={sendText} disabled={offline || !textInput.trim()} className='h-[52px] px-[18px] rounded-full bg-white text-black font-semibold disabled:opacity-50'>Send</button>
    </div>
      
    </div>
  )
}

export default Home