import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import SupportButton from "../SupportChat/SupportButton";
import {
  PHYSIOTHERAPY_ANALYSIS_PENDING_EVENT,
  syncPendingPhysiotherapyAnalyses,
} from "../../services/physiotherapyAnalysisSync";

export default function Layout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  useEffect(() => {
    let timer;
    let running = false;
    let rerunRequested = false;
    let disposed = false;

    const schedule = (delay) => {
      if (disposed || running || timer) return;
      timer = window.setTimeout(() => {
        timer = undefined;
        void runSync();
      }, delay);
    };

    const runSync = async () => {
      if (disposed || running) return;
      running = true;
      let shouldRetry = false;
      try {
        shouldRetry = await syncPendingPhysiotherapyAnalyses();
      } catch (error) {
        console.error("Erro ao sincronizar análise com fisioterapia:", error);
        shouldRetry = true;
      } finally {
        running = false;
        if (rerunRequested) {
          rerunRequested = false;
          schedule(0);
        } else if (shouldRetry) {
          schedule(3500);
        }
      }
    };

    const handlePendingAnalysis = () => {
      if (running) {
        rerunRequested = true;
      } else {
        schedule(0);
      }
    };

    window.addEventListener(
      PHYSIOTHERAPY_ANALYSIS_PENDING_EVENT,
      handlePendingAnalysis,
    );
    schedule(0);

    return () => {
      disposed = true;
      window.removeEventListener(
        PHYSIOTHERAPY_ANALYSIS_PENDING_EVENT,
        handlePendingAnalysis,
      );
      if (timer) window.clearTimeout(timer);
    };
  }, []);

  return (
    <div className="app-wrapper">
      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

      {isSidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      <div className="main-content">
        <Topbar onOpenSidebar={() => setIsSidebarOpen(true)} />
        <div className="page-body">
          <Outlet />
        </div>
      </div>

      <SupportButton />
    </div>
  );
}
