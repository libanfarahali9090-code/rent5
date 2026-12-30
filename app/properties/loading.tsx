export default function Loading() {
  return (
    <div className="skel" aria-busy="true" aria-label="Loading">
      <i className="line" />
      <i className="bar1" />
      <div className="grid"><i /><i /><i /></div>
    </div>
  );
}
