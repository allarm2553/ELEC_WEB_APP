const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3013;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.csv': 'text/csv; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8'
};

const server = http.createServer((req, res) => {
  const urlPath = req.url.split('?')[0];
  let targetFile = urlPath;
  if (urlPath === '/' || urlPath === '/index.html' || urlPath === '/active-filter' || urlPath === '/active_filter') {
    targetFile = '/index.html';
  }

  let filePath = path.join(__dirname, targetFile);
  const safePath = path.resolve(filePath);
  if (!safePath.startsWith(__dirname)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('403 Forbidden: Access Denied');
    return;
  }

  fs.stat(safePath, (err, stats) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(`
        <!DOCTYPE html>
        <html lang="th">
        <head>
          <meta charset="UTF-8">
          <title>404 Not Found — Active Filter Lab</title>
          <style>
            body { background: #050b14; color: #f8fafc; font-family: sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; }
            .box { text-align: center; background: rgba(15, 23, 42, 0.8); padding: 2.5rem; border-radius: 16px; border: 1px solid rgba(56, 189, 248, 0.2); }
            h1 { font-size: 3rem; color: #fb7185; margin: 0 0 1rem; }
            p { color: #94a3b8; margin-bottom: 1.5rem; }
            a { display: inline-block; background: #38bdf8; color: #020617; font-weight: 700; text-decoration: none; padding: 0.75rem 1.5rem; border-radius: 8px; }
          </style>
        </head>
        <body>
          <div class="box">
            <h1>404</h1>
            <p>ไม่พบไฟล์ที่ร้องขอใน Active Filter Lab</p>
            <a href="/">← กลับสู่หน้าหลัก</a>
          </div>
        </body>
        </html>
      `);
      return;
    }

    if (stats.isDirectory()) {
      filePath = path.join(filePath, 'index.html');
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    fs.readFile(filePath, (readErr, content) => {
      if (readErr) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('500 Internal Server Error');
        return;
      }
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(content);
    });
  });
});

server.listen(PORT, () => {
  console.log(`====================================================`);
  console.log(`🎛️ Active Filter Circuits Learning Lab (Op-Amp 741)`);
  console.log(`🚀 Standalone Server running at: http://localhost:${PORT}/`);
  console.log(`====================================================`);
});
