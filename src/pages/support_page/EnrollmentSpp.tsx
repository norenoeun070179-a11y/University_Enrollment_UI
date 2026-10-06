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
  Edit,
  Trash2,
  Filter,
  X,
  DollarSign,
  Settings,
  AlertCircle,
  Users,
  Printer,
  FileText,
  Check,
} from "lucide-react";
import { showAlert, showConfirm } from "../../utils/alert";
import request from "../../utils/request";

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

interface InvoiceData {
  invoice_no: string;
  date: string;
  student: Student;
  department: Department;
  classObj: Class;
  payment_id: number;
  amount: number;
  payment_method: string;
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
  // ─── Payment state ──────────────────────────────────
  const [generating, setGenerating] = useState(false);
  const [submittingEnrollment, setSubmittingEnrollment] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [invoiceData, setInvoiceData] = useState<InvoiceData | null>(null);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);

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
      const payload = {
        customer_id: HARDCODED_CUSTOMER_ID,
        student_id: selectedStudent.student_id,
        department_id: Number(departmentId),
        description: "Cash payment at university cashier",
      };
      const cashRes = await request<{ data: { payment_id: number } }>("/payment", "POST", payload);
      const paymentId = cashRes.data.payment_id;
      await handleCreateEnrollment(paymentId);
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

      // Set invoice data and open print modal
      const selectedDept = departments.find((d) => d.department_id === Number(departmentId));
      const invoice: InvoiceData = {
        invoice_no: `INV-${paymentId}`,
        date: new Date().toLocaleString(),
        student: selectedStudent,
        department: selectedDept || {
          department_id: Number(departmentId),
          department_name: "General Department",
          price_semester: 0,
        },
        classObj: selectedClass,
        payment_id: paymentId,
        amount: selectedDept?.price_semester || 0,
        payment_method: "Cash",
      };
      setInvoiceData(invoice);
      setShowInvoiceModal(true);

      setSelectedStudent(null);
      setDepartmentId("");
      setClassId("");
      setSearchTerm("");
    } catch (error: any) {
      showAlert("error", error.message || "Enrollment failed.");
    } finally {
      setSubmittingEnrollment(false);
    }
  };

  // ─── Print invoice for existing enrollment ───────
  const openInvoiceForEnrollment = (enrollment: EnrollmentView) => {
    if (!enrollment.student || !enrollment.class || !enrollment.department) return;
    setInvoiceData({
      invoice_no: `INV-${enrollment.payment_id || enrollment.enrollment_id}`,
      date: new Date().toLocaleDateString(),
      student: enrollment.student,
      department: enrollment.department,
      classObj: enrollment.class,
      payment_id: enrollment.payment_id,
      amount: enrollment.department.price_semester || 0,
      payment_method: "Cash",
    });
    setShowInvoiceModal(true);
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
    setDeletingId(enrollment.enrollment_id);
    try {
      await request(`/enroll/${enrollment.enrollment_id}`, "DELETE");
      showAlert("success", "Enrollment deleted.");
      await fetchData();
    } catch (error: any) {
      showAlert("error", error.message || "Could not delete enrollment.");
    } finally {
      setDeletingId(null);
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
            <div className="flex items-center gap-3 bg-gray-50 p-3.5 rounded-xl border border-gray-100">
              <DollarSign className="h-5 w-5 text-emerald-600" />
              <span className="text-sm font-medium text-gray-700">Payment Method:</span>
              <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
                Cash Payment
              </span>
            </div>

            {(generating || submittingEnrollment) && (
              <div className="flex items-center gap-2 text-xs font-medium text-indigo-700 bg-indigo-50 border border-indigo-200 p-2.5 rounded-lg animate-pulse">
                <Loader2 className="h-4 w-4 animate-spin text-indigo-600 shrink-0" />
                <span>Waiting for backend to process payment & create enrollment...</span>
              </div>
            )}

            <button
              onClick={handleGeneratePayment}
              disabled={
                generating ||
                submittingEnrollment ||
                !selectedStudent ||
                !departmentId ||
                classId === "" ||
                (typeof classId === "number" && isClassFull(classId)) ||
                (selectedStudent && selectedClass && isClassBlocked(selectedClass))
              }
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-6 py-3 text-sm font-medium text-white shadow-md hover:bg-indigo-700 disabled:opacity-50 transition-all hover:shadow-lg disabled:cursor-not-allowed"
            >
              {generating || submittingEnrollment ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span>Processing Payment...</span>
                </>
              ) : (
                <>
                  <DollarSign className="h-5 w-5" />
                  <span>Pay with Cash & Enroll</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* ─── Right column: Enrollments ─── */}
        <div className="lg:col-span-1">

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
                      <div className="flex gap-1 items-center">
                        <button
                          onClick={() => openInvoiceForEnrollment(enrollment)}
                          className="p-1 text-gray-400 hover:text-indigo-600 transition"
                          title="Print Invoice"
                        >
                          <Printer className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => openEditModal(enrollment)}
                          disabled={deletingId === enrollment.enrollment_id}
                          className="p-1 text-gray-400 hover:text-indigo-600 transition disabled:opacity-40"
                          title="Edit"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(enrollment)}
                          disabled={deletingId === enrollment.enrollment_id}
                          className="p-1 text-gray-400 hover:text-red-600 transition disabled:opacity-40"
                          title="Delete"
                        >
                          {deletingId === enrollment.enrollment_id ? (
                            <Loader2 className="h-4 w-4 animate-spin text-red-600" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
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

      {/* ─── Invoice / Receipt Modal ──────────────────── */}
      {showInvoiceModal && invoiceData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl overflow-hidden animate-fadeIn">
            {/* Modal Actions Bar (hidden in print) */}
            <div className="no-print bg-gray-50 border-b border-gray-200 px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2 text-gray-700 font-semibold text-base">
                <FileText className="h-5 w-5 text-indigo-600" />
                <span>Enrollment Payment Invoice</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-md hover:bg-indigo-700 transition"
                >
                  <Printer className="h-4 w-4" /> Print Invoice
                </button>
                <button
                  onClick={() => setShowInvoiceModal(false)}
                  className="rounded-full p-2 text-gray-400 hover:bg-gray-200 hover:text-gray-700 transition"
                  title="Close"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Printable Receipt Content */}
            <div id="printable-invoice" className="p-8 bg-white text-gray-800">
              {/* Receipt Header */}
              <div className="border-b-2 border-indigo-600 pb-6 mb-6">
                <div className="flex justify-between items-start">
                  <div>
                    <div className="flex items-center gap-2">
                      <School className="h-8 w-8 text-indigo-600" />
                      <div>
                        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">UNIVERSITY ENROLLMENT</h1>
                        <p className="text-xs text-gray-500 font-medium">OFFICIAL PAYMENT INVOICE & RECEIPT</p>
                      </div>
                    </div>
                    <p className="text-xs text-gray-500 mt-2">
                      Phnom Penh, Cambodia · Tel: +855 966 863 453 · Email: admission@university.edu.kh
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="inline-block bg-emerald-50 text-emerald-700 font-bold px-3 py-1 rounded-full text-xs border border-emerald-300 uppercase tracking-wider mb-2">
                      ✓ Paid in Cash
                    </div>
                    <p className="text-xs text-gray-500">Invoice No:</p>
                    <p className="text-sm font-bold font-mono text-gray-800">{invoiceData.invoice_no}</p>
                    <p className="text-xs text-gray-500 mt-1">Date: {invoiceData.date}</p>
                  </div>
                </div>
              </div>

              {/* Student & Enrollment Info Grid */}
              <div className="grid grid-cols-2 gap-6 mb-6">
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-700 mb-2">
                    Student Details
                  </h3>
                  <div className="space-y-1 text-sm">
                    <p className="font-semibold text-gray-900">
                      {invoiceData.student.first_name} {invoiceData.student.last_name}
                    </p>
                    <p className="text-xs text-gray-600 font-mono">
                      ID: <span className="font-bold">{invoiceData.student.student_code}</span>
                    </p>
                    <p className="text-xs text-gray-600">Email: {invoiceData.student.email}</p>
                  </div>
                </div>

                <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-700 mb-2">
                    Class & Department
                  </h3>
                  <div className="space-y-1 text-sm">
                    <p className="font-semibold text-gray-900">{invoiceData.department.department_name}</p>
                    <p className="text-xs text-gray-600">Class: <span className="font-medium">{invoiceData.classObj.class_name}</span></p>
                    <p className="text-xs text-gray-600">
                      Semester: <span className="font-medium">{invoiceData.classObj.semester}</span> · Academic Year: <span className="font-medium">{invoiceData.classObj.year}</span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Payment Summary Table */}
              <div className="mb-6">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="bg-indigo-50 border-y border-indigo-100 text-xs font-bold uppercase text-indigo-900">
                      <th className="py-2.5 px-4 text-left">Description</th>
                      <th className="py-2.5 px-4 text-center">Semester</th>
                      <th className="py-2.5 px-4 text-right">Amount (USD)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-sm">
                    <tr>
                      <td className="py-3 px-4 font-medium text-gray-800">
                        Tuition Fee - {invoiceData.department.department_name} ({invoiceData.classObj.class_name})
                      </td>
                      <td className="py-3 px-4 text-center text-gray-600">{invoiceData.classObj.semester}</td>
                      <td className="py-3 px-4 text-right font-semibold text-gray-900">
                        ${Number(invoiceData.amount).toFixed(2)}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4 text-gray-600">Registration & Administrative Fee</td>
                      <td className="py-2.5 px-4 text-center text-gray-600">—</td>
                      <td className="py-2.5 px-4 text-right text-gray-600">$0.00</td>
                    </tr>
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-indigo-600 bg-gray-50">
                      <td colSpan={2} className="py-3 px-4 text-base font-bold text-gray-900">
                        Total Paid
                      </td>
                      <td className="py-3 px-4 text-right text-lg font-extrabold text-indigo-700">
                        ${Number(invoiceData.amount).toFixed(2)} USD
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* Terms & Signatures */}
              <div className="border-t border-gray-200 pt-4 mt-8">
                <div className="grid grid-cols-2 gap-8 text-center mt-6">
                  <div>
                    <div className="h-14 flex items-center justify-center">
                      <span className="text-xs text-gray-400 italic">[ Verified & Recorded ]</span>
                    </div>
                    <div className="border-t border-dashed border-gray-400 pt-1">
                      <p className="text-xs font-semibold text-gray-700">Cashier / Admission Officer</p>
                      <p className="text-[11px] text-gray-400">Authorized Signature & Stamp</p>
                    </div>
                  </div>
                  <div>
                    <div className="h-14 flex items-center justify-center">
                      <span className="text-xs text-gray-400 italic">[ Student Signature ]</span>
                    </div>
                    <div className="border-t border-dashed border-gray-400 pt-1">
                      <p className="text-xs font-semibold text-gray-700">{invoiceData.student.first_name} {invoiceData.student.last_name}</p>
                      <p className="text-[11px] text-gray-400">Student Signature</p>
                    </div>
                  </div>
                </div>

                <p className="text-center text-[10px] text-gray-400 mt-8">
                  Thank you for enrolling! Please retain this invoice for your academic and administrative records.
                </p>
              </div>
            </div>

            {/* Modal Bottom Footer (hidden in print) */}
            <div className="no-print bg-gray-50 border-t border-gray-200 px-6 py-4 flex justify-between items-center">
              <span className="text-xs text-gray-500">Invoice ready for printing and records</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowInvoiceModal(false)}
                  className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 transition"
                >
                  Done
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-5 py-2 text-sm font-medium text-white shadow hover:bg-indigo-700 transition"
                >
                  <Printer className="h-4 w-4" /> Print
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Print CSS styling */}
      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #printable-invoice, #printable-invoice * {
            visibility: visible !important;
          }
          #printable-invoice {
            position: fixed !important;
            left: 0 !important;
            top: 0 !important;
            width: 100vw !important;
            margin: 0 !important;
            padding: 30px !important;
            background: white !important;
            color: black !important;
            box-shadow: none !important;
            border: none !important;
            z-index: 99999 !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
};

export default EnrollmentSpp;