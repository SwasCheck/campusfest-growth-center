import json,shutil
css=open("app.css").read(); eng=open("engine.js").read(); ui=open("ui.js").read()
# the ui code expects a global D; wrap it so it runs after data.json is fetched
html=f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>CampusFest Growth Center (Bengaluru)</title><style>{css}</style></head>
<body>
<header><div><h1>CampusFest Growth Center <small>Attendee growth, Bengaluru, 12-13 Apr 2025</small></h1></div>
<span id="syncChip" class="chip off"></span><div class="asof"><span>Data as of</span><input type="range" id="asof" min="0" max="95" value="95" aria-label="Data as of date"><b id="asofLab"></b></div></header>
<nav id="nav"></nav><main id="view"><div class="card">Loading data...</div></main>
<script>{eng}</script>
<script>
(async function boot(){{
  let D;
  try {{ D = await (await fetch("data.json")).json(); }}
  catch(e) {{ document.getElementById("view").innerHTML = "<div class='card'>Could not load data.json: " + String(e).replace(/</g,"&lt;") + "</div>"; return; }}
{ui}
}})();
</script></body></html>'''
open("dist/index.html","w").write(html); shutil.copy("data.json","dist/data.json")
print("built",len(html))
