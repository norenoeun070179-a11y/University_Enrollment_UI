import React, { useState, useEffect } from "react";
import { useNavigate, useLocation, Outlet } from "react-router-dom";
import { showAlert } from "../utils/alert";
import request from "../utils/request";
import { useTranslation } from "react-i18next";

// ─── Types ──────────────────────────────────────────────
interface Enrollment {
  enrollment_id: number;
  student_id: number;
  class_id: number;
  department_id: number;
  payment_id: number;
  year: number;
  semester: string;
  status: string;
}

interface Student {
  student_id: number;
  student_code: string;
  first_name: string;
  last_name: string;
  email: string;
  photo?: string | null;
  date_of_birth?: string;
  phone?: string;
  address?: string;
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

// ─── Main Component ──────────────────────────────────────
const StudentList: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const isSupportPage = location.pathname === "/students/support";

  // ─── State ─────────────────────────────────────────────
  const [enrollments, setEnrollments] = useState<EnrollmentView[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]); // ✅ uncommented
  const [loading, setLoading] = useState(true);

  // ─── Selection ────────────────────────────────────────
  const [selectedClassId, setSelectedClassId] = useState<number | null>(null);
  const [classSearch, setClassSearch] = useState("");
  const [selectedDeptFilter, setSelectedDeptFilter] = useState<number | "">(""); // ✅ new
  const [studentSearch, setStudentSearch] = useState("");

  // ─── Modals ──────────────────────────────────────────
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [detailEnrollment, setDetailEnrollment] = useState<EnrollmentView | null>(null);

  // ─── Fetch all data ──────────────────────────────────
  const fetchData = async () => {
    try {
      setLoading(true);
      const [enrollRes, studentRes, classRes, deptRes] = await Promise.all([
        request<{ data: Enrollment[] }>("/enroll", "GET"),
        request<{ data: Student[] }>("/student", "GET"),
        request<{ data: Class[] }>("/class", "GET"),
        request<{ data: Department[] }>("/department", "GET"),
      ]);

      const enrollmentsData = enrollRes.data || [];
      const studentsData = studentRes.data || [];
      const classesData = classRes.data || [];
      const departmentsData = deptRes.data || [];

      setStudents(studentsData);
      setDepartments(departmentsData); // ✅ store departments

      // Build maps
      const studentMap = new Map<number, Student>();
      studentsData.forEach((s) => studentMap.set(s.student_id, s));

      const classMap = new Map<number, Class>();
      classesData.forEach((c) => classMap.set(c.class_id, c));

      const deptMap = new Map<number, Department>();
      departmentsData.forEach((d) => deptMap.set(d.department_id, d));

      // Attach department name to each class for display
      const classesWithDept = classesData.map((c) => ({
        ...c,
        department_name: deptMap.get(c.department_id)?.department_name || "N/A",
      }));
      setClasses(classesWithDept);

      const combined = enrollmentsData.map((e) => ({
        enrollment_id: e.enrollment_id,
        student: studentMap.get(e.student_id) || null,
        class: classMap.get(e.class_id) || null,
        department: deptMap.get(e.department_id) || null,
        payment_id: e.payment_id,
        status: e.status,
        year: e.year || (classMap.get(e.class_id)?.year || 0),
        semester: e.semester || (classMap.get(e.class_id)?.semester || ""),
      }));

      setEnrollments(combined);
    } catch (error) {
      console.error("Fetch error:", error);
      showAlert("error", t("student:loadError", "Could not load data."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // ─── Filter classes ──────────────────────────────────
  const filteredClasses = classes.filter((cls) => {
    const matchName = cls.class_name.toLowerCase().includes(classSearch.toLowerCase());
    const matchDept = selectedDeptFilter === "" || cls.department_id === selectedDeptFilter;
    return matchName && matchDept;
  });

  // ─── Students in selected class ─────────────────────
  const studentsInClass = enrollments
    .filter((e) => e.class?.class_id === selectedClassId)
    .filter((e) => {
      const fullName =
        `${e.student?.first_name || ""} ${e.student?.last_name || ""}`.toLowerCase();
      const search = studentSearch.toLowerCase();
      return (
        fullName.includes(search) ||
        (e.student?.student_code || "").toLowerCase().includes(search) ||
        (e.student?.email || "").toLowerCase().includes(search)
      );
    });

  // ─── Get selected class details ─────────────────────
  const selectedClass = classes.find((c) => c.class_id === selectedClassId);

  // ─── Stats ───────────────────────────────────────────
  const totalStudents = students.length;
  const totalClasses = classes.length;
  const totalEnrollments = enrollments.length;

  // ─── Detail view ─────────────────────────────────────
  const openDetailModal = (enrollment: EnrollmentView) => {
    setDetailEnrollment(enrollment);
    setShowDetailModal(true);
  };

  // ─── Back to classes ─────────────────────────────────
  const handleBackToClasses = () => {
    setSelectedClassId(null);
    setStudentSearch("");
  };

  // ─── Render ──────────────────────────────────────────
  if (loading && enrollments.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="text-gray-500">{t("student:loading", "Loading enrollments...")}</div>
      </div>
    );
  }

  if (isSupportPage) {
    return <Outlet />;
  }

  return (
    <div className="space-y-6 p-4 md:p-6">
      {/* ─── Stats Cards ────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label={t("student:totalStudents", "Total Students")}
          value={totalStudents}
          color="bg-blue-50"
        />
        <StatCard
          label={t("student:totalClasses", "Total Classes")}
          value={totalClasses}
          color="bg-green-50"
        />
        <StatCard
          label={t("student:totalEnrollments", "Total Enrollments")}
          value={totalEnrollments}
          color="bg-purple-50"
        />
      </div>

      {/* ─── Toolbar ────────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-6 shadow-sm border border-gray-100">
        <div>
          <h2 className="text-xl font-bold text-gray-800">
            {selectedClassId ? t("student:studentsInClass", { name: selectedClass?.class_name || "" }) : t("student:manageTitle", "Student Management")}
          </h2>
          <p className="text-sm text-gray-500">
            {selectedClassId
              ? t("student:showingCount", { count: studentsInClass.length })
              : t("student:subtitle", "Select a class to view its students.")}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {selectedClassId && (
            <span
              onClick={handleBackToClasses}
              className="rounded-lg px-4 py-2.5 text-sm font-medium cursor-pointer text-gray-700 transition flex items-center gap-2"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              {t("student:back", "Back to Classes")}
            </span>
          )}
          <button
            onClick={() => navigate("/students/support")}
            className="rounded-lg bg-gray-100 px-4 py-2.5 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-200 hover:text-gray-900 transition border border-gray-200"
          >
            {t("student:management", "Management")}
          </button>
        </div>
      </div>

      {/* ─── Class Cards Section (hidden when class is selected) ─── */}
      {!selectedClassId && (
        <>
          {/* Class Search + Department Filter */}
          <div className="flex flex-wrap items-center gap-4">
            <div className="relative flex-1 min-w-[200px]">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <svg className="h-4 w-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <input
                type="text"
                placeholder={t("student:searchClasses", "Search classes...")}
                value={classSearch}
                onChange={(e) => setClassSearch(e.target.value)}
                className="w-full rounded-lg border border-gray-200 pl-10 pr-4 py-2.5 text-sm focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-200"
              />
            </div>

            {/* ✅ Department filter dropdown */}
            <select
              value={selectedDeptFilter}
              onChange={(e) => setSelectedDeptFilter(e.target.value === "" ? "" : Number(e.target.value))}
              className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-200 min-w-[180px]"
            >
              <option value="">{t("student:allDepartments", "All Departments")}</option>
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
                {t("student:noClasses", "No classes found.")}
              </div>
            ) : (
              filteredClasses.map((cls) => {
                const studentCount = enrollments.filter(
                  (e) => e.class?.class_id === cls.class_id
                ).length;
                return (
                  <div
                    key={cls.class_id}
                    onClick={() => setSelectedClassId(cls.class_id)}
                    className="cursor-pointer rounded-2xl border-2 border-gray-200 p-5 shadow-sm transition-all hover:shadow-md hover:border-blue-300 bg-white"
                  >
                    <h3 className="text-lg font-bold text-gray-800">
                      {cls.class_name}
                    </h3>
                    <p className="text-sm font-medium text-gray-600 mt-0.5">
                      {(cls as any).department_name || "N/A"}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2 text-xs text-gray-500">
                      <span className="bg-gray-100 px-2 py-1 rounded-full">
                        {cls.semester}
                      </span>
                      <span className="bg-gray-100 px-2 py-1 rounded-full">
                        Year {cls.year}
                      </span>
                      <span className="bg-gray-100 px-2 py-1 rounded-full capitalize">
                        {cls.schedule || "N/A"}
                      </span>
                    </div>
                    <div className="mt-4 flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-600">
                        {studentCount} {studentCount !== 1 ? t("student:studentCountPlural", "students") : t("student:studentCount", "student")}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </>
      )}

      {/* ─── Students Table (only when class is selected) ─── */}
      {selectedClassId && (
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between border-b border-gray-200 bg-gray-50 px-6 py-3">
            <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
              <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-sm">
                {selectedClass?.class_name}
              </span>
              <span className="text-sm font-normal text-gray-500">
                ({studentsInClass.length} {t("student:studentCountPlural", "students")})
              </span>
            </h3>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <svg className="h-4 w-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <input
                type="text"
                placeholder={t("student:searchStudents", "Search students...")}
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                className="w-48 rounded-lg border border-gray-200 pl-8 pr-4 py-1.5 text-sm focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-200"
              />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50 ">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                    {t("student:student", "Student")}
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                    {t("student:department", "Department")}
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                    {t("student:yearSem", "Year / Sem")}
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                    {t("student:status", "Status")}
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-gray-500">
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {studentsInClass.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-gray-400">
                      {t("student:noStudents", "No students match your search in this class.")}
                    </td>
                  </tr>
                ) : (
                  studentsInClass.map((enrollment) => (
                    <tr key={enrollment.enrollment_id} className="hover:bg-blue-50/40 transition-colors">
                      <td className="whitespace-nowrap px-4 py-4">
                        <div className="flex items-center gap-3">
                          {enrollment.student?.photo ? (
                            <img
                              src={`${import.meta.env.VITE_API_URL}${enrollment.student.photo}`}
                              alt={`${enrollment.student.first_name} ${enrollment.student.last_name}`}
                              className="h-10 w-10 rounded-full object-cover ring-2 ring-gray-200"
                            />
                          ) : (
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-blue-600 ring-2 ring-blue-100">
                              <span className="text-sm font-semibold uppercase">
                                {enrollment.student?.first_name?.[0] || "?"}
                                {enrollment.student?.last_name?.[0] || ""}
                              </span>
                            </div>
                          )}
                          <div>
                            <div className="font-medium text-gray-800">
                              {enrollment.student?.first_name} {enrollment.student?.last_name}
                            </div>
                            <div className="text-xs text-gray-400">{enrollment.student?.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-sm text-gray-600">
                        {enrollment.department?.department_name || "N/A"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-sm text-gray-600">
                        {enrollment.year && enrollment.semester
                          ? `${enrollment.year} – ${enrollment.semester}`
                          : "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-sm">
                        <span
                          className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                            enrollment.status === "active"
                              ? "bg-green-100 text-green-800"
                              : enrollment.status === "graduated"
                              ? "bg-blue-100 text-blue-800"
                              : enrollment.status === "on Leave"
                              ? "bg-yellow-100 text-yellow-800"
                              : "bg-gray-100 text-gray-800"
                          }`}
                        >
                          {enrollment.status}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-right text-sm">
                        <button
                          onClick={() => openDetailModal(enrollment)}
                          className="inline-flex items-center gap-1 rounded-xl  px-3 py-1.5 text-sm font-medium  hover:bg-gray-100  transition"
                        >
                          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                          Profile
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between border-t border-gray-200 bg-gray-50 px-6 py-3">
            <div className="text-sm text-gray-500">
              Showing <span className="font-medium">{studentsInClass.length}</span> students
            </div>
          </div>
        </div>
      )}

      {/* ─── Detail Modal ────────────────────────────────── */}
      {showDetailModal && detailEnrollment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm overflow-y-auto py-8">
          <div className="w-full max-w-4xl rounded-2xl bg-white p-8 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-end mb-4">
              <button
                onClick={() => setShowDetailModal(false)}
                className="rounded-full p-1 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
              >
                ✕
              </button>
            </div>

            <div className="flex items-start justify-between mb-6 pb-4 border-b border-gray-100">
              <div>
                <div className="flex py-2 items-start gap-4">
                  {detailEnrollment.student?.photo ? (
                    <img
                      src={`${import.meta.env.VITE_API_URL}${detailEnrollment.student.photo}`}
                      alt={`${detailEnrollment.student?.first_name} ${detailEnrollment.student?.last_name}`}
                      className="h-20 w-20 rounded-full object-cover ring-2 ring-gray-200"
                    />
                  ) : (
                    <div className="flex h-20 w-20 items-center justify-center rounded-full bg-blue-100 text-blue-600 ring-2 ring-blue-100">
                      <span className="text-2xl font-bold uppercase">
                        {detailEnrollment.student?.first_name?.[0] || "?"}
                        {detailEnrollment.student?.last_name?.[0] || ""}
                      </span>
                    </div>
                  )}
                  <div className="my-4">
                    <h2 className="text-3xl font-bold text-gray-800">
                      {detailEnrollment.student?.first_name} {detailEnrollment.student?.last_name}
                    </h2>
                    <p className="text-sm text-gray-500">#{detailEnrollment.student?.student_code}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 mt-1">
                  <span
                    className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                      detailEnrollment.status === "active"
                        ? "bg-green-100 text-green-800"
                        : detailEnrollment.status === "graduated"
                        ? "bg-blue-100 text-blue-800"
                        : detailEnrollment.status === "on Leave"
                        ? "bg-yellow-100 text-yellow-800"
                        : "bg-gray-100 text-gray-800"
                    }`}
                  >
                    {detailEnrollment.status}
                  </span>
                  <span className="text-sm text-gray-400">|</span>
                  <span className="text-sm text-gray-500">
                    {detailEnrollment.class?.class_name}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div className="bg-gray-50 rounded-xl p-4">
                <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-400 mb-3">
                  Personal Information
                </h3>
                <div className="space-y-2">
                  <div>
                    <p className="text-xs text-gray-500">Date of Birth</p>
                    <p className="text-sm font-medium text-gray-800">
                      {detailEnrollment.student?.date_of_birth || "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Phone Number</p>
                    <p className="text-sm font-medium text-gray-800">
                      {detailEnrollment.student?.phone || "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Email Address</p>
                    <p className="text-sm font-medium text-gray-800">
                      {detailEnrollment.student?.email || "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Home Address</p>
                    <p className="text-sm font-medium text-gray-800">
                      {detailEnrollment.student?.address || "—"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-gray-50 rounded-xl p-4">
                <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-400 mb-3">
                  Academic Details
                </h3>
                <div className="space-y-2">
                  <div>
                    <p className="text-xs text-gray-500">Class</p>
                    <p className="text-sm font-medium text-gray-800">
                      {detailEnrollment.class?.class_name || "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Department</p>
                    <p className="text-sm font-medium text-gray-800">
                      {detailEnrollment.department?.department_name || "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Year / Semester</p>
                    <p className="text-sm font-medium text-gray-800">
                      {detailEnrollment.year && detailEnrollment.semester
                        ? `${detailEnrollment.year} – ${detailEnrollment.semester}`
                        : "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Payment ID</p>
                    <p className="text-sm font-medium text-gray-800">
                      #{detailEnrollment.payment_id}
                    </p>
                  </div>
                </div>
              </div>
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
  color: string;
}> = ({ label, value, color }) => (
  <div className={`rounded-2xl p-6 shadow-sm border border-gray-100 ${color}`}>
    <div className="flex items-start flex-col">
      <p className="text-sm font-medium text-gray-500">{label}</p>
      <p className="mt-1 text-3xl font-bold text-gray-800">{value}</p>
    </div>
  </div>
);

export default StudentList;