import 'dotenv/config'
import {Pool} from 'pg'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {dirname,join} from 'node:path'
const pool=new Pool({connectionString:process.env.DATABASE_URL})
const root=dirname(fileURLToPath(import.meta.url))
await pool.query(await readFile(join(root,'../migrations/001_init.sql'),'utf8'))
await pool.end()
console.log('FixDesk migrations applied')
