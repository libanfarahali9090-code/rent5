"use client";
import { useState } from "react";

export default function PasswordField({ isNew = false }: { isNew?: boolean }) {
  const [show, setShow] = useState(false);
  return (
    <div className="password">
      <label htmlFor="password">Password{isNew ? " (8 characters or more)" : ""}</label>
      <div>
        <input id="password" name="password" type={show ? "text" : "password"} minLength={isNew ? 8 : undefined}
          autoComplete={isNew ? "new-password" : "current-password"} required />
        <button type="button" onClick={() => setShow(!show)} aria-pressed={show}>{show ? "Hide" : "Show"}</button>
      </div>
    </div>
  );
}
