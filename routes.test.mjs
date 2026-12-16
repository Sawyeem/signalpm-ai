import {POST} from './app/api/route.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import {demo} from './app/model.ts'
process.env.YOUTUBE_API_KEY='dummy'
process.env.GEMINI_API_KEY='dummy'
delete process.env.ACCESS_CODE
delete process.env.VERCEL
const call=(body,host='localhost')=>POST(new Request('http://'+host+'/api',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}))
test('anonymous remote use blocked',async()=>assert.equal((await call({op:'youtube'},'app.example')).status,403))
test('YouTube normalization with mocked upstream',async t=>{
t.mock.method(globalThis,'fetch',async url=>{assert.match(url,/googleapis.com.*videoId=ABCDEFGHIJK/);return Response.json({items:[{snippet:{topLevelComment:{id:'123',snippet:{publishedAt:'2026-01-01T10:00Z',textDisplay:'Feedback'}}}}]})})
let res=await call({op:'youtube',videos:['https://youtu.be/ABCDEFGHIJK']})
let [row]=await res.json()
assert.equal(row.text,'Feedback');assert.equal(row.external,'123');assert.match(row.url,/lc=123/)})
test('Gemini SDK mocked transport with quote verification',async t=>{
let r=demo().rows[0]
let result=[r.a]
t.mock.method(globalThis,'fetch',async()=>Response.json({candidates:[{content:{role:'model',parts:[{text:JSON.stringify(result)}]}}]}))
let body={op:'analyze',inputs:[{id:r.id,text:r.text}]}
let response=await call(body)
assert.deepEqual(await response.json(),result)
result[0].themes[0].quote='Fabricated'
assert.equal((await call(body)).status,502)
})
