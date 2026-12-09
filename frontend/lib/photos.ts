/** The NASA photo beside each section's title, and the part of it to keep in view. All of them are listed on the credits page. */
const PHOTOS: [path: string, file: string, position: string][] = [
  ["/academy", "andromeda", "50% 50%"], ["/live", "iss", "50% 40%"], ["/missions", "apollo", "50% 12%"], ["/community", "earth", "50% 50%"], ["/lab", "black-hole", "60% 60%"],
  ["/sky", "moon", "50% 50%"], ["/discover", "nebula", "50% 50%"], ["/leaderboard", "sun", "50% 40%"], ["/cosmo", "cluster", "50% 60%"], ["/search", "deep-field", "50% 50%"],
];
export function photoFor(path: string) {
  const [, file, position] = PHOTOS.find(([p]) => path === p || path.startsWith(`${p}/`)) ?? ["", "saturn", "50% 50%"];
  return { src: `/images/nasa/${file}.jpg`, position };
}
