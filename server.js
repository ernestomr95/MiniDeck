const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { exec, execFile } = require('child_process');

const PORT = process.env.PORT ? Number(process.env.PORT) : 47823;
const ROOT = __dirname;
const PUBLIC = path.join(ROOT, 'public');
const DATA = path.join(ROOT, 'data.json');
const DEFAULT_LAYOUT = { order: ['media','apps','stats'], hidden: [] };

function readData() {
  try {
    var d = JSON.parse(fs.readFileSync(DATA, 'utf8'));
    if (!d.layout) d.layout = DEFAULT_LAYOUT;
    if (!d.shortcuts) d.shortcuts = [
      { name: 'Spotify', command: 'spotify:' },
      { name: 'Steam', command: 'steam:' },
      { name: 'Discord', command: 'discord:' },
      { name: 'Chrome', command: 'chrome' },
      { name: 'Explorador', command: 'explorer.exe' }
    ];
    if (typeof d.notes !== 'string') d.notes = '';
    return d;
  } catch (e) {
    return { notes: '', shortcuts: [
      { name: 'Spotify', command: 'spotify:' },
      { name: 'Steam', command: 'steam:' },
      { name: 'Discord', command: 'discord:' },
      { name: 'Chrome', command: 'chrome' },
      { name: 'Explorador', command: 'explorer.exe' }
    ], layout: DEFAULT_LAYOUT };
  }
}
function writeData(d) { fs.writeFileSync(DATA, JSON.stringify(d, null, 2), 'utf8'); }
if (!fs.existsSync(DATA)) writeData(readData());

function send(res, code, body, type) {
  var buf = Buffer.isBuffer(body) ? body : Buffer.from(String(body));
  res.writeHead(code, { 'Content-Type': type || 'application/json; charset=utf-8', 'Content-Length': buf.length, 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' });
  res.end(buf);
}
function json(res, code, obj) { send(res, code, JSON.stringify(obj), 'application/json; charset=utf-8'); }
function runPS(cmd, cb) { execFile('powershell', ['-NoProfile','-ExecutionPolicy','Bypass','-Command', cmd], { timeout: 12000, windowsHide: true }, function(err, stdout) { cb(err, (stdout || '').toString().trim()); }); }
function runFile(file, args, cb) { execFile('powershell', ['-NoProfile','-ExecutionPolicy','Bypass','-File', file].concat(args||[]), { timeout: 10000, windowsHide: true }, function(err, stdout) { cb(err, (stdout || '').toString().trim()); }); }

var lastCpu = null;
function cpuPercent() {
  var cpus = os.cpus(); var idle = 0, total = 0;
  for (var i = 0; i < cpus.length; i++) { var t = cpus[i].times; idle += t.idle; total += t.user + t.nice + t.sys + t.idle + t.irq; }
  if (!lastCpu) { lastCpu = { idle: idle, total: total }; return 0; }
  var di = idle - lastCpu.idle; var dt = total - lastCpu.total; lastCpu = { idle: idle, total: total };
  if (dt <= 0) return 0; return Math.max(0, Math.min(100, Math.round((1 - di / dt) * 100)));
}

function getGpu(cb) {
  exec('nvidia-smi --query-gpu=name,utilization.gpu,temperature.gpu,memory.used,memory.total --format=csv,noheader,nounits', { timeout: 5000, windowsHide: true }, function(err, out) {
    if (err || !out) return cb(null);
    var p = out.trim().split(',').map(function(s){ return s.trim(); });
    if (p.length < 5) return cb(null);
    cb({ name: p[0], usage: parseInt(p[1],10)||0, temp: parseInt(p[2],10)||0, memUsed: parseInt(p[3],10)||0, memTotal: parseInt(p[4],10)||0 });
  });
}

function getForeground(cb) {
  var ps = "Add-Type @\"`nusing System;`nusing System.Runtime.InteropServices;`nusing System.Text;`npublic class FG {`n  [DllImport(\\\"user32.dll\\\")] public static extern IntPtr GetForegroundWindow();`n  [DllImport(\\\"user32.dll\\\")] public static extern int GetWindowText(IntPtr hWnd, StringBuilder text, int count);`n  [DllImport(\\\"user32.dll\\\")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);`n}`n\"@; $h=[FG]::GetForegroundWindow(); $pid=0; [FG]::GetWindowThreadProcessId($h,[ref]$pid) | Out-Null; $sb=New-Object System.Text.StringBuilder 256; [FG]::GetWindowText($h,$sb,256) | Out-Null; $p=Get-Process -Id $pid -ErrorAction SilentlyContinue; @{title=$sb.ToString(); process=$(if($p){$p.ProcessName}else{''}); pid=$pid} | ConvertTo-Json -Compress";
  runPS(ps, function(err,out){ if(err||!out) return cb({title:'',process:''}); try{ cb(JSON.parse(out)); } catch(e){ cb({title:'',process:''}); } });
}

function getMic(cb) { runFile(path.join(ROOT,'mic.ps1'), ['-Action','get'], function(err,out){ cb({ muted: out === '1' }); }); }
function toggleMic(cb) { runFile(path.join(ROOT,'mic.ps1'), ['-Action','mute'], function(err,out){ cb({ ok:!err, muted: out === '1' }); }); }

function getMediaInfo(cb) {
  execFile('powershell', ['-NoProfile','-ExecutionPolicy','Bypass','-File', path.join(__dirname, 'media.ps1')], { timeout: 12000, windowsHide: true }, function(err, stdout) {
    var out = (stdout || '').toString().trim();
    if (err || !out || out === '{}') return cb({ title:'', artist:'', album:'', status:'', app:'', thumb:'' });
    try { cb(JSON.parse(out)); } catch(e) { cb({ title:'', artist:'', album:'', status:'', app:'', thumb:'' }); }
  });
}

function mediaKey(action, cb) {
  var map = { playpause:'0xB3', next:'0xB0', prev:'0xB1', stop:'0xB2' };
  var code = map[action]; if (!code) return cb({ ok:false });
  execFile('powershell', ['-NoProfile','-ExecutionPolicy','Bypass','-Command', "Add-Type -TypeDefinition 'using System; using System.Runtime.InteropServices; public class K{ [DllImport(\"user32.dll\")] public static extern void keybd_event(byte bVk, byte bScan, int dwFlags, int dwExtraInfo); public static void P(byte k){ keybd_event(k,0,0,0); keybd_event(k,0,2,0);} }'; [K]::P(" + code + ")"], { timeout: 8000, windowsHide: true }, function(err){ cb({ ok: !err, action: action }); });
}

function systemStatus(cb) {
  var cpu = cpuPercent();
  var total = os.totalmem();
  var free = os.freemem();
  getGpu(function(gpu){
    getForeground(function(fg){
      getMic(function(mic){
        var proc = (fg && fg.process) ? String(fg.process).toLowerCase() : '';
        var games = ['steam','epic','r5apex','valorant','fortnite','cod','hl2','cs2','gta5','minecraft','eldenring','rocketleague'];
        var isGame = false;
        for(var i=0;i<games.length;i++){ if(proc.indexOf(games[i]) !== -1) { isGame=true; break; } }
        cb({ hostname: os.hostname(), now: new Date().toISOString(),
          cpu: { percent: cpu, cores: os.cpus().length, model: ((os.cpus()[0] && os.cpus()[0].model) ? os.cpus()[0].model.trim() : '') },
          ram: { total: total, free: free, used: total - free, percent: total ? Math.round(((total - free) / total) * 100) : 0 },
          gpu: gpu,
          micMuted: mic.muted,
          foreground: { title: fg.title || '', process: fg.process || '', isGame: isGame }
        });
      });
    });
  });
}

function readBody(req, cb) { var data=''; req.on('data', function(c){ data+=c; if(data.length>1e6) req.destroy(); }); req.on('end', function(){ cb(data); }); }
function serveStatic(req, res) {
  var urlPath = req.url.split('?')[0]; if (urlPath === '/') urlPath = '/index.html';
  var safe = path.normalize(urlPath).replace(/^([\\/])+/, ''); var file = path.join(PUBLIC, safe);
  if (file.indexOf(PUBLIC) !== 0) return send(res, 403, 'Forbidden', 'text/plain');
  fs.readFile(file, function(err, buf) {
    if (err) return send(res, 404, 'Not found', 'text/plain');
    var ext = path.extname(file).toLowerCase();
    var types = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'application/javascript; charset=utf-8', '.png':'image/png', '.jpg':'image/jpeg', '.svg':'image/svg+xml' };
    send(res, 200, buf, types[ext] || 'application/octet-stream');
  });
}

var server = http.createServer(function(req, res) {
  var u = req.url.split('?')[0];
  if (req.method === 'GET' && u === '/api/status') return systemStatus(function(s){ json(res,200,s); });
  if (req.method === 'GET' && u === '/api/audio') return runFile(path.join(__dirname, 'audio-devices.ps1'), ['-Action','list'], function(err, out){ try { json(res,200, JSON.parse(out)); } catch(e){ json(res,200,{devices:[],defaultId:''}); } });
  if (req.method === 'POST' && u === '/api/audio') return readBody(req, function(b){ try { var d=JSON.parse(b||'{}'); runFile(path.join(__dirname, 'audio-devices.ps1'), ['-Action','set','-Id', d.id||''], function(err,out){ json(res,200,{ok:!err}); }); } catch(e){ json(res,400,{ok:false}); } });
  if (req.method === 'GET' && u === '/api/media') return getMediaInfo(function(m){ json(res,200,m); });
  if (req.method === 'POST' && u === '/api/media') return readBody(req, function(b){ try{ var d=JSON.parse(b||'{}'); mediaKey(d.action||'playpause', function(r){ json(res,200,r); }); }catch(e){ json(res,400,{ok:false}); } });
  if (req.method === 'GET' && u === '/api/mic') return getMic(function(m){ json(res,200,m); });
  if (req.method === 'POST' && u === '/api/mic') return toggleMic(function(r){ json(res,200,r); });
  if (req.method === 'GET' && u === '/api/shortcuts') return json(res,200,{ shortcuts: readData().shortcuts || [] });
  if (req.method === 'POST' && u === '/api/shortcuts') return readBody(req, function(b){ try{ var d=JSON.parse(b||'{}'); var data=readData(); data.shortcuts = Array.isArray(d.shortcuts)? d.shortcuts : data.shortcuts; writeData(data); json(res,200,{ok:true}); }catch(e){ json(res,400,{ok:false}); } });
  if (req.method === 'GET' && u === '/api/layout') { var data=readData(); return json(res,200,{ layout: data.layout || DEFAULT_LAYOUT }); }
  if (req.method === 'POST' && u === '/api/layout') return readBody(req, function(b){ try{ var d=JSON.parse(b||'{}'); var data=readData(); if(d.layout && Array.isArray(d.layout.order)){ data.layout = { order: d.layout.order, hidden: Array.isArray(d.layout.hidden)? d.layout.hidden : [] }; writeData(data); } json(res,200,{ok:true, layout:data.layout}); }catch(e){ json(res,400,{ok:false}); } });
  if (req.method === 'POST' && u === '/api/launch') return readBody(req, function(b){
    try { var d=JSON.parse(b||'{}'); var name=String(d.name||''); var data=readData(); var sc=(data.shortcuts||[]).find(function(s){ return s.name===name; });
      if(!sc) return json(res,404,{ok:false,error:'not found'});
      exec('cmd /c start "" "' + String(sc.command).replace(/"/g,'') + '"', {windowsHide:false}, function(err){ json(res,200,{ok:!err}); });
    } catch(e){ json(res,400,{ok:false}); }
  });
  if (req.method === 'POST' && u === '/api/command') return readBody(req, function(b){
    try { var d=JSON.parse(b||'{}'); var cmd=String(d.cmd||'');
      var allowed = { lock:'rundll32.exe user32.dll,LockWorkStation', explorer:'explorer.exe', taskmgr:'taskmgr.exe', notepad:'notepad.exe', calc:'calc.exe' };
      var c = allowed[cmd]; if(!c) return json(res,400,{ok:false,error:'not allowed'});
      exec('cmd /c start "" ' + c, {windowsHide:false}, function(err){ json(res,200,{ok:!err}); });
    } catch(e){ json(res,400,{ok:false}); }
  });
  return serveStatic(req, res);
});

server.listen(PORT, '127.0.0.1', function() {
  console.log('MiniDeck corriendo en http://127.0.0.1:' + PORT);
  console.log('USB (Android): adb reverse tcp:' + PORT + ' tcp:' + PORT);
});



