import { useState, type ReactNode } from "react";
import "./Quiz.scss";

export interface QuizOption {
  label: ReactNode;
  correct?: boolean;
  explain: ReactNode;
}

interface QuizProps {
  tag?: string;
  question: ReactNode;
  options: QuizOption[];
}

export function Quiz({ tag = "快速检验", question, options }: QuizProps) {
  const [selected, setSelected] = useState<number | null>(null);
  const current = selected !== null ? options[selected] : null;

  return (
    <div className="quiz">
      <div className="quiz-header">
        {tag && <span className="quiz-tag">{tag}</span>}
        <span className="quiz-q">{question}</span>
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
              {opt.label}
            </button>
          );
        })}
      </div>
      {current && (
        <div className={`quiz-feedback ${current.correct ? "ok" : "err"}`}>{current.explain}</div>
      )}
    </div>
  );
}
