/** Grey shapes shown while a page's data is on its way */
export default function Skeleton() {
  return (
    <div className="skel" aria-busy="true" aria-label="Loading">
      <i className="line" />
      <div className="grid"><i /><i /><i /></div>
    </div>
  );
}
