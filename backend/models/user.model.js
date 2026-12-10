import mongoose from "mongoose";

const userSchema=new mongoose.Schema({
    name:{
        type:String,
        required:true
    },
    email:{
        type:String,
        required:true,
        unique:true
    },
    password:{
        type:String,
        required:true
    },
    assistantName:{
        type:String
    },
     assistantImage:{
        type:String
    },
    history:[
        {type:String}
    ],
    assistantPersonality:{
        type:String,
        default:"friendly",
        enum:["friendly","professional","concise","playful"]
    },
    responseTone:{
        type:String,
        default:"warm",
        enum:["warm","formal","casual"]
    },
    voice:{
        type:String,
        default:""
    },
    language:{
        type:String,
        default:"en-US"
    },
    wakeWord:{
        type:String,
        default:""
    },
    customInstructions:{
        type:String,
        default:"",
        maxlength:500
    },
    storeHistory:{
        type:Boolean,
        default:true
    },
    conversations:[
        {
            role:{type:String,enum:["user","assistant"],required:true},
            content:{type:String,required:true},
            createdAt:{type:Date,default:Date.now}
        }
    ],
    refreshTokenHash:{
        type:String,
        select:false
    }

},{timestamps:true})

const User=mongoose.model("User",userSchema)
export default User