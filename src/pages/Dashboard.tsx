import React, { useState, useEffect } from "react";
import {
  Users,
  GraduationCap,
  Building,
  BookOpen,
  DollarSign,
  Clock,
  CheckCircle,
  TrendingUp,
  UserPlus,
  Activity,
  Zap,
  Eye,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import request from "../utils/request";
import { useTranslation } from "react-i18next";

// ─── Types ──────────────────────────────────────────────
interface Student {
  student_id: number;
  student_code: string;
  first_name: string;
  last_name: string;
  email: string;
  photo?: string;
  department_id?: number;
  class_id?: number;
  enrollment_date?: string;
}

interface Payment {
  payment_id: number;
  student_id?: number;
  department_id?: number;
  amount: number;
  status: "paid" | "pending" | "failed";
  payment_method?: string;
  created_at?: string;
}

interface Department {
  department_id: number;
  department_name: string;
  price_semester?: number;
}

interface Class {
  class_id: number;
  class_name: string;
  department_id: number;
  year: number;
  semester: string;
  schedule?: string;
}

interface Enrollment {
  enrollment_id: number;
  student_id: number;
  class_id: number;
  department_id: number;
  year: number;
  semester: string;
  status: string;
  enrollment_date?: string;
}

// ─── Main Component ──────────────────────────────────────
const Dashboard: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [students, setStudents] = useState<Student[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);

  // ─── Fetch data ──────────────────────────────────────
  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [
        studentRes,
        paymentRes,
        departmentRes,
        classRes,
        enrollmentRes,
      ] = await Promise.all([
        request<{ data: Student[] }>("/student", "GET"),
        request<{ data: Payment[] }>("/payment", "GET"),
        request<{ data: Department[] }>("/department", "GET"),
        request<{ data: Class[] }>("/class", "GET"),
        request<{ data: Enrollment[] }>("/enroll", "GET"),
      ]);

      setStudents(studentRes.data || []);
      setPayments(paymentRes.data || []);
      setDepartments(departmentRes.data || []);
      setClasses(classRes.data || []);
      setEnrollments(enrollmentRes.data || []);
    } catch (error) {
      console.error("Dashboard data fetch error:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // ─── Stats ──────────────────────────────────────────
  const totalStudents = students.length;
  const totalDepartments = departments.length;
  const totalClasses = classes.length;
  const totalEnrollments = enrollments.length;
  const totalRevenue = payments
    .filter((p) => p.status === "paid")
    .reduce((sum, p) => sum + p.amount, 0);
  const pendingPayments = payments
    .filter((p) => p.status === "pending")
    .reduce((sum, p) => sum + p.amount, 0);

  // ─── Stats cards data ──────────────────────────────
  const stats: Array<{
    label: string;
    value: number;
    icon: React.ElementType;
    trend: number;
    color: string;
    bg: string;
    format?: "currency" | "number";
  }> = [
    {
      label: t("dashboard:totalStudents", "Total Students"),
      value: totalStudents,
      icon: Users,
      trend: 12.5,
      color: "text-blue-700",
      bg: "bg-blue-50",
    },
    {
      label: t("dashboard:enrollments", "Enrollments"),
      value: totalEnrollments,
      icon: GraduationCap,
      trend: 8.4,
      color: "text-indigo-700",
      bg: "bg-indigo-50",
    },
    {
      label: t("dashboard:departments", "Departments"),
      value: totalDepartments,
      icon: Building,
      trend: 3.2,
      color: "text-emerald-700",
      bg: "bg-emerald-50",
    },
    {
      label: t("dashboard:classes", "Classes"),
      value: totalClasses,
      icon: BookOpen,
      trend: 6.1,
      color: "text-amber-700",
      bg: "bg-amber-50",
    },
    {
      label: t("dashboard:revenue", "Revenue"),
      value: totalRevenue,
      icon: DollarSign,
      trend: 22.7,
      color: "text-green-700",
      bg: "bg-green-50",
      format: "currency",
    },
    {
      label: t("dashboard:pendingPayments", "Pending Payments"),
      value: pendingPayments,
      icon: Clock,
      trend: -5.3,
      color: "text-yellow-700",
      bg: "bg-yellow-50",
      format: "currency",
    },
  ];

  // ─── Charts data ──────────────────────────────────────
  const enrollmentTrendData = [
    { month: "Jan", count: 120 },
    { month: "Feb", count: 145 },
    { month: "Mar", count: 160 },
    { month: "Apr", count: 190 },
    { month: "May", count: 210 },
    { month: "Jun", count: 245 },
    { month: "Jul", count: 280 },
    { month: "Aug", count: 310 },
    { month: "Sep", count: 350 },
    { month: "Oct", count: 380 },
    { month: "Nov", count: 400 },
    { month: "Dec", count: 420 },
  ];

  const paymentStatusData = [
    { name: t("dashboard:paid", "Paid"), value: payments.filter((p) => p.status === "paid").length, color: "#22c55e" },
    { name: t("dashboard:pending", "Pending"), value: payments.filter((p) => p.status === "pending").length, color: "#eab308" },
    { name: t("dashboard:failed", "Failed"), value: payments.filter((p) => p.status === "failed").length, color: "#ef4444" },
  ];

  const departmentDistribution = departments.map((dept) => ({
    name: dept.department_name.substring(0, 8),
    students: students.filter((s) => s.department_id === dept.department_id).length,
  }));

  const recentEnrollments = [...enrollments]
    .sort((a, b) => (b.enrollment_id || 0) - (a.enrollment_id || 0))
    .slice(0, 5);

  const recentPayments = [...payments]
    .sort((a, b) => (b.payment_id || 0) - (a.payment_id || 0))
    .slice(0, 5);

  // ─── Helper ──────────────────────────────────────────
  const isEnrollment = (item: Enrollment | Payment): item is Enrollment => "enrollment_id" in item;

  const getDepartmentName = (id?: number) =>
    departments.find((d) => d.department_id === id)?.department_name || "N/A";

  const getClassName = (id?: number) =>
    classes.find((c) => c.class_id === id)?.class_name || "N/A";

  const getStudentName = (id?: number) => {
    const student = students.find((s) => s.student_id === id);
    return student ? `${student.first_name} ${student.last_name}` : "N/A";
  };

  const formatCurrency = (amt?: number | string | null) => {
    const num = typeof amt === "number" ? amt : typeof amt === "string" ? Number(amt) : NaN;
    return Number.isFinite(num) ? num.toFixed(2) : "-";
  };

  // ─── Loading state ──────────────────────────────────
  if (loading) {
    return (
      <div className="space-y-6 p-4 md:p-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl border border-gray-200 p-5 animate-pulse">
              <div className="flex items-start justify-between">
                <div className="space-y-2">
                  <div className="h-4 w-20 bg-gray-200 rounded" />
                  <div className="h-7 w-24 bg-gray-200 rounded" />
                </div>
                <div className="h-10 w-10 bg-gray-200 rounded-lg" />
              </div>
              <div className="mt-3 h-4 w-32 bg-gray-200 rounded" />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-80 bg-white rounded-2xl border border-gray-200 animate-pulse" />
          <div className="h-80 bg-white rounded-2xl border border-gray-200 animate-pulse" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-72 bg-white rounded-2xl border border-gray-200 animate-pulse" />
          <div className="h-72 bg-white rounded-2xl border border-gray-200 animate-pulse" />
        </div>
      </div>
    );
  }

  // ─── Render ──────────────────────────────────────────
  return (
    <div className="space-y-6 p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">{t("dashboard:title", "Dashboard")}</h1>
          <p className="text-sm text-gray-500">{t("dashboard:welcome", "Welcome to your dashboard")}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchDashboardData}
            className="rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50 transition-colors"
          >
            {t("common:refresh", "Refresh")}
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {stats.map((stat, idx) => (
          <StatCard
            key={idx}
            label={stat.label}
            value={stat.value}
            icon={stat.icon}
            trend={stat.trend}
            color={stat.color}
            bg={stat.bg}
            format={stat.format}
          />
        ))}
      </div>

      {/* Quick Actions */}
      <div className="flex flex-wrap gap-3">
        <QuickAction
          label={t("dashboard:addStudent", "Add Student")}
          icon={UserPlus}
          onClick={() => navigate("/students?action=create")}
        />
        <QuickAction
          label={t("dashboard:createDepartment", "Create Department")}
          icon={Building}
          onClick={() => navigate("/departments?action=create")}
        />
        <QuickAction
          label={t("dashboard:createClass", "Create Class")}
          icon={BookOpen}
          onClick={() => navigate("/classes?action=create")}
        />
        <QuickAction
          label={t("dashboard:createEnrollment", "Create Enrollment")}
          icon={GraduationCap}
          onClick={() => navigate("/enrollments?action=create")}
        />
        <QuickAction
          label={t("dashboard:generateReport", "Generate Report")}
          icon={Activity}
          onClick={() => navigate("/reports")}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Enrollment Trend */}
        <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm hover:shadow-md transition">
          <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-indigo-600" />
            {t("dashboard:enrollmentTrend", "Enrollment Trend")}
          </h3>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={enrollmentTrendData}>
                <defs>
                  <linearGradient id="enrollmentGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ border: "none", borderRadius: "8px", boxShadow: "0 4px 12px rgba(0,0,0,0.1)" }} />
                <Area type="monotone" dataKey="count" stroke="#6366f1" strokeWidth={2} fill="url(#enrollmentGradient)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Payment Status */}
        <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm hover:shadow-md transition">
          <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
            <CheckCircle className="h-4 w-4 text-green-600" />
            {t("dashboard:paymentStatus", "Payment Status")}
          </h3>
          <div className="h-52 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={paymentStatusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={65}
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
                  labelLine={false}
                >
                  {paymentStatusData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ border: "none", borderRadius: "8px", boxShadow: "0 4px 12px rgba(0,0,0,0.1)" }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Department Distribution + Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Department Bar Chart */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-200 p-5 shadow-sm hover:shadow-md transition">
          <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
            <Building className="h-4 w-4 text-indigo-600" />
            {t("dashboard:studentsByDepartment", "Students by Department")}
          </h3>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={departmentDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ border: "none", borderRadius: "8px", boxShadow: "0 4px 12px rgba(0,0,0,0.1)" }} />
                <Bar dataKey="students" fill="#22c55e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Activities */}
        <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm hover:shadow-md transition">
          <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
            <Zap className="h-4 w-4 text-amber-500" />
            {t("dashboard:recentActivities", "Recent Activities")}
          </h3>
          <div className="space-y-3 max-h-48 overflow-y-auto">
            {[...enrollments, ...payments]
              .sort((a, b) => {
                const aId = isEnrollment(a) ? a.enrollment_id : a.payment_id;
                const bId = isEnrollment(b) ? b.enrollment_id : b.payment_id;
                return bId - aId;
              })
              .slice(0, 5)
              .map((item, idx) => {
                const isEnrollmentItem = "enrollment_id" in item;
                const studentName = isEnrollmentItem
                  ? getStudentName(item.student_id)
                  : getStudentName((item as Payment).student_id);
                const className = isEnrollmentItem ? getClassName(item.class_id) : "";
                const amount = isEnrollmentItem ? null : (item as Payment).amount;
                return (
                  <div key={idx} className="flex items-start gap-3 pb-3 border-b border-gray-200 last:border-0">
                    <div className="mt-0.5">
                      {isEnrollmentItem ? (
                        <UserPlus className="h-4 w-4 text-green-600" />
                      ) : (
                        <DollarSign className="h-4 w-4 text-indigo-600" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-gray-700">
                        {isEnrollmentItem
                          ? `${studentName} enrolled in ${className}`
                          : `Payment of $${formatCurrency(amount)} from ${studentName}`}
                      </p>
                      <p className="text-xs text-gray-500">
                        {isEnrollmentItem
                          ? new Date(item.enrollment_date || Date.now()).toLocaleDateString()
                          : new Date(item.created_at || Date.now()).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                );
              })}
            {enrollments.length === 0 && payments.length === 0 && (
              <p className="text-sm text-gray-400 text-center py-4">{t("dashboard:noActivities", "No recent activities")}</p>
            )}
          </div>
        </div>
      </div>

      {/* Recent Enrollments Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h3 className="font-semibold text-gray-800">{t("dashboard:recentEnrollments", "Recent Enrollments")}</h3>
          <button
            onClick={() => navigate("/enrollments")}
            className="text-sm text-indigo-600 hover:text-indigo-700 transition-colors"
          >
            {t("dashboard:viewAll", "View All")}
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{t("dashboard:student", "Student")}</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{t("dashboard:department", "Department")}</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{t("dashboard:class", "Class")}</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{t("common:status", "Status")}</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{t("common:date", "Date")}</th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase">{t("common:actions", "Actions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {recentEnrollments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-6 text-gray-400">No enrollments found.</td>
                </tr>
              ) : (
                recentEnrollments.map((enrollment) => (
                  <tr key={enrollment.enrollment_id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {getStudentName(enrollment.student_id)}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {getDepartmentName(enrollment.department_id)}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {getClassName(enrollment.class_id)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                          enrollment.status === "Active" || enrollment.status === "active"
                            ? "bg-green-100 text-green-800"
                            : enrollment.status === "Graduated" || enrollment.status === "graduated"
                            ? "bg-blue-100 text-blue-800"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {enrollment.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {enrollment.enrollment_date ? new Date(enrollment.enrollment_date).toLocaleDateString() : "N/A"}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => navigate(`/enrollments/${enrollment.enrollment_id}`)}
                        className="p-1 text-gray-400 hover:text-indigo-600 rounded-lg transition-colors"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Payments Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h3 className="font-semibold text-gray-800">{t("dashboard:recentPayments", "Recent Payments")}</h3>
          <button
            onClick={() => navigate("/payments")}
            className="text-sm text-indigo-600 hover:text-indigo-700 transition-colors"
          >
            {t("dashboard:viewAll", "View All")}
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{t("dashboard:transaction", "Transaction")}</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{t("dashboard:student", "Student")}</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{t("dashboard:department", "Department")}</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase">{t("dashboard:amount", "Amount")}</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{t("common:status", "Status")}</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{t("common:date", "Date")}</th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase">{t("common:actions", "Actions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {recentPayments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-6 text-gray-400">No payments found.</td>
                </tr>
              ) : (
                recentPayments.map((payment) => (
                  <tr key={payment.payment_id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 text-sm font-mono text-gray-600">#PAY-{payment.payment_id}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {getStudentName(payment.student_id)}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {getDepartmentName(payment.department_id)}
                    </td>
                    <td className="px-4 py-3 text-right text-sm font-medium text-gray-800">
                      ${formatCurrency(payment.amount)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                          payment.status === "paid"
                            ? "bg-green-100 text-green-800"
                            : payment.status === "pending"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-red-100 text-red-800"
                        }`}
                      >
                        {payment.status.charAt(0).toUpperCase() + payment.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {payment.created_at ? new Date(payment.created_at).toLocaleDateString() : "N/A"}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => navigate(`/payments/${payment.payment_id}`)}
                        className="p-1 text-gray-400 hover:text-indigo-600 rounded-lg transition-colors"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// ─── Stat Card ──────────────────────────────────────────
const StatCard: React.FC<{
  label: string;
  value: number;
  icon: React.ElementType;
  trend: number;
  color: string;
  bg: string;
  format?: "currency" | "number";
}> = ({ label, value, icon: Icon, trend, color, bg, format = "number" }) => {
  const formattedValue = format === "currency" ? `$${value.toLocaleString()}` : value.toLocaleString();
  const isPositive = trend >= 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4 }}
      className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm hover:shadow-lg transition-all"
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500">{label}</p>
          <p className="mt-1 text-2xl font-bold text-gray-800">{formattedValue}</p>
        </div>
        <div className={`${bg} p-2 rounded-lg`}>
          <Icon className={`h-5 w-5 ${color}`} />
        </div>
      </div>
      <div className="mt-3 flex items-center gap-1.5 text-xs">
        <span className={`flex items-center gap-0.5 font-medium ${isPositive ? "text-green-600" : "text-red-600"}`}>
          {isPositive ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
          {Math.abs(trend)}%
        </span>
        <span className="text-gray-500">vs last month</span>
      </div>
    </motion.div>
  );
};

// ─── Quick Action ──────────────────────────────────────
const QuickAction: React.FC<{
  label: string;
  icon: React.ElementType;
  onClick: () => void;
}> = ({ label, icon: Icon, onClick }) => {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gray-50 border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-100 hover:border-gray-300 transition-colors"
    >
      <Icon className="h-4 w-4 text-indigo-600" />
      {label}
    </button>
  );
};

export default Dashboard;