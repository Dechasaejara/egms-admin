import { ScheduleWindowRecord } from "@/components/platform/ScheduleWindowRecord";

export default async function ChangeoverWindowPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ScheduleWindowRecord id={id} kind="changeover" />;
}
