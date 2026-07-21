import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, User, Search, Menu } from "lucide-react";
// import { showConfirm } from "../../utils/alert";
import request from "../../utils/request";
import { useTranslation } from "react-i18next";

interface UserProfile {
  user_id: number;
  username: string;
  email: string;
  role: string;
}

const Navbar: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate()
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const data = await request<UserProfile>(`/user`, "GET");
        setUser(data);
      } catch (error) {
        console.error("Failed to fetch profile:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  return (
    <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-gray-200 bg-white px-4 shadow-sm md:px-6">
      {/* Left – mobile menu toggle + page title */}
      <div className="flex items-center gap-3">
        <button className="rounded-lg p-2 text-black hover:bg-gray-100 dark:text-black dark:hover:bg-gray-700 lg:hidden">
          <Menu size={22} />
        </button>
        <h1 className="text-xl font-semibold text-gray-800 dark:text-black">{t("dashboard:title")}</h1>
      </div>

      {/* Right – Search, Notifications, User, Logout */}
      <div className="flex items-center mx-10 gap-3 md:gap-4">
        {/* Search */}
        <div className="hidden w-[500px] items-center rounded-full bg-gray-100 px-3 py-1.5 text-black md:flex">
          <Search size={18} className="text-black dark:text-gray-500" />
          <input
            type="text"
            placeholder={t("common:search")}
            className="ml-2 bg-transparent text-sm outline-none placeholder:text-gray-400 dark:placeholder:text-gray-500 lg:w-48"
          />
        </div>

        {/* Notifications */}
        <button className="relative rounded-full p-2 text-black transition-colors hover:bg-gray-100">
          <Bell size={20} onClick={()=> navigate('/dashboard')} />
          <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-red-500 ring-2 ring-white dark:ring-gray-800" />
        </button>

        {/* User info */}
        <div className="hidden items-center gap-2.5 sm:flex cursor-pointer" 
        onClick={ ()=> navigate('/profile')}
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-full  text-blak shadow-sm">
            <User size={18} />
          </div>
          <div className="flex flex-col leading-tight"
          >
            {loading ? (
              <>
                <span className="text-sm font-medium text-gray-700 dark:text-gray-200">{t("common:loading")}</span>
                <span className="text-xs text-gray-500 dark:text-gray-400">{t("common:fetchingProfile", "Fetching profile")}</span>
              </>
            ) : (
              <>
                <span className="text-sm font-medium text-black">
                  {user?.username || t("common:user")}
                </span>
                <span className="text-xs text-gray-500 dark:text-gray-500">
                  {user?.role || t("common:staff")}
                </span>
              </>
            )}
          </div>
        </div>

       
      </div>
    </header>
  );
};

export default Navbar;





