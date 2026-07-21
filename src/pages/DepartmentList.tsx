import React, { useState, useEffect } from "react";
import {
  Building,
  Users,
  BookOpen,
  GraduationCap,
  DollarSign,
  Phone,
  MapPin,
  Edit,
  Trash2,
  Plus,
  Search,
  Filter,
  TrendingUp,
  School,
  UserCog,
  X,
  ChevronRight,
  Loader2,
  Calendar,
  Clock,
} from "lucide-react";
import { showAlert, showConfirm } from "../utils/alert";
import request from "../utils/request";
import { useTranslation } from "react-i18next";

// ─── Types ──────────────────────────────────────────────
interface Department {
  department_id: number;
  department_name: string;
  office_location: string;
  phone: string;
  price_semester: number;
}

interface Class {
  class_id: number;
  class_name: string;
  department_id: number;
  year: number;
  semester: string;
  schedule?: string;
}

interface Course {
  course_id: number;
  course_code: string;
  course_title: string;
  department_id: number;
  credits: number;
}

interface Enrollment {
  enrollment_id: number;
  student_id: number;
  class_id: number;
  department_id: number;
  status: string;
}

interface Lecturer {
  lecturer_id: number;
  first_name: string;
  last_name: string;
  email: string;
  course_id: number;
}

interface DepartmentStats {
  department: Department;
  classCount: number;
  courseCount: number;
  enrollmentCount: number;
  lecturerCount: number;
}

// ─── Main Component ──────────────────────────────────────
const DepartmentList: React.FC = () => {
  const { t } = useTranslation();
  const [departments, setDepartments] = useState<DepartmentStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  // Filters & sorting
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState<"name-asc" | "name-desc" | "price-asc" | "price-desc">("name-asc");
  const [minPrice, setMinPrice] = useState<number>(0);
  const [maxPrice, setMaxPrice] = useState<number>(10000);

  // Modal state for create/edit
  const [showModal, setShowModal] = useState(false);
  const [editingDept, setEditingDept] = useState<Department | null>(null);
  const [formData, setFormData] = useState<Partial<Department>>({
    department_name: "",
    office_location: "",
    phone: "",
    price_semester: 0,
  });
  const [submitting, setSubmitting] = useState(false);

  // Detail modal
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedDept, setSelectedDept] = useState<DepartmentStats | null>(null);
  const [activeTab, setActiveTab] = useState<"classes" | "courses" | "enrollments">("classes");

  // Data for modal
  const [classes, setClasses] = useState<Class[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);

  // ─── Check user role ──────────────────────────────────
  useEffect(() => {
    const checkUserRole = async () => {
      try {
        const user = await request<{ role?: string }>("/user", "GET");
        setIsAdmin(user?.role === "admin");
      } catch {
        setIsAdmin(false);
      }
    };
    checkUserRole();
  }, []);

  // ─── Fetch all data ──────────────────────────────────────
  const fetchData = async () => {
    try {
      setLoading(true);
      const [deptRes, classRes, courseRes, enrollRes, lecturerRes] = await Promise.all([
        request<{ data: Department[] }>("/department", "GET"),
        request<{ data: Class[] }>("/class", "GET"),
        request<{ data: Course[] }>("/course", "GET"),
        request<{ data: Enrollment[] }>("/enroll", "GET"),
        request<{ data: Lecturer[] }>("/lecturer", "GET"),
      ]);

      const departmentsData = deptRes.data || [];
      const classesData = classRes.data || [];
      const coursesData = courseRes.data || [];
      const enrollmentsData = enrollRes.data || [];
      const lecturersData = lecturerRes.data || [];

      setClasses(classesData);
      setCourses(coursesData);
      setEnrollments(enrollmentsData);

      const stats = departmentsData.map((dept) => {
        const classCount = classesData.filter((c) => c.department_id === dept.department_id).length;
        const courseCount = coursesData.filter((c) => c.department_id === dept.department_id).length;
        const enrollmentCount = enrollmentsData.filter((e) => e.department_id === dept.department_id).length;
        const courseIds = coursesData
          .filter((c) => c.department_id === dept.department_id)
          .map((c) => c.course_id);
        const lecturerCount = lecturersData.filter((l) => courseIds.includes(l.course_id)).length;

        return {
          department: dept,
          classCount,
          courseCount,
          enrollmentCount,
          lecturerCount,
        };
      });

      setDepartments(stats);
    } catch (error) {
      console.error("Fetch error:", error);
      showAlert("error", "Could not load department data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // ─── Filtering & Sorting ─────────────────────────────────
  const filtered = departments
    .filter((d) =>
      d.department.department_name.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .filter((d) => d.department.price_semester >= minPrice && d.department.price_semester <= maxPrice)
    .sort((a, b) => {
      if (sortBy === "name-asc") return a.department.department_name.localeCompare(b.department.department_name);
      if (sortBy === "name-desc") return b.department.department_name.localeCompare(a.department.department_name);
      if (sortBy === "price-asc") return a.department.price_semester - b.department.price_semester;
      if (sortBy === "price-desc") return b.department.price_semester - a.department.price_semester;
      return 0;
    });

  // ─── CRUD Handlers ──────────────────────────────────────
  const openCreateModal = () => {
    if (!isAdmin) {
      showAlert("warning", "Only admins can create departments.");
      return;
    }
    setEditingDept(null);
    setFormData({
      department_name: "",
      office_location: "",
      phone: "",
      price_semester: 0,
    });
    setShowModal(true);
  };

  const openEditModal = (dept: Department) => {
    if (!isAdmin) {
      showAlert("warning", "Only admins can edit departments.");
      return;
    }
    setEditingDept(dept);
    setFormData(dept);
    setShowModal(true);
  };

  const handleDelete = async (dept: Department) => {
    if (!isAdmin) {
      showAlert("warning", "Only admins can delete departments.");
      return;
    }
    const confirm = await showConfirm(
      "Delete Department",
      `Are you sure you want to delete "${dept.department_name}"?`,
      "Yes, delete"
    );
    if (!confirm.isConfirmed) return;
    try {
      await request(`/department/${dept.department_id}`, "DELETE");
      showAlert("success", "Department deleted.");
      fetchData();
    } catch (error: any) {
      showAlert("error", error.message || "Could not delete department.");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      showAlert("warning", "Only admins can perform this action.");
      return;
    }
    setSubmitting(true);
    try {
      const payload = { ...formData };
      const url = editingDept ? `/department/${editingDept.department_id}` : "/department";
      const method = editingDept ? "PUT" : "POST";
      await request(url, method, payload);
      showAlert("success", editingDept ? "Department updated." : "Department created.");
      setShowModal(false);
      fetchData();
    } catch (error: any) {
      showAlert("error", error.message || "Operation failed.");
    } finally {
      setSubmitting(false);
    }
  };

  // ─── Open detail modal ──────────────────────────────────
  const openDetail = (deptStats: DepartmentStats) => {
    setSelectedDept(deptStats);
    setActiveTab("classes");
    setShowDetailModal(true);
  };

  // ─── Stats ──────────────────────────────────────────────
  const totalDepts = departments.length;
  const totalProfessors = departments.reduce((sum, d) => sum + d.lecturerCount, 0);
  const totalStudents = departments.reduce((sum, d) => sum + d.enrollmentCount, 0);
  const avgPrice = totalDepts ? departments.reduce((sum, d) => sum + d.department.price_semester, 0) / totalDepts : 0;

  // ─── Render ──────────────────────────────────────────────
  if (loading && departments.length === 0) {
    return <LoadingSkeleton />;
  }

  return (
    <div className="space-y-8 p-6 md:p-8 max-w- mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-indigo-50 rounded-2xl">
            <Building className="h-7 w-7 text-indigo-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-800">{t("department:title", "University Departments")}</h1>
            <p className="text-sm text-gray-500">
              {t("department:subtitle", "Manage faculty distribution, student enrollment tracks, and interdisciplinary courses.")}
            </p>
          </div>
        </div>
        {isAdmin && (
          <button
            onClick={openCreateModal}
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 transition-all hover:shadow-md"
          >
            <Plus className="h-4 w-4" />
            {t("department:new", "New Department")}
          </button>
        )}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label={t("department:totalDepartments", "Total Departments")}
          value={totalDepts}
          icon={Building}
          color="bg-blue-50 text-blue-700"
          trend="+12%"
        />
        <StatCard
          label={t("department:professors", "Professors")}
          value={totalProfessors}
          icon={UserCog}
          color="bg-indigo-50 text-indigo-700"
          trend="+5%"
        />
        <StatCard
          label={t("department:students", "Students")}
          value={totalStudents}
          icon={Users}
          color="bg-green-50 text-green-700"
          trend="+18%"
        />
        <StatCard
          label={t("department:avgSemesterPrice", "Avg Semester Price")}
          value={`$${avgPrice.toFixed(0)}`}
          icon={DollarSign}
          color="bg-amber-50 text-amber-700"
          trend="+3%"
        />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-white p-5 shadow-sm border border-gray-100">
        <div className="flex-1 min-w-[200px] relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder={t("department:search", "Search departments...")}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-lg border border-gray-200 pl-10 pr-4 py-2.5 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-500 flex items-center gap-1">
            <Filter className="h-4 w-4" />
            {t("department:sort", "Sort:")}
          </span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="rounded-lg border border-gray-200 px-3 py-2.5 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          >
            <option value="name-asc">{t("department:nameAZ", "Name (A-Z)")}</option>
            <option value="name-desc">{t("department:nameZA", "Name (Z-A)")}</option>
            <option value="price-asc">{t("department:priceLowHigh", "Price (Low-High)")}</option>
            <option value="price-desc">{t("department:priceHighLow", "Price (High-Low)")}</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-500">Price:</span>
          <input
            type="number"
            placeholder={t("department:min", "Min")}
            value={minPrice}
            onChange={(e) => setMinPrice(Number(e.target.value))}
            className="w-20 rounded-lg border border-gray-200 px-2 py-2.5 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
          <span className="text-gray-400">–</span>
          <input
            type="number"
            placeholder={t("department:max", "Max")}
            value={maxPrice}
            onChange={(e) => setMaxPrice(Number(e.target.value))}
            className="w-20 rounded-lg border border-gray-200 px-2 py-2.5 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </div>

        <span className="text-sm text-gray-500 ml-auto">
          Showing <span className="font-medium">{filtered.length}</span> departments
        </span>
      </div>

      {/* Department Cards Grid */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 bg-white rounded-2xl border border-gray-100">
          <Building className="h-14 w-14 text-gray-300 mb-4" />
          <p className="text-gray-500 text-lg">{t("department:noDepartments", "No departments found")}</p>
          <p className="text-sm text-gray-400 mt-1">{t("department:noDepartmentsMessage", "Try adjusting your filters.")}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((dept) => (
            <DepartmentCard
              key={dept.department.department_id}
              dept={dept}
              onViewDetails={() => openDetail(dept)}
              onEdit={() => openEditModal(dept.department)}
              onDelete={() => handleDelete(dept.department)}
              isAdmin={isAdmin}
            />
          ))}
        </div>
      )}

      {/* ─── Create/Edit Modal ──────────────────────────── */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-8 shadow-2xl">
            <div className="mb-6 flex items-center justify-between border-b border-gray-100 pb-4">
              <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                {editingDept ? <Edit className="h-5 w-5 text-indigo-600" /> : <Plus className="h-5 w-5 text-indigo-600" />}
                {editingDept ? "Edit Department" : "New Department"}
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Department Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.department_name || ""}
                    onChange={(e) => setFormData({ ...formData, department_name: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Office Location</label>
                  <div className="relative mt-1">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                      type="text"
                      value={formData.office_location || ""}
                      onChange={(e) => setFormData({ ...formData, office_location: e.target.value })}
                      className="w-full rounded-lg border border-gray-200 pl-10 pr-4 py-2.5 focus:border-indigo-400 focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Phone</label>
                  <div className="relative mt-1">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                      type="text"
                      value={formData.phone || ""}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full rounded-lg border border-gray-200 pl-10 pr-4 py-2.5 focus:border-indigo-400 focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Price per Semester (USD)</label>
                  <div className="relative mt-1">
                    <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                      type="number"
                      value={formData.price_semester || 0}
                      onChange={(e) => setFormData({ ...formData, price_semester: Number(e.target.value) })}
                      className="w-full rounded-lg border border-gray-200 pl-10 pr-4 py-2.5 focus:border-indigo-400 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
              <div className="mt-8 flex justify-end gap-3 border-t border-gray-100 pt-6">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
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
                  {submitting ? "Saving..." : editingDept ? "Update" : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── Detail Modal ──────────────────────────────── */}
      {showDetailModal && selectedDept && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm overflow-y-auto py-8">
          <div className="w-full max-w-6xl rounded-2xl bg-white p-8 shadow-2xl max-h-[95vh] overflow-y-auto">
            {/* Header */}
            <div className="flex flex-wrap justify-between items-start gap-4 mb-6 pb-4 border-b border-gray-100">
              <div>
                <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                  <School className="h-6 w-6 text-indigo-600" />
                  {selectedDept.department.department_name}
                </h2>
                <div className="flex flex-wrap gap-4 mt-2 text-sm text-gray-500">
                  <span className="flex items-center gap-1">
                    <MapPin className="h-4 w-4" /> {selectedDept.department.office_location}
                  </span>
                  <span className="flex items-center gap-1">
                    <Phone className="h-4 w-4" /> {selectedDept.department.phone}
                  </span>
                  <span className="flex items-center gap-1">
                    <DollarSign className="h-4 w-4" /> ${selectedDept.department.price_semester}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setShowDetailModal(false)}
                className="rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            {/* Quick stats chips */}
            <div className="flex flex-wrap gap-4 mb-6">
              <div className="bg-gray-50 rounded-xl px-4 py-2 flex items-center gap-2 text-sm">
                <Users className="h-4 w-4 text-indigo-600" />
                <span className="font-medium">{selectedDept.enrollmentCount}</span> Students
              </div>
              <div className="bg-gray-50 rounded-xl px-4 py-2 flex items-center gap-2 text-sm">
                <UserCog className="h-4 w-4 text-indigo-600" />
                <span className="font-medium">{selectedDept.lecturerCount}</span> Lecturers
              </div>
              <div className="bg-gray-50 rounded-xl px-4 py-2 flex items-center gap-2 text-sm">
                <BookOpen className="h-4 w-4 text-indigo-600" />
                <span className="font-medium">{selectedDept.courseCount}</span> Courses
              </div>
              <div className="bg-gray-50 rounded-xl px-4 py-2 flex items-center gap-2 text-sm">
                <GraduationCap className="h-4 w-4 text-indigo-600" />
                <span className="font-medium">{selectedDept.classCount}</span> Classes
              </div>
            </div>

            {/* Tabs */}
            <div className="flex gap-6 mb-6 border-b border-gray-200">
              <TabButton
                label={`Classes (${selectedDept.classCount})`}
                active={activeTab === "classes"}
                onClick={() => setActiveTab("classes")}
              />
              <TabButton
                label={`Courses (${selectedDept.courseCount})`}
                active={activeTab === "courses"}
                onClick={() => setActiveTab("courses")}
              />
              <TabButton
                label={`Enrollments (${selectedDept.enrollmentCount})`}
                active={activeTab === "enrollments"}
                onClick={() => setActiveTab("enrollments")}
              />
            </div>

            {/* Tab Content */}
            <div className="mt-4">
              {activeTab === "classes" && (
                <ClassList
                  departmentId={selectedDept.department.department_id}
                  allClasses={classes}
                />
              )}
              {activeTab === "courses" && (
                <CourseList
                  departmentId={selectedDept.department.department_id}
                  allCourses={courses}
                />
              )}
              {activeTab === "enrollments" && (
                <EnrollmentList
                  departmentId={selectedDept.department.department_id}
                  allEnrollments={enrollments}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── Loading Skeleton ──────────────────────────────────
const LoadingSkeleton: React.FC = () => (
  <div className="space-y-8 p-6 md:p-8 max-w-7xl mx-auto">
    <div className="flex justify-between">
      <div className="space-y-3">
        <div className="h-8 w-56 bg-gray-200 rounded animate-pulse" />
        <div className="h-4 w-96 bg-gray-200 rounded animate-pulse" />
      </div>
      <div className="h-10 w-36 bg-gray-200 rounded animate-pulse" />
    </div>
    <div className="grid grid-cols-4 gap-5">
      {[...Array(4)].map((_, i) => (
        <div key={i} className="h-28 bg-gray-200 rounded-2xl animate-pulse" />
      ))}
    </div>
    <div className="flex gap-4">
      <div className="h-12 w-64 bg-gray-200 rounded animate-pulse" />
      <div className="h-12 w-32 bg-gray-200 rounded animate-pulse" />
    </div>
    <div className="grid grid-cols-3 gap-6">
      {[...Array(6)].map((_, i) => (
        <div key={i} className="h-56 bg-gray-200 rounded-2xl animate-pulse" />
      ))}
    </div>
  </div>
);

// ─── Stat Card ──────────────────────────────────────────
const StatCard: React.FC<{
  label: string;
  value: string | number;
  icon: React.ElementType;
  color: string;
  trend?: string;
}> = ({ label, value, icon: Icon, color, trend }) => (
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
    {trend && (
      <div className="mt-2 flex items-center gap-1 text-sm">
        <TrendingUp className="h-4 w-4 text-green-500" />
        <span className="text-green-600">{trend}</span>
      </div>
    )}
  </div>
);

// ─── Department Card ──────────────────────────────────
const DepartmentCard: React.FC<{
  dept: DepartmentStats;
  onViewDetails: () => void;
  onEdit: () => void;
  onDelete: () => void;
  isAdmin: boolean;
}> = ({ dept, onViewDetails, onEdit, onDelete, isAdmin }) => {
  const { department, classCount, courseCount, enrollmentCount, lecturerCount } = dept;

  return (
    <div className="group bg-white rounded-2xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-all hover:-translate-y-1 relative">
      {isAdmin && (
        <div className="absolute top-3 right-3 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={onEdit}
            className="p-1.5 rounded-full hover:bg-gray-100 text-gray-400 hover:text-indigo-600 transition-colors"
            title="Edit"
          >
            <Edit className="h-4 w-4" />
          </button>
          <button
            onClick={onDelete}
            className="p-1.5 rounded-full hover:bg-gray-100 text-gray-400 hover:text-red-600 transition-colors"
            title="Delete"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="flex items-start gap-3">
        <div className="p-2 bg-indigo-50 rounded-xl">
          <Building className="h-5 w-5 text-indigo-600" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-lg font-bold text-gray-800 truncate pr-12">{department.department_name}</h3>
          <p className="text-sm text-gray-500">College of Academic Excellence</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 mt-4 text-sm">
        <div className="flex items-center gap-1">
          <UserCog className="h-4 w-4 text-gray-400" />
          <span className="text-gray-500">Faculty:</span>
          <span className="font-medium text-gray-800">{lecturerCount}</span>
        </div>
        <div className="flex items-center gap-1">
          <Users className="h-4 w-4 text-gray-400" />
          <span className="text-gray-500">Enrollment:</span>
          <span className="font-medium text-gray-800">{enrollmentCount}</span>
        </div>
        <div className="flex items-center gap-1">
          <BookOpen className="h-4 w-4 text-gray-400" />
          <span className="text-gray-500">Courses:</span>
          <span className="font-medium text-gray-800">{courseCount}</span>
        </div>
        <div className="flex items-center gap-1">
          <GraduationCap className="h-4 w-4 text-gray-400" />
          <span className="text-gray-500">Classes:</span>
          <span className="font-medium text-gray-800">{classCount}</span>
        </div>
        <div className="col-span-2 mt-1 flex items-center gap-1">
          <DollarSign className="h-4 w-4 text-gray-400" />
          <span className="text-gray-500">Price/Semester:</span>
          <span className="font-medium text-gray-800">${department.price_semester}</span>
        </div>
      </div>

      <button
        onClick={onViewDetails}
        className="mt-4 text-indigo-600 hover:text-indigo-700 text-sm font-medium flex items-center gap-1 group-hover:gap-2 transition-all"
      >
        View Details
        <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
      </button>
    </div>
  );
};

// ─── Tab Button ──────────────────────────────────────────
const TabButton: React.FC<{
  label: string;
  active: boolean;
  onClick: () => void;
}> = ({ label, active, onClick }) => (
  <button
    onClick={onClick}
    className={`pb-3 px-1 text-sm font-medium transition-colors border-b-2 ${
      active
        ? "text-indigo-600 border-indigo-500"
        : "text-gray-500 border-transparent hover:text-gray-700 hover:border-gray-300"
    }`}
  >
    {label}
  </button>
);

// ─── Class List ──────────────────────────────────────────
const ClassList: React.FC<{ departmentId: number; allClasses: Class[] }> = ({
  departmentId,
  allClasses,
}) => {
  const filtered = allClasses.filter((c) => c.department_id === departmentId);
  if (filtered.length === 0) return <p className="text-gray-500 text-sm">No classes for this department.</p>;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {filtered.map((c) => (
        <div key={c.class_id} className="bg-gray-50 rounded-xl p-4 flex items-center gap-3 hover:bg-gray-100 transition">
          <div className="p-2 bg-indigo-100 rounded-lg">
            <School className="h-5 w-5 text-indigo-600" />
          </div>
          <div>
            <h4 className="font-medium text-gray-800">{c.class_name}</h4>
            <p className="text-sm text-gray-500 flex items-center gap-2">
              <Calendar className="h-3 w-3" /> {c.semester} {c.year}
              {c.schedule && (
                <>
                  <span className="text-gray-300">|</span>
                  <Clock className="h-3 w-3" /> {c.schedule}
                </>
              )}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
};

// ─── Course List ──────────────────────────────────────────
const CourseList: React.FC<{ departmentId: number; allCourses: Course[] }> = ({
  departmentId,
  allCourses,
}) => {
  const filtered = allCourses.filter((c) => c.department_id === departmentId);
  if (filtered.length === 0) return <p className="text-gray-500 text-sm">No courses for this department.</p>;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {filtered.map((c) => (
        <div key={c.course_id} className="bg-gray-50 rounded-xl p-4 flex items-center gap-3 hover:bg-gray-100 transition">
          <div className="p-2 bg-green-100 rounded-lg">
            <BookOpen className="h-5 w-5 text-green-600" />
          </div>
          <div>
            <h4 className="font-medium text-gray-800">{c.course_title}</h4>
            <p className="text-sm text-gray-500">
              {c.course_code} · {c.credits} credits
            </p>
          </div>
        </div>
      ))}
    </div>
  );
};

// ─── Enrollment List ──────────────────────────────────────
const EnrollmentList: React.FC<{ departmentId: number; allEnrollments: Enrollment[] }> = ({
  departmentId,
  allEnrollments,
}) => {
  const filtered = allEnrollments.filter((e) => e.department_id === departmentId);
  if (filtered.length === 0) return <p className="text-gray-500 text-sm">No enrollments for this department.</p>;

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-500">Student</th>
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-500">Class</th>
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-500">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {filtered.map((e) => (
            <tr key={e.enrollment_id} className="hover:bg-gray-50 transition">
              <td className="px-4 py-3 text-sm text-gray-700">Student #{e.student_id}</td>
              <td className="px-4 py-3 text-sm text-gray-700">Class #{e.class_id}</td>
              <td className="px-4 py-3 text-sm">
                <span
                  className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                    e.status === "Active"
                      ? "bg-green-100 text-green-800"
                      : e.status === "Graduated"
                      ? "bg-blue-100 text-blue-800"
                      : "bg-yellow-100 text-yellow-800"
                  }`}
                >
                  {e.status}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default DepartmentList;