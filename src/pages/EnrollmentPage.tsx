// src/pages/EnrollmentPage.tsx
import React, { useState, useEffect } from "react";
import { useLocation, Outlet } from "react-router-dom";
import {
  ChevronLeft,
  User,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Building,
  DollarSign,
  CreditCard,
  CheckCircle,
  Loader2,
  Download,
  Printer,
  Home,
  GraduationCap,
  Sparkles,
  School,
  UserPlus,
  FileText,
  BadgeCheck,
  Award,
  ArrowRight,
} from "lucide-react";
import { showAlert } from "../utils/alert";
import request from "../utils/request";
import { QRCodeSVG } from "qrcode.react";

// ─── Types ──────────────────────────────────────────────
interface Department {
  department_id: number;
  department_name: string;
  office_location: string;
  phone: string;
  price_semester: number;
}

interface Student {
  student_id?: number;
  student_code: string;
  first_name: string;
  last_name: string;
  gender: "Male" | "Female";
  email: string;
  phone?: string;
  address?: string;
  date_of_birth?: string;
  enrollment_date: string;
  photo?: string | null;
  customer_id?: number | null;
}

interface Class {
  class_id: number;
  class_name: string;
  department_id: number;
  year: number;
  semester: string;
  schedule?: string;
  room?: string;
  lecturer?: string;
}

interface PaymentData {
  payment_id: number;
  student_id: number;
  department_id: number;
  customer_id: number | null;
  amount: number;
  qr_code: string;
  qr_image: string;
  qr_md5: string;
  expires_at: string;
}

interface EnrollmentData {
  enrollment_id?: number;
  student_id: number;
  class_id: number;
  department_id: number;
  payment_id?: number;
  year: number;
  semester: string;
  status: string;
  enrollment_date?: string;
}

interface Setting {
  max_student_per_class: number;
  // other fields not needed
}

interface EnrollmentResult {
  enrollment: EnrollmentData;
  student: Student;
  department: Department;
  class: Class;
}

// ─── Helpers ─────────────────────────────────────────────
const generateStudentCode = (): string => {
  const prefix = "STU";
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${prefix}-${timestamp}-${random}`;
};

const generateUniqueEmail = (base: string = "student"): string => {
  const random = Math.floor(Math.random() * 10000);
  return `${base}+${Date.now()}${random}@example.com`;
};

// ─── Main Page ──────────────────────────────────────────
const EnrollmentPage: React.FC = () => {
  const [currentStep, setCurrentStep] = useState(1);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [selectedDepartment, setSelectedDepartment] = useState<Department | null>(null);
  const [loading, setLoading] = useState(true);

  // ─── Nested route detection ─────────────────────────
  const location = useLocation();
  const isSupportPage = location.pathname === "/enrollments/support";

  // ─── Student state ──────────────────────────────────
  const [studentData, setStudentData] = useState<Student>({
    student_code: generateStudentCode(),
    first_name: "",
    last_name: "",
    gender: "Male",
    email: generateUniqueEmail(),
    phone: "",
    address: "",
    date_of_birth: "",
    enrollment_date: new Date().toISOString().split("T")[0],
    photo: null,
    customer_id: 1,
  });
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [createdStudent, setCreatedStudent] = useState<Student | null>(null);

  // ─── Class state ──────────────────────────────────────
  const [allClasses, setAllClasses] = useState<Class[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<number | "">("");
  const [loadingClasses] = useState(false);

  // ─── Settings & enrollments ──────────────────────────
  const [settings, setSettings] = useState<Setting | null>(null);
  const [enrollments, setEnrollments] = useState<EnrollmentData[]>([]);

  // ─── Get classes for selected department (frontend filter) ──
  const availableClasses = allClasses.filter(
    (cls) => cls.department_id === selectedDepartment?.department_id
  );

  // ─── Compute class enrollment counts ──────────────────
  const getClassEnrollmentCount = (classId: number) => {
    return enrollments.filter((e) => e.class_id === classId).length;
  };

  const isClassFull = (classId: number) => {
    const count = getClassEnrollmentCount(classId);
    const max = settings?.max_student_per_class || 50;
    return count >= max;
  };

  const [paymentMethod, setPaymentMethod] = useState<"cash">("cash");
  const [processingPayment, setProcessingPayment] = useState(false);
  const [paymentData, setPaymentData] = useState<PaymentData | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<"idle" | "pending" | "paid" | "failed">("idle");
  const [enrollmentResult, setEnrollmentResult] = useState<EnrollmentResult | null>(null);
  const [countdown, setCountdown] = useState<string | null>(null);

  // ─── Fetch initial data ──────────────────────────────
  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        setLoading(true);
        const [deptRes, classRes, settingRes, enrollRes] = await Promise.all([
          request<{ data: Department[] }>("/department", "GET"),
          request<{ data: Class[] }>("/class", "GET"),
          request<{ data: Setting }>("/setting", "GET"),
          request<{ data: EnrollmentData[] }>("/enroll", "GET"),
        ]);
        setDepartments(deptRes.data || []);
        setAllClasses(classRes.data || []);
        setSettings(settingRes.data || null);
        setEnrollments(enrollRes.data || []);
      } catch (error) {
        showAlert("error", "Could not load data.");
      } finally {
        setLoading(false);
      }
    };
    fetchInitialData();
  }, []);

  // ─── Reset class selection when department changes ──
  useEffect(() => {
    setSelectedClassId("");
  }, [selectedDepartment]);

  // ─── Payment polling (KHQR only) ──────────────────────
  useEffect(() => {
    if (paymentStatus !== "pending" || !paymentData) return;

    const interval = setInterval(async () => {
      try {
        const res = await request(`/api/check/${paymentData.payment_id}`, "POST", {
          qr_md5: paymentData.qr_md5,
        });
        if (res.success) {
          setPaymentStatus("paid");
          clearInterval(interval);
          await handlePaymentConfirmed(paymentData.payment_id);
        }
      } catch {
        // ignore – payment not confirmed yet
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [paymentStatus, paymentData]);

  // ─── Countdown timer ──────────────────────────────────
  useEffect(() => {
    if (!paymentData || paymentStatus !== "pending") return;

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
  }, [paymentData, paymentStatus]);

  // ─── Shared: create student if not exists ─────────────
  const createStudentIfNeeded = async (): Promise<Student> => {
    if (createdStudent) return createdStudent;

    const userId = 1;
    const formData = new FormData();
    Object.entries(studentData).forEach(([key, value]) => {
      if (value !== null && value !== undefined && value !== "") {
        formData.append(key, String(value));
      }
    });
    formData.set("customer_id", String(userId));
    if (photoFile) formData.append("photo", photoFile);

    const studentRes = await request<{ data: Student }>("/student", "POST", formData, true);
    const student = studentRes.data;
    setCreatedStudent(student);
    return student;
  };

  // ─── Shared: create enrollment after payment ──────────
  const createEnrollmentAfterPayment = async (
    studentId: number,
    departmentId: number,
    paymentId: number
  ): Promise<EnrollmentResult> => {
    if (!selectedClassId) {
      throw new Error("No class selected. Please select a class.");
    }
    const selectedClass = availableClasses.find(c => c.class_id === selectedClassId);
    if (!selectedClass) {
      throw new Error("Selected class not found.");
    }

    // Check if class is full (double-check with current state)
    if (isClassFull(selectedClass.class_id)) {
      throw new Error("This class is already full. Please select another class.");
    }

    // Check existing enrollment
    const enrollRes = await request<{ data: EnrollmentData[] }>("/enroll", "GET");
    const existingEnrollment = (enrollRes.data || []).find(
      (e) => e.student_id === studentId
    );
    if (existingEnrollment) {
      const student = await getStudent(studentId);
      return {
        enrollment: existingEnrollment,
        student,
        department: selectedDepartment!,
        class: selectedClass,
      };
    }

    // Create new enrollment
    const enrollmentPayload = {
      student_id: studentId,
      class_id: selectedClass.class_id,
      department_id: departmentId,
      payment_id: paymentId,
      year: selectedClass.year,
      semester: selectedClass.semester,
      status: "active",
      enrollment_date: studentData.enrollment_date || new Date().toISOString().split("T")[0],
    };
    const enrollResNew = await request<{ data: EnrollmentData }>("/enroll", "POST", enrollmentPayload);
    const enrollment = enrollResNew.data;
    const student = await getStudent(studentId);

    return {
      enrollment,
      student,
      department: selectedDepartment!,
      class: selectedClass,
    };
  };

  const getStudent = async (studentId: number): Promise<Student> => {
    const res = await request<Student | { data: Student }>(`/student/${studentId}`, "GET");
    return "data" in res ? res.data : res;
  };

  // ─── Handlers for KHQR flow ──────────────────────────
  const handleGeneratePayment = async () => {
    if (!selectedDepartment) {
      showAlert("warning", "Please select a department.");
      return;
    }
    if (!selectedClassId) {
      showAlert("warning", "Please select a class for this department.");
      return;
    }
    if (isClassFull(Number(selectedClassId))) {
      showAlert("warning", "This class is full. Please select another class.");
      return;
    }
    if (!studentData.first_name || !studentData.last_name || !studentData.gender || !studentData.email) {
      showAlert("warning", "Please fill in all required student fields.");
      return;
    }

    try {
      const student = await createStudentIfNeeded();
      if (student.student_id == null) {
        throw new Error("Student ID is missing after student creation.");
      }
      const studentId = student.student_id;

      const paymentPayload = {
        student_id: studentId,
        department_id: selectedDepartment.department_id,
        customer_id: 1,
      };
      const paymentRes = await request<{ data: PaymentData }>("/api/khqr", "POST", paymentPayload);
      setPaymentData(paymentRes.data);
      setPaymentStatus("pending");
      setCurrentStep(4);
    } catch (error: any) {
      showAlert("error", error.message || "Failed to generate payment.");
    }
  };

  const handlePaymentConfirmed = async (paymentId: number) => {
    try {
      const result = await createEnrollmentAfterPayment(
        paymentData!.student_id,
        paymentData!.department_id,
        paymentId
      );
      setEnrollmentResult(result);
      setCurrentStep(6);
    } catch (error: any) {
      showAlert("error", error.message || "Enrollment creation failed.");
    }
  };

  // ─── Handlers for Cash flow ──────────────────────────
  const handleCashPayment = async () => {
    if (!selectedDepartment) {
      showAlert("warning", "Please select a department.");
      return;
    }
    if (!selectedClassId) {
      showAlert("warning", "Please select a class for this department.");
      return;
    }
    if (isClassFull(Number(selectedClassId))) {
      showAlert("warning", "This class is full. Please select another class.");
      return;
    }
    if (!studentData.first_name || !studentData.last_name || !studentData.gender || !studentData.email) {
      showAlert("warning", "Please fill in all required student fields.");
      return;
    }

    setProcessingPayment(true);
    try {
      const student = await createStudentIfNeeded();
      if (student.student_id == null) {
        throw new Error("Student ID is missing after student creation.");
      }
      const studentId = student.student_id;

      const payload = {
        customer_id: 1,
        student_id: studentId,
        department_id: selectedDepartment.department_id,
        description: "Cash payment at university cashier",
      };

      const cashRes = await request<{ data: { payment_id: number } }>("/payment", "POST", payload);
      const paymentId = cashRes.data.payment_id;

      const result = await createEnrollmentAfterPayment(
        studentId,
        selectedDepartment.department_id,
        paymentId
      );
      setEnrollmentResult(result);
      setCurrentStep(6);
    } catch (error: any) {
      showAlert("error", error.message || "Cash payment failed.");
    } finally {
      setProcessingPayment(false);
    }
  };

  // ─── Navigation ──────────────────────────────────────
  const handleNext = () => {
    if (currentStep < 6) setCurrentStep(currentStep + 1);
  };
  const handlePrev = () => {
    if (currentStep > 1) setCurrentStep(currentStep - 1);
  };
  const handleStepClick = (step: number) => {
    if (step <= currentStep) setCurrentStep(step);
  };

  const resetEnrollment = () => {
    setCurrentStep(1);
    setSelectedDepartment(null);
    setStudentData({
      student_code: generateStudentCode(),
      first_name: "",
      last_name: "",
      gender: "Male",
      email: generateUniqueEmail(),
      phone: "",
      address: "",
      date_of_birth: "",
      enrollment_date: new Date().toISOString().split("T")[0],
      photo: null,
      customer_id: 1,
    });
    setPhotoFile(null);
    setCreatedStudent(null);
    setPaymentData(null);
    setPaymentStatus("idle");
    setEnrollmentResult(null);
    setCountdown(null);
    setSelectedClassId("");
  };

  const handleDepartmentSelect = (dept: Department) => {
    setSelectedDepartment(dept);
    setSelectedClassId("");
  };

  const handleStudentChange = (field: keyof Student, value: any) => {
    setCreatedStudent(null);
    setStudentData((prev) => ({ ...prev, [field]: value }));
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setCreatedStudent(null);
    setPhotoFile(file);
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
    <div className="min-h-screen bg-gray-100 py-8 px-4 md:px-8">
      <div className="max-w mx-auto">
        {!isSupportPage ? (
          <>
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
              <div>
                <h1 className="text-2xl md:text-3xl font-bold text-gray-800 flex items-center gap-2">
                  <GraduationCap className="h-8 w-8 text-indigo-600" />
                  Student Enrollment
                </h1>
                <p className="text-sm text-gray-500">Register a new student and complete tuition payment.</p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => window.location.href = "/enrollments/support"}
                  className="rounded-lg bg-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-300/60 hover:text-gray-900 transition border border-gray-200"
                >
                  Management
                </button>
                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <span className="font-medium">Progress</span>
                  <span className="bg-gray-100 text-indigo-600 px-2 py-1 rounded-full text-xs font-semibold">
                    {currentStep} / 6
                  </span>
                </div>
              </div>
            </div>

            {/* Stepper */}
            <div className="mb-8">
              <Stepper currentStep={currentStep} onStepClick={handleStepClick} />
            </div>

            {/* Main content */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 space-y-6">
                {currentStep === 1 && (
                  <Step1Department
                    departments={departments}
                    selected={selectedDepartment}
                    onSelect={handleDepartmentSelect}
                    onNext={handleNext}
                  />
                )}
                {currentStep === 2 && (
                  <Step2StudentInfo
                    data={studentData}
                    onChange={handleStudentChange}
                    onPhotoChange={handlePhotoChange}
                    photoPreview={photoFile ? URL.createObjectURL(photoFile) : null}
                    classes={availableClasses}
                    selectedClassId={selectedClassId}
                    onClassSelect={setSelectedClassId}
                    loadingClasses={loadingClasses}
                    departmentName={selectedDepartment?.department_name}
                    getClassEnrollmentCount={getClassEnrollmentCount}
                    isClassFull={isClassFull}
                    maxStudents={settings?.max_student_per_class || 50}
                    onNext={handleNext}
                    onPrev={handlePrev}
                    onRegenerateCode={() =>
                      handleStudentChange("student_code", generateStudentCode())
                    }
                  />
                )}
                {currentStep === 3 && (
                  <Step3PaymentSummary
                    department={selectedDepartment}
                    selectedClass={availableClasses.find(c => c.class_id === selectedClassId) || null}
                    paymentMethod={paymentMethod}
                    processingPayment={processingPayment}
                    onMethodChange={setPaymentMethod}
                    onKHQR={handleGeneratePayment}
                    onCash={handleCashPayment}
                    onPrev={handlePrev}
                  />
                )}
                {currentStep === 4 && (
                  <Step4KHQR
                    paymentData={paymentData}
                    status={paymentStatus}
                    countdown={countdown}
                    onCancel={() => {
                      setPaymentStatus("idle");
                      setPaymentData(null);
                      setCountdown(null);
                    }}
                    onPrev={handlePrev}
                  />
                )}
                {currentStep === 5 && (
                  <Step5Success onContinue={() => {}} />
                )}
                {currentStep === 6 && enrollmentResult && (
                  <Step6Completed
                    result={enrollmentResult}
                    onReset={resetEnrollment}
                  />
                )}
              </div>

              <div className="hidden lg:block">
                <SidebarTips />
              </div>
            </div>
          </>
        ) : (
          <Outlet />
        )}
      </div>
    </div>
  );
};

// ─── Step 1 ──────────────────────────────────────────────
const Step1Department: React.FC<{
  departments: Department[];
  selected: Department | null;
  onSelect: (dept: Department) => void;
  onNext: () => void;
}> = ({ departments, selected, onSelect, onNext }) => {
  const [search, setSearch] = useState("");
  const filtered = departments.filter((d) =>
    d.department_name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 animate-fadeIn">
      <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
        <School className="h-5 w-5 text-indigo-600" />
        Choose Department
      </h2>
      <div className="relative mb-4">
        <input
          type="text"
          placeholder="Search departments..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-lg border border-gray-200 pl-10 pr-4 py-2.5 focus:border-indigo-500 focus:outline-none"
        />
        <Building className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-80 overflow-y-auto">
        {filtered.map((dept) => (
          <DepartmentCard
            key={dept.department_id}
            dept={dept}
            isSelected={selected?.department_id === dept.department_id}
            onSelect={() => onSelect(dept)}
          />
        ))}
      </div>
      {selected && (
        <div className="mt-4 flex justify-end">
          <button
            onClick={onNext}
            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Next <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
};

const DepartmentCard: React.FC<{
  dept: Department;
  isSelected: boolean;
  onSelect: () => void;
}> = ({ dept, isSelected, onSelect }) => (
  <div
    onClick={onSelect}
    className={`cursor-pointer rounded-xl border-2 p-4 transition-all ${
      isSelected
        ? "border-indigo-500 bg-indigo-50 shadow-md"
        : "border-gray-200 hover:border-indigo-300 hover:bg-gray-50"
    }`}
  >
    <div className="flex justify-between items-start">
      <h3 className="font-semibold text-gray-800">{dept.department_name}</h3>
      {isSelected && <CheckCircle className="h-5 w-5 text-indigo-600" />}
    </div>
    <p className="text-xs text-gray-500 mt-1">{dept.office_location}</p>
    <p className="text-xs text-gray-500">{dept.phone}</p>
    <p className="text-sm font-bold text-indigo-600 mt-2">${dept.price_semester}</p>
  </div>
);

// ─── Step 2 ──────────────────────────────────────────────
const Step2StudentInfo: React.FC<{
  data: Student;
  onChange: (field: keyof Student, value: any) => void;
  onPhotoChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  photoPreview: string | null;
  classes: Class[];
  selectedClassId: number | string;
  onClassSelect: (id: number) => void;
  loadingClasses: boolean;
  departmentName?: string;
  getClassEnrollmentCount: (classId: number) => number;
  isClassFull: (classId: number) => boolean;
  maxStudents: number;
  onNext: () => void;
  onPrev: () => void;
  onRegenerateCode: () => void;
}> = ({
  data,
  onChange,
  onPhotoChange,
  photoPreview,
  classes,
  selectedClassId,
  onClassSelect,
  loadingClasses,
  departmentName,
  getClassEnrollmentCount,
  isClassFull,
  maxStudents,
  onNext,
  onPrev,
  onRegenerateCode,
}) => {
  // Check if selected class is full (if any selected)
  // const isSelectedFull = selectedClassId && isClassFull(Number(selectedClassId));

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 animate-fadeIn">
      <h2 className="text-xl font-semibold text-gray-800 mb-6 flex items-center gap-2">
        <UserPlus className="h-5 w-5 text-indigo-600" />
        Student Information
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700">Photo</label>
          <div className="mt-1 flex items-center gap-4">
            <div className="h-16 w-16 rounded-full bg-gray-100 border-2 border-dashed border-gray-300 flex items-center justify-center overflow-hidden">
              {photoPreview ? (
                <img src={photoPreview} alt="Preview" className="h-full w-full object-cover" />
              ) : (
                <User className="h-6 w-6 text-gray-400" />
              )}
            </div>
            <input type="file" accept="image/*" onChange={onPhotoChange} className="text-sm" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Student Code</label>
          <div className="relative mt-1">
            <input
              type="text"
              value={data.student_code}
              onChange={(e) => onChange("student_code", e.target.value)}
              className="w-full rounded-lg border border-gray-200 pl-9 pr-4 py-2 focus:border-indigo-500 focus:outline-none"
            />
            <FileText className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          </div>
          <button
            type="button"
            onClick={onRegenerateCode}
            className="mt-1 text-xs text-indigo-600 hover:text-indigo-700"
          >
            Generate new code
          </button>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">First Name *</label>
          <input
            type="text"
            value={data.first_name}
            onChange={(e) => onChange("first_name", e.target.value)}
            className="mt-1 w-full rounded-lg border border-gray-200 px-4 py-2 focus:border-indigo-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Last Name *</label>
          <input
            type="text"
            value={data.last_name}
            onChange={(e) => onChange("last_name", e.target.value)}
            className="mt-1 w-full rounded-lg border border-gray-200 px-4 py-2 focus:border-indigo-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Gender *</label>
          <select
            value={data.gender}
            onChange={(e) => onChange("gender", e.target.value as "Male" | "Female")}
            className="mt-1 w-full rounded-lg border border-gray-200 px-4 py-2 focus:border-indigo-500 focus:outline-none"
            required
          >
            <option value="Male">Male</option>
            <option value="Female">Female</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Email *</label>
          <div className="relative mt-1">
            <input
              type="email"
              value={data.email}
              onChange={(e) => onChange("email", e.target.value)}
              className="w-full rounded-lg border border-gray-200 pl-9 pr-4 py-2 focus:border-indigo-500 focus:outline-none"
            />
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Phone</label>
          <div className="relative mt-1">
            <input
              type="tel"
              value={data.phone || ""}
              onChange={(e) => onChange("phone", e.target.value)}
              className="w-full rounded-lg border border-gray-200 pl-9 pr-4 py-2 focus:border-indigo-500 focus:outline-none"
            />
            <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          </div>
        </div>
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700">Address</label>
          <div className="relative mt-1">
            <input
              type="text"
              value={data.address || ""}
              onChange={(e) => onChange("address", e.target.value)}
              className="w-full rounded-lg border border-gray-200 pl-9 pr-4 py-2 focus:border-indigo-500 focus:outline-none"
            />
            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Date of Birth</label>
          <div className="relative mt-1">
            <input
              type="date"
              value={data.date_of_birth || ""}
              onChange={(e) => onChange("date_of_birth", e.target.value)}
              className="w-full rounded-lg border border-gray-200 pl-9 pr-4 py-2 focus:border-indigo-500 focus:outline-none"
            />
            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Enrollment Date</label>
          <div className="relative mt-1">
            <input
              type="date"
              value={data.enrollment_date}
              onChange={(e) => onChange("enrollment_date", e.target.value)}
              className="w-full rounded-lg border border-gray-200 pl-9 pr-4 py-2 focus:border-indigo-500 focus:outline-none"
            />
            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          </div>
        </div>
      </div>

      {/* ─── Class Selection ─────────────────────────────── */}
      <div className="mt-6 border-t border-gray-200 pt-6">
        <h3 className="text-md font-semibold text-gray-800 mb-3 flex items-center gap-2">
          <School className="h-5 w-5 text-indigo-600" />
          Select Class for {departmentName || "Department"}
          <span className="text-xs font-normal text-gray-500 ml-2">
            (Max {maxStudents} students per class)
          </span>
        </h3>
        {loadingClasses ? (
          <div className="flex items-center gap-2 text-gray-500">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading classes...
          </div>
        ) : (
          <>
            {classes.length === 0 ? (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-sm text-yellow-800">
                ⚠️ No classes available for {departmentName || "this department"}.
                <br /> Please contact admin to create a class.
              </div>
            ) : (
              <select
                value={selectedClassId}
                onChange={(e) => onClassSelect(Number(e.target.value))}
                className="w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-500 focus:outline-none"
              >
                <option value="">-- Select a class --</option>
                {classes.map((cls) => {
                  const count = getClassEnrollmentCount(cls.class_id);
                  const full = isClassFull(cls.class_id);
                  return (
                    <option
                      key={cls.class_id}
                      value={cls.class_id}
                      disabled={full}
                      className={full ? "text-red-500" : ""}
                    >
                    · Class {cls.class_name} – {cls.semester} – year {cls.year} – ({cls.schedule || "TBA"}) 
                      {full ? " 🔴 FULL" : ` (${count}/${maxStudents})`}
                    </option>
                  );
                })}
              </select>
            )}
            {selectedClassId && isClassFull(Number(selectedClassId)) && (
              <p className="text-red-500 text-sm mt-2 flex items-center gap-1">
                <span className="font-bold">⚠️</span> This class is full. Please select another class.
              </p>
            )}
          </>
        )}
      </div>

      <div className="mt-6 flex justify-between">
        <button
          onClick={onPrev}
          className="flex items-center gap-1 rounded-lg border border-gray-200 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          <ChevronLeft className="h-4 w-4" /> Back
        </button>
        <button
          onClick={onNext}
          disabled={
            !selectedClassId ||
            classes.length === 0 ||
            (typeof selectedClassId === "number" && isClassFull(selectedClassId))
          }
          className={`flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-medium text-white ${
            selectedClassId &&
            classes.length > 0 &&
            (typeof selectedClassId === "number" ? !isClassFull(selectedClassId) : false)
              ? "bg-indigo-600 hover:bg-indigo-700"
              : "bg-gray-300 cursor-not-allowed"
          }`}
        >
          Next <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};

// ─── Step 3 ──────────────────────────────────────────────
const Step3PaymentSummary: React.FC<{
  department: Department | null;
  selectedClass: Class | null;
  processingPayment?: boolean;
  paymentMethod?: string;
  onMethodChange?: (method: any) => void;
  onKHQR?: () => void;
  onCash: () => void;
  onPrev: () => void;
}> = ({ department, selectedClass, processingPayment, onCash, onPrev }) => {
  const tuition = Number(department?.price_semester) || 0;
  const regFee = 0;
  const discount = 0;
  const total = tuition + regFee - discount;

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 animate-fadeIn">
      <h2 className="text-xl font-semibold text-gray-800 mb-6 flex items-center gap-2">
        <DollarSign className="h-5 w-5 text-indigo-600" />
        Payment Summary
      </h2>
      <div className="bg-gradient-to-br from-indigo-50 to-blue-50 rounded-xl p-6 border border-indigo-200">
        <dl className="space-y-3 text-sm">
          <div className="flex justify-between">
            <dt className="text-gray-600">Department</dt>
            <dd className="font-medium text-gray-800">{department?.department_name || "Not selected"}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-gray-600">Class</dt>
            <dd className="font-medium text-gray-800">
              {selectedClass ? `${selectedClass.class_name} (${selectedClass.semester} ${selectedClass.year})` : "Not selected"}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-gray-600">Semester</dt>
            <dd className="font-medium text-gray-800">{selectedClass?.semester || "N/A"}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-gray-600">Tuition Price</dt>
            <dd className="font-medium text-gray-800">${tuition.toFixed(2)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-gray-600">Registration Fee</dt>
            <dd className="font-medium text-gray-800">${regFee.toFixed(2)}</dd>
          </div>
          <div className="flex justify-between text-green-600">
            <dt>Discount</dt>
            <dd>-${discount.toFixed(2)}</dd>
          </div>
          <div className="border-t border-indigo-200 pt-3 flex justify-between text-lg font-bold">
            <dt>Total Amount</dt>
            <dd>${total.toFixed(2)}</dd>
          </div>
        </dl>
      </div>

      <div className="mt-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">Payment Method</label>
        <div className="flex items-center gap-3 bg-gray-50 p-3.5 rounded-xl border border-gray-200">
          <DollarSign className="h-5 w-5 text-emerald-600" />
          <span className="text-sm font-semibold text-gray-800">Cash Payment</span>
          <span className="text-xs text-gray-500">(Pay at university cashier)</span>
        </div>
      </div>

      {processingPayment && (
        <div className="mt-4 flex items-center gap-2 text-xs font-medium text-indigo-700 bg-indigo-50 border border-indigo-200 p-3 rounded-lg animate-pulse">
          <Loader2 className="h-4 w-4 animate-spin text-indigo-600 shrink-0" />
          <span>Waiting for backend to process payment and create enrollment...</span>
        </div>
      )}

      <div className="mt-6 flex justify-between">
        <button
          onClick={onPrev}
          disabled={processingPayment}
          className="flex items-center gap-1 rounded-lg border border-gray-200 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <ChevronLeft className="h-4 w-4" /> Back
        </button>
        <button
          onClick={onCash}
          disabled={!department || !selectedClass || processingPayment}
          className={`flex items-center gap-2 rounded-lg px-6 py-2.5 text-sm font-medium text-white ${
            department && selectedClass && !processingPayment
              ? "bg-indigo-600 hover:bg-indigo-700 shadow-md"
              : "bg-gray-300 cursor-not-allowed opacity-50"
          }`}
        >
          {processingPayment ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Processing Payment...</span>
            </>
          ) : (
            <>
              <span>Pay with Cash & Enroll</span>
              <CreditCard className="h-4 w-4" />
            </>
          )}
        </button>
      </div>
    </div>
  );
};

// ─── Step 4, 5, 6, Stepper, SidebarTips ────────────────
// (unchanged – use the same as previous version)
const Step4KHQR: React.FC<{
  paymentData: PaymentData | null;
  status: "idle" | "pending" | "paid" | "failed";
  countdown: string | null;
  onCancel: () => void;
  onPrev: () => void;
}> = ({ paymentData, status, countdown, onCancel, onPrev }) => {
  if (!paymentData) return <p>No payment data available.</p>;

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 animate-fadeIn">
      <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
        <CreditCard className="h-5 w-5 text-indigo-600" />
        KHQR Payment
      </h2>
      <div className="flex flex-col items-center">
        <div className="bg-gray-50 p-4 rounded-lg w-full max-w-sm mb-4">
          <div className="flex justify-between mb-2">
            <span className="text-gray-600 font-medium">Amount:</span>
            <span className="text-gray-800">${paymentData.amount} USD</span>
          </div>
          <div className="flex justify-between mb-2">
            <span className="text-gray-600 font-medium">Order ID:</span>
            <span className="text-gray-800">#{paymentData.payment_id}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600 font-medium">Expires in:</span>
            <span className="text-orange-600 font-bold">{countdown || "Loading..."}</span>
          </div>
        </div>

        <div className="flex justify-center mb-4">
          <div className="border-2 border-gray-200 rounded-lg p-4 bg-white">
            <QRCodeSVG value={paymentData.qr_code} size={260} level="H" />
          </div>
        </div>

        {status === "pending" && (
          <p className="text-sm text-gray-500 mb-4">⏳ Auto-checking payment status...</p>
        )}
        {status === "paid" && (
          <div className="text-center text-green-600 font-semibold mb-4">✓ Payment confirmed!</div>
        )}
        {status === "failed" && (
          <div className="text-center text-red-600 font-semibold mb-4">✗ Payment expired or failed.</div>
        )}

        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="rounded-lg border border-gray-200 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Cancel
          </button>
          {status === "failed" && (
            <button
              onClick={() => { onCancel(); onPrev(); }}
              className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"
            >
              Retry
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

const Step5Success: React.FC<{ onContinue: () => void }> = ({ onContinue }) => {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 text-center animate-fadeIn">
      <div className="flex justify-center mb-4">
        <div className="h-20 w-20 rounded-full bg-green-100 flex items-center justify-center">
          <CheckCircle className="h-12 w-12 text-green-600" />
        </div>
      </div>
      <h2 className="text-2xl font-bold text-gray-800">Payment Successful!</h2>
      <p className="text-gray-500 mt-2">Your payment has been confirmed. Continue to complete enrollment.</p>
      <button
        onClick={onContinue}
        className="mt-6 rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"
      >
        Continue to Enrollment
      </button>
    </div>
  );
};

const Step6Completed: React.FC<{
  result: EnrollmentResult;
  onReset: () => void;
}> = ({ result, onReset }) => {
  const { student, department, class: assignedClass, enrollment } = result;

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 animate-fadeIn">
      <div className="text-center mb-6">
        <div className="flex justify-center">
          <div className="h-16 w-16 rounded-full bg-green-100 flex items-center justify-center">
            <Award className="h-10 w-10 text-green-600" />
          </div>
        </div>
        <h2 className="text-2xl font-bold text-gray-800 mt-2">Enrollment Completed!</h2>
        <p className="text-gray-500">The system has automatically assigned your class.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
        <div className="bg-gray-50 rounded-xl p-4">
          <h3 className="font-semibold text-gray-800 mb-2 flex items-center gap-1">
            <FileText className="h-4 w-4" /> Enrollment Details
          </h3>
          <dl className="space-y-1">
            <div className="flex justify-between">
              <dt className="text-gray-600">Enrollment ID</dt>
              <dd className="font-medium">#{enrollment.enrollment_id || "N/A"}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-600">Student</dt>
              <dd>{student.first_name} {student.last_name}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-600">Department</dt>
              <dd>{department.department_name}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-600">Tuition</dt>
              <dd>${Number(department.price_semester).toFixed(2)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-600">Enrolled</dt>
              <dd>{student.enrollment_date}</dd>
            </div>
          </dl>
        </div>

        <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-xl p-4 border border-indigo-200">
          <h3 className="font-semibold text-gray-800 mb-2 flex items-center gap-1">
            <School className="h-4 w-4 text-indigo-600" /> Assigned Class
          </h3>
          <div className="space-y-1 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600">Class</span>
              <span className="font-medium">{assignedClass.class_name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Semester</span>
              <span>{assignedClass.semester}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Schedule</span>
              <span>{assignedClass.schedule || "Morning"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Room</span>
              <span>{assignedClass.room || "TBA"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Academic Year</span>
              <span>{assignedClass.year}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Status</span>
              <span className="text-green-600 font-semibold">Open</span>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-3 justify-center">
        <button className="flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700">
          <Download className="h-4 w-4" /> Download Receipt
        </button>
        <button
          onClick={() => window.print()}
          className="flex items-center gap-2 rounded-lg border border-gray-200 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition"
        >
          <Printer className="h-4 w-4" /> Print
        </button>
        <button
          onClick={onReset}
          className="flex items-center gap-2 rounded-lg border border-gray-200 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          <Home className="h-4 w-4" /> Back to Dashboard
        </button>
      </div>
    </div>
  );
};

const Stepper: React.FC<{
  currentStep: number;
  onStepClick: (step: number) => void;
}> = ({ currentStep, onStepClick }) => {
  const steps = [
    { number: 1, label: "Department" },
    { number: 2, label: "Student Info" },
    { number: 3, label: "Summary" },
    { number: 4, label: "Payment" },
    { number: 5, label: "Success" },
    { number: 6, label: "Complete" },
  ];

  return (
    <div className="flex items-center justify-between">
      {steps.map((step, idx) => (
        <React.Fragment key={step.number}>
          <button
            onClick={() => onStepClick(step.number)}
            className={`flex flex-col items-center gap-1 transition-all ${
              currentStep >= step.number
                ? "text-indigo-600"
                : "text-gray-400 cursor-not-allowed"
            }`}
            disabled={step.number > currentStep}
          >
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                currentStep >= step.number
                  ? "bg-indigo-600 text-white"
                  : "bg-gray-200 text-gray-500"
              }`}
            >
              {step.number}
            </div>
            <span className="text-xs hidden sm:block">{step.label}</span>
          </button>
          {idx < steps.length - 1 && (
            <div
              className={`flex-1 h-0.5 ${
                currentStep > step.number ? "bg-indigo-600" : "bg-gray-200"
              }`}
            />
          )}
        </React.Fragment>
      ))}
    </div>
  );
};

const SidebarTips: React.FC = () => (
  <div className="space-y-4 sticky top-20">
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-5">
      <h3 className="font-semibold text-gray-800 flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-yellow-500" />
        Enrollment Tips
      </h3>
      <ul className="mt-3 space-y-2 text-sm text-gray-600">
        <li className="flex items-start gap-2">
          <CheckCircle className="h-4 w-4 text-green-500 mt-0.5" />
          Have your student ID and documents ready.
        </li>
        <li className="flex items-start gap-2">
          <CheckCircle className="h-4 w-4 text-green-500 mt-0.5" />
          Pay tuition at the cashier or admission office.
        </li>
        <li className="flex items-start gap-2">
          <CheckCircle className="h-4 w-4 text-green-500 mt-0.5" />
          Class assignment is automatic based on your department.
        </li>
      </ul>
    </div>
    <div className="bg-indigo-50 rounded-2xl border border-indigo-200 p-5">
      <h4 className="font-semibold text-indigo-700 flex items-center gap-2">
        <BadgeCheck className="h-4 w-4" />
        Required Documents
      </h4>
      <ul className="mt-2 text-sm text-indigo-700 space-y-1">
        <li>• High School Diploma</li>
        <li>• ID/Passport copy</li>
        <li>• Recent photo</li>
        <li>• Application fee receipt</li>
      </ul>
    </div>
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-5">
      <h4 className="font-semibold text-gray-800 flex items-center gap-2">
        <Phone className="h-4 w-4" />
        Need Help?
      </h4>
      <p className="text-sm text-gray-500 mt-1">
        Contact admission office: <br />
        <span className="font-medium text-indigo-600">+855 966 863 453</span>
      </p>
    </div>
  </div>
);

export default EnrollmentPage;