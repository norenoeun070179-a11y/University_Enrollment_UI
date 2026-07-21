// src/pages/EnrollmentSpp.tsx
import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  ChevronLeft,
  Search,
  User,
  School,
  CreditCard,
  Loader2,
  CheckCircle,
  XCircle,
  QrCode,
  Edit,
  Trash2,
  Filter,
  X,
  DollarSign,
  Settings,
  AlertCircle,
  Users,
} from "lucide-react";
import { showAlert, showConfirm } from "../../utils/alert";
import request from "../../utils/request";
import { QRCodeSVG } from "qrcode.react";

// ─── Types (same as before) ──────────────────────────────
interface Student {
  student_id: number;
  student_code: string;
  first_name: string;
  last_name: string;
  email: string;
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

interface PaymentData {
  payment_id: number;
  amount: number;
  qr_code: string;
  qr_image: string;
  qr_md5: string;
  expires_at: string;
}

interface EnrollmentPayload {
  student_id: number;
  class_id: number;
  department_id: number;
  payment_id: number;
  year: number;
  enrollment_date: string;
  status: string;
}

interface EnrollmentRecord {
  enrollment_id: number;
  student_id: number;
  class_id: number;
  department_id: number;
  payment_id: number;
  year: number;
  semester: string;
  status: string;
  enrollment_date?: string;
}

interface Setting {
  max_student_per_class: number;
  max_enrollment_per_student: number;
}

interface EnrollmentView {
  enrollment_id: number;
  student: Student | null;
  class: Class | null;
  department: Department | null;
  payment_id: number;
  status: string;
  year: number;
  semester: string;
}

const HARDCODED_CUSTOMER_ID = 1;

// ─── Main Component ──────────────────────────────────────
const EnrollmentSpp: React.FC = () => {
  const navigate = useNavigate();

  // ─── Data state ──────────────────────────────────────
  const [students, setStudents] = useState<Student[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [enrollments, setEnrollments] = useState<EnrollmentRecord[]>([]);
  const [settings, setSettings] = useState<Setting | null>(null);
  const [loading, setLoading] = useState(true);

  // ─── Tab state ──────────────────────────────────────
  const [activeTab, setActiveTab] = useState<"new" | "existing">("new");

  // ─── Enrollment list state ──────────────────────────
  const [enrollmentDeptFilter, setEnrollmentDeptFilter] = useState<number | "">("");
  const [enrollmentStatusFilter, setEnrollmentStatusFilter] = useState<"all" | "active" | "graduated" | "on Leave">("all");
  const [enrollmentSearchTerm, setEnrollmentSearchTerm] = useState("");
  const [enrollmentClassFilter, setEnrollmentClassFilter] = useState<number | "">("");
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingEnrollment, setEditingEnrollment] = useState<EnrollmentView | null>(null);
  const [editFormData, setEditFormData] = useState<{
    class_id: number;
    department_id: number;
    status: string;
  }>({
    class_id: 0,
    department_id: 0,
    status: "active",
  });
  const [submitting, setSubmitting] = useState(false);

  // ─── Form state ──────────────────────────────────────
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [departmentId, setDepartmentId] = useState<number | "">("");
  const [classId, setClassId] = useState<number | "">("");
  const [paymentMethod, setPaymentMethod] = useState<"khqr" | "cash">("khqr");

  // ─── Payment state ──────────────────────────────────
  const [paymentData, setPaymentData] = useState<PaymentData | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<"idle" | "pending" | "paid" | "failed">("idle");
  const [countdown, setCountdown] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [submittingEnrollment, setSubmittingEnrollment] = useState(false);

  // ─── Fetch data ──────────────────────────────────────
  const fetchData = async () => {
    try {
      setLoading(true);
      const [studentRes, deptRes, classRes, enrollRes, settingRes] = await Promise.all([
        request<{ data: Student[] }>("/student", "GET"),
        request<{ data: Department[] }>("/department", "GET"),
        request<{ data: Class[] }>("/class", "GET"),
        request<{ data: EnrollmentRecord[] }>("/enroll", "GET"),
        request<{ data: Setting }>("/setting", "GET"),
      ]);

      setStudents(studentRes.data || []);
      setDepartments(deptRes.data || []);
      setClasses(classRes.data || []);
      setEnrollments(enrollRes.data || []);
      setSettings({
        max_student_per_class: settingRes.data?.max_student_per_class || 50,
        max_enrollment_per_student: 2,
      });
    } catch (error) {
      console.error("Fetch error:", error);
      showAlert("error", "Could not load data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // ─── Helper: class full check ──────────────────────────
  const getClassEnrollmentCount = (classId: number) => {
    return enrollments.filter((e) => e.class_id === classId).length;
  };

  const isClassFull = (classId: number) => {
    const count = getClassEnrollmentCount(classId);
    const max = settings?.max_student_per_class || 50;
    return count >= max;
  };

  // ─── Build enrollment views ──────────────────────────
  const enrollmentViews = useMemo(() => {
    const studentMap = new Map<number, Student>();
    students.forEach((s) => studentMap.set(s.student_id, s));

    const classMap = new Map<number, Class>();
    classes.forEach((c) => classMap.set(c.class_id, c));

    const deptMap = new Map<number, Department>();
    departments.forEach((d) => deptMap.set(d.department_id, d));

    return enrollments.map((e) => ({
      enrollment_id: e.enrollment_id,
      student: studentMap.get(e.student_id) || null,
      class: classMap.get(e.class_id) || null,
      department: deptMap.get(e.department_id) || null,
      payment_id: e.payment_id,
      status: e.status,
      year: e.year || (classMap.get(e.class_id)?.year || 0),
      semester: e.semester || (classMap.get(e.class_id)?.semester || ""),
    }));
  }, [enrollments, students, classes, departments]);

  // ─── Filter enrollments ──────────────────────────────
  const availableClassesForEnrollmentFilter = useMemo(() => {
    if (enrollmentDeptFilter === "") return classes;
    return classes.filter((c) => c.department_id === enrollmentDeptFilter);
  }, [classes, enrollmentDeptFilter]);

  const filteredEnrollments = useMemo(() => {
    let result = enrollmentViews;

    if (enrollmentDeptFilter !== "") {
      result = result.filter((e) => e.department?.department_id === enrollmentDeptFilter);
    }
    if (enrollmentClassFilter !== "") {
      result = result.filter((e) => e.class?.class_id === enrollmentClassFilter);
    }
    if (enrollmentStatusFilter !== "all") {
      result = result.filter((e) => e.status === enrollmentStatusFilter);
    }
    if (enrollmentSearchTerm.trim() !== "") {
      const term = enrollmentSearchTerm.toLowerCase().trim();
      result = result.filter((e) => {
        const fullName = `${e.student?.first_name || ""} ${e.student?.last_name || ""}`.toLowerCase();
        return fullName.includes(term) || (e.student?.student_code || "").toLowerCase().includes(term);
      });
    }
    return result;
  }, [
    enrollmentViews,
    enrollmentDeptFilter,
    enrollmentClassFilter,
    enrollmentStatusFilter,
    enrollmentSearchTerm,
  ]);

  // ─── Clear filters ──────────────────────────────────
  const clearEnrollmentFilters = () => {
    setEnrollmentDeptFilter("");
    setEnrollmentClassFilter("");
    setEnrollmentStatusFilter("all");
    setEnrollmentSearchTerm("");
  };

  // ─── Payment polling (KHQR only) ──────────────────────
  useEffect(() => {
    if (paymentStatus !== "pending" || !paymentData || paymentMethod !== "khqr") return;

    const interval = setInterval(async () => {
      try {
        const res = await request(`/api/check/${paymentData.payment_id}`, "POST", {
          qr_md5: paymentData.qr_md5,
        });
        if (res.success) {
          setPaymentStatus("paid");
          clearInterval(interval);
          await handleCreateEnrollment(paymentData.payment_id);
        }
      } catch {
        // ignore – payment not confirmed yet
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [paymentStatus, paymentData, paymentMethod]);

  // ─── Countdown timer (KHQR only) ──────────────────────
  useEffect(() => {
    if (!paymentData || paymentStatus !== "pending" || paymentMethod !== "khqr") return;

    const updateCountdown = () => {
      const now = Date.now();
      const expiration = new Date(paymentData.expires_at).getTime();
      const remaining = expiration - now;
      if (remaining <= 0) {
        setCountdown("00:00");
        setPaymentStatus("failed");
        showAlert("warning", "QR code expired. Please generate a new one.");
        return;
      }
      const mins = Math.floor(remaining / 60000);
      const secs = Math.floor((remaining % 60000) / 1000);
      setCountdown(`${mins}:${secs.toString().padStart(2, "0")}`);
    };

    updateCountdown();
    const timer = setInterval(updateCountdown, 1000);
    return () => clearInterval(timer);
  }, [paymentData, paymentStatus, paymentMethod]);

  // ─── Filter students for "New" tab ──────────────────
  const enrolledStudentIds = useMemo(
    () => new Set(enrollments.map((e) => e.student_id)),
    [enrollments]
  );
  const notEnrolledStudents = useMemo(
    () => students.filter((s) => !enrolledStudentIds.has(s.student_id)),
    [students, enrolledStudentIds]
  );

  const filteredNewStudents = useMemo(() => {
    if (!searchTerm) return notEnrolledStudents;
    const term = searchTerm.toLowerCase();
    return notEnrolledStudents.filter(
      (s) =>
        s.first_name.toLowerCase().includes(term) ||
        s.last_name.toLowerCase().includes(term) ||
        s.student_code.toLowerCase().includes(term) ||
        s.email.toLowerCase().includes(term)
    );
  }, [notEnrolledStudents, searchTerm]);

  // ─── Filter students for "Existing" tab ──────────────
  const getStudentEnrollments = (studentId: number) => {
    return enrollmentViews.filter((e) => e.student?.student_id === studentId);
  };

  const getStudentEnrollmentInfo = (studentId: number) => {
    const enrolls = getStudentEnrollments(studentId);
    const departmentIds = new Set(enrolls.map((e) => e.department?.department_id).filter(Boolean) as number[]);
    return {
      enrolls,
      departmentIds,
      count: enrolls.length,
      maxAllowed: settings?.max_enrollment_per_student || 2,
    };
  };

  const existingStudentsWithRoom = useMemo(() => {
    return students.filter((s) => {
      const info = getStudentEnrollmentInfo(s.student_id);
      return info.count > 0 && info.count < info.maxAllowed;
    });
  }, [students, enrollmentViews]);

  const filteredExistingStudents = useMemo(() => {
    if (!searchTerm) return existingStudentsWithRoom;
    const term = searchTerm.toLowerCase();
    return existingStudentsWithRoom.filter(
      (s) =>
        s.first_name.toLowerCase().includes(term) ||
        s.last_name.toLowerCase().includes(term) ||
        s.student_code.toLowerCase().includes(term) ||
        s.email.toLowerCase().includes(term)
    );
  }, [existingStudentsWithRoom, searchTerm]);

  // ─── Filtered classes for the form (by department) ──
  const filteredClasses = classes.filter(
    (c) => c.department_id === Number(departmentId)
  );

  // ─── Student enrollment info for selected student ───
  const studentEnrollmentInfo = useMemo(() => {
    if (!selectedStudent) return null;
    return getStudentEnrollmentInfo(selectedStudent.student_id);
  }, [selectedStudent, enrollmentViews]);

  // ─── Check if class is blocked for this student ──────
  const isClassBlocked = (classItem: Class) => {
    if (!studentEnrollmentInfo) return false;
    const { departmentIds, count, maxAllowed } = studentEnrollmentInfo;

    if (count >= maxAllowed) return true;
    if (departmentIds.has(classItem.department_id)) return true;
    return false;
  };

  const getClassBlockReason = (classItem: Class) => {
    if (!studentEnrollmentInfo) return "";
    const { departmentIds, count, maxAllowed } = studentEnrollmentInfo;

    if (count >= maxAllowed) return `Student already enrolled in ${count} departments (max ${maxAllowed})`;
    if (departmentIds.has(classItem.department_id)) return "Already enrolled in this department";
    return "";
  };

  // ─── Generate payment ──────────────────────────────
  const handleGeneratePayment = async () => {
    if (!selectedStudent) {
      showAlert("warning", "Please select a student.");
      return;
    }
    if (!departmentId) {
      showAlert("warning", "Please select a department.");
      return;
    }
    if (!classId) {
      showAlert("warning", "Please select a class.");
      return;
    }

    if (isClassFull(Number(classId))) {
      showAlert("warning", "This class is full. Please select another class.");
      return;
    }

    // Check if student already has this department
    const classObj = classes.find((c) => c.class_id === Number(classId));
    if (!classObj) {
      showAlert("error", "Selected class not found.");
      return;
    }
    if (isClassBlocked(classObj)) {
      showAlert("warning", getClassBlockReason(classObj) || "This class is not available for this student.");
      return;
    }

    setGenerating(true);
    try {
      if (paymentMethod === "khqr") {
        const payload = {
          student_id: selectedStudent.student_id,
          department_id: Number(departmentId),
          customer_id: HARDCODED_CUSTOMER_ID,
        };
        const res = await request<{ data: PaymentData }>("/api/khqr", "POST", payload);
        const data = res.data;
        setPaymentData(data);
        setPaymentStatus("pending");
        showAlert("info", "Payment generated. Please scan the QR code.");
      } else {
        const payload = {
          customer_id: HARDCODED_CUSTOMER_ID,
          student_id: selectedStudent.student_id,
          department_id: Number(departmentId),
          description: "Cash payment at university cashier",
        };
        const cashRes = await request<{ data: { payment_id: number } }>("/payment", "POST", payload);
        const paymentId = cashRes.data.payment_id;
        await handleCreateEnrollment(paymentId);
      }
    } catch (error: any) {
      showAlert("error", error.message || "Failed to process payment.");
    } finally {
      setGenerating(false);
    }
  };

  // ─── Create enrollment after payment ──────────────
  const handleCreateEnrollment = async (paymentId: number) => {
    if (!selectedStudent || !classId || !departmentId) {
      showAlert("error", "Missing enrollment data.");
      return;
    }

    if (isClassFull(Number(classId))) {
      showAlert("error", "This class is now full. Enrollment cannot be completed.");
      setPaymentStatus("idle");
      setPaymentData(null);
      return;
    }

    const selectedClass = classes.find((c) => c.class_id === Number(classId));
    if (!selectedClass) {
      showAlert("error", "Selected class not found.");
      return;
    }

    setSubmittingEnrollment(true);
    try {
      const payload: EnrollmentPayload = {
        student_id: selectedStudent.student_id,
        class_id: Number(classId),
        department_id: Number(departmentId),
        payment_id: paymentId,
        year: selectedClass.year,
        enrollment_date: new Date().toISOString().split("T")[0],
        status: "active",
      };
      await request("/enroll", "POST", payload);
      showAlert("success", "Enrollment created successfully!");
      await fetchData();
      setPaymentStatus("idle");
      setPaymentData(null);
      setSelectedStudent(null);
      setDepartmentId("");
      setClassId("");
      setSearchTerm("");
    } catch (error: any) {
      showAlert("error", error.message || "Enrollment failed.");
      setPaymentStatus("idle");
    } finally {
      setSubmittingEnrollment(false);
    }
  };

  // ─── Reset payment state ──────────────────────────
  const resetPayment = () => {
    setPaymentData(null);
    setPaymentStatus("idle");
    setCountdown(null);
  };

  // ─── Edit/Delete handlers ──────────────────────────
  const openEditModal = (enrollment: EnrollmentView) => {
    setEditingEnrollment(enrollment);
    setEditFormData({
      class_id: enrollment.class?.class_id || 0,
      department_id: enrollment.department?.department_id || 0,
      status: enrollment.status,
    });
    setShowEditModal(true);
  };

  const handleEditChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const { name, value } = e.target;
    setEditFormData((prev) => ({
      ...prev,
      [name]: value === "" ? 0 : Number(value),
    }));
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEnrollment) return;
    setSubmitting(true);
    try {
      const payload = {
        student_id: editingEnrollment.student?.student_id,
        class_id: editFormData.class_id,
        department_id: editFormData.department_id,
        status: editFormData.status,
        payment_id: editingEnrollment.payment_id,
        enrollment_date: new Date().toISOString().split("T")[0],
      };
      await request(`/enroll/${editingEnrollment.enrollment_id}`, "PUT", payload);
      showAlert("success", "Enrollment updated.");
      setShowEditModal(false);
      await fetchData();
    } catch (error: any) {
      showAlert("error", error.message || "Update failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (enrollment: EnrollmentView) => {
    const confirm = await showConfirm(
      "Delete Enrollment",
      `Delete enrollment for ${enrollment.student?.first_name} ${enrollment.student?.last_name}? This will also delete the associated payment.`,
      "Yes, delete"
    );
    if (!confirm.isConfirmed) return;
    try {
      await request(`/enroll/${enrollment.enrollment_id}`, "DELETE");
      showAlert("success", "Enrollment deleted.");
      await fetchData();
    } catch (error: any) {
      showAlert("error", error.message || "Could not delete enrollment.");
    }
  };

  // ─── Helper: filter classes for edit modal ──────────
  const classesForEdit = useMemo(() => {
    if (editFormData.department_id === 0) return classes;
    return classes.filter((c) => c.department_id === editFormData.department_id);
  }, [classes, editFormData.department_id]);

  // ─── Render ──────────────────────────────────────
  const selectedClass = classId === "" ? undefined : classes.find((c) => c.class_id === Number(classId));

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  return (
    <div className="max-w mx-auto p-6">
      {/* Back button */}
      <button
        onClick={() => navigate("/enrollments")}
        className="mb-6 flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
      >
        <ChevronLeft className="h-4 w-4" /> Back
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* ─── Left column: New Enrollment ────────────── */}
        <div className="lg:col-span-2 space-y-6">
          {/* ─── Tabs ────────────────────────────────── */}
          <div className="border-b border-gray-200">
            <nav className="flex gap-6" aria-label="Tabs">
              <button
                onClick={() => {
                  setActiveTab("new");
                  setSelectedStudent(null);
                  setDepartmentId("");
                  setClassId("");
                  setSearchTerm("");
                }}
                className={`py-3 px-1 text-sm font-medium border-b-2 transition ${
                  activeTab === "new"
                    ? "border-indigo-600 text-indigo-600"
                    : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                }`}
              >
                <User className="inline h-4 w-4 mr-2" />
                New Student
              </button>
              <button
                onClick={() => {
                  setActiveTab("existing");
                  setSelectedStudent(null);
                  setDepartmentId("");
                  setClassId("");
                  setSearchTerm("");
                }}
                className={`py-3 px-1 text-sm font-medium border-b-2 transition ${
                  activeTab === "existing"
                    ? "border-indigo-600 text-indigo-600"
                    : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                }`}
              >
                <Users className="inline h-4 w-4 mr-2" />
                Existing Student (Add Department)
              </button>
            </nav>
          </div>

          {/* ─── Student Selection ────────────────────── */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
            <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
              {activeTab === "new" ? (
                <>
                  <User className="h-5 w-5 text-indigo-600" />
                  Select Student (Not Yet Enrolled)
                </>
              ) : (
                <span>
                  <Users className="h-5 w-5 text-indigo-600" />
                  {/* Select Student (Enrolled, < 3 departments) */}
                </span>
              )}
            </h2>

            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search by name, code, or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full rounded-lg border border-gray-200 pl-10 pr-4 py-2.5 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-80 overflow-y-auto">
              {(activeTab === "new" ? filteredNewStudents : filteredExistingStudents).length === 0 ? (
                <div className="col-span-2 text-center text-gray-400 py-8">
                  {activeTab === "new" ? "No new students found." : "No existing students with room for more enrollments."}
                </div>
              ) : (
                (activeTab === "new" ? filteredNewStudents : filteredExistingStudents).map((student) => {
                  const info = getStudentEnrollmentInfo(student.student_id);
                  return (
                    <div
                      key={student.student_id}
                      onClick={() => setSelectedStudent(student)}
                      className={`cursor-pointer rounded-xl border-2 p-4 transition-all ${
                        selectedStudent?.student_id === student.student_id
                          ? "border-indigo-500 bg-indigo-50 shadow-md"
                          : "border-gray-200 hover:border-indigo-300 hover:bg-gray-50"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-sm">
                          {student.first_name[0]}{student.last_name[0]}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-gray-800 truncate">
                            {student.first_name} {student.last_name}
                          </p>
                          <p className="text-xs text-gray-500">{student.email}</p>
                          {activeTab === "existing" && info && (
                            <p className="text-xs text-gray-400">
                              {info.count} / {info.maxAllowed} departments
                            </p>
                          )}
                        </div>
                        {selectedStudent?.student_id === student.student_id && (
                          <CheckCircle className="h-5 w-5 text-indigo-600" />
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* ─── Student's current enrollments summary ─── */}
            {selectedStudent && studentEnrollmentInfo && (
              <div className="mt-4 p-4 bg-gray-50 rounded-xl border border-gray-200">
                <h4 className="text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-indigo-600" />
                  Current Enrollments ({studentEnrollmentInfo.count} / {studentEnrollmentInfo.maxAllowed} max)
                </h4>
                {studentEnrollmentInfo.enrolls.length === 0 ? (
                  <p className="text-xs text-gray-500">No existing enrollments.</p>
                ) : (
                  <ul className="text-xs text-gray-600 space-y-1">
                    {studentEnrollmentInfo.enrolls.map((e) => (
                      <li key={e.enrollment_id} className="flex justify-between">
                        <span>
                          {e.department?.department_name} – {e.class?.class_name}
                        </span>
                        <span className="text-gray-400">
                          {e.class?.schedule || "N/A"} · {e.status}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                {studentEnrollmentInfo.count >= studentEnrollmentInfo.maxAllowed && (
                  <p className="text-red-500 text-xs mt-2 font-medium">
                    ⚠️ Student has reached the maximum number of enrollments ({studentEnrollmentInfo.maxAllowed}).
                  </p>
                )}
              </div>
            )}
          </div>

          {/* ─── Department & Class ──────────────────── */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <School className="h-5 w-5 text-indigo-600" />
              Academic Details
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Department *
                </label>
                <select
                  value={departmentId}
                  onChange={(e) => {
                    setDepartmentId(Number(e.target.value));
                    setClassId("");
                  }}
                  className="w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="">Select department</option>
                  {departments.map((d) => (
                    <option key={d.department_id} value={d.department_id}>
                      {d.department_name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Class *
                </label>
                <select
                  value={classId}
                  onChange={(e) => setClassId(e.target.value === "" ? "" : Number(e.target.value))}
                  disabled={!departmentId || !selectedStudent}
                  className="w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-500 focus:outline-none disabled:bg-gray-100"
                >
                  <option value="">Select class</option>
                  {filteredClasses.map((c) => {
                    const count = getClassEnrollmentCount(c.class_id);
                    const max = settings?.max_student_per_class || 50;
                    const full = count >= max;
                    const blocked = Boolean(selectedStudent && isClassBlocked(c));
                    const blockReason = selectedStudent ? getClassBlockReason(c) : "";
                    return (
                      <option
                        key={c.class_id}
                        value={c.class_id}
                        disabled={full || blocked}
                        className={full || blocked ? "text-red-500" : ""}
                      >
                        {c.class_name} · {c.semester} · year {c.year} · {c.schedule || "TBA"}
                        {full ? ` 🔴 FULL (${count}/${max})` : ` (${count}/${max})`}
                        {blocked && !full && ` 🚫 ${blockReason}`}
                      </option>
                    );
                  })}
                </select>
                {classId !== "" && isClassFull(Number(classId)) && (
                  <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                    ⚠️ This class is full. Please select another class.
                  </p>
                )}
                {selectedStudent && selectedClass && isClassBlocked(selectedClass) && (
                  <p className="text-red-500 text-xs mt-1">
                    ⚠️ {getClassBlockReason(selectedClass)}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* ─── Payment Method & Generate button ──────── */}
          <div className="space-y-4">
            <div className="flex items-center gap-6 bg-gray-50 p-3 rounded-xl">
              <span className="text-sm font-medium text-gray-700">Payment Method:</span>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="paymentMethod"
                  value="khqr"
                  checked={paymentMethod === "khqr"}
                  onChange={() => setPaymentMethod("khqr")}
                  className="h-4 w-4 text-indigo-600 focus:ring-indigo-500"
                />
                <span className="text-sm">KHQR (Bakong)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="paymentMethod"
                  value="cash"
                  checked={paymentMethod === "cash"}
                  onChange={() => setPaymentMethod("cash")}
                  className="h-4 w-4 text-indigo-600 focus:ring-indigo-500"
                />
                <span className="text-sm">Cash</span>
              </label>
            </div>

            <button
              onClick={handleGeneratePayment}
              disabled={
                generating ||
                !selectedStudent ||
                !departmentId ||
                classId === "" ||
                paymentStatus === "pending" ||
                (typeof classId === "number" && isClassFull(classId)) ||
                (selectedStudent && selectedClass && isClassBlocked(selectedClass))
              }
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-6 py-3 text-sm font-medium text-white shadow-md hover:bg-indigo-700 disabled:opacity-50 transition-all hover:shadow-lg"
            >
              {generating ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : paymentMethod === "khqr" ? (
                <CreditCard className="h-5 w-5" />
              ) : (
                <DollarSign className="h-5 w-5" />
              )}
              {generating
                ? "Processing..."
                : paymentMethod === "khqr"
                ? "Generate KHQR Payment"
                : "Pay with Cash"}
            </button>
          </div>
        </div>

        {/* ─── Right column: Payment status & Enrollments ─── */}
        <div className="lg:col-span-1">
          {paymentMethod === "khqr" && (
            <div className="sticky top-20 bg-white rounded-2xl shadow-sm border border-gray-200 p-6 mb-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-indigo-600" />
                Payment Status
              </h3>
              {paymentStatus === "idle" ? (
                <div className="text-center py-8 text-gray-400">
                  <QrCode className="h-12 w-12 mx-auto mb-3 opacity-50" />
                  <p>No payment generated yet.</p>
                  <p className="text-sm mt-1">Complete the form and click generate.</p>
                </div>
              ) : paymentStatus === "pending" ? (
                <div className="space-y-4">
                  <div className="bg-gray-50 rounded-xl p-4 space-y-2">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Amount</span>
                      <span className="font-bold text-gray-800">
                        ${Number(paymentData?.amount).toFixed(2)} USD
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Order ID</span>
                      <span className="font-mono text-gray-800">
                        #{paymentData?.payment_id}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Expires</span>
                      <span className="text-orange-600 font-bold">
                        {countdown || "Loading..."}
                      </span>
                    </div>
                  </div>

                  <div className="flex justify-center">
                    <div className="border-2 border-gray-200 rounded-lg p-2 bg-white">
                      {paymentData?.qr_image ? (
                        <img
                          src={paymentData.qr_image}
                          alt="KHQR"
                          className="w-48 h-48 object-contain"
                        />
                      ) : paymentData?.qr_code ? (
                        <QRCodeSVG value={paymentData.qr_code} size={180} level="H" />
                      ) : (
                        <div className="w-48 h-48 flex items-center justify-center text-gray-400">
                          No QR
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-center gap-2 text-sm text-gray-500">
                    <Loader2 className="h-4 w-4 animate-spin text-indigo-500" />
                    Waiting for payment confirmation...
                  </div>

                  <button
                    onClick={resetPayment}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                </div>
              ) : paymentStatus === "paid" ? (
                <div className="text-center py-6">
                  <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-3" />
                  <p className="text-green-600 font-semibold">Payment confirmed!</p>
                  {submittingEnrollment && (
                    <p className="text-sm text-gray-500 mt-2 flex items-center justify-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Creating enrollment...
                    </p>
                  )}
                </div>
              ) : paymentStatus === "failed" ? (
                <div className="text-center py-6">
                  <XCircle className="h-16 w-16 text-red-500 mx-auto mb-3" />
                  <p className="text-red-600 font-semibold">Payment expired or failed.</p>
                  <button
                    onClick={resetPayment}
                    className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                  >
                    Try Again
                  </button>
                </div>
              ) : null}
            </div>
          )}

          {/* ─── Enrollment List ────────────────────────── */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                <Settings className="h-5 w-5 text-indigo-600" />
                Manage and Change
              </h3>
              <span className="text-xs text-gray-500">{filteredEnrollments.length} records</span>
            </div>

            {/* Filters row */}
            <div className="flex flex-wrap items-center gap-2 mb-4">
              <div className="flex items-center gap-1">
                <Filter className="h-4 w-4 text-gray-400" />
                <select
                  value={enrollmentDeptFilter}
                  onChange={(e) => {
                    const val = e.target.value === "" ? "" : Number(e.target.value);
                    setEnrollmentDeptFilter(val);
                    setEnrollmentClassFilter("");
                  }}
                  className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none"
                >
                  <option value="">All Depts</option>
                  {departments.map((d) => (
                    <option key={d.department_id} value={d.department_id}>
                      {d.department_name}
                    </option>
                  ))}
                </select>
              </div>

              <select
                value={enrollmentClassFilter}
                onChange={(e) => setEnrollmentClassFilter(e.target.value === "" ? "" : Number(e.target.value))}
                className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none"
              >
                <option value="">All Classes</option>
                {availableClassesForEnrollmentFilter.map((c) => (
                  <option key={c.class_id} value={c.class_id}>
                    {c.class_name}
                  </option>
                ))}
              </select>

              <select
                value={enrollmentStatusFilter}
                onChange={(e) => setEnrollmentStatusFilter(e.target.value as any)}
                className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="graduated">Graduated</option>
                <option value="on Leave">On Leave</option>
              </select>

              <div className="flex-1 min-w-[120px] relative">
                <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search student..."
                  value={enrollmentSearchTerm}
                  onChange={(e) => setEnrollmentSearchTerm(e.target.value)}
                  className="w-full rounded-lg border border-gray-200 pl-7 pr-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <button
                onClick={clearEnrollmentFilters}
                className="text-xs text-gray-500 hover:text-indigo-600 transition whitespace-nowrap"
              >
                Clear filters
              </button>
            </div>

            <div className="max-h-[550px] overflow-y-auto space-y-3 pr-1">
              {filteredEnrollments.length === 0 ? (
                <div className="text-center py-8 text-gray-400 text-sm">
                  No enrollments found.
                </div>
              ) : (
                filteredEnrollments.map((enrollment) => (
                  <div
                    key={enrollment.enrollment_id}
                    className="border border-gray-200 rounded-xl p-3 hover:shadow-sm transition"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-medium text-gray-800 text-sm">
                          {enrollment.student?.first_name} {enrollment.student?.last_name}
                        </p>
                        <p className="text-xs text-gray-500">
                          {enrollment.class?.class_name} · {enrollment.department?.department_name}
                        </p>
                        <p className="text-xs text-gray-400">
                          {enrollment.semester} {enrollment.year} · {enrollment.status}
                        </p>
                      </div>
                      <div className="flex gap-1">
                        <button
                          onClick={() => openEditModal(enrollment)}
                          className="p-1 text-gray-400 hover:text-indigo-600 transition"
                          title="Edit"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(enrollment)}
                          className="p-1 text-gray-400 hover:text-red-600 transition"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ─── Edit Modal ────────────────────────────────── */}
      {showEditModal && editingEnrollment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-8 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="mb-6 flex items-center justify-between border-b border-gray-100 pb-4">
              <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                <Edit className="h-5 w-5 text-indigo-600" />
                Edit Enrollment
              </h3>
              <button
                onClick={() => setShowEditModal(false)}
                className="rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="space-y-4">
                {/* ─── Student – read-only ────────────────── */}
                <div>
                  <label className="block text-sm font-medium text-gray-700">Student</label>
                  <div className="mt-1 p-2.5 bg-gray-50 rounded-lg border border-gray-200 text-gray-700">
                    {editingEnrollment.student?.first_name} {editingEnrollment.student?.last_name} ({editingEnrollment.student?.student_code})
                  </div>
                </div>

                {/* ─── Department ────────────────────────── */}
                <div>
                  <label className="block text-sm font-medium text-gray-700">Department</label>
                  <select
                    name="department_id"
                    value={editFormData.department_id}
                    onChange={(e) => {
                      const val = e.target.value === "" ? 0 : Number(e.target.value);
                      setEditFormData({
                        ...editFormData,
                        department_id: val,
                        class_id: 0,
                      });
                    }}
                    className="mt-1 w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value={0}>Select Department</option>
                    {departments.map((d) => (
                      <option key={d.department_id} value={d.department_id}>
                        {d.department_name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* ─── Class – filtered by selected department ─── */}
                <div>
                  <label className="block text-sm font-medium text-gray-700">Class</label>
                  <select
                    name="class_id"
                    value={editFormData.class_id}
                    onChange={handleEditChange}
                    className="mt-1 w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value={0}>Select Class</option>
                    {classesForEdit.map((c) => (
                      <option key={c.class_id} value={c.class_id}>
                        {c.class_name} ({c.semester} {c.year} · {c.schedule || "TBA"})
                      </option>
                    ))}
                  </select>
                </div>

                {/* ─── Status ───────────────────────────── */}
                <div>
                  <label className="block text-sm font-medium text-gray-700">Status</label>
                  <select
                    name="status"
                    value={editFormData.status}
                    onChange={handleEditChange}
                    className="mt-1 w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="active">Active</option>
                    <option value="graduated">Graduated</option>
                    <option value="on Leave">On Leave</option>
                  </select>
                </div>
              </div>

              <div className="mt-8 flex justify-end gap-3 border-t border-gray-100 pt-6">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-medium text-white shadow-md hover:bg-indigo-700 disabled:opacity-70 transition-colors flex items-center gap-2"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {submitting ? "Saving..." : "Update"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default EnrollmentSpp;