import type { ReactNode } from "react";
import { Callout } from "./Callout";
import { InlineMarkdown } from "./InlineMarkdown";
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
  children: ReactNode;
}

export function Exercise({ id, num, difficulty = "基础", title, children }: ExerciseProps) {
  return (
    <div id={id ? `ref-${id}` : undefined} className="exercise">
      <div className="exercise-header">
        <div className="exercise-title">
          <span className="exercise-num">{num ? `习题 ${num}` : "习题"}</span>
          {title && <InlineMarkdown className="exercise-title-text" text={title} />}
        </div>
        <span className={`exercise-diff ${DIFF_MODIFIER[difficulty]}`}>{difficulty}</span>
      </div>
      <div className="exercise-content">{children}</div>
    </div>
  );
}

interface ExercisePromptProps {
  children: ReactNode;
}

export function ExercisePrompt({ children }: ExercisePromptProps) {
  return <div className="exercise-prompt">{children}</div>;
}

interface ExercisePartProps {
  label?: string;
  title?: string;
  children: ReactNode;
}

export function ExercisePart({ label, title, children }: ExercisePartProps) {
  return (
    <section className={title ? "exercise-part exercise-part--titled" : "exercise-part"}>
      <div className="exercise-part-head">
        <span
          className={label ? "exercise-part-num exercise-part-num--custom" : "exercise-part-num"}
        >
          {label}
        </span>
        {title && <InlineMarkdown className="exercise-part-title" text={title} />}
      </div>
      <div className="exercise-part-body">{children}</div>
    </section>
  );
}

interface ExerciseDisclosureProps {
  title?: string;
  defaultOpen?: boolean;
  children: ReactNode;
}

export function ExerciseHint({
  title = "查看思路提示",
  defaultOpen = false,
  children,
}: ExerciseDisclosureProps) {
  return (
    <Callout type="warning" tag="提示" title={title} collapsible compact defaultOpen={defaultOpen}>
      {children}
    </Callout>
  );
}

export function ExerciseSolution({
  title = "展开完整解答",
  defaultOpen = false,
  children,
}: ExerciseDisclosureProps) {
  return (
    <Callout
      type="intuition"
      tag="解答"
      title={title}
      collapsible
      compact
      defaultOpen={defaultOpen}
    >
      {children}
      <div className="qed">∎ Q.E.D.</div>
    </Callout>
  );
}
