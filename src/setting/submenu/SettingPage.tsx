import React, { useState, useEffect } from "react";
import {
  Settings,
  Building,
  Mail,
  Phone,
  Globe,
  BookOpen,
  Upload,
  Save,
  RefreshCw,
  Loader2,
  CheckCircle,
  AlertCircle,
  Camera,
  Trash2,
  Users,
  CreditCard
} from "lucide-react";
import { showAlert, showConfirm } from "../../utils/alert";
import request from "../../utils/request";
import { useTranslation } from "react-i18next";
import { useLanguage, type AppLanguage } from "../../context/LanguageContext";

// ─── Types ──────────────────────────────────────────────
interface SettingData {
  setting_id?: number;
  university_name: string;
  university_logo: string | null;
  university_email: string;
  university_phone: string;
  university_address: string;
  university_website: string;
  academic_year: string;
  current_semester: string;
  enrollment_open_date: string;
  enrollment_close_date: string;
  registration_open: boolean;
  max_student_per_class: number;
  max_student_per_department: number;
  max_enrollment_per_student: number;
  currency: string;
  registration_fee: number;
  qr_expire_minutes: number;
  allow_cash_payment: boolean;
  allow_khqr_payment: boolean;
  timezone: string;
  language: string;
  maintenance_mode: boolean;
  created_at?: string;
  updated_at?: string;
}

const getDefaultDateValue = (offsetDays = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return date.toISOString().slice(0, 10);
};

// ─── Toggle Switch Component ────────────────────────────
const ToggleSwitch: React.FC<{
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  label?: string;
}> = ({ checked, onChange, disabled = false, label }) => {
  return (
    <label className="flex items-center gap-2 cursor-pointer">
      <div
        className={`relative inline-flex items-center h-6 w-11 rounded-full transition-colors ${
          checked ? "bg-indigo-600" : "bg-gray-300"
        } ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
        onClick={() => !disabled && onChange(!checked)}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
            checked ? "translate-x-6" : "translate-x-1"
          }`}
        />
      </div>
      {label && (
        <span className="text-sm font-medium text-gray-700 select-none">
          {label}
        </span>
      )}
    </label>
  );
};

// ─── Main Component ──────────────────────────────────────
const SettingPage: React.FC = () => {
  const { t } = useTranslation();
  const { changeLanguage } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState<SettingData | null>(null);
  const [formData, setFormData] = useState<SettingData>({
    university_name: "",
    university_logo: null,
    university_email: "",
    university_phone: "",
    university_address: "",
    university_website: "",
    academic_year: "",
    current_semester: "",
    enrollment_open_date: getDefaultDateValue(),
    enrollment_close_date: getDefaultDateValue(30),
    registration_open: true,
    max_student_per_class: 50,
    max_student_per_department: 500,
    max_enrollment_per_student: 2,
    currency: "USD",
    registration_fee: 0,
    qr_expire_minutes: 5,
    allow_cash_payment: true,
    allow_khqr_payment: true,
    timezone: "Asia/Phnom_Penh",
    language: "en",
    maintenance_mode: false,
  });
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  // ─── Check admin role ──────────────────────────────────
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

  // ─── Fetch settings ────────────────────────────────────
  const fetchSettings = async () => {
    setLoading(true);
    try {
      const res = await request<{ data: SettingData }>("/setting", "GET");
      const data = res.data || res;
      if (data && data.setting_id) {
        setSettings(data);
        setFormData({
          setting_id: data.setting_id,
          university_name: data.university_name || "",
          university_logo: data.university_logo || null,
          university_email: data.university_email || "",
          university_phone: data.university_phone || "",
          university_address: data.university_address || "",
          university_website: data.university_website || "",
          academic_year: data.academic_year || "",
          current_semester: data.current_semester || "",
          enrollment_open_date: data.enrollment_open_date || getDefaultDateValue(),
          enrollment_close_date: data.enrollment_close_date || getDefaultDateValue(30),
          registration_open: data.registration_open ?? true,
          max_student_per_class: data.max_student_per_class ?? 50,
          max_student_per_department: data.max_student_per_department ?? 500,
          max_enrollment_per_student: data.max_enrollment_per_student ?? 2,
          currency: data.currency || "USD",
          registration_fee: data.registration_fee ?? 0,
          qr_expire_minutes: data.qr_expire_minutes ?? 5,
          allow_cash_payment: data.allow_cash_payment ?? true,
          allow_khqr_payment: data.allow_khqr_payment ?? true,
          timezone: data.timezone || "Asia/Phnom_Penh",
          language: data.language?.toLowerCase() === "km" || data.language?.toLowerCase() === "khmer" ? "km" : "en",
          maintenance_mode: data.maintenance_mode ?? false,
        });
        if (data.university_logo) {
          const logoUrl = data.university_logo.startsWith("http")
            ? data.university_logo
            : `${import.meta.env.VITE_API_URL || ""}${data.university_logo}`;
          setLogoPreview(logoUrl);
        }
      }
    } catch (error: any) {
      console.error("Error fetching settings:", error);
      if (error?.response?.status !== 404) {
        showAlert("error", error?.message || "Could not load settings.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  // ─── Handle form changes ──────────────────────────────
  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value, type } = e.target;
    const target = e.target as HTMLInputElement;
    if (type === "checkbox") {
      setFormData((prev) => ({
        ...prev,
        [name]: target.checked,
      }));
      return;
    }
    setFormData((prev) => ({
      ...prev,
      [name]: type === "number" ? (value === "" ? 0 : Number(value)) : value,
    }));
    if (name === "language") void changeLanguage(value as AppLanguage);
  };

  // ─── Handle toggle changes ─────────────────────────────
  const handleToggle = (name: keyof SettingData, value: boolean) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // ─── Handle logo upload ─────────────────────────────────
  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      showAlert("warning", "Logo must be less than 2MB.");
      e.target.value = "";
      return;
    }
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  };

  // ─── Remove logo ────────────────────────────────────────
  const handleRemoveLogo = () => {
    setLogoFile(null);
    setLogoPreview(null);
    setFormData((prev) => ({ ...prev, university_logo: null }));
  };

  // ─── Save settings ──────────────────────────────────
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    const openDate = formData.enrollment_open_date?.trim();
    const closeDate = formData.enrollment_close_date?.trim();
    if (!openDate || !closeDate) {
      showAlert("warning", "Enrollment open and close dates are required.");
      return;
    }
    if (new Date(closeDate) < new Date(openDate)) {
      showAlert(
        "warning",
        "Enrollment close date cannot be earlier than the open date."
      );
      return;
    }

    setSaving(true);
    try {
      if (isAdmin) {
        const payload = new FormData();
        Object.entries(formData).forEach(([key, value]) => {
          if (key === "university_logo") return;
          if (value !== null && value !== undefined) {
            payload.append(key, String(value));
          }
        });
        if (logoFile) {
          payload.append("photo", logoFile);
        }

        const url = "/setting";
        const method = settings?.setting_id ? "PUT" : "POST";
        await request(url, method, payload, true);
        await changeLanguage(formData.language as AppLanguage);
        showAlert(
          "success",
          settings?.setting_id ? "Settings updated." : "Settings created."
        );
        fetchSettings();
      } else {
        const userPayload = {
          timezone: formData.timezone,
          language: formData.language,
          maintenance_mode: formData.maintenance_mode,
        };
        await request("/setting_user", "PUT", userPayload);
        showAlert("success", "Your preferences have been updated.");
        fetchSettings();
      }
    } catch (error: any) {
      showAlert("error", error.message || "Failed to save settings.");
    } finally {
      setSaving(false);
    }
  };

  // ─── Delete settings (admin only) ────────────────────
  const handleDelete = async () => {
    if (!isAdmin) {
      showAlert("warning", "Only admins can delete settings.");
      return;
    }
    const confirm = await showConfirm(
      "Delete Settings",
      "Are you sure you want to delete all settings? This cannot be undone.",
      "Yes, delete"
    );
    if (!confirm.isConfirmed) return;
    try {
      await request("/setting", "DELETE");
      showAlert("success", "Settings deleted.");
      setSettings(null);
      setFormData({
        university_name: "",
        university_logo: null,
        university_email: "",
        university_phone: "",
        university_address: "",
        university_website: "",
        academic_year: "",
        current_semester: "",
        enrollment_open_date: getDefaultDateValue(),
        enrollment_close_date: getDefaultDateValue(30),
        registration_open: true,
        max_student_per_class: 50,
        max_student_per_department: 500,
        max_enrollment_per_student: 2,
        currency: "USD",
        registration_fee: 0,
        qr_expire_minutes: 5,
        allow_cash_payment: true,
        allow_khqr_payment: true,
        timezone: "Asia/Phnom_Penh",
        language: "en",
        maintenance_mode: false,
      });
      setLogoPreview(null);
      setLogoFile(null);
      fetchSettings();
    } catch (error: any) {
      showAlert("error", error.message || "Failed to delete settings.");
    }
  };

  // ─── Loading state ──────────────────────────────────────
  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-gray-50 rounded-xl">
            <Settings className="h-6 w-6 text-indigo-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-700">
              {isAdmin ? t("setting:title") : "My Preferences"}
            </h1>
            <p className="text-sm text-gray-700">
              {isAdmin
                ? t("setting:description")
                : "Update your personal settings (timezone, language, maintenance mode)"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isAdmin && settings && (
            <button
              onClick={handleDelete}
              className="flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-sm text-red-600 hover:bg-red-50 transition"
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </button>
          )}
          <button
            onClick={fetchSettings}
            className="rounded-lg border border-gray-200 p-2 text-gray-700 hover:bg-gray-100 transition"
            title="Refresh"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Info banner for non-admins */}
      {!isAdmin && (
        <div className="bg-gray-50 border border-indigo-200 rounded-xl p-4 flex items-center gap-3">
          <AlertCircle className="h-5 w-5 text-indigo-600" />
          <p className="text-sm text-indigo-700">
            You can update your personal preferences below. System-wide settings
            are read‑only and can only be changed by an administrator.
          </p>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSave} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* ─── Left Column: All Settings ────────────── */}
          <div className="lg:col-span-2 space-y-6">
            {/* General Information Card – admin only */}
            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-700 flex items-center gap-2 mb-4">
                <Building className="h-5 w-5 text-indigo-600" />
                University Information
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    University Name *
                  </label>
                  <input
                    type="text"
                    name="university_name"
                    value={formData.university_name}
                    onChange={handleChange}
                    disabled={!isAdmin}
                    required
                    className="w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 disabled:bg-gray-50 disabled:cursor-not-allowed"
                    placeholder="e.g., Royal University of Phnom Penh"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Currency
                  </label>
                  <input
                    type="text"
                    name="currency"
                    value={formData.currency}
                    onChange={handleChange}
                    disabled={!isAdmin}
                    className="w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 disabled:bg-gray-50 disabled:cursor-not-allowed"
                    placeholder="USD"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Address
                  </label>
                  <textarea
                    name="university_address"
                    value={formData.university_address}
                    onChange={handleChange}
                    disabled={!isAdmin}
                    rows={2}
                    className="w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 disabled:bg-gray-50 disabled:cursor-not-allowed resize-none"
                    placeholder="Street, City, Country"
                  />
                </div>
              </div>
            </div>

            {/* Contact Information Card – admin only */}
            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-700 flex items-center gap-2 mb-4">
                <Mail className="h-5 w-5 text-indigo-600" />
                Contact Information
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Phone Number
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                      type="text"
                      name="university_phone"
                      value={formData.university_phone}
                      onChange={handleChange}
                      disabled={!isAdmin}
                      className="w-full rounded-lg border border-gray-200 pl-10 pr-4 py-2.5 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 disabled:bg-gray-50 disabled:cursor-not-allowed"
                      placeholder="+855 23 456 789"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                      type="email"
                      name="university_email"
                      value={formData.university_email}
                      onChange={handleChange}
                      disabled={!isAdmin}
                      className="w-full rounded-lg border border-gray-200 pl-10 pr-4 py-2.5 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 disabled:bg-gray-50 disabled:cursor-not-allowed"
                      placeholder="info@university.edu"
                    />
                  </div>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Website
                  </label>
                  <div className="relative">
                    <Globe className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                      type="url"
                      name="university_website"
                      value={formData.university_website}
                      onChange={handleChange}
                      disabled={!isAdmin}
                      className="w-full rounded-lg border border-gray-200 pl-10 pr-4 py-2.5 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 disabled:bg-gray-50 disabled:cursor-not-allowed"
                      placeholder="https://university.edu"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Academic Settings Card – admin only */}
            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-700 flex items-center gap-2 mb-4">
                <BookOpen className="h-5 w-5 text-indigo-600" />
                Academic & Enrollment
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Current Semester
                  </label>
                  <select
                    name="current_semester"
                    value={formData.current_semester}
                    onChange={handleChange}
                    disabled={!isAdmin}
                    className="w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 disabled:bg-gray-50 disabled:cursor-not-allowed"
                  >
                    <option value="">Select Semester</option>
                    <option value="Semester 1">Semester 1</option>
                    <option value="Semester 2">Semester 2</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Academic Year
                  </label>
                  <input
                    type="text"
                    name="academic_year"
                    value={formData.academic_year}
                    onChange={handleChange}
                    disabled={!isAdmin}
                    className="w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 disabled:bg-gray-50 disabled:cursor-not-allowed"
                    placeholder="e.g., 2024-2025"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Enrollment Open Date
                  </label>
                  <input
                    type="date"
                    name="enrollment_open_date"
                    value={formData.enrollment_open_date}
                    onChange={handleChange}
                    disabled={!isAdmin}
                    required
                    className="w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 disabled:bg-gray-50 disabled:cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Enrollment Close Date
                  </label>
                  <input
                    type="date"
                    name="enrollment_close_date"
                    value={formData.enrollment_close_date}
                    onChange={handleChange}
                    disabled={!isAdmin}
                    required
                    className="w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 disabled:bg-gray-50 disabled:cursor-not-allowed"
                  />
                </div>
                <div className="flex items-center mt-2">
                  <ToggleSwitch
                    checked={formData.registration_open}
                    onChange={(val) => handleToggle("registration_open", val)}
                    disabled={!isAdmin}
                    label="Registration Open"
                  />
                </div>
              </div>
            </div>

            {/* Class & Enrollment Limits – admin only */}
            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-700 flex items-center gap-2 mb-4">
                <Users className="h-5 w-5 text-indigo-600" />
                Enrollment Limits
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Max Students per Class
                  </label>
                  <input
                    type="number"
                    name="max_student_per_class"
                    value={formData.max_student_per_class}
                    onChange={handleChange}
                    disabled={!isAdmin}
                    min="1"
                    className="w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 disabled:bg-gray-50 disabled:cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Max Students per Department
                  </label>
                  <input
                    type="number"
                    name="max_student_per_department"
                    value={formData.max_student_per_department}
                    onChange={handleChange}
                    disabled={!isAdmin}
                    min="1"
                    className="w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 disabled:bg-gray-50 disabled:cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Max Enrollments per Student
                  </label>
                  <input
                    type="number"
                    name="max_enrollment_per_student"
                    value={formData.max_enrollment_per_student}
                    onChange={handleChange}
                    disabled={!isAdmin}
                    min="1"
                    className="w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 disabled:bg-gray-50 disabled:cursor-not-allowed"
                  />
                </div>
              </div>
            </div>

            {/* Payment Settings – admin only */}
            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-700 flex items-center gap-2 mb-4">
                <CreditCard className="h-5 w-5 text-indigo-600" />
                Payment Settings
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Registration Fee ($)
                  </label>
                  <input
                    type="number"
                    name="registration_fee"
                    value={formData.registration_fee}
                    onChange={handleChange}
                    disabled={!isAdmin}
                    min="0"
                    step="0.01"
                    className="w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 disabled:bg-gray-50 disabled:cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    QR Expire Minutes
                  </label>
                  <input
                    type="number"
                    name="qr_expire_minutes"
                    value={formData.qr_expire_minutes}
                    onChange={handleChange}
                    disabled={!isAdmin}
                    min="1"
                    className="w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 disabled:bg-gray-50 disabled:cursor-not-allowed"
                  />
                </div>
                <div className="flex items-center space-x-4">
                  <ToggleSwitch
                    checked={formData.allow_cash_payment}
                    onChange={(val) => handleToggle("allow_cash_payment", val)}
                    disabled={!isAdmin}
                    label="Allow Cash Payment"
                  />
                  <ToggleSwitch
                    checked={formData.allow_khqr_payment}
                    onChange={(val) => handleToggle("allow_khqr_payment", val)}
                    disabled={!isAdmin}
                    label="Allow KHQR Payment"
                  />
                </div>
              </div>
            </div>

            {/* System Settings Card – editable by everyone */}
            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-700 flex items-center gap-2 mb-4">
                <Settings className="h-5 w-5 text-indigo-600" />
                System
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Timezone
                  </label>
                  <input
                    type="text"
                    name="timezone"
                    value={formData.timezone}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                    placeholder="Asia/Phnom_Penh"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t("setting:language")}
                  </label>
                  <select
                    name="language"
                    value={formData.language}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  >
                    <option value="en">{t("common:english")}</option>
                    <option value="km">{t("common:khmer")}</option>
                  </select>
                </div>
                <div className="flex items-center">
                  <ToggleSwitch
                    checked={formData.maintenance_mode}
                    onChange={(val) => handleToggle("maintenance_mode", val)}
                    label="Maintenance Mode"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* ─── Right Column: Logo ───────────────────────── */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm sticky top-20">
              <h2 className="text-lg font-semibold text-gray-700 flex items-center gap-2 mb-4">
                <Camera className="h-5 w-5 text-indigo-600" />
                University Logo
              </h2>
              <div className="flex flex-col items-center">
                <div className="relative w-40 h-40 rounded-2xl border-2 border-dashed border-gray-200 flex items-center justify-center overflow-hidden bg-gray-50 mb-4">
                  {logoPreview ? (
                    <img
                      src={logoPreview}
                      alt="University Logo"
                      className="w-full h-full object-contain p-2"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src =
                          "https://placehold.co/200x200?text=Logo";
                      }}
                    />
                  ) : (
                    <div className="text-center">
                      <Building className="h-12 w-12 text-gray-300 mx-auto" />
                      <p className="text-xs text-gray-400 mt-2">
                        No logo uploaded
                      </p>
                    </div>
                  )}
                </div>

                {isAdmin ? (
                  <div className="w-full space-y-3">
                    <label className="flex items-center justify-center gap-2 w-full rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 cursor-pointer transition">
                      <Upload className="h-4 w-4" />
                      Upload Logo
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleLogoChange}
                        className="hidden"
                      />
                    </label>
                    {(logoPreview || formData.university_logo) && (
                      <button
                        type="button"
                        onClick={handleRemoveLogo}
                        className="w-full rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 transition"
                      >
                        Remove Logo
                      </button>
                    )}
                    <p className="text-xs text-gray-400 text-center">
                      Recommended: Square image, max 2MB (PNG, JPG, GIF)
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-gray-400 text-center">
                    Contact admin to update logo.
                  </p>
                )}
              </div>

              <div className="mt-6 pt-6 border-t border-gray-100">
                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  <span>
                    {settings?.setting_id
                      ? "Settings configured"
                      : "No settings yet"}
                  </span>
                </div>
                {settings?.updated_at && (
                  <p className="text-xs text-gray-400 mt-1">
                    Last updated:{" "}
                    {new Date(settings.updated_at).toLocaleString()}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ─── Save Button ─────────────────────────────────── */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-medium text-white shadow-md hover:bg-indigo-700 disabled:opacity-70 transition-all hover:shadow-lg"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {saving
              ? t("common:loading")
              : isAdmin
              ? t("common:save")
              : "Save Preferences"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default SettingPage;
