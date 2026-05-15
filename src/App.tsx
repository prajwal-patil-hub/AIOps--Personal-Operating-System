import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { Layout } from "@/components/Layout/Layout";
import { ToastProvider } from "@/components/ui/Toast";

const DashboardPage = lazy(() =>
  import("@/pages/DashboardPage").then((m) => ({ default: m.DashboardPage })),
);
const TasksPage = lazy(() =>
  import("@/pages/TasksPage").then((m) => ({ default: m.TasksPage })),
);
const CreateTicketPage = lazy(() =>
  import("@/pages/CreateTicketPage").then((m) => ({
    default: m.CreateTicketPage,
  })),
);
const CalendarPage = lazy(() =>
  import("@/pages/CalendarPage").then((m) => ({ default: m.CalendarPage })),
);
const MemoryPage = lazy(() =>
  import("@/pages/MemoryPage").then((m) => ({ default: m.MemoryPage })),
);
const InsightsPage = lazy(() =>
  import("@/pages/InsightsPage").then((m) => ({ default: m.InsightsPage })),
);

function PageFallback() {
  return (
    <div className="view active" style={{ alignItems: "center", justifyContent: "center" }}>
      <span className="text-muted mono" style={{ fontSize: 13 }}>
        Loading...
      </span>
    </div>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Layout />}>
              <Route
                index
                element={
                  <Suspense fallback={<PageFallback />}>
                    <DashboardPage />
                  </Suspense>
                }
              />
              <Route
                path="tasks"
                element={
                  <Suspense fallback={<PageFallback />}>
                    <TasksPage />
                  </Suspense>
                }
              />
              <Route
                path="tasks/new"
                element={
                  <Suspense fallback={<PageFallback />}>
                    <CreateTicketPage />
                  </Suspense>
                }
              />
              <Route
                path="calendar"
                element={
                  <Suspense fallback={<PageFallback />}>
                    <CalendarPage />
                  </Suspense>
                }
              />
              <Route
                path="memory"
                element={
                  <Suspense fallback={<PageFallback />}>
                    <MemoryPage />
                  </Suspense>
                }
              />
              <Route
                path="insights"
                element={
                  <Suspense fallback={<PageFallback />}>
                    <InsightsPage />
                  </Suspense>
                }
              />
            </Route>
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </QueryClientProvider>
  );
}
