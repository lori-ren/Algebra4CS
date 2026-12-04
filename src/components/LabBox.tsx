import type { ReactNode } from "react";
import "./LabBox.scss";

interface LabBoxProps {
  tag?: string;
  title: ReactNode;
  note?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}

export function LabBox({ tag = "交互实验", title, note, action, children }: LabBoxProps) {
  return (
    <div className="lab">
      <div className="lab-header">
        <div className="lab-title">
          {tag && <span className="lab-tag">{tag}</span>}
          <span className="lab-title-text">{title}</span>
        </div>
        {(note || action) && (
          <div className="lab-header-right">
            {note && <span className="lab-header-note">{note}</span>}
            {action}
          </div>
        )}
      </div>
      {children}
    </div>
  );
}
