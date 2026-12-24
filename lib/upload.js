/**
 * 사진 올리기. 브라우저가 파일을 그대로 보내면(fetch(url, { body: file })) 받아서 저장한다.
 *
 * 확장자와 Content-Type 은 보내는 쪽이 속일 수 있어 믿지 않는다. 파일의 앞부분을 보고 형식을 정한다.
 * 저장하는 곳은 데이터 폴더 아래 uploads/ 이고, 이름은 무작위로 새로 짓는다. 원래 이름은 쓰지 않는다.
 */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { info, adopt } = require('./store');

const MAX_BYTES = 5 * 1024 * 1024; // 5MB

/* 앞부분으로 형식을 알아본다. 여기에 없는 형식은 받지 않는다 */
function sniff(buf) {
  if (buf.length > 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'png';
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.length > 6 && buf.slice(0, 4).toString('latin1') === 'GIF8') return 'gif';
  if (
    buf.length > 12 &&
    buf.slice(0, 4).toString('latin1') === 'RIFF' &&
    buf.slice(8, 12).toString('latin1') === 'WEBP'
  )
    return 'webp';
  return null;
}

const MIME = { png: 'image/png', jpg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp' };

function dir() {
  const base = info().dir;
  if (!base) return null;
  const d = path.join(base, 'uploads');
  try {
    if (!fs.existsSync(d)) {
      fs.mkdirSync(d, { recursive: true });
      adopt(d);
    }
    return d;
  } catch {
    return null;
  }
}

/** 보낸 파일을 저장한다. { ok, url } 또는 { ok: false, error } */
function save(req) {
  return new Promise((resolve) => {
    const chunks = [];
    let n = 0;
    req.on('data', (c) => {
      n += c.length;
      if (n > MAX_BYTES) {
        req.destroy();
        return resolve({ ok: false, error: '파일이 너무 큽니다. 5MB 이하로 올려 주세요.' });
      }
      chunks.push(c);
    });
    req.on('end', () => {
      const buf = Buffer.concat(chunks);
      if (!buf.length) return resolve({ ok: false, error: '파일이 비어 있습니다.' });
      const ext = sniff(buf);
      if (!ext) return resolve({ ok: false, error: 'PNG, JPG, GIF, WebP 사진만 올릴 수 있습니다.' });
      const d = dir();
      if (!d) return resolve({ ok: false, error: '사진을 저장할 곳을 찾지 못했습니다. 잠시 뒤 다시 해 주세요.' });
      const name = crypto.randomBytes(8).toString('hex') + '.' + ext;
      try {
        fs.writeFileSync(path.join(d, name), buf);
        adopt(path.join(d, name));
        return resolve({ ok: true, url: '/uploads/' + name, bytes: buf.length });
      } catch {
        return resolve({ ok: false, error: '사진을 저장하지 못했습니다. 다시 올려 주세요.' });
      }
    });
    req.on('error', () => resolve({ ok: false, error: '올리는 중에 연결이 끊겼습니다. 다시 올려 주세요.' }));
  });
}

/** /uploads/<이름> 을 보낸다. 우리가 지은 모양의 이름만 받으므로 다른 폴더의 파일을 가리킬 수 없다 */
function serve(res, name) {
  if (!/^[0-9a-f]{16}\.(png|jpg|gif|webp)$/.test(String(name || ''))) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('없음');
  }
  const d = dir();
  const f = d && path.join(d, name);
  if (!f || !fs.existsSync(f)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('없음');
  }
  res.writeHead(200, {
    'Content-Type': MIME[name.split('.').pop()],
    'Cache-Control': 'public, max-age=31536000, immutable',
    'X-Content-Type-Options': 'nosniff',
  });
  fs.createReadStream(f).pipe(res);
}

module.exports = { save, serve, sniff, MAX_BYTES };
