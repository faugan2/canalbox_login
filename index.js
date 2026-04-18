const {createClient}=require("redis")
//import {createClient} from "redis"

const login_redis=async ()=>{
    const client = createClient({
        url:"redis://156.38.74.100:6379"
    });

    client.on('error', err => console.log('Redis Client Error', err));
    

    await client.connect();
    console.log("ok connected")

    await client.quit()
}

login_canalbox=async ()=>{
    try{
        let req=null;
        let res=null;

        req=await fetch("https://my.canalbox.africa/login");
        console.log(req.headers)
        
         req=await fetch("https://my.canalbox.africa/login",{
            method:"POST",
            body:"serial=ALCLb370d047&_csrf_token=ls3CluKvLhicOTAZLxMeU5Ky4Y_gop42dfy6m850T2o"
        })

        res=await req.text()

        console.log("ok we are connected to canalbox")
        console.log(res)
    }catch(err){
        console.log("error now:",err.message)
    }
    
}


//login_redis()
login_canalbox()



//console.log("ok here we go")