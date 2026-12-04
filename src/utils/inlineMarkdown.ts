// Strip inline Markdown delimiters for plain-text accessibility labels (e.g. aria-label).
export function stripInlineMarkdown(text: string): string {
  return text
    .replace(/`([^`\n]+)`/g, "$1")
    .replace(/\*\*([^*\n]+?)\*\*/g, "$1")
    .replace(/\$([^$\n]+?)\$/g, "$1");
}
