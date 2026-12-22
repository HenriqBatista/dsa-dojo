import { Fragment } from 'react';
import { type Inline, parseMarkdown } from './parse-markdown';

function InlineText({ parts }: { parts: Inline[] }) {
  return parts.map((part, index) => {
    const key = `${index}-${part.type}`;
    if (part.type === 'code') return <code key={key}>{part.text}</code>;
    if (part.type === 'strong') return <strong key={key}>{part.text}</strong>;
    return <Fragment key={key}>{part.text}</Fragment>;
  });
}

/** A resposta do tutor com o Markdown mínimo de `markdown.ts`, na prosa do cartão. */
export function TutorMarkdown({ source }: { source: string }) {
  const blocks = parseMarkdown(source);
  return (
    <div className="prose-card text-[0.9375rem]">
      {blocks.map((block, index) => {
        const key = `${index}-${block.type}`;
        switch (block.type) {
          case 'heading':
            return (
              <h3 key={key}>
                <InlineText parts={block.content} />
              </h3>
            );
          case 'code':
            return (
              <pre key={key}>
                <code>{block.text}</code>
              </pre>
            );
          case 'list': {
            const List = block.ordered ? 'ol' : 'ul';
            return (
              <List key={key}>
                {block.items.map((item, itemIndex) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: os itens não têm id e não mudam de ordem.
                  <li key={itemIndex}>
                    <InlineText parts={item} />
                  </li>
                ))}
              </List>
            );
          }
          default:
            return (
              <p key={key}>
                {block.lines.map((line, lineIndex) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: as linhas não têm id e não mudam de ordem.
                  <Fragment key={lineIndex}>
                    {lineIndex > 0 && <br />}
                    <InlineText parts={line} />
                  </Fragment>
                ))}
              </p>
            );
        }
      })}
    </div>
  );
}
