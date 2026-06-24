import React from "react";
import Sidebar from "../components/Layout/Sidebar";
import Header from "../components/Layout/Header";

const DashboardLayout = ({ children }) => {
  return (
    <div className="dashboard-layout">

      {/* LEFT SIDEBAR */}
      <Sidebar />

      {/* RIGHT MAIN AREA */}
      <div className="main-content">
        <Header />
        {children}
      </div>

    </div>
  );
};

export default DashboardLayout;
