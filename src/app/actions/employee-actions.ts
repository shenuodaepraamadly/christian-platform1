"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { UserRole } from "@/lib/auth/roles";
import { requireSystemAdmin } from "@/lib/supabase/auth-role";
import {
  mutationError,
  mutationSuccess,
  noRowsAffected,
  type MutationResult,
} from "@/lib/supabase/mutation-result";
import { createClient } from "@/utils/supabase/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

// =============================================================================
// Zero-Trust Security: Every action independently authenticates and authorizes
// =============================================================================

async function assertSystemAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Unauthorized: No authenticated user");
  }

  const check = await requireSystemAdmin(supabase, user.id);
  if (!check.ok) {
    throw new Error("Unauthorized: System admin role required");
  }

  return { supabase, userId: user.id };
}

// =============================================================================
// Zod Schemas for Input Validation
// =============================================================================

const searchUserSchema = z.object({
  uuid: z.string().uuid("Invalid UUID format"),
});

const updateRoleSchema = z.object({
  uuid: z.string().uuid("Invalid UUID format"),
  newRole: z.enum(["user", "admin", "system-admin"], {
    message: "Invalid role. Must be user, admin, or system-admin",
  }),
  permissions: z.record(z.string(), z.boolean()).optional().default({}),
});

const getAchievementsSchema = z.object({
  uuid: z.string().uuid("Invalid UUID format"),
});

// =============================================================================
// Types
// =============================================================================

export type UserWithPermissions = {
  id: string;
  full_name: string | null;
  email: string | null;
  role: UserRole;
  permissions: Record<string, boolean>;
};

export type Employee = {
  id: string;
  full_name: string | null;
  email: string | null;
  role: UserRole;
};

export type Achievement = {
  type: "video" | "book" | "father";
  id: string;
  title: string;
  created_at: string;
  link?: string;
};

export type EmployeeAchievements = {
  userId: string;
  userName: string | null;
  totalVideos: number;
  totalBooks: number;
  totalFathers: number;
  achievements: Achievement[];
};

// =============================================================================
// Server Actions
// =============================================================================

/**
 * Search for a user by UUID
 * Accessible only by system-admin
 */
export async function searchUserById(
  input: z.infer<typeof searchUserSchema>
): Promise<{ success: true; data: UserWithPermissions } | { success: false; error: string }> {
  try {
    // Zero-Trust: Authenticate and authorize
    await assertSystemAdmin();

    // Validate input
    const validated = searchUserSchema.parse(input);

    // Use admin client to bypass RLS for users table
    const supabaseAdmin = createSupabaseClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    const { data, error } = await supabaseAdmin
      .from("users")
      .select("id, full_name, email, role, permissions")
      .eq("id", validated.uuid)
      .maybeSingle();

    if (error) {
      return { success: false, error: error.message };
    }

    if (!data) {
      return { success: false, error: "User not found" };
    }

    return {
      success: true,
      data: {
        id: data.id,
        full_name: data.full_name,
        email: data.email,
        role: data.role as UserRole,
        permissions: (data.permissions as Record<string, boolean>) || {},
      },
    };
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized: No authenticated user") {
      return { success: false, error: "Unauthorized: No authenticated user" };
    }
    if (error instanceof Error && error.message === "Unauthorized: System admin role required") {
      return { success: false, error: "Unauthorized: System admin role required" };
    }
    if (error instanceof z.ZodError) {
      return { success: false, error: error.issues[0].message };
    }
    return { success: false, error: "An unexpected error occurred" };
  }
}

/**
 * Update user role and permissions
 * Accessible only by system-admin
 */
export async function updateUserRoleAndPermissions(
  input: z.infer<typeof updateRoleSchema>
): Promise<MutationResult> {
  const action = "updateUserRoleAndPermissions";

  try {
    // Zero-Trust: Authenticate and authorize
    await assertSystemAdmin();

    // Validate input
    const validated = updateRoleSchema.parse(input);

    // Use admin client to bypass RLS for users table
    const supabaseAdmin = createSupabaseClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    const { data, error } = await supabaseAdmin
      .from("users")
      .update({
        role: validated.newRole,
        permissions: validated.permissions,
      })
      .eq("id", validated.uuid)
      .select("id");

    if (error) return mutationError(action, error, { uuid: validated.uuid });
    if (!data?.length) {
      return noRowsAffected(action, {
        uuid: validated.uuid,
        hint: "User not found",
      });
    }

    revalidatePath("/system-admin/employees");
    return mutationSuccess();
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized: No authenticated user") {
      return { error: "Unauthorized: No authenticated user" };
    }
    if (error instanceof Error && error.message === "Unauthorized: System admin role required") {
      return { error: "Unauthorized: System admin role required" };
    }
    if (error instanceof z.ZodError) {
      return { error: error.issues[0].message };
    }
    return { error: "An unexpected error occurred" };
  }
}

/**
 * Get all employees (users with admin or system-admin role)
 * Accessible only by system-admin
 */
export async function getAllEmployees(): Promise<
  { success: true; data: Employee[] } | { success: false; error: string }
> {
  try {
    // Zero-Trust: Authenticate and authorize
    await assertSystemAdmin();

    // Use admin client to bypass RLS for users table
    const supabaseAdmin = createSupabaseClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    const { data, error } = await supabaseAdmin
      .from("users")
      .select("id, full_name, email, role")
      .in("role", ["admin", "system-admin"])
      .order("full_name", { ascending: true, nullsFirst: false });

    if (error) {
      return { success: false, error: error.message };
    }

    return {
      success: true,
      data: (data || []).map((user) => ({
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        role: user.role as UserRole,
      })),
    };
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized: No authenticated user") {
      return { success: false, error: "Unauthorized: No authenticated user" };
    }
    if (error instanceof Error && error.message === "Unauthorized: System admin role required") {
      return { success: false, error: "Unauthorized: System admin role required" };
    }
    return { success: false, error: "An unexpected error occurred" };
  }
}

/**
 * Get employee achievements (content created by user)
 * Accessible only by system-admin
 */
export async function getEmployeeAchievements(
  input: z.infer<typeof getAchievementsSchema>
): Promise<{ success: true; data: EmployeeAchievements } | { success: false; error: string }> {
  try {
    // Zero-Trust: Authenticate and authorize
    await assertSystemAdmin();

    // Validate input
    const validated = getAchievementsSchema.parse(input);

    // Use admin client to bypass RLS
    const supabaseAdmin = createSupabaseClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    // Get user info
    const { data: userData, error: userError } = await supabaseAdmin
      .from("users")
      .select("full_name")
      .eq("id", validated.uuid)
      .maybeSingle();

    if (userError || !userData) {
      return { success: false, error: "User not found" };
    }

    // Get videos created by user
    const { data: videos, error: videosError } = await supabaseAdmin
      .from("videos")
      .select("id, title, created_at")
      .eq("created_by", validated.uuid)
      .order("created_at", { ascending: false });

    // Get books created by user
    const { data: books, error: booksError } = await supabaseAdmin
      .from("books")
      .select("id, title, created_at")
      .eq("created_by", validated.uuid)
      .order("created_at", { ascending: false });

    // Get fathers created by user
    const { data: fathers, error: fathersError } = await supabaseAdmin
      .from("fathers")
      .select("id, name, created_at")
      .eq("created_by", validated.uuid)
      .order("created_at", { ascending: false });

    const achievements: Achievement[] = [];

    if (!videosError && videos) {
      achievements.push(
        ...videos.map((v) => ({
          type: "video" as const,
          id: v.id,
          title: v.title,
          created_at: v.created_at,
          link: `/watch/${v.id}`,
        }))
      );
    }

    if (!booksError && books) {
      achievements.push(
        ...books.map((b) => ({
          type: "book" as const,
          id: b.id,
          title: b.title,
          created_at: b.created_at,
          link: `/books/${b.id}`,
        }))
      );
    }

    if (!fathersError && fathers) {
      achievements.push(
        ...fathers.map((f) => ({
          type: "father" as const,
          id: f.id,
          title: f.name,
          created_at: f.created_at,
        }))
      );
    }

    // Sort by date
    achievements.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    return {
      success: true,
      data: {
        userId: validated.uuid,
        userName: userData.full_name,
        totalVideos: videos?.length || 0,
        totalBooks: books?.length || 0,
        totalFathers: fathers?.length || 0,
        achievements,
      },
    };
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized: No authenticated user") {
      return { success: false, error: "Unauthorized: No authenticated user" };
    }
    if (error instanceof Error && error.message === "Unauthorized: System admin role required") {
      return { success: false, error: "Unauthorized: System admin role required" };
    }
    if (error instanceof z.ZodError) {
      return { success: false, error: error.issues[0].message };
    }
    return { success: false, error: "An unexpected error occurred" };
  }
}
