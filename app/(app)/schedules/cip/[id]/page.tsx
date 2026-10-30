import { ScheduleWindowRecord } from "@/components/platform/ScheduleWindowRecord";

export default async function CipWindowPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ScheduleWindowRecord id={id} kind="cip" />;
}
