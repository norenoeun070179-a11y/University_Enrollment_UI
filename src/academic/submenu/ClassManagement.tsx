import React, { useState, useEffect } from "react";
import {
  BookOpen,
  Plus,
  Edit,
  Trash2,
  Search,
  Filter,
  Loader2,
  Calendar,
  Clock,
  Building,
  X,
  CheckCircle,
  Eye,
  CalendarDays,
  GraduationCap,
} from "lucide-react";
import { showAlert, showConfirm } from "../../utils/alert";
import request from "../../utils/request";
import { useTranslation } from "react-i18next";

// ─── Types ──────────────────────────────────────────────
interface Department {
  department_id: number;
  department_name: string;
}

interface ClassType {
  class_id: number;
  class_name: string;
  semester: string;
  year: number;
  schedule: "morning" | "afternoon" | "night";
  department_id: number;
  Department?: Department;
}

interface Schedule {
  schedule_id: number;
  class_id: number;
  day_of_week: string;
  start_time: string;
  end_time: string;
  classroom_id: number;        // or class_room_id – we'll handle both
  course_id: number;
  lecturer_id: number;
}

interface Course {
  course_id: number;
  course_title: string;
  course_code: string;
}

interface Lecturer {
  lecturer_id: number;
  first_name: string;
  last_name: string;
}

interface Classroom {
  classroom_id: number;
  building_name: string;
  room_number: string;
}

// ─── Main Component ──────────────────────────────────────
const ClassManagement: React.FC = () => {
  const { t } = useTranslation();
  const [classes, setClasses] = useState<ClassType[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [allCourses, setAllCourses] = useState<Course[]>([]);
  const [allLecturers, setAllLecturers] = useState<Lecturer[]>([]);
  const [allClassrooms, setAllClassrooms] = useState<Classroom[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  // Filter state
  const [searchTerm, setSearchTerm] = useState("");
  const [filterDepartment, setFilterDepartment] = useState<number | "all">("all");

  // Modal state for class detail
  const [selectedClass, setSelectedClass] = useState<ClassType | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [loadingSchedules, setLoadingSchedules] = useState(false);

  // Modal state for create/edit
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassType | null>(null);
  const [formData, setFormData] = useState<Omit<ClassType, "class_id" | "Department" | "semester">>({
    class_name: "",
    year: 1,
    schedule: "morning",
    department_id: 0,
  });
  const [submitting, setSubmitting] = useState(false);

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
      const [classRes, deptRes, courseRes, lecturerRes, roomRes] = await Promise.all([
        request<{ data: ClassType[] }>("/class", "GET"),
        request<{ data: Department[] }>("/department", "GET"),
        request<{ data: Course[] }>("/course", "GET"),
        request<{ data: Lecturer[] }>("/lecturer", "GET"),
        request<{ data: Classroom[] }>("/room", "GET"),
      ]);

      setClasses(classRes.data || []);
      setDepartments(deptRes.data || []);
      setAllCourses(courseRes.data || []);
      setAllLecturers(lecturerRes.data || []);
      setAllClassrooms(roomRes.data || []);
    } catch (error) {
      console.error("Fetch error:", error);
      showAlert("error", t("class:loadError"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // ─── Fetch schedules for a class ──────────────────────
  const fetchSchedules = async (classId: number) => {
    setLoadingSchedules(true);
    try {
      const res = await request<{ data: Schedule[] }>(`/schedule?class_id=${classId}`, "GET");
      setSchedules(res.data || []);
    } catch (error) {
      console.error("Error fetching schedules:", error);
      setSchedules([]);
    } finally {
      setLoadingSchedules(false);
    }
  };

  // ─── Open detail modal ──────────────────────────────
  const openDetailModal = (cls: ClassType) => {
    setSelectedClass(cls);
    fetchSchedules(cls.class_id);
    setShowDetailModal(true);
  };

  // ─── Filtering ──────────────────────────────────────────
  const filteredClasses = classes.filter((c) => {
    const matchSearch = c.class_name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchDept = filterDepartment === "all" || c.department_id === filterDepartment;
    return matchSearch && matchDept;
  });

  // ─── Stats ──────────────────────────────────────────────
  const totalClasses = classes.length;
  const totalDepartments = departments.length;
  const activeClasses = classes.filter((c) => c.schedule).length;

  // ─── CRUD handlers ──────────────────────────────────────
  const openCreateModal = () => {
    if (!isAdmin) {
      showAlert("warning", t("class:adminCreateOnly"));
      return;
    }
    setEditingClass(null);
    setFormData({
      class_name: "",
      year: 1,
      schedule: "morning",
      department_id: departments.length > 0 ? departments[0].department_id : 0,
    });
    setShowFormModal(true);
  };

  const openEditModal = (cls: ClassType) => {
    if (!isAdmin) {
      showAlert("warning", t("class:adminEditOnly"));
      return;
    }
    setEditingClass(cls);
    setFormData({
      class_name: cls.class_name,
      year: cls.year,
      schedule: cls.schedule,
      department_id: cls.department_id,
    });
    setShowFormModal(true);
  };

  const handleDelete = async (cls: ClassType) => {
    if (!isAdmin) {
      showAlert("warning", t("class:adminDeleteOnly"));
      return;
    }
    const confirm = await showConfirm(
      "Delete Class",
      `Are you sure you want to delete "${cls.class_name}"?`,
      "Yes, delete"
    );
    if (!confirm.isConfirmed) return;
    try {
      await request(`/class/${cls.class_id}`, "DELETE");
      showAlert("success", "Class deleted.");
      fetchData();
    } catch (error: any) {
      showAlert("error", error.message || "Could not delete class.");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = { ...formData };
      const url = editingClass ? `/class/${editingClass.class_id}` : "/class";
      const method = editingClass ? "PUT" : "POST";
      await request(url, method, payload);
      showAlert("success", editingClass ? "Class updated." : "Class created.");
      setShowFormModal(false);
      fetchData();
    } catch (error: any) {
      showAlert("error", error.message || "Operation failed.");
    } finally {
      setSubmitting(false);
    }
  };

  // ─── Schedule badge helper ──────────────────────────────
  const getScheduleBadge = (schedule: string) => {
    const map: Record<string, string> = {
      morning: "bg-blue-50 text-blue-700",
      afternoon: "bg-yellow-50 text-yellow-700",
      night: "bg-indigo-50 text-indigo-700",
    };
    return map[schedule] || "bg-gray-100 text-gray-700";
  };

  // ─── Render ──────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  // Build maps for quick name lookup
  const courseMap = new Map(allCourses.map(c => [c.course_id, c.course_title]));
  const lecturerMap = new Map(allLecturers.map(l => [l.lecturer_id, `${l.first_name} ${l.last_name}`]));
  const roomMap = new Map(allClassrooms.map(r => [r.classroom_id, `${r.building_name} - ${r.room_number}`]));

  return (
    <div className="space-y-8 p-6 md:p-8 max-w mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-indigo-50 rounded-2xl">
            <BookOpen className="h-7 w-7 text-indigo-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-800">{t("class:title")}</h1>
            <p className="text-sm text-gray-500">
              {isAdmin ? "Full access to manage all classes." : "View only mode."}
            </p>
          </div>
        </div>
        {isAdmin && (
          <button
            onClick={openCreateModal}
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 transition-all hover:shadow-md"
          >
            <Plus className="h-4 w-4" />
            Add Class
          </button>
        )}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Classes"
          value={totalClasses}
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
          label="Active Classes"
          value={activeClasses}
          icon={CheckCircle}
          color="bg-green-50 text-green-700"
        />
        <StatCard
          label="Schedules"
          value={classes.reduce((sum, c) => sum + (c.schedule ? 1 : 0), 0)}
          icon={CalendarDays}
          color="bg-amber-50 text-amber-700"
        />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-white p-5 shadow-sm border border-gray-100">
        <div className="flex-1 min-w-[200px] relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder={t("class:search")}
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
            <option value="all">{t("class:allDepartments")}</option>
            {departments.map((d) => (
              <option key={d.department_id} value={d.department_id}>
              ·  {d.department_name}
              </option>
            ))}
          </select>
        </div>

        <span className="text-sm text-gray-500 ml-auto">
          Showing <span className="font-medium">{filteredClasses.length}</span> classes
        </span>
      </div>

      {/* Class Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredClasses.length === 0 ? (
          <div className="col-span-full flex flex-col items-center justify-center py-16 bg-white rounded-2xl border border-gray-100">
            <BookOpen className="h-14 w-14 text-gray-300 mb-4" />
            <p className="text-gray-500 text-lg">{t("class:noClasses")}</p>
            <p className="text-sm text-gray-400 mt-1">{t("class:noClassesMessage")}</p>
          </div>
        ) : (
          filteredClasses.map((cls) => (
            <ClassCard
              key={cls.class_id}
              cls={cls}
              departmentName={departments.find((d) => d.department_id === cls.department_id)?.department_name || "N/A"}
              onEdit={() => openEditModal(cls)}
              onDelete={() => handleDelete(cls)}
              onView={() => openDetailModal(cls)}
              isAdmin={isAdmin}
            />
          ))
        )}
      </div>

      {/* ─── Class Detail Modal ────────────────────────── */}
      {showDetailModal && selectedClass && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="w-full max-w-4xl rounded-2xl bg-white p-8 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-gray-100 pb-4 mb-4">
              <div>
                <h2 className="text-2xl font-bold text-gray-800">{selectedClass.class_name}</h2>
                <p className="text-sm text-gray-500 flex items-center gap-2 mt-1">
                  <Building className="h-4 w-4" />
                  {departments.find((d) => d.department_id === selectedClass.department_id)?.department_name || "N/A"}
                </p>
              </div>
              <button
                onClick={() => setShowDetailModal(false)}
                className="rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            {/* Quick info chips */}
            <div className="flex flex-wrap gap-3 mb-6">
              <div className="bg-gray-50 rounded-xl px-4 py-2 flex items-center gap-2 text-sm">
                <Calendar className="h-4 w-4 text-indigo-600" />
                <span className="font-medium">{selectedClass.semester}</span>
              </div>
              <div className="bg-gray-50 rounded-xl px-4 py-2 flex items-center gap-2 text-sm">
                <GraduationCap className="h-4 w-4 text-indigo-600" />
                <span className="font-medium">Year {selectedClass.year}</span>
              </div>
              <div className={`bg-gray-50 rounded-xl px-4 py-2 flex items-center gap-2 text-sm ${getScheduleBadge(selectedClass.schedule)}`}>
                <Clock className="h-4 w-4" />
                <span className="font-medium capitalize">{selectedClass.schedule}</span>
              </div>
            </div>

            {/* Schedules section */}
            <div className="border-t border-gray-100 pt-4">
              <h3 className="text-lg font-semibold text-gray-800 mb-3 flex items-center gap-2">
                <CalendarDays className="h-5 w-5 text-indigo-600" />
                Schedules ({schedules.length})
              </h3>
              {loadingSchedules ? (
                <div className="flex justify-center py-6">
                  <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
                </div>
              ) : schedules.length === 0 ? (
                <p className="text-gray-500 text-center py-6">{t("class:noSchedules")}</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{t("class:day")}</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{t("class:time")}</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{t("class:course")}</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{t("class:lecturer")}</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{t("class:room")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {schedules.map((s) => {
                        // Try to get room ID from either `classroom_id` or `class_room_id`
                        const roomId = (s as any).room_id ?? (s as any).room_id;
                        const courseName = courseMap.get(s.course_id) || `Course #${s.course_id}`;
                        const lecturerName = lecturerMap.get(s.lecturer_id) || `Lecturer #${s.lecturer_id}`;
                        const roomName = roomMap.get(roomId) || `Room #${roomId}`;

                        return (
                          <tr key={s.schedule_id} className="hover:bg-gray-50 transition">
                            <td className="px-4 py-3 text-sm text-gray-700">{s.day_of_week}</td>
                            <td className="px-4 py-3 text-sm text-gray-700">
                              {s.start_time} – {s.end_time}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-700">{courseName}</td>
                            <td className="px-4 py-3 text-sm text-gray-700">{lecturerName}</td>
                            <td className="px-4 py-3 text-sm text-gray-700">{roomName}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-end">
              {isAdmin && (
                <button
                  onClick={() => {
                    setShowDetailModal(false);
                    openEditModal(selectedClass);
                  }}
                  className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 transition"
                >
                  Edit Class
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ─── Create/Edit Modal ────────────────────────── */}
      {showFormModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-8 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="mb-6 flex items-center justify-between border-b border-gray-100 pb-4">
              <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                {editingClass ? <Edit className="h-5 w-5 text-indigo-600" /> : <Plus className="h-5 w-5 text-indigo-600" />}
                {editingClass ? "Edit Class" : "Add Class"}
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
                  <label className="block text-sm font-medium text-gray-700">{t("class:className")}</label>
                  <input
                    type="text"
                    required
                    value={formData.class_name}
                    onChange={(e) => setFormData({ ...formData, class_name: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">{t("class:department")}</label>
                  <select
                    required
                    value={formData.department_id}
                    onChange={(e) => setFormData({ ...formData, department_id: Number(e.target.value) })}
                    className="mt-1 w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  >
                    <option value={0}>{t("class:selectDepartment")}</option>
                    {departments.map((d) => (
                      <option key={d.department_id} value={d.department_id}>
                       ·  {d.department_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">{t("class:year")} *</label>
                  <select
                    required
                    value={formData.year}
                    onChange={(e) => setFormData({ ...formData, year: Number(e.target.value) })}
                    className="mt-1 w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-400 focus:outline-none"
                  >
                    <option value={1}>·  Year 1</option>
                    <option value={2}>·  Year 2</option>
                    <option value={3}>·  Year 3</option>
                    <option value={4}>·  Year 4</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">{t("class:schedule")} *</label>
                  <select
                    required
                    value={formData.schedule}
                    onChange={(e) => setFormData({ ...formData, schedule: e.target.value as any })}
                    className="mt-1 w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-400 focus:outline-none"
                  >
                    <option value="morning">·  {t("class:morning")}</option>
                    <option value="afternoon">·  {t("class:afternoon")}</option>
                    <option value="night">·  {t("class:night")}</option>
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
                  {submitting ? "Saving..." : editingClass ? "Update" : "Create"}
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

// ─── Class Card ──────────────────────────────────────────
const ClassCard: React.FC<{
  cls: ClassType;
  departmentName: string;
  onEdit: () => void;
  onDelete: () => void;
  onView: () => void;
  isAdmin: boolean;
}> = ({ cls, departmentName, onEdit, onDelete, onView, isAdmin }) => {
  const scheduleBadge = {
    morning: "bg-blue-50 text-blue-700",
    afternoon: "bg-yellow-50 text-yellow-700",
    night: "bg-indigo-50 text-indigo-700",
  }[cls.schedule] || "bg-gray-100 text-gray-700";

  return (
    <div className="group bg-white rounded-2xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-all hover:-translate-y-1 relative cursor-pointer" onClick={onView}>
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
          <h3 className="text-lg font-bold text-gray-800 truncate pr-12">{cls.class_name}</h3>
          <p className="text-sm text-gray-500 flex items-center gap-1">
            <Building className="h-3.5 w-3.5" />
            {departmentName}
          </p>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
        <div className="flex items-center gap-1">
          <Calendar className="h-4 w-4 text-gray-400" />
          <span className="text-gray-500">Semester:</span>
          <span className="font-medium text-gray-800">{cls.semester}</span>
        </div>
        <div className="flex items-center gap-1">
          <GraduationCap className="h-4 w-4 text-gray-400" />
          <span className="text-gray-500">Year:</span>
          <span className="font-medium text-gray-800">{cls.year}</span>
        </div>
        <div className="col-span-2 flex items-center gap-1">
          <Clock className="h-4 w-4 text-gray-400" />
          <span className="text-gray-500">Schedule:</span>
          <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${scheduleBadge}`}>
            {cls.schedule.charAt(0).toUpperCase() + cls.schedule.slice(1)}
          </span>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3">
        <span className="text-xs text-gray-400">Click for details</span>
        <Eye className="h-4 w-4 text-gray-400 group-hover:text-indigo-600 transition-colors" />
      </div>
    </div>
  );
};

export default ClassManagement;
