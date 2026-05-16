export default function AuthCard({ title, subtitle, errorMessage, footer, children }) {
  return (
    <section className="metric-card w-full max-w-[460px] rounded-lg p-4 sm:p-5">
      <header className="mb-4">
        <h2 className="text-xl font-black text-white">{title}</h2>
        {subtitle ? <p className="mt-1 text-sm text-white/72">{subtitle}</p> : null}
      </header>

      {errorMessage ? (
        <p className="mb-3 rounded-lg border border-expense/40 bg-expense/10 px-3 py-2 text-sm text-expense">
          {errorMessage}
        </p>
      ) : null}

      <div className="space-y-3">{children}</div>

      {footer ? <div className="mt-4 text-sm text-white/78">{footer}</div> : null}
    </section>
  );
}
