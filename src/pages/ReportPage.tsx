// pages/ReportPage.tsx
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  BarChart3,
  Calendar,
  Download,
  Printer,
  FileSpreadsheet,
  FileText,
  RefreshCw,
  Search,
  Filter,
  ChevronDown,
  Users,
  GraduationCap,
  Building,
  BookOpen,
  DollarSign,
  CheckCircle,
  XCircle,
  Clock,
  Eye,
  UserPlus,
  PieChart,
  LineChart,
  Activity,
  Zap,
  X,
  ArrowUpRight,
  ArrowDownRight,
  Bell,
} from "lucide-react";
import {
  LineChart as ReLineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart as RePieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { motion } from "framer-motion";
import request from "../utils/request";
import { showAlert } from "../utils/alert";
import { MdMoney } from "react-icons/md";

// ─── Types ──────────────────────────────────────────────
interface Student {
  student_id: number;
  student_code: string;
  first_name: string;
  last_name: string;
  email: string;
  photo?: string;
  phone?: string;
  address?: string;
  date_of_birth?: string;
  enrollment_date?: string;
  customer_id?: number | null;
  department_id?: number | null;
  class_id?: number | null;
  isEnrolled?: boolean;
}

interface Payment {
  payment_id: number;
  student_id?: number;
  department_id?: number;
  amount: number;
  status: "paid" | "pending" | "failed";
  payment_method?: string;
  created_at?: string;
  student?: Student;
  department?: Department;
}

interface Department {
  department_id: number;
  department_name: string;
  office_location?: string;
  phone?: string;
  price_semester?: number;
}

interface Class {
  class_id: number;
  class_name: string;
  department_id: number;
  year: number;
  semester: string;
  schedule?: string;
  Department?: Department;
}

interface Schedule {
  schedule_id: number;
  class_id: number;
  day_of_week: string;
  start_time: string;
  end_time: string;
  classroom_id?: number;
  course_id?: number;
  lecturer_id?: number;
  Class?: Class;
  Course?: { course_id: number; course_code: string; course_title: string };
  Lecturer?: { lecturer_id: number; first_name: string; last_name: string };
  Classroom?: { room_id: number; building_name: string; room_number: string };
}

interface Enrollment {
  enrollment_id: number;
  student_id: number;
  class_id: number;
  department_id: number;
  payment_id?: number;
  year: number;
  semester: string;
  status: string;
  enrollment_date?: string;
  Student?: Student;
  Class?: Class;
  Department?: Department;
  Payment?: Payment;
}

// ─── Main Component ──────────────────────────────────────
const ReportPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [showExportDialog, setShowExportDialog] = useState(false);
  const [dateRange, setDateRange] = useState({ from: "2024-01-01", to: "2024-12-31" });
  const [departmentFilter, setDepartmentFilter] = useState<number | "all">("all");
  const [classFilter, setClassFilter] = useState<number | "all">("all");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<string>("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  // ─── Data states ──────────────────────────────────────
  const [students, setStudents] = useState<Student[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);

  // ─── Derived data ──────────────────────────────────────
  const totalStudents = students.length;
  const totalEnrollments = enrollments.length;
  const totalDepartments = departments.length;
  const totalClasses = classes.length;
  const totalRevenue = payments.reduce((sum, p) => sum + (p.status === "paid" ? p.amount : 0), 0);
  const pendingPayments = payments.filter((p) => p.status === "pending").reduce((sum, p) => sum + p.amount, 0);
  const completedPayments = payments.filter((p) => p.status === "paid").reduce((sum, p) => sum + p.amount, 0);
  const expiredPayments = payments.filter((p) => p.status === "failed").reduce((sum, p) => sum + p.amount, 0);

  const navigate = useNavigate();

  const isEnrollment = (item: Payment | Enrollment): item is Enrollment => "enrollment_date" in item;
  const getActivityDate = (item: Payment | Enrollment) => (isEnrollment(item) ? item.enrollment_date : item.created_at);
  const recentActivities = [...enrollments, ...payments]
    .sort((a, b) => (getActivityDate(b) || "").localeCompare(getActivityDate(a) || ""))
    .slice(0, 5);

  // ─── Stats data ────────────────────────────────────────
  const statsData: Array<{
    label: string;
    value: number;
    icon: typeof Users;
    trend: number;
    color: string;
    bg: string;
    format?: "number" | "currency";
  }> = [
    { label: "Total Students", value: totalStudents, icon: Users, trend: 12.5, color: "text-blue-700", bg: "bg-blue-50" },
    { label: "Total Enrollments", value: totalEnrollments, icon: GraduationCap, trend: 8.4, color: "text-indigo-700", bg: "bg-indigo-50" },
    { label: "Total Departments", value: totalDepartments, icon: Building, trend: 3.2, color: "text-emerald-700", bg: "bg-emerald-50" },
    { label: "Total Classes", value: totalClasses, icon: BookOpen, trend: 6.1, color: "text-amber-700", bg: "bg-amber-50" },
    { label: "Total Revenue", value: totalRevenue, icon: DollarSign, trend: 22.7, color: "text-green-700", bg: "bg-green-50", format: "currency" },
    { label: "Pending Payments", value: pendingPayments, icon: Clock, trend: -5.3, color: "text-yellow-700", bg: "bg-yellow-50", format: "currency" },
    { label: "Completed Payments", value: completedPayments, icon: CheckCircle, trend: 18.6, color: "text-emerald-700", bg: "bg-emerald-50", format: "currency" },
    { label: "Expired Payments", value: expiredPayments, icon: XCircle, trend: -2.1, color: "text-red-700", bg: "bg-red-50", format: "currency" },
  ];

  // ─── Chart data ────────────────────────────────────────
  const enrollmentTrendData = [
    { month: "Jan", students: 120 },
    { month: "Feb", students: 145 },
    { month: "Mar", students: 160 },
    { month: "Apr", students: 190 },
    { month: "May", students: 210 },
    { month: "Jun", students: 245 },
    { month: "Jul", students: 280 },
    { month: "Aug", students: 310 },
    { month: "Sep", students: 350 },
    { month: "Oct", students: 380 },
    { month: "Nov", students: 400 },
    { month: "Dec", students: 420 },
  ];
  const monthlyRevenueData = [
    { month: "Jan", revenue: 12500 },
    { month: "Feb", revenue: 15200 },
    { month: "Mar", revenue: 16800 },
    { month: "Apr", revenue: 19200 },
    { month: "May", revenue: 21500 },
    { month: "Jun", revenue: 24800 },
  ];
  const paymentStatusData = [
    { name: "Completed", value: completedPayments, color: "#22c55e" },
    { name: "Pending", value: pendingPayments, color: "#eab308" },
    { name: "Failed", value: expiredPayments, color: "#ef4444" },
  ];
  const departmentStudentsData = departments.map((d) => ({
    name: d.department_name.substring(0, 8),
    students: students.filter((s) => s.department_id === d.department_id).length,
  }));
  const scheduleDistributionData = [
    { name: "Morning", value: classes.filter((c) => c.schedule === "morning").length, color: "#6366f1" },
    { name: "Afternoon", value: classes.filter((c) => c.schedule === "afternoon").length, color: "#8b5cf6" },
    { name: "Night", value: classes.filter((c) => c.schedule === "night").length, color: "#8b5cf6" },
  ];

  // ─── Fetch data ──────────────────────────────────────
  const fetchAllData = async () => {
    try {
      setLoading(true);
      const [
        studentRes,
        paymentRes,
        departmentRes,
        classRes,
        scheduleRes,
        enrollmentRes,
      ] = await Promise.all([
        request<{ data: Student[] }>("/student", "GET"),
        request<{ data: Payment[] }>("/payment", "GET"),
        request<{ data: Department[] }>("/department", "GET"),
        request<{ data: Class[] }>("/class", "GET"),
        request<{ data: Schedule[] }>("/schedule", "GET"),
        request<{ data: Enrollment[] }>("/enroll", "GET"),
      ]);

      setStudents(studentRes.data || []);
      setPayments((paymentRes.data || []).map((payment) => ({
        ...payment,
        amount: Number(payment.amount) || 0,
      })));
      setDepartments(departmentRes.data || []);
      setClasses(classRes.data || []);
      setSchedules(scheduleRes.data || []);
      setEnrollments(enrollmentRes.data || []);
    } catch (error) {
      console.error("Error fetching report data:", error);
      showAlert("error", "Could not load report data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  // ─── Filters ──────────────────────────────────────────
  const filteredStudents = students.filter((s) => {
    const fullName = `${s.first_name} ${s.last_name}`.toLowerCase();
    const matchSearch = fullName.includes(searchTerm.toLowerCase()) || s.student_code.toLowerCase().includes(searchTerm.toLowerCase());
    const matchDepartment = departmentFilter === "all" || s.department_id === departmentFilter;
    const matchClass = classFilter === "all" || (s.class_id && s.class_id === classFilter);
    return matchSearch && matchDepartment && matchClass;
  });

  const paginatedStudents = filteredStudents.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
  const totalPages = Math.ceil(filteredStudents.length / itemsPerPage);

  // ─── Quick filters ────────────────────────────────────
  const quickFilters = [
    { label: "Today", active: false },
    { label: "Yesterday", active: false },
    { label: "This Week", active: false },
    { label: "This Month", active: true },
    { label: "Last Month", active: false },
    { label: "This Year", active: false },
    { label: "Custom Date", active: false },
  ];

  // ─── Loading skeleton ──────────────────────────────────
  if (loading) {
    return (
      <div className="space-y-6 p-4 md:p-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="h-8 w-48 bg-gray-200 rounded animate-pulse" />
            <div className="h-4 w-64 bg-gray-200 rounded mt-1 animate-pulse" />
          </div>
          <div className="h-10 w-32 bg-gray-200 rounded animate-pulse" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-80 bg-gray-200 rounded-2xl animate-pulse" />
          <div className="h-80 bg-gray-200 rounded-2xl animate-pulse" />
        </div>
        <SkeletonTable />
      </div>
    );
  }

  // ─── Main render ──────────────────────────────────────
  return (
    <div className="space-y-6 p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <BarChart3 className="h-6 w-6 text-indigo-600" />
            Reports & Analytics
          </h1>
          <p className="text-sm text-gray-500">Monitor student enrollment, tuition payment, revenue and academic statistics.</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate('/payment')}
            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 transition-colors"
          >
            <MdMoney className="h-4 w-4" />
            Manage Payment
          </button>
          <button
            onClick={fetchAllData}
            className="rounded-lg border border-gray-200 p-2 text-gray-500 hover:bg-gray-50 transition-colors"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-white p-4 shadow-sm border border-gray-200">
        <div className="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-2 border border-gray-200">
          <Calendar className="h-4 w-4 text-gray-400" />
          <input
            type="date"
            value={dateRange.from}
            onChange={(e) => setDateRange({ ...dateRange, from: e.target.value })}
            className="bg-transparent text-sm focus:outline-none w-32 text-gray-700"
          />
          <span className="text-gray-400">to</span>
          <input
            type="date"
            value={dateRange.to}
            onChange={(e) => setDateRange({ ...dateRange, to: e.target.value })}
            className="bg-transparent text-sm focus:outline-none w-32 text-gray-700"
          />
        </div>

        {/* Select with custom chevron */}
        <div className="relative">
          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value === "all" ? "all" : Number(e.target.value))}
            className="bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200 appearance-none pr-8"
          >
            <option value="all">All Departments</option>
            {departments.map((d) => (
              <option key={d.department_id} value={d.department_id}>
                {d.department_name}
              </option>
            ))}
          </select>
          <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
        </div>

        <div className="relative">
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value === "all" ? "all" : Number(e.target.value))}
            className="bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200 appearance-none pr-8"
          >
            <option value="all">All Classes</option>
            {classes.map((c) => (
              <option key={c.class_id} value={c.class_id}>
                {c.class_name}
              </option>
            ))}
          </select>
          <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
        </div>

        <div className="relative">
          <select
            value={paymentStatusFilter}
            onChange={(e) => setPaymentStatusFilter(e.target.value)}
            className="bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200 appearance-none pr-8"
          >
            <option value="all">All Payments</option>
            <option value="paid">Paid</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
          </select>
          <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
        </div>

        <div className="relative flex-1 min-w-[180px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search student..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-lg border border-gray-200 pl-9 pr-4 py-2 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200 text-gray-700"
          />
        </div>

        <div className="flex items-center gap-1.5">
          <button className="rounded-lg border border-gray-200 p-2 text-gray-500 hover:bg-gray-50 transition-colors">
            <Printer className="h-4 w-4" />
          </button>
          <button className="rounded-lg border border-gray-200 p-2 text-gray-500 hover:bg-gray-50 transition-colors">
            <FileText className="h-4 w-4" />
          </button>
          <button className="rounded-lg border border-gray-200 p-2 text-gray-500 hover:bg-gray-50 transition-colors">
            <FileSpreadsheet className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Quick Filters */}
      <div className="flex flex-wrap gap-2">
        {quickFilters.map((filter, idx) => (
          <button
            key={idx}
            className={`rounded-full px-3 py-1 text-xs font-medium transition ${
              filter.active
                ? "bg-indigo-600 text-white shadow-sm"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statsData.map((stat, idx) => (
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

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm hover:shadow-md transition">
          <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
            <LineChart className="h-4 w-4 text-indigo-600" />
            Enrollment Trend
          </h3>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <ReLineChart data={enrollmentTrendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ border: "none", borderRadius: "8px", boxShadow: "0 4px 12px rgba(0,0,0,0.1)" }} />
                <Line type="monotone" dataKey="students" stroke="#6366f1" strokeWidth={2} dot={{ r: 3 }} />
              </ReLineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm hover:shadow-md transition">
          <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
            <Activity className="h-4 w-4 text-indigo-600" />
            Monthly Revenue
          </h3>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyRevenueData}>
                <defs>
                  <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ border: "none", borderRadius: "8px", boxShadow: "0 4px 12px rgba(0,0,0,0.1)" }}
                  formatter={(value: unknown) => (typeof value === "number" ? `$${value.toLocaleString()}` : String(value))}
                />
                <Area type="monotone" dataKey="revenue" stroke="#8b5cf6" strokeWidth={2} fill="url(#revenueGradient)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm hover:shadow-md transition">
          <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
            <PieChart className="h-4 w-4 text-amber-600" />
            Payment Status
          </h3>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <RePieChart>
                <Pie
                  data={paymentStatusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={65}
                  dataKey="value"
                  label={({ name, percent }: any) => `${name ?? ""} ${(percent * 100).toFixed(0)}%`}
                  labelLine={false}
                >
                  {paymentStatusData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ border: "none", borderRadius: "8px", boxShadow: "0 4px 12px rgba(0,0,0,0.1)" }} />
              </RePieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* More Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm hover:shadow-md transition">
          <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-green-600" />
            Department Students
          </h3>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={departmentStudentsData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ border: "none", borderRadius: "8px", boxShadow: "0 4px 12px rgba(0,0,0,0.1)" }} />
                <Bar dataKey="students" fill="#22c55e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm hover:shadow-md transition">
          <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
            <PieChart className="h-4 w-4 text-indigo-600" />
            Schedule Distribution
          </h3>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <RePieChart>
                <Pie
                  data={scheduleDistributionData}
                  cx="50%"
                  cy="50%"
                  outerRadius={65}
                  dataKey="value"
                  label={({ name, percent }: any) => `${name ?? ""} ${(percent * 100).toFixed(0)}%`}
                >
                  {scheduleDistributionData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ border: "none", borderRadius: "8px", boxShadow: "0 4px 12px rgba(0,0,0,0.1)" }} />
              </RePieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Student Report Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 flex flex-wrap items-center justify-between gap-4">
          <h3 className="font-semibold text-gray-800">Student Enrollment Report</h3>
          <div className="flex items-center gap-2">
            <button className="rounded-lg border border-gray-200 px-3 py-1 text-sm text-gray-600 hover:bg-gray-50 transition-colors">
              <Filter className="h-4 w-4 inline mr-1" /> Filter
            </button>
            <button className="rounded-lg border border-gray-200 px-3 py-1 text-sm text-gray-600 hover:bg-gray-50 transition-colors">
              <Download className="h-4 w-4 inline mr-1" /> Export
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="sticky top-0 bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Photo</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Code</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Name</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Department</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Class</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Enrollment Date</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Payment Status</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase">Amount</th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {paginatedStudents.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-8 text-gray-400">No students found.</td>
                </tr>
              ) : (
                paginatedStudents.map((student) => (
                  <tr key={student.student_id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <img src={student.photo || "https://i.pravatar.cc/40"} alt={student.first_name} className="h-8 w-8 rounded-full object-cover" />
                    </td>
                    <td className="px-4 py-3 text-sm font-mono text-gray-600">{student.student_code}</td>
                    <td className="px-4 py-3 text-sm font-medium text-gray-800">{student.first_name} {student.last_name}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {departments.find((d) => d.department_id === student.department_id)?.department_name || "N/A"}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {classes.find((c) => c.class_id === student.class_id)?.class_name || "N/A"}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">{student.enrollment_date || "N/A"}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex rounded-full px-2 py-1 text-xs font-semibold bg-gray-100 text-gray-600">
                        {student.isEnrolled ? "Enrolled" : "Not Enrolled"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right text-sm font-medium text-gray-700">
                      ${student.isEnrolled ? "N/A" : "0.00"}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button className="p-1 text-gray-400 hover:text-indigo-600 hover:bg-gray-100 rounded-lg transition-colors">
                        <Eye className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <div className="px-6 py-3 border-t border-gray-200 flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm text-gray-500">
              Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, filteredStudents.length)} of {filteredStudents.length}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
                className="rounded border border-gray-200 px-3 py-1 text-sm text-gray-600 hover:bg-gray-50 disabled:opacity-50 transition-colors"
              >
                Previous
              </button>
              <span className="px-3 py-1 text-sm text-gray-600">{currentPage} / {totalPages}</span>
              <button
                onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages}
                className="rounded border border-gray-200 px-3 py-1 text-sm text-gray-600 hover:bg-gray-50 disabled:opacity-50 transition-colors"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Payment Report Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="font-semibold text-gray-800">Payment Report</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Transaction ID</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Student</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Department</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Method</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase">Amount</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Status</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {payments.map((payment) => (
                <tr key={payment.payment_id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 text-sm font-mono text-gray-600">#PAY-{payment.payment_id}</td>
                  <td className="px-4 py-3 text-sm font-medium text-gray-800">
                    {payment.student?.first_name} {payment.student?.last_name || `Student #${payment.student_id}`}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600">
                    {payment.department?.department_name || departments.find((d) => d.department_id === payment.department_id)?.department_name || "N/A"}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600">{payment.payment_method || "KHQR"}</td>
                  <td className="px-4 py-3 text-right text-sm font-medium text-gray-800">${payment.amount.toFixed(2)}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                      payment.status === "paid" ? "bg-green-100 text-green-800" :
                      payment.status === "pending" ? "bg-amber-100 text-amber-800" :
                      "bg-red-100 text-red-800"
                    }`}>
                      {payment.status.charAt(0).toUpperCase() + payment.status.slice(1)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600">{payment.created_at ? new Date(payment.created_at).toLocaleDateString() : "N/A"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Department & Class Reports */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="font-semibold text-gray-800">Department Report</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Department</th>
                  <th className="px-4 py-2 text-right text-xs font-semibold text-gray-500 uppercase">Students</th>
                  <th className="px-4 py-2 text-right text-xs font-semibold text-gray-500 uppercase">Classes</th>
                  <th className="px-4 py-2 text-right text-xs font-semibold text-gray-500 uppercase">Revenue</th>
                  <th className="px-4 py-2 text-right text-xs font-semibold text-gray-500 uppercase">Avg/Class</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 bg-white">
                {departments.map((dept) => {
                  const deptStudents = students.filter((s) => s.department_id === dept.department_id).length;
                  const deptClasses = classes.filter((c) => c.department_id === dept.department_id).length;
                  const deptRevenue = payments
                    .filter((p) => p.department_id === dept.department_id && p.status === "paid")
                    .reduce((sum, p) => sum + p.amount, 0);
                  const avg = deptClasses ? (deptStudents / deptClasses) : 0;
                  return (
                    <tr key={dept.department_id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-2 text-sm font-medium text-gray-800">{dept.department_name}</td>
                      <td className="px-4 py-2 text-right text-sm text-gray-600">{deptStudents}</td>
                      <td className="px-4 py-2 text-right text-sm text-gray-600">{deptClasses}</td>
                      <td className="px-4 py-2 text-right text-sm font-medium text-gray-800">${deptRevenue.toFixed(2)}</td>
                      <td className="px-4 py-2 text-right text-sm text-gray-600">{avg.toFixed(1)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="font-semibold text-gray-800">Class Report</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Class</th>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Department</th>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Schedule</th>
                  <th className="px-4 py-2 text-right text-xs font-semibold text-gray-500 uppercase">Students</th>
                  <th className="px-4 py-2 text-right text-xs font-semibold text-gray-500 uppercase">Capacity</th>
                  <th className="px-4 py-2 text-right text-xs font-semibold text-gray-500 uppercase">Seats Left</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 bg-white">
                {classes.map((cls) => {
                  const studentCount = enrollments.filter((e) => e.class_id === cls.class_id).length;
                  const capacity = 40;
                  const seatsLeft = Math.max(0, capacity - studentCount);
                  return (
                    <tr key={cls.class_id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-2 text-sm font-medium text-gray-800">{cls.class_name}</td>
                      <td className="px-4 py-2 text-sm text-gray-600">
                        {departments.find((d) => d.department_id === cls.department_id)?.department_name || "N/A"}
                      </td>
                      <td className="px-4 py-2 text-sm text-gray-600">{cls.schedule || "N/A"}</td>
                      <td className="px-4 py-2 text-right text-sm text-gray-600">{studentCount}</td>
                      <td className="px-4 py-2 text-right text-sm text-gray-600">{capacity}</td>
                      <td className={`px-4 py-2 text-right text-sm font-medium ${seatsLeft > 0 ? "text-green-600" : "text-red-600"}`}>
                        {seatsLeft}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Schedule Report */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="font-semibold text-gray-800">Schedule Report</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Course</th>
                <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Class</th>
                <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Lecturer</th>
                <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Room</th>
                <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Day</th>
                <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Start</th>
                <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase">End</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {schedules.map((schedule) => (
                <tr key={schedule.schedule_id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-2 text-sm font-medium text-gray-800">
                    {schedule.Course?.course_code || `Course #${schedule.course_id}`}
                  </td>
                  <td className="px-4 py-2 text-sm text-gray-600">
                    {schedule.Class?.class_name || classes.find((c) => c.class_id === schedule.class_id)?.class_name || `Class #${schedule.class_id}`}
                  </td>
                  <td className="px-4 py-2 text-sm text-gray-600">
                    {schedule.Lecturer ? `${schedule.Lecturer.first_name} ${schedule.Lecturer.last_name}` : `Lecturer #${schedule.lecturer_id}`}
                  </td>
                  <td className="px-4 py-2 text-sm text-gray-600">
                    {schedule.Classroom ? `${schedule.Classroom.building_name} ${schedule.Classroom.room_number}` : `Room #${schedule.classroom_id}`}
                  </td>
                  <td className="px-4 py-2 text-sm text-gray-600">{schedule.day_of_week}</td>
                  <td className="px-4 py-2 text-sm text-gray-600">{schedule.start_time}</td>
                  <td className="px-4 py-2 text-sm text-gray-600">{schedule.end_time}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Revenue Summary & Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
          <h3 className="font-semibold text-gray-800 mb-4">Revenue Summary</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div className="bg-gray-50 rounded-xl p-3 text-center">
              <p className="text-xs text-gray-500">Today</p>
              <p className="text-lg font-bold text-gray-800">$1,250</p>
            </div>
            <div className="bg-gray-50 rounded-xl p-3 text-center">
              <p className="text-xs text-gray-500">This Week</p>
              <p className="text-lg font-bold text-gray-800">$8,450</p>
            </div>
            <div className="bg-gray-50 rounded-xl p-3 text-center">
              <p className="text-xs text-gray-500">This Month</p>
              <p className="text-lg font-bold text-gray-800">$28,400</p>
            </div>
            <div className="bg-gray-50 rounded-xl p-3 text-center">
              <p className="text-xs text-gray-500">This Year</p>
              <p className="text-lg font-bold text-gray-800">$284,500</p>
            </div>
            <div className="bg-gray-50 rounded-xl p-3 text-center">
              <p className="text-xs text-gray-500">Avg Tuition</p>
              <p className="text-lg font-bold text-gray-800">$1,150</p>
            </div>
            <div className="bg-gray-50 rounded-xl p-3 text-center">
              <p className="text-xs text-gray-500">Transactions</p>
              <p className="text-lg font-bold text-gray-800">{payments.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
          <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <Zap className="h-4 w-4 text-amber-500" />
            Recent Activities
          </h3>
          <div className="space-y-3 max-h-64 overflow-y-auto">
            {recentActivities.map((item) => (
              <div key={isEnrollment(item) ? `enrollment-${item.enrollment_id}` : `payment-${item.payment_id}`} className="flex items-start gap-3 pb-3 border-b border-gray-200 last:border-0">
                <div className="mt-0.5">
                  {isEnrollment(item) ? (
                    <UserPlus className="h-4 w-4 text-green-600" />
                  ) : (
                    <DollarSign className="h-4 w-4 text-indigo-600" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-700">
                    {isEnrollment(item)
                      ? `Student enrolled in ${classes.find((c) => c.class_id === item.class_id)?.class_name || "class"}`
                      : `Payment of $${item.amount?.toFixed(2) || "0"} received`}
                  </p>
                  <p className="text-xs text-gray-500">
                    {getActivityDate(item) ? new Date(getActivityDate(item)!).toLocaleString() : "Just now"}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Export Dialog */}
      <ExportDialog isOpen={showExportDialog} onClose={() => setShowExportDialog(false)} />
    </div>
  );
};

// ─── Subcomponents ──────────────────────────────────────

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

const SkeletonCard: React.FC = () => (
  <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm animate-pulse">
    <div className="flex items-start justify-between">
      <div className="space-y-2">
        <div className="h-4 w-20 bg-gray-200 rounded" />
        <div className="h-7 w-24 bg-gray-200 rounded" />
      </div>
      <div className="h-10 w-10 bg-gray-200 rounded-lg" />
    </div>
    <div className="mt-3 h-4 w-32 bg-gray-200 rounded" />
  </div>
);

const SkeletonTable: React.FC = () => (
  <div className="animate-pulse">
    <div className="flex items-center justify-between mb-4">
      <div className="h-6 w-40 bg-gray-200 rounded" />
      <div className="h-8 w-32 bg-gray-200 rounded" />
    </div>
    <div className="space-y-3">
      {[...Array(5)].map((_, i) => (
        <div key={i} className="flex gap-4">
          <div className="h-10 w-10 bg-gray-200 rounded-full" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-3/4 bg-gray-200 rounded" />
            <div className="h-3 w-1/2 bg-gray-200 rounded" />
          </div>
        </div>
      ))}
    </div>
  </div>
);

const ExportDialog: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-bold text-gray-800">Export Report</h3>
          <button onClick={onClose} className="rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors">
            <X className="h-5 w-5" />
          </button>
        </div>
        <p className="text-sm text-gray-500 mb-6">Choose the format to export your report</p>
        <div className="grid grid-cols-3 gap-3">
          <button className="flex flex-col items-center gap-2 rounded-lg border border-gray-200 p-4 hover:border-indigo-400 hover:bg-gray-50 transition-colors">
            <FileText className="h-6 w-6 text-indigo-600" />
            <span className="text-sm font-medium text-gray-700">PDF</span>
          </button>
          <button className="flex flex-col items-center gap-2 rounded-lg border border-gray-200 p-4 hover:border-indigo-400 hover:bg-gray-50 transition-colors">
            <FileSpreadsheet className="h-6 w-6 text-green-600" />
            <span className="text-sm font-medium text-gray-700">Excel</span>
          </button>
          <button className="flex flex-col items-center gap-2 rounded-lg border border-gray-200 p-4 hover:border-indigo-400 hover:bg-gray-50 transition-colors">
            <FileText className="h-6 w-6 text-indigo-600" />
            <span className="text-sm font-medium text-gray-700">CSV</span>
          </button>
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <button onClick={onClose} className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">Cancel</button>
          <button className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 transition-colors">Export</button>
        </div>
      </motion.div>
    </div>
  );
};

export default ReportPage;