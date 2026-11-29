const {chromium}=require("playwright");
(async()=>{
 const b=await chromium.launch(),errs=[];
 const p=await b.newPage();p.on("pageerror",e=>errs.push(e.message));
 await p.goto("http://localhost:8766/");await p.waitForTimeout(1500);
 console.log("chip:",await p.textContent("#syncChip"));
 await p.click('[data-tab="analyst"]');await p.waitForTimeout(500);
 console.log("pill:",(await p.textContent(".pill")).slice(0,60));
 await p.fill("#chatIn","how clean is the data?");await p.press("#chatIn","Enter");await p.waitForTimeout(1500);
 const msgs=await p.$$eval(".m.a",e=>e.map(x=>x.textContent.slice(0,90)));console.log("answer:",msgs.pop());
 const st=await (await p.request.get("http://localhost:8766/__state")).json();
 const turn2=st.chatCalls[1].contents.map(c=>c.parts[0].thoughtSignature||Object.keys(c.parts[0])[0]);
 console.log("calls:",st.chatCalls.length,"roundtrip parts:",JSON.stringify(turn2),"sig kept:",JSON.stringify(st.chatCalls[1].contents).includes("sig1"));
 // shared persistence: change a threshold, check supabase row, then open a fresh browser context
 await p.click('[data-tab="actions"]').catch(()=>{});await p.waitForTimeout(300);
 await p.evaluate(()=>{const a=window.__app.S();a.st.scaleRatio=0.8;a.nextId=777;});
 await p.evaluate(()=>document.querySelector('[data-tab="overview"]').click());
 // force a save via UI action: toggle through app state save hook
 await p.evaluate(()=>{ /* trigger save through a real handler */ const t=document.querySelector('[data-tab="actions"]'); t&&t.click(); });
 await p.waitForTimeout(1500);
 const s2=await (await p.request.get("http://localhost:8766/__state")).json();
 console.log("row keys:",s2.row&&Object.keys(s2.row.state).join(","),"nextId in row:",s2.row&&s2.row.state.nextId);
 const ctx=await b.newContext();const p2=await ctx.newPage();await p2.goto("http://localhost:8766/");await p2.waitForTimeout(1500);
 console.log("fresh browser sees nextId:",await p2.evaluate(()=>window.__app.S().nextId),"chip:",await p2.textContent("#syncChip"));
 console.log("errors:",errs);await b.close();
})();
