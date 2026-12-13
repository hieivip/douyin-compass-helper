// 罗盘视频下载助手 v0.1 —— 后台 Service Worker
// 流程：粘贴链接 → 短链跳转拿作品 ID → feed 接口（DNR 规则已把 UA 改成手机）
// → 只取 play_addr 无水印原片 → chrome.downloads 下载。
// 注意：feed 接口是非公开接口，今天能用不代表永远能用；
// 若返回 status_code=2154，说明 UA 规则没生效，见 README 的排查。

importScripts('douyin.js');

async function resolveAwemeId(input) {
  const direct = extractAwemeId(input);
  if (direct) return direct;
  if (!isShortLink(input)) {
    throw new Error('没找到作品链接里的 ID：请粘贴抖音分享链接或作品 ID');
  }
  // 短链：跟随跳转，最终地址里带作品 ID（桌面 UA 也能跳，不依赖 UA 规则）
  const m = String(input).match(/https?:\/\/v\.douyin\.com\/[A-Za-z0-9]+/);
  const shortUrl = m ? m[0] : 'https://' + String(input).trim().split(/\s+/)[0];
  const resp = await fetch(shortUrl, { redirect: 'follow' });
  const id = extractAwemeId(resp.url);
  if (!id) throw new Error('短链跳转后没拿到作品 ID');
  return id;
}

async function fetchParsed(awemeId) {
  const resp = await fetch(FEED_URL(awemeId));
  const json = await resp.json();
  return parseFeedResponse(json);
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  (async () => {
    try {
      if (msg.type === 'parse') {
        const id = await resolveAwemeId(msg.input);
        const parsed = await fetchParsed(id);
        // 只把展示需要的字段回给 popup，不传完整下载地址以外的敏感串
        sendResponse({
          ok: true,
          awemeId: parsed.awemeId,
          author: parsed.author,
          desc: parsed.desc,
          durationMs: parsed.durationMs,
          cover: parsed.cover,
          best: parsed.best,
          gears: parsed.gears,
        });
      } else if (msg.type === 'download') {
        const parsed = msg.parsed;
        const chosen = pickQuality(parsed, msg.quality);
        const downloadId = await chrome.downloads.download({
          url: chosen.url,
          filename: buildFilename(parsed),
          saveAs: false,
        });
        await saveHistory({
          awemeId: parsed.awemeId,
          author: parsed.author,
          desc: parsed.desc,
          durationMs: parsed.durationMs,
          quality: chosen.label,
          size: chosen.size,
          filename: buildFilename(parsed),
          url: chosen.url,
          downloadId,
          time: Date.now(),
        });
        sendResponse({ ok: true, downloadId, quality: chosen.label });
      } else if (msg.type === 'redownload') {
        const downloadId = await chrome.downloads.download({
          url: msg.item.url,
          filename: msg.item.filename,
          saveAs: false,
        });
        sendResponse({ ok: true, downloadId });
      } else if (msg.type === 'getHistory') {
        const { history = [] } = await chrome.storage.local.get('history');
        sendResponse({ ok: true, history });
      } else if (msg.type === 'clearHistory') {
        await chrome.storage.local.set({ history: [] });
        sendResponse({ ok: true });
      }
    } catch (e) {
      sendResponse({ ok: false, error: String((e && e.message) || e) });
    }
  })();
  return true; // 异步回复
});

async function saveHistory(item) {
  const { history = [] } = await chrome.storage.local.get('history');
  const next = [item, ...history.filter((h) => h.awemeId !== item.awemeId)].slice(0, 8);
  await chrome.storage.local.set({ history: next });
}
