// src/pages/PaymentManagement.tsx
import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  DollarSign,
  Search,
  Filter,
  ChevronDown,
  Loader2,
  Eye,
  Edit,
  Trash2,
  Plus,
  X,
  CheckCircle,
  XCircle,
  Clock,
  Calendar,
  Users,
  Building,
  CreditCard,
} from "lucide-react";
import { showAlert, showConfirm } from "../utils/alert";
import request from "../utils/request";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";

// ─── Types ──────────────────────────────────────────────
interface Student {
  student_id: number;
  first_name: string;
  last_name: string;
  student_code: string;
  email: string;
}

interface Department {
  department_id: number;
  department_name: string;
}

interface Payment {
  payment_id: number;
  student_id: number | null;
  department_id: number | null;
  amount: number;
  status: "paid" | "pending" | "failed";
  payment_method: string;
  currency: string;
  description?: string;
  created_at?: string;
  updated_at?: string;
  paid_at?: string;
  Student?: Student;
  Department?: Department;
}

interface PaymentFormData {
  student_id: number | null;
  department_id: number | null;
  amount: number;
  status: "paid" | "pending" | "failed";
  payment_method: string;
  description: string;
}

// ─── Main Component ──────────────────────────────────────
const PaymentManagement: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  // ─── Data state ──────────────────────────────────────
  const [payments, setPayments] = useState<Payment[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);

  // ─── Filter state ────────────────────────────────────
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [departmentFilter, setDepartmentFilter] = useState<number | "all">("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  // ─── Pagination ──────────────────────────────────────
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // ─── Modal state ─────────────────────────────────────
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingPayment, setEditingPayment] = useState<Payment | null>(null);
  const [formData, setFormData] = useState<PaymentFormData>({
    student_id: null,
    department_id: null,
    amount: 0,
    status: "paid",
    payment_method: "cash",
    description: "",
  });
  const [submitting, setSubmitting] = useState(false);

  // ─── Detail modal ─────────────────────────────────────
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);

  // ─── Check role ──────────────────────────────────────
  useEffect(() => {
    const checkRole = async () => {
      try {
        const user = await request<{ role?: string }>("/user", "GET");
        setIsAdmin(user?.role === "admin");
      } catch {
        setIsAdmin(false);
      }
    };
    checkRole();
  }, []);

  // ─── Fetch data ──────────────────────────────────────
  const fetchData = async () => {
    try {
      setLoading(true);
      const [paymentRes, studentRes, deptRes] = await Promise.all([
        request<{ data: Payment[] }>("/payment", "GET"),
        request<{ data: Student[] }>("/student", "GET"),
        request<{ data: Department[] }>("/department", "GET"),
      ]);

      // Build student and department maps
      const studentMap = new Map<number, Student>();
      (studentRes.data || []).forEach((s) => studentMap.set(s.student_id, s));

      const deptMap = new Map<number, Department>();
      (deptRes.data || []).forEach((d) => deptMap.set(d.department_id, d));

      // Enrich payments with student and department data
      const enrichedPayments = (paymentRes.data || []).map((p) => ({
        ...p,
        amount: Number(p.amount) || 0,
        Student: p.student_id ? studentMap.get(p.student_id) : undefined,
        Department: p.department_id ? deptMap.get(p.department_id) : undefined,
      }));

      setPayments(enrichedPayments);
      setStudents(studentRes.data || []);
      setDepartments(deptRes.data || []);
    } catch (error) {
      console.error("Fetch error:", error);
      showAlert("error", t("payment:loadError", "Could not load payment data."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // ─── Filtered payments ─────────────────────────────────
  const filteredPayments = useMemo(() => {
    let result = payments;

    // Search by student name or payment ID
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(
        (p) =>
          String(p.payment_id).includes(term) ||
          (p.Student &&
            `${p.Student.first_name} ${p.Student.last_name}`.toLowerCase().includes(term))
      );
    }

    // Status filter
    if (statusFilter !== "all") {
      result = result.filter((p) => p.status === statusFilter);
    }

    // Department filter
    if (departmentFilter !== "all") {
      result = result.filter((p) => p.department_id === departmentFilter);
    }

    // Date range filter
    if (dateFrom) {
      result = result.filter((p) => p.created_at && p.created_at >= dateFrom);
    }
    if (dateTo) {
      result = result.filter((p) => p.created_at && p.created_at <= dateTo);
    }

    return result;
  }, [payments, searchTerm, statusFilter, departmentFilter, dateFrom, dateTo]);

  // ─── Pagination ──────────────────────────────────────
  const totalPages = Math.ceil(filteredPayments.length / itemsPerPage);
  const paginatedPayments = filteredPayments.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // ─── Stats ────────────────────────────────────────────
  const totalRevenue = payments
    .filter((p) => p.status === "paid")
    .reduce((sum, p) => sum + p.amount, 0);

  const completedPayments = payments.filter((p) => p.status === "paid").length;
  const pendingPayments = payments.filter((p) => p.status === "pending").length;
  const failedPayments = payments.filter((p) => p.status === "failed").length;

  // ─── CRUD handlers ────────────────────────────────────
  const openCreateModal = () => {
    if (!isAdmin) {
      showAlert("warning", t("payment:adminCreateOnly", "Only admins can create payments."));
      return;
    }
    setFormData({
      student_id: students.length > 0 ? students[0].student_id : null,
      department_id: departments.length > 0 ? departments[0].department_id : null,
      amount: 0,
      status: "paid",
      payment_method: "cash",
      description: "",
    });
    setShowCreateModal(true);
  };

  const openEditModal = (payment: Payment) => {
    if (!isAdmin) {
      showAlert("warning", t("payment:adminEditOnly", "Only admins can edit payments."));
      return;
    }
    setEditingPayment(payment);
    setFormData({
      student_id: payment.student_id,
      department_id: payment.department_id,
      amount: payment.amount,
      status: payment.status,
      payment_method: payment.payment_method || "cash",
      description: payment.description || "",
    });
    setShowEditModal(true);
  };

  const openDetailModal = (payment: Payment) => {
    setSelectedPayment(payment);
    setShowDetailModal(true);
  };

  const handleDelete = async (payment: Payment) => {
    if (!isAdmin) {
      showAlert("warning", t("payment:adminDeleteOnly", "Only admins can delete payments."));
      return;
    }
    const confirm = await showConfirm(
      t("payment:deleteConfirmTitle", "Delete Payment"),
      t("payment:deleteConfirmMessage", `Delete payment #${payment.payment_id}? This action cannot be undone.`),
      t("payment:deleteConfirm", "Yes, delete")
    );
    if (!confirm.isConfirmed) return;
    try {
      await request(`/payment/${payment.payment_id}`, "DELETE");
      showAlert("success", t("payment:deleteSuccess", "Payment deleted."));
      fetchData();
    } catch (error: any) {
      showAlert("error", error.message || t("payment:deleteError", "Could not delete payment."));
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        ...formData,
        customer_id: 1, // hardcoded customer ID
        description: formData.description || "Cash payment at university cashier",
      };
      await request("/payment", "POST", payload);
      showAlert("success", t("payment:createSuccess", "Payment created."));
      setShowCreateModal(false);
      fetchData();
    } catch (error: any) {
      showAlert("error", error.message || t("payment:createError", "Could not create payment."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPayment) return;
    setSubmitting(true);
    try {
      const payload = {
        ...formData,
        customer_id: 1,
        description: formData.description || "Updated payment",
      };
      await request(`/payment/${editingPayment.payment_id}`, "PUT", payload);
      showAlert("success", t("payment:updateSuccess", "Payment updated."));
      setShowEditModal(false);
      fetchData();
    } catch (error: any) {
      showAlert("error", error.message || t("payment:updateError", "Could not update payment."));
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const map: Record<string, { bg: string; text: string }> = {
      paid: { bg: "bg-green-100", text: "text-green-800" },
      pending: { bg: "bg-amber-100", text: "text-amber-800" },
      failed: { bg: "bg-red-100", text: "text-red-800" },
    };
    const classes = map[status] || map.pending;
    return `inline-flex rounded-full px-2 py-1 text-xs font-semibold ${classes.bg} ${classes.text}`;
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "paid":
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case "pending":
        return <Clock className="h-4 w-4 text-amber-600" />;
      case "failed":
        return <XCircle className="h-4 w-4 text-red-600" />;
      default:
        return null;
    }
  };

  // ─── Loading state ─────────────────────────────────────
  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  // ─── Render ──────────────────────────────────────────────
  return (
    <div className="space-y-6 p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-indigo-50 rounded-xl">
            <DollarSign className="h-6 w-6 text-indigo-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              {t("payment:title", "Payment Management")}
            </h1>
            <p className="text-sm text-gray-500">
              {isAdmin
                ? t("payment:subtitle", "Manage all payments.")
                : t("payment:viewOnly", "View only mode.")}
            </p>
          </div>
        </div>
        {isAdmin && (
          <button
            onClick={openCreateModal}
            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-md hover:bg-indigo-700 transition-all hover:shadow-lg"
          >
            <Plus className="h-4 w-4" />
            {t("payment:add", "Add Payment")}
          </button>
        )}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label={t("payment:totalRevenue", "Total Revenue")}
          value={`$${totalRevenue.toFixed(2)}`}
          icon={DollarSign}
          color="bg-green-50 text-green-700"
        />
        <StatCard
          label={t("payment:completed", "Completed")}
          value={completedPayments}
          icon={CheckCircle}
          color="bg-emerald-50 text-emerald-700"
        />
        <StatCard
          label={t("payment:pending", "Pending")}
          value={pendingPayments}
          icon={Clock}
          color="bg-amber-50 text-amber-700"
        />
        <StatCard
          label={t("payment:failed", "Failed")}
          value={failedPayments}
          icon={XCircle}
          color="bg-red-50 text-red-700"
        />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-white p-4 shadow-sm border border-gray-200">
        <div className="flex-1 min-w-[180px] relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder={t("payment:search", "Search by student or payment ID...")}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-lg border border-gray-200 pl-10 pr-4 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </div>

        <div className="relative">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none appearance-none pr-8"
          >
            <option value="all">{t("payment:allStatus", "All Status")}</option>
            <option value="paid">{t("payment:paid", "Paid")}</option>
            <option value="pending">{t("payment:pending", "Pending")}</option>
            <option value="failed">{t("payment:failed", "Failed")}</option>
          </select>
          <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
        </div>

        <div className="relative">
          <select
            value={departmentFilter}
            onChange={(e) =>
              setDepartmentFilter(e.target.value === "all" ? "all" : Number(e.target.value))
            }
            className="bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none appearance-none pr-8"
          >
            <option value="all">{t("payment:allDepartments", "All Departments")}</option>
            {departments.map((d) => (
              <option key={d.department_id} value={d.department_id}>
                {d.department_name}
              </option>
            ))}
          </select>
          <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
        </div>

        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-gray-400" />
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="rounded-lg border border-gray-200 px-2 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
          <span className="text-gray-400">–</span>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="rounded-lg border border-gray-200 px-2 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <span className="text-sm text-gray-500 ml-auto">
          {t("payment:showing", "Showing")}{" "}
          <span className="font-medium">{filteredPayments.length}</span>{" "}
          {t("payment:records", "records")}
        </span>
      </div>

      {/* Payments Table */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                  {t("payment:transactionId", "Transaction ID")}
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                  {t("payment:student", "Student")}
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                  {t("payment:department", "Department")}
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                  {t("payment:method", "Method")}
                </th>
                <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-gray-500">
                  {t("payment:amount", "Amount")}
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                  {t("payment:status", "Status")}
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                  {t("payment:date", "Date")}
                </th>
                <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-gray-500">
                  {t("payment:actions", "Actions")}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {paginatedPayments.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-gray-400">
                    {t("payment:noPayments", "No payments found.")}
                  </td>
                </tr>
              ) : (
                paginatedPayments.map((payment) => (
                  <tr
                    key={payment.payment_id}
                    className="hover:bg-gray-50 transition-colors cursor-pointer"
                    onClick={() => openDetailModal(payment)}
                  >
                    <td className="whitespace-nowrap px-4 py-3 text-sm font-mono text-gray-600">
                      #PAY-{String(payment.payment_id).padStart(6, "0")}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm font-medium text-gray-800">
                      {payment.Student
                        ? `${payment.Student.first_name} ${payment.Student.last_name}`
                        : "N/A"}
                      {payment.Student && (
                        <div className="text-xs text-gray-400">
                          {payment.Student.student_code}
                        </div>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-600">
                      {payment.Department?.department_name || "N/A"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-600">
                      <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium">
                        <CreditCard className="h-3 w-3" />
                        {payment.payment_method || "KHQR"}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right text-sm font-medium text-gray-800">
                      ${payment.amount.toFixed(2)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span className={getStatusBadge(payment.status)}>
                        {getStatusIcon(payment.status)}
                        {payment.status.charAt(0).toUpperCase() + payment.status.slice(1)}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-600">
                      {payment.created_at
                        ? new Date(payment.created_at).toLocaleDateString()
                        : "N/A"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-center">
                      <div
                        className="flex items-center justify-center gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          onClick={() => openDetailModal(payment)}
                          className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-gray-100 rounded-lg transition-colors"
                          title={t("payment:view", "View")}
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        {isAdmin && (
                          <>
                            <button
                              onClick={() => openEditModal(payment)}
                              className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-gray-100 rounded-lg transition-colors"
                              title={t("payment:edit", "Edit")}
                            >
                              <Edit className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(payment)}
                              className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-gray-100 rounded-lg transition-colors"
                              title={t("payment:delete", "Delete")}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-gray-200 bg-gray-50 px-6 py-3">
            <div className="text-sm text-gray-500">
              {t("payment:showing", "Showing")}{" "}
              <span className="font-medium">
                {(currentPage - 1) * itemsPerPage + 1}
              </span>{" "}
              {t("payment:to", "to")}{" "}
              <span className="font-medium">
                {Math.min(currentPage * itemsPerPage, filteredPayments.length)}
              </span>{" "}
              {t("payment:of", "of")}{" "}
              <span className="font-medium">{filteredPayments.length}</span>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
                className="rounded border border-gray-300 px-3 py-1 text-sm text-gray-600 hover:bg-gray-100 disabled:opacity-50"
              >
                {t("payment:previous", "Previous")}
              </button>
              <span className="px-3 py-1 text-sm text-gray-600">
                {currentPage} / {totalPages}
              </span>
              <button
                onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages}
                className="rounded border border-gray-300 px-3 py-1 text-sm text-gray-600 hover:bg-gray-100 disabled:opacity-50"
              >
                {t("payment:next", "Next")}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ─── Create Modal ────────────────────────────────── */}
      {showCreateModal && (
        <PaymentModal
          title={t("payment:add", "Add Payment")}
          formData={formData}
          setFormData={setFormData}
          students={students}
          departments={departments}
          submitting={submitting}
          onSubmit={handleCreateSubmit}
          onClose={() => setShowCreateModal(false)}
          t={t}
        />
      )}

      {/* ─── Edit Modal ──────────────────────────────────── */}
      {showEditModal && editingPayment && (
        <PaymentModal
          title={t("payment:edit", "Edit Payment")}
          formData={formData}
          setFormData={setFormData}
          students={students}
          departments={departments}
          submitting={submitting}
          onSubmit={handleEditSubmit}
          onClose={() => setShowEditModal(false)}
          isEdit
          t={t}
        />
      )}

      {/* ─── Detail Modal ────────────────────────────────── */}
      {showDetailModal && selectedPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-8 shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 pb-4 mb-4">
              <h2 className="text-2xl font-bold text-gray-800">
                {t("payment:paymentDetails", "Payment Details")}
              </h2>
              <button
                onClick={() => setShowDetailModal(false)}
                className="rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between py-2 border-b border-gray-50">
                <span className="text-gray-500">{t("payment:transactionId", "Transaction ID")}</span>
                <span className="font-medium text-gray-800">
                  #PAY-{String(selectedPayment.payment_id).padStart(6, "0")}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-gray-50">
                <span className="text-gray-500">{t("payment:student", "Student")}</span>
                <span className="font-medium text-gray-800">
                  {selectedPayment.Student
                    ? `${selectedPayment.Student.first_name} ${selectedPayment.Student.last_name}`
                    : "N/A"}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-gray-50">
                <span className="text-gray-500">{t("payment:department", "Department")}</span>
                <span className="font-medium text-gray-800">
                  {selectedPayment.Department?.department_name || "N/A"}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-gray-50">
                <span className="text-gray-500">{t("payment:method", "Method")}</span>
                <span className="font-medium text-gray-800">
                  {selectedPayment.payment_method || "KHQR"}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-gray-50">
                <span className="text-gray-500">{t("payment:amount", "Amount")}</span>
                <span className="font-medium text-gray-800">
                  ${selectedPayment.amount.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-gray-50">
                <span className="text-gray-500">{t("payment:status", "Status")}</span>
                <span className={getStatusBadge(selectedPayment.status)}>
                  {getStatusIcon(selectedPayment.status)}
                  {selectedPayment.status.charAt(0).toUpperCase() + selectedPayment.status.slice(1)}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-gray-50">
                <span className="text-gray-500">{t("payment:date", "Date")}</span>
                <span className="font-medium text-gray-800">
                  {selectedPayment.created_at
                    ? new Date(selectedPayment.created_at).toLocaleString()
                    : "N/A"}
                </span>
              </div>
              {selectedPayment.description && (
                <div className="flex justify-between py-2">
                  <span className="text-gray-500">{t("payment:description", "Description")}</span>
                  <span className="font-medium text-gray-800 max-w-[60%] text-right">
                    {selectedPayment.description}
                  </span>
                </div>
              )}
            </div>
            <div className="mt-6 flex justify-end gap-3 border-t border-gray-100 pt-6">
              {isAdmin && (
                <>
                  <button
                    onClick={() => {
                      setShowDetailModal(false);
                      openEditModal(selectedPayment);
                    }}
                    className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 transition"
                  >
                    {t("payment:edit", "Edit")}
                  </button>
                  <button
                    onClick={() => {
                      setShowDetailModal(false);
                      handleDelete(selectedPayment);
                    }}
                    className="rounded-lg bg-red-50 px-5 py-2.5 text-sm font-medium text-red-600 hover:bg-red-100 transition"
                  >
                    {t("payment:delete", "Delete")}
                  </button>
                </>
              )}
              <button
                onClick={() => setShowDetailModal(false)}
                className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition"
              >
                {t("payment:close", "Close")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── Stat Card ──────────────────────────────────────────
const StatCard: React.FC<{
  label: string;
  value: string | number;
  icon: React.ElementType;
  color: string;
}> = ({ label, value, icon: Icon, color }) => (
  <div className={`rounded-2xl p-6 shadow-sm border border-gray-100 ${color}`}>
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm font-medium text-gray-500">{label}</p>
        <p className="mt-1 text-3xl font-bold text-gray-800">{value}</p>
      </div>
      <div className="p-2 bg-white/60 rounded-full">
        <Icon className="h-6 w-6" />
      </div>
    </div>
  </div>
);

// ─── Payment Modal ──────────────────────────────────────
interface PaymentModalProps {
  title: string;
  formData: PaymentFormData;
  setFormData: React.Dispatch<React.SetStateAction<PaymentFormData>>;
  students: Student[];
  departments: Department[];
  submitting: boolean;
  onSubmit: (e: React.FormEvent) => Promise<void>;
  onClose: () => void;
  isEdit?: boolean;
  t: TFunction;
}

const PaymentModal: React.FC<PaymentModalProps> = ({
  title,
  formData,
  setFormData,
  students,
  departments,
  submitting,
  onSubmit,
  onClose,
  isEdit,
  t,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl bg-white p-8 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="mb-6 flex items-center justify-between border-b border-gray-100 pb-4">
          <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
            {isEdit ? <Edit className="h-5 w-5 text-indigo-600" /> : <Plus className="h-5 w-5 text-indigo-600" />}
            {title}
          </h3>
          <button
            onClick={onClose}
            className="rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={onSubmit}>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">
                {t("payment:student", "Student")}
              </label>
              <select
                required
                value={formData.student_id || ""}
                onChange={(e) =>
                  setFormData({ ...formData, student_id: Number(e.target.value) || null })
                }
                disabled={isEdit}
                className={`mt-1 w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-500 focus:outline-none ${
                  isEdit ? "bg-gray-100 cursor-not-allowed" : ""
                }`}
              >
                <option value="">{t("payment:selectStudent", "Select Student")}</option>
                {students.map((s) => (
                  <option key={s.student_id} value={s.student_id}>
                    {s.first_name} {s.last_name} ({s.student_code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">
                {t("payment:department", "Department")}
              </label>
              <select
                required
                value={formData.department_id || ""}
                onChange={(e) =>
                  setFormData({ ...formData, department_id: Number(e.target.value) || null })
                }
                className="mt-1 w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-500 focus:outline-none"
              >
                <option value="">{t("payment:selectDepartment", "Select Department")}</option>
                {departments.map((d) => (
                  <option key={d.department_id} value={d.department_id}>
                    {d.department_name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">
                {t("payment:amount", "Amount")} ($)
              </label>
              <input
                type="number"
                required
                min="0"
                step="0.01"
                value={formData.amount}
                onChange={(e) =>
                  setFormData({ ...formData, amount: Number(e.target.value) })
                }
                className="mt-1 w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-500 focus:outline-none"
                placeholder="0.00"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">
                {t("payment:status", "Status")}
              </label>
              <select
                value={formData.status}
                onChange={(e) =>
                  setFormData({ ...formData, status: e.target.value as any })
                }
                className="mt-1 w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-500 focus:outline-none"
              >
                <option value="paid">{t("payment:paid", "Paid")}</option>
                <option value="pending">{t("payment:pending", "Pending")}</option>
                <option value="failed">{t("payment:failed", "Failed")}</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">
                {t("payment:method", "Payment Method")}
              </label>
              <select
                value={formData.payment_method}
                onChange={(e) =>
                  setFormData({ ...formData, payment_method: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-500 focus:outline-none"
              >
                <option value="cash">{t("payment:cash", "Cash")}</option>
                <option value="khqr">{t("payment:khqr", "KHQR")}</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">
                {t("payment:description", "Description")}
              </label>
              <textarea
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                rows={2}
                className="mt-1 w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-500 focus:outline-none resize-none"
                placeholder={t("payment:descriptionPlaceholder", "Payment description (optional)")}
              />
            </div>
          </div>

          <div className="mt-8 flex justify-end gap-3 border-t border-gray-100 pt-6">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              {t("payment:cancel", "Cancel")}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-medium text-white shadow-md hover:bg-indigo-700 disabled:opacity-70 transition-colors flex items-center gap-2"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting ? t("common:saving", "Saving...") : isEdit ? t("common:update", "Update") : t("common:create", "Create")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PaymentManagement;
