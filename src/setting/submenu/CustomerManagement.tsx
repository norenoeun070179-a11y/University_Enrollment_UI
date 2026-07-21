import React, { useState, useEffect } from "react";
import {
  Users,
  User,
  Mail,
  Phone,

  Search,
  ChevronDown,
  ChevronRight,
  Eye,
  Loader2,
  X,
  GraduationCap,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { showAlert } from "../../utils/alert";
import request from "../../utils/request";

// ─── Types ──────────────────────────────────────────────
interface Customer {
  customer_id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  address?: string | null;
  is_active?: boolean;
  createdAt?: string;
  fullname: string;
  gmail: string;
  photo?: string | null;
}

interface Student {
  student_id: number;
  student_code: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  customer_id?: number | null;
  enrollment_date?: string;
}

// ─── Main Component ──────────────────────────────────────
const CustomerManagement: React.FC = () => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  // const [currentUser, setCurrentUser] = useState<any>(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [expandedCustomerId, setExpandedCustomerId] = useState<number | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);

  // ─── Helper: Map raw API customer to UI Customer ──────
  const mapApiCustomer = (raw: any): Customer => {
    return {
      customer_id: raw.customer_id,
      first_name: raw.first_name || "",
      last_name: raw.last_name || "",
      email: raw.email || "",
      phone: raw.phone ?? null,
      address: raw.address ?? null,
      is_active: raw.is_active ?? true,
      createdAt: raw.createdAt || raw.created_at || new Date().toISOString(),
      fullname: `${raw.first_name || ""} ${raw.last_name || ""}`.trim() || "Unknown",
      gmail: raw.email || "No email",
      photo: raw.profile_picture || raw.photo || null,
    };
  };

  // ─── Check role & fetch data ──────────────────────────
  useEffect(() => {
    const fetchUserAndData = async () => {
      try {
        const userRes = await request<{ user?: { role?: string; customer_id?: number }; role?: string; customer_id?: number }>("/user", "GET");
        const user = (userRes as any).user || userRes;
        // setCurrentUser(user);
        const isAdminUser = user?.role === "admin";
        setIsAdmin(isAdminUser);

        if (isAdminUser) {
          const [customerRes, studentRes] = await Promise.all([
            request<{ data: any[] }>("/customer", "GET"),
            request<{ data: Student[] }>("/student", "GET"),
          ]);

          const rawCustomers = Array.isArray(customerRes.data) ? customerRes.data : [];
          const mappedCustomers = rawCustomers.map(mapApiCustomer);
          setCustomers(mappedCustomers);
          setStudents(Array.isArray(studentRes.data) ? studentRes.data : []);
        } else {
          const customerId = user?.customer_id;
          if (!customerId) {
            showAlert("error", "Customer ID not found.");
            setLoading(false);
            return;
          }

          const customerRes = await request<any>(`/customer/use/${customerId}`, "GET");
          const rawCustomer = (customerRes as any).data || customerRes;

          if (rawCustomer && rawCustomer.customer_id) {
            const mappedCustomer = mapApiCustomer(rawCustomer);
            setCustomers([mappedCustomer]);
          } else {
            showAlert("error", "Could not load your profile.");
          }

          const studentRes = await request<{ data: Student[] }>("/student", "GET");
          setStudents(Array.isArray(studentRes.data) ? studentRes.data : []);
        }
      } catch (error: any) {
        console.error("Error fetching customer data:", error);
        showAlert("error", error?.message || "Could not load customer data.");
      } finally {
        setLoading(false);
      }
    };
    fetchUserAndData();
  }, []);

  // ─── Filtering ──────────────────────────────────────────
  const filteredCustomers = customers.filter((c) => {
    if (!c) return false;
    const search = searchTerm.toLowerCase();
    const fullname = c.fullname?.toLowerCase() || "";
    const gmail = c.gmail?.toLowerCase() || "";
    const phone = c.phone?.toLowerCase() || "";
    return (
      fullname.includes(search) ||
      gmail.includes(search) ||
      phone.includes(search)
    );
  });

  // ─── Get students for a customer ──────────────────────
  const getStudentsForCustomer = (customerId: number) => {
    if (!students || !Array.isArray(students)) return [];
    return students.filter((s) => s.customer_id === customerId);
  };

  const toggleExpand = (customerId: number) => {
    setExpandedCustomerId((prev) => (prev === customerId ? null : customerId));
  };

  const openDetail = (customer: Customer) => {
    setSelectedCustomer(customer);
    setShowDetailModal(true);
  };

  const totalCustomers = customers.length;
  const totalStudents = students.length;
  const avgStudents = totalCustomers ? (totalStudents / totalCustomers).toFixed(1) : "0";

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  // ─── Render ──────────────────────────────────────────────
  return (
    <div className="space-y-6 p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-indigo-50 rounded-xl">
            <Users className="h-6 w-6 text-indigo-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              {isAdmin ? "Customer Management" : "My Profile"}
            </h1>
            <p className="text-sm text-gray-500">
              {isAdmin
                ? "View all customers and their students."
                : "View your profile and your students."}
            </p>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Customers"
          value={totalCustomers}
          icon={Users}
          color="bg-blue-50 text-blue-700"
        />
        <StatCard
          label="Total Students"
          value={totalStudents}
          icon={GraduationCap}
          color="bg-emerald-50 text-emerald-700"
        />
        <StatCard
          label="Avg Students/Customer"
          value={avgStudents}
          icon={User}
          color="bg-indigo-50 text-indigo-700"
        />
      </div>

      {/* Search (admin only) */}
      {isAdmin && (
        <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-white p-4 shadow-sm border border-gray-200">
          <div className="flex-1 min-w-[180px] relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by name, email, or phone..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-lg border border-gray-200 pl-10 pr-4 py-2 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>
          <span className="text-sm text-gray-500 ml-auto">
            Showing <span className="font-medium">{filteredCustomers.length}</span> customers
          </span>
        </div>
      )}

      {/* Customer Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredCustomers.length === 0 ? (
          <div className="col-span-full flex flex-col items-center justify-center py-16 bg-white rounded-2xl border border-gray-100">
            <Users className="h-14 w-14 text-gray-300 mb-4" />
            <p className="text-gray-500 text-lg">No customers found</p>
          </div>
        ) : (
          filteredCustomers.map((customer) => {
            const customerStudents = getStudentsForCustomer(customer.customer_id);
            const isExpanded = expandedCustomerId === customer.customer_id;
            return (
              <motion.div
                key={customer.customer_id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                whileHover={{ y: -2 }}
                className="bg-white rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-all overflow-hidden"
              >
                {/* Card Header */}
                <div
                  className="p-5 cursor-pointer"
                  onClick={() => toggleExpand(customer.customer_id)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-12 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-lg overflow-hidden flex-shrink-0">
                        {customer.photo ? (
                          <img
                            src={customer.photo}
                            alt={customer.fullname}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          customer.fullname?.charAt(0)?.toUpperCase() || "?"
                        )}
                      </div>
                      <div>
                        <h3 className="font-bold text-gray-800">{customer.fullname}</h3>
                        <div className="flex flex-col text-sm text-gray-500">
                          <span className="flex items-center gap-1">
                            <Mail className="h-3.5 w-3.5" />
                            {customer.gmail}
                          </span>
                          {customer.phone && (
                            <span className="flex items-center gap-1">
                              <Phone className="h-3.5 w-3.5" />
                              {customer.phone}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-xs bg-gray-100 px-2 py-0.5 rounded-full text-gray-600">
                        <GraduationCap className="h-3 w-3" />
                        {customerStudents.length} students
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          openDetail(customer);
                        }}
                        className="p-1 text-gray-400 hover:text-indigo-600 rounded-lg hover:bg-gray-100 transition-colors"
                        title="View Details"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      {!isExpanded ? (
                        <ChevronRight className="h-4 w-4 text-gray-400" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-gray-400" />
                      )}
                    </div>
                  </div>
                </div>

                {/* Expanded Students List */}
                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <div className="px-5 pb-5 pt-0 border-t border-gray-100">
                        <p className="text-xs font-medium text-gray-400 uppercase tracking-wider mt-3 mb-2">
                          Students ({customerStudents.length})
                        </p>
                        {customerStudents.length === 0 ? (
                          <p className="text-sm text-gray-400">No students for this customer.</p>
                        ) : (
                          <div className="space-y-2">
                            {customerStudents.map((student) => (
                              <div
                                key={student.student_id}
                                className="flex items-center justify-between bg-gray-50 rounded-lg px-3 py-2 text-sm"
                              >
                                <div>
                                  <p className="font-medium text-gray-800">
                                    {student.first_name} {student.last_name}
                                  </p>
                                  <p className="text-xs text-gray-500">{student.student_code}</p>
                                </div>
                                <div className="text-xs text-gray-500">{student.email}</div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })
        )}
      </div>

      {/* ─── Detail Modal (with Image) ─────────────────────── */}
      {showDetailModal && selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="w-full max-w-lg rounded-2xl bg-white p-8 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-gray-100 pb-4 mb-4">
              <h2 className="text-2xl font-bold text-gray-800">Customer Details</h2>
              <button
                onClick={() => setShowDetailModal(false)}
                className="rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="flex justify-center mb-4">
              {selectedCustomer.photo ? (
                <img
                  src={selectedCustomer.photo}
                  alt={selectedCustomer.fullname}
                  className="h-24 w-24 rounded-full object-cover border-4 border-indigo-200"
                />
              ) : (
                <div className="h-24 w-24 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 text-3xl font-bold">
                  {selectedCustomer.fullname?.charAt(0)?.toUpperCase() || "?"}
                </div>
              )}
            </div>

            <div className="space-y-3 text-sm">
              <div className="flex justify-between py-2 border-b border-gray-50">
                <span className="text-gray-500">Full Name</span>
                <span className="font-medium text-gray-800">{selectedCustomer.fullname}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-gray-50">
                <span className="text-gray-500">Email</span>
                <span className="font-medium text-gray-800">{selectedCustomer.gmail}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-gray-50">
                <span className="text-gray-500">Phone</span>
                <span className="font-medium text-gray-800">{selectedCustomer.phone || "N/A"}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-gray-50">
                <span className="text-gray-500">Customer ID</span>
                <span className="font-mono text-gray-800">#{selectedCustomer.customer_id}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-gray-50">
                <span className="text-gray-500">Students</span>
                <span className="font-medium text-gray-800">
                  {getStudentsForCustomer(selectedCustomer.customer_id).length}
                </span>
              </div>
              {selectedCustomer.createdAt && (
                <div className="flex justify-between py-2">
                  <span className="text-gray-500">Joined</span>
                  <span className="font-medium text-gray-800">
                    {new Date(selectedCustomer.createdAt).toLocaleDateString()}
                  </span>
                </div>
              )}
            </div>
            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setShowDetailModal(false)}
                className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 transition"
              >
                Close
              </button>
            </div>
          </motion.div>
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

export default CustomerManagement;