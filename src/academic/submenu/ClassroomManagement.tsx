import React, { useState, useEffect } from "react";
import {
  Building,
  Plus,
  Edit,
  Trash2,
  Search,
  Filter,
  Loader2,
  X,
  Users,
  LayoutGrid,
  Eye,
} from "lucide-react";
import { showAlert, showConfirm } from "../../utils/alert";
import request from "../../utils/request";
import { useTranslation } from "react-i18next";

// ─── Types ──────────────────────────────────────────────
interface Classroom {
  room_id: number;
  building_name: string;
  room_number: string;
  capacity: number | null;
  room_type: string | null;
}

// ─── Main Component ──────────────────────────────────────
const ClassroomManagement: React.FC = () => {
  const { t } = useTranslation();
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  // Filter state
  const [searchTerm, setSearchTerm] = useState("");
  const [filterBuilding, setFilterBuilding] = useState<string>("all");
  const [filterType, setFilterType] = useState<string>("all");

  // Modal state for create/edit
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingRoom, setEditingRoom] = useState<Classroom | null>(null);
  const [formData, setFormData] = useState<Omit<Classroom, "room_id">>({
    building_name: "",
    room_number: "",
    capacity: null,
    room_type: "Normal Room",
  });
  const [submitting, setSubmitting] = useState(false);

  // Detail modal
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState<Classroom | null>(null);

  // ─── Derived values for filters ──────────────────────
  const buildings = Array.from(new Set(classrooms.map((r) => r.building_name)));
  const roomTypes = Array.from(
    new Set(classrooms.map((r) => r.room_type).filter((t): t is string => !!t))
  );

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
      const res = await request<{ data: Classroom[] }>("/room", "GET");
      setClassrooms(res.data || []);
    } catch (error) {
      console.error("Fetch error:", error);
      showAlert("error", "Could not load classroom data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // ─── Filtering ──────────────────────────────────────────
  const filteredRooms = classrooms.filter((r) => {
    const matchSearch =
      r.room_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.building_name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchBuilding = filterBuilding === "all" || r.building_name === filterBuilding;
    const matchType = filterType === "all" || (r.room_type || "") === filterType;
    return matchSearch && matchBuilding && matchType;
  });

  // ─── Stats ──────────────────────────────────────────────
  const totalRooms = classrooms.length;
  const totalBuildings = buildings.length;
  const totalCapacity = classrooms.reduce((sum, r) => sum + (r.capacity || 0), 0);

  // ─── CRUD handlers ──────────────────────────────────────
  const openCreateModal = () => {
    if (!isAdmin) {
      showAlert("warning", "Only admins can create classrooms.");
      return;
    }
    setEditingRoom(null);
    setFormData({
      building_name: "",
      room_number: "",
      capacity: null,
      room_type: "Normal Room",
    });
    setShowFormModal(true);
  };

  const openEditModal = (room: Classroom) => {
    if (!isAdmin) {
      showAlert("warning", "Only admins can edit classrooms.");
      return;
    }
    setEditingRoom(room);
    setFormData({
      building_name: room.building_name,
      room_number: room.room_number,
      capacity: room.capacity,
      room_type: room.room_type || "Normal Room",
    });
    setShowFormModal(true);
  };

  const handleDelete = async (room: Classroom) => {
    if (!isAdmin) {
      showAlert("warning", "Only admins can delete classrooms.");
      return;
    }
    const confirm = await showConfirm(
      "Delete Classroom",
      `Are you sure you want to delete Room ${room.room_number} in ${room.building_name}?`,
      "Yes, delete"
    );
    if (!confirm.isConfirmed) return;
    try {
      await request(`/room/${room.room_id}`, "DELETE");
      showAlert("success", "Classroom deleted.");
      fetchData();
    } catch (error: any) {
      showAlert("error", error.message || "Could not delete classroom.");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = { ...formData };
      const url = editingRoom ? `/room/${editingRoom.room_id}` : "/room";
      const method = editingRoom ? "PUT" : "POST";
      await request(url, method, payload);
      showAlert("success", editingRoom ? "Classroom updated." : "Classroom created.");
      setShowFormModal(false);
      fetchData();
    } catch (error: any) {
      showAlert("error", error.message || "Operation failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const openDetail = (room: Classroom) => {
    setSelectedRoom(room);
    setShowDetailModal(true);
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
    <div className="space-y-8 p-6 md:p-8 max-w mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-indigo-50 rounded-2xl">
            <Building className="h-7 w-7 text-indigo-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-800">{t("classroom:title")}</h1>
            <p className="text-sm text-gray-500">
              {isAdmin ? "Full access to manage all classrooms." : "View only mode."}
            </p>
          </div>
        </div>
        {isAdmin && (
          <button
            onClick={openCreateModal}
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 transition-all hover:shadow-md"
          >
            <Plus className="h-4 w-4" />
            Add Classroom
          </button>
        )}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <StatCard
          label="Total Rooms"
          value={totalRooms}
          icon={LayoutGrid}
          color="bg-blue-50 text-blue-700"
        />
        <StatCard
          label="Buildings"
          value={totalBuildings}
          icon={Building}
          color="bg-indigo-50 text-indigo-700"
        />
        <StatCard
          label="Total Capacity"
          value={totalCapacity}
          icon={Users}
          color="bg-green-50 text-green-700"
        />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-white p-5 shadow-sm border border-gray-100">
        <div className="flex-1 min-w-[200px] relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder={t("classroom:search")}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-lg border border-gray-200 pl-10 pr-4 py-2.5 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-gray-400" />
          <select
            value={filterBuilding}
            onChange={(e) => setFilterBuilding(e.target.value)}
            className="rounded-lg border border-gray-200 px-3 py-2.5 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          >
            <option value="all">{t("classroom:allBuildings")}</option>
             {buildings.map((b) => (
              <option key={b} value={b}>
               · {b}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="rounded-lg border border-gray-200 px-3 py-2.5 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          >
            <option value="all">{t("classroom:allTypes")}</option>
            {roomTypes.map((t) => (
              <option key={t} value={t}>
              ·  {t}
              </option>
            ))}
          </select>
        </div>

        <span className="text-sm text-gray-500 ml-auto">
          Showing <span className="font-medium">{filteredRooms.length}</span> rooms
        </span>
      </div>

      {/* Classroom Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredRooms.length === 0 ? (
          <div className="col-span-full flex flex-col items-center justify-center py-16 bg-white rounded-2xl border border-gray-100">
            <Building className="h-14 w-14 text-gray-300 mb-4" />
            <p className="text-gray-500 text-lg">{t("classroom:noClassrooms")}</p>
            <p className="text-sm text-gray-400 mt-1">{t("classroom:noClassroomsMessage")}</p>
          </div>
        ) : (
          filteredRooms.map((room) => (
            <ClassroomCard
              key={room.room_id}
              room={room}
              onEdit={() => openEditModal(room)}
              onDelete={() => handleDelete(room)}
              onView={() => openDetail(room)}
              isAdmin={isAdmin}
            />
          ))
        )}
      </div>

      {/* ─── Detail Modal ──────────────────────────────────── */}
      {showDetailModal && selectedRoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-8 shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 pb-4 mb-4">
              <h2 className="text-2xl font-bold text-gray-800">
                {selectedRoom.building_name} – Room {selectedRoom.room_number}
              </h2>
              <button
                onClick={() => setShowDetailModal(false)}
                className="rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between py-2 border-b border-gray-50">
                <span className="text-gray-500">{t("classroom:building")}</span>
                <span className="font-medium text-gray-800">{selectedRoom.building_name}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-gray-50">
                <span className="text-gray-500">{t("classroom:roomNumber")}</span>
                <span className="font-medium text-gray-800">{selectedRoom.room_number}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-gray-50">
                <span className="text-gray-500">{t("classroom:capacity")}</span>
                <span className="font-medium text-gray-800">{selectedRoom.capacity || "N/A"}</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-gray-500">{t("classroom:roomType")}</span>
                <span className="font-medium text-gray-800">{selectedRoom.room_type || "N/A"}</span>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3 border-t border-gray-100 pt-6">
              {isAdmin && (
                <>
                  <button
                    onClick={() => {
                      setShowDetailModal(false);
                      openEditModal(selectedRoom);
                    }}
                    className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 transition"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => {
                      setShowDetailModal(false);
                      handleDelete(selectedRoom);
                    }}
                    className="rounded-lg bg-red-50 px-5 py-2.5 text-sm font-medium text-red-600 hover:bg-red-100 transition"
                  >
                    Delete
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
                {editingRoom ? <Edit className="h-5 w-5 text-indigo-600" /> : <Plus className="h-5 w-5 text-indigo-600" />}
                {editingRoom ? "Edit Classroom" : "Add Classroom"}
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
                  <label className="block text-sm font-medium text-gray-700">{t("classroom:building")} *</label>
                  <input
                    type="text"
                    required
                    value={formData.building_name}
                    onChange={(e) => setFormData({ ...formData, building_name: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                    placeholder="e.g., Science Building"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">{t("classroom:roomNumber")} *</label>
                  <input
                    type="text"
                    required
                    value={formData.room_number}
                    onChange={(e) => setFormData({ ...formData, room_number: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                    placeholder="e.g., 101"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">{t("classroom:capacity")}</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.capacity || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, capacity: e.target.value ? Number(e.target.value) : null })
                    }
                    className="mt-1 w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                    placeholder="e.g., 30"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">{t("classroom:roomType")} *</label>
                  <select
                    required
                    value={formData.room_type || ""}
                    onChange={(e) => setFormData({ ...formData, room_type: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  >
                    <option value="Normal Room">· {t("classroom:normalRoom")}</option>
                    <option value="Lab">· {t("classroom:lab")}</option>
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
                  {submitting ? "Saving..." : editingRoom ? "Update" : "Create"}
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

// ─── Classroom Card ──────────────────────────────────────────
const ClassroomCard: React.FC<{
  room: Classroom;
  onEdit: () => void;
  onDelete: () => void;
  onView: () => void;
  isAdmin: boolean;
}> = ({ room, onEdit, onDelete, onView, isAdmin }) => {
  return (
    <div
      className="group bg-white rounded-2xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-all hover:-translate-y-1 relative cursor-pointer"
      onClick={onView}
    >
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
          <Building className="h-5 w-5 text-indigo-600" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-lg font-bold text-gray-800 truncate pr-12">
            {room.building_name}
          </h3>
          <p className="text-sm text-gray-500 font-mono">{room.room_number}</p>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
        {room.capacity && (
          <div className="flex items-center gap-1">
            <Users className="h-4 w-4 text-gray-400" />
            <span className="text-gray-500">Capacity:</span>
            <span className="font-medium text-gray-800">{room.capacity}</span>
          </div>
        )}
        {room.room_type && (
          <div className="flex items-center gap-1">
?            <span className="text-gray-500">Type:</span>
            <span className="font-medium text-gray-800">{room.room_type}</span>
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3">
        <span className="text-xs text-gray-400">Click for details</span>
        <Eye className="h-4 w-4 text-gray-400 group-hover:text-indigo-600 transition-colors" />
      </div>
    </div>
  );
};

export default ClassroomManagement;
