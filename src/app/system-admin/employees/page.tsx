"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  searchUserById,
  updateUserRoleAndPermissions,
  getAllEmployees,
  getEmployeeAchievements,
  type UserWithPermissions,
  type Employee,
  type EmployeeAchievements,
} from "@/app/actions/employee-actions";
import type { UserRole } from "@/lib/auth/roles";

const searchSchema = z.object({
  uuid: z.string().uuid("أدخل UUID صالحاً للمستخدم"),
});

const updateRoleSchema = z.object({
  uuid: z.string().uuid(),
  newRole: z.enum(["user", "admin", "system-admin"]),
  permissions: z.record(z.string(), z.boolean()),
});

export default function SystemAdminEmployeesPage() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  // Tab 1: Search & Promote state
  const [searchResult, setSearchResult] = useState<UserWithPermissions | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [selectedRole, setSelectedRole] = useState<UserRole>("user");

  // Tab 2: Employees Directory state
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [employeesLoading, setEmployeesLoading] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [editRole, setEditRole] = useState<UserRole>("user");

  // Tab 3: Granular Permissions state
  const [permissionsEmployee, setPermissionsEmployee] = useState<UserWithPermissions | null>(null);
  const [permissions, setPermissions] = useState<Record<string, boolean>>({});

  // Tab 4: Achievements & Audit state
  const [achievementsEmployee, setAchievementsEmployee] = useState<EmployeeAchievements | null>(null);
  const [achievementsLoading, setAchievementsLoading] = useState(false);

  const {
    register: registerSearch,
    handleSubmit: handleSubmitSearch,
    reset: resetSearch,
    formState: { errors: searchErrors },
  } = useForm<z.infer<typeof searchSchema>>({
    resolver: zodResolver(searchSchema),
    defaultValues: { uuid: "" },
  });

  // Load employees on mount
  useEffect(() => {
    startTransition(async () => {
      setEmployeesLoading(true);
      const result = await getAllEmployees();
      if (result.success) {
        setEmployees(result.data);
      } else {
        toast.error(result.error);
      }
      setEmployeesLoading(false);
    });
  }, []);

  // Tab 1: Search User
  function onSearchUser(values: z.infer<typeof searchSchema>) {
    startTransition(async () => {
      setSearchError(null);
      setSearchResult(null);
      const result = await searchUserById(values);
      if (result.success) {
        setSearchResult(result.data);
        setSelectedRole(result.data.role);
        setPermissions(result.data.permissions);
      } else {
        setSearchError(result.error);
        toast.error(result.error);
      }
    });
  }

  // Tab 1: Update Role
  function onUpdateRole() {
    if (!searchResult) return;
    startTransition(async () => {
      const result = await updateUserRoleAndPermissions({
        uuid: searchResult.id,
        newRole: selectedRole,
        permissions: searchResult.permissions,
      });
      if ("error" in result && result.error) {
        toast.error(result.error);
        return;
      }
      toast.success("تم تحديث الدور بنجاح");
      setSearchResult({ ...searchResult, role: selectedRole });
      router.refresh();
    });
  }

  // Tab 2: Load Employees
  function loadEmployees() {
    startTransition(async () => {
      setEmployeesLoading(true);
      const result = await getAllEmployees();
      if (result.success) {
        setEmployees(result.data);
      } else {
        toast.error(result.error);
      }
      setEmployeesLoading(false);
    });
  }

  // Tab 2: Open Edit Dialog
  function openEditDialog(employee: Employee) {
    setEditingEmployee(employee);
    setEditRole(employee.role);
    setEditDialogOpen(true);
  }

  // Tab 2: Update Employee Role
  function onUpdateEmployeeRole() {
    if (!editingEmployee) return;
    startTransition(async () => {
      const result = await updateUserRoleAndPermissions({
        uuid: editingEmployee.id,
        newRole: editRole,
        permissions: {},
      });
      if ("error" in result && result.error) {
        toast.error(result.error);
        return;
      }
      toast.success("تم تحديث الدور بنجاح");
      setEditDialogOpen(false);
      loadEmployees();
      router.refresh();
    });
  }

  // Tab 3: Load User for Permissions
  function loadUserForPermissions(uuid: string) {
    startTransition(async () => {
      const result = await searchUserById({ uuid });
      if (result.success) {
        setPermissionsEmployee(result.data);
        setPermissions(result.data.permissions);
      } else {
        toast.error(result.error);
      }
    });
  }

  // Tab 3: Update Permissions
  function onUpdatePermissions() {
    if (!permissionsEmployee) return;
    startTransition(async () => {
      const result = await updateUserRoleAndPermissions({
        uuid: permissionsEmployee.id,
        newRole: permissionsEmployee.role,
        permissions,
      });
      if ("error" in result && result.error) {
        toast.error(result.error);
        return;
      }
      toast.success("تم تحديث الصلاحيات بنجاح");
      setPermissionsEmployee({ ...permissionsEmployee, permissions });
      router.refresh();
    });
  }

  // Tab 4: Load Achievements
  function loadAchievements(uuid: string) {
    startTransition(async () => {
      setAchievementsLoading(true);
      const result = await getEmployeeAchievements({ uuid });
      if (result.success) {
        setAchievementsEmployee(result.data);
      } else {
        toast.error(result.error);
      }
      setAchievementsLoading(false);
    });
  }

  return (
    <div className="space-y-6 bg-background text-foreground">
      <div>
        <h1 className="text-2xl font-bold">إدارة الموظفين</h1>
        <p className="text-muted-foreground">
          إدارة الأدوار والصلاحيات للموظفين في النظام
        </p>
      </div>

      <Tabs defaultValue="search" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="search">البحث والترقية</TabsTrigger>
          <TabsTrigger value="directory">قائمة الموظفين</TabsTrigger>
          <TabsTrigger value="permissions">صلاحيات الأقسام</TabsTrigger>
          <TabsTrigger value="achievements">إنجازات الموظف</TabsTrigger>
        </TabsList>

        {/* Tab 1: Search & Promote */}
        <TabsContent value="search" className="space-y-4">
          <div className="rounded-lg border bg-card p-6">
            <h2 className="mb-4 text-lg font-semibold">البحث والترقية</h2>
            <form onSubmit={handleSubmitSearch(onSearchUser)} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="searchUuid">معرّف المستخدم (UUID)</Label>
                <Input
                  id="searchUuid"
                  dir="ltr"
                  placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                  {...registerSearch("uuid")}
                />
                {searchErrors.uuid ? (
                  <p className="text-sm text-destructive">{searchErrors.uuid.message}</p>
                ) : null}
              </div>
              <Button type="submit" disabled={pending}>
                بحث
              </Button>
            </form>
          </div>

          {searchResult && (
            <div className="rounded-lg border bg-card p-6">
              <h3 className="mb-4 text-lg font-semibold">تفاصيل المستخدم</h3>
              <div className="space-y-2">
                <p><strong>الاسم:</strong> {searchResult.full_name || "—"}</p>
                <p><strong>البريد:</strong> {searchResult.email || "—"}</p>
                <p><strong>UUID:</strong> <span dir="ltr">{searchResult.id}</span></p>
                <p><strong>الدور الحالي:</strong> {searchResult.role}</p>
              </div>
              <div className="mt-4 space-y-2">
                <Label htmlFor="roleSelect">تغيير الدور</Label>
                <Select value={selectedRole} onValueChange={(value) => setSelectedRole(value as UserRole)}>
                  <SelectTrigger id="roleSelect">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="user">user</SelectItem>
                    <SelectItem value="admin">admin</SelectItem>
                    <SelectItem value="system-admin">system-admin</SelectItem>
                  </SelectContent>
                </Select>
                <Button onClick={onUpdateRole} disabled={pending}>
                  تحديث الدور
                </Button>
              </div>
            </div>
          )}

          {searchError && (
            <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4">
              <p className="text-destructive">{searchError}</p>
            </div>
          )}
        </TabsContent>

        {/* Tab 2: Employees Directory */}
        <TabsContent value="directory" className="space-y-4">
          <div className="rounded-lg border bg-card">
            <div className="border-b p-4">
              <h2 className="text-lg font-semibold">قائمة الموظفين</h2>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>الاسم</TableHead>
                  <TableHead>البريد</TableHead>
                  <TableHead>UUID</TableHead>
                  <TableHead>الدور</TableHead>
                  <TableHead>إجراء</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {employeesLoading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground">
                      جاري التحميل...
                    </TableCell>
                  </TableRow>
                ) : employees.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground">
                      لا يوجد موظفون بعد.
                    </TableCell>
                  </TableRow>
                ) : (
                  employees.map((emp) => (
                    <TableRow key={emp.id}>
                      <TableCell>{emp.full_name ?? "—"}</TableCell>
                      <TableCell>{emp.email ?? "—"}</TableCell>
                      <TableCell dir="ltr">{emp.id}</TableCell>
                      <TableCell>
                        <Badge variant={emp.role === "system-admin" ? "default" : "secondary"}>
                          {emp.role}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={pending}
                          onClick={() => openEditDialog(emp)}
                        >
                          تعديل
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>تعديل دور الموظف</DialogTitle>
                <DialogDescription>
                  تغيير دور {editingEmployee?.full_name}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="editRole">الدور الجديد</Label>
                  <Select value={editRole} onValueChange={(value) => setEditRole(value as UserRole)}>
                    <SelectTrigger id="editRole">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="user">user</SelectItem>
                      <SelectItem value="admin">admin</SelectItem>
                      <SelectItem value="system-admin">system-admin</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
                  إلغاء
                </Button>
                <Button onClick={onUpdateEmployeeRole} disabled={pending}>
                  حفظ التغييرات
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </TabsContent>

        {/* Tab 3: Granular Permissions */}
        <TabsContent value="permissions" className="space-y-4">
          <div className="rounded-lg border bg-card p-6">
            <h2 className="mb-4 text-lg font-semibold">صلاحيات الأقسام</h2>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="permissionsUuid">معرّف المستخدم (UUID)</Label>
                <Input
                  id="permissionsUuid"
                  dir="ltr"
                  placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                  onBlur={(e) => {
                    const uuid = e.target.value.trim();
                    if (uuid) loadUserForPermissions(uuid);
                  }}
                />
              </div>
            </div>
          </div>

          {permissionsEmployee && (
            <div className="rounded-lg border bg-card p-6">
              <h3 className="mb-4 text-lg font-semibold">
                الصلاحيات: {permissionsEmployee.full_name || "—"}
              </h3>
              <div className="space-y-4">
                {[
                  { key: "can_manage_videos", label: "إدارة الفيديوهات" },
                  { key: "can_manage_books", label: "إدارة الكتب" },
                  { key: "can_manage_users", label: "إدارة المستخدمين" },
                  { key: "can_delete_content", label: "حذف المحتوى" },
                  { key: "can_moderate_comments", label: "الإشراف على التعليقات" },
                ].map((perm) => (
                  <div key={perm.key} className="flex items-center justify-between">
                    <Label htmlFor={perm.key}>{perm.label}</Label>
                    <Switch
                      id={perm.key}
                      checked={permissions[perm.key] || false}
                      onCheckedChange={(checked) =>
                        setPermissions({ ...permissions, [perm.key]: checked })
                      }
                    />
                  </div>
                ))}
                <Button onClick={onUpdatePermissions} disabled={pending} className="w-full">
                  حفظ الصلاحيات
                </Button>
              </div>
            </div>
          )}
        </TabsContent>

        {/* Tab 4: Achievements & Audit */}
        <TabsContent value="achievements" className="space-y-4">
          <div className="rounded-lg border bg-card p-6">
            <h2 className="mb-4 text-lg font-semibold">إنجازات الموظف</h2>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="achievementsUuid">معرّف المستخدم (UUID)</Label>
                <Input
                  id="achievementsUuid"
                  dir="ltr"
                  placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                  onBlur={(e) => {
                    const uuid = e.target.value.trim();
                    if (uuid) loadAchievements(uuid);
                  }}
                />
              </div>
            </div>
          </div>

          {achievementsLoading && (
            <div className="rounded-lg border bg-card p-6">
              <p className="text-center text-muted-foreground">جاري التحميل...</p>
            </div>
          )}

          {achievementsEmployee && (
            <div className="rounded-lg border bg-card p-6">
              <h3 className="mb-4 text-lg font-semibold">
                إنجازات: {achievementsEmployee.userName || "—"}
              </h3>
              <div className="grid gap-4 md:grid-cols-3">
                <div className="rounded-lg border bg-muted/50 p-4">
                  <p className="text-sm text-muted-foreground">إجمالي الفيديوهات</p>
                  <p className="text-2xl font-bold">{achievementsEmployee.totalVideos}</p>
                </div>
                <div className="rounded-lg border bg-muted/50 p-4">
                  <p className="text-sm text-muted-foreground">إجمالي الكتب</p>
                  <p className="text-2xl font-bold">{achievementsEmployee.totalBooks}</p>
                </div>
                <div className="rounded-lg border bg-muted/50 p-4">
                  <p className="text-sm text-muted-foreground">إجمالي الآباء</p>
                  <p className="text-2xl font-bold">{achievementsEmployee.totalFathers}</p>
                </div>
              </div>
              <div className="mt-6">
                <h4 className="mb-3 font-semibold">المحتوى المُنشأ</h4>
                {achievementsEmployee.achievements.length === 0 ? (
                  <p className="text-muted-foreground">لا يوجد محتوى بعد.</p>
                ) : (
                  <div className="space-y-2">
                    {achievementsEmployee.achievements.map((achievement) => (
                      <div
                        key={achievement.id}
                        className="flex items-center justify-between rounded-lg border bg-muted/50 p-3"
                      >
                        <div>
                          <p className="font-medium">{achievement.title}</p>
                          <p className="text-sm text-muted-foreground">
                            {achievement.type} • {new Date(achievement.created_at).toLocaleDateString("ar-EG")}
                          </p>
                        </div>
                        {achievement.link && (
                          <Button size="sm" variant="ghost" asChild>
                            <a href={achievement.link} target="_blank" rel="noopener noreferrer">
                              عرض
                            </a>
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
