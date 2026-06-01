"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { updateUserProfile } from "@/app/actions/admin-actions";
import { AdminActionConfirm } from "@/components/admin/AdminActionConfirm";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { throwIfDbError, toastDbPromise } from "@/lib/admin/db-toast";
import type { AdminUserRow } from "@/lib/supabase/admin-users";

type UsersManagementProps = {
  users: AdminUserRow[];
};

type EditDraft = {
  full_name: string;
  role: string;
};

const SAVE_CONFIRM_DESCRIPTION =
  "هل أنت متأكد من أنك تريد حفظ هذه التعديلات في قاعدة البيانات؟";

const ROLE_LABELS: Record<string, string> = {
  user: "مستخدم",
  employee: "موظف",
  system_admin: "أدمن نظام",
};

function roleLabel(role: string) {
  return ROLE_LABELS[role] ?? role;
}

export function UsersManagement({ users }: UsersManagementProps) {
  const router = useRouter();
  const [compactView, setCompactView] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<EditDraft | null>(null);
  const [confirmSaveUserId, setConfirmSaveUserId] = useState<string | null>(
    null
  );
  const [pending, startTransition] = useTransition();

  function startEdit(user: AdminUserRow) {
    setEditingId(user.id);
    setDraft({
      full_name: user.full_name ?? "",
      role: user.role,
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setDraft(null);
    setConfirmSaveUserId(null);
  }

  function requestSave(userId: string) {
    if (!draft) return;
    setConfirmSaveUserId(userId);
  }

  function confirmSave() {
    if (!draft || !confirmSaveUserId) return;

    const userId = confirmSaveUserId;
    const snapshot = { ...draft };
    setConfirmSaveUserId(null);

    startTransition(() => {
      void toastDbPromise(async () => {
        const result = await updateUserProfile(
          userId,
          snapshot.full_name,
          snapshot.role
        );
        throwIfDbError(result);
        cancelEdit();
        router.refresh();
        return result;
      });
    });
  }

  function renderRoleSelect() {
    return (
      <>
        <SelectItem value="user">مستخدم</SelectItem>
        <SelectItem value="employee">موظف</SelectItem>
        <SelectItem value="system_admin">أدمن نظام</SelectItem>
      </>
    );
  }

  function renderActions(user: AdminUserRow) {
    const isEditing = editingId === user.id;

    if (isEditing && draft) {
      return (
        <div className="flex gap-2">
          <Button
            size="sm"
            disabled={pending}
            onClick={() => requestSave(user.id)}
          >
            حفظ
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={pending}
            onClick={cancelEdit}
          >
            إلغاء
          </Button>
        </div>
      );
    }

    return (
      <Button
        size="sm"
        variant="outline"
        disabled={pending}
        onClick={() => startEdit(user)}
      >
        تعديل
      </Button>
    );
  }

  return (
    <div className="space-y-4 bg-background text-foreground">
      <AdminActionConfirm
        open={confirmSaveUserId !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmSaveUserId(null);
        }}
        description={SAVE_CONFIRM_DESCRIPTION}
        onConfirm={confirmSave}
        confirmDisabled={pending}
      />

      <div className="flex justify-end">
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            cancelEdit();
            setCompactView((v) => !v);
          }}
        >
          {compactView
            ? "التبديل لعرض الجدول"
            : "التبديل لعرض القائمة السريعة"}
        </Button>
      </div>

      {compactView ? (
        <ul className="divide-y rounded-lg border bg-card">
          {users.length === 0 ? (
            <li className="px-4 py-8 text-center text-sm text-muted-foreground">
              لا يوجد مستخدمون.
            </li>
          ) : (
            users.map((user) => {
              const isEditing = editingId === user.id;

              return (
                <li
                  key={user.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3">
                    {isEditing && draft ? (
                      <Input
                        className="max-w-xs"
                        value={draft.full_name}
                        onChange={(e) =>
                          setDraft({ ...draft, full_name: e.target.value })
                        }
                        disabled={pending}
                      />
                    ) : (
                      <span className="font-medium">
                        {user.full_name ?? "—"}
                      </span>
                    )}
                    <span className="text-sm text-muted-foreground" dir="ltr">
                      {user.email ?? "—"}
                    </span>
                    {isEditing && draft ? (
                      <Select
                        value={draft.role}
                        onValueChange={(value) =>
                          setDraft({ ...draft, role: value })
                        }
                        disabled={pending}
                      >
                        <SelectTrigger className="w-[160px]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>{renderRoleSelect()}</SelectContent>
                      </Select>
                    ) : (
                      <Badge variant="secondary">{roleLabel(user.role)}</Badge>
                    )}
                  </div>
                  {renderActions(user)}
                </li>
              );
            })
          )}
        </ul>
      ) : (
        <div className="rounded-lg border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>الاسم</TableHead>
                <TableHead>البريد</TableHead>
                <TableHead>المعرف</TableHead>
                <TableHead>المتابعون</TableHead>
                <TableHead>المتابعة</TableHead>
                <TableHead>الدور</TableHead>
                <TableHead>إجراءات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="text-center text-muted-foreground"
                  >
                    لا يوجد مستخدمون.
                  </TableCell>
                </TableRow>
              ) : (
                users.map((user) => {
                  const isEditing = editingId === user.id;

                  return (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium">
                        {isEditing && draft ? (
                          <Input
                            value={draft.full_name}
                            onChange={(e) =>
                              setDraft({ ...draft, full_name: e.target.value })
                            }
                            disabled={pending}
                          />
                        ) : (
                          user.full_name ?? "—"
                        )}
                      </TableCell>
                      <TableCell dir="ltr">{user.email ?? "—"}</TableCell>
                      <TableCell className="font-mono text-xs" dir="ltr">
                        {user.id}
                      </TableCell>
                      <TableCell>{user.followers_count}</TableCell>
                      <TableCell>{user.following_count}</TableCell>
                      <TableCell>
                        {isEditing && draft ? (
                          <Select
                            value={draft.role}
                            onValueChange={(value) =>
                              setDraft({ ...draft, role: value })
                            }
                            disabled={pending}
                          >
                            <SelectTrigger className="w-[160px]">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>{renderRoleSelect()}</SelectContent>
                          </Select>
                        ) : (
                          <Badge variant="secondary">
                            {roleLabel(user.role)}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>{renderActions(user)}</TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
