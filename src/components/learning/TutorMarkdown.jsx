import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import hljs from 'highlight.js/lib/core';
import javascript from 'highlight.js/lib/languages/javascript';
import typescript from 'highlight.js/lib/languages/typescript';
import python from 'highlight.js/lib/languages/python';
import bash from 'highlight.js/lib/languages/bash';
import json from 'highlight.js/lib/languages/json';
import css from 'highlight.js/lib/languages/css';
import xml from 'highlight.js/lib/languages/xml';
import sql from 'highlight.js/lib/languages/sql';
import { Copy } from 'lucide-react';

for (const [language, syntax] of Object.entries({ javascript, typescript, python, bash, json, css, xml, sql })) {
  hljs.registerLanguage(language, syntax);
}
hljs.registerAliases(['jsx'], { languageName: 'javascript' });
hljs.registerAliases(['tsx'], { languageName: 'typescript' });

export function CopyButton({ value, label = 'Copy answer' }) {
  const [status, setStatus] = useState('');
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setStatus('Copied');
    } catch {
      setStatus('Copy failed');
    }
  }
  return <button type="button" className="tutor-copy" onClick={copy} aria-label={label}>
    <Copy size={14}/> <span aria-live="polite">{status || label}</span>
  </button>;
}

function CodeBlock({ node, children }) {
  const code = node.children.find(child => child.tagName === 'code');
  if (!code) return <pre>{children}</pre>;
  const source = code.children.map(child => child.value || '').join('').replace(/\n$/, '');
  const languageClass = code.properties.className?.find(name => name.startsWith('language-'));
  const language = languageClass?.slice(9).toLowerCase();
  const highlighted = language && hljs.getLanguage(language) && source.length <= 12000
    ? hljs.highlight(source, { language, ignoreIllegals: true }).value : null;
  return <div className="tutor-code" dir="ltr">
    <div className="tutor-code-header"><span>{language || 'Code'}</span><CopyButton value={source} label="Copy code"/></div>
    <pre tabIndex={0}>{highlighted
      ? <code dangerouslySetInnerHTML={{ __html: highlighted }}/>
      : <code>{source}</code>}</pre>
  </div>;
}

export function TutorMarkdown({ value }) {
  return <div className="tutor-markdown" dir="auto">
    <ReactMarkdown skipHtml disallowedElements={['img']} components={{ pre: CodeBlock }}>{value}</ReactMarkdown>
  </div>;
}
