import React, { useState, useEffect } from "react";
import { showConfirm } from "../../utils/alert";
import request from "../../utils/request";
import { useNavigate, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  BookOpen,
  School,
  Calendar,
  BarChart3,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  User,
  Building2,
  School2,
  Settings2,
  Loader2,
} from "lucide-react";
import { PiChalkboardTeacher } from "react-icons/pi";
import { MdSubject } from "react-icons/md";
import { useTranslation } from "react-i18next";

interface MenuItem {
  id: string;
  label: string;
  path?: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  submenu?: SubMenuItem[];
}

interface SubMenuItem {
  id: string;
  label: string;
  path: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}

interface SettingData {
  setting_id?: number;
  university_name: string;
  university_logo: string | null;
}

const Sidebar: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [expandedMenu, setExpandedMenu] = useState<string | null>(null);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [universityName, setUniversityName] = useState<string>("Education POS");
  const [universityLogo, setUniversityLogo] = useState<string | null>(null);
  const [loadingSettings, setLoadingSettings] = useState<boolean>(true);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await request<{ data: SettingData }>("/setting", "GET");
        const data = res.data || res;
        if (data && data.university_name) {
          setUniversityName(data.university_name);
          if (data.university_logo) {
            const apiUrl = (import.meta as any).env?.VITE_API_URL || "";
            const logoUrl = data.university_logo.startsWith("http")
              ? data.university_logo
              : `${apiUrl}${data.university_logo}`;
            setUniversityLogo(logoUrl);
          }
        }
      } catch {
        // ignore
      } finally {
        setLoadingSettings(false);
      }
    };
    fetchSettings();
  }, []);

  const menuItems: MenuItem[] = [
    { id: "dashboard", label: t("dashboard:title"), path: "/dashboard", icon: LayoutDashboard },
    { id: "students", label: t("student:title"), path: "/students", icon: Users },
    { id: "enrollments", label: t("enrollment:title"), path: "/enrollments", icon: BookOpen },
    { id: "departments", label: t("department:title"), path: "/departments", icon: Building2 },
    {
      id: "academic",
      label: t("common:academic", "Academic"),
      icon: GraduationCap,
      submenu: [
        { id: "classes", label: t("class:title"), path: "/academic/class", icon: School2 },
        { id: "room", label: t("classroom:title"), path: "/academic/room", icon: School },
      ],
    },
    {
      id: "subject",
      label: t("common:subjects", "Subjects"),
      icon: MdSubject,
      submenu: [
        { id: "schedule", label: t("schedule:title"), path: "/subject/schedule", icon: Calendar },
        { id: "courses", label: t("course:title"), path: "/subject/course", icon: BookOpen },
        { id: "lecturer", label: t("lecturer:title"), path: "/subject/lecturer", icon: PiChalkboardTeacher },
      ],
    },
    { id: "reports", label: t("report:title"), path: "/reports", icon: BarChart3 },
    {
      id: "settings",
      label: t("common:settings", "Settings"),
      icon: Settings2,
      submenu: [
        { id: "employee", label: t("common:employee", "Employee"), path: "/setting/employee", icon: User },
        { id: "customer", label: t("common:customers", "Customers"), path: "/setting/customer", icon: Users },
        { id: "setting", label: t("setting:title"), path: "/setting/general", icon: Settings },
      ],
    },
  ];

  const handleNavigation = (path: string) => navigate(path);
  const toggleSubmenu = (id: string) => setExpandedMenu(expandedMenu === id ? null : id);

  return (
    <div
      className={`relative flex h-full flex-col bg-white shadow-md transition-all duration-300 ${
        isCollapsed ? "w-16" : "w-64"
      }`}
    >
      {/* Brand area */}
      <div className="flex h-16 items-center justify-between border-b border-gray-200 px-4">
        {!isCollapsed && (
          <div className="flex items-center gap-2 overflow-hidden">
            {loadingSettings ? (
              <Loader2 className="h-8 w-8 animate-spin text-blue-400" />
            ) : universityLogo ? (
              <img
                src={universityLogo}
                alt={t("common:universityLogo", "University Logo")}
                className="h-8 w-8 rounded object-contain"
                onError={(e) => ((e.target as HTMLImageElement).style.display = "none")}
              />
            ) : (
              <div className="flex h-8 w-8 items-center justify-center rounded bg-blue-50 text-blue-600">
                <School2 size={18} />
              </div>
            )}
            <div className="flex flex-col truncate">
              <span className="text-sm font-semibold text-gray-800 truncate">
                {universityName}
              </span>
              <span className="text-[10px] font-medium text-gray-500 uppercase tracking-wider">
                {t("common:academicManagement", "Academic Management")}
              </span>
            </div>
          </div>
        )}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="rounded-lg p-1.5 text-gray-400 transition-all hover:bg-gray-100 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-200"
        >
          {isCollapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {menuItems.map((item) => {
          const isActive = location.pathname === item.path && !item.submenu;
          const isSubmenuOpen = expandedMenu === item.id;
          return (
            <div key={item.id}>
              <button
                onClick={() => {
                  if (item.submenu) {
                    toggleSubmenu(item.id);
                  } else {
                    handleNavigation(item.path!);
                  }
                }}
                className={`flex w-full items-center rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? "bg-blue-50 text-blue-700 ring-1 ring-blue-200"
                    : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                } ${isCollapsed ? "justify-center" : ""}`}
                title={isCollapsed ? item.label : ""}
              >
                <div className="flex items-center gap-3">
                  <item.icon size={20} className={isActive ? "text-blue-600" : "text-gray-400"} />
                  {!isCollapsed && <span>{item.label}</span>}
                </div>
                {!isCollapsed && item.submenu && (
                  <ChevronDown
                    size={16}
                    className={`ml-auto transform transition-transform duration-200 ${
                      isSubmenuOpen ? "rotate-180" : ""
                    }`}
                  />
                )}
              </button>

              {/* Submenu */}
              {!isCollapsed && item.submenu && isSubmenuOpen && (
                <div className="ml-6 mt-1 space-y-1 border-l border-gray-200 pl-3">
                  {item.submenu.map((sub) => {
                    const isSubActive = location.pathname === sub.path;
                    return (
                      <button
                        key={sub.id}
                        onClick={() => handleNavigation(sub.path)}
                        className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm transition-all ${
                          isSubActive
                            ? "bg-blue-50 text-blue-700"
                            : "text-gray-500 hover:bg-gray-50 hover:text-gray-700"
                        }`}
                      >
                        <sub.icon size={16} />
                        <span>{sub.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Footer / Logout */}
      <div className="border-t border-gray-200 p-3">
        <button
          onClick={async () => {
            const result = await showConfirm(
              t("common:logoutTitle"),
              t("common:logoutMessage"),
              t("common:yesLogout")
            );
            if (result.isConfirmed) {
              try {
                await request("/logout", "POST");
              } catch (error) {
                console.error("Logout error:", error);
              } finally {
                localStorage.clear();
                sessionStorage.clear();
                window.location.href = "/login_admin";
              }
            }
          }}
          className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-gray-600 transition-all hover:bg-gray-50 hover:text-gray-900 ${
            isCollapsed ? "justify-center" : ""
          }`}
        >
          <LogOut size={20} />
          {!isCollapsed && <span>{t("common:logout")}</span>}
        </button>
      </div>
    </div>
  );
};

export default Sidebar;