export function ToolTrace({
  items,
}: {
  items: { id: string; name: string; status: string }[];
}) {
  if (!items.length) return null;
  return (
    <div className="rounded-xl border bg-[var(--bg)] p-3 text-xs">
      <p className="mb-2 font-semibold">Activity</p>
      <ul className="space-y-1">
        {items.map((item) => (
          <li key={item.id} className="flex justify-between gap-3">
            <span>{item.name.replaceAll("_", " ")}</span>
            <span className="muted">{item.status}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
