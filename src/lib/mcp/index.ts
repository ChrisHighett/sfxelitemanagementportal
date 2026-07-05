import { auth, defineMcp } from "@lovable.dev/mcp-js";
import listAthletesTool from "./tools/list-athletes";
import getAthleteTool from "./tools/get-athlete";
import listOpenTasksTool from "./tools/list-my-tasks";

const projectRef =
  import.meta.env.VITE_SUPABASE_PROJECT_ID ?? "project-ref-unset";

export default defineMcp({
  name: "eleva-talent-mcp",
  title: "Eleva Talent",
  version: "0.1.0",
  instructions:
    "Tools for the Eleva Talent athlete management portal. Use `list_athletes` to find athletes, `get_athlete` for a full profile with recent reviews and open tasks, and `list_open_tasks` for the signed-in user's task queue. All access is scoped by the signed-in user's permissions.",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
  }),
  tools: [listAthletesTool, getAthleteTool, listOpenTasksTool],
});
