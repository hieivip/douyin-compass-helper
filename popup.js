// 罗盘视频下载助手 v0.1 —— 弹窗逻辑
// 解析与下载都在 background.js 里做，弹窗只负责展示与交互。

const $ = (id) => document.getElementById(id);
let current = null; // 最近一次解析结果

function fmtDuration(ms) {
  const s = Math.round((ms || 0) / 1000);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return m > 0 ? m + '分' + String(r).padStart(2, '0') + '秒' : s + '秒';
}
function fmtSize(bytes) {
  if (!bytes) return '';
  const mb = bytes / 1024 / 1024;
  return mb >= 1 ? '约 ' + mb.toFixed(1) + ' MB' : '约 ' + Math.round(bytes / 1024) + ' KB';
}
function setStatus(text, isError) {
  const el = $('status');
  el.textContent = text || '';
  el.classList.toggle('error', !!isError);
}
function send(msg) {
  return new Promise((resolve) => chrome.runtime.sendMessage(msg, resolve));
}

async function doParse() {
  const input = $('input').value.trim();
  if (!input) { setStatus('先粘贴一条抖音链接', true); return; }
  $('parseBtn').disabled = true;
  setStatus('正在解析…');
  $('result').classList.add('hidden');
  const res = await send({ type: 'parse', input });
  $('parseBtn').disabled = false;
  if (!res || !res.ok) {
    setStatus('解析失败：' + ((res && res.error) || '未知错误'), true);
    return;
  }
  current = res;
  $('cover').src = res.cover || '';
  $('author').textContent = res.author;
  $('desc').textContent = res.desc || '(无文案)';
  $('duration').textContent = fmtDuration(res.durationMs) + ' · 作品 ID ' + res.awemeId;
  const q = $('quality');
  q.innerHTML = '';
  const opts = [{ value: 'best', label: res.best.label + (res.best.size ? ' ' + fmtSize(res.best.size) : '') + '（推荐）' }];
  (res.gears || []).forEach((g) => {
    opts.push({ value: String(g.height), label: g.label + (g.size ? ' ' + fmtSize(g.size) : '') });
  });
  opts.forEach((o) => {
    const el = document.createElement('option');
    el.value = o.value;
    el.textContent = o.label;
    q.appendChild(el);
  });
  $('result').classList.remove('hidden');
  setStatus('解析成功，选好画质点下载');
}

async function doDownload() {
  if (!current) return;
  $('downloadBtn').disabled = true;
  setStatus('开始下载…（文件会存到“下载/罗盘视频”文件夹）');
  const res = await send({ type: 'download', parsed: current, quality: $('quality').value });
  $('downloadBtn').disabled = false;
  if (!res || !res.ok) {
    setStatus('下载失败：' + ((res && res.error) || '未知错误'), true);
    return;
  }
  setStatus('已开始下载：' + res.quality);
  loadHistory();
}

async function loadHistory() {
  const res = await send({ type: 'getHistory' });
  const list = (res && res.history) || [];
  $('historyWrap').classList.toggle('hidden', list.length === 0);
  const ul = $('history');
  ul.innerHTML = '';
  list.forEach((item) => {
    const li = document.createElement('li');
    li.title = '点击重新下载';
    const t = document.createElement('div');
    t.className = 't';
    t.textContent = item.author + '：' + (item.desc || '').slice(0, 20);
    const m = document.createElement('div');
    m.className = 'm';
    m.textContent = item.quality + ' · ' + fmtDuration(item.durationMs) + ' · ' + new Date(item.time).toLocaleDateString();
    li.appendChild(t);
    li.appendChild(m);
    li.addEventListener('click', async () => {
      const r = await send({ type: 'redownload', item });
      setStatus(r && r.ok ? '已开始重新下载' : '重新下载失败：' + ((r && r.error) || '未知错误'), !(r && r.ok));
    });
    ul.appendChild(li);
  });
}

$('parseBtn').addEventListener('click', doParse);
$('downloadBtn').addEventListener('click', doDownload);
$('pasteBtn').addEventListener('click', async () => {
  try {
    const text = await navigator.clipboard.readText();
    if (text) { $('input').value = text; setStatus('已粘贴，点“解析”'); }
    else setStatus('剪贴板是空的', true);
  } catch (e) {
    setStatus('浏览器不允许直接读剪贴板，请手动粘贴（Ctrl+V）', true);
  }
});
$('input').addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') doParse();
});
$('clearHistory').addEventListener('click', async () => {
  await send({ type: 'clearHistory' });
  loadHistory();
});

loadHistory();
