import { useToastStore } from "../../stores/toast-store";
import "./toast.css";

export function Toast() {
  const message = useToastStore((state) => state.message);
  const hide = useToastStore((state) => state.hide);
  if (!message) return null;

  return (
    <button className="toast" onClick={hide}>
      {message}
    </button>
  );
}
