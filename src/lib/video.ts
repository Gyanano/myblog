import { safeExternalUrl, safeMediaUrl } from "./url";

type VideoSource = {
  /** 作品名，用作灯箱标题 */
  title: string;
  /** 宣传片地址，https 的 .mp4 */
  video?: string | null;
  /** 海报地址，https，16:9 */
  poster?: string | null;
  /** 视频加载失败时给出的链接 */
  fallback?: { label: string; url: string };
  /** 关闭后焦点回到哪个元素（填元素 id）。不填时回到触发器本身 */
  returnFocus?: string;
};

/**
 * 宣传片触发器的属性：展开到按钮上，点击后由 VideoLightbox.astro 打开灯箱。
 * 没有宣传片、或地址不合格时返回 null，调用方按没有宣传片渲染。
 */
export const videoTrigger = ({ title, video, poster, fallback, returnFocus }: VideoSource) => {
  const src = safeMediaUrl(video);
  if (!src) return null;
  return {
    "data-video": src,
    "data-poster": safeMediaUrl(poster) ?? undefined,
    "data-title": title,
    "data-fallback": safeExternalUrl(fallback?.url) ?? undefined,
    "data-fallback-label": fallback?.label,
    "data-return-focus": returnFocus,
  };
};
