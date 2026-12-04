import type { ReactNode } from "react";
import "./LabBox.scss";

interface LabBoxProps {
  title: ReactNode;
  tag?: string;
  action?: ReactNode;
  children: ReactNode;
}

export function LabBox({ title, tag, action, children }: LabBoxProps) {
  return (
    <div className="lab">
      <div className="lab-header">
        <div className="lab-title">
          <span>{title}</span>
          {tag && <span className="lab-tag">{tag}</span>}
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}
