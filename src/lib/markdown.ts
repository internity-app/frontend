import { marked } from 'marked';
import DOMPurify from 'dompurify';

export const renderSafeMarkdown = (content: string | null | undefined): string => {
  if (!content) return '';
  const html = marked.parse(content, { async: false, breaks: true, gfm: true });
  return DOMPurify.sanitize(html);
};
