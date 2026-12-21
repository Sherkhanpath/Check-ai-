"use client";
import { requirementService } from "@/services";
import { useData } from "@/hooks/useData";
import { PageHeader, Loading } from "@/components/ui";
import { RequirementTable } from "@/components/requirements";
export default function Requirements() {
  const items = useData(requirementService.list);
  return items ? (
    <>
      <PageHeader
        title="Requirements"
        sub={items.length + " requirements extracted from the BRD"}
      />
      <RequirementTable items={items} />
    </>
  ) : (
    <Loading />
  );
}
