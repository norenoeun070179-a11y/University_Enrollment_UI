// pages/NotFoundPage.tsx
import React from "react";
import { useNavigate } from "react-router-dom";
import { Home, AlertCircle, ArrowLeft } from "lucide-react";
import { useTranslation } from "react-i18next";

const NotFoundPage: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-gray-50 antialiased">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-md border border-gray-200 p-8 md:p-12 text-center">
        <div className="flex justify-center mb-6">
          <div className="h-20 w-20 rounded-full bg-indigo-50 flex items-center justify-center">
            <AlertCircle className="h-10 w-10 text-indigo-600" />
          </div>
        </div>
        <h1 className="text-3xl font-bold text-gray-800 mb-2">{t("common:pageNotFound", "404 – Page Not Found")}</h1>
        <p className="text-gray-500 text-sm mb-8">
          {t("common:pageNotFoundMessage", "The page you are looking for does not exist or has been moved.")}
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition"
          >
            <ArrowLeft className="h-4 w-4" />
            {t("common:goBack", "Go Back")}
          </button>
          <button
            onClick={() => navigate("/dashboard")}
            className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg bg-indigo-600 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 transition"
          >
            <Home className="h-4 w-4" />
            {t("common:dashboard", "Dashboard")}
          </button>
        </div>
        <div className="mt-6 text-sm text-gray-400">
          {t("common:notFoundSupport", "If you think this is a mistake, contact")}{" "}<a href="/contact" className="text-indigo-600 hover:underline">{t("common:itSupport", "IT Support")}</a>.
        </div>
      </div>
    </div>
  );
};

export default NotFoundPage;