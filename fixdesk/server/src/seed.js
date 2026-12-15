import 'dotenv/config'
import {Pool} from 'pg'
import bcrypt from 'bcryptjs'
const pool=new Pool({connectionString:process.env.DATABASE_URL})
const password=await bcrypt.hash('FixDeskDemo!123',12)
await pool.query('INSERT INTO staff_users(name,email,password_hash,role) VALUES($1,$2,$3,$4) ON CONFLICT(email) DO NOTHING',['FixDesk Staff','staff@fixdesk.test',password,'staff'])
await pool.query('INSERT INTO staff_users(name,email,password_hash,role) VALUES($1,$2,$3,$4) ON CONFLICT(email) DO NOTHING',['FixDesk Technician','tech@fixdesk.test',password,'technician'])
for(const [name,fee] of [['Refrigerator',499],['Washing machine',399],['Air conditioner',599],['Microwave',299],['Other appliance',399]])await pool.query('INSERT INTO appliance_categories(name,visit_fee_cents) VALUES($1,$2) ON CONFLICT(name) DO NOTHING',[name,fee])
await pool.query('INSERT INTO service_areas(name,postal_prefix) VALUES($1,$2) ON CONFLICT(name) DO NOTHING',['Central service area','10'])
await pool.query('INSERT INTO service_areas(name,postal_prefix) VALUES($1,$2) ON CONFLICT(name) DO NOTHING',['Demo service area','56'])
await pool.end()
console.log('FixDesk demo data seeded')
