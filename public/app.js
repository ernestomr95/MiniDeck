(function () {
  var editMode = false;
  var editMode2 = false;
  var currentView = 'main';
  var hist = { cpu: [], ram: [], gpu: [], temp: [] };
  var HIST_MAX = 40;

  function $(id) { return document.getElementById(id); }
  function pad(n) { n = String(n); return n.length < 2 ? '0' + n : n; }
  function escapeHtml(s) { return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\"/g,'&quot;'); }

  function ajax(method, url, body, cb) {
    var xhr = new XMLHttpRequest();
    xhr.open(method, url, true);
    xhr.onreadystatechange = function () {
      if (xhr.readyState === 4) {
        var data = null;
        try { data = JSON.parse(xhr.responseText); } catch (e) { data = null; }
        cb(xhr.status >= 200 && xhr.status < 300, data);
      }
    };
    xhr.onerror = function () { cb(false, null); };
    if (body !== null && body !== undefined) {
      xhr.setRequestHeader('Content-Type', 'application/json');
      xhr.send(JSON.stringify(body));
    } else { xhr.send(); }
  }

  function setConn(ok) {
    var el = $('conn');
    if (ok) { el.className = 'conn ok'; el.innerHTML = 'Conectado'; }
    else { el.className = 'conn err'; el.innerHTML = 'Sin conexion'; }
  }
  function fmtBytes(n) {
    if (!n || n <= 0) return '0 GB';
    var gb = n / (1024 * 1024 * 1024);
    if (gb >= 100) return gb.toFixed(0) + ' GB';
    return gb.toFixed(1) + ' GB';
  }
  function updateClock() {
    var d = new Date();
    $('clock').innerHTML = pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function pushHist(arr, v) { arr.push(v); while (arr.length > HIST_MAX) arr.shift(); }
  function drawChart(canvasId, arr, color, maxVal) {
    var c = $(canvasId); if (!c || !c.getContext) return;
    var ctx = c.getContext('2d'); var w = c.width, h = c.height;
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = '#232833'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, h-1); ctx.lineTo(w, h-1); ctx.moveTo(0, Math.round(h/2)); ctx.lineTo(w, Math.round(h/2)); ctx.stroke();
    if (!arr || arr.length < 2) return;
    var max = maxVal || 100, step = w / (HIST_MAX - 1), start = HIST_MAX - arr.length;
    ctx.beginPath();
    for (var i = 0; i < arr.length; i++) {
      var x = (start + i) * step, val = arr[i];
      if (val < 0) val = 0; if (val > max) val = max;
      var y = h - (val / max) * (h - 4) - 2;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke();
    var lastX = (start + arr.length - 1) * step;
    ctx.lineTo(lastX, h-1); ctx.lineTo(start * step, h-1); ctx.closePath();
    ctx.fillStyle = color; ctx.globalAlpha = 0.15; ctx.fill(); ctx.globalAlpha = 1;
  }
  function loadMedia() {
    ajax('GET', '/api/media', null, function (ok, data) {
      if (!ok || !data) return;
      $('mTitle').innerHTML = data.title ? escapeHtml(data.title) : 'Nada reproduciendo';
      var parts = [];
      if (data.artist) parts.push(data.artist);
      if (data.album) parts.push(data.album);
      $('mArtist').innerHTML = parts.length ? escapeHtml(parts.join(' - ')) : '-';
      $('mStatus').innerHTML = data.status ? escapeHtml(data.status) + (data.app ? '  ·  ' + escapeHtml(data.app) : '') : '-';
      var art = $('art'), artEmpty = $('artEmpty');
      if (data.thumb && data.thumb.length > 20) {
        art.src = 'data:image/jpeg;base64,' + data.thumb; art.style.display = 'block'; artEmpty.style.display = 'none';
      } else { art.src = ''; art.style.display = 'none'; artEmpty.style.display = 'block'; }
    });
  }
  window.mediaCmd = function (action) { ajax('POST', '/api/media', { action: action }, function () { setTimeout(loadMedia, 400); }); };

  var devices = [];
  function shortName(n) {
    if (/headphone|auricular/i.test(n)) return 'Auriculares';
    if (/altavoc/i.test(n)) return 'Altavoces';
    if (/nvidia|monitor|g274|benQ/i.test(n)) return 'Monitor';
    return n.length > 14 ? n.substring(0, 14) : n;
  }
  function loadAudio() {
    ajax('GET', '/api/audio', null, function (ok, data) {
      if (!ok || !data) return;
      devices = data.devices || [];
      var cur = $('audioCur');
      if (data.defaultName) cur.innerHTML = 'Salida: ' + shortName(data.defaultName);
      var el = $('audioBtns');
      el.innerHTML = '';
      for (var i = 0; i < devices.length; i++) {
        (function (d) {
          var b = document.createElement('button');
          b.className = 'app-btn' + (d['default'] ? ' active' : '');
          b.innerHTML = shortName(d.name);
          b.onclick = function () { setAudio(d.id); };
          el.appendChild(b);
        })(devices[i]);
      }
    });
  }
  function setAudio(id) {
    ajax('POST', '/api/audio', { id: id }, function () { setTimeout(loadAudio, 500); });
  }

  function loadStatus() {
    ajax('GET', '/api/status', null, function (ok, data) {
      setConn(ok); if (!ok || !data) return;
      var cpu = data.cpu && typeof data.cpu.percent === 'number' ? data.cpu.percent : 0;
      $('cpuVal').innerHTML = cpu + '%'; pushHist(hist.cpu, cpu); drawChart('chartCpu', hist.cpu, '#4ea1ff', 100);
      var rp = data.ram && typeof data.ram.percent === 'number' ? data.ram.percent : 0;
      $('ramVal').innerHTML = rp + '%';
      if (data.ram) $('ramInfo').innerHTML = fmtBytes(data.ram.used) + ' / ' + fmtBytes(data.ram.total);
      pushHist(hist.ram, rp); drawChart('chartRam', hist.ram, '#7bd88f', 100);
      if (data.gpu) {
        $('gpuVal').innerHTML = data.gpu.usage + '%'; $('gpuTemp').innerHTML = data.gpu.temp + '°C';
        pushHist(hist.gpu, data.gpu.usage); pushHist(hist.temp, data.gpu.temp);
        drawChart('chartGpu', hist.gpu, '#f0b45c', 100); drawChart('chartTemp', hist.temp, '#ff7a7a', 100);
      } else { $('gpuVal').innerHTML = 'N/D'; $('gpuTemp').innerHTML = 'N/D'; }
      var micMuted = !!data.micMuted;
      $('micVal').innerHTML = micMuted ? 'MUTE' : 'ON';
      $('micVal').style.color = micMuted ? '#ff8b8b' : '#7ddc8a';
    });
  }
  window.toggleMic = function () {
    ajax('POST', '/api/mic', {}, function (ok, data) {
      if (ok && data) { $('micVal').innerHTML = data.muted ? 'MUTE' : 'ON'; $('micVal').style.color = data.muted ? '#ff8b8b' : '#7ddc8a'; }
      else { setTimeout(loadStatus, 300); }
    });
  };

  function renderShortcuts(elId, edit) {
    ajax('GET', '/api/shortcuts', null, function (ok, data) {
      if (!ok || !data) return;
      var list = data.shortcuts || [], el = $(elId); el.innerHTML = '';
      for (var i = 0; i < list.length; i++) {
        (function (sc, idx) {
          var b = document.createElement('button'); b.className = 'app-btn'; b.innerHTML = escapeHtml(sc.name || 'App');
          b.onclick = function () {
            if (edit) { if (confirm('Eliminar acceso "' + sc.name + '"?')) removeShortcut(idx); }
            else ajax('POST', '/api/launch', { name: sc.name }, function(){});
          };
          el.appendChild(b);
        })(list[i], i);
      }
      if (!list.length) el.innerHTML = '<span class="stat-sub">Sin accesos</span>';
    });
  }
  function loadShortcuts() { renderShortcuts('apps', editMode); renderShortcuts('buttonApps', editMode2); }
  function removeShortcut(idx) {
    ajax('GET', '/api/shortcuts', null, function (ok, data) {
      var list = (ok && data && data.shortcuts) ? data.shortcuts : [], next = [];
      for (var i=0;i<list.length;i++) { if (i !== idx) next.push(list[i]); }
      ajax('POST', '/api/shortcuts', { shortcuts: next }, function(){ loadShortcuts(); });
    });
  }
  window.addShortcut = function () {
    var name = $('scName').value.replace(/^\s+|\s+$/g, ''), cmd = $('scCmd').value.replace(/^\s+|\s+$/g, '');
    if (!name || !cmd) return;
    ajax('GET', '/api/shortcuts', null, function (ok, data) {
      var list = (ok && data && data.shortcuts) ? data.shortcuts : [];
      list.push({ name: name, command: cmd });
      ajax('POST', '/api/shortcuts', { shortcuts: list }, function (ok2) { if (ok2) { $('scName').value=''; $('scCmd').value=''; loadShortcuts(); } });
    });
  };
  window.toggleApps = function () {
    var body = $('appsBody'), btn = $('appsToggle'), editBtn = $('editBtn');
    var show = body.style.display === 'none';
    body.style.display = show ? 'block' : 'none';
    btn.innerHTML = show ? '-' : '+';
    editBtn.style.display = show ? 'inline-block' : 'none';
    if (!show) { editMode = false; $('editBtn').innerHTML = 'Editar'; $('addRow').style.display = 'none'; }
  };
  window.toggleEdit = function () {
    editMode = !editMode;
    $('editBtn').innerHTML = editMode ? 'Listo' : 'Editar';
    $('addRow').style.display = editMode ? 'flex' : 'none';
  };
  window.showView = function (which) {
    currentView = which;
    $('view-main').style.display = which === 'main' ? 'block' : 'none';
    $('view-buttons').style.display = which === 'buttons' ? 'block' : 'none';
    if (which === 'buttons') renderShortcuts('buttonApps', editMode2);
  };
  window.toggleEdit2 = function () {
    editMode2 = !editMode2;
    $('editBtn2').innerHTML = editMode2 ? 'Listo' : 'Editar';
    $('buttonAddRow').style.display = editMode2 ? 'flex' : 'none';
    renderShortcuts('buttonApps', editMode2);
  };
  window.addShortcut2 = function () {
    var name = $('scName2').value.replace(/^\s+|\s+$/g, ''), cmd = $('scCmd2').value.replace(/^\s+|\s+$/g, '');
    if (!name || !cmd) return;
    ajax('GET', '/api/shortcuts', null, function (ok, data) {
      var list = (ok && data && data.shortcuts) ? data.shortcuts : [];
      list.push({ name: name, command: cmd });
      ajax('POST', '/api/shortcuts', { shortcuts: list }, function (ok2) {
        if (ok2) { $('scName2').value=''; $('scCmd2').value=''; loadShortcuts(); }
      });
    });
  };

  var touchStartX = null, touchStartY = null;
  document.addEventListener('touchstart', function (e) {
    if (!e.touches || e.touches.length !== 1) return;
    touchStartX = e.touches[0].clientX; touchStartY = e.touches[0].clientY;
  }, { passive: true });
  document.addEventListener('touchend', function (e) {
    if (touchStartX === null || !e.changedTouches || e.changedTouches.length !== 1) return;
    var dx = e.changedTouches[0].clientX - touchStartX;
    var dy = e.changedTouches[0].clientY - touchStartY;
    touchStartX = null; touchStartY = null;
    if (Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) * 0.7) return;
    if (dx > 0 && currentView === 'main') showView('buttons');
    else if (dx < 0 && currentView === 'buttons') showView('main');
  }, { passive: true });

  window.toggleFullscreen = function () {
    var doc = document, el = doc.documentElement;
    var isFs = doc.fullscreenElement || doc.webkitFullscreenElement || doc.msFullscreenElement;
    if (!isFs) { if (el.requestFullscreen) el.requestFullscreen(); else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen(); else if (el.msRequestFullscreen) el.msRequestFullscreen(); }
    else { if (doc.exitFullscreen) doc.exitFullscreen(); else if (doc.webkitExitFullscreen) doc.webkitExitFullscreen(); else if (doc.msExitFullscreen) doc.msExitFullscreen(); }
  };
  function syncFsLabel() {
    var doc = document, isFs = doc.fullscreenElement || doc.webkitFullscreenElement || doc.msFullscreenElement;
    $('fsBtn').innerHTML = isFs ? 'Salir' : 'Pantalla completa'; if ($('fsBtn2')) $('fsBtn2').innerHTML = isFs ? 'Salir' : 'Pantalla completa';
  }
  document.addEventListener('fullscreenchange', syncFsLabel);
  document.addEventListener('webkitfullscreenchange', syncFsLabel);

  function init() {
    updateClock(); setInterval(updateClock, 1000);
    loadMedia(); loadStatus(); loadShortcuts(); loadAudio();
    setInterval(loadMedia, 3000); setInterval(loadStatus, 2000); setInterval(loadAudio, 5000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
