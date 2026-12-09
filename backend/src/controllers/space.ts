import type { Request, Response } from "express";
import { Post } from "../models/community.js";
import { Course } from "../models/learning.js";
import { CelestialObject, Mission } from "../models/space.js";
import { User } from "../models/user.js";
import * as space from "../services/spaceData.js";
import { moonMonth, observerAt, tonight, upcomingEvents } from "../services/sky.js";
import { notFound, ok } from "../utils/http.js";
import * as v from "../validators/index.js";

const send = (res: Response, r: space.Live<unknown>) => ok(res, r.data, { fetchedAt: r.fetchedAt, stale: r.stale, source: r.source });
export const apod = async (_: Request, res: Response) => send(res, await space.pictureOfTheDay());
export const neo = async (_: Request, res: Response) => send(res, await space.nearEarthObjects());
export const iss = async (_: Request, res: Response) => send(res, await space.issPosition());
export const weather = async (_: Request, res: Response) => send(res, await space.spaceWeather());
export const exoplanets = async (_: Request, res: Response) => send(res, await space.exoplanetCount());
export const launches = async (_: Request, res: Response) => send(res, await space.launches());
export async function news(req: Request, res: Response) {
  const { page, q } = v.newsQuery.parse(req.query);
  send(res, await space.news(page, q || undefined));
}
export function sky(req: Request, res: Response) {
  const q = v.skyQuery.parse(req.query);
  const now = new Date();
  const observer = q.lat != null && q.lon != null ? observerAt(q.lat, q.lon) : undefined;
  const year = q.year ?? now.getUTCFullYear(), month = q.month ?? now.getUTCMonth() + 1;
  ok(res, { year, month, moon: moonMonth(year, month), events: upcomingEvents(now, observer), tonight: observer ? tonight(observer, now) : null },
    { source: "Calculated with Astronomy Engine", predicted: true });
}

export const objects = async (_: Request, res: Response) => ok(res, await CelestialObject.find().sort({ order: 1 }).select("-_id -__v").lean());
export const missions = async (_: Request, res: Response) => ok(res, await Mission.find().sort({ launchDate: -1 }).select("-_id -__v").lean());
export async function mission(req: Request, res: Response) {
  const m = await Mission.findOne({ slug: v.slugParam.parse(req.params).slug }).select("-_id -__v").lean();
  if (!m) throw notFound("That mission was");
  ok(res, m);
}

export async function search(req: Request, res: Response) {
  const { q } = v.searchQuery.parse(req.query);
  const like = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  const [objs, miss, courses, posts, people, articles] = await Promise.all([
    CelestialObject.find({ $or: [{ name: like }, { summary: like }] }).limit(8).lean(),
    Mission.find({ $or: [{ name: like }, { summary: like }, { agency: like }, { destination: like }] }).limit(8).lean(),
    Course.find({ $or: [{ title: like }, { summary: like }] }).limit(8).lean(),
    Post.find({ hidden: false, $or: [{ title: like }, { body: like }] }).sort({ createdAt: -1 }).limit(8).lean(),
    User.find({ suspended: false, $or: [{ name: like }, { username: like }] }).limit(8).lean(),
    space.news(1, q).then((r) => r.data.articles.slice(0, 6)).catch(() => null),
  ]);
  ok(res, {
    objects: objs.map((o) => ({ title: o.name, text: o.summary, url: `/explore?object=${o.slug}` })),
    missions: miss.map((m) => ({ title: m.name, text: m.summary, url: `/missions/${m.slug}` })),
    courses: courses.map((c) => ({ title: c.title, text: c.summary, url: `/academy/${c.slug}` })),
    posts: posts.map((p) => ({ title: p.title, text: p.body.slice(0, 140), url: `/community/${p._id}` })),
    people: people.map((u) => ({ title: u.name, text: `@${u.username}`, url: `/u/${u.username}` })),
    articles: articles?.map((a: { title: string; site: string; url: string }) => ({ title: a.title, text: a.site, url: a.url })) ?? [],
  }, { articlesAvailable: articles !== null });
}
