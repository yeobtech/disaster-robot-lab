const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const port = Number(
  process.argv.slice(2).find((arg) => /^\d+$/.test(arg)) || 8765,
);
const address = "http://127.0.0.1:" + port + "/";
const openRequested =
  process.platform === "win32" && process.argv.includes("--open");
function openBrowser() {
  if (openRequested)
    require("node:child_process").execFile("explorer.exe", [address]);
}
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".webp": "image/webp",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".pdf": "application/pdf",
  ".svg": "image/svg+xml",
  ".csv": "text/csv; charset=utf-8",
  ".md": "text/plain; charset=utf-8",
  ".zip": "application/zip",
};
const server = http.createServer((req, res) => {
  try {
    const requested =
      decodeURIComponent(new URL(req.url, "http://localhost").pathname).slice(
        1,
      ) || "index.html";
    const name = requested === "lidar-explorer/" ? "lidar-explorer/index.html" : requested;
    const lidarAsset = /^lidar-explorer\/(?:index\.html|app\.js|physics\.js|visuals\.js|style\.css|라이다 탐사실\.html)$/.test(name);
    if (
      !["GET", "HEAD"].includes(req.method) ||
      !(lidarAsset || /^(?:index\.html|downloads\/pi5-ros2-jazzy\.(?:pdf|docx)|so101-manual\.html|github-signup\.html|assets\/github-signup\.pdf|assets\/[a-z-]+\.(?:js|css|svg|webp)|rescue-robot\/README\.md|rescue-robot\/hardware\/bom\/sample\.csv|rescue-robot-starter\.zip)$/.test(name))
    ) {
      res.writeHead(404).end();
      return;
    }
    const file = path.join(__dirname, name);
    fs.readFile(file, (err, data) => {
      if (err) {
        res.writeHead(404).end();
        return;
      }
      res
        .writeHead(200, {
          "Content-Type": types[path.extname(file)],
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": "no-cache",
        })
        .end(req.method === "HEAD" ? undefined : data);
    });
  } catch {
    res.writeHead(400).end();
  }
});
server.on("error", async (e) => {
  if (openRequested && e.code === "EADDRINUSE") {
    try {
      const response = await fetch(address, {
        signal: AbortSignal.timeout(2000),
      });
      if (
        response.ok &&
        (await response.text()).includes("연구실 홈 · Physical AI Lab")
      ) {
        openBrowser();
        return;
      }
    } catch {}
  }
  console.error(e.message);
  process.exitCode = 1;
});
server.listen(port, "127.0.0.1", () => {
  console.log("Physical AI Lab  " + address + "  (Ctrl+C to stop)");
  openBrowser();
});
