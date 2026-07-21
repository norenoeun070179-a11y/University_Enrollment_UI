import React, { useState, useEffect, useMemo } from "react";
import {
  Users,
  Edit,
  Trash2,
  Search,
  Filter,
  CheckCircle,
  XCircle,
  Loader2,
  Mail,
  Phone,
  MapPin,
  Calendar,
  ChevronLeft,
  X,
} from "lucide-react";
import { showAlert, showConfirm } from "../../utils/alert";
import request from "../../utils/request";

// ─── Types ──────────────────────────────────────────────
interface Customer {
  customer_id: number;
  first_name: string;
  last_name: string;
  email: string;
}

interface Student {
  student_id: number;
  student_code: string;
  first_name: string;
  last_name: string;
  gender: "Male" | "Female" | null;
  email: string;
  phone?: string;
  address?: string;
  date_of_birth?: string;
  photo?: string | null;
  customer_id?: number | null;
}

interface Enrollment {
  enrollment_id: number;
  student_id: number;
  class_id: number;
}

interface Class {
  class_id: number;
  class_name: string;
  year: number;
  semester: string;
  department_id: number;
  schedule: string;
}

interface Department {
  department_id: number;
  department_name: string;
}

interface StudentWithStatus extends Student {
  isEnrolled: boolean;
}

// ─── Main Component ──────────────────────────────────────
const StudentManagement: React.FC = () => {
  const [students, setStudents] = useState<StudentWithStatus[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | "enrolled" | "not-enrolled">("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);

  // ─── User / Role ──────────────────────────────────────
  const [, setCurrentUser] = useState<any>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  // ─── Class selection state ────────────────────────────
  const [selectedClassId, setSelectedClassId] = useState<number | null>(null);
  const [viewMode, setViewMode] = useState<"classes" | "students" | "not-enrolled">("classes");

  // ─── Department filter for class cards ──────────────────
  const [selectedDeptFilter, setSelectedDeptFilter] = useState<number | "">("");

  // ─── Modal state (edit only – no create) ──────────────
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [formData, setFormData] = useState<Partial<Student>>({
    student_code: "",
    first_name: "",
    last_name: "",
    gender: "Male",
    email: "",
    phone: "",
    address: "",
    date_of_birth: "",
    photo: null,
    customer_id: undefined,
  });
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // ─── Fetch data ──────────────────────────────────────
  const fetchData = async () => {
    try {
      setLoading(true);
      const userRes = await request<{ user?: { role?: string; customer_id?: number }; role?: string; customer_id?: number }>("/user", "GET");
      const user = (userRes as any).user || userRes;
      setCurrentUser(user);
      const admin = user?.role === "admin";
      setIsAdmin(admin);

      const [studentRes, enrollRes, classRes, deptRes, customerRes] = await Promise.all([
        request<{ data: Student[] }>("/student", "GET"),
        request<{ data: Enrollment[] }>("/enroll", "GET"),
        request<{ data: Class[] }>("/class", "GET"),
        request<{ data: Department[] }>("/department", "GET"),
        admin ? request<{ data: Customer[] }>("/customer", "GET") : Promise.resolve({ data: [] }),
      ]);

      const studentsData = studentRes.data || [];
      const enrollmentsData = enrollRes.data || [];
      const classesData = classRes.data || [];
      const departmentsData = deptRes.data || [];
      const customersData = customerRes.data || [];

      setEnrollments(enrollmentsData);
      setClasses(classesData);
      setDepartments(departmentsData);

      const enrolledStudentIds = new Set(enrollmentsData.map((e) => e.student_id));
      const studentsWithStatus = studentsData.map((s) => ({
        ...s,
        isEnrolled: enrolledStudentIds.has(s.student_id),
      }));
      setStudents(studentsWithStatus);

      if (admin) {
        setCustomers(customersData);
      } else {
        if (user?.customer_id) {
          setCustomers([{ customer_id: user.customer_id, first_name: "", last_name: "", email: "" }]);
        }
      }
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

  // ─── Reset page when filters change ──────────────────
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, filterStatus, selectedClassId, viewMode, selectedDeptFilter]);

  // ─── Helpers ──────────────────────────────────────────
  const getStudentsForClass = (classId: number) => {
    const studentIds = enrollments
      .filter((e) => e.class_id === classId)
      .map((e) => e.student_id);
    return students.filter((s) => studentIds.includes(s.student_id));
  };

  const getNotEnrolledStudents = () => {
    return students.filter((s) => !s.isEnrolled);
  };

  const getDepartmentName = (deptId: number) => {
    const dept = departments.find((d) => d.department_id === deptId);
    return dept?.department_name || "N/A";
  };

  // ─── Determine which students to display ────────────────
  const displayedStudents = useMemo(() => {
    if (viewMode === "classes") return [];

    if (viewMode === "students" && selectedClassId) {
      const classStudents = getStudentsForClass(selectedClassId);
      return classStudents.filter((s) => {
        const fullName = `${s.first_name} ${s.last_name}`.toLowerCase();
        const search = searchTerm.toLowerCase();
        const matchesSearch =
          fullName.includes(search) ||
          s.student_code.toLowerCase().includes(search) ||
          s.email.toLowerCase().includes(search);
        if (!matchesSearch) return false;
        if (filterStatus === "enrolled") return s.isEnrolled;
        if (filterStatus === "not-enrolled") return !s.isEnrolled;
        return true;
      });
    }

    if (viewMode === "not-enrolled") {
      const notEnrolled = getNotEnrolledStudents();
      return notEnrolled.filter((s) => {
        const fullName = `${s.first_name} ${s.last_name}`.toLowerCase();
        const search = searchTerm.toLowerCase();
        const matchesSearch =
          fullName.includes(search) ||
          s.student_code.toLowerCase().includes(search) ||
          s.email.toLowerCase().includes(search);
        if (!matchesSearch) return false;
        if (filterStatus === "enrolled") return false;
        if (filterStatus === "not-enrolled") return true;
        return true;
      });
    }

    return [];
  }, [viewMode, selectedClassId, searchTerm, filterStatus, students, enrollments]);

  // ─── Pagination ──────────────────────────────────────────
  const totalPages = Math.ceil(displayedStudents.length / itemsPerPage);
  const paginatedStudents = displayedStudents.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // ─── Edit handlers ──────────────────────────────────────
  const openEditModal = (student: Student) => {
    setEditingStudent(student);
    setFormData({ ...student });
    setPhotoFile(null);
    setShowEditModal(true);
  };

  const handleDelete = async (student: Student) => {
    if (!isAdmin) {
      showAlert("warning", "Only admins can delete students.");
      return;
    }
    const confirm = await showConfirm(
      "Delete Student",
      `Are you sure you want to delete "${student.first_name} ${student.last_name}"?`,
      "Yes, delete"
    );
    if (!confirm.isConfirmed) return;
    try {
      await request(`/student/${student.student_id}`, "DELETE");
      showAlert("success", "Student deleted.");
      fetchData();
    } catch (error: any) {
      showAlert("error", error.message || "Could not delete student.");
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;
    setSubmitting(true);
    try {
      const payload = new FormData();
      const fieldsToSend: (keyof Student)[] = [
        "student_code",
        "first_name",
        "last_name",
        "gender",
        "email",
        "phone",
        "address",
        "date_of_birth",
        "customer_id",
      ];
      fieldsToSend.forEach((key) => {
        const value = formData[key];
        if (value !== null && value !== undefined) {
          payload.append(key, String(value));
        }
      });
      if (photoFile) payload.append("photo", photoFile);

      await request(`/student/${editingStudent.student_id}`, "PUT", payload, true);

      showAlert("success", "Student updated.");
      setShowEditModal(false);
      setCurrentPage(1);
      fetchData();
    } catch (error: any) {
      showAlert("error", error.message || "Update failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setPhotoFile(file);
  };

  // ─── Navigation helpers ──────────────────────────────
  const goToClassView = () => {
    setViewMode("classes");
    setSelectedClassId(null);
    setSearchTerm("");
    setFilterStatus("all");
    setSelectedDeptFilter("");
  };

  const selectClass = (classId: number) => {
    setSelectedClassId(classId);
    setViewMode("students");
    setCurrentPage(1);
  };

  const selectNotEnrolled = () => {
    setViewMode("not-enrolled");
    setSelectedClassId(null);
    setCurrentPage(1);
  };

  // ─── Render ──────────────────────────────────────────────
  if (loading && students.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  // ─── Class cards view ────────────────────────────────────
  if (viewMode === "classes") {
    const notEnrolledCount = getNotEnrolledStudents().length;

    // Filter classes by search term and department
    const filteredClasses = classes.filter((cls) => {
      const matchName = cls.class_name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchDept = selectedDeptFilter === "" || cls.department_id === selectedDeptFilter;
      return matchName && matchDept;
    });

    return (
      <div className="space-y-6 p-4 md:p-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gray-50 rounded-xl">
              <Users className="h-6 w-6 text-indigo-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-800">Student Management</h1>
              <p className="text-sm text-gray-500">Select a class to view its students.</p>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <StatCard
            label="Total Students"
            value={students.length}
            icon={Users}
            color="bg-blue-50 text-blue-700"
          />
          <StatCard
            label="Total Classes"
            value={classes.length}
            icon={Users}
            color="bg-green-50 text-green-700"
          />
          <StatCard
            label="Enrolled"
            value={students.filter((s) => s.isEnrolled).length}
            icon={CheckCircle}
            color="bg-green-50 text-green-700"
          />
          <StatCard
            label="Not Enrolled"
            value={notEnrolledCount}
            icon={XCircle}
            color="bg-amber-50 text-amber-700"
          />
        </div>

        {/* Search + Department Filter */}
        <div className="flex flex-wrap items-center gap-4">
          <div className="relative flex-1 min-w-[200px]">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-4 w-4 text-gray-400" />
            </div>
            <input
              type="text"
              placeholder="Search classes..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-lg border border-gray-200 pl-10 pr-4 py-2.5 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>

          <select
            value={selectedDeptFilter}
            onChange={(e) => setSelectedDeptFilter(e.target.value === "" ? "" : Number(e.target.value))}
            className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200 min-w-[160px]"
          >
            <option value="">All Departments</option>
            {departments.map((dept) => (
              <option key={dept.department_id} value={dept.department_id}>
              ·  {dept.department_name}
              </option>
            ))}
          </select>
        </div>

        {/* Class Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {filteredClasses.length === 0 ? (
            <div className="col-span-full text-center py-8 text-gray-400">
              No classes found.
            </div>
          ) : (
            filteredClasses.map((cls) => {
              const studentCount = getStudentsForClass(cls.class_id).length;
              const deptName = getDepartmentName(cls.department_id);
              return (
                <div
                  key={cls.class_id}
                  onClick={() => selectClass(cls.class_id)}
                  className="cursor-pointer rounded-2xl border-2 border-gray-200 p-5 shadow-sm transition-all hover:shadow-md hover:border-indigo-300 bg-white"
                >
                  <h3 className="text-lg font-bold text-gray-800">{cls.class_name}</h3>
                  <p className="text-sm font-medium text-gray-600 mt-0.5">{deptName}</p>
                  <div className="mt-2 flex flex-wrap gap-2 text-xs text-gray-500">
                    <span className="bg-gray-100 px-2 py-1 rounded-full">{cls.semester}</span>
                    <span className="bg-gray-100 px-2 py-1 rounded-full"> Year {cls.year}</span>
                    <span className="bg-gray-100 px-2 py-1 rounded-full capitalize">{cls.schedule || "N/A"}</span>
                  </div>
                  <div className="mt-4 flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-600">
                      {studentCount} student{studentCount !== 1 ? "s" : ""}
                    </span>
                  </div>
                </div>
              );
            })
          )}

          {/* Special card: Not Enrolled Students */}
          <div
            onClick={selectNotEnrolled}
            className="cursor-pointer rounded-2xl border-2 border-dashed border-amber-300 p-5 shadow-sm transition-all hover:shadow-md hover:border-amber-400 bg-amber-50"
          >
            <h3 className="text-lg font-bold text-amber-700">Not Enrolled</h3>
            <p className="text-sm text-amber-600 mt-0.5">Students without any class</p>
            <div className="mt-4 flex items-center justify-between">
              <span className="text-sm font-medium text-amber-700">
                {notEnrolledCount} student{notEnrolledCount !== 1 ? "s" : ""}
              </span>
              <span className="rounded-full bg-amber-200 px-3 py-1 text-xs font-medium text-amber-800">
                View
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ─── Student list view ──────────────────────────────────
  const selectedClass = viewMode === "students" ? classes.find((c) => c.class_id === selectedClassId) : null;
  const title = viewMode === "students"
    ? `Students in ${selectedClass?.class_name || ""}`
    : "Not Enrolled Students";

  let subtitle = `${displayedStudents.length} student${displayedStudents.length !== 1 ? "s" : ""} found`;
  if (viewMode === "students" && selectedClass) {
    subtitle += ` · ${selectedClass.semester} · year ${selectedClass.year} · ${getDepartmentName(selectedClass.department_id)}`;
  }

  return (
    <div className="space-y-6 p-4 md:p-6">
      {/* Back button */}
      <button
        onClick={goToClassView}
        className="mb-4 flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
      >
        <ChevronLeft className="h-4 w-4" /> Back to Classes
      </button>

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-gray-50 rounded-xl">
            <Users className="h-6 w-6 text-indigo-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-800">{title}</h1>
            <p className="text-sm text-gray-500">{subtitle}</p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-white p-4 shadow-sm border border-gray-200">
        <div className="flex-1 min-w-[180px] relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search by name, code, email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-lg border border-gray-200 pl-10 pr-4 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-500 flex items-center gap-1">
            <Filter className="h-4 w-4" />
            Status:
          </span>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as any)}
            className="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          >
            <option value="all">All</option>
            <option value="not-enrolled">Not Enrolled</option>
            <option value="enrolled">Enrolled</option>
          </select>
        </div>
        <span className="text-sm text-gray-500 ml-auto">
          Showing <span className="font-medium">{displayedStudents.length}</span> students
        </span>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50 ">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Student
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Code
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Email
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Gender
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Status
                </th>
                <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {paginatedStudents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-gray-400">
                    No students match your filters.
                  </td>
                </tr>
              ) : (
                paginatedStudents.map((student) => (
                  <tr key={student.student_id} className="hover:bg-gray-50 transition-colors">
                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="flex  items-center gap-3">
                        {/* Student photo */}
                        {student.photo ? (
                          <img
                            src={
                              student.photo && typeof student.photo === 'string' && student.photo.startsWith("http")
                                ? student.photo
                                : `${import.meta.env.VITE_API_URL || ""}${student.photo || ""}`
                            }
                            alt={`${student.first_name} ${student.last_name}`}
                            className="h-9 w-9 rounded-full object-cover ring-2 ring-gray-200"
                            onError={(e) => {
                              const img = e.target as HTMLImageElement;
                              img.style.display = "none";
                              const parent = img.parentElement;
                              if (parent) {
                                const fallback = document.createElement("div");
                                fallback.className = "h-9 w-9 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-semibold text-sm";
                                fallback.textContent = `${student.first_name?.[0] || ""}${student.last_name?.[0] || ""}`;
                                parent.appendChild(fallback);
                                img.remove();
                              }
                            }}
                          />
                        ) : (
                          <div className="h-9 w-9 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-semibold text-sm">
                            {student.first_name?.[0]}{student.last_name?.[0]}
                          </div>
                        )}
                        <div>
                          <div className="font-medium text-gray-800">
                            {student.first_name} {student.last_name}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-600">
                      {student.student_code}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-600">
                      {student.email}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-600">
                      {student.gender || "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                          student.isEnrolled
                            ? "bg-green-100 text-green-800"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {student.isEnrolled ? "Enrolled" : "Not Enrolled"}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => openEditModal(student)}
                          className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-indigo-600 transition-colors"
                          title="Edit"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        {isAdmin && (
                          <button
                            onClick={() => handleDelete(student)}
                            className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-red-600 transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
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
              Showing <span className="font-medium">{paginatedStudents.length}</span> of{" "}
              <span className="font-medium">{displayedStudents.length}</span> students
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="rounded border border-gray-300 px-3 py-1 text-sm text-gray-600 hover:bg-gray-100 disabled:opacity-50"
              >
                Previous
              </button>
              <span className="px-3 py-1 text-sm text-gray-600">
                {currentPage} / {totalPages}
              </span>
              <button
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="rounded border border-gray-300 px-3 py-1 text-sm text-gray-600 hover:bg-gray-100 disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ─── Edit Modal ────────────────────────────────── */}
      {showEditModal && editingStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-8 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="mb-6 flex items-center justify-between border-b border-gray-100 pb-4">
              <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                <Edit className="h-5 w-5 text-indigo-600" />
                Edit Student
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
                <div>
                  <label className="block text-sm font-medium text-gray-700">Student Code</label>
                  <input
                    type="text"
                    value={formData.student_code || ""}
                    onChange={(e) => setFormData({ ...formData, student_code: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">First Name *</label>
                    <input
                      type="text"
                      required
                      value={formData.first_name || ""}
                      onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Last Name *</label>
                    <input
                      type="text"
                      required
                      value={formData.last_name || ""}
                      onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Gender *</label>
                  <select
                    required
                    value={formData.gender || "Male"}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value as "Male" | "Female" })}
                    className="mt-1 w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Email *</label>
                  <div className="relative mt-1">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                      type="email"
                      required
                      value={formData.email || ""}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full rounded-lg border border-gray-200 pl-10 pr-4 py-2.5 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Phone</label>
                  <div className="relative mt-1">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                      type="tel"
                      value={formData.phone || ""}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full rounded-lg border border-gray-200 pl-10 pr-4 py-2.5 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Address</label>
                  <div className="relative mt-1">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                      type="text"
                      value={formData.address || ""}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                      className="w-full rounded-lg border border-gray-200 pl-10 pr-4 py-2.5 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Date of Birth</label>
                  <div className="relative mt-1">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                      type="date"
                      value={formData.date_of_birth || ""}
                      onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })}
                      className="w-full rounded-lg border border-gray-200 pl-10 pr-4 py-2.5 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>

                {isAdmin && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Customer</label>
                    <select
                      value={formData.customer_id || ""}
                      onChange={(e) => setFormData({ ...formData, customer_id: e.target.value ? Number(e.target.value) : undefined })}
                      className="mt-1 w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-500 focus:outline-none"
                    >
                      <option value="">None</option>
                      {customers.map((c) => (
                        <option key={c.customer_id} value={c.customer_id}>
                          {c.first_name} {c.last_name} ({c.email})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700">Photo</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoChange}
                    className="mt-1 block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                  />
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

export default StudentManagement;