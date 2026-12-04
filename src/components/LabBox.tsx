import type { ReactNode } from "react";
import { InlineMarkdown } from "./InlineMarkdown";
import "./LabBox.scss";

interface LabBoxProps {
  tag?: string;
  title: string;
  note?: string;
  action?: ReactNode;
  children: ReactNode;
}

export function LabBox({ tag = "交互实验", title, note, action, children }: LabBoxProps) {
  return (
    <div className="lab">
      <div className="lab-header">
        <div className="lab-title">
          {tag && <span className="lab-tag">{tag}</span>}
          <InlineMarkdown className="lab-title-text" text={title} />
        </div>
        {(note || action) && (
          <div className="lab-header-right">
            {note && <InlineMarkdown className="lab-header-note" text={note} />}
            {action}
          </div>
        )}
      </div>
      {children}
    </div>
  );
}
