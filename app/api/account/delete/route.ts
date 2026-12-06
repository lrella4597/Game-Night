import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { adminClient } from "@/lib/supabase/admin";

// Delete the signed-in account and everything tied to it. Required by the
// App Store (guideline 5.1.1(v)): any app that lets people make an account
// has to let them delete it from inside the app.
//
// Games this person hosted are deleted with them. In games they only played,
// their player stays (so the other players' game still adds up) but is no
// longer linked to any account.
export async function POST() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Sign in first" }, { status: 401 });

    const admin = adminClient();
    if (!admin) {
      console.error("Account delete: SUPABASE_SERVICE_ROLE_KEY is not set");
      return NextResponse.json({ error: "Account deletion isn't available right now. Try again later." }, { status: 500 });
    }

    // Tables that point at the account without deleting along with it. Each
    // is best effort: a table this database doesn't have is skipped.
    const steps: [string, () => PromiseLike<unknown>][] = [
      ["traitors_day_sessions", () => admin.from("traitors_day_sessions").delete().eq("host_id", user.id)],
      ["traitors_day_players", () => admin.from("traitors_day_players").update({ user_id: null }).eq("user_id", user.id)],
      ["profiles", () => admin.from("profiles").delete().eq("id", user.id)],
    ];
    for (const [name, run] of steps) {
      try {
        await run();
      } catch (err) {
        console.error(`Account delete: ${name} cleanup failed`, err);
      }
    }

    const { error } = await admin.auth.admin.deleteUser(user.id);
    if (error) {
      console.error("Account delete failed:", error);
      return NextResponse.json({ error: "Couldn't delete the account. Try again, or contact support." }, { status: 500 });
    }

    await supabase.auth.signOut().catch(() => {});
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Account delete error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
