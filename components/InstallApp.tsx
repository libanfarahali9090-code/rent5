"use client";
import { Download } from "lucide-react";
import { useEffect, useState } from "react";

type Prompt = Event & { prompt: () => Promise<unknown> };
// The browser offers installation once per visit, so it is kept here for whichever button shows
let saved: Prompt | null = null;
const listeners = new Set<() => void>();
if (typeof window !== "undefined") {
  addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); saved = e as Prompt; listeners.forEach((f) => f()); });
  addEventListener("appinstalled", () => { saved = null; listeners.forEach((f) => f()); });
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
}

export default function InstallApp({ className }: { className: string }) {
  const [state, setState] = useState<"none" | "prompt" | "ios">("none");
  const [help, setHelp] = useState(false);
  useEffect(() => {
    const check = () => {
      const installed = matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone;
      // iPhones have no install prompt; people add the app from the Share menu
      setState(installed ? "none" : saved ? "prompt" : /iPhone|iPad|iPod/.test(navigator.userAgent) ? "ios" : "none");
    };
    check();
    listeners.add(check);
    return () => { listeners.delete(check); };
  }, []);
  if (state === "none") return null;
  const install = async () => {
    if (state === "ios") return setHelp(!help);
    await saved?.prompt();
    saved = null;
    listeners.forEach((f) => f());
  };
  return (
    <>
      <button type="button" className={className} onClick={install}><Download /> <span>Install app</span></button>
      {help && <p role="status">In Safari, tap the Share button, then “Add to Home Screen”.</p>}
    </>
  );
}
