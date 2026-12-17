import { ClipboardList } from "lucide-react";
import type { ComponentType } from "react";

import { BrainIcon, PauseIcon, SearchIcon, SlidersHorizontalIcon, ZapIcon } from "../icons";
import {
  BoundedMemoryDemo,
  CategorySearchDemo,
  LevelFilterDemo,
  LiveStreamDemo,
  PauseResumeDemo,
  StructuredInspectionDemo,
} from "./feature-demos";

const FEATURES: {
  demo: ComponentType;
  description: string;
  icon: ComponentType<{ className?: string; size?: number }>;
  title: string;
}[] = [
  {
    demo: LiveStreamDemo,
    description:
      "Watch logs appear in real time as your application runs. No more switching between browser console and your app.",
    icon: ZapIcon,
    title: "Live Log Stream",
  },
  {
    demo: LevelFilterDemo,
    description:
      "Filter logs by severity level — trace, debug, info, warning, error, fatal — each with a count of its logs. Focus on what matters.",
    icon: SlidersHorizontalIcon,
    title: "Level Filtering",
  },
  {
    demo: CategorySearchDemo,
    description:
      "Pick one or more categories from a list, and search across categories and messages. Find the needle in the haystack.",
    icon: SearchIcon,
    title: "Category Search",
  },
  {
    demo: StructuredInspectionDemo,
    description:
      "Click any log entry to open it beside the list and inspect the full payload, including structured properties and metadata.",
    icon: ClipboardList,
    title: "Structured Inspection",
  },
  {
    demo: PauseResumeDemo,
    description:
      "Pause the live stream to inspect logs without them scrolling away. Resume when you're ready.",
    icon: PauseIcon,
    title: "Pause & Resume",
  },
  {
    demo: BoundedMemoryDemo,
    description:
      "A configurable buffer keeps memory usage under control. Old logs are dropped automatically.",
    icon: BrainIcon,
    title: "Bounded Memory",
  },
];

export const FeaturesSection = () => (
  <section className="content-grid content-grid--wide pb-24">
    <div className="flex flex-col gap-14">
      {FEATURES.map((feature, index) => (
        <div className="feature-grid" key={feature.title}>
          <div className={index % 2 === 1 ? "lg:order-2" : ""}>
            <div className="text-accent-text mb-2 inline-flex items-center gap-[0.4em]">
              <feature.icon className="lt-icon-cap" size={20} />
              <h2 className="text-text-primary m-0 text-[17px] font-semibold">{feature.title}</h2>
            </div>
            <p className="text-text-muted m-0 text-sm leading-relaxed">{feature.description}</p>
          </div>
          <div className={index % 2 === 1 ? "lg:order-1" : ""}>
            <feature.demo />
          </div>
        </div>
      ))}
    </div>
  </section>
);
