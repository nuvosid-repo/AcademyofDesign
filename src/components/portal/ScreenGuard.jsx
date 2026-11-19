"use client";
import { useEffect, useState } from "react";
import { EyeOff, ShieldAlert } from "lucide-react";

/* Anti-capture deterrents for sensitive content (course video, assessments).
 *
 * NOTE: a web page CANNOT truly block OS screen recording / screenshots — no
 * browser exposes that power. This layers the strongest practical deterrents:
 *  1. A blur/hide SHIELD the moment the tab is hidden (switched away/minimised),
 *     so background captures of this window see nothing.
 *  2. Blocks right-click, drag, and the PrintScreen key (clears the clipboard),
 *     best-effort — OS-level capture shortcuts never reach the browser.
 */
export default function ScreenGuard({ note = "Recording & screenshots are disabled", blurOnHide = true, blockContextMenu = true }) {
  const [hidden, setHidden] = useState(false);
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    const prevent = (e) => { e.preventDefault(); return false; };
    const onKey = (e) => {
      const k = e.key;
      const capture =
        k === "PrintScreen" ||
        (e.metaKey && e.shiftKey && ["3", "4", "5", "6", "s", "S"].includes(k)) || // macOS screenshot combos (rarely reach the browser)
        (e.ctrlKey && (k === "p" || k === "P"));                                     // print-to-PDF
      if (capture) {
        try { e.preventDefault(); } catch { /* noop */ }
        try { navigator.clipboard?.writeText(" "); } catch { /* noop */ } // wipe any screenshot that lands on the clipboard (Windows)
        setFlash(true);
        setTimeout(() => setFlash(false), 1100);
      }
    };
    // Only react to real tab visibility — NOT window blur (clicking an iframe
    // video blurs the parent window and would wrongly trigger the shield).
    const onVis = () => setHidden(document.hidden);

    if (blockContextMenu) document.addEventListener("contextmenu", prevent);
    document.addEventListener("dragstart", prevent);
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("keyup", onKey, true);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      if (blockContextMenu) document.removeEventListener("contextmenu", prevent);
      document.removeEventListener("dragstart", prevent);
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("keyup", onKey, true);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [blockContextMenu]);

  return (
    <>
      {/* Blur/hide shield when the tab is hidden */}
      {blurOnHide && hidden && (
        <div className="fixed inset-0 z-[9998] flex flex-col items-center justify-center text-center px-6"
          style={{ background: "rgba(8,8,10,0.97)", backdropFilter: "blur(16px)", WebkitBackdropFilter: "blur(16px)" }}>
          <span className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4" style={{ background: "rgba(219,37,79,0.15)", color: "#f2809b" }}><EyeOff size={30} /></span>
          <p className="text-white font-bold text-lg">Content hidden</p>
          <p className="text-white/65 text-sm mt-1 max-w-xs">{note}. Return to this window to continue.</p>
        </div>
      )}

      {/* Brief flash when a capture shortcut is pressed */}
      {flash && (
        <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center" style={{ background: "#0a0a0c" }}>
          <ShieldAlert size={34} className="text-[#f2809b] mb-3" />
          <p className="text-white font-bold">{note}</p>
        </div>
      )}
    </>
  );
}
