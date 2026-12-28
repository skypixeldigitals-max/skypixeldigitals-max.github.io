import { createClient } from "@supabase/supabase-js";

/**
 * Both values are meant to be public: they only identify the project. What a
 * visitor can read or change is decided by the rules in supabase/schema.sql.
 */
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://ukqgafyqxbcvynwdghqq.supabase.co";
const key = process.env.NEXT_PUBLIC_SUPABASE_KEY ?? "sb_publishable_JHQAxURZ9v1kyZ4sj42ASA_SsxIAqGI";

export const supabase = createClient(url, key, {
  // Lets a reset link open on a different device from the one that asked for it.
  auth: { flowType: "implicit" },
});

/** Where each kind of login lands. */
export const HOME = { owner: "/dashboard/", team: "/dashboard/team/" } as const;

export async function myRole(): Promise<"owner" | "team" | null> {
  const { data, error } = await supabase.rpc("my_role");
  if (error) throw error;
  return data;
}
