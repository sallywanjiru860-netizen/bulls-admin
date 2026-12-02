import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./Index.css";

const rootElement = document.getElementById("root");
if (!rootElement) throw new Error("The admin root element is missing.");

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);