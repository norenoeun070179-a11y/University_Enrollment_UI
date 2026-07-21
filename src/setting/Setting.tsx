// src/pages/Setting.tsx
import React, { useState, useEffect } from "react";
import { Route, Routes } from "react-router-dom";
import { ShieldAlert, Lock } from "lucide-react";
import UserManagement from "./submenu/UserManagement";
import request from "../utils/request";
import CustomerManagement from "./submenu/CustomerManagement";
import SettingPage from "./submenu/SettingPage";

const Setting: React.FC = () => {
  const [userRole, setUserRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await request<{ role?: string }>("/user", "GET");
        setUserRole(res.role || null);
      } catch {
        setUserRole(null);
      } finally {
        setLoading(false);
      }
    };
    fetchUser();
  }, []);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent" />
      </div>
    );
  }

  // If not admin, show access denied or redirect
  if (userRole !== "admin") {
    return (
      <div className="flex flex-col items-center justify-center h-[70vh] p-8 text-center">
        <div className="w-24 h-24 rounded-full bg-red-100 flex items-center justify-center mb-6">
          <ShieldAlert className="h-12 w-12 text-red-500" />
        </div>
        <h2 className="text-2xl font-bold text-gray-800">Access Denied</h2>
        <p className="text-gray-500 mt-2 max-w-md">
          You do not have permission to view this page. This area is restricted to administrators only.
        </p>
        <div className="mt-6 flex items-center gap-2 text-sm text-gray-400">
          <Lock className="h-4 w-4" />
          <span>Contact your system administrator if you need access.</span>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6">
      <Routes>
        <Route path="/employee" element={<UserManagement />} />
        {/* Default route for /setting */}
        <Route index element={<UserManagement />} />
        <Route index element={<CustomerManagement />} />
        <Route index element={<SettingPage />} />
        {/* Other setting sub‑routes can be added here */}
      </Routes>
    </div>
  );
};

export default Setting;