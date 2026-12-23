import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";
import { isBlank, safeExternalUrl, safeMediaUrl } from "./lib/url";

// 地址字段：没填或空字符串算没填；填了就必须是合格的绝对地址，否则构建失败并指出字段
const externalRule = (field: string) => ({
  message: `${field}：应当填以 http:// 或 https:// 开头的完整地址，例如 https://example.com；不需要时留空`,
});
const isExternal = (v: unknown) => isBlank(v) || safeExternalUrl(v) !== null;
const externalUrl = (field: string) => z.string().nullish().refine(isExternal, externalRule(field));
const mediaUrl = (field: string) =>
  z.string().nullish().refine((v) => isBlank(v) || safeMediaUrl(v) !== null, {
    message: `${field}：应当填以 https:// 开头的完整地址，例如 https://media.gyanano.com/…；不需要时留空`,
  });

const blog = defineCollection({
  loader: glob({ base: "./src/content/blog", pattern: "**/*.{md,mdx}" }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    description: z.string(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
    // 不主动列出：页面照常生成、直链可访问，但不进首页、文章列表、侧栏、标签栏和搜索
    unlisted: z.boolean().default(false),
    // 系列合集：同名 series 的文章在列表里折叠成一张系列卡；order 决定系列内顺序
    series: z.string().optional(),
    order: z.number().optional(),
  }),
});

// 作品集与 GitHub 项目是两件事：前者是自己挑选、配图展示的作品，后者是代码仓库。
// 两者都由 /gyanano_cms 后台写入。可选字段容忍后台写出的空值。
const works = defineCollection({
  loader: glob({ base: "./src/content/works", pattern: "**/*.yml" }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    tags: z.array(z.string()).nullish(),
    cover: z.string().nullish(),
    images: z.array(z.string()).nullish(),
    link: externalUrl("link（作品链接）"),
    repo: externalUrl("repo（代码仓库）"),
    // 更多外链，显示在官网和代码之后
    links: z.array(z.object({ label: z.string(), url: z.string().refine(isExternal, externalRule("links[].url（更多链接的地址）")) })).nullish(),
    // 宣传片：外部媒体地址（R2），只在 /work 的灯箱里播放，首页不放视频
    video: mediaUrl("video（宣传片地址）"),
    video_poster: mediaUrl("video_poster（宣传片海报）"),
    home: z.boolean().default(true),
    order: z.number().default(99),
  }),
});

const projects = defineCollection({
  loader: glob({ base: "./src/content/projects", pattern: "**/*.yml" }),
  schema: z.object({
    title: z.string(),
    desc: z.string(),
    stack: z.array(z.string()).nullish(),
    repo: z.string(),
    image: z.string().nullish(),
    order: z.number().default(99),
  }),
});

export const collections = { blog, works, projects };
