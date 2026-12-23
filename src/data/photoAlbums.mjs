// This shared Cloudinary album belongs to a different photographer.
const excludedAlbum = "/see-it-first/2547d6f5-661e-49e6-8b18-ef03c8acde1e/";

/** @param {string} url */
export function isExcludedPhoto(url) {
  return url.includes(excludedAlbum);
}
