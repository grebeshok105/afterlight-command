import { createRoot } from "react-dom/client";
import App from "./GLM 5.2/app";
import "./styles.css";

const container = document.getElementById("root");

if (!container) {
  throw new Error("Root element not found");
}

createRoot(container).render(<App />);
