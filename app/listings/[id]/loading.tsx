export default function Loading() {
  return (
    <div className="skel one" aria-busy="true" aria-label="Loading">
      <i className="photo" />
      <i className="line" /><i className="line short" />
      <i className="bar1" />
    </div>
  );
}
