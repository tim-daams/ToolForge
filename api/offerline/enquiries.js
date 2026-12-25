import { handlePaste as run, sendError } from '../../offerline/server.js';
export const config = { maxDuration: 30 };
export default async function handler(req, res) {
  try { return await run(req, res); }
  catch (error) { return sendError(res, error); }
}
