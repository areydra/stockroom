export function ProductsTableHead() {
  return (
    <thead className="h-11 bg-warm-50">
      <tr>
        <th
          scope="col"
          className="px-4 text-left text-micro font-semibold tracking-wide text-ink-400 uppercase"
        >
          Product
        </th>
        <th
          scope="col"
          className="px-4 text-left text-micro font-semibold tracking-wide text-ink-400 uppercase"
        >
          Category
        </th>
        <th
          scope="col"
          className="px-4 text-left text-micro font-semibold tracking-wide text-ink-400 uppercase"
        >
          Price
        </th>
        <th
          scope="col"
          className="px-4 text-left text-micro font-semibold tracking-wide text-ink-400 uppercase"
        >
          Stock
        </th>
        <th
          scope="col"
          className="px-4 text-left text-micro font-semibold tracking-wide text-ink-400 uppercase"
        >
          Status
        </th>
        <th
          scope="col"
          className="px-4"
        >
          <span className="sr-only">Actions</span>
        </th>
      </tr>
    </thead>
  );
}
