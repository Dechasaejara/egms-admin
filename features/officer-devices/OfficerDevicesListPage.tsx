import "server-only";

import { Suspense } from "react";
import type { AuthUser } from "@/lib/api/types";
import {
  canReadFieldOfficers,
  canReadOfficerDevices,
  canRegisterOfficerDevice,
} from "@/lib/auth/permissions";
import {
  listOfficerDeviceFieldOfficersForFeature,
  listOfficerDevicesForFeature,
} from "@/features/officer-devices/api";
import {
  OfficerDevicesListGrid,
  type OfficerDevicesListGridModel,
} from "@/features/officer-devices/OfficerDevicesListGrid";
import {
  parseOfficerDevicesListUrlQuery,
  type OfficerDevicesListUrlQuery,
} from "@/features/officer-devices/list-query";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { RouteSkeleton } from "@/components/ui/RouteSkeleton";
import { t, type Locale } from "@/lib/i18n";
import { toServerPagination } from "@/lib/list-pagination";
import { query, type FeatureResult } from "@/lib/query";

async function loadOfficerDevicesListModel(
  actor: AuthUser,
  urlQuery: OfficerDevicesListUrlQuery,
): Promise<FeatureResult<OfficerDevicesListGridModel>> {
  if (!canReadOfficerDevices(actor)) return { kind: "forbidden" };

  const [devices, officers] = await Promise.all([
    query((token) =>
      listOfficerDevicesForFeature(token, {
        officerId: urlQuery.officerId,
        trustStatus: urlQuery.trustStatus,
        page: urlQuery.page,
        pageSize: urlQuery.pageSize,
      }),
    ),
    canReadFieldOfficers(actor)
      ? query((token) => listOfficerDeviceFieldOfficersForFeature(token))
      : Promise.resolve(null),
  ]);

  if (!devices.ok) return { kind: "error", error: devices.error };

  return {
    kind: "ok",
    data: {
      rows: devices.data.data,
      canRegister: canRegisterOfficerDevice(actor),
      officers,
      listQuery: urlQuery,
      serverPagination: toServerPagination(
        devices.data.pageInfo,
        urlQuery.pageSize,
        urlQuery.page,
      ),
    },
  };
}

export async function OfficerDevicesListPage({
  locale,
  actor,
  params,
}: {
  locale: Locale;
  actor: AuthUser;
  params: Record<string, string | string[] | undefined>;
}) {
  const urlQuery = parseOfficerDevicesListUrlQuery(params);
  const model = await loadOfficerDevicesListModel(actor, urlQuery);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  return (
    <>
      <PageHeader locale={locale} title={t(locale, "officerDevices.listTitle")} />
      <PageListShell>
        <Suspense fallback={<RouteSkeleton />}>
          <OfficerDevicesListGrid locale={locale} model={model.data} />
        </Suspense>
      </PageListShell>
    </>
  );
}
