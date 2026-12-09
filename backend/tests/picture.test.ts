import { expect, it } from "vitest";
import { readPicture } from "../src/services/spaceData.js";

const entry = {
  date: "2026-12-08", title: "Stars &amp; Dust", permalink: "https://science.nasa.gov/image-article/apod-2026-december-8/", media_type: "image",
  explanation: "<strong>Explanation:</strong> How do <a href=\"https://www.nasa.gov/\">stars</a> form? &lt;b&gt;Slowly&lt;/b&gt;.<br><br><strong>Tomorrow:</strong> planets", credit: "<a href=\"https://www.nasa.gov/\">NASA</a>, STScI<br>",
  hdurl: "https://assets.science.nasa.gov/dynamicimage/picture.jpg?w=45680&h=28406&fit=clip",
};

it("turns NASA's picture entry into plain text and a smaller image, and refuses a broken one", () => {
  expect(readPicture(entry)).toEqual({
    title: "Stars & Dust", date: "2026-12-08", explanation: "How do stars form? <b>Slowly</b>.", mediaType: "image", credit: "NASA, STScI", isPictureOfTheDay: true,
    image: "https://assets.science.nasa.gov/dynamicimage/picture.jpg?w=1600&fit=clip", link: entry.permalink,
  });
  expect(readPicture({ ...entry, hdurl: "https://example.com/picture.jpg" }).image).toBe("");
  expect(() => readPicture({ ...entry, permalink: "javascript:alert(1)" })).toThrow();
  expect(() => readPicture(undefined)).toThrow();
});
