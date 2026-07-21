import { Route, Routes } from "react-router-dom"
import ClassManagement from "./submenu/ClassManagement"
import ClassroomManagement from "./submenu/ClassroomManagement"

const Academic = () => {
  return (
    <div>
        <Routes>
            <Route path="/class" element={<ClassManagement/>} />
            <Route path="/room" element={<ClassroomManagement/>} />
        </Routes>
    </div>
  )
}

export default Academic