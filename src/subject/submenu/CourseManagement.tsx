import React, { useState, useEffect } from "react";
import {
  BookOpen,
  Plus,
  Edit,
  Trash2,
  Search,
  Filter,
  Loader2,
  X,
  Eye,
  Award,
  Building,
  Sparkles,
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
  credits: number | null;
  description: string | null;
  department_id: number;
  Department?: Department;
}

// ─── Helper: Generate random course code ──────────────
const generateCourseCode = (): string => {
  const prefix = "CRS";
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${prefix}-${timestamp}-${random}`;
};

// ─── Main Component ──────────────────────────────────────
const CourseManagement: React.FC = () => {
  const { t } = useTranslation();
  const [courses, setCourses] = useState<Course[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  // Filter state
  const [searchTerm, setSearchTerm] = useState("");
  const [filterDepartment, setFilterDepartment] = useState<number | "all">("all");

  // Modal state
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [formData, setFormData] = useState<Omit<Course, "course_id" | "Department">>({
    course_code: generateCourseCode(),
    course_title: "",
    credits: null,
    description: "",
    department_id: 0,
  });
  const [submitting, setSubmitting] = useState(false);

  // Detail modal
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);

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
      const [courseRes, deptRes] = await Promise.all([
        request<{ data: Course[] }>("/course", "GET"),
        request<{ data: Department[] }>("/department", "GET"),
      ]);

      const deptMap = new Map<number, Department>();
      (deptRes.data || []).forEach((d) => deptMap.set(d.department_id, d));

      const coursesWithDept = (courseRes.data || []).map((c) => ({
        ...c,
        Department: deptMap.get(c.department_id),
      }));

      setCourses(coursesWithDept);
      setDepartments(deptRes.data || []);
    } catch (error) {
      console.error("Fetch error:", error);
      showAlert("error", "Could not load course data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // ─── Filtering ──────────────────────────────────────────
  const filteredCourses = courses.filter((c) => {
    const matchSearch =
      c.course_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.course_title.toLowerCase().includes(searchTerm.toLowerCase());
    const matchDept = filterDepartment === "all" || c.department_id === filterDepartment;
    return matchSearch && matchDept;
  });

  // ─── Stats ──────────────────────────────────────────────
  const totalCourses = courses.length;
  const totalDepartments = departments.length;
  const totalCredits = courses.reduce((sum, c) => sum + (c.credits || 0), 0);

  // ─── CRUD handlers ──────────────────────────────────────
  const openCreateModal = () => {
    if (!isAdmin) {
      showAlert("warning", "Only admins can create courses.");
      return;
    }
    setEditingCourse(null);
    setFormData({
      course_code: generateCourseCode(),
      course_title: "",
      credits: null,
      description: "",
      department_id: departments.length > 0 ? departments[0].department_id : 0,
    });
    setShowFormModal(true);
  };

  const openEditModal = (course: Course) => {
    if (!isAdmin) {
      showAlert("warning", "Only admins can edit courses.");
      return;
    }
    setEditingCourse(course);
    setFormData({
      course_code: course.course_code,
      course_title: course.course_title,
      credits: course.credits,
      description: course.description || "",
      department_id: course.department_id,
    });
    setShowFormModal(true);
  };

  const handleDelete = async (course: Course) => {
    if (!isAdmin) {
      showAlert("warning", "Only admins can delete courses.");
      return;
    }
    const confirm = await showConfirm(
      "Delete Course",
      `Are you sure you want to delete "${course.course_code}"?`,
      "Yes, delete"
    );
    if (!confirm.isConfirmed) return;
    try {
      await request(`/course/${course.course_id}`, "DELETE");
      showAlert("success", "Course deleted.");
      fetchData();
    } catch (error: any) {
      showAlert("error", error.message || "Could not delete course.");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = { ...formData };
      const url = editingCourse ? `/course/${editingCourse.course_id}` : "/course";
      const method = editingCourse ? "PUT" : "POST";
      await request(url, method, payload);
      showAlert("success", editingCourse ? "Course updated." : "Course created.");
      setShowFormModal(false);
      fetchData();
    } catch (error: any) {
      showAlert("error", error.message || "Operation failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const openDetail = (course: Course) => {
    setSelectedCourse(course);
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
            <BookOpen className="h-7 w-7 text-indigo-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-800">{t("course:title")}</h1>
            <p className="text-sm text-gray-500">
              {isAdmin ? "Full access to manage all courses." : "View only mode."}
            </p>
          </div>
        </div>
        {isAdmin && (
          <button
            onClick={openCreateModal}
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 transition-all hover:shadow-md"
          >
            <Plus className="h-4 w-4" />
            Add Course
          </button>
        )}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <StatCard
          label="Total Courses"
          value={totalCourses}
          icon={BookOpen}
          color="bg-blue-50 text-blue-700"
        />
        <StatCard
          label="Departments"
          value={totalDepartments}
          icon={Building}
          color="bg-indigo-50 text-indigo-700"
        />
        <StatCard
          label="Total Credits"
          value={totalCredits}
          icon={Award}
          color="bg-green-50 text-green-700"
        />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-white p-5 shadow-sm border border-gray-100">
        <div className="flex-1 min-w-[200px] relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder={t("course:search")}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-lg border border-gray-200 pl-10 pr-4 py-2.5 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-gray-400" />
          <select
            value={filterDepartment}
            onChange={(e) =>
              setFilterDepartment(e.target.value === "all" ? "all" : Number(e.target.value))
            }
            className="rounded-lg border border-gray-200 px-3 py-2.5 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          >
            <option value="all">{t("course:allDepartments")}</option>
            {departments.map((d) => (
              <option key={d.department_id} value={d.department_id}>
               ·  {d.department_name}
              </option>
            ))}
          </select>
        </div>

        <span className="text-sm text-gray-500 ml-auto">
          Showing <span className="font-medium">{filteredCourses.length}</span> courses
        </span>
      </div>

      {/* Course Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredCourses.length === 0 ? (
          <div className="col-span-full flex flex-col items-center justify-center py-16 bg-white rounded-2xl border border-gray-100">
            <BookOpen className="h-14 w-14 text-gray-300 mb-4" />
            <p className="text-gray-500 text-lg">{t("course:noCourses")}</p>
            <p className="text-sm text-gray-400 mt-1">{t("course:noCoursesMessage")}</p>
          </div>
        ) : (
          filteredCourses.map((course) => (
            <CourseCard
              key={course.course_id}
              course={course}
              onEdit={() => openEditModal(course)}
              onDelete={() => handleDelete(course)}
              onView={() => openDetail(course)}
              isAdmin={isAdmin}
            />
          ))
        )}
      </div>

      {/* ─── Detail Modal ──────────────────────────────────── */}
      {showDetailModal && selectedCourse && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-8 shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 pb-4 mb-4">
              <h2 className="text-2xl font-bold text-gray-800">
                {selectedCourse.course_code} – {selectedCourse.course_title}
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
                <span className="text-gray-500">Course Code</span>
                <span className="font-medium text-gray-800">{selectedCourse.course_code}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-gray-50">
                <span className="text-gray-500">Title</span>
                <span className="font-medium text-gray-800">{selectedCourse.course_title}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-gray-50">
                <span className="text-gray-500">Credits</span>
                <span className="font-medium text-gray-800">{selectedCourse.credits || "N/A"}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-gray-50">
                <span className="text-gray-500">Department</span>
                <span className="font-medium text-gray-800">
                  {selectedCourse.Department?.department_name || "N/A"}
                </span>
              </div>
              {selectedCourse.description && (
                <div className="py-2">
                  <span className="text-gray-500">Description</span>
                  <p className="text-gray-700 mt-1 text-sm">{selectedCourse.description}</p>
                </div>
              )}
            </div>
            <div className="mt-6 flex justify-end gap-3 border-t border-gray-100 pt-6">
              {isAdmin && (
                <>
                  <button
                    onClick={() => {
                      setShowDetailModal(false);
                      openEditModal(selectedCourse);
                    }}
                    className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 transition"
                  >
                    Edit
                  </button>
                  {/* <button
                    onClick={() => {
                      setShowDetailModal(false);
                      handleDelete(selectedCourse);
                    }}
                    className="rounded-lg bg-red-50 px-5 py-2.5 text-sm font-medium text-red-600 hover:bg-red-100 transition"
                  >
                    Delete
                  </button> */}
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
                {editingCourse ? <Edit className="h-5 w-5 text-indigo-600" /> : <Plus className="h-5 w-5 text-indigo-600" />}
                {editingCourse ? "Edit Course" : "Add Course"}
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
                <div>
                  <label className="block text-sm font-medium text-gray-700">{t("course:courseCode")}</label>
                  <div className="flex gap-2 mt-1">
                    <input
                      type="text"
                      required
                      value={formData.course_code}
                      onChange={(e) => setFormData({ ...formData, course_code: e.target.value.toUpperCase() })}
                      className="flex-1 rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                      placeholder="e.g., CS101"
                    />
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, course_code: generateCourseCode() })}
                      className="flex items-center gap-1 rounded-lg bg-gray-100 px-3 py-2.5 text-sm text-gray-700 hover:bg-gray-200 transition"
                      title="Generate random code"
                    >
                      <Sparkles className="h-4 w-4" />
                      Generate
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">{t("course:courseTitle")}</label>
                  <input
                    type="text"
                    required
                    value={formData.course_title}
                    onChange={(e) => setFormData({ ...formData, course_title: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                    placeholder="e.g., Introduction to Programming"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">{t("course:department")}</label>
                  <select
                    required
                    value={formData.department_id}
                    onChange={(e) => setFormData({ ...formData, department_id: Number(e.target.value) })}
                    className="mt-1 w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  >
                    <option value={0}>{t("course:selectDepartment")}</option>
                    {departments.map((d) => (
                      <option key={d.department_id} value={d.department_id}>
                      ·   {d.department_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">{t("course:credits")}</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.credits || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, credits: e.target.value ? Number(e.target.value) : null })
                    }
                    className="mt-1 w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                    placeholder="e.g., 3"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">{t("course:description")}</label>
                  <textarea
                    value={formData.description || ""}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={3}
                    className="mt-1 w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200 resize-none"
                    placeholder="Course description (optional)"
                  />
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
                  {submitting ? "Saving..." : editingCourse ? "Update" : "Create"}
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

// ─── Course Card ──────────────────────────────────────────
const CourseCard: React.FC<{
  course: Course;
  onEdit: () => void;
  onDelete: () => void;
  onView: () => void;
  isAdmin: boolean;
}> = ({ course, onEdit, onDelete, onView, isAdmin }) => {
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
        <div className="p-2 bg-indigo-50 rounded-xl">
          <BookOpen className="h-5 w-5 text-indigo-600" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-mono font-bold text-indigo-600">
              {course.course_code}
            </span>
            {course.credits && (
              <span className="inline-flex items-center gap-0.5 text-xs bg-gray-100 px-2 py-0.5 rounded-full text-gray-600">
                <Award className="h-3 w-3" />
                {course.credits}
              </span>
            )}
          </div>
          <h3 className="text-lg font-bold text-gray-800 mt-1 truncate">{course.course_title}</h3>
          {course.Department && (
            <p className="text-sm text-gray-500 flex items-center gap-1">
              <Building className="h-3.5 w-3.5" />
              {course.Department.department_name}
            </p>
          )}
        </div>
      </div>

      {course.description && (
        <p className="mt-2 text-sm text-gray-500 line-clamp-2">{course.description}</p>
      )}

      <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3">
        <span className="text-xs text-gray-400">Click for details</span>
        <Eye className="h-4 w-4 text-gray-400 group-hover:text-indigo-600 transition-colors" />
      </div>
    </div>
  );
};

export default CourseManagement;
