import { describe, expect, it } from "vitest";
import {
  parseUsersListUrlQuery,
  USER_LIST_SORT_FIELDS,
  usersListSortToApi,
} from "@/features/users/users-list-query";

describe("users list query", () => {
  it("defaults to page 1, size 20 and createdAt desc", () => {
    expect(parseUsersListUrlQuery()).toEqual({
      page: 1,
      pageSize: 20,
      sortBy: "createdAt",
      sortOrder: "desc",
      sort: null,
    });
  });

  it("parses page, pageSize and documented sort fields", () => {
    expect(
      parseUsersListUrlQuery({
        page: "3",
        pageSize: "50",
        sortBy: "username",
        sortOrder: "asc",
      }),
    ).toEqual({
      page: 3,
      pageSize: 50,
      sortBy: "username",
      sortOrder: "asc",
      sort: { columnId: "user", direction: "asc" },
    });
  });

  it.each(Object.values(USER_LIST_SORT_FIELDS))("accepts sortBy=%s", (field) => {
    expect(parseUsersListUrlQuery({ sortBy: field }).sortBy).toBe(field);
  });

  it("falls back to createdAt for unknown sortBy", () => {
    const query = parseUsersListUrlQuery({ sortBy: "password", sortOrder: "asc" });
    expect(query.sortBy).toBe("createdAt");
    expect(query.sortOrder).toBe("asc");
    expect(query.sort).toBeNull();
  });

  it("treats any non-asc sortOrder as desc", () => {
    expect(parseUsersListUrlQuery({ sortOrder: "ASC" }).sortOrder).toBe("desc");
    expect(parseUsersListUrlQuery({ sortOrder: "up" }).sortOrder).toBe("desc");
  });

  it("only exposes page, pageSize and sort keys; ignores unknown filters", () => {
    const query = parseUsersListUrlQuery({
      page: "2",
      status: "ACTIVE",
      q: "needle",
      search: "needle",
      userType: "STAFF",
      organizationId: "org-1",
    });
    expect(Object.keys(query).sort()).toEqual(
      ["page", "pageSize", "sort", "sortBy", "sortOrder"].sort(),
    );
    expect(query.page).toBe(2);
  });

  it("maps grid sort to gateway sortBy/sortOrder", () => {
    expect(usersListSortToApi(null)).toEqual({ sortBy: "createdAt", sortOrder: "desc" });
    expect(usersListSortToApi({ columnId: "email", direction: "asc" })).toEqual({
      sortBy: "email",
      sortOrder: "asc",
    });
    expect(usersListSortToApi({ columnId: "nope", direction: "asc" })).toEqual({
      sortBy: "createdAt",
      sortOrder: "asc",
    });
  });
});
