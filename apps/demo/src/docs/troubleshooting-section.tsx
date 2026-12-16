import type { ReactNode } from "react";
import { Accordion } from "./accordion";
import { SectionTitle } from "./section-title";

const Code = ({ children }: { children: ReactNode }) => (
  <code className="text-text-primary">{children}</code>
);

const Answers = ({ children }: { children: ReactNode }) => (
  <ul className="list-disc space-y-2 ps-5 text-sm text-text-muted leading-relaxed marker:text-accent-text">
    {children}
  </ul>
);

// The same three questions as the README's Troubleshooting section.
export const TroubleshootingSection = () => (
  <section className="mb-16">
    <SectionTitle
      id="troubleshooting"
      subtitle="What to check when the panel is not showing what you expect"
    >
      Troubleshooting
    </SectionTitle>

    <div className="space-y-3">
      <Accordion title="No logs appear in the panel">
        <Answers>
          <li>
            Check that a logger actually references the sink. Registering it under{" "}
            <Code>sinks</Code> is not enough: every logger you care about needs it in its own{" "}
            <Code>sinks</Code> array.{" "}
            <Code>{'{ category: [], lowestLevel: "trace", sinks: ["devtools"] }'}</Code> catches
            everything.
          </li>
          <li>
            Check <Code>lowestLevel</Code>. LogTape filters below it before the sink runs, so{" "}
            <Code>lowestLevel: "info"</Code> means <Code>logger.debug(...)</Code> never reaches the
            panel.
          </li>
          <li>
            Check for a store mismatch. A custom store must be the same instance in both{" "}
            <Code>createDevtoolsSink</Code> and <Code>createLogTapeDevtoolsPlugin</Code>. Passing it
            to only one of them leaves the panel reading an empty store.{" "}
            <Code>createLogTapeDevtools()</Code> wires both for you.
          </li>
          <li>
            Watch for duplicate module instances: two copies of the package in the dependency tree,
            or a dev server that evaluates the module twice. <Code>defaultLogStore</Code> is per
            module instance.
          </li>
        </Answers>
      </Accordion>

      <Accordion title="Source locations (caller) are missing">
        <Answers>
          <li>
            In production builds stack capture is off by design. Pass{" "}
            <Code>forceStackTrace: true</Code> if your build is not minified and you want it anyway.
          </li>
          <li>
            With the panel closed, capture is skipped because nothing is subscribed. Open the panel
            and log again, or pass <Code>forceStackTrace: true</Code>.
          </li>
          <li>
            Stack parsing depends on the JavaScript engine's <Code>Error.stack</Code> format. Frames
            from <Code>@logtape/*</Code> packages and from this package are skipped, matched on the
            file path. If you log through your own wrapper module, the location shown is the line
            inside the wrapper.
          </li>
        </Answers>
      </Accordion>

      <Accordion title="Several sinks writing into one store">
        <Answers>
          <li>
            This is supported. Each sink generates ids with its own random discriminator, so two
            sinks sharing a store cannot collide, even on identical timestamps.
          </li>
          <li>
            Records from all sinks interleave in one list. Give the loggers distinct categories if
            you need to tell them apart, and remember that <Code>maxRecords</Code> is a budget for
            the store as a whole.
          </li>
        </Answers>
      </Accordion>
    </div>
  </section>
);
