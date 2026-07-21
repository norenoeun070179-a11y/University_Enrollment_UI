import React, { useState, useEffect } from "react";
import {
  UserCog,
  Plus,
  Edit,
  Trash2,
  Search,
  Filter,
  Loader2,
  X,
  CheckCircle,
  Mail,
  Phone,
  Calendar,
  BookOpen,
  Eye,
  Building,
} from "lucide-react";
import { showAlert, showConfirm } from "../../utils/alert";
import request from "../../utils/request";
import { useTranslation } from "react-i18next";

// ─── Types ──────────────────────────────────────────────
interface Department {
  department_id: number;
  department_name: string;
}

interface Course {
  course_id: number;
  course_code: string;
  course_title: string;
  department_id: number;
}

interface Lecturer {
  lecturer_id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  hire_date: string | null;
  course_id: number | null;
  Course?: Course;
}

// ─── Main Component ──────────────────────────────────────
const LecturerManagement: React.FC = () => {
  const { t } = useTranslation();
  const [lecturers, setLecturers] = useState<Lecturer[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  // Filter state
  const [searchTerm, setSearchTerm] = useState("");
  const [filterDepartment, setFilterDepartment] = useState<number | "all">("all");
  const [filterCourse, setFilterCourse] = useState<number | "all">("all");

  // Modal state
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingLecturer, setEditingLecturer] = useState<Lecturer | null>(null);
  const [formData, setFormData] = useState<Omit<Lecturer, "lecturer_id" | "Course">>({
    first_name: "",
    last_name: "",
    email: "",
    phone: null,
    hire_date: null,
    course_id: null,
  });
  const [submitting, setSubmitting] = useState(false);
  const [formDepartmentId, setFormDepartmentId] = useState<number | "">("");
  const [availableCourses, setAvailableCourses] = useState<Course[]>([]);

  // Detail modal
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedLecturer, setSelectedLecturer] = useState<Lecturer | null>(null);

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
      const [lecturerRes, courseRes, deptRes] = await Promise.all([
        request<{ data: Lecturer[] }>("/lecturer", "GET"),
        request<{ data: Course[] }>("/course", "GET"),
        request<{ data: Department[] }>("/department", "GET"),
      ]);

      const coursesData = courseRes.data || [];
      const departmentsData = deptRes.data || [];

      // Merge course data into lecturers
      const courseMap = new Map<number, Course>();
      coursesData.forEach((c) => courseMap.set(c.course_id, c));

      const lecturersWithCourse = (lecturerRes.data || []).map((l) => ({
        ...l,
        Course: l.course_id ? courseMap.get(l.course_id) : undefined,
      }));

      setLecturers(lecturersWithCourse);
      setCourses(coursesData);
      setDepartments(departmentsData);
    } catch (error) {
      console.error("Fetch error:", error);
      showAlert("error", "Could not load lecturer data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // ─── Filtering ──────────────────────────────────────────
  const filteredLecturers = lecturers.filter((l) => {
    const fullName = `${l.first_name} ${l.last_name}`.toLowerCase();
    const matchSearch =
      fullName.includes(searchTerm.toLowerCase()) ||
      l.email.toLowerCase().includes(searchTerm.toLowerCase());

    // Department filter: check if the lecturer's course department matches
    const matchDept =
      filterDepartment === "all" ||
      (l.Course && l.Course.department_id === filterDepartment);

    // Course filter
    const matchCourse =
      filterCourse === "all" ||
      (l.course_id !== null && l.course_id === filterCourse);

    return matchSearch && matchDept && matchCourse;
  });

  // ─── Stats ──────────────────────────────────────────────
  const totalLecturers = lecturers.length;
  const totalCourses = courses.length;
  const assignedCount = lecturers.filter((l) => l.course_id !== null).length;

  // ─── CRUD handlers ──────────────────────────────────────
  const openCreateModal = () => {
    if (!isAdmin) {
      showAlert("warning", "Only admins can create lecturers.");
      return;
    }
    setEditingLecturer(null);
    setFormData({
      first_name: "",
      last_name: "",
      email: "",
      phone: null,
      hire_date: null,
      course_id: null,
    });
    setFormDepartmentId("");
    setAvailableCourses([]);
    setShowFormModal(true);
  };

  const openEditModal = (lecturer: Lecturer) => {
    if (!isAdmin) {
      showAlert("warning", "Only admins can edit lecturers.");
      return;
    }
    setEditingLecturer(lecturer);
    setFormData({
      first_name: lecturer.first_name,
      last_name: lecturer.last_name,
      email: lecturer.email,
      phone: lecturer.phone,
      hire_date: lecturer.hire_date,
      course_id: lecturer.course_id,
    });
    // Set department for filtering courses
    const deptId = lecturer.Course?.department_id || "";
    setFormDepartmentId(deptId);
    if (deptId) {
      setAvailableCourses(courses.filter((c) => c.department_id === deptId));
    } else {
      setAvailableCourses([]);
    }
    setShowFormModal(true);
  };

  const handleDelete = async (lecturer: Lecturer) => {
    if (!isAdmin) {
      showAlert("warning", "Only admins can delete lecturers.");
      return;
    }
    const confirm = await showConfirm(
      "Delete Lecturer",
      `Are you sure you want to delete "${lecturer.first_name} ${lecturer.last_name}"?`,
      "Yes, delete"
    );
    if (!confirm.isConfirmed) return;
    try {
      await request(`/lecturer/${lecturer.lecturer_id}`, "DELETE");
      showAlert("success", "Lecturer deleted.");
      fetchData();
    } catch (error: any) {
      showAlert("error", error.message || "Could not delete lecturer.");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = { ...formData };
      const url = editingLecturer
        ? `/lecturer/${editingLecturer.lecturer_id}`
        : "/lecturer";
      const method = editingLecturer ? "PUT" : "POST";
      await request(url, method, payload);
      showAlert("success", editingLecturer ? "Lecturer updated." : "Lecturer created.");
      setShowFormModal(false);
      fetchData();
    } catch (error: any) {
      showAlert("error", error.message || "Operation failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const openDetail = (lecturer: Lecturer) => {
    setSelectedLecturer(lecturer);
    setShowDetailModal(true);
  };

  // ─── Render ──────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  return (
    <div className="space-y-8 p-6 md:p-8 max-w mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-indigo-50 rounded-2xl">
            <UserCog className="h-7 w-7 text-indigo-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-800">{t("lecturer:title")}</h1>
            <p className="text-sm text-gray-500">
              {isAdmin ? "Full access to manage all lecturers." : "View only mode."}
            </p>
          </div>
        </div>
        {isAdmin && (
          <button
            onClick={openCreateModal}
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 transition-all hover:shadow-md"
          >
            <Plus className="h-4 w-4" />
            Add Lecturer
          </button>
        )}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <StatCard
          label="Total Lecturers"
          value={totalLecturers}
          icon={UserCog}
          color="bg-blue-50 text-blue-700"
        />
        <StatCard
          label="Courses"
          value={totalCourses}
          icon={BookOpen}
          color="bg-indigo-50 text-indigo-700"
        />
        <StatCard
          label="Assigned to Courses"
          value={assignedCount}
          icon={CheckCircle}
          color="bg-green-50 text-green-700"
        />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-white p-5 shadow-sm border border-gray-100">
        <div className="flex-1 min-w-[200px] relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder={t("lecturer:search")}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-lg border border-gray-200 pl-10 pr-4 py-2.5 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </div>

        {/* Department Filter */}
        <div className="flex items-center gap-2">
          <Building className="h-4 w-4 text-gray-400" />
          <select
            value={filterDepartment}
            onChange={(e) => {
              const val = e.target.value === "all" ? "all" : Number(e.target.value);
              setFilterDepartment(val);
              // Reset course filter when department changes
              if (val !== "all") {
                // Optionally filter course dropdown too, but we keep separate
              }
              setFilterCourse("all");
            }}
            className="rounded-lg border border-gray-200 px-3 py-2.5 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          >
            <option value="all">{t("lecturer:allDepartments")}</option>
            {departments.map((d) => (
              <option key={d.department_id} value={d.department_id}>
              ·  {d.department_name}
              </option>
            ))}
          </select>
        </div>

        {/* Course Filter */}
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-gray-400" />
          <select
            value={filterCourse}
            onChange={(e) =>
              setFilterCourse(e.target.value === "all" ? "all" : Number(e.target.value))
            }
            className="rounded-lg border border-gray-200 px-3 py-2.5 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          >
            <option value="all">{t("lecturer:allCourses")}</option>
            {courses
              .filter((c) => filterDepartment === "all" || c.department_id === filterDepartment)
              .map((c) => (
                <option key={c.course_id} value={c.course_id}>
                ·  {c.course_code} – {c.course_title}
                </option>
              ))}
          </select>
        </div>

        <span className="text-sm text-gray-500 ml-auto">
          Showing <span className="font-medium">{filteredLecturers.length}</span> lecturers
        </span>
      </div>

      {/* Lecturer Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredLecturers.length === 0 ? (
          <div className="col-span-full flex flex-col items-center justify-center py-16 bg-white rounded-2xl border border-gray-100">
            <UserCog className="h-14 w-14 text-gray-300 mb-4" />
            <p className="text-gray-500 text-lg">{t("lecturer:noLecturers")}</p>
            <p className="text-sm text-gray-400 mt-1">{t("lecturer:noLecturersMessage")}</p>
          </div>
        ) : (
          filteredLecturers.map((lecturer) => (
            <LecturerCard
              key={lecturer.lecturer_id}
              lecturer={lecturer}
              onEdit={() => openEditModal(lecturer)}
              onDelete={() => handleDelete(lecturer)}
              onView={() => openDetail(lecturer)}
              isAdmin={isAdmin}
            />
          ))
        )}
      </div>

      {/* ─── Detail Modal ──────────────────────────────────── */}
      {showDetailModal && selectedLecturer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-8 shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 pb-4 mb-4">
              <h2 className="text-2xl font-bold text-gray-800">
                {selectedLecturer.first_name} {selectedLecturer.last_name}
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
                <span className="text-gray-500">Email</span>
                <span className="font-medium text-gray-800">{selectedLecturer.email}</span>
              </div>
              {selectedLecturer.phone && (
                <div className="flex justify-between py-2 border-b border-gray-50">
                  <span className="text-gray-500">Phone</span>
                  <span className="font-medium text-gray-800">{selectedLecturer.phone}</span>
                </div>
              )}
              {selectedLecturer.hire_date && (
                <div className="flex justify-between py-2 border-b border-gray-50">
                  <span className="text-gray-500">Hire Date</span>
                  <span className="font-medium text-gray-800">
                    {new Date(selectedLecturer.hire_date).toLocaleDateString()}
                  </span>
                </div>
              )}
              <div className="flex justify-between py-2">
                <span className="text-gray-500">Course</span>
                <span className="font-medium text-gray-800">
                  {selectedLecturer.Course
                    ? `${selectedLecturer.Course.course_code} – ${selectedLecturer.Course.course_title}`
                    : "Not Assigned"}
                </span>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3 border-t border-gray-100 pt-6">
              {isAdmin && (
                <>
                  <button
                    onClick={() => {
                      setShowDetailModal(false);
                      openEditModal(selectedLecturer);
                    }}
                    className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 transition"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => {
                      setShowDetailModal(false);
                      handleDelete(selectedLecturer);
                    }}
                    className="rounded-lg bg-red-50 px-5 py-2.5 text-sm font-medium text-red-600 hover:bg-red-100 transition"
                  >
                    Delete
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ─── Create/Edit Modal ────────────────────────────── */}
      {showFormModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-8 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="mb-6 flex items-center justify-between border-b border-gray-100 pb-4">
              <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                {editingLecturer ? <Edit className="h-5 w-5 text-indigo-600" /> : <Plus className="h-5 w-5 text-indigo-600" />}
                {editingLecturer ? "Edit Lecturer" : "Add Lecturer"}
              </h3>
              <button
                onClick={() => setShowFormModal(false)}
                className="rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">First Name *</label>
                    <input
                      type="text"
                      required
                      value={formData.first_name}
                      onChange={(e) => setFormData({ ...formData, first_name: e.target.value.trim() })}
                      className="mt-1 w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Last Name *</label>
                    <input
                      type="text"
                      required
                      value={formData.last_name}
                      onChange={(e) => setFormData({ ...formData, last_name: e.target.value.trim() })}
                      className="mt-1 w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">{t("lecturer:email")} *</label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value.trim().toLowerCase() })}
                    className="mt-1 w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">{t("lecturer:phone")}</label>
                  <input
                    type="tel"
                    value={formData.phone || ""}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value || null })}
                    className="mt-1 w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">{t("lecturer:hireDate")}</label>
                  <input
                    type="date"
                    value={formData.hire_date || ""}
                    onChange={(e) => setFormData({ ...formData, hire_date: e.target.value || null })}
                    className="mt-1 w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  />
                </div>

                {/* Department selector for filtering courses */}
                <div>
                  <label className="block text-sm font-medium text-gray-700">Department</label>
                  <select
                    value={formDepartmentId}
                    onChange={(e) => {
                      const deptId = e.target.value === "" ? "" : Number(e.target.value);
                      setFormDepartmentId(deptId);
                      if (deptId) {
                        setAvailableCourses(courses.filter((c) => c.department_id === deptId));
                      } else {
                        setAvailableCourses([]);
                      }
                      // Reset course selection if department changes
                      setFormData({ ...formData, course_id: null });
                    }}
                    className="mt-1 w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  >
                    <option value="">-- Select Department --</option>
                    {departments.map((d) => (
                      <option key={d.department_id} value={d.department_id}>
                      ·  {d.department_name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Course selector (filtered by department) */}
                <div>
                  <label className="block text-sm font-medium text-gray-700">{t("lecturer:assignCourse")}</label>
                  <select
                    value={formData.course_id || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, course_id: e.target.value ? Number(e.target.value) : null })
                    }
                    className="mt-1 w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  >
                    <option value="">{t("lecturer:noCourse")}</option>
                    {availableCourses.map((c) => (
                      <option key={c.course_id} value={c.course_id}>
                      ·  {c.course_code} – {c.course_title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-8 flex justify-end gap-3 border-t border-gray-100 pt-6">
                <button
                  type="button"
                  onClick={() => setShowFormModal(false)}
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
                  {submitting ? "Saving..." : editingLecturer ? "Update" : "Create"}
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

// ─── Lecturer Card ──────────────────────────────────────────
const LecturerCard: React.FC<{
  lecturer: Lecturer;
  onEdit: () => void;
  onDelete: () => void;
  onView: () => void;
  isAdmin: boolean;
}> = ({ lecturer, onEdit, onDelete, onView, isAdmin }) => {
  return (
    <div
      className="group bg-white rounded-2xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-all hover:-translate-y-1 relative cursor-pointer"
      onClick={onView}
    >
      {isAdmin && (
        <div className="absolute top-3 right-3 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={(e) => { e.stopPropagation(); onEdit(); }}
            className="p-1.5 rounded-full hover:bg-gray-100 text-gray-400 hover:text-indigo-600 transition-colors"
            title="Edit"
          >
            <Edit className="h-4 w-4" />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onDelete(); }}
            className="p-1.5 rounded-full hover:bg-gray-100 text-gray-400 hover:text-red-600 transition-colors"
            title="Delete"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="flex items-start gap-3">
        <div className="h-12 w-12 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-lg">
          {lecturer.first_name[0]}
          {lecturer.last_name[0]}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-lg font-bold text-gray-800 truncate pr-12">
            {lecturer.first_name} {lecturer.last_name}
          </h3>
          <p className="text-sm text-gray-500 flex items-center gap-1">
            <Mail className="h-3.5 w-3.5" />
            {lecturer.email}
          </p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        {lecturer.phone && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
            <Phone className="h-3.5 w-3.5" />
            {lecturer.phone}
          </span>
        )}
        {lecturer.hire_date && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
            <Calendar className="h-3.5 w-3.5" />
            {new Date(lecturer.hire_date).toLocaleDateString()}
          </span>
        )}
        {lecturer.Course && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
            <BookOpen className="h-3.5 w-3.5" />
            {lecturer.Course.course_code}
          </span>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3">
        <span className="text-xs text-gray-400">Click for details</span>
        <Eye className="h-4 w-4 text-gray-400 group-hover:text-indigo-600 transition-colors" />
      </div>
    </div>
  );
};

export default LecturerManagement;
