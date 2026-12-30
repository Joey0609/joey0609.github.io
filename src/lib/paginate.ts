import { PAGE_SIZE } from "../constants/constants";
import type { PostSummary } from "./content-types";

export function paginate(entries: PostSummary[], param = "1") {
  const page = Number(param);
  const totalPages = Math.max(1, Math.ceil(entries.length / PAGE_SIZE));
  if (!/^\d+$/.test(param) || !Number.isInteger(page) || page < 1 || page > totalPages) throw new Response("Not found", { status: 404 });
  return { items: entries.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), page, totalPages };
}
