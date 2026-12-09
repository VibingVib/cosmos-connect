import type { Metadata } from "next";
import { PageTitle } from "@/components/ui";
export const metadata: Metadata = { title: "Credits and sources" };

const IMAGES: [string, string, string][] = [
  ["Cosmic Cliffs, Carina Nebula", "carina_nebula", "NASA, ESA, CSA, STScI"], ["Centre of the Milky Way", "PIA03654", "NASA/JPL-Caltech"], ["Jupiter by Hubble", "GSFC_20171208_Archive_e000537", "NASA/GSFC"],
  ["Andromeda", "PIA15416", "NASA/JPL-Caltech"], ["Black hole (artist's concept)", "PIA16695", "NASA/JPL-Caltech"], ["Hubble Deep Field", "PIA12110", "NASA/JPL/STScI Hubble Deep Field Team"],
  ["The Sun", "PIA26681", "NASA/GSFC/Solar Dynamics Observatory"], ["International Space Station", "s132e012208", "NASA/JSC"], ["TRAPPIST-1 planets (illustration)", "PIA21422", "NASA/JPL-Caltech"],
  ["Galaxy cluster Abell 2744", "PIA17569", "NASA/ESA/STScI"], ["Buzz Aldrin on the Moon", "as11-40-5903", "NASA/JSC"], ["Voyager (artist's concept)", "PIA17049", "NASA/JPL-Caltech"], ["Hubble in orbit", "s82e5937", "NASA/JSC"],
  ["Saturn", "PIA11141", "NASA/JPL/Space Science Institute"], ["Full Moon", "GSFC_20171208_Archive_e000868", "NASA/GSFC"], ["Mars", "PIA00407", "NASA/JPL/USGS"], ["Perseverance and Ingenuity", "PIA24542", "NASA/JPL-Caltech/MSSS"],
  ["Blue Marble", "GSFC_20171208_Archive_e001386", "NASA/GSFC"], ["Uranus", "PIA18182", "NASA/JPL-Caltech"],
];
const DATA: [string, string, string][] = [
  ["Picture of the Day", "NASA Astronomy Picture of the Day", "https://science.nasa.gov/apod/"], ["Asteroids", "NASA Open APIs", "https://api.nasa.gov"], ["Exoplanet count", "NASA Exoplanet Archive", "https://exoplanetarchive.ipac.caltech.edu"], ["Space weather", "NOAA Space Weather Prediction Center", "https://www.swpc.noaa.gov"],
  ["Space station orbit", "CelesTrak", "https://celestrak.org"], ["Space station position (backup)", "Where the ISS at?", "https://wheretheiss.at"], ["Launches", "Launch Library 2 by The Space Devs", "https://thespacedevs.com"], ["News", "Spaceflight News API", "https://spaceflightnewsapi.net"],
  ["Moon, eclipses and planets", "Astronomy Engine", "https://github.com/cosinekitty/astronomy"], ["World map", "Natural Earth", "https://www.naturalearthdata.com"], ["Planet surfaces in 3D", "NASA 3D Resources", "https://github.com/nasa/NASA-3D-Resources"], ["Moon's surface in 3D", "NASA CGI Moon Kit", "https://svs.gsfc.nasa.gov/4720"], ["Earth's surface in 3D", "NASA Blue Marble", "https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/"],
];
export default function Credits() {
  return (
    <div className="wrap"><PageTitle title="Credits and sources" text="Where our images, data and planet maps come from." />
      <h2 className="text-2xl sm:text-3xl">Data</h2><ul className="mb-12 mt-4 divide-y divide-line border-y border-line">{DATA.map(([what, who, url]) => <li key={what} className="flex flex-wrap justify-between gap-x-6 py-3.5 font-bold"><span>{what}</span><a className="link" href={url} target="_blank" rel="noreferrer">{who}</a></li>)}</ul>
      <h2 className="text-2xl sm:text-3xl">Images</h2><ul className="mt-4 divide-y divide-line border-y border-line">{IMAGES.map(([what, id, who]) => <li key={id} className="flex flex-wrap justify-between gap-x-6 py-3.5 font-bold"><a className="link" href={`https://images.nasa.gov/details/${id}`} target="_blank" rel="noreferrer">{what}</a><span className="text-muted">{who}</span></li>)}</ul>
      <p className="mt-6 text-muted">The turning planets on the home page are NASA maps wrapped around a ball, with slightly stronger colours. Saturn&apos;s rings and the Milky Way behind them are drawn by this site, so that sky isn&apos;t a photo or a star map. Photos beside page titles are shown in black and white.</p><p className="mt-2 text-muted">Using NASA images doesn&apos;t mean NASA endorses this project.</p>
    </div>
  );
}
