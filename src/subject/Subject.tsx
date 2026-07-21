import { Route, Routes } from "react-router-dom"
import CourseManagement from "./submenu/CourseManagement"
import LecturerManagement from "./submenu/LecturerManagement"
import ScheduleManagement from "./submenu/ScheduleManagement"

function Subject() {
  return (
    <div>
        <Routes>
            <Route path="/course" element={<CourseManagement/>} />
            <Route path="/lecturer" element={<LecturerManagement/>} />
            <Route path="/schedule" element={<ScheduleManagement/>} />
        </Routes>
    </div>
  )
}

export default Subject