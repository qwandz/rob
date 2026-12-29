import { handle } from "./provider.mjs";
export async function POST(req) {
  return handle(req);
}
