import React, { useState, useEffect } from "react";
import {
  CalendarDays,
  Plus,
  Edit,
  Trash2,
  Filter,
  Loader2,
  X,
  Eye,
  School,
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

interface ClassType {
  class_id: number;
  class_name: string;
  department_id: number;
  semester: string;
  year: number;
  schedule: string;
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
  course_id: number | null;
}

interface Classroom {
  room_id: number;
  building_name: string;
  room_number: string;
}

interface Schedule {
  schedule_id: number;
  class_id: number;
  day_of_week: string;
  start_time: string;
  end_time: string;
  classroom_id: number;
  course_id: number;
  lecturer_id: number;
  Class?: ClassType;
  Classroom?: Classroom;
  Course?: Course;
  Lecturer?: Lecturer;
}

// ─── Helper ──────────────────────────────────────────────
const getScheduleBadge = (schedule: string) => {
  const map: Record<string, string> = {
    morning: "bg-blue-50 text-blue-700",
    afternoon: "bg-yellow-50 text-yellow-700",
    night: "bg-indigo-50 text-indigo-700",
  };
  return map[schedule] || "bg-gray-100 text-gray-700";
};

// ─── Main Component ──────────────────────────────────────
const ScheduleManagement: React.FC = () => {
  const { t } = useTranslation();
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [classes, setClasses] = useState<ClassType[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [lecturers, setLecturers] = useState<Lecturer[]>([]);
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  // ─── Class selection ────────────────────────────────
  const [selectedClassId, setSelectedClassId] = useState<number | null>(null);
  const [viewMode, setViewMode] = useState<"classes" | "schedules">("classes");

  // ─── Filter for class cards ──────────────────────────
  const [classSearchTerm, setClassSearchTerm] = useState("");
  const [filterDepartment, setFilterDepartment] = useState<number | "all">("all");

  // ─── Modal state ──────────────────────────────────────
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<Schedule | null>(null);
  const [formData, setFormData] = useState<Omit<Schedule, "schedule_id" | "Class" | "Classroom" | "Course" | "Lecturer">>({
    class_id: 0,
    day_of_week: "Monday",
    start_time: "08:00",
    end_time: "10:00",
    classroom_id: 0,
    course_id: 0,
    lecturer_id: 0,
  });
  const [submitting, setSubmitting] = useState(false);

  // ─── Building filter for classroom dropdown ───────────
  const [buildingFilter, setBuildingFilter] = useState<string>("");

  // ─── Detail modal ────────────────────────────────────
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedSchedule, setSelectedSchedule] = useState<Schedule | null>(null);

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
      const [
        scheduleRes,
        classRes,
        deptRes,
        courseRes,
        lecturerRes,
        classroomRes,
      ] = await Promise.all([
        request<{ data: Schedule[] }>("/schedule", "GET"),
        request<{ data: ClassType[] }>("/class", "GET"),
        request<{ data: Department[] }>("/department", "GET"),
        request<{ data: Course[] }>("/course", "GET"),
        request<{ data: Lecturer[] }>("/lecturer", "GET"),
        request<{ data: Classroom[] }>("/room", "GET"),
      ]);

      const schedulesData = scheduleRes.data || [];
      const classesData = classRes.data || [];
      const departmentsData = deptRes.data || [];
      const coursesData = courseRes.data || [];
      const lecturersData = lecturerRes.data || [];
      const classroomsData = classroomRes.data || [];

      setClasses(classesData);
      setDepartments(departmentsData);
      setCourses(coursesData);
      setLecturers(lecturersData);
      setClassrooms(classroomsData);

      // Build maps for enrichment
      const classMap = new Map<number, ClassType>();
      classesData.forEach((c) => classMap.set(c.class_id, c));

      const courseMap = new Map<number, Course>();
      coursesData.forEach((c) => courseMap.set(c.course_id, c));

      const lecturerMap = new Map<number, Lecturer>();
      lecturersData.forEach((l) => lecturerMap.set(l.lecturer_id, l));

      const classroomMap = new Map<number, Classroom>();
      classroomsData.forEach((r) => classroomMap.set(r.room_id, r));

      const enriched = schedulesData.map((s) => ({
        ...s,
        Class: classMap.get(s.class_id),
        Course: courseMap.get(s.course_id),
        Lecturer: lecturerMap.get(s.lecturer_id),
        Classroom: classroomMap.get(s.classroom_id),
      }));

      setSchedules(enriched);
    } catch (error) {
      console.error("Fetch error:", error);
      showAlert("error", t("schedule:loadError", "Could not load schedule data."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // ─── Get schedules for selected class ────────────────
  const schedulesForClass = schedules.filter(
    (s) => s.class_id === selectedClassId
  );

  // ─── Filter classes for cards ─────────────────────────
  const filteredClasses = classes.filter((c) => {
    const matchName = c.class_name.toLowerCase().includes(classSearchTerm.toLowerCase());
    const matchDept = filterDepartment === "all" || c.department_id === filterDepartment;
    return matchName && matchDept;
  });

  // ─── Stats ──────────────────────────────────────────────
  const totalSchedules = schedules.length;
  const totalClasses = classes.length;

  // ─── CRUD handlers ──────────────────────────────────────
  const openCreateModal = (classId?: number) => {
    if (!isAdmin) {
      showAlert("warning", t("schedule:adminCreateOnly", "Only admins can create schedules."));
      return;
    }
    setEditingSchedule(null);
    const targetClassId = classId || (classes.length > 0 ? classes[0].class_id : 0);
    setFormData({
      class_id: targetClassId,
      day_of_week: "Monday",
      start_time: "08:00",
      end_time: "10:00",
      classroom_id: classrooms.length > 0 ? classrooms[0].room_id : 0,
      course_id: 0,
      lecturer_id: 0,
    });
    setBuildingFilter("");
    setShowFormModal(true);
  };

  const openEditModal = (schedule: Schedule) => {
    if (!isAdmin) {
      showAlert("warning", t("schedule:adminEditOnly", "Only admins can edit schedules."));
      return;
    }
    setEditingSchedule(schedule);
    setFormData({
      class_id: schedule.class_id,
      day_of_week: schedule.day_of_week,
      start_time: schedule.start_time,
      end_time: schedule.end_time,
      classroom_id: schedule.classroom_id,
      course_id: schedule.course_id,
      lecturer_id: schedule.lecturer_id,
    });
    const currentRoom = classrooms.find((r) => r.room_id === schedule.classroom_id);
    setBuildingFilter(currentRoom?.building_name || "");
    setShowFormModal(true);
  };

  const handleDelete = async (schedule: Schedule) => {
    if (!isAdmin) {
      showAlert("warning", t("schedule:adminDeleteOnly", "Only admins can delete schedules."));
      return;
    }
    const confirm = await showConfirm(
      t("schedule:deleteConfirmTitle", "Delete Schedule"),
      t("schedule:deleteConfirmMessage", "Delete this schedule?"),
      t("schedule:deleteConfirm", "Yes, delete")
    );
    if (!confirm.isConfirmed) return;
    try {
      await request(`/schedule/${schedule.schedule_id}`, "DELETE");
      showAlert("success", t("schedule:deleteSuccess", "Schedule deleted."));
      fetchData();
    } catch (error: any) {
      showAlert("error", error.message || t("schedule:deleteError", "Could not delete schedule."));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = { ...formData };
      const url = editingSchedule
        ? `/schedule/${editingSchedule.schedule_id}`
        : "/schedule";
      const method = editingSchedule ? "PUT" : "POST";
      await request(url, method, payload);
      showAlert("success", editingSchedule ? t("schedule:updateSuccess", "Schedule updated.") : t("schedule:createSuccess", "Schedule created."));
      setShowFormModal(false);
      fetchData();
    } catch (error: any) {
      showAlert("error", error.message || t("schedule:operationFailed", "Operation failed."));
    } finally {
      setSubmitting(false);
    }
  };

  const openDetail = (schedule: Schedule) => {
    setSelectedSchedule(schedule);
    setShowDetailModal(true);
  };

  // ─── Navigation ────────────────────────────────────────
  const goToClasses = () => {
    setViewMode("classes");
    setSelectedClassId(null);
    setClassSearchTerm("");
    setFilterDepartment("all");
  };

  const selectClass = (classId: number) => {
    setSelectedClassId(classId);
    setViewMode("schedules");
  };

  // ─── Get department name ──────────────────────────────
  const getDepartmentName = (deptId: number) => {
    const dept = departments.find((d) => d.department_id === deptId);
    return dept?.department_name || "N/A";
  };

  // ─── Filter courses by class ID ────────────────────────
  const getCoursesForClass = (classId: number) => {
    const cls = classes.find((c) => c.class_id === classId);
    if (!cls) return courses;
    return courses.filter((c) => c.department_id === cls.department_id);
  };

  // ─── Filter lecturers by class ID ──────────────────────
  const getLecturersForClass = (classId: number) => {
    const cls = classes.find((c) => c.class_id === classId);
    if (!cls) return lecturers;
    const deptCourseIds = courses
      .filter((c) => c.department_id === cls.department_id)
      .map((c) => c.course_id);
    return lecturers.filter((l) => l.course_id !== null && deptCourseIds.includes(l.course_id));
  };

  // ─── Filter classrooms by building ─────────────────────
  const getFilteredClassrooms = () => {
    if (!buildingFilter) return classrooms;
    return classrooms.filter((r) => r.building_name === buildingFilter);
  };

  // ─── Get unique building names ────────────────────────
  const buildingOptions = Array.from(
    new Set(classrooms.map((r) => r.building_name))
  );

  // ─── Render ──────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  // ─── Class cards view ──────────────────────────────────
  if (viewMode === "classes") {
    return (
      <div className="space-y-8 p-6 md:p-8 max-w mx-auto">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-indigo-50 rounded-2xl">
              <CalendarDays className="h-7 w-7 text-indigo-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-800">{t("schedule:title", "Schedule Management")}</h1>
              <p className="text-sm text-gray-500">
                {t("schedule:subtitle", "Select a class to manage its schedules.")}
              </p>
            </div>
          </div>
          {isAdmin && (
            <button
              onClick={() => openCreateModal()}
              className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 transition-all hover:shadow-md"
            >
              <Plus className="h-4 w-4" />
              {t("schedule:add", "Add Schedule")}
            </button>
          )}
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <StatCard
            label={t("schedule:totalClasses", "Total Classes")}
            value={totalClasses}
            icon={School}
            color="bg-blue-50 text-blue-700"
          />
          <StatCard
            label={t("schedule:totalSchedules", "Total Schedules")}
            value={totalSchedules}
            icon={CalendarDays}
            color="bg-indigo-50 text-indigo-700"
          />
        </div>

        {/* Search + Department Filter */}
        <div className="flex flex-wrap items-center gap-4">
          <div className="relative flex-1 min-w-[200px]">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Filter className="h-4 w-4 text-gray-400" />
            </div>
            <input
              type="text"
              placeholder={t("schedule:searchClasses", "Search classes...")}
              value={classSearchTerm}
              onChange={(e) => setClassSearchTerm(e.target.value)}
              className="w-full rounded-lg border border-gray-200 pl-10 pr-4 py-2.5 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>

          <div className="flex items-center gap-2">
            <Building className="h-4 w-4 text-gray-400" />
            <select
              value={filterDepartment}
              onChange={(e) => setFilterDepartment(e.target.value === "all" ? "all" : Number(e.target.value))}
              className="rounded-lg border border-gray-200 px-3 py-2.5 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            >
              <option value="all">{t("schedule:allDepartments", "All Departments")}</option>
              {departments.map((d) => (
                <option key={d.department_id} value={d.department_id}>
                  {d.department_name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Class Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {filteredClasses.length === 0 ? (
            <div className="col-span-full flex flex-col items-center justify-center py-16 bg-white rounded-2xl border border-gray-100">
              <School className="h-14 w-14 text-gray-300 mb-4" />
              <p className="text-gray-500 text-lg">{t("schedule:noClasses", "No classes found")}</p>
            </div>
          ) : (
            filteredClasses.map((cls) => {
              const count = schedules.filter((s) => s.class_id === cls.class_id).length;
              return (
                <div
                  key={cls.class_id}
                  onClick={() => selectClass(cls.class_id)}
                  className="group bg-white rounded-2xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-all hover:-translate-y-1 cursor-pointer"
                >
                  <div className="flex items-start gap-3">
                    <div className="p-2 bg-indigo-50 rounded-xl">
                      <School className="h-5 w-5 text-indigo-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-lg font-bold text-gray-800 truncate">
                        {cls.class_name}
                      </h3>
                      <p className="text-sm text-gray-500 flex items-center gap-1">
                        <Building className="h-3.5 w-3.5" />
                        {getDepartmentName(cls.department_id)}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2 text-xs text-gray-500">
                    <span className="bg-gray-100 px-2 py-1 rounded-full">{cls.semester}</span>
                    <span className="bg-gray-100 px-2 py-1 rounded-full">Year {cls.year}</span>
                    <span className={`bg-gray-100 px-2 py-1 rounded-full ${getScheduleBadge(cls.schedule)}`}>
                      {cls.schedule.charAt(0).toUpperCase() + cls.schedule.slice(1)}
                    </span>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3">
                    <span className="text-sm font-medium text-gray-600">
                      {count} {count === 1 ? t("schedule:schedule", "schedule") : t("schedule:schedules", "schedules")}
                    </span>
                    <span className="text-xs text-gray-400">{t("schedule:clickToManage", "Click to manage")}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  }

  // ─── Schedules view (for selected class) ──────────────
  const selectedClass = classes.find((c) => c.class_id === selectedClassId);
  const schedulesList = schedulesForClass;

  return (
    <div className="space-y-8 p-6 md:p-8 max-w-7xl mx-auto">
      {/* Back button */}
      <button
        onClick={goToClasses}
        className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
      >
        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
        </svg>
        {t("schedule:backToClasses", "Back to Classes")}
      </button>

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-indigo-50 rounded-2xl">
            <CalendarDays className="h-7 w-7 text-indigo-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              {t("schedule:schedulesFor", "Schedules for")} {selectedClass?.class_name}
            </h1>
            <p className="text-sm text-gray-500">
              {selectedClass?.semester} {selectedClass?.year} · {getDepartmentName(selectedClass?.department_id || 0)}
            </p>
          </div>
        </div>
        {isAdmin && (
          <button
            onClick={() => openCreateModal(selectedClassId || undefined)}
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 transition-all hover:shadow-md"
          >
            <Plus className="h-4 w-4" />
            {t("schedule:add", "Add Schedule")}
          </button>
        )}
      </div>

      {/* Schedules Table */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                  {t("schedule:day", "Day")}
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                  {t("schedule:time", "Time")}
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                  {t("schedule:course", "Course")}
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                  {t("schedule:lecturer", "Lecturer")}
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                  {t("schedule:room", "Room")}
                </th>
                <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-gray-500">
                  {t("schedule:actions", "Actions")}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {schedulesList.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-gray-400">
                    {t("schedule:noSchedules", "No schedules for this class.")}
                  </td>
                </tr>
              ) : (
                schedulesList.map((schedule) => (
                  <tr key={schedule.schedule_id} className="hover:bg-gray-50 transition-colors">
                    <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-700">
                      {schedule.day_of_week}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-700">
                      {schedule.start_time} – {schedule.end_time}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-700">
                      {schedule.Course?.course_code || `Course #${schedule.course_id}`}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-700">
                      {schedule.Lecturer
                        ? `${schedule.Lecturer.first_name} ${schedule.Lecturer.last_name}`
                        : `Lecturer #${schedule.lecturer_id}`}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-700">
                      {schedule.Classroom
                        ? `${schedule.Classroom.building_name} ${schedule.Classroom.room_number}`
                        : `Room #${schedule.classroom_id}`}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => openDetail(schedule)}
                          className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-gray-100 rounded-lg transition-colors"
                          title={t("schedule:view", "View")}
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        {isAdmin && (
                          <>
                            <button
                              onClick={() => openEditModal(schedule)}
                              className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-gray-100 rounded-lg transition-colors"
                              title={t("schedule:edit", "Edit")}
                            >
                              <Edit className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(schedule)}
                              className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-gray-100 rounded-lg transition-colors"
                              title={t("schedule:delete", "Delete")}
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
      </div>

      {/* ─── Detail Modal ──────────────────────────────────── */}
      {showDetailModal && selectedSchedule && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-8 shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 pb-4 mb-4">
              <h2 className="text-2xl font-bold text-gray-800">{t("schedule:details", "Schedule Details")}</h2>
              <button
                onClick={() => setShowDetailModal(false)}
                className="rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between py-2 border-b border-gray-50">
                <span className="text-gray-500">{t("schedule:class", "Class")}</span>
                <span className="font-medium text-gray-800">
                  {selectedSchedule.Class?.class_name || "N/A"}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-gray-50">
                <span className="text-gray-500">{t("schedule:day", "Day")}</span>
                <span className="font-medium text-gray-800">{selectedSchedule.day_of_week}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-gray-50">
                <span className="text-gray-500">{t("schedule:time", "Time")}</span>
                <span className="font-medium text-gray-800">
                  {selectedSchedule.start_time} – {selectedSchedule.end_time}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-gray-50">
                <span className="text-gray-500">{t("schedule:course", "Course")}</span>
                <span className="font-medium text-gray-800">
                  {selectedSchedule.Course?.course_title || `Course #${selectedSchedule.course_id}`}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-gray-50">
                <span className="text-gray-500">{t("schedule:lecturer", "Lecturer")}</span>
                <span className="font-medium text-gray-800">
                  {selectedSchedule.Lecturer
                    ? `${selectedSchedule.Lecturer.first_name} ${selectedSchedule.Lecturer.last_name}`
                    : `Lecturer #${selectedSchedule.lecturer_id}`}
                </span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-gray-500">{t("schedule:room", "Room")}</span>
                <span className="font-medium text-gray-800">
                  {selectedSchedule.Classroom
                    ? `${selectedSchedule.Classroom.building_name} ${selectedSchedule.Classroom.room_number}`
                    : `Room #${selectedSchedule.classroom_id}`}
                </span>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3 border-t border-gray-100 pt-6">
              {isAdmin && (
                <>
                  <button
                    onClick={() => {
                      setShowDetailModal(false);
                      openEditModal(selectedSchedule);
                    }}
                    className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 transition"
                  >
                    {t("schedule:edit", "Edit")}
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
                {editingSchedule ? <Edit className="h-5 w-5 text-indigo-600" /> : <Plus className="h-5 w-5 text-indigo-600" />}
                {editingSchedule ? t("schedule:edit", "Edit Schedule") : t("schedule:add", "Add Schedule")}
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
                {/* Class – locked */}
                <div>
                  <label className="block text-sm font-medium text-gray-700">{t("schedule:class", "Class")}</label>
                  <div className="mt-1 p-2.5 bg-gray-50 rounded-lg border border-gray-200 text-gray-700">
                    {classes.find((c) => c.class_id === formData.class_id)?.class_name || "Select a class"}
                  </div>
                  <input type="hidden" name="class_id" value={formData.class_id} />
                </div>

                {/* Day of Week */}
                <div>
                  <label className="block text-sm font-medium text-gray-700">{t("schedule:day", "Day")} *</label>
                  <select
                    required
                    value={formData.day_of_week}
                    onChange={(e) => setFormData({ ...formData, day_of_week: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  >
                    {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"].map((day) => (
                      <option key={day} value={day}>
                        {day}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Start & End Time */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">{t("schedule:startTime", "Start Time")} *</label>
                    <input
                      type="time"
                      required
                      value={formData.start_time}
                      onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">{t("schedule:endTime", "End Time")} *</label>
                    <input
                      type="time"
                      required
                      value={formData.end_time}
                      onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                    />
                  </div>
                </div>

                {/* Course – filtered by class's department */}
                <div>
                  <label className="block text-sm font-medium text-gray-700">{t("schedule:course", "Course")} *</label>
                  <select
                    required
                    value={formData.course_id}
                    onChange={(e) => setFormData({ ...formData, course_id: Number(e.target.value) })}
                    className="mt-1 w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  >
                    <option value={0}>{t("schedule:selectCourse", "Select course")}</option>
                    {getCoursesForClass(formData.class_id).map((c) => (
                      <option key={c.course_id} value={c.course_id}>
                        {c.course_code} – {c.course_title}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Lecturer – filtered by class's department */}
                <div>
                  <label className="block text-sm font-medium text-gray-700">{t("schedule:lecturer", "Lecturer")} *</label>
                  <select
                    required
                    value={formData.lecturer_id}
                    onChange={(e) => setFormData({ ...formData, lecturer_id: Number(e.target.value) })}
                    className="mt-1 w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  >
                    <option value={0}>{t("schedule:selectLecturer", "Select lecturer")}</option>
                    {getLecturersForClass(formData.class_id).map((l) => (
                      <option key={l.lecturer_id} value={l.lecturer_id}>
                        {l.first_name} {l.last_name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Classroom – with building filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700">{t("schedule:building", "Building")}</label>
                  <select
                    value={buildingFilter}
                    onChange={(e) => {
                      setBuildingFilter(e.target.value);
                      setFormData({ ...formData, classroom_id: 0 });
                    }}
                    className="mt-1 w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  >
                    <option value="">{t("schedule:allBuildings", "All Buildings")}</option>
                    {buildingOptions.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">{t("schedule:room", "Classroom")} *</label>
                  <select
                    required
                    value={formData.classroom_id}
                    onChange={(e) => setFormData({ ...formData, classroom_id: Number(e.target.value) })}
                    className="mt-1 w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  >
                    <option value={0}>{t("schedule:selectClassroom", "Select classroom")}</option>
                    {getFilteredClassrooms().map((r) => (
                      <option key={r.room_id} value={r.room_id}>
                        {r.building_name} – Room {r.room_number}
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
                  {t("schedule:cancel", "Cancel")}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-medium text-white shadow-md hover:bg-indigo-700 disabled:opacity-70 transition-colors flex items-center gap-2"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {submitting ? t("common:saving", "Saving...") : editingSchedule ? t("common:update", "Update") : t("common:create", "Create")}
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

export default ScheduleManagement;