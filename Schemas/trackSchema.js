const mongoose=require('mongoose');
let trackSchema=mongoose.Schema({
    userId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"users",
        required:[true,"UserId is mandatory"]
    },
    foodId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"foods",
        required:[true,"FoodId is mandatory"]
    },
    date:{
        type:String,
        // required:[true,"Date is Mandatory"],
        default:new Date().toLocaleDateString() //8/12/2026
    },
    quantity:{
        type:String,
        required:[true,"Quantity is mandatory"]
    }
},{timeStamps:true});

let trackModel=mongoose.model("tracks",trackSchema)
module.exports=trackModel;