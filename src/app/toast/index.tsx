import { LiquidFill } from "../../components/liquid-fill";
import { useToastStore } from "../../stores/toast-store";
import "./toast.css";

export function Toast() {
  const message = useToastStore((state) => state.message);
  const working = useToastStore((state) => state.working);
  const progress = useToastStore((state) => state.progress);
  const hide = useToastStore((state) => state.hide);
  if (!message) return null;

  return (
    <button className="toast" onClick={hide}>
      {working && <LiquidFill size="xs" label={message} value={progress} />}
      {message}
    </button>
  );
}
