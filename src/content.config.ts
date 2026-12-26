import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";
import { isBlank, safeExternalUrl, safeMediaUrl } from "./lib/url";

// 主链接的类型。新增类型时，同时改 lib/portfolio.ts 的 LINK_LABELS 和后台 config.yml 的选项
const LINK_TYPES = ["官网", "介绍页"] as const;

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
// 作品可以开源，也可以不开源：repo 和 link 至少填一个。填写示例见 README「新增一件作品」。
// strictObject：字段名写错时构建失败，不会悄悄忽略。
const works = defineCollection({
  loader: glob({ base: "./src/content/works", pattern: "**/*.yml" }),
  schema: z.strictObject({
    title: z.string(),
    summary: z.string(),
    tags: z.array(z.string()).nullish(),
    cover: z.string().nullish(),
    images: z.array(z.string()).nullish(),
    // 产品官网或介绍页。没有 repo 的作品必填
    link: externalUrl("link（官网或介绍页）"),
    // link 指向什么，决定链接文字：官网 →「访问官网」，介绍页 →「查看介绍」。不填按官网处理
    link_type: z.enum([...LINK_TYPES, ""], { error: `link_type（链接类型）：只能填 ${LINK_TYPES.join(" 或 ")}；不填按官网处理` }).nullish(),
    // GitHub 等公开代码仓库。非开源作品不填，页面就不显示「查看代码」
    repo: externalUrl("repo（代码仓库）"),
    // 更多外链，显示在主链接和代码之后
    links: z.array(z.object({ label: z.string(), url: z.string().refine(isExternal, externalRule("links[].url（更多链接的地址）")) })).nullish(),
    // 宣传片：R2 上的 16:9 MP4，只在 /work 的灯箱里播放，首页不放视频。不填就没有宣传片入口
    video: mediaUrl("video（宣传片地址）").refine((v) => isBlank(v) || !safeMediaUrl(v) || new URL(v!.trim()).pathname.toLowerCase().endsWith(".mp4"), {
      message: "video（宣传片地址）：应当直接指向 .mp4 文件，不能填播放页的地址",
    }),
    video_poster: mediaUrl("video_poster（宣传片海报）"),
    home: z.boolean().default(true),
    order: z.number().default(99),
  }).superRefine((w, ctx) => {
    if (isBlank(w.link) && isBlank(w.repo))
      ctx.addIssue({ code: "custom", path: ["link"], message: "link（官网或介绍页）和 repo（代码仓库）至少填一个；非开源作品应当填 link" });
    if (isBlank(w.video) && !isBlank(w.video_poster))
      ctx.addIssue({ code: "custom", path: ["video_poster"], message: "video_poster（宣传片海报）：没有填 video（宣传片地址）时，海报不会显示；应当补上 video 或删掉 video_poster" });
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
