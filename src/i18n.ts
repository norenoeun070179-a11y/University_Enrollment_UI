import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import enCommon from './locales/en/common.json';
import enDashboard from './locales/en/dashboard.json';
import enStudent from './locales/en/student.json';
import enLecturer from './locales/en/lecturer.json';
import enDepartment from './locales/en/department.json';
import enClass from './locales/en/class.json';
import enCourse from './locales/en/course.json';
import enClassroom from './locales/en/classroom.json';
import enPayment from './locales/en/payment.json';
import enEnrollment from './locales/en/enrollment.json';
import enReport from './locales/en/report.json';
import enSetting from './locales/en/setting.json';
import enSchedule from './locales/en/schedule.json';

import kmCommon from './locales/km/common.json';
import kmDashboard from './locales/km/dashboard.json';
import kmStudent from './locales/km/student.json';
import kmLecturer from './locales/km/lecturer.json';
import kmDepartment from './locales/km/department.json';
import kmClass from './locales/km/class.json';
import kmCourse from './locales/km/course.json';
import kmClassroom from './locales/km/classroom.json';
import kmPayment from './locales/km/payment.json';
import kmEnrollment from './locales/km/enrollment.json';
import kmReport from './locales/km/report.json';
import kmSetting from './locales/km/setting.json';
import kmSchedule from './locales/km/schedule.json';

const resources = {
  en: {
    common: enCommon,
    dashboard: enDashboard,
    student: enStudent,
    lecturer: enLecturer,
    department: enDepartment,
    class: enClass,
    course: enCourse,
    classroom: enClassroom,
    payment: enPayment,
    enrollment: enEnrollment,
    report: enReport,
    setting: enSetting,
    schedule: enSchedule,
  },
  km: {
    common: kmCommon,
    dashboard: kmDashboard,
    student: kmStudent,
    lecturer: kmLecturer,
    department: kmDepartment,
    class: kmClass,
    course: kmCourse,
    classroom: kmClassroom,
    payment: kmPayment,
    enrollment: kmEnrollment,
    report: kmReport,
    setting: kmSetting,
    schedule: kmSchedule,
  },
};

void i18n.use(initReactI18next).init({
  resources,
  lng: 'en',
  fallbackLng: 'en',
  defaultNS: 'common',
  ns: ['common', 'dashboard', 'student', 'lecturer', 'department', 'class', 'course', 'classroom', 'payment', 'enrollment', 'report', 'setting', 'schedule'],
  interpolation: {
    escapeValue: false,
  },
  react: {
    useSuspense: false,
  },
});

export default i18n;
