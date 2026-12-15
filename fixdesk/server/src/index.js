import 'dotenv/config'
import {Pool} from 'pg'
import {createApp} from './app.js'

const pool=new Pool({connectionString:process.env.DATABASE_URL})
const app=createApp({pool})
const port=Number(process.env.PORT||4100)
app.listen(port,()=>console.log('FixDesk API listening on http://localhost:'+port))
process.on('SIGTERM',async()=>{await pool.end();process.exit(0)})
