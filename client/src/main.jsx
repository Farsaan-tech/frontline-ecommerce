
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import Storefront from "./Storefront.jsx";
import TrackOrder from "./TrackOrder.jsx";

const path = window.location.pathname;

let page;

if (path.startsWith("/store/")) {
  page = <Storefront />;
} else if (path === "/track-order") {
  page = <TrackOrder />;
} else {
  page = <App />;
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    {page}
  </StrictMode>
);
