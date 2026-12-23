// Prints visitor and run log totals from the live database. Read only.
import { execFileSync } from "node:child_process";

const SINCE = "date('now', '-29 days')";
const REPORTS = {
  "Visitors by day (last 30 days)": `SELECT day, sum(CASE WHEN visitor <> 'again' THEN n ELSE 0 END) visitors, sum(CASE WHEN visitor = 'back' THEN n ELSE 0 END) came_back, sum(n) pages FROM visits WHERE kind = 'view' AND day >= ${SINCE} GROUP BY day ORDER BY day DESC`,
  "Pages": `SELECT path, sum(n) views FROM visits WHERE kind = 'view' AND day >= ${SINCE} GROUP BY path ORDER BY views DESC LIMIT 15`,
  "Where they came from": `SELECT source, sum(n) visits FROM visits WHERE kind = 'view' AND source <> 'internal' AND day >= ${SINCE} GROUP BY source ORDER BY visits DESC LIMIT 15`,
  "Countries and devices": `SELECT country, device, sum(n) visitors FROM visits WHERE kind = 'view' AND visitor <> 'again' AND day >= ${SINCE} GROUP BY country, device ORDER BY visitors DESC LIMIT 15`,
  "Run log: opened and finished": `SELECT kind, sum(n) times FROM visits WHERE kind <> 'view' AND day >= ${SINCE} GROUP BY kind`,
  "How the kit felt, by feels-like temperature (all time)": `SELECT CAST(floor(json_extract(weather_json, '$.feelsLikeF') / 10.0) * 10 AS INTEGER) AS from_f, sum(clothing_feel = 'too-cold') too_cold, sum(clothing_feel = 'just-right') just_right, sum(clothing_feel = 'too-warm') too_warm, sum(worn_top IS NOT NULL AND (worn_top <> json_extract(recommended_json, '$.clothingTop') OR worn_bottom <> json_extract(recommended_json, '$.clothingBottom'))) wore_something_else, count(*) runs FROM feedback WHERE clothing_feel IS NOT 'didnt-run' GROUP BY from_f ORDER BY from_f`,
};

// The config is named because wrangler otherwise picks the site's own wrangler.jsonc.
const out = execFileSync("npx", ["wrangler", "d1", "execute", "runcast-feedback", ...(process.argv.length > 2 ? process.argv.slice(2) : ["--remote"]), "--json", "--config", "workers/feedback-sync/wrangler.toml", "--command", Object.values(REPORTS).join(";")], { encoding: "utf8" });
const results = JSON.parse(out.slice(out.indexOf("[")));
Object.keys(REPORTS).forEach((title, i) => {
  console.log(`\n${title}`);
  if (results[i].results.length) console.table(results[i].results);
  else console.log("Nothing yet.");
});
