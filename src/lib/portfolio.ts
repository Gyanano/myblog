import { getCollection } from "astro:content";
import { safeExternalUrl } from "./url";

const byOrder = <T extends { data: { order: number; title: string } }>(a: T, b: T) =>
  a.data.order - b.data.order || a.data.title.localeCompare(b.data.title);

export const getWorks = async () => (await getCollection("works")).sort(byOrder);
export const getProjects = async () => (await getCollection("projects")).sort(byOrder);

/** 主链接的类型，决定链接文字。没填时按官网处理 */
export const LINK_LABELS = { 官网: "访问官网", 介绍页: "查看介绍" } as const;

type WorkLinkSource = {
  link?: string | null;
  link_type?: keyof typeof LINK_LABELS | "" | null;
  repo?: string | null;
  links?: { label: string; url: string }[] | null;
};

// 作品的外链：官网或介绍页在前，代码其次，再接后台填的更多链接。同一地址只出现一次
export const workLinks = (w: WorkLinkSource) => {
  const out: { label: string; url: string }[] = [];
  const add = (label: string, raw?: string | null) => {
    // 只放 http(s) 绝对地址；空值和不合格的地址都跳过
    const url = safeExternalUrl(raw);
    if (url && !out.some((l) => l.url === url)) out.push({ label, url });
  };
  add(LINK_LABELS[w.link_type || "官网"], w.link);
  add("查看代码", w.repo);
  for (const l of w.links ?? []) add(l.label, l.url);
  return out;
};
