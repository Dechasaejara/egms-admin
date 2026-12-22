import { revalidatePath } from "next/cache";
import {
  STAMP_BATCHES_LIST,
  STAMP_ORDERS_LIST,
  stampBatchPath,
  stampJobPath,
  stampOrderPath,
} from "@/lib/stamp-nav";

export function revalidateStampHierarchy(ctx: {
  orderId?: string;
  batchId?: string;
  jobId?: string;
  stampId?: string;
}) {
  const paths = new Set<string>([
    STAMP_ORDERS_LIST,
    STAMP_BATCHES_LIST,
    "/uid-batches",
    "/inventory",
    "/production",
  ]);

  if (ctx.orderId) paths.add(stampOrderPath(ctx.orderId));
  if (ctx.batchId) paths.add(stampBatchPath(ctx.batchId));
  if (ctx.jobId) paths.add(stampJobPath(ctx.jobId));
  if (ctx.stampId) paths.add(`/inventory/${ctx.stampId}`);

  for (const path of paths) {
    revalidatePath(path);
  }
  revalidatePath("/", "layout");
}
