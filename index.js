const express=require('express');
const mongoose=require('mongoose');
const bcrypt=require('bcrypt');
const jwt=require('jsonwebtoken');
const userModel=require('./Schemas/userSchema');
const foodModel=require('./Schemas/foodSchema');
const trackModel=require('./Schemas/trackSchema');
require('dotenv').config(); //config-->configure available data in your environment file
const helmet=require('helmet');
const limiter=require('express-rate-limit');
const cors=require('cors')
//Creating a server

const app=express();
app.use(express.json())
// app.use(middleware)
app.use(helmet())
app.use(cors())
const rateLimit=limiter.rateLimit({
    windowMs:5*60*1000, //5 mins
    limit:5,
    message:"Wait for After 5 min"
})
app.use("/login",rateLimit)
app.use("/register",rateLimit)
//Middleware
function middleware(req,res,next){
    let auth=req.headers.authorization;
    // console.log(auth);
    if(!auth){
        res.status(401).send({"message":"Unauthorized User"});
    }
    else{
        let token=auth.split(" ")[1];
        if(!token){
            res.status(401).send({"message":"Unauthorized user"})
        }
        else{
            jwt.verify(token,process.env.secret_Key,(err,success)=>{
                if(success)
                {
                    req.user=success;
                    console.log(success)
                    next()
                }
                else{
                    res.status(401).send({"message":"Invalid token"})
                }
            })
        }
    }
}


//Auth middleware

function AuthMiddleware(req,res,next){
    if(req.user.role!="admin"){
        res.status(401).send({"message":"Only admins are allowed"})
    }
    else{
        next()
    }
}
//register endpoint

app.post('/register',async(req,res)=>{
    // res.send("Post is working");
    let userCred=req.body;
    try{
        bcrypt.hash(userCred.password,10,async(err,hpass)=>{
            // res.send(hpass);
            if(hpass){
                userCred.password=hpass;
                  let data= await userModel.create(userCred)
    res.status(201).send({"message":"User Created Successfully"})
            }
        })
        // res.send(userCred.password)
  
    }
    catch(err){
        console.log(err);
    }
    // .then(()=>res.send("User Created"))
    // .catch((err)=>console.log(err))
})

//Login Page
app.post('/login',async(req,res)=>{
    // res.send("Login");
    let userCred=req.body;
    try{
        let data=await userModel.findOne({email:userCred.email})
        if(!data){
            res.send({"message":"User not Found"})
        }
        else{
            // res.send(data.password)
            bcrypt.compare(userCred.password,data.password,(err,success)=>{
                if(success){
                    // res.send("User login success");
                    jwt.sign({id:data._id,role:data.role,email:data.email},process.env.secret_Key,(err,token)=>{
                        if(token){
                            res.send({"message":"User Login Success","Token":token})

                        }
                        else{
                            res.send({"message":"Token not generated"})
                        }
                    })
                }
                else{
                    res.send({"message":"Incorect password"})
                }
            })
        }
    }
    catch(err){
        console.log(err);
    }
})

app.get('/foods',middleware,async(req,res)=>{
    // res.send("Food")
    try{
        let data=await foodModel.find()
        res.send(data)
    }
    catch(err){
        console.log(err);
    }
})


//Searching a specific food item

app.get('/foods/:name',middleware,async(req,res)=>{
    // res.send("Loading a single prod test")
    let userFood=req.params.name;
    try{
        let data= await foodModel.find({name:{$regex:userFood,$options:'i'}}) //options-->to ignore case sensitivity
        // res.status(200).send(data);
        if(!data){
            res.send(404).send({"message":"Food item not found"})
        }
        else{
            res.status(200).send(data);
        }
    }
    catch(err){
        res.status(500).send({"message":"Server failed to load"})
        console.log(err);
    }
})

//adding food data into track
app.post('/addfoodTrack',middleware,async (req,res)=>{
    let userData=req.body;
    try{
        let data=await trackModel.create(userData);
        res.status(201).send({"message":"Food Item added to your track"})
    }
    catch(err){
        res.status(500).send({"message":"Server failed to load"})
        console.log(err);
    }
})

//Tracking my food

app.get('/mytrack/:id',middleware,async(req,res)=>{
    // res.send("Getting your food tracks");
    let id=req.params.id;
    try{
        let data=await trackModel.findOne({userId:id})
        res.status(200).send(data)
    }
    catch(err){
        res.status(500).send({"message":"Server failed to load"})
        console.log(err);
    }
})

//track by date

/*app.get('/mytrack/:id/:date', async (req, res) => {
    let id = req.params.id;
    let date = req.params.date;
    try {
        let data = await trackModel.find({
            userId: id,
            date: date
        }).populate('userId').populate('foodId')
        res.status(200).send({
            message: "Your Food Tracks Retrieved Successfully",
            data: data
        });
    }
    catch (err) {
        console.log(err);
        res.status(500).send({
            message: "Server failed to load"
        });
    }
});*/

//Getting Track Data On A Specific Date
app.get("/mytrack/:id/:date",middleware,async(req,res)=>{
    let id = req.params.id;
    let userDate = new Date(req.params.date);
    let stringDate=userDate.getDate()+"/"+(userDate.getMonth()+1)+"/"+userDate.getFullYear()
    
    try{
        let data =await trackModel.find({userId:id,date:stringDate}).populate('userId').populate('foodId')
        res.status(200).send(data)
    }
    catch(err){
        res.status(500).send({"message":"Server Failed to Load"})
        console.log(err)
    }
})


//Users endpoint

app.get('/users',middleware,AuthMiddleware,async (req,res)=>{
    // res.send("Getting all users from Users Collection")
    try{
        let data= await userModel.find()
        res.status(200).send(data);
    }
    catch(err){
        res.status(500).send({"message":"Server Failed to Load"});
        console.log(err);
    }
})


//add new dish

app.post('/addfood', middleware, AuthMiddleware, async (req, res) => {
    let userData = req.body;

    try {
        let data = await foodModel.create(userData);

        res.status(201).send({
            "message": "Food Item added to your track",
            "data": data
        });
    }
    catch (err) {
        console.log(err);

        res.status(500).send({
            "message": "Failed to add food item",
            "error": err.message
        });
    }
});

//connecting to database
mongoose.connect(process.env.MONGO_URI)
.then(()=>console.log("MongoDB is connected"))
.catch((err)=>console.log(err));

//Assining port number
app.listen(process.env.port,()=>{
    console.log("Server is running on port 3000");
})