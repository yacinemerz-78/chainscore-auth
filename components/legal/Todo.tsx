/** Marqueur visible « [à compléter : …] » : jamais une fausse information, toujours repérable. */
export default function Todo({ children }: { children: React.ReactNode }) {
  return (
    <mark
      data-todo
      className="rounded bg-gold/20 px-1 py-0.5 font-medium text-gold"
    >
      {children}
    </mark>
  );
}
