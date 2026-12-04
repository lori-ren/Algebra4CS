import { Children, isValidElement, useState, type ReactNode } from "react";
import { InlineMarkdown } from "./InlineMarkdown";
import "./Quiz.scss";

export interface QuizOptionProps {
  label: string;
  correct?: boolean;
  children: ReactNode;
}

// Declarative option child for <Quiz>: option text is a concise inline Markdown string (`label`),
// while the explanation (`children`) is standard MDX supporting full Markdown, LaTeX, and `<Ref />`.
export function QuizOption({ children }: QuizOptionProps) {
  return <>{children}</>;
}

interface QuizProps {
  tag?: string;
  question: string;
  children: ReactNode;
}

export function Quiz({ tag = "快速检验", question, children }: QuizProps) {
  const [selected, setSelected] = useState<number | null>(null);

  const options: QuizOptionProps[] = [];
  Children.forEach(children, (child) => {
    if (isValidElement<QuizOptionProps>(child) && typeof child.props.label === "string") {
      options.push(child.props);
    }
  });

  const current = selected !== null ? options[selected] : null;

  return (
    <div className="quiz">
      <div className="quiz-header">
        {tag && <span className="quiz-tag">{tag}</span>}
        <InlineMarkdown className="quiz-q" text={question} />
      </div>
      <div className="quiz-options">
        {options.map((opt, idx) => {
          const stateCls = selected === idx ? (opt.correct ? "correct" : "wrong") : "";
          return (
            <button
              key={idx}
              type="button"
              className={`quiz-opt ${stateCls}`}
              onClick={() => setSelected(idx)}
            >
              <InlineMarkdown text={opt.label} />
            </button>
          );
        })}
      </div>
      {current && (
        <div className={`quiz-feedback ${current.correct ? "ok" : "err"}`}>{current.children}</div>
      )}
    </div>
  );
}
