import { createServerFn } from "@tanstack/react-start";
import { requireLocalAdmin } from "@/lib/admin-auth.functions";

export type AdminTeamMember = {
  id: string;
  name: string;
  position: string;
  bio: string;
  photo_url: string;
  sort_order: number;
  visible: boolean;
  updated_at: string;
};

async function withTeam<T>(run: (db: Awaited<typeof import("@/integrations/supabase/client.server")>["supabaseAdmin"]) => Promise<T>) {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    return await run(supabaseAdmin);
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("SUPABASE_SERVICE_ROLE_KEY")) {
      throw new Error("Publishing is not set up on the server yet. Add SUPABASE_SERVICE_ROLE_KEY to the server environment.");
    }
    throw error;
  }
}

function cleanText(value: unknown, label: string, max: number, required = false) {
  const text = typeof value === "string" ? value.trim() : "";
  if (required && !text) throw new Error(`Add a ${label.toLowerCase()}.`);
  if (text.length > max) throw new Error(`${label} is too long.`);
  return text;
}

const listAdminTeamMembers = createServerFn({ method: "GET" })
  .middleware([requireLocalAdmin])
  .handler(async (): Promise<AdminTeamMember[]> => {
    return withTeam(async (db) => {
      const { data, error } = await db
        .from("team_members")
        .select("id, name, position, bio, photo_url, sort_order, visible, updated_at")
        .order("sort_order", { ascending: true })
        .order("updated_at", { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []).map((row) => ({
        ...row,
        bio: row.bio ?? "",
        photo_url: row.photo_url ?? "",
      }));
    });
  });

const saveTeamMember = createServerFn({ method: "POST" })
  .middleware([requireLocalAdmin])
  .validator((input: {
    id?: string;
    name: string;
    position: string;
    bio: string;
    photoUrl: string;
    sortOrder?: number;
    visible: boolean;
  }) => {
    const name = cleanText(input?.name, "Name", 120, true);
    const position = cleanText(input?.position, "Role", 120, true);
    const bio = cleanText(input?.bio, "Bio", 800);
    const photoUrl = cleanText(input?.photoUrl, "Photo", 500);
    if (photoUrl && !/^https?:\/\//i.test(photoUrl)) throw new Error("Photo must be a web address.");
    const sortOrder = typeof input?.sortOrder === "number" && Number.isFinite(input.sortOrder)
      ? Math.max(0, Math.round(input.sortOrder))
      : 0;
    return {
      id: typeof input?.id === "string" && input.id ? input.id : undefined,
      name,
      position,
      bio,
      photoUrl,
      sortOrder,
      visible: Boolean(input?.visible),
    };
  })
  .handler(async ({ data }) => {
    return withTeam(async (db) => {
      const now = new Date().toISOString();
      const row = {
        name: data.name,
        position: data.position,
        bio: data.bio || null,
        photo_url: data.photoUrl || null,
        sort_order: data.sortOrder,
        visible: data.visible,
        updated_at: now,
      };
      const query = data.id
        ? db.from("team_members").update(row).eq("id", data.id).select("id").single()
        : db.from("team_members").insert(row).select("id").single();
      const { data: saved, error } = await query;
      if (error) throw new Error(error.message);
      return { id: saved.id };
    });
  });

const deleteTeamMember = createServerFn({ method: "POST" })
  .middleware([requireLocalAdmin])
  .validator((input: { id: string }) => {
    const id = cleanText(input?.id, "Profile", 80, true);
    return { id };
  })
  .handler(async ({ data }) => {
    await withTeam(async (db) => {
      const { error } = await db.from("team_members").delete().eq("id", data.id);
      if (error) throw new Error(error.message);
    });
    return { ok: true };
  });

export { listAdminTeamMembers, saveTeamMember, deleteTeamMember };
