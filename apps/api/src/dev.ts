import { serve } from "@hono/node-server";
import app from "./index";

const port = Number(process.env.PORT || 4001);
console.log(`@app/api (md2pdf) listening on http://localhost:${port}`);
serve({ fetch: app.fetch, port });
