import React, { useState } from "react";
import type { TeamMember } from "../../../shared/types.js";

interface Props {
  members: TeamMember[];
  onAdd: (name: string, color: string) => void;
  onDelete: (id: number) => void;
  onClose: () => void;
}

const PALETTE = [
  "#3b82f6", "#10b981", "#f59e0b", "#ef4444",
  "#8b5cf6", "#ec4899", "#14b8a6", "#f97316",
];

export default function MembersPanel({
  members,
  onAdd,
  onDelete,
  onClose,
}: Props) {
  const [name, setName] = useState("");
  const [color, setColor] = useState(PALETTE[0]);

  function submit() {
    const n = name.trim();
    if (!n) return;
    onAdd(n, color);
    setName("");
    setColor(PALETTE[(members.length + 1) % PALETTE.length]);
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal narrow" onClick={(e) => e.stopPropagation()}>
        <h2>Team members</h2>

        <ul className="member-list">
          {members.length === 0 && (
            <li className="muted">No team members yet.</li>
          )}
          {members.map((m) => (
            <li key={m.id}>
              <span className="dot" style={{ background: m.color }} />
              <span className="member-name">{m.name}</span>
              <button
                className="btn ghost tiny"
                onClick={() => onDelete(m.id)}
                title="Remove member"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>

        <div className="add-member">
          <input
            value={name}
            placeholder="Add a person…"
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submit()}
          />
          <div className="palette">
            {PALETTE.map((c) => (
              <button
                key={c}
                className={`swatch${c === color ? " on" : ""}`}
                style={{ background: c }}
                onClick={() => setColor(c)}
              />
            ))}
          </div>
          <button className="btn primary" onClick={submit}>
            Add
          </button>
        </div>

        <div className="modal-actions">
          <div className="spacer" />
          <button className="btn ghost" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
