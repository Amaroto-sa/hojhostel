"use client";

import { useState, useEffect } from "react";
import { UserCircle, Mail, Calendar, Shield, Trash2, Ban, CheckCircle, X } from "lucide-react";

export default function AdminUsersPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [viewUser, setViewUser] = useState<any | null>(null);

  useEffect(() => {
    fetchUsers();
  }, []);

  async function fetchUsers() {
    try {
      const res = await fetch("/api/users");
      const data = await res.json();
      setUsers(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Failed to fetch users", error);
    } finally {
      setLoading(false);
    }
  }

  async function toggleSuspend(userId: string, currentStatus: boolean) {
    if (
      !confirm(
        `Are you sure you want to ${currentStatus ? "unsuspend" : "suspend"} this user?`
      )
    )
      return;
    setActionLoading(userId);
    try {
      await fetch(`/api/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isSuspended: !currentStatus }),
      });
      fetchUsers();
    } catch (error) {
      console.error("Failed to toggle suspend", error);
    } finally {
      setActionLoading(null);
    }
  }

  async function deleteUser(userId: string) {
    if (!confirm("WARNING: This will permanently delete this user account. Proceed?")) return;
    setActionLoading(userId);
    try {
      await fetch(`/api/users/${userId}`, { method: "DELETE" });
      fetchUsers();
    } catch (error) {
      console.error("Failed to delete user", error);
    } finally {
      setActionLoading(null);
    }
  }

  const filteredUsers = filter === "all" ? users : users.filter((u: any) => u.role === filter);

  const roleColors: Record<string, string> = {
    CUSTOMER: "text-[#14352b] bg-[#f7f1ea] border border-[#ddd3c6]",
    ADMIN: "text-blue-800 bg-blue-50 border border-blue-300",
    SUPER_ADMIN: "text-amber-900 bg-[#c9a15a]/25 border border-[#c9a15a]",
  };

  return (
    <div>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#a8803c] mb-1">
            Accounts &amp; Permissions
          </span>
          <h1 className="font-display text-3xl text-[#14352b]">Registered Users</h1>
          <p className="text-[#4a5750] text-sm mt-1">
            View all user and resident accounts registered in the system.
          </p>
        </div>
        <div className="flex bg-[#f7f1ea] border border-[#ddd3c6] rounded-full p-1">
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={`px-5 py-2 rounded-full text-sm font-bold transition ${
              filter === "all"
                ? "bg-[#14352b] text-white"
                : "text-[#4a5750] hover:text-[#14352b]"
            }`}
          >
            All
          </button>
          <button
            type="button"
            onClick={() => setFilter("CUSTOMER")}
            className={`px-5 py-2 rounded-full text-sm font-bold transition ${
              filter === "CUSTOMER"
                ? "bg-[#14352b] text-white"
                : "text-[#4a5750] hover:text-[#14352b]"
            }`}
          >
            Customers
          </button>
          <button
            type="button"
            onClick={() => setFilter("ADMIN")}
            className={`px-5 py-2 rounded-full text-sm font-bold transition ${
              filter === "ADMIN"
                ? "bg-[#14352b] text-white"
                : "text-[#4a5750] hover:text-[#14352b]"
            }`}
          >
            Admins
          </button>
        </div>
      </div>

      <div className="glass overflow-hidden rounded-2xl">
        <table className="w-full text-left border-collapse">
          <thead className="bg-[#f7f1ea] text-[#14352b] border-b border-[#ddd3c6]">
            <tr>
              <th className="px-6 py-4 font-bold text-sm">Account</th>
              <th className="px-6 py-4 font-bold text-sm">Role</th>
              <th className="px-6 py-4 font-bold text-sm">Bookings Made</th>
              <th className="px-6 py-4 font-bold text-sm">Joined</th>
              <th className="px-6 py-4 font-bold text-sm text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="py-10 text-center text-[#4a5750]">
                  Loading user accounts...
                </td>
              </tr>
            ) : filteredUsers.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-10 text-center text-[#4a5750]">
                  No {filter !== "all" ? filter.toLowerCase() : ""} users found in the system.
                </td>
              </tr>
            ) : (
              filteredUsers.map((user: any) => (
                <tr
                  key={user.id}
                  className="border-b border-[#ddd3c6]/60 hover:bg-[#f7f1ea]/50 transition-colors"
                >
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-[#f7f1ea] border border-[#ddd3c6] flex items-center justify-center">
                        <UserCircle size={20} className="text-[#14352b]" />
                      </div>
                      <div>
                        <div className="font-semibold text-[#14352b] flex items-center gap-2">
                          {user.name || "Unnamed User"}
                          {user.emailVerified ? (
                            <span title="Email Verified">
                              <Shield size={12} className="text-emerald-700" />
                            </span>
                          ) : (
                            <span title="Pending Verification">
                              <Mail size={12} className="text-amber-700" />
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#4a5750]">{user.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`px-3 py-1 text-xs font-bold rounded-full ${
                        roleColors[user.role] || roleColors.CUSTOMER
                      }`}
                    >
                      {user.role}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-[#1b2420] font-semibold">
                    {user._count?.bookings || 0}
                  </td>
                  <td className="px-6 py-4 text-xs text-[#4a5750] flex items-center gap-1.5 whitespace-nowrap">
                    <Calendar size={12} />
                    {new Date(user.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        disabled={actionLoading === user.id || user.role === "SUPER_ADMIN"}
                        onClick={() => toggleSuspend(user.id, user.isSuspended)}
                        className={`p-2 rounded-lg transition ${
                          actionLoading === user.id ? "opacity-50" : ""
                        } ${
                          user.role === "SUPER_ADMIN"
                            ? "opacity-20 cursor-not-allowed"
                            : "hover:bg-[#f7f1ea]"
                        } ${user.isSuspended ? "text-emerald-700" : "text-amber-700"}`}
                        title={user.isSuspended ? "Unsuspend Account" : "Suspend Account"}
                      >
                        {user.isSuspended ? <CheckCircle size={16} /> : <Ban size={16} />}
                      </button>
                      <button
                        type="button"
                        disabled={actionLoading === user.id || user.role === "SUPER_ADMIN"}
                        onClick={() => deleteUser(user.id)}
                        className={`p-2 rounded-lg transition ${
                          actionLoading === user.id ? "opacity-50" : ""
                        } ${
                          user.role === "SUPER_ADMIN"
                            ? "opacity-20 cursor-not-allowed"
                            : "hover:bg-red-50 text-red-700"
                        }`}
                        title="Delete Account"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {viewUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white border border-[#ddd3c6] rounded-2xl p-6 w-full max-w-md relative text-[#1b2420]">
            <button
              type="button"
              onClick={() => setViewUser(null)}
              className="absolute top-4 right-4 p-2 text-[#4a5750] hover:text-[#14352b] transition"
            >
              <X size={20} />
            </button>
            <div className="flex items-center gap-4 mb-6">
              <div className="w-14 h-14 rounded-full bg-[#f7f1ea] border border-[#ddd3c6] flex items-center justify-center">
                <UserCircle size={30} className="text-[#14352b]" />
              </div>
              <div>
                <h3 className="font-display font-bold text-xl text-[#14352b]">
                  {viewUser.name || "Unnamed User"}
                </h3>
                <p className="text-[#4a5750] text-sm">{viewUser.email}</p>
              </div>
            </div>
            <div className="space-y-4">
              <div className="flex justify-between items-center py-3 border-b border-[#ddd3c6]">
                <span className="text-[#4a5750] text-sm">Role</span>
                <span
                  className={`px-3 py-1 text-xs font-bold rounded-full ${
                    roleColors[viewUser.role] || roleColors.CUSTOMER
                  }`}
                >
                  {viewUser.role}
                </span>
              </div>
              <div className="flex justify-between items-center py-3 border-b border-[#ddd3c6]">
                <span className="text-[#4a5750] text-sm">Status</span>
                <span
                  className={`text-sm font-bold ${
                    viewUser.isSuspended ? "text-amber-700" : "text-emerald-700"
                  }`}
                >
                  {viewUser.isSuspended ? "Suspended" : "Active"}
                </span>
              </div>
              <div className="flex justify-between items-center py-3 border-b border-[#ddd3c6]">
                <span className="text-[#4a5750] text-sm">Total Bookings Executed</span>
                <span className="text-[#1b2420] text-sm font-bold">
                  {viewUser._count?.bookings || 0}
                </span>
              </div>
              <div className="flex justify-between items-center py-3 border-b border-[#ddd3c6]">
                <span className="text-[#4a5750] text-sm">Email Verification</span>
                <span
                  className={`flex items-center gap-1.5 text-sm font-bold ${
                    viewUser.emailVerified ? "text-emerald-700" : "text-amber-700"
                  }`}
                >
                  {viewUser.emailVerified ? (
                    <>
                      <Shield size={14} /> Verified
                    </>
                  ) : (
                    <>
                      <Mail size={14} /> Pending
                    </>
                  )}
                </span>
              </div>
              <div className="flex justify-between items-center py-3">
                <span className="text-[#4a5750] text-sm">Joined Platform</span>
                <span className="text-[#1b2420] font-semibold text-sm">
                  {new Date(viewUser.createdAt).toLocaleDateString()}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
