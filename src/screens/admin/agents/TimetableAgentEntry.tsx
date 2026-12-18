import { useEffect } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAdminRole } from "@/screens/admin/adminRole";
import { agentTaskOf, startAgentTask } from "@/screens/admin/chair/Chair";
import { EXTRA, canRun } from "./agentDefs";

/**
 * /admin/kai/timetable ("Build the Even 2027 timetable with KAI"): Rubina's Timetable and Resource Optimisation Agent
 * (review section 6.3). Opens this person's timetable task, or starts one with her instruction.
 */
export function TimetableAgentEntry() {
  const role = useAdminRole();
  const navigate = useNavigate();
  const can = canRun("timetable", role.key);
  useEffect(() => {
    if (!can) return;
    const go = (to: string) => navigate(to, { replace: true });
    const t = agentTaskOf("timetable", role.key);
    if (t) go(`/admin/chair/tasks/${t.id}`);
    else startAgentTask(EXTRA.timetable.example, { kind: "timetable" }, go);
  }, [can, role.key, navigate]);
  return can ? null : <Navigate to="/admin/academics/timetable" replace />;
}
