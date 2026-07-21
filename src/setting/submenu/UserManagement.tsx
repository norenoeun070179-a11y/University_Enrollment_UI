import React, { useState, useEffect } from "react";
import {
  Users,
  UserPlus,
  Edit,
  Trash2,
  Search,
  CheckCircle,
  XCircle,
  Loader2,
  User,
  Shield,
  Eye,
  EyeOff,
  RefreshCw,
  X,
} from "lucide-react";
import { showAlert, showConfirm } from "../../utils/alert";
import request from "../../utils/request";

// ─── Types ──────────────────────────────────────────────
interface UserType {
  user_id: number;
  username: string;
  email: string;
  role: "admin" | "staff" | "user";
  is_active: boolean;
}

interface UserFormData {
  username: string;
  email: string;
  password?: string;
  role: string;
  is_active: boolean;
}

// ─── Main Component ──────────────────────────────────────
const UserManagement: React.FC = () => {
  const [users, setUsers] = useState<UserType[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<UserType | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  // Search & filter
  const [searchTerm, setSearchTerm] = useState("");
  const [filterRole, setFilterRole] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserType | null>(null);
  const [formData, setFormData] = useState<UserFormData>({
    username: "",
    email: "",
    password: "",
    role: "staff",
    is_active: true,
  });
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // ─── Check role & fetch data ──────────────────────────
  useEffect(() => {
    const fetchUserAndData = async () => {
      try {
        const userRes = await request<{ user?: UserType }>("/user", "GET");
        let user: UserType | null = null;
        if (userRes && typeof userRes === "object" && "user" in userRes && userRes.user) {
          user = userRes.user;
        } else if (userRes && typeof userRes === "object") {
          user = userRes as unknown as UserType;
        }

        setCurrentUser(user);
        setIsAdmin(user?.role === "admin");

        if (user?.role === "admin") {
          const usersRes = await request<{ data: UserType[] }>("/users", "GET");
          setUsers(usersRes.data || []);
        }
      } catch {
        showAlert("error", "Could not load user data.");
      } finally {
        setLoading(false);
      }
    };
    fetchUserAndData();
  }, []);

  // ─── Admin: Fetch all users ───────────────────────────
  const fetchUsers = async () => {
    try {
      const res = await request<{ data: UserType[] }>("/users", "GET");
      setUsers(res.data || []);
    } catch {
      showAlert("error", "Could not refresh users.");
    }
  };

  // ─── Filtering (admin only) ────────────────────────────
  const filteredUsers = users.filter((u) => {
    const matchSearch =
      u.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchRole = filterRole === "all" || u.role === filterRole;
    const matchStatus = filterStatus === "all" || String(u.is_active) === filterStatus;
    return matchSearch && matchRole && matchStatus;
  });

  // ─── CRUD handlers ──────────────────────────────────────
  const openCreateModal = () => {
    setFormData({ username: "", email: "", password: "", role: "staff", is_active: true });
    setShowCreateModal(true);
  };

  const openEditModal = (user: UserType) => {
    setEditingUser(user);
    setFormData({
      username: user.username,
      email: user.email,
      password: "",
      role: user.role,
      is_active: user.is_active,
    });
    setShowEditModal(true);
  };

  const handleDelete = async (user: UserType) => {
    const confirm = await showConfirm(
      "Delete User",
      `Delete "${user.username}"? This action cannot be undone.`,
      "Yes, delete"
    );
    if (!confirm.isConfirmed) return;
    try {
      await request(`/user/${user.user_id}`, "DELETE");
      showAlert("success", "User deleted.");
      fetchUsers();
    } catch {
      showAlert("error", "Delete failed.");
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await request("/user", "POST", formData);
      showAlert("success", "User created.");
      setShowCreateModal(false);
      fetchUsers();
    } catch (error: any) {
      showAlert("error", error.message || "Creation failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setSubmitting(true);
    try {
      const payload = { ...formData };
      if (!payload.password) delete payload.password;
      await request(`/user/${editingUser.user_id}`, "PUT", payload);
      showAlert("success", "User updated.");
      setShowEditModal(false);
      fetchUsers();
    } catch (error: any) {
      showAlert("error", error.message || "Update failed.");
    } finally {
      setSubmitting(false);
    }
  };

  // ─── Render ──────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  // ─── Staff / User: Show only profile ──────────────────
  if (!isAdmin && currentUser) {
    return <ProfileCard user={currentUser} isOwnProfile />;
  }

  // ─── Admin: Full management view ──────────────────────
  return (
    <div className="space-y-6 p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-indigo-50 rounded-xl">
            <Users className="h-6 w-6 text-indigo-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-800">User Management</h1>
            <p className="text-sm text-gray-500">
              Manage all system users. Total: {users.length} users
            </p>
          </div>
        </div>
        <button
          onClick={openCreateModal}
          className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 transition-all hover:shadow-md"
        >
          <UserPlus className="h-4 w-4" />
          Add User
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <StatCard
          label="Total Users"
          value={users.length}
          icon={Users}
          color="bg-blue-50 text-blue-700"
        />
        <StatCard
          label="Active"
          value={users.filter((u) => u.is_active).length}
          icon={CheckCircle}
          color="bg-emerald-50 text-emerald-700"
        />
        <StatCard
          label="Inactive"
          value={users.filter((u) => !u.is_active).length}
          icon={XCircle}
          color="bg-amber-50 text-amber-700"
        />
        <StatCard
          label="Admins"
          value={users.filter((u) => u.role === "admin").length}
          icon={Shield}
          color="bg-indigo-50 text-indigo-700"
        />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-white p-4 shadow-sm border border-gray-200">
        <div className="flex-1 min-w-[180px] relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search by username or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-lg border border-gray-200 pl-10 pr-4 py-2 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </div>

        <select
          value={filterRole}
          onChange={(e) => setFilterRole(e.target.value)}
          className="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
        >
          <option value="all">All Roles</option>
          <option value="admin">Admin</option>
          <option value="staff">Staff</option>
          <option value="user">User</option>
        </select>

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
        >
          <option value="all">All Status</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>

        <button
          onClick={fetchUsers}
          className="rounded-lg border border-gray-200 p-2 text-gray-400 hover:bg-gray-50 transition-colors"
          title="Refresh"
        >
          <RefreshCw className="h-4 w-4" />
        </button>

        <span className="text-sm text-gray-500 ml-auto">
          Showing <span className="font-medium">{filteredUsers.length}</span> users
        </span>
      </div>

      {/* User Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredUsers.length === 0 ? (
          <div className="col-span-full flex flex-col items-center justify-center py-16 bg-white rounded-2xl border border-gray-100">
            <Users className="h-14 w-14 text-gray-300 mb-4" />
            <p className="text-gray-500 text-lg">No users found</p>
          </div>
        ) : (
          filteredUsers.map((user) => (
            <UserCard
              key={user.user_id}
              user={user}
              onEdit={() => openEditModal(user)}
              onDelete={() => handleDelete(user)}
            />
          ))
        )}
      </div>

      {/* ─── Create Modal ────────────────────────────────── */}
      {showCreateModal && (
        <UserModal
          title="Create User"
          formData={formData}
          setFormData={setFormData}
          showPassword={showPassword}
          setShowPassword={setShowPassword}
          submitting={submitting}
          onSubmit={handleCreateSubmit}
          onClose={() => setShowCreateModal(false)}
        />
      )}

      {/* ─── Edit Modal ──────────────────────────────────── */}
      {showEditModal && editingUser && (
        <UserModal
          title="Edit User"
          formData={formData}
          setFormData={setFormData}
          showPassword={showPassword}
          setShowPassword={setShowPassword}
          submitting={submitting}
          onSubmit={handleEditSubmit}
          onClose={() => setShowEditModal(false)}
          isEdit
        />
      )}
    </div>
  );
};

// ─── Profile Card (for staff/user) ─────────────────────────
const ProfileCard: React.FC<{ user: UserType; isOwnProfile?: boolean }> = ({
  user,
  isOwnProfile,
}) => {
  return (
    <div className="max-w-2xl mx-auto p-4 md:p-6">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center gap-4 mb-6">
          <div className="p-3 bg-indigo-50 rounded-full">
            <User className="h-8 w-8 text-indigo-600" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-800">
              {isOwnProfile ? "My Profile" : "User Profile"}
            </h2>
            <p className="text-sm text-gray-500">View your account information</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-6 text-sm">
          <div>
            <p className="text-gray-500">Username</p>
            <p className="font-medium text-gray-800">{user.username}</p>
          </div>
          <div>
            <p className="text-gray-500">Email</p>
            <p className="font-medium text-gray-800">{user.email}</p>
          </div>
          <div>
            <p className="text-gray-500">Role</p>
            <span
              className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                user.role === "admin"
                  ? "bg-indigo-50 text-indigo-700"
                  : user.role === "staff"
                  ? "bg-blue-50 text-blue-700"
                  : "bg-gray-100 text-gray-600"
              }`}
            >
              {user.role}
            </span>
          </div>
          <div>
            <p className="text-gray-500">Status</p>
            <span
              className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                user.is_active
                  ? "bg-green-50 text-green-700"
                  : "bg-red-50 text-red-700"
              }`}
            >
              {user.is_active ? "Active" : "Inactive"}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── User Card ─────────────────────────────────────────────
const UserCard: React.FC<{
  user: UserType;
  onEdit: () => void;
  onDelete: () => void;
}> = ({ user, onEdit, onDelete }) => {
  return (
    <div className="group bg-white rounded-2xl shadow-sm border border-gray-200 p-5 hover:shadow-md transition-all hover:-translate-y-1 relative">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-lg">
            {user.username.charAt(0).toUpperCase()}
          </div>
          <div>
            <h3 className="font-semibold text-gray-800">{user.username}</h3>
            <p className="text-sm text-gray-500">{user.email}</p>
          </div>
        </div>
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={onEdit}
            className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-gray-100 rounded-lg transition-colors"
            title="Edit"
          >
            <Edit className="h-4 w-4" />
          </button>
          <button
            onClick={onDelete}
            className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-gray-100 rounded-lg transition-colors"
            title="Delete"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-3 text-sm">
        <span
          className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${
            user.role === "admin"
              ? "bg-indigo-50 text-indigo-700"
              : user.role === "staff"
              ? "bg-blue-50 text-blue-700"
              : "bg-gray-100 text-gray-600"
          }`}
        >
          {user.role}
        </span>
        <span
          className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${
            user.is_active
              ? "bg-green-50 text-green-700"
              : "bg-red-50 text-red-700"
          }`}
        >
          {user.is_active ? "Active" : "Inactive"}
        </span>
        <span className="text-gray-400 text-xs">ID: {user.user_id}</span>
      </div>
    </div>
  );
};

// ─── Stat Card ─────────────────────────────────────────────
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

// ─── User Modal ─────────────────────────────────────────────
const UserModal: React.FC<{
  title: string;
  formData: UserFormData;
  setFormData: React.Dispatch<React.SetStateAction<UserFormData>>;
  showPassword: boolean;
  setShowPassword: React.Dispatch<React.SetStateAction<boolean>>;
  submitting: boolean;
  onSubmit: (e: React.FormEvent) => Promise<void>;
  onClose: () => void;
  isEdit?: boolean;
}> = ({
  title,
  formData,
  setFormData,
  showPassword,
  setShowPassword,
  submitting,
  onSubmit,
  onClose,
  isEdit,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl bg-white p-8 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="mb-6 flex items-center justify-between border-b border-gray-100 pb-4">
          <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
            {title}
          </h3>
          <button
            onClick={onClose}
            className="rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={onSubmit}>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Username *</label>
              <input
                type="text"
                required
                value={formData.username}
                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                className="mt-1 w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Email *</label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="mt-1 w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Password {isEdit ? "(leave blank to keep current)" : "*"}
              </label>
              <div className="relative mt-1">
                <input
                  type={showPassword ? "text" : "password"}
                  value={formData.password || ""}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required={!isEdit}
                  className="w-full rounded-lg border border-gray-200 px-4 py-2.5 pr-10 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Role</label>
              <select
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                className="mt-1 w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              >
                <option value="staff">Staff</option>
                <option value="user">User</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="is_active"
                checked={formData.is_active}
                onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
              />
              <label htmlFor="is_active" className="text-sm font-medium text-gray-700">
                Active
              </label>
            </div>
          </div>

          <div className="mt-8 flex justify-end gap-3 border-t border-gray-100 pt-6">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 disabled:opacity-70 transition-colors flex items-center gap-2"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UserManagement;