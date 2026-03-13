const express = require('express')
const mysql = require('mysql')
const cors = require('cors')
const multer = require('multer')
const path = require('path')
const fs = require('fs')

const app = express()

app.use(cors())
app.use(express.json())

//////////////////////////////////////////////////////
// Upload Folder
//////////////////////////////////////////////////////

const UPLOAD_DIR = 'uploads/avatars'

if (!fs.existsSync(UPLOAD_DIR)) {
console.log(`[System] Creating directory: ${UPLOAD_DIR}`)
fs.mkdirSync(UPLOAD_DIR, { recursive: true })
}

app.use('/uploads', express.static('uploads'))

//////////////////////////////////////////////////////
// MySQL Connection Pool
//////////////////////////////////////////////////////

const db = mysql.createPool({
connectionLimit:10,
host:'localhost',
user:'db_react_native',
password:'12345678',
database:'db_react_native'
})

db.getConnection((err,connection)=>{

if(err){
console.error('[MySQL] Connection Failed:',err.message)
}else{
console.log('[MySQL] Connected Successfully')
connection.release()
}

})

//////////////////////////////////////////////////////
// Multer Storage
//////////////////////////////////////////////////////

const storage = multer.diskStorage({

destination:(req,file,cb)=>{
cb(null,UPLOAD_DIR)
},

filename:(req,file,cb)=>{

const uniqueSuffix = Date.now() + '-' + Math.round(Math.random()*1E9)

const filename = 'avatar-' + uniqueSuffix + path.extname(file.originalname)

cb(null,filename)

}

})

const upload = multer({storage:storage})

//////////////////////////////////////////////////////
// Upload Avatar
//////////////////////////////////////////////////////

app.post('/upload-avatar/:id',upload.single('avatar'),(req,res)=>{

const userId = req.params.id

if(!req.file){
return res.status(400).json({
success:false,
message:'No file uploaded'
})
}

const avatarPath = `/uploads/avatars/${req.file.filename}`

db.query(
"SELECT avatar_url FROM user WHERE id=?",
[userId],
(err,result)=>{

if(err){
console.error(err)
return res.status(500).json(err)
}

if(result.length>0 && result[0].avatar_url){

const oldFile = path.join(__dirname,result[0].avatar_url)

if(fs.existsSync(oldFile)){
try{
fs.unlinkSync(oldFile)
}catch(e){
console.log("Delete old avatar failed")
}
}

}

db.query(
"UPDATE user SET avatar_url=? WHERE id=?",
[avatarPath,userId],
(err,updateResult)=>{

if(err){
return res.status(500).json(err)
}

res.json({
success:true,
avatar_url:avatarPath
})

})

})

})

//////////////////////////////////////////////////////
// Login
//////////////////////////////////////////////////////

app.post('/login',(req,res)=>{

const {email,password} = req.body

if(!email || !password){
return res.json({
success:false,
message:'กรุณากรอกข้อมูล'
})
}

const sql = "SELECT * FROM user WHERE email=? AND password=?"

db.query(sql,[email,password],(err,result)=>{

if(err){
return res.status(500).json(err)
}

if(result.length>0){

res.json({
success:true,
user:result[0]
})

}else{

res.json({
success:false,
message:'อีเมลหรือรหัสผ่านไม่ถูกต้อง'
})

}

})

})

//////////////////////////////////////////////////////
// Register
//////////////////////////////////////////////////////

app.post('/register',(req,res)=>{

const {student_id,name,email,password,role} = req.body

if(!student_id || !name || !email || !password){
return res.json({
success:false,
message:'ข้อมูลไม่ครบ'
})
}

const sql = `
INSERT INTO user
(student_id,name,email,password,role)
VALUES (?,?,?,?,?)
`

db.query(
sql,
[student_id,name,email,password,role || 'student'],
(err,result)=>{

if(err){
return res.status(500).json(err)
}

res.json({
success:true
})

})

})

//////////////////////////////////////////////////////
// Get Users
//////////////////////////////////////////////////////

app.get('/users/:role/:student_id',(req,res)=>{

const {role,student_id} = req.params

let sql =
"SELECT id,student_id,name,email,role,date,avatar_url FROM user WHERE student_id=?"

let params=[student_id]

if(role==='admin'){

sql =
"SELECT id,student_id,name,email,role,date,avatar_url FROM user ORDER BY date DESC"

params=[]

}

db.query(sql,params,(err,result)=>{

if(err){
return res.status(500).json(err)
}

res.json(result)

})

})

//////////////////////////////////////////////////////
// Update User
//////////////////////////////////////////////////////

app.put('/update/:id',(req,res)=>{

const id = req.params.id

const {name,email} = req.body

const sql ="UPDATE user SET name=?, email=? WHERE id=?"

db.query(sql,[name,email,id],(err,result)=>{

if(err){
return res.status(500).json(err)
}

res.json({
success:true
})

})

})

//////////////////////////////////////////////////////
// Delete User
//////////////////////////////////////////////////////

app.delete('/delete/:id',(req,res)=>{

const id = req.params.id

db.query("DELETE FROM user WHERE id=?",[id],(err,result)=>{

if(err){
return res.status(500).json(err)
}

res.json({
success:true
})

})

})

//////////////////////////////////////////////////////
// Server Start
//////////////////////////////////////////////////////

const PORT = 5000

app.listen(PORT,'0.0.0.0',()=>{

console.log('-----------------------------------')
console.log(` API Server Running`)
console.log(` http://localhost:${PORT}`)
console.log('-----------------------------------')

})