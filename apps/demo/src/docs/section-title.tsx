export const SectionTitle = ({
  id,
  children,
  subtitle,
}: {
  id: string;
  children: React.ReactNode;
  subtitle?: string;
}) => (
  <div className="mb-8" id={id}>
    <h2 className="text-text-primary mb-2 text-2xl font-bold">{children}</h2>
    {subtitle ? <p className="text-text-muted">{subtitle}</p> : null}
  </div>
);
