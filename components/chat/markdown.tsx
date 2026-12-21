import type { ReactNode } from "react";

function inline(text: string): ReactNode[] {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, index) => {
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code key={index} className="rounded bg-black/5 px-1">
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }
    return <span key={index}>{part}</span>;
  });
}

export function Markdown({ content }: { content: string }) {
  const blocks = content.split(/\n{2,}/);
  return (
    <div className="space-y-3">
      {blocks.map((block, index) => {
        if (block.startsWith("```")) {
          const code = block.replace(/^```[a-zA-Z0-9]*\n?/, "").replace(/```$/, "");
          return (
            <pre key={index} className="overflow-x-auto rounded-xl bg-black/90 p-3 text-xs text-white">
              <code>{code}</code>
            </pre>
          );
        }
        if (block.startsWith("# ")) return <h3 key={index}>{block.slice(2)}</h3>;
        if (block.startsWith("## ")) return <h3 key={index}>{block.slice(3)}</h3>;
        if (block.includes("|") && block.split("\n").length > 1) {
          const rows = block.split("\n").filter((row) => row.includes("|") && !/^\s*\|?\s*-+/.test(row));
          return (
            <div key={index} className="overflow-x-auto">
              <table>
                <tbody>
                  {rows.map((row, rowIndex) => (
                    <tr key={rowIndex}>
                      {row
                        .split("|")
                        .map((cell) => cell.trim())
                        .filter(Boolean)
                        .map((cell, cellIndex) => (
                          <td key={cellIndex}>{cell}</td>
                        ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        if (/^[-*] /.test(block)) {
          return (
            <ul key={index} className="list-disc space-y-1 pl-5">
              {block.split("\n").map((line, lineIndex) => (
                <li key={lineIndex}>{inline(line.replace(/^[-*] /, ""))}</li>
              ))}
            </ul>
          );
        }
        return <p key={index}>{inline(block)}</p>;
      })}
    </div>
  );
}
