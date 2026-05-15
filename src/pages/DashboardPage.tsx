import { useOutletContext } from "react-router-dom";
import { ChatInterface } from "@/components/Chat/ChatInterface";

interface OutletContext {
  setAgentStatus: (s: string) => void;
}

export function DashboardPage() {
  const { setAgentStatus } = useOutletContext<OutletContext>();

  return (
    <div className="view active" id="view-dashboard" style={{ padding: 0 }}>
      <ChatInterface onStatusChange={setAgentStatus} />
    </div>
  );
}
