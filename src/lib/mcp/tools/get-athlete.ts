import { createClient } from "@supabase/supabase-js";
import { defineTool, type ToolContext } from "@lovable.dev/mcp-js";
import { z } from "zod";

function supabaseForUser(ctx: ToolContext) {
  return createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_PUBLISHABLE_KEY!,
    {
      global: { headers: { Authorization: `Bearer ${ctx.getToken()}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    },
  );
}

export default defineTool({
  name: "get_athlete",
  title: "Get athlete profile",
  description:
    "Fetch a single athlete's profile with recent monthly reviews and open tasks. Access is enforced by RLS.",
  inputSchema: {
    athlete_id: z.string().uuid().describe("The athlete's UUID."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ athlete_id }, ctx) => {
    if (!ctx.isAuthenticated()) {
      return {
        content: [{ type: "text", text: "Not authenticated" }],
        isError: true,
      };
    }
    const supabase = supabaseForUser(ctx);
    const [athleteRes, reviewsRes, tasksRes] = await Promise.all([
      supabase
        .from("athletes")
        .select(
          "id, name, sport, position, current_club, assigned_agent_name, date_of_birth",
        )
        .eq("id", athlete_id)
        .maybeSingle(),
      supabase
        .from("monthly_reviews")
        .select("review_month, wellbeing_score, summary")
        .eq("athlete_id", athlete_id)
        .order("review_month", { ascending: false })
        .limit(3),
      supabase
        .from("athlete_tasks")
        .select("id, title, status, due_date, priority")
        .eq("athlete_id", athlete_id)
        .neq("status", "done")
        .order("due_date", { ascending: true })
        .limit(20),
    ]);
    if (athleteRes.error) {
      return {
        content: [{ type: "text", text: athleteRes.error.message }],
        isError: true,
      };
    }
    if (!athleteRes.data) {
      return {
        content: [{ type: "text", text: "Athlete not found or not accessible" }],
        isError: true,
      };
    }
    const payload = {
      athlete: athleteRes.data,
      recent_reviews: reviewsRes.data ?? [],
      open_tasks: tasksRes.data ?? [],
    };
    return {
      content: [{ type: "text", text: JSON.stringify(payload) }],
      structuredContent: payload,
    };
  },
});
