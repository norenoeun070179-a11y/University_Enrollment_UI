// pages/ContactPage.tsx
import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Mail, Phone, MapPin, Send, ArrowLeft, Loader2 } from "lucide-react";
import { showAlert } from "../../utils/alert";
import { useTranslation } from "react-i18next";

const ContactPage: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.message) {
      showAlert("warning", t("common:contactRequired", "Please fill in all required fields."));
      return;
    }
    setSubmitting(true);
    try {
      // You can implement your actual contact endpoint here
      // await request("/contact", "POST", formData);
      showAlert("success", t("common:contactSuccess", "Your message has been sent. We'll get back to you soon."));
      navigate("/login_admin");
    } catch (error: any) {
      showAlert("error", error.message || t("common:contactError", "Failed to send message."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-gray-50 antialiased">
      <div className="w-full max-w-4xl bg-white rounded-2xl shadow-md border border-gray-200 overflow-hidden">
        <div className="flex flex-col md:flex-row">
          {/* Left side: Contact form */}
          <div className="flex-1 p-8 md:p-12">
            <div className="flex items-center gap-3 mb-6">
              <button
                onClick={() => navigate("/login")}
                className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-50 transition"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <h1 className="text-2xl font-bold text-gray-800">{t("common:contactSupport", "Contact Support")}</h1>
            </div>
            <p className="text-sm text-gray-500 mb-6">
              {t("common:contactSubtitle", "For lost password or any IT support issues, please reach out to our team.")}
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t("common:fullName", "Full Name *")}
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  placeholder={t("common:yourName", "Your name")}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t("common:emailAddress", "Email Address *")}
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  placeholder={t("common:exampleEmail", "you@example.com")}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t("common:subject", "Subject")}
                </label>
                <input
                  type="text"
                  name="subject"
                  value={formData.subject}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  placeholder={t("common:subjectPlaceholder", "e.g., Lost password, system issue, etc.")}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t("common:message", "Message *")}
                </label>
                <textarea
                  name="message"
                  value={formData.message}
                  onChange={handleChange}
                  required
                  rows={4}
                  className="w-full rounded-lg border border-gray-200 px-4 py-2.5 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200 resize-none"
                  placeholder={t("common:messagePlaceholder", "Describe your issue...")}
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 disabled:opacity-70 transition"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                {submitting ? t("common:sending", "Sending...") : t("common:sendMessage", "Send Message")}
              </button>
            </form>
          </div>

          {/* Right side: Contact info */}
          <div className="bg-indigo-50 p-8 md:p-12 flex flex-col justify-center md:w-1/3">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Contact Information</h3>
            <div className="space-y-4 text-sm text-gray-600">
              <div className="flex items-center gap-3">
                <Mail className="h-5 w-5 text-indigo-600" />
                <span>support@educore.edu</span>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="h-5 w-5 text-indigo-600" />
                <span>+855 23 456 789</span>
              </div>
              <div className="flex items-center gap-3">
                <MapPin className="h-5 w-5 text-indigo-600" />
                <span>Royal University of Phnom Penh<br />Campus Building A, Room 101</span>
              </div>
            </div>
            <div className="mt-6 pt-6 border-t border-gray-200">
              <p className="text-xs text-gray-400">
                Our IT support team is available<br />
                {t("common:contactHours", "Monday – Friday, 8:00 AM – 5:00 PM")}
              </p>
            </div>
            <Link
              to="/login_admin"
              className="mt-6 text-sm text-indigo-600 hover:text-indigo-700 transition"
            >
              {t("common:backToLogin", "← Back to Login")}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContactPage;