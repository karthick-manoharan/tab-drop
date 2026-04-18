import React from "react";
import { createRoot } from "react-dom/client";
import { Options } from "./Options";
import "./Options.css";

const root = document.getElementById("root")!;
createRoot(root).render(<Options />);
