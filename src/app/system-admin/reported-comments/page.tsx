import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Shield, Ban, ShieldCheck, Clock, CheckCircle, XCircle, AlertTriangle } from "lucide-react";
import { ModerationActions } from "./ModerationActions";

type ReportedComment = {
  id: string;
  reason: string;
  custom_reason: string | null;
  status: string;
  created_at: string;
  comment_id: string;
  reporter_id: string;
  reported_id: string;
  comments: {
    content: string;
    user_id: string;
    users: {
      name: string;
      id: string;
    } | null;
  }[];
  reporter: {
    name: string;
    id: string;
  } | null;
  reported_user: {
    name: string;
    id: string;
    is_banned: boolean;
    warnings_count: number;
  } | null;
};

async function getReportedComments(): Promise<ReportedComment[]> {
  const supabaseAdmin = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
  const { data, error } = await supabaseAdmin
    .from("reported_comments")
    .select(`
      *,
      comments (
        content,
        user_id,
        users (name, id)
      ),
      reporter:users!reporter_id (name, id),
      reported_user:users!reported_id (name, id, is_banned, warnings_count)
    `)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Failed to fetch reported comments. Full Error:", error);
    return [];
  }

  return data || [];
}

export default async function ReportedCommentsPage() {
  const reports = await getReportedComments();

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">لوحة الإبلاغات</h1>
          <p className="text-muted-foreground mt-1">
            إدارة التعليقات المبلغ عنها واتخاذ الإجراءات المناسبة
          </p>
        </div>
        <Badge variant="outline" className="text-lg px-4 py-2">
          {reports.length} إبلاغ
        </Badge>
      </div>

      <div className="rounded-lg border bg-card shadow-sm">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="font-bold">الحالة</TableHead>
              <TableHead className="font-bold">المُبلّغ</TableHead>
              <TableHead className="font-bold">المُبلغ عنه</TableHead>
              <TableHead className="font-bold">التعليق</TableHead>
              <TableHead className="font-bold">سبب الإبلاغ</TableHead>
              <TableHead className="font-bold">التاريخ</TableHead>
              <TableHead className="font-bold text-center">الإجراءات</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {reports.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-12 text-muted-foreground">
                  <div className="flex flex-col items-center gap-2">
                    <ShieldCheck className="size-12 text-muted-foreground/50" />
                    <p className="text-lg">لا توجد إبلاغات حالياً</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              reports.map((report) => (
                <ReportedCommentRow key={report.id} report={report} />
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function ReportedCommentRow({ report }: { report: ReportedComment }) {
  const formatDate = new Date(report.created_at).toLocaleDateString("ar-EG", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const comment = report.comments[0];
  const reporter = report.reporter;
  const reportedUser = report.reported_user;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return (
          <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">
            <Clock className="size-3 ml-1" />
            قيد المراجعة
          </Badge>
        );
      case "reviewed":
        return (
          <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
            <CheckCircle className="size-3 ml-1" />
            تمت المراجعة
          </Badge>
        );
      case "action_taken":
        return (
          <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
            <Shield className="size-3 ml-1" />
            تم اتخاذ إجراء
          </Badge>
        );
      case "dismissed":
        return (
          <Badge variant="outline" className="bg-gray-50 text-gray-700 border-gray-200">
            <XCircle className="size-3 ml-1" />
            تم التجاهل
          </Badge>
        );
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getReasonLabel = (reason: string, customReason: string | null) => {
    const reasonMap: Record<string, string> = {
      inappropriate: "محتوى غير لائق",
      harassment: "سب وشتم",
      misinformation: "معلومات مضللة",
      bullying: "هجوم أو تنمر",
      spam: "رسائل مزعجة",
      other: customReason || "سبب آخر",
    };
    return reasonMap[reason] || reason;
  };

  return (
    <TableRow className="hover:bg-muted/30 transition-colors">
      <TableCell>{getStatusBadge(report.status)}</TableCell>
      
      <TableCell>
        <div className="space-y-1">
          <div className="font-semibold">{reporter?.name || "غير معروف"}</div>
          <div className="text-xs text-muted-foreground font-mono">
            ID: {report.reporter_id.slice(0, 8)}...
          </div>
        </div>
      </TableCell>
      
      <TableCell>
        <div className="space-y-1">
          <div className="font-semibold">{reportedUser?.name || "غير معروف"}</div>
          <div className="text-xs text-muted-foreground font-mono">
            ID: {report.reported_id.slice(0, 8)}...
          </div>
          {reportedUser?.is_banned && (
            <Badge variant="warning" className="text-xs">
              <Ban className="size-3 ml-1" />
              محظور
            </Badge>
          )}
          {reportedUser && reportedUser.warnings_count > 0 && (
            <Badge variant="outline" className="text-xs bg-orange-50 text-orange-700 border-orange-200">
              <AlertTriangle className="size-3 ml-1" />
              {reportedUser.warnings_count} تحذير
            </Badge>
          )}
        </div>
      </TableCell>
      
      <TableCell>
        <div className="max-w-xs">
          <p className="text-sm line-clamp-2" title={comment?.content}>
            {comment?.content || "غير متاح"}
          </p>
        </div>
      </TableCell>
      
      <TableCell>
        <span className="text-sm">{getReasonLabel(report.reason, report.custom_reason)}</span>
      </TableCell>
      
      <TableCell>
        <span className="text-sm text-muted-foreground">{formatDate}</span>
      </TableCell>
      
      <TableCell>
        <div className="flex items-center justify-center gap-2">
          <ModerationActions
            reportId={report.id}
            commentId={report.comment_id}
            reportedUserId={report.reported_id}
            isBanned={reportedUser?.is_banned || false}
            currentStatus={report.status}
          />
        </div>
      </TableCell>
    </TableRow>
  );
}
