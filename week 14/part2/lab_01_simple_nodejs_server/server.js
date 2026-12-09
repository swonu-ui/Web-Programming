const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = __dirname;

function readPort() {
  let value = process.env.PORT;

  if (value === undefined) {
    try {
      const envFile = fs.readFileSync(path.join(ROOT, ".env"), "utf8");
      const portLine = envFile.match(/^\s*PORT\s*=\s*(.*?)\s*$/m);
      value = portLine?.[1]?.replace(/^(['"])(.*)\1$/, "$2");
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }

  const port = Number(value || 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be a whole number between 1 and 65535.");
  }
  return port;
}

function sendText(res, status, text) {
  res.writeHead(status, { "Content-Type": "text/plain; charset=utf-8" });
  res.end(text);
}

function sendJson(res, status, value) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(value, null, 2));
}

const server = http.createServer(async (req, res) => {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    sendText(res, 405, "Method Not Allowed");
    return;
  }

  try {
    const url = new URL(req.url, "http://localhost");

    if (url.pathname === "/lab" || url.pathname === "/lab/" || url.pathname === "/index.html") {
      const page = await fs.promises.readFile(path.join(ROOT, "index.html"));
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(page);
      return;
    }

    if (url.pathname === "/") {
      sendText(res, 200, "Welcome");
      return;
    }

    if (url.pathname === "/time") {
      sendJson(res, 200, { time: new Date().toISOString() });
      return;
    }

    if (url.pathname === "/data") {
      const content = await fs.promises.readFile(path.join(ROOT, "data.json"), "utf8");
      sendJson(res, 200, JSON.parse(content));
      return;
    }

    sendText(res, 404, "Not Found");
  } catch (error) {
    console.error("Request failed:", error);
    if (!res.headersSent) {
      sendText(res, 500, "Internal Server Error");
    } else {
      res.destroy(error);
    }
  }
});

const port = readPort();
server.listen(port, "0.0.0.0", () => {
  console.log(`Tiny Server is ready at http://localhost:${port}`);
  console.log(`Open the live lab at http://localhost:${port}/lab`);
});
