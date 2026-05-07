# Instructor Analytics Dashboard — Multi-Phase Plan

Reference PRD: `plans/instructor-analytics.md`

---

## Phase 1: Tracer Bullet — Analytics Service + Route + Summary Cards

**Goal:** Prove the full vertical slice works end-to-end. An instructor can visit `/instructor/analytics` and see 4 summary cards with real data.

**User stories covered:** 1, 2, 3, 4, 9, 12, 13, 17, 18, 19, 21

**Tasks:**

- [ ] Create `analyticsService.ts` with functions for all-time totals:
  - Total revenue for instructor (sum purchases.pricePaid for instructor's courses)
  - Total enrollments for instructor (count enrollments for instructor's courses)
  - Average rating for instructor (avg course_ratings for instructor's courses)
  - Completion rate for instructor (enrollments with completedAt / total enrollments)
- [ ] Create route `/instructor/analytics` with loader that calls the analytics service
- [ ] Add access control: require instructor or admin role, students redirected
- [ ] Build the page component with 4 summary cards (Revenue, Enrollments, Avg Rating, Completion %)
- [ ] Handle empty states (no courses, no revenue)
- [ ] Add "Analytics" link to the sidebar for instructors
- [ ] Register route in `routes.ts`
- [ ] Write tests for `analyticsService.ts`

**Acceptance criteria:**

- Instructor sees 4 cards with correct all-time data
- Student gets redirected away
- Empty state shows when no courses exist
- All analytics service tests pass
- Type checker clean

---

## Phase 2: Revenue Chart + Time Period Filter

**Goal:** Add the revenue-over-time line chart and time period filtering to the chart and table (table comes in phase 3).

**User stories covered:** 5, 6, 7, 8, 20

**Tasks:**

- [ ] Install recharts (or similar chart library)
- [ ] Add time period filter UI (tabs or buttons: 7d, 30d, 90d, 12mo)
- [ ] Store selected period in URL search params (`?period=30d`)
- [ ] Add `getRevenueTimeSeries(instructorId, period)` to analytics service
  - Returns array of `{ date, revenue }` aggregated by day/week/month based on period
- [ ] Build line chart component using recharts
- [ ] Default to 30d on initial load
- [ ] Write tests for time series aggregation logic

**Acceptance criteria:**

- Line chart renders with correct data points
- Switching time periods updates the chart
- URL reflects the selected period
- Page refreshes maintain the selected period
- Chart aggregates correctly (daily for 7d/30d, weekly for 90d, monthly for 12mo)

---

## Phase 3: Per-Course Table

**Goal:** Add the per-course breakdown table that respects the time period filter.

**User stories covered:** 10, 11, 22

**Tasks:**

- [ ] Add `getPerCourseBreakdown(instructorId, period)` to analytics service
  - Returns array of `{ courseId, title, revenue, enrollments, avgRating, completionRate }`
  - Revenue and enrollments filtered by period; rating/completion all-time
- [ ] Build per-course table component (sorted by revenue desc)
- [ ] Table respects the time period filter already in the URL
- [ ] Write tests for per-course breakdown logic

**Acceptance criteria:**

- Per-course table shows correct filtered data
- Switching time periods updates the table
- Courses with no revenue in the period still appear (with $0)

---

## Phase 4: Admin Access

**Goal:** Allow admins to view any instructor's analytics.

**User stories covered:** 14, 15, 16, 17

**Tasks:**

- [ ] Add admin access: accept `?instructorId=` query param for admin role
- [ ] Non-admin `instructorId` param is ignored (shows own data)
- [ ] Show instructor name header when admin is viewing another instructor's data
- [ ] Add "View Analytics" link on admin users page for each instructor-role user

**Acceptance criteria:**

- Admin can view any instructor's dashboard via link from users page
- Instructor name shown when admin views another's data
- Non-admin cannot view another instructor's data
- Student still gets redirected

---

## Phase 5: CSV & PDF Export

**Goal:** Instructors can download their analytics as CSV or PDF.

**User stories covered:** 23, 24, 25, 26

**Tasks:**

- [ ] Build export API route (`/instructor/analytics/export?format=csv|pdf&period=30d`)
- [ ] CSV export: comma-separated file with summary totals + time series + per-course data
- [ ] PDF export: formatted report using pdfkit or similar library
- [ ] Add "Export CSV" and "Export PDF" buttons to dashboard UI
- [ ] Exports respect the currently selected time period
- [ ] Write tests for export logic

**Acceptance criteria:**

- CSV downloads with correct headers and data
- PDF downloads as formatted report
- Exports reflect the selected time period
- Admin can export when viewing another instructor's data

---

## Phase Sequencing

```
Phase 1 (service + route + cards)     ← tracer bullet, proves it works
    │
    ▼
Phase 2 (chart + time filter)         ← adds visualization
    │
    ▼
Phase 3 (per-course table)            ← adds detail view
    │
    ▼
Phase 4 (admin access)                ← adds multi-user access
    │
    ▼
Phase 5 (export)                      ← adds data portability
```

Each phase is a vertical slice touching service → route → UI. Commit at the end of each phase for a safe rollback point. Clear context between phases.
