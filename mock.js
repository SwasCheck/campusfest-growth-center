// Local mock server: serves dist/, /api/config, /api/chat (scripted Gemini function-calling), /sb/rest/v1/growth_state
const http=require("http"),fs=require("fs"),path=require("path");
let row=null, chatCalls=[];
const srv=http.createServer((q,r)=>{
  let b="";q.on("data",d=>b+=d);q.on("end",()=>{
    const u=q.url.split("?")[0], J=(c,o)=>{r.writeHead(c,{"content-type":"application/json"});r.end(JSON.stringify(o));};
    if(u==="/api/config")return J(200,{ai:true,supabaseUrl:"http://localhost:8766/sb",supabaseAnonKey:"anon-test"});
    if(u==="/api/chat"){const j=JSON.parse(b);chatCalls.push(j);
      const last=j.contents[j.contents.length-1];
      if(last.role==="user"&&last.parts[0].functionResponse)return J(200,{content:{parts:[{text:"Mock Gemini answer using tool result."}]}});
      return J(200,{content:{parts:[{functionCall:{name:"data_quality",args:{}},thoughtSignature:"sig1"}]}});}
    if(u==="/sb/rest/v1/growth_state"){
      if(q.headers.apikey!=="anon-test")return J(401,{});
      if(q.method==="GET")return J(200,row?[row]:[]);
      if(q.method==="POST"){row=JSON.parse(b);return J(201,{});}}
    if(u==="/__state")return J(200,{row,chatCalls});
    let f=path.join(__dirname,"../dist",u==="/"?"index.html":u);
    if(fs.existsSync(f)){r.writeHead(200,{"content-type":f.endsWith(".json")?"application/json":"text/html"});return r.end(fs.readFileSync(f));}
    J(404,{});});
});
srv.listen(8766,()=>console.log("mock up"));
