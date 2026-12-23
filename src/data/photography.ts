import type { PhotographyItem } from "./types";
import { isExcludedPhoto } from "./photoAlbums.mjs";
import items from "./photography.json";

// 列表和首帧使用 preview，沉浸浏览使用 standard 的网页展示版本。
export const photographyItems: PhotographyItem[] = items.filter(
  ({ preview, standard }) => !isExcludedPhoto(preview) && !isExcludedPhoto(standard)
);
