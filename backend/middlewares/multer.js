import multer from "multer"

const storage=multer.diskStorage({
    destination:(req,file,cb)=>{
        cb(null,"./public")
    },
    filename:(req,file,cb)=>{
        const safeName=file.originalname.replace(/[^a-zA-Z0-9.-]/g,"_")
        cb(null,`${Date.now()}-${safeName}`)
    }
})

const upload=multer({
    storage,
    limits:{fileSize:5*1024*1024},
    fileFilter:(req,file,cb)=>{
        if(!["image/jpeg","image/png","image/webp"].includes(file.mimetype)){
            return cb(new Error("Only JPEG, PNG, and WEBP images are allowed"))
        }
        cb(null,true)
    }
})
export default upload