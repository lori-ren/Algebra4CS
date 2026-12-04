import type { ReactNode } from "react";
import { useLazyDetails } from "@/hooks/useDisclosure";
import "./Exercise.scss";

type Difficulty = "基础" | "进阶" | "挑战";

const DIFF_MODIFIER: Record<Difficulty, string> = {
  基础: "exercise-diff--basic",
  进阶: "exercise-diff--intermediate",
  挑战: "exercise-diff--challenge",
};

interface ExerciseProps {
  id?: string;
  num?: string;
  difficulty?: Difficulty;
  title?: string;
  statement: ReactNode;
  hint?: ReactNode;
  children: ReactNode;
}

export function Exercise({
  id,
  num,
  difficulty = "基础",
  title,
  statement,
  hint,
  children,
}: ExerciseProps) {
  const hintDetails = useLazyDetails(false);
  const solutionDetails = useLazyDetails(false);

  return (
    <div id={id ? `ref-${id}` : undefined} className="exercise">
      <div className="exercise-header">
        <div className="exercise-title">
          <span className="exercise-num">{num ? `习题 ${num}` : "习题"}</span>
          {title && <span>{title}</span>}
        </div>
        <span className={`exercise-diff ${DIFF_MODIFIER[difficulty]}`}>{difficulty}</span>
      </div>

      <div className="exercise-statement">{statement}</div>

      {hint && (
        <details className="exercise-toggle exercise-toggle--hint" onToggle={hintDetails.onToggle}>
          <summary>查看提示</summary>
          {hintDetails.hasOpened && <div className="exercise-toggle-body">{hint}</div>}
        </details>
      )}

      <details
        className="exercise-toggle exercise-toggle--solution"
        onToggle={solutionDetails.onToggle}
      >
        <summary>查看完整解答</summary>
        {solutionDetails.hasOpened && (
          <div className="exercise-toggle-body">
            {children}
            <div className="qed">∎ Q.E.D.</div>
          </div>
        )}
      </details>
    </div>
  );
}
