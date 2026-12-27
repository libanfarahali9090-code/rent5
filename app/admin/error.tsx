"use client";
export default function Error({ reset }: { reset: () => void }) {
  return <div className="box error" role="alert">This page could not be loaded. <button className="btn alt" onClick={reset}>Try again</button></div>;
}
