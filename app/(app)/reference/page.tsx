import { redirect } from "next/navigation";
import { referenceListPath } from "@/lib/reference-resources";

export default function ReferenceIndexPage() {
  redirect(referenceListPath("languages"));
}
