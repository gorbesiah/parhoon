import { describe, it, expect } from "vitest";
import { getReviewWhere, getReviewOrderBy } from "@/lib/review-filters";

describe("getReviewWhere", () => {
  it("always restricts to approved reviews", () => {
    expect(getReviewWhere({}).status).toBe("approved");
  });

  it("only returns top-level reviews (replies are rendered under their parent)", () => {
    expect(getReviewWhere({}).parentId).toBeNull();
  });

  it("adds company and tag filters when provided", () => {
    const where = getReviewWhere({ company: "c1", tag: "work" });
    expect(where).toEqual({
      status: "approved",
      parentId: null,
      companyId: "c1",
      tag: "work",
    });
  });

  it("ignores empty values", () => {
    expect(getReviewWhere({ company: "", tag: "" })).toEqual({
      status: "approved",
      parentId: null,
    });
  });
});

describe("getReviewOrderBy", () => {
  it("defaults to newest", () => {
    expect(getReviewOrderBy()).toEqual([{ createdAt: "desc" }]);
    expect(getReviewOrderBy("unknown")).toEqual([{ createdAt: "desc" }]);
  });

  it("sorts liked by likes desc then createdAt desc", () => {
    expect(getReviewOrderBy("liked")).toEqual([
      { likes: { _count: "desc" } },
      { createdAt: "desc" },
    ]);
  });

  it("sorts discussed by replies desc then likes desc", () => {
    expect(getReviewOrderBy("discussed")).toEqual([
      { replies: { _count: "desc" } },
      { likes: { _count: "desc" } },
    ]);
  });
});
