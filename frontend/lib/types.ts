export interface User { id: string; name: string; username: string; role: "user" | "moderator" | "admin"; bio: string; interests: string[]; level: string; xp: number; streak: number; longestStreak: number; joinedAt: string }
export interface Reward { xp: number; badges: string[] }
export interface SpaceObject { slug: string; name: string; kind: string; summary: string; facts: string[]; texture?: string; color: string; parent?: string; radiusKm?: number; distanceAu?: number; orbitDays?: number; dayHours?: number; gravity?: number; moons?: string; tempC?: number; tilt?: number }
export interface Mission { slug: string; name: string; agency: string; destination: string; launchDate: string; status: "completed" | "ongoing" | "partial" | "check"; summary: string; objectives: string[]; spacecraft: string; timeline: { date: string; text: string }[]; image: string; source: { label: string; url: string } }
export interface Article { id: string; title: string; summary: string; url: string; image: string; site: string; publishedAt: string }
export interface Picture { title: string; date: string; explanation: string; image: string; mediaType: string; link: string; credit: string; isPictureOfTheDay: boolean }
export interface CourseCard { slug: string; title: string; category: string; level: string; summary: string; image: string; lessons: number; minutes: number; done: number; enrolled: boolean; completed: boolean }
export interface Author { id: string | null; name: string; username: string | null }
export interface Post { id: string; space: string; title: string; body: string; author: Author; createdAt: string; edited: boolean; likes: number; liked: boolean; comments: number; mine: boolean }

export const SPACES: Record<string, string> = { general: "General", questions: "Astronomy Q&A", "black-holes": "Black Hole Enthusiasts", "planetary-explorers": "Planetary Explorers", astrophotography: "Astrophotography Club", mars: "Mars Exploration", cosmology: "Cosmology Learners" };
export const INTERESTS: Record<string, string> = { planets: "Planets", stars: "Stars", galaxies: "Galaxies", "black-holes": "Black holes", cosmology: "Cosmology", missions: "Space missions", exoplanets: "Exoplanets", astrophotography: "Astrophotography" };
