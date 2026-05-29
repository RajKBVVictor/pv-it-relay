const http  = require("http");
const https = require("https");

const PORT           = process.env.PORT || 3000;
const GOOGLE_APP_URL = process.env.GOOGLE_APP_URL || "";

function relay(body, res) {
  if (!GOOGLE_APP_URL) {
    res.writeHead(500, {"Content-Type":"application/json"});
    return res.end(JSON.stringify({status:"error",message:"GOOGLE_APP_URL not configured"}));
  }

  const url      = new URL(GOOGLE_APP_URL);
  const postData = JSON.stringify(body);

  const req = https.request({
    hostname : url.hostname,
    path     : url.pathname + url.search,
    method   : "POST",
    headers  : {
      "Content-Type"   : "application/json",
      "Content-Length" : Buffer.byteLength(postData)
    }
  }, (gRes) => {
    let data = "";
    gRes.on("data", c => data += c);
    gRes.on("end", () => {
      res.writeHead(200, {
        "Content-Type"                : "application/json",
        "Access-Control-Allow-Origin" : "*"
      });
      res.end(data);
    });
  });

  req.on("error", e => {
    res.writeHead(500, {"Content-Type":"application/json"});
    res.end(JSON.stringify({status:"error",message:e.message}));
  });

  req.write(postData);
  req.end();
}

http.createServer((req, res) => {

  // ── Health check (browser visiting the URL) ──────────
  if (req.method === "GET") {
    res.writeHead(200, {"Content-Type":"application/json"});
    return res.end(JSON.stringify({
      status  : "ok",
      message : "PV IT Requirements Relay is live and ready!"
    }));
  }

  // ── CORS preflight ────────────────────────────────────
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin" : "*",
      "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    });
    return res.end();
  }

  // ── Main relay — Claude POSTs JSON here ───────────────
  if (req.method === "POST") {
    let body = "";
    req.on("data", c => body += c);
    req.on("end", () => {
      try {
        relay(JSON.parse(body), res);
      } catch(e) {
        res.writeHead(400, {"Content-Type":"application/json"});
        res.end(JSON.stringify({status:"error",message:"Invalid JSON body"}));
      }
    });
    return;
  }

  // ── Fallback ──────────────────────────────────────────
  res.writeHead(200, {"Content-Type":"application/json"});
  res.end(JSON.stringify({status:"ok",message:"PV IT Requirements Relay is live and ready!"}));

}).listen(PORT, () => console.log("PV IT Relay running on port " + PORT));
