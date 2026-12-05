import { Aside } from "./Aside";
import { Callout } from "./Callout";
import { CommDiagram } from "./CommDiagram";
import { Proof } from "./Proof";
import { LabBox } from "./LabBox";
import { Quiz, QuizOption } from "./Quiz";
import { CodeBlock } from "./CodeBlock";
import { CodeTab, CodeTabs } from "./CodeTabs";
import { MathTex } from "./MathTex";
import { Exercise, ExerciseHint, ExercisePart, ExercisePrompt, ExerciseSolution } from "./Exercise";
import { MdxPre } from "./MdxPre";
import { Ref } from "./Ref";
import { Axiom, Corollary, Definition, Example, Lemma, Proposition, Theorem } from "./MathBlocks";

export const mdxComponents = {
  pre: MdxPre,
  Aside,
  Callout,
  CommDiagram,
  Axiom,
  Definition,
  Theorem,
  Proposition,
  Lemma,
  Corollary,
  Example,
  Proof,
  LabBox,
  Quiz,
  QuizOption,
  CodeBlock,
  CodeTab,
  CodeTabs,
  MathTex,
  Exercise,
  ExercisePrompt,
  ExercisePart,
  ExerciseHint,
  ExerciseSolution,
  Ref,
};
