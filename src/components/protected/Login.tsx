import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { showAlert } from "../../utils/alert";
import request from "../../utils/request";
import { School, Eye, EyeOff, Mail, Lock, UserCog, Users } from "lucide-react";
import { useTranslation } from "react-i18next";

const Login: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [role, setRole] = useState<"admin" | "user">("user");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email || !password) {
      showAlert("warning", t("common:fillAllFields"));
      return;
    }

    setIsLoading(true);

    try {
      const endpoint = role === "admin" ? "/admin/log" : "/user/log";
      const response = await request(endpoint, "POST", {
        email,
        password,
      });

      const token = (response as any)?.token || (response as any)?.accessToken || (response as any)?.data?.token || (response as any)?.data?.accessToken || (response as any)?.user?.token;
      if (token) {
        localStorage.setItem("token", token);
      }
      const user = (response as any).user || (response as any)?.data?.user || response;
      if (user) {
        localStorage.setItem("user", JSON.stringify(user));
      }

      showAlert("success", t("common:loginSuccess"));
      navigate("/");
    } catch (error: any) {
      console.error("Login error:", error);
      const message =
        error?.message || error?.response?.data?.message || t("common:invalidCredentials");
      showAlert("error", message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-gray-50 antialiased">
      {/* Background decoration */}
      <div className="fixed top-0 left-0 w-full h-full -z-10 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-indigo-100/40 blur-[120px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-blue-100/40 blur-[120px]"></div>
      </div>

      <main className="w-full max-w-[1000px] grid grid-cols-1 md:grid-cols-2 bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-200">
        {/* ─── Left Side: Login Form ─────────────────────── */}
        <div className="p-10 md:p-14 flex flex-col justify-center">
          <header className="mb-10">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-indigo-100 rounded-lg flex items-center justify-center">
                <School className="h-5 w-5 text-indigo-600" />
              </div>
              <span className="font-semibold text-xl text-gray-800 tracking-tight">
                {t("common:appName")}
              </span>
            </div>
            <h1 className="text-3xl font-bold text-gray-800 leading-tight">{t("common:welcomeBack")}</h1>
            <p className="text-gray-500 text-base mt-2">
              {t("common:loginDescription")}
            </p>
          </header>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* ─── Role Toggle ────────────────────────────── */}
            <div className="bg-gray-50 rounded-xl p-1.5 flex border border-gray-200">
              <button
                type="button"
                onClick={() => setRole("admin")}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-sm font-medium transition ${
                  role === "admin"
                    ? "bg-white shadow-sm text-indigo-700"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                <UserCog className="h-4 w-4" />
                {t("common:admin")}
              </button>
              <button
                type="button"
                onClick={() => setRole("user")}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-sm font-medium transition ${
                  role === "user"
                    ? "bg-white shadow-sm text-indigo-700"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                <Users className="h-4 w-4" />
                {t("common:user")}
              </button>
            </div>

            {/* ─── Email ──────────────────────────────────── */}
            <div>
              <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1.5" htmlFor="email">
                {t("common:emailAddress")}
              </label>
              <div className="relative">
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                  <Mail className="h-4 w-4" />
                </div>
                <input
                  id="email"
                  type="email"
                  placeholder={t("common:emailPlaceholder")}
                  className="w-full pl-10 pr-4 py-3 bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400 transition-all text-gray-800 placeholder:text-gray-400"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* ─── Password ───────────────────────────────── */}
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider" htmlFor="password">
                  {t("common:password")}
                </label>
                <a className="text-xs text-indigo-600 hover:text-indigo-700 hover:underline transition" href="#"
                
                >
                  {t("common:forgotPassword")}
                </a>
              </div>
              <div className="relative">
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                  <Lock className="h-4 w-4" />
                </div>
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-12 py-3 bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400 transition-all text-gray-800 placeholder:text-gray-400"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* ─── Remember Me ────────────────────────────── */}
            <div className="flex items-center space-x-2">
              <input
                id="remember"
                type="checkbox"
                className="w-4 h-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-400"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
              />
              <label className="text-sm text-gray-600 select-none" htmlFor="remember">
                {t("common:rememberMe")}
              </label>
            </div>

            {/* ─── Submit Button ──────────────────────────── */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 px-6 bg-indigo-600 text-white font-medium rounded-lg shadow-sm hover:bg-indigo-700 hover:shadow-md transition-all active:scale-[0.98] flex items-center justify-center gap-2 mt-4 disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  {t("common:loggingIn")}
                </>
              ) : (
                t("common:login")
              )}
            </button>
          </form>

          <footer className="mt-12 pt-8 border-t border-gray-200 flex flex-wrap gap-x-8 gap-y-2 text-sm text-gray-500">
            <a href="#" className="hover:text-indigo-600 transition flex items-center gap-1"
            onClick={()=> navigate('/contact')}
            >
              {t("common:contactSupport")}
            </a>
            <a href="#" className="hover:text-indigo-600 transition">
              {t("common:privacyPolicy")}
            </a>
            <a href="#" className="hover:text-indigo-600 transition">
              {t("common:termsOfService")}
            </a>
          </footer>
        </div>

        {/* ─── Right Side: Decorative Panel ──────────────── */}
        <div className="hidden md:block relative bg-indigo-600 overflow-hidden">
          <div
            className="absolute inset-0 z-0 bg-cover bg-center"
            style={{
              backgroundImage:
                "url('https://www.kathmanduandbeyond.com/wp-content/uploads/2020/03/Auditorium-Hall-Royal-University-of-Phnom-Penh-Phnom-Penh-Cambodia_-2-1.jpg')",
            }}
          />
          <div className="absolute inset-0 z-10" />

          <div className="relative z-30 h-full p-12 flex flex-col justify-end text-white">
            <div className="bg-white/10 backdrop-blur-md rounded-xl p-8 border border-white/20 shadow-lg">
              <div className="flex items-center gap-2 mb-4">
                <span className="text-yellow-400 text-sm font-medium uppercase tracking-[0.2em]">
                  {t("common:securePortal")}
                </span>
              </div>
              <h2 className="text-2xl font-bold mb-4">
                {t("common:unifiedManagement")}
              </h2>
              <p className="text-white/80 text-base">
                {t("common:portalDescription")}
              </p>
              <div className="mt-8 flex items-center gap-4">
                <div className="flex -space-x-2">
                  <div className="w-8 h-8 rounded-full border-2 border-white/30 bg-green-500 flex items-center justify-center">
                    <span className="text-xs font-bold">✓</span>
                  </div>
                </div>
                <span className="text-sm text-white/80">
                  {t("common:systemStatus")}: <span className="text-green-400 font-bold">{t("common:operational")}</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Login;
