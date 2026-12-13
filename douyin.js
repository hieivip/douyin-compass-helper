// 纯函数：链接提取、接口解析、画质选择、文件名清洗。
// 不依赖 chrome.*，可在 Node 里直接跑测试（见 README 末尾）。
// background.js 通过 importScripts 引入；popup 不直接用它。

const MOBILE_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';

const FEED_URL = (id) =>
  'https://aweme.snssdk.com/aweme/v1/feed/?aweme_id=' + encodeURIComponent(id);

/**
 * 从任意一段文字里提取作品 ID。
 * 支持：完整链接 douyin.com/video/7710...、iesdouyin 分享页、纯数字 ID、
 * 以及 v.douyin.com 短链（需要先请求跳转，见 background.resolveAwemeId）。
 * 返回 id 字符串，或 null。
 */
function extractAwemeId(text) {
  if (!text) return null;
  const s = String(text).trim();
  // 纯数字（18~19 位作品 ID）
  if (/^\d{18,19}$/.test(s)) return s;
  // douyin.com/video/<id> 或 iesdouyin.com/share/video/<id>
  let m = s.match(/\/video\/(\d{18,19})/);
  if (m) return m[1];
  // 兜底：文本里出现的第一个 18~19 位数字
  m = s.match(/(\d{18,19})/);
  if (m) return m[1];
  return null;
}

/** 是否为 v.douyin.com 短链（需要先请求跳转拿最终地址）。 */
function isShortLink(text) {
  return /v\.douyin\.com\/[A-Za-z0-9]+/.test(String(text || ''));
}

/**
 * 解析 feed 接口返回的 JSON，返回统一结构；解析失败时抛错，附带 status_code。
 * 注意：只取 play_addr（无水印原片），绝不取 download_addr（带水印）。
 */
function parseFeedResponse(json) {
  if (!json || typeof json !== 'object') {
    throw new Error('接口返回不是 JSON 对象');
  }
  if (json.status_code !== 0) {
    throw new Error(
      '接口拒绝（status_code=' +
        json.status_code +
        '）' +
        (json.status_msg ? '：' + json.status_msg : '')
    );
  }
  const list = json.aweme_list || [];
  if (!list.length) throw new Error('接口返回为空，没有找到该作品');
  const aw = list[0];
  const video = aw.video || {};
  const play = video.play_addr || {};
  const playUrls = play.url_list || [];
  if (!playUrls.length) throw new Error('接口没有返回播放地址');

  const gears = (video.bit_rate || [])
    .map((b) => {
      const pa = b.play_addr || {};
      const urls = pa.url_list || [];
      if (!urls.length) return null;
      return {
        label: (pa.height || b.bit_rate) + 'p',
        height: pa.height || 0,
        width: pa.width || 0,
        size: pa.data_size || 0,
        bitRate: b.bit_rate || 0,
        url: urls[0],
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.height - a.height);

  return {
    awemeId: String(aw.aweme_id || ''),
    author: (aw.author && aw.author.nickname) || '未知作者',
    desc: aw.desc || '',
    durationMs: video.duration || 0,
    cover: ((video.cover || {}).url_list || [])[0] || '',
    // 原画 = 顶层 play_addr，码率最高
    best: {
      label: '原画' + (play.height ? '（' + play.height + 'p）' : ''),
      height: play.height || 0,
      width: play.width || 0,
      size: play.data_size || 0,
      url: playUrls[0],
    },
    gears,
  };
}

/** 按用户选择的画质挑一条下载地址：'best' 或某个 height 值。 */
function pickQuality(parsed, choice) {
  if (!choice || choice === 'best') return parsed.best;
  const h = Number(choice);
  const gear = (parsed.gears || []).find((g) => g.height === h);
  return gear || parsed.best;
}

/** 清洗文件名：去掉 Windows/Chrome 不允许的字符，截断过长标题。 */
function sanitizeFilename(name) {
  return String(name || '')
    .replace(/[\\/:*?"<>|]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60);
}

/** 拼下载文件名：作者_标题前30字_作品ID.mp4，存在“罗盘视频”子文件夹。 */
function buildFilename(parsed) {
  const title = sanitizeFilename(parsed.desc) || '抖音视频';
  const author = sanitizeFilename(parsed.author);
  return (
    '罗盘视频/' + author + '_' + title.slice(0, 30) + '_' + parsed.awemeId + '.mp4'
  );
}

function formatDuration(ms) {
  const s = Math.round((ms || 0) / 1000);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return m > 0 ? m + '分' + String(r).padStart(2, '0') + '秒' : s + '秒';
}

function formatSize(bytes) {
  if (!bytes) return '未知大小';
  const mb = bytes / 1024 / 1024;
  return mb >= 1 ? mb.toFixed(1) + ' MB' : Math.round(bytes / 1024) + ' KB';
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    MOBILE_UA,
    FEED_URL,
    extractAwemeId,
    isShortLink,
    parseFeedResponse,
    pickQuality,
    sanitizeFilename,
    buildFilename,
    formatDuration,
    formatSize,
  };
}
