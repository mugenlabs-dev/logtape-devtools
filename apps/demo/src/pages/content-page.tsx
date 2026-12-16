import type { ReactNode } from "react";

export const ContentPage = ({
  children,
  description,
  title,
}: {
  children: ReactNode;
  description: string;
  title: string;
}) => (
  <article className="text-text-secondary content-grid py-16 pb-40">
    <div>
      <h1
        className="text-text-primary mb-3 font-bold"
        style={{ fontSize: "var(--text-page-title)" }}
      >
        {title}
      </h1>
      <p className="text-text-muted mb-10 leading-relaxed">{description}</p>
      <div className="lt-prose">{children}</div>
    </div>
  </article>
);
