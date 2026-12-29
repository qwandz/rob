import assert from 'node:assert/strict'
import {handle} from '../app/api/video/provider.mjs'
for(const headers of [{},{'x-fal-key':'test-only','sec-fetch-site':'cross-site'}]){
 let sent=false
 const request=new Request('http://localhost/api/video',{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify({action:'submit',prompt:'test',duration:'5',ratio:'9:16'})})
 const response=await handle(request,()=>{sent=true})
 assert.ok([401,403].includes(response.status))
 assert.equal(sent,false)
 assert.match(response.headers.get('cache-control'),/no-store/)
}
