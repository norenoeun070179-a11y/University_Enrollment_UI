import React, { useState, useEffect } from "react";
import { showAlert } from "../../utils/alert";
import request from "../../utils/request";
import { useTranslation } from "react-i18next";

// ─── Types ──────────────────────────────────────────────
interface User {
  user_id: number;
  username: string;
  email: string;
  role: string;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

// ─── Main Component ──────────────────────────────────────
const Profile: React.FC = () => {
  const { t } = useTranslation();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState<Partial<User>>({});
  const [submitting, setSubmitting] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  // ─── Fetch profile ──────────────────────────────────────
  const fetchProfile = async () => {
    try {
      setLoading(true);
      const data = await request<User>("/user", "GET");
      setUser(data);
      setFormData(data);
    } catch (error: any) {
      showAlert("error", error.message || t("common:profileLoadError", "Could not load profile."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
    // Check if admin
    const stored = localStorage.getItem("user");
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setIsAdmin(parsed.role === "admin");
      } catch {}
    }
  }, []);

  // ─── Handle edit submit ──────────────────────────────────
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await request(`/user/${user?.user_id}`, "PUT", formData);
      showAlert("success", t("common:profileUpdated", "Profile updated successfully."));
      setEditing(false);
      fetchProfile();
    } catch (error: any) {
      showAlert("error", error.message || t("common:profileUpdateError", "Update failed."));
    } finally {
      setSubmitting(false);
    }
  };

  // ─── Render ──────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="text-gray-500">{t("common:loadingProfile", "Loading profile...")}</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="text-red-500">{t("common:profileLoadFailure", "Unable to load profile.")}</div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto p-4 md:p-6 space-y-6">
      {/* ─── Cover Banner ────────────────────────────────── */}
      <div className="relative rounded-2xl overflow-hidden bg-gradient-to-r from-indigo-400 to-indigo-400 h-48 md:h-56">
        <div className="absolute inset-0 bg-black/10"></div>
        <div className="absolute inset-0 flex items-center justify-between px-6 md:px-10 text-white">
          <div className="flex items-center gap-6">
            <div className="flex h-24 w-24 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm ring-4 ring-white/50 text-4xl font-bold uppercase text-white shadow-xl">
              {user.username.charAt(0)}
            </div>
            <div>
              <h1 className="text-3xl font-bold">{user.username}</h1>
              <div className="flex items-center gap-3 mt-1">
                <span className="inline-flex rounded-full bg-white/20 backdrop-blur-sm px-3 py-1 text-xs font-semibold text-white">
                  {user.role.toUpperCase()}
                </span>
                <span
                  className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                    user.is_active
                      ? "bg-green-500/30 text-green-200"
                      : "bg-red-500/30 text-red-200"
                  }`}
                >
                  {user.is_active ? t("common:active", "Active") : t("common:inactive", "Inactive")}
                </span>
              </div>
            </div>
          </div>
          <div className="hidden md:block text-right">
            <p className="text-sm text-white/70">{t("common:memberSince", "Member since")}</p>
            <p className="text-lg font-semibold">
              {user.created_at
                ? new Date(user.created_at).toLocaleDateString("en-US", {
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                  })
                : "N/A"}
            </p>
          </div>
        </div>
      </div>

      {/* ─── Profile Card ────────────────────────────────── */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-6 border-b border-gray-100 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-800">{t("common:accountInformation", "Account Information")}</h2>
          <button
            onClick={() => setEditing(true)}
            className="flex items-center gap-1 text-sm text-indigo-600 hover:text-indigo-800 font-medium"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
            {t("common:editProfile", "Edit Profile")}
          </button>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wider">{t("common:userId", "User ID")}</p>
            <p className="text-sm font-medium text-gray-800">{user.user_id}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wider">{t("common:username", "Username")}</p>
            <p className="text-sm font-medium text-gray-800">{user.username}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wider">{t("common:emailAddress", "Email Address")}</p>
            <p className="text-sm font-medium text-gray-800">{user.email}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wider">{t("common:role", "Role")}</p>
            <p className="text-sm font-medium text-gray-800 capitalize">{user.role}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wider">{t("common:status", "Status")}</p>
            <p className="text-sm font-medium text-gray-800">
              {user.is_active ? "Active" : "Inactive"}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wider">{t("common:lastUpdated", "Last Updated")}</p>
            <p className="text-sm font-medium text-gray-800">
              {user.updated_at
                ? new Date(user.updated_at).toLocaleString()
                : t("common:never", "Never")}
            </p>
          </div>
        </div>
      </div>

      {/* ─── Quick Actions ────────────────────────────────── */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-400 mb-4">
          {t("common:quickActions", "Quick Actions")}
        </h3>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => showAlert("info", "Password change coming soon.")}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600 hover:bg-gray-50 transition"
          >
            🔑 {t("common:changePassword", "Change Password")}
          </button>
          {isAdmin && (
            <button
              onClick={() => showAlert("info", "Admin settings coming soon.")}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm text-white hover:bg-indigo-700 transition"
            >
              ⚙️ {t("common:adminSettings", "Admin Settings")}
            </button>
          )}
        </div>
      </div>

      {/* ─── Edit Modal ────────────────────────────────── */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-8 shadow-2xl">
            <div className="mb-6 flex items-center justify-between border-b border-gray-100 pb-4">
              <h3 className="text-xl font-bold text-gray-800">{t("common:editProfile", "Edit Profile")}</h3>
              <button
                onClick={() => setEditing(false)}
                className="rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    {t("common:username", "Username")}
                  </label>
                  <input
                    type="text"
                    value={formData.username || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, username: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-gray-300 px-4 py-2.5 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    {t("common:email", "Email")}
                  </label>
                  <input
                    type="email"
                    value={formData.email || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-gray-300 px-4 py-2.5 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                {isAdmin && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">
                        {t("common:role", "Role")}
                      </label>
                      <select
                        value={formData.role || "staff"}
                        onChange={(e) =>
                          setFormData({ ...formData, role: e.target.value })
                        }
                        className="mt-1 w-full rounded-lg border border-gray-300 px-4 py-2.5 focus:border-indigo-500 focus:outline-none"
                      >
                        <option value="admin">Admin</option>
                        <option value="staff">Staff</option>
                        <option value="user">User</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">
                        {t("common:status", "Status")}
                      </label>
                      <select
                        value={formData.is_active ? "active" : "inactive"}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            is_active: e.target.value === "active",
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-gray-300 px-4 py-2.5 focus:border-indigo-500 focus:outline-none"
                      >
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                      </select>
                    </div>
                  </>
                )}
              </div>
              <div className="mt-8 flex justify-end gap-3 border-t border-gray-100 pt-6">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-medium text-white shadow-md hover:bg-indigo-700 disabled:opacity-70"
                >
                  {submitting ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;