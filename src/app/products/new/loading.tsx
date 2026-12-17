import { NewProductHeader } from "./_components/NewProductHeader";
import { NewProductPageSkeleton } from "./_components/NewProductPageSkeleton";

export default function NewProductLoading() {
  return (
    <>
      <NewProductHeader />
      <main
        aria-busy="true"
        className="mx-auto w-full max-w-[1024px] px-4 pb-12 md:px-6 lg:px-0"
      >
        <NewProductPageSkeleton />
      </main>
    </>
  );
}
