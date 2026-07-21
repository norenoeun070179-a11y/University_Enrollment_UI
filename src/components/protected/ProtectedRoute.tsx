import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useTranslation } from "react-i18next";
import request from "../../utils/request";

export default function ProtectedRoute() {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    const verify = () => {
      const userStr = localStorage.getItem("user");
      if (!userStr) {
        setAuthenticated(false);
        setLoading(false);
        return;
      }

      const user = JSON.parse(userStr);
      setAuthenticated(Boolean(user && Object.keys(user).length > 0));
      setLoading(false);
    };

    verify();
  }, []);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent"></div>
          <p className="mt-2 text-sm text-gray-500">{t("common:verifyingSession")}</p>
        </div>
      </div>
    );
  }

  return authenticated ? <Outlet /> : <Navigate to="/login_admin" replace />;
}
