export function Suggestion({
  title,
  prompt,
  onSelect,
}: {
  title: string;
  prompt: string;
  onSelect: (prompt: string) => void;
}) {
  return (
    <button
      type="button"
      className="card text-left hover:border-indigo-300"
      onClick={() => onSelect(prompt)}
    >
      <strong className="block">{title}</strong>
      <span className="muted">{prompt}</span>
    </button>
  );
}
