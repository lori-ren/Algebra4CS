import type { ReactNode } from "react";
import "./Exercise.scss";

type Difficulty = "基础" | "进阶" | "挑战";

const DIFF_MODIFIER: Record<Difficulty, string> = {
  基础: "exercise-diff--basic",
  进阶: "exercise-diff--intermediate",
  挑战: "exercise-diff--challenge",
};

interface ExerciseProps {
  num: string;
  difficulty?: Difficulty;
  title?: string;
  statement: ReactNode;
  hint?: ReactNode;
  children: ReactNode;
}

export function Exercise({
  num,
  difficulty = "基础",
  title,
  statement,
  hint,
  children,
}: ExerciseProps) {
  return (
    <div className="exercise">
      <div className="exercise-header">
        <div className="exercise-title">
          <span className="exercise-num">习题 {num}</span>
          {title && <span>{title}</span>}
        </div>
        <span className={`exercise-diff ${DIFF_MODIFIER[difficulty]}`}>{difficulty}</span>
      </div>

      <div className="exercise-statement">{statement}</div>

      {hint && (
        <details className="exercise-toggle exercise-toggle--hint">
          <summary>查看提示</summary>
          <div className="exercise-toggle-body">{hint}</div>
        </details>
      )}

      <details className="exercise-toggle exercise-toggle--solution">
        <summary>查看完整解答</summary>
        <div className="exercise-toggle-body">
          {children}
          <div className="qed">∎</div>
        </div>
      </details>
    </div>
  );
}
