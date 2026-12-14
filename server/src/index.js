import express from 'express';
import cors from 'cors';
const app=express();
app.use(cors());
app.use(express.json());
app.get('/api/health',(req,res)=>res.json({ok:true,service:'wanderlantern-api'}));
const port=process.env.PORT||4000;
app.listen(port,()=>console.log(`WanderLantern API on ${port}`));
