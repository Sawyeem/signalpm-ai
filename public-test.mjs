import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
let browser=await chromium.launch({channel:'msedge',headless:true})
try{
const page=await browser.newPage()
page.setDefaultTimeout(10000)
const url='https://signalpm-ai.vercel.app'
let response=await page.goto(url)
console.log(response.status(),page.url())
await page.getByText('False-positive alerts',{exact:true}).click()
await page.getByRole('dialog').waitFor()
await page.getByLabel('Close').click()
await page.getByText('Start Analysis').click()
await page.getByText(/Public demo only/).waitFor()
for(let op of ['youtube','analyze','load','unlock']){
let res=await page.request.post(url+'/api',{data:{op}})
console.log(op,res.status())
assert.equal(res.status(),403)
}
}finally{await browser.close()}
