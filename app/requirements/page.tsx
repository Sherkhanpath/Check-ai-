"use client";
import { requirementService } from "@/services";
import { useData } from "@/hooks/useData";
import { PageHeader, Loading } from "@/components/ui";
import { RequirementTable } from "@/components/requirements";
export default function Requirements() {
  const { data: items, loading, error } = useData(requirementService.list);
  if (loading) return <Loading />;
  if (error || !items)
    return (
      <section className="card">
        <h1>Requirements unavailable</h1>
        <p>{error || "Unable to load requirements."}</p>
      </section>
    );
  return (
    <>
      <PageHeader
        title="Requirements"
        sub={
          items.length
            ? items.length + " requirements extracted from the BRD"
            : "No requirements have been extracted yet"
        }
      />
      {items.length ? (
        <RequirementTable items={items} />
      ) : (
        <section className="card">
          <p>Upload a BRD to extract requirements from the actual document.</p>
        </section>
      )}
    </>
  );
}
