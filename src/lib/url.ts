// 地址校验：内容配置、页面渲染和浏览器脚本共用。纯函数，不依赖 astro:content。
// 合格时返回去掉首尾空格的原字符串（不返回 URL.href，避免多出斜杠）；不合格时返回 null。

// 地址中间不得有空白或控制字符：URL 解析器会悄悄删掉换行和制表符，"java\nscript:" 会变成 "javascript:"
const UNSAFE_CHARS = /[\s\u0000-\u001f\u007f]/;
// 必须以「协议://」开头，排除相对地址和 "//evil.example" 这类省略协议的地址
const ABSOLUTE = /^([a-z][a-z0-9+.-]*):\/\//i;

function check(value: unknown, protocols: readonly string[]): string | null {
  if (typeof value !== "string") return null;
  const s = value.trim();
  if (!s || UNSAFE_CHARS.test(s)) return null;
  const m = ABSOLUTE.exec(s);
  if (!m) return null;
  let url: URL;
  try {
    url = new URL(s);
  } catch {
    return null;
  }
  const protocol = `${m[1].toLowerCase()}:`;
  if (url.protocol !== protocol || !protocols.includes(protocol) || !url.hostname) return null;
  return s;
}

/** 外链：只接受 http: 和 https: 的绝对地址。 */
export const safeExternalUrl = (value: unknown) => check(value, ["http:", "https:"]);

/** 媒体（视频、海报）：只接受 https: 的绝对地址。 */
export const safeMediaUrl = (value: unknown) => check(value, ["https:"]);

/** 内容配置用：没填或空字符串算合格（后台清空字段时可能写入空字符串）。 */
export const isBlank = (value: unknown) => value == null || (typeof value === "string" && value.trim() === "");
