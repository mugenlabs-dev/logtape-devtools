import { StartClient } from "@tanstack/react-start/client";
import { hydrateRoot } from "react-dom/client";
import { initPostHog } from "./lib/analytics";
import "./styles.css";

initPostHog();

hydrateRoot(document, <StartClient />);
